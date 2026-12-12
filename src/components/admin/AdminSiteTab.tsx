import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { ImageUp } from 'lucide-react';
import { compressAndUploadAvatar } from '../../utils/imageUpload';
import type { SiteSettings } from '../../types/studio';

interface AdminSiteTabProps {
  settings: SiteSettings;
  onSave: (next: SiteSettings) => Promise<void>;
  onNotify: (message: string) => void;
}

const inputCls =
  'mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

export function AdminSiteTab({ settings, onSave, onNotify }: AdminSiteTabProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroUploadMsg, setHeroUploadMsg] = useState<string | null>(null);
  const heroFileRef = React.useRef<HTMLInputElement | null>(null);

  const handleHeroPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setHeroUploadMsg(null);
    try {
      const res = await compressAndUploadAvatar(file, "studio-hero-card", "headquarters");
      setForm((prev) => ({ ...prev, hero_image_url: res.publicUrl }));
      setHeroUploadMsg(`${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB WebP)`);
      onNotify("Hero card image updated.");
    } catch {
      onNotify("Image upload failed. Try a JPG or PNG.");
    } finally {
      setUploadingHero(false);
      if (heroFileRef.current) heroFileRef.current.value = "";
    }
  };

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onNotify('Site settings & links saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Sticky Save */}
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">
            Site Identity, CTAs & Integrations
          </h2>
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

      {/* Headlines & Status Badge */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">01. Headlines & Status Badge</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-zinc-400">Status Badge (EN)</label>
            <input
              type="text"
              value={form.status_badge_en ?? 'AI Venture Studio'}
              onChange={(e) => setForm({ ...form, status_badge_en: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Status Badge (BN)</label>
            <input
              type="text"
              value={form.status_badge_bn ?? 'এআই ভেঞ্চার স্টুডিও'}
              onChange={(e) => setForm({ ...form, status_badge_bn: e.target.value })}
              className={`${inputCls} font-bangla`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Headline (EN)</label>
            <input
              type="text"
              value={form.hero_headline_en}
              onChange={(e) => setForm({ ...form, hero_headline_en: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Headline (BN)</label>
            <input
              type="text"
              value={form.hero_headline_bn}
              onChange={(e) => setForm({ ...form, hero_headline_bn: e.target.value })}
              className={`${inputCls} font-bangla`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Subheadline (EN)</label>
            <textarea
              rows={3}
              value={form.hero_subheadline_en}
              onChange={(e) => setForm({ ...form, hero_subheadline_en: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Subheadline (BN)</label>
            <textarea
              rows={3}
              value={form.hero_subheadline_bn}
              onChange={(e) => setForm({ ...form, hero_subheadline_bn: e.target.value })}
              className={`${inputCls} font-bangla`}
            />
          </div>
        </div>
      </section>

      {/* CTA Labels, Types & Targets */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">02. Dynamic CTA Configuration</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs text-zinc-400">Primary CTA Label (EN)</label>
            <input
              type="text"
              value={form.cta_label_en}
              onChange={(e) => setForm({ ...form, cta_label_en: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Primary CTA Label (BN)</label>
            <input
              type="text"
              value={form.cta_label_bn}
              onChange={(e) => setForm({ ...form, cta_label_bn: e.target.value })}
              className={`${inputCls} font-bangla`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Primary CTA Type</label>
            <select
              value={form.cta_type ?? 'scroll'}
              onChange={(e) =>
                setForm({ ...form, cta_type: e.target.value as SiteSettings['cta_type'] })
              }
              className={inputCls}
            >
              <option value="scroll">Scroll Anchor</option>
              <option value="route">Internal Route</option>
              <option value="external">External URL</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Primary CTA Target</label>
            <input
              type="text"
              value={form.cta_href}
              onChange={(e) => setForm({ ...form, cta_href: e.target.value })}
              placeholder="/#apply-section"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400">Secondary CTA (EN)</label>
            <input
              type="text"
              value={form.secondary_cta_label_en}
              onChange={(e) => setForm({ ...form, secondary_cta_label_en: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Secondary CTA (BN)</label>
            <input
              type="text"
              value={form.secondary_cta_label_bn}
              onChange={(e) => setForm({ ...form, secondary_cta_label_bn: e.target.value })}
              className={`${inputCls} font-bangla`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Secondary CTA Type</label>
            <select
              value={form.secondary_cta_type ?? 'modal'}
              onChange={(e) =>
                setForm({
                  ...form,
                  secondary_cta_type: e.target.value as SiteSettings['secondary_cta_type'],
                })
              }
              className={inputCls}
            >
              <option value="modal">Ecosystem Modal</option>
              <option value="scroll">Scroll Anchor</option>
              <option value="external">External URL</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Secondary CTA Target</label>
            <input
              type="text"
              value={form.secondary_cta_href}
              onChange={(e) => setForm({ ...form, secondary_cta_href: e.target.value })}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
      </section>

      {/* Sprint Evaluation Toggle & Telegram Alerts */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">
          03. Sprint Form Routing & Telegram Bot Alerts
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#09090B] px-4 py-2.5 text-sm text-zinc-200">
            <span>Enable Internal 7-Day Sprint Form</span>
            <input
              type="checkbox"
              checked={form.enable_internal_form !== false}
              onChange={(e) => setForm({ ...form, enable_internal_form: e.target.checked })}
              className="h-4 w-4 accent-[#C6FF00]"
            />
          </label>
          <div>
            <label className="block text-xs text-zinc-400">External Form URL (fallback)</label>
            <input
              type="url"
              value={form.external_form_url ?? ''}
              onChange={(e) => setForm({ ...form, external_form_url: e.target.value })}
              placeholder="https://tally.so/r/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Telegram Bot Token</label>
            <input
              type="password"
              value={form.telegram_bot_token ?? ''}
              onChange={(e) => setForm({ ...form, telegram_bot_token: e.target.value })}
              placeholder="123456:ABC-DEF..."
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Telegram Chat ID</label>
            <input
              type="text"
              value={form.telegram_chat_id ?? ''}
              onChange={(e) => setForm({ ...form, telegram_chat_id: e.target.value })}
              placeholder="-1001234567890"
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
      </section>

      {/* Community Ecosystem URLs */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">
          04. Ecosystem Community Channels (Blank = Auto-Hide)
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-400">Facebook Group URL</label>
            <input
              type="url"
              value={form.facebook_group_url ?? ''}
              onChange={(e) => setForm({ ...form, facebook_group_url: e.target.value })}
              placeholder="https://facebook.com/groups/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">WhatsApp Community URL</label>
            <input
              type="url"
              value={form.whatsapp_community_url ?? ''}
              onChange={(e) => setForm({ ...form, whatsapp_community_url: e.target.value })}
              placeholder="https://chat.whatsapp.com/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Telegram Channel URL</label>
            <input
              type="url"
              value={form.telegram_channel_url ?? ''}
              onChange={(e) => setForm({ ...form, telegram_channel_url: e.target.value })}
              placeholder="https://t.me/..."
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Official Studio Social URLs & B2B Pilot Footer */}
      <section className="obsidian-glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-mono text-xs text-[#C6FF00]">
          05. Official Studio Socials & Footer B2B Pilot Link
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-400">Facebook Page URL</label>
            <input
              type="url"
              value={form.facebook_url ?? ''}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Instagram URL</label>
            <input
              type="url"
              value={form.instagram_url ?? ''}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">LinkedIn URL</label>
            <input
              type="url"
              value={form.linkedin_url}
              onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">X (Twitter) URL</label>
            <input
              type="url"
              value={form.x_url}
              onChange={(e) => setForm({ ...form, x_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">GitHub URL</label>
            <input
              type="url"
              value={form.github_url}
              onChange={(e) => setForm({ ...form, github_url: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">YouTube URL</label>
            <input
              type="url"
              value={form.youtube_url ?? ''}
              onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        
        <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-4">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              {form.hero_image_url ? (
                <img src={form.hero_image_url} alt="Hero card preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-600">No Image</div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200">Hero Card Photo & Captions (EN / BN)</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">Upload directly from gallery (auto WebP) or edit caption & alt text.</p>
              {heroUploadMsg && <p className="mt-1 font-mono text-[11px] text-[#C6FF00]">{heroUploadMsg}</p>}
              <div className="mt-2">
                <input ref={heroFileRef} type="file" accept="image/*" onChange={handleHeroPhotoUpload} className="hidden" />
                <button
                  type="button"
                  disabled={uploadingHero}
                  onClick={() => heroFileRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                >
                  <ImageUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{uploadingHero ? "Uploading..." : "Upload Hero Card Photo"}</span>
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">Card Caption (EN)</label>
              <input type="text" value={form.hero_card_caption_en ?? ""} onChange={(e) => setForm({ ...form, hero_card_caption_en: e.target.value })} placeholder="Founded by Abdullah Al Hadi" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Card Caption (BN)</label>
              <input type="text" value={form.hero_card_caption_bn ?? ""} onChange={(e) => setForm({ ...form, hero_card_caption_bn: e.target.value })} placeholder="প্রতিষ্ঠাতা: আব্দুল্লাহ আল হাদী" className={`${inputCls} font-bangla`} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Card Subtitle / Location (EN)</label>
              <input type="text" value={form.hero_card_sub_en ?? ""} onChange={(e) => setForm({ ...form, hero_card_sub_en: e.target.value })} placeholder="Cohort 01 — Active Lab · Sylhet" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Card Subtitle / Location (BN)</label>
              <input type="text" value={form.hero_card_sub_bn ?? ""} onChange={(e) => setForm({ ...form, hero_card_sub_bn: e.target.value })} placeholder="কোহর্ট ০১ — সক্রিয় ল্যাব · সিলেট" className={`${inputCls} font-bangla`} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Image SEO Alt Text (EN)</label>
              <input type="text" value={form.hero_image_alt_en ?? ""} onChange={(e) => setForm({ ...form, hero_image_alt_en: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Image SEO Alt Text (BN)</label>
              <input type="text" value={form.hero_image_alt_bn ?? ""} onChange={(e) => setForm({ ...form, hero_image_alt_bn: e.target.value })} className={`${inputCls} font-bangla`} />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-400">Footer B2B Pilot Label (EN)</label>
            <input
              type="text"
              value={form.footer_b2b_label_en ?? ''}
              onChange={(e) => setForm({ ...form, footer_b2b_label_en: e.target.value })}
              placeholder="Request a B2B AI Pilot"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Footer B2B Pilot Label (BN)</label>
            <input
              type="text"
              value={form.footer_b2b_label_bn ?? ''}
              onChange={(e) => setForm({ ...form, footer_b2b_label_bn: e.target.value })}
              placeholder="B2B এআই পাইলট অনুরোধ করুন"
              className={`${inputCls} font-bangla`}
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Footer B2B Pilot URL</label>
            <input
              type="url"
              value={form.footer_b2b_url ?? ''}
              onChange={(e) => setForm({ ...form, footer_b2b_url: e.target.value })}
              placeholder="https://future-builders-venture.vercel.app/#apply-section"
              className={inputCls}
            />
          </div>
        </div>
      </section>
    </form>
  );
}
