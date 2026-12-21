import { useEffect } from 'react';

import { SITE_ORIGIN } from '../seo/routes';

const CANONICAL_ORIGIN = SITE_ORIGIN;

interface SEOOptions {
  path?: string;
  noIndex?: boolean;
  ogImage?: string;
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

export function useSEO(title: string, description: string, options?: SEOOptions): void {
  useEffect(() => {
    const cleanPath = options?.path ?? window.location.pathname;
    const canonicalUrl = `${CANONICAL_ORIGIN}${cleanPath === '/' ? '/' : cleanPath}`;
    const robotsValue = options?.noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robotsValue);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:site_name', 'Future Builders Venture Studio (FBVS)');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertCanonical(canonicalUrl);

    if (options?.ogImage) {
      const fullImg = options.ogImage.startsWith('http')
        ? options.ogImage
        : `${CANONICAL_ORIGIN}${options.ogImage}`;
      upsertMeta('property', 'og:image', fullImg);
      upsertMeta('name', 'twitter:image', fullImg);
    }
  }, [title, description, options?.path, options?.noIndex, options?.ogImage]);
}
