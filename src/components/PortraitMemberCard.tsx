import { useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Github, Globe, Instagram, Mail } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';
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

function formatHref(value: string): string {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

interface MemberLink {
  href: string;
  label: string;
  icon: ReactElement;
}

export function PortraitMemberCard({ member, tierOverride }: PortraitMemberCardProps) {
  const { lang, t } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  const tier: MemberTier = tierOverride ?? member.tier ?? 3;
  const isFounderCard = Boolean(member.is_founder || member.profile_slug === 'abdullah-al-hadi');
  const founderRoute = isFounderCard
    ? `/founder/${member.profile_slug ?? 'abdullah-al-hadi'}`
    : null;

  const roleLabel = isFounderCard
    ? t('Founder', 'প্রতিষ্ঠাতা')
    : t(
        plainText(member.role_en, 'Founding partner'),
        plainText(member.role_bn, 'Founding partner')
      );
  const badgeLabel = isFounderCard
    ? t('Founder', 'প্রতিষ্ঠাতা')
    : t(
        plainText(member.stage_badge_en, 'Founding team'),
        plainText(member.stage_badge_bn, 'Founding team')
      );

  // The founder's real photo, never a stock or generated substitute.
  const avatarUrl = isFounderCard ? '/abdullah-al-hadi.jpg' : member.avatar_url;

  const links: MemberLink[] = [
    member.facebook_url?.trim()
      ? {
          href: formatHref(member.facebook_url),
          label: 'Facebook',
          icon: <Facebook className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        }
      : null,
    member.instagram_url?.trim()
      ? {
          href: formatHref(member.instagram_url),
          label: 'Instagram',
          icon: <Instagram className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        }
      : null,
    member.github_url?.trim()
      ? {
          href: formatHref(member.github_url),
          label: 'GitHub',
          icon: <Github className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        }
      : null,
    member.x_url?.trim()
      ? {
          href: formatHref(member.x_url),
          // The X account on the founder record is the studio account,
          // not his personal one, so it is labelled that way.
          label: isFounderCard ? 'X (FBVS studio account)' : 'X',
          icon: <XSocialIcon />,
        }
      : null,
    member.portfolio_url?.trim()
      ? {
          href: formatHref(member.portfolio_url),
          label: 'Portfolio',
          icon: <Globe className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        }
      : null,
    member.email?.trim()
      ? {
          href: `mailto:${member.email.trim()}`,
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
      {avatarUrl && !imgFailed ? (
        <img
          src={avatarUrl}
          alt={`${member.name_en}, ${roleLabel}, Future Builders Venture Studio (FBVS)`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B0B0D]">
          <BrandMark size={40} className="opacity-75" />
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
                <span className="truncate">{t(member.name_en, member.name_bn)}</span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C6FF00]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <span className="inline-flex min-h-[44px] items-center">
                {t(member.name_en, member.name_bn)}
              </span>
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
                aria-label={`${member.name_en} on ${item.label}`}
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
