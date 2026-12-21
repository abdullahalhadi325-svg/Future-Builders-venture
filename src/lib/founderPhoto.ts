import type { SiteSettings, TeamMember } from '../types/studio';

export const FOUNDER_SEED_PHOTO = '/abdullah-al-hadi.jpg';

function validPhoto(value: string | undefined | null): string {
  const src = (value ?? '').trim();
  return /^(https?:\/\/|\/(?!\/))/.test(src) ? src : '';
}

/**
 * Single source of truth for the founder photo, used by the homepage
 * card, team cards, team fallback and the founder page.
 *
 * Two CMS fields can hold it: team_members.avatar_url (member edit)
 * and site_settings.hero_image_url (Site tab upload). Whichever one
 * Hadi actually changed (a custom URL, not the built-in seed photo)
 * wins everywhere; the seed photo is only the last fallback. This
 * fixes "new photo on founder page, old photo on home/team" when
 * only one of the two fields was updated.
 */
export function founderPhotoCandidates(
  settings: Pick<SiteSettings, 'hero_image_url'> | undefined,
  members: TeamMember[] | undefined,
  member?: TeamMember,
): string[] {
  const founder =
    member ??
    members?.find((m) => m.profile_slug === 'abdullah-al-hadi' || m.is_founder);
  const avatar = validPhoto(founder?.avatar_url);
  const hero = validPhoto(settings?.hero_image_url);
  const custom = [avatar, hero].filter((src) => src && src !== FOUNDER_SEED_PHOTO);
  return [...custom, avatar, hero, FOUNDER_SEED_PHOTO].filter(
    (src, index, all) => src && all.indexOf(src) === index,
  );
}

export function isFounderMember(member: TeamMember): boolean {
  return Boolean(member.is_founder || member.profile_slug === 'abdullah-al-hadi');
}
