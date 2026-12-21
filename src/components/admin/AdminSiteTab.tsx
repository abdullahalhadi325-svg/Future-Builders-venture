import React, { useEffect, useRef, useState } from 'react';
import { ImageUp, Save } from 'lucide-react';
import { compressAndUploadAvatar } from '../../utils/imageUpload';
import type { SiteSettings } from '../../types/studio';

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
  | 'facebook_url' | 'instagram_url' | 'github_url' | 'x_url';

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

export function AdminSiteTab({ settings, onSave, onNotify }: AdminSiteTabProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroUploadMsg, setHeroUploadMsg] = useState<string | null>(null);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const set = (key: TextKey, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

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
      const res = await compressAndUploadAvatar(file, 'studio-hero', 'fbvs');
      setForm((prev) => ({ ...prev, hero_image_url: res.publicUrl }));
      setHeroUploadMsg(`${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB WebP)`);
      onNotify('Hero image uploaded — press Save Site Settings to publish it.');
    } catch (error) {
      onNotify(`Image upload failed: ${errorMessage(error)}`, 'error');
    } finally {
      setUploadingHero(false);
      if (heroFileRef.current) heroFileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formUrls: [string, string][] = [
      ['Apps Script form endpoint', form.apps_script_form_endpoint ?? ''],
      ['Base form URL', form.base_form_url ?? ''],
      ['Client work form URL', form.client_form_url ?? ''],
      ['Founding partner form URL', form.partner_form_url ?? ''],
    ];
    for (const [label, value] of formUrls) {
      const trimmed = value.trim();
      if (trimmed && !/^https:\/\//i.test(trimmed)) {
        onNotify(`${label} must be a full https:// link, or left empty.`, 'error');
        return;
      }
    }
    if (form.contact_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) {
      onNotify('Contact email does not look like a valid email address.', 'error');
      return;
    }

    // Send only fields the site actually renders (plus the three Google
    // Form URLs). Dead/placeholder settings — community channels, hero
    // card captions, CTA routing types, footer pilot link — are not
    // round-tripped from here anymore.
    const payload: SiteSettings = {
      id: form.id,
      studio_name_en: form.studio_name_en.trim(),
      studio_name_bn: form.studio_name_bn.trim(),
      status_badge_en: (form.status_badge_en ?? '').trim(),
      status_badge_bn: (form.status_badge_bn ?? '').trim(),
      tagline_en: form.tagline_en.trim(),
      tagline_bn: form.tagline_bn.trim(),
      hero_headline_en: form.hero_headline_en.trim(),
      hero_headline_bn: form.hero_headline_bn.trim(),
      hero_subheadline_en: form.hero_subheadline_en.trim(),
      hero_subheadline_bn: form.hero_subheadline_bn.trim(),
      cta_label_en: form.cta_label_en.trim(),
      cta_label_bn: form.cta_label_bn.trim(),
      cta_href: form.cta_href,
      secondary_cta_label_en: form.secondary_cta_label_en.trim(),
      secondary_cta_label_bn: form.secondary_cta_label_bn.trim(),
      secondary_cta_href: form.secondary_cta_href,
      hero_image_url: form.hero_image_url.trim(),
      contact_email: form.contact_email.trim(),
      location_en: form.location_en.trim(),
      location_bn: form.location_bn.trim(),
      founder_quote_en: form.founder_quote_en.trim(),
      founder_quote_bn: form.founder_quote_bn.trim(),
      facebook_url: (form.facebook_url ?? '').trim(),
      instagram_url: (form.instagram_url ?? '').trim(),
      github_url: form.github_url.trim(),
      x_url: form.x_url.trim(),
      linkedin_url: form.linkedin_url,
      apps_script_form_endpoint: (form.apps_script_form_endpoint ?? '').trim(),
      base_form_url: (form.base_form_url ?? '').trim(),
      client_form_url: (form.client_form_url ?? '').trim(),
      partner_form_url: (form.partner_form_url ?? '').trim(),
      // Legacy single-form field: kept as-is (no input) because
      // src/lib/forms.ts still uses it as the partner-form fallback
      // until partner_form_url is filled in.
      external_form_url: form.external_form_url ?? '',
    };

    setSaving(true);
    try {
      await onSave(payload);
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
            Synced to <code className="font-mono text-zinc-300">site_settings</code> across EN & BN.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#C6FF00] px-5 py-2 text-xs font-semibold text-[#050505] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{saving ? 'Saving...' : 'Save Site Settings'}</span>
        </button>
      </div>

      {/* Identity */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">01. Identity</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('Studio Name (EN)', 'studio_name_en')}
          {field('Studio Name (BN)', 'studio_name_bn', { bn: true })}
          {field('Tagline (EN)', 'tagline_en')}
          {field('Tagline (BN)', 'tagline_bn', { bn: true })}
          {field('Status Badge (EN)', 'status_badge_en', {
            placeholder: 'Day-0 — building the founding team',
          })}
          {field('Status Badge (BN)', 'status_badge_bn', { bn: true })}
          {field('Contact Email', 'contact_email', {
            type: 'email',
            placeholder: 'fbventure.contact@gmail.com',
            help: 'Official public email shown on the site.',
          })}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('Location (EN)', 'location_en', { placeholder: 'Bangladesh' })}
            {field('Location (BN)', 'location_bn', { bn: true, placeholder: 'বাংলাদেশ' })}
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
          {field('Primary CTA Label (EN)', 'cta_label_en')}
          {field('Primary CTA Label (BN)', 'cta_label_bn', { bn: true })}
          {field('Secondary CTA Label (EN)', 'secondary_cta_label_en')}
          {field('Secondary CTA Label (BN)', 'secondary_cta_label_bn', { bn: true })}
        </div>

        <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              {form.hero_image_url ? (
                <img
                  src={form.hero_image_url}
                  alt="Hero image preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-600">
                  No Image
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200">Hero Image</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Upload from gallery (auto WebP) or paste an image URL below. Use a real photo —
                no stock office shots.
              </p>
              {heroUploadMsg && (
                <p className="mt-1 font-mono text-[11px] text-[#C6FF00]">{heroUploadMsg}</p>
              )}
              <div className="mt-2">
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/*"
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
                  <span>{uploadingHero ? 'Uploading...' : 'Upload Hero Image'}</span>
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4">
            {field('Hero Image URL', 'hero_image_url', { mono: true, placeholder: 'https://…' })}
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

      {/* Socials */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">04. Official Socials</h3>
        <p className="mt-2 text-xs text-zinc-400">
          Only channels that actually exist. Blank links are hidden on the site.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field('Facebook URL', 'facebook_url', { type: 'url', placeholder: 'https://facebook.com/…' })}
          {field('Instagram URL', 'instagram_url', {
            type: 'url',
            placeholder: 'https://instagram.com/futurebuildersvs',
          })}
          {field('GitHub URL', 'github_url', { type: 'url', placeholder: 'https://github.com/…' })}
          {field('X URL', 'x_url', { type: 'url', placeholder: 'https://x.com/…' })}
        </div>
      </section>
    </form>
  );
}
