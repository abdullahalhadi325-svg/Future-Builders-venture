import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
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
import { AboutPage, BnPage, JoinPage, NotFoundPage } from './pages/InfoPages';

// Admin (and its CMS tabs) load only when /admin is visited, so public
// visitors never download that code.
const Admin = lazy(() =>
  import('./pages/Admin').then((module) => ({ default: module.Admin }))
);

interface NavigationScrollState {
  scrollTo?: string;
}

// Fixed navbar height allowance so section headings are not hidden under it.
const SCROLL_OFFSET_PX = 88;

function findScrollTarget(target: string): HTMLElement | null {
  const candidates =
    target === 'apply' || target === 'apply-section'
      ? ['apply-section', 'apply']
      : [target];
  for (const id of candidates) {
    const el = document.getElementById(id);
    if (el) return el;
  }
  return null;
}

function ScrollToTop() {
  const location = useLocation();
  const isFirstMount = useRef(true);
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const navState = location.state as NavigationScrollState | null;
    const hashTarget = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    const explicitScrollTarget = navState?.scrollTo || hashTarget || undefined;
    const pathnameChanged = previousPathname.current !== location.pathname;
    previousPathname.current = location.pathname;

    if (isFirstMount.current) {
      isFirstMount.current = false;
      // Fresh load with no explicit target: start at the top. A hash
      // target (e.g. /venture redirecting to /#ventures) or a scrollTo
      // state is honored by the retry loop below.
      if (!explicitScrollTarget) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        return;
      }
    }

    if (!explicitScrollTarget) {
      if (pathnameChanged) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
      return;
    }

    // Scroll to the requested section. Content may still be loading
    // (CMS fetch / lazy route), so retry across frames for a few
    // seconds before giving up and landing at the top.
    let cancelled = false;
    let frame = 0;
    let attempts = 0;
    const maxAttempts = 180; // ~3s at 60fps

    const tryScroll = () => {
      if (cancelled) return;
      const el = findScrollTarget(explicitScrollTarget);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET_PX;
        window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'auto' });
        return;
      }
      attempts += 1;
      if (attempts < maxAttempts) {
        frame = window.requestAnimationFrame(tryScroll);
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    };

    frame = window.requestAnimationFrame(tryScroll);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [location.pathname, location.search, location.hash, location.state]);

  return null;
}

function AdminFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading Studio CMS"
      className="relative z-10 mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 lg:px-8"
    >
      <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-6">
        <p className="font-mono text-xs text-zinc-400">Loading Studio CMS…</p>
      </div>
    </div>
  );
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
        <Route path="/member" element={<Navigate to="/team" replace />} />
        <Route
          path="/venture"
          element={<Navigate to="/" replace state={{ scrollTo: 'ventures' }} />}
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
        <Route
          path="/admin"
          element={
            <Suspense fallback={<AdminFallback />}>
              <Admin />
            </Suspense>
          }
        />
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
