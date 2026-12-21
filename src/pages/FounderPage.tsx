import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Compass, Handshake, Mail, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { Reveal } from '../components/MotionPrimitives';
import { getContactEmail } from '../lib/forms';
import type { VentureStatus } from '../types/studio';

/**
 * Guard against outdated CMS rows that still carry the old inflated
 * wording. Until those rows are updated, plain fallback copy is shown.
 */
const OUTDATED_WORDING =
  /coh[o]rt|b2[b]|ch[i]ef|c[e]o|dh[a]ka|wedg[e]|mo[a]t|velocit[y]|startup factor[y]|active la[b]|ঢাকা|কোহর্ট|বিটুবি|চিফ|সিইও|p[a]ys (our|the) bills|br[i]ngs? in revenue|e[a]rn revenue|comm[i]ssion on sales|হাদ[ী]|x[.]com|revenue আ[স]ে|revenue আ[স]ছে|খরচ চ[ল]ে/i;

function plainText(value: string | undefined | null, fallback: string): string {
  const text = (value ?? '').trim();
  return text && !OUTDATED_WORDING.test(text) ? text : fallback;
}

/** Ventures are ideas being explored or validated — none has launched. */
const STATUS_LABELS: Record<VentureStatus, { en: string; bn: string }> = {
  building: { en: 'Exploring', bn: 'খতিয়ে দেখা হচ্ছে' },
  stealth: { en: 'In validation', bn: 'যাচাই চলছে' },
  live: { en: 'Live', bn: 'Live (চালু)' },
};

const PRINCIPLES = [
  {
    icon: Users,
    titleEn: 'Team before product',
    titleBn: 'Product-এর আগে team',
    bodyEn:
      'A small founding team that can build, sell and run things comes first. The product comes after, with that team.',
    bodyBn:
      'আগে ছোট একটা founding team, যারা বানাতে, বিক্রি করতে আর সব সামলাতে পারে। Product আসবে তারপর, সেই team দিয়েই।',
  },
  {
    icon: Compass,
    titleEn: 'Real problems first',
    titleBn: 'আগে আসল সমস্যা',
    bodyEn:
      'The open base — clients, sellers, founders and ordinary people — tells us what is actually hard. That decides what gets built and tested.',
    bodyBn:
      'সবার জন্য খোলা base — client, seller, founder, সাধারণ মানুষ — তারাই জানায় আসল কষ্টটা কোথায়। সেটাই ঠিক করে কী বানানো আর test করা হবে।',
  },
  {
    icon: Handshake,
    titleEn: 'Honest terms',
    titleBn: 'সৎ শর্ত',
    bodyEn:
      'No fixed salary at Day 0, said plainly up front. 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.',
    bodyBn:
      'Day 0-তে fixed salary নেই — এটা শুরুতেই পরিষ্কার করে বলা হয়। প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার ওপর 30% commission, 90 দিন পর লিখিত equity/profit-share।',
  },
];

const BIO_EN =
  'I am Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS) in Bangladesh. FBVS is at Day 0: I am building the founding team before the product, client work will pay the bills, and I am growing an open user base — clients, sellers, founders and ordinary people — whose real problems will decide what we build. We will test inside that base first, then launch through it, instead of burning money on ads.';
const BIO_BN =
  'আমি Abdullah Al Hadi, বাংলাদেশে Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা। FBVS এখন Day 0-তে: product-এর আগে founding team বানাচ্ছি, client-এর কাজ থেকে revenue আসবে, আর সবার জন্য খোলা একটা user base গড়ছি — client, seller, founder, সাধারণ মানুষ — তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব। আগে সেই base-এর ভেতরেই test হবে, তারপর ads-এ টাকা না পুড়িয়ে তাদের দিয়েই launch হবে।';

export function FounderPage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const navigate = useNavigate();
  const settings = data.site_settings;
  const [failedImgSrcs, setFailedImgSrcs] = useState<string[]>([]);

  useSEO(
    t(
      'Abdullah Al Hadi | Founder, Future Builders Venture Studio (FBVS)',
      'Abdullah Al Hadi | প্রতিষ্ঠাতা, Future Builders Venture Studio (FBVS)'
    ),
    t(
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), at Day 0 in Bangladesh — building the founding team and an open user base before the product.',
      'Abdullah Al Hadi হলেন Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা — বাংলাদেশে Day 0-তে, product-এর আগে founding team আর সবার জন্য খোলা user base তৈরি করছেন।'
    ),
    { path: '/founder/abdullah-al-hadi' }
  );

  if (loading) {
    return <GlassSkeleton variant="founder" />;
  }

  // Founder photo: CMS member avatar_url first, then the CMS hero
  // image, then the real local photo. onError walks the same chain,
  // and only a total failure shows the initials panel.
  const founderMember = data.team_members.find(
    (member) => member.profile_slug === 'abdullah-al-hadi' || member.is_founder
  );
  const founderImgCandidates = [
    founderMember?.avatar_url?.trim() ?? '',
    plainText(settings.hero_image_url, ''),
    '/abdullah-al-hadi.jpg',
  ].filter(
    (src, index, all) =>
      /^(https?:\/\/|\/(?!\/))/.test(src) && all.indexOf(src) === index
  );
  const founderImgSrc =
    founderImgCandidates.find((src) => !failedImgSrcs.includes(src)) ?? '';
  const contactEmail = getContactEmail(settings);

  const quote = t(
    plainText(
      settings.founder_quote_en,
      'I would rather build the right team and listen to real people first than launch a product nobody asked for.'
    ),
    plainText(
      settings.founder_quote_bn,
      'কেউ চায়নি এমন product launch করার চেয়ে আমি আগে সঠিক team বানাতে আর আসল মানুষের কথা শুনতে চাই।'
    )
  );

  const ventures = [...data.ventures]
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 4);
  const anyLiveVenture = ventures.some((v) => v.status === 'live');

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-32 pb-28 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link
          to="/team"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-zinc-400 transition-colors hover:text-[#C6FF00]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('Back to the team', 'Team-এ ফিরুন')}</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <div className="obsidian-glass obsidian-glass-rim h-full overflow-hidden rounded-2xl p-2.5">
            <div className="relative h-full overflow-hidden rounded-xl">
              {founderImgSrc ? (
                <img
                  key={founderImgSrc}
                  src={founderImgSrc}
                  alt={t(
                    plainText(
                      settings.hero_image_alt_en,
                      'Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)'
                    ),
                    plainText(
                      settings.hero_image_alt_bn,
                      plainText(
                        settings.hero_image_alt_en,
                        'Abdullah Al Hadi, Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা'
                      )
                    )
                  )}
                  onError={() =>
                    setFailedImgSrcs((prev) => [...prev, founderImgSrc])
                  }
                  className="aspect-[3/4] w-full object-cover object-top lg:aspect-auto lg:h-full"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex aspect-[3/4] w-full items-center justify-center bg-[#0B0B0D] lg:aspect-auto lg:h-full"
                >
                  <span className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-2xl font-bold tracking-tight text-[#C6FF00]">
                    AH
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/85 via-transparent to-transparent"
              />
              <div className="absolute right-4 bottom-4 left-4">
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('Founder, FBVS · Bangladesh', 'প্রতিষ্ঠাতা, FBVS · বাংলাদেশ')}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold text-[#F5F5F7]">
                  Abdullah Al Hadi · আব্দুল্লাহ আল হাদি
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="flex flex-col lg:col-span-7">
          <div className="obsidian-glass obsidian-glass-rim flex h-full flex-col justify-between rounded-2xl p-6 sm:p-10">
            <div>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                <span className="min-w-0 font-mono text-xs tracking-[0.12em] text-zinc-400 uppercase sm:tracking-[0.2em]">
                  {t('Founder · Future Builders Venture Studio (FBVS)', 'প্রতিষ্ঠাতা · Future Builders Venture Studio (FBVS)')}
                </span>
              </div>

              <h1 className="mt-4 font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.12] font-semibold tracking-tight text-[#F5F5F7]">
                {t('Abdullah Al Hadi', 'আব্দুল্লাহ আল হাদি')}
              </h1>

              <p
                className={`mt-6 text-base text-zinc-300 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
                }`}
              >
                {t(BIO_EN, BIO_BN)}
              </p>

              <div className="mt-8 border-t border-white/[0.08] pt-6">
                <blockquote className="font-editorial text-lg leading-relaxed font-medium text-[#F5F5F7] sm:text-xl">
                  &ldquo;{quote}&rdquo;
                </blockquote>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
              <button
                type="button"
                onClick={() => navigate('/', { state: { scrollTo: 'join' } })}
                className="btn-lime-sheen group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#F5F5F3] px-5 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                <span>{t('Join FBVS', 'FBVS-এ যোগ দিন')}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => navigate('/', { state: { scrollTo: 'ventures' } })}
                className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
              >
                <span>{t('Explore the ideas', 'Idea গুলো দেখুন')}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <a
                href={`mailto:${contactEmail}`}
                className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
              >
                <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="mt-16 border-t border-white/[0.06] pt-16">
        <Reveal>
          <p className="font-mono text-xs text-[#C6FF00]">
            {t('How I am building FBVS', 'আমি যেভাবে FBVS গড়ছি')}
          </p>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
            {t('Three simple rules', 'তিনটা সহজ নিয়ম')}
          </h2>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRINCIPLES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.titleEn} delay={idx * 0.08}>
                <article className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="glass-icon-box" aria-hidden="true">
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <span className="font-mono text-xs text-zinc-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F5F7]">
                    {t(item.titleEn, item.titleBn)}
                  </h3>
                  <p
                    className={`mt-2 text-sm text-zinc-400 ${
                      lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                    }`}
                  >
                    {t(item.bodyEn, item.bodyBn)}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="mt-16 border-t border-white/[0.06] pt-16">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-[#C6FF00]">
                {t('Ideas we are exploring', 'যেসব idea খতিয়ে দেখছি')}
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]">
                {anyLiveVenture
                  ? t('Ideas, and what is live', 'Idea, আর যা live আছে')
                  : t('Nothing has launched yet', 'এখনো কিছু launch হয়নি')}
              </h2>
              <p
                className={`mt-3 max-w-2xl text-sm text-zinc-400 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                }`}
              >
                {anyLiveVenture
                  ? t(
                      'Each one is labelled honestly: exploring, in validation, or live.',
                      'প্রতিটাই সোজাসাপটা লেখা আছে: খতিয়ে দেখা হচ্ছে, যাচাই চলছে, অথবা live।'
                    )
                  : t(
                      'These ideas are being explored or validated with people in the base. They are not launched products.',
                      'এই idea গুলো base-এর মানুষের সাথে খতিয়ে দেখা বা যাচাই করা হচ্ছে। এগুলো launch হওয়া product না।'
                    )}
              </p>
            </div>
          </div>
        </Reveal>

        {ventures.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ventures.map((venture, idx) => (
              <Reveal key={venture.id} delay={idx * 0.07}>
                <article className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
                      {t(
                        venture.name_en?.trim() || venture.name_bn?.trim() || '',
                        venture.name_bn?.trim() || venture.name_en?.trim() || ''
                      )}
                    </h3>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-[#C6FF00]/35 bg-[#C6FF00]/[0.07] px-2.5 py-1 font-mono text-[11px] font-medium text-[#C6FF00]">
                      {t(STATUS_LABELS[venture.status].en, STATUS_LABELS[venture.status].bn)}
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-sm text-zinc-400 ${
                      lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                    }`}
                  >
                    {t(
                      plainText(
                        venture.one_liner_en,
                        'An idea we are exploring with people in the base. Not launched yet.'
                      ),
                      plainText(
                        venture.one_liner_bn,
                        'Base-এর মানুষের সাথে খতিয়ে দেখা একটা idea। এখনো launch হয়নি।'
                      )
                    )}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal delay={0.06}>
            <div className="obsidian-glass obsidian-glass-rim mt-6 rounded-2xl p-6">
              <p className="text-sm leading-6 text-zinc-400">
                {t(
                  'No ideas are listed yet. The team and the base come first.',
                  'এখনো কোনো idea তালিকায় নেই। আগে team আর base।'
                )}
              </p>
            </div>
          </Reveal>
        )}
      </section>
    </div>
  );
}
