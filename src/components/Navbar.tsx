import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface NavItem {
  id: string;
  labelEn: string;
  labelBn: string;
  type: 'home' | 'section' | 'route';
  target: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', labelEn: 'Home', labelBn: 'হোম', type: 'home', target: '/' },
  { id: 'how-it-works', labelEn: 'How it works', labelBn: 'কীভাবে কাজ করে', type: 'section', target: 'how-it-works' },
  { id: 'ventures', labelEn: 'Ideas', labelBn: 'আইডিয়া', type: 'section', target: 'ventures' },
  { id: 'about', labelEn: 'About', labelBn: 'সম্পর্কে', type: 'route', target: '/about' },
  { id: 'team', labelEn: 'Team', labelBn: 'টিম', type: 'route', target: '/team' },
];

const SECTION_IDS = NAV_ITEMS.filter((item) => item.type === 'section').map((item) => item.target);

/** Logo with a text fallback if /logo.png ever fails to load. */
function NavbarLogo() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-[10px] font-bold tracking-tight text-[#C6FF00]"
      >
        FB
      </span>
    );
  }
  return (
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      width={28}
      height={28}
      onError={() => setFailed(true)}
      className="h-7 w-7 shrink-0 object-contain"
      draggable={false}
    />
  );
}

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.state]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const handleScroll = () => {
      if (window.scrollY < 260) {
        setActiveSection('');
        return;
      }
      const scrollPos = window.scrollY + 180;
      let current = '';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  const handleHomeClick = () => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      if (window.location.hash) {
        window.history.replaceState(null, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);

    if (item.type === 'home') {
      handleHomeClick();
      return;
    }

    if (item.type === 'route') {
      navigate(item.target);
      return;
    }

    if (location.pathname === '/') {
      document
        .getElementById(item.target)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/', { state: { scrollTo: item.target } });
    }
  };

  const isItemActive = (item: NavItem) => {
    if (item.type === 'home') {
      return location.pathname === '/' && activeSection === '';
    }
    if (item.type === 'route') {
      return location.pathname === item.target;
    }
    return location.pathname === '/' && activeSection === item.target;
  };

  const languageSwitcher = (label: string, compact = false) => (
    <div
      role="group"
      aria-label={label}
      className="btn-liquid-glass inline-flex items-center rounded-full p-0.5"
    >
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={`inline-flex shrink-0 items-center rounded-full font-bangla text-xs font-medium whitespace-nowrap transition-colors duration-150 ${compact ? 'min-h-[36px] px-2.5' : 'min-h-[44px] px-3'} ${
          lang === 'bn' ? 'bg-white/[0.16] text-[#C6FF00]' : 'text-zinc-300 hover:text-[#F5F5F7]'
        }`}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`inline-flex shrink-0 items-center rounded-full font-mono text-xs font-medium whitespace-nowrap transition-colors duration-150 ${compact ? 'min-h-[36px] px-2.5' : 'min-h-[44px] px-3'} ${
          lang === 'en' ? 'bg-white/[0.16] text-[#C6FF00]' : 'text-zinc-300 hover:text-[#F5F5F7]'
        }`}
      >
        EN
      </button>
    </div>
  );

  const joinCta = (className: string) => (
    <Link
      to="/join"
      aria-current={location.pathname === '/join' ? 'page' : undefined}
      onClick={() => setMobileOpen(false)}
      className={`btn-lime-sheen group inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap text-[#050505] hover:bg-[#C6FF00] sm:min-h-[40px] sm:px-4 sm:text-xs ${className}`}
    >
      <span aria-hidden="true" className="hidden h-1.5 w-1.5 rounded-full bg-[#050505] sm:block" />
      <span>{t('Join FBVS', 'FBVS-এ যোগ দিন')}</span>
      <ArrowUpRight
        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );

  return (
    <header className="fixed top-0 right-0 left-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto max-w-6xl">
        <div className="navbar-glass obsidian-glass-rim relative z-20 flex min-h-[54px] items-center justify-between gap-2 rounded-full px-2.5 py-1.5 sm:min-h-[60px] sm:gap-4 sm:px-4 lg:gap-6 lg:px-5">
          <button
            type="button"
            onClick={handleHomeClick}
            className="flex min-h-[40px] shrink-0 items-center gap-2 rounded-full whitespace-nowrap sm:min-h-[44px] sm:gap-2.5"
            aria-label="Future Builders Venture Studio (FBVS) home"
            aria-current={location.pathname === '/' && activeSection === '' ? 'page' : undefined}
          >
            <NavbarLogo />
            <span className="font-display text-sm font-semibold tracking-tight text-[#F5F5F7] sm:text-[15px]">
              <span className="hidden xl:inline">Future Builders Venture Studio (FBVS)</span>
              <span className="xl:hidden">FBVS</span>
            </span>
          </button>

          <nav aria-label={t('Primary', 'প্রধান')} className="hidden items-center gap-4 md:flex lg:gap-6">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  aria-current={active ? (item.type === 'section' ? 'true' : 'page') : undefined}
                  className={`relative inline-flex min-h-[44px] shrink-0 items-center px-0.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 lg:px-1 lg:text-sm ${
                    active ? 'text-[#F5F5F7]' : 'text-zinc-400 hover:text-[#F5F5F7]'
                  }`}
                >
                  {t(item.labelEn, item.labelBn)}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute right-1 bottom-1.5 left-1 h-[1.5px] bg-[#C6FF00]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div className="hidden lg:block">{languageSwitcher(t('Language', 'ভাষা'), true)}</div>
            {joinCta('inline-flex')}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                mobileOpen
                  ? t('Close navigation menu', 'মেনু বন্ধ করুন')
                  : t('Open navigation menu', 'মেনু খুলুন')
              }
              className="glass-icon-box md:hidden"
              style={{ width: 40, height: 40, borderRadius: 999 }}
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                key="mobile-nav-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 z-10 bg-[#050505]/90 backdrop-blur-md md:hidden"
                aria-hidden="true"
              />

              <motion.div
                key="mobile-nav-drawer"
                id="mobile-nav-drawer"
                initial={{ opacity: 0, y: -14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="obsidian-glass-rim relative z-20 mt-2 rounded-2xl border border-white/[0.1] bg-[#0A0A0D]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_24px_48px_rgba(0,0,0,0.9)] backdrop-blur-md md:hidden"
              >
                <nav aria-label={t('Mobile', 'মোবাইল')} className="flex flex-col gap-1">
                  {NAV_ITEMS.map((item, index) => {
                    const active = isItemActive(item);
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleNavClick(item)}
                        aria-current={active ? (item.type === 'section' ? 'true' : 'page') : undefined}
                        className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-white/[0.08] text-[#C6FF00]'
                            : 'text-zinc-200 hover:bg-white/[0.05] hover:text-[#F5F5F7]'
                        }`}
                      >
                        <span>{t(item.labelEn, item.labelBn)}</span>
                        {active && (
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#C6FF00]" />
                        )}
                      </motion.button>
                    );
                  })}
                </nav>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  {languageSwitcher(t('Language', 'ভাষা'))}
                  {joinCta('inline-flex')}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
