// Post-build prerender: writes a static HTML shell per public route with
// unique title/meta/canonical/OG/JSON-LD + answer-first static content inside
// #root (React replaces it on mount). Crawlers that do not render JS still
// see correct per-route identity. Keep in sync with src/seo/routes.ts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ORIGIN = 'https://future-builders-venture.vercel.app';
const DEFINITION =
  'Future Builders Venture Studio (FBVS) is a venture studio in Bangladesh, founded by Abdullah Al Hadi. We are building the founding team before the product: a user base open to everyone — clients, community and social users, free-utility users and ordinary people — whose real problems decide what we build, test in closed/beta with that base, and launch through it with near-zero ad spend. Client work is our revenue model, not our main purpose.';

const orgGraph = [
  {
    '@type': 'Organization',
    '@id': `${ORIGIN}/#organization`,
    name: 'Future Builders Venture Studio',
    alternateName: 'FBVS',
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/icon-512.png`,
    image: `${ORIGIN}/og-share-v3-20261221.png`,
    description: DEFINITION,
    email: 'fbventure.contact@gmail.com',
    founder: { '@id': `${ORIGIN}/founder/abdullah-al-hadi#person` },
    areaServed: 'BD',
    address: { '@type': 'PostalAddress', addressCountry: 'BD' },
    sameAs: [
      'https://www.facebook.com/share/1AQhZvKXAo/',
      'https://www.instagram.com/futurebuildersvs',
      'https://github.com/futurebuildersvs',
    ],
  },
  {
    '@type': 'WebSite',
    '@id': `${ORIGIN}/#website`,
    url: `${ORIGIN}/`,
    name: 'Future Builders Venture Studio (FBVS)',
    alternateName: 'FBVS',
    publisher: { '@id': `${ORIGIN}/#organization` },
    inLanguage: ['en', 'bn'],
  },
  {
    '@type': 'Person',
    '@id': `${ORIGIN}/founder/abdullah-al-hadi#person`,
    name: 'Abdullah Al Hadi',
    alternateName: ['Hadi', 'আব্দুল্লাহ আল হাদি'],
    jobTitle: 'Founder',
    url: `${ORIGIN}/founder/abdullah-al-hadi`,
    image: `${ORIGIN}/abdullah-al-hadi.jpg`,
    worksFor: { '@id': `${ORIGIN}/#organization` },
    email: 'fbventure.contact@gmail.com',
    nationality: { '@type': 'Country', name: 'Bangladesh' },
    description:
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a venture studio in Bangladesh building its founding team before its first product.',
  },
];

const breadcrumb = (name, urlPath) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Future Builders Venture Studio (FBVS)', item: `${ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name, item: `${ORIGIN}${urlPath}` },
  ],
});

const nav = `<nav><a href="/">Home</a> · <a href="/about">About FBVS</a> · <a href="/founder/abdullah-al-hadi">Founder</a> · <a href="/team">Team</a> · <a href="/join">Join FBVS</a> · <a href="/bn">বাংলা</a></nav><p>Contact: <a href="mailto:fbventure.contact@gmail.com">fbventure.contact@gmail.com</a></p>`;

const routes = [
  {
    path: '/about',
    title: 'About FBVS | Venture Studio, Bangladesh',
    description:
      'What Future Builders Venture Studio (FBVS) is and its production stage: founding team first, a user base open to everyone, problems from the base, closed/beta testing, launch through the base. Client work is the revenue model, not the main purpose.',
    ogType: 'website',
    lang: 'en',
    extraGraph: [breadcrumb('About FBVS', '/about')],
    body: `<header><h1>About Future Builders Venture Studio (FBVS)</h1><p>${DEFINITION}</p></header><main>
      <section><h2>What stage is FBVS at?</h2><p>513+ users, 18 team members and 6 chiefs are already part of FBVS; ventures move from real pain points to closed beta and launch through the base.</p></section>
      <section><h2>Does FBVS take client work?</h2><p>Yes — client work is our revenue model, not our main purpose. The main purpose is building our own products from the problems of a user base that is open to everyone.</p></section>
      <section><h2>Who can join the FBVS base?</h2><p>Everyone: clients, community and social users, free-utility users, and ordinary people. The base is not limited to clients or any one group — its real problems decide what FBVS builds.</p></section>
      <section><h2>How does the FBVS model work?</h2><ol><li>Build the founding team first.</li><li>Grow a user base open to everyone.</li><li>Learn the base's real problems.</li><li>Build the product those problems point to.</li><li>Closed/beta testing with the base, then launch through it with near-zero ad spend.</li></ol><p>Ventures are exploring/in validation; nothing is claimed as launched before it is.</p></section>
      <section><h2>Who founded FBVS?</h2><p><a href="/founder/abdullah-al-hadi">Abdullah Al Hadi</a> founded Future Builders Venture Studio (FBVS) in Bangladesh.</p></section>
      ${nav}</main>`,
  },
  {
    path: '/founder/abdullah-al-hadi',
    title: 'Abdullah Al Hadi | Founder, Future Builders Venture Studio (FBVS)',
    description:
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a venture studio in Bangladesh building its founding team before its first product.',
    ogType: 'profile',
    lang: 'en',
    extraGraph: [
      {
        '@type': 'ProfilePage',
        '@id': `${ORIGIN}/founder/abdullah-al-hadi#profilepage`,
        url: `${ORIGIN}/founder/abdullah-al-hadi`,
        name: 'Abdullah Al Hadi — Founder of Future Builders Venture Studio (FBVS)',
        mainEntity: { '@id': `${ORIGIN}/founder/abdullah-al-hadi#person` },
        about: { '@id': `${ORIGIN}/#organization` },
      },
      breadcrumb('Abdullah Al Hadi', '/founder/abdullah-al-hadi'),
    ],
    body: `<header><img src="/abdullah-al-hadi.jpg" alt="Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)" width="400" height="400" /><h1>Abdullah Al Hadi — Founder of FBVS</h1><p>Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a venture studio in Bangladesh.</p></header><main>
      <section><h2>About Abdullah Al Hadi</h2><p>Abdullah Al Hadi founded Future Builders Venture Studio (FBVS) in Bangladesh. FBVS is building its founding team before the product, then a user base open to everyone whose real problems decide what gets built and tested in closed/beta. Client work is the revenue model, not the main purpose.</p></section>
      ${nav}</main>`,
  },
  // /team is intentionally NOT prerendered: vercel.json rewrites it to
  // api/team.mjs (dynamic CMS team SEO). A static dist/team/index.html
  // would shadow that rewrite — Vercel serves the filesystem first.
  {
    path: '/join',
    title: 'Join FBVS | Founding Partner Roles, Bangladesh',
    description:
      'Join Future Builders Venture Studio (FBVS) as a founding partner in Bangladesh. Founding terms, plainly: no fixed salary, 30% commission for the first 3 months, written equity/profit-share after 90 days. Email fbventure.contact@gmail.com.',
    ogType: 'website',
    lang: 'en',
    extraGraph: [breadcrumb('Join FBVS', '/join')],
    body: `<header><h1>Join Future Builders Venture Studio (FBVS)</h1><p>${DEFINITION}</p></header><main>
      <section><h2>How can I join FBVS?</h2><p>FBVS is recruiting founding partners while the team is being built. Email <a href="mailto:fbventure.contact@gmail.com">fbventure.contact@gmail.com</a> with who you are, what you can own, and how much time you can genuinely give.</p></section>
      <section><h2>What are the founding partner terms?</h2><p>No fixed salary in the founding stage: 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days. Only apply if that works for you.</p></section>
      <section><h2>Who should apply?</h2><p>People who can own growth and distribution, sales, operations, or product building, and who want to build with a growing studio rather than join a finished company.</p></section>
      ${nav}</main>`,
  },
  {
    path: '/share',
    title: 'Join FBVS | Future Builders Venture Studio (FBVS)',
    description:
      '513+ users, 18 team members and 6 chiefs are already building with Future Builders Venture Studio (FBVS) in Bangladesh. Join the base — your real problems decide what we build.',
    ogType: 'website',
    lang: 'en',
    extraGraph: [breadcrumb('Join FBVS', '/share')],
    body: `<header><h1>Join Future Builders Venture Studio (FBVS)</h1><p>513+ users building what's next in Bangladesh.</p></header><main><p>${DEFINITION}</p><p><a href="/join">Join FBVS</a></p>${nav}</main>`,
  },
  {
    path: '/bn',
    title: 'Future Builders Venture Studio (FBVS) | বাংলাদেশের Venture Studio',
    description:
      'FBVS বাংলাদেশের একটি venture studio, প্রতিষ্ঠাতা Abdullah Al Hadi। আগে founding team, তারপর সবার জন্য খোলা user base — তাদের আসল সমস্যা থেকেই product। Client work হলো revenue model, মূল উদ্দেশ্য নয়।',
    ogType: 'website',
    lang: 'bn',
    extraGraph: [breadcrumb('বাংলা', '/bn')],
    body: `<header><h1>Future Builders Venture Studio (FBVS)</h1><p>Future Builders Venture Studio (FBVS) বাংলাদেশের একটি venture studio। প্রতিষ্ঠাতা Abdullah Al Hadi। আগে founding team গড়া হচ্ছে, product তার পরে। Client work হলো revenue model, মূল উদ্দেশ্য নয়।</p></header><main>
      <section><h2>এখন কোন পর্যায়ে আছে?</h2><p>এখন চলছে founding team গড়ার পর্যায়। তারপর সবার জন্য খোলা একটি user base — client, community/social user, free-utility user, সাধারণ মানুষ সবাই। তাদের আসল সমস্যা থেকেই product তৈরি হবে, closed/beta testing-ও সেই base-এর সঙ্গেই, launch-ও base দিয়েই, প্রায় শূন্য ad খরচে। কোনো product এখনো launch হয়নি — venture গুলো exploring/in validation পর্যায়ে আছে।</p></section>
      <section><h2>যোগ দিতে চান?</h2><p>যারা শুরুর দিন থেকে founding partner হিসেবে গড়তে চান, তাদের জন্যই এই সময়টা। <a href="/join">Join FBVS</a> দেখুন, অথবা email করুন: <a href="mailto:fbventure.contact@gmail.com">fbventure.contact@gmail.com</a></p></section>
      ${nav}</main>`,
  },
];

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

function esc(s) {
  return s
    .replace(/&/g, () => '&amp;')
    .replace(/"/g, () => '&quot;')
    .replace(/</g, () => '&lt;');
}

function render(route) {
  const url = `${ORIGIN}${route.path}`;
  // Escape "<" so CMS-style text can never break out of the script tag.
  const jsonLd = JSON.stringify(
    { '@context': 'https://schema.org', '@graph': [...orgGraph, ...route.extraGraph] },
    null,
    2
  )
    .replace(/</g, () => '\\u003c')
    .replace(/>/g, () => '\\u003e')
    .replace(/&/g, () => '\\u0026');
  // Replacer functions everywhere: a string replacement would interpret
  // "$&" / "$'" etc. inside route/CMS-style content as substitution
  // patterns and corrupt the output.
  let html = template;
  html = html.replace(/<html lang="[^"]*"/, () => `<html lang="${route.lang}"`);
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(route.title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*" \/>/,
    () => `<meta name="description" content="${esc(route.description)}" />`
  );
  if (route.noCanonical) {
    // 404: no canonical (and no og:url below) — a canonical would tell
    // crawlers this error page is a real, indexable URL.
    html = html.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, () => '');
  } else {
    html = html.replace(
      /<link rel="canonical" href="[^"]*" \/>/,
      () => `<link rel="canonical" href="${url}" />`
    );
  }
  // hreflang alternates exist only for the home (en) <-> /bn pair.
  // Every other route must not claim the home page as its alternate.
  if (route.path !== '/bn') {
    html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g, () => '');
  }
  html = html.replace(
    /<meta property="og:image" content="[^"]*" \/>/,
    () => `<meta property="og:image" content="${ORIGIN}/og-share-v3-20261221.png" />`
  );
  html = html.replace(
    /<meta name="twitter:image" content="[^"]*" \/>/,
    () => `<meta name="twitter:image" content="${ORIGIN}/og-share-v3-20261221.png" />`
  );
  html = html.replace(
    /<meta property="og:type" content="[^"]*" \/>/,
    () => `<meta property="og:type" content="${route.ogType}" />`
  );
  if (route.noCanonical) {
    html = html.replace(/\s*<meta property="og:url" content="[^"]*" \/>/, () => '');
  } else {
    html = html.replace(
      /<meta property="og:url" content="[^"]*" \/>/,
      () => `<meta property="og:url" content="${url}" />`
    );
  }
  html = html.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    () => `<meta property="og:title" content="${esc(route.title)}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*" \/>/,
    () => `<meta property="og:description" content="${esc(route.description)}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    () => `<meta name="twitter:title" content="${esc(route.title)}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*" \/>/,
    () => `<meta name="twitter:description" content="${esc(route.description)}" />`
  );
  if (route.lang === 'bn') {
    html = html.replace(
      /<meta property="og:locale" content="[^"]*" \/>/,
      () => '<meta property="og:locale" content="bn_BD" />'
    );
    // The template's alternate is bn_BD (for the English home page);
    // on /bn itself the alternate is the English home page.
    html = html.replace(
      /<meta property="og:locale:alternate" content="[^"]*" \/>/,
      () => '<meta property="og:locale:alternate" content="en_US" />'
    );
  } else {
    // No Bangla twin exists for these routes; claiming bn_BD as an
    // alternate locale would point crawlers at a page that is not one.
    html = html.replace(
      /\s*<meta property="og:locale:alternate" content="[^"]*" \/>/,
      () => ''
    );
  }
  html = html.replace(
    /<!--SEO_JSONLD_START-->[\s\S]*?<!--SEO_JSONLD_END-->/,
    () =>
      `<!--SEO_JSONLD_START-->\n    <script type="application/ld+json">\n${jsonLd}\n    </script>\n    <!--SEO_JSONLD_END-->`
  );
  html = html.replace(
    /<!--SEO_STATIC_START-->[\s\S]*?<!--SEO_STATIC_END-->/,
    () => `<!--SEO_STATIC_START-->\n${route.body}\n      <!--SEO_STATIC_END-->`
  );
  // Assert every identity tag really landed; a template change that
  // breaks any replace pattern above must fail the build, not ship
  // the home page's meta on every route.
  const markers = [
    `<html lang="${route.lang}"`,
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    `<meta property="og:type" content="${route.ogType}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    `<meta property="og:image" content="${ORIGIN}/og-share-v3-20261221.png" />`,
    `<meta name="twitter:title" content="${esc(route.title)}" />`,
    `<meta name="twitter:description" content="${esc(route.description)}" />`,
    '<!--SEO_JSONLD_START-->',
    '<!--SEO_STATIC_START-->',
  ];
  if (!route.noCanonical) {
    markers.push(
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:url" content="${url}" />`
    );
  }
  if (route.lang === 'bn') {
    markers.push(
      '<meta property="og:locale" content="bn_BD" />',
      '<meta property="og:locale:alternate" content="en_US" />',
      `hreflang="bn" href="${ORIGIN}/bn"`
    );
  }
  for (const marker of markers) {
    if (!html.includes(marker)) {
      throw new Error(`prerender ${route.path}: marker missing: ${marker.slice(0, 80)}`);
    }
  }
  if (route.noCanonical && html.includes('rel="canonical"')) {
    throw new Error(`prerender ${route.path}: canonical must be absent`);
  }
  if (route.lang !== 'bn' && html.includes('og:locale:alternate')) {
    throw new Error(`prerender ${route.path}: og:locale:alternate must be absent`);
  }
  return html;
}

for (const route of routes) {
  const outDir = path.join(dist, route.path);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), render(route));
  console.log('prerendered', route.path);
}

// Real 404 shell (Vercel serves /404.html with 404 status for unknown paths
// when no rewrite matches; see vercel.json).
const notFound = render({
  path: '/404',
  noCanonical: true,
  title: 'Page not found | Future Builders Venture Studio (FBVS)',
  description: 'This page does not exist on Future Builders Venture Studio (FBVS).',
  ogType: 'website',
  lang: 'en',
  extraGraph: [],
  body: `<header><h1>Page not found</h1><p>This page does not exist on Future Builders Venture Studio (FBVS).</p></header><main>${nav}</main>`,
}).replace(
  /<meta name="robots" content="[^"]*" \/>/,
  () => '<meta name="robots" content="noindex, follow" />'
);
fs.writeFileSync(path.join(dist, '404.html'), notFound);
console.log('prerendered /404.html');
