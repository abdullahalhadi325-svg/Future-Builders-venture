import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { Venture, VentureStatus } from '../../types/studio';

interface AdminVenturesTabProps {
  ventures: Venture[];
  onUpsert: (venture: Venture) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string) => void;
}

const VENTURE_STATUS_OPTIONS: { value: VentureStatus; label: string }[] = [
  { value: 'live', label: 'Live' },
  { value: 'building', label: 'Building' },
  { value: 'stealth', label: 'Validating' },
];

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

export function AdminVenturesTab({
  ventures,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminVenturesTabProps) {
  const [draft, setDraft] = useState<Venture | null>(null);
  const [isNew, setIsNew] = useState(false);

  const sortedVentures = useMemo(
    () => [...ventures].sort((a, b) => a.sort_order - b.sort_order),
    [ventures]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name_en.trim() || !draft.one_liner_en.trim()) return;

    const slug =
      draft.slug.trim() ||
      draft.name_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    await onUpsert({
      ...draft,
      slug,
      name_en: draft.name_en.trim(),
      name_bn: draft.name_bn.trim() || draft.name_en.trim(),
      one_liner_en: draft.one_liner_en.trim(),
      one_liner_bn: draft.one_liner_bn.trim() || draft.one_liner_en.trim(),
      description_en: draft.description_en.trim() || draft.one_liner_en.trim(),
      description_bn: draft.description_bn.trim() || draft.one_liner_bn.trim() || draft.one_liner_en.trim(),
      traction_metric_en: draft.traction_metric_en.trim() || 'Active Cohort',
      traction_metric_bn: draft.traction_metric_bn.trim() || draft.traction_metric_en.trim() || 'সক্রিয় কোহর্ট',
    });
    setDraft(null);
    setIsNew(false);
    onNotify(isNew ? 'Venture added.' : 'Venture updated.');
  };

  return (
    <div className="space-y-5">
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Portfolio Ventures</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Manage <code className="font-mono text-zinc-300">ventures</code> across Live, Building, and Validating stages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft({
              id: `venture-${Date.now()}`,
              slug: '',
              name_en: '',
              name_bn: '',
              one_liner_en: '',
              one_liner_bn: '',
              description_en: '',
              description_bn: '',
              category_en: 'AI Micro-SaaS',
              category_bn: 'এআই মাইক্রো-সাস',
              status: 'stealth',
              traction_metric_en: '',
              traction_metric_bn: '',
              distribution_channel_en: 'Studio Distribution Channel',
              distribution_channel_bn: 'স্টুডিও ডিস্ট্রিবিউশন চ্যানেল',
              launch_year: String(new Date().getFullYear()),
              image_url: '',
              website_url: '',
              featured: false,
              sort_order: ventures.length + 1,
            });
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-4 py-2 text-xs font-semibold text-[#050505]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Venture</span>
        </button>
      </div>

      {draft && (
        <form
          onSubmit={handleSave}
          className="obsidian-glass obsidian-glass-rim space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
              {isNew ? 'New Portfolio Venture' : `Edit: ${draft.name_en}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="glass-icon-box"
              aria-label="Close venture editor"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
              <label className="block text-xs text-zinc-400">Lifecycle Status</label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as VentureStatus })}
                className={inputCls}
              >
                {VENTURE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-400">One-Liner (EN) *</label>
              <input
                type="text"
                required
                value={draft.one_liner_en}
                onChange={(e) => setDraft({ ...draft, one_liner_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">One-Liner (BN)</label>
              <input
                type="text"
                value={draft.one_liner_bn}
                onChange={(e) => setDraft({ ...draft, one_liner_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Traction Metric (EN)</label>
              <input
                type="text"
                value={draft.traction_metric_en}
                onChange={(e) => setDraft({ ...draft, traction_metric_en: e.target.value })}
                placeholder="e.g. $24K MRR · 140 Teams"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Category (EN)</label>
              <input
                type="text"
                value={draft.category_en}
                onChange={(e) => setDraft({ ...draft, category_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Website URL</label>
              <input
                type="url"
                value={draft.website_url ?? ''}
                onChange={(e) => setDraft({ ...draft, website_url: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Image URL (optional)</label>
              <input
                type="text"
                value={draft.image_url ?? ''}
                onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
                className={inputCls}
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
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-5 py-1.5 text-xs font-semibold text-[#050505]"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Save Venture</span>
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sortedVentures.map((venture) => (
          <div
            key={venture.id}
            className="obsidian-glass flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                <span className="text-[#C6FF00] capitalize">
                  {venture.status === 'stealth' ? 'Validating' : venture.status}
                </span>
                <span>·</span>
                <span>{venture.category_en}</span>
                <span>·</span>
                <span className="tabular-nums">{venture.launch_year}</span>
              </div>
              <h3 className="mt-1 truncate font-display text-base font-semibold text-[#F5F5F7]">
                {venture.name_en}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">{venture.traction_metric_en}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsNew(false);
                  setDraft(venture);
                }}
                aria-label={`Edit ${venture.name_en}`}
                className="glass-icon-box"
              >
                <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() =>
                  onConfirmDelete(venture.name_en, async () => {
                    await onDelete(venture.id);
                    onNotify('Venture deleted.');
                  })
                }
                aria-label={`Delete ${venture.name_en}`}
                className="glass-icon-box hover:!text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
