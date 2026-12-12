import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { SEED_STUDIO_DATA } from '../data/seedData';
import type {
  ApplicationStatus,
  ApplicationTrack,
  DailyCommitment,
  DataSourceMode,
  SiteSettings,
  SprintApplication,
  StudioApplication,
  StudioBlock,
  StudioDataset,
  TeamMember,
  TeamPanel,
  Venture,
} from '../types/studio';

const LOCAL_CMS_STORAGE_KEY = 'fbv_studio_cms_v4';

interface SubmitApplicationInput {
  track: ApplicationTrack;
  full_name: string;
  email: string;
  profile_url: string;
  pitch: string;
}

export interface SubmitSprintApplicationInput {
  full_name: string;
  whatsapp_number: string;
  portfolio_url: string;
  track_id: string;
  track_name: string;
  daily_commitment: DailyCommitment;
  proof_of_work: string;
}

interface StudioDataContextValue {
  data: StudioDataset;
  loading: boolean;
  sourceMode: DataSourceMode;
  syncNotice: string | null;
  refreshData: () => Promise<void>;
  updateSiteSettings: (next: SiteSettings) => Promise<void>;
  upsertStudioBlock: (block: StudioBlock) => Promise<void>;
  deleteStudioBlock: (id: string) => Promise<void>;
  upsertVenture: (venture: Venture) => Promise<void>;
  deleteVenture: (id: string) => Promise<void>;
  upsertTeamPanel: (panel: TeamPanel) => Promise<void>;
  deleteTeamPanel: (id: string) => Promise<void>;
  upsertTeamMember: (member: TeamMember) => Promise<void>;
  deleteTeamMember: (id: string) => Promise<void>;
  submitApplication: (input: SubmitApplicationInput) => Promise<StudioApplication>;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  submitSprintApplication: (input: SubmitSprintApplicationInput) => Promise<SprintApplication>;
  updateSprintApplicationStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  deleteSprintApplication: (id: string) => Promise<void>;
  resetLocalData: () => void;
}

const StudioDataContext = createContext<StudioDataContextValue | undefined>(undefined);

function loadLocalDataset(): StudioDataset {
  try {
    const raw = window.localStorage.getItem(LOCAL_CMS_STORAGE_KEY);
    if (!raw) {
      return SEED_STUDIO_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<StudioDataset>;
    return {
      site_settings: { ...SEED_STUDIO_DATA.site_settings, ...(parsed.site_settings ?? {}) },
      studio_blocks: Array.isArray(parsed.studio_blocks)
        ? parsed.studio_blocks
        : SEED_STUDIO_DATA.studio_blocks,
      team_panels: Array.isArray(parsed.team_panels)
        ? parsed.team_panels
        : SEED_STUDIO_DATA.team_panels,
      team_members: Array.isArray(parsed.team_members)
        ? parsed.team_members
        : SEED_STUDIO_DATA.team_members,
      ventures: Array.isArray(parsed.ventures)
        ? parsed.ventures
        : SEED_STUDIO_DATA.ventures,
      applications: Array.isArray(parsed.applications)
        ? parsed.applications
        : SEED_STUDIO_DATA.applications,
      sprint_applications: Array.isArray(parsed.sprint_applications)
        ? parsed.sprint_applications
        : SEED_STUDIO_DATA.sprint_applications,
    };
  } catch {
    return SEED_STUDIO_DATA;
  }
}

function saveLocalDataset(dataset: StudioDataset): void {
  try {
    window.localStorage.setItem(LOCAL_CMS_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota exceptions
  }
}

export function StudioDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StudioDataset>(SEED_STUDIO_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('local');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const hydrateData = useCallback(async () => {
    setLoading(true);
    setSyncNotice(null);

    if (!isSupabaseConfigured || !supabase) {
      // Brief non-blocking frame so Liquid Glass skeletons render smoothly without layout pop
      await new Promise((resolve) => window.setTimeout(resolve, 220));
      const localData = loadLocalDataset();
      setData(localData);
      setSourceMode('local');
      setLoading(false);
      return;
    }

    try {
      const [settingsRes, blocksRes, panelsRes, membersRes, venturesRes, appsRes, sprintAppsRes] =
        await Promise.all([
          supabase.from('site_settings').select('*').limit(1),
          supabase.from('studio_blocks').select('*').order('sort_order', { ascending: true }),
          supabase.from('team_panels').select('*').order('sort_order', { ascending: true }),
          supabase.from('team_members').select('*').order('sort_order', { ascending: true }),
          supabase.from('ventures').select('*').order('sort_order', { ascending: true }),
          supabase.from('applications').select('*').order('created_at', { ascending: false }),
          supabase.from('sprint_applications').select('*').order('created_at', { ascending: false }),
        ]);

      const fatalError =
        settingsRes.error && blocksRes.error && panelsRes.error && membersRes.error && venturesRes.error;

      if (fatalError) {
        const localData = loadLocalDataset();
        setData(localData);
        setSourceMode('local');
        setSyncNotice('Supabase connected, using local seed until tables are provisioned.');
        setLoading(false);
        return;
      }

      const fallback = loadLocalDataset();
      const hydrated: StudioDataset = {
        site_settings:
          !settingsRes.error && settingsRes.data && settingsRes.data.length > 0
            ? { ...fallback.site_settings, ...(settingsRes.data[0] as SiteSettings) }
            : fallback.site_settings,
        studio_blocks:
          !blocksRes.error && Array.isArray(blocksRes.data)
            ? (blocksRes.data as StudioBlock[])
            : fallback.studio_blocks,
        team_panels:
          !panelsRes.error && Array.isArray(panelsRes.data)
            ? (panelsRes.data as TeamPanel[])
            : fallback.team_panels,
        team_members:
          !membersRes.error && Array.isArray(membersRes.data)
            ? (membersRes.data as TeamMember[])
            : fallback.team_members,
        ventures:
          !venturesRes.error && Array.isArray(venturesRes.data)
            ? (venturesRes.data as Venture[])
            : fallback.ventures,
        applications:
          !appsRes.error && Array.isArray(appsRes.data)
            ? (appsRes.data as StudioApplication[])
            : fallback.applications,
        sprint_applications:
          !sprintAppsRes.error && Array.isArray(sprintAppsRes.data)
            ? (sprintAppsRes.data as SprintApplication[])
            : fallback.sprint_applications,
      };

      setData(hydrated);
      setSourceMode('supabase');
    } catch {
      const localData = loadLocalDataset();
      setData(localData);
      setSourceMode('local');
      setSyncNotice('Supabase unreachable; serving resilient local studio dataset.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrateData();

    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        void hydrateData();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [hydrateData]);

  const commitLocal = useCallback((updater: (prev: StudioDataset) => StudioDataset) => {
    setData((prev) => {
      const next = updater(prev);
      saveLocalDataset(next);
      return next;
    });
  }, []);

  const updateSiteSettings = useCallback(
    async (next: SiteSettings) => {
      commitLocal((prev) => ({ ...prev, site_settings: next }));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('site_settings').upsert(next); if (error) throw new Error(`site_settings save failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const upsertStudioBlock = useCallback(
    async (block: StudioBlock) => {
      commitLocal((prev) => {
        const exists = prev.studio_blocks.some((b) => b.id === block.id);
        const updated = exists
          ? prev.studio_blocks.map((b) => (b.id === block.id ? block : b))
          : [...prev.studio_blocks, block];
        return {
          ...prev,
          studio_blocks: updated.sort((a, b) => a.sort_order - b.sort_order),
        };
      });
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('studio_blocks').upsert(block); if (error) throw new Error(`studio_blocks save failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const deleteStudioBlock = useCallback(
    async (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        studio_blocks: prev.studio_blocks.filter((b) => b.id !== id),
      }));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('studio_blocks').delete().eq('id', id); if (error) throw new Error(`studio_blocks delete failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const upsertVenture = useCallback(
    async (venture: Venture) => {
      commitLocal((prev) => {
        const exists = prev.ventures.some((v) => v.id === venture.id);
        const updated = exists
          ? prev.ventures.map((v) => (v.id === venture.id ? venture : v))
          : [...prev.ventures, venture];
        return {
          ...prev,
          ventures: updated.sort((a, b) => a.sort_order - b.sort_order),
        };
      });
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('ventures').upsert(venture); if (error) throw new Error(`ventures save failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const deleteVenture = useCallback(
    async (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        ventures: prev.ventures.filter((v) => v.id !== id),
      }));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('ventures').delete().eq('id', id); if (error) throw new Error(`ventures delete failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const upsertTeamPanel = useCallback(
    async (panel: TeamPanel) => {
      commitLocal((prev) => {
        const exists = prev.team_panels.some((p) => p.id === panel.id);
        const updated = exists
          ? prev.team_panels.map((p) => (p.id === panel.id ? panel : p))
          : [...prev.team_panels, panel];
        return {
          ...prev,
          team_panels: updated.sort((a, b) => a.sort_order - b.sort_order),
        };
      });
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('team_panels').upsert(panel); if (error) throw new Error(`team_panels save failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const deleteTeamPanel = useCallback(
    async (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        team_panels: prev.team_panels.filter((p) => p.id !== id),
      }));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('team_panels').delete().eq('id', id); if (error) throw new Error(`team_panels delete failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const upsertTeamMember = useCallback(
    async (member: TeamMember) => {
      commitLocal((prev) => {
        const exists = prev.team_members.some((m) => m.id === member.id);
        const updated = exists
          ? prev.team_members.map((m) => (m.id === member.id ? member : m))
          : [...prev.team_members, member];
        return {
          ...prev,
          team_members: updated.sort((a, b) => a.sort_order - b.sort_order),
        };
      });
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('team_members').upsert(member); if (error) throw new Error(`team_members save failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const deleteTeamMember = useCallback(
    async (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        team_members: prev.team_members.filter((m) => m.id !== id),
      }));
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('team_members').delete().eq('id', id); if (error) throw new Error(`team_members delete failed: ${error.message}`);
      }
    },
    [commitLocal, sourceMode]
  );

  const submitApplication = useCallback(
    async (input: SubmitApplicationInput): Promise<StudioApplication> => {
      const record: StudioApplication = {
        id: `app-${Date.now()}`,
        track: input.track,
        full_name: input.full_name.trim(),
        email: input.email.trim(),
        profile_url: input.profile_url.trim(),
        pitch: input.pitch.trim(),
        status: 'new',
        created_at: new Date().toISOString(),
      };
      commitLocal((prev) => ({
        ...prev,
        applications: [record, ...prev.applications],
      }));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('applications').insert(record);
      }
      return record;
    },
    [commitLocal, sourceMode]
  );

  const updateApplicationStatus = useCallback(
    async (id: string, status: ApplicationStatus) => {
      commitLocal((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === id ? { ...app, status } : app
        ),
      }));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('applications').update({ status }).eq('id', id);
      }
    },
    [commitLocal, sourceMode]
  );

  const submitSprintApplication = useCallback(
    async (input: SubmitSprintApplicationInput): Promise<SprintApplication> => {
      const record: SprintApplication = {
        id: `sprint-${Date.now()}`,
        full_name: input.full_name.trim(),
        whatsapp_number: input.whatsapp_number.trim(),
        portfolio_url: input.portfolio_url.trim(),
        track_id: input.track_id,
        track_name: input.track_name,
        daily_commitment: input.daily_commitment,
        proof_of_work: input.proof_of_work.trim(),
        status: 'new',
        created_at: new Date().toISOString(),
      };

      commitLocal((prev) => ({
        ...prev,
        sprint_applications: [record, ...prev.sprint_applications],
      }));

      if (supabase) {
        try {
          await supabase.from('sprint_applications').insert(record);
        } catch {
          // Local copy already persisted cleanly
        }
      }

      const token = data.site_settings.telegram_bot_token?.trim();
      const chatId = data.site_settings.telegram_chat_id?.trim();
      if (token && chatId) {
        const message = [
          'New 7-Day Sprint Evaluation Application',
          `Name: ${record.full_name}`,
          `WhatsApp: ${record.whatsapp_number}`,
          `Track: ${record.track_name}`,
          `Commitment: ${record.daily_commitment}`,
          `Portfolio: ${record.portfolio_url}`,
          `Proof of Work: ${record.proof_of_work}`,
        ].join('\n');

        try {
          await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: message,
            }),
          });
        } catch {
          // Fail silently if blocked by CORS or network so submission always succeeds
        }
      }

      return record;
    },
    [commitLocal, data.site_settings.telegram_bot_token, data.site_settings.telegram_chat_id]
  );

  const updateSprintApplicationStatus = useCallback(
    async (id: string, status: ApplicationStatus) => {
      commitLocal((prev) => ({
        ...prev,
        sprint_applications: prev.sprint_applications.map((app) =>
          app.id === id ? { ...app, status } : app
        ),
      }));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('sprint_applications').update({ status }).eq('id', id);
      }
    },
    [commitLocal, sourceMode]
  );

  const deleteSprintApplication = useCallback(
    async (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        sprint_applications: prev.sprint_applications.filter((app) => app.id !== id),
      }));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('sprint_applications').delete().eq('id', id);
      }
    },
    [commitLocal, sourceMode]
  );

  const resetLocalData = useCallback(() => {
    try {
      window.localStorage.removeItem(LOCAL_CMS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setData(SEED_STUDIO_DATA);
  }, []);

  const value = useMemo<StudioDataContextValue>(
    () => ({
      data,
      loading,
      sourceMode,
      syncNotice,
      refreshData: hydrateData,
      updateSiteSettings,
      upsertStudioBlock,
      deleteStudioBlock,
      upsertVenture,
      deleteVenture,
      upsertTeamPanel,
      deleteTeamPanel,
      upsertTeamMember,
      deleteTeamMember,
      submitApplication,
      updateApplicationStatus,
      submitSprintApplication,
      updateSprintApplicationStatus,
      deleteSprintApplication,
      resetLocalData,
    }),
    [
      data,
      loading,
      sourceMode,
      syncNotice,
      hydrateData,
      updateSiteSettings,
      upsertStudioBlock,
      deleteStudioBlock,
      upsertVenture,
      deleteVenture,
      upsertTeamPanel,
      deleteTeamPanel,
      upsertTeamMember,
      deleteTeamMember,
      submitApplication,
      updateApplicationStatus,
      submitSprintApplication,
      updateSprintApplicationStatus,
      deleteSprintApplication,
      resetLocalData,
    ]
  );

  return <StudioDataContext.Provider value={value}>{children}</StudioDataContext.Provider>;
}

export function useStudioData(): StudioDataContextValue {
  const ctx = useContext(StudioDataContext);
  if (!ctx) {
    throw new Error('useStudioData must be used within a StudioDataProvider');
  }
  return ctx;
}
