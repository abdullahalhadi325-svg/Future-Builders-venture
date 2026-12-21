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
    id: 'what-is-fbvs',
    qEn: 'What is FBVS, and what stage is it at?',
    qBn: 'FBVS আসলে কী, আর এখন কোন পর্যায়ে আছে?',
    aEn: 'Future Builders Venture Studio (FBVS) is at Day 0 in Bangladesh, founded by Abdullah Al Hadi. The founding team is being built first, before any product. Nothing has launched yet, and we do not claim clients, revenue or funding we do not have.',
    aBn: 'Future Builders Venture Studio (FBVS) বাংলাদেশে Day 0-তে আছে, প্রতিষ্ঠাতা Abdullah Al Hadi। কোনো product-এর আগে founding team তৈরি হচ্ছে। এখনো কিছু launch হয়নি, আর যা নেই তা আছে বলে আমরা দাবি করি না।',
  },
  {
    id: 'agency',
    qEn: 'Is FBVS an agency? Why take client work at all?',
    qBn: 'FBVS কি agency? Client-এর কাজই বা কেন নেওয়া হয়?',
    aEn: 'Client work is not the main purpose, but yes, we take it. Websites, tools and automation for businesses bring in revenue that pays our bills while we build our own products. It is the revenue model, not the reason FBVS exists.',
    aBn: 'Client-এর কাজ মূল উদ্দেশ্য না, তবে হ্যাঁ, আমরা এই কাজ নিই। ব্যবসার জন্য website, tool আর automation বানিয়ে যে revenue আসে, তা দিয়েই আমাদের খরচ চলে, পাশাপাশি নিজেদের product গড়ি। এটা revenue model, FBVS থাকার কারণ না।',
  },
  {
    id: 'base',
    qEn: 'Who can join the base?',
    qBn: 'Base-এ কারা যোগ দিতে পারবে?',
    aEn: 'Everyone. Clients, e-commerce sellers, startup founders, people from our social community, free-utility users and ordinary people — there is no client-only limit. Joining is free. The base tells us what problems are real, tests what we build first, and hears about launches before anyone else.',
    aBn: 'সবাই। Client, e-commerce seller, startup founder, social community-র মানুষ, free utility ব্যবহারকারী, সাধারণ মানুষ — শুধু client-দের জন্য এমন কোনো সীমা নেই। যোগ দেওয়া free। Base-এর মানুষই জানায় কোন সমস্যাটা আসল, আমাদের বানানো জিনিস আগে test করে, আর launch-এর খবর সবার আগে পায়।',
  },
  {
    id: 'how-products-happen',
    qEn: 'How will FBVS decide what product to build?',
    qBn: 'কোন product বানানো হবে, FBVS সেটা ঠিক করবে কীভাবে?',
    aEn: 'From the base. We listen to the real problems people in the base face, build something small for one of those problems, test it inside the base in closed or beta form, and only then launch it through the base. That is how we avoid burning money on ads for a product nobody asked for.',
    aBn: 'Base থেকেই। Base-এর মানুষের আসল সমস্যা শুনব, একটা সমস্যার জন্য ছোট করে কিছু বানাব, base-এর ভেতরেই closed বা beta test করব, তারপর base দিয়েই launch করব। এভাবেই ads-এ টাকা পুড়িয়ে এমন product বানানো এড়ানো যায়, যেটা কেউ চায়ইনি।',
  },
  {
    id: 'terms',
    qEn: 'Is there a fixed salary for founding partners?',
    qBn: 'Founding partner-দের কি fixed salary আছে?',
    aEn: 'No. At Day 0 there is no fixed salary, for anyone. In the first 3 months you earn 30% commission on sales you bring in. After 90 days of real work, equity or profit-share is put in writing. Please apply only if that is honestly fine with you.',
    aBn: 'না। Day 0-তে কারো জন্যই fixed salary নেই। প্রথম 3 মাসে নিজের আনা sales-এর 30% commission পাবেন। 90 দিন সত্যিকারের কাজের পর equity বা profit-share লিখিতভাবে দেওয়া হবে। এটা মন থেকে মেনে নিতে পারলেই apply করুন।',
  },
  {
    id: 'product-status',
    qEn: 'Has FBVS launched any product yet?',
    qBn: 'FBVS কি এরই মধ্যে কোনো product launch করেছে?',
    aEn: 'No. The ideas listed on this site are ideas we are exploring or validating with people in the base. They are not launched products, and we label them that way.',
    aBn: 'না। এই site-এ যেসব idea দেখছেন, সেগুলো আমরা খতিয়ে দেখছি বা base-এর মানুষের সাথে যাচাই করছি। এগুলো launch হওয়া product না, আর আমরা সেভাবেই লিখে রাখি।',
  },
  {
    id: 'how-to-join',
    qEn: 'How do I join, hire FBVS, or apply?',
    qBn: 'যোগ দিতে, কাজ দিতে বা apply করতে কী করতে হবে?',
    aEn: 'There are three doors on this site. Join the base if you want to be part of the community and testing. Use Client work if your business needs a website, a tool or automation. Use Founding partner if you want to build FBVS from Day 0 on the terms above. Each door has a short form right on this site, and you can always email fbventure.contact@gmail.com instead.',
    aBn: 'এই site-এ তিনটা দরজা আছে। Community আর testing-এর অংশ হতে চাইলে Base-এ যোগ দাও। ব্যবসার জন্য website, tool বা automation লাগলে Client-এর কাজ। উপরের শর্তে Day 0 থেকে FBVS গড়তে চাইলে Founding partner। প্রতিটা দরজায় এই site-এই ছোট একটা form আছে, আর চাইলে fbventure.contact@gmail.com-এ email-ও করতে পারেন।',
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
          <p className="font-mono text-xs text-[#C6FF00]">{t('Questions', 'প্রশ্নোত্তর')}</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7]">
            {t('Straight answers', 'সোজাসাপটা উত্তর')}
          </h2>
          <p
            className={`mt-4 text-sm text-zinc-400 ${
              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
            }`}
          >
            {t(
              'What FBVS is, how the money works, who the base is for, and how to join — said plainly.',
              'FBVS কী, টাকা আসবে কোথা থেকে, base কাদের জন্য, আর কীভাবে যোগ দেবেন — সব পরিষ্কার করে বলা।'
            )}
          </p>
        </Reveal>

        <div className="space-y-3 lg:col-span-8">
          {STUDIO_FAQS.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;
            return (
              <Reveal key={item.id} delay={idx * 0.05}>
                <div className="obsidian-glass obsidian-glass-rim overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    id={buttonId}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span
                        className={`font-display text-sm font-semibold text-[#F5F5F7] sm:text-base ${
                          lang === 'bn' ? 'font-bangla leading-snug' : ''
                        }`}
                      >
                        {t(item.qEn, item.qBn)}
                      </span>
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className={`shrink-0 ${isOpen ? 'text-[#C6FF00]' : 'text-zinc-400'}`}
                      aria-hidden="true"
                    >
                      <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-body"
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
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
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
