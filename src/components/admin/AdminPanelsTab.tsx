import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { MemberTier, TeamPanel } from '../../types/studio';

interface AdminPanelsTabProps {
  panels: TeamPanel[];
  onUpsert: (panel: TeamPanel) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const TIER_DESCRIPTIONS: Record<MemberTier, string> = {
  1: '1: Large card',
  2: '2: Standard card',
  3: '3: Compact card',
};

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

/** Whitelist of live team_panels columns. */
function toLivePanel(panel: TeamPanel): TeamPanel {
  return {
    id: panel.id,
    slug: panel.slug,
    tier: panel.tier,
    hierarchy_tier: panel.hierarchy_tier,
    name_en: panel.name_en,
    name_bn: panel.name_bn,
    description_en: panel.description_en,
    description_bn: panel.description_bn,
    sort_order: panel.sort_order,
  };
}

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

export function AdminPanelsTab({
  panels,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminPanelsTabProps) {
  const [draft, setDraft] = useState<TeamPanel | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);

  const sortedPanels = useMemo(
    () => [...panels].sort((a, b) => a.sort_order - b.sort_order),
    [panels]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name_en.trim()) return;
    const tier: MemberTier = draft.hierarchy_tier ?? draft.tier ?? 2;
    // Slug: normalize typed or name-derived, keep unique-ish.
    const slugBase =
      (draft.slug.trim() || draft.name_en)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'panel';
    const takenSlugs = new Set(
      panels.filter((panel) => panel.id !== draft.id).map((panel) => panel.slug)
    );
    let slug = slugBase;
    for (let n = 2; takenSlugs.has(slug); n += 1) slug = `${slugBase}-${n}`;

    setSaving(true);
    try {
      await onUpsert(
        toLivePanel({
          ...draft,
          slug,
          tier,
          hierarchy_tier: tier,
          name_en: draft.name_en.trim(),
          name_bn: draft.name_bn.trim() || draft.name_en.trim(),
          description_en: draft.description_en.trim(),
          description_bn: draft.description_bn.trim() || draft.description_en.trim(),
        })
      );
      setDraft(null);
      setIsNew(false);
      onNotify(isNew ? 'Team panel created.' : 'Team panel updated.');
    } catch (error) {
      onNotify(`Save failed: ${errorMessage(error)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (reordering) return;
    const target = index + direction;
    if (target < 0 || target >= sortedPanels.length) return;
    setReordering(true);
    const current = sortedPanels[index];
    const neighbor = sortedPanels[target];
    const curOrder = current.sort_order;
    const nextOrder = neighbor.sort_order === curOrder ? curOrder + direction : neighbor.sort_order;
    try {
      await onUpsert(toLivePanel({ ...current, sort_order: nextOrder }));
      await onUpsert(toLivePanel({ ...neighbor, sort_order: curOrder }));
      onNotify('Panel order updated.');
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
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Team Panels</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Configure <code className="font-mono text-zinc-300">team_panels</code>. Note:
            panels are <strong className="text-zinc-200">crawler/SEO only</strong> right now —
            they feed the structured data search engines read, but the visible team page uses
            fixed Founder / Founding partners / Base sections, so panel names, descriptions
            and tiers do not change what visitors see.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft({
              id: crypto.randomUUID(),
              slug: '',
              tier: 2,
              hierarchy_tier: 2,
              name_en: '',
              name_bn: '',
              description_en: '',
              description_bn: '',
              sort_order: Math.max(0, ...panels.map((panel) => panel.sort_order)) + 1,
            });
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-4 py-2 text-xs font-semibold text-[#050505]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Panel</span>
        </button>
      </div>

      {draft && (
        <form
          onSubmit={handleSave}
          className="obsidian-glass obsidian-glass-rim space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
              {isNew ? 'New Team Panel' : `Edit Panel: ${draft.name_en}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="glass-icon-box"
              aria-label="Close panel editor"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-400">Panel Name (EN) *</label>
              <input
                type="text"
                required
                value={draft.name_en}
                onChange={(e) => setDraft({ ...draft, name_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Panel Name (BN)</label>
              <input
                type="text"
                value={draft.name_bn}
                onChange={(e) => setDraft({ ...draft, name_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Hierarchy Tier (crawler/SEO only)</label>
              <select
                value={draft.hierarchy_tier ?? draft.tier ?? 2}
                onChange={(e) => {
                  const val = Number(e.target.value) as MemberTier;
                  setDraft({ ...draft, tier: val, hierarchy_tier: val });
                }}
                className={inputCls}
              >
                <option value={1}>1: Large card</option>
                <option value={2}>2: Standard card</option>
                <option value={3}>3: Compact card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">Slug</label>
              <input
                type="text"
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="auto from name if empty"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Sort Order</label>
              <input
                type="number"
                value={draft.sort_order}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">Description (EN)</label>
              <textarea
                rows={2}
                value={draft.description_en}
                onChange={(e) => setDraft({ ...draft, description_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Description (BN)</label>
              <textarea
                rows={2}
                value={draft.description_bn}
                onChange={(e) => setDraft({ ...draft, description_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              <span>{saving ? 'Saving...' : 'Save Panel'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sortedPanels.map((panel, index) => {
          const tier: MemberTier = panel.hierarchy_tier ?? panel.tier ?? 3;
          return (
            <div
              key={panel.id}
              className="obsidian-glass flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-mono text-[11px] text-[#C6FF00]">
                  {TIER_DESCRIPTIONS[tier]} · Order {panel.sort_order}
                </p>
                <h3 className="mt-1 font-display text-base font-semibold text-[#F5F5F7]">
                  {panel.name_en}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">{panel.description_en}</p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleReorder(index, -1)}
                  disabled={index === 0 || reordering}
                  aria-label="Move panel up"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(index, 1)}
                  disabled={index === sortedPanels.length - 1 || reordering}
                  aria-label="Move panel down"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setDraft(toLivePanel(panel));
                  }}
                  aria-label={`Edit ${panel.name_en}`}
                  className="glass-icon-box"
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfirmDelete(panel.name_en, async () => {
                      await onDelete(panel.id);
                      onNotify('Team panel deleted.');
                    })
                  }
                  aria-label={`Delete ${panel.name_en}`}
                  className="glass-icon-box hover:!text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
