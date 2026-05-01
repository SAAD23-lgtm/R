import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useGameStore } from '../store/gameStore';
import { House, Question } from 'phosphor-react';
import { CURRICULUM_DATA, MAP_LOCATIONS } from '../data/curriculumData';
import MagicalMap from '../components/Map/MagicalMap';
import LocationDialog from '../components/Character/LocationDialog';
import { playLandmarkSound } from '../utils/landmarkSounds';
import { useVoiceNarration } from '../context/VoiceNarrationContext';

const CATEGORY_META = {
  minerals: { label: 'المعادن', emoji: '', gradient: 'from-orange-500 to-rose-600' },
  energy: { label: 'الطاقة', emoji: '', gradient: 'from-amber-500 to-orange-600' },
  water: { label: 'المياه', emoji: '', gradient: 'from-sky-500 to-blue-600' },
  projects: { label: 'المشروعات', emoji: '', gradient: 'from-violet-600 to-fuchsia-700' }
};

const ACTION_ITEMS = [
  { id: 'overview', label: 'بياناتي التعليمية', emoji: '' },
  { id: 'map', label: 'الخريطة', emoji: '' },
  { id: 'questions', label: 'أسئلة الخريطة', emoji: '' },
  { id: 'practice', label: 'استعد للاختبار', emoji: '' },
  { id: 'concepts', label: 'مفاهيم الدرس', emoji: '' },
  { id: 'guide', label: 'المساعد الصغير', emoji: '' }
];

const QUICK_STEPS = [
  { id: 'step-1', text: 'اختار سؤال' },
  { id: 'step-2', text: 'اضغط مكانه على الخريطة' },
  { id: 'step-3', text: 'اكسب نقاط' }
];

const MAP_LEGEND_ITEMS = [
  { id: 'mineral', label: 'ذهب ومعادن', icon: '' },
  { id: 'coal', label: 'فحم', icon: '' },
  { id: 'petrol', label: 'بترول وغاز', icon: '' },
  { id: 'phosphate', label: 'فوسفات', icon: '' },
  { id: 'electric', label: 'طاقة كهربائية', icon: '' }
];

const MAP_TAB_ITEMS = [
  { id: 'map', label: 'الخريطة', emoji: '' },
  { id: 'questions', label: 'الاهتمامات', emoji: '' },
  { id: 'practice', label: 'أنشطة', emoji: '' },
  { id: 'guide', label: 'مغامرة', emoji: '' }
];

const CURRICULUM_SCOPE = {
  grade: {
    id: CURRICULUM_DATA.grade?.id || 'grade-5',
    label: CURRICULUM_DATA.grade?.label || 'الصف الخامس الابتدائي'
  },
  term: {
    id: CURRICULUM_DATA.term?.id || 'term-1',
    label: CURRICULUM_DATA.term?.label || 'الفصل الدراسي الأول'
  },
  unit: {
    id: CURRICULUM_DATA.unit?.id || `unit-${CURRICULUM_DATA.unit?.number || 1}`,
    number: CURRICULUM_DATA.unit?.number || 1,
    title: CURRICULUM_DATA.unit?.title || 'الوحدة التعليمية'
  }
};

function toArabicNumber(value) {
  return Number(value || 0).toLocaleString('ar-EG');
}

function getLessonById(lessonId) {
  return (CURRICULUM_DATA.lessons || []).find((lesson) => lesson.id === lessonId) || null;
}

function getLocationPreviewImage(location) {
  if (!location) return '';
  const lesson = getLessonById(location.lesson);
  const imageMedia = (lesson?.media || []).find((item) => item.type === 'image' && item.path);
  return imageMedia?.path || '';
}

const shuffleWithSeed = (items, seed = 2026) => {
  const array = [...items];
  let current = array.length;
  let value = seed;
  while (current) {
    value = (value * 9301 + 49297) % 233280;
    const rand = value / 233280;
    const index = Math.floor(rand * current);
    current -= 1;
    [array[current], array[index]] = [array[index], array[current]];
  }
  return array;
};

function buildLocations() {
  const entries = Object.entries(MAP_LOCATIONS || {});
  const locations = [];
  entries.forEach(([cat, list]) => {
    (list || []).forEach((loc) => {
      const lesson = getLessonById(loc.lesson);
      locations.push({
        ...loc,
        cat,
        lessonId: loc.lesson || lesson?.id || null,
        lessonTitle: lesson?.title || '',
        gradeId: CURRICULUM_SCOPE.grade.id,
        termId: CURRICULUM_SCOPE.term.id,
        unitId: CURRICULUM_SCOPE.unit.id
      });
    });
  });
  return locations;
}

function buildMapQuestions(locations) {
  const questions = [];

  locations.forEach((loc) => {
    const meta = CATEGORY_META[loc.cat] || { label: 'الخريطة', emoji: '' };

    questions.push({
      id: `find:${loc.id}`,
      kind: 'find',
      cat: loc.cat,
      locationId: loc.id,
      locationName: loc.name,
      governorate: loc.governorate,
      lessonId: loc.lessonId,
      lessonTitle: loc.lessonTitle,
      gradeId: loc.gradeId,
      termId: loc.termId,
      unitId: loc.unitId,
      emoji: loc.emoji || meta.emoji,
      prompt: `مهمة سريعة: فين ${loc.name} على الخريطة؟`,
      hint: `تلميح: المحافظة ${loc.governorate}`
    });

    (loc.quiz || []).forEach((q, idx) => {
      questions.push({
        id: `quiz:${loc.id}:${idx}`,
        kind: 'quiz',
        cat: loc.cat,
        locationId: loc.id,
        locationName: loc.name,
        governorate: loc.governorate,
        lessonId: loc.lessonId,
        lessonTitle: loc.lessonTitle,
        gradeId: loc.gradeId,
        termId: loc.termId,
        unitId: loc.unitId,
        emoji: loc.emoji || meta.emoji,
        prompt: q.question,
        options: q.options,
        correct: q.correct,
        hint: q.hint
      });
    });
  });

  return shuffleWithSeed(questions, 2026);
}

function buildBlankQuestionVariants(location) {
  if (!location) return [];

  const base = [
    { id: 'find-location', type: 'مكاني', text: `فين مكان ${location.name} على الخريطة؟` },
    { id: 'find-gov', type: 'محافظة', text: `اختار نقطة ${location.name} في محافظة ${location.governorate}.` }
  ];

  const quizVariants = (location.quiz || [])
    .slice(0, 3)
    .map((item, index) => ({
      id: `quiz-${index}`,
      type: 'معلومة',
      text: item?.question || `سؤال عن ${location.name}`
    }));

  return [...base, ...quizVariants];
}

const BLANK_MAP_VIEWBOX = { width: 500, height: 400 };
const BLANK_MARKER_LAT_RANGE = { min: 21, max: 32 };
const BLANK_MARKER_LNG_RANGE = { min: 24, max: 36 };
const BLANK_DRAW_BOUNDS = { xMin: 75, xMax: 425, yMin: 35, yMax: 365 };

const BLANK_MAINLAND_POINTS = [
  { lat: 22.0, lng: 25.0 },
  { lat: 31.6, lng: 25.0 },
  { lat: 31.55, lng: 26.4 },
  { lat: 31.45, lng: 27.8 },
  { lat: 31.25, lng: 29.4 },
  { lat: 31.4, lng: 30.4 },
  { lat: 31.55, lng: 31.1 },
  { lat: 31.4, lng: 31.9 },
  { lat: 31.3, lng: 32.35 },
  { lat: 30.7, lng: 32.45 },
  { lat: 29.97, lng: 32.55 },
  { lat: 29.3, lng: 32.85 },
  { lat: 28.5, lng: 33.2 },
  { lat: 27.7, lng: 33.6 },
  { lat: 26.95, lng: 34.0 },
  { lat: 26.15, lng: 34.4 },
  { lat: 25.2, lng: 34.75 },
  { lat: 24.2, lng: 35.1 },
  { lat: 23.2, lng: 35.55 },
  { lat: 22.25, lng: 35.9 },
  { lat: 22.0, lng: 32.0 },
  { lat: 22.0, lng: 29.0 },
  { lat: 22.0, lng: 27.0 },
  { lat: 22.0, lng: 25.0 }
];

const BLANK_SINAI_POINTS = [
  { lat: 31.3, lng: 32.35 },
  { lat: 31.35, lng: 33.2 },
  { lat: 31.28, lng: 34.2 },
  { lat: 30.7, lng: 34.45 },
  { lat: 30.2, lng: 34.7 },
  { lat: 29.5, lng: 34.9 },
  { lat: 28.9, lng: 34.75 },
  { lat: 28.25, lng: 34.55 },
  { lat: 27.75, lng: 34.3 },
  { lat: 28.35, lng: 33.95 },
  { lat: 28.95, lng: 33.65 },
  { lat: 29.45, lng: 33.25 },
  { lat: 29.97, lng: 32.55 },
  { lat: 30.7, lng: 32.45 },
  { lat: 31.3, lng: 32.35 }
];

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

const blankLngLatToSvg = ({ lat, lng }) => {
  const safeLng = clampValue(lng, BLANK_MARKER_LNG_RANGE.min, BLANK_MARKER_LNG_RANGE.max);
  const safeLat = clampValue(lat, BLANK_MARKER_LAT_RANGE.min, BLANK_MARKER_LAT_RANGE.max);

  const x = BLANK_DRAW_BOUNDS.xMin
    + ((safeLng - BLANK_MARKER_LNG_RANGE.min)
      / (BLANK_MARKER_LNG_RANGE.max - BLANK_MARKER_LNG_RANGE.min))
    * (BLANK_DRAW_BOUNDS.xMax - BLANK_DRAW_BOUNDS.xMin);

  const y = BLANK_DRAW_BOUNDS.yMax
    - ((safeLat - BLANK_MARKER_LAT_RANGE.min)
      / (BLANK_MARKER_LAT_RANGE.max - BLANK_MARKER_LAT_RANGE.min))
    * (BLANK_DRAW_BOUNDS.yMax - BLANK_DRAW_BOUNDS.yMin);

  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10
  };
};

const blankPathFromPoints = (points) => {
  if (!Array.isArray(points) || points.length < 2) return '';
  const coords = points.map(blankLngLatToSvg);
  return `${coords.map((point, idx) => `${idx === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')} Z`;
};

function getBlankMarkerPercentPosition(location) {
  const x = ((location.lng - BLANK_MARKER_LNG_RANGE.min)
    / (BLANK_MARKER_LNG_RANGE.max - BLANK_MARKER_LNG_RANGE.min)) * 100;
  const y = 100 - ((location.lat - BLANK_MARKER_LAT_RANGE.min)
    / (BLANK_MARKER_LAT_RANGE.max - BLANK_MARKER_LAT_RANGE.min)) * 100;
  return { x, y };
}

function burstConfetti() {
  confetti({
    particleCount: 110,
    spread: 75,
    origin: { y: 0.6 },
    colors: ['#FFB8E1', '#9AD9FF', '#C6F5DD', '#FFE07A', '#B8B5FF']
  });
}

export default function MapExplorer() {
  const navigate = useNavigate();
  const mapWrapRef = useRef(null);
  const questionsRef = useRef(null);
  const overviewRef = useRef(null);
  const practiceRef = useRef(null);
  const conceptsRef = useRef(null);
  const guideRef = useRef(null);

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [questionCategory, setQuestionCategory] = useState('all');
  const [visibleCount, setVisibleCount] = useState(18);
  const [focusLocationId, setFocusLocationId] = useState(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [pinnedLocationId, setPinnedLocationId] = useState(null);
  const [questionResults, setQuestionResults] = useState({});
  const [activeAction, setActiveAction] = useState('overview');
  const [guideMessage, setGuideMessage] = useState('اضغط "سؤال عشوائي" وبعدها اختار المكان على الخريطة.');
  const [blankCategory, setBlankCategory] = useState('all');
  const [blankTargetId, setBlankTargetId] = useState(null);
  const [blankScore, setBlankScore] = useState(0);
  const [blankAttempts, setBlankAttempts] = useState(0);
  const [blankRound, setBlankRound] = useState(1);
  const [blankFeedback, setBlankFeedback] = useState('');
  const [blankLastGuessId, setBlankLastGuessId] = useState(null);
  const [curriculumFilters, setCurriculumFilters] = useState({
    grade: CURRICULUM_SCOPE.grade.id,
    term: CURRICULUM_SCOPE.term.id,
    unit: CURRICULUM_SCOPE.unit.id,
    lesson: 'all'
  });

  const {
    visitLocation,
    showCharacterDialog,
    addPoints,
    visitedLocations,
    playerName = '',
    totalPoints = 0,
    currentLevel = 1,
    completedLessons = [],
    soundEnabled = true
  } = useGameStore();
  
  const { speak, enabled: voiceEnabled } = useVoiceNarration();

  const studentDisplayName = playerName?.trim() ? playerName : 'الطالب البطل';

  const allLocations = useMemo(() => buildLocations(), []);
  const mapQuestions = useMemo(() => buildMapQuestions(allLocations), [allLocations]);
  const lessonFilterOptions = useMemo(
    () => (
      (CURRICULUM_DATA.lessons || []).map((lesson) => ({
        id: lesson.id,
        label: lesson.title,
        emoji: lesson.icon || ''
      }))
    ),
    []
  );
  const curriculumFilterGroups = useMemo(
    () => ([
      {
        key: 'grade',
        label: 'الصف',
        options: [
          { id: 'all', label: 'كل الصفوف', emoji: '' },
          { id: CURRICULUM_SCOPE.grade.id, label: CURRICULUM_SCOPE.grade.label, emoji: '' }
        ]
      },
      {
        key: 'term',
        label: 'الفصل الدراسي',
        options: [
          { id: 'all', label: 'كل الفصول', emoji: '' },
          { id: CURRICULUM_SCOPE.term.id, label: CURRICULUM_SCOPE.term.label, emoji: '' }
        ]
      },
      {
        key: 'unit',
        label: 'الوحدة',
        options: [
          { id: 'all', label: 'كل الوحدات', emoji: '' },
          {
            id: CURRICULUM_SCOPE.unit.id,
            label: `الوحدة ${toArabicNumber(CURRICULUM_SCOPE.unit.number)}: ${CURRICULUM_SCOPE.unit.title}`,
            emoji: ''
          }
        ]
      },
      {
        key: 'lesson',
        label: 'الدرس',
        options: [
          { id: 'all', label: 'كل الدروس', emoji: '' },
          ...lessonFilterOptions
        ]
      }
    ]),
    [lessonFilterOptions]
  );

  const updateCurriculumFilter = useCallback((key, value) => {
    setCurriculumFilters((prev) => ({ ...prev, [key]: value }));
    setVisibleCount(18);
  }, []);

  const matchesCurriculumScope = useCallback((item) => {
    if (!item) return false;
    if (curriculumFilters.grade !== 'all' && item.gradeId !== curriculumFilters.grade) return false;
    if (curriculumFilters.term !== 'all' && item.termId !== curriculumFilters.term) return false;
    if (curriculumFilters.unit !== 'all' && item.unitId !== curriculumFilters.unit) return false;
    if (curriculumFilters.lesson !== 'all' && item.lessonId !== curriculumFilters.lesson) return false;
    return true;
  }, [curriculumFilters]);

  const curriculumFilteredLocations = useMemo(
    () => allLocations.filter((location) => matchesCurriculumScope(location)),
    [allLocations, matchesCurriculumScope]
  );

  const visibleLocationIds = useMemo(
    () => curriculumFilteredLocations.map((location) => location.id),
    [curriculumFilteredLocations]
  );

  const curriculumFilteredQuestions = useMemo(
    () => mapQuestions.filter((question) => matchesCurriculumScope(question)),
    [mapQuestions, matchesCurriculumScope]
  );

  const filteredQuestions = useMemo(
    () => (
      questionCategory === 'all'
        ? curriculumFilteredQuestions
        : curriculumFilteredQuestions.filter((q) => q.cat === questionCategory)
    ),
    [curriculumFilteredQuestions, questionCategory]
  );

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleCount),
    [filteredQuestions, visibleCount]
  );

  const activeQuestion = useMemo(
    () => mapQuestions.find((q) => q.id === activeQuestionId) || null,
    [mapQuestions, activeQuestionId]
  );

  const activeMeta = activeQuestion
    ? (CATEGORY_META[activeQuestion.cat] || { label: 'الخريطة', emoji: '', gradient: 'from-slate-400 to-slate-600' })
    : null;

  const activeResult = activeQuestion ? questionResults[activeQuestion.id] : null;

  const blankMapPathMainland = useMemo(
    () => blankPathFromPoints(BLANK_MAINLAND_POINTS),
    []
  );

  const blankMapPathSinai = useMemo(
    () => blankPathFromPoints(BLANK_SINAI_POINTS),
    []
  );

  const blankPool = useMemo(
    () => (
      blankCategory === 'all'
        ? curriculumFilteredLocations
        : curriculumFilteredLocations.filter((location) => location.cat === blankCategory)
    ),
    [curriculumFilteredLocations, blankCategory]
  );

  const blankTarget = useMemo(
    () => blankPool.find((location) => location.id === blankTargetId) || null,
    [blankPool, blankTargetId]
  );
  const blankTargetMeta = blankTarget ? (CATEGORY_META[blankTarget.cat] || null) : null;
  const blankQuestionOptions = useMemo(
    () => (blankTarget ? buildBlankQuestionVariants(blankTarget) : []),
    [blankTarget]
  );
  const blankActiveQuestion = useMemo(() => {
    if (!blankQuestionOptions.length) return null;
    const index = Math.abs((blankRound + blankAttempts) % blankQuestionOptions.length);
    return blankQuestionOptions[index];
  }, [blankQuestionOptions, blankRound, blankAttempts]);

  const blankAccuracy = blankAttempts
    ? Math.round((blankScore / blankAttempts) * 100)
    : 0;
  const shouldShowBlankPractice = activeAction === 'practice' || activeAction === 'questions';

  const pickNextBlankTarget = useCallback((excludeId = null) => {
    if (!blankPool.length) {
      setBlankTargetId(null);
      return;
    }

    const filteredPool = excludeId
      ? blankPool.filter((location) => location.id !== excludeId)
      : blankPool;

    const source = filteredPool.length ? filteredPool : blankPool;
    const next = source[Math.floor(Math.random() * source.length)];
    setBlankTargetId(next.id);
  }, [blankPool]);

  const focusTo = (locationId) => {
    setPinnedLocationId(locationId);
    setFocusLocationId(locationId);
    setFocusNonce((n) => n + 1);
  };

  const openQuestion = (question) => {
    setActiveQuestionId(question.id);
    focusTo(question.locationId);
    setActiveAction('map');
    mapWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    
    // تفاع? صوتي
    if (voiceEnabled) {
      speak(question.prompt, { channel: 'quiz-question', profile: 'child' });
    }
  };

  const pickRandomQuestion = () => {
    const pool = filteredQuestions.filter((q) => !questionResults[q.id]?.isCorrect);
    const candidates = pool.length ? pool : filteredQuestions;
    if (!candidates.length) {
      setGuideMessage('لا توجد أسئلة متاحة مع الفلاتر الحالية. غيّر الدرس أو القسم.');
      return;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    openQuestion(chosen);
  };

  const handleQuizAnswer = (optionIndex) => {
    if (!activeQuestion || activeQuestion.kind !== 'quiz') return;

    const alreadyCorrect = Boolean(activeResult?.isCorrect);
    if (alreadyCorrect) return;

    const isCorrect = optionIndex === activeQuestion.correct;
    setQuestionResults((prev) => ({
      ...prev,
      [activeQuestion.id]: { selected: optionIndex, isCorrect }
    }));

    if (isCorrect) {
      addPoints(10);
      burstConfetti();
      if (voiceEnabled) {
        speak('رائع! إجابة صحيحة! برافو!', { channel: 'quiz-feedback', profile: 'child' });
      }
    } else if (voiceEnabled) {
      speak('حاول مرة أخرى، فكر شوية!', { channel: 'quiz-feedback', profile: 'child' });
    }
  };

  const clearFocus = useCallback(() => {
    setActiveQuestionId(null);
    setPinnedLocationId(null);
    setFocusLocationId(null);
  }, []);

  useEffect(() => {
    if (!activeQuestionId) return;
    const questionStillVisible = curriculumFilteredQuestions.some((question) => question.id === activeQuestionId);
    if (!questionStillVisible) clearFocus();
  }, [activeQuestionId, curriculumFilteredQuestions, clearFocus]);

  useEffect(() => {
    if (!selectedLocation) return;
    const locationStillVisible = curriculumFilteredLocations.some((location) => location.id === selectedLocation.id);
    if (!locationStillVisible) setSelectedLocation(null);
  }, [selectedLocation, curriculumFilteredLocations]);

  const handleLocationClick = (location) => {
    setSelectedLocation(location);
    visitLocation(location.id);
    showCharacterDialog(location.characterDialog);
    
    // تشغيل صوت المعلم
    if (soundEnabled) {
      playLandmarkSound(location, { soundEnabled, volume: 0.15 });
    }
    
    // تفاعل صوتي مع الطفل
    if (voiceEnabled) {
      speak(`اكتشفت ${location.name}! ${location.characterDialog?.intro || 'مكان رائع!'}`, {
        channel: 'map-insight',
        profile: 'child'
      });
    }

    if (activeQuestion && activeQuestion.kind === 'find') {
      const isCorrect = location.id === activeQuestion.locationId;
      const prev = questionResults[activeQuestion.id];
      if (prev?.isCorrect) return;

      setQuestionResults((state) => ({
        ...state,
        [activeQuestion.id]: { isCorrect }
      }));

      if (isCorrect) {
        addPoints(8);
        burstConfetti();
        if (voiceEnabled) {
          speak('ممتاز! إجابة صحيحة! كسبت نقاط!', { channel: 'quiz-feedback', profile: 'child' });
        }
      } else if (voiceEnabled) {
        speak('حاول مرة أخرى، أنت قريب!', { channel: 'quiz-feedback', profile: 'child' });
      }
    }
  };

  useEffect(() => {
    setBlankFeedback('');
    setBlankLastGuessId(null);
    pickNextBlankTarget();
  }, [pickNextBlankTarget]);

  const handleBlankGuess = (location) => {
    if (!blankTargetId) return;

    const isCorrect = location.id === blankTargetId;
    setBlankAttempts((value) => value + 1);
    setBlankLastGuessId(location.id);

    if (isCorrect) {
      addPoints(6);
      setBlankScore((value) => value + 1);
      setBlankRound((value) => value + 1);
      setBlankFeedback(` ممتاز يا بطل! مكان ${location.name} صح.`);
      burstConfetti();
      if (voiceEnabled) {
        speak(`ممتاز! ${location.name} صح! كسبت نقاط!`, { channel: 'quiz-feedback', profile: 'child' });
      }
      pickNextBlankTarget(location.id);
      return;
    }

    setBlankFeedback(` حاول تاني. ${location.name} مش هو المكان المطلوب. تلميح: دور في ${blankTarget?.governorate || 'المحافظة الصحيحة'}.`);
    if (voiceEnabled) {
      speak(`حاول مرة أخرى. ${location.name} مش هو المكان المطلوب.`, { channel: 'quiz-feedback', profile: 'child' });
    }
  };

  const resetBlankPractice = () => {
    setBlankScore(0);
    setBlankAttempts(0);
    setBlankRound(1);
    setBlankFeedback('');
    setBlankLastGuessId(null);
    pickNextBlankTarget();
  };

  const showBlankHint = () => {
    if (!blankTarget) return;
    setBlankFeedback(
      ` تلميح: المكان المطلوب في ${blankTarget.governorate}${blankTargetMeta ? ` (${blankTargetMeta.label})` : ''}.`
    );
  };

  const blankGuideStep = useMemo(() => {
    if (!blankTarget) return '1) اختار قسم. 2) اضغط "سؤال جديد". 3) اختار النقطة الصحيحة.';
    if (!blankAttempts) return 'اقرأ المكان المطلوب ثم اضغط نقطة واحدة على الخريطة.';
    if (blankFeedback.startsWith('')) return 'ممتاز! انتقل للسؤال التالي وحاول مرة كمان.';
    return 'حاول تاني بهدوء أو استخدم زر تلميح.';
  }, [blankTarget, blankAttempts, blankFeedback]);

  const totalLocations = curriculumFilteredLocations.length;
  const visitedCount = curriculumFilteredLocations.filter(
    (location) => (visitedLocations || []).includes(location.id)
  ).length;
  const exploredPercent = totalLocations ? Math.min(100, Math.round((visitedCount / totalLocations) * 100)) : 0;
  const solvedQuestionsCount = curriculumFilteredQuestions.reduce(
    (count, question) => (questionResults[question.id]?.isCorrect ? count + 1 : count),
    0
  );
  const solvedPercent = curriculumFilteredQuestions.length
    ? Math.min(100, Math.round((solvedQuestionsCount / curriculumFilteredQuestions.length) * 100))
    : 0;
  const learningProgress = Math.round((exploredPercent + solvedPercent) / 2);
  const activeCategoryMeta = CATEGORY_META[questionCategory] || null;
  const remainingQuestions = Math.max(0, curriculumFilteredQuestions.length - solvedQuestionsCount);
  const remainingLocations = Math.max(0, totalLocations - visitedCount);

  const nextStep = useMemo(() => {
    if (!activeQuestion) {
      return {
        emoji: '',
        text: 'ابدأ بسؤال عشوائي، وبعدها اضغط المكان على الخريطة.'
      };
    }

    if (activeQuestion.kind === 'find' && !activeResult) {
      return {
        emoji: '',
        text: `دور على: ${activeQuestion.locationName} ثم اضغط العلامة.`
      };
    }

    if (activeQuestion.kind === 'quiz' && !activeResult) {
      return {
        emoji: '',
        text: 'اختار إجابة واحدة من السؤال الحالي.'
      };
    }

    if (activeResult?.isCorrect) {
      return {
        emoji: '',
        text: 'ممتاز! اختار سؤال جديد وكمل جمع النقاط.'
      };
    }

    return {
      emoji: '',
      text: 'جرب تاني، أنت قريب جداً من الإجابة الصح.'
    };
  }, [activeQuestion, activeResult]);

  const highlightedLocation = useMemo(() => {
    if (selectedLocation && curriculumFilteredLocations.some((location) => location.id === selectedLocation.id)) {
      return selectedLocation;
    }
    if (activeQuestion?.locationId) {
      return curriculumFilteredLocations.find((location) => location.id === activeQuestion.locationId) || null;
    }
    return curriculumFilteredLocations[0] || allLocations[0] || null;
  }, [selectedLocation, activeQuestion, curriculumFilteredLocations, allLocations]);

  const highlightedLesson = useMemo(
    () => getLessonById(highlightedLocation?.lesson),
    [highlightedLocation]
  );
  const selectedLessonMeta = useMemo(
    () => (CURRICULUM_DATA.lessons || []).find((lesson) => lesson.id === curriculumFilters.lesson) || null,
    [curriculumFilters.lesson]
  );

  const locationPreviewImage = useMemo(
    () => getLocationPreviewImage(highlightedLocation),
    [highlightedLocation]
  );

  const locationUses = useMemo(() => {
    if (!highlightedLocation) return [];
    const uses = [];
    if (highlightedLocation.simpleInfo?.why) uses.push(highlightedLocation.simpleInfo.why);
    if (highlightedLocation.characterDialog?.importance) uses.push(highlightedLocation.characterDialog.importance);
    if (highlightedLocation.characterDialog?.funFact) uses.push(highlightedLocation.characterDialog.funFact);
    return uses.slice(0, 3);
  }, [highlightedLocation]);

  const mapLessonTitle = useMemo(() => {
    if (selectedLessonMeta?.title) return selectedLessonMeta.title;
    if (highlightedLesson?.title) return highlightedLesson.title;
    if (activeCategoryMeta?.label) return `رحلة ${activeCategoryMeta.label}`;
    return 'استكشف كنوز مصر على الخريطة';
  }, [selectedLessonMeta, highlightedLesson, activeCategoryMeta]);

  const scrollToSection = (id) => {
    setActiveAction(id);

    const refs = {
      overview: overviewRef,
      map: mapWrapRef,
      questions: questionsRef,
      practice: practiceRef,
      concepts: conceptsRef,
      guide: guideRef
    };

    refs[id]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openBlankPractice = useCallback((sourceAction = 'practice') => {
    setActiveAction(sourceAction);
    setBlankFeedback('');
    setBlankLastGuessId(null);
    pickNextBlankTarget(blankTargetId);

    window.setTimeout(() => {
      practiceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, [blankTargetId, pickNextBlankTarget]);

  const handleActionTabClick = (id) => {
    if (id === 'practice' || id === 'questions') {
      openBlankPractice(id);
      return;
    }

    scrollToSection(id);
  };

  const handleGuideAction = (type) => {
    if (type === 'random') {
      pickRandomQuestion();
      setGuideMessage('تم اختيار سؤال عشوائي. بص على الخريطة واضغط المكان الصحيح.');
      scrollToSection('map');
      return;
    }

    if (type === 'focus') {
      if (!activeQuestion?.locationId) {
        setGuideMessage('اختار سؤال الأول، وبعدها هنعمل زووم على مكانه.');
        return;
      }
      focusTo(activeQuestion.locationId);
      setGuideMessage('عملت زووم على المكان المطلوب ');
      scrollToSection('map');
      return;
    }

    if (type === 'practice') {
      setGuideMessage('ابدأ بأسئلة الخريطة من قسم "أسئلة الخريطة" تحت.');
      openBlankPractice('practice');
      return;
    }

    if (type === 'concepts') {
      setGuideMessage('راجع مفاهيم الدرس من بطاقة المفاهيم.');
      scrollToSection('concepts');
    }
  };

  return (
    <div data-tts-root className="kid-treasure-map min-h-screen p-4 pb-28 md:p-8 relative overflow-hidden" style={{backgroundImage: 'linear-gradient(60deg, #87CEEB 0%, #90EE90 18%, #FFB347 36%, #FF69B4 54%, #98FB98 72%, #87CEEB 90%, #FFD700 100%)'}}>
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-50 -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-100 rounded-full blur-3xl opacity-50 -ml-48 -mb-48" />

      <div className="max-w-7xl mx-auto relative z-10 text-right">
        <motion.section
          ref={overviewRef}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="map-hud-shell mb-6 bg-gradient-to-b from-[#1B74C8] via-[#2E92EC] to-[#1566B6] rounded-[28px] p-3 md:p-4 border-4 border-blue-200 shadow-2xl interactive-card"
        >
          <div className="map-hud-inner bg-white/95 rounded-2xl p-3 md:p-4 border border-blue-100 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center justify-end gap-2 text-right">
                <button
                  type="button"
                  onClick={() => {
                    setGuideMessage('اختار سؤال من تحت ثم اضغط المكان المناسب على الخريطة.');
                    scrollToSection('guide');
                  }}
                  className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-emerald-600 text-white font-black flex items-center justify-center kid-button active:scale-95 transition-transform"
                  title="مساعدة"
                >
                  <Question size={28} weight="bold" />
                </button>
                <h1 className="text-xl md:text-3xl font-black text-slate-800">{mapLessonTitle}</h1>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/home')}
                  className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow kid-button active:scale-95 transition-transform"
                  title="الرئيسية"
                >
                  <House size={28} weight="fill" />
                </button>
                <div className="md:min-w-[170px]">
                  <div className="flex items-center justify-between text-xs font-black text-slate-700 mb-1">
                    <span>تقدمي</span>
                    <span>{toArabicNumber(learningProgress)}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-200 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${learningProgress}%` }}
                      transition={{ duration: 0.8 }}
                      className="h-full bg-gradient-to-r from-amber-300 via-yellow-400 to-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3 flex gap-2 flex-wrap hidden md:flex">
              <span className="px-4 py-2 rounded-full bg-sky-100 text-sky-700 text-xs md:text-sm font-black">الطالب: {studentDisplayName}</span>
              <span className="px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-xs md:text-sm font-black">الصف: {CURRICULUM_SCOPE.grade.label}</span>
              <span className="px-4 py-2 rounded-full bg-amber-100 text-amber-700 text-xs md:text-sm font-black">
                الوحدة: {toArabicNumber(CURRICULUM_SCOPE.unit.number)}
              </span>
              <span className="px-4 py-2 rounded-full bg-pink-100 text-pink-700 text-xs md:text-sm font-black">
                {selectedLessonMeta ? `${selectedLessonMeta.title}` : 'كل الدروس'}
              </span>
            </div>

            <div className="mt-2 md:mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-2 md:p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black text-slate-600">✨ اختار الدرس</p>
                <span className="text-xs font-black text-slate-500">
                  {toArabicNumber(curriculumFilteredLocations.length)} موقع
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-1.5">
                {curriculumFilterGroups
                  .filter((g) => g.key === 'lesson')
                  .flatMap((g) => g.options)
                  .map((option) => {
                    const selected = curriculumFilters.lesson === option.id;
                    return (
                      <button
                        key={`lesson-${option.id}`}
                        type="button"
                        onClick={() => updateCurriculumFilter('lesson', option.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-black transition kid-button active:scale-95 ${
                          selected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className="map-hud-metrics mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            <div className="bg-gradient-to-br from-amber-300 to-amber-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-amber-950 opacity-80">نقاطي</p>
              <p className="text-2xl md:text-3xl font-black text-amber-950">{toArabicNumber(totalPoints)}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-300 to-purple-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-purple-950 opacity-80">مستواي</p>
              <p className="text-2xl md:text-3xl font-black text-purple-950">{toArabicNumber(currentLevel)}</p>
            </div>
            <div className="bg-gradient-to-br from-cyan-300 to-cyan-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-cyan-950 opacity-80">زيارات</p>
              <p className="text-2xl md:text-3xl font-black text-cyan-950">{toArabicNumber(visitedCount)}</p>
            </div>
            <div className="bg-gradient-to-br from-green-300 to-green-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-green-950 opacity-80">التقدم</p>
              <p className="text-2xl md:text-3xl font-black text-green-950">{toArabicNumber(learningProgress)}%</p>
            </div>
          </div>

          <div className="map-quick-steps mt-3 md:mt-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            {QUICK_STEPS.map((step) => (
              <div key={step.id} className="rounded-2xl bg-gradient-to-br from-white to-blue-50 border-2 border-blue-200 px-3 md:px-4 py-2 md:py-3 text-center text-xs md:text-sm font-black text-slate-700 shadow-md">
                {step.text}
              </div>
            ))}
          </div>

          <div className="map-next-step mt-3 md:mt-4 rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white p-4 md:p-6 shadow-xl border-4 border-white">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <p className="text-base md:text-lg font-black opacity-95">👉 الخطوة الجاية:</p>
                <p className="text-lg md:text-2xl font-black mt-2 leading-relaxed">{nextStep.emoji} {nextStep.text}</p>
              </div>
              <div className="flex gap-3 flex-col sm:flex-row w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => handleGuideAction('random')}
                  className="px-5 md:px-6 py-3 md:py-4 rounded-2xl bg-white text-indigo-700 font-black text-base md:text-lg hover:bg-indigo-50 transition kid-button active:scale-95 shadow-lg"
                >
                  🎲 سؤال جديد
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('questions')}
                  className="px-5 md:px-6 py-3 md:py-4 rounded-2xl bg-black/30 hover:bg-black/40 text-white font-black text-base md:text-lg transition kid-button active:scale-95 border-2 border-white/50"
                >
                  📋 كل الأسئلة
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        <div className="grid xl:grid-cols-[1fr_280px] gap-5">
          <div className="space-y-5">

        {/* Magical Map */}
        <motion.div
          ref={mapWrapRef}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="map-stage-card mb-6 shadow-[0_30px_60px_rgba(0,0,0,0.14)] rounded-[40px] relative border-4 border-white overflow-hidden"
        >
          <div className="absolute top-3 right-3 md:top-4 md:right-4 z-30 flex flex-wrap justify-end gap-1.5 max-w-[52vw] pointer-events-none">
            <span className="px-3 py-1.5 rounded-full bg-white/95 text-slate-700 text-xs md:text-sm font-black shadow-lg border-2 border-slate-200">
              👣 {toArabicNumber(visitedCount)} زيارة
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/95 text-slate-700 text-xs md:text-sm font-black shadow-lg border-2 border-slate-200">
              ❓ {toArabicNumber(solvedQuestionsCount)} سؤال
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/95 text-slate-700 text-xs md:text-sm font-black shadow-lg border-2 border-slate-200">
              📍 {toArabicNumber(curriculumFilteredLocations.length)} موقع
            </span>
          </div>

          <div className="map-stage-legend absolute bottom-3 left-3 md:bottom-4 md:left-4 z-40 w-[220px] md:w-[240px] max-w-[52vw] rounded-3xl border-[3px] border-white bg-white/98 p-3 md:p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-sm md:text-base font-black text-slate-800">🗺️ مفتاح الخريطة</h4>
              <button
                type="button"
                onClick={() => scrollToSection('concepts')}
                className="w-7 h-7 md:w-8 md:h-8 rounded-xl bg-indigo-100 text-indigo-600 text-sm font-black hover:bg-indigo-200 transition kid-button active:scale-95"
                title="افتح مفاهيم الدرس"
              >
                📚
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {MAP_LEGEND_ITEMS.map((item) => (
                <div key={item.id} className="flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-slate-50 to-slate-100 px-3 py-2 border-2 border-slate-200 shadow-sm hover:shadow-md transition">
                  <span className="text-lg md:text-xl">{item.icon}</span>
                  <span className="text-xs md:text-sm font-black text-slate-700">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <MagicalMap
            onLocationSelect={handleLocationClick}
            focusLocationId={focusLocationId}
            focusNonce={focusNonce}
            pinnedLocationId={pinnedLocationId}
            activeCategory={questionCategory}
            onCategoryChange={(nextCategory) => {
              setQuestionCategory(nextCategory);
              setVisibleCount(18);
              clearFocus();
            }}
            visibleLocationIds={visibleLocationIds}
            showAudioControl={false}
            showCategorySidebar={false}
            showLandmarkPicker={false}
            showCategoryChips
            showCompass={false}
            showNarratorGuide={false}
            showSignature={false}
            showInquiryTool
            showInquiryCard
            largeMode
            compactMode
            containerClassName="treasure-map-canvas min-h-[360px] md:min-h-[560px] lg:min-h-[640px]"
          />

          <AnimatePresence>
            {!!focusLocationId && (
              <motion.div
                key={`focus-flash-${focusNonce}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="pointer-events-none absolute inset-0 rounded-[40px] overflow-hidden"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1.08 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.35),transparent_62%)]"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {activeQuestion && (
              <motion.div
                initial={{ y: -12, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -12, opacity: 0, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                className="absolute bottom-3 left-3 right-3 md:bottom-auto md:top-3 md:left-auto md:right-4 lg:right-5 z-50 md:w-[320px] lg:w-[360px]"
              >
                <div
                  className={`relative w-full rounded-[22px] p-3 md:p-3.5 border-2 border-white shadow-2xl bg-gradient-to-br ${activeMeta?.gradient || 'from-slate-400 to-slate-600'} overflow-hidden max-h-[56vh] md:max-h-[68vh] overflow-y-auto`}
                >
                  <div className="absolute inset-0 bg-black/25" />
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.45),transparent_55%)]" />

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/30 border border-white/35 flex items-center justify-center text-xl sparkle-effect shadow-lg">
                        {activeQuestion.emoji || activeMeta?.emoji || ''}
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                          {activeMeta?.label || 'الخريطة'}  {activeQuestion.locationName}
                        </div>
                        {activeQuestion.lessonTitle && (
                          <div className="text-[11px] font-black text-white/90 mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                            {activeQuestion.lessonTitle}
                          </div>
                        )}
                        <h3 className="text-white font-black text-sm md:text-base leading-snug mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">{activeQuestion.prompt}</h3>
                        <p className="text-xs font-bold text-white mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">المحافظة: {activeQuestion.governorate}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearFocus}
                      className="w-10 h-10 rounded-2xl bg-white/25 hover:bg-white/35 border border-white/30 text-white font-black transition kid-button"
                      title="إغلاق السؤال"
                    >
                      
                    </button>
                  </div>

                  {activeQuestion.hint && (
                    <div className="relative mt-2.5 bg-black/20 border border-white/25 rounded-2xl p-2.5 text-right text-white backdrop-blur-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                      <span className="text-xs font-black">تلميح:</span> <span className="text-xs font-bold">{activeQuestion.hint}</span>
                    </div>
                  )}

                  {activeQuestion.kind === 'find' ? (
                    <div className="relative mt-2.5 bg-black/20 border border-white/25 rounded-2xl p-2.5 text-right text-white backdrop-blur-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                      <p className="text-xs font-black">الخطوة الجاية:</p>
                      <p className="text-xs font-bold">دور على العلامة اللي بتلمع  واضغط عليها عشان تكسب!</p>
                      {activeResult && (
                        <p className={`mt-2 inline-block rounded-2xl px-3 py-1.5 text-xs font-black ${activeResult.isCorrect ? 'bg-emerald-500/25 text-emerald-50' : 'bg-rose-500/25 text-rose-50'}`}>
                          {activeResult.isCorrect ? 'صح! برافۈ يا بطل! ' : 'جرب علامة تانية انت قريب! '}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="relative mt-2.5 grid gap-2">
                      {(activeQuestion.options || []).map((opt, idx) => {
                        const selected = activeResult?.selected;
                        const isPicked = selected === idx;
                        const isCorrect = Boolean(activeResult?.isCorrect) && isPicked;
                        const isWrong = !activeResult?.isCorrect && isPicked;

                        return (
                          <motion.button
                            key={`${activeQuestion.id}-opt-${idx}`}
                            type="button"
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={Boolean(activeResult?.isCorrect)}
                            onClick={() => handleQuizAnswer(idx)}
                            className={`w-full text-right px-2.5 py-2 text-xs md:text-sm rounded-2xl font-black border transition ${isCorrect
                              ? 'bg-emerald-200/90 text-emerald-950 border-emerald-100'
                              : isWrong
                                ? 'bg-rose-200/90 text-rose-950 border-rose-100'
                                : 'bg-white/90 text-slate-800 border-white/60 hover:bg-white'
                              }`}
                          >
                            {opt}
                          </motion.button>
                        );
                      })}

                      {activeResult && (
                        <div className="mt-1 text-right">
                          <p className={`inline-block rounded-2xl px-3 py-1.5 text-xs font-black ${activeResult.isCorrect ? 'bg-emerald-500/25 text-emerald-50' : 'bg-rose-500/25 text-rose-50'}`}>
                            {activeResult.isCorrect ? 'صح! ممتاز! ' : 'غلط حاول تاني '}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="relative mt-3.5 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => questionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/25 border border-white/30 text-white text-xs font-black transition kid-button drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]"
                    >
                      اختار سؤال تاني
                    </button>
                    <button
                      type="button"
                      onClick={() => focusTo(activeQuestion.locationId)}
                      className="px-3 py-1.5 rounded-full bg-white text-slate-800 hover:bg-slate-50 border border-white/60 text-xs font-black transition kid-button"
                    >
                      زووم تاني على المكان 
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="map-action-tabs mb-6 rounded-[24px] border-2 border-white/80 bg-white/90 p-3 shadow-xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {MAP_TAB_ITEMS.map((tab) => (
              <button
                key={`map-tab-${tab.id}`}
                type="button"
                onClick={() => handleActionTabClick(tab.id)}
                className={`px-3 py-2 rounded-2xl border text-sm font-black transition kid-button ${activeAction === tab.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
              >
                {tab.emoji} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {shouldShowBlankPractice && (
        <motion.section
          ref={practiceRef}
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.22 }}
          className="map-practice-board mb-6 rounded-[30px] border-4 border-blue-100 bg-gradient-to-b from-[#EAF7FF] via-[#F6FCFF] to-[#EEF5FF] p-4 md:p-5 shadow-xl interactive-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-right">
              <h3 className="text-2xl font-black text-slate-800"> الخريطة الصماء - اختبر نفسك</h3>
              <p className="text-sm font-bold text-slate-600 mt-1">
                اختار المكان المطلوب واضغط مكانه على الخريطة. تدريب سريع وسهل للطفل.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => pickNextBlankTarget(blankTargetId)}
                className="px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-black hover:bg-indigo-700 transition kid-button"
              >
                سؤال جديد 
              </button>
              <button
                type="button"
                onClick={resetBlankPractice}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 text-sm font-black hover:bg-slate-200 transition kid-button"
              >
                إعادة اللعب 
              </button>
            </div>
          </div>

          <div className="mt-4 flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setBlankCategory('all')}
              className={`px-3 py-2 rounded-full border text-sm font-black transition kid-button ${blankCategory === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
            >
              كل الأماكن 
            </button>
            {Object.entries(CATEGORY_META).map(([cat, meta]) => (
              <button
                key={`blank-${cat}`}
                type="button"
                onClick={() => setBlankCategory(cat)}
                className={`px-3 py-2 rounded-full border text-sm font-black transition kid-button ${blankCategory === cat
                  ? `bg-gradient-to-r ${meta.gradient} text-white border-white/30`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
              >
                {meta.emoji} {meta.label}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-right">
            <p className="text-xs md:text-sm font-black text-sky-900"> {blankGuideStep}</p>
          </div>

          <div className="mt-4 grid lg:grid-cols-[1fr_300px] gap-4">
            <div className="relative h-[350px] md:h-[420px] lg:h-[460px] rounded-[26px] border-4 border-white overflow-hidden shadow-lg bg-gradient-to-br from-sky-200 via-cyan-100 to-blue-200">
              <svg
                viewBox={`0 0 ${BLANK_MAP_VIEWBOX.width} ${BLANK_MAP_VIEWBOX.height}`}
                className="absolute inset-0 w-full h-full"
                preserveAspectRatio="none"
              >
                <rect width={BLANK_MAP_VIEWBOX.width} height={BLANK_MAP_VIEWBOX.height} fill="#A5DEF7" />
                <path d={blankMapPathMainland} fill="#F8E7B5" stroke="#9E6E34" strokeWidth="3.5" />
                <path d={blankMapPathSinai} fill="#F8E7B5" stroke="#9E6E34" strokeWidth="3.2" />
                <path
                  d="M 250 380 Q 260 280 240 200 Q 245 150 250 120 L 220 50 M 250 120 L 280 50"
                  fill="none"
                  stroke="#52B8EB"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </svg>

              <div className="absolute inset-0 m-4 md:m-6">
                {blankPool.map((location) => {
                  const { x, y } = getBlankMarkerPercentPosition(location);
                  const isTarget = blankTargetId === location.id;
                  const isWrongGuess = blankLastGuessId === location.id && !isTarget;
                  return (
                    <button
                      key={`blank-point-${location.id}`}
                      type="button"
                      onClick={() => handleBlankGuess(location)}
                      aria-label={`نقطة ${location.name}`}
                      className={`absolute w-11 h-11 md:w-12 md:h-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-lg transition kid-button ${isWrongGuess
                        ? 'bg-rose-500'
                        : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                      style={{ left: `${x}%`, top: `${y}%` }}
                      title="نقطة على الخريطة"
                    >
                      <span className="text-white text-base md:text-lg font-black">?</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[24px] bg-white/95 border border-slate-200 p-4 shadow">
              <p className="text-xs font-black text-slate-500">الجولة الحالية</p>
              <p className="text-2xl font-black text-slate-800 mt-1">{toArabicNumber(blankRound)}</p>

              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs font-black text-slate-500">سؤال الجولة:</p>
                <p className="text-base md:text-lg font-black text-slate-800 mt-1 leading-relaxed">
                  {blankActiveQuestion?.text || (blankTarget ? `${blankTarget.emoji} ${blankTarget.name}` : 'اختار قسم من فوق للبدء')}
                </p>
                {blankActiveQuestion && (
                  <span className="inline-flex mt-2 rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-1 text-[11px] font-black text-indigo-700">
                    نوع السؤال: {blankActiveQuestion.type}
                  </span>
                )}
                {blankTarget && (
                  <p className="mt-1 text-xs font-black text-slate-600">
                     تلميح سريع: {blankTarget.governorate}{blankTargetMeta ? `  ${blankTargetMeta.label}` : ''}
                  </p>
                )}
              </div>

              {blankQuestionOptions.length > 1 && (
                <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-2.5">
                  <p className="text-[11px] font-black text-slate-500 mb-1.5">أسئلة متنوعة لنفس المكان:</p>
                  <div className="grid gap-1.5">
                    {blankQuestionOptions.slice(0, 3).map((item) => (
                      <p key={item.id} className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 leading-relaxed">
                         {item.text}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={showBlankHint}
                  className="rounded-xl bg-cyan-100 border border-cyan-200 text-cyan-800 px-2.5 py-2 text-xs font-black hover:bg-cyan-200 transition kid-button"
                >
                   تلميح
                </button>
                <button
                  type="button"
                  onClick={() => pickNextBlankTarget(blankTargetId)}
                  className="rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-800 px-2.5 py-2 text-xs font-black hover:bg-indigo-200 transition kid-button"
                >
                   غير السؤال
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-black">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2 text-emerald-700">
                  صح: {toArabicNumber(blankScore)}
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2 text-amber-700">
                  محاولات: {toArabicNumber(blankAttempts)}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-black text-slate-500 mb-1">
                  <span>نسبة النجاح</span>
                  <span>{toArabicNumber(blankAccuracy)}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${blankAccuracy}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500"
                  />
                </div>
              </div>

              <p className={`mt-3 text-sm font-black leading-relaxed ${blankFeedback.startsWith('') ? 'text-emerald-700' : 'text-rose-700'}`}>
                {blankFeedback || 'اضغط على النقطة الصحيحة في الخريطة الصماء.'}
              </p>
            </div>
          </div>
        </motion.section>
        )}

        <motion.section
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.12 }}
          className="mb-6 grid lg:grid-cols-[1.1fr_1fr] gap-4"
        >
          <div className="rounded-[30px] bg-white/90 border-2 border-white shadow-xl p-5 interactive-card">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-black text-slate-800">مهمة اللعب الحالية</h3>
              <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-black">
                {activeQuestion ? (activeQuestion.kind === 'find' ? 'ابحث' : 'اختبر نفسك') : 'جاهز'}
              </span>
            </div>
            <p className="mt-3 text-base font-black text-slate-700 leading-relaxed">
              {activeQuestion ? activeQuestion.prompt : 'اضغط "سؤال عشوائي" علشان تبدأ المهمة.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleGuideAction('random')}
                className="px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-black hover:bg-indigo-700 transition kid-button"
              >
                سؤال عشوائي 
              </button>
              <button
                type="button"
                onClick={() => handleGuideAction('focus')}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 text-sm font-black hover:bg-slate-200 transition kid-button"
              >
                ورّيني المكان 
              </button>
              <button
                type="button"
                onClick={clearFocus}
                className="px-4 py-2 rounded-2xl bg-rose-100 text-rose-700 text-sm font-black hover:bg-rose-200 transition kid-button"
              >
                إلغاء
              </button>
            </div>
          </div>

          <div className="rounded-[30px] bg-white/90 border-2 border-white shadow-xl p-5 interactive-card">
            <h3 className="text-xl font-black text-slate-800">صنّف الأماكن بسرعة</h3>
            <p className="mt-1 text-sm font-bold text-slate-600">اختار نوع المورد، وبعدين افتح سؤال منه.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(CATEGORY_META).map(([cat, meta]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setQuestionCategory(cat);
                    setVisibleCount(18);
                    setGuideMessage(`تمام! دلوقتي بنلعب في قسم ${meta.label}.`);
                    scrollToSection('questions');
                  }}
                  className={`rounded-2xl border px-3 py-3 text-sm font-black transition kid-button ${questionCategory === cat
                    ? `bg-gradient-to-r ${meta.gradient} text-white border-white/30`
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  {meta.emoji} {meta.label}
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Questions */}
        <motion.div
          ref={questionsRef}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="map-question-board mb-12 bg-white/80 backdrop-blur-md rounded-[32px] p-6 md:p-8 border-2 border-white shadow-lg interactive-card gradient-border"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="text-right">
              <h3 className="text-2xl md:text-3xl font-black text-slate-800">أسئلة تحت الخريطة </h3>
              <p className="text-slate-600 font-bold mt-1">اضغط على سؤال وسيبه علينا: هنودّيك للمكان على طول!</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black">
                  تم الحل: {toArabicNumber(solvedQuestionsCount)}
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-black">
                  باقي: {toArabicNumber(remainingQuestions)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={pickRandomQuestion}
                className="px-5 py-2 rounded-full bg-indigo-600 text-white font-black hover:bg-indigo-700 transition glow-button kid-button"
              >
                سؤال عشوائي 
              </button>
              <button
                type="button"
                onClick={clearFocus}
                className="px-5 py-2 rounded-full bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
              >
                إلغاء التحديد
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setQuestionCategory('all'); setVisibleCount(18); }}
              className={`px-4 py-2 rounded-full border text-sm font-black transition kid-button ${questionCategory === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
            >
              الكل 
            </button>
            {Object.entries(CATEGORY_META).map(([cat, meta]) => (
              <button
                key={cat}
                type="button"
                onClick={() => { setQuestionCategory(cat); setVisibleCount(18); }}
                className={`px-4 py-2 rounded-full border text-sm font-black transition kid-button ${questionCategory === cat
                  ? `bg-gradient-to-r ${meta.gradient} text-white border-white/30`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
              >
                {meta.emoji} {meta.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleQuestions.map((q, index) => {
              const meta = CATEGORY_META[q.cat] || { label: 'الخريطة', emoji: '', gradient: 'from-slate-400 to-slate-600' };
              const solved = Boolean(questionResults[q.id]?.isCorrect);

              return (
                <motion.button
                  key={q.id}
                  type="button"
                  initial={{ opacity: 0, y: 20, rotateX: -90 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ delay: Math.min(0.35, index * 0.08), type: "spring", stiffness: 100, damping: 15 }}
                  whileHover={{ scale: 1.05, y: -4 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => openQuestion(q)}
                  className={`relative text-right rounded-[28px] p-4 border-2 shadow-lg overflow-hidden interactive-card stagger-item ${solved ? 'bg-emerald-50 border-emerald-200' : 'bg-white/90 border-white/70'}`}
                >
                  <div className={`absolute inset-0 opacity-15 bg-gradient-to-br ${meta.gradient}`} />

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-slate-900/10 border border-white/70 flex items-center justify-center text-2xl sparkle-effect">
                        {q.kind === 'quiz' ? '' : ''}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-600">
                          {meta.emoji} {meta.label}
                        </div>
                        <p className="mt-1 font-black text-slate-800 leading-snug line-clamp-3">{q.prompt}</p>
                        <p className="mt-1 text-xs font-bold text-slate-500 truncate">{q.locationName}</p>
                        {q.lessonTitle && (
                          <p className="mt-1 text-[11px] font-black text-indigo-500 truncate">{q.lessonTitle}</p>
                        )}
                      </div>
                    </div>

                    <div
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-black border ${solved
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                    >
                      {solved ? 'تم ' : 'ابدأ'}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {visibleCount < filteredQuestions.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((v) => v + 18)}
                className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-black hover:bg-indigo-700 transition kid-button"
              >
                عرض المزيد 
              </button>
            )}
            {visibleCount > 18 && (
              <button
                type="button"
                onClick={() => setVisibleCount(18)}
                className="px-6 py-3 rounded-2xl bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
              >
                إظهار أقل
              </button>
            )}
          </div>
        </motion.div>

            <section
              className="map-side-board bg-white/80 backdrop-blur-md rounded-[32px] p-6 border-2 border-white shadow-lg interactive-card gradient-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">استعد للاختبار</h3>
                  <p className="text-sm font-bold text-slate-600">اختبر نفسك بسؤال واحد سريع.</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleGuideAction('random')}
                    className="px-4 py-2 rounded-full bg-indigo-600 text-white font-black hover:bg-indigo-700 transition kid-button"
                  >
                    سؤال عشوائي
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGuideAction('focus')}
                    className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
                  >
                    زووم على المكان
                  </button>
                </div>
              </div>

              <div className="mt-4 grid md:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-black text-slate-500">السؤال الحالي</p>
                  <p className="mt-2 text-base font-black text-slate-800">
                    {activeQuestion ? activeQuestion.prompt : 'اضغط "سؤال عشوائي" لبدء التحدي.'}
                  </p>
                  {activeQuestion?.hint && (
                    <p className="mt-2 text-sm font-bold text-slate-600"> {activeQuestion.hint}</p>
                  )}
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-black text-slate-500">نتيجة الأسئلة</p>
                  <p className="mt-2 text-base font-black text-slate-800">
                    {toArabicNumber(solvedQuestionsCount)} من {toArabicNumber(curriculumFilteredQuestions.length)} سؤال تم حله
                  </p>
                  <div className="mt-3 h-3 rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${solvedPercent}%` }}
                      transition={{ duration: 0.6 }}
                      className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-violet-400"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section
              ref={conceptsRef}
              className="map-side-board bg-white/80 backdrop-blur-md rounded-[32px] p-6 border-2 border-white shadow-lg interactive-card gradient-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">مفاهيم الدرس</h3>
                  <p className="text-sm font-bold text-slate-600">مفتاح الخريطة وتقسيمات الدرس.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/lessons')}
                  className="px-4 py-2 rounded-full bg-amber-100 text-amber-700 font-black hover:bg-amber-200 transition kid-button"
                >
                  افتح الدروس
                </button>
              </div>

              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                {Object.entries(CATEGORY_META).map(([cat, meta]) => {
                  const count = curriculumFilteredLocations.filter((location) => location.cat === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setQuestionCategory(cat);
                        setVisibleCount(18);
                        setGuideMessage(`تم اختيار قسم ${meta.label}.`);
                        scrollToSection('questions');
                      }}
                      className={`text-right rounded-2xl border p-4 transition kid-button ${questionCategory === cat
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <p className="font-black">{meta.emoji} {meta.label}</p>
                      <p className={`text-sm font-bold mt-1 ${questionCategory === cat ? 'text-slate-200' : 'text-slate-500'}`}>
                        {toArabicNumber(count)} موقع
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="map-challenge-banner flex flex-col md:flex-row items-center justify-between bg-white/50 backdrop-blur-md rounded-[40px] p-8 border-4 border-white shadow-xl gap-6">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 bg-gradient-to-tr from-purple-500 to-indigo-600 rounded-3xl flex items-center justify-center text-4xl shadow-lg rotate-3 shrink-0">
                  
                </div>
                <div className="text-right">
                  <h3 className="text-2xl font-black text-slate-800">ألعاب التحدي</h3>
                  <p className="text-slate-500 font-bold">كل مكان تكتشفه بيفتحلك ألعاب جديدة!</p>
                </div>
              </div>
              <div className="flex gap-4 flex-wrap">
                <div className="px-6 py-3 bg-purple-100/50 text-purple-700 rounded-2xl font-black border border-purple-200">قريباً: تحدي السرعة </div>
                <div className="px-6 py-3 bg-blue-100 text-blue-700 rounded-2xl font-black border border-blue-200 shadow-sm">جاهز: اختبار المعلومات </div>
              </div>
            </div>
          </div>

          <aside className="map-right-rail space-y-4">
            <section className="map-info-panel bg-white/95 rounded-[30px] p-4 border-2 border-white shadow-xl interactive-card">
              <div className="rounded-2xl bg-gradient-to-r from-[#F9A825] to-[#F57F17] text-white px-4 py-3 shadow">
                <h3 className="text-2xl font-black">{highlightedLocation?.name || 'معلومة المكان'}</h3>
              </div>

              <div className="mt-3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {locationPreviewImage ? (
                  <img
                    src={locationPreviewImage}
                    alt={highlightedLocation?.name || 'صورة المكان'}
                    className="w-full h-36 object-cover"
                  />
                ) : (
                  <div className="h-36 flex items-center justify-center text-5xl bg-gradient-to-br from-sky-100 to-indigo-100">
                    {highlightedLocation?.emoji || ''}
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm font-black text-slate-700 leading-relaxed">
                {highlightedLocation?.characterDialog?.intro || 'اضغط على أي مكان في الخريطة لعرض التفاصيل.'}
              </p>

              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-sm font-black text-slate-800">استخدامات وأهمية:</p>
                <div className="mt-2 space-y-1">
                  {locationUses.length ? locationUses.map((item, idx) => (
                    <p key={`${item}-${idx}`} className="text-xs font-bold text-slate-600 leading-relaxed"> {item}</p>
                  )) : (
                    <p className="text-xs font-bold text-slate-500">اضغط مكان على الخريطة لعرض استخداماته.</p>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-black">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2 text-slate-700">
                  أماكن متبقية: {toArabicNumber(remainingLocations)}
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2 text-slate-700">
                  أسئلة متبقية: {toArabicNumber(remainingQuestions)}
                </div>
              </div>
            </section>

            <section className="map-command-panel bg-white/90 rounded-[30px] p-4 border border-white shadow-xl interactive-card">
              <h3 className="text-lg font-black text-slate-800 mb-3">لوحة الأوامر</h3>
              <div className="space-y-2">
                {ACTION_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleActionTabClick(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-black transition kid-button ${activeAction === item.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-lg">{item.emoji}</span>
                  </button>
                ))}
              </div>
            </section>

            <section ref={guideRef} className="map-guide-panel bg-white/90 rounded-[30px] p-4 md:p-6 border-2 border-blue-200 shadow-xl interactive-card">
              <h3 className="text-lg md:text-2xl font-black text-slate-800">🧭 المساعد الصغير</h3>
              <p className="mt-3 text-base md:text-lg font-bold text-slate-700 leading-relaxed">{guideMessage}</p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleGuideAction('random')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-indigo-600 text-white text-base md:text-lg font-black hover:bg-indigo-700 transition kid-button active:scale-95 shadow-lg"
                >
                  🎲 سؤال جديد
                </button>
                <button
                  type="button"
                  onClick={() => handleGuideAction('focus')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-slate-100 text-slate-700 text-base md:text-lg font-black hover:bg-slate-200 transition kid-button active:scale-95 shadow-lg"
                >
                  📍 ورّيني المكان
                </button>
                <button
                  type="button"
                  onClick={clearFocus}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-rose-100 text-rose-700 text-base md:text-lg font-black hover:bg-rose-200 transition kid-button active:scale-95 shadow-lg"
                >
                  ✕ ألغي التحديد
                </button>
                <button
                  type="button"
                  onClick={() => handleGuideAction('concepts')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-amber-100 text-amber-700 text-base md:text-lg font-black hover:bg-amber-200 transition kid-button active:scale-95 shadow-lg"
                >
                  📚 المفاهيم
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (highlightedLocation) setSelectedLocation(highlightedLocation);
                  }}
                  className="w-full px-3 py-2 rounded-2xl bg-emerald-100 text-emerald-700 text-sm font-black hover:bg-emerald-200 transition kid-button"
                >
                  افتح بطاقة المكان
                </button>
              </div>
            </section>

            <section className="map-profile-panel bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white rounded-[30px] p-4 shadow-xl border border-white/20">
              <h3 className="text-lg font-black">بياناتي التعليمية</h3>
              <p className="mt-2 text-sm font-bold">الطالب: {studentDisplayName}</p>
              <p className="mt-1 text-sm font-bold">الدروس المكتملة: {toArabicNumber(completedLessons.length)}</p>
              <p className="mt-1 text-sm font-bold">الأسئلة الصحيحة: {toArabicNumber(solvedQuestionsCount)}</p>
            </section>
          </aside>
        </div>
      </div>

      {/* Location Dialog */}
      <AnimatePresence>
        {selectedLocation && (
          <LocationDialog
            location={selectedLocation}
            onClose={() => setSelectedLocation(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

