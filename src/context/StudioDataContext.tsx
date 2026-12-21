import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { SEED_STUDIO_DATA } from '../data/seedData';
import type {
  DataSourceMode,
  SiteSettings,
  StudioBlock,
  StudioDataset,
  TeamMember,
  TeamPanel,
  Venture,
} from '../types/studio';

// v5: older caches held applicant rows and legacy bot-token fields.
// Bumping the key (and purging the old ones) kills that stale data.
const LOCAL_CMS_STORAGE_KEY = 'fbv_studio_cms_v5';
const LEGACY_STORAGE_KEYS = [
  'fbv_studio_cms_v1',
  'fbv_studio_cms_v2',
  'fbv_studio_cms_v3',
  'fbv_studio_cms_v4',
];

type ContentTable =
  | 'site_settings'
  | 'studio_blocks'
  | 'team_panels'
  | 'team_members'
  | 'ventures';

/**
 * Columns that exist in the live database (verified against the
 * 2026-12-21 CMS backup), plus the three Google-Form URL columns added
 * by supabase/content-20261221.sql / setup.sql. Anything outside the
 * allowlist is never sent to Supabase: empty values are stripped
 * silently, a non-empty value throws so the admin sees exactly which
 * column is missing instead of a silent failed save.
 */
const TABLE_COLUMNS: Record<ContentTable, readonly string[]> = {
  site_settings: [
    'id', 'studio_name_en', 'studio_name_bn', 'status_badge_en', 'status_badge_bn',
    'tagline_en', 'tagline_bn', 'hero_headline_en', 'hero_headline_bn',
    'hero_subheadline_en', 'hero_subheadline_bn', 'cta_label_en', 'cta_label_bn',
    'cta_type', 'cta_href', 'secondary_cta_label_en', 'secondary_cta_label_bn',
    'secondary_cta_type', 'secondary_cta_href', 'hero_image_url',
    'hero_image_alt_en', 'hero_image_alt_bn', 'hero_card_caption_en',
    'hero_card_caption_bn', 'hero_card_sub_en', 'hero_card_sub_bn',
    'contact_email', 'location_en', 'location_bn', 'founder_quote_en',
    'founder_quote_bn', 'linkedin_url', 'x_url', 'github_url', 'facebook_url',
    'instagram_url', 'youtube_url', 'facebook_group_url',
    'whatsapp_community_url', 'discord_url',
    'enable_internal_form', 'external_form_url', 'base_form_url',
    'client_form_url', 'partner_form_url', 'apps_script_form_endpoint', 'footer_b2b_label_en',
    'footer_b2b_label_bn', 'footer_b2b_url',
  ],
  studio_blocks: [
    'id', 'section', 'step_number', 'kicker_en', 'kicker_bn', 'title_en',
    'title_bn', 'body_en', 'body_bn', 'metric_value', 'metric_unit_en',
    'metric_unit_bn', 'deliverables_en', 'deliverables_bn', 'duration_en',
    'duration_bn', 'sort_order', 'is_active',
  ],
  team_panels: [
    'id', 'slug', 'tier', 'hierarchy_tier', 'name_en', 'name_bn',
    'description_en', 'description_bn', 'sort_order',
  ],
  team_members: [
    'id', 'panel_id', 'tier', 'name_en', 'name_bn', 'role_en', 'role_bn',
    'stage_badge_en', 'stage_badge_bn', 'focus_en', 'focus_bn', 'bio_en',
    'bio_bn', 'avatar_url', 'initials', 'profile_slug', 'linkedin_url',
    'x_url', 'github_url', 'is_founder', 'sort_order',
  ],
  ventures: [
    'id', 'slug', 'name_en', 'name_bn', 'one_liner_en', 'one_liner_bn',
    'description_en', 'description_bn', 'category_en', 'category_bn',
    'status', 'traction_metric_en', 'traction_metric_bn',
    'distribution_channel_en', 'distribution_channel_bn', 'launch_year',
    'image_url', 'website_url', 'featured', 'sort_order',
  ],
};

/**
 * Columns actually present in the live DB, learned from hydrate
 * responses. Until a table hydrates, the allowlist above is assumed.
 * This is what catches "form URL typed in admin but the column was
 * never added to the live DB": the hydrated row has no such key.
 */
const knownColumns = new Map<ContentTable, Set<string>>();

function isEmptyValue(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    value === false ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** Drop legacy secret/applicant keys wherever they might still ride along. */
function stripLegacyKeys<T extends Record<string, unknown>>(row: T): T {
  const next = { ...row };
  for (const key of Object.keys(next)) {
    if (key.startsWith('telegram_bot') || key === 'telegram_chat_id') {
      delete next[key];
    }
  }
  return next;
}

function sanitizeSettings(settings: SiteSettings): SiteSettings {
  return stripLegacyKeys(settings as unknown as Record<string, unknown>) as unknown as SiteSettings;
}

/**
 * Build the row that is safe to upsert. Throws a clear, admin-readable
 * error when a non-empty value targets a column the live DB lacks.
 */
function prepareRow(table: ContentTable, row: Record<string, unknown>): Record<string, unknown> {
  const clean = stripLegacyKeys(row);
  const allowed = new Set(TABLE_COLUMNS[table]);
  const known = knownColumns.get(table);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(clean)) {
    if (value === undefined) continue;
    const inAllowlist = allowed.has(key);
    const inLiveDb = !known || known.has(key);
    if (inAllowlist && inLiveDb) {
      out[key] = value;
    } else if (!isEmptyValue(value)) {
      throw new Error(
        inAllowlist
          ? `Cannot save: the live database has no "${key}" column in ${table} yet. ` +
            'Run supabase/content-20261221.sql (or setup.sql) in the Supabase SQL editor, then save again.'
          : `Cannot save: "${key}" is not a ${table} column, so its value would be lost. ` +
            'Clear that field or add the column first.',
      );
    }
    // Empty value for an unknown/missing column: strip silently.
  }
  return out;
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
  resetLocalData: () => void;
}

const StudioDataContext = createContext<StudioDataContextValue | undefined>(undefined);

function purgeLegacyStorage(): void {
  try {
    for (const key of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function loadLocalDataset(): StudioDataset {
  purgeLegacyStorage();
  try {
    const raw = window.localStorage.getItem(LOCAL_CMS_STORAGE_KEY);
    if (!raw) return SEED_STUDIO_DATA;
    const parsed = JSON.parse(raw) as Partial<StudioDataset>;
    return {
      site_settings: sanitizeSettings({
        ...SEED_STUDIO_DATA.site_settings,
        ...(parsed.site_settings ?? {}),
      }),
      studio_blocks: Array.isArray(parsed.studio_blocks)
        ? parsed.studio_blocks
        : SEED_STUDIO_DATA.studio_blocks,
      team_panels: Array.isArray(parsed.team_panels)
        ? parsed.team_panels
        : SEED_STUDIO_DATA.team_panels,
      team_members: Array.isArray(parsed.team_members)
        ? parsed.team_members
        : SEED_STUDIO_DATA.team_members,
      ventures: Array.isArray(parsed.ventures) ? parsed.ventures : SEED_STUDIO_DATA.ventures,
    };
  } catch {
    return SEED_STUDIO_DATA;
  }
}

/** Persist content tables only — never applicant data or secret fields. */
function saveLocalDataset(dataset: StudioDataset): void {
  try {
    const safe: StudioDataset = {
      site_settings: sanitizeSettings(dataset.site_settings),
      studio_blocks: dataset.studio_blocks,
      team_panels: dataset.team_panels,
      team_members: dataset.team_members,
      ventures: dataset.ventures,
    };
    window.localStorage.setItem(LOCAL_CMS_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage quota exceptions
  }
}

export function StudioDataProvider({ children }: { children: React.ReactNode }) {
  // Seed is honest Day-0 copy, and loading stays true until hydrate
  // finishes so pages show their skeleton instead of flashing seed.
  const [data, setData] = useState<StudioDataset>(SEED_STUDIO_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('local');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const hydrateData = useCallback(async () => {
    setLoading(true);
    setSyncNotice(null);
    purgeLegacyStorage();

    if (!isSupabaseConfigured || !supabase) {
      await new Promise((resolve) => window.setTimeout(resolve, 220));
      setData(loadLocalDataset());
      setSourceMode('local');
      setLoading(false);
      return;
    }

    try {
      // Content tables only. Applicant tables are never fetched: the
      // public site has no business reading them, and RLS locks them.
      const [settingsRes, blocksRes, panelsRes, membersRes, venturesRes] =
        await Promise.all([
          supabase.from('site_settings').select('*').limit(1),
          supabase.from('studio_blocks').select('*').order('sort_order', { ascending: true }),
          supabase.from('team_panels').select('*').order('sort_order', { ascending: true }),
          supabase.from('team_members').select('*').order('sort_order', { ascending: true }),
          supabase.from('ventures').select('*').order('sort_order', { ascending: true }),
        ]);

      const results: Array<[ContentTable, { data: unknown; error: unknown }]> = [
        ['site_settings', settingsRes],
        ['studio_blocks', blocksRes],
        ['team_panels', panelsRes],
        ['team_members', membersRes],
        ['ventures', venturesRes],
      ];
      const failed: string[] = [];
      for (const [table, res] of results) {
        if (res.error) {
          failed.push(table);
        } else if (Array.isArray(res.data) && res.data.length > 0) {
          knownColumns.set(table, new Set(Object.keys(res.data[0] as object)));
        }
      }

      // Fall back per-table to the honest seed, never to a stale cache.
      const hydrated: StudioDataset = {
        site_settings:
          !settingsRes.error && settingsRes.data && settingsRes.data.length > 0
            ? sanitizeSettings({
                ...SEED_STUDIO_DATA.site_settings,
                ...(settingsRes.data[0] as SiteSettings),
              })
            : SEED_STUDIO_DATA.site_settings,
        studio_blocks:
          !blocksRes.error && Array.isArray(blocksRes.data)
            ? (blocksRes.data as StudioBlock[])
            : SEED_STUDIO_DATA.studio_blocks,
        team_panels:
          !panelsRes.error && Array.isArray(panelsRes.data)
            ? (panelsRes.data as TeamPanel[])
            : SEED_STUDIO_DATA.team_panels,
        team_members:
          !membersRes.error && Array.isArray(membersRes.data)
            ? (membersRes.data as TeamMember[])
            : SEED_STUDIO_DATA.team_members,
        ventures:
          !venturesRes.error && Array.isArray(venturesRes.data)
            ? (venturesRes.data as Venture[])
            : SEED_STUDIO_DATA.ventures,
      };

      setData(hydrated);
      saveLocalDataset(hydrated);
      if (failed.length === results.length) {
        setSourceMode('local');
        setSyncNotice(
          'Could not load live content from Supabase, so the built-in Day-0 copy is showing. ' +
            'Check the connection and table setup, then refresh.',
        );
      } else {
        setSourceMode('supabase');
        if (failed.length > 0) {
          setSyncNotice(
            `Some live content failed to load (${failed.join(', ')}); ` +
              'built-in Day-0 copy is showing for those sections.',
          );
        }
      }
    } catch {
      setData(SEED_STUDIO_DATA);
      setSourceMode('local');
      setSyncNotice(
        'Supabase is unreachable, so the built-in Day-0 copy is showing instead of live content.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrateData();
    if (!isSupabaseConfigured || !supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') void hydrateData();
    });
    return () => authListener.subscription.unsubscribe();
  }, [hydrateData]);

  /**
   * Optimistic local update with rollback: if the Supabase write fails,
   * the previous dataset is restored and the error is rethrown so the
   * admin UI can toast it instead of pretending the save worked.
   */
  const mutate = useCallback(
    async (
      updater: (prev: StudioDataset) => StudioDataset,
      write: (() => Promise<{ error: { message: string } | null }>) | null,
      label: string,
    ) => {
      const prev = dataRef.current;
      const next = updater(prev);
      setData(next);
      dataRef.current = next;
      saveLocalDataset(next);
      if (!write) return;
      try {
        const { error } = await write();
        if (error) throw new Error(error.message);
      } catch (err) {
        setData(prev);
        dataRef.current = prev;
        saveLocalDataset(prev);
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`${label} failed and was rolled back: ${message}`);
      }
    },
    [],
  );

  const upsert = useCallback(
    (table: ContentTable, row: Record<string, unknown>) => {
      if (!isSupabaseConfigured || !supabase) return null;
      // prepareRow throws before any optimistic change is committed by
      // the caller awaiting this — callers build `write` first.
      const prepared = prepareRow(table, row);
      const client = supabase;
      return async () => client.from(table).upsert(prepared);
    },
    [],
  );

  const remove = useCallback((table: ContentTable, id: string) => {
    if (!isSupabaseConfigured || !supabase) return null;
    const client = supabase;
    return async () => client.from(table).delete().eq('id', id);
  }, []);

  const updateSiteSettings = useCallback(
    async (next: SiteSettings) => {
      const clean = sanitizeSettings(next);
      const write = upsert('site_settings', clean as unknown as Record<string, unknown>);
      await mutate((prev) => ({ ...prev, site_settings: clean }), write, 'Site settings save');
    },
    [mutate, upsert],
  );

  const upsertStudioBlock = useCallback(
    async (block: StudioBlock) => {
      const write = upsert('studio_blocks', block as unknown as Record<string, unknown>);
      await mutate(
        (prev) => ({
          ...prev,
          studio_blocks: (
            prev.studio_blocks.some((b) => b.id === block.id)
              ? prev.studio_blocks.map((b) => (b.id === block.id ? block : b))
              : [...prev.studio_blocks, block]
          ).sort((a, b) => a.sort_order - b.sort_order),
        }),
        write,
        'Block save',
      );
    },
    [mutate, upsert],
  );

  const deleteStudioBlock = useCallback(
    async (id: string) => {
      await mutate(
        (prev) => ({ ...prev, studio_blocks: prev.studio_blocks.filter((b) => b.id !== id) }),
        remove('studio_blocks', id),
        'Block delete',
      );
    },
    [mutate, remove],
  );

  const upsertVenture = useCallback(
    async (venture: Venture) => {
      const write = upsert('ventures', venture as unknown as Record<string, unknown>);
      await mutate(
        (prev) => ({
          ...prev,
          ventures: (
            prev.ventures.some((v) => v.id === venture.id)
              ? prev.ventures.map((v) => (v.id === venture.id ? venture : v))
              : [...prev.ventures, venture]
          ).sort((a, b) => a.sort_order - b.sort_order),
        }),
        write,
        'Venture save',
      );
    },
    [mutate, upsert],
  );

  const deleteVenture = useCallback(
    async (id: string) => {
      await mutate(
        (prev) => ({ ...prev, ventures: prev.ventures.filter((v) => v.id !== id) }),
        remove('ventures', id),
        'Venture delete',
      );
    },
    [mutate, remove],
  );

  const upsertTeamPanel = useCallback(
    async (panel: TeamPanel) => {
      const write = upsert('team_panels', panel as unknown as Record<string, unknown>);
      await mutate(
        (prev) => ({
          ...prev,
          team_panels: (
            prev.team_panels.some((p) => p.id === panel.id)
              ? prev.team_panels.map((p) => (p.id === panel.id ? panel : p))
              : [...prev.team_panels, panel]
          ).sort((a, b) => a.sort_order - b.sort_order),
        }),
        write,
        'Panel save',
      );
    },
    [mutate, upsert],
  );

  const deleteTeamPanel = useCallback(
    async (id: string) => {
      await mutate(
        (prev) => ({ ...prev, team_panels: prev.team_panels.filter((p) => p.id !== id) }),
        remove('team_panels', id),
        'Panel delete',
      );
    },
    [mutate, remove],
  );

  const upsertTeamMember = useCallback(
    async (member: TeamMember) => {
      const write = upsert('team_members', member as unknown as Record<string, unknown>);
      await mutate(
        (prev) => ({
          ...prev,
          team_members: (
            prev.team_members.some((m) => m.id === member.id)
              ? prev.team_members.map((m) => (m.id === member.id ? member : m))
              : [...prev.team_members, member]
          ).sort((a, b) => a.sort_order - b.sort_order),
        }),
        write,
        'Member save',
      );
    },
    [mutate, upsert],
  );

  const deleteTeamMember = useCallback(
    async (id: string) => {
      await mutate(
        (prev) => ({ ...prev, team_members: prev.team_members.filter((m) => m.id !== id) }),
        remove('team_members', id),
        'Member delete',
      );
    },
    [mutate, remove],
  );

  const resetLocalData = useCallback(() => {
    purgeLegacyStorage();
    try {
      window.localStorage.removeItem(LOCAL_CMS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setData(SEED_STUDIO_DATA);
    dataRef.current = SEED_STUDIO_DATA;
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
      resetLocalData,
    ],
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
