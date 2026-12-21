import React, { useEffect, useRef, useState } from 'react';
import { ImageUp, Save } from 'lucide-react';
import { compressAndUploadAvatar } from '../../utils/imageUpload';
import type { SiteSettings } from '../../types/studio';
import { useStudioData } from '../../context/StudioDataContext';

/** Fields saved to CMS but not rendered anywhere on the public site yet. */
const NOT_SHOWN = ' (site-এ দেখায় না)';
const APPS_SCRIPT_EXEC_RE = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/;

/** DB fields can come back null despite the TS types — never .trim() raw. */
function trim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** CMS boolean may arrive as boolean/'true'/1/null. Video shows
 * unless explicitly disabled (false/'false'/0). */
function videoEnabled(value: unknown): boolean {
  return !(value === false || value === 0 || value === '0' ||
    (typeof value === 'string' && value.trim().toLowerCase() === 'false'));
}

interface AdminSiteTabProps {
  settings: SiteSettings;
  onSave: (next: SiteSettings) => Promise<void>;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const inputCls =
  'mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

type TextKey =
  | 'studio_name_en' | 'studio_name_bn' | 'tagline_en' | 'tagline_bn'
  | 'status_badge_en' | 'status_badge_bn' | 'contact_email'
  | 'location_en' | 'location_bn' | 'founder_quote_en' | 'founder_quote_bn'
  | 'hero_headline_en' | 'hero_headline_bn'
  | 'hero_subheadline_en' | 'hero_subheadline_bn'
  | 'cta_label_en' | 'cta_label_bn'
  | 'secondary_cta_label_en' | 'secondary_cta_label_bn'
  | 'hero_image_url'
  | 'apps_script_form_endpoint'
  | 'base_form_url' | 'client_form_url' | 'partner_form_url'
  | 'facebook_url' | 'instagram_url' | 'github_url'
  | 'hero_video_url' | 'hero_video_title_bn' | 'hero_video_title_en'
  | 'hero_video_caption_bn' | 'hero_video_caption_en'
  | 'ai_chat_greeting_bn' | 'ai_chat_greeting_en';

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Same shapes the homepage accepts: watch/shorts/live/embed/youtu.be
 * links (protocol optional) or a bare 11-char video ID. */
function isYouTubeVideoUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return true;
  let url: URL;
  try {
    url = new URL(value.startsWith('//') ? `https:${value}` : value);
  } catch {
    try {
      url = new URL(`https://${value}`);
    } catch {
      return false;
    }
  }
  const host = url.hostname.toLowerCase();
  const isYouTube =
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host.endsWith('.youtube.com') ||
    host === 'youtube-nocookie.com' ||
    host.endsWith('.youtube-nocookie.com');
  if (!isYouTube) return false;
  let candidate: string | null = url.searchParams.get('v');
  if (!candidate) {
    const parts = url.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be') candidate = parts[0] ?? null;
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) candidate = parts[1] ?? null;
  }
  return Boolean(candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate));
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

export function AdminSiteTab({ settings, onSave, onNotify }: AdminSiteTabProps) {
  const { blockedTables, retryLoad, loading, sourceMode } = useStudioData();
  const siteSaveBlocked = blockedTables.includes('site_settings');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroUploadMsg, setHeroUploadMsg] = useState<string | null>(null);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  const markDirty = () => {
    dirtyRef.current = true;
    setDirty(true);
  };

  // Sync from CMS only when there are no in-progress edits (first load,
  // after a save, after a retry). A background refresh must never wipe
  // what the admin is typing; explicit Reset below discards edits.
  useEffect(() => {
    if (!dirtyRef.current) setForm(settings);
  }, [settings]);

  const set = (key: TextKey, value: string) => {
    markDirty();
    setForm((prev) => ({
      ...prev,
      [key]: value,
      // Pasting a video link turns the video on (admin can still
      // untick enable afterwards) — link added but video hidden was
      // the reported bug.
      ...(key === 'hero_video_url' && value.trim()
        ? { hero_video_enabled: true }
        : {}),
    }));
  };

  const resetEdits = () => {
    dirtyRef.current = false;
    setDirty(false);
    setForm(settings);
  };

  const field = (
    label: string,
    key: TextKey,
    opts: {
      bn?: boolean;
      mono?: boolean;
      type?: string;
      placeholder?: string;
      help?: string;
      textarea?: number;
    } = {}
  ) => (
    <div>
      <label className="block text-xs text-zinc-400">{label}</label>
      {opts.textarea ? (
        <textarea
          rows={opts.textarea}
          value={String(form[key] ?? '')}
          onChange={(e) => set(key, e.target.value)}
          placeholder={opts.placeholder}
          className={`${inputCls}${opts.bn ? ' font-bangla' : ''}`}
        />
      ) : (
        <input
          type={opts.type ?? 'text'}
          value={String(form[key] ?? '')}
          onChange={(e) => set(key, e.target.value)}
          placeholder={opts.placeholder}
          className={`${inputCls}${opts.bn ? ' font-bangla' : ''}${opts.mono ? ' font-mono' : ''}`}
        />
      )}
      {opts.help && <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">{opts.help}</p>}
    </div>
  );

  const handleHeroPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setHeroUploadMsg(null);
    try {
      const res = await compressAndUploadAvatar(file, 'studio-hero', 'fbvs', { maxDimension: 1600 });
      markDirty();
      setForm((prev) => ({ ...prev, hero_image_url: res.publicUrl }));
      setHeroUploadMsg(`${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB WebP)`);
      onNotify('Founder page photo uploaded — press Save Site Settings to apply it.');
    } catch (error) {
      onNotify(`Image upload failed: ${errorMessage(error)}`, 'error');
    } finally {
      setUploadingHero(false);
      if (heroFileRef.current) heroFileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const appsScriptEndpoint = trim(form.apps_script_form_endpoint);
    if (appsScriptEndpoint && !APPS_SCRIPT_EXEC_RE.test(appsScriptEndpoint)) {
      onNotify(
        'Apps Script form endpoint must look like https://script.google.com/macros/s/…/exec (the deployed Web App URL), or be left empty. Nothing was saved.',
        'error'
      );
      return;
    }
    const formUrls: [string, unknown][] = [
      ['Base form URL', form.base_form_url],
      ['Client work form URL', form.client_form_url],
      ['Founding partner form URL', form.partner_form_url],
    ];
    for (const [label, value] of formUrls) {
      const trimmed = trim(value);
      if (trimmed && !/^https:\/\//i.test(trimmed)) {
        onNotify(`${label} must be a full https:// link, or left empty.`, 'error');
        return;
      }
    }
    if (trim(form.contact_email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim(form.contact_email))) {
      onNotify('Contact email does not look like a valid email address.', 'error');
      return;
    }
    const socialUrls: [string, unknown][] = [
      ['Facebook URL', form.facebook_url],
      ['Instagram URL', form.instagram_url],
      ['GitHub URL', form.github_url],
    ];
    for (const [label, value] of socialUrls) {
      const trimmed = trim(value);
      if (trimmed && !isHttpsUrl(trimmed)) {
        onNotify(`${label} must be a full https:// link, or left empty. Nothing was saved.`, 'error');
        return;
      }
    }
    const heroImageUrl = trim(form.hero_image_url);
    if (heroImageUrl && !isHttpsUrl(heroImageUrl) && !heroImageUrl.startsWith('/')) {
      onNotify('Founder page photo URL must be an https:// link or a site file like /abdullah-al-hadi.jpg. Nothing was saved.', 'error');
      return;
    }
    if (!isYouTubeVideoUrl(trim(form.hero_video_url))) {
      onNotify(
        'Hero video link is not a recognizable YouTube URL (watch, Shorts, live, embed or youtu.be), so the video would not show. Fix the link or clear it — nothing was saved.',
        'error'
      );
      return;
    }

    // Send the fields this form edits; updateSiteSettings merges this
    // payload over the existing settings, so fields not edited here
    // (hero card captions, CTA routing types, community URLs…) keep
    // their current values instead of being dropped.
    const payload: SiteSettings = {
      id: form.id,
      studio_name_en: trim(form.studio_name_en),
      studio_name_bn: trim(form.studio_name_bn),
      status_badge_en: trim(form.status_badge_en),
      status_badge_bn: trim(form.status_badge_bn),
      tagline_en: trim(form.tagline_en),
      tagline_bn: trim(form.tagline_bn),
      hero_headline_en: trim(form.hero_headline_en),
      hero_headline_bn: trim(form.hero_headline_bn),
      hero_subheadline_en: trim(form.hero_subheadline_en),
      hero_subheadline_bn: trim(form.hero_subheadline_bn),
      cta_label_en: trim(form.cta_label_en),
      cta_label_bn: trim(form.cta_label_bn),
      cta_href: trim(form.cta_href),
      secondary_cta_label_en: trim(form.secondary_cta_label_en),
      secondary_cta_label_bn: trim(form.secondary_cta_label_bn),
      secondary_cta_href: trim(form.secondary_cta_href),
      hero_image_url: trim(form.hero_image_url),
      contact_email: trim(form.contact_email),
      location_en: trim(form.location_en),
      location_bn: trim(form.location_bn),
      founder_quote_en: trim(form.founder_quote_en),
      founder_quote_bn: trim(form.founder_quote_bn),
      facebook_url: trim(form.facebook_url),
      instagram_url: trim(form.instagram_url),
      github_url: trim(form.github_url),
      // x_url intentionally not sent: X account unconfirmed, no admin
      // field. A legacy DB value is left untouched and never crashes.
      linkedin_url: trim(form.linkedin_url),
      apps_script_form_endpoint: appsScriptEndpoint,
      base_form_url: trim(form.base_form_url),
      client_form_url: trim(form.client_form_url),
      partner_form_url: trim(form.partner_form_url),
      // Legacy single-form field: kept as-is (no input) because
      // src/lib/forms.ts still uses it as the partner-form fallback
      // until partner_form_url is filled in.
      external_form_url: trim(form.external_form_url),
      hero_video_url: trim(form.hero_video_url),
      hero_video_ratio: ['16:9','9:16','1:1','4:5'].includes(String(form.hero_video_ratio)) ? String(form.hero_video_ratio) : '16:9',
      hero_video_enabled: videoEnabled(form.hero_video_enabled),
      hero_video_title_bn: trim(form.hero_video_title_bn),
      hero_video_title_en: trim(form.hero_video_title_en),
      hero_video_caption_bn: trim(form.hero_video_caption_bn),
      hero_video_caption_en: trim(form.hero_video_caption_en),
      ai_chat_enabled: form.ai_chat_enabled !== false,
      ai_chat_greeting_bn: trim(form.ai_chat_greeting_bn),
      ai_chat_greeting_en: trim(form.ai_chat_greeting_en),
    };

    setSaving(true);
    try {
      await onSave(payload);
      dirtyRef.current = false;
      setDirty(false);
      onNotify('Site settings & links saved.');
    } catch (error) {
      onNotify(`Save failed: ${errorMessage(error)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const formHelp =
    'Paste the Google Form link. Responses go to your Google account email; leave empty to fall back to email (fbventure.contact@gmail.com).';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Sticky Save */}
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Site & Links</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            {sourceMode === 'supabase' ? (
              <>Synced to <code className="font-mono text-zinc-300">site_settings</code> across EN & BN.</>
            ) : (
              'Local only — saves stay in this browser and are not published.'
            )}
          </p>
        </div>
        {dirty && (
          <button
            type="button"
            onClick={resetEdits}
            className="inline-flex min-h-[40px] items-center rounded-full border border-white/[0.14] px-4 py-2 text-xs font-medium text-zinc-300 hover:text-[#F5F5F7]"
          >
            Unsaved edits — reset
          </button>
        )}
        <button
          type="submit"
          disabled={saving || siteSaveBlocked}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#C6FF00] px-5 py-2 text-xs font-semibold text-[#050505] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{saving ? 'Saving...' : 'Save Site Settings'}</span>
        </button>
      </div>

      {siteSaveBlocked && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-200">
          Live site settings did not load from Supabase, so saving is blocked — otherwise the
          built-in copy could overwrite live data. You can keep editing here; retry the load,
          then save.
          <button
            type="button"
            disabled={loading}
            onClick={() => void retryLoad()}
            className="ml-3 inline-flex min-h-[32px] items-center rounded-full border border-amber-300/40 px-3 py-1 font-medium text-amber-100 disabled:opacity-60"
          >
            {loading ? 'Retrying...' : 'Retry load'}
          </button>
        </div>
      )}

      {/* Identity */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">01. Identity</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field(`Studio Name (EN)${NOT_SHOWN}`, 'studio_name_en')}
          {field(`Studio Name (BN)${NOT_SHOWN}`, 'studio_name_bn', { bn: true })}
          {field(`Tagline (EN)${NOT_SHOWN}`, 'tagline_en')}
          {field(`Tagline (BN)${NOT_SHOWN}`, 'tagline_bn', { bn: true })}
          {field('Status Badge (EN)', 'status_badge_en', {
            placeholder: 'Day-0 — building the founding team',
          })}
          {field('Status Badge (BN)', 'status_badge_bn', { bn: true })}
          {field('Contact Email', 'contact_email', {
            type: 'email',
            placeholder: 'fbventure.contact@gmail.com',
            help: 'Only the mailto fallback for the join/client/partner forms when no form link is set. The email displayed in the footer and on the Founder page is fixed in code (fbventure.contact@gmail.com) — changing this does not change what visitors see.',
          })}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field(`Location (EN)${NOT_SHOWN}`, 'location_en', { placeholder: 'Bangladesh' })}
            {field(`Location (BN)${NOT_SHOWN}`, 'location_bn', { bn: true, placeholder: 'বাংলাদেশ' })}
          </div>
          {field('Founder Quote (EN)', 'founder_quote_en', { textarea: 2 })}
          {field('Founder Quote (BN)', 'founder_quote_bn', { bn: true, textarea: 2 })}
        </div>
      </section>

      {/* Hero */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">02. Hero</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('Hero Headline (EN)', 'hero_headline_en')}
          {field('Hero Headline (BN)', 'hero_headline_bn', { bn: true })}
          {field('Hero Subheadline (EN)', 'hero_subheadline_en', { textarea: 3 })}
          {field('Hero Subheadline (BN)', 'hero_subheadline_bn', { bn: true, textarea: 3 })}
          {field(`Primary CTA Label (EN)${NOT_SHOWN}`, 'cta_label_en')}
          {field(`Primary CTA Label (BN)${NOT_SHOWN}`, 'cta_label_bn', { bn: true })}
          {field(`Secondary CTA Label (EN)${NOT_SHOWN}`, 'secondary_cta_label_en')}
          {field(`Secondary CTA Label (BN)${NOT_SHOWN}`, 'secondary_cta_label_bn', { bn: true })}
        </div>

        <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              {form.hero_image_url ? (
                <img
                  src={form.hero_image_url}
                  alt="Founder page photo preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-600">
                  No Image
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200">Founder Photo (everywhere)</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                One founder photo everywhere: homepage card, team page and founder page.
                Upload from gallery (auto WebP, up to 1600px) or paste
                an image URL below. Use a real photo — no stock office shots.
              </p>
              {heroUploadMsg && (
                <p className="mt-1 font-mono text-[11px] text-[#C6FF00]">{heroUploadMsg}</p>
              )}
              <div className="mt-2">
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                  onChange={handleHeroPhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingHero}
                  onClick={() => heroFileRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                >
                  <ImageUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{uploadingHero ? 'Uploading...' : 'Upload Founder Photo'}</span>
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4">
            {field('Founder Photo URL', 'hero_image_url', { mono: true, placeholder: 'https://… or /abdullah-al-hadi.jpg', help: 'Founder photo everywhere: homepage, team page and founder page. Empty = the built-in founder photo.' })}
          </div>
        </div>
      </section>

      {/* Google Forms */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">03. Forms</h3>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          The custom forms on this website post to one Google Apps Script endpoint. The three
          Google Form links below are a secondary fallback for the join / client-work /
          founding-partner buttons. Responses go to your Google account email; leave empty to
          fall back to email.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4">
          {field('Apps Script form endpoint (/exec URL)', 'apps_script_form_endpoint', {
            type: 'url',
            mono: true,
            placeholder: 'https://script.google.com/macros/s/…/exec',
            help: 'Custom website forms post here; responses land in your Google Sheet/email. Leave empty and the forms fall back to the Google Form links / email below.',
          })}
          {field('Base — join the FBVS base (Google Form URL)', 'base_form_url', {
            type: 'url',
            mono: true,
            placeholder: 'https://forms.gle/…',
            help: formHelp,
          })}
          {field('Client work — start a project (Google Form URL)', 'client_form_url', {
            type: 'url',
            mono: true,
            placeholder: 'https://forms.gle/…',
            help: formHelp,
          })}
          {field('Founding partner — apply to join the team (Google Form URL)', 'partner_form_url', {
            type: 'url',
            mono: true,
            placeholder: 'https://forms.gle/…',
            help: formHelp,
          })}
        </div>
      </section>


      {/* Hero video + AI chat */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">04. Hero Video (YouTube)</h3>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          FBVS সম্পর্কে video hero-তে autoplay হবে (sound ছাড়া, tap করলে sound)। Link না দিলে
          Day 0 card দেখাবে। Ratio: YouTube 16:9, Shorts/Reels 9:16, square 1:1, portrait 4:5।
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('Hero Video YouTube URL', 'hero_video_url', {
            type: 'url', mono: true,
            placeholder: 'https://youtube.com/watch?v=… বা /shorts/…',
            help: 'Watch, Shorts, youtu.be — যেকোনো YouTube link চলবে।',
          })}
          {!isYouTubeVideoUrl(trim(form.hero_video_url)) && (
            <p className="text-[11px] leading-relaxed text-amber-300 sm:col-span-2" role="alert">
              Warning: this is not a recognizable YouTube link, so no video will show on the
              homepage. Paste a watch / Shorts / youtu.be link, or clear the field.
            </p>
          )}
          <div>
            <label className="block text-xs text-zinc-400">Video Ratio</label>
            <select
              value={String(form.hero_video_ratio ?? '16:9')}
              onChange={(e) => { markDirty(); setForm((prev) => ({ ...prev, hero_video_ratio: e.target.value })); }}
              className={inputCls}
            >
              <option value="16:9">16:9 — YouTube</option>
              <option value="9:16">9:16 — Shorts / Reels</option>
              <option value="1:1">1:1 — Square</option>
              <option value="4:5">4:5 — Portrait</option>
            </select>
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={videoEnabled(form.hero_video_enabled)}
              onChange={(e) => { markDirty(); setForm((prev) => ({ ...prev, hero_video_enabled: e.target.checked })); }}
              className="h-5 w-5 accent-[#C6FF00]"
            />
            Hero video চালু রাখো (enable)
          </label>
          {field('Video-র উপরের লেখা (BN)', 'hero_video_title_bn', {
            bn: true, placeholder: 'খালি রাখলে দেখাবে না',
            help: 'Video-র উপরে দেখাবে, video-র উপরে overlay না।',
          })}
          {field('Video title above (EN)', 'hero_video_title_en', {
            placeholder: 'Empty = hidden',
          })}
          {field('Video-র নিচের লেখা (BN)', 'hero_video_caption_bn', {
            bn: true, placeholder: 'Day 0-তে FBVS',
            help: 'Video-র নিচে দেখাবে। খালি রাখলে লেখা দেখাবে না।',
          })}
          {field('Video caption below (EN)', 'hero_video_caption_en', {
            placeholder: 'FBVS at Day 0',
          })}
        </div>
      </section>

      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">05. AI Chat</h3>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          Website-এর FBVS AI chat। API key Vercel-এ থাকে, এখানে না। Greeting খালি রাখলে
          default greeting দেখাবে।
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-zinc-200">
            <input
              type="checkbox"
              checked={form.ai_chat_enabled !== false}
              onChange={(e) => { markDirty(); setForm((prev) => ({ ...prev, ai_chat_enabled: e.target.checked })); }}
              className="h-5 w-5 accent-[#C6FF00]"
            />
            AI chat চালু রাখো (enable)
          </label>
          <div />
          {field('Chat Greeting (BN)', 'ai_chat_greeting_bn', { bn: true, textarea: 2 })}
          {field('Chat Greeting (EN)', 'ai_chat_greeting_en', { textarea: 2 })}
        </div>
      </section>

      {/* Socials */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">06. Official Socials</h3>
        <p className="mt-2 text-xs text-zinc-400">
          The footer only ever links the verified FBVS handles. A CMS value is used only when
          it exactly matches the verified account (Facebook share link,
          instagram.com/futurebuildersvs, github.com/futurebuildersvs); any other handle is
          ignored and the verified link shows instead. Only channels that actually exist.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('Facebook URL (verified handle only)', 'facebook_url', { type: 'url', placeholder: 'https://www.facebook.com/share/1AQhZvKXAo/' })}
          {field('Instagram URL (verified handle only)', 'instagram_url', {
            type: 'url',
            placeholder: 'https://instagram.com/futurebuildersvs',
          })}
          {field('GitHub URL (verified handle only)', 'github_url', { type: 'url', placeholder: 'https://github.com/futurebuildersvs' })}
        </div>
      </section>
    </form>
  );
}
