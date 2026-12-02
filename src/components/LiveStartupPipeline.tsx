import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

interface PipelineStage {
  num: string;
  en: string;
  bn: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  { num: '01', en: 'Free Utility Tool', bn: 'ফ্রি ইউটিলিটি টুল' },
  { num: '02', en: 'Pain Data', bn: 'পেইন ডেটা' },
  { num: '03', en: 'Lean B2B MVP', bn: 'লিন বিটুবি এমভিপি' },
  { num: '04', en: 'Micro-SaaS', bn: 'মাইক্রো-সাস' },
];

export function LiveStartupPipeline() {
  const { lang, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-label={t('Live Startup Factory Pipeline', 'স্টার্টআপ ফ্যাক্টরি পাইপলাইন')}
      className="obsidian-glass obsidian-glass-rim mt-7 rounded-2xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3">
        <span className="font-mono text-[11px] text-zinc-400">
          {t('Venture Conversion Pipeline', 'ভেঞ্চার কনভার্সন পাইপলাইন')}
        </span>
        <span className="font-mono text-[11px] text-[#C6FF00]">
          {t('4-Stage Engine', '৪-ধাপের ইঞ্জিন')}
        </span>
      </div>

      {/* Desktop & Tablet Animated SVG Connecting Path */}
      <div className="relative pt-1">
        <div className="pointer-events-none relative mb-3 hidden h-6 w-full sm:block" aria-hidden="true">
          <svg
            viewBox="0 0 800 24"
            fill="none"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
          >
            {/* Base hairline rail */}
            <path
              d="M 40 12 L 760 12"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.25"
            />

            {/* Animated #C6FF00 Traveling Light Pulse */}
            {!prefersReducedMotion && (
              <motion.path
                d="M 40 12 L 760 12"
                stroke="#C6FF00"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="110 720"
                initial={{ strokeDashoffset: 110 }}
                animate={{ strokeDashoffset: -720 }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            )}

            {/* 4 Stage Node Anchors */}
            {[40, 280, 520, 760].map((cx, index) => (
              <g key={cx}>
                <circle
                  cx={cx}
                  cy="12"
                  r="4.5"
                  fill="#050505"
                  stroke={index === 3 ? '#C6FF00' : 'rgba(255,255,255,0.35)'}
                  strokeWidth="1.5"
                />
                {!prefersReducedMotion && (
                  <motion.circle
                    cx={cx}
                    cy="12"
                    r="2"
                    fill="#C6FF00"
                    initial={{ opacity: 0.25 }}
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{
                      duration: 3.4,
                      repeat: Infinity,
                      delay: index * 0.72,
                      ease: 'easeInOut',
                    }}
                  />
                )}
              </g>
            ))}
          </svg>
        </div>

        {/* 4 Stage Labels */}
        <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {PIPELINE_STAGES.map((stage, idx) => (
            <li
              key={stage.num}
              className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium text-[#C6FF00] tabular-nums">
                  {stage.num}
                </span>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <span aria-hidden="true" className="font-mono text-[10px] text-zinc-600 sm:hidden">
                    →
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-xs font-medium text-[#F5F5F7] ${
                  lang === 'bn' ? 'font-bangla leading-snug' : 'leading-tight'
                }`}
              >
                {t(stage.en, stage.bn)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
