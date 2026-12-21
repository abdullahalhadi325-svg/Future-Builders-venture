import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';

interface NavItem {
  id: string;
  labelEn: string;
  labelBn: string;
  type: 'home' | 'section' | 'route';
  target: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', labelEn: 'Home', labelBn: 'হোম', type: 'home', target: '/' },
  { id: 'thesis', labelEn: 'Thesis', labelBn: 'থিসিস', type: 'section', target: 'thesis' },
  { id: 'engine', labelEn: 'Engine', labelBn: 'ইঞ্জিন', type: 'section', target: 'engine' },
  { id: 'about', labelEn: 'About', labelBn: 'সম্পর্কে', type: 'route', target: '/about' },
  { id: 'team', labelEn: 'Team', labelBn: 'টিম', type: 'route', target: '/team' },
  { id: 'join', labelEn: 'Join', labelBn: 'যোগ দিন', type: 'route', target: '/join' },
  { id: 'apply-section', labelEn: 'Apply', labelBn: 'আবেদন', type: 'section', target: 'apply-section' },
];

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { data } = useStudioData();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  const { site_settings: settings } = data;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.state]);

  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['thesis', 'engine', 'apply-section'];
    const handleScroll = () => {
      if (window.scrollY < 260) {
        setActiveSection('');
        return;
      }
      const scrollPos = window.scrollY + 180;
      let current = '';
      for (const id of sectionIds) {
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
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (location.pathname === '/') {
      const el = document.getElementById(item.target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate('/', { state: { scrollTo: item.target } });
    }
  };

  const handleCtaClick = () => {
    setMobileOpen(false);
    const href = settings.cta_href || '/#apply-section';
    if (href.startsWith('http://') || href.startsWith('https://')) {
      window.location.href = href;
      return;
    }
    if (href.startsWith('/#') || href.startsWith('#')) {
      const rawId = href.replace(/^\/?#/, '');
      const targetId = rawId === 'apply' ? 'apply-section' : rawId;
      if (location.pathname === '/') {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      navigate('/', { state: { scrollTo: targetId } });
      return;
    }
    navigate(href);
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

  return (
    <header className="fixed top-0 right-0 left-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto max-w-6xl">
        <div className="obsidian-glass obsidian-glass-rim relative z-20 flex h-14 items-center justify-between gap-4 rounded-full px-3.5 sm:h-[60px] sm:gap-8 sm:px-5">
          {/* Zone 1: Brand Mark + Single-Line Wordmark */}
          <motion.button
            type="button"
            onClick={handleHomeClick}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            className="flex shrink-0 items-center gap-2.5 rounded-full whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
            aria-label="Future Builders Venture Studio (FBVS) home"
          >
            <BrandMark size={30} />
            <span className="font-display text-sm font-semibold tracking-tight text-[#F5F5F7] sm:text-[15px]">
              <span className="hidden lg:inline">Future Builders Venture Studio (FBVS)</span>
              <span className="lg:hidden">FBVS</span>
            </span>
          </motion.button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav aria-label="Primary Navigation" className="hidden items-center gap-7 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(item);
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  className={`relative shrink-0 py-1 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:text-[#C6FF00] focus-visible:outline-none ${
                    active ? 'text-[#F5F5F7]' : 'text-zinc-400 hover:text-[#F5F5F7]'
                  }`}
                >
                  {t(item.labelEn, item.labelBn)}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute right-0 -bottom-1 left-0 h-[1.5px] bg-[#C6FF00]"
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher + Dynamic Primary CTA */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div
              role="group"
              aria-label="Language Switcher"
              className="btn-liquid-glass hidden items-center rounded-full p-0.5 sm:inline-flex"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
                className={`shrink-0 rounded-full px-2.5 py-1 font-bangla text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  lang === 'bn'
                    ? 'bg-white/[0.16] text-[#C6FF00]'
                    : 'text-zinc-300 hover:text-[#F5F5F7]'
                }`}
              >
                বাংলা
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                  lang === 'en'
                    ? 'bg-white/[0.16] text-[#C6FF00]'
                    : 'text-zinc-300 hover:text-[#F5F5F7]'
                }`}
              >
                EN
              </motion.button>
            </div>

            <motion.button
              type="button"
              onClick={handleCtaClick}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="btn-lime-sheen group hidden shrink-0 items-center gap-2 rounded-full bg-[#F5F5F3] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#050505] hover:bg-[#C6FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] sm:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#050505] transition-colors group-hover:bg-[#050505]" />
              <span>{t(settings.cta_label_en, settings.cta_label_bn)}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="glass-icon-box md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.5} />
              )}
            </motion.button>
          </div>
        </div>

        {/* Mobile Drawer + Solid Frosted Dark Backdrop */}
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
                className="fixed inset-0 z-10 bg-[#050505]/90 backdrop-blur-2xl md:hidden"
                aria-hidden="true"
              />

              <motion.div
                key="mobile-nav-drawer"
                initial={{ opacity: 0, y: -14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="obsidian-glass-rim relative z-20 mt-2 rounded-2xl border border-white/[0.1] bg-[#0A0A0D]/95 p-4 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_24px_48px_rgba(0,0,0,0.9)] md:hidden"
              >
                <div className="flex flex-col gap-1">
                  {NAV_ITEMS.map((item, index) => {
                    const active = isItemActive(item);
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.24,
                          delay: index * 0.05,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleNavClick(item)}
                        className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-white/[0.08] text-[#C6FF00]'
                            : 'text-zinc-200 hover:bg-white/[0.05] hover:text-[#F5F5F7]'
                        }`}
                      >
                        <span>{t(item.labelEn, item.labelBn)}</span>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF00]" />}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <div
                    role="group"
                    aria-label="Mobile Language Switcher"
                    className="btn-liquid-glass inline-flex items-center rounded-full p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setLang('bn')}
                      className={`rounded-full px-3 py-1.5 font-bangla text-xs font-medium ${
                        lang === 'bn' ? 'bg-white/[0.16] text-[#C6FF00]' : 'text-zinc-300'
                      }`}
                    >
                      বাংলা
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`rounded-full px-3 py-1.5 font-mono text-xs font-medium ${
                        lang === 'en' ? 'bg-white/[0.16] text-[#C6FF00]' : 'text-zinc-300'
                      }`}
                    >
                      EN
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handleCtaClick}
                    className="btn-lime-sheen inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00]"
                  >
                    <span>{t(settings.cta_label_en, settings.cta_label_bn)}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </motion.button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
