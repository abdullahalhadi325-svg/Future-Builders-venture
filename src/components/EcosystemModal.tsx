import { useEffect, useRef } from 'react';
import type { ElementType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Briefcase, Handshake, Users, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getFormHref, isExternalHref, OFFICIAL_EMAIL } from '../lib/forms';
import { DoorForms } from './DoorForms';
import type { FormKind } from '../lib/forms';
import type { SiteSettings } from '../types/studio';

interface Door {
  kind: FormKind;
  icon: ElementType;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  ctaEn: string;
  ctaBn: string;
}

const DOORS: Door[] = [
  {
    kind: 'base',
    icon: Users,
    titleEn: 'Join the base',
    titleBn: 'Base-এ যোগ দিন',
    bodyEn:
      'Free, and open to everyone. Tell us who you are and what problem you face. When we test something, you hear it first.',
    bodyBn:
      'সবার জন্য খোলা, একদম free। আপনি কে, কোন সমস্যায় আছেন সেটা জানান। আমরা কিছু test করলে সবার আগে আপনিই জানবেন।',
    ctaEn: 'Join the base',
    ctaBn: 'Base-এ যোগ দিন',
  },
  {
    kind: 'client',
    icon: Briefcase,
    titleEn: 'Client work',
    titleBn: 'Client-এর কাজ',
    bodyEn:
      'Need a website, a tool or automation for your business? This work will pay the bills while we build. Tell us what you need.',
    bodyBn:
      'আপনার ব্যবসার জন্য website, tool বা automation লাগবে? এই কাজ থেকেই আমাদের খরচ চলে, পাশাপাশি আমরা নিজেদের product গড়ি। কী লাগবে জানান।',
    ctaEn: 'Tell us what you need',
    ctaBn: 'কী লাগবে জানান',
  },
  {
    kind: 'partner',
    icon: Handshake,
    titleEn: 'Founding partner',
    titleBn: 'Founding partner',
    bodyEn:
      'No fixed salary in the founding stage. You earn 30% commission on sales you bring in the first 3 months, and written equity/profit-share after 90 days of real work. Apply only if that is honestly fine with you.',
    bodyBn:
      'Founding stage-এ fixed salary নেই। প্রথম 3 মাসে নিজের আনা sales-এর 30% commission, আর 90 দিন সত্যিকারের কাজের পর লিখিত equity/profit-share। এটা মন থেকে মেনে নিতে পারলেই apply করুন।',
    ctaEn: 'Apply as founding partner',
    ctaBn: 'Founding partner হিসেবে apply করুন',
  },
];

interface JoinDoorsProps {
  settings: SiteSettings;
  /** Stacked link cards, used inside the modal. */
  compact?: boolean;
  initialDoor?: FormKind;
}

/**
 * The three ways into FBVS. On pages this renders the custom on-site
 * forms; in the modal it renders compact link cards as a shortcut.
 */
export function JoinDoors({ settings, compact = false, initialDoor }: JoinDoorsProps) {
  const { lang, t } = useLanguage();

  if (!compact) {
    return <DoorForms settings={settings} initialDoor={initialDoor} />;
  }

  return (
    <div>
      <div className={compact ? 'space-y-3' : 'grid grid-cols-1 gap-4 md:grid-cols-3'}>
        {DOORS.map((door) => {
          const Icon = door.icon;
          const href = getFormHref(settings, door.kind);
          const external = isExternalHref(href);
          return (
            <article
              key={door.kind}
              className="obsidian-glass obsidian-glass-rim flex h-full flex-col rounded-2xl p-6"
            >
              <span className="glass-icon-box" aria-hidden="true">
                <Icon className="h-4 w-4" strokeWidth={1.5} />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                {t(door.titleEn, door.titleBn)}
              </h3>
              <p
                className={`mt-2 flex-1 text-sm text-zinc-400 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                }`}
              >
                {t(door.bodyEn, door.bodyBn)}
              </p>
              <a
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
                className="btn-liquid-glass mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
              >
                <span>{t(door.ctaEn, door.ctaBn)}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </article>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-zinc-500">
        {t('Prefer email? Write to ', 'Email-এ লিখতে চাইলে লিখুন ')}
        <a
          href={`mailto:${OFFICIAL_EMAIL}`}
          className="inline-flex min-h-[44px] items-center text-[#C6FF00] hover:underline"
        >
          {OFFICIAL_EMAIL}
        </a>
      </p>
    </div>
  );
}

interface EcosystemModalProps {
  open: boolean;
  onClose: () => void;
  settings: SiteSettings;
}

/** Modal version of the three doors. No placeholder community links. */
export function EcosystemModal({ open, onClose, settings }: EcosystemModalProps) {
  const { t } = useLanguage();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="doors-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-[#050505]/85 p-4 backdrop-blur-lg sm:items-center"
        >
          <motion.div
            key="doors-panel"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="doors-modal-title"
            className="obsidian-glass obsidian-glass-rim my-auto w-full max-w-lg rounded-2xl p-6 sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('Future Builders Venture Studio (FBVS)', 'Future Builders Venture Studio (FBVS)')}
                </p>
                <h2
                  id="doors-modal-title"
                  className="mt-1.5 font-display text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl"
                >
                  {t('Three ways in', 'তিনভাবে যুক্ত হওয়া যায়')}
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={t('Close', 'বন্ধ করুন')}
                className="glass-icon-box shrink-0"
                style={{ width: 44, height: 44 }}
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <JoinDoors settings={settings} compact />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
