import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { Venture, VentureStatus } from '../../types/studio';

interface AdminVenturesTabProps {
  ventures: Venture[];
  onUpsert: (venture: Venture) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const VENTURE_STATUS_OPTIONS: { value: VentureStatus; label: string }[] = [
  { value: 'stealth', label: 'Exploring / in validation' },
  { value: 'building', label: 'Building' },
  { value: 'live', label: 'Live' },
];

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

const NOT_SHOWN = ' (site-এ দেখায় না)';

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

/** Whitelist of live ventures columns — nothing extra is ever sent. */
function toLiveVenture(venture: Venture): Venture {
  return {
    id: venture.id,
    slug: venture.slug,
    name_en: venture.name_en,
    name_bn: venture.name_bn,
    one_liner_en: venture.one_liner_en,
    one_liner_bn: venture.one_liner_bn,
    description_en: venture.description_en,
    description_bn: venture.description_bn,
    category_en: venture.category_en,
    category_bn: venture.category_bn,
    status: venture.status,
    traction_metric_en: venture.traction_metric_en,
    traction_metric_bn: venture.traction_metric_bn,
    distribution_channel_en: venture.distribution_channel_en,
    distribution_channel_bn: venture.distribution_channel_bn,
    launch_year: venture.launch_year,
    image_url: venture.image_url ?? '',
    website_url: venture.website_url ?? '',
    featured: venture.featured,
    sort_order: venture.sort_order,
  };
}

export function AdminVenturesTab({
  ventures,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminVenturesTabProps) {
  const [draft, setDraft] = useState<Venture | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);

  const sortedVentures = useMemo(
    () => [...ventures].sort((a, b) => a.sort_order - b.sort_order),
    [ventures]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name_en.trim() || !draft.one_liner_en.trim()) return;

    const websiteUrl = (draft.website_url ?? '').trim();
    if (websiteUrl && !isHttpsUrl(websiteUrl)) {
      onNotify('Website URL must be a full https:// link, or left empty. Nothing was saved.', 'error');
      return;
    }
    const imageUrl = (draft.image_url ?? '').trim();
    if (imageUrl && !isHttpsUrl(imageUrl) && !imageUrl.startsWith('/')) {
      onNotify('Image URL must be an https:// link or a site file like /image.jpg, or left empty. Nothing was saved.', 'error');
      return;
    }
    // Slug: normalize typed or name-derived, keep unique-ish.
    const slugBase =
      (draft.slug.trim() || draft.name_en)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'venture';
    const takenSlugs = new Set(
      ventures.filter((v) => v.id !== draft.id).map((v) => v.slug)
    );
    let slug = slugBase;
    for (let n = 2; takenSlugs.has(slug); n += 1) slug = `${slugBase}-${n}`;

    setSaving(true);
    try {
      await onUpsert(
        toLiveVenture({
          ...draft,
          slug,
          name_en: draft.name_en.trim(),
          name_bn: draft.name_bn.trim() || draft.name_en.trim(),
          one_liner_en: draft.one_liner_en.trim(),
          one_liner_bn: draft.one_liner_bn.trim() || draft.one_liner_en.trim(),
          // No invented fallbacks: empty stays empty until it is real.
          description_en: draft.description_en.trim(),
          description_bn: draft.description_bn.trim(),
          category_en: draft.category_en.trim(),
          category_bn: draft.category_bn.trim(),
          traction_metric_en: draft.traction_metric_en.trim(),
          traction_metric_bn: draft.traction_metric_bn.trim(),
          distribution_channel_en: draft.distribution_channel_en.trim(),
          distribution_channel_bn: draft.distribution_channel_bn.trim(),
          launch_year: draft.launch_year.trim(),
          image_url: (draft.image_url ?? '').trim(),
          website_url: (draft.website_url ?? '').trim(),
        })
      );
      setDraft(null);
      setIsNew(false);
      onNotify(isNew ? 'Venture added.' : 'Venture updated.');
    } catch (error) {
      onNotify(`Save failed: ${errorMessage(error)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (reordering) return;
    const target = index + direction;
    if (target < 0 || target >= sortedVentures.length) return;
    setReordering(true);
    const current = sortedVentures[index];
    const neighbor = sortedVentures[target];
    const currentOrder = current.sort_order;
    const neighborOrder =
      neighbor.sort_order === currentOrder ? currentOrder + direction : neighbor.sort_order;
    try {
      await onUpsert(toLiveVenture({ ...current, sort_order: neighborOrder }));
      await onUpsert(toLiveVenture({ ...neighbor, sort_order: currentOrder }));
      onNotify('Venture order updated.');
    } catch (error) {
      onNotify(`Reorder failed: ${errorMessage(error)}`, 'error');
    } finally {
      setReordering(false);
    }
  };

  const textField = (
    label: string,
    key: keyof Venture,
    opts: { bn?: boolean; mono?: boolean; placeholder?: string; required?: boolean; help?: string } = {}
  ) =>
    draft ? (
      <div>
        <label className="block text-xs text-zinc-400">{label}</label>
        <input
          type="text"
          required={opts.required}
          value={String(draft[key] ?? '')}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          placeholder={opts.placeholder}
          className={`${inputCls}${opts.bn ? ' font-bangla' : ''}${opts.mono ? ' font-mono' : ''}`}
        />
        {opts.help && <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">{opts.help}</p>}
      </div>
    ) : null;

  return (
    <div className="space-y-5">
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Ventures</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Directions FBVS is exploring or validating. Nothing here is claimed as launched
            until it actually is. The site shows name, status, category, one-liner and
            description — fields marked{NOT_SHOWN} are saved but not displayed yet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft({
              id: crypto.randomUUID(),
              slug: '',
              name_en: '',
              name_bn: '',
              one_liner_en: '',
              one_liner_bn: '',
              description_en: '',
              description_bn: '',
              category_en: '',
              category_bn: '',
              status: 'stealth',
              traction_metric_en: '',
              traction_metric_bn: '',
              distribution_channel_en: '',
              distribution_channel_bn: '',
              launch_year: '',
              image_url: '',
              website_url: '',
              featured: false,
              sort_order: Math.max(0, ...ventures.map((v) => v.sort_order)) + 1,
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
              {isNew ? 'New Venture' : `Edit: ${draft.name_en}`}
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
            {textField('Name (EN) *', 'name_en', { required: true })}
            {textField('Name (BN)', 'name_bn', { bn: true })}
            <div>
              <label className="block text-xs text-zinc-400">Status</label>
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
            {textField('One-Liner (EN) *', 'one_liner_en', { required: true })}
            {textField('One-Liner (BN)', 'one_liner_bn', { bn: true })}
            <div>
              <label className="block text-xs text-zinc-400">Description (EN)</label>
              <textarea
                rows={3}
                value={draft.description_en}
                onChange={(e) => setDraft({ ...draft, description_en: e.target.value })}
                placeholder="What problem, for whom, and what stage it is honestly at."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Description (BN)</label>
              <textarea
                rows={3}
                value={draft.description_bn}
                onChange={(e) => setDraft({ ...draft, description_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            {textField('Category (EN)', 'category_en', {
              placeholder: 'Leave empty until it is decided',
            })}
            {textField('Category (BN)', 'category_bn', { bn: true })}
            {textField(`Traction / Stage Note (EN)${NOT_SHOWN}`, 'traction_metric_en', {
              placeholder: 'e.g. In validation with the base — no launch yet',
              help: 'Real numbers only. Leave empty rather than inventing traction.',
            })}
            {textField(`Traction / Stage Note (BN)${NOT_SHOWN}`, 'traction_metric_bn', { bn: true })}
            {textField(`Distribution Channel (EN)${NOT_SHOWN}`, 'distribution_channel_en', {
              placeholder: 'e.g. Through the FBVS base',
            })}
            {textField(`Distribution Channel (BN)${NOT_SHOWN}`, 'distribution_channel_bn', { bn: true })}
            {textField(`Launch Year${NOT_SHOWN}`, 'launch_year', {
              mono: true,
              placeholder: 'Leave empty until there is a real launch',
            })}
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
            {textField(`Slug${NOT_SHOWN}`, 'slug', { mono: true, placeholder: 'auto from name if empty' })}
            {textField(`Website URL${NOT_SHOWN}`, 'website_url', {
              mono: true,
              placeholder: 'Only if a real site exists',
            })}
            {textField(`Image URL (optional)${NOT_SHOWN}`, 'image_url', {
              mono: true,
              help: 'Optional. Leave empty and no image is shown — do not use stock or fake product shots.',
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                className="h-4 w-4 accent-[#C6FF00]"
              />
              <span>Featured{NOT_SHOWN}</span>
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
                <span>{saving ? 'Saving...' : 'Save Venture'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {sortedVentures.map((venture, index) => (
          <div
            key={venture.id}
            className="obsidian-glass flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                <span className="text-[#C6FF00]">
                  {VENTURE_STATUS_OPTIONS.find((o) => o.value === venture.status)?.label ??
                    venture.status}
                </span>
                {venture.category_en && (
                  <>
                    <span>·</span>
                    <span>{venture.category_en}</span>
                  </>
                )}
                {venture.launch_year && (
                  <>
                    <span>·</span>
                    <span className="tabular-nums">{venture.launch_year}</span>
                  </>
                )}
              </div>
              <h3 className="mt-1 truncate font-display text-base font-semibold text-[#F5F5F7]">
                {venture.name_en}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                {venture.traction_metric_en || venture.one_liner_en}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleReorder(index, -1)}
                disabled={index === 0 || reordering}
                aria-label={`Move ${venture.name_en} up`}
                className="glass-icon-box disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => handleReorder(index, 1)}
                disabled={index === sortedVentures.length - 1 || reordering}
                aria-label={`Move ${venture.name_en} down`}
                className="glass-icon-box disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsNew(false);
                  setDraft(toLiveVenture(venture));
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
