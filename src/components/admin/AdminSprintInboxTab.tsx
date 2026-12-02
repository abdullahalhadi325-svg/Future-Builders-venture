import React, { useMemo, useState } from 'react';
import { ExternalLink, Trash2, UserPlus } from 'lucide-react';
import type { ApplicationStatus, SprintApplication } from '../../types/studio';

interface AdminSprintInboxTabProps {
  applications: SprintApplication[];
  onUpdateStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onPromoteToTeam: (application: SprintApplication) => Promise<void>;
  onNotify: (message: string) => void;
}

const SPRINT_STATUSES: ApplicationStatus[] = [
  'Pending',
  '10-Min Call',
  '7-Day Sprint',
  'Promoted',
  'Rejected',
];

function normalizeSprintStatus(status: ApplicationStatus): ApplicationStatus {
  switch (status) {
    case 'new':
      return 'Pending';
    case 'reviewing':
      return '10-Min Call';
    case 'shortlisted':
      return '7-Day Sprint';
    case 'archived':
      return 'Rejected';
    default:
      return status;
  }
}

export function AdminSprintInboxTab({
  applications,
  onUpdateStatus,
  onDelete,
  onConfirmDelete,
  onPromoteToTeam,
  onNotify,
}: AdminSprintInboxTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return applications;
    return applications.filter((app) => normalizeSprintStatus(app.status) === statusFilter);
  }, [applications, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="obsidian-glass obsidian-glass-rim flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F5F7]">Sprint Inbox</h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Review <code className="font-mono text-zinc-300">sprint_applications</code>, advance stages, or promote graduates directly to Team Members.
          </p>
        </div>
        <span className="font-mono text-xs text-[#C6FF00] tabular-nums">
          {applications.length} Total
        </span>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
            statusFilter === 'all'
              ? 'border-[#C6FF00]/50 bg-[#C6FF00]/10 text-[#C6FF00]'
              : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-[#F5F5F7]'
          }`}
        >
          All
        </button>
        {SPRINT_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === st
                ? 'border-[#C6FF00]/50 bg-[#C6FF00]/10 text-[#C6FF00]'
                : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-[#F5F5F7]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="obsidian-glass rounded-2xl p-10 text-center text-sm text-zinc-400">
          No sprint applications match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const normalized = normalizeSprintStatus(app.status);
            return (
              <article
                key={app.id}
                className="obsidian-glass obsidian-glass-rim rounded-2xl p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                      <span className="text-[#C6FF00]">{app.track_name}</span>
                      <span>·</span>
                      <span>{app.daily_commitment}</span>
                      <span>·</span>
                      <span className="tabular-nums">{app.whatsapp_number}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-[#F5F5F7]">
                      {app.full_name}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={normalized}
                      aria-label={`Evaluation stage for ${app.full_name}`}
                      onChange={async (e) => {
                        const next = e.target.value as ApplicationStatus;
                        await onUpdateStatus(app.id, next);
                        onNotify(`Status updated to ${next}.`);
                      }}
                      className="min-h-[36px] rounded-xl border border-white/[0.12] bg-[#09090B] px-3 py-1.5 font-mono text-xs text-[#C6FF00] focus:border-[#C6FF00] focus:outline-none"
                    >
                      {SPRINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onPromoteToTeam(app)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#C6FF00] px-3.5 py-1.5 text-xs font-semibold text-[#050505] transition-opacity hover:opacity-90"
                    >
                      <UserPlus className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Promote to Team</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onConfirmDelete(app.full_name, async () => {
                          await onDelete(app.id);
                          onNotify('Application deleted.');
                        })
                      }
                      aria-label={`Delete application from ${app.full_name}`}
                      className="glass-icon-box hover:!text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-300">{app.proof_of_work}</p>

                {app.portfolio_url && (
                  <a
                    href={app.portfolio_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400 transition-colors hover:text-[#C6FF00]"
                  >
                    <span className="truncate">{app.portfolio_url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                  </a>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
