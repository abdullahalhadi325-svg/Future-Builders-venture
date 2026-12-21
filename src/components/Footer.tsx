import { useState } from 'react';
import type { ElementType } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Github, Instagram } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { getContactEmail } from '../lib/forms';
import type { FormKind } from '../lib/forms';

/**
 * Facebook, Instagram and GitHub — no X. A CMS social URL is used
 * whenever it is a valid https URL (so an updated handle works
 * without a code change); empty or invalid values fall back to the
 * verified FBVS account below.
 */
const VERIFIED_SOCIALS: { id: string; label: string; url: string; icon: ElementType }[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/share/1AQhZvKXAo/',
    icon: Facebook,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/futurebuildersvs',
    icon: Instagram,
  },
  {
    id: 'github',
    label: 'GitHub',
    url: 'https://github.com/futurebuildersvs',
    icon: Github,
  },
];

function cmsSocialUrl(cmsUrl: string | undefined, fallback: string): string {
  const candidate = (cmsUrl ?? '').trim();
  if (!candidate) return fallback;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' && url.hostname.includes('.') ? candidate : fallback;
  } catch {
    return fallback;
  }
}

/** Logo with a text fallback if /logo.png ever fails to load. */
function FooterLogo() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-[#C6FF00]/30 bg-[#C6FF00]/[0.07] font-display text-[11px] font-bold tracking-tight text-[#C6FF00]"
      >
        FB
      </span>
    );
  }
  return (
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      width={30}
      height={30}
      onError={() => setFailed(true)}
      className="h-[30px] w-[30px] shrink-0 object-contain"
      draggable={false}
    />
  );
}

const DOOR_LINKS: { kind: FormKind; labelEn: string; labelBn: string }[] = [
  { kind: 'base', labelEn: 'Join the base', labelBn: 'Base-এ যোগ দিন' },
  { kind: 'client', labelEn: 'Client work', labelBn: 'Client-এর কাজ' },
  { kind: 'partner', labelEn: 'Founding partner', labelBn: 'Founding partner' },
];

const PAGE_LINKS = [
  { to: '/about', labelEn: 'About FBVS', labelBn: 'FBVS সম্পর্কে' },
  { to: '/founder/abdullah-al-hadi', labelEn: 'Abdullah Al Hadi, Founder', labelBn: 'Abdullah Al Hadi, প্রতিষ্ঠাতা' },
  { to: '/team', labelEn: 'Team', labelBn: 'টিম' },
  { to: '/join', labelEn: 'Join FBVS', labelBn: 'FBVS-এ যোগ দিন' },
  { to: '/bn', labelEn: 'বাংলা', labelBn: 'বাংলা' },
];

export function Footer() {
  const { lang, t } = useLanguage();
  const { data } = useStudioData();
  const settings = data.site_settings;
  const contactEmail = getContactEmail(settings);
  const socials = VERIFIED_SOCIALS.map((social) => ({
    ...social,
    url: cmsSocialUrl(
      social.id === 'facebook'
        ? settings.facebook_url
        : social.id === 'instagram'
          ? settings.instagram_url
          : settings.github_url,
      social.url
    ),
  }));

  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#050505]/95">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-md">
            <Link to="/" className="inline-flex min-h-[44px] items-center gap-2.5">
              <FooterLogo />
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F5F7]">
                Future Builders Venture Studio (FBVS)
              </span>
            </Link>
            <p
              className={`mt-3 text-sm text-zinc-400 ${
                lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-relaxed'
              }`}
            >
              {t(
                'Day 0 in Bangladesh. We are building the founding team and an open user base first, and client work will pay the bills while we build.',
                'বাংলাদেশে Day 0। আগে founding team আর সবার জন্য খোলা user base গড়ছি, পাশাপাশি client-এর কাজ থেকে revenue আসবে।'
              )}
            </p>
            <p className="mt-2 font-mono text-xs text-zinc-400">
              {t('Bangladesh', 'বাংলাদেশ')}
            </p>
            <p className="mt-2 text-sm">
              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex min-h-[44px] items-center text-zinc-300 hover:text-[#C6FF00]"
              >
                {contactEmail}
              </a>
            </p>
            <nav
              aria-label={t('FBVS pages', 'FBVS-এর পেজ')}
              className="-ml-2 flex flex-wrap gap-x-2 text-sm text-zinc-400"
            >
              {PAGE_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex min-h-[44px] items-center px-2 hover:text-[#C6FF00]"
                >
                  {t(link.labelEn, link.labelBn)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex flex-col items-start gap-6 md:items-end">
            <div>
              <p className="font-mono text-xs text-zinc-400 md:text-right">
                {t('Official FBVS accounts', 'FBVS-এর অফিশিয়াল অ্যাকাউন্ট')}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 md:justify-end">
                {socials.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.id}
                      href={social.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Future Builders Venture Studio (FBVS) on ${social.label}`}
                      title={social.label}
                      className="glass-icon-box"
                      style={{ width: 44, height: 44 }}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>

            <nav
              aria-label={t('Ways to join FBVS', 'FBVS-এ যুক্ত হওয়ার উপায়')}
              className="flex flex-col items-start gap-1 md:items-end"
            >
              {DOOR_LINKS.map((door) => (
                <Link
                  key={door.kind}
                  to={`/join?door=${door.kind}`}
                  state={{ door: door.kind }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-sm text-zinc-300 hover:text-[#C6FF00]"
                >
                  <span>{t(door.labelEn, door.labelBn)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              ))}
            </nav>

          </div>
        </div>

        <div className="mt-12 border-t border-white/[0.06] pt-6 text-xs text-zinc-400">
          <p>
            © {new Date().getFullYear()} Future Builders Venture Studio (FBVS).{' '}
            {t('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}
          </p>
        </div>
      </div>
    </footer>
  );
}
