import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { Reveal } from './MotionPrimitives';
import type { DailyCommitment } from '../types/studio';

const COMMITMENT_OPTIONS: { value: DailyCommitment; labelEn: string; labelBn: string }[] = [
  { value: '1-2 hrs', labelEn: '1–2 hrs / day', labelBn: 'দৈনিক ১–২ ঘণ্টা' },
  { value: '2-4 hrs', labelEn: '2–4 hrs / day', labelBn: 'দৈনিক ২–৪ ঘণ্টা' },
  { value: '4+ hrs', labelEn: '4+ hrs / day', labelBn: 'দৈনিক ৪+ ঘণ্টা' },
];

const EVALUATION_STEPS = [
  {
    num: '01',
    en: 'Track Application',
    bn: 'ট্র্যাক আবেদন',
  },
  {
    num: '02',
    en: '10-Min Alignment Call',
    bn: '১০-মিনিট অ্যালাইনমেন্ট কল',
  },
  {
    num: '03',
    en: '7-Day Proof-of-Work Sprint',
    bn: '৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্ট',
  },
];

export function SprintEvaluationSection() {
  const { lang, t } = useLanguage();
  const { data, submitSprintApplication } = useStudioData();
  const { site_settings: settings, studio_blocks: blocks } = data;

  const executionTracks = useMemo(
    () =>
      blocks
        .filter((b) => b.section === 'execution_track' && b.is_active !== false)
        .sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('');
  const [dailyCommitment, setDailyCommitment] = useState<DailyCommitment>('2-4 hrs');
  const [proofOfWork, setProofOfWork] = useState('');
  const [websiteUrlHoneypot, setWebsiteUrlHoneypot] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const effectiveTrackId = selectedTrackId || executionTracks[0]?.id || 'track-ai-systems';
  const useExternalForm =
    settings.enable_internal_form === false &&
    Boolean(settings.external_form_url && settings.external_form_url.trim().length > 0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    // Honeypot bot trap: pretend success without writing to DB or alerting Telegram
    if (websiteUrlHoneypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    if (fullName.trim().length < 2) {
      setErrorMsg(t('Please enter your full name.', 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।'));
      return;
    }
    if (whatsappNumber.trim().length < 7) {
      setErrorMsg(
        t('Please enter an active WhatsApp number.', 'অনুগ্রহ করে একটি সচল হোয়াটসঅ্যাপ নম্বর দিন।')
      );
      return;
    }
    if (portfolioUrl.trim().length < 4) {
      setErrorMsg(
        t(
          'Please include a Portfolio, LinkedIn, GitHub, or Facebook profile link.',
          'অনুগ্রহ করে আপনার পোর্টফোলিও, লিংকডইন বা ফেসবুক প্রোফাইল লিংক দিন।'
        )
      );
      return;
    }
    if (proofOfWork.trim().length < 15) {
      setErrorMsg(
        t(
          'Share a concise summary of what you have built, distributed, or shipped.',
          'আপনি পূর্বে যা তৈরি বা ডিস্ট্রিবিউট করেছেন তার সংক্ষিপ্ত প্রমাণ লিখুন।'
        )
      );
      return;
    }

    const matchedTrack = executionTracks.find((tr) => tr.id === effectiveTrackId);
    const trackName = matchedTrack ? matchedTrack.title_en : 'General Execution Track';

    setSubmitting(true);
    try {
      await submitSprintApplication({
        full_name: fullName,
        whatsapp_number: whatsappNumber,
        portfolio_url: portfolioUrl,
        track_id: effectiveTrackId,
        track_name: trackName,
        daily_commitment: dailyCommitment,
        proof_of_work: proofOfWork,
      });
      setSubmitted(true);
      setFullName('');
      setWhatsappNumber('');
      setPortfolioUrl('');
      setProofOfWork('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="apply-section"
      className="mx-auto max-w-6xl scroll-mt-24 border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Thesis & 3-Step Evaluation Path */}
        <Reveal className="lg:col-span-5">
          <p className="font-mono text-xs text-[#C6FF00]">
            {t('Venture Partner & Track Lead Evaluation', 'ভেঞ্চার পার্টনার ও ট্র্যাক লিড মূল্যায়ন')}
          </p>

          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
            {lang === 'bn' ? (
              'আমরা কর্মী নিয়োগ দিই না। দায়িত্ব অর্জিত হয় ৭ দিনে।'
            ) : (
              <>
                We don’t hire employees. Roles are <em className="italic text-[#C6FF00]">earned</em> in 7 days.
              </>
            )}
          </h2>

          <p
            className={`mt-4 text-sm text-zinc-400 sm:text-base ${
              lang === 'bn' ? 'font-editorial leading-relaxed' : 'leading-7'
            }`}
          >
            {t(
              'Cohort 01 Track Lead and Venture Partner seats carry real revenue-share and equity. Ship real work in 7 days to earn your seat.',
              'কোহর্ট ০১-এর ট্র্যাক লিড ও ভেঞ্চার পার্টনার আসনে সরাসরি রেভিনিউ-শেয়ার ও ইক্যুইটি যুক্ত। ৭ দিনের বাস্তব কাজে আসন অর্জন করুন।'
            )}
          </p>

          {/* 3-Step Horizontal / Vertical Evaluation Path */}
          <ol className="mt-8 space-y-3">
            {EVALUATION_STEPS.map((step, idx) => (
              <Reveal key={step.num} delay={0.08 + idx * 0.07}>
                <motion.li
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="obsidian-glass flex items-center justify-between gap-3 rounded-xl px-4 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-[#C6FF00] tabular-nums">
                      {step.num}.
                    </span>
                    <span
                      className={`text-sm font-medium text-[#F5F5F7] ${
                        lang === 'bn' ? 'font-bangla' : ''
                      }`}
                    >
                      {t(step.en, step.bn)}
                    </span>
                  </div>
                  {idx < EVALUATION_STEPS.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" strokeWidth={1.5} />
                  )}
                </motion.li>
              </Reveal>
            ))}
          </ol>

          <p className="mt-6 font-mono text-xs text-zinc-500">
            {t(
              'Revenue-share & equity · Zero unpaid agency busywork',
              'রেভিনিউ-শেয়ার ও ইক্যুইটি · কোনো এজেন্সি গতানুগতিক কাজ নয়'
            )}
          </p>
        </Reveal>

        {/* Right Form or External CTA Toggle */}
        <Reveal delay={0.1} className="lg:col-span-7">
          <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-6 sm:p-8">
            {useExternalForm ? (
              <div className="py-10 text-center">
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('External Evaluation Portal', 'এক্সটার্নাল মূল্যায়ন ফর্ম')}
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold text-[#F5F5F7]">
                  {t(
                    'Apply via Official Sprint Intake',
                    'অফিশিয়াল স্প্রিন্ট ইনটেক ফর্মে আবেদন করুন'
                  )}
                </h3>
                <p
                  className={`mx-auto mt-3 max-w-md text-sm text-zinc-400 ${
                    lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                  }`}
                >
                  {t(
                    'Complete your track application and proof-of-work links on our external evaluation form.',
                    'আমাদের এক্সটার্নাল মূল্যায়ন ফর্মে আপনার ট্র্যাক নির্বাচন ও পূর্বের কাজের লিংক জমা দিন।'
                  )}
                </p>
                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  href={settings.external_form_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-lime-sheen mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F5F5F3] px-6 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
                >
                  <span>{t('Open Evaluation Form', 'মূল্যায়ন ফর্ম খুলুন')}</span>
                  <ExternalLink className="h-4 w-4" strokeWidth={2} />
                </motion.a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Invisible Honeypot Field to Block Bots */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                >
                  <label htmlFor="website_url">Website URL</label>
                  <input
                    id="website_url"
                    name="website_url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteUrlHoneypot}
                    onChange={(e) => setWebsiteUrlHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sprint-name" className="block text-xs font-medium text-zinc-300">
                      {t('Full Name', 'পূর্ণ নাম')} *
                    </label>
                    <input
                      id="sprint-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (submitted) setSubmitted(false);
                      }}
                      placeholder={t('e.g. Rafiqul Islam', 'যেমন: রফিকুল ইসলাম')}
                      className="liquid-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sprint-whatsapp"
                      className="block text-xs font-medium text-zinc-300"
                    >
                      {t('WhatsApp Number', 'হোয়াটসঅ্যাপ নম্বর')} *
                    </label>
                    <input
                      id="sprint-whatsapp"
                      type="tel"
                      required
                      value={whatsappNumber}
                      onChange={(e) => {
                        setWhatsappNumber(e.target.value);
                        if (submitted) setSubmitted(false);
                      }}
                      placeholder="+880 1XXX-XXXXXX"
                      className="liquid-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 font-mono text-sm text-[#F5F5F7] placeholder-zinc-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sprint-portfolio"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    {t(
                      'Portfolio / LinkedIn / Facebook Link',
                      'পোর্টফোলিও / লিংকডইন / ফেসবুক লিংক'
                    )}{' '}
                    *
                  </label>
                  <input
                    id="sprint-portfolio"
                    type="url"
                    required
                    value={portfolioUrl}
                    onChange={(e) => {
                      setPortfolioUrl(e.target.value);
                      if (submitted) setSubmitted(false);
                    }}
                    placeholder="https://linkedin.com/in/..."
                    className="liquid-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-500"
                  />
                </div>

                {/* Dynamic Track Selection from Active execution_track Blocks */}
                <div>
                  <label htmlFor="sprint-track" className="block text-xs font-medium text-zinc-300">
                    {t('Execution Track Selection', 'এক্সিকিউশন ট্র্যাক নির্বাচন')} *
                  </label>
                  <select
                    id="sprint-track"
                    value={effectiveTrackId}
                    onChange={(e) => {
                      setSelectedTrackId(e.target.value);
                      if (submitted) setSubmitted(false);
                    }}
                    className="liquid-input mt-1.5 w-full rounded-xl bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#F5F5F7]"
                  >
                    {executionTracks.map((trackItem) => (
                      <option key={trackItem.id} value={trackItem.id}>
                        {t(trackItem.title_en, trackItem.title_bn)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Daily Commitment Segmented Selector */}
                <div>
                  <span className="block text-xs font-medium text-zinc-300">
                    {t('Daily Sprint Commitment', 'দৈনিক সময় বরাদ্দ')} *
                  </span>
                  <div
                    role="group"
                    aria-label={t('Daily Sprint Commitment', 'দৈনিক সময় বরাদ্দ')}
                    className="mt-2 grid grid-cols-3 gap-2"
                  >
                    {COMMITMENT_OPTIONS.map((opt) => {
                      const active = dailyCommitment === opt.value;
                      return (
                        <motion.button
                          key={opt.value}
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            setDailyCommitment(opt.value);
                            if (submitted) setSubmitted(false);
                          }}
                          className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#C6FF00]/60 bg-[#C6FF00]/[0.09] text-[#C6FF00]'
                              : 'border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/[0.18]'
                          }`}
                        >
                          {t(opt.labelEn, opt.labelBn)}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Brief Proof of Work */}
                <div>
                  <label htmlFor="sprint-proof" className="block text-xs font-medium text-zinc-300">
                    {t('Brief Proof of Work', 'সংক্ষিপ্ত প্রুফ-অব-ওয়ার্ক (পূর্বের কাজের প্রমাণ)')} *
                  </label>
                  <textarea
                    id="sprint-proof"
                    rows={3}
                    required
                    value={proofOfWork}
                    onChange={(e) => {
                      setProofOfWork(e.target.value);
                      if (submitted) setSubmitted(false);
                    }}
                    placeholder={t(
                      'Link or describe 1–2 real projects, products, or distribution channels you have shipped.',
                      'আপনার নির্মিত ১–২টি বাস্তব প্রোডাক্ট, কোড বা ডিস্ট্রিবিউশন চ্যানেলের অভিজ্ঞতা সংক্ষেপে লিখুন।'
                    )}
                    className="liquid-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-500"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-amber-400">
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-zinc-500">
                    {t(
                      'Shortlisted builders receive a 10-min WhatsApp alignment invite.',
                      'বাছাইকৃত বিল্ডাররা হোয়াটসঅ্যাপে ১০-মিনিটের অ্যালাইনমেন্ট কলের আমন্ত্রণ পাবেন।'
                    )}
                  </p>

                  {/* Morphing Submit Button -> Checkmark Confirmation */}
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    layout
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] disabled:opacity-60 ${
                      submitted
                        ? 'border border-[#C6FF00]/60 bg-[#C6FF00]/15 text-[#C6FF00]'
                        : 'btn-lime-sheen bg-[#F5F5F3] text-[#050505] hover:bg-[#C6FF00]'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {submitted ? (
                        <motion.span
                          key="confirmed"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex items-center gap-2"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                          <span>{t('Application Logged', 'আবেদন জমা হয়েছে')}</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="submit"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          transition={{ duration: 0.16 }}
                          className="inline-flex items-center gap-2"
                        >
                          <span>
                            {submitting
                              ? t('Submitting...', 'জমা হচ্ছে...')
                              : t('Enter 7-Day Evaluation', '৭-দিনের মূল্যায়নে আবেদন')}
                          </span>
                          <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
