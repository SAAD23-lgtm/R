import { useEffect, useMemo, useRef, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import { motion, useReducedMotion } from 'framer-motion';
import confetti from 'canvas-confetti';

import { useGameStore } from '../store/gameStore';
import PlayfulParticles from '../components/PlayfulParticles';
import { CURRICULUM_DATA } from '../data/curriculumData';

const STICKERS = [
  { id: 'star', emoji: '', className: 'top-10 left-8 md:left-16', size: 'text-4xl md:text-5xl', delay: 0.1, duration: 7.8 },
  { id: 'balloon', emoji: '', className: 'top-24 right-8 md:right-16', size: 'text-4xl md:text-5xl', delay: 0.35, duration: 8.6 },
  { id: 'sparkle', emoji: '', className: 'bottom-24 left-10 md:left-24', size: 'text-3xl md:text-4xl', delay: 0.2, duration: 8.1 },
  { id: 'rainbow', emoji: '', className: 'bottom-16 right-10 md:right-24', size: 'text-4xl md:text-5xl', delay: 0.55, duration: 9.6 },
  { id: 'rocket', emoji: '', className: 'top-1/3 left-4 md:left-20', size: 'text-3xl md:text-4xl', delay: 0.7, duration: 7.2 },
  { id: 'trophy', emoji: '', className: 'bottom-1/3 right-4 md:right-20', size: 'text-3xl md:text-4xl', delay: 0.9, duration: 8.9 }
];

export default function WelcomeScreen() {

  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const storedPlayerName = useGameStore((state) => state.playerName);
  const setPlayerName = useGameStore((state) => state.setPlayerName);

  const [name, setName] = useState('');
  const [shakeName, setShakeName] = useState(false);
  const hasTypedRef = useRef(false);

  // Grade / lesson demo selectors (welcome screen)
  const grades = useMemo(() => [{ id: CURRICULUM_DATA.grade.id, label: CURRICULUM_DATA.grade.label }], []);
  const [selectedGradeId, setSelectedGradeId] = useState(grades[0]?.id || '');
  const lessonsForGrade = useMemo(() => {
    if (selectedGradeId === CURRICULUM_DATA.grade.id) return CURRICULUM_DATA.lessons || [];
    return [];
  }, [selectedGradeId]);
  const [selectedLessonId, setSelectedLessonId] = useState(lessonsForGrade[0]?.id || '');

  useEffect(() => {
    setSelectedLessonId(lessonsForGrade[0]?.id || '');
  }, [lessonsForGrade]);

  // term selector (الفصل الدراسي)
  const terms = useMemo(() => [{ id: CURRICULUM_DATA.term.id, label: CURRICULUM_DATA.term.label }], []);
  const [selectedTermId, setSelectedTermId] = useState(terms[0]?.id || '');

  useEffect(() => {
    if (hasTypedRef.current) return;
    if (storedPlayerName) setName(storedPlayerName);
  }, [storedPlayerName]);

  const confettiColors = useMemo(
    () => ['#FFB8E1', '#9AD9FF', '#C6F5DD', '#FFE07A', '#B8B5FF'],
    []
  );

  const triggerNameShake = () => {
    setShakeName(true);
    window.setTimeout(() => setShakeName(false), 520);
  };

  const buttonPulseEnabled = !prefersReducedMotion && Boolean(name.trim());

  const handleStart = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      triggerNameShake();
      return;
    }

    setPlayerName(trimmedName);

    if (!prefersReducedMotion) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.75 },
        colors: confettiColors
      });
    }

    window.setTimeout(() => navigate('/home'), prefersReducedMotion ? 0 : 260);

  };



  return (

    <div data-tts-root className="welcome-root min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-[#FF6EC7] via-[#87CEEB] via-[#FFD700] via-[#90EE90] to-[#FF69B4]" style={{backgroundImage: 'linear-gradient(135deg, #FF6EC7 0%, #87CEEB 20%, #FFD700 40%, #FF69B4 60%, #90EE90 80%, #FFB347 100%)'}}>
      <div className="welcome-vivid-layer" />
      <div className="welcome-grid-overlay" />

      <div className="magic-orbs opacity-100">
        <span className="magic-orb orb-1" />
        <span className="magic-orb orb-2" />
        <span className="magic-orb orb-3" />
        <span className="magic-orb orb-4" />
        <span className="magic-orb orb-5" />
        <span className="magic-orb orb-6" />
      </div>

      <PlayfulParticles
        count={14}
        seed={777}
        className="opacity-55"
        emojis={['', '', '', '', '', '']}
        direction="down"
      />
      <PlayfulParticles
        count={9}
        seed={778}
        className="opacity-45"
        emojis={['', '', '', '']}
        direction="up"
      />

      {!prefersReducedMotion && STICKERS.map((s) => (
        <motion.div
          key={s.id}
          aria-hidden
          className={`absolute ${s.className} ${s.size} select-none drop-shadow-lg pointer-events-none`}
          animate={{ y: [0, -16, 0], rotate: [0, 8, -8, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: s.duration, repeat: Infinity, ease: 'easeInOut', delay: s.delay }}
        >
          {s.emoji}
        </motion.div>
      ))}

      <motion.div

        initial={{ y: 18, scale: 0.98, opacity: 0 }}

        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="welcome-card welcome-card-strong bg-white/98 backdrop-blur-xl rounded-[36px] p-7 md:p-10 max-w-3xl w-full border-4 border-white shadow-[0_24px_70px_rgba(15,23,42,0.28)] interactive-card"

      >

        <div className="absolute -inset-16 opacity-20 pointer-events-none select-none">
          <motion.div
            aria-hidden
            className="absolute -top-10 left-10 text-[160px]"
            animate={prefersReducedMotion ? undefined : { y: [0, -10, 0], rotate: [0, 4, -4, 0] }}
            transition={prefersReducedMotion ? undefined : { duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          >
            
          </motion.div>
          <motion.div
            aria-hidden
            className="absolute -bottom-16 right-10 text-[140px]"
            animate={prefersReducedMotion ? undefined : { y: [0, 10, 0], rotate: [0, -5, 5, 0] }}
            transition={prefersReducedMotion ? undefined : { duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
          >
            
          </motion.div>
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.92, rotate: -8 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: [0, -10, 0], scale: 1, rotate: 0 }}
          transition={prefersReducedMotion ? undefined : { duration: 0.55, ease: 'easeOut', y: { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 } }}
          className="text-7xl md:text-8xl text-center mb-6 relative z-10 select-none"
        >
          
        </motion.div>

        

        <motion.h1
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? undefined : { delay: 0.05, duration: 0.45, ease: 'easeOut' }}
          className="text-5xl font-black text-center mb-4 bg-gradient-to-r from-[#2D2A9D] via-[#6C42F5] to-[#E83E8C] bg-clip-text text-transparent drop-shadow-[0_8px_16px_rgba(108,66,245,0.28)]"
        >

          الخرائط التعليمية الذكية

        </motion.h1>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? undefined : { delay: 0.1, duration: 0.45, ease: 'easeOut' }}
          className="mx-auto w-fit px-5 py-2 rounded-full bg-white border-2 border-[#FFD86B] shadow-md mb-4 interactive-chip"
        >
          <p className="text-sm font-black text-slate-800"> تعليم تفاعلي للأطفال  ألوان واضحة  حركة ممتعة</p>
        </motion.div>

        

        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? undefined : { delay: 0.14, duration: 0.45, ease: 'easeOut' }}
          className="text-2xl text-center text-slate-700 mb-2 font-black"
        >

          كنوز مصر

        </motion.p>


        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? undefined : { delay: 0.18, duration: 0.45, ease: 'easeOut' }}
          className="text-center mb-6"
        >
          <div className="flex flex-wrap gap-2 md:gap-3 items-center justify-center">
            <select
              value={selectedGradeId}
              onChange={(e) => setSelectedGradeId(e.target.value)}
              className="px-3 md:px-4 py-2 rounded-2xl border-2 border-slate-200 bg-white text-slate-800 font-black text-sm md:text-base focus:outline-none focus:border-indigo-400"
              title="اختر الصف"
            >
              {grades.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>

            <select
              value={selectedTermId}
              onChange={(e) => setSelectedTermId(e.target.value)}
              className="px-3 md:px-4 py-2 rounded-2xl border-2 border-slate-200 bg-white text-slate-800 font-black text-sm md:text-base focus:outline-none focus:border-indigo-400"
              title="اختر الفصل الدراسي"
            >
              {terms.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>

            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="px-3 md:px-4 py-2 rounded-2xl border-2 border-slate-200 bg-white text-slate-800 font-black text-sm md:text-base focus:outline-none focus:border-indigo-400"
              title="اختر الدرس"
            >
              {lessonsForGrade.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>{lesson.icon} {lesson.title}</option>
              ))}
            </select>
          </div>
        </motion.div>

        

        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.22 }}
          className="bg-gradient-to-r from-[#FFF4B0] via-[#FFE69A] to-[#FFD86B] border-4 border-[#F8C400] rounded-2xl p-6 mb-8 shadow-[0_14px_34px_rgba(248,196,0,0.35)] interactive-card"
        >

          <p className="text-xl text-center font-black text-slate-800">

             اكتشف ثروات مصر من معادن وطاقة ومياه ومشروعات!

          </p>

        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { y: 14, opacity: 0 }}
          animate={prefersReducedMotion ? undefined : { y: 0, opacity: 1 }}
          transition={prefersReducedMotion ? undefined : { delay: 0.28, duration: 0.45, ease: 'easeOut' }}
          className="bg-gradient-to-br from-white via-[#F5F9FF] to-[#FDF4FF] border-2 border-[#A9D8FF] rounded-3xl p-6 mb-8 text-right shadow-md interactive-card"
        >
          <div className="space-y-4">
            <label className="block text-lg font-black text-slate-800">اكتب اسمك هنا</label>
            <input
              type="text"
              value={name}
              autoFocus
              inputMode="text"
              autoComplete="name"
              maxLength={26}
              dir="rtl"
              onChange={(event) => {
                hasTypedRef.current = true;
                setName(event.target.value);
                if (shakeName) setShakeName(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleStart();
                }
              }}
              placeholder="مثال: سعد"
              className={`w-full rounded-2xl border-2 bg-white px-4 py-3 text-lg font-black text-slate-800 text-right focus:outline-none focus:ring-4 transition kid-button ${shakeName ? 'animate-shake border-rose-400 focus:border-rose-500 focus:ring-rose-200' : 'border-[#8CCBFF] focus:border-[#5A63E8] focus:ring-[#C8D0FF]'}`}
              aria-invalid={shakeName ? true : undefined}
            />
            <div className="flex items-center justify-between gap-3 text-sm font-bold text-slate-500">
              <p className="leading-relaxed">سيظهر اسمك على الشهادة والجوائز.</p>
              {shakeName && !name.trim() && (
                <span className="font-black text-rose-600">اكتب اسمك الأول</span>
              )}
            </div>

            {name.trim() && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                className="mt-3 bg-gradient-to-r from-emerald-100 via-sky-100 to-violet-100 border border-white/70 rounded-2xl p-3 shadow-sm"
              >
                <p className="font-black text-slate-800 text-sm">جاهز يا {name.trim()}؟ اضغط زر البداية </p>
              </motion.div>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            animate={buttonPulseEnabled ? { scale: [1, 1.04, 1], y: [0, -2, 0] } : undefined}
            transition={buttonPulseEnabled ? { duration: 1.25, repeat: Infinity, ease: 'easeInOut' } : undefined}
            onClick={handleStart}
            disabled={!name.trim()}
            className="welcome-cta-live mt-4 w-full py-4 text-2xl font-black text-white bg-gradient-to-r from-[#3E43E8] via-[#7A3DF6] to-[#FF4AA3] rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_16px_34px_rgba(122,61,246,0.5)] hover:shadow-[0_22px_44px_rgba(122,61,246,0.55)] transition-all glow-button kid-button"
          >
             ابدأ المغامرة!
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-white via-[#FFF7FF] to-[#F6FAFF] border-2 border-[#E3D2FF] rounded-3xl p-6 mb-8 text-right interactive-card"
        >

          <h3 className="text-2xl font-black text-slate-800 mb-3">رحلة قصيرة وواضحة</h3>

          <p className="text-sm text-slate-600 font-bold mb-4">ثلاث خطوات وتكون جاهز: استكشف، تعلم، واكسب نقاط.</p>

          <ul className="space-y-2 text-sm text-slate-700 font-bold">

            <li className="flex items-start gap-2"><span className="text-emerald-500">{''}</span><span>استكشف الخريطة وافتح مواقع جديدة.</span></li>

            <li className="flex items-start gap-2"><span className="text-emerald-500">{''}</span><span>شاهد فيديوهات وصور واكتشف حقائق سريعة.</span></li>

            <li className="flex items-start gap-2"><span className="text-emerald-500">{''}</span><span>اختبر نفسك بأسئلة خفيفة واربح شارات.</span></li>

          </ul>

        </motion.div>



        <motion.div
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.16 }}
          className="bg-gradient-to-br from-white via-[#F9FCFF] to-[#FFF9FF] border-2 border-[#D6E9FF] rounded-3xl p-6 mb-8 text-right interactive-card"
        >
          <h3 className="text-2xl font-black text-slate-800 mb-3">ماذا ستحصل عليه؟</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-slate-700 font-bold">
            <motion.div whileHover={{ y: -6 }} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm interactive-card">
              <h4 className="font-black text-slate-800 mb-1">محتوى غني</h4>
              <p>فيديوهات وصور وحقائق ممتعة لكل درس.</p>
              <div className="mt-3 text-2xl sparkle-effect"></div>
            </motion.div>
            <motion.div whileHover={{ y: -6 }} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm interactive-card">
              <h4 className="font-black text-slate-800 mb-1">اختبارات ممتعة</h4>
              <p>أسئلة قصيرة مع تلميحات تساعدك تتعلم أسرع.</p>
              <div className="mt-3 text-2xl animate-bounce-slow"></div>
            </motion.div>
            <motion.div whileHover={{ y: -6 }} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm interactive-card">
              <h4 className="font-black text-slate-800 mb-1">جوائز وشهادة</h4>
              <p>اجمع نقاطك واطبع شهادة باسمك.</p>
              <div className="mt-3 text-2xl animate-pulse"></div>
            </motion.div>
          </div>
        </motion.div>

        

        <div className="mt-8 grid grid-cols-3 gap-4 text-center">

          <div className="bg-gradient-to-br from-[#E6DBFF] to-[#D8E7FF] rounded-xl p-3 border border-white shadow-sm">

            <div className="text-3xl mb-1"></div>

            <p className="text-sm font-bold">معادن وطاقة</p>

          </div>

          <div className="bg-gradient-to-br from-[#D7F2FF] to-[#DDE7FF] rounded-xl p-3 border border-white shadow-sm">

            <div className="text-3xl mb-1"></div>

            <p className="text-sm font-bold">موارد المياه</p>

          </div>

          <div className="bg-gradient-to-br from-[#FFE0F1] to-[#FFEED0] rounded-xl p-3 border border-white shadow-sm">

            <div className="text-3xl mb-1"></div>

            <p className="text-sm font-bold">مشروعات قومية</p>

          </div>

        </div>

      </motion.div>

    </div>

  );

}

