import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { House, BookOpen, MapTrifold, Trophy, GlobeHemisphereEast } from 'phosphor-react';
import { useGameStore } from '../store/gameStore';
import { CURRICULUM_DATA, MAP_LOCATIONS } from '../data/curriculumData';

const TALK_TO_MAP_URL = 'https://talk-to-the-map.netlify.app/';

const NAV_ITEMS = [
    { path: '/home', icon: <House size={32} weight="fill" />, label: 'الرئيسية' },
    { path: '/lessons', icon: <BookOpen size={32} weight="fill" />, label: 'الدروس' },
    {
        path: TALK_TO_MAP_URL,
        icon: <GlobeHemisphereEast size={32} weight="fill" />,
        label: 'تحدث مع الخريطة',
        external: true
    },
    { path: '/map', icon: <MapTrifold size={32} weight="fill" />, label: 'الخريطة' },
    { path: '/awards', icon: <Trophy size={32} weight="fill" />, label: 'الجوائز' },
];

export default function MagicalNavbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const { earnedBadges, visitedLocations } = useGameStore();

    if (location.pathname === '/') return null;

    const totalLocations = Object.values(MAP_LOCATIONS).flat().length;
    const totalLessons = CURRICULUM_DATA.lessons.length;
    const totalGoals = totalLocations + totalLessons;
    const currentProgress = visitedLocations.length + earnedBadges.length;
    const progressPercent = Math.min((currentProgress / totalGoals) * 100, 100);

    const colorByPath = {
        '/home': 'from-amber-300 via-orange-300 to-pink-300',
        '/lessons': 'from-sky-300 via-cyan-300 to-emerald-300',
        [TALK_TO_MAP_URL]: 'from-teal-300 via-cyan-300 to-blue-300',
        '/map': 'from-pink-300 via-violet-300 to-blue-300',
        '/awards': 'from-yellow-300 via-amber-300 to-rose-300'
    };

    const iconGlowByPath = {
        '/home': 'bg-amber-50 text-amber-600',
        '/lessons': 'bg-sky-50 text-sky-600',
        [TALK_TO_MAP_URL]: 'bg-cyan-50 text-cyan-600',
        '/map': 'bg-pink-50 text-pink-600',
        '/awards': 'bg-rose-50 text-rose-600'
    };

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[12000] w-full max-w-xl px-3 sm:px-4 sm:bottom-6 pointer-events-none">
            <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                className="bg-white/85 backdrop-blur-xl rounded-[32px] sm:rounded-[38px] shadow-[0_20px_50px_rgba(0,0,0,0.2)] border-2 border-white/60 p-2 sm:p-3 flex justify-between items-center relative overflow-hidden group pointer-events-auto"
            >
                <div className="absolute inset-x-4 top-0 h-[3px] sm:h-[4px] bg-slate-100/60 rounded-full overflow-hidden mt-0.5 sm:mt-1">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400"
                    />
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-amber-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />

                {NAV_ITEMS.map((item, index) => {
                    const isActive = !item.external && location.pathname === item.path;
                    const activeGradient = colorByPath[item.path] || 'from-pink-300 to-sky-300';
                    const activeGlow = iconGlowByPath[item.path] || 'bg-pink-50 text-pink-600';
                    const sharedClassName = `flex flex-col items-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl transition-all relative ${isActive
                        ? 'text-slate-900'
                        : 'text-slate-400 hover:text-slate-600'
                        }`;
                    const content = (
                        <>
                            {isActive && (
                                <motion.div
                                    layoutId="nav-pill"
                                    className={`absolute inset-0 rounded-xl sm:rounded-2xl -z-10 bg-gradient-to-r ${activeGradient} opacity-20`}
                                    transition={{ type: 'spring', bounce: 0.3, duration: 0.6 }}
                                />
                            )}
                            <motion.div
                                animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                                transition={{ duration: 2, repeat: Infinity }}
                                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-2xl flex items-center justify-center ${isActive ? activeGlow : 'bg-slate-100 text-slate-400'} shadow-sm`}
                            >
                                {item.icon}
                            </motion.div>
                            <span className="text-[9px] sm:text-[11px] font-black hidden sm:inline text-center leading-tight whitespace-nowrap">
                                {item.label}
                            </span>
                        </>
                    );

                    if (item.external) {
                        return (
                            <motion.a
                                key={item.path}
                                href={item.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                whileHover={{ scale: 1.12, y: -6 }}
                                whileTap={{ scale: 0.9 }}
                                initial={{ y: 12, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: index * 0.05 }}
                                className={sharedClassName}
                                aria-label={item.label}
                            >
                                {content}
                            </motion.a>
                        );
                    }

                    return (
                        <motion.button
                            key={item.path}
                            onClick={() => navigate(item.path)}
                            whileHover={{ scale: 1.12, y: -6 }}
                            whileTap={{ scale: 0.9 }}
                            initial={{ y: 12, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: index * 0.05 }}
                            className={sharedClassName}
                        >
                            {content}
                        </motion.button>
                    );
                })}
            </motion.div>
        </div>
    );
}
