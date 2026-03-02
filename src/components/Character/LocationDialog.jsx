import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X } from 'phosphor-react';
import { useEffect } from 'react';
import { playLandmarkSound } from '../../utils/landmarkSounds';
import { useGameStore } from '../../store/gameStore';

const buildQuickFacts = (location) => {
  if (!location?.simpleInfo) return [];
  return [
    { id: 'what', icon: '', label: 'ما هو؟', value: location.simpleInfo.what },
    { id: 'where', icon: '', label: 'أين؟', value: location.simpleInfo.where },
    { id: 'why', icon: '', label: 'لماذا؟', value: location.simpleInfo.why },
    { id: 'how-much', icon: '', label: 'كم؟', value: location.simpleInfo.howMuch }
  ].filter((item) => item.value);
};

export default function LocationDialog({ location, onClose }) {
  const navigate = useNavigate();
  const { soundEnabled = true } = useGameStore();

  // تشغيل صوت المعلم عند فتح الحوار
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/28 p-3 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 18 }}
        onClick={(e) => e.stopPropagation()}
        className="character-dialog w-full max-w-xl max-h-[84vh] overflow-y-auto rounded-[28px] border border-white/70 bg-white/95 p-4 sm:p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="text-4xl md:text-5xl animate-bounce-slow">{location.emoji || ''}</div>
            <div className="min-w-0 text-right">
              <h2 className="truncate text-2xl font-black text-slate-800">{location.name}</h2>
              <p className="mt-0.5 text-xs font-black text-slate-500">{location.governorate || 'مصر'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            title="إغلاق"
          >
            <X size={24} weight="bold" />
          </button>
        </div>

        <div className="mb-5 space-y-3">
          {!!intro && (
            <div className="rounded-2xl bg-purple-100 p-3">
              <p className="text-sm font-bold leading-relaxed text-slate-800">{intro}</p>
            </div>
          )}

          {!!funFact && (
            <div className="rounded-2xl border-2 border-yellow-400 bg-yellow-100 p-3">
              <p className="text-sm font-bold leading-relaxed text-slate-800">
                <span className="mr-2 text-xl"></span>
                {funFact}
              </p>
            </div>
          )}

          {!!explanation && (
            <div className="rounded-2xl bg-blue-100 p-3">
              <p className="text-sm font-bold leading-relaxed text-slate-800">{explanation}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-2xl bg-green-100 p-3">
              <p className="text-sm font-bold leading-relaxed text-slate-800">
                <span className="font-black"> موقعي:</span> {locText}
              </p>
            </div>
            <div className="rounded-2xl bg-orange-100 p-3">
              <p className="text-sm font-bold leading-relaxed text-slate-800">
                <span className="font-black"> أهميتي:</span> {importance}
              </p>
            </div>
          </div>
        </div>

        {!!quickFacts.length && (
          <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quickFacts.map((fact) => (
              <div key={fact.id} className="rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 p-3 text-white">
                <div className="mb-1 flex items-center gap-1.5">
                  <span className="text-lg">{fact.icon}</span>
                  <p className="text-[11px] font-black">{fact.label}</p>
                </div>
                <p className="text-xs font-bold leading-relaxed">{fact.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleStartQuiz}
            className="btn-primary flex-1 text-base sm:text-lg"
          >
             ابدأ الاختبار
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClose}
            className="rounded-2xl bg-gray-200 px-5 py-3 font-bold text-gray-800"
          >
            إغلاق
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
