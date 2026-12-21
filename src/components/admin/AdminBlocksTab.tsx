import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { StudioBlock, StudioBlockSection } from '../../types/studio';

interface AdminBlocksTabProps {
  blocks: StudioBlock[];
  onUpsert: (block: StudioBlock) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

const SECTION_LABELS: Record<StudioBlockSection, string> = {
  thesis: 'Thesis',
  engine: 'Engine Stage',
  execution_track: 'Execution Track',
  hero_metric: 'Hero Metric',
};

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

/**
 * Whitelist of live studio_blocks columns. There are no cta_* columns
 * in the database, so they are never sent.
 */
function toLiveBlock(block: StudioBlock): StudioBlock {
  return {
    id: block.id,
    section: block.section,
    step_number: block.step_number,
    kicker_en: block.kicker_en,
    kicker_bn: block.kicker_bn,
    title_en: block.title_en,
    title_bn: block.title_bn,
    body_en: block.body_en,
    body_bn: block.body_bn,
    metric_value: block.metric_value ?? '',
    metric_unit_en: block.metric_unit_en ?? '',
    metric_unit_bn: block.metric_unit_bn ?? '',
    deliverables_en: block.deliverables_en ?? [],
    deliverables_bn: block.deliverables_bn ?? [],
    duration_en: block.duration_en ?? '',
    duration_bn: block.duration_bn ?? '',
    is_active: block.is_active ?? true,
    sort_order: block.sort_order,
  };
}

function createEmptyBlock(sortOrder: number): StudioBlock {
  return {
    id: crypto.randomUUID(),
    section: 'execution_track',
    step_number: String(sortOrder).padStart(2, '0'),
    kicker_en: '',
    kicker_bn: '',
    title_en: '',
    title_bn: '',
    body_en: '',
    body_bn: '',
    metric_value: '',
    metric_unit_en: '',
    metric_unit_bn: '',
    deliverables_en: [],
    deliverables_bn: [],
    duration_en: '',
    duration_bn: '',
    is_active: true,
    sort_order: sortOrder,
  };
}

export function AdminBlocksTab({
  blocks,
  onUpsert,
  onDelete,
  onConfirmDelete,
  onNotify,
}: AdminBlocksTabProps) {
  const [sectionFilter, setSectionFilter] = useState<'all' | StudioBlockSection>('all');
  const [draft, setDraft] = useState<StudioBlock | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);

  const sortedBlocks = useMemo(
    () => [...blocks].sort((a, b) => a.sort_order - b.sort_order),
    [blocks]
  );

  const visibleBlocks = useMemo(() => {
    if (sectionFilter === 'all') return sortedBlocks;
    return sortedBlocks.filter((b) => b.section === sectionFilter);
  }, [sortedBlocks, sectionFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.title_en.trim()) return;
    setSaving(true);
    try {
      await onUpsert(
        toLiveBlock({
          ...draft,
          step_number: draft.step_number.trim(),
          kicker_en: draft.kicker_en.trim(),
          kicker_bn: draft.kicker_bn.trim(),
          title_en: draft.title_en.trim(),
          title_bn: draft.title_bn.trim() || draft.title_en.trim(),
          body_en: draft.body_en.trim(),
          body_bn: draft.body_bn.trim() || draft.body_en.trim(),
          metric_value: (draft.metric_value ?? '').trim(),
          metric_unit_en: (draft.metric_unit_en ?? '').trim(),
          metric_unit_bn: (draft.metric_unit_bn ?? '').trim(),
          deliverables_en: (draft.deliverables_en ?? []).map((d) => d.trim()).filter(Boolean),
          deliverables_bn: (draft.deliverables_bn ?? []).map((d) => d.trim()).filter(Boolean),
          duration_en: (draft.duration_en ?? '').trim(),
          duration_bn: (draft.duration_bn ?? '').trim(),
        })
      );
      setDraft(null);
      setIsNew(false);
      onNotify(isNew ? 'Studio block created.' : 'Studio block updated.');
    } catch (error) {
      onNotify(`Save failed: ${errorMessage(error)}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (block: StudioBlock) => {
    const nextActive = block.is_active === false;
    try {
      await onUpsert(toLiveBlock({ ...block, is_active: nextActive }));
      onNotify(nextActive ? 'Block activated.' : 'Block set inactive.');
    } catch (error) {
      onNotify(`Update failed: ${errorMessage(error)}`, 'error');
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (reordering) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= visibleBlocks.length) return;
    setReordering(true);
    const current = visibleBlocks[index];
    const neighbor = visibleBlocks[targetIndex];
    const currentOrder = current.sort_order;
    const neighborOrder =
      neighbor.sort_order === currentOrder ? currentOrder + direction : neighbor.sort_order;
    try {
      await onUpsert(toLiveBlock({ ...current, sort_order: neighborOrder }));
      await onUpsert(toLiveBlock({ ...neighbor, sort_order: currentOrder }));
      onNotify('Block order updated.');
    } catch (error) {
      onNotify(`Reorder failed: ${errorMessage(error)}`, 'error');
    } finally {
      setReordering(false);
    }
  };

  const textField = (
    label: string,
    key: keyof StudioBlock,
    opts: { bn?: boolean; mono?: boolean; placeholder?: string; required?: boolean } = {}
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
      </div>
    ) : null;

  const linesField = (label: string, key: 'deliverables_en' | 'deliverables_bn', bn = false) =>
    draft ? (
      <div>
        <label className="block text-xs text-zinc-400">{label}</label>
        <textarea
          rows={3}
          value={(draft[key] ?? []).join('\n')}
          onChange={(e) => setDraft({ ...draft, [key]: e.target.value.split('\n') })}
          placeholder="One deliverable per line"
          className={`${inputCls}${bn ? ' font-bangla' : ''}`}
        />
      </div>
    ) : null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Engine & Tracks</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Manage <code className="font-mono text-zinc-300">studio_blocks</code>. Warning:
            only <strong className="text-zinc-200">Execution Track</strong> blocks are visible
            on the site (the open founding-partner roles on the homepage) — Thesis, Engine and
            Hero Metric blocks are saved but not shown anywhere yet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft(createEmptyBlock(Math.max(0, ...blocks.map((b) => b.sort_order)) + 1));
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-4 py-2 text-xs font-semibold text-[#050505]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Add Block</span>
        </button>
      </div>

      {/* Section Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'execution_track', 'engine', 'thesis', 'hero_metric'] as const).map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectionFilter(sec)}
            className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              sectionFilter === sec
                ? 'border-[#C6FF00]/50 bg-[#C6FF00]/10 text-[#C6FF00]'
                : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-[#F5F5F7]'
            }`}
          >
            {sec === 'all' ? 'All Sections' : SECTION_LABELS[sec]}
          </button>
        ))}
      </div>

      {/* Add / Edit Drawer Form */}
      {draft && (
        <form
          onSubmit={handleSave}
          className="obsidian-glass obsidian-glass-rim space-y-4 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
              {isNew ? 'New Studio Block' : `Edit: ${draft.title_en}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="glass-icon-box"
              aria-label="Close editor"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-400">Section</label>
              <select
                value={draft.section}
                onChange={(e) =>
                  setDraft({ ...draft, section: e.target.value as StudioBlockSection })
                }
                className={inputCls}
              >
                <option value="execution_track">Execution Track (shown on homepage)</option>
                <option value="engine">Engine Stage (not shown on site)</option>
                <option value="thesis">Thesis (not shown on site)</option>
                <option value="hero_metric">Hero Metric (not shown on site)</option>
              </select>
            </div>
            {textField('Step #', 'step_number', { mono: true })}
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {textField('Kicker (EN)', 'kicker_en', { placeholder: 'Small label above the title' })}
            {textField('Kicker (BN)', 'kicker_bn', { bn: true })}
            {textField('Title (EN) *', 'title_en', { required: true })}
            {textField('Title (BN)', 'title_bn', { bn: true })}
            <div>
              <label className="block text-xs text-zinc-400">Body (EN)</label>
              <textarea
                rows={3}
                value={draft.body_en}
                onChange={(e) => setDraft({ ...draft, body_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Body (BN)</label>
              <textarea
                rows={3}
                value={draft.body_bn}
                onChange={(e) => setDraft({ ...draft, body_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-3 sm:grid-cols-3">
            {textField('Metric Value', 'metric_value', {
              mono: true,
              placeholder: 'Real numbers only — or leave empty',
            })}
            {textField('Metric Unit (EN)', 'metric_unit_en')}
            {textField('Metric Unit (BN)', 'metric_unit_bn', { bn: true })}
            {textField('Duration (EN)', 'duration_en', { placeholder: 'e.g. Ongoing' })}
            {textField('Duration (BN)', 'duration_bn', { bn: true })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {linesField('Deliverables (EN) — one per line', 'deliverables_en')}
            {linesField('Deliverables (BN) — one per line', 'deliverables_bn', true)}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={draft.is_active !== false}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#C6FF00]"
              />
              <span>Active (only Execution Track blocks show on the site)</span>
            </label>

            <div className="flex items-center gap-2">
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
                <span>{saving ? 'Saving...' : 'Save Block'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-3">
        {visibleBlocks.map((block, index) => {
          const active = block.is_active !== false;
          return (
            <div
              key={block.id}
              className="obsidian-glass flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                  <span className="text-[#C6FF00]">{SECTION_LABELS[block.section]}</span>
                  <span>·</span>
                  <span>#{block.step_number}</span>
                  <span>·</span>
                  <span className={active ? 'text-zinc-300' : 'text-amber-400'}>
                    {active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="mt-1 truncate font-display text-sm font-semibold text-[#F5F5F7] sm:text-base">
                  {block.title_en}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{block.body_en}</p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleActive(block)}
                  className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#C6FF00]/35 bg-[#C6FF00]/10 text-[#C6FF00]'
                      : 'border-white/[0.1] text-zinc-400'
                  }`}
                >
                  {active ? 'Active' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(index, -1)}
                  disabled={index === 0 || reordering}
                  aria-label="Move block up"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(index, 1)}
                  disabled={index === visibleBlocks.length - 1 || reordering}
                  aria-label="Move block down"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setDraft(toLiveBlock(block));
                  }}
                  aria-label={`Edit ${block.title_en}`}
                  className="glass-icon-box"
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfirmDelete(block.title_en, async () => {
                      await onDelete(block.id);
                      onNotify('Studio block deleted.');
                    })
                  }
                  aria-label={`Delete ${block.title_en}`}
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
