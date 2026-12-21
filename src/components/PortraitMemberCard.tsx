import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Facebook,
  Github,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';
import type { MemberTier, TeamMember } from '../types/studio';

interface PortraitMemberCardProps {
  member: TeamMember;
  tierOverride?: MemberTier;
}

function XSocialIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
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

function formatWhatsAppHref(v: string): string {
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  const d = t.replace(/[^\d]/g, '');
  return d ? `https://wa.me/${d}` : t;
}

function formatHref(v: string): string {
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

const btnCls =
  'inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 backdrop-blur-sm transition-colors duration-150 hover:border-[#C6FF00]/35 hover:bg-[#C6FF00]/15 hover:text-[#C6FF00]';

export function PortraitMemberCard({ member, tierOverride }: PortraitMemberCardProps) {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const tier: MemberTier = tierOverride ?? member.tier ?? 3;
  const isFounderCard = Boolean(member.is_founder || member.profile_slug === 'abdullah-al-hadi');
  const targetRoute = isFounderCard ? `/founder/${member.profile_slug ?? 'abdullah-al-hadi'}` : null;
  const badgeLabel = t(
    member.stage_badge_en ?? DEFAULT_STAGE_BADGE[tier].en,
    member.stage_badge_bn ?? DEFAULT_STAGE_BADGE[tier].bn
  );

  const links = [
    member.facebook_url?.trim() && { href: formatHref(member.facebook_url), label: 'Facebook', icon: <Facebook className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.whatsapp_url?.trim() && { href: formatWhatsAppHref(member.whatsapp_url), label: 'WhatsApp', icon: <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.email?.trim() && { href: `mailto:${member.email.trim()}`, label: 'Email', icon: <Mail className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.linkedin_url?.trim() && { href: formatHref(member.linkedin_url), label: 'LinkedIn', icon: <Linkedin className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.github_url?.trim() && { href: formatHref(member.github_url), label: 'GitHub', icon: <Github className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.instagram_url?.trim() && { href: formatHref(member.instagram_url), label: 'Instagram', icon: <Instagram className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.telegram_url?.trim() && { href: formatHref(member.telegram_url), label: 'Telegram', icon: <Send className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.portfolio_url?.trim() && { href: formatHref(member.portfolio_url), label: 'Portfolio', icon: <Globe className="h-3.5 w-3.5" strokeWidth={1.5} /> },
    member.x_url?.trim() && { href: formatHref(member.x_url), label: 'X', icon: <XSocialIcon className="h-3 w-3" /> },
  ].filter(Boolean) as { href: string; label: string; icon: JSX.Element }[];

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
      onKeyDown={targetRoute ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardActivate(); } } : undefined}
      role={targetRoute ? 'link' : undefined}
      tabIndex={targetRoute ? 0 : undefined}
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0A0A0C] ${ASPECT_BY_TIER[tier]} ${targetRoute ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]' : ''}`}
    >
      {member.avatar_url && !imgFailed ? (
        <img
          src={member.avatar_url}
          alt={`${member.name_en}${member.role_en ? `, ${member.role_en}` : ''} at Future Builders Venture Studio (FBVS)`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B0B0D]">
          <BrandMark size={40} className="opacity-75" />
          <span className="mt-3 font-display text-2xl font-semibold text-zinc-500">{member.initials}</span>
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 z-10">
        <span className={`inline-flex items-center rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider uppercase backdrop-blur-md ${isFounderCard ? 'text-[#C6FF00]' : 'text-zinc-200'}`}>
          {badgeLabel}
        </span>
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 backdrop-blur-[6px] [mask-image:linear-gradient(to_top,black_0%,black_25%,transparent_100%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/65 via-35% to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C6FF00]/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-end justify-between gap-2 px-4 pt-6 pb-4">
        <div className="min-w-0 flex-1">
          <h3 className={`flex items-center gap-1 font-display text-base leading-tight font-semibold tracking-tight text-[#F5F5F7] sm:text-lg ${lang === 'bn' ? 'font-bangla' : ''}`}>
            <span className="truncate">{t(member.name_en, member.name_bn)}</span>
            {isFounderCard && <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C6FF00]" strokeWidth={1.75} aria-hidden="true" />}
          </h3>
          <p className={`mt-0.5 truncate text-xs text-zinc-300/90 ${lang === 'bn' ? 'font-bangla leading-snug' : 'leading-snug'}`}>
            {t(member.role_en, member.role_bn)}
          </p>
        </div>

        {links.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 pb-0.5">
            {links.map((item) => (
              <motion.a
                key={item.label}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                href={item.href}
                target={item.href.startsWith('mailto:') ? undefined : '_blank'}
                rel={item.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                onClick={(e) => e.stopPropagation()}
                aria-label={`${member.name_en} ${item.label}`}
                className={btnCls}
              >
                {item.icon}
              </motion.a>
            ))}
          </div>
        )}
      </div>
    </motion.article>
  );
}
