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
  minerals: { label: 'Ø§Ù„Ù…Ø¹Ø§Ø¯Ù†', emoji: '', gradient: 'from-orange-500 to-rose-600' },
  energy: { label: 'Ø§Ù„Ø·Ø§Ù‚Ø©', emoji: '', gradient: 'from-amber-500 to-orange-600' },
  water: { label: 'Ø§Ù„Ù…ÙŠØ§Ù‡', emoji: '', gradient: 'from-sky-500 to-blue-600' },
  projects: { label: 'Ø§Ù„Ù…Ø´Ø±ÙˆØ¹Ø§Øª', emoji: '', gradient: 'from-violet-600 to-fuchsia-700' }
};

const ACTION_ITEMS = [
  { id: 'overview', label: 'Ø¨ÙŠØ§Ù†Ø§ØªÙŠ Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ©', emoji: '' },
  { id: 'map', label: 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '' },
  { id: 'questions', label: 'Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '' },
  { id: 'practice', label: 'Ø§Ø³ØªØ¹Ø¯ Ù„Ù„Ø§Ø®ØªØ¨Ø§Ø±', emoji: '' },
  { id: 'concepts', label: 'Ù…ÙØ§Ù‡ÙŠÙ… Ø§Ù„Ø¯Ø±Ø³', emoji: '' },
  { id: 'guide', label: 'Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„ØµØºÙŠØ±', emoji: '' }
];

const QUICK_STEPS = [
  { id: 'step-1', text: 'Ø§Ø®ØªØ§Ø± Ø³Ø¤Ø§Ù„' },
  { id: 'step-2', text: 'Ø§Ø¶ØºØ· Ù…ÙƒØ§Ù†Ù‡ Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©' },
  { id: 'step-3', text: 'Ø§ÙƒØ³Ø¨ Ù†Ù‚Ø§Ø·' }
];

const MAP_LEGEND_ITEMS = [
  { id: 'mineral', label: 'Ø°Ù‡Ø¨ ÙˆÙ…Ø¹Ø§Ø¯Ù†', icon: '' },
  { id: 'coal', label: 'ÙØ­Ù…', icon: '' },
  { id: 'petrol', label: 'Ø¨ØªØ±ÙˆÙ„ ÙˆØºØ§Ø²', icon: '' },
  { id: 'phosphate', label: 'ÙÙˆØ³ÙØ§Øª', icon: '' },
  { id: 'electric', label: 'Ø·Ø§Ù‚Ø© ÙƒÙ‡Ø±Ø¨Ø§Ø¦ÙŠØ©', icon: '' }
];

const MAP_TAB_ITEMS = [
  { id: 'map', label: 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '' },
  { id: 'questions', label: 'Ø§Ù„Ø§Ù‡ØªÙ…Ø§Ù…Ø§Øª', emoji: '' },
  { id: 'practice', label: 'Ø£Ù†Ø´Ø·Ø©', emoji: '' },
  { id: 'guide', label: 'Ù…ØºØ§Ù…Ø±Ø©', emoji: '' }
];

const CURRICULUM_SCOPE = {
  grade: {
    id: CURRICULUM_DATA.grade?.id || 'grade-5',
    label: CURRICULUM_DATA.grade?.label || 'Ø§Ù„ØµÙ Ø§Ù„Ø®Ø§Ù…Ø³ Ø§Ù„Ø§Ø¨ØªØ¯Ø§Ø¦ÙŠ'
  },
  term: {
    id: CURRICULUM_DATA.term?.id || 'term-1',
    label: CURRICULUM_DATA.term?.label || 'Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø§Ù„Ø£ÙˆÙ„'
  },
  unit: {
    id: CURRICULUM_DATA.unit?.id || `unit-${CURRICULUM_DATA.unit?.number || 1}`,
    number: CURRICULUM_DATA.unit?.number || 1,
    title: CURRICULUM_DATA.unit?.title || 'Ø§Ù„ÙˆØ­Ø¯Ø© Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ©'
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
    const meta = CATEGORY_META[loc.cat] || { label: 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '' };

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
      prompt: `Ù…Ù‡Ù…Ø© Ø³Ø±ÙŠØ¹Ø©: ÙÙŠÙ† ${loc.name} Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©ØŸ`,
      hint: `ØªÙ„Ù…ÙŠØ­: Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø© ${loc.governorate}`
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
    { id: 'find-location', type: 'Ù…ÙƒØ§Ù†ÙŠ', text: `ÙÙŠÙ† Ù…ÙƒØ§Ù† ${location.name} Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©ØŸ` },
    { id: 'find-gov', type: 'Ù…Ø­Ø§ÙØ¸Ø©', text: `Ø§Ø®ØªØ§Ø± Ù†Ù‚Ø·Ø© ${location.name} ÙÙŠ Ù…Ø­Ø§ÙØ¸Ø© ${location.governorate}.` }
  ];

  const quizVariants = (location.quiz || [])
    .slice(0, 3)
    .map((item, index) => ({
      id: `quiz-${index}`,
      type: 'Ù…Ø¹Ù„ÙˆÙ…Ø©',
      text: item?.question || `Ø³Ø¤Ø§Ù„ Ø¹Ù† ${location.name}`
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
  const [guideMessage, setGuideMessage] = useState('Ø§Ø¶ØºØ· "Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ" ÙˆØ¨Ø¹Ø¯Ù‡Ø§ Ø§Ø®ØªØ§Ø± Ø§Ù„Ù…ÙƒØ§Ù† Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©.');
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

  const studentDisplayName = playerName?.trim() ? playerName : 'Ø§Ù„Ø·Ø§Ù„Ø¨ Ø§Ù„Ø¨Ø·Ù„';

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
        label: 'Ø§Ù„ØµÙ',
        options: [
          { id: 'all', label: 'ÙƒÙ„ Ø§Ù„ØµÙÙˆÙ', emoji: '' },
          { id: CURRICULUM_SCOPE.grade.id, label: CURRICULUM_SCOPE.grade.label, emoji: '' }
        ]
      },
      {
        key: 'term',
        label: 'Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ',
        options: [
          { id: 'all', label: 'ÙƒÙ„ Ø§Ù„ÙØµÙˆÙ„', emoji: '' },
          { id: CURRICULUM_SCOPE.term.id, label: CURRICULUM_SCOPE.term.label, emoji: '' }
        ]
      },
      {
        key: 'unit',
        label: 'Ø§Ù„ÙˆØ­Ø¯Ø©',
        options: [
          { id: 'all', label: 'ÙƒÙ„ Ø§Ù„ÙˆØ­Ø¯Ø§Øª', emoji: '' },
          {
            id: CURRICULUM_SCOPE.unit.id,
            label: `Ø§Ù„ÙˆØ­Ø¯Ø© ${toArabicNumber(CURRICULUM_SCOPE.unit.number)}: ${CURRICULUM_SCOPE.unit.title}`,
            emoji: ''
          }
        ]
      },
      {
        key: 'lesson',
        label: 'Ø§Ù„Ø¯Ø±Ø³',
        options: [
          { id: 'all', label: 'ÙƒÙ„ Ø§Ù„Ø¯Ø±ÙˆØ³', emoji: '' },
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
    ? (CATEGORY_META[activeQuestion.cat] || { label: 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '', gradient: 'from-slate-400 to-slate-600' })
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
    
    // ØªÙØ§Ø¹Ù„ ØµÙˆØªÙŠ
    if (voiceEnabled) {
      speak(question.prompt, { channel: 'quiz-question', profile: 'child' });
    }
  };

  const pickRandomQuestion = () => {
    const pool = filteredQuestions.filter((q) => !questionResults[q.id]?.isCorrect);
    const candidates = pool.length ? pool : filteredQuestions;
    if (!candidates.length) {
      setGuideMessage('Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£Ø³Ø¦Ù„Ø© Ù…ØªØ§Ø­Ø© Ù…Ø¹ Ø§Ù„ÙÙ„Ø§ØªØ± Ø§Ù„Ø­Ø§Ù„ÙŠØ©. ØºÙŠÙ‘Ø± Ø§Ù„Ø¯Ø±Ø³ Ø£Ùˆ Ø§Ù„Ù‚Ø³Ù….');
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
        speak('Ø±Ø§Ø¦Ø¹! Ø¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø©! Ø¨Ø±Ø§ÙÙˆ!', { channel: 'quiz-feedback', profile: 'child' });
      }
    } else if (voiceEnabled) {
      speak('Ø­Ø§ÙˆÙ„ Ù…Ø±Ø© Ø£Ø®Ø±Ù‰ØŒ ÙÙƒØ± Ø´ÙˆÙŠØ©!', { channel: 'quiz-feedback', profile: 'child' });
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
    
    // ØªØ´ØºÙŠÙ„ ØµÙˆØª Ø§Ù„Ù…Ø¹Ù„Ù…
    if (soundEnabled) {
      playLandmarkSound(location, { soundEnabled, volume: 0.15 });
    }
    
    // ØªÙØ§Ø¹Ù„ ØµÙˆØªÙŠ Ù…Ø¹ Ø§Ù„Ø·ÙÙ„
    if (voiceEnabled) {
      speak(`Ø§ÙƒØªØ´ÙØª ${location.name}! ${location.characterDialog?.intro || 'Ù…ÙƒØ§Ù† Ø±Ø§Ø¦Ø¹!'}`, {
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
          speak('Ù…Ù…ØªØ§Ø²! Ø¥Ø¬Ø§Ø¨Ø© ØµØ­ÙŠØ­Ø©! ÙƒØ³Ø¨Øª Ù†Ù‚Ø§Ø·!', { channel: 'quiz-feedback', profile: 'child' });
        }
      } else if (voiceEnabled) {
        speak('Ø­Ø§ÙˆÙ„ Ù…Ø±Ø© Ø£Ø®Ø±Ù‰ØŒ Ø£Ù†Øª Ù‚Ø±ÙŠØ¨!', { channel: 'quiz-feedback', profile: 'child' });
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
      setBlankFeedback(` Ù…Ù…ØªØ§Ø² ÙŠØ§ Ø¨Ø·Ù„! Ù…ÙƒØ§Ù† ${location.name} ØµØ­.`);
      burstConfetti();
      if (voiceEnabled) {
        speak(`Ù…Ù…ØªØ§Ø²! ${location.name} ØµØ­! ÙƒØ³Ø¨Øª Ù†Ù‚Ø§Ø·!`, { channel: 'quiz-feedback', profile: 'child' });
      }
      pickNextBlankTarget(location.id);
      return;
    }

    setBlankFeedback(` Ø­Ø§ÙˆÙ„ ØªØ§Ù†ÙŠ. ${location.name} Ù…Ø´ Ù‡Ùˆ Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨. ØªÙ„Ù…ÙŠØ­: Ø¯ÙˆØ± ÙÙŠ ${blankTarget?.governorate || 'Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©'}.`);
    if (voiceEnabled) {
      speak(`Ø­Ø§ÙˆÙ„ Ù…Ø±Ø© Ø£Ø®Ø±Ù‰. ${location.name} Ù…Ø´ Ù‡Ùˆ Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨.`, { channel: 'quiz-feedback', profile: 'child' });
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
      ` ØªÙ„Ù…ÙŠØ­: Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ ÙÙŠ ${blankTarget.governorate}${blankTargetMeta ? ` (${blankTargetMeta.label})` : ''}.`
    );
  };

  const blankGuideStep = useMemo(() => {
    if (!blankTarget) return '1) Ø§Ø®ØªØ§Ø± Ù‚Ø³Ù…. 2) Ø§Ø¶ØºØ· "Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯". 3) Ø§Ø®ØªØ§Ø± Ø§Ù„Ù†Ù‚Ø·Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©.';
    if (!blankAttempts) return 'Ø§Ù‚Ø±Ø£ Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ Ø«Ù… Ø§Ø¶ØºØ· Ù†Ù‚Ø·Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©.';
    if (blankFeedback.startsWith('')) return 'Ù…Ù…ØªØ§Ø²! Ø§Ù†ØªÙ‚Ù„ Ù„Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„ØªØ§Ù„ÙŠ ÙˆØ­Ø§ÙˆÙ„ Ù…Ø±Ø© ÙƒÙ…Ø§Ù†.';
    return 'Ø­Ø§ÙˆÙ„ ØªØ§Ù†ÙŠ Ø¨Ù‡Ø¯ÙˆØ¡ Ø£Ùˆ Ø§Ø³ØªØ®Ø¯Ù… Ø²Ø± ØªÙ„Ù…ÙŠØ­.';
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
        text: 'Ø§Ø¨Ø¯Ø£ Ø¨Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠØŒ ÙˆØ¨Ø¹Ø¯Ù‡Ø§ Ø§Ø¶ØºØ· Ø§Ù„Ù…ÙƒØ§Ù† Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©.'
      };
    }

    if (activeQuestion.kind === 'find' && !activeResult) {
      return {
        emoji: '',
        text: `Ø¯ÙˆØ± Ø¹Ù„Ù‰: ${activeQuestion.locationName} Ø«Ù… Ø§Ø¶ØºØ· Ø§Ù„Ø¹Ù„Ø§Ù…Ø©.`
      };
    }

    if (activeQuestion.kind === 'quiz' && !activeResult) {
      return {
        emoji: '',
        text: 'Ø§Ø®ØªØ§Ø± Ø¥Ø¬Ø§Ø¨Ø© ÙˆØ§Ø­Ø¯Ø© Ù…Ù† Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø­Ø§Ù„ÙŠ.'
      };
    }

    if (activeResult?.isCorrect) {
      return {
        emoji: '',
        text: 'Ù…Ù…ØªØ§Ø²! Ø§Ø®ØªØ§Ø± Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯ ÙˆÙƒÙ…Ù„ Ø¬Ù…Ø¹ Ø§Ù„Ù†Ù‚Ø§Ø·.'
      };
    }

    return {
      emoji: '',
      text: 'Ø¬Ø±Ø¨ ØªØ§Ù†ÙŠØŒ Ø£Ù†Øª Ù‚Ø±ÙŠØ¨ Ø¬Ø¯Ø§Ù‹ Ù…Ù† Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø§Ù„ØµØ­.'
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
    if (activeCategoryMeta?.label) return `Ø±Ø­Ù„Ø© ${activeCategoryMeta.label}`;
    return 'Ø§Ø³ØªÙƒØ´Ù ÙƒÙ†ÙˆØ² Ù…ØµØ± Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©';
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
      setGuideMessage('ØªÙ… Ø§Ø®ØªÙŠØ§Ø± Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ. Ø¨Øµ Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø© ÙˆØ§Ø¶ØºØ· Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„ØµØ­ÙŠØ­.');
      scrollToSection('map');
      return;
    }

    if (type === 'focus') {
      if (!activeQuestion?.locationId) {
        setGuideMessage('Ø§Ø®ØªØ§Ø± Ø³Ø¤Ø§Ù„ Ø§Ù„Ø£ÙˆÙ„ØŒ ÙˆØ¨Ø¹Ø¯Ù‡Ø§ Ù‡Ù†Ø¹Ù…Ù„ Ø²ÙˆÙˆÙ… Ø¹Ù„Ù‰ Ù…ÙƒØ§Ù†Ù‡.');
        return;
      }
      focusTo(activeQuestion.locationId);
      setGuideMessage('Ø¹Ù…Ù„Øª Ø²ÙˆÙˆÙ… Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ ');
      scrollToSection('map');
      return;
    }

    if (type === 'practice') {
      setGuideMessage('Ø§Ø¨Ø¯Ø£ Ø¨Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø®Ø±ÙŠØ·Ø© Ù…Ù† Ù‚Ø³Ù… "Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø®Ø±ÙŠØ·Ø©" ØªØ­Øª.');
      openBlankPractice('practice');
      return;
    }

    if (type === 'concepts') {
      setGuideMessage('Ø±Ø§Ø¬Ø¹ Ù…ÙØ§Ù‡ÙŠÙ… Ø§Ù„Ø¯Ø±Ø³ Ù…Ù† Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„Ù…ÙØ§Ù‡ÙŠÙ….');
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
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/home')}
                  className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow kid-button active:scale-95 transition-transform"
                  title="Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©"
                >
                  <House size={28} weight="fill" />
                </button>
                <div className="md:min-w-[170px]">
                  <div className="flex items-center justify-between text-xs font-black text-slate-700 mb-1">
                    <span>ØªÙ‚Ø¯Ù…ÙŠ</span>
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGuideMessage('Ø§Ø®ØªØ§Ø± Ø³Ø¤Ø§Ù„ Ù…Ù† ØªØ­Øª Ø«Ù… Ø§Ø¶ØºØ· Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ù†Ø§Ø³Ø¨ Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©.');
                    scrollToSection('guide');
                  }}
                  className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-emerald-600 text-white font-black flex items-center justify-center kid-button active:scale-95 transition-transform"
                  title="Ù…Ø³Ø§Ø¹Ø¯Ø©"
                >
                  <Question size={28} weight="bold" />
                </button>
                <h1 className="text-xl md:text-3xl font-black text-slate-800">{mapLessonTitle}</h1>
              </div>
            </div>

            <div className="mt-3 flex gap-2 flex-wrap hidden md:flex">
              <span className="px-4 py-2 rounded-full bg-sky-100 text-sky-700 text-xs md:text-sm font-black">Ø§Ù„Ø·Ø§Ù„Ø¨: {studentDisplayName}</span>
              <span className="px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-xs md:text-sm font-black">Ø§Ù„ØµÙ: {CURRICULUM_SCOPE.grade.label}</span>
              <span className="px-4 py-2 rounded-full bg-amber-100 text-amber-700 text-xs md:text-sm font-black">
                Ø§Ù„ÙˆØ­Ø¯Ø©: {toArabicNumber(CURRICULUM_SCOPE.unit.number)}
              </span>
              <span className="px-4 py-2 rounded-full bg-pink-100 text-pink-700 text-xs md:text-sm font-black">
                {selectedLessonMeta ? `${selectedLessonMeta.title}` : 'ÙƒÙ„ Ø§Ù„Ø¯Ø±ÙˆØ³'}
              </span>
            </div>

            <div className="mt-2 md:mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-2 md:p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black text-slate-600">âœ¨ Ø§Ø®ØªØ§Ø± Ø§Ù„Ø¯Ø±Ø³</p>
                <span className="text-xs font-black text-slate-500">
                  {toArabicNumber(curriculumFilteredLocations.length)} Ù…ÙˆÙ‚Ø¹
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
              <p className="text-xs font-black text-amber-950 opacity-80">Ù†Ù‚Ø§Ø·ÙŠ</p>
              <p className="text-2xl md:text-3xl font-black text-amber-950">{toArabicNumber(totalPoints)}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-300 to-purple-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-purple-950 opacity-80">Ù…Ø³ØªÙˆØ§ÙŠ</p>
              <p className="text-2xl md:text-3xl font-black text-purple-950">{toArabicNumber(currentLevel)}</p>
            </div>
            <div className="bg-gradient-to-br from-cyan-300 to-cyan-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-cyan-950 opacity-80">Ø²ÙŠØ§Ø±Ø§Øª</p>
              <p className="text-2xl md:text-3xl font-black text-cyan-950">{toArabicNumber(visitedCount)}</p>
            </div>
            <div className="bg-gradient-to-br from-green-300 to-green-400 rounded-2xl p-3 md:p-4 border-2 border-white shadow-lg text-center">
              <p className="text-xs font-black text-green-950 opacity-80">Ø§Ù„ØªÙ‚Ø¯Ù…</p>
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
                <p className="text-base md:text-lg font-black opacity-95">ðŸ‘‰ Ø§Ù„Ø®Ø·ÙˆØ© Ø§Ù„Ø¬Ø§ÙŠØ©:</p>
                <p className="text-lg md:text-2xl font-black mt-2 leading-relaxed">{nextStep.emoji} {nextStep.text}</p>
              </div>
              <div className="flex gap-3 flex-col sm:flex-row w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => handleGuideAction('random')}
                  className="px-5 md:px-6 py-3 md:py-4 rounded-2xl bg-white text-indigo-700 font-black text-base md:text-lg hover:bg-indigo-50 transition kid-button active:scale-95 shadow-lg"
                >
                  ðŸŽ² Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('questions')}
                  className="px-5 md:px-6 py-3 md:py-4 rounded-2xl bg-black/30 hover:bg-black/40 text-white font-black text-base md:text-lg transition kid-button active:scale-95 border-2 border-white/50"
                >
                  ðŸ“‹ ÙƒÙ„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø©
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
              ðŸ‘£ {toArabicNumber(visitedCount)} Ø²ÙŠØ§Ø±Ø©
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/95 text-slate-700 text-xs md:text-sm font-black shadow-lg border-2 border-slate-200">
              â“ {toArabicNumber(solvedQuestionsCount)} Ø³Ø¤Ø§Ù„
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/95 text-slate-700 text-xs md:text-sm font-black shadow-lg border-2 border-slate-200">
              ðŸ“ {toArabicNumber(curriculumFilteredLocations.length)} Ù…ÙˆÙ‚Ø¹
            </span>
          </div>

          <div className="map-stage-legend absolute bottom-3 left-3 md:bottom-4 md:left-4 z-40 w-[220px] md:w-[240px] max-w-[52vw] rounded-3xl border-[3px] border-white bg-white/98 p-3 md:p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="text-sm md:text-base font-black text-slate-800">ðŸ—ºï¸ Ù…ÙØªØ§Ø­ Ø§Ù„Ø®Ø±ÙŠØ·Ø©</h4>
              <button
                type="button"
                onClick={() => scrollToSection('concepts')}
                className="w-7 h-7 md:w-8 md:h-8 rounded-xl bg-indigo-100 text-indigo-600 text-sm font-black hover:bg-indigo-200 transition kid-button active:scale-95"
                title="Ø§ÙØªØ­ Ù…ÙØ§Ù‡ÙŠÙ… Ø§Ù„Ø¯Ø±Ø³"
              >
                ðŸ“š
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
                          {activeMeta?.label || 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©'}  {activeQuestion.locationName}
                        </div>
                        {activeQuestion.lessonTitle && (
                          <div className="text-[11px] font-black text-white/90 mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                            {activeQuestion.lessonTitle}
                          </div>
                        )}
                        <h3 className="text-white font-black text-sm md:text-base leading-snug mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">{activeQuestion.prompt}</h3>
                        <p className="text-xs font-bold text-white mt-1 drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">Ø§Ù„Ù…Ø­Ø§ÙØ¸Ø©: {activeQuestion.governorate}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearFocus}
                      className="w-10 h-10 rounded-2xl bg-white/25 hover:bg-white/35 border border-white/30 text-white font-black transition kid-button"
                      title="Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø³Ø¤Ø§Ù„"
                    >
                      
                    </button>
                  </div>

                  {activeQuestion.hint && (
                    <div className="relative mt-2.5 bg-black/20 border border-white/25 rounded-2xl p-2.5 text-right text-white backdrop-blur-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                      <span className="text-xs font-black">ØªÙ„Ù…ÙŠØ­:</span> <span className="text-xs font-bold">{activeQuestion.hint}</span>
                    </div>
                  )}

                  {activeQuestion.kind === 'find' ? (
                    <div className="relative mt-2.5 bg-black/20 border border-white/25 rounded-2xl p-2.5 text-right text-white backdrop-blur-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.35)]">
                      <p className="text-xs font-black">Ø§Ù„Ø®Ø·ÙˆØ© Ø§Ù„Ø¬Ø§ÙŠØ©:</p>
                      <p className="text-xs font-bold">Ø¯ÙˆØ± Ø¹Ù„Ù‰ Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù„ÙŠ Ø¨ØªÙ„Ù…Ø¹  ÙˆØ§Ø¶ØºØ· Ø¹Ù„ÙŠÙ‡Ø§ Ø¹Ø´Ø§Ù† ØªÙƒØ³Ø¨!</p>
                      {activeResult && (
                        <p className={`mt-2 inline-block rounded-2xl px-3 py-1.5 text-xs font-black ${activeResult.isCorrect ? 'bg-emerald-500/25 text-emerald-50' : 'bg-rose-500/25 text-rose-50'}`}>
                          {activeResult.isCorrect ? 'ØµØ­! Ø¨Ø±Ø§ÙÙˆ ÙŠØ§ Ø¨Ø·Ù„! ' : 'Ø¬Ø±Ø¨ Ø¹Ù„Ø§Ù…Ø© ØªØ§Ù†ÙŠØ© Ø§Ù†Øª Ù‚Ø±ÙŠØ¨! '}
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
                            {activeResult.isCorrect ? 'ØµØ­! Ù…Ù…ØªØ§Ø²! ' : 'ØºÙ„Ø· Ø­Ø§ÙˆÙ„ ØªØ§Ù†ÙŠ '}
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
                      Ø§Ø®ØªØ§Ø± Ø³Ø¤Ø§Ù„ ØªØ§Ù†ÙŠ
                    </button>
                    <button
                      type="button"
                      onClick={() => focusTo(activeQuestion.locationId)}
                      className="px-3 py-1.5 rounded-full bg-white text-slate-800 hover:bg-slate-50 border border-white/60 text-xs font-black transition kid-button"
                    >
                      Ø²ÙˆÙˆÙ… ØªØ§Ù†ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙƒØ§Ù† 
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
              <h3 className="text-2xl font-black text-slate-800"> Ø§Ù„Ø®Ø±ÙŠØ·Ø© Ø§Ù„ØµÙ…Ø§Ø¡ - Ø§Ø®ØªØ¨Ø± Ù†ÙØ³Ùƒ</h3>
              <p className="text-sm font-bold text-slate-600 mt-1">
                Ø§Ø®ØªØ§Ø± Ø§Ù„Ù…ÙƒØ§Ù† Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ ÙˆØ§Ø¶ØºØ· Ù…ÙƒØ§Ù†Ù‡ Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©. ØªØ¯Ø±ÙŠØ¨ Ø³Ø±ÙŠØ¹ ÙˆØ³Ù‡Ù„ Ù„Ù„Ø·ÙÙ„.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => pickNextBlankTarget(blankTargetId)}
                className="px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-black hover:bg-indigo-700 transition kid-button"
              >
                Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯ 
              </button>
              <button
                type="button"
                onClick={resetBlankPractice}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 text-sm font-black hover:bg-slate-200 transition kid-button"
              >
                Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù„Ø¹Ø¨ 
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
              ÙƒÙ„ Ø§Ù„Ø£Ù…Ø§ÙƒÙ† 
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
                      aria-label={`Ù†Ù‚Ø·Ø© ${location.name}`}
                      className={`absolute w-11 h-11 md:w-12 md:h-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-lg transition kid-button ${isWrongGuess
                        ? 'bg-rose-500'
                        : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                      style={{ left: `${x}%`, top: `${y}%` }}
                      title="Ù†Ù‚Ø·Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø©"
                    >
                      <span className="text-white text-base md:text-lg font-black">?</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[24px] bg-white/95 border border-slate-200 p-4 shadow">
              <p className="text-xs font-black text-slate-500">Ø§Ù„Ø¬ÙˆÙ„Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©</p>
              <p className="text-2xl font-black text-slate-800 mt-1">{toArabicNumber(blankRound)}</p>

              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs font-black text-slate-500">Ø³Ø¤Ø§Ù„ Ø§Ù„Ø¬ÙˆÙ„Ø©:</p>
                <p className="text-base md:text-lg font-black text-slate-800 mt-1 leading-relaxed">
                  {blankActiveQuestion?.text || (blankTarget ? `${blankTarget.emoji} ${blankTarget.name}` : 'Ø§Ø®ØªØ§Ø± Ù‚Ø³Ù… Ù…Ù† ÙÙˆÙ‚ Ù„Ù„Ø¨Ø¯Ø¡')}
                </p>
                {blankActiveQuestion && (
                  <span className="inline-flex mt-2 rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-1 text-[11px] font-black text-indigo-700">
                    Ù†ÙˆØ¹ Ø§Ù„Ø³Ø¤Ø§Ù„: {blankActiveQuestion.type}
                  </span>
                )}
                {blankTarget && (
                  <p className="mt-1 text-xs font-black text-slate-600">
                     ØªÙ„Ù…ÙŠØ­ Ø³Ø±ÙŠØ¹: {blankTarget.governorate}{blankTargetMeta ? `  ${blankTargetMeta.label}` : ''}
                  </p>
                )}
              </div>

              {blankQuestionOptions.length > 1 && (
                <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-2.5">
                  <p className="text-[11px] font-black text-slate-500 mb-1.5">Ø£Ø³Ø¦Ù„Ø© Ù…ØªÙ†ÙˆØ¹Ø© Ù„Ù†ÙØ³ Ø§Ù„Ù…ÙƒØ§Ù†:</p>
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
                   ØªÙ„Ù…ÙŠØ­
                </button>
                <button
                  type="button"
                  onClick={() => pickNextBlankTarget(blankTargetId)}
                  className="rounded-xl bg-indigo-100 border border-indigo-200 text-indigo-800 px-2.5 py-2 text-xs font-black hover:bg-indigo-200 transition kid-button"
                >
                   ØºÙŠØ± Ø§Ù„Ø³Ø¤Ø§Ù„
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-black">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2 text-emerald-700">
                  ØµØ­: {toArabicNumber(blankScore)}
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2 text-amber-700">
                  Ù…Ø­Ø§ÙˆÙ„Ø§Øª: {toArabicNumber(blankAttempts)}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-black text-slate-500 mb-1">
                  <span>Ù†Ø³Ø¨Ø© Ø§Ù„Ù†Ø¬Ø§Ø­</span>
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
                {blankFeedback || 'Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø§Ù„Ù†Ù‚Ø·Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© ÙÙŠ Ø§Ù„Ø®Ø±ÙŠØ·Ø© Ø§Ù„ØµÙ…Ø§Ø¡.'}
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
              <h3 className="text-xl font-black text-slate-800">Ù…Ù‡Ù…Ø© Ø§Ù„Ù„Ø¹Ø¨ Ø§Ù„Ø­Ø§Ù„ÙŠØ©</h3>
              <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-black">
                {activeQuestion ? (activeQuestion.kind === 'find' ? 'Ø§Ø¨Ø­Ø«' : 'Ø§Ø®ØªØ¨Ø± Ù†ÙØ³Ùƒ') : 'Ø¬Ø§Ù‡Ø²'}
              </span>
            </div>
            <p className="mt-3 text-base font-black text-slate-700 leading-relaxed">
              {activeQuestion ? activeQuestion.prompt : 'Ø§Ø¶ØºØ· "Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ" Ø¹Ù„Ø´Ø§Ù† ØªØ¨Ø¯Ø£ Ø§Ù„Ù…Ù‡Ù…Ø©.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleGuideAction('random')}
                className="px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-black hover:bg-indigo-700 transition kid-button"
              >
                Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ 
              </button>
              <button
                type="button"
                onClick={() => handleGuideAction('focus')}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 text-sm font-black hover:bg-slate-200 transition kid-button"
              >
                ÙˆØ±Ù‘ÙŠÙ†ÙŠ Ø§Ù„Ù…ÙƒØ§Ù† 
              </button>
              <button
                type="button"
                onClick={clearFocus}
                className="px-4 py-2 rounded-2xl bg-rose-100 text-rose-700 text-sm font-black hover:bg-rose-200 transition kid-button"
              >
                Ø¥Ù„ØºØ§Ø¡
              </button>
            </div>
          </div>

          <div className="rounded-[30px] bg-white/90 border-2 border-white shadow-xl p-5 interactive-card">
            <h3 className="text-xl font-black text-slate-800">ØµÙ†Ù‘Ù Ø§Ù„Ø£Ù…Ø§ÙƒÙ† Ø¨Ø³Ø±Ø¹Ø©</h3>
            <p className="mt-1 text-sm font-bold text-slate-600">Ø§Ø®ØªØ§Ø± Ù†ÙˆØ¹ Ø§Ù„Ù…ÙˆØ±Ø¯ØŒ ÙˆØ¨Ø¹Ø¯ÙŠÙ† Ø§ÙØªØ­ Ø³Ø¤Ø§Ù„ Ù…Ù†Ù‡.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(CATEGORY_META).map(([cat, meta]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setQuestionCategory(cat);
                    setVisibleCount(18);
                    setGuideMessage(`ØªÙ…Ø§Ù…! Ø¯Ù„ÙˆÙ‚ØªÙŠ Ø¨Ù†Ù„Ø¹Ø¨ ÙÙŠ Ù‚Ø³Ù… ${meta.label}.`);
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
              <h3 className="text-2xl md:text-3xl font-black text-slate-800">Ø£Ø³Ø¦Ù„Ø© ØªØ­Øª Ø§Ù„Ø®Ø±ÙŠØ·Ø© </h3>
              <p className="text-slate-600 font-bold mt-1">Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø³Ø¤Ø§Ù„ ÙˆØ³ÙŠØ¨Ù‡ Ø¹Ù„ÙŠÙ†Ø§: Ù‡Ù†ÙˆØ¯Ù‘ÙŠÙƒ Ù„Ù„Ù…ÙƒØ§Ù† Ø¹Ù„Ù‰ Ø·ÙˆÙ„!</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black">
                  ØªÙ… Ø§Ù„Ø­Ù„: {toArabicNumber(solvedQuestionsCount)}
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-black">
                  Ø¨Ø§Ù‚ÙŠ: {toArabicNumber(remainingQuestions)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={pickRandomQuestion}
                className="px-5 py-2 rounded-full bg-indigo-600 text-white font-black hover:bg-indigo-700 transition glow-button kid-button"
              >
                Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ 
              </button>
              <button
                type="button"
                onClick={clearFocus}
                className="px-5 py-2 rounded-full bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
              >
                Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ØªØ­Ø¯ÙŠØ¯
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
              Ø§Ù„ÙƒÙ„ 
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
              const meta = CATEGORY_META[q.cat] || { label: 'Ø§Ù„Ø®Ø±ÙŠØ·Ø©', emoji: '', gradient: 'from-slate-400 to-slate-600' };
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
                      {solved ? 'ØªÙ… ' : 'Ø§Ø¨Ø¯Ø£'}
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
                Ø¹Ø±Ø¶ Ø§Ù„Ù…Ø²ÙŠØ¯ 
              </button>
            )}
            {visibleCount > 18 && (
              <button
                type="button"
                onClick={() => setVisibleCount(18)}
                className="px-6 py-3 rounded-2xl bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
              >
                Ø¥Ø¸Ù‡Ø§Ø± Ø£Ù‚Ù„
              </button>
            )}
          </div>
        </motion.div>

            <section
              className="map-side-board bg-white/80 backdrop-blur-md rounded-[32px] p-6 border-2 border-white shadow-lg interactive-card gradient-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">Ø§Ø³ØªØ¹Ø¯ Ù„Ù„Ø§Ø®ØªØ¨Ø§Ø±</h3>
                  <p className="text-sm font-bold text-slate-600">Ø§Ø®ØªØ¨Ø± Ù†ÙØ³Ùƒ Ø¨Ø³Ø¤Ø§Ù„ ÙˆØ§Ø­Ø¯ Ø³Ø±ÙŠØ¹.</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleGuideAction('random')}
                    className="px-4 py-2 rounded-full bg-indigo-600 text-white font-black hover:bg-indigo-700 transition kid-button"
                  >
                    Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGuideAction('focus')}
                    className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 font-black hover:bg-slate-200 transition kid-button"
                  >
                    Ø²ÙˆÙˆÙ… Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙƒØ§Ù†
                  </button>
                </div>
              </div>

              <div className="mt-4 grid md:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-black text-slate-500">Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø­Ø§Ù„ÙŠ</p>
                  <p className="mt-2 text-base font-black text-slate-800">
                    {activeQuestion ? activeQuestion.prompt : 'Ø§Ø¶ØºØ· "Ø³Ø¤Ø§Ù„ Ø¹Ø´ÙˆØ§Ø¦ÙŠ" Ù„Ø¨Ø¯Ø¡ Ø§Ù„ØªØ­Ø¯ÙŠ.'}
                  </p>
                  {activeQuestion?.hint && (
                    <p className="mt-2 text-sm font-bold text-slate-600"> {activeQuestion.hint}</p>
                  )}
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-black text-slate-500">Ù†ØªÙŠØ¬Ø© Ø§Ù„Ø£Ø³Ø¦Ù„Ø©</p>
                  <p className="mt-2 text-base font-black text-slate-800">
                    {toArabicNumber(solvedQuestionsCount)} Ù…Ù† {toArabicNumber(curriculumFilteredQuestions.length)} Ø³Ø¤Ø§Ù„ ØªÙ… Ø­Ù„Ù‡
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
                  <h3 className="text-2xl font-black text-slate-800">Ù…ÙØ§Ù‡ÙŠÙ… Ø§Ù„Ø¯Ø±Ø³</h3>
                  <p className="text-sm font-bold text-slate-600">Ù…ÙØªØ§Ø­ Ø§Ù„Ø®Ø±ÙŠØ·Ø© ÙˆØªÙ‚Ø³ÙŠÙ…Ø§Øª Ø§Ù„Ø¯Ø±Ø³.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/lessons')}
                  className="px-4 py-2 rounded-full bg-amber-100 text-amber-700 font-black hover:bg-amber-200 transition kid-button"
                >
                  Ø§ÙØªØ­ Ø§Ù„Ø¯Ø±ÙˆØ³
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
                        setGuideMessage(`ØªÙ… Ø§Ø®ØªÙŠØ§Ø± Ù‚Ø³Ù… ${meta.label}.`);
                        scrollToSection('questions');
                      }}
                      className={`text-right rounded-2xl border p-4 transition kid-button ${questionCategory === cat
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                      <p className="font-black">{meta.emoji} {meta.label}</p>
                      <p className={`text-sm font-bold mt-1 ${questionCategory === cat ? 'text-slate-200' : 'text-slate-500'}`}>
                        {toArabicNumber(count)} Ù…ÙˆÙ‚Ø¹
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
                  <h3 className="text-2xl font-black text-slate-800">Ø£Ù„Ø¹Ø§Ø¨ Ø§Ù„ØªØ­Ø¯ÙŠ</h3>
                  <p className="text-slate-500 font-bold">ÙƒÙ„ Ù…ÙƒØ§Ù† ØªÙƒØªØ´ÙÙ‡ Ø¨ÙŠÙØªØ­Ù„Ùƒ Ø£Ù„Ø¹Ø§Ø¨ Ø¬Ø¯ÙŠØ¯Ø©!</p>
                </div>
              </div>
              <div className="flex gap-4 flex-wrap">
                <div className="px-6 py-3 bg-purple-100/50 text-purple-700 rounded-2xl font-black border border-purple-200">Ù‚Ø±ÙŠØ¨Ø§Ù‹: ØªØ­Ø¯ÙŠ Ø§Ù„Ø³Ø±Ø¹Ø© </div>
                <div className="px-6 py-3 bg-blue-100 text-blue-700 rounded-2xl font-black border border-blue-200 shadow-sm">Ø¬Ø§Ù‡Ø²: Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª </div>
              </div>
            </div>
          </div>

          <aside className="map-right-rail space-y-4">
            <section className="map-info-panel bg-white/95 rounded-[30px] p-4 border-2 border-white shadow-xl interactive-card">
              <div className="rounded-2xl bg-gradient-to-r from-[#F9A825] to-[#F57F17] text-white px-4 py-3 shadow">
                <h3 className="text-2xl font-black">{highlightedLocation?.name || 'Ù…Ø¹Ù„ÙˆÙ…Ø© Ø§Ù„Ù…ÙƒØ§Ù†'}</h3>
              </div>

              <div className="mt-3 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {locationPreviewImage ? (
                  <img
                    src={locationPreviewImage}
                    alt={highlightedLocation?.name || 'ØµÙˆØ±Ø© Ø§Ù„Ù…ÙƒØ§Ù†'}
                    className="w-full h-36 object-cover"
                  />
                ) : (
                  <div className="h-36 flex items-center justify-center text-5xl bg-gradient-to-br from-sky-100 to-indigo-100">
                    {highlightedLocation?.emoji || ''}
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm font-black text-slate-700 leading-relaxed">
                {highlightedLocation?.characterDialog?.intro || 'Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø£ÙŠ Ù…ÙƒØ§Ù† ÙÙŠ Ø§Ù„Ø®Ø±ÙŠØ·Ø© Ù„Ø¹Ø±Ø¶ Ø§Ù„ØªÙØ§ØµÙŠÙ„.'}
              </p>

              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-sm font-black text-slate-800">Ø§Ø³ØªØ®Ø¯Ø§Ù…Ø§Øª ÙˆØ£Ù‡Ù…ÙŠØ©:</p>
                <div className="mt-2 space-y-1">
                  {locationUses.length ? locationUses.map((item, idx) => (
                    <p key={`${item}-${idx}`} className="text-xs font-bold text-slate-600 leading-relaxed"> {item}</p>
                  )) : (
                    <p className="text-xs font-bold text-slate-500">Ø§Ø¶ØºØ· Ù…ÙƒØ§Ù† Ø¹Ù„Ù‰ Ø§Ù„Ø®Ø±ÙŠØ·Ø© Ù„Ø¹Ø±Ø¶ Ø§Ø³ØªØ®Ø¯Ø§Ù…Ø§ØªÙ‡.</p>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-black">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2 text-slate-700">
                  Ø£Ù…Ø§ÙƒÙ† Ù…ØªØ¨Ù‚ÙŠØ©: {toArabicNumber(remainingLocations)}
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2 text-slate-700">
                  Ø£Ø³Ø¦Ù„Ø© Ù…ØªØ¨Ù‚ÙŠØ©: {toArabicNumber(remainingQuestions)}
                </div>
              </div>
            </section>

            <section className="map-command-panel bg-white/90 rounded-[30px] p-4 border border-white shadow-xl interactive-card">
              <h3 className="text-lg font-black text-slate-800 mb-3">Ù„ÙˆØ­Ø© Ø§Ù„Ø£ÙˆØ§Ù…Ø±</h3>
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
              <h3 className="text-lg md:text-2xl font-black text-slate-800">ðŸ§­ Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯ Ø§Ù„ØµØºÙŠØ±</h3>
              <p className="mt-3 text-base md:text-lg font-bold text-slate-700 leading-relaxed">{guideMessage}</p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleGuideAction('random')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-indigo-600 text-white text-base md:text-lg font-black hover:bg-indigo-700 transition kid-button active:scale-95 shadow-lg"
                >
                  ðŸŽ² Ø³Ø¤Ø§Ù„ Ø¬Ø¯ÙŠØ¯
                </button>
                <button
                  type="button"
                  onClick={() => handleGuideAction('focus')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-slate-100 text-slate-700 text-base md:text-lg font-black hover:bg-slate-200 transition kid-button active:scale-95 shadow-lg"
                >
                  ðŸ“ ÙˆØ±Ù‘ÙŠÙ†ÙŠ Ø§Ù„Ù…ÙƒØ§Ù†
                </button>
                <button
                  type="button"
                  onClick={clearFocus}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-rose-100 text-rose-700 text-base md:text-lg font-black hover:bg-rose-200 transition kid-button active:scale-95 shadow-lg"
                >
                  âœ• Ø£Ù„ØºÙŠ Ø§Ù„ØªØ­Ø¯ÙŠØ¯
                </button>
                <button
                  type="button"
                  onClick={() => handleGuideAction('concepts')}
                  className="w-full px-4 py-3 md:py-4 rounded-2xl bg-amber-100 text-amber-700 text-base md:text-lg font-black hover:bg-amber-200 transition kid-button active:scale-95 shadow-lg"
                >
                  ðŸ“š Ø§Ù„Ù…ÙØ§Ù‡ÙŠÙ…
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (highlightedLocation) setSelectedLocation(highlightedLocation);
                  }}
                  className="w-full px-3 py-2 rounded-2xl bg-emerald-100 text-emerald-700 text-sm font-black hover:bg-emerald-200 transition kid-button"
                >
                  Ø§ÙØªØ­ Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„Ù…ÙƒØ§Ù†
                </button>
              </div>
            </section>

            <section className="map-profile-panel bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white rounded-[30px] p-4 shadow-xl border border-white/20">
              <h3 className="text-lg font-black">Ø¨ÙŠØ§Ù†Ø§ØªÙŠ Ø§Ù„ØªØ¹Ù„ÙŠÙ…ÙŠØ©</h3>
              <p className="mt-2 text-sm font-bold">Ø§Ù„Ø·Ø§Ù„Ø¨: {studentDisplayName}</p>
              <p className="mt-1 text-sm font-bold">Ø§Ù„Ø¯Ø±ÙˆØ³ Ø§Ù„Ù…ÙƒØªÙ…Ù„Ø©: {toArabicNumber(completedLessons.length)}</p>
              <p className="mt-1 text-sm font-bold">Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØµØ­ÙŠØ­Ø©: {toArabicNumber(solvedQuestionsCount)}</p>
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

