import type { SiteSettings } from '../types/studio';

export type FormKind = 'base' | 'client' | 'partner';

export const OFFICIAL_EMAIL = 'fbventure.contact@gmail.com';

const MAILTO_SUBJECTS: Record<FormKind, string> = {
  base: 'Join the FBVS base',
  client: 'Client work inquiry — FBVS',
  partner: 'Founding partner application — FBVS',
};

function cleanUrl(value: string | undefined | null): string {
  const url = (value ?? '').trim();
  return /^https?:\/\//i.test(url) ? url : '';
}

/**
 * Google Form link for each door, set from the CMS (Site & Links).
 * Until a real form URL is saved, fall back to a pre-addressed email so
 * no button on the site is ever dead.
 */
export function getFormHref(settings: SiteSettings, kind: FormKind): string {
  const byKind: Record<FormKind, string> = {
    base: cleanUrl(settings.base_form_url),
    client: cleanUrl(settings.client_form_url),
    // external_form_url is the legacy single-form field; treat it as the
    // partner application until partner_form_url is filled in.
    partner: cleanUrl(settings.partner_form_url) || cleanUrl(settings.external_form_url),
  };
  if (byKind[kind]) return byKind[kind];
  const email = (settings.contact_email || OFFICIAL_EMAIL).trim() || OFFICIAL_EMAIL;
  return `mailto:${email}?subject=${encodeURIComponent(MAILTO_SUBJECTS[kind])}`;
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
