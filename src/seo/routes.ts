// Single source of truth for FBVS identity + SEO/AEO/GEO metadata.
// On a future custom-domain move, change SITE_ORIGIN here, in index.html,
// public/robots.txt, public/sitemap.xml, public/llms.txt — then 301 the old host.
export const SITE_ORIGIN = 'https://future-builders-venture.vercel.app';
export const ORG_NAME = 'Future Builders Venture Studio';
export const ORG_SHORT = 'FBVS';
export const ORG_EMAIL = 'fbventure.contact@gmail.com';
export const FOUNDER_NAME = 'Abdullah Al Hadi';
export const ORG_DEFINITION =
  'Future Builders Venture Studio (FBVS) is a Day-0, audience-first AI venture studio in Bangladesh, founded by Abdullah Al Hadi, that is building its founding team first, then will use a free utility to learn real pain points from business owners, e-commerce sellers, and startup founders before building an MVP for closed beta — it is not an agency.';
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
    title: 'Future Builders Venture Studio (FBVS) | AI Venture Studio in Bangladesh',
    description:
      'FBVS is a Day-0, audience-first AI venture studio in Bangladesh founded by Abdullah Al Hadi. Not an agency — building the founding team, then free utility to MVP.',
    ogType: 'website',
    lang: 'en',
  },
  about: {
    path: '/about',
    title: 'About FBVS | Audience-First Venture Studio, Bangladesh',
    description:
      'What Future Builders Venture Studio (FBVS) is, who it is for, and its honest Day-0 stage: team first, free utility, pain points, MVP, closed beta. Not an agency.',
    ogType: 'website',
    lang: 'en',
  },
  founder: {
    path: '/founder/abdullah-al-hadi',
    title: 'Abdullah Al Hadi | Founder, Future Builders Venture Studio (FBVS)',
    description:
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a Day-0 audience-first AI venture studio in Bangladesh building its founding team first.',
    ogType: 'profile',
    lang: 'en',
  },
  team: {
    path: '/team',
    title: 'Team | Future Builders Venture Studio (FBVS) Bangladesh',
    description:
      'The founding team of Future Builders Venture Studio (FBVS) is being built now in Bangladesh. Only confirmed members are listed here, with their real roles.',
    ogType: 'website',
    lang: 'en',
  },
  join: {
    path: '/join',
    title: 'Join FBVS | Founding Partner Roles, Venture Studio Bangladesh',
    description:
      'Join Future Builders Venture Studio (FBVS) as a founding partner in Bangladesh. Day-0 stage, ownership-first terms explained plainly. Email fbventure.contact@gmail.com.',
    ogType: 'website',
    lang: 'en',
  },
  bn: {
    path: '/bn',
    title: 'Future Builders Venture Studio (FBVS) | বাংলাদেশের AI Venture Studio',
    description:
      'FBVS বাংলাদেশের Day-0, audience-first AI venture studio, প্রতিষ্ঠাতা Abdullah Al Hadi। Agency নয় — আগে founding team, তারপর free utility থেকে MVP।',
    ogType: 'website',
    lang: 'bn',
  },
};
