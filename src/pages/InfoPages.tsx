import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { JoinDoors } from '../components/EcosystemModal';
import { OFFICIAL_EMAIL, parseDoorParam } from '../lib/forms';
import type { FormKind } from '../lib/forms';
import { selectDoor } from '../components/DoorForms';

function Shell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 pt-32 pb-24 sm:px-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
        <span className="font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase">{eyebrow}</span>
      </div>
      <h1 className="mt-6 max-w-3xl font-display text-4xl leading-tight font-semibold tracking-tight text-[#F5F5F7] sm:text-5xl">
        {title}
      </h1>
      <div className="mt-8 space-y-10 text-base leading-7 text-zinc-300">{children}</div>
    </div>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="max-w-3xl">
      <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">{heading}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function MailLink() {
  return (
    <a
      href={`mailto:${OFFICIAL_EMAIL}`}
      className="-my-2.5 inline-flex min-h-[44px] items-center break-all text-[#C6FF00] hover:underline"
    >
      {OFFICIAL_EMAIL}
    </a>
  );
}

function InlineLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-my-2.5 inline-flex min-h-[44px] items-center text-[#C6FF00] hover:underline">
      {children}
    </Link>
  );
}

/** Logo with a text fallback if /logo.png ever fails to load. */
function InfoLogo() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-sm font-bold tracking-tight text-[#C6FF00]"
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
      width={40}
      height={40}
      onError={() => setFailed(true)}
      className="h-10 w-10 object-contain"
      draggable={false}
    />
  );
}

const DEFINITION_EN =
  'Future Builders Venture Studio (FBVS) is in Bangladesh, founded by Abdullah Al Hadi. We are building the founding team before the product. Client work will bring in revenue, and an open user base — clients, sellers, founders and ordinary people — will decide what we build, test and launch.';
const DEFINITION_BN =
  'Future Builders Venture Studio (FBVS) বাংলাদেশে FBVS-তে আছে, প্রতিষ্ঠাতা Abdullah Al Hadi। Product-এর আগে আমরা founding team বানাচ্ছি। Client-এর কাজ থেকে revenue আসবে, আর সবার জন্য খোলা user base — client, seller, founder, সাধারণ মানুষ — তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব, test করব আর launch করব।';

export function AboutPage() {
  const { lang, t } = useLanguage();
  useSEO(
    t(
      'About FBVS | Venture Studio, Bangladesh',
      'FBVS সম্পর্কে | বাংলাদেশের Venture Studio'
    ),
    t(DEFINITION_EN, DEFINITION_BN),
    { path: '/about' }
  );

  return (
    <Shell
      eyebrow={t('About FBVS', 'FBVS সম্পর্কে')}
      title={t(
        'About Future Builders Venture Studio (FBVS)',
        'Future Builders Venture Studio (FBVS) সম্পর্কে'
      )}
    >
      <p className={`max-w-3xl ${lang === 'bn' ? 'font-bangla leading-relaxed' : ''}`}>
        {t(DEFINITION_EN, DEFINITION_BN)}
      </p>

      <Section heading={t('What stage is FBVS at?', 'FBVS এখন কোন পর্যায়ে আছে?')}>
        <p>
          {t(
            'FBVS is growing with its people. 18 team members and 6 chiefs build alongside a 513+ user base. 513+ users, 18 team members and 6 chiefs are already part of FBVS. The ideas on this site are ideas being explored or validated — labelled that way, not dressed up as launched products.',
            'FBVS মানুষকে সাথে নিয়ে বাড়ছে। 18 team member আর 6 chief, 513+ user base-এর পাশাপাশি কাজ করছেন। 513+ user, 18 team member আর 6 chief ইতিমধ্যে FBVS-এর অংশ। এই site-এর idea গুলো খতিয়ে দেখা বা যাচাই করা হচ্ছে — সেভাবেই লেখা আছে, launch হওয়া product সাজিয়ে দেখানো হয়নি।'
          )}
        </p>
      </Section>

      <Section heading={t('Is FBVS an agency?', 'FBVS কি agency?')}>
        <p>
          {t(
            'Client work is not the main purpose, but yes, we will take it. Websites, tools and automation for businesses are our revenue model — that money will pay the bills while we build our own products. FBVS exists to build those products, not only to serve clients.',
            'Client-এর কাজ মূল উদ্দেশ্য না, তবে হ্যাঁ, আমরা এই কাজ নেব। ব্যবসার জন্য website, tool আর automation — এটাই আমাদের revenue model, সেই টাকায় খরচ চলবে, পাশাপাশি নিজেদের product গড়ব। FBVS আছে নিজের product বানানোর জন্য, শুধু client-এর কাজ করার জন্য না।'
          )}
        </p>
      </Section>

      <Section heading={t('Who is the base for?', 'Base কাদের জন্য?')}>
        <p>
          {t(
            'Everyone. Business owners, e-commerce sellers, startup founders, people from our social community, free-utility users and ordinary people can all join — there is no client-only limit. Joining is free, and the base hears first when there is something to test.',
            'সবার জন্য। Business owner, e-commerce seller, startup founder, social community-র মানুষ, free utility ব্যবহারকারী, সাধারণ মানুষ — সবাই যোগ দিতে পারবে, শুধু client-দের জন্য এমন কোনো সীমা নেই। যোগ দেওয়া free, আর test করার মতো কিছু এলে base-এর মানুষই আগে জানবে।'
          )}
        </p>
      </Section>

      <Section heading={t('How does FBVS work?', 'FBVS কীভাবে কাজ করে?')}>
        <ol className="list-decimal space-y-2 pl-6">
          <li>{t('Build a small founding team first.', 'আগে ছোট একটা founding team তৈরি।')}</li>
          <li>
            {t(
              'Grow an open base, while client work will bring in revenue.',
              'সবার জন্য খোলা base বড় করা, পাশাপাশি client-এর কাজ থেকে revenue আসবে।'
            )}
          </li>
          <li>
            {t(
              'Listen to the real problems people in the base face.',
              'Base-এর মানুষের আসল সমস্যা শোনা।'
            )}
          </li>
          <li>{t('Build something small for one real problem.', 'একটা আসল সমস্যার জন্য ছোট করে কিছু বানানো।')}</li>
          <li>
            {t(
              'Test it inside the base, closed or beta, then launch through the base instead of burning money on ads.',
              'Base-এর ভেতরে closed বা beta test, তারপর ads-এ টাকা না পুড়িয়ে base দিয়েই launch।'
            )}
          </li>
        </ol>
      </Section>

      <Section heading={t('Who founded FBVS?', 'FBVS কে প্রতিষ্ঠা করেছেন?')}>
        <p>
          <InlineLink to="/founder/abdullah-al-hadi">Abdullah Al Hadi</InlineLink>{' '}
          {t(
            'founded Future Builders Venture Studio (FBVS) in Bangladesh.',
            'বাংলাদেশে Future Builders Venture Studio (FBVS) প্রতিষ্ঠা করেছেন।'
          )}
        </p>
        <p>
          {t('Contact: ', 'যোগাযোগ: ')}
          <MailLink />
        </p>
        <p>
          <InlineLink to="/join">{t('See the three ways to join', 'যোগ দেওয়ার তিনটা উপায় দেখুন')}</InlineLink>
        </p>
      </Section>
    </Shell>
  );
}

export function JoinPage() {
  const { lang, t } = useLanguage();
  const { data } = useStudioData();
  const location = useLocation();
  const settings = data.site_settings;
  const requestedDoor = (location.state as { door?: FormKind } | null)?.door;
  const initialDoor: FormKind =
    parseDoorParam(new URLSearchParams(location.search).get('door')) ??
    (requestedDoor === 'client' || requestedDoor === 'partner' || requestedDoor === 'base'
      ? requestedDoor
      : 'base');

  useSEO(
    t('Join FBVS | Base, Client Work, Founding Partner', 'FBVS-এ যোগ দিন | Base, Client-এর কাজ, Founding Partner'),
    t(
      'Three ways into Future Builders Venture Studio (FBVS) in Bangladesh: join the free open base, hire FBVS for client work, or apply as a founding partner.',
      'বাংলাদেশে FBVS-তে থাকা Future Builders Venture Studio (FBVS)-এ যুক্ত হওয়ার তিনটা উপায়: free খোলা base-এ যোগ দেওয়া, client-এর কাজ দেওয়া, বা founding partner হিসেবে apply করা।'
    ),
    { path: '/join' }
  );

  return (
    <Shell
      eyebrow={t('Join FBVS', 'FBVS-এ যোগ দিন')}
      title={t('Three ways in', 'তিনভাবে যুক্ত হওয়া যায়')}
    >
      <p className={`max-w-3xl ${lang === 'bn' ? 'font-bangla leading-relaxed' : ''}`}>
        {t(
          'FBVS is in Bangladesh: the founding team is being built first, client work will bring in revenue, and an open base of clients, sellers, founders and ordinary people will decide what we build. Pick the door that fits you and fill the short form right here.',
          'FBVS বাংলাদেশে FBVS-তে: আগে founding team তৈরি হচ্ছে, client-এর কাজ থেকে revenue আসবে, আর client, seller, founder, সাধারণ মানুষ — সবার জন্য খোলা base-এর আসল সমস্যাই ঠিক করবে আমরা কী বানাব। যেটা আপনার জন্য ঠিক, সেই দরজাটা বেছে নিন আর এখানেই ছোট form-টা পূরণ করুন।'
        )}
      </p>

      <JoinDoors settings={settings} initialDoor={initialDoor} />

      <Section
        heading={t(
          'Founding partner terms, said plainly',
          'Founding partner-এর শর্ত, পরিষ্কার করে বলা'
        )}
      >
        <ul className="list-disc space-y-2 pl-6">
          <li>{t('No fixed salary in the founding stage — for anyone.', 'Founding stage-এ fixed salary নেই — কারো জন্যই না।')}</li>
          <li>
            {t(
              '30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.',
              'প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার ওপর 30% commission, 90 দিন পর লিখিত equity/profit-share।'
            )}
          </li>
          <li>
            {t(
              'Open roles right now: Builder / Developer, Growth / Sales, Designer / Content, and Operations.',
              'এখন খোলা role: Builder / Developer, Growth / Sales, Designer / Content আর Operations।'
            )}
          </li>
        </ul>
        <p>
          {t(
            'Apply only if those terms are honestly fine with you. ',
            'এই শর্ত মন থেকে মেনে নিতে পারলেই apply করুন। '
          )}
          <a
            href="#join-form"
            onClick={(e) => {
              e.preventDefault();
              selectDoor('partner');
              document
                .getElementById('join-form')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[#C6FF00] hover:underline"
          >
            <span>{t('Apply as founding partner', 'Founding partner হিসেবে apply করুন')}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </p>
      </Section>

      <Section heading={t('Not sure which door?', 'কোন দরজা, বুঝতে পারছেন না?')}>
        <p>
          {t(
            'Join the base. It is free, open to everyone, and you will hear first when we test something. Or just write to ',
            'Base-এ যোগ দিন। Free, সবার জন্য খোলা, আর আমরা কিছু test করলে সবার আগে জানবেন। অথবা সরাসরি লিখুন '
          )}
          <MailLink />
          {t(' and say who you are.', ' — আপনি কে, সেটা জানালেই হবে।')}
        </p>
        <p>
          <InlineLink to="/team">{t('See the team', 'Team দেখুন')}</InlineLink>{' '}
          <InlineLink to="/about">{t('About FBVS', 'FBVS সম্পর্কে')}</InlineLink>
        </p>
      </Section>
    </Shell>
  );
}

export function BnPage() {
  const { data } = useStudioData();
  const location = useLocation();
  const initialDoor =
    parseDoorParam(new URLSearchParams(location.search).get('door')) ?? undefined;

  // Bangla front door. LanguageContext shows Bangla while on /bn
  // without overwriting the visitor's saved language preference;
  // the navbar toggle still overrides and sticks.

  useSEO(
    'Future Builders Venture Studio (FBVS) | বাংলাদেশের Venture Studio',
    DEFINITION_BN,
    { path: '/bn' }
  );

  return (
    <Shell eyebrow="বাংলা · FBVS" title="513+ মানুষ ইতিমধ্যে আমাদের সাথে আছে।">
      <p className="max-w-3xl font-bangla leading-relaxed">
        Future Builders Venture Studio (FBVS) বাংলাদেশে। Client-এর কাজ থেকে revenue
        আসবে, আর পাশাপাশি আমরা একটা খোলা user base বানাচ্ছি — client, seller, founder, সাধারণ
        মানুষ সবাই থাকতে পারবে। তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব। আগে সেই base-এর
        ভেতরেই test হবে, তারপর ads-এ টাকা না পুড়িয়ে তাদের দিয়েই launch হবে। প্রতিষ্ঠাতা{' '}
        <InlineLink to="/founder/abdullah-al-hadi">Abdullah Al Hadi</InlineLink>।
      </p>

      <Section heading="এখন কোন পর্যায়ে আছি আমরা?">
        <p className="font-bangla leading-relaxed">
          একদম শুরুতে। কোনো product-এর আগে founding team তৈরি হচ্ছে। 513+ user নিয়ে এগোচ্ছি, আর যা
          নেই তা আছে বলে আমরা দাবি করি না। Site-এ যেসব idea দেখবেন, সেগুলো খতিয়ে দেখা বা যাচাই
          করা হচ্ছে — launch হওয়া product না।
        </p>
      </Section>

      <Section heading="Client-এর কাজ কেন নেওয়া হবে?">
        <p className="font-bangla leading-relaxed">
          Client-এর কাজ মূল উদ্দেশ্য না, তবে হ্যাঁ, আমরা এই কাজ নেব। ব্যবসার জন্য website, tool আর
          automation বানিয়ে যে revenue আসবে, তা দিয়েই আমাদের খরচ চলবে। পাশাপাশি আমরা নিজেদের
          product গড়ব — FBVS আছে সেই product বানানোর জন্যই।
        </p>
      </Section>

      <Section heading="Base-এ কারা থাকতে পারবে?">
        <p className="font-bangla leading-relaxed">
          সবাই। Business owner, e-commerce seller, startup founder, social community-র মানুষ, free
          utility ব্যবহারকারী, সাধারণ মানুষ — শুধু client-দের জন্য এমন কোনো সীমা নেই। যোগ দেওয়া
          free। Base-এর মানুষই জানাবে কোন সমস্যাটা আসল, আমাদের বানানো জিনিস আগে test করবে, আর
          launch-এর খবর সবার আগে পাবে।
        </p>
      </Section>

      <Section heading="Founding partner হতে চাইলে শর্ত কী?">
        <ul className="list-disc space-y-2 pl-6 font-bangla leading-relaxed">
          <li>Founding stage-এ fixed salary নেই — কারো জন্যই না।</li>
          <li>প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার ওপর 30% commission, 90 দিন পর লিখিত equity/profit-share।</li>
          <li>এখন খোলা role: Builder / Developer, Growth / Sales, Designer / Content আর Operations।</li>
        </ul>
        <p className="font-bangla leading-relaxed">
          এই শর্ত মন থেকে মেনে নিতে পারলেই apply করুন।
        </p>
      </Section>

      <section>
        <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">
          তিনভাবে যুক্ত হওয়া যায়
        </h2>
        <div className="mt-5">
          <JoinDoors settings={data.site_settings} initialDoor={initialDoor} />
        </div>
      </section>
    </Shell>
  );
}

export function NotFoundPage() {
  const { t } = useLanguage();
  useSEO(
    t(
      'Page not found | Future Builders Venture Studio (FBVS)',
      'Page পাওয়া যায়নি | Future Builders Venture Studio (FBVS)'
    ),
    t(
      'This page does not exist on Future Builders Venture Studio (FBVS).',
      'Future Builders Venture Studio (FBVS)-এ এই page-টা নেই।'
    ),
    { noIndex: true }
  );

  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 pt-36 pb-24 sm:px-6">
      <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-8 sm:p-10">
        <InfoLogo />
        <p className="mt-6 font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase">404</p>
        <h1 className="mt-3 font-display text-4xl leading-tight font-semibold tracking-tight text-[#F5F5F7]">
          {t('This page does not exist', 'এই page-টা নেই')}
        </h1>
        <p className="mt-4 text-base leading-7 text-zinc-400">
          {t(
            'Future Builders Venture Studio (FBVS) is in Bangladesh — some pages are still being built, but this one is simply not here.',
            'Future Builders Venture Studio (FBVS) বাংলাদেশে FBVS-তে — কিছু page এখনো তৈরি হচ্ছে, তবে এই page-টা আসলেই এখানে নেই।'
          )}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/"
            className="btn-lime-sheen inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#F5F5F3] px-6 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
          >
            <span>{t('Back to FBVS home', 'FBVS home-এ ফিরুন')}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Link>
          <Link
            to="/join"
            className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
          >
            <span>{t('Join FBVS', 'FBVS-এ যোগ দিন')}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
