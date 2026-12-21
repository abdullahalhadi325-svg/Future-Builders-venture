import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { JoinDoors } from '../components/EcosystemModal';
import { PortraitMemberCard } from '../components/PortraitMemberCard';
import { StudioFAQ } from '../components/StudioFAQ';
import { Reveal } from '../components/MotionPrimitives';
import { selectDoor } from '../components/DoorForms';
import { parseDoorParam } from '../lib/forms';
import type { FormKind } from '../lib/forms';
import type { Venture, VentureStatus } from '../types/studio';

/**
 * Guard against outdated CMS rows that still carry the old inflated
 * wording. Until those rows are updated, plain fallback copy is shown.
 * Updated CMS copy passes through untouched.
 */
const OUTDATED_WORDING =
  /coh[o]rt|b2[b]|ch[i]ef|c[e]o|dh[a]ka|wedg[e]|mo[a]t|velocit[y]|startup factor[y]|active la[b]|ঢাকা|কোহর্ট|বিটুবি|চিফ|সিইও|p[a]ys (our|the) bills|br[i]ngs? in revenue|e[a]rn revenue|comm[i]ssion on sales|হাদ[ী]|x[.]com|revenue আ[স]ে|revenue আ[স]ছে|খরচ চ[ল]ে/i;

function plainText(value: string | undefined | null, fallback: string): string {
  const text = (value ?? '').trim();
  return text && !OUTDATED_WORDING.test(text) ? text : fallback;
}

const HERO_HEADLINE_EN = "We're building the team before the product.";
const HERO_HEADLINE_BN = 'Product-এর আগে আমরা team বানাচ্ছি।';
const HERO_SUB_EN =
  'Future Builders Venture Studio (FBVS) is at Day 0 in Bangladesh. Client work will pay the bills, and we are building an open user base — clients, sellers, founders and ordinary people — whose real problems will decide what we build. We test in that base first, then launch through it, instead of burning money on ads.';
const HERO_SUB_BN =
  'Future Builders Venture Studio (FBVS) এখন Day 0-তে, বাংলাদেশে। Client-এর কাজ থেকে revenue আসবে, আর পাশাপাশি আমরা একটা খোলা user base বানাচ্ছি — client, seller, founder, সাধারণ মানুষ সবাই থাকতে পারবে। তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব। আগে সেই base-এর ভেতরেই test হবে, তারপর ads-এ টাকা না পুড়িয়ে তাদের দিয়েই launch হবে।';

/** Ventures are ideas being explored or validated — none has launched. */
const STATUS_LABELS: Record<VentureStatus, { en: string; bn: string }> = {
  building: { en: 'Exploring', bn: 'খতিয়ে দেখা হচ্ছে' },
  stealth: { en: 'In validation', bn: 'যাচাই চলছে' },
  live: { en: 'Live', bn: 'Live (চালু)' },
};

const FACTS = [
  { labelEn: 'Stage', labelBn: 'পর্যায়', valueEn: 'Day 0', valueBn: 'Day 0' },
  {
    labelEn: 'Team',
    labelBn: 'Team',
    valueEn: 'Founding team forming',
    valueBn: 'Founding team তৈরি হচ্ছে',
  },
  {
    labelEn: 'The base',
    labelBn: 'Base',
    valueEn: 'Open to everyone',
    valueBn: 'সবার জন্য খোলা',
  },
  {
    labelEn: 'Revenue',
    labelBn: 'Revenue',
    valueEn: 'Client work will pay the bills',
    valueBn: 'Client-এর কাজে খরচ চলবে',
  },
];

const THESIS_CARDS = [
  {
    kickerEn: 'Client work',
    kickerBn: 'Client-এর কাজ',
    titleEn: 'Revenue, not the purpose',
    titleBn: 'Revenue আসবে, কিন্তু এটাই উদ্দেশ্য না',
    bodyEn:
      'We will build websites, tools and automation for businesses. That work will pay the bills while we build. FBVS exists to build its own products — client work is how we will fund getting there.',
    bodyBn:
      'ব্যবসার জন্য website, tool আর automation বানাব। সেই কাজেই আমাদের খরচ চলবে, পাশাপাশি নিজেদের product গড়ব। FBVS-এর উদ্দেশ্য নিজের product বানানো — client-এর কাজ সেখানে পৌঁছানোর খরচ জোগাবে।',
  },
  {
    kickerEn: 'The base',
    kickerBn: 'Base',
    titleEn: 'Everyone, not only clients',
    titleBn: 'শুধু client না, সবাই',
    bodyEn:
      'Business owners, e-commerce sellers, startup founders, our social community, free-utility users and ordinary people can all join the base. There is no client-only limit.',
    bodyBn:
      'Business owner, e-commerce seller, startup founder, social community-র মানুষ, free utility ব্যবহারকারী, সাধারণ মানুষ — সবাই base-এ যোগ দিতে পারবে। শুধু client-দের জন্য, এমন কোনো সীমা নেই।',
  },
  {
    kickerEn: 'Our products',
    kickerBn: 'নিজেদের product',
    titleEn: 'Real problems decide',
    titleBn: 'আসল সমস্যাই ঠিক করবে',
    bodyEn:
      'We will not guess a product in a room. The problems people in the base actually face decide what gets built, tested and launched.',
    bodyBn:
      'ঘরে বসে আন্দাজে product ঠিক করব না। Base-এর মানুষ সত্যি যে সমস্যায় আছে, সেটাই ঠিক করবে কী বানানো, test আর launch হবে।',
  },
];

const STEPS = [
  {
    titleEn: 'Build the founding team',
    titleBn: 'Founding team তৈরি',
    bodyEn: 'A small team that can build, sell and run things — before any product.',
    bodyBn: 'ছোট একটা team, যারা বানাতে, বিক্রি করতে আর সব সামলাতে পারে — কোনো product-এর আগেই।',
  },
  {
    titleEn: 'Open the base to everyone',
    titleBn: 'সবার জন্য base খোলা',
    bodyEn:
      'Clients, sellers, founders and ordinary people join free and tell us who they are.',
    bodyBn: 'Client, seller, founder, সাধারণ মানুষ — সবাই free-তে যোগ দিয়ে জানায় তারা কে।',
  },
  {
    titleEn: 'Listen to real problems',
    titleBn: 'আসল সমস্যা শোনা',
    bodyEn: 'We learn what people in the base struggle with, in their own words.',
    bodyBn: 'Base-এর মানুষ কোন সমস্যায় ভুগছে, সেটা তাদের নিজের ভাষায়ই শুনি।',
  },
  {
    titleEn: 'Build something small',
    titleBn: 'ছোট করে বানানো',
    bodyEn: 'One real problem, one small thing built for it. Nothing bigger than needed.',
    bodyBn: 'একটা আসল সমস্যা, তার জন্য ছোট একটা জিনিস। প্রয়োজনের চেয়ে বড় কিছু না।',
  },
  {
    titleEn: 'Test it in the base',
    titleBn: 'Base-এর ভেতরে test',
    bodyEn: 'Closed and beta testing with the people who asked for it, before anyone else.',
    bodyBn: 'যারা চেয়েছিল, তাদের সাথেই closed আর beta test — সবার আগে।',
  },
  {
    titleEn: 'Launch through the base',
    titleBn: 'Base দিয়েই launch',
    bodyEn:
      'If it works, it launches to the base first — near-zero ad spend, feedback from real users.',
    bodyBn:
      'কাজ করলে আগে base-এর কাছেই launch — ads-এ খরচ প্রায় শূন্য, feedback আসল user-দের কাছ থেকে।',
  },
];

const FALLBACK_ROLES = [
  {
    titleEn: 'Builder / Developer',
    titleBn: 'Builder / Developer',
    bodyEn:
      'Build client work and, later, our own products. What matters is shipping things that work, not looking busy.',
    bodyBn:
      'Client-এর কাজ বানাবেন, পরে আমাদের নিজেদের product-ও। ব্যস্ত দেখানো নয়, কাজ করে এমন জিনিস বানানোই আসল।',
  },
  {
    titleEn: 'Growth / Sales',
    titleBn: 'Growth / Sales',
    bodyEn:
      'Bring in client work and grow the base by talking to real people, not by running ads we cannot afford.',
    bodyBn:
      'আসল মানুষের সাথে কথা বলে client-এর কাজ আনবেন আর base বড় করবেন — সামর্থ্যের বাইরে ads চালিয়ে নয়।',
  },
  {
    titleEn: 'Designer / Content',
    titleBn: 'Designer / Content',
    bodyEn:
      'Design and content that looks honest and clear — posts, pages and product screens people can trust.',
    bodyBn:
      'সৎ আর পরিষ্কার design ও content — post, page আর product screen, যেগুলো মানুষ বিশ্বাস করতে পারে।',
  },
  {
    titleEn: 'Operations',
    titleBn: 'Operations',
    bodyEn:
      'Keep things organised: follow-ups, records and schedules — the small work that stops everything falling apart.',
    bodyBn:
      'সব গুছিয়ে রাখা: follow-up, record আর schedule — ছোট ছোট কাজ, যেগুলো না হলে সব ভেঙে পড়ে।',
  },
];

const OPEN_ROLES_STATEMENT_EN =
  'Founding partner roles are open now. No fixed salary at Day 0: 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.';
const OPEN_ROLES_STATEMENT_BN =
  'Founding partner role এখন খোলা আছে। Day 0-তে fixed salary নেই: প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার ওপর 30% commission, 90 দিন পর লিখিত equity/profit-share।';

const CARD_GRADIENTS = [
  'radial-gradient(circle at 18% 12%, rgba(198,255,0,0.16), transparent 55%), linear-gradient(150deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))',
  'radial-gradient(circle at 82% 10%, rgba(198,255,0,0.12), transparent 55%), linear-gradient(210deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))',
  'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.10), transparent 55%), linear-gradient(180deg, rgba(198,255,0,0.07), rgba(255,255,255,0.01))',
];


/** Safely pull an 11-char video ID out of any YouTube URL shape:
 * watch (any param order), shorts, live, embed, /v/, youtu.be,
 * music./m./www. subdomains, youtube-nocookie, protocol-less or
 * pasted-inside-text links, and bare IDs. */
function parseYouTubeId(raw: string | undefined | null): string | null {
  let value = (raw ?? '').trim();
  if (!value) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  // Link pasted inside surrounding text: pull the URL token out.
  const embedded = value.match(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s"'<>]+/i);
  if (embedded) value = embedded[0].replace(/[).,]+$/, '');
  let url: URL;
  try {
    url = new URL(value.startsWith('//') ? `https:${value}` : value);
  } catch {
    try {
      url = new URL(`https://${value}`);
    } catch {
      return null;
    }
  }
  const host = url.hostname.toLowerCase();
  const isYouTube =
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com');
  if (!isYouTube) return null;
  let candidate: string | null = url.searchParams.get('v');
  if (!candidate) {
    const parts = url.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be') {
      candidate = parts[0] ?? null;
    } else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
      candidate = parts[1] ?? null;
    }
  }
  return candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
}

/** CMS boolean that may arrive as boolean, 'true'/'false', 1/0, or null.
 * A valid video URL shows unless explicitly disabled. */
function heroVideoEnabled(raw: unknown): boolean {
  return !(raw === false || raw === 0 || raw === '0' ||
    (typeof raw === 'string' && raw.trim().toLowerCase() === 'false'));
}

type HeroVideoRatio = '16:9' | '9:16' | '1:1' | '4:5';

function heroVideoRatio(raw: string | undefined | null): HeroVideoRatio {
  return raw === '9:16' || raw === '1:1' || raw === '4:5' ? raw : '16:9';
}

/**
 * Box size per CMS ratio. Portrait ratios are width-capped (also by
 * viewport height) and centred, so a 9:16 video never towers over
 * the hero or overflows a 360px screen.
 */
const HERO_VIDEO_BOX: Record<HeroVideoRatio, { aspectRatio: string; width: string }> = {
  '16:9': { aspectRatio: '16 / 9', width: '100%' },
  '9:16': { aspectRatio: '9 / 16', width: 'min(100%, 360px, calc(70vh * 9 / 16))' },
  '1:1': { aspectRatio: '1 / 1', width: 'min(100%, 520px, 70vh)' },
  '4:5': { aspectRatio: '4 / 5', width: 'min(100%, 460px, calc(70vh * 4 / 5))' },
};

const YT_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * Hero video that behaves like a native clip, not a YouTube embed:
 * it autoplays muted + looping when scrolled into view (the iframe
 * is only mounted then, to save data), pauses out of view, shows no
 * controls/branding/title, and a tap toggles sound. If autoplay is
 * blocked (or reduced-motion / data-saver is on) it falls back to
 * the thumbnail with a subtle play button.
 */
function HeroVideo({
  videoId,
  ratio,
  title,
  caption,
  t,
}: {
  videoId: string;
  ratio: HeroVideoRatio;
  title: string;
  caption: string;
  t: (en: string, bn: string) => string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [inView, setInView] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  // Embed itself is dead (deleted / private / embedding disabled):
  // retrying the iframe can never work, so offer the watch page.
  const [dead, setDead] = useState(false);
  const [muted, setMuted] = useState(true);
  // 0 = maxres thumbnail, 1 = hq thumbnail, 2 = no thumbnail.
  const [thumbStage, setThumbStage] = useState(0);
  const thumbSrc =
    thumbStage === 0
      ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  // Reset every piece of player state when the CMS video ID changes
  // (the parent also keys this component by ID, so nothing stale —
  // thumbnail, blocked/dead flags, mute — survives a swap).
  const [prevVideoId, setPrevVideoId] = useState(videoId);
  if (prevVideoId !== videoId) {
    setPrevVideoId(videoId);
    setInView(false);
    setMounted(false);
    setLoaded(false);
    setPlaying(false);
    setHasPlayed(false);
    setBlocked(false);
    setDead(false);
    setMuted(true);
    setThumbStage(0);
  }
  // Autoplay is only for people who have not asked the browser to
  // reduce motion or save data; they get the thumbnail + play button.
  const [noAutoplay] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        Boolean(
          (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
            ?.saveData
        ))
  );
  const wantSoundRef = useRef(false);
  const inViewRef = useRef(false);
  const blockedRef = useRef(false);
  blockedRef.current = blocked;

  const command = (func: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      YT_EMBED_ORIGIN
    );
  };

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(entry.isIntersecting && entry.intersectionRatio >= 0.3);
      },
      { threshold: [0, 0.3, 0.6] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    inViewRef.current = inView;
    if (!inView) {
      if (mounted && loaded) command('pauseVideo');
      return;
    }
    if (!mounted) {
      if (!noAutoplay) setMounted(true);
      return;
    }
    if (loaded && !blockedRef.current) command('playVideo');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, mounted, loaded, noAutoplay]);

  // Player state arrives via postMessage once we send "listening".
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== YT_EMBED_ORIGIN) return;
      let data: { event?: string; info?: unknown } | null = null;
      try {
        data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data) return;
      if (data.event === 'onError') {
        // Deleted/private/embedding-disabled video: dead embed.
        setDead(true);
        setBlocked(true);
        setPlaying(false);
        return;
      }
      if (data.event === 'onReady') {
        command(wantSoundRef.current ? 'unMute' : 'mute');
        if (inViewRef.current) command('playVideo');
      }
      const state =
        data.event === 'onStateChange' && typeof data.info === 'number'
          ? data.info
          : data.event === 'infoDelivery' &&
              typeof (data.info as { playerState?: unknown })?.playerState === 'number'
            ? (data.info as { playerState: number }).playerState
            : null;
      if (state === 1 || state === 3) {
        setPlaying(true);
        setHasPlayed(true);
        setBlocked(false);
      } else if (state === 0) {
        // Ended despite loop params — restart it ourselves.
        if (inViewRef.current) command('playVideo');
      } else if (state === 2) {
        setPlaying(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the embed loads but never starts playing in view, autoplay was
  // blocked: show the thumbnail + play fallback instead of a dead frame.
  useEffect(() => {
    if (!loaded || !inView || playing || blocked) return;
    const timer = window.setTimeout(() => {
      if (inViewRef.current) setBlocked(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [loaded, inView, playing, blocked]);

  // If the iframe itself never loads (blocked network/embed), fall
  // back to thumbnail + play + Watch on YouTube instead of a dead frame.
  useEffect(() => {
    if (!mounted || !inView || loaded || blocked || dead) return;
    const timer = window.setTimeout(() => {
      if (inViewRef.current) setBlocked(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [mounted, inView, loaded, blocked, dead]);

  const handleTap = () => {
    if (dead) return; // the Watch on YouTube link is the way out
    if (!mounted || blocked || noAutoplay) {
      // Fallback tap is a user gesture, so sound is allowed: play with it.
      wantSoundRef.current = true;
      setMuted(false);
      setBlocked(false);
      if (!mounted) {
        setMounted(true);
      } else if (loaded) {
        command('unMute');
        command('playVideo');
      }
      return;
    }
    const nextMuted = !muted;
    setMuted(nextMuted);
    wantSoundRef.current = !nextMuted;
    command(nextMuted ? 'mute' : 'unMute');
    if (!nextMuted && !playing) command('playVideo');
  };

  const embedSrc =
    `${YT_EMBED_ORIGIN}/embed/${videoId}` +
    `?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3` +
    `&disablekb=1&playsinline=1&fs=0&loop=1&playlist=${videoId}&enablejsapi=1` +
    (typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '');

  const showFallback = dead || blocked || (noAutoplay && !mounted);
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="obsidian-glass obsidian-glass-rim mx-auto w-full rounded-2xl p-2.5" style={{ width: HERO_VIDEO_BOX[ratio].width, maxWidth: '100%' }}>
      {title && (
        <p className="px-1.5 pt-1.5 pb-2.5 text-sm font-semibold text-zinc-100">{title}</p>
      )}
      <div
        ref={boxRef}
        className="relative overflow-hidden rounded-xl bg-black"
        style={{ aspectRatio: HERO_VIDEO_BOX[ratio].aspectRatio }}
      >
        {mounted && (
          <iframe
            ref={iframeRef}
            src={embedSrc}
            title={t('FBVS video', 'FBVS-এর video')}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              setLoaded(true);
              iframeRef.current?.contentWindow?.postMessage(
                JSON.stringify({ event: 'listening', id: 'fbvs-hero-video', channel: 'widget' }),
                YT_EMBED_ORIGIN
              );
            }}
            className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] border-0"
          />
        )}

        {/* Thumbnail poster: covers the embed until it is really playing,
            and is the fallback if autoplay is blocked. No text on it. */}
        {thumbStage < 2 && (
          <img
            key={thumbSrc}
            src={thumbSrc}
            alt=""
            aria-hidden="true"
            onError={() => setThumbStage((stage) => stage + 1)}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              hasPlayed && !showFallback ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}

        <button
          type="button"
          onClick={handleTap}
          aria-pressed={!muted}
          aria-label={
            showFallback
              ? t('Play video with sound', 'শব্দসহ video চালান')
              : muted
                ? t('Turn video sound on', 'Video-র শব্দ চালু করুন')
                : t('Turn video sound off', 'Video-র শব্দ বন্ধ করুন')
          }
          className="absolute inset-0 h-full w-full cursor-pointer"
        >
          {showFallback && !dead && (
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md"
            >
              <Play className="ml-0.5 h-5 w-5" fill="currentColor" strokeWidth={1.5} />
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/90 backdrop-blur-md"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </span>
        </button>

        {dead && (
          <a
            href={watchUrl}
            target="_blank"
            rel="noreferrer"
            className="absolute top-1/2 left-1/2 z-10 inline-flex min-h-[48px] -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-white/20 bg-black/60 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white backdrop-blur-md transition-colors hover:border-[#C6FF00]/60 hover:text-[#C6FF00]"
          >
            <Play className="h-4 w-4" fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('Watch on YouTube', 'YouTube-এ দেখুন')}</span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-3 px-1.5 pt-3 pb-1">
        {caption ? (
          <p className="text-[13px] font-medium text-zinc-200">{caption}</p>
        ) : (
          <span />
        )}
        {showFallback && !dead ? (
          <a
            href={watchUrl}
            target="_blank"
            rel="noreferrer"
            className="-my-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 text-[12px] font-medium text-zinc-300 hover:text-[#C6FF00]"
          >
            <span>{t('Watch on YouTube', 'YouTube-এ দেখুন')}</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </a>
        ) : (
          <p className="shrink-0 text-[11px] text-zinc-500">
            {dead
              ? ''
              : muted
                ? t('Tap for sound', 'শব্দের জন্য tap করুন')
                : t('Tap to mute', 'বন্ধ করতে tap করুন')}
          </p>
        )}
      </div>
    </div>
  );
}

const HERO_DOORS: { kind: FormKind; labelEn: string; labelBn: string; subEn: string; subBn: string }[] = [
  {
    kind: 'base',
    labelEn: 'Join the base',
    labelBn: 'Base-এ যোগ দিন',
    subEn: 'Free, open to everyone',
    subBn: 'Free, সবার জন্য খোলা',
  },
  {
    kind: 'client',
    labelEn: 'Client work',
    labelBn: 'Client-এর কাজ',
    subEn: 'Website, tool or automation',
    subBn: 'Website, tool বা automation',
  },
  {
    kind: 'partner',
    labelEn: 'Founding partner',
    labelBn: 'Founding partner',
    subEn: 'Apply — terms said plainly',
    subBn: 'Apply করুন — শর্ত পরিষ্কার করে বলা',
  },
];

export function HomePage() {
  const { lang, t } = useLanguage();
  const { data, loading } = useStudioData();
  const [searchParams] = useSearchParams();
  // Shareable door links: /?door=partner|client|base opens that form.
  const doorParam = parseDoorParam(searchParams.get('door'));

  const settings = data.site_settings;
  const ventures = data.ventures;

  useSEO(
    t(
      'Future Builders Venture Studio (FBVS) | Day-0 Venture Studio in Bangladesh',
      'Future Builders Venture Studio (FBVS) | বাংলাদেশের Day-0 Venture Studio'
    ),
    t(
      'FBVS is at Day 0 in Bangladesh, founded by Abdullah Al Hadi. Client work will bring in revenue while an open user base — clients, sellers, founders and ordinary people — decides what we build, test and launch.',
      'FBVS বাংলাদেশে Day 0-তে, প্রতিষ্ঠাতা Abdullah Al Hadi। Client-এর কাজ থেকে revenue আসবে, আর সবার জন্য খোলা user base-এর আসল সমস্যাই ঠিক করে আমরা কী বানাব, test করব আর launch করব।'
    ),
    { path: '/' }
  );

  const [ventureFilter, setVentureFilter] = useState<'all' | VentureStatus>('all');
  const [selectedVenture, setSelectedVenture] = useState<Venture | null>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);

  // Route-level scrolling (scrollTo state / hash) is owned by App's
  // ScrollToTop; a ?door= link additionally lands on the join section
  // once the forms have actually mounted (after the CMS load).
  useEffect(() => {
    if (!doorParam || loading) return;
    selectDoor(doorParam);
    document
      .getElementById('join')
      ?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [doorParam, loading]);

  useEffect(() => {
    if (!selectedVenture) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedVenture(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalCloseRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedVenture]);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goToDoor = (door: FormKind) => {
    selectDoor(door);
    scrollToSection('join');
  };

  const sortedVentures = useMemo(
    () => [...ventures].sort((a, b) => a.sort_order - b.sort_order),
    [ventures]
  );

  const statusCounts = useMemo(() => {
    const counts = new Map<VentureStatus, number>();
    for (const venture of sortedVentures) {
      counts.set(venture.status, (counts.get(venture.status) ?? 0) + 1);
    }
    return counts;
  }, [sortedVentures]);

  const anyLiveVenture = sortedVentures.some((v) => v.status === 'live');

  const filteredVentures = useMemo(
    () =>
      ventureFilter === 'all'
        ? sortedVentures
        : sortedVentures.filter((v) => v.status === ventureFilter),
    [sortedVentures, ventureFilter]
  );

  const teamPreview = useMemo(
    () =>
      [...data.team_members]
        .sort((a, b) => {
          if (Boolean(a.is_founder) !== Boolean(b.is_founder)) return a.is_founder ? -1 : 1;
          return a.sort_order - b.sort_order;
        })
        .slice(0, 3),
    [data.team_members]
  );

  const openRoles = useMemo(() => {
    const blocks = data.studio_blocks
      .filter((b) => b.section === 'execution_track' && b.is_active !== false)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((b, idx) => ({
        titleEn: plainText(b.title_en, FALLBACK_ROLES[idx]?.titleEn ?? 'Founding partner'),
        titleBn: plainText(b.title_bn, FALLBACK_ROLES[idx]?.titleBn ?? 'Founding partner'),
        bodyEn: plainText(b.body_en, FALLBACK_ROLES[idx]?.bodyEn ?? ''),
        bodyBn: plainText(b.body_bn, FALLBACK_ROLES[idx]?.bodyBn ?? ''),
      }));
    return blocks.length > 0 ? blocks : FALLBACK_ROLES;
  }, [data.studio_blocks]);

  if (loading) {
    return <GlassSkeleton variant="home" />;
  }

  const badge = t(
    plainText(settings.status_badge_en, 'Day 0 · Founding team forming'),
    plainText(settings.status_badge_bn, 'Day 0 · Founding team তৈরি হচ্ছে')
  );
  const heroHeadline = t(
    plainText(settings.hero_headline_en, HERO_HEADLINE_EN),
    plainText(settings.hero_headline_bn, HERO_HEADLINE_BN)
  );
  const heroSub = t(
    plainText(settings.hero_subheadline_en, HERO_SUB_EN),
    plainText(settings.hero_subheadline_bn, HERO_SUB_BN)
  );
  const founderQuote = t(
    plainText(
      settings.founder_quote_en,
      'I would rather build the right team and listen to real people first than launch a product nobody asked for.'
    ),
    plainText(
      settings.founder_quote_bn,
      'কেউ চায়নি এমন product launch করার চেয়ে আমি আগে সঠিক team বানাতে আর আসল মানুষের কথা শুনতে চাই।'
    )
  );


  const heroVideoId = heroVideoEnabled(settings.hero_video_enabled)
    ? parseYouTubeId(settings.hero_video_url)
    : null;
  const heroVideoTitle = t(
    settings.hero_video_title_en?.trim() || settings.hero_video_title_bn?.trim() || '',
    settings.hero_video_title_bn?.trim() || settings.hero_video_title_en?.trim() || ''
  ).trim();
  const heroVideoCaption = t(
    settings.hero_video_caption_en?.trim() || 'FBVS at Day 0',
    settings.hero_video_caption_bn?.trim() ||
      settings.hero_video_caption_en?.trim() ||
      'Day 0-তে FBVS'
  ).trim();
  const heroRatio = heroVideoRatio(settings.hero_video_ratio);

  const renderHeroHeadline = () => {
    if (heroHeadline === HERO_HEADLINE_EN) {
      return (
        <>
          We&rsquo;re building the team before the{' '}
          <em className="italic-accent font-normal text-[#C6FF00] italic">product.</em>
        </>
      );
    }
    if (heroHeadline === HERO_HEADLINE_BN) {
      return (
        <>
          Product-এর আগে আমরা{' '}
          <em className="italic-accent font-normal text-[#C6FF00] italic">team</em> বানাচ্ছি।
        </>
      );
    }
    return heroHeadline;
  };

  const ventureText = (venture: Venture) => ({
    name: t(
      venture.name_en?.trim() || venture.name_bn?.trim() || '',
      venture.name_bn?.trim() || venture.name_en?.trim() || ''
    ),
    oneLiner: t(
      plainText(
        venture.one_liner_en,
        'An idea we are exploring with people in the base. Not launched yet.'
      ),
      plainText(venture.one_liner_bn, 'Base-এর মানুষের সাথে খতিয়ে দেখা একটা idea। এখনো launch হয়নি।')
    ),
    description: t(
      plainText(
        venture.description_en,
        'This is an idea we are exploring and validating with people in the base. It has not launched. Join the base to hear when there is something real to test.'
      ),
      plainText(
        venture.description_bn,
        'এটা একটা idea, base-এর মানুষের সাথে খতিয়ে দেখা আর যাচাই করা হচ্ছে। এখনো launch হয়নি। সত্যি test করার মতো কিছু এলে base-এর মানুষই আগে জানবে।'
      )
    ),
    category:
      venture.status === 'live' &&
      /validation|exploring|যাচাই|খতিয়ে/i.test(
        `${venture.category_en ?? ''} ${venture.category_bn ?? ''}`
      )
        ? t('Live product', 'Live product')
        : t(
            plainText(
              venture.category_en,
              venture.status === 'live' ? 'Live product' : 'Idea in validation'
            ),
            plainText(
              venture.category_bn,
              venture.status === 'live' ? 'Live product' : 'যাচাই চলছে এমন idea'
            )
          ),
    status: t(STATUS_LABELS[venture.status].en, STATUS_LABELS[venture.status].bn),
  });

  return (
    <div className="relative z-10">
      {/* Hero */}
      <section className="relative mx-auto max-w-6xl overflow-visible px-4 pt-28 pb-16 sm:px-6 sm:pt-36 lg:px-8">
        <div
          aria-hidden="true"
          className="hero-spotlight pointer-events-none absolute -top-12 -left-24 h-[520px] w-[760px] max-w-[100vw]"
        />

        <div className="relative grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-4 shrink-0 bg-[#C6FF00]" />
                <span className="font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase">
                  {badge}
                </span>
              </div>

              <h1 className="mt-6 font-display text-[clamp(2.4rem,4.7vw,4.15rem)] leading-[1.12] font-semibold tracking-tight text-[#F5F5F7]">
                {renderHeroHeadline()}
              </h1>

              <p
                className={`mt-5 max-w-xl text-base text-zinc-300 sm:text-[17px] ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
                }`}
              >
                {heroSub}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#join"
                onClick={(e) => { e.preventDefault(); goToDoor('base'); }}
                className="btn-lime-sheen group inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#F5F5F3] px-6 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                <span>{t('Join the base', 'Base-এ যোগ দিন')}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>

              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="btn-liquid-glass inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
              >
                <span>{t('How it works', 'কীভাবে কাজ করে')}</span>
                <ArrowRight className="h-4 w-4 text-zinc-400" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>

          <Reveal delay={0.08} className="flex items-center lg:col-span-6">
            {heroVideoId ? (
              <HeroVideo key={heroVideoId} videoId={heroVideoId} ratio={heroRatio} title={heroVideoTitle} caption={heroVideoCaption} t={t} />
            ) : (
              <div className="obsidian-glass obsidian-glass-rim flex h-full w-full flex-col rounded-2xl p-6 sm:p-7">
                <p className="font-mono text-xs text-[#C6FF00]">
                  {t('Where we are', 'আমরা এখন যেখানে আছি')}
                </p>
                <p className="mt-3 font-display text-5xl font-semibold tracking-tight text-[#F5F5F7] sm:text-6xl">
                  Day <span className="text-[#C6FF00]">0</span>
                </p>
                <p
                  className={`mt-3 max-w-md text-sm text-zinc-400 ${
                    lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                  }`}
                >
                  {t(
                    'Nothing has launched yet, and we say so plainly. The founding team and the open base come first — three doors are open right now, and each form is short and right on this page.',
                    'এখনো কিছু launch হয়নি, সেটা আমরা পরিষ্কার করেই বলি। আগে founding team আর সবার জন্য খোলা base — এখন তিনটা দরজাই খোলা, প্রতিটা form ছোট আর এই page-এই আছে।'
                  )}
                </p>
                <div className="mt-auto grid grid-cols-1 gap-2.5 pt-7">
                  {HERO_DOORS.map((door) => (
                    <button
                      key={door.kind}
                      type="button"
                      onClick={() => goToDoor(door.kind)}
                      className="btn-liquid-glass group flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left hover:border-[#C6FF00]/45"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#F5F5F7]">
                          {t(door.labelEn, door.labelBn)}
                        </span>
                        <span className="block truncate text-xs text-zinc-400">
                          {t(door.subEn, door.subBn)}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#C6FF00]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Reveal>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((fact, idx) => (
            <Reveal key={fact.labelEn} delay={idx * 0.06}>
              <div className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-5">
                <p className="font-mono text-[11px] tracking-wide text-zinc-400 uppercase">
                  {t(fact.labelEn, fact.labelBn)}
                </p>
                <p className="mt-2 font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                  {t(fact.valueEn, fact.valueBn)}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* What FBVS is */}
      <section
        id="thesis"
        className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
      >
        <Reveal>
          <p className="font-mono text-xs text-[#C6FF00]">{t('What FBVS is', 'FBVS আসলে কী')}</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
            {lang === 'bn' ? (
              <>
                Client-এর কাজে খরচ চলবে।{' '}
                <em className="italic-accent font-normal text-[#C6FF00] italic">Base</em> ঠিক করে
                product।
              </>
            ) : (
              <>
                Client work will pay the bills. The{' '}
                <em className="italic-accent font-normal text-[#C6FF00] italic">base</em> decides
                the product.
              </>
            )}
          </h2>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {THESIS_CARDS.map((card, idx) => (
            <Reveal key={card.kickerEn} delay={idx * 0.07}>
              <article className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-6">
                <p className="font-mono text-xs text-[#C6FF00]">{t(card.kickerEn, card.kickerBn)}</p>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                  {t(card.titleEn, card.titleBn)}
                </h3>
                <p
                  className={`mt-2 text-sm text-zinc-400 ${
                    lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                  }`}
                >
                  {t(card.bodyEn, card.bodyBn)}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
      >
        <span id="engine" aria-hidden="true" className="anchor-offset block" />
        <Reveal>
          <p className="font-mono text-xs text-[#C6FF00]">{t('How it works', 'কীভাবে কাজ করে')}</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
            {t(
              'Team first, then the base, then the product',
              'আগে team, তারপর base, তারপর product'
            )}
          </h2>
          <p
            className={`mt-4 max-w-2xl text-sm text-zinc-400 sm:text-base ${
              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
            }`}
          >
            {t(
              'Client work will run alongside all of this — it is the revenue that will keep FBVS alive while the team and the base are built.',
              'এর পাশাপাশি client-এর কাজ চলবে — সেই revenue দিয়েই team আর base গড়ার সময়টা FBVS চলবে।'
            )}
          </p>
        </Reveal>

        <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, idx) => (
            <Reveal key={step.titleEn} delay={idx * 0.05}>
              <li className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-6">
                <p className="font-mono text-xs text-zinc-400 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-[#F5F5F7]">
                  {t(step.titleEn, step.titleBn)}
                </h3>
                <p
                  className={`mt-2 text-sm text-zinc-400 ${
                    lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                  }`}
                >
                  {t(step.bodyEn, step.bodyBn)}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Ideas being explored */}
      <section
        id="ventures"
        className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
      >
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#C6FF00]">
                {t('Ideas we are exploring', 'যেসব idea খতিয়ে দেখছি')}
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
                {anyLiveVenture
                  ? t('Ideas, and what is live', 'Idea, আর যা live আছে')
                  : t('Nothing has launched yet', 'এখনো কিছু launch হয়নি')}
              </h2>
              <p
                className={`mt-4 text-sm text-zinc-400 sm:text-base ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
                }`}
              >
                {anyLiveVenture
                  ? t(
                      'Each one is labelled honestly: exploring, in validation, or live. The base tests first and hears about launches before anyone else.',
                      'প্রতিটাই সোজাসাপটা লেখা আছে: খতিয়ে দেখা হচ্ছে, যাচাই চলছে, অথবা live। Base-ই আগে test করে, launch-এর খবরও সবার আগে পায়।'
                    )
                  : t(
                      'These are ideas being explored or validated with people in the base — not launched products. If one survives testing, the base hears about it first.',
                      'এগুলো base-এর মানুষের সাথে খতিয়ে দেখা বা যাচাই করা idea — launch হওয়া product না। কোনোটা test-এ টিকে গেলে base-এর মানুষই আগে জানবে।'
                    )}
              </p>
            </div>

            {sortedVentures.length > 2 && statusCounts.size > 1 && (
              <div
                role="group"
                aria-label={t('Filter ideas by stage', 'পর্যায় অনুযায়ী idea বাছুন')}
                className="btn-liquid-glass inline-flex max-w-full flex-wrap items-center gap-1 rounded-3xl p-1 sm:rounded-full"
              >
                <button
                  type="button"
                  onClick={() => setVentureFilter('all')}
                  aria-pressed={ventureFilter === 'all'}
                  className={`inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    ventureFilter === 'all'
                      ? 'bg-[#C6FF00] text-[#050505]'
                      : 'text-zinc-300 hover:text-[#F5F5F7]'
                  }`}
                >
                  {t(`All (${sortedVentures.length})`, `সব (${sortedVentures.length})`)}
                </button>
                {(Object.keys(STATUS_LABELS) as VentureStatus[])
                  .filter((status) => (statusCounts.get(status) ?? 0) > 0)
                  .map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setVentureFilter(status)}
                      aria-pressed={ventureFilter === status}
                      className={`inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        ventureFilter === status
                          ? 'bg-[#C6FF00] text-[#050505]'
                          : 'text-zinc-300 hover:text-[#F5F5F7]'
                      }`}
                    >
                      {t(
                        `${STATUS_LABELS[status].en} (${statusCounts.get(status)})`,
                        `${STATUS_LABELS[status].bn} (${statusCounts.get(status)})`
                      )}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </Reveal>

        {filteredVentures.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredVentures.map((venture, idx) => {
              const text = ventureText(venture);
              return (
                <Reveal key={venture.id} delay={idx * 0.07}>
                  <article
                    className="obsidian-glass obsidian-glass-rim flex h-full flex-col overflow-hidden rounded-2xl"
                    style={{ backgroundImage: CARD_GRADIENTS[idx % CARD_GRADIENTS.length] }}
                  >
                    <div className="flex flex-1 flex-col p-6 sm:p-7">
                      <div className="flex items-start justify-between gap-4">
                        <span
                          aria-hidden="true"
                          className="font-display text-5xl font-semibold tracking-tight text-white/[0.14]"
                        >
                          {text.name.slice(0, 1)}
                        </span>
                        <span className="inline-flex shrink-0 items-center rounded-full border border-[#C6FF00]/35 bg-[#C6FF00]/[0.07] px-3 py-1 font-mono text-[11px] font-medium text-[#C6FF00]">
                          {text.status}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]">
                        {text.name}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-zinc-400">{text.category}</p>
                      <p
                        className={`mt-3 flex-1 text-sm text-zinc-400 ${
                          lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                        }`}
                      >
                        {text.oneLiner}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedVenture(venture)}
                        aria-haspopup="dialog"
                        className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full px-2 text-sm font-medium text-[#C6FF00] hover:underline"
                      >
                        <span>{t('Read more', 'আরও জানুন')}</span>
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        ) : (
          <Reveal delay={0.06}>
            <div className="obsidian-glass obsidian-glass-rim mt-10 rounded-2xl p-6 sm:p-7">
              <p
                className={`text-sm text-zinc-400 ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                }`}
              >
                {sortedVentures.length === 0
                  ? t(
                      'No ideas are listed yet. The team and the base come first — join the base and your problem could be where the first idea comes from.',
                      'এখনো কোনো idea তালিকায় নেই। আগে team আর base — base-এ যোগ দিন, আপনার সমস্যা থেকেই হয়তো প্রথম idea আসবে।'
                    )
                  : t(
                      'Nothing at this stage right now. Try another stage, or join the base to hear first when something is ready to test.',
                      'এই পর্যায়ে এখন কিছু নেই। অন্য পর্যায় দেখুন, অথবা base-এ যোগ দিন — test করার মতো কিছু এলে সবার আগে জানবেন।'
                    )}
              </p>
              <a
                href="#join"
                onClick={(e) => { e.preventDefault(); goToDoor('base'); }}
                className="btn-liquid-glass mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
              >
                <span>{t('Join the base', 'Base-এ যোগ দিন')}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        )}
      </section>

      {/* Founding team + open roles */}
      <section
        id="team"
        className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
      >
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#C6FF00]">
                {t('Founding team forming', 'Founding team তৈরি হচ্ছে')}
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
                {t('The team comes before the product', 'Product-এর আগে team')}
              </h2>
              <p
                className={`mt-4 text-sm text-zinc-400 sm:text-base ${
                  lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
                }`}
              >
                {t(OPEN_ROLES_STATEMENT_EN, OPEN_ROLES_STATEMENT_BN)}
              </p>
            </div>
            <Link
              to="/team"
              className="btn-liquid-glass inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
            >
              <span>{t('See the team page', 'Team page দেখুন')}</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            {teamPreview.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {teamPreview.map((member, idx) => (
                  <Reveal key={member.id} delay={idx * 0.07}>
                    <PortraitMemberCard member={member} tierOverride={1} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <Reveal>
                <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-6">
                  <p className="text-sm leading-6 text-zinc-400">
                    {t(
                      'Abdullah Al Hadi is building the founding team now. Confirmed members will be listed here with their real roles — nobody is added before they actually join.',
                      'Abdullah Al Hadi এখন founding team তৈরি করছেন। যারা সত্যি যোগ দেবে, তাদেরই আসল role সহ এখানে দেখানো হবে — আগে থেকে কাউকে যোগ করা হয় না।'
                    )}
                  </p>
                </div>
              </Reveal>
            )}

            <Reveal delay={0.08}>
              <blockquote className="mt-6 border-l-2 border-[#C6FF00] pl-5">
                <p className="font-editorial text-lg leading-relaxed font-medium text-[#F5F5F7]">
                  &ldquo;{founderQuote}&rdquo;
                </p>
                <cite className="mt-2 block font-mono text-xs text-zinc-400 not-italic">
                  Abdullah Al Hadi · {t('Founder, FBVS', 'প্রতিষ্ঠাতা, FBVS')}
                </cite>
              </blockquote>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal>
              <h3 className="font-display text-xl font-semibold tracking-tight text-[#F5F5F7]">
                {t('Open founding partner roles', 'খোলা founding partner role')}
              </h3>
            </Reveal>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {openRoles.map((role, idx) => (
                <Reveal key={`${role.titleEn}-${idx}`} delay={idx * 0.05}>
                  <article className="obsidian-glass obsidian-glass-rim h-full rounded-2xl p-5">
                    <p className="font-mono text-[11px] tracking-wide text-[#C6FF00] uppercase">
                      {t('Open role', 'Role খোলা আছে')}
                    </p>
                    <h4 className="mt-2 font-display text-base font-semibold text-[#F5F5F7]">
                      {t(role.titleEn, role.titleBn)}
                    </h4>
                    <p
                      className={`mt-1.5 text-sm text-zinc-400 ${
                        lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                      }`}
                    >
                      {t(role.bodyEn, role.bodyBn)}
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.1}>
              <a
                href="#join"
                onClick={(e) => { e.preventDefault(); goToDoor('partner'); }}
                className="btn-lime-sheen group mt-6 inline-flex min-h-[48px] max-w-full items-center gap-2.5 rounded-full bg-[#F5F5F3] px-6 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#050505]" />
                <span>{t('Apply as founding partner', 'Founding partner হিসেবে apply করুন')}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Three doors */}
      <section
        id="join"
        className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-20 sm:px-6 lg:px-8"
      >
        <span id="apply-section" aria-hidden="true" className="anchor-offset block" />
        <span id="ecosystem" aria-hidden="true" className="anchor-offset block" />
        <Reveal>
          <p className="font-mono text-xs text-[#C6FF00]">{t('Join FBVS', 'FBVS-এ যোগ দিন')}</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
            {t('Three ways in', 'তিনভাবে যুক্ত হওয়া যায়')}
          </h2>
          <p
            className={`mt-4 max-w-2xl text-sm text-zinc-400 sm:text-base ${
              lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-7'
            }`}
          >
            {t(
              'Pick the door that fits you and fill the short form right here — no dead ends.',
              'যেটা আপনার জন্য ঠিক, সেই দরজাটা বেছে নিন আর এখানেই ছোট form-টা পূরণ করুন — কোনোটাই বন্ধ গলি না।'
            )}
          </p>
        </Reveal>
        <Reveal delay={0.06} className="mt-10">
          <JoinDoors settings={settings} initialDoor={doorParam ?? undefined} />
        </Reveal>
      </section>

      <StudioFAQ />

      {/* Venture detail modal, above the navbar */}
      <AnimatePresence>
        {selectedVenture && (
          <motion.div
            key="venture-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedVenture(null)}
            className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-[#050505]/85 p-4 backdrop-blur-sm sm:items-center sm:backdrop-blur-lg"
          >
            <motion.div
              key="venture-panel"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="venture-modal-title"
              className="obsidian-glass obsidian-glass-rim my-auto w-full max-w-lg rounded-2xl p-6 sm:p-7"
            >
              {(() => {
                const text = ventureText(selectedVenture);
                return (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center rounded-full border border-[#C6FF00]/35 bg-[#C6FF00]/[0.07] px-3 py-1 font-mono text-[11px] font-medium text-[#C6FF00]">
                          {text.status}
                        </span>
                        <h2
                          id="venture-modal-title"
                          className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7]"
                        >
                          {text.name}
                        </h2>
                        <p className="mt-1 font-mono text-xs text-zinc-400">{text.category}</p>
                      </div>
                      <button
                        ref={modalCloseRef}
                        type="button"
                        onClick={() => setSelectedVenture(null)}
                        aria-label={t('Close', 'বন্ধ করুন')}
                        className="glass-icon-box shrink-0"
                        style={{ width: 44, height: 44 }}
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                    <p
                      className={`mt-4 text-sm text-zinc-300 ${
                        lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                      }`}
                    >
                      {text.oneLiner}
                    </p>
                    <p
                      className={`mt-3 text-sm text-zinc-400 ${
                        lang === 'bn' ? 'font-bangla leading-relaxed' : 'leading-6'
                      }`}
                    >
                      {text.description}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3 border-t border-white/[0.08] pt-5">
                      <a
                        href="#join"
                        onClick={(e) => { e.preventDefault(); setSelectedVenture(null); window.setTimeout(() => goToDoor('base'), 60); }}
                        className="btn-lime-sheen inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full bg-[#F5F5F3] px-5 py-2.5 text-sm font-semibold text-[#050505] hover:bg-[#C6FF00]"
                      >
                        <span>{t('Join the base to test it first', 'আগে test করতে base-এ যোগ দিন')}</span>
                        <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setSelectedVenture(null)}
                        className="btn-liquid-glass inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-medium text-[#F5F5F7] hover:text-[#C6FF00]"
                      >
                        {t('Close', 'বন্ধ করুন')}
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
