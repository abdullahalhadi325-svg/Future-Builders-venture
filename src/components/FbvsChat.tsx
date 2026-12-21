import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, MessageCircle, Minus, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { getContactEmail, getFormHref, isExternalHref } from '../lib/forms';
import type { Language, SiteSettings } from '../types/studio';

/**
 * FBVS AI chat widget.
 *
 * Limit-smart by design: a local BN/EN FAQ matcher answers the common
 * questions with no network call at all. Only unmatched questions go to
 * POST /api/chat (server-side keys, provider failover), capped per
 * visitor per day. If the API is unavailable the visitor still gets a
 * useful reply pointing at the forms / email.
 *
 * CMS: settings.ai_chat_enabled (shown unless false / 'false' / 0),
 * settings.ai_chat_greeting_bn / _en (optional greeting override).
 */

const MAX_INPUT_CHARS = 500;
const MAX_API_MESSAGES_PER_DAY = 20;
const API_CAP_STORAGE_KEY = 'fbvs_chat_api_v1';
const POS_STORAGE_KEY = 'fbvs_chat_pos_v1';

interface ChatLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  links?: ChatLink[];
  at: number;
}

interface ButtonPos { x: number; y: number; minimized: boolean }

const DEFAULT_GREETING: Record<Language, string> = {
  en: 'Assalamu alaikum! I am the FBVS assistant. Ask me about joining as a founding partner, client work, or the FBVS base.',
  bn: 'আসসালামু আলাইকুম! আমি FBVS-এর সহকারী। ফাউন্ডিং পার্টনার হিসেবে যোগ দেওয়া, ক্লায়েন্ট কাজ বা FBVS বেস সম্পর্কে জিজ্ঞেস করুন।',
};

const SUGGESTED_QUESTIONS: Record<Language, string[]> = {
  en: [
    'How do I join as a founding partner?',
    'Is there a fixed salary?',
    'I need a website / app built',
    'What is the FBVS base?',
  ],
  bn: [
    'ফাউন্ডিং পার্টনার হিসেবে কীভাবে যোগ দেব?',
    'ফিক্সড বেতন আছে কি?',
    'আমার ওয়েবসাইট / অ্যাপ বানাতে হবে',
    'FBVS বেস কী?',
  ],
};

const FALLBACK_REPLY: Record<Language, string> = {
  en: 'I could not answer that just now. Please pick a form below — the team will get back to you.',
  bn: 'এই মুহূর্তে উত্তরটা দিতে পারছি না। নিচের যেকোনো একটি ফর্মে লিখুন — টিম উত্তর দেবে।',
};

const CAP_REACHED_REPLY: Record<Language, string> = {
  en: "Today's chat limit is reached. Please use a form below for anything else.",
  bn: 'আজকের চ্যাটের সীমা শেষ। বাকি যেকোনো কিছুর জন্য নিচের ফর্মে লিখুন।',
};

const FORM_LINK_LABELS: Record<Language, Record<'base' | 'client' | 'partner' | 'email', string>> = {
  en: { base: 'Base form', client: 'Client form', partner: 'Partner form', email: 'Email us' },
  bn: { base: 'বেস ফর্ম', client: 'ক্লায়েন্ট ফর্ম', partner: 'পার্টনার ফর্ম', email: 'ইমেইল করুন' },
};

/** Bangla script, or common Banglish markers, means reply in Bangla. */
function detectReplyLang(message: string, siteLang: Language): Language {
  if (/[\u0980-\u09FF]/.test(message)) return 'bn';
  const lower = ` ${message.toLowerCase()} `;
  const banglish =
    /\b(ami|amra|apni|tumi|kivabe|kibhabe|kemne|chai|hobe|hobo|jabe|koto|taka|kaj|jog|dite|dibo|pabo|ache|ase|ki|keno|kothay|beton|somoy|ghonta|banate|lagbe|bolen|janaben|dhonnobad|assalamu|salam|korbo|korte|hote|dhukte|upay)\b/;
  if (banglish.test(lower)) return 'bn';
  if (/[a-zA-Z]/.test(message)) return 'en';
  return siteLang;
}

interface FaqEntry {
  id: string;
  keywords: string[];
  answer: (settings: SiteSettings) => Record<Language, string>;
  /** Shorter different-angle reply when the same intent is asked again. */
  repeat?: (settings: SiteSettings) => Record<Language, string>;
  /** Only match short messages (greetings, thanks). */
  shortOnly?: boolean;
}

let greetingVariant = -1;

function formLink(settings: SiteSettings, kind: 'base' | 'client' | 'partner'): string {
  const href = getFormHref(settings, kind);
  return isExternalHref(href) ? href : getContactEmail(settings);
}

/**
 * Local FAQ knowledge — FBVS facts only, honest Day-0 framing.
 * Order matters: specific topics (salary, commission, price) come
 * before generic ones (partner, join).
 */
const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'who',
    keywords: [
      'who are you', 'tumi ke', 'tumi k', 'apni ke', 'তুমি কে', 'আপনি কে', 'কে তুমি',
      'your name', 'তোমার নাম', 'আপনার নাম', 'নাম কী', 'nam ki', 'পরিচয় দাও', 'porichoy',
      'are you ai', 'তুমি কি ai', 'তুমি কি এআই', 'robot naki', 'মানুষ নাকি',
    ],
    shortOnly: true,
    answer: () => ({
      en: 'I am the FBVS assistant. I can explain partner joining, client work and the base, and point you to the right form.',
      bn: 'আমি FBVS-এর সহকারী। পার্টনার হিসেবে যোগ দেওয়া, ক্লায়েন্ট কাজ আর বেস নিয়ে বুঝিয়ে দিতে পারি, সঠিক ফর্মটাও দেখিয়ে দেব।',
    }),
  },
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'assalamu', 'salam', 'সালাম', 'হাই', 'হ্যালো', 'আসসালামু'],
    shortOnly: true,
    answer: () => {
      const variants: Array<Record<Language, string>> = [
        { en: 'Wa alaikum assalam! What would you like to know about FBVS?', bn: 'ওয়ালাইকুম আসসালাম! FBVS সম্পর্কে কী জানতে চান?' },
        { en: 'Hello! Partner, client work, or the base — where shall we start?', bn: 'হ্যালো! পার্টনার, ক্লায়েন্ট কাজ, নাকি বেস — কোথা থেকে শুরু করব?' },
        { en: 'Hi there. Ask me anything about FBVS, or tap a question below.', bn: 'হাই। FBVS নিয়ে যেকোনো প্রশ্ন করুন, অথবা নিচের প্রশ্নগুলো থেকে বেছে নিন।' },
        { en: 'Assalamu alaikum! I can explain how FBVS works and how to join.', bn: 'আসসালামু আলাইকুম! FBVS কীভাবে কাজ করে আর কীভাবে যোগ দেবেন, বুঝিয়ে দিতে পারি।' },
      ];
      greetingVariant += 1;
      return variants[greetingVariant % variants.length];
    },
  },
  {
    id: 'smalltalk',
    keywords: [
      'how are you', 'how r u', 'how is it going', "what's up", 'what s up', 'whats up', 'what up',
      'kemon acho', 'kemon achen', 'kemon aso', 'kemon asen', 'ki khobor', 'ki obostha',
      'কেমন আছো', 'কেমন আছেন', 'কেমন আছ', 'কী খবর', 'কি খবর', 'কী অবস্থা', 'কি অবস্থা',
      'ভালো আছো', 'ভালো আছেন',
    ],
    shortOnly: true,
    answer: () => {
      const variants: Array<Record<Language, string>> = [
        { en: 'Alhamdulillah, doing well — ready to help. What would you like to know about FBVS?', bn: 'আলহামদুলিল্লাহ, ভালো আছি — সাহায্যের জন্য তৈরি। FBVS সম্পর্কে কী জানতে চান?' },
        { en: 'All good here, thank you. Partner, client work, or the base — where shall we start?', bn: 'এখানে সব ভালো, ধন্যবাদ। পার্টনার, ক্লায়েন্ট কাজ, নাকি বেস — কোথা থেকে শুরু করব?' },
        { en: 'Doing great. Ask me anything about FBVS, or tap a question below.', bn: 'খুব ভালো আছি। FBVS নিয়ে যেকোনো প্রশ্ন করুন, অথবা নিচের প্রশ্নগুলো থেকে বেছে নিন।' },
      ];
      greetingVariant += 1;
      return variants[greetingVariant % variants.length];
    },
  },
  {
    id: 'bye',
    keywords: ['bye', 'goodbye', 'allah hafez', 'আল্লাহ হাফেজ', 'বিদায়', 'tata', 'টাটা', 'পরে কথা', 'pore kotha', 'see you'],
    shortOnly: true,
    answer: () => ({
      en: 'Allah hafez! Whenever you are ready, the forms on this page are the fastest way in.',
      bn: 'আল্লাহ হাফেজ! প্রস্তুত হলেই এই পেজের ফর্মগুলোই সবচেয়ে দ্রুত উপায়।',
    }),
  },
  {
    id: 'thanks',
    keywords: ['thank', 'thanks', 'dhonnobad', 'ধন্যবাদ', 'শুকরিয়া', 'ok', 'okay', 'good', 'great', 'nice', 'bhalo', 'ভালো', 'ঠিক আছে', 'thik ache', 'accha', 'আচ্ছা'],
    shortOnly: true,
    answer: () => {
      const variants: Array<Record<Language, string>> = [
        { en: 'You are welcome. Anything else about FBVS?', bn: 'আপনাকেও ধন্যবাদ। FBVS সম্পর্কে আর কিছু জানতে চান?' },
        { en: 'Anytime. Want me to point you to the right form?', bn: 'যেকোনো সময়। সঠিক ফর্মটা দেখিয়ে দেব?' },
        { en: 'Glad to help. Partner, client work, or base — anything else?', bn: 'সাহায্য করতে পেরে খুশি। পার্টনার, ক্লায়েন্ট কাজ বা বেস — আর কিছু?' },
      ];
      greetingVariant += 1;
      return variants[greetingVariant % variants.length];
    },
  },
  {
    id: 'salary',
    keywords: [
      'salary', 'beton', 'বেতন', 'মাইনে', 'fixed pay', 'monthly pay',
      'মাসিক টাকা', 'টাকা পাবো', 'taka pabo', 'income hobe',
    ],
    answer: () => ({
      en: 'There is no fixed salary at FBVS — the founder takes none either. Partners earn 30% commission on work or sales they bring in the first 3 months, and after 90 days there is a written equity / profit-share agreement. It is ownership, not a job.',
      bn: 'FBVS-এ ফিক্সড বেতন নেই — ফাউন্ডার নিজেও নেন না। প্রথম ৩ মাসে নিজের আনা কাজ বা সেলসে ৩০% কমিশন, আর ৯০ দিন পর লিখিত equity / profit-share চুক্তি। এটা চাকরি নয়, মালিকানার সুযোগ।',
    }),
  },
  {
    id: 'commission',
    keywords: [
      'commission', 'কমিশন', 'equity', 'profit share', 'profit-share',
      'শেয়ার', 'মালিকানা', 'ownership', 'share pabo',
    ],
    answer: () => ({
      en: 'Partners get 30% commission on any work or sales they bring during the first 3 months. After 90 days, a written equity / profit-share agreement is made based on contribution. No fixed salary before or after that.',
      bn: 'প্রথম ৩ মাসে নিজের আনা যেকোনো কাজ বা সেলসে পার্টনাররা ৩০% কমিশন পান। ৯০ দিন পর অবদান অনুযায়ী লিখিত equity / profit-share চুক্তি হয়। এর আগে-পরে কোনো ফিক্সড বেতন নেই।',
    }),
  },
  {
    id: 'price',
    keywords: [
      'price', 'cost', 'charge', 'rate', 'quotation', 'quote', 'budget',
      'koto taka', 'koto lagbe', 'খরচ', 'দাম', 'বাজেট', 'কত টাকা', 'কত লাগবে',
    ],
    answer: (settings) => ({
      en: `Price depends on the work, so we do not quote a fixed number here. Share what you need through the client form and we will reply with a clear quote: ${formLink(settings, 'client')}`,
      bn: `দাম কাজের উপর নির্ভর করে, তাই এখানে নির্দিষ্ট অঙ্ক বলা হয় না। ক্লায়েন্ট ফর্মে আপনার প্রয়োজনটা লিখুন, পরিষ্কার কোটসহ উত্তর পাবেন: ${formLink(settings, 'client')}`,
    }),
  },
  {
    id: 'client',
    keywords: [
      'client', 'ক্লায়েন্ট', 'hire', 'service', 'website ban', 'app ban',
      'need a website', 'website / app', 'website lagbe', 'ওয়েবসাইট / অ্যাপ',
      'ওয়েবসাইট বানাতে', 'অ্যাপ বানাতে', 'কাজ করাতে', 'project dite',
      'আমার ব্যবসার জন্য', 'ecommerce', 'ই-কমার্স',
    ],
    answer: (settings) => ({
      en: `Yes — client work is FBVS's revenue model while the studio is being built. Tell us what you need (website, app, or other digital work) through the client form: ${formLink(settings, 'client')} Or email ${getContactEmail(settings)}.`,
      bn: `হ্যাঁ — স্টুডিও গড়ে ওঠার এই পর্যায়ে ক্লায়েন্ট কাজই FBVS-এর revenue model। আপনার কী লাগবে (ওয়েবসাইট, অ্যাপ বা অন্য ডিজিটাল কাজ) ক্লায়েন্ট ফর্মে লিখুন: ${formLink(settings, 'client')} অথবা ইমেইল করুন ${getContactEmail(settings)}।`,
    }),
  },
  {
    id: 'why-partner',
    keywords: [
      'কেন পার্টনার', 'পার্টনার কেন', 'পার্টনার হলে লাভ', 'পার্টনার হলে কি পাব',
      'why partner', 'partner hole labh', 'partner hole ki pabo', 'founding partner কেন',
    ],
    answer: (settings) => ({
      en: `Because this is the founding stage: partners who build now earn 30% commission on work they bring in the first 3 months and written equity/profit-share after 90 days. Later joiners will not get founding terms. Apply: ${formLink(settings, 'partner')}`,
      bn: `কারণ এটা founding পর্যায়: এখন যারা গড়বেন, প্রথম ৩ মাসে আনা কাজে ৩০% কমিশন আর ৯০ দিন পর লিখিত equity/profit-share পাবেন। পরে যোগ দিলে founding শর্ত আর মিলবে না। আবেদন করুন: ${formLink(settings, 'partner')}`,
    }),
    repeat: (settings) => ({
      en: `Short version: founding terms and ownership are for the people who start now. ${formLink(settings, 'partner')}`,
      bn: `সংক্ষেপে: founding শর্ত আর মালিকানার সুযোগ তাদেরই, যারা এখন শুরু করবেন। ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'why-base',
    keywords: [
      'কেন বেস', 'বেসে কেন', 'বেসে যোগ দিলে', 'base e join korle', 'why base',
      'base e labh', 'বেসে লাভ', 'সদস্য হলে লাভ',
    ],
    answer: (settings) => ({
      en: `Base members get free utilities and early access, test products in closed beta before launch, and shape what gets built from real pain points. It is free and open to everyone: ${formLink(settings, 'base')}`,
      bn: `বেসের সদস্যরা free utility আর early access পাবেন, লঞ্চের আগে closed beta-তে প্রোডাক্ট টেস্ট করবেন, আর আসল pain point দিয়ে কী বানানো হবে তাতে মত দিতে পারবেন। সম্পূর্ণ free, সবার জন্য খোলা: ${formLink(settings, 'base')}`,
    }),
    repeat: (settings) => ({
      en: `Free to join, early access, and a say in what we build. ${formLink(settings, 'base')}`,
      bn: `যোগ দেওয়া free, early access পাবেন, আর কী বানাব তাতে মতও দিতে পারবেন। ${formLink(settings, 'base')}`,
    }),
  },
  {
    id: 'why-join',
    keywords: [
      'কেন জয়েন', 'কেন জয়েন', 'কেন যোগ', 'কেন ঢুকব', 'why join', 'why should i join',
      'labh ki', 'লাভ কি', 'লাভ কী', 'benefit', 'সুবিধা পাব', 'যোগ দিলে কি',
      'যোগ দিলে কী', 'জয়েন করলে কি', 'জয়েন করলে কী', 'join korle ki', 'jog dile ki',
      'কি পাবো যোগ', 'কী পাব যোগ', 'join kore labh', 'জয়েন করে লাভ',
    ],
    answer: (settings) => ({
      en: `Honest answer: FBVS is Day-0, so joining now means a founding-stage place — partners get an ownership opportunity (commission + written equity after 90 days), base members get free utilities and early access, and clients get a team building their work. That early place is the benefit. Pick your door: base (${formLink(settings, 'base')}), client work (${formLink(settings, 'client')}), founding partner (${formLink(settings, 'partner')}).`,
      bn: `সত্যি উত্তর: FBVS এখন Day-0, তাই এখন যোগ দেওয়া মানে founding পর্যায়ে জায়গা পাওয়া — পার্টনারদের মালিকানার সুযোগ (কমিশন + ৯০ দিন পর লিখিত equity), বেসের সদস্যদের free utility আর early access, আর ক্লায়েন্টদের জন্য টিম দিয়ে কাজ। এই শুরুর জায়গাটাই লাভ। আপনার দরজা বেছে নিন: বেস (${formLink(settings, 'base')}), ক্লায়েন্ট কাজ (${formLink(settings, 'client')}), ফাউন্ডিং পার্টনার (${formLink(settings, 'partner')})।`,
    }),
    repeat: (settings) => ({
      en: `The early place is the point — founding terms now, not later. Forms below: ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
      bn: `শুরুর জায়গাটাই আসল — founding শর্ত এখনই, পরে নয়। ফর্ম নিচে: ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'partner',
    keywords: [
      'partner', 'পার্টনার', 'co-founder', 'cofounder', 'founding',
      'টিমে যোগ', 'team e join', 'chakri', 'চাকরি', 'job', 'নিয়োগ',
      'vacancy', 'internship', 'ইন্টার্ন', 'marketing', 'মার্কেটিং', 'growth', 'sales', 'সেলস', 'development', 'ডেভেলপমেন্ট', 'design', 'ডিজাইন',
    ],
    answer: (settings) => ({
      en: `Yes, you can join as a founding partner — remote, about 1.5–2 hours a day. No fixed salary; 30% commission on work you bring in the first 3 months, written equity/profit-share after 90 days. Apply here: ${formLink(settings, 'partner')}`,
      bn: `হ্যাঁ, ফাউন্ডিং পার্টনার হিসেবে যোগ দিতে পারবেন — রিমোটে দিনে প্রায় ১.৫–২ ঘণ্টা। ফিক্সড বেতন নেই; প্রথম ৩ মাসে আনা কাজে ৩০% কমিশন, ৯০ দিন পর লিখিত equity/profit-share। আবেদন করুন: ${formLink(settings, 'partner')}`,
    }),
    repeat: (settings) => ({
      en: `Short version: apply through the partner form and tell us your area and daily time. ${formLink(settings, 'partner')}`,
      bn: `সংক্ষেপে: পার্টনার ফর্মে আপনার কাজের দিক আর প্রতিদিনের সময়টা লিখে আবেদন করুন। ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'base',
    keywords: [
      'base', 'বেস', 'community', 'কমিউনিটি', 'member', 'মেম্বার', 'সদস্য',
    ],
    answer: (settings) => ({
      en: `The base is open to everyone, not just clients. Members test products in closed beta and carry launches, so ad costs stay low. Join here: ${formLink(settings, 'base')}`,
      bn: `বেস সবার জন্য খোলা, শুধু ক্লায়েন্টদের জন্য নয়। সদস্যরা closed beta-তে প্রোডাক্ট টেস্ট করেন আর লঞ্চ এগিয়ে নেন, ফলে বিজ্ঞাপনের খরচ কমে। যোগ দিন: ${formLink(settings, 'base')}`,
    }),
  },
  {
    id: 'join',
    keywords: [
      'join', 'যোগ', 'apply', 'আবেদন', 'form', 'ফর্ম', 'register',
      'kivabe shuru', 'কীভাবে শুরু', 'shuru korbo',
    ],
    answer: (settings) => ({
      en: `Three ways in: the base (${formLink(settings, 'base')}), client work (${formLink(settings, 'client')}), or founding partner (${formLink(settings, 'partner')}). Pick the one that fits you.`,
      bn: `তিনভাবে ঢোকা যায়: বেস (${formLink(settings, 'base')}), ক্লায়েন্ট কাজ (${formLink(settings, 'client')}), অথবা ফাউন্ডিং পার্টনার (${formLink(settings, 'partner')})। যেটা মানানসই সেটাই বেছে নিন।`,
    }),
    repeat: (settings) => ({
      en: `Just pick a form below — base, client, or partner. ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
      bn: `নিচের যেকোনো একটি ফর্ম বেছে নিলেই হবে — বেস, ক্লায়েন্ট বা পার্টনার। ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'founder',
    keywords: [
      'founder', 'প্রতিষ্ঠাতা', 'hadi', 'হাদি', 'owner', 'মালিক কে',
      'ke baniyeche', 'কে বানিয়েছে', 'কার স্টুডিও',
    ],
    answer: () => ({
      en: 'FBVS was founded by Abdullah Al Hadi in Bangladesh. He is building the founding team now — the studio is at Day-0, so joining today means joining at the very start.',
      bn: 'FBVS-এর প্রতিষ্ঠাতা আব্দুল্লাহ আল হাদি, বাংলাদেশ থেকে। তিনি এখন ফাউন্ডিং টিম গড়ছেন — স্টুডিও Day-0 পর্যায়ে, তাই আজ যোগ দেওয়া মানে একদম শুরুতে যোগ দেওয়া।',
    }),
  },
  {
    id: 'product',
    keywords: [
      'product', 'প্রোডাক্ট', 'venture', 'kothaflow', 'signaldesk',
      'কী বানাচ্ছেন', 'ki banacchen', 'startup ki', 'স্টার্টআপ কী',
    ],
    answer: () => ({
      en: 'Two venture directions are being explored and validated: KothaFlow AI and SignalDesk AIO. Nothing has launched yet — the team and the base come first, then an MVP is built from real pain points and tested in closed beta.',
      bn: 'দুটি venture দিক explore ও validate করা হচ্ছে: KothaFlow AI এবং SignalDesk AIO। এখনো কিছুই লঞ্চ হয়নি — আগে টিম ও বেস, তারপর আসল pain point থেকে MVP তৈরি করে closed beta-তে টেস্ট হবে।',
    }),
  },
  {
    id: 'launched',
    keywords: [
      'launched', 'launch hoyeche', 'লঞ্চ হয়েছে', 'revenue', 'আয় কত',
      'client ache', 'কতজন ক্লায়েন্ট', 'success', 'সফল',
    ],
    answer: () => ({
      en: 'Honestly: nothing has launched yet and we claim no clients or revenue. FBVS is Day-0 in Bangladesh — team first, then base, MVP, closed beta, and launch through the base.',
      bn: 'সত্যি বলতে: এখনো কিছুই লঞ্চ হয়নি, আর আমরা কোনো ক্লায়েন্ট বা revenue দাবি করি না। FBVS বাংলাদেশে Day-0 পর্যায়ে — আগে টিম, তারপর বেস, MVP, closed beta, এবং বেসের মাধ্যমেই লঞ্চ।',
    }),
  },
  {
    id: 'where',
    keywords: [
      'dhaka', 'ঢাকা', 'office', 'অফিস', 'location', 'where is fbvs',
      'ঠিকানা', 'address', 'কোথায় অফিস', 'অফিস কোথায়', 'কোন দেশে',
    ],
    answer: () => ({
      en: 'Bangladesh-based and fully remote — no physical office to visit yet. Everything starts through a form or email.',
      bn: 'বাংলাদেশভিত্তিক, সম্পূর্ণ রিমোট — এখন দেখা করার মতো অফিস নেই। সবকিছু ফর্ম বা ইমেইল দিয়েই শুরু হয়।',
    }),
  },
  {
    id: 'time',
    keywords: [
      'time', 'somoy', 'সময়', 'ঘণ্টা', 'ghonta', 'hours', 'koto khon',
      'কতক্ষণ', 'part time', 'full time', 'কয় ঘণ্টা',
    ],
    answer: () => ({
      en: 'Founding partners give roughly 1.5–2 hours a day, remotely. It is built to fit alongside study or other work, but it needs consistency — this is a long-term build, not a side gig for a week.',
      bn: 'ফাউন্ডিং পার্টনাররা রিমোটে দিনে প্রায় ১.৫–২ ঘণ্টা সময় দেন। পড়াশোনা বা অন্য কাজের পাশাপাশি চালানোর মতো করে সাজানো, তবে ধারাবাহিকতা লাগবে — এটা দীর্ঘমেয়াদি গড়া, এক সপ্তাহের কাজ নয়।',
    }),
  },
  {
    id: 'remote',
    keywords: [
      'remote', 'রিমোট', 'বাসা থেকে', 'work from home', 'online e kaj',
      'অনলাইনে কাজ',
    ],
    answer: () => ({
      en: 'Yes, fully remote — partners work from wherever they are in Bangladesh, about 1.5–2 hours a day.',
      bn: 'হ্যাঁ, সম্পূর্ণ রিমোট — পার্টনাররা বাংলাদেশের যেখানেই থাকুন সেখান থেকেই কাজ করেন, দিনে প্রায় ১.৫–২ ঘণ্টা।',
    }),
  },
  {
    id: 'contact',
    keywords: [
      'contact', 'যোগাযোগ', 'email', 'ইমেইল', 'phone', 'ফোন', 'number',
      'whatsapp', 'হোয়াটসঅ্যাপ', 'messenger', 'মেসেঞ্জার',
    ],
    answer: (settings) => ({
      en: `Email is the surest way: ${getContactEmail(settings)}. Or use the form that fits you — base, client, or partner — right on this page.`,
      bn: `ইমেইলই সবচেয়ে নিশ্চিত উপায়: ${getContactEmail(settings)}। অথবা এই পেজেই আপনার জন্য মানানসই ফর্মটি (বেস, ক্লায়েন্ট বা পার্টনার) ব্যবহার করুন।`,
    }),
  },
  {
    id: 'what',
    keywords: [
      'fbvs ki', 'what is fbvs', 'what is this', 'কী এই', 'সম্পর্কে',
      'about fbvs', 'venture studio', 'studio ki', 'স্টুডিও কী',
    ],
    answer: () => ({
      en: 'FBVS is a Day-0 venture studio in Bangladesh. Team first, then a base open to everyone, then products built from real problems and launched through that base.',
      bn: 'FBVS বাংলাদেশের একটি Day-0 venture studio। আগে টিম, তারপর সবার জন্য খোলা বেস, তারপর আসল সমস্যা থেকে প্রোডাক্ট বানিয়ে সেই বেস দিয়েই লঞ্চ।',
    }),
    repeat: () => ({
      en: 'In one line: we build the audience before the product, so launches do not depend on ad money. Want the partner, client, or base side explained?',
      bn: 'এক লাইনে: প্রোডাক্টের আগে আমরা audience গড়ি, যাতে লঞ্চ বিজ্ঞাপনের টাকার উপর নির্ভর না করে। পার্টনার, ক্লায়েন্ট, নাকি বেস — কোন দিকটা বুঝিয়ে বলব?',
    }),
  },
  {
    id: 'unique',
    keywords: [
      'নতুনত্ব', 'আলাদা', 'difference', 'different', 'unique', 'বিশেষত্ব',
      'অন্যদের থেকে', 'কেন fbvs', 'why fbvs', 'সুবিধা কী', 'সুবিধা কি',
      'কী বিশেষ', 'ki bisesh', 'alada ki', 'নতুন কী', 'notun ki',
    ],
    answer: () => ({
      en: 'The difference: most studios build a product first, then hunt for users. FBVS builds the team and a verified base first, finds real pain points, tests in closed beta, and launches through the base — near-zero ad spend.',
      bn: 'আলাদা দিকটা হলো: বেশিরভাগ স্টুডিও আগে প্রোডাক্ট বানায়, তারপর user খোঁজে। FBVS আগে টিম আর verified বেস গড়ে, আসল pain point বের করে, closed beta-তে টেস্ট করে, তারপর বেস দিয়েই লঞ্চ করে — বিজ্ঞাপনের খরচ প্রায় শূন্য।',
    }),
    repeat: () => ({
      en: 'Another angle: Day-0 and honest about it. No fake launched products, no salary promises — partners get commission and written ownership instead.',
      bn: 'আরেক দিক থেকে: Day-0, আর সেটা লুকাই না। ভুয়া লঞ্চের গল্প নেই, বেতনের মিথ্যা প্রতিশ্রুতি নেই — পার্টনাররা পান কমিশন আর লিখিত মালিকানা।',
    }),
  },
  {
    id: 'form',
    keywords: ['form', 'ফর্ম', 'link', 'লিংক', 'লিঙ্ক'],
    answer: (settings) => ({
      en: `Here you go — pick the form that fits: base (${formLink(settings, 'base')}), client work (${formLink(settings, 'client')}), founding partner (${formLink(settings, 'partner')}).`,
      bn: `এই নিন — যেটা মানানসই সেটা বেছে নিন: বেস (${formLink(settings, 'base')}), ক্লায়েন্ট কাজ (${formLink(settings, 'client')}), ফাউন্ডিং পার্টনার (${formLink(settings, 'partner')})।`,
    }),
    repeat: (settings) => ({
      en: `The three forms are below — tap one and fill it in. ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
      bn: `তিনটি ফর্মই নিচে আছে — একটাতে tap করে পূরণ করুন। ${formLink(settings, 'base')} ${formLink(settings, 'client')} ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'offtopic',
    keywords: [
      'weather', 'আবহাওয়া', 'joke', 'কৌতুক', 'poem', 'কবিতা', 'recipe',
      'রেসিপি', 'homework', 'গান শোনাও', 'cricket score', 'খেলার খবর',
    ],
    answer: () => ({
      en: 'That is outside what I can help with — I only answer questions about FBVS: joining as a partner, client work, the base, and our ventures. What would you like to know?',
      bn: 'ওটা আমার সাহায্যের বাইরে — আমি শুধু FBVS সম্পর্কে উত্তর দিই: পার্টনার হিসেবে যোগ দেওয়া, ক্লায়েন্ট কাজ, বেস এবং আমাদের venture। কী জানতে চান?',
    }),
  },
];

/** Extra Bangla/Banglish variants merged into each intent at match time. */
const EXTRA_KEYWORDS: Record<string, string[]> = {
  salary: ['বেতন পাব', 'বেতন পাবো', 'beton pabo', 'salary pabo', 'মাসে কত পাব', 'টাকা দেবে', 'taka debe', 'pay pabo'],
  commission: ['কমিশন কত', 'commission koto', 'লাভের ভাগ', 'profit pabo'],
  price: ['dam koto', 'দাম কত', 'খরচ কত', 'charge koto', 'টাকা লাগবে', 'budget koto'],
  client: ['website banate chai', 'ওয়েবসাইট লাগবে', 'website lagbe', 'app lagbe', 'অ্যাপ লাগবে', 'কাজ করাতে চাই', 'kaj korate chai', 'online shop banate', 'অনলাইন শপ', 'landing page'],
  partner: ['পার্টনার হতে', 'partner hote', 'টিমে ঢুকতে', 'team e dhukte', 'কাজ করতে চাই', 'kaj korte chai', 'সহ-প্রতিষ্ঠাতা', 'founding partner hote'],
  base: ['বেসে যোগ', 'base e join', 'base e jog', 'সদস্য হতে', 'member hote', 'কমিউনিটিতে যোগ'],
  join: [
    'জয়েন', 'জয়েন', 'যোগ দিতে', 'যোগ দেব', 'যোগ দিব', 'যোগ হব', 'যোগ দিতে চাই',
    'কিভাবে যোগ', 'কীভাবে যোগ', 'কিভাবে জয়েন', 'কীভাবে জয়েন', 'join hobo', 'join korbo',
    'join korte', 'jog dibo', 'jog dite', 'jog hobo', 'apply korbo', 'abedon korbo',
    'ফর্ম পূরণ', 'form fill', 'ঢুকতে চাই', 'dhukte chai', 'আসতে চাই', 'join how',
    'how to join', 'join korar upay', 'যোগ দেওয়ার উপায়', 'শুরু করতে চাই', 'shuru korte chai',
  ],
  founder: ['কার তৈরি', 'ke toiri', 'প্রতিষ্ঠাতা কে', 'founder ke'],
  product: ['কি বানাচ্ছে', 'ki banacche', 'কী তৈরি হচ্ছে', 'product ki'],
  where: ['কোথা থেকে কাজ', 'kotha theke kaj', 'based where'],
  time: ['সময় দিতে হবে', 'somoy dite hobe', 'daily koto'],
  contact: ['কিভাবে যোগাযোগ', 'jogajog korbo', 'mail korbo', 'মেইল করব'],
  what: ['fbvs ki', 'এটা কি', 'eta ki', 'কি এটা', 'future builders ki', 'ফিউচার বিল্ডার্স কি', 'ফিচার বিল্ডার্স কি', 'সম্পর্কে জানতে'],
};

function keywordMatches(message: string, keyword: string): boolean {
  if (/[\u0980-\u09FF]/.test(keyword)) return message.includes(keyword);
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(message);
}

function normalizeMessage(message: string): string {
  return message
    .toLowerCase()
    .replace(/[।?!.,;:'"()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "আমার নাম X" / "I am X" introductions — greet by name, founder warmly. */
export function detectNameIntro(message: string, lang: Language): string | null {
  const raw = message.trim().replace(/[।.!?]+$/g, '').trim();
  if (/(join|যোগ|জয়েন|marketing|মার্কেটিং|partner|পার্টনার|form|ফর্ম|client|ক্লায়েন্ট|কাজ করতে|kaj korte)/i.test(raw)) return null;
  const patterns = [
    /^(?:আমার নাম|আমি হচ্ছি|আমি হলাম)\s+(.+)$/,
    /^(?:my name is|i am|i'm|this is)\s+(.+)$/i,
    /^আমি\s+([\u0980-\u09FF]{2,}(?:\s+[\u0980-\u09FF]{2,}){0,3})$/,
  ];
  let name: string | null = null;
  for (const pattern of patterns) {
    const match = raw.match(pattern);
    if (match) { name = match[1].trim(); break; }
  }
  if (!name || name.length > 40 || name.split(/\s+/).length > 4) return null;
  const isFounder = /(হাদি|হাদী|hadi|abdullah|আব্দুল্লাহ)/i.test(name);
  if (isFounder) {
    return lang === 'bn'
      ? 'আসসালামু আলাইকুম হাদি! ফাউন্ডার নিজে এসেছেন দেখছি। আজ কী যাচাই করতে চান — chat-এর উত্তর, নাকি form-এর দিকটা?'
      : 'Assalamu alaikum Hadi! The founder himself. What would you like to check today — my answers, or the forms?';
  }
  return lang === 'bn'
    ? `আসসালামু আলাইকুম ${name}! FBVS সম্পর্কে কী জানতে চান — পার্টনার, ক্লায়েন্ট কাজ, নাকি বেস?`
    : `Assalamu alaikum ${name}! What would you like to know about FBVS — partner, client work, or the base?`;
}

export interface FaqMatch { id: string; text: string }

export function matchFaqDetailed(
  message: string,
  settings: SiteSettings,
  lang: Language,
  seenIntents?: ReadonlySet<string>,
): FaqMatch | null {
  const normalized = normalizeMessage(message);
  const byId = (id: string) => FAQ_ENTRIES.find((entry) => entry.id === id);
  const reply = (entry: FaqEntry | undefined): FaqMatch | null => {
    if (!entry) return null;
    const useRepeat = seenIntents?.has(entry.id) && entry.repeat;
    return { id: entry.id, text: (useRepeat ? entry.repeat!(settings) : entry.answer(settings))[lang] };
  };

  // Name introductions first ("আমার নাম আব্দুল্লাহ আল হাদী").
  const nameReply = detectNameIntro(message, lang);
  if (nameReply) return { id: 'name-intro', text: nameReply };

  // "কেন জয়েন হব" is a why question, not how-to-join — answer the why
  // (with form chips) before form/join handling grabs it.
  if (/(কেন পার্টনার|পার্টনার কেন|পার্টনার হলে লাভ|why partner|partner hole labh)/.test(normalized)) {
    return reply(byId('why-partner'));
  }
  if (/(কেন বেস|বেসে কেন|বেসে যোগ দিলে|why base|base e join korle)/.test(normalized)) {
    return reply(byId('why-base'));
  }
  if (/(কেন জয়েন|কেন জয়েন|কেন যোগ|কেন ঢুকব|why join|why should i join|labh ki|লাভ কি|লাভ কী|benefit|যোগ দিলে কি|যোগ দিলে কী|জয়েন করলে কি|join korle ki|jog dile ki)/.test(normalized)) {
    return reply(byId('why-join'));
  }

  // A form/link request always wins over location etc.
  // ("কোথায় করব ফর্মটা দাও" must give forms, not the office answer.)
  if (/(ফর্ম|form|লিংক|লিঙ্ক|link)/.test(normalized)) {
    if (/(পার্টনার|partner|founding|মার্কেটিং|marketing)/.test(normalized)) return reply(byId('partner'));
    if (/(বেস|base|সদস্য|member|কমিউনিটি|community)/.test(normalized)) return reply(byId('base'));
    if (/(ক্লায়েন্ট|client|ওয়েবসাইট|website|অ্যাপ|app|কাজ করাতে)/.test(normalized)) return reply(byId('client'));
    return reply(byId('form'));
  }
  // "কোথায় করব/যাব" without a form word is a join question, not location.
  if (/(কোথায় করব|কোথায় যাব|kothay korbo|kothay jabo)/.test(normalized)) {
    return reply(byId('join'));
  }

  let best: { entry: FaqEntry; score: number } | null = null;
  for (const entry of FAQ_ENTRIES) {
    if (entry.shortOnly && normalized.length > 40) continue;
    const keywords = [...entry.keywords, ...(EXTRA_KEYWORDS[entry.id] ?? [])];
    let score = 0;
    for (const keyword of keywords) {
      if (!keywordMatches(normalized, keyword)) continue;
      // Longer / multi-word phrases are stronger intent signals.
      score += keyword.includes(' ') || keyword.length >= 5 ? 3 : 2;
    }
    if (score > 0 && (!best || score > best.score)) best = { entry, score };
  }
  if (best && best.score >= 2) return reply(best.entry);

  // General intent safety net: common phrasings must never fall through
  // to the API/fallback (e.g. "ফিচার বিল্ডার্সে কিভাবে জয়েন হব").
  if (/(জয়েন|জয়েন|যোগ|join|apply|আবেদন|abedon|ঢুকতে|dhukte)/.test(normalized)) {
    return reply(byId('join'));
  }
  if (/(যোগাযোগ|jogajog|contact|মেইল|mail)/.test(normalized)) {
    return reply(byId('contact'));
  }
  if (/(fbvs|future builders|ফিউচার বিল্ডার্স|ফিচার বিল্ডার্স|venture studio)/.test(normalized)) {
    return reply(byId('what'));
  }
  return null;
}

export function matchFaq(message: string, settings: SiteSettings, lang: Language): string | null {
  return matchFaqDetailed(message, settings, lang)?.text ?? null;
}

function readApiUsage(): { date: string; count: number } {
  const today = new Date().toLocaleDateString('en-CA');
  try {
    const raw = window.localStorage.getItem(API_CAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { date?: string; count?: number };
      if (parsed.date === today && typeof parsed.count === 'number') {
        return { date: today, count: parsed.count };
      }
    }
  } catch {
    // Storage unavailable — treat as fresh; server rate limit still applies.
  }
  return { date: today, count: 0 };
}

function recordApiUse(): void {
  const usage = readApiUsage();
  try {
    window.localStorage.setItem(
      API_CAP_STORAGE_KEY,
      JSON.stringify({ date: usage.date, count: usage.count + 1 }),
    );
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Turn raw URLs / emails in an answer into short labeled link chips.
 * Raw long URLs never show in a bubble (they wrapped ugly on mobile).
 * Handles markdown links [label](url), <autolinks>, bare www. hosts,
 * and trims trailing sentence punctuation (.,;:!?। and unbalanced
 * closing brackets) off the URL so the chip href stays clean.
 */
function trimUrlTail(raw: string): string {
  let url = raw;
  for (;;) {
    const last = url.slice(-1);
    if (!last) return url;
    if ('.,;:!?।…'.includes(last)) {
      url = url.slice(0, -1);
      continue;
    }
    const opener = last === ')' ? '(' : last === ']' ? '[' : last === '}' ? '{' : '';
    if (opener) {
      const opens = url.split(opener).length - 1;
      const closes = url.split(last).length - 1;
      if (closes > opens) {
        url = url.slice(0, -1);
        continue;
      }
    }
    if (last === '>' || last === '"' || last === "'") {
      url = url.slice(0, -1);
      continue;
    }
    return url;
  }
}

export function extractLinks(
  text: string,
  settings: SiteSettings,
  lang: Language,
): { text: string; links: ChatLink[] } {
  const labels = FORM_LINK_LABELS[lang];
  const known: Array<{ href: string; label: string }> = [
    { href: getFormHref(settings, 'base'), label: labels.base },
    { href: getFormHref(settings, 'client'), label: labels.client },
    { href: getFormHref(settings, 'partner'), label: labels.partner },
    { href: 'https://forms.gle/CZDzQeM6WkaoAEop9', label: labels.base },
    { href: 'https://forms.gle/HQAXSaPUdvKYJrCTA', label: labels.client },
    { href: 'https://forms.gle/aZXcNrCi86mERcjTA', label: labels.partner },
  ];
  const links: ChatLink[] = [];
  const addLink = (href: string, label: string) => {
    if (!links.some((link) => link.href === href)) links.push({ href, label });
  };
  const chipFor = (rawUrl: string, markdownLabel?: string) => {
    const trimmed = trimUrlTail(rawUrl);
    const href = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
    const match = known.find((item) => item.href === href);
    const label =
      match?.label ??
      (markdownLabel && markdownLabel.trim().length <= 40
        ? markdownLabel.trim()
        : lang === 'bn'
          ? 'লিংক খুলুন'
          : 'Open link');
    addLink(href, label);
    return rawUrl.slice(trimmed.length);
  };

  // Markdown links first, so the label never leaks into the bubble.
  let clean = text.replace(
    /\[([^\]]+)\]\(\s*<?((?:https?:\/\/|www\.)[^\s)]+)>?(?:\s+"[^"]*")?\s*\)/gi,
    (_match, label: string, url: string) => chipFor(url, label),
  );
  // <https://…> autolinks.
  clean = clean.replace(/<((?:https?:\/\/|www\.)[^\s>]+)>/gi, (_match, url: string) =>
    chipFor(url),
  );
  // Bare URLs and www. hosts; trailing punctuation stays in the sentence.
  clean = clean.replace(/(?:https?:\/\/|www\.)[^\s<>"']+/gi, (url) => chipFor(url));
  clean = clean.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (email) => {
    addLink(`mailto:${email}`, labels.email);
    return '';
  });
  clean = clean
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[\s*\]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([।.,;:!?])/g, '$1')
    .replace(/[:：]\s*([।.!?])/g, '$1')
    .replace(/[:：]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return { text: clean, links };
}

function allFormLinks(settings: SiteSettings, lang: Language): ChatLink[] {
  const labels = FORM_LINK_LABELS[lang];
  return [
    { label: labels.base, href: getFormHref(settings, 'base') },
    { label: labels.client, href: getFormHref(settings, 'client') },
    { label: labels.partner, href: getFormHref(settings, 'partner') },
    { label: labels.email, href: `mailto:${getContactEmail(settings)}` },
  ];
}

const CONVERSATIONAL_INTENTS = new Set([
  'greeting',
  'smalltalk',
  'bye',
  'thanks',
  'who',
  'offtopic',
  'name-intro',
]);

const INTENT_FORM_KINDS: Record<string, Array<'base' | 'client' | 'partner'>> = {
  salary: ['partner'],
  commission: ['partner'],
  partner: ['partner'],
  'why-partner': ['partner'],
  time: ['partner'],
  remote: ['partner'],
  client: ['client'],
  price: ['client'],
  base: ['base'],
  'why-base': ['base'],
  join: ['base', 'client', 'partner'],
  'why-join': ['base', 'client', 'partner'],
  form: ['base', 'client', 'partner'],
  contact: ['base', 'client', 'partner'],
};

/**
 * Every actionable answer ends with form + email chips — even when the
 * answer text itself carried no URL (salary, commission, time…), and
 * for API answers that merely mention a form/email or carry no links
 * at all. Pure conversation (greetings, thanks) stays chip-free.
 */
function withActionChips(args: {
  text: string;
  existing: ChatLink[];
  settings: SiteSettings;
  lang: Language;
  intentId?: string;
  fromApi?: boolean;
}): ChatLink[] {
  const { text, existing, settings, lang, intentId, fromApi } = args;
  if (intentId && CONVERSATIONAL_INTENTS.has(intentId)) return existing;

  let kinds: Array<'base' | 'client' | 'partner'> | undefined =
    intentId ? INTENT_FORM_KINDS[intentId] : undefined;
  if (!kinds) {
    const lower = text.toLowerCase();
    const detected: Array<'base' | 'client' | 'partner'> = [];
    if (/partner|salary|commission|equity|founding|পার্টনার|বেতন|কমিশন/.test(lower)) {
      detected.push('partner');
    }
    if (/client|website|\bapp\b|price|cost|quote|ক্লায়েন্ট|ওয়েবসাইট|অ্যাপ|দাম|খরচ/.test(lower)) {
      detected.push('client');
    }
    if (/\bbase\b|community|member|বেস|কমিউনিটি|সদস্য/.test(lower)) {
      detected.push('base');
    }
    if (detected.length > 0) {
      kinds = detected;
    } else if (
      /form|ফর্ম|e-?mail|ইমেইল|contact|যোগাযোগ|apply|আবেদন|join|যোগ/.test(lower) ||
      ((fromApi || intentId) && existing.length === 0)
    ) {
      // Mentions a form/email with no usable link, or no links at all:
      // offer every door rather than leaving the visitor at a dead end.
      kinds = ['base', 'client', 'partner'];
    }
  }
  if (!kinds) return existing;

  const labels = FORM_LINK_LABELS[lang];
  const links = [...existing];
  for (const kind of kinds) {
    const href = getFormHref(settings, kind);
    if (!links.some((link) => link.href === href || link.label === labels[kind])) {
      links.push({ label: labels[kind], href });
    }
  }
  const emailHref = `mailto:${getContactEmail(settings)}`;
  if (!links.some((link) => link.href === emailHref || link.label === labels.email)) {
    links.push({ label: labels.email, href: emailHref });
  }
  return links;
}

function MessageBody({ message }: { message: ChatMessage }) {
  return (
    <>
      <span className="whitespace-pre-wrap break-words">{message.text}</span>
      {message.links && message.links.length > 0 && (
        <span className="mt-2.5 flex flex-wrap gap-1.5">
          {message.links.map((link) => (
            <a
              key={`${link.label}-${link.href}`}
              href={link.href}
              target={link.href.startsWith('mailto:') ? undefined : '_blank'}
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center rounded-full border border-[#C6FF00]/50 bg-[#C6FF00]/10 px-3 py-1.5 text-[13px] font-semibold text-[#C6FF00] transition-colors hover:bg-[#C6FF00] hover:text-[#050505] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00]"
            >
              {link.label}
            </a>
          ))}
        </span>
      )}
    </>
  );
}

export function FbvsChat() {
  const { lang, showLanguageGate } = useLanguage();
  const { data } = useStudioData();
  const location = useLocation();
  const settings = data.site_settings;

  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<ButtonPos | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pulse, setPulse] = useState(true);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean; longPressed: boolean } | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const seenIntents = useRef<Set<string>>(new Set());

  const greeting = useMemo(() => {
    const custom = lang === 'bn' ? settings.ai_chat_greeting_bn : settings.ai_chat_greeting_en;
    return (custom ?? '').trim() || DEFAULT_GREETING[lang];
  }, [lang, settings.ai_chat_greeting_bn, settings.ai_chat_greeting_en]);

  const hasUserMessage = messages.some((message) => message.role === 'user');

  const buttonSize = pos?.minimized ? { w: 46, h: 46 } : { w: 150, h: 56 };

  // Restore remembered position, or default bottom-right above the
  // language banner / form submit area. One soft pulse, then quiet.
  useEffect(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let initial: ButtonPos | null = null;
    try {
      const raw = window.localStorage.getItem(POS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ButtonPos>;
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          initial = { x: parsed.x, y: parsed.y, minimized: Boolean(parsed.minimized) };
        }
      }
    } catch { /* fresh default below */ }
    if (!initial) {
      const w = 150;
      const bottomGap = vw < 640 ? (showLanguageGate ? 176 : 96) : (showLanguageGate ? 128 : 28);
      initial = { x: vw - w - 16, y: vh - 56 - bottomGap, minimized: false };
    }
    const w = initial.minimized ? 46 : 150;
    const h = initial.minimized ? 46 : 56;
    setPos({
      ...initial,
      x: Math.min(Math.max(8, initial.x), Math.max(8, vw - w - 8)),
      y: Math.min(Math.max(8, initial.y), Math.max(8, vh - h - 8)),
    });
    const t = window.setTimeout(() => setPulse(false), 2600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onResize = () => {
      setPos((prev) => {
        if (!prev) return prev;
        const w = prev.minimized ? 46 : 150;
        const h = prev.minimized ? 46 : 56;
        return {
          ...prev,
          x: Math.min(Math.max(8, prev.x), Math.max(8, window.innerWidth - w - 8)),
          y: Math.min(Math.max(8, prev.y), Math.max(8, window.innerHeight - h - 8)),
        };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const savePos = (next: ButtonPos) => {
    setPos(next);
    try { window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const onButtonPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!pos || event.button > 0) return;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    dragRef.current = { startX: event.clientX, startY: event.clientY, origX: pos.x, origY: pos.y, moved: false, longPressed: false };
    longPressTimer.current = window.setTimeout(() => {
      const drag = dragRef.current;
      if (drag && !drag.moved) {
        drag.longPressed = true;
        suppressClick.current = true;
        setPos((prev) => {
          if (!prev) return prev;
          const next = { ...prev, minimized: !prev.minimized };
          const w = next.minimized ? 46 : 150;
          next.x = Math.min(Math.max(8, next.x), Math.max(8, window.innerWidth - w - 8));
          try { window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
          return next;
        });
      }
    }, 550);
  };

  const onButtonPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || !pos) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 7) {
      drag.moved = true;
      setDragging(true);
      if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
    }
    if (drag.moved) {
      const { w, h } = buttonSize;
      setPos({
        ...pos,
        x: Math.min(Math.max(8, drag.origX + dx), Math.max(8, window.innerWidth - w - 8)),
        y: Math.min(Math.max(8, drag.origY + dy), Math.max(8, window.innerHeight - h - 8)),
      });
    }
  };

  const onButtonPointerUp = () => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (!drag || !pos) return;
    if (drag.moved) {
      suppressClick.current = true;
      // Snap to the nearest edge, keep vertical place, remember it.
      const { w } = buttonSize;
      const snappedX = pos.x + w / 2 < window.innerWidth / 2 ? 12 : window.innerWidth - w - 12;
      savePos({ ...pos, x: snappedX });
    }
  };

  const scrollToBottom = (smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    });
  };

  useEffect(() => {
    scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, busy, open]);

  // Hard body scroll lock while open: overflow:hidden alone lets
  // Android Chrome keep scrolling the page behind the chat (and the
  // keyboard then shoves it around), so pin the body with
  // position:fixed and restore the exact scroll position on close.
  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const { body, documentElement: html } = document;
    const prev = {
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
    };
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    return () => {
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Autofocus only where a keyboard is expected; on touch devices
    // opening the panel should not immediately raise the keyboard.
    if (window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus();
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // CMS kill-switch (boolean false, or the string 'false' / 0 that a
  // CMS row can carry), and never cover the admin CMS itself.
  const aiChatEnabled: unknown = settings.ai_chat_enabled;
  if (
    aiChatEnabled === false ||
    aiChatEnabled === 0 ||
    (typeof aiChatEnabled === 'string' &&
      ['false', '0'].includes(aiChatEnabled.trim().toLowerCase()))
  ) {
    return null;
  }
  if (location.pathname === '/admin' || location.pathname.startsWith('/admin/')) return null;

  const appendMessage = (
    role: ChatMessage['role'],
    text: string,
    options?: { lang?: Language; links?: ChatLink[]; intentId?: string; fromApi?: boolean },
  ) => {
    const id = nextId.current;
    nextId.current += 1;
    if (role === 'assistant') {
      const extracted = extractLinks(text, settings, options?.lang ?? lang);
      const links =
        options?.links ??
        withActionChips({
          text,
          existing: extracted.links,
          settings,
          lang: options?.lang ?? lang,
          intentId: options?.intentId,
          fromApi: options?.fromApi,
        });
      setMessages((prev) => [
        ...prev,
        { id, role, text: extracted.text || text, links: links.length ? links : undefined, at: Date.now() },
      ]);
      return;
    }
    setMessages((prev) => [...prev, { id, role, text, at: Date.now() }]);
  };

  const send = async (raw: string) => {
    const message = raw.trim().slice(0, MAX_INPUT_CHARS);
    if (!message || busy) return;
    setInput('');
    appendMessage('user', message);
    setBusy(true);

    const replyLang = detectReplyLang(message, lang);

    // 1) Local FAQ — no API call, no quota spent.
    const faqMatch = matchFaqDetailed(message, settings, replyLang, seenIntents.current);
    if (faqMatch) {
      seenIntents.current.add(faqMatch.id);
      window.setTimeout(() => {
        appendMessage('assistant', faqMatch.text, { lang: replyLang, intentId: faqMatch.id });
        setBusy(false);
      }, 450);
      return;
    }

    // 2) Per-visitor daily cap for API-backed answers.
    if (readApiUsage().count >= MAX_API_MESSAGES_PER_DAY) {
      appendMessage('assistant', CAP_REACHED_REPLY[replyLang], { lang: replyLang, links: allFormLinks(settings, replyLang) });
      setBusy(false);
      return;
    }

    // 3) Server function (keys stay server-side; provider failover there).
    try {
      recordApiUse();
      const history = messages
        .slice(-4)
        .map((entry) => ({ role: entry.role, content: entry.text.slice(0, 300) }));
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, lang: replyLang, history }),
        signal: AbortSignal.timeout(25000),
      });
      const payload = (await response.json().catch(() => null)) as
        | { reply?: unknown; source?: unknown }
        | null;
      if (
        payload &&
        payload.source !== 'fallback' &&
        typeof payload.reply === 'string' &&
        payload.reply.trim()
      ) {
        appendMessage('assistant', payload.reply.trim(), { lang: replyLang, fromApi: true });
      } else {
        appendMessage('assistant', FALLBACK_REPLY[replyLang], {
          lang: replyLang,
          links: allFormLinks(settings, replyLang),
        });
      }
    } catch {
      appendMessage('assistant', FALLBACK_REPLY[replyLang], {
        lang: replyLang,
        links: allFormLinks(settings, replyLang),
      });
    } finally {
      setBusy(false);
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const panelOnLeft = pos ? pos.x + buttonSize.w / 2 < window.innerWidth / 2 : false;
  const panelFromTop = pos ? pos.y < window.innerHeight / 3 : false;
  const originX = panelOnLeft ? 'left' : 'right';
  const originY = panelFromTop ? 'top' : 'bottom';
  // Liquid open/close WITHOUT clip-path (circle morph glitched into
  // clipped/invisible fragments on Android Chrome): the solid panel
  // scales + slides out of the floating button's corner while its
  // border-radius relaxes. Opaque from the first frame.
  const slideX = panelOnLeft ? -28 : 28;
  const slideY = panelFromTop ? -28 : 28;
  const panelAnim = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 1, scale: 0.88, x: slideX, y: slideY, borderRadius: 48 },
        animate: { opacity: 1, scale: 1, x: 0, y: 0, borderRadius: isMobile ? 0 : 26 },
        exit: { opacity: 1, scale: 0.9, x: slideX, y: slideY, borderRadius: 48 },
      };

  const timeLabel = (at: number) =>
    new Date(at).toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

  const avatar = (size: string) => (
    <span aria-hidden="true" className={`relative flex ${size} shrink-0 items-center justify-center rounded-full bg-[#C6FF00] font-display text-[11px] font-bold tracking-tight text-[#050505] shadow-[0_0_18px_rgba(198,255,0,0.35)]`}>
      FB
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0c0c0f] bg-emerald-400" />
    </span>
  );

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] [-webkit-tap-highlight-color:transparent] [&_*]:[-webkit-tap-highlight-color:transparent]"
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <AnimatePresence>
        {open && (
          <motion.button
            key="fbvs-chat-backdrop"
            type="button"
            aria-label={lang === 'bn' ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
            onClick={() => setOpen(false)}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            style={{ backgroundColor: 'rgba(3,5,3,0.72)' }} className="pointer-events-auto absolute! inset-0 cursor-default touch-none"
          />
        )}
        {open && (
          <motion.section
            key="fbvs-chat-panel"
            {...panelAnim}
            transition={reduceMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 }}
            role="dialog"
            aria-label={lang === 'bn' ? 'FBVS AI চ্যাট' : 'FBVS AI chat'}
            // NOTE: `absolute!` (important) is required — the unlayered
            // .obsidian-glass { position: relative } in index.css beats
            // Tailwind v4's layered .absolute utility, which left the
            // panel in-flow at the top-left, clipped off-screen.
            className={`pointer-events-auto fixed! inset-0 flex h-[100dvh] touch-pan-y overscroll-none sm:absolute! max-h-[100dvh] flex-col overflow-hidden shadow-2xl shadow-black/70 sm:inset-x-auto sm:h-[580px] sm:max-h-[calc(100dvh-6rem)] sm:w-[392px] sm:max-w-[calc(100vw-3rem)] sm:rounded-[26px] ${panelOnLeft ? 'sm:left-6 sm:right-auto' : 'sm:right-6 sm:left-auto'} ${panelFromTop ? 'sm:top-6 sm:bottom-auto' : 'sm:bottom-6 sm:top-auto'}`}
            style={{
              transformOrigin: `${originX} ${originY}`,
              // SOLID panel — no glass/translucency. Inline styles cannot be
              // overridden by unlayered .obsidian-glass in index.css (the
              // root cause of the transparent-panel bug on mobile).
              backgroundColor: '#0a0f0a',
              backgroundImage:
                'radial-gradient(120% 50% at 85% -10%, rgba(198,255,0,0.09) 0%, rgba(198,255,0,0) 55%), linear-gradient(180deg, #111711 0%, #0a0f0a 38%, #080b08 100%)',
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none',
              opacity: 1,
              border: '1px solid rgba(255,255,255,0.09)',
              boxShadow: '0 30px 80px -20px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
          >
            <header style={{ backgroundColor: '#0e130e', backdropFilter: 'none' }} className="relative z-20 flex shrink-0 items-center gap-3 border-b border-white/[0.07] px-4 pb-3 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.9)] pt-[max(0.85rem,env(safe-area-inset-top))] sm:pt-4">
              {avatar('h-10 w-10')}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[15px] font-semibold tracking-tight text-[#F5F5F7]">
                  FBVS AI
                  <Sparkles className="h-3.5 w-3.5 text-[#C6FF00]" strokeWidth={2} aria-hidden="true" />
                </p>
                <p className={`truncate text-xs text-zinc-400 ${lang === 'bn' ? 'font-bangla' : ''}`}>
                  <span className="text-emerald-400">●</span>{' '}
                  {lang === 'bn' ? 'online · সঙ্গে সঙ্গে উত্তর দেয়' : 'online · replies instantly'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'bn' ? 'চ্যাট ছোট করুন' : 'Minimize chat'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F7] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00]"
              >
                <Minus className="h-5 w-5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'bn' ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F7] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </header>

            <div
              ref={scrollRef}
              aria-live="polite"
              style={{ backgroundColor: '#0a0f0a' }} className="relative z-0 min-h-0 flex-1 space-y-5 touch-pan-y overflow-y-auto overscroll-contain px-4 [-webkit-overflow-scrolling:touch] pb-6 pt-5 [overflow-anchor:none]"
            >
              <div className="flex items-end gap-2">
                {avatar('h-7 w-7')}
                <div
                  className={`max-w-[85%] rounded-[20px] rounded-bl-md border border-white/[0.07] bg-[#1b1b21] px-4 py-3 text-sm leading-relaxed text-[#F5F5F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${lang === 'bn' ? 'font-bangla' : ''}`}
                >
                  <MessageBody message={{ id: 0, role: 'assistant', text: greeting, at: Date.now() }} />
                </div>
              </div>

              {messages.map((message) =>
                message.role === 'user' ? (
                  <motion.div
                    key={message.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="flex flex-col items-end"
                  >
                    <div className="max-w-[85%] rounded-[20px] rounded-br-md bg-[#C6FF00] px-4 py-3 text-sm font-medium leading-relaxed text-[#050505] shadow-[0_8px_24px_-10px_rgba(198,255,0,0.55)]">
                      <MessageBody message={message} />
                    </div>
                    <span className="mt-1 pr-1 text-[10px] tabular-nums text-zinc-600">{timeLabel(message.at)}</span>
                  </motion.div>
                ) : (
                  <motion.div
                    key={message.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="flex items-end gap-2"
                  >
                    {avatar('h-7 w-7')}
                    <div className="flex max-w-[85%] flex-col items-start">
                      <div className="rounded-[20px] rounded-bl-md border border-white/[0.07] bg-[#1b1b21] px-4 py-3 text-sm leading-relaxed text-[#F5F5F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                        <MessageBody message={message} />
                      </div>
                      <span className="mt-1 pl-1 text-[10px] tabular-nums text-zinc-600">{timeLabel(message.at)}</span>
                    </div>
                  </motion.div>
                ),
              )}

              {busy && (
                <div className="flex items-end gap-2" role="status" aria-label="Typing">
                  {avatar('h-7 w-7')}
                  <div className="flex items-center gap-1.5 rounded-[20px] rounded-bl-md border border-white/[0.07] bg-[#1b1b21] px-4 py-3.5">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#C6FF00]"
                        animate={reduceMotion ? undefined : { opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
                        transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15, ease: 'easeInOut' }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!hasUserMessage && (
              <div className="flex shrink-0 flex-wrap gap-2 px-4 pb-3">
                {SUGGESTED_QUESTIONS[lang].map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void send(question)}
                    className={`min-h-[40px] max-w-full whitespace-normal break-words rounded-2xl text-left leading-snug border border-white/[0.1] bg-[#161d16] px-3.5 py-2 text-left text-[13px] text-zinc-200 transition-colors hover:border-[#C6FF00]/60 hover:bg-[#C6FF00]/[0.07] hover:text-[#C6FF00] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00] ${lang === 'bn' ? 'font-bangla' : ''}`}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            <form
              style={{ backgroundColor: '#0c110c', backdropFilter: 'none' }} className="relative z-20 shrink-0 border-t border-white/[0.07] px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3"
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
            >
              <div className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#17171d] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors focus-within:border-[#C6FF00]/60">
                <label htmlFor="fbvs-chat-input" className="sr-only">
                  {lang === 'bn' ? 'আপনার প্রশ্ন লিখুন' : 'Type your question'}
                </label>
                <input
                  id="fbvs-chat-input"
                  ref={inputRef}
                  type="text"
                  value={input}
                  maxLength={MAX_INPUT_CHARS}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={
                    lang === 'bn' ? 'FBVS সম্পর্কে জিজ্ঞেস করুন…' : 'Ask about FBVS…'
                  }
                  autoComplete="off"
                  enterKeyHint="send"
                  className={`min-h-[44px] min-w-0 flex-1 bg-transparent px-3.5 text-base text-[#F5F5F7] placeholder:text-zinc-500 focus:outline-none sm:min-h-[40px] sm:text-sm ${lang === 'bn' ? 'font-bangla' : ''}`}
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label={lang === 'bn' ? 'পাঠান' : 'Send'}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C6FF00] text-[#050505] shadow-[0_6px_18px_-6px_rgba(198,255,0,0.7)] transition-all hover:scale-105 disabled:cursor-not-allowed disabled:bg-white/[0.08] disabled:text-zinc-500 disabled:shadow-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00]"
                >
                  <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.5} />
                </button>
              </div>
              <p className={`mt-2 text-center text-[10px] tracking-wide text-zinc-600 ${lang === 'bn' ? 'font-bangla' : ''}`}>
                {input.length > MAX_INPUT_CHARS - 100
                  ? `${input.length}/${MAX_INPUT_CHARS}`
                  : lang === 'bn'
                    ? 'FBVS AI · শুধু FBVS সম্পর্কে উত্তর দেয়'
                    : 'FBVS AI · answers only about FBVS'}
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {!open && pos && (
        <motion.div
          initial={false}
          animate={{ x: pos.x, y: pos.y, scale: dragging ? 1.06 : 1 }}
          transition={
            dragging || reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }
          }
          className="pointer-events-auto absolute! left-0 top-0"
          style={{ width: buttonSize.w, height: buttonSize.h }}
        >
          {pulse && !reduceMotion && (
            <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-[#C6FF00]/30 [animation-iteration-count:2]" />
          )}
          <button
            type="button"
            onPointerDown={onButtonPointerDown}
            onPointerMove={onButtonPointerMove}
            onPointerUp={onButtonPointerUp}
            onPointerCancel={onButtonPointerUp}
            onClick={() => {
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              setOpen(true);
            }}
            aria-label={
              lang === 'bn'
                ? 'FBVS AI চ্যাট খুলুন (টেনে সরানো যায়, চেপে ধরে ছোট করা যায়)'
                : 'Open FBVS AI chat (drag to move, long-press to minimize)'
            }
            aria-expanded={open}
            title={lang === 'bn' ? 'টেনে সরান · চেপে ধরে ছোট করুন' : 'Drag to move · long-press to minimize'}
            className={`relative flex h-full w-full touch-none select-none items-center justify-center gap-2 rounded-full border border-white/20 bg-[#C6FF00] text-[#050505] shadow-[0_14px_36px_-10px_rgba(198,255,0,0.55),0_10px_28px_rgba(0,0,0,0.55)] transition-[opacity,background-color] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00] ${pos.minimized ? 'opacity-80 hover:opacity-100' : ''} ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            <MessageCircle className={pos.minimized ? 'h-5 w-5' : 'h-6 w-6'} strokeWidth={2} aria-hidden="true" />
            {!pos.minimized && (
              <span className="text-sm font-bold tracking-tight">FBVS AI</span>
            )}
            <span aria-hidden="true" className="absolute right-2.5 top-2 h-2 w-2 rounded-full border border-[#C6FF00] bg-emerald-500" />
          </button>
          {!pos.minimized && (
            <button
              type="button"
              aria-label={lang === 'bn' ? 'চ্যাট বাটন ছোট করুন' : 'Minimize chat button'}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                savePos({ ...pos, minimized: true, x: Math.min(pos.x, Math.max(8, window.innerWidth - 54)) });
              }}
              className="absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-[#141418] text-zinc-300 shadow-lg transition-colors hover:text-[#C6FF00] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C6FF00]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          )}
        </motion.div>
      )}
    </div>
  );
}
