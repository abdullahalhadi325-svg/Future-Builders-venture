import { useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Github, Globe, Instagram, Linkedin, Mail } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { founderPhotoCandidates } from '../lib/founderPhoto';
import type { MemberTier, TeamMember } from '../types/studio';

interface PortraitMemberCardProps {
  member: TeamMember;
  tierOverride?: MemberTier;
}

function XSocialIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 4l16 16" />
      <path d="M20 4L4 20" />
    </svg>
  );
}

const ASPECT_BY_TIER: Record<MemberTier, string> = {
  1: 'aspect-[3/4]',
  2: 'aspect-[4/5]',
  3: 'aspect-square',
};

/**
 * Guard against outdated CMS rows that still carry the old inflated
 * titles. Until those rows are updated, fall back to plain wording.
 */
const OUTDATED_WORDING =
  /coh[o]rt|ch[i]ef|c[e]o|dh[a]ka|ঢাকা|কোহর্ট|চিফ|সিইও|spr[i]nt|track lead/i;

function plainText(value: string | undefined, fallback: string): string {
  const text = (value ?? '').trim();
  return text && !OUTDATED_WORDING.test(text) ? text : fallback;
}

/**
 * Safe external href, or null to drop the link entirely. Rejects
 * javascript:/data:/vbscript: and bare #anchors from CMS rows, and
 * anything with spaces; bare domains get https:// prepended.
 */
function formatHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (trimmed.startsWith('#')) return null;
  if (/^(javascript|data|vbscript|mailto|tel):/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const bare = trimmed.replace(/^\/\//, '');
  return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(bare) ? `https://${bare}` : null;
}

function memberLink(
  value: string | undefined,
  label: string,
  icon: ReactElement,
): MemberLink | null {
  const href = value?.trim() ? formatHref(value) : null;
  return href ? { href, label, icon } : null;
}

interface MemberLink {
  href: string;
  label: string;
  icon: ReactElement;
}

export function PortraitMemberCard({ member, tierOverride }: PortraitMemberCardProps) {
  const { lang, t } = useLanguage();
  const { data } = useStudioData();
  const [failedSrcs, setFailedSrcs] = useState<string[]>([]);

  const tier: MemberTier = tierOverride ?? member.tier ?? 3;
  const isFounderCard = Boolean(member.is_founder || member.profile_slug === 'abdullah-al-hadi');
  // Only the one real founder route exists; any other (or missing)
  // slug gets no link instead of a 404.
  const founderRoute =
    member.profile_slug === 'abdullah-al-hadi' ? '/founder/abdullah-al-hadi' : null;

  const roleLabel = isFounderCard
    ? t('Founder', 'প্রতিষ্ঠাতা')
    : t(
        plainText(member.role_en, 'Founding partner'),
        plainText(member.role_bn, plainText(member.role_en, 'Founding partner'))
      );
  const badgeLabel = isFounderCard
    ? t('Founder', 'প্রতিষ্ঠাতা')
    : t(
        plainText(member.stage_badge_en, 'Founding team'),
        plainText(member.stage_badge_bn, plainText(member.stage_badge_en, 'Founding team'))
      );
  // BN name falls back to EN when the CMS BN field is empty (and the
  // reverse), so a card never shows a blank name.
  const displayName = t(
    member.name_en?.trim() || member.name_bn?.trim() || '',
    member.name_bn?.trim() || member.name_en?.trim() || ''
  );

  // CMS avatar first (the founder's included); the founder's real
  // local photo is the fallback, never a stock/generated substitute.
  // If the CMS image fails to load, onError swaps to that fallback,
  // and only then to the initials panel below.
  const rawCmsAvatar = member.avatar_url?.trim() || '';
  const cmsAvatar =
    /^(https?:\/\/|\/(?!\/))/.test(rawCmsAvatar) ? rawCmsAvatar : '';
  const avatarCandidates = isFounderCard
    ? founderPhotoCandidates(data.site_settings, data.team_members, member)
    : [cmsAvatar].filter(Boolean);
  const avatarUrl = avatarCandidates.find((src) => !failedSrcs.includes(src)) ?? '';

  const email = member.email?.trim() ?? '';
  const links: MemberLink[] = [
    memberLink(
      member.facebook_url,
      'Facebook',
      <Facebook className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
    ),
    memberLink(
      member.instagram_url,
      'Instagram',
      <Instagram className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
    ),
    memberLink(
      member.linkedin_url,
      'LinkedIn',
      <Linkedin className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
    ),
    memberLink(
      member.github_url,
      'GitHub',
      <Github className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
    ),
    memberLink(
      member.x_url,
      // The X account on the founder record is the studio account,
      // not his personal one, so it is labelled that way.
      isFounderCard ? 'X (FBVS studio account)' : 'X',
      <XSocialIcon />,
    ),
    memberLink(
      member.portfolio_url,
      'Portfolio',
      <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
    ),
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? {
          href: `mailto:${email}`,
          label: 'Email',
          icon: <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        }
      : null,
  ]
    .filter((link): link is MemberLink => link !== null)
    .slice(0, 4);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0C] ${ASPECT_BY_TIER[tier]}`}
    >
      {avatarUrl ? (
        <img
          key={avatarUrl}
          src={avatarUrl}
          alt={`${displayName}, ${roleLabel}, Future Builders Venture Studio (FBVS)`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrcs((prev) => [...prev, avatarUrl])}
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B0B0D]">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-lg font-bold tracking-tight text-[#C6FF00]"
          >
            FB
          </span>
          <span className="mt-3 font-display text-2xl font-semibold text-zinc-500">
            {member.initials}
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 z-10">
        <span
          className={`inline-flex items-center rounded-full border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider uppercase backdrop-blur-md ${
            isFounderCard ? 'text-[#C6FF00]' : 'text-zinc-200'
          }`}
        >
          {badgeLabel}
        </span>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/65 via-35% to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-between gap-2 px-4 pt-6 pb-4">
        <div className="min-w-0 flex-1">
          <h3
            className={`font-display text-base leading-tight font-semibold tracking-tight text-[#F5F5F7] sm:text-lg ${
              lang === 'bn' ? 'font-bangla' : ''
            }`}
          >
            {founderRoute ? (
              <Link
                to={founderRoute}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md after:absolute after:inset-0 after:content-['']"
              >
                <span className="truncate">{displayName}</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C6FF00]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <span className="inline-flex min-h-[44px] items-center">{displayName}</span>
            )}
          </h3>
          <p className="truncate text-xs leading-snug text-zinc-300/90">{roleLabel}</p>
        </div>

        {links.length > 0 && (
          <div className="relative z-20 flex flex-wrap items-center justify-end gap-1.5">
            {links.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.href.startsWith('mailto:') ? undefined : '_blank'}
                rel={item.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                aria-label={`${displayName} on ${item.label}`}
                title={item.label}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/40 text-zinc-200 backdrop-blur-sm transition-colors duration-150 hover:border-[#C6FF00]/35 hover:bg-[#C6FF00]/15 hover:text-[#C6FF00]"
              >
                {item.icon}
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
