import { useEffect } from 'react';

import { useLanguage } from '../context/LanguageContext';
import { SITE_ORIGIN } from '../seo/routes';
import type { Language } from '../types/studio';

const CANONICAL_ORIGIN = SITE_ORIGIN;
const DEFAULT_OG_IMAGE = '/og-image.png';
const DEFAULT_OG_IMAGE_ALT =
  'Future Builders Venture Studio (FBVS) — We’re building the team before the product.';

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

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

/**
 * Keeps title, description, canonical, Open Graph / Twitter tags,
 * robots and <html lang> in sync on every SPA navigation — not just
 * first load. Static shells (index.html, prerender, api/team) carry
 * the same values for crawlers that do not run JS.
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
      langOption ??
      (cleanPath === '/bn' ? 'bn' : cleanPath === '/admin' ? 'en' : contextLang);
    const resolvedOgType =
      ogType ?? (cleanPath.startsWith('/founder/') ? 'profile' : 'website');

    const rawImage = (ogImage ?? '').trim() || DEFAULT_OG_IMAGE;
    const fullImage = rawImage.startsWith('http')
      ? rawImage
      : `${CANONICAL_ORIGIN}${rawImage.startsWith('/') ? rawImage : `/${rawImage}`}`;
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
      upsertMeta('property', 'og:image:alt', DEFAULT_OG_IMAGE_ALT);
    }
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', fullImage);
    if (isDefaultImage) {
      upsertMeta('name', 'twitter:image:alt', DEFAULT_OG_IMAGE_ALT);
    }
    upsertCanonical(canonicalUrl);
  }, [title, description, path, noIndex, ogImage, ogType, langOption, contextLang]);
}
