import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { LanguageProvider } from './context/LanguageContext';
import { StudioDataProvider } from './context/StudioDataContext';
import { AmbientMesh } from './components/AmbientMesh';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FbvsChat } from './components/FbvsChat';
import { PageTransition, ScrollProgressBar } from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { parseDoorParam } from './lib/forms';

// Team, Founder, Info and Admin routes load only when visited, so
// home visitors never download that code.
const TeamPage = lazy(() =>
  import('./pages/TeamPage').then((module) => ({ default: module.TeamPage }))
);
const FounderPage = lazy(() =>
  import('./pages/FounderPage').then((module) => ({ default: module.FounderPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((module) => ({ default: module.AboutPage }))
);
const JoinPage = lazy(() =>
  import('./pages/InfoPages').then((module) => ({ default: module.JoinPage }))
);
const BnPage = lazy(() =>
  import('./pages/InfoPages').then((module) => ({ default: module.BnPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/InfoPages').then((module) => ({ default: module.NotFoundPage }))
);
const Admin = lazy(() =>
  import('./pages/Admin').then((module) => ({ default: module.Admin }))
);

interface NavigationScrollState {
  scrollTo?: string;
}

// Fixed navbar height allowance so section headings are not hidden under it.
const SCROLL_OFFSET_PX = 88;

/** Malformed percent-encoding in a shared URL must never crash the app. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function findScrollTarget(target: string): HTMLElement | null {
  const candidates =
    target === 'apply' || target === 'apply-section'
      ? ['apply-section', 'apply']
      : target === 'join-form'
        ? ['join-form', 'join']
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
    const hashTarget = location.hash ? safeDecode(location.hash.slice(1)) : '';
    // Shareable ?door=partner|client|base links land on the form:
    // the join section on home, the form itself on /join and /bn.
    const doorParam = parseDoorParam(new URLSearchParams(location.search).get('door'));
    const doorTarget = doorParam
      ? location.pathname === '/'
        ? 'join'
        : location.pathname === '/join' || location.pathname === '/bn'
          ? 'join-form'
          : undefined
      : undefined;
    const explicitScrollTarget = navState?.scrollTo || hashTarget || doorTarget || undefined;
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
    const maxAttempts = 600; // ~10s at 60fps — CMS/lazy content can be slow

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

function RouteFallback({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="relative z-10 mx-auto min-h-[60vh] max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8"
    >
      <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-6">
        <div aria-hidden="true" className="glass-skeleton h-4 w-40 rounded-full" />
        <div aria-hidden="true" className="glass-skeleton mt-4 h-10 w-3/4 max-w-md rounded-xl" />
        <div aria-hidden="true" className="glass-skeleton mt-4 h-4 w-2/3 max-w-sm rounded-full" />
        <p className="mt-6 font-mono text-xs text-zinc-400">{label}</p>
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
              <Suspense fallback={<RouteFallback />}>
                <TeamPage />
              </Suspense>
            </PageTransition>
          }
        />
        <Route path="/member" element={<Navigate to="/team" replace />} />
        <Route path="/share" element={<Navigate to="/" replace />} />
        <Route
          path="/venture"
          element={<Navigate to="/" replace state={{ scrollTo: 'ventures' }} />}
        />
        <Route
          path="/founder/abdullah-al-hadi"
          element={
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <FounderPage />
              </Suspense>
            </PageTransition>
          }
        />
        <Route
          path="/about"
          element={
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <AboutPage />
              </Suspense>
            </PageTransition>
          }
        />
        <Route
          path="/join"
          element={
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <JoinPage />
              </Suspense>
            </PageTransition>
          }
        />
        <Route
          path="/bn"
          element={
            <PageTransition>
              <Suspense fallback={<RouteFallback label="লোড হচ্ছে…" />}>
                <BnPage />
              </Suspense>
            </PageTransition>
          }
        />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<RouteFallback label="Loading Studio CMS…" />}>
              <Admin />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <NotFoundPage />
              </Suspense>
            </PageTransition>
          }
        />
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
          <FbvsChat />
        </StudioDataProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
