import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2, ChevronDown, Loader2, Mail, TriangleAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getContactEmail, getFormHref, isExternalHref } from '../lib/forms';
import type { FormKind } from '../lib/forms';
import type { SiteSettings } from '../types/studio';

/**
 * Custom on-site forms for the three FBVS doors.
 *
 * Submissions POST as JSON (Content-Type: text/plain, so no CORS preflight)
 * to the Google Apps Script endpoint configured in the CMS
 * (settings.apps_script_form_endpoint), which writes to Hadi's Google
 * Sheet / form responses. Success is shown only after the parsed
 * response payload says ok === true.
 * On any failure — or when no endpoint is configured yet — the visitor
 * gets an honest error plus email and native-form fallbacks. Never a
 * fake success.
 */

type Door = FormKind;

const DOOR_EVENT = 'fbvs-select-door';

/** Switch the visible door form from elsewhere on the page. */
export function selectDoor(door: Door) {
  window.dispatchEvent(new CustomEvent<Door>(DOOR_EVENT, { detail: door }));
}

interface FieldOption {
  value: string;
  labelEn: string;
  labelBn: string;
}

interface FieldDef {
  id: string;
  labelEn: string;
  labelBn: string;
  type: 'text' | 'tel' | 'email' | 'url' | 'textarea' | 'select' | 'radio' | 'checkbox';
  otherWriteIn?: boolean;
  required?: boolean;
  options?: FieldOption[];
  placeholderEn?: string;
  placeholderBn?: string;
  autoComplete?: string;
  rows?: number;
}

const WHO_OPTIONS: FieldOption[] = [
  { value: 'business-owner', labelEn: 'Business owner', labelBn: 'Business owner' },
  { value: 'seller', labelEn: 'Seller (online / e-commerce)', labelBn: 'Seller (online / e-commerce)' },
  { value: 'founder', labelEn: 'Startup founder', labelBn: 'Startup founder' },
  { value: 'student', labelEn: 'Student', labelBn: 'Student' },
  { value: 'job', labelEn: 'In a job', labelBn: 'চাকরি করি' },
  { value: 'other', labelEn: 'Other', labelBn: 'অন্য কিছু' },
];

const BUDGET_OPTIONS: FieldOption[] = [
  { value: 'small', labelEn: 'Small job', labelBn: 'ছোট কাজ' },
  { value: 'medium', labelEn: 'Medium job', labelBn: 'মাঝারি কাজ' },
  { value: 'large', labelEn: 'Large job', labelBn: 'বড় কাজ' },
  { value: 'discuss', labelEn: 'Discuss and decide', labelBn: 'আলোচনা করে ঠিক করব' },
];

const AREA_OPTIONS: FieldOption[] = [
  { value: 'growth-sales', labelEn: 'Growth / Sales', labelBn: 'Growth / Sales' },
  { value: 'development', labelEn: 'Development', labelBn: 'Development' },
  { value: 'design-content', labelEn: 'Design / Content', labelBn: 'Design / Content' },
  { value: 'operations', labelEn: 'Operations', labelBn: 'Operations' },
  { value: 'other', labelEn: 'Other', labelBn: 'অন্য কিছু' },
];

const opt = (value: string, labelEn: string, labelBn: string): FieldOption => ({ value, labelEn, labelBn });
const OTHER = opt('other', 'Other (write below)', 'অন্যান্য (নিচে লিখুন)');

const MONTHLY_ORDERS_OPTIONS: FieldOption[] = [
  opt('not-started', 'Not started yet', 'এখনো শুরু করিনি'),
  opt('1-50', '1–50 orders / month', 'মাসে ১–৫০ order'),
  opt('51-200', '51–200 orders / month', 'মাসে ৫১–২০০ order'),
  opt('201-1000', '201–1000 orders / month', 'মাসে ২০১–১০০০ order'),
  opt('1000-plus', '1000+ orders / month', 'মাসে ১০০০+ order'),
];

const PROBLEM_CATEGORY_OPTIONS: FieldOption[] = [
  opt('order-confirm', 'Order confirm / fake orders', 'Order confirm / fake order'),
  opt('delivery-return', 'Delivery / returns', 'Delivery / return'),
  opt('customer-reply', 'Replying to customers', 'Customer-কে reply দেওয়া'),
  opt('accounts-commission', 'Accounts / commission', 'হিসাব / commission'),
  opt('website-tool', 'Website / tool needed', 'Website / tool লাগবে'),
  OTHER,
];

const PREFERRED_CONTACT_OPTIONS: FieldOption[] = [
  opt('whatsapp', 'WhatsApp', 'WhatsApp'),
  opt('email', 'Email', 'Email'),
  opt('call', 'Phone call', 'Phone call'),
];

const WORK_NEEDED_OPTIONS: FieldOption[] = [
  opt('website', 'Website', 'Website'),
  opt('online-shop', 'Online shop', 'Online shop'),
  opt('automation-tool', 'Automation / tool', 'Automation / tool'),
  opt('landing-page', 'Landing page', 'Landing page'),
  OTHER,
];

const BUSINESS_TYPE_OPTIONS: FieldOption[] = [
  opt('f-commerce', 'F-commerce / Facebook page', 'F-commerce / Facebook page'),
  opt('ecommerce', 'E-commerce website', 'E-commerce website'),
  opt('retail-shop', 'Retail shop', 'দোকান / retail'),
  opt('restaurant', 'Restaurant / food', 'Restaurant / খাবার'),
  opt('agency-service', 'Agency / service', 'Agency / service'),
  OTHER,
];

const TIMELINE_OPTIONS: FieldOption[] = [
  opt('asap', 'As soon as possible', 'যত তাড়াতাড়ি সম্ভব'),
  opt('1-month', 'Within 1 month', '১ মাসের মধ্যে'),
  opt('2-3-months', '2–3 months', '২–৩ মাস'),
  opt('discuss', 'Discuss first', 'আলোচনা করে ঠিক করব'),
];

const HAS_WEBSITE_OPTIONS: FieldOption[] = [
  opt('yes', 'Yes, I have one', 'আছে'),
  opt('no', 'No, not yet', 'নেই'),
];

const DAILY_TIME_OPTIONS: FieldOption[] = [
  opt('30-min', '30 minutes', '৩০ মিনিট'),
  opt('1-hour', '1 hour', '১ ঘণ্টা'),
  opt('2-hours', '2 hours', '২ ঘণ্টা'),
  opt('3-plus-hours', '3+ hours', '৩+ ঘণ্টা'),
];

const EXPERIENCE_OPTIONS: FieldOption[] = [
  opt('new', 'New to this', 'একদম নতুন'),
  opt('some', 'Done some work', 'কিছু কাজ করেছি'),
  opt('experienced', 'Experienced', 'অভিজ্ঞ'),
];

const NAME_FIELD: FieldDef = {
  id: 'name',
  labelEn: 'Your name',
  labelBn: 'আপনার নাম',
  type: 'text',
  required: true,
  autoComplete: 'name',
};

const WHATSAPP_FIELD: FieldDef = {
  id: 'whatsapp',
  labelEn: 'WhatsApp number',
  labelBn: 'WhatsApp নম্বর',
  type: 'tel',
  required: true,
  autoComplete: 'tel',
  placeholderEn: '01XXXXXXXXX',
  placeholderBn: '01XXXXXXXXX',
};

const EMAIL_FIELD: FieldDef = {
  id: 'email',
  labelEn: 'Email',
  labelBn: 'Email',
  type: 'email',
  autoComplete: 'email',
};

const FIELDS: Record<Door, FieldDef[]> = {
  base: [
    NAME_FIELD,
    {
      ...WHATSAPP_FIELD,
      required: false,
      labelEn: 'WhatsApp number (or email below)',
      labelBn: 'WhatsApp নম্বর (অথবা নিচে email দিন)',
    },
    {
      ...EMAIL_FIELD,
      labelEn: 'Email (or WhatsApp above)',
      labelBn: 'Email (অথবা উপরে WhatsApp নম্বর দিন)',
    },
    {
      id: 'who',
      labelEn: 'Who are you?',
      labelBn: 'আপনি কে?',
      type: 'select',
      required: true,
      options: WHO_OPTIONS,
      otherWriteIn: true,
    },
    {
      id: 'monthlyOrders',
      labelEn: 'How many orders do you get a month? (optional)',
      labelBn: 'মাসে কতগুলো order আসে? (না দিলেও চলবে)',
      type: 'select',
      options: MONTHLY_ORDERS_OPTIONS,
    },
    {
      id: 'problemCategory',
      labelEn: 'Your main problem is about… (optional)',
      labelBn: 'আপনার মূল সমস্যাটা কোন দিকে? (না দিলেও চলবে)',
      type: 'select',
      options: PROBLEM_CATEGORY_OPTIONS,
      otherWriteIn: true,
    },
    {
      id: 'biggestProblem',
      labelEn: 'Your biggest problem right now (optional)',
      labelBn: 'এখন আপনার সবচেয়ে বড় সমস্যা (না লিখলেও চলবে)',
      type: 'textarea',
      rows: 3,
      placeholderEn: 'In your own words — this is what decides what we build.',
      placeholderBn: 'নিজের ভাষায় লিখুন — এটাই ঠিক করবে আমরা কী বানাব।',
    },
    {
      id: 'preferredContact',
      labelEn: 'How should we contact you? (optional)',
      labelBn: 'কীভাবে যোগাযোগ করব? (না দিলেও চলবে)',
      type: 'radio',
      options: PREFERRED_CONTACT_OPTIONS,
    },
    {
      id: 'testInvite',
      labelEn: 'Yes, invite me first when FBVS tests something',
      labelBn: 'হ্যাঁ, FBVS কিছু test করলে আমাকে সবার আগে ডাকবেন',
      type: 'checkbox',
    },
  ],
  client: [
    NAME_FIELD,
    {
      id: 'businessName',
      labelEn: 'Business name',
      labelBn: 'ব্যবসার নাম',
      type: 'text',
      required: true,
      autoComplete: 'organization',
    },
    WHATSAPP_FIELD,
    { ...EMAIL_FIELD, labelEn: 'Email (optional)', labelBn: 'Email (না দিলেও চলবে)' },
    {
      id: 'workNeeded',
      labelEn: 'What work do you need?',
      labelBn: 'কী কাজ লাগবে?',
      type: 'select',
      required: true,
      options: WORK_NEEDED_OPTIONS,
      otherWriteIn: true,
    },
    {
      id: 'workDetails',
      labelEn: 'Anything else about the work? (optional)',
      labelBn: 'কাজটা নিয়ে আর কিছু বলার আছে? (না লিখলেও চলবে)',
      type: 'textarea',
      rows: 3,
      placeholderEn: 'Tell us plainly what you need.',
      placeholderBn: 'কী লাগবে সোজা করে লিখুন।',
    },
    {
      id: 'businessType',
      labelEn: 'Business type',
      labelBn: 'ব্যবসার ধরন',
      type: 'select',
      required: true,
      options: BUSINESS_TYPE_OPTIONS,
      otherWriteIn: true,
    },
    {
      id: 'budgetRange',
      labelEn: 'Budget range',
      labelBn: 'Budget কতটুকু',
      type: 'select',
      required: true,
      options: BUDGET_OPTIONS,
    },
    {
      id: 'timeline',
      labelEn: 'When do you need it? (optional)',
      labelBn: 'কত দিনে লাগবে? (না দিলেও চলবে)',
      type: 'select',
      options: TIMELINE_OPTIONS,
    },
    {
      id: 'hasWebsite',
      labelEn: 'Do you already have a website? (optional)',
      labelBn: 'আপনার কি website আছে? (না দিলেও চলবে)',
      type: 'radio',
      options: HAS_WEBSITE_OPTIONS,
    },
    {
      id: 'link',
      labelEn: 'Your page / website link (optional)',
      labelBn: 'আপনার page / website link (না দিলেও চলবে)',
      type: 'url',
      placeholderEn: 'https://…',
      placeholderBn: 'https://…',
    },
  ],
  partner: [
    NAME_FIELD,
    WHATSAPP_FIELD,
    { ...EMAIL_FIELD, required: true },
    {
      id: 'area',
      labelEn: 'Which area do you want to own?',
      labelBn: 'কোন দিকটা আপনি সামলাতে চান?',
      type: 'select',
      required: true,
      options: AREA_OPTIONS,
      otherWriteIn: true,
    },
    {
      id: 'dailyTime',
      labelEn: 'How much time can you honestly give daily?',
      labelBn: 'প্রতিদিন সত্যি কতটা সময় দিতে পারবেন?',
      type: 'select',
      required: true,
      options: DAILY_TIME_OPTIONS,
    },
    {
      id: 'experience',
      labelEn: 'Your experience (optional)',
      labelBn: 'আপনার অভিজ্ঞতা (না দিলেও চলবে)',
      type: 'select',
      options: EXPERIENCE_OPTIONS,
    },
    {
      id: 'currentWork',
      labelEn: 'What do you do now?',
      labelBn: 'এখন আপনি কী করেন?',
      type: 'textarea',
      required: true,
      rows: 3,
    },
    {
      id: 'workLink',
      labelEn: 'Link to your work (optional)',
      labelBn: 'আপনার কাজের link (না দিলেও চলবে)',
      type: 'url',
      placeholderEn: 'Portfolio, GitHub, page — anything real',
      placeholderBn: 'Portfolio, GitHub, page — বাস্তব কিছু হলেই হবে',
    },
    {
      id: 'whyFbvs',
      labelEn: 'Why FBVS, and why now?',
      labelBn: 'FBVS কেন, আর এখনই কেন?',
      type: 'textarea',
      required: true,
      rows: 4,
    },
    {
      id: 'termsAccepted',
      labelEn:
        'I understand and accept: no fixed salary in the founding stage; 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.',
      labelBn:
        'আমি বুঝেছি এবং মেনে নিচ্ছি: Founding stage-এ fixed salary নেই; প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share।',
      type: 'checkbox',
      required: true,
    },
  ],
};

const DOOR_META: Record<
  Door,
  { titleEn: string; titleBn: string; bodyEn: string; bodyBn: string; submitEn: string; submitBn: string; successEn: string; successBn: string; privacyEn: string; privacyBn: string }
> = {
  base: {
    titleEn: 'Join the base',
    titleBn: 'Base-এ যোগ দিন',
    bodyEn:
      'Free, and open to everyone. Tell us who you are and what problem you face. When we test something, you hear it first.',
    bodyBn:
      'সবার জন্য খোলা, একদম free। আপনি কে, কোন সমস্যায় আছেন সেটা জানান। আমরা কিছু test করলে সবার আগে আপনিই জানবেন।',
    submitEn: 'Join the base',
    submitBn: 'Base-এ যোগ দিন',
    successEn: 'You are in the base — welcome to 513+ users. Next step: we will contact you directly with the number to reach Hadi and everything you need to know.',
    successBn: 'আপনি base-এ যোগ দিয়েছেন — 513+ user-এর দলে স্বাগতম। পরের ধাপ: form-এর পর সরাসরি যোগাযোগের নম্বর পাবেন, সেখান থেকে সব জানতে পারবেন।',
    privacyEn:
      'Only Hadi sees this: it is saved in his Google Sheet and emailed to abdullahalhadidev@gmail.com, only to reply to you and invite you to tests. No spam, ever.',
    privacyBn:
      'এটা শুধু Hadi দেখবেন: তাঁর Google Sheet-এ জমা হবে এবং abdullahalhadidev@gmail.com-এ email যাবে, শুধু আপনাকে উত্তর দেওয়া ও test-এ ডাকার জন্য। কখনো spam না।',
  },
  client: {
    titleEn: 'Client work',
    titleBn: 'Client-এর কাজ',
    bodyEn:
      'Need a website, a tool or automation for your business? This client work will pay the bills while we build our own products. Tell us what you need.',
    bodyBn:
      'আপনার ব্যবসার জন্য website, tool বা automation লাগবে? এই client কাজ থেকে revenue আসবে, যা দিয়ে আমাদের খরচ চলবে, পাশাপাশি আমরা নিজেদের product গড়ব। কী লাগবে জানান।',
    submitEn: 'Send client work request',
    submitBn: 'Client-এর কাজের অনুরোধ পাঠান',
    successEn: 'Got it. We will reply on WhatsApp or email about your work.',
    successBn: 'পেয়েছি। আপনার কাজ নিয়ে WhatsApp বা email-এ উত্তর দেব।',
    privacyEn:
      'Only Hadi sees this: it is saved in his Google Sheet and emailed to abdullahalhadidev@gmail.com, only to reply about your work. No spam, ever.',
    privacyBn:
      'এটা শুধু Hadi দেখবেন: তাঁর Google Sheet-এ জমা হবে এবং abdullahalhadidev@gmail.com-এ email যাবে, শুধু আপনার কাজ নিয়ে উত্তর দেওয়ার জন্য। কখনো spam না।',
  },
  partner: {
    titleEn: 'Founding partner',
    titleBn: 'Founding partner',
    bodyEn:
      'No fixed salary in the founding stage. You earn 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days. Apply only if that is honestly fine with you.',
    bodyBn:
      'Founding stage-এ fixed salary নেই। প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share। এটা মন থেকে মেনে নিতে পারলেই apply করুন।',
    submitEn: 'Apply as founding partner',
    submitBn: 'Founding partner হিসেবে apply করুন',
    successEn: 'Application received. Next step for chief-level / internal joining: we will share Hadi direct contact number so you can learn everything from him. Also reachable at fbventure.contact@gmail.com.',
    successBn: 'Application পেয়েছি। Chief-level বা অভ্যন্তরীণ কাজে যুক্ত হতে চাইলে পরের ধাপে form-এর পর সরাসরি যোগাযোগের নম্বর পাবেন, সেখান থেকে সব জানতে পারবেন। Email: fbventure.contact@gmail.com',
    privacyEn:
      'Only Hadi sees this: it is saved in his Google Sheet and emailed to abdullahalhadidev@gmail.com, only to review your application. No spam, ever.',
    privacyBn:
      'এটা শুধু Hadi দেখবেন: তাঁর Google Sheet-এ জমা হবে এবং abdullahalhadidev@gmail.com-এ email যাবে, শুধু আপনার application দেখার জন্য। কখনো spam না।',
  },
};

const DOORS: Door[] = ['base', 'client', 'partner'];
const MIN_FILL_MS = 2500;
const FETCH_TIMEOUT_MS = 45000;
const APPS_SCRIPT_ENDPOINT_RE = /^https:\/\/script\.google\.com\/macros\/(?:u\/\d+\/)?s\/[^/]+\/exec\/?$/;

function maxLengthFor(field: FieldDef): number {
  if (field.type === 'textarea') return 2000;
  if (field.type === 'email') return 254;
  if (field.type === 'tel') return 32;
  if (field.type === 'url') return 500;
  return 200;
}

type Values = Record<string, string | boolean>;
type Status = 'idle' | 'submitting' | 'success' | 'error' | 'ambiguous';

interface DoorFormsProps {
  settings: SiteSettings;
  initialDoor?: Door;
}

export function DoorForms({ settings, initialDoor = 'base' }: DoorFormsProps) {
  const { lang, setLang, t } = useLanguage();
  const [door, setDoor] = useState<Door>(initialDoor);
  const [values, setValues] = useState<Record<Door, Values>>({ base: {}, client: {}, partner: {} });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>('idle');
  // True when the row saved but the notification email did not go out
  // (endpoint answered { ok: true, mailSent: false }).
  const [mailDelayed, setMailDelayed] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  // Mount-once: switching doors must not restart the min-fill timer,
  // or a person who reads one door then submits another trips it.
  const shownAtRef = useRef<number>(Date.now());
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!submittingRef.current) setDoor(initialDoor);
  }, [initialDoor]);

  const switchDoor = useCallback((next: Door) => {
    if (submittingRef.current) return;
    setDoor(next);
    setErrors({});
    setStatus('idle');
    setMailDelayed(false);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const next = (e as CustomEvent<Door>).detail;
      if (DOORS.includes(next)) switchDoor(next);
    };
    window.addEventListener(DOOR_EVENT, handler);
    return () => window.removeEventListener(DOOR_EVENT, handler);
  }, [switchDoor]);

  const setValue = (id: string, value: string | boolean) => {
    setValues((prev) => ({ ...prev, [door]: { ...prev[door], [id]: value } }));
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (status === 'error') setStatus('idle');
  };

  const validate = (targetDoor: Door): Record<string, string> => {
    const found: Record<string, string> = {};
    const current = values[targetDoor];
    for (const field of FIELDS[targetDoor]) {
      const raw = current[field.id];
      const text = typeof raw === 'string' ? raw.trim() : '';
      if (field.type === 'checkbox') {
        if (field.required && raw !== true) {
          found[field.id] = t(
            'Please tick this to continue.',
            'এগোতে হলে এখানে tick দিন।'
          );
        }
        continue;
      }
      if (field.required && !text) {
        found[field.id] = t('This is needed.', 'এটা লাগবেই।');
        continue;
      }
      if (field.otherWriteIn && text === 'other') {
        const otherText = typeof current[`${field.id}Other`] === 'string' ? (current[`${field.id}Other`] as string).trim() : '';
        if (!otherText) found[field.id] = t('Please write it below.', 'নিচে লিখে দিন।');
      }
      if (!text) continue;
      if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
        found[field.id] = t('That email does not look right.', 'Email-টা ঠিক মনে হচ্ছে না।');
      }
      if (field.type === 'tel' && text.replace(/[^\d]/g, '').length < 7) {
        found[field.id] = t(
          'Please write a real WhatsApp number.',
          'সঠিক WhatsApp নম্বর লিখুন।'
        );
      }
      if (field.type === 'url' && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(text) && !/^[^\s]+\.[^\s]+$/.test(text)) {
        found[field.id] = t('That link does not look right.', 'Link-টা ঠিক মনে হচ্ছে না।');
      }
    }
    if (targetDoor === 'base') {
      const whatsapp = typeof current.whatsapp === 'string' ? current.whatsapp.trim() : '';
      const email = typeof current.email === 'string' ? current.email.trim() : '';
      if (!whatsapp && !email) {
        const message = t(
          'Give a WhatsApp number or an email — at least one, so we can reach you.',
          'WhatsApp নম্বর বা email দিন — অন্তত একটা, যাতে আপনার কাছে পৌঁছাতে পারি।'
        );
        found.whatsapp = message;
        found.email = message;
      }
    }
    return found;
  };

  const answersForSubmit = (targetDoor: Door): Record<string, string | boolean> => {
    const answers: Record<string, string | boolean> = {};
    for (const field of FIELDS[targetDoor]) {
      const raw = values[targetDoor][field.id];
      if (field.type === 'checkbox') {
        answers[field.id] = raw === true;
      } else if (typeof raw === 'string' && raw.trim()) {
        answers[field.id] = raw.trim();
        if (field.otherWriteIn && raw.trim() === 'other') {
          const otherRaw = values[targetDoor][`${field.id}Other`];
          if (typeof otherRaw === 'string' && otherRaw.trim()) {
            answers[`${field.id}Other`] = otherRaw.trim();
          }
        }
      }
    }
    return answers;
  };

  const mailtoFallback = (): string => {
    const subjects: Record<Door, string> = {
      base: 'Join the FBVS base',
      client: 'Client work inquiry — FBVS',
      partner: 'Founding partner application — FBVS',
    };
    const lines = FIELDS[door].flatMap((field) => {
      const raw = values[door][field.id];
      if (field.type === 'checkbox') {
        return [`${field.labelEn}: ${raw === true ? 'Yes' : 'No'}`];
      }
      const text = typeof raw === 'string' ? raw.trim() : '';
      const otherRaw = values[door][`${field.id}Other`];
      const otherText =
        field.otherWriteIn && typeof otherRaw === 'string' ? otherRaw.trim() : '';
      if (!text && !otherText) return [];
      // Send the label a person chose, not the internal option value,
      // and always include the "Other" write-in text.
      const option = field.options?.find((item) => item.value === text);
      let display = option ? option.labelEn : text;
      if (text === 'other' && otherText) display = `Other: ${otherText}`;
      const line = display ? [`${field.labelEn}: ${display}`] : [];
      if (otherText && text !== 'other') {
        line.push(`${field.labelEn} (other): ${otherText}`);
      }
      return line;
    });
    const body = lines.length > 0 ? `\n\n${lines.join('\n')}` : '';
    return `mailto:${getContactEmail(settings)}?subject=${encodeURIComponent(subjects[door])}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    // Capture the door (and answers) at submit start: nothing that
    // happens while the request is in flight may change what was sent.
    const submittedDoor = door;
    const submittedLang = lang;

    const found = validate(submittedDoor);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      const firstId = FIELDS[submittedDoor].find((f) => found[f.id])?.id;
      if (firstId) document.getElementById(`door-${submittedDoor}-${firstId}`)?.focus();
      return;
    }

    // Spam guards: honeypot filled (autofill can do this to a real
    // person) or submitted impossibly fast. Do not send, never claim
    // success — but clear the honeypot and leave the mount-once timer
    // alone so a human can simply press send again and get through.
    if (honeypot.trim() !== '' || Date.now() - shownAtRef.current < MIN_FILL_MS) {
      setHoneypot('');
      setStatus('error');
      return;
    }

    const endpoint = (settings.apps_script_form_endpoint ?? '').trim() || 'https://script.google.com/macros/s/AKfycbxnAjca2x--JmxQDx09hcMnboZ0RTGdKzLKRx2T9FW6QCv3CTVJgGPmlmZkPW35y-krdw/exec';
    if (!APPS_SCRIPT_ENDPOINT_RE.test(endpoint)) {
      setStatus('error');
      return;
    }

    const answers = answersForSubmit(submittedDoor);
    submittingRef.current = true;
    setStatus('submitting');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          formType: submittedDoor,
          answers,
          language: submittedLang,
          source: 'fbvs-website',
          submittedAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });

      // Success requires the parsed payload to say ok === true.
      // An HTTP 200 with anything else proves nothing was saved.
      let payloadOk: boolean | null = null;
      let payloadMailSent: boolean | null = null;
      try {
        const parsed = JSON.parse(await response.text()) as Record<string, unknown>;
        if (typeof parsed.ok === 'boolean') payloadOk = parsed.ok;
        if (typeof parsed.mailSent === 'boolean') payloadMailSent = parsed.mailSent;
      } catch {
        payloadOk = null;
      }

      if (response.ok && payloadOk === true) {
        // Saved either way; mailSent === false only means the email
        // notification lagged, which the success copy says plainly.
        setMailDelayed(payloadMailSent === false);
        setStatus('success');
      } else if (payloadOk === false) {
        // The endpoint answered and refused: definitely not received.
        setStatus('error');
      } else {
        // No trustworthy answer (timeout, network drop, non-JSON):
        // the row may already be saved, so say exactly that.
        setStatus('ambiguous');
      }
    } catch {
      setStatus('ambiguous');
    } finally {
      window.clearTimeout(timeout);
      submittingRef.current = false;
    }
  };

  const meta = DOOR_META[door];
  const nativeHref = getFormHref(settings, door);
  const hasNativeForm = isExternalHref(nativeHref);
  const inputClass =
    'min-h-[48px] w-full min-w-0 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-500/40';

  return (
    <div id="join-form" className="anchor-offset">
      <div
        role="group"
        aria-label={t('Choose how to join FBVS', 'FBVS-এ কীভাবে যুক্ত হবেন বেছে নিন')}
        className="btn-liquid-glass flex flex-wrap items-center gap-1 rounded-2xl p-1.5 sm:inline-flex sm:rounded-full"
      >
        {DOORS.map((item) => {
          const active = door === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              disabled={status === 'submitting'}
              onClick={() => switchDoor(item)}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-wait disabled:opacity-60 sm:flex-none ${
                active ? 'bg-[#C6FF00] text-[#050505]' : 'text-zinc-300 hover:text-[#F5F5F7]'
              }`}
            >
              {t(DOOR_META[item].titleEn, DOOR_META[item].titleBn)}
            </button>
          );
        })}
      </div>

      <div className="mt-5 min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-[#FAFAF7] p-5 text-zinc-900 shadow-xl sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
            {t(meta.titleEn, meta.titleBn)}
          </h3>
          <div
            role="group"
            aria-label={t('Form language', 'Form-এর ভাষা')}
            className="inline-flex shrink-0 rounded-full border border-zinc-300 bg-white p-1"
          >
            {(['bn', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className={`inline-flex min-h-[40px] items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                  lang === code ? 'bg-[#C6FF00] text-zinc-950' : 'text-zinc-600 hover:text-zinc-900'
                } ${code === 'bn' ? 'font-bangla' : ''}`}
              >
                {code === 'bn' ? 'বাংলা' : 'English'}
              </button>
            ))}
          </div>
        </div>
        <p
          className={`mt-2 max-w-2xl text-sm text-zinc-600 ${
            lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
          }`}
        >
          {t(meta.bodyEn, meta.bodyBn)}
        </p>

        {status === 'success' ? (
          <div role="status" className="mt-8 rounded-2xl border border-lime-300 bg-lime-50 p-6">
            <CheckCircle2 className="h-8 w-8 text-lime-700" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 font-display text-lg font-semibold text-zinc-900">
              {mailDelayed
                ? t('Saved. Thank you.', 'জমা হয়েছে। ধন্যবাদ।')
                : t('Sent. Thank you.', 'পাঠানো হয়েছে। ধন্যবাদ।')}
            </p>
            <p
              className={`mt-1.5 text-sm text-zinc-700 ${
                lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
              }`}
            >
              {t(meta.successEn, meta.successBn)}
            </p>
            {mailDelayed && (
              <p
                className={`mt-1.5 text-sm text-zinc-700 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                }`}
              >
                {t(
                  'Your answers are saved with us. The email notification may be delayed, so please do not send it again — we will still see it and reply.',
                  'আপনার উত্তর আমাদের কাছে জমা হয়েছে। Email notification পৌঁছাতে দেরি হতে পারে, তাই আবার পাঠাবেন না — আমরা ঠিকই দেখব এবং উত্তর দেব।'
                )}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setValues((prev) => ({ ...prev, [door]: {} }));
                setStatus('idle');
                setMailDelayed(false);
                shownAtRef.current = Date.now();
              }}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:border-lime-600"
            >
              {t('Send another', 'আরেকটা পাঠান')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-7">
            {/* Honeypot: hidden from people, tempting to bots. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Company website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  maxLength={200}
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {FIELDS[door].map((field) => {
                const fieldId = `door-${door}-${field.id}`;
                const errorId = `${fieldId}-error`;
                const value = values[door][field.id];
                const wide = field.type === 'textarea' || field.type === 'checkbox' || field.type === 'radio';
                const label = t(field.labelEn, field.labelBn);
                const placeholder = t(field.placeholderEn ?? '', field.placeholderBn ?? '');
                const requiredMark =
                  Boolean(field.required) ||
                  (door === 'base' && (field.id === 'whatsapp' || field.id === 'email'));

                if (field.type === 'checkbox') {
                  return (
                    <div key={field.id} className="sm:col-span-2">
                      <label
                        htmlFor={fieldId}
                        className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-zinc-300 bg-white p-4"
                      >
                        <input
                          id={fieldId}
                          type="checkbox"
                          checked={value === true}
                          onChange={(e) => setValue(field.id, e.target.checked)}
                          aria-required={field.required || undefined}
                          aria-invalid={errors[field.id] ? true : undefined}
                          aria-describedby={errors[field.id] ? errorId : undefined}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-lime-600"
                        />
                        <span
                          className={`text-sm text-zinc-800 ${
                            lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                          }`}
                        >
                          {label}
                          {requiredMark && <span aria-hidden="true" className="text-red-600"> *</span>}
                        </span>
                      </label>
                      {errors[field.id] && (
                        <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-red-700">
                          {errors[field.id]}
                        </p>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={field.id} className={wide ? 'sm:col-span-2' : ''}>
                    <label
                      htmlFor={fieldId}
                      className={`mb-2 block text-sm font-semibold text-zinc-800 ${
                        lang === 'bn' ? 'font-bangla' : ''
                      }`}
                    >
                      {label}
                      {requiredMark && <span aria-hidden="true" className="text-red-600"> *</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        id={fieldId}
                        rows={field.rows ?? 3}
                        maxLength={maxLengthFor(field)}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(e) => setValue(field.id, e.target.value)}
                        placeholder={placeholder || undefined}
                        aria-required={field.required || undefined}
                        aria-invalid={errors[field.id] ? true : undefined}
                        aria-describedby={errors[field.id] ? errorId : undefined}
                        className={`${inputClass} resize-y leading-6`}
                      />
                    ) : field.type === 'select' ? (
                      <div className="relative">
                        <select
                          id={fieldId}
                          value={typeof value === 'string' ? value : ''}
                          onChange={(e) => setValue(field.id, e.target.value)}
                          aria-required={field.required || undefined}
                          aria-invalid={errors[field.id] ? true : undefined}
                          aria-describedby={errors[field.id] ? errorId : undefined}
                          className={`${inputClass} appearance-none pr-11`}
                        >
                          <option value="">{t('Choose one', 'একটা বেছে নিন')}</option>
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {t(option.labelEn, option.labelBn)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2 text-zinc-500"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                    ) : field.type === 'radio' ? (
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
                        {field.options?.map((option) => {
                          const checked = value === option.value;
                          return (
                            <label
                              key={option.value}
                              className={`inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                                checked
                                  ? 'border-lime-600 bg-lime-100 text-zinc-950'
                                  : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400'
                              } ${lang === 'bn' ? 'font-bangla' : ''}`}
                            >
                              <input
                                type="radio"
                                name={fieldId}
                                value={option.value}
                                checked={checked}
                                onChange={() => setValue(field.id, option.value)}
                                className="h-4 w-4 shrink-0 accent-lime-600"
                              />
                              {t(option.labelEn, option.labelBn)}
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        id={fieldId}
                        type={field.type}
                        inputMode={field.type === 'tel' ? 'tel' : undefined}
                        autoComplete={field.autoComplete}
                        maxLength={maxLengthFor(field)}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(e) => setValue(field.id, e.target.value)}
                        placeholder={placeholder || undefined}
                        aria-required={requiredMark || undefined}
                        aria-invalid={errors[field.id] ? true : undefined}
                        aria-describedby={errors[field.id] ? errorId : undefined}
                        className={inputClass}
                      />
                    )}
                    {field.otherWriteIn && value === 'other' && (
                      <input
                        id={`${fieldId}-other`}
                        type="text"
                        maxLength={200}
                        value={typeof values[door][`${field.id}Other`] === 'string' ? (values[door][`${field.id}Other`] as string) : ''}
                        onChange={(e) => setValue(`${field.id}Other`, e.target.value)}
                        placeholder={t('Write it here', 'এখানে লিখুন')}
                        aria-label={t(`${field.labelEn} — other`, `${field.labelBn} — অন্যান্য`)}
                        className={`${inputClass} mt-3`}
                      />
                    )}
                    {errors[field.id] && (
                      <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-red-700">
                        {errors[field.id]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {(status === 'error' || status === 'ambiguous') && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" strokeWidth={1.5} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-semibold text-zinc-900">
                      {status === 'ambiguous'
                        ? t('We could not confirm that sent.', 'এটা পৌঁছেছে কিনা নিশ্চিত হতে পারিনি।')
                        : t('That did not send. Sorry.', 'এটা পাঠানো যায়নি। দুঃখিত।')}
                    </p>
                    <p
                      className={`mt-1 text-sm text-zinc-700 ${
                        lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                      }`}
                    >
                      {status === 'ambiguous'
                        ? t(
                            'It may already have been received, so please do not send it again right away. Check your email, and if you hear nothing back, contact us below — your answers are kept in the email link.',
                            'এটা হয়তো ইতিমধ্যে পৌঁছে গেছে, তাই এখনই আবার পাঠাবেন না। আপনার email দেখুন, আর কোনো উত্তর না পেলে নিচে যোগাযোগ করুন — email link-এ আপনার উত্তরগুলো রাখা আছে।'
                          )
                        : t(
                            'Nothing was received. Please press send again, or use one of these instead — your answers are kept in the email link.',
                            'কিছুই পৌঁছায়নি। আবার send চাপুন, অথবা এর যেকোনো একটা ব্যবহার করুন — email link-এ আপনার উত্তরগুলো রাখা আছে।'
                          )}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        href={mailtoFallback()}
                        className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:border-lime-600"
                      >
                        <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        <span className="min-w-0 break-all">{getContactEmail(settings)}</span>
                      </a>
                      {hasNativeForm && (
                        <a
                          href={nativeHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:border-lime-600"
                        >
                          <span>{t('Open the Google Form instead', 'এর বদলে Google Form খুলুন')}</span>
                          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="group inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#C6FF00] px-7 py-3 text-sm font-bold text-zinc-950 shadow-sm transition hover:bg-lime-300 disabled:cursor-wait disabled:opacity-70"
              >
                {status === 'submitting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Sending…', 'পাঠানো হচ্ছে…')}</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                    <span>{t(meta.submitEn, meta.submitBn)}</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
              <p
                className={`max-w-md text-xs text-zinc-600 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-5'
                }`}
              >
                {t(meta.privacyEn, meta.privacyBn)}
              </p>
            </div>

            {hasNativeForm && (
              <p className="mt-5 border-t border-zinc-200 pt-4 text-sm text-zinc-600">
                {t('Prefer the Google Form? ', 'Google Form-ই পছন্দ? ')}
                <a
                  href={nativeHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1 font-medium text-lime-800 hover:underline"
                >
                  <span>{t('Open it here', 'এখানে খুলুন')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
