import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Github, Linkedin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';
import type { MemberTier, TeamMember } from '../types/studio';

interface PortraitMemberCardProps {
  member: TeamMember;
  tierOverride?: MemberTier;
}

function XSocialIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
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

const DEFAULT_STAGE_BADGE: Record<MemberTier, { en: string; bn: string }> = {
  1: { en: 'Chief Panel', bn: 'চিফ প্যানেল' },
  2: { en: 'Track Lead', bn: 'ট্র্যাক লিড' },
  3: { en: 'Sprint Builder', bn: 'স্প্রিন্ট বিল্ডার' },
};

export function PortraitMemberCard({ member, tierOverride }: PortraitMemberCardProps) {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const tier: MemberTier = tierOverride ?? member.tier ?? 3;
  const aspectClass = ASPECT_BY_TIER[tier];
  const isFounderCard = Boolean(member.is_founder || member.profile_slug === 'abdullah-al-hadi');
  const targetRoute = isFounderCard
    ? `/founder/${member.profile_slug ?? 'abdullah-al-hadi'}`
    : null;

  const badgeLabel = t(
    member.stage_badge_en ?? DEFAULT_STAGE_BADGE[tier].en,
    member.stage_badge_bn ?? DEFAULT_STAGE_BADGE[tier].bn
  );

  const hasLinkedin = Boolean(member.linkedin_url && member.linkedin_url.trim().length > 0);
  const hasX = Boolean(member.x_url && member.x_url.trim().length > 0);
  const hasGithub = Boolean(member.github_url && member.github_url.trim().length > 0);
  const hasAnySocial = hasLinkedin || hasX || hasGithub;

  const handleCardActivate = () => {
    if (targetRoute) {
      navigate(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <motion.article
      whileHover={{ y: -2 }}
      whileTap={targetRoute ? { scale: 0.975 } : undefined}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onClick={targetRoute ? handleCardActivate : undefined}
      onKeyDown={
        targetRoute
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCardActivate();
              }
            }
          : undefined
      }
      role={targetRoute ? 'link' : undefined}
      tabIndex={targetRoute ? 0 : undefined}
      aria-label={
        targetRoute
          ? `${t(member.name_en, member.name_bn)} — ${t('View Founder Dossier', 'প্রতিষ্ঠাতা প্রোফাইল দেখুন')}`
          : t(member.name_en, member.name_bn)
      }
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0C] ${aspectClass} ${
        targetRoute
          ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]'
          : ''
      }`}
    >
      {/* Full-Bleed Editorial Portrait */}
      {member.avatar_url && !imgFailed ? (
        <img
          src={member.avatar_url}
          alt={`${member.name_en} — ${member.role_en}`}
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

      {/* Top-Left Minimal Stage Badge */}
      <div className="pointer-events-none absolute top-3 left-3 z-10">
        <span
          className={`inline-flex items-center rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase backdrop-blur-md ${
            isFounderCard ? 'text-[#C6FF00]' : 'text-zinc-200'
          }`}
        >
          {badgeLabel}
        </span>
      </div>

      {/* Subtle Progressive Backdrop Fade at Very Bottom Edge Only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 backdrop-blur-[6px] [mask-image:linear-gradient(to_top,black_0%,black_25%,transparent_100%)]"
      />

      {/* Seamless Multi-Stop Bottom Editorial Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/65 via-35% to-transparent"
      />

      {/* Subtle Specular Top Rim on Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C6FF00]/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Borderless Bottom Typography + Compact Bottom-Right Social Circles */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2.5 px-4 pt-6 pb-4">
        <div className="min-w-0 flex-1">
          <h3
            className={`flex items-center gap-1 font-display text-base leading-tight font-semibold tracking-tight text-[#F5F5F7] sm:text-lg ${
              lang === 'bn' ? 'font-bangla' : ''
            }`}
          >
            <span className="truncate">{t(member.name_en, member.name_bn)}</span>
            {isFounderCard && (
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C6FF00]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
          </h3>

          <p
            className={`mt-0.5 truncate text-xs text-zinc-300/90 ${
              lang === 'bn' ? 'font-bangla leading-snug' : 'leading-snug'
            }`}
          >
            {t(member.role_en, member.role_bn)}
          </p>
        </div>

        {hasAnySocial && (
          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {hasLinkedin && (
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                href={member.linkedin_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${member.name_en} on LinkedIn`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 backdrop-blur-sm transition-colors duration-150 hover:border-[#C6FF00]/35 hover:bg-[#C6FF00]/15 hover:text-[#C6FF00]"
              >
                <Linkedin className="h-3.5 w-3.5" strokeWidth={1.5} />
              </motion.a>
            )}
            {hasX && (
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                href={member.x_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${member.name_en} on X`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 backdrop-blur-sm transition-colors duration-150 hover:border-[#C6FF00]/35 hover:bg-[#C6FF00]/15 hover:text-[#C6FF00]"
              >
                <XSocialIcon className="h-3 w-3" />
              </motion.a>
            )}
            {hasGithub && (
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                href={member.github_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${member.name_en} on GitHub`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 backdrop-blur-sm transition-colors duration-150 hover:border-[#C6FF00]/35 hover:bg-[#C6FF00]/15 hover:text-[#C6FF00]"
              >
                <Github className="h-3.5 w-3.5" strokeWidth={1.5} />
              </motion.a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
