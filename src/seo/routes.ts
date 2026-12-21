// Single source of truth for FBVS identity + SEO/AEO/GEO metadata.
// On a future custom-domain move, change SITE_ORIGIN here, in index.html,
// public/robots.txt, public/sitemap.xml, public/llms.txt — then 301 the old host.
export const SITE_ORIGIN = 'https://future-builders-venture.vercel.app';
export const ORG_NAME = 'Future Builders Venture Studio';
export const ORG_SHORT = 'FBVS';
export const ORG_EMAIL = 'fbventure.contact@gmail.com';
export const FOUNDER_NAME = 'Abdullah Al Hadi';
// The plan, said plainly: Day-0, team first; a user base open to
// everyone; their problems decide the product; closed/beta testing in
// the base; launch through the base with near-zero ad spend. Client
// work is the revenue model, not the main purpose.
export const ORG_DEFINITION =
  'Future Builders Venture Studio (FBVS) is a Day-0 venture studio in Bangladesh, founded by Abdullah Al Hadi. We are building the founding team before the product: a user base open to everyone — clients, community and social users, free-utility users and ordinary people — whose real problems decide what we build, test in closed/beta with that base, and launch through it with near-zero ad spend. Client work is our revenue model, not our main purpose.';
export const ORG_SAME_AS = [
  'https://www.facebook.com/share/1AQhZvKXAo/',
  'https://www.instagram.com/futurebuildersvs',
  'https://github.com/futurebuildersvs',
];

export interface SeoRoute {
  path: string;
  title: string;
  description: string;
  ogType: 'website' | 'profile';
  lang: 'en' | 'bn';
}

export const SEO_ROUTES: Record<string, SeoRoute> = {
  home: {
    path: '/',
    title: 'Future Builders Venture Studio (FBVS) | Day-0 Venture Studio in Bangladesh',
    description:
      'FBVS is a Day-0 venture studio in Bangladesh, founded by Abdullah Al Hadi. Team first, then a user base open to everyone — their problems decide the product. Client work is the revenue model, not the main purpose.',
    ogType: 'website',
    lang: 'en',
  },
  about: {
    path: '/about',
    title: 'About FBVS | Day-0 Venture Studio, Bangladesh',
    description:
      'What Future Builders Venture Studio (FBVS) is and its honest Day-0 stage: founding team first, a user base open to everyone, problems from the base, closed/beta testing, launch through the base. Client work is the revenue model, not the main purpose.',
    ogType: 'website',
    lang: 'en',
  },
  founder: {
    path: '/founder/abdullah-al-hadi',
    title: 'Abdullah Al Hadi | Founder, Future Builders Venture Studio (FBVS)',
    description:
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a Day-0 venture studio in Bangladesh building its founding team before its first product.',
    ogType: 'profile',
    lang: 'en',
  },
  team: {
    path: '/team',
    title: 'Team | Future Builders Venture Studio (FBVS), Bangladesh',
    description:
      'The founding team of Future Builders Venture Studio (FBVS) is being built now in Bangladesh. Only confirmed members are listed here, with their real roles.',
    ogType: 'website',
    lang: 'en',
  },
  join: {
    path: '/join',
    title: 'Join FBVS | Founding Partner Roles, Bangladesh',
    description:
      'Join Future Builders Venture Studio (FBVS) as a founding partner in Bangladesh. Day-0 terms, plainly: no fixed salary, 30% commission for the first 3 months, written equity/profit-share after 90 days. Email fbventure.contact@gmail.com.',
    ogType: 'website',
    lang: 'en',
  },
  bn: {
    path: '/bn',
    title: 'Future Builders Venture Studio (FBVS) | বাংলাদেশের Day-0 Venture Studio',
    description:
      'FBVS বাংলাদেশের একটি Day-0 venture studio, প্রতিষ্ঠাতা Abdullah Al Hadi। আগে founding team, তারপর সবার জন্য খোলা user base — তাদের আসল সমস্যা থেকেই product। Client work হলো revenue model, মূল উদ্দেশ্য নয়।',
    ogType: 'website',
    lang: 'bn',
  },
};
