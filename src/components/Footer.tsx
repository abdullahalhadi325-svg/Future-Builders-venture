import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Github, Instagram, Linkedin, Youtube } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';

function XMarkIcon({ className = 'h-4 w-4' }: { className?: string }) {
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

export function Footer() {
  const { t } = useLanguage();
  const { data } = useStudioData();
  const { site_settings: settings } = data;

  const officialSocials = [
    { id: 'facebook', label: 'Facebook', url: settings.facebook_url, icon: Facebook },
    { id: 'instagram', label: 'Instagram', url: settings.instagram_url, icon: Instagram },
    { id: 'linkedin', label: 'LinkedIn', url: settings.linkedin_url, icon: Linkedin },
    { id: 'x', label: 'X', url: settings.x_url, icon: XMarkIcon },
    { id: 'github', label: 'GitHub', url: settings.github_url, icon: Github },
    { id: 'youtube', label: 'YouTube', url: settings.youtube_url, icon: Youtube },
  ].filter((item) => Boolean(item.url && item.url.trim().length > 0));

  const b2bLabel = t(
    settings.footer_b2b_label_en || 'Request a B2B AI Pilot',
    settings.footer_b2b_label_bn || 'B2B এআই পাইলট অনুরোধ করুন'
  );
  const b2bUrl = settings.footer_b2b_url?.trim() || '';

  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#050505]/95">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          {/* Brand Identity */}
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="font-display text-base font-semibold tracking-tight text-[#F5F5F7]">
                Future Builders Venture Studio (FBVS)
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              {t(settings.tagline_en, settings.tagline_bn)}.
            </p>
            <p className="mt-3 font-mono text-xs text-zinc-500">
              {t(settings.location_en, settings.location_bn)}
            </p>
            <p className="mt-3 text-sm text-zinc-400">
              <a href="mailto:fbventure.contact@gmail.com" className="hover:text-[#C6FF00]">
                fbventure.contact@gmail.com
              </a>
            </p>
            <nav aria-label="FBVS pages" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-400">
              <Link to="/about" className="hover:text-[#C6FF00]">About FBVS</Link>
              <Link to="/founder/abdullah-al-hadi" className="hover:text-[#C6FF00]">Abdullah Al Hadi, Founder</Link>
              <Link to="/team" className="hover:text-[#C6FF00]">Team</Link>
              <Link to="/join" className="hover:text-[#C6FF00]">Join FBVS</Link>
              <Link to="/bn" className="hover:text-[#C6FF00]">বাংলা</Link>
            </nav>
          </div>

          {/* Official Studio Social Icons & High-Status B2B Pilot Link */}
          <div className="flex flex-col items-start gap-5 md:items-end">
            {officialSocials.length > 0 && (
              <div>
                <p className="font-mono text-xs text-zinc-500 md:text-right">
                  {t('Official Studio Channels', 'অফিশিয়াল স্টুডিও চ্যানেল')}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 md:justify-end">
                  {officialSocials.map((social) => {
                    const Icon = social.icon;
                    return (
                      <a
                        key={social.id}
                        href={social.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Future Builders Venture Studio (FBVS) on ${social.label}`}
                        className="glass-icon-box"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.5} />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* High-Status B2B Pilot Link (auto-hides if cleared in CMS) */}
            {b2bUrl.length > 0 && (
              <a
                href={b2bUrl}
                target={b2bUrl.startsWith('http') ? '_blank' : undefined}
                rel={b2bUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="group btn-liquid-glass inline-flex min-h-[42px] items-center gap-2.5 rounded-full px-5 py-2 text-xs font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
              >
                <span>{b2bLabel}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-zinc-400 transition-colors group-hover:text-[#C6FF00]"
                  strokeWidth={1.75}
                />
              </a>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Future Builders Venture Studio (FBVS).{' '}
            {t('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}
          </p>
          <a
            href="https://future-builders-venture.vercel.app"
            target="_blank"
            rel="noreferrer"
            className="font-mono transition-colors hover:text-[#C6FF00]"
          >
            future-builders-venture.vercel.app
          </a>
        </div>
      </div>
    </footer>
  );
}
