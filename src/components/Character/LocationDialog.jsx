import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X } from 'phosphor-react';
import { playLandmarkSound } from '../../utils/landmarkSounds';
import { useGameStore } from '../../store/gameStore';

const buildQuickFacts = (location) => {
  if (!location?.simpleInfo) return [];
  return [
    { id: 'what', label: 'ما هو؟', value: location.simpleInfo.what },
    { id: 'where', label: 'أين؟', value: location.simpleInfo.where },
    { id: 'why', label: 'لماذا؟', value: location.simpleInfo.why },
    { id: 'how-much', label: 'كم؟', value: location.simpleInfo.howMuch }
  ].filter((item) => item.value);
};

export default function LocationDialog({ location, onClose }) {
  const navigate = useNavigate();
  const { soundEnabled = true } = useGameStore();

  useEffect(() => {
    if (location && soundEnabled) {
      playLandmarkSound(location, { soundEnabled, volume: 0.12 });
    }
  }, [location, soundEnabled]);

  if (!location) return null;

  const handleStartQuiz = () => {
    onClose();
    navigate(`/quiz/${location.id}`);
  };

  const intro = location.characterDialog?.intro || '';
  const funFact = location.characterDialog?.funFact || '';
  const explanation = location.characterDialog?.explanation || '';
  const locText = location.characterDialog?.location || location.governorate || 'داخل مصر';
  const importance = location.characterDialog?.importance || location.simpleInfo?.why || 'مكان مهم على الخريطة.';
  const quickFacts = buildQuickFacts(location);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[50000] flex items-start justify-center overflow-y-auto bg-slate-950/70 px-3 pb-36 pt-12 backdrop-blur-sm sm:px-5 sm:pb-40 sm:pt-16"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 18 }}
        onClick={(e) => e.stopPropagation()}
        className="character-dialog flex w-full max-w-xl max-h-[calc(100vh-11rem)] flex-col overflow-hidden rounded-[26px] border-4 border-white bg-white shadow-[0_24px_80px_rgba(15,23,42,0.35)] sm:max-h-[calc(100vh-13rem)]"
      >
        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-l from-cyan-50 via-white to-emerald-50 px-4 py-3 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center justify-end gap-3 text-right">
              <div className="min-w-0">
                <h2 className="text-xl font-black leading-tight text-slate-800 sm:text-2xl">{location.name}</h2>
                <p className="mt-1 text-sm font-black text-indigo-500">{location.governorate || 'مصر'}</p>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl shadow-md sm:h-14 sm:w-14">
                {location.emoji || ''}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-2xl bg-slate-100 p-1.5 text-slate-500 transition hover:bg-rose-100 hover:text-rose-600"
              title="إغلاق"
            >
              <X size={24} weight="bold" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          <div className="mb-3 rounded-2xl border-2 border-sky-100 bg-sky-50 px-4 py-2.5 text-right">
            <p className="text-xs font-black text-sky-700 sm:text-sm">
              اقرأ البطاقات بهدوء. كل بطاقة فيها فكرة واحدة سهلة.
            </p>
          </div>

          <div className="mb-4 space-y-2.5 text-right">
            {!!intro && (
              <div className="rounded-2xl border border-violet-100 bg-violet-50 p-3">
                <p className="mb-1 text-xs font-black text-violet-700">مرحبًا</p>
                <p className="text-sm font-bold leading-relaxed text-slate-800 sm:text-base">{intro}</p>
              </div>
            )}

            {!!funFact && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3">
                <p className="mb-1 text-xs font-black text-amber-700">هل تعلم؟</p>
                <p className="text-sm font-bold leading-relaxed text-slate-800 sm:text-base">{funFact}</p>
              </div>
            )}

            {!!explanation && (
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3">
                <p className="mb-1 text-xs font-black text-blue-700">المعلومة الأساسية</p>
                <p className="text-sm font-bold leading-relaxed text-slate-800 sm:text-base">{explanation}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3">
                <p className="mb-1 text-xs font-black text-emerald-700">موقعي</p>
                <p className="text-sm font-bold leading-relaxed text-slate-800 sm:text-base">{locText}</p>
              </div>
              <div className="rounded-2xl border border-orange-100 bg-orange-50 p-3">
                <p className="mb-1 text-xs font-black text-orange-700">أهميتي</p>
                <p className="text-sm font-bold leading-relaxed text-slate-800 sm:text-base">{importance}</p>
              </div>
            </div>
          </div>

          {!!quickFacts.length && (
            <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {quickFacts.map((fact) => (
                <div
                  key={fact.id}
                  className="rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 p-3 text-right text-white shadow-md"
                >
                  <p className="mb-1 text-xs font-black text-white/80">{fact.label}</p>
                  <p className="text-xs font-bold leading-relaxed sm:text-sm">{fact.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 sm:px-5">
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStartQuiz}
              className="btn-primary flex-1 rounded-2xl py-2.5 text-sm sm:text-base"
            >
              ابدأ الاختبار
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="rounded-2xl bg-slate-200 px-6 py-2.5 text-sm font-black text-slate-800 transition hover:bg-slate-300 sm:text-base"
            >
              إغلاق
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
