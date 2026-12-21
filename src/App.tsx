import { useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { LanguageProvider } from './context/LanguageContext';
import { StudioDataProvider } from './context/StudioDataContext';
import { AmbientMesh } from './components/AmbientMesh';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PageTransition, ScrollProgressBar } from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { TeamPage } from './pages/TeamPage';
import { FounderPage } from './pages/FounderPage';
import { Admin } from './pages/Admin';
import { AboutPage, BnPage, JoinPage, NotFoundPage } from './pages/InfoPages';

interface NavigationScrollState {
  scrollTo?: string;
}

function ScrollToTop() {
  const location = useLocation();
  const isFirstMount = useRef(true);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const navState = location.state as NavigationScrollState | null;
    const explicitScrollTarget = navState?.scrollTo;

    if (isFirstMount.current) {
      isFirstMount.current = false;
      // Never auto-scroll to a hash section on fresh page load
      if (window.location.hash) {
        window.history.replaceState(null, '', location.pathname + location.search);
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      return;
    }

    if (!explicitScrollTarget) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.search, location.state]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <HomePage />
            </PageTransition>
          }
        />
        <Route
          path="/team"
          element={
            <PageTransition>
              <TeamPage />
            </PageTransition>
          }
        />
        <Route
          path="/founder/abdullah-al-hadi"
          element={
            <PageTransition>
              <FounderPage />
            </PageTransition>
          }
        />
        <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
        <Route path="/join" element={<PageTransition><JoinPage /></PageTransition>} />
        <Route path="/bn" element={<PageTransition><BnPage /></PageTransition>} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<PageTransition><NotFoundPage /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <StudioDataProvider>
          <ScrollToTop />
          <ScrollProgressBar />
          <div className="relative flex min-h-screen flex-col bg-[#050505] text-[#F5F5F7]">
            <AmbientMesh />
            <Navbar />
            <main className="relative z-10 flex-1">
              <AnimatedRoutes />
            </main>
            <Footer />
          </div>
        </StudioDataProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
