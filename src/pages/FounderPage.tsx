import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Compass, Globe, Layers, Mail, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { ResilientImage } from '../components/ResilientImage';
import { Reveal } from '../components/MotionPrimitives';
import { STUDIO_ASSETS } from '../data/seedData';

const MILESTONES = [
  {
    year: 'Cohort 01 · Active',
    titleEn: 'Launching the Distribution-First AI Startup Lab',
    titleBn: 'ডিস্ট্রিবিউশন-ফার্স্ট এআই স্টার্টআপ ল্যাব কোহর্ট ০১ শুরু',
    bodyEn:
      'Opening 3 Founding Track Lead seats via 7-Day Proof-of-Work Sprints to ship free demand-capture utilities and 14-day funded B2B MVPs.',
    bodyBn:
      'ফ্রি ডিমান্ড-ক্যাপচার ইউটিলিটি ও ১৪-দিনের ফান্ডেড B2B MVP নির্মাণের জন্য ৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্টের মাধ্যমে ৩টি ফাউন্ডিং ট্র্যাক লিড আসন উন্মুক্ত।',
  },
  {
    year: 'Studio Thesis',
    titleEn: 'Inverting Software Risk with the Anti-Agency Model',
    titleBn: 'অ্যান্টি-এজেন্সি মডেলে সফটওয়্যার ঝুঁকি কমানো',
    bodyEn:
      'Replaced traditional client-agency retainers and build-in-the-dark coding with a 4-stage loop: Free Tool → Verified Pain → 14-Day B2B MVP → Zero-Ad AI Micro-SaaS.',
    bodyBn:
      'প্রচলিত এজেন্সি মডেল বাদ দিয়ে ৪ ধাপের সুস্পষ্ট পদ্ধতি: ফ্রি টুল → যাচাইকৃত সমস্যা → ১৪-দিনের B2B MVP → শূন্য বিজ্ঞাপনে AI Micro-SaaS।',
  },
  {
    year: 'Foundation',
    titleEn: 'Founded Future Builders Venture Studio (FBVS) in Dhaka',
    titleBn: 'ঢাকায় ফিউচার বিল্ডার্স ভেঞ্চার প্রতিষ্ঠা',
    bodyEn:
      'Established Future Builders Venture Studio (FBVS) to unite Bangladesh’s sharpest AI builders with global organic distribution and equity-aligned product ownership.',
    bodyBn:
      'বাংলাদেশের দক্ষ এআই নির্মাতাদের সাথে বৈশ্বিক অর্গানিক ডিস্ট্রিবিউশন এবং ইক্যুইটি-ভিত্তিক প্রোডাক্ট মালিকানা যুক্ত করতে ফিউচার বিল্ডার্স ভেঞ্চার প্রতিষ্ঠা।',
  },
];

const PRINCIPLES = [
  {
    icon: Compass,
    titleEn: 'Demand Before Code',
    titleBn: 'কোডের আগে বাস্তব চাহিদা',
    bodyEn:
      'Ship a free utility tool first. Let real user pain decide what earns a full product build.',
    bodyBn:
      'প্রথমে একটি ফ্রি ইউটিলিটি টুল প্রকাশ করুন। বাস্তব ব্যবহারকারীর সমস্যাই ঠিক করবে কোনটি পূর্ণ প্রোডাক্ট হবে।',
  },
  {
    icon: Layers,
    titleEn: '14-Day Funded Velocity',
    titleBn: '১৪ দিনে ফান্ডেড বাস্তবায়ন',
    bodyEn:
      'Focused B2B MVPs generate immediate cashflow so our Micro-SaaS lab scales without VC burn.',
    bodyBn:
      'নির্দিষ্ট বিটুবি এমভিপি সরাসরি আয় তৈরি করে, ফলে বিনিয়োগের অপেক্ষা ছাড়াই ল্যাব এগোয়।',
  },
  {
    icon: Globe,
    titleEn: 'Earned Ownership, Not Salaries',
    titleBn: 'বেতন নয়, অর্জিত মালিকানা',
    bodyEn:
      'Builders who ship real outcomes in a 7-day sprint earn Track Lead and Venture Partner equity.',
    bodyBn:
      '৭-দিনের স্প্রিন্টে বাস্তব কাজ প্রমাণকারীরাই ট্র্যাক লিড ও ভেঞ্চার পার্টনার ইক্যুইটি অর্জন করেন।',
  },
];

export function FounderPage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const navigate = useNavigate();

  const founder =
    data.team_members.find((m) => m.profile_slug === 'abdullah-al-hadi' || m.is_founder) ??
    data.team_members[0];

  const portraitUrl = founder?.avatar_url || STUDIO_ASSETS.founderPortrait;

  useSEO(
    t(
      'Abdullah Al Hadi | Founder, Future Builders Venture Studio (FBVS)',
      'Abdullah Al Hadi | প্রতিষ্ঠাতা, Future Builders Venture Studio (FBVS)'
    ),
    t(
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a Day-0 audience-first AI venture studio in Bangladesh building its founding team first.',
      'Abdullah Al Hadi হলেন Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা — বাংলাদেশের Day-0, audience-first AI venture studio।'
    ),
    { path: '/founder/abdullah-al-hadi', ogImage: portraitUrl }
  );

  if (loading) {
    return <GlassSkeleton variant="founder" />;
  }

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-32 pb-28 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link
          to="/team"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 transition-colors hover:text-[#C6FF00]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{t('Back to Studio Team', 'স্টুডিও টিমে ফিরুন')}</span>
        </Link>
      </div>

      {/* Editorial Top Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <div className="obsidian-glass obsidian-glass-rim h-full overflow-hidden rounded-2xl p-2.5">
            <div className="relative h-full overflow-hidden rounded-xl">
              <ResilientImage
                src={portraitUrl}
                alt="Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)"
                fallbackTitle="Abdullah Al Hadi"
                className="aspect-[3/4] w-full lg:h-full lg:aspect-auto"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-transparent to-transparent" />
              <div className="absolute right-4 bottom-4 left-4">
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('Founder & CEO · Cohort 01', 'প্রতিষ্ঠাতা ও সিইও · কোহর্ট ০১')}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold text-[#F5F5F7]">
                  Abdullah Al Hadi · আব্দুল্লাহ আল হাদী
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="flex flex-col justify-between lg:col-span-7">
          <div className="obsidian-glass obsidian-glass-rim flex h-full flex-col justify-between rounded-2xl p-6 sm:p-10">
            <div>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                  {t('Founder Dossier · Future Builders Venture Studio (FBVS)', 'প্রতিষ্ঠাতা পরিচিতি · ফিউচার বিল্ডার্স ভেঞ্চার')}
                </span>
              </div>

              <h1 className="mt-4 font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.08] font-semibold tracking-tight text-[#F5F5F7]">
                {t('Abdullah Al Hadi', 'আব্দুল্লাহ আল হাদী')}
              </h1>

              <p className="mt-2 font-mono text-xs text-zinc-400">
                {t(
                  'Founder & CEO, Future Builders Venture Studio (FBVS) (also known as Abdullah Al Hady)',
                  'প্রতিষ্ঠাতা ও সিইও, ফিউচার বিল্ডার্স ভেঞ্চার (Abdullah Al Hadi)'
                )}
              </p>

              <p
                className={`mt-6 text-base text-zinc-300 ${
                  lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
                }`}
              >
                {t(
                  founder?.bio_en ??
                    'Abdullah Al Hadi is the Founder & CEO of Future Builders Venture Studio (FBVS), a Distribution-First AI Venture Studio & Startup Factory in Bangladesh.',
                  founder?.bio_bn ??
                    'আব্দুল্লাহ আল হাদী বাংলাদেশের ডিস্ট্রিবিউশন-ফার্স্ট এআই ভেঞ্চার স্টুডিও এবং স্টার্টআপ ফ্যাক্টরি ফিউচার বিল্ডার্স ভেঞ্চারের প্রতিষ্ঠাতা ও সিইও।'
                )}
              </p>

              <div className="mt-8 border-t border-white/[0.08] pt-6">
                <p className="font-mono text-xs text-zinc-500">
                  {t('Core Conviction', 'মূল দর্শন')}
                </p>
                <blockquote className="font-editorial mt-2.5 text-lg font-medium text-[#F5F5F7] sm:text-xl">
                  “{t(data.site_settings.founder_quote_en, data.site_settings.founder_quote_bn)}”
                </blockquote>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate('/', { state: { scrollTo: 'apply-section' } })}
                className="btn-lime-sheen group inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F5F5F3] px-5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                <span>{t(data.site_settings.cta_label_en || 'Apply for Cohort 01', data.site_settings.cta_label_bn || 'কোহর্ট ০১-এ আবেদন করুন')}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
              </motion.button>

              {data.site_settings.contact_email && (
                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  href={`mailto:${data.site_settings.contact_email}`}
                  className="btn-liquid-glass inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
                >
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{data.site_settings.contact_email}</span>
                </motion.a>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Operating Principles */}
      <section className="mt-16 border-t border-white/[0.06] pt-16">
        <Reveal>
          <p className="font-mono text-xs text-[#C6FF00]">
            {t('Operating Manifesto', 'পরিচালনা ম্যানিফেস্টো')}
          </p>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
            {lang === 'bn' ? (
              'ফিউচার বিল্ডার্স ল্যাবের ৩টি মূলনীতি'
            ) : (
              <>
                Three non-negotiable <em className="font-normal italic text-[#C6FF00]">studio rules</em>
              </>
            )}
          </h2>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRINCIPLES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={idx} delay={idx * 0.08}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="group obsidian-glass obsidian-glass-rim h-full rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="glass-icon-box">
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <span className="font-mono text-xs text-zinc-500">0{idx + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F5F7]">
                    {t(item.titleEn, item.titleBn)}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    {t(item.bodyEn, item.bodyBn)}
                  </p>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Authentic Lab Focus Timeline */}
      <section className="mt-16 border-t border-white/[0.06] pt-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="font-mono text-xs text-[#C6FF00]">
              {t('Studio Roadmap', 'স্টুডিও রোডম্যাপ')}
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
              {t('Cohort 01 Milestones', 'কোহর্ট ০১ ধাপসমূহ')}
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              {t(
                'Transparent early-stage execution—zero inflated numbers, pure proof-of-work.',
                'স্বচ্ছ সূচনা—কোনো বাড়িয়ে বলা সংখ্যা নয়, কেবল বাস্তব কাজের প্রমাণ।'
              )}
            </p>
          </Reveal>

          <div className="space-y-4 lg:col-span-8">
            {MILESTONES.map((item, idx) => (
              <Reveal key={item.year} delay={idx * 0.07}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="obsidian-glass obsidian-glass-rim rounded-2xl p-6"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="font-display text-lg font-semibold text-[#F5F5F7]">
                      {t(item.titleEn, item.titleBn)}
                    </h3>
                    <span className="font-mono text-xs text-[#C6FF00] tabular-nums">
                      {item.year}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm text-zinc-400">
                    {t(item.bodyEn, item.bodyBn)}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Active Cohort 01 Lab Builds (auto-hides if empty in CMS) */}
      {data.ventures.length > 0 && (
        <section className="mt-16 border-t border-white/[0.06] pt-16">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                  <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                    {t('Cohort 01 — Active Lab', 'কোহর্ট ০১ — সক্রিয় ল্যাব')}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]">
                  {t('Products in Active Validation', 'চলমান ল্যাব প্রোডাক্টসমূহ')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/', { state: { scrollTo: 'ventures' } })}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C6FF00] hover:opacity-80"
              >
                <span>{t('Explore Lab Builds', 'ল্যাব প্রোডাক্ট দেখুন')}</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </Reveal>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.ventures.slice(0, 2).map((venture, idx) => (
              <Reveal key={venture.id} delay={idx * 0.07}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="group obsidian-glass h-full rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="glass-icon-box">
                      <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <span className="font-mono text-xs text-zinc-500 tabular-nums">
                      {venture.launch_year}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#F5F5F7]">
                    {t(venture.name_en, venture.name_bn)}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {t(venture.one_liner_en, venture.one_liner_bn)}
                  </p>
                  <p className="mt-4 border-t border-white/[0.07] pt-3 font-mono text-xs text-[#C6FF00]">
                    {t(venture.traction_metric_en, venture.traction_metric_bn)}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
