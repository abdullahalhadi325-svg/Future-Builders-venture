import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cpu,
  Minus,
  Radar,
  Rocket,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { ResilientImage } from '../components/ResilientImage';
import { LiveStartupPipeline } from '../components/LiveStartupPipeline';
import { EcosystemModal } from '../components/EcosystemModal';
import { PortraitMemberCard } from '../components/PortraitMemberCard';
import { SprintEvaluationSection } from '../components/SprintEvaluationSection';
import { StudioFAQ } from '../components/StudioFAQ';
import { Reveal } from '../components/MotionPrimitives';
import type { Venture, VentureStatus } from '../types/studio';

const ENGINE_ICONS = [Radar, Cpu, Rocket, Sparkles];

const STATUS_LABELS: Record<VentureStatus, { en: string; bn: string }> = {
  live: { en: 'Live', bn: 'লাইভ' },
  building: { en: 'Building', bn: 'নির্মাণাধীন' },
  stealth: { en: 'Validating', bn: 'ভ্যালিডেটিং' },
};

export function HomePage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const location = useLocation();
  const navigate = useNavigate();

  const { site_settings: settings, studio_blocks: blocks, ventures } = data;

  useSEO(
    t(
      'Future Builders Venture — Distribution-First AI Venture Studio',
      'ফিউচার বিল্ডার্স ভেঞ্চার — ডিস্ট্রিবিউশন-ফার্স্ট এআই ভেঞ্চার স্টুডিও'
    ),
    t(
      'We build free tools to capture real demand first, fund growth with 14-day B2B MVPs, and launch AI Micro-SaaS with zero ad spend.',
      'আমরা আগে ফ্রি টুল দিয়ে বাস্তব চাহিদা যাচাই করি, ১৪ দিনের B2B MVP দিয়ে গ্রোথ ফান্ড করি এবং শূন্য বিজ্ঞাপন খরচে AI Micro-SaaS লঞ্চ করি।'
    ),
    { path: '/', ogImage: settings.hero_image_url }
  );

  const heroMetrics = useMemo(
    () =>
      blocks
        .filter((b) => b.section === 'hero_metric' && b.is_active !== false)
        .sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const thesisBlocks = useMemo(
    () =>
      blocks
        .filter((b) => b.section === 'thesis' && b.is_active !== false)
        .sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const engineBlocks = useMemo(
    () =>
      blocks
        .filter((b) => b.section === 'engine' && b.is_active !== false)
        .sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const executionTracks = useMemo(
    () =>
      blocks
        .filter((b) => b.section === 'execution_track' && b.is_active !== false)
        .sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const [activeEngineIndex, setActiveEngineIndex] = useState(0);
  const [ventureFilter, setVentureFilter] = useState<'all' | VentureStatus>('all');
  const [selectedVenture, setSelectedVenture] = useState<Venture | null>(null);
  const [ecosystemOpen, setEcosystemOpen] = useState(false);

  const chiefMembers = useMemo(
    () =>
      data.team_members
        .filter((m) => m.tier === 1 || m.panel_id === 'panel-exec' || m.is_founder)
        .sort((a, b) => a.sort_order - b.sort_order)
        .slice(0, 3),
    [data.team_members]
  );

  // Only scroll to a section when explicitly navigated from a nav/CTA click (never on fresh load)
  useEffect(() => {
    const scrollTarget = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (!loading && scrollTarget) {
      const targetId = scrollTarget === 'apply' ? 'apply-section' : scrollTarget;
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        navigate(location.pathname, { replace: true, state: null });
      }, 90);
      return () => window.clearTimeout(timer);
    }
  }, [loading, location.pathname, location.state, navigate]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredVentures = useMemo(() => {
    const sorted = [...ventures].sort((a, b) => a.sort_order - b.sort_order);
    if (ventureFilter === 'all') {
      return sorted;
    }
    return sorted.filter((v) => v.status === ventureFilter);
  }, [ventures, ventureFilter]);

  const activeEngine = engineBlocks[activeEngineIndex] ?? engineBlocks[0];
  const scarcityBadge = t(
    settings.status_badge_en || 'Cohort 01 • 3 Founding Seats Open',
    settings.status_badge_bn || 'কোহর্ট ০১ • ৩টি ফাউন্ডিং সিট খোলা'
  );

  const renderHeroHeadline = () => {
    if (lang === 'bn') {
      return settings.hero_headline_bn;
    }
    const raw = settings.hero_headline_en;
    if (raw === 'Stop Building Products Nobody Wants.') {
      return (
        <>
          Stop Building Products <em className="font-normal italic text-[#C6FF00]">Nobody Wants.</em>
        </>
      );
    }
    return raw;
  };

  if (loading) {
    return <GlassSkeleton variant="home" />;
  }

  return (
    <div className="relative z-10">
      {/* HERO SECTION WITH SUBTLE RADIAL SPOTLIGHT */}
      <section className="relative mx-auto max-w-6xl overflow-visible px-4 pt-28 pb-16 sm:px-6 sm:pt-36 lg:px-8">
        <div
          aria-hidden="true"
          className="hero-spotlight pointer-events-none absolute -top-12 -left-24 h-[520px] w-[760px] max-w-[100vw]"
        />

        <div className="relative grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              {/* Borderless Editorial Eyebrow: 16px #C6FF00 dash + clean uppercase mono */}
              {scarcityBadge && (
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                  <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                    {scarcityBadge}
                  </span>
                </div>
              )}

              <h1 className="mt-6 font-display text-[clamp(2.4rem,4.7vw,4.15rem)] leading-[1.06] font-semibold tracking-tight text-[#F5F5F7]">
                {renderHeroHeadline()}
              </h1>

              <p
                className={`mt-5 max-w-xl text-base text-zinc-300 sm:text-[17px] ${
                  lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
                }`}
              >
                {t(settings.hero_subheadline_en, settings.hero_subheadline_bn)}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5 pt-2">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => scrollToSection('apply-section')}
                className="btn-lime-sheen group inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-[#F5F5F3] px-6 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                <span>{t(settings.cta_label_en, settings.cta_label_bn)}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setEcosystemOpen(true)}
                className="btn-liquid-glass inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
              >
                <span>{t(settings.secondary_cta_label_en || 'Join Our Ecosystem', settings.secondary_cta_label_bn || 'ইকোসিস্টেমে যুক্ত হোন')}</span>
                <ArrowRight className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
              </motion.button>
            </div>

            <LiveStartupPipeline />
          </div>

          <Reveal delay={0.08} className="lg:col-span-6">
            <div className="obsidian-glass obsidian-glass-rim flex h-full flex-col overflow-hidden rounded-2xl p-2.5">
              <div className="relative flex-1 overflow-hidden rounded-xl">
                <ResilientImage
                  src={settings.hero_image_url}
                  alt="Future Builders Venture Obsidian Studio Headquarters"
                  fallbackTitle="Future Builders Venture · Cohort 01"
                  className="aspect-[16/10] w-full lg:h-full lg:aspect-auto"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-[#050505]/25 to-transparent" />
                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-zinc-200">
                      {t('Founded by Abdullah Al Hadi', 'প্রতিষ্ঠাতা: আব্দুল্লাহ আল হাদী')}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {t('Cohort 01 — Active Lab · Dhaka', 'কোহর্ট ০১ — সক্রিয় ল্যাব · ঢাকা')}
                    </p>
                  </div>
                  <Link
                    to="/founder/abdullah-al-hadi"
                    className="btn-liquid-glass inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#C6FF00]"
                  >
                    <span>{t('Founder', 'প্রতিষ্ঠাতা')}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* CMS-Driven Operating Rules Strip (auto-hides if empty in Supabase) */}
        {heroMetrics.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {heroMetrics.map((metric, idx) => (
              <Reveal key={metric.id} delay={idx * 0.06}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-5"
                >
                  <p className="font-mono text-[11px] tracking-wide text-zinc-400 uppercase">
                    {t(metric.kicker_en, metric.kicker_bn)}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums sm:text-3xl">
                    {metric.metric_value}
                  </p>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    {t(metric.metric_unit_en ?? metric.title_en, metric.metric_unit_bn ?? metric.title_bn)}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* CMS-DRIVEN ANTI-AGENCY 3-COLUMN COMPARISON MATRIX (auto-hides if empty/disabled) */}
      {thesisBlocks.length > 0 && (
        <section
          id="thesis"
          className="mx-auto max-w-6xl scroll-mt-24 border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
        >
          <Reveal className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
              <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                {t('The Anti-Agency Model', 'অ্যান্টি-এজেন্সি মডেল')}
              </span>
            </div>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
              {lang === 'bn' ? (
                'কেন প্রচলিত এজেন্সি বা একা কোডিং এখন আর কাজ করে না'
              ) : (
                <>
                  Why <em className="font-normal italic text-[#C6FF00]">distribution-first</em> beats agencies & solo building
                </>
              )}
            </h2>
            <p
              className={`mt-3 text-sm text-zinc-400 sm:text-base ${
                lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-6'
              }`}
            >
              {t(
                'Compare how work, risk, and ownership actually compound.',
                'কাজ, ঝুঁকি এবং মালিকানা কীভাবে আলাদাভাবে কাজ করে তা সরাসরি তুলনা করুন।'
              )}
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {thesisBlocks.map((col, idx) => {
              const isFeatured = idx === thesisBlocks.length - 1;
              const isAgency = idx === 0 && !isFeatured;
              const points =
                lang === 'bn'
                  ? col.deliverables_bn ?? col.deliverables_en ?? []
                  : col.deliverables_en ?? [];

              return (
                <Reveal key={col.id} delay={idx * 0.08}>
                  <motion.article
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.2 }}
                    className={`obsidian-glass flex h-full flex-col justify-between rounded-2xl p-6 sm:p-7 ${
                      isFeatured
                        ? 'obsidian-glass-rim !border-[#C6FF00]/55 bg-[#C6FF00]/[0.03]'
                        : 'opacity-90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-[11px] uppercase ${
                            isFeatured ? 'text-[#C6FF00]' : 'text-zinc-500'
                          }`}
                        >
                          {t(col.kicker_en, col.kicker_bn)}
                        </span>
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                            isFeatured
                              ? 'border-[#C6FF00]/50 bg-[#C6FF00]/15 text-[#C6FF00]'
                              : isAgency
                                ? 'border-white/10 bg-white/[0.03] text-zinc-500'
                                : 'border-white/10 bg-white/[0.03] text-zinc-400'
                          }`}
                          aria-hidden="true"
                        >
                          {isFeatured ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          ) : isAgency ? (
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          ) : (
                            <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                          )}
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                        {t(col.title_en, col.title_bn)}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">{t(col.body_en, col.body_bn)}</p>

                      {points.length > 0 && (
                        <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
                          {points.map((pt, ptIdx) => (
                            <li key={ptIdx} className="flex items-start gap-2.5 text-sm">
                              <span
                                className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center ${
                                  isFeatured
                                    ? 'text-[#C6FF00]'
                                    : isAgency
                                      ? 'text-zinc-600'
                                      : 'text-zinc-500'
                                }`}
                                aria-hidden="true"
                              >
                                {isFeatured ? (
                                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                                ) : isAgency ? (
                                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                                ) : (
                                  <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                                )}
                              </span>
                              <span
                                className={`${
                                  isFeatured ? 'text-zinc-200' : 'text-zinc-400'
                                } ${lang === 'bn' ? 'leading-relaxed' : 'leading-snug'}`}
                              >
                                {pt}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {isFeatured && (
                      <div className="mt-6 border-t border-white/[0.08] pt-4">
                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => scrollToSection('apply-section')}
                          className="btn-lime-sheen group inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#F5F5F3] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                          <span>{t('Claim a Cohort 01 Seat', 'কোহর্ট ০১ আসনে আবেদন করুন')}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
                        </motion.button>
                      </div>
                    )}
                  </motion.article>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* INTERACTIVE 4-STAGE ENGINE & EXECUTION TRACKS (auto-hides if both empty) */}
      {(engineBlocks.length > 0 || executionTracks.length > 0) && (
        <section
          id="engine"
          className="mx-auto max-w-6xl scroll-mt-24 border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
        >
          {engineBlocks.length > 0 && (
            <>
              <Reveal>
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                      <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                        {t('Startup Factory Engine', 'স্টার্টআপ ফ্যাক্টরি ইঞ্জিন')}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
                      {lang === 'bn' ? (
                        'ফ্রি টুল থেকে AI Micro-SaaS — ৪টি বাস্তব ধাপ'
                      ) : (
                        <>
                          Four disciplined stages from <em className="font-normal italic text-[#C6FF00]">free utility</em> to Micro-SaaS
                        </>
                      )}
                    </h2>
                  </div>
                  <p className="font-mono text-xs text-zinc-400">
                    {t('Hover or tap any stage to inspect output', 'আউটপুট দেখতে যেকোনো ধাপে হোভার বা ট্যাপ করুন')}
                  </p>
                </div>
              </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Stage Selector List (Hover + Tap) */}
          <div className="flex flex-col gap-3 lg:col-span-5" role="tablist" aria-label="Startup Factory Stages">
            {engineBlocks.map((stage, idx) => {
              const Icon = ENGINE_ICONS[idx % ENGINE_ICONS.length];
              const isActive = idx === activeEngineIndex;
              return (
                <Reveal key={stage.id} delay={idx * 0.06}>
                  <motion.button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onMouseEnter={() => setActiveEngineIndex(idx)}
                    onFocus={() => setActiveEngineIndex(idx)}
                    onClick={() => setActiveEngineIndex(idx)}
                    className={`group flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] ${
                      isActive
                        ? 'obsidian-glass obsidian-glass-rim !border-[#C6FF00]/45'
                        : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`glass-icon-box mt-0.5 ${
                        isActive ? '!border-[#C6FF00]/45 !text-[#C6FF00]' : ''
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs">
                        <span className={isActive ? 'text-[#C6FF00]' : 'text-zinc-500'}>
                          {stage.step_number} · {t(stage.kicker_en, stage.kicker_bn)}
                        </span>
                        <span className="text-zinc-500 tabular-nums">
                          {t(stage.duration_en ?? '', stage.duration_bn ?? '')}
                        </span>
                      </div>
                      <p className="mt-1.5 font-display text-base font-semibold text-[#F5F5F7]">
                        {t(stage.title_en, stage.title_bn)}
                      </p>
                    </div>
                  </motion.button>
                </Reveal>
              );
            })}
          </div>

          {/* Active Stage Detail Panel */}
          <Reveal delay={0.1} className="lg:col-span-7">
            {activeEngine && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeEngine.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="obsidian-glass obsidian-glass-rim flex h-full flex-col justify-between rounded-2xl p-6 sm:p-8"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                      <span className="font-mono text-xs text-[#C6FF00]">
                        {activeEngine.step_number} · {t(activeEngine.kicker_en, activeEngine.kicker_bn)}
                      </span>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        {t(activeEngine.duration_en ?? '', activeEngine.duration_bn ?? '')}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
                      {t(activeEngine.title_en, activeEngine.title_bn)}
                    </h3>

                    <p
                      className={`mt-3 text-sm text-zinc-300 sm:text-base ${
                        lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
                      }`}
                    >
                      {t(activeEngine.body_en, activeEngine.body_bn)}
                    </p>

                    <div className="mt-7">
                      <p className="font-mono text-xs text-zinc-500">
                        {t('Exact Stage Output', 'এই ধাপের নির্ধারিত আউটপুট')}
                      </p>
                      <ul className="mt-3.5 space-y-2.5">
                        {(lang === 'bn'
                          ? activeEngine.deliverables_bn ?? activeEngine.deliverables_en ?? []
                          : activeEngine.deliverables_en ?? []
                        ).map((item, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm text-zinc-200">
                            <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#C6FF00]/45 bg-[#C6FF00]/10 text-[#C6FF00]">
                              <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                            </span>
                            <span className={lang === 'bn' ? 'leading-relaxed' : ''}>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-7 flex items-center justify-between border-t border-white/[0.07] pt-5 text-xs text-zinc-400">
                    <span>
                      {t(
                        'Zero guesswork—each gate unlocks only after real proof.',
                        'অনুমান নয়—বাস্তব প্রমাণ ছাড়া পরবর্তী ধাপ শুরু হয় না।'
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => scrollToSection('apply-section')}
                      className="ml-4 shrink-0 font-medium text-[#C6FF00] transition-opacity hover:opacity-80"
                    >
                      {t('Build with us', 'যুক্ত হোন')} →
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </Reveal>
        </div>
            </>
          )}

        {/* CRISP EXECUTION TRACK CARDS: "What You Own" & "7-Day Deliverable" */}
        {executionTracks.length > 0 && (
          <div className={engineBlocks.length > 0 ? 'mt-14 border-t border-white/[0.06] pt-12' : ''}>
            <Reveal>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-xs text-[#C6FF00]">
                    {t('Cohort 01 Execution Tracks', 'কোহর্ট ০১ এক্সিকিউশন ট্র্যাকসমূহ')}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]">
                    {t('Pick your track. Ship in 7 days.', 'আপনার ট্র্যাক বেছে নিন। ৭ দিনে কাজ প্রমাণ করুন।')}
                  </h3>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {t('Revenue-Share + Equity Path', 'রেভিনিউ-শেয়ার ও ইক্যুইটি পাথ')}
                </span>
              </div>
            </Reveal>

            <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
              {executionTracks.map((track, idx) => {
                const tags =
                  lang === 'bn'
                    ? track.deliverables_bn ?? track.deliverables_en ?? []
                    : track.deliverables_en ?? [];

                return (
                  <Reveal key={track.id} delay={idx * 0.06}>
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="obsidian-glass obsidian-glass-rim flex h-full flex-col justify-between rounded-2xl p-6"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                          <span className="text-[#C6FF00]">{track.step_number}</span>
                          <span className="text-zinc-500">{t(track.kicker_en, track.kicker_bn)}</span>
                        </div>
                        <h4 className="mt-3 font-display text-lg font-semibold text-[#F5F5F7]">
                          {t(track.title_en, track.title_bn)}
                        </h4>
                        <p className="mt-1.5 text-xs text-zinc-400 sm:text-sm">
                          {t(track.body_en, track.body_bn)}
                        </p>
                      </div>

                      {tags.length > 0 && (
                        <div className="mt-5 space-y-2 border-t border-white/[0.07] pt-4">
                          {tags.map((tagLine, tIdx) => {
                            const [prefix, ...rest] = tagLine.split(':');
                            const hasSplit = rest.length > 0;
                            return (
                              <div
                                key={tIdx}
                                className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs"
                              >
                                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C6FF00]" />
                                <p className="text-zinc-300">
                                  {hasSplit ? (
                                    <>
                                      <span className="font-mono text-[11px] font-semibold text-[#F5F5F7]">
                                        {prefix}:
                                      </span>{' '}
                                      {rest.join(':').trim()}
                                    </>
                                  ) : (
                                    tagLine
                                  )}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        )}
        </section>
      )}

      {/* ACTIVE LAB VENTURES & FOUNDER LEADERSHIP (each sub-block auto-hides if empty in CMS) */}
      {(ventures.length > 0 || chiefMembers.length > 0 || Boolean(settings.founder_quote_en || settings.founder_quote_bn)) && (
        <section
          id="ventures"
          className="mx-auto max-w-6xl scroll-mt-24 border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
        >
          {ventures.length > 0 && (
            <>
              <Reveal>
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                  <div className="max-w-xl">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                      <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                        {t('Cohort 01 — Active Lab', 'কোহর্ট ০১ — সক্রিয় ল্যাব')}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
                      {lang === 'bn' ? (
                        'ল্যাবে চলমান প্রোডাক্টসমূহ'
                      ) : (
                        <>
                          What we’re <em className="font-normal italic text-[#C6FF00]">building now</em>
                        </>
                      )}
                    </h2>
                  </div>

            <div
              role="group"
              aria-label="Filter ventures by lifecycle status"
              className="btn-liquid-glass inline-flex flex-wrap items-center gap-1 rounded-full p-1"
            >
              {(['all', 'live', 'building', 'stealth'] as const).map((status) => {
                const active = ventureFilter === status;
                const label =
                  status === 'all'
                    ? t('All', 'সব')
                    : t(STATUS_LABELS[status].en, STATUS_LABELS[status].bn);
                return (
                  <motion.button
                    key={status}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setVentureFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                      active
                        ? 'bg-[#C6FF00] text-[#050505]'
                        : 'text-zinc-300 hover:text-[#F5F5F7]'
                    }`}
                  >
                    {label}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredVentures.map((venture, idx) => (
            <Reveal key={venture.id} delay={idx * 0.07}>
              <motion.article
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelectedVenture(venture)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedVenture(venture);
                  }
                }}
                tabIndex={0}
                role="button"
                className="group obsidian-glass obsidian-glass-rim flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl transition-colors duration-200 hover:border-[#C6FF00]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
              >
                {venture.image_url && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.07]">
                    <ResilientImage
                      src={venture.image_url}
                      alt={`${venture.name_en} showcase visual`}
                      fallbackTitle={venture.name_en}
                      className="h-full w-full"
                      imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/75 via-transparent to-transparent" />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-zinc-400">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span>{t(venture.category_en, venture.category_bn)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={venture.status === 'live' ? 'text-[#C6FF00]' : 'text-zinc-200'}>
                          {t(STATUS_LABELS[venture.status].en, STATUS_LABELS[venture.status].bn)}
                        </span>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-zinc-500 transition-colors group-hover:text-[#C6FF00]"
                        strokeWidth={1.5}
                      />
                    </div>

                    <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                      {t(venture.name_en, venture.name_bn)}
                    </h3>

                    <p className="mt-2 text-sm text-zinc-400">
                      {t(venture.one_liner_en, venture.one_liner_bn)}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-white/[0.07] pt-4">
                    <p className="font-mono text-xs text-[#C6FF00]">
                      {t(venture.traction_metric_en, venture.traction_metric_bn)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {t('Wedge: ', 'ওয়েজ: ')}
                      {t(venture.distribution_channel_en, venture.distribution_channel_bn)}
                    </p>
                  </div>
                </div>
              </motion.article>
            </Reveal>
          ))}
        </div>
            </>
          )}

        {/* CHIEF / FOUNDER LEADERSHIP + OPEN COHORT 01 SEATS */}
        {chiefMembers.length > 0 && (
          <div className={ventures.length > 0 ? 'mt-20 border-t border-white/[0.06] pt-16' : ''}>
            <Reveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                    <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                      {t('Studio Leadership', 'স্টুডিও নেতৃত্ব')}
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
                    {t('Built in public. Zero fake roster.', 'স্বচ্ছ নেতৃত্ব। কোনো সাজানো টিম নয়।')}
                  </h2>
                </div>
                <Link
                  to="/team"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C6FF00] transition-opacity hover:opacity-80"
                >
                  <span>{t('View Cohort 01 Roster', 'কোহর্ট ০১ টিম দেখুন')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </Reveal>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {chiefMembers.map((member, idx) => (
                <Reveal key={member.id} delay={idx * 0.08}>
                  <PortraitMemberCard member={member} tierOverride={1} />
                </Reveal>
              ))}

              {/* Authentic Open Founding Seats Card */}
              <Reveal delay={0.12} className="sm:col-span-1 lg:col-span-2">
                <div className="obsidian-glass obsidian-glass-rim flex h-full flex-col justify-between rounded-2xl p-6 sm:p-8">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="glass-icon-box !border-[#C6FF00]/35 !text-[#C6FF00]">
                        <UserPlus className="h-4 w-4" strokeWidth={1.5} />
                      </span>
                      <span className="font-mono text-xs text-white/60 uppercase tracking-[0.15em]">
                        {scarcityBadge}
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
                      {lang === 'bn' ? (
                        'কোহর্ট ০১-এর বাকি আসনগুলো আপনার জন্য খোলা'
                      ) : (
                        <>
                          Founding Track Lead seats are <em className="font-normal italic text-[#C6FF00]">open right now.</em>
                        </>
                      )}
                    </h3>

                    <p
                      className={`mt-3 max-w-xl text-sm text-zinc-400 sm:text-base ${
                        lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
                      }`}
                    >
                      {t(
                        'We don’t pad our team page with stock photos. Every new portrait added here belongs to a builder who passed the 7-Day Proof-of-Work Sprint.',
                        'আমরা ভুয়া ছবি দিয়ে টিম পেজ ভরি না। এখানে প্রতিটি নতুন প্রোফাইল কেবল তাদেরই যারা ৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্টে নিজেদের প্রমাণ করেছেন।'
                      )}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-5">
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => scrollToSection('apply-section')}
                      className="btn-lime-sheen group inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F5F5F3] px-5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                      <span>{t('Apply for 7-Day Sprint', '৭-দিনের স্প্রিন্টে আবেদন')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
                    </motion.button>
                    <Link
                      to="/founder/abdullah-al-hadi"
                      className="btn-liquid-glass inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
                    >
                      <span>{t('Founder Dossier', 'প্রতিষ্ঠাতার প্রোফাইল')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        )}

        {/* Founder Manifesto Quote Strip (auto-hides if quote cleared in CMS) */}
        {Boolean(settings.founder_quote_en?.trim() || settings.founder_quote_bn?.trim()) && (
          <Reveal delay={0.08}>
            <div className="obsidian-glass obsidian-glass-rim mt-12 rounded-2xl p-6 sm:p-10">
              <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-3xl">
                  <p className="font-mono text-xs text-zinc-500">
                    {t('Founder Note · Abdullah Al Hadi', 'প্রতিষ্ঠাতার নোট · আব্দুল্লাহ আল হাদী')}
                  </p>
                  <blockquote className="font-editorial mt-3 text-xl font-medium tracking-tight text-[#F5F5F7] sm:text-2xl">
                    “{t(settings.founder_quote_en, settings.founder_quote_bn)}”
                  </blockquote>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
                    <Link
                      to="/founder/abdullah-al-hadi"
                      className="btn-liquid-glass inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
                    >
                      <span>{t('Read Founder Dossier', 'প্রতিষ্ঠাতার প্রোফাইল')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </Reveal>
        )}
        </section>
      )}

      {/* 7-DAY SPRINT EVALUATION SECTION */}
      <SprintEvaluationSection />

      {/* FACT-BASED STUDIO FAQ */}
      <StudioFAQ />

      {/* VENTURE DETAIL MODAL */}
      <AnimatePresence>
        {selectedVenture && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedVenture(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/80 p-4 backdrop-blur-lg"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="venture-modal-title"
              className="obsidian-glass obsidian-glass-rim max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400">
                    <span>{t(selectedVenture.category_en, selectedVenture.category_bn)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C6FF00]">
                      {t(
                        STATUS_LABELS[selectedVenture.status].en,
                        STATUS_LABELS[selectedVenture.status].bn
                      )}
                    </span>
                  </div>
                  <h3
                    id="venture-modal-title"
                    className="mt-2 font-display text-2xl font-semibold text-[#F5F5F7]"
                  >
                    {t(selectedVenture.name_en, selectedVenture.name_bn)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVenture(null)}
                  aria-label="Close venture details"
                  className="glass-icon-box"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              {selectedVenture.image_url && (
                <div className="mt-5 overflow-hidden rounded-xl border border-white/[0.08]">
                  <ResilientImage
                    src={selectedVenture.image_url}
                    alt={selectedVenture.name_en}
                    fallbackTitle={selectedVenture.name_en}
                    className="aspect-[16/9] w-full"
                  />
                </div>
              )}

              <p
                className={`mt-5 text-sm text-zinc-300 sm:text-base ${
                  lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
                }`}
              >
                {t(selectedVenture.description_en, selectedVenture.description_bn)}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-xs text-zinc-500">
                    {t('Current Stage', 'বর্তমান পর্যায়')}
                  </p>
                  <p className="mt-1 font-mono text-sm text-[#C6FF00]">
                    {t(selectedVenture.traction_metric_en, selectedVenture.traction_metric_bn)}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-zinc-500">
                    {t('Distribution Wedge', 'ডিস্ট্রিবিউশন ওয়েজ')}
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {t(
                      selectedVenture.distribution_channel_en,
                      selectedVenture.distribution_channel_bn
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-white/[0.08] pt-5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSelectedVenture(null)}
                  className="btn-liquid-glass rounded-full px-4 py-2 text-xs font-medium text-zinc-300 hover:text-[#F5F5F7]"
                >
                  {t('Close', 'বন্ধ করুন')}
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setSelectedVenture(null);
                    scrollToSection('apply-section');
                  }}
                  className="btn-lime-sheen inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F3] px-5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00]"
                >
                  <span>{t('Build on this track', 'এই ট্র্যাকে যুক্ত হোন')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SPRING-ANIMATED ECOSYSTEM MODAL */}
      <EcosystemModal
        open={ecosystemOpen}
        onClose={() => setEcosystemOpen(false)}
        settings={settings}
      />
    </div>
  );
}
