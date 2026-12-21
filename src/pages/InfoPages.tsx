import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { ORG_DEFINITION, SEO_ROUTES } from '../seo/routes';

function Shell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 pt-32 pb-20 sm:px-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
        <span className="font-mono text-xs tracking-[0.2em] text-white/60 uppercase">{eyebrow}</span>
      </div>
      <h1 className="mt-6 font-display text-4xl leading-tight font-semibold tracking-tight text-[#F5F5F7] sm:text-5xl">
        {title}
      </h1>
      <div className="mt-8 space-y-8 text-base leading-7 text-zinc-300">{children}</div>
    </div>
  );
}

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl font-semibold text-[#F5F5F7]">{heading}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

const mailLink = (
  <a href="mailto:fbventure.contact@gmail.com" className="text-[#C6FF00] hover:underline">
    fbventure.contact@gmail.com
  </a>
);

export function AboutPage() {
  const r = SEO_ROUTES.about;
  useSEO(r.title, r.description, { path: r.path });
  return (
    <Shell eyebrow="About FBVS" title="About Future Builders Venture Studio (FBVS)">
      <p>{ORG_DEFINITION}</p>
      <Section heading="What stage is FBVS at?">
        <p>
          Day-0, as of December 2026: the founding team is being built first. No product has
          launched yet, and FBVS does not claim clients, revenue, or funding.
        </p>
      </Section>
      <Section heading="Is FBVS an agency?">
        <p>
          No. FBVS is not an agency and does not take custom client work. It builds its own
          products through its own audience-first process.
        </p>
      </Section>
      <Section heading="Who is FBVS building for?">
        <p>
          Business owners, e-commerce sellers, and startup founders — starting in Bangladesh. It
          is not limited to F-commerce sellers.
        </p>
      </Section>
      <Section heading="How does the FBVS model work?">
        <ol className="list-decimal space-y-2 pl-6">
          <li>Build a tight founding team.</li>
          <li>Offer a free utility to build a real base.</li>
          <li>Learn the base's actual pain points.</li>
          <li>Build an MVP.</li>
          <li>Closed beta with that base, then launch through it.</li>
        </ol>
      </Section>
      <Section heading="Who founded FBVS?">
        <p>
          <Link to="/founder/abdullah-al-hadi" className="text-[#C6FF00] hover:underline">
            Abdullah Al Hadi
          </Link>{' '}
          founded Future Builders Venture Studio (FBVS) in Bangladesh.
        </p>
        <p>Contact: {mailLink}</p>
      </Section>
    </Shell>
  );
}

export function JoinPage() {
  const r = SEO_ROUTES.join;
  useSEO(r.title, r.description, { path: r.path });
  return (
    <Shell eyebrow="Join FBVS" title="Join Future Builders Venture Studio (FBVS)">
      <p>{ORG_DEFINITION}</p>
      <Section heading="How can I join FBVS?">
        <p>
          FBVS is recruiting founding partners while the team is being built. Email {mailLink}{' '}
          with who you are, what you can own, and how much time you can genuinely give.
        </p>
      </Section>
      <Section heading="Does FBVS pay a fixed salary?">
        <p>
          No fixed salary at this Day-0 stage, including for the founder. Terms are
          ownership-first and are explained plainly before anyone commits — only apply if that
          works for you.
        </p>
      </Section>
      <Section heading="Who should apply?">
        <p>
          People who can own growth and distribution, sales, operations, or product building, and
          who want to build from Day-0 rather than join a finished company.
        </p>
        <p>
          See the current <Link to="/team" className="text-[#C6FF00] hover:underline">FBVS team</Link>{' '}
          and <Link to="/about" className="text-[#C6FF00] hover:underline">about FBVS</Link>.
        </p>
      </Section>
    </Shell>
  );
}

export function BnPage() {
  const r = SEO_ROUTES.bn;
  useSEO(r.title, r.description, { path: r.path });
  return (
    <Shell eyebrow="বাংলা · FBVS" title="Future Builders Venture Studio (FBVS)">
      <p>
        Future Builders Venture Studio (FBVS) বাংলাদেশের একটি Day-0, audience-first AI venture
        studio। প্রতিষ্ঠাতা Abdullah Al Hadi। এটা কোনো agency নয় — client-এর কাজ নেওয়া হয় না।
      </p>
      <Section heading="এখন কোন পর্যায়ে আছে?">
        <p>
          এখন চলছে founding team গড়ার পর্যায়। Team তৈরি হলে প্রথমে একটি free utility দিয়ে
          business owner, e-commerce seller আর startup founder-দের আসল সমস্যাগুলো বোঝা হবে।
          তারপর সেই সমস্যা থেকেই MVP, এরপর closed beta। কোনো product এখনো launch হয়নি — এটা
          আমরা লুকাই না।
        </p>
      </Section>
      <Section heading="যোগ দিতে চান?">
        <p>
          যারা শুরুর দিন থেকে founding partner হিসেবে গড়তে চান, তাদের জন্যই এই সময়টা।{' '}
          <Link to="/join" className="text-[#C6FF00] hover:underline">
            Join FBVS
          </Link>{' '}
          দেখুন, অথবা email করুন: {mailLink}
        </p>
      </Section>
    </Shell>
  );
}

export function NotFoundPage() {
  useSEO('Page not found | Future Builders Venture Studio (FBVS)', 'This page does not exist on Future Builders Venture Studio (FBVS).', {
    noIndex: true,
  });
  return (
    <Shell eyebrow="404" title="Page not found">
      <p>This page does not exist on Future Builders Venture Studio (FBVS).</p>
      <p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[#C6FF00] hover:underline"
        >
          Back to FBVS home <ArrowUpRight className="h-4 w-4" />
        </Link>
      </p>
    </Shell>
  );
}
