import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Reveal } from './MotionPrimitives';

interface FaqItem {
  id: string;
  qEn: string;
  qBn: string;
  aEn: string;
  aBn: string;
}

const STUDIO_FAQS: FaqItem[] = [
  {
    id: 'founder',
    qEn: 'Who founded Future Builders Venture Studio (FBVS) and where does the studio operate?',
    qBn: 'ফিউচার বিল্ডার্স ভেঞ্চার কে প্রতিষ্ঠা করেছেন এবং এটি কোথা থেকে পরিচালিত হয়?',
    aEn: 'Future Builders Venture Studio (FBVS) was founded by Abdullah Al Hadi in Dhaka, Bangladesh. The studio operates globally, combining Dhaka-based AI systems engineering with international distribution channels across South Asia and USD SaaS markets.',
    aBn: 'ফিউচার বিল্ডার্স ভেঞ্চার ঢাকায় আব্দুল্লাহ আল হাদী কর্তৃক প্রতিষ্ঠিত। স্টুডিওটি বাংলাদেশ থেকে বৈশ্বিকভাবে পরিচালিত হয়, যেখানে ঢাকার এআই সিস্টেমস ইঞ্জিনিয়ারিং এবং আন্তর্জাতিক সাস ডিস্ট্রিবিউশন চ্যানেল একসাথে কাজ করে।',
  },
  {
    id: 'anti-agency',
    qEn: 'How does the Anti-Agency Model differ from a traditional software agency?',
    qBn: 'আমাদের অ্যান্টি-এজেন্সি মডেল প্রচলিত সফটওয়্যার এজেন্সি থেকে কীভাবে আলাদা?',
    aEn: 'Agencies bill hourly to build custom one-off projects for clients. Future Builders Venture Studio (FBVS) builds and owns repeatable AI software products—starting with free utility tools to capture verified pain data, then converting high-signal workflows into lean B2B MVPs and independent Micro-SaaS companies.',
    aBn: 'প্রচলিত এজেন্সিগুলো ঘণ্টা বা প্রজেক্ট চুক্তিতে ক্লায়েন্টের জন্য ওয়ান-অফ কাজ করে। বিপরীতে ফিউচার বিল্ডার্স ভেঞ্চার নিজস্ব এআই প্রোডাক্ট নির্মাণ ও পরিচালনা করে—প্রথমে ফ্রি ইউটিলিটি টুল দিয়ে বাস্তব পেইন ডেটা সংগ্রহ করা হয় এবং তা থেকে লিন বিটুবি এমভিপি ও স্বতন্ত্র মাইক্রো-সাস কোম্পানি তৈরি হয়।',
  },
  {
    id: 'seven-day-sprint',
    qEn: 'How does the 7-Day Proof-of-Work Sprint work for Track Leads and Venture Partners?',
    qBn: 'ট্র্যাক লিড ও ভেঞ্চার পার্টনারদের জন্য ৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্ট কীভাবে কাজ করে?',
    aEn: 'We do not hire traditional salaried employees through resumes. After a short track application and a 10-minute alignment call, selected builders join a focused 7-day execution sprint on a real studio workflow. Builders who ship with clarity and speed earn Track Lead or Venture Partner seats backed by revenue-share and equity.',
    aBn: 'আমরা কেবল সিভি দেখে গতানুগতিক কর্মী নিয়োগ দিই না। ট্র্যাক আবেদন ও ১০-মিনিটের অ্যালাইনমেন্ট কলের পর নির্বাচিত বিল্ডাররা বাস্তব ওয়ার্কফ্লোতে ৭-দিনের ফোকাসড স্প্রিন্টে অংশ নেন। দ্রুত ও মানসম্পন্ন কাজ প্রমাণ করলে রেভিনিউ-শেয়ার ও ইক্যুইটিসহ ট্র্যাক লিড বা ভেঞ্চার পার্টনার দায়িত্ব অর্জিত হয়।',
  },
  {
    id: 'b2b-pilot',
    qEn: 'How can a B2B founder or enterprise initiate a studio AI pilot?',
    qBn: 'কোনো বিটুবি ফাউন্ডার বা প্রতিষ্ঠান কীভাবে স্টুডিওর সাথে এআই পাইলট শুরু করতে পারে?',
    aEn: 'Organizations with high-volume repetitive workflows—such as bilingual customer inbox automation, AIO/entity visibility, or agency FinOps—can request a focused B2B pilot via our official footer link or evaluation track. Selected design partners receive direct studio architecture support with clear 28-day measurable deliverables.',
    aBn: 'যাদের ব্যবসায় পুনরাবৃত্তিমূলক ওয়ার্কফ্লো রয়েছে—যেমন দ্বিভাষিক সেলস ইনবক্স অটোমেশন, এআইও সার্চ ভিজিবিলিটি বা ফিনঅপস—তারা আমাদের অফিশিয়াল বিটুবি পাইলট লিংকের মাধ্যমে আবেদন করতে পারেন। নির্বাচিত পার্টনাররা ২৮ দিনের নির্দিষ্ট লক্ষ্যমাত্রাসহ সরাসরি স্টুডিও আর্কিটেকচার সাপোর্ট পান।',
  },
];

export function StudioFAQ() {
  const { lang, t } = useLanguage();
  const [openId, setOpenId] = useState<string>(STUDIO_FAQS[0].id);

  return (
    <section
      id="faq"
      className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 pb-28 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="font-mono text-xs text-[#C6FF00]">
            {t('Fact-Based FAQ', 'প্রয়োজনীয় তথ্য ও প্রশ্নোত্তর')}
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7]">
            {t('Direct answers, zero fluff', 'সরাসরি ও স্পষ্ট উত্তর')}
          </h2>
          <p
            className={`mt-4 text-sm text-zinc-400 ${
              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
            }`}
          >
            {t(
              'Clear facts on how Future Builders Venture Studio (FBVS) is structured, led, and partnered with.',
              'ফিউচার বিল্ডার্স ভেঞ্চারের গঠন, নেতৃত্ব এবং পার্টনারশিপ প্রক্রিয়া সম্পর্কে সুনির্দিষ্ট তথ্য।'
            )}
          </p>
        </Reveal>

        <div className="space-y-3 lg:col-span-8">
          {STUDIO_FAQS.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <Reveal key={item.id} delay={idx * 0.06}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="obsidian-glass obsidian-glass-rim overflow-hidden rounded-2xl"
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span
                        className={`font-display text-sm font-semibold text-[#F5F5F7] sm:text-base ${
                          lang === 'bn' ? 'font-bangla leading-snug' : ''
                        }`}
                      >
                        {t(item.qEn, item.qBn)}
                      </span>
                    </div>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className={`shrink-0 ${isOpen ? 'text-[#C6FF00]' : 'text-zinc-400'}`}
                    >
                      <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-white/[0.06] px-5 pt-4 pb-5 sm:px-6">
                          <p
                            className={`text-sm text-zinc-400 ${
                              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
                            }`}
                          >
                            {t(item.aEn, item.aBn)}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
