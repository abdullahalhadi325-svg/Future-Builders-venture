import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { PortraitMemberCard } from '../components/PortraitMemberCard';
import { founderPhotoCandidates } from '../lib/founderPhoto';
import { Reveal } from '../components/MotionPrimitives';

const OPEN_ROLES_STATEMENT_EN =
  'Founding partner roles are open now: Builder / Developer, Growth / Sales, Designer / Content, and Operations. No fixed salary in the founding stage — 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.';
const OPEN_ROLES_STATEMENT_BN =
  'Founding partner role এখন খোলা আছে: Builder / Developer, Growth / Sales, Designer / Content আর Operations। Founding stage-এ fixed salary নেই — প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার ওপর 30% commission, 90 দিন পর লিখিত equity/profit-share।';

export function TeamPage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const [founderImgFailed, setFounderImgFailed] = useState(false);

  useSEO(
    t(
      'Team | Future Builders Venture Studio (FBVS) Bangladesh',
      'টিম | Future Builders Venture Studio (FBVS) বাংলাদেশ'
    ),
    t(
      'FBVS is in Bangladesh and its founding team is being built now. Only confirmed members are listed here, with their real roles.',
      'FBVS বাংলাদেশে FBVS-তে, founding team এখন তৈরি হচ্ছে। এখানে শুধু confirmed member-দেরই আসল role সহ দেখানো হয়।'
    ),
    { path: '/team' }
  );

  const founders = useMemo(
    () =>
      data.team_members
        .filter((m) => m.is_founder || m.profile_slug === 'abdullah-al-hadi')
        .sort((a, b) => a.sort_order - b.sort_order),
    [data.team_members]
  );

  const foundingTeam = useMemo(
    () =>
      data.team_members
        .filter((m) => !m.is_founder && m.profile_slug !== 'abdullah-al-hadi')
        .sort((a, b) => a.sort_order - b.sort_order),
    [data.team_members]
  );

  if (loading) {
    return <GlassSkeleton variant="team" />;
  }

  const partnerCta = (labelEn: string, labelBn: string) => (
    <Link
      to="/join?door=partner"
      state={{ door: 'partner' }}
      className="btn-lime-sheen group inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-[#F5F5F3] px-5 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
      <span>{t(labelEn, labelBn)}</span>
      <ArrowUpRight
        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );

  const panelHeading = (
    eyebrowEn: string,
    eyebrowBn: string,
    titleEn: string,
    titleBn: string,
    bodyEn: string,
    bodyBn: string
  ) => (
    <Reveal>
      <div className="flex flex-col justify-between gap-2 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#C6FF00]">{t(eyebrowEn, eyebrowBn)}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]">
            {t(titleEn, titleBn)}
          </h2>
        </div>
        <p
          className={`max-w-md text-sm text-zinc-400 sm:text-right ${
            lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
          }`}
        >
          {t(bodyEn, bodyBn)}
        </p>
      </div>
    </Reveal>
  );

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-32 pb-28 sm:px-6 lg:px-8">
      <Reveal>
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-10 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
              <span className="font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase">
                {t('513+ users · Growing every week', '513+ user · প্রতি সপ্তাহে বাড়ছে')}
              </span>
            </div>
            <h1 className="mt-4 font-display text-[clamp(2.1rem,4.2vw,3.4rem)] leading-[1.12] font-semibold tracking-tight text-[#F5F5F7]">
              {lang === 'bn' ? (
                <>
                  Product-এর আগে{' '}
                  <em className="italic-accent font-normal text-[#C6FF00] italic">team</em>।
                </>
              ) : (
                <>
                  The team before the{' '}
                  <em className="italic-accent font-normal text-[#C6FF00] italic">product.</em>
                </>
              )}
            </h1>
            <p
              className={`mt-4 text-sm text-zinc-400 sm:text-base ${
                lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
              }`}
            >
              {t(
                'Future Builders Venture Studio (FBVS) is in Bangladesh. Only confirmed members are listed here, with their real roles — nobody is added before they actually join.',
                'Future Builders Venture Studio (FBVS) বাংলাদেশে FBVS-তে। এখানে শুধু confirmed member-দেরই আসল role সহ দেখানো হয় — সত্যি যোগ দেওয়ার আগে কাউকে তালিকায় তোলা হয় না।'
              )}
            </p>
            <p
              className={`mt-3 text-sm text-zinc-300 ${
                lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
              }`}
            >
              {t(OPEN_ROLES_STATEMENT_EN, OPEN_ROLES_STATEMENT_BN)}
            </p>
          </div>

          <div className="shrink-0">{partnerCta('Apply as founding partner', 'Founding partner হিসেবে apply করুন')}</div>
        </div>
      </Reveal>

      <div className="mt-12 space-y-16">
        {/* Founder */}
        <section aria-label={t('Founder', 'প্রতিষ্ঠাতা')}>
          {panelHeading(
            'Founder',
            'প্রতিষ্ঠাতা',
            'Abdullah Al Hadi',
            'Abdullah Al Hadi',
            'Founder of FBVS in Bangladesh. Building the founding team and the open base first, before any product.',
            'বাংলাদেশে FBVS-এর প্রতিষ্ঠাতা। কোনো product-এর আগে founding team আর সবার জন্য খোলা base তৈরি করছেন।'
          )}
          {founders.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {founders.map((member, idx) => (
                <Reveal key={member.id} delay={idx * 0.07}>
                  <PortraitMemberCard member={member} tierOverride={1} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal delay={0.06}>
              <div className="obsidian-glass obsidian-glass-rim mt-6 flex flex-col items-start gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-7">
                {founderImgFailed ? (
                  <div
                    aria-hidden="true"
                    className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-2xl font-bold tracking-tight text-[#C6FF00]"
                  >
                    AH
                  </div>
                ) : (
                  <img
                    src={founderPhotoCandidates(data.site_settings, data.team_members)[0]}
                    alt={t(
                      'Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)',
                      'Abdullah Al Hadi, Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা'
                    )}
                    onError={() => setFounderImgFailed(true)}
                    className="h-24 w-24 shrink-0 rounded-2xl object-cover object-top"
                  />
                )}
                <div>
                  <p className="font-display text-lg font-semibold text-[#F5F5F7]">
                    Abdullah Al Hadi
                  </p>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">
                    {t('Founder, FBVS · Bangladesh', 'প্রতিষ্ঠাতা, FBVS · বাংলাদেশ')}
                  </p>
                  <Link
                    to="/founder/abdullah-al-hadi"
                    className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#C6FF00] hover:underline"
                  >
                    <span>{t('Meet the founder', 'প্রতিষ্ঠাতাকে জানুন')}</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
        </section>

        {/* Founding team forming */}
        <section aria-label={t('Founding team forming', 'Founding team তৈরি হচ্ছে')}>
          {panelHeading(
            'Founding team forming',
            'Founding team তৈরি হচ্ছে',
            'Founding partners',
            'Founding partner-রা',
            'Roles are open now. People appear here only after they have actually joined and started real work.',
            'Role এখন খোলা আছে। সত্যি যোগ দিয়ে কাজ শুরু করার পরই কেউ এখানে আসবে।'
          )}
          {foundingTeam.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {foundingTeam.map((member, idx) => (
                <Reveal key={member.id} delay={idx * 0.07}>
                  <PortraitMemberCard member={member} tierOverride={2} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal delay={0.06}>
              <div className="obsidian-glass obsidian-glass-rim mt-6 flex flex-col items-start justify-between gap-6 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-7">
                <div className="max-w-xl">
                  <p className="font-display text-lg font-semibold text-[#F5F5F7]">
                    {t('No founding partners confirmed yet', 'এখনো কোনো founding partner confirmed হয়নি')}
                  </p>
                  <p
                    className={`mt-1.5 text-sm text-zinc-400 ${
                      lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                    }`}
                  >
                    {t(
                      'The first founding partners will appear here once they have actually joined. The roles and terms are stated plainly above — apply only if they are honestly fine with you.',
                      'সত্যি যোগ দেওয়ার পরই প্রথম founding partner-রা এখানে আসবে। Role আর শর্ত উপরে পরিষ্কার করে বলা আছে — মন থেকে মেনে নিতে পারলেই apply করুন।'
                    )}
                  </p>
                </div>
                {partnerCta('Apply now', 'এখনই apply করুন')}
              </div>
            </Reveal>
          )}
        </section>

        {/* The base */}
        <section aria-label={t('The base', 'Base')}>
          {panelHeading(
            'The base',
            'Base',
            'Open to everyone',
            'সবার জন্য খোলা',
            'The base is not a team roster. It is the community whose real problems decide what FBVS builds.',
            'Base কোনো team তালিকা না। এটা সেই community, যাদের আসল সমস্যাই ঠিক করবে FBVS কী বানাবে।'
          )}
          <Reveal delay={0.06}>
            <div className="obsidian-glass obsidian-glass-rim mt-6 flex flex-col items-start justify-between gap-6 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-7">
              <div className="flex max-w-xl items-start gap-4">
                <span className="glass-icon-box mt-0.5" aria-hidden="true">
                  <Users className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div>
                  <p className="font-display text-lg font-semibold text-[#F5F5F7]">
                    {t(
                      'Clients, sellers, founders and ordinary people',
                      'Client, seller, founder আর সাধারণ মানুষ'
                    )}
                  </p>
                  <p
                    className={`mt-1.5 text-sm text-zinc-400 ${
                      lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                    }`}
                  >
                    {t(
                      'Joining the base is free and there is no client-only limit. Tell us who you are and what problem you face — when we test something, you hear it first. Businesses that need a website, a tool or automation can use the client work door instead.',
                      'Base-এ যোগ দেওয়া free, শুধু client-দের জন্য এমন কোনো সীমা নেই। আপনি কে, কোন সমস্যায় আছেন জানান — আমরা কিছু test করলে সবার আগে আপনিই জানবেন। ব্যবসার জন্য website, tool বা automation লাগলে client-এর কাজের দরজাটা ব্যবহার করুন।'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  to="/join?door=base"
                  state={{ door: 'base' }}
                  className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                >
                  <span>{t('Join the base', 'Base-এ যোগ দিন')}</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
                <Link
                  to="/join?door=client"
                  state={{ door: 'client' }}
                  className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                >
                  <span>{t('Client work', 'Client-এর কাজ')}</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
