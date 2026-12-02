import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MessageCircle, Send, Users, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { SiteSettings } from '../types/studio';

interface EcosystemModalProps {
  open: boolean;
  onClose: () => void;
  settings: SiteSettings;
}

interface CommunityChannel {
  id: string;
  url: string;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  icon: React.ElementType;
}

export function EcosystemModal({ open, onClose, settings }: EcosystemModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const channels: CommunityChannel[] = [
    {
      id: 'facebook',
      url: settings.facebook_group_url?.trim() ?? '',
      nameEn: 'Facebook Group',
      nameBn: 'ফেসবুক গ্রুপ',
      descEn: 'Weekly AI teardowns, founder discussions, and build-in-public sprints.',
      descBn: 'সাপ্তাহিক এআই বিশ্লেষণ, ফাউন্ডার আলোচনা এবং বিল্ড-ইন-পাবলিক স্প্রিন্ট।',
      icon: Users,
    },
    {
      id: 'whatsapp',
      url: settings.whatsapp_community_url?.trim() ?? '',
      nameEn: 'WhatsApp Community',
      nameBn: 'হোয়াটসঅ্যাপ কমিউনিটি',
      descEn: 'Fast builder alerts, beta cohort invites, and direct operator announcements.',
      descBn: 'দ্রুত বিল্ডার আপডেট, বেটা কোহর্ট আমন্ত্রণ এবং সরাসরি অপারেটর ঘোষণা।',
      icon: MessageCircle,
    },
    {
      id: 'telegram',
      url: settings.telegram_channel_url?.trim() ?? '',
      nameEn: 'Telegram Channel',
      nameBn: 'টেলিগ্রাম চ্যানেল',
      descEn: 'Curated free utility drops, distribution playbooks, and studio dispatches.',
      descBn: 'ফ্রি ইউটিলিটি টুল ড্রপ, ডিস্ট্রিবিউশন প্লেবুক এবং স্টুডিও বার্তা।',
      icon: Send,
    },
  ].filter((ch) => ch.url.length > 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ecosystem-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/80 p-4 backdrop-blur-lg"
        >
          <motion.div
            key="ecosystem-panel"
            initial={{ opacity: 0, scale: 0.95, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ecosystem-modal-title"
            className="obsidian-glass obsidian-glass-rim w-full max-w-lg rounded-2xl p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('Future Builders Network', 'ফিউচার বিল্ডার্স নেটওয়ার্ক')}
                </p>
                <h2
                  id="ecosystem-modal-title"
                  className="mt-1.5 font-display text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl"
                >
                  {t('Join Our Ecosystem', 'ইকোসিস্টেমে যুক্ত হোন')}
                </h2>
              </div>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                onClick={onClose}
                aria-label="Close ecosystem modal"
                className="glass-icon-box"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </motion.button>
            </div>

            <p
              className={`mt-4 text-sm text-zinc-400 ${
                lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
              }`}
            >
              {t(
                'Connect directly with our builders, early adopters, and distribution partners across active studio channels.',
                'আমাদের বিল্ডার, আর্লি অ্যাডপ্টার এবং ডিস্ট্রিবিউশন পার্টনারদের সাথে সরাসরি যুক্ত হোন।'
              )}
            </p>

            {channels.length > 0 ? (
              <div className="mt-5 space-y-3">
                {channels.map((channel, index) => {
                  const Icon = channel.icon;
                  return (
                    <motion.a
                      key={channel.id}
                      href={channel.url}
                      target="_blank"
                      rel="noreferrer"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: 0.06 + index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      className="group flex items-start justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 transition-colors duration-150 hover:border-[#C6FF00]/40 hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
                    >
                      <div className="flex items-start gap-3.5">
                        <span className="glass-icon-box mt-0.5">
                          <Icon className="h-4 w-4" strokeWidth={1.5} />
                        </span>
                        <div>
                          <p className="font-display text-sm font-semibold text-[#F5F5F7]">
                            {t(channel.nameEn, channel.nameBn)}
                          </p>
                          <p
                            className={`mt-1 text-xs text-zinc-400 ${
                              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-5'
                            }`}
                          >
                            {t(channel.descEn, channel.descBn)}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-zinc-500 transition-colors group-hover:text-[#C6FF00]"
                        strokeWidth={1.5}
                      />
                    </motion.a>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 text-center text-xs text-zinc-400">
                {t(
                  'Community links can be configured in the Studio CMS under Site Settings.',
                  'স্টুডিও সিএমএস-এর সাইট সেটিংস থেকে কমিউনিটি লিংক যুক্ত করা যাবে।'
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
