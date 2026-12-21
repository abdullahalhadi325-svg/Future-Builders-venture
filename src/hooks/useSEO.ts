import { useEffect } from 'react';

import { useLanguage } from '../context/LanguageContext';
import { SITE_ORIGIN } from '../seo/routes';
import type { Language } from '../types/studio';

const CANONICAL_ORIGIN = SITE_ORIGIN;
const DEFAULT_OG_IMAGE = '/og-share-v3-20261221.png';
const DEFAULT_OG_IMAGE_ALT =
  'Future Builders Venture Studio (FBVS) — 513+ users building what is next. Join FBVS.';

interface SEOOptions {
  path?: string;
  noIndex?: boolean;
  ogImage?: string;
  ogType?: 'website' | 'profile';
  lang?: Language;
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function removeMeta(attribute: 'name' | 'property', key: string): void {
  document.head.querySelector(`meta[${attribute}="${key}"]`)?.remove();
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Rebuild hreflang alternates for the current path on every SPA
 * navigation, so alternates from the previous route never linger.
 * Only the home page has a real Bangla URL (/bn); other routes get an
 * en + x-default pair pointing at themselves rather than a wrong bn
 * alternate. Noindex routes (admin, 404) get none.
 */
function rebuildHreflang(cleanPath: string, noIndex: boolean): void {
  document.head
    .querySelectorAll('link[rel="alternate"][hreflang]')
    .forEach((link) => link.remove());
  if (noIndex) return;

  const alternates: { hreflang: string; href: string }[] =
    cleanPath === '/' || cleanPath === '/bn'
      ? [
          { hreflang: 'en', href: `${CANONICAL_ORIGIN}/` },
          { hreflang: 'bn', href: `${CANONICAL_ORIGIN}/bn` },
          { hreflang: 'x-default', href: `${CANONICAL_ORIGIN}/` },
        ]
      : [
          { hreflang: 'en', href: `${CANONICAL_ORIGIN}${cleanPath}` },
          { hreflang: 'x-default', href: `${CANONICAL_ORIGIN}${cleanPath}` },
        ];

  for (const { hreflang, href } of alternates) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    document.head.appendChild(link);
  }
}

/**
 * Rebuild the JSON-LD graph for the current path on every SPA
 * navigation: Organization/WebSite/Person stay constant, the WebPage
 * node (url, name, description, inLanguage) always matches the route
 * actually being viewed.
 */
function rebuildJsonLd(args: {
  canonicalUrl: string;
  title: string;
  description: string;
  lang: Language;
  cleanPath: string;
}): void {
  document.head
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((script) => script.remove());

  const orgId = `${CANONICAL_ORIGIN}/#organization`;
  const websiteId = `${CANONICAL_ORIGIN}/#website`;
  const personId = `${CANONICAL_ORIGIN}/founder/abdullah-al-hadi#person`;

  const webPage: Record<string, unknown> = {
    '@type': 'WebPage',
    '@id': `${args.canonicalUrl}#webpage`,
    url: args.canonicalUrl,
    name: args.title,
    description: args.description,
    inLanguage: args.lang,
    isPartOf: { '@id': websiteId },
    about: { '@id': orgId },
  };
  if (args.cleanPath.startsWith('/founder/')) {
    webPage.mainEntity = { '@id': personId };
  }

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: 'Future Builders Venture Studio',
        alternateName: 'FBVS',
        url: `${CANONICAL_ORIGIN}/`,
        logo: `${CANONICAL_ORIGIN}/icon-512.png`,
        image: `${CANONICAL_ORIGIN}${DEFAULT_OG_IMAGE}`,
        description:
          'Future Builders Venture Studio (FBVS) is a venture studio in Bangladesh, founded by Abdullah Al Hadi. We are building the founding team before the product: a user base open to everyone — clients, community and social users, free-utility users and ordinary people — whose real problems decide what we build, test in closed/beta with that base, and launch through it with near-zero ad spend. Client work is our revenue model, not our main purpose.',
        email: 'fbventure.contact@gmail.com',
        founder: { '@id': personId },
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
        '@id': websiteId,
        url: `${CANONICAL_ORIGIN}/`,
        name: 'Future Builders Venture Studio (FBVS)',
        alternateName: 'FBVS',
        publisher: { '@id': orgId },
        inLanguage: ['en', 'bn'],
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: 'Abdullah Al Hadi',
        alternateName: ['Hadi', 'আব্দুল্লাহ আল হাদি'],
        jobTitle: 'Founder',
        url: `${CANONICAL_ORIGIN}/founder/abdullah-al-hadi`,
        image: `${CANONICAL_ORIGIN}/abdullah-al-hadi.jpg`,
        worksFor: { '@id': orgId },
        email: 'fbventure.contact@gmail.com',
        nationality: { '@type': 'Country', name: 'Bangladesh' },
        description:
          'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a venture studio in Bangladesh building its founding team before its first product.',
      },
      webPage,
    ],
  };

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = 'fbvs-jsonld';
  script.textContent = JSON.stringify(graph);
  document.head.appendChild(script);
}

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

/**
 * Keeps title, description, canonical, Open Graph / Twitter tags,
 * robots, hreflang, JSON-LD and <html lang> in sync on every SPA
 * navigation — not just first load. Static shells (index.html,
 * prerender, api/team) carry the same values for crawlers that do
 * not run JS.
 */
export function useSEO(title: string, description: string, options?: SEOOptions): void {
  const { lang: contextLang } = useLanguage();
  const path = options?.path;
  const noIndex = options?.noIndex;
  const ogImage = options?.ogImage;
  const ogType = options?.ogType;
  const langOption = options?.lang;

  useEffect(() => {
    const cleanPath = normalizePath(path ?? window.location.pathname);
    const canonicalUrl = `${CANONICAL_ORIGIN}${cleanPath}`;
    const robotsValue = noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    const lang: Language =
      cleanPath === '/bn'
        ? 'bn'
        : cleanPath === '/admin' || cleanPath.startsWith('/admin/')
          ? 'en'
          : (langOption ?? contextLang);
    const resolvedOgType =
      ogType ?? (cleanPath.startsWith('/founder/') ? 'profile' : 'website');

    // Only a site-relative path or a real http(s) URL may become the
    // OG image; anything else (javascript:, data:, protocol-relative)
    // falls back to the default card.
    const candidateImage = (ogImage ?? '').trim();
    const rawImage =
      /^https?:\/\/[^\s]+$/i.test(candidateImage) ||
      (candidateImage.startsWith('/') && !candidateImage.startsWith('//'))
        ? candidateImage
        : DEFAULT_OG_IMAGE;
    const fullImage = /^https?:\/\//i.test(rawImage)
      ? rawImage
      : `${CANONICAL_ORIGIN}${rawImage}`;
    const isDefaultImage = rawImage === DEFAULT_OG_IMAGE;

    document.title = title;
    document.documentElement.lang = lang;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robotsValue);
    upsertMeta('property', 'og:type', resolvedOgType);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:site_name', 'Future Builders Venture Studio (FBVS)');
    upsertMeta('property', 'og:locale', lang === 'bn' ? 'bn_BD' : 'en_US');
    upsertMeta('property', 'og:locale:alternate', lang === 'bn' ? 'en_US' : 'bn_BD');
    upsertMeta('property', 'og:image', fullImage);
    if (isDefaultImage) {
      upsertMeta('property', 'og:image:width', '1200');
      upsertMeta('property', 'og:image:height', '630');
      upsertMeta('property', 'og:image:type', 'image/png');
      upsertMeta('property', 'og:image:alt', DEFAULT_OG_IMAGE_ALT);
    } else {
      // A non-default image must not inherit the 1200x630 card's
      // dimensions/alt left over from a previous route.
      removeMeta('property', 'og:image:width');
      removeMeta('property', 'og:image:height');
      removeMeta('property', 'og:image:type');
      removeMeta('property', 'og:image:alt');
    }
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', fullImage);
    if (isDefaultImage) {
      upsertMeta('name', 'twitter:image:alt', DEFAULT_OG_IMAGE_ALT);
    } else {
      removeMeta('name', 'twitter:image:alt');
    }
    upsertCanonical(canonicalUrl);
    rebuildHreflang(cleanPath, Boolean(noIndex));
    rebuildJsonLd({ canonicalUrl, title, description, lang, cleanPath });
  }, [title, description, path, noIndex, ogImage, ogType, langOption, contextLang]);
}
