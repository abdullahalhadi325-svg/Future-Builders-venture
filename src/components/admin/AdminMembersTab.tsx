import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, ImageUp, Plus, Save, Trash2, X } from 'lucide-react';
import { buildSeoAvatarFileName, compressAndUploadAvatar, slugifySeoSegment } from '../../utils/imageUpload';
import type { MemberTier, TeamMember, TeamPanel } from '../../types/studio';

interface AdminMembersTabProps {
  members: TeamMember[];
  panels: TeamPanel[];
  onUpsert: (member: TeamMember) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

type SocialKey =
  | 'facebook_url' | 'instagram_url' | 'github_url' | 'portfolio_url'
  | 'email' | 'linkedin_url' | 'whatsapp_url' | 'telegram_url';

// Card shows at most 4 links, in this order: Facebook, Instagram,
// GitHub, Portfolio, Email. LinkedIn only feeds crawler/SEO data;
// WhatsApp/Telegram are saved but not shown on the card yet.
const SOCIAL_FIELDS: { key: SocialKey; label: string; placeholder: string; type?: string }[] = [
  { key: 'facebook_url', label: 'Facebook URL (shown on card)', placeholder: 'https://facebook.com/username' },
  { key: 'instagram_url', label: 'Instagram URL (shown on card)', placeholder: 'https://instagram.com/username' },
  { key: 'github_url', label: 'GitHub URL (shown on card)', placeholder: 'https://github.com/username' },
  { key: 'portfolio_url', label: 'Portfolio URL (shown on card)', placeholder: 'https://example.com' },
  { key: 'email', label: 'Email (shown on card)', placeholder: 'name@example.com', type: 'email' },
  { key: 'linkedin_url', label: 'LinkedIn URL (not shown on card — crawler/SEO only)', placeholder: 'https://linkedin.com/in/username' },
  { key: 'whatsapp_url', label: 'WhatsApp URL (saved, not shown on card yet)', placeholder: 'https://wa.me/8801…' },
  { key: 'telegram_url', label: 'Telegram URL (saved, not shown on card yet)', placeholder: 'https://t.me/username' },
];

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Avatar may be an uploaded https URL, a site file (/…), or a local
 * compressed data URL — never http:, javascript: or an SVG data URL. */
function isValidAvatarUrl(value: string): boolean {
  return (
    isHttpsUrl(value) ||
    value.startsWith('/') ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value)
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

/**
 * Whitelist of live team_members columns. Anything else on the object
 * (legacy social/contact fields from old local data) is never sent
 * to the database.
 */
function toLiveMember(member: TeamMember): TeamMember {
  return {
    id: member.id,
    panel_id: member.panel_id,
    tier: member.tier,
    name_en: member.name_en,
    name_bn: member.name_bn,
    role_en: member.role_en,
    role_bn: member.role_bn,
    stage_badge_en: member.stage_badge_en ?? '',
    stage_badge_bn: member.stage_badge_bn ?? '',
    focus_en: member.focus_en,
    focus_bn: member.focus_bn,
    bio_en: member.bio_en,
    bio_bn: member.bio_bn,
    avatar_url: member.avatar_url ?? '',
    initials: member.initials,
    profile_slug: member.profile_slug ?? '',
    linkedin_url: member.linkedin_url ?? '',
    x_url: '',
    github_url: member.github_url ?? '',
    facebook_url: member.facebook_url ?? '',
    whatsapp_url: member.whatsapp_url ?? '',
    instagram_url: member.instagram_url ?? '',
    telegram_url: member.telegram_url ?? '',
    portfolio_url: member.portfolio_url ?? '',
    email: member.email ?? '',
    is_founder: member.is_founder ?? false,
    sort_order: member.sort_order,
  };
}

export function AdminMembersTab({
  members,
  panels,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminMembersTabProps) {
  const [draft, setDraft] = useState<TeamMember | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedMembers = useMemo(
    () => [...members].sort((a, b) => a.sort_order - b.sort_order),
    [members]
  );

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploading(true);
    setUploadMeta(null);
    try {
      const result = await compressAndUploadAvatar(
        file,
        draft.name_en || 'member',
        draft.role_en || 'founding-team'
      );
      setDraft({ ...draft, avatar_url: result.publicUrl });
      const kb = Math.max(1, Math.round(result.bytes / 1024));
      setUploadMeta(`${result.fileName} (${kb} KB WebP)`);
      onNotify(
        result.uploadedToStorage
          ? `Uploaded ${result.fileName} — save the member to apply it.`
          : `Compressed ${result.fileName} — save the member to apply it.`
      );
    } catch (error) {
      onNotify(`Image upload failed: ${errorMessage(error)}`, 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name_en.trim() || !draft.role_en.trim()) return;
    const panel = panels.find((p) => p.id === draft.panel_id);
    const derivedTier: MemberTier = draft.tier ?? panel?.hierarchy_tier ?? panel?.tier ?? 3;
    // URL validation before anything is saved.
    for (const f of SOCIAL_FIELDS) {
      const value = String(draft[f.key] ?? '').trim();
      if (!value) continue;
      if (f.key === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          onNotify('Member email does not look like a valid email address. Nothing was saved.', 'error');
          return;
        }
      } else if (!isHttpsUrl(value)) {
        onNotify(`${f.label.split(' (')[0]} must be a full https:// link, or left empty. Nothing was saved.`, 'error');
        return;
      }
    }
    const avatarUrl = (draft.avatar_url ?? '').trim();
    if (avatarUrl && !isValidAvatarUrl(avatarUrl)) {
      onNotify('Avatar URL must be an https:// link or a site file like /abdullah-al-hadi.jpg. Nothing was saved.', 'error');
      return;
    }
    // Slug: normalize what was typed, fall back to the name, and keep
    // it unique-ish against other members (profile URLs must not clash).
    const slugBase =
      slugifySeoSegment(draft.profile_slug ?? '') ||
      slugifySeoSegment(draft.name_en) ||
      'member';
    const takenSlugs = new Set(
      members.filter((m) => m.id !== draft.id).map((m) => (m.profile_slug ?? '').trim())
    );
    let profileSlug = slugBase;
    for (let n = 2; takenSlugs.has(profileSlug); n += 1) {
      profileSlug = `${slugBase}-${n}`;
    }
    const initials =
      draft.initials.trim() ||
      draft.name_en
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') ||
      'FB';

    setSaving(true);
    try {
      await onUpsert(
        toLiveMember({
          ...draft,
          tier: derivedTier,
          initials,
          name_en: draft.name_en.trim(),
          name_bn: draft.name_bn.trim() || draft.name_en.trim(),
          role_en: draft.role_en.trim(),
          role_bn: draft.role_bn.trim() || draft.role_en.trim(),
          stage_badge_en: (draft.stage_badge_en ?? '').trim(),
          stage_badge_bn: (draft.stage_badge_bn ?? '').trim(),
          focus_en: draft.focus_en.trim(),
          focus_bn: draft.focus_bn.trim() || draft.focus_en.trim(),
          bio_en: draft.bio_en.trim(),
          bio_bn: draft.bio_bn.trim() || draft.bio_en.trim(),
          avatar_url: avatarUrl,
          profile_slug: profileSlug,
          linkedin_url: (draft.linkedin_url ?? '').trim(),
          x_url: '',
          github_url: (draft.github_url ?? '').trim(),
          facebook_url: (draft.facebook_url ?? '').trim(),
          whatsapp_url: (draft.whatsapp_url ?? '').trim(),
          instagram_url: (draft.instagram_url ?? '').trim(),
          telegram_url: (draft.telegram_url ?? '').trim(),
          portfolio_url: (draft.portfolio_url ?? '').trim(),
          email: (draft.email ?? '').trim(),
        })
      );
      setDraft(null);
      setIsNew(false);
      setUploadMeta(null);
      onNotify(isNew ? 'Team member added.' : 'Team member updated.');
    } catch (error) {
      onNotify(`Save failed: ${errorMessage(error)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (reordering) return;
    const target = index + direction;
    if (target < 0 || target >= sortedMembers.length) return;
    setReordering(true);
    const current = sortedMembers[index];
    const neighbor = sortedMembers[target];
    const currentOrder = current.sort_order;
    const neighborOrder =
      neighbor.sort_order === currentOrder ? currentOrder + direction : neighbor.sort_order;
    try {
      await onUpsert(toLiveMember({ ...current, sort_order: neighborOrder }));
      await onUpsert(toLiveMember({ ...neighbor, sort_order: currentOrder }));
      onNotify('Member order updated.');
    } catch (error) {
      onNotify(`Reorder failed: ${errorMessage(error)}`, 'error');
    } finally {
      setReordering(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Team Members</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Only confirmed members belong here. Portrait uploads auto-compress to WebP.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setUploadMeta(null);
            setDraft({
              id: crypto.randomUUID(),
              panel_id: '',
              tier: 3,
              name_en: '',
              name_bn: '',
              role_en: '',
              role_bn: '',
              stage_badge_en: 'Founding team',
              stage_badge_bn: 'ফাউন্ডিং টিম',
              focus_en: '',
              focus_bn: '',
              bio_en: '',
              bio_bn: '',
              avatar_url: '',
              initials: '',
              profile_slug: '',
              linkedin_url: '',
              x_url: '',
              github_url: '',
              facebook_url: '',
              whatsapp_url: '',
              instagram_url: '',
              telegram_url: '',
              portfolio_url: '',
              email: '',
              is_founder: false,
              sort_order: Math.max(0, ...members.map((m) => m.sort_order)) + 1,
            });
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-4 py-2 text-xs font-semibold text-[#050505]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Member</span>
        </button>
      </div>

      {draft && (
        <form
          onSubmit={handleSave}
          className="obsidian-glass obsidian-glass-rim space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
              {isNew ? 'New Team Member' : `Edit: ${draft.name_en}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="glass-icon-box"
              aria-label="Close"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex flex-col items-start gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
            <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              {draft.avatar_url ? (
                <img
                  src={draft.avatar_url}
                  alt={draft.name_en || 'Avatar'}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-600">
                  WebP
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200">Portrait (Auto WebP)</p>
              <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
                Slug: {buildSeoAvatarFileName(draft.name_en || 'name', draft.role_en || 'role')}
              </p>
              {uploadMeta && (
                <p className="mt-1 font-mono text-[11px] text-[#C6FF00]">{uploadMeta}</p>
              )}
              <div className="mt-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F5F5F7] hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
                >
                  <ImageUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{uploading ? 'Uploading...' : 'Upload Portrait'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-400">Name (EN) *</label>
              <input
                type="text"
                required
                value={draft.name_en}
                onChange={(e) => setDraft({ ...draft, name_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Name (BN)</label>
              <input
                type="text"
                value={draft.name_bn}
                onChange={(e) => setDraft({ ...draft, name_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Panel</label>
              <select
                value={draft.panel_id}
                onChange={(e) => {
                  const selected = panels.find((p) => p.id === e.target.value);
                  setDraft({
                    ...draft,
                    panel_id: e.target.value,
                    tier: selected?.hierarchy_tier ?? selected?.tier ?? draft.tier,
                  });
                }}
                className={inputCls}
              >
                <option value="">No panel</option>
                {panels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Role (EN) *</label>
              <input
                type="text"
                required
                value={draft.role_en}
                onChange={(e) => setDraft({ ...draft, role_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Role (BN)</label>
              <input
                type="text"
                value={draft.role_bn}
                onChange={(e) => setDraft({ ...draft, role_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Sort Order</label>
              <input
                type="number"
                value={draft.sort_order}
                onChange={(e) =>
                  setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })
                }
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Stage Badge (EN)</label>
              <input
                type="text"
                value={draft.stage_badge_en ?? ''}
                onChange={(e) => setDraft({ ...draft, stage_badge_en: e.target.value })}
                placeholder="Founding team"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Stage Badge (BN)</label>
              <input
                type="text"
                value={draft.stage_badge_bn ?? ''}
                onChange={(e) => setDraft({ ...draft, stage_badge_bn: e.target.value })}
                placeholder="ফাউন্ডিং টিম"
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Profile Slug</label>
              <input
                type="text"
                value={draft.profile_slug ?? ''}
                onChange={(e) => setDraft({ ...draft, profile_slug: e.target.value })}
                placeholder="abdullah-al-hadi"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Initials (shown when no photo)</label>
              <input
                type="text"
                value={draft.initials}
                onChange={(e) => setDraft({ ...draft, initials: e.target.value })}
                placeholder="Auto from name if empty"
                maxLength={4}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Focus (EN)</label>
              <input
                type="text"
                value={draft.focus_en}
                onChange={(e) => setDraft({ ...draft, focus_en: e.target.value })}
                placeholder="What this person owns day to day"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Focus (BN)</label>
              <input
                type="text"
                value={draft.focus_bn}
                onChange={(e) => setDraft({ ...draft, focus_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Avatar URL</label>
              <input
                type="text"
                value={draft.avatar_url ?? ''}
                onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })}
                placeholder="https://… or /abdullah-al-hadi.jpg"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500">
            Social links: the card shows at most 4 (Facebook, Instagram, GitHub, Portfolio,
            Email — in that order). LinkedIn is crawler/SEO only; WhatsApp and Telegram are
            saved but not shown on the card yet. Links must be full https:// URLs.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SOCIAL_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-xs text-zinc-400">{f.label}</label>
                <input
                  type={f.type ?? 'url'}
                  value={String(draft[f.key] ?? '')}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className={inputCls}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">Bio (EN)</label>
              <textarea
                rows={2}
                value={draft.bio_en}
                onChange={(e) => setDraft({ ...draft, bio_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Bio (BN)</label>
              <textarea
                rows={2}
                value={draft.bio_bn}
                onChange={(e) => setDraft({ ...draft, bio_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={draft.is_founder ?? false}
                onChange={(e) => setDraft({ ...draft, is_founder: e.target.checked })}
                className="h-4 w-4 accent-[#C6FF00]"
              />
              <span>Founder</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="min-h-[38px] rounded-xl border border-white/[0.1] px-4 py-1.5 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-5 py-1.5 text-xs font-semibold text-[#050505] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{saving ? 'Saving...' : 'Save Member'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {sortedMembers.map((member, index) => {
          const panel = panels.find((p) => p.id === member.panel_id);
          return (
            <div
              key={member.id}
              className="obsidian-glass flex items-center justify-between gap-3 rounded-2xl p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
                  {member.avatar_url ? (
                    <img
                      src={member.avatar_url}
                      alt={member.name_en}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-display text-xs font-semibold text-[#C6FF00]">
                      {member.initials}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] text-[#C6FF00]">
                    {member.stage_badge_en || panel?.name_en || 'Founding team'}
                  </p>
                  <h3 className="truncate font-display text-sm font-semibold text-[#F5F5F7]">
                    {member.name_en}
                  </h3>
                  <p className="truncate text-xs text-zinc-400">{member.role_en}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleReorder(index, -1)}
                  disabled={index === 0 || reordering}
                  aria-label={`Move ${member.name_en} up`}
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(index, 1)}
                  disabled={index === sortedMembers.length - 1 || reordering}
                  aria-label={`Move ${member.name_en} down`}
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setUploadMeta(null);
                    setDraft(toLiveMember(member));
                  }}
                  className="glass-icon-box"
                  aria-label={`Edit ${member.name_en}`}
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                {!member.is_founder && (
                  <button
                    type="button"
                    onClick={() =>
                      onConfirmDelete(member.name_en, async () => {
                        await onDelete(member.id);
                        onNotify('Team member removed.');
                      })
                    }
                    className="glass-icon-box hover:!text-red-400"
                    aria-label={`Delete ${member.name_en}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
