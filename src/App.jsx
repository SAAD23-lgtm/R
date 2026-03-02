import { useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import WelcomeScreen from './pages/WelcomeScreen';
import HomePage from './pages/HomePage';
import MapExplorer from './pages/MapExplorer';
import LessonsPage from './pages/LessonsPage';
import LessonDashboard from './pages/LessonDashboard';
import MagicalNavbar from './components/MagicalNavbar';
import AwardsPage from './pages/AwardsPage';
import QuizPage from './pages/QuizPage';
import MagicCursor from './components/MagicCursor'; // Added import
import AutoNarrator from './components/AutoNarrator';
import PageTransition from './components/PageTransition';
import ScrollToTop from './components/ScrollToTop';
import GlobalPlayfulOverlay from './components/GlobalPlayfulOverlay';
import GlobalPointerGlow from './components/GlobalPointerGlow';
import GlobalVoiceToggleButton from './components/GlobalVoiceToggleButton';
import GlobalInteractionNarrator from './components/GlobalInteractionNarrator';
import GlobalInteractiveBooster from './components/GlobalInteractiveBooster';
import GlobalRobotBuddies from './components/GlobalRobotBuddies';
import GlobalWonderMotion from './components/GlobalWonderMotion';
import GlobalFantasyKidAvatar from './components/GlobalFantasyKidAvatar';
import { VoiceNarrationProvider, useVoiceNarration } from './context/VoiceNarrationContext';
import './styles/index.css';

const getRouteGreeting = (pathname = '/') => {
  if (pathname === '/map' || pathname.startsWith('/map/')) {
    return 'أهلا بيك في الخريطة. اختار أي مكان وأنا أحكيلك عنه.';
  }
  if (pathname === '/lessons' || pathname.startsWith('/lesson/')) {
    return 'أهلا بيك في الدروس. اختار درس وأنا أشرح لك ببساطة.';
  }
  return 'أهلا بيك يا بطل. أنا معاك خطوة بخطوة.';
};

function AppContent() {
  const location = useLocation();
  const { setRoutePathname, speak, speechSupported } = useVoiceNarration();
  const announcedPathRef = useRef('');
  const isWelcomeRoute = location.pathname === '/';

  useEffect(() => {
    setRoutePathname(location.pathname);
  }, [location.pathname, setRoutePathname]);

  useEffect(() => {
    if (isWelcomeRoute) return undefined;
    if (announcedPathRef.current === location.pathname) return undefined;

    announcedPathRef.current = location.pathname;
    const timer = window.setTimeout(() => {
      speak(getRouteGreeting(location.pathname), {
        channel: 'page-greeting',
        profile: 'child'
      });
    }, 420);

    return () => window.clearTimeout(timer);
  }, [isWelcomeRoute, location.pathname, speak]);

  return (
    <div className="relative">
      {!speechSupported && (
        <div className="fixed top-0 left-0 w-full bg-red-200 text-red-800 text-center p-2 z-[14000] font-bold">
          عذرًا، المتصفح لا يدعم تشغيل الصوت. حاول متصفحًا آخر لميزة الترجمة الصوتية.
        </div>
      )}
      {!isWelcomeRoute && <GlobalPlayfulOverlay />}
      {!isWelcomeRoute && <GlobalWonderMotion />}
      <GlobalPointerGlow />
      <GlobalInteractiveBooster />
      <GlobalRobotBuddies />
      <MagicCursor />
      <AutoNarrator />
      {!isWelcomeRoute && <GlobalInteractionNarrator />}
      {!isWelcomeRoute && <GlobalFantasyKidAvatar />}
      {!isWelcomeRoute && <GlobalVoiceToggleButton />}
      <ScrollToTop />
      <div className="relative z-10">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<PageTransition><WelcomeScreen /></PageTransition>} />
            <Route path="/home" element={<PageTransition><HomePage /></PageTransition>} />
            <Route path="/map" element={<PageTransition><MapExplorer /></PageTransition>} />
            <Route path="/lessons" element={<PageTransition><LessonsPage /></PageTransition>} />
            <Route path="/lesson/:lessonId" element={<PageTransition><LessonDashboard /></PageTransition>} />
            <Route path="/awards" element={<PageTransition><AwardsPage /></PageTransition>} />
            <Route path="/quiz/:locationId" element={<PageTransition><QuizPage /></PageTransition>} />
          </Routes>
        </AnimatePresence>
        <MagicalNavbar />
      </div>
    </div>
  );
}

function App() {
  return (
    <VoiceNarrationProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </VoiceNarrationProvider>
  );
}

export default App;



