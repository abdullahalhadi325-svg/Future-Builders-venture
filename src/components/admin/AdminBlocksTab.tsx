import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import type { StudioBlock, StudioBlockSection } from '../../types/studio';

interface AdminBlocksTabProps {
  blocks: StudioBlock[];
  onUpsert: (block: StudioBlock) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onNotify: (message: string) => void;
}

const SECTION_LABELS: Record<StudioBlockSection, string> = {
  thesis: 'Thesis',
  engine: 'Engine Stage',
  execution_track: 'Execution Track',
  hero_metric: 'Hero Metric',
};

const inputCls =
  'mt-1 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none';

function createEmptyBlock(sortOrder: number): StudioBlock {
  return {
    id: `block-${Date.now()}`,
    section: 'execution_track',
    step_number: String(sortOrder).padStart(2, '0'),
    kicker_en: 'Execution Track',
    kicker_bn: 'এক্সিকিউশন ট্র্যাক',
    title_en: '',
    title_bn: '',
    body_en: '',
    body_bn: '',
    cta_label_en: '',
    cta_label_bn: '',
    cta_href: '',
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
    await onUpsert({
      ...draft,
      title_en: draft.title_en.trim(),
      title_bn: draft.title_bn.trim() || draft.title_en.trim(),
      body_en: draft.body_en.trim(),
      body_bn: draft.body_bn.trim() || draft.body_en.trim(),
    });
    setDraft(null);
    setIsNew(false);
    onNotify(isNew ? 'Studio block created.' : 'Studio block updated.');
  };

  const handleToggleActive = async (block: StudioBlock) => {
    const nextActive = block.is_active === false;
    await onUpsert({ ...block, is_active: nextActive });
    onNotify(nextActive ? 'Block activated.' : 'Block set inactive.');
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= visibleBlocks.length) return;
    const current = visibleBlocks[index];
    const neighbor = visibleBlocks[targetIndex];
    const currentOrder = current.sort_order;
    const neighborOrder = neighbor.sort_order === currentOrder ? currentOrder + direction : neighbor.sort_order;
    await onUpsert({ ...current, sort_order: neighborOrder });
    await onUpsert({ ...neighbor, sort_order: currentOrder });
    onNotify('Block order updated.');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Engine & Tracks</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Manage <code className="font-mono text-zinc-300">studio_blocks</code> (Thesis, Engine, Tracks, Metrics).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft(createEmptyBlock(blocks.length + 1));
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
                <option value="execution_track">Execution Track</option>
                <option value="engine">Engine Stage</option>
                <option value="thesis">Thesis</option>
                <option value="hero_metric">Hero Metric</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Step #</label>
              <input
                type="text"
                value={draft.step_number}
                onChange={(e) => setDraft({ ...draft, step_number: e.target.value })}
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
              <label className="block text-xs text-zinc-400">Title (EN) *</label>
              <input
                type="text"
                required
                value={draft.title_en}
                onChange={(e) => setDraft({ ...draft, title_en: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Title (BN)</label>
              <input
                type="text"
                value={draft.title_bn}
                onChange={(e) => setDraft({ ...draft, title_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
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
            <div>
              <label className="block text-xs text-zinc-400">CTA Label (EN)</label>
              <input
                type="text"
                value={draft.cta_label_en ?? ''}
                onChange={(e) => setDraft({ ...draft, cta_label_en: e.target.value })}
                placeholder="Optional CTA"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">CTA Label (BN)</label>
              <input
                type="text"
                value={draft.cta_label_bn ?? ''}
                onChange={(e) => setDraft({ ...draft, cta_label_bn: e.target.value })}
                className={`${inputCls} font-bangla`}
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">CTA Target URL</label>
              <input
                type="text"
                value={draft.cta_href ?? ''}
                onChange={(e) => setDraft({ ...draft, cta_href: e.target.value })}
                placeholder="/#apply-section"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={draft.is_active !== false}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#C6FF00]"
              />
              <span>Active (visible on site)</span>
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#C6FF00] px-5 py-1.5 text-xs font-semibold text-[#050505]"
              >
                <Save className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Save Block</span>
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
                  disabled={index === 0}
                  aria-label="Move block up"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(index, 1)}
                  disabled={index === visibleBlocks.length - 1}
                  aria-label="Move block down"
                  className="glass-icon-box disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setDraft(block);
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
