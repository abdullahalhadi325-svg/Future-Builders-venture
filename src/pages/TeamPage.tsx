import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, UserPlus } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { PortraitMemberCard } from '../components/PortraitMemberCard';
import { Reveal } from '../components/MotionPrimitives';
import type { MemberTier } from '../types/studio';

const GRID_BY_TIER: Record<MemberTier, string> = {
  1: 'grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
  2: 'grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
  3: 'grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4',
};

const TIER_LABEL: Record<MemberTier, { en: string; bn: string }> = {
  1: { en: 'Tier 01 · Founder & Chief Panel', bn: 'টিয়ার ০১ · প্রতিষ্ঠাতা ও চিফ প্যানেল' },
  2: { en: 'Tier 02 · Cohort 01 Track Leads', bn: 'টিয়ার ০২ · কোহর্ট ০১ ট্র্যাক লিডস' },
  3: { en: 'Tier 03 · Sprint Builders', bn: 'টিয়ার ০৩ · স্প্রিন্ট বিল্ডারস' },
};

export function TeamPage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const navigate = useNavigate();
  const [selectedPanelId, setSelectedPanelId] = useState<string>('all');

  useSEO(
    t(
      'Team | Future Builders Venture Studio (FBVS) Bangladesh',
      'টিম | Future Builders Venture Studio (FBVS) বাংলাদেশ'
    ),
    t(
      'The founding team of Future Builders Venture Studio (FBVS) is being built now in Bangladesh. Only confirmed members are listed here, with their real roles.',
      'Future Builders Venture Studio (FBVS)-এর founding team এখন বাংলাদেশে গড়া হচ্ছে। এখানে শুধু confirmed member-দেরই আসল role সহ দেখানো হয়।'
    ),
    { path: '/team' }
  );

  const sortedPanels = useMemo(
    () => [...data.team_panels].sort((a, b) => a.sort_order - b.sort_order),
    [data.team_panels]
  );

  const visiblePanels = useMemo(() => {
    if (selectedPanelId === 'all') {
      return sortedPanels;
    }
    return sortedPanels.filter((panel) => panel.id === selectedPanelId);
  }, [sortedPanels, selectedPanelId]);

  if (loading) {
    return <GlassSkeleton variant="team" />;
  }

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-32 pb-28 sm:px-6 lg:px-8">
      <Reveal>
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-10 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
              <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">
                {t(
                  data.site_settings.status_badge_en || 'Cohort 01 — Active Lab',
                  data.site_settings.status_badge_bn || 'কোহর্ট ০১ — সক্রিয় ল্যাব'
                )}
              </span>
            </div>
            <h1 className="mt-4 font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.08] font-semibold tracking-tight text-[#F5F5F7]">
              {lang === 'bn' ? (
                'সাজানো টিম নয়—বাস্তব কাজে অর্জিত আসন'
              ) : (
                <>
                  Zero fake roster. Seats <em className="font-normal italic text-[#C6FF00]">earned</em> in 7 days.
                </>
              )}
            </h1>
            <p
              className={`mt-4 text-sm text-zinc-400 sm:text-base ${
                lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
              }`}
            >
              {t(
                'Future Builders Venture Studio (FBVS) is building its founding team with founder Abdullah Al Hadi. Only confirmed members are listed here.',
                'প্রতিষ্ঠাতা আব্দুল্লাহ আল হাদীর নেতৃত্বে ফিউচার বিল্ডার্স ভেঞ্চারের কোহর্ট ০১ চলছে। পরবর্তী প্রতিটি আসন কেবল ৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্টের মাধ্যমে অর্জিত হবে।'
              )}
            </p>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/', { state: { scrollTo: 'apply-section' } })}
            className="btn-lime-sheen group inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-full bg-[#F5F5F3] px-5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#C6FF00] md:self-end"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
            <span>{t(data.site_settings.cta_label_en || 'Apply for Cohort 01', data.site_settings.cta_label_bn || 'কোহর্ট ০১-এ আবেদন')}</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2} />
          </motion.button>
        </div>
      </Reveal>

      {/* Liquid Glass Panel Filter */}
      <Reveal delay={0.06}>
        <div
          role="group"
          aria-label="Filter team by studio tier"
          className="btn-liquid-glass mt-8 inline-flex flex-wrap items-center gap-1 rounded-full p-1"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setSelectedPanelId('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedPanelId === 'all'
                ? 'bg-[#C6FF00] text-[#050505]'
                : 'text-zinc-300 hover:text-[#F5F5F7]'
            }`}
          >
            {t('All Tiers', 'সকল টিয়ার')}
          </motion.button>
          {sortedPanels.map((panel) => {
            const active = selectedPanelId === panel.id;
            return (
              <motion.button
                key={panel.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setSelectedPanelId(panel.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#C6FF00] text-[#050505]'
                    : 'text-zinc-300 hover:text-[#F5F5F7]'
                }`}
              >
                {t(panel.name_en, panel.name_bn)}
              </motion.button>
            );
          })}
        </div>
      </Reveal>

      {/* Authentic Portrait Panels + Open Cohort Seats */}
      <div className="mt-12 space-y-16">
        {visiblePanels.map((panel, panelIndex) => {
          const panelTier: MemberTier =
            panel.hierarchy_tier ?? panel.tier ?? (Math.min(panelIndex + 1, 3) as MemberTier);
          const members = data.team_members
            .filter((m) => m.panel_id === panel.id)
            .sort((a, b) => a.sort_order - b.sort_order);

          return (
            <section key={panel.id} aria-labelledby={`panel-${panel.id}`}>
              <Reveal>
                <div className="flex flex-col justify-between gap-2 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="font-mono text-xs text-[#C6FF00]">
                      {t(TIER_LABEL[panelTier].en, TIER_LABEL[panelTier].bn)}
                    </p>
                    <h2
                      id={`panel-${panel.id}`}
                      className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]"
                    >
                      {t(panel.name_en, panel.name_bn)}
                    </h2>
                  </div>
                  <p className="max-w-md text-xs text-zinc-400 sm:text-right sm:text-sm">
                    {t(panel.description_en, panel.description_bn)}
                  </p>
                </div>
              </Reveal>

              {members.length > 0 ? (
                <div className={`mt-6 grid ${GRID_BY_TIER[panelTier]}`}>
                  {members.map((member, memberIdx) => (
                    <Reveal key={member.id} delay={memberIdx * 0.07}>
                      <PortraitMemberCard
                        member={member}
                        tierOverride={member.tier ?? panelTier}
                      />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <Reveal delay={0.06}>
                  <div className="obsidian-glass obsidian-glass-rim mt-6 flex flex-col items-start justify-between gap-6 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-7">
                    <div className="flex items-start gap-4">
                      <span className="glass-icon-box mt-0.5 !border-[#C6FF00]/35 !text-[#C6FF00]">
                        <UserPlus className="h-4 w-4" strokeWidth={1.5} />
                      </span>
                      <div>
                        <p className="font-mono text-xs text-[#C6FF00]">
                          {t('Cohort 01 · Seat Open', 'কোহর্ট ০১ · আসন খোলা')}
                        </p>
                        <p className="mt-1 font-display text-lg font-semibold text-[#F5F5F7]">
                          {t(
                            'Earn your place in this tier via a 7-Day Sprint',
                            '৭-দিনের স্প্রিন্টে কাজ প্রমাণ করে এই টিয়ারে যুক্ত হোন'
                          )}
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">
                          {t(
                            'Revenue-share & equity roles awarded strictly on shipped proof-of-work.',
                            'বাস্তব কাজের প্রমাণের ভিত্তিতেই রেভিনিউ-শেয়ার ও ইক্যুইটি আসন দেওয়া হয়।'
                          )}
                        </p>
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => navigate('/', { state: { scrollTo: 'apply-section' } })}
                      className="btn-liquid-glass inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                    >
                      <span>{t('Apply Now', 'আবেদন করুন')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </motion.button>
                  </div>
                </Reveal>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
