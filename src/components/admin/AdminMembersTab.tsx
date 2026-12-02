import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Edit3, ImageUp, Plus, Save, Trash2, X } from 'lucide-react';
import { buildSeoAvatarFileName, compressAndUploadAvatar } from '../../utils/imageUpload';
import type { MemberTier, TeamMember, TeamPanel } from '../../types/studio';

interface AdminMembersTabProps {
  members: TeamMember[];
  panels: TeamPanel[];
  prefillDraft: TeamMember | null;
  onClearPrefill: () => void;
  onUpsert: (member: TeamMember) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string) => void;
}

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

const SOCIAL_FIELDS: { key: keyof TeamMember; label: string; placeholder: string; type?: string }[] = [
  { key: 'facebook_url', label: 'Facebook URL', placeholder: 'https://facebook.com/username' },
  { key: 'whatsapp_url', label: 'WhatsApp Number / Link', placeholder: '+8801XXXXXXXXX or https://wa.me/...' },
  { key: 'email', label: 'Email Address', placeholder: 'name@example.com', type: 'email' },
  { key: 'linkedin_url', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/username' },
  { key: 'github_url', label: 'GitHub URL', placeholder: 'https://github.com/username' },
  { key: 'instagram_url', label: 'Instagram URL', placeholder: 'https://instagram.com/username' },
  { key: 'telegram_url', label: 'Telegram URL', placeholder: 'https://t.me/username' },
  { key: 'portfolio_url', label: 'Portfolio URL', placeholder: 'https://yourportfolio.com' },
  { key: 'x_url', label: 'X URL', placeholder: 'https://x.com/username' },
];

export function AdminMembersTab({
  members,
  panels,
  prefillDraft,
  onClearPrefill,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminMembersTabProps) {
  const [draft, setDraft] = useState<TeamMember | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (prefillDraft) {
      setIsNew(true);
      setDraft(prefillDraft);
      setUploadMeta(null);
      onClearPrefill();
    }
  }, [prefillDraft, onClearPrefill]);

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
      const result = await compressAndUploadAvatar(file, draft.name_en || 'member', draft.role_en || 'builder');
      setDraft({ ...draft, avatar_url: result.publicUrl });
      const kb = Math.max(1, Math.round(result.bytes / 1024));
      setUploadMeta(`${result.fileName} (${kb} KB WebP)`);
      onNotify(result.uploadedToStorage ? `Uploaded ${result.fileName}` : `Compressed ${result.fileName}`);
    } catch {
      onNotify('Image compression failed. Try a JPG or PNG.');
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
    const initials =
      draft.initials.trim() ||
      draft.name_en.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') ||
      'FB';

    await onUpsert({
      ...draft,
      tier: derivedTier,
      initials,
      name_en: draft.name_en.trim(),
      name_bn: draft.name_bn.trim() || draft.name_en.trim(),
      role_en: draft.role_en.trim(),
      role_bn: draft.role_bn.trim() || draft.role_en.trim(),
      bio_en: draft.bio_en.trim(),
      bio_bn: draft.bio_bn.trim() || draft.bio_en.trim(),
    });
    setDraft(null);
    setIsNew(false);
    setUploadMeta(null);
    onNotify(isNew ? 'Team member added.' : 'Team member updated.');
  };

  return (
    <div className="space-y-5">
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Team Members</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Auto WebP compression + full social & contact links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setUploadMeta(null);
            setDraft({
              id: `member-${Date.now()}`,
              panel_id: panels[0]?.id ?? 'panel-exec',
              tier: panels[0]?.hierarchy_tier ?? panels[0]?.tier ?? 3,
              name_en: '',
              name_bn: '',
              role_en: '',
              role_bn: '',
              stage_badge_en: 'Sprint Builder',
              stage_badge_bn: 'স্প্রিন্ট বিল্ডার',
              focus_en: '',
              focus_bn: '',
              bio_en: '',
              bio_bn: '',
              avatar_url: '',
              initials: '',
              facebook_url: '',
              whatsapp_url: '',
              email: '',
              linkedin_url: '',
              github_url: '',
              instagram_url: '',
              telegram_url: '',
              portfolio_url: '',
              x_url: '',
              sort_order: members.length + 1,
            });
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-4 py-2 text-xs font-semibold text-[#050505]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Member</span>
        </button>
      </div>

      {draft && (
        <form onSubmit={handleSave} className="obsidian-glass obsidian-glass-rim space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
              {isNew ? 'New Team Member' : `Edit: ${draft.name_en}`}
            </h3>
            <button type="button" onClick={() => setDraft(null)} className="glass-icon-box" aria-label="Close">
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex flex-col items-start gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
            <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              {draft.avatar_url ? (
                <img src={draft.avatar_url} alt={draft.name_en || 'Avatar'} className="h-full w-full object-cover object-top" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-xs text-zinc-600">WebP</div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200">Editorial Portrait (Auto WebP)</p>
              <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
                Slug: {buildSeoAvatarFileName(draft.name_en || 'name', draft.role_en || 'role')}
              </p>
              {uploadMeta && <p className="mt-1 font-mono text-[11px] text-[#C6FF00]">{uploadMeta}</p>}
              <div className="mt-2.5">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarSelect} className="hidden" />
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
              <input type="text" required value={draft.name_en} onChange={(e) => setDraft({ ...draft, name_en: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Name (BN)</label>
              <input type="text" value={draft.name_bn} onChange={(e) => setDraft({ ...draft, name_bn: e.target.value })} className={`${inputCls} font-bangla`} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Panel</label>
              <select
                value={draft.panel_id}
                onChange={(e) => {
                  const selected = panels.find((p) => p.id === e.target.value);
                  setDraft({ ...draft, panel_id: e.target.value, tier: selected?.hierarchy_tier ?? selected?.tier ?? draft.tier });
                }}
                className={inputCls}
              >
                {panels.map((p) => <option key={p.id} value={p.id}>{p.name_en}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Role (EN) *</label>
              <input type="text" required value={draft.role_en} onChange={(e) => setDraft({ ...draft, role_en: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Role (BN)</label>
              <input type="text" value={draft.role_bn} onChange={(e) => setDraft({ ...draft, role_bn: e.target.value })} className={`${inputCls} font-bangla`} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Stage Badge (EN)</label>
              <input type="text" value={draft.stage_badge_en ?? ''} onChange={(e) => setDraft({ ...draft, stage_badge_en: e.target.value })} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SOCIAL_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-xs text-zinc-400">{f.label}</label>
                <input
                  type={f.type ?? 'text'}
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
              <textarea rows={2} value={draft.bio_en} onChange={(e) => setDraft({ ...draft, bio_en: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Bio (BN)</label>
              <textarea rows={2} value={draft.bio_bn} onChange={(e) => setDraft({ ...draft, bio_bn: e.target.value })} className={`${inputCls} font-bangla`} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDraft(null)} className="min-h-[38px] rounded-xl border border-white/[0.1] px-4 py-1.5 text-xs text-zinc-300">Cancel</button>
            <button type="submit" className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-5 py-1.5 text-xs font-semibold text-[#050505]">
              <Save className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Save Member</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {sortedMembers.map((member) => {
          const panel = panels.find((p) => p.id === member.panel_id);
          return (
            <div key={member.id} className="obsidian-glass flex items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
                  {member.avatar_url ? (
                    <img src={member.avatar_url} alt={member.name_en} className="h-full w-full object-cover object-top" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-display text-xs font-semibold text-[#C6FF00]">{member.initials}</div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px] text-[#C6FF00]">{member.stage_badge_en || panel?.name_en || 'Builder'}</p>
                  <h3 className="truncate font-display text-sm font-semibold text-[#F5F5F7]">{member.name_en}</h3>
                  <p className="truncate text-xs text-zinc-400">{member.role_en}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" onClick={() => { setIsNew(false); setUploadMeta(null); setDraft(member); }} className="glass-icon-box" aria-label={`Edit ${member.name_en}`}>
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                {!member.is_founder && (
                  <button
                    type="button"
                    onClick={() => onConfirmDelete(member.name_en, async () => { await onDelete(member.id); onNotify('Team member removed.'); })}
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
