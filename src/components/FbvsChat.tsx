import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Send, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { getFormHref, isExternalHref, OFFICIAL_EMAIL } from '../lib/forms';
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
 * CMS: settings.ai_chat_enabled (shown unless explicitly false),
 * settings.ai_chat_greeting_bn / _en (optional greeting override).
 */

const MAX_INPUT_CHARS = 500;
const MAX_API_MESSAGES_PER_DAY = 20;
const API_CAP_STORAGE_KEY = 'fbvs_chat_api_v1';

interface ChatLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  links?: ChatLink[];
}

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
    /\b(ami|amra|apni|tumi|kivabe|kibhabe|kemne|kemne|chai|hobe|hobo|jabe|koto|taka|kaj|jog|join|dite|dibo|pabo|ache|ase|ki|keno|kothay|beton|somoy|ghonta|banate|lagbe|bolen|janaben|dhonnobad|assalamu|salam|korbo|korte|hote|dhukte|upay)\b/;
  if (banglish.test(lower)) return 'bn';
  if (/[a-zA-Z]/.test(message)) return 'en';
  return siteLang;
}

interface FaqEntry {
  id: string;
  keywords: string[];
  answer: (settings: SiteSettings) => Record<Language, string>;
  /** Only match short messages (greetings, thanks). */
  shortOnly?: boolean;
}

function formLink(settings: SiteSettings, kind: 'base' | 'client' | 'partner'): string {
  const href = getFormHref(settings, kind);
  return isExternalHref(href) ? href : OFFICIAL_EMAIL;
}

/**
 * Local FAQ knowledge — FBVS facts only, honest Day-0 framing.
 * Order matters: specific topics (salary, commission, price) come
 * before generic ones (partner, join).
 */
const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'greeting',
    keywords: ['hi', 'hello', 'hey', 'assalamu', 'salam', 'সালাম', 'হাই', 'হ্যালো'],
    shortOnly: true,
    answer: () => ({
      en: 'Wa alaikum assalam! Ask me anything about FBVS — joining, client work, or the base.',
      bn: 'ওয়ালাইকুম আসসালাম! FBVS সম্পর্কে যেকোনো কিছু জিজ্ঞেস করুন — যোগ দেওয়া, ক্লায়েন্ট কাজ বা বেস।',
    }),
  },
  {
    id: 'thanks',
    keywords: ['thank', 'thanks', 'dhonnobad', 'ধন্যবাদ', 'শুকরিয়া'],
    shortOnly: true,
    answer: () => ({
      en: 'You are welcome. Anything else about FBVS?',
      bn: 'আপনাকেও ধন্যবাদ। FBVS সম্পর্কে আর কিছু জানতে চান?',
    }),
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
      en: `Yes — client work is FBVS's revenue model while the studio is being built. Tell us what you need (website, app, or other digital work) through the client form: ${formLink(settings, 'client')} Or email ${OFFICIAL_EMAIL}.`,
      bn: `হ্যাঁ — স্টুডিও গড়ে ওঠার এই পর্যায়ে ক্লায়েন্ট কাজই FBVS-এর revenue model। আপনার কী লাগবে (ওয়েবসাইট, অ্যাপ বা অন্য ডিজিটাল কাজ) ক্লায়েন্ট ফর্মে লিখুন: ${formLink(settings, 'client')} অথবা ইমেইল করুন ${OFFICIAL_EMAIL}।`,
    }),
  },
  {
    id: 'partner',
    keywords: [
      'partner', 'পার্টনার', 'co-founder', 'cofounder', 'founding',
      'টিমে যোগ', 'team e join', 'chakri', 'চাকরি', 'job', 'নিয়োগ',
      'vacancy', 'internship', 'ইন্টার্ন',
    ],
    answer: (settings) => ({
      en: `FBVS is Day-0: the founding team is being built first, then the ideas move forward through that team. Partners work remotely about 1.5–2 hours a day, with no fixed salary — 30% commission on work/sales brought in the first 3 months, written equity/profit-share after 90 days. Apply here: ${formLink(settings, 'partner')}`,
      bn: `FBVS এখন Day-0: আগে ফাউন্ডিং টিম গড়া হচ্ছে, তারপর সেই টিম দিয়েই আইডিয়া এগোবে। পার্টনাররা রিমোটে দিনে প্রায় ১.৫–২ ঘণ্টা কাজ করেন, ফিক্সড বেতন নেই — প্রথম ৩ মাসে আনা কাজ/সেলসে ৩০% কমিশন, ৯০ দিন পর লিখিত equity/profit-share। আবেদন করুন: ${formLink(settings, 'partner')}`,
    }),
  },
  {
    id: 'base',
    keywords: [
      'base', 'বেস', 'community', 'কমিউনিটি', 'member', 'মেম্বার', 'সদস্য',
    ],
    answer: (settings) => ({
      en: `The FBVS base is open to everyone — clients, community and social users, free-utility users, and ordinary people. It is not clients-only. The base tests products in closed beta and carries launches, which keeps ad costs low. Join here: ${formLink(settings, 'base')}`,
      bn: `FBVS বেস সবার জন্য খোলা — ক্লায়েন্ট, কমিউনিটি ও সোশ্যাল ব্যবহারকারী, ফ্রি-ইউটিলিটি ব্যবহারকারী এবং সাধারণ মানুষ। শুধু ক্লায়েন্টদের জন্য নয়। এই বেসই closed beta-তে প্রোডাক্ট টেস্ট করে ও লঞ্চ এগিয়ে নেয়, ফলে বিজ্ঞাপনের খরচ কমে। যোগ দিন: ${formLink(settings, 'base')}`,
    }),
  },
  {
    id: 'join',
    keywords: [
      'join', 'যোগ', 'apply', 'আবেদন', 'form', 'ফর্ম', 'register',
      'kivabe shuru', 'কীভাবে শুরু', 'shuru korbo',
    ],
    answer: (settings) => ({
      en: `There are three doors: join the base (${formLink(settings, 'base')}), client work (${formLink(settings, 'client')}), or apply as a founding partner (${formLink(settings, 'partner')}). Pick the one that fits you.`,
      bn: `তিনটি দরজা আছে: বেসে যোগ দিন (${formLink(settings, 'base')}), ক্লায়েন্ট কাজ (${formLink(settings, 'client')}), অথবা ফাউন্ডিং পার্টনার হিসেবে আবেদন করুন (${formLink(settings, 'partner')})। যেটা আপনার জন্য মানানসই সেটাই বেছে নিন।`,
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
      'where', 'কোথায়', 'dhaka', 'ঢাকা', 'office', 'অফিস', 'location',
      'ঠিকানা', 'address', 'bangladesh theke', 'বাংলাদেশ থেকে',
    ],
    answer: () => ({
      en: 'FBVS is based in Bangladesh and works remotely — there is no physical office to visit right now. Everything starts through the forms on this page or by email.',
      bn: 'FBVS বাংলাদেশভিত্তিক এবং রিমোটে কাজ করে — এখন দেখা করার মতো কোনো ফিজিক্যাল অফিস নেই। সবকিছু এই পেজের ফর্ম অথবা ইমেইল দিয়েই শুরু হয়।',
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
    answer: () => ({
      en: `Email is the surest way: ${OFFICIAL_EMAIL}. Or use the form that fits you — base, client, or partner — right on this page.`,
      bn: `ইমেইলই সবচেয়ে নিশ্চিত উপায়: ${OFFICIAL_EMAIL}। অথবা এই পেজেই আপনার জন্য মানানসই ফর্মটি (বেস, ক্লায়েন্ট বা পার্টনার) ব্যবহার করুন।`,
    }),
  },
  {
    id: 'what',
    keywords: [
      'fbvs ki', 'what is fbvs', 'what is this', 'কী এই', 'সম্পর্কে',
      'about fbvs', 'venture studio', 'studio ki', 'স্টুডিও কী',
    ],
    answer: () => ({
      en: 'Future Builders Venture Studio (FBVS) is a Day-0, audience-first venture studio in Bangladesh. The plan: build a tight founding team, grow a verified base open to everyone, find real pain points, build an MVP, test in closed beta, then launch through the base. Client work is the revenue model along the way.',
      bn: 'Future Builders Venture Studio (FBVS) বাংলাদেশের একটি Day-0, audience-first venture studio। পরিকল্পনা: আগে ছোট্ট ফাউন্ডিং টিম, তারপর সবার জন্য খোলা verified বেস, আসল pain point খোঁজা, MVP তৈরি, closed beta-তে টেস্ট, তারপর বেসের মাধ্যমে লঞ্চ। পথে ক্লায়েন্ট কাজই revenue model।',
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
  where: ['কোথা থেকে', 'kotha theke', 'কোন দেশ'],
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

export function matchFaq(message: string, settings: SiteSettings, lang: Language): string | null {
  const normalized = normalizeMessage(message);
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
  if (best && best.score >= 2) return best.entry.answer(settings)[lang];

  // General intent safety net: common phrasings must never fall through
  // to the API/fallback (e.g. "ফিচার বিল্ডার্সে কিভাবে জয়েন হব").
  const byId = (id: string) => FAQ_ENTRIES.find((entry) => entry.id === id);
  if (/(জয়েন|জয়েন|যোগ|join|apply|আবেদন|abedon|ঢুকতে|dhukte)/.test(normalized)) {
    return byId('join')?.answer(settings)[lang] ?? null;
  }
  if (/(যোগাযোগ|jogajog|contact|মেইল|mail)/.test(normalized)) {
    return byId('contact')?.answer(settings)[lang] ?? null;
  }
  if (/(fbvs|future builders|ফিউচার বিল্ডার্স|ফিচার বিল্ডার্স|venture studio)/.test(normalized)) {
    return byId('what')?.answer(settings)[lang] ?? null;
  }
  return null;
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
 */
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

  let clean = text.replace(/https?:\/\/[^\s)]+/g, (url) => {
    const match = known.find((item) => item.href === url);
    addLink(url, match ? match.label : lang === 'bn' ? 'লিংক খুলুন' : 'Open link');
    return '';
  });
  clean = clean.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (email) => {
    addLink(`mailto:${email}`, labels.email);
    return '';
  });
  clean = clean
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([।.,;:])/g, '$1')
    .replace(/[:：]\s*([।.])/g, '$1')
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
    { label: labels.email, href: `mailto:${OFFICIAL_EMAIL}` },
  ];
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
              className="inline-flex min-h-[36px] items-center rounded-full border border-[#C6FF00]/50 bg-[#C6FF00]/10 px-3 py-1.5 text-[13px] font-semibold text-[#C6FF00] transition-colors hover:bg-[#C6FF00] hover:text-[#050505] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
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

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const greeting = useMemo(() => {
    const custom = lang === 'bn' ? settings.ai_chat_greeting_bn : settings.ai_chat_greeting_en;
    return (custom ?? '').trim() || DEFAULT_GREETING[lang];
  }, [lang, settings.ai_chat_greeting_bn, settings.ai_chat_greeting_en]);

  const hasUserMessage = messages.some((message) => message.role === 'user');

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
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

  // CMS kill-switch, and never cover the admin CMS itself.
  if (settings.ai_chat_enabled === false) return null;
  if (location.pathname === '/admin' || location.pathname.startsWith('/admin/')) return null;

  const appendMessage = (
    role: ChatMessage['role'],
    text: string,
    options?: { lang?: Language; links?: ChatLink[] },
  ) => {
    const id = nextId.current;
    nextId.current += 1;
    if (role === 'assistant') {
      const extracted = extractLinks(text, settings, options?.lang ?? lang);
      const links = options?.links ?? extracted.links;
      setMessages((prev) => [
        ...prev,
        { id, role, text: extracted.text || text, links: links.length ? links : undefined },
      ]);
      return;
    }
    setMessages((prev) => [...prev, { id, role, text }]);
  };

  const send = async (raw: string) => {
    const message = raw.trim().slice(0, MAX_INPUT_CHARS);
    if (!message || busy) return;
    setInput('');
    appendMessage('user', message);
    setBusy(true);

    const replyLang = detectReplyLang(message, lang);

    // 1) Local FAQ — no API call, no quota spent.
    const faqReply = matchFaq(message, settings, replyLang);
    if (faqReply) {
      window.setTimeout(() => {
        appendMessage('assistant', faqReply, { lang: replyLang });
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
        appendMessage('assistant', payload.reply.trim(), { lang: replyLang });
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

  // Sit above the language banner (z-40) while it is showing, and keep
  // clear of form submit buttons at the bottom of the screen on mobile.
  const buttonBottom = showLanguageGate
    ? 'bottom-[calc(env(safe-area-inset-bottom)+11rem)] sm:bottom-[calc(env(safe-area-inset-bottom)+8rem)]'
    : 'bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]';

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      <AnimatePresence>
        {open && (
          <motion.section
            key="fbvs-chat-panel"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label={lang === 'bn' ? 'FBVS AI চ্যাট' : 'FBVS AI chat'}
            // NOTE: `absolute!` (important) is required — the unlayered
            // .obsidian-glass { position: relative } in index.css beats
            // Tailwind v4's layered .absolute utility, which left the
            // panel in-flow at the top-left, clipped off-screen.
            className="obsidian-glass obsidian-glass-rim pointer-events-auto absolute! inset-0 flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden shadow-2xl shadow-black/60 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:h-[560px] sm:max-h-[calc(100dvh-7rem)] sm:w-[380px] sm:max-w-[calc(100vw-3rem)] sm:rounded-3xl"
            style={{
              background:
                'linear-gradient(180deg, #141418 0%, #0a0a0d 100%)',
            }}
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#C6FF00] font-display text-[11px] font-bold tracking-tight text-[#050505]"
              >
                FB
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold tracking-tight text-[#F5F5F7]">FBVS AI</p>
                <p className={`truncate text-xs text-zinc-400 ${lang === 'bn' ? 'font-bangla' : ''}`}>
                  {lang === 'bn'
                    ? 'Future Builders Venture Studio সম্পর্কে জিজ্ঞেস করুন'
                    : 'Ask about Future Builders Venture Studio'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'bn' ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-[#F5F5F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </header>

            <div
              ref={scrollRef}
              aria-live="polite"
              className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
            >
              <div className="flex justify-start">
                <div
                  className={`max-w-[85%] rounded-2xl rounded-bl-md bg-white/[0.06] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F7] ${lang === 'bn' ? 'font-bangla' : ''}`}
                >
                  <MessageBody message={{ id: 0, role: 'assistant', text: greeting }} />
                </div>
              </div>

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={
                      message.role === 'user'
                        ? 'max-w-[85%] rounded-2xl rounded-br-md bg-[#C6FF00] px-3.5 py-2.5 text-sm font-medium leading-relaxed text-[#050505]'
                        : 'max-w-[85%] rounded-2xl rounded-bl-md bg-white/[0.06] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F7]'
                    }
                  >
                    <MessageBody message={message} />
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex justify-start" role="status" aria-label="Typing">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-white/[0.06] px-4 py-3">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        aria-hidden="true"
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#C6FF00]"
                        style={{ animationDelay: `${dot * 150}ms` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!hasUserMessage && (
              <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible">
                {SUGGESTED_QUESTIONS[lang].map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void send(question)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border sm:whitespace-normal border-white/[0.12] bg-white/[0.03] px-3.5 py-2 text-left text-[13px] text-zinc-200 transition-colors hover:border-[#C6FF00]/60 hover:text-[#C6FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] ${lang === 'bn' ? 'font-bangla' : ''}`}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            <form
              className="shrink-0 border-t border-white/[0.08] bg-[#0a0a0d] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
            >
              <div className="flex items-center gap-2">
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
                  className={`min-h-[48px] min-w-0 flex-1 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 text-base sm:min-h-[44px] sm:text-sm text-[#F5F5F7] placeholder:text-zinc-500 focus:border-[#C6FF00]/60 focus:outline-none focus:ring-2 focus:ring-[#C6FF00]/40 ${lang === 'bn' ? 'font-bangla' : ''}`}
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label={lang === 'bn' ? 'পাঠান' : 'Send'}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C6FF00] text-[#050505] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
                >
                  <Send className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>
              </div>
              {input.length > MAX_INPUT_CHARS - 100 && (
                <p className="mt-1.5 pr-14 text-right text-[11px] text-zinc-500">
                  {input.length}/{MAX_INPUT_CHARS}
                </p>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={lang === 'bn' ? 'FBVS AI চ্যাট খুলুন' : 'Open FBVS AI chat'}
          aria-expanded={open}
          className={`pointer-events-auto absolute right-4 ${buttonBottom} flex min-h-[52px] items-center gap-2 rounded-full bg-[#C6FF00] px-4 text-[#050505] shadow-lg shadow-black/50 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] sm:right-6 sm:px-5`}
          style={{ marginRight: 'env(safe-area-inset-right)' }}
        >
          <MessageCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          <span className="hidden text-sm font-bold tracking-tight sm:inline">FBVS AI</span>
          <span
            aria-hidden="true"
            className="absolute right-3 top-2.5 h-2 w-2 rounded-full bg-[#050505] sm:right-4"
          />
        </button>
      )}
    </div>
  );
}
