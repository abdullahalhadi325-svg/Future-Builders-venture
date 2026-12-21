import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useStudioData } from '../context/StudioDataContext';
import { useSEO } from '../hooks/useSEO';
import { BrandMark } from '../components/BrandMark';
import { GlassSkeleton } from '../components/GlassSkeleton';
import { ConfirmDialog } from '../components/admin/ConfirmDialog';
import { AdminSiteTab } from '../components/admin/AdminSiteTab';
import { AdminBlocksTab } from '../components/admin/AdminBlocksTab';
import { AdminPanelsTab } from '../components/admin/AdminPanelsTab';
import { AdminMembersTab } from '../components/admin/AdminMembersTab';
import { AdminVenturesTab } from '../components/admin/AdminVenturesTab';

// Only this account may use the CMS. This is a UI gate — the real
// protection is Supabase RLS/auth on the server side.
const ADMIN_EMAIL = 'abdullahalhadi325@gmail.com';

type AdminTabId = 'site' | 'blocks' | 'panels' | 'members' | 'ventures';
export type ToastKind = 'success' | 'error';

interface PendingConfirm {
  label: string;
  action: () => Promise<void>;
}

interface ToastState {
  message: string;
  kind: ToastKind;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Nothing was saved.';
}

export function Admin() {
  useSEO('Studio CMS — Future Builders Venture Studio (FBVS)', 'Protected studio operations CMS.', {
    path: '/admin',
    noIndex: true,
  });

  const {
    data,
    loading,
    sourceMode,
    syncNotice,
    blockedTables,
    savesBlocked,
    retryLoad,
    refreshData,
    updateSiteSettings,
    upsertStudioBlock,
    deleteStudioBlock,
    upsertTeamPanel,
    deleteTeamPanel,
    upsertTeamMember,
    deleteTeamMember,
    upsertVenture,
    deleteVenture,
    resetLocalData,
  } = useStudioData();

  // Supabase Auth State (enforced whenever Supabase env vars are configured)
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // CMS UI State
  const [activeTab, setActiveTab] = useState<AdminTabId>('site');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingConfirm | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data: sessionData }) => {
        if (mounted) {
          setSession(sessionData.session ?? null);
          setAuthChecking(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setSession(null);
          setAuthChecking(false);
        }
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setAuthChecking(false);
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    setToast({ message, kind });
    toastTimer.current = window.setTimeout(
      () => {
        setToast((current) => (current?.message === message ? null : current));
      },
      kind === 'error' ? 6000 : 2800
    );
  }, []);

  // In local mode (no Supabase configured) a tab "save" only writes to
  // this browser — the toast must say so instead of implying publish.
  const notifyFromTab = useCallback(
    (message: string, kind: ToastKind = 'success') => {
      if (!isSupabaseConfigured && kind === 'success' && !message.includes('local only')) {
        showToast(`${message} (local only — not published)`, kind);
      } else {
        showToast(message, kind);
      }
    },
    [showToast]
  );

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setPassword('');
      const signedInEmail = signInData.user?.email?.trim().toLowerCase();
      if (signedInEmail !== ADMIN_EMAIL) {
        // Signed in, but not the operator account — the not-authorized
        // screen below takes over; do not claim CMS access.
        setAuthError(null);
        return;
      }
      await refreshData();
      showToast('Signed in to Future Builders CMS.');
    } catch (error) {
      setAuthError(errorMessage(error));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSession(null);
      showToast('Signed out.');
    } catch (error) {
      showToast(`Sign out failed: ${errorMessage(error)}`, 'error');
    }
  };

  const handleConfirmDelete = useCallback((label: string, action: () => Promise<void>) => {
    setPendingDelete({ label, action });
  }, []);

  const executeConfirmedDelete = async () => {
    if (!pendingDelete) return;
    const { action } = pendingDelete;
    setPendingDelete(null);
    try {
      await action();
    } catch (error) {
      showToast(`Delete failed: ${errorMessage(error)}`, 'error');
    }
  };

  const handleResetSeed = () => {
    try {
      resetLocalData();
      showToast('Local seed dataset restored (local only — not published).');
    } catch (error) {
      showToast(`Reset failed: ${errorMessage(error)}`, 'error');
    }
  };

  if (authChecking || loading) {
    return <GlassSkeleton variant="admin" />;
  }

  // Protected Auth Gate when Supabase is configured (NO public signup)
  if (isSupabaseConfigured && !session) {
    return (
      <div className="relative z-10 mx-auto flex min-h-[82vh] max-w-md items-center px-4 pt-28 pb-16">
        <form
          onSubmit={handleSignIn}
          className="obsidian-glass obsidian-glass-rim w-full rounded-2xl p-6 sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
            <div className="flex items-center gap-3">
              <BrandMark size={32} />
              <div>
                <p className="font-display text-sm font-semibold text-[#F5F5F7]">
                  Future Builders CMS
                </p>
                <p className="font-mono text-[11px] text-zinc-500">Operator Sign-In Only</p>
              </div>
            </div>
            <span className="glass-icon-box" aria-hidden="true">
              <Lock className="h-4 w-4" strokeWidth={1.5} />
            </span>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-zinc-300">
                Operator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@studio.com"
                className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-300">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F5F5F7] placeholder-zinc-600 focus:border-[#C6FF00] focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-amber-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#C6FF00] px-5 py-2.5 text-sm font-semibold text-[#050505] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {signingIn ? 'Authenticating...' : 'Sign In to Studio CMS'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Signed in, but not the operator account.
  const sessionEmail = session?.user?.email?.trim().toLowerCase() ?? '';
  if (isSupabaseConfigured && session && sessionEmail !== ADMIN_EMAIL) {
    return (
      <div className="relative z-10 mx-auto flex min-h-[82vh] max-w-md items-center px-4 pt-28 pb-16">
        <div
          role="alert"
          className="obsidian-glass obsidian-glass-rim w-full rounded-2xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="glass-icon-box" aria-hidden="true">
              <Lock className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <h1 className="font-display text-base font-semibold text-[#F5F5F7]">
              Not authorized
            </h1>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400">
            This account ({session.user.email}) does not have access to the FBVS CMS. Sign out and
            sign in with the operator account.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#C6FF00] px-5 py-2.5 text-sm font-semibold text-[#050505] transition-opacity hover:opacity-90"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span>Sign Out</span>
          </button>
        </div>
        {renderToast(toast)}
      </div>
    );
  }

  const tabs: {
    id: AdminTabId;
    label: string;
    icon: React.ElementType;
    count?: number;
  }[] = [
    { id: 'site', label: 'Site & Links', icon: Settings },
    { id: 'blocks', label: 'Engine & Tracks', icon: Layers, count: data.studio_blocks.length },
    { id: 'panels', label: 'Team Panels', icon: LayoutGrid, count: data.team_panels.length },
    { id: 'members', label: 'Team Members', icon: Users, count: data.team_members.length },
    { id: 'ventures', label: 'Ventures', icon: Sparkles, count: data.ventures.length },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 pt-24 pb-24 sm:px-6 sm:pt-28 lg:px-8">
      {/* Admin Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400">
            <span>Future Builders Venture Studio (FBVS)</span>
            <span>·</span>
            <span className={sourceMode === 'supabase' ? 'text-[#C6FF00]' : 'text-zinc-300'}>
              {sourceMode === 'supabase'
                ? 'Supabase Live Sync'
                : 'Local only — not published'}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
            Studio CMS
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={handleResetSeed}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-[#F5F5F7]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Reset Seed</span>
            </button>
          )}

          {isSupabaseConfigured && session && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-[#C6FF00]/45 hover:text-[#C6FF00]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {!isSupabaseConfigured && (
        <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-200" role="alert">
          Local only — Supabase is not configured, so every save here is stored in this
          browser only and is <strong>not published</strong> to the live site. Other
          visitors will not see these changes.
        </div>
      )}

      {syncNotice && (
        <div className="mt-4 rounded-xl border border-white/[0.1] bg-white/[0.03] px-4 py-3 text-xs text-zinc-300">
          {syncNotice}
        </div>
      )}

      {savesBlocked && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs text-amber-200" role="alert">
          <span>Saves blocked for: {blockedTables.join(', ')} — live content didn't load, so seed data can't overwrite it.</span>
          <button type="button" onClick={() => void retryLoad()} className="inline-flex min-h-[44px] items-center rounded-lg border border-amber-300/50 px-3 font-semibold text-amber-100">Retry load</button>
        </div>
      )}

      {/* Mobile-First Horizontal Scrollable Tab Bar */}
      <nav
        aria-label="Mobile CMS Tabs"
        className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 lg:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#C6FF00] bg-[#C6FF00] text-[#050505]'
                  : 'border-white/[0.1] bg-white/[0.03] text-zinc-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="font-mono text-[11px] tabular-nums opacity-80">{tab.count}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop Sidebar + Main Tab Viewport */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <nav
            aria-label="Desktop CMS Tabs"
            className="obsidian-glass obsidian-glass-rim sticky top-24 space-y-1 rounded-2xl p-3"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#C6FF00] text-[#050505]'
                      : 'text-zinc-300 hover:bg-white/[0.04] hover:text-[#F5F5F7]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                    <span>{tab.label}</span>
                  </span>
                  {typeof tab.count === 'number' && (
                    <span className="font-mono text-[11px] tabular-nums opacity-80">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="lg:col-span-9">
          {activeTab === 'site' && (
            <AdminSiteTab
              settings={data.site_settings}
              onSave={updateSiteSettings}
              onNotify={notifyFromTab}
            />
          )}

          {activeTab === 'blocks' && (
            <AdminBlocksTab
              blocks={data.studio_blocks}
              onUpsert={upsertStudioBlock}
              onDelete={deleteStudioBlock}
              onConfirmDelete={handleConfirmDelete}
              onNotify={notifyFromTab}
            />
          )}

          {activeTab === 'panels' && (
            <AdminPanelsTab
              panels={data.team_panels}
              onUpsert={upsertTeamPanel}
              onDelete={deleteTeamPanel}
              onConfirmDelete={handleConfirmDelete}
              onNotify={notifyFromTab}
            />
          )}

          {activeTab === 'members' && (
            <AdminMembersTab
              members={data.team_members}
              panels={data.team_panels}
              onUpsert={upsertTeamMember}
              onDelete={deleteTeamMember}
              onConfirmDelete={handleConfirmDelete}
              onNotify={notifyFromTab}
            />
          )}

          {activeTab === 'ventures' && (
            <AdminVenturesTab
              ventures={data.ventures}
              onUpsert={upsertVenture}
              onDelete={deleteVenture}
              onConfirmDelete={handleConfirmDelete}
              onNotify={notifyFromTab}
            />
          )}
        </section>
      </div>

      {/* Destructive Action Confirmation Dialog */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Confirm Permanent Deletion"
        description={`Are you sure you want to delete "${pendingDelete?.label ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        onConfirm={executeConfirmedDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {renderToast(toast)}
    </div>
  );
}

function renderToast(toast: ToastState | null) {
  const isError = toast?.kind === 'error';
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key="admin-toast"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.18 }}
          role={isError ? 'alert' : 'status'}
          className={`fixed right-4 bottom-5 left-4 z-50 mx-auto flex max-w-sm items-center gap-2.5 rounded-xl border bg-[#0B0B0D]/95 px-4 py-3 text-xs font-medium text-[#F5F5F7] backdrop-blur-md sm:right-6 sm:left-auto ${
            isError ? 'border-red-500/50' : 'border-[#C6FF00]/40'
          }`}
        >
          {isError ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" strokeWidth={1.75} />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C6FF00]" strokeWidth={1.75} />
          )}
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Admin;
