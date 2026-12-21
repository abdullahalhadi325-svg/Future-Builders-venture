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

export type ContentTable =
  | 'site_settings'
  | 'studio_blocks'
  | 'team_panels'
  | 'team_members'
  | 'ventures';

/**
 * Per-table hydrate outcome. 'supabase' = live rows loaded, saves OK.
 * 'seed' = load failed/empty and built-in seed is showing — CMS saves
 * for that table are BLOCKED so seed can never overwrite live data.
 * 'local' = Supabase not configured, localStorage mode, saves OK.
 * 'pending' = initial load not finished yet, saves blocked.
 */
export type TableLoadStatus = 'pending' | 'supabase' | 'seed' | 'local';

const ALL_TABLES: ContentTable[] = [
  'site_settings', 'studio_blocks', 'team_panels', 'team_members', 'ventures',
];
const pendingStatus = (): Record<ContentTable, TableLoadStatus> =>
  Object.fromEntries(ALL_TABLES.map((t) => [t, 'pending'])) as Record<ContentTable, TableLoadStatus>;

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
    'founder_quote_bn', 'linkedin_url', 'github_url', 'facebook_url',
    'instagram_url', 'youtube_url', 'facebook_group_url',
    'whatsapp_community_url', 'discord_url',
    'enable_internal_form', 'external_form_url', 'base_form_url',
    'client_form_url', 'partner_form_url', 'apps_script_form_endpoint', 'footer_b2b_label_en',
    'footer_b2b_label_bn', 'footer_b2b_url', 'hero_video_url', 'hero_video_ratio',
    'hero_video_enabled', 'hero_video_title_bn', 'hero_video_title_en',
    'hero_video_caption_bn', 'hero_video_caption_en',
    'ai_chat_enabled', 'ai_chat_greeting_bn', 'ai_chat_greeting_en',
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
    'github_url', 'facebook_url', 'whatsapp_url', 'instagram_url',
    'telegram_url', 'portfolio_url', 'email', 'is_founder', 'sort_order',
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
  // false and 0 are real CMS values (e.g. featured=false,
  // sort_order=0): if their column is missing from the live DB the
  // save must fail loudly, not silently drop them.
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

/** Drop legacy secret/applicant keys wherever they might still ride along. */
function stripLegacyKeys<T extends Record<string, unknown>>(row: T): T {
  const next = { ...row };
  for (const key of Object.keys(next)) {
    // telegram_* site keys (e.g. telegram_channel_url): dropped live
    // columns, never send — but member telegram_url is a real column.
    // x_url: X account unconfirmed — column may still exist in DB, but
    // it is never shown in admin, never sent, and must not crash a
    // save when a hydrated row still carries a value.
    if ((key.startsWith('telegram_') && key !== 'telegram_url') || key === 'x_url') {
      delete next[key];
    }
  }
  return next;
}

const FOUNDER_PHOTO_URL = '/abdullah-al-hadi.jpg';

/**
 * True for image URLs pointing into the old source-tree assets folder
 * (relative or absolute). Those files no longer ship in the build, so
 * a live CMS row still carrying one renders a broken image. Matched
 * by path segments so valid https URLs are never touched.
 */
function isLegacyAssetUrl(value: unknown): boolean {
  if (typeof value !== 'string' || value === '') return false;
  let path = value.split(/[?#]/)[0];
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the raw path; segment check below still applies.
  }
  const segments = path.split('/');
  return segments.some(
    (segment, i) => segment === 'src' && segments[i + 1] === 'assets',
  );
}

/** Strip retired Day-0 wording from any CMS string (e.g. an old hero
 * video caption "FBVS at Day 0") so it can never render live again. */
function scrubDayZero<T extends Record<string, unknown>>(row: T): T {
  const next: Record<string, unknown> = { ...row };
  for (const key of Object.keys(next)) {
    const v = next[key];
    if (typeof v === 'string' && /day[-\s]?0|day zero/i.test(v)) {
      next[key] = v
        .replace(/\s*\bat\s+day[-\s]?0\b/gi, '')
        .replace(/\bday[-\s]?0\b[,\s]*/gi, '')
        .replace(/\bday zero\b[,\s]*/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
  }
  return next as T;
}

function sanitizeSettings(settings: SiteSettings): SiteSettings {
  const raw = scrubDayZero(stripLegacyKeys(settings as unknown as Record<string, unknown>));
  // DB nulls must not override seed defaults (e.g. hero_video_enabled
  // null from a freshly added column, null captions). Explicit empty
  // strings / false are kept — those are real CMS choices.
  for (const key of Object.keys(raw)) {
    if (raw[key] === null || raw[key] === undefined) delete raw[key];
  }
  const clean = raw as unknown as SiteSettings;
  return isLegacyAssetUrl(clean.hero_image_url)
    ? { ...clean, hero_image_url: FOUNDER_PHOTO_URL }
    : clean;
}

const ARRAY_KEYS = new Set(['deliverables_en', 'deliverables_bn']);
const BOOLEAN_KEYS = new Set(['featured', 'is_founder']);
const TIER_KEYS = new Set(['tier', 'hierarchy_tier']);

/**
 * DB rows can carry null in any column despite the TS types. Normalize
 * on hydrate so the UI/admin never .trim()s or renders a null:
 * strings -> '', sort_order -> 0, booleans -> false (is_active null
 * means active, matching the site's `!== false` check), arrays -> [],
 * tier null -> absent. panel_id null -> '' (FK ON DELETE SET NULL).
 */
function normalizeNulls<T extends Record<string, unknown>>(row: T): T {
  const next: Record<string, unknown> = { ...row };
  for (const key of Object.keys(next)) {
    if (next[key] !== null && next[key] !== undefined) continue;
    if (ARRAY_KEYS.has(key)) next[key] = [];
    else if (key === 'is_active') next[key] = true;
    else if (BOOLEAN_KEYS.has(key)) next[key] = false;
    else if (key === 'sort_order') next[key] = 0;
    else if (TIER_KEYS.has(key)) delete next[key];
    else next[key] = '';
  }
  return next as T;
}

function sanitizeBlocks(blocks: StudioBlock[]): StudioBlock[] {
  return blocks.map((b) =>
    normalizeNulls(scrubDayZero(stripLegacyKeys(b as unknown as Record<string, unknown>))) as unknown as StudioBlock,
  );
}

function sanitizePanels(panels: TeamPanel[]): TeamPanel[] {
  return panels.map((panel) =>
    normalizeNulls(scrubDayZero(stripLegacyKeys(panel as unknown as Record<string, unknown>))) as unknown as TeamPanel,
  );
}

function sanitizeMembers(members: TeamMember[]): TeamMember[] {
  return members.map((m) => {
    const clean = normalizeNulls(
      scrubDayZero(stripLegacyKeys(m as unknown as Record<string, unknown>)),
    ) as unknown as TeamMember;
    return {
      ...clean,
      panel_id: clean.panel_id ?? '',
      // A legacy asset path is broken for every member — clear it so
      // initials show; never substitute the founder's photo.
      avatar_url: isLegacyAssetUrl(clean.avatar_url) ? '' : (clean.avatar_url ?? ''),
    };
  });
}

function sanitizeVentures(ventures: Venture[]): Venture[] {
  return ventures.map((v) => {
    const clean = normalizeNulls(
      scrubDayZero(stripLegacyKeys(v as unknown as Record<string, unknown>)),
    ) as unknown as Venture;
    return isLegacyAssetUrl(clean.image_url) ? { ...clean, image_url: '' } : clean;
  });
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
      // '' locally means "no panel"; the FK column needs real null.
      out[key] = table === 'team_members' && key === 'panel_id' && value === '' ? null : value;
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
  /** Per-table hydrate outcome (see TableLoadStatus). */
  tableStatus: Record<ContentTable, TableLoadStatus>;
  /** Tables showing seed fallback because live load failed/was empty. */
  failedTables: ContentTable[];
  /** Tables whose CMS saves are currently blocked (seed/pending). */
  blockedTables: ContentTable[];
  /** True when any table's saves are blocked. */
  savesBlocked: boolean;
  isTableSaveBlocked: (table: ContentTable) => boolean;
  /** Re-run hydrate; unblocks tables that load successfully this time. */
  retryLoad: () => Promise<void>;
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
      site_settings: {
        ...SEED_STUDIO_DATA.site_settings,
        ...sanitizeSettings(parsed.site_settings ?? ({} as SiteSettings)),
      },
      studio_blocks: sanitizeBlocks(
        Array.isArray(parsed.studio_blocks)
          ? parsed.studio_blocks
          : SEED_STUDIO_DATA.studio_blocks,
      ),
      team_panels: sanitizePanels(
        Array.isArray(parsed.team_panels)
          ? parsed.team_panels
          : SEED_STUDIO_DATA.team_panels,
      ),
      team_members: sanitizeMembers(
        Array.isArray(parsed.team_members)
          ? parsed.team_members
          : SEED_STUDIO_DATA.team_members,
      ),
      ventures: sanitizeVentures(
        Array.isArray(parsed.ventures) ? parsed.ventures : SEED_STUDIO_DATA.ventures,
      ),
    };
  } catch {
    return SEED_STUDIO_DATA;
  }
}

/**
 * Persist content tables only — never applicant data or secret fields.
 * Throws on quota/storage failure: in local mode this IS the save, so
 * swallowing the error would tell the admin "saved" when nothing was.
 */
function saveLocalDataset(dataset: StudioDataset): void {
  const safe: StudioDataset = {
    site_settings: sanitizeSettings(dataset.site_settings),
    studio_blocks: sanitizeBlocks(dataset.studio_blocks),
    team_panels: sanitizePanels(dataset.team_panels),
    team_members: sanitizeMembers(dataset.team_members),
    ventures: sanitizeVentures(dataset.ventures),
  };
  try {
    window.localStorage.setItem(LOCAL_CMS_STORAGE_KEY, JSON.stringify(safe));
  } catch (err) {
    throw new Error(
      'Could not save to this browser (storage full or blocked), so the change was not kept. ' +
        'Free up browser storage and try again.' +
        (err instanceof Error && err.message ? ` (${err.message})` : ''),
    );
  }
}

export function StudioDataProvider({ children }: { children: React.ReactNode }) {
  // Seed is production copy, and loading stays true until hydrate
  // finishes so pages show their skeleton instead of flashing seed.
  const [data, setData] = useState<StudioDataset>(SEED_STUDIO_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('local');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [tableStatus, setTableStatus] =
    useState<Record<ContentTable, TableLoadStatus>>(pendingStatus);
  const dataRef = useRef(data);
  dataRef.current = data;
  const tableStatusRef = useRef(tableStatus);
  tableStatusRef.current = tableStatus;
  // Mutations (and hydrate) run one at a time through this chain, so an
  // optimistic rollback can only ever undo its own change — it can
  // never clobber a later mutation that already applied on top.
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(task, task);
    queueRef.current = run.catch(() => undefined);
    return run;
  }, []);

  // Serialized with mutations: a refresh can never land mid-save and
  // resurrect pre-save rows over an optimistic update.
  const hydrateData = useCallback(
    () =>
      enqueue(async () => {
    setLoading(true);
    setSyncNotice(null);
    purgeLegacyStorage();

    if (!isSupabaseConfigured || !supabase) {
      await new Promise((resolve) => window.setTimeout(resolve, 220));
      setData(loadLocalDataset());
      setSourceMode('local');
      setTableStatus(
        Object.fromEntries(ALL_TABLES.map((t) => [t, 'local'])) as Record<
          ContentTable, TableLoadStatus
        >,
      );
      setLoading(false);
      return;
    }

    try {
      // Content tables only. Applicant tables are never fetched: the
      // public site has no business reading them, and RLS locks them.
      const [settingsRes, blocksRes, panelsRes, membersRes, venturesRes] =
        await Promise.all([
          supabase.from('site_settings').select('*').eq('id', 'primary').limit(1),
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
      const failed: ContentTable[] = [];
      const status = pendingStatus();
      for (const [table, res] of results) {
        const rows = Array.isArray(res.data) ? res.data : null;
        // site_settings with no row = seed fallback (blocked); an empty
        // list table is a valid live state (0 rows), not a fallback.
        const fellBack =
          Boolean(res.error) || rows === null || (table === 'site_settings' && rows.length === 0);
        if (fellBack) {
          failed.push(table);
          status[table] = 'seed';
        } else {
          status[table] = 'supabase';
        }
        if (!res.error && rows && rows.length > 0) {
          knownColumns.set(table, new Set(Object.keys(rows[0] as object)));
        } else if (!res.error) {
          knownColumns.delete(table);
        }
      }
      setTableStatus(status);

      // Fall back per-table to the honest seed, never to a stale cache.
      const hydrated: StudioDataset = {
        site_settings:
          !settingsRes.error && settingsRes.data && settingsRes.data.length > 0
            ? {
                ...SEED_STUDIO_DATA.site_settings,
                ...sanitizeSettings(settingsRes.data[0] as SiteSettings),
              }
            : SEED_STUDIO_DATA.site_settings,
        studio_blocks: sanitizeBlocks(
          !blocksRes.error && Array.isArray(blocksRes.data)
            ? (blocksRes.data as StudioBlock[])
            : SEED_STUDIO_DATA.studio_blocks,
        ),
        team_panels: sanitizePanels(
          !panelsRes.error && Array.isArray(panelsRes.data)
            ? (panelsRes.data as TeamPanel[])
            : SEED_STUDIO_DATA.team_panels,
        ),
        team_members: sanitizeMembers(
          !membersRes.error && Array.isArray(membersRes.data)
            ? (membersRes.data as TeamMember[])
            : SEED_STUDIO_DATA.team_members,
        ),
        ventures: sanitizeVentures(
          !venturesRes.error && Array.isArray(venturesRes.data)
            ? (venturesRes.data as Venture[])
            : SEED_STUDIO_DATA.ventures,
        ),
      };

      setData(hydrated);
      try {
        saveLocalDataset(hydrated);
      } catch {
        // Live rows loaded fine; only the offline cache failed. Keep
        // showing live data — a later save will surface the quota error.
      }
      if (failed.length === results.length) {
        setSourceMode('local');
        setSyncNotice(
          'Could not load live content from Supabase, so the built-in copy is showing. ' +
            'CMS saves are blocked until live content loads — check the connection and table setup, then retry.',
        );
      } else {
        setSourceMode('supabase');
        if (failed.length > 0) {
          setSyncNotice(
            `Some live content failed to load (${failed.join(', ')}); ` +
              'built-in copy is showing for those sections and CMS saves for them are blocked until a retry succeeds.',
          );
        }
      }
    } catch {
      setData(SEED_STUDIO_DATA);
      setSourceMode('local');
      setTableStatus(
        Object.fromEntries(ALL_TABLES.map((t) => [t, 'seed'])) as Record<
          ContentTable, TableLoadStatus
        >,
      );
      setSyncNotice(
        'Supabase is unreachable, so the built-in copy is showing instead of live content. ' +
          'CMS saves are blocked until live content loads — retry when the connection is back.',
      );
    } finally {
      setLoading(false);
    }
      }),
    [enqueue],
  );

  useEffect(() => {
    void hydrateData();
    if (!isSupabaseConfigured || !supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') void hydrateData();
    });
    return () => authListener.subscription.unsubscribe();
  }, [hydrateData]);

  /**
   * Optimistic local update with rollback, serialized through the
   * mutation queue: the optimistic apply, the Supabase write and any
   * rollback all happen inside this mutation's queue slot, so a
   * rollback restores exactly the state before this change and cannot
   * clobber a later mutation. Blocked tables (seed fallback / load
   * pending while Supabase is configured) throw before anything
   * changes locally.
   */
  const mutate = useCallback(
    (
      table: ContentTable,
      updater: (prev: StudioDataset) => StudioDataset,
      write: (() => Promise<{ error: { message: string } | null }>) | null,
      label: string,
    ) =>
      enqueue(async () => {
        if (isSupabaseConfigured && tableStatusRef.current[table] !== 'supabase') {
          throw new Error(
            `${label} blocked: live ${table} content has not loaded from Supabase ` +
              `(status: ${tableStatusRef.current[table]}), so saving now could overwrite live data with built-in copy. ` +
              'Retry loading first; if it keeps failing, check the Supabase connection/table setup.',
          );
        }
        const prev = dataRef.current;
        const next = updater(prev);
        setData(next);
        dataRef.current = next;
        try {
          saveLocalDataset(next);
        } catch (err) {
          // Local mode: this was the whole save — roll back and say so.
          // Supabase mode: the cache is full, but publishing can still
          // proceed; the write below is the source of truth.
          if (!write) {
            setData(prev);
            dataRef.current = prev;
            throw err;
          }
        }
        if (!write) return;
        try {
          const { error } = await write();
          if (error) throw new Error(error.message);
        } catch (err) {
          setData(prev);
          dataRef.current = prev;
          try {
            saveLocalDataset(prev);
          } catch {
            // Cache already full; in-memory rollback above still stands.
          }
          const message = err instanceof Error ? err.message : String(err);
          throw new Error(`${label} failed and was rolled back: ${message}`);
        }
      }),
    [enqueue],
  );

  const upsert = useCallback(
    (table: ContentTable, row: Record<string, unknown>) => {
      if (!isSupabaseConfigured || !supabase) return null;
      // prepareRow throws before any optimistic change is committed by
      // the caller awaiting this — callers build `write` first. This is
      // also the clear error for a form URL saved before its column
      // exists in the live DB.
      const prepared = prepareRow(table, row);
      const client = supabase;
      return async () => {
        const { data, error } = await client.from(table).upsert(prepared).select('id');
        if (!error && (!data || data.length === 0)) {
          return {
            error: {
              message:
                `Supabase accepted the ${table} save but changed 0 rows ` +
                '(row-level security silently no-ops for a non-admin session). ' +
                'Sign in as the admin and try again.',
            },
          };
        }
        return { error };
      };
    },
    [],
  );

  const remove = useCallback((table: ContentTable, id: string) => {
    if (!isSupabaseConfigured || !supabase) return null;
    const client = supabase;
    return async () => {
      // .select('id') is essential: without it an RLS-blocked delete
      // returns success with 0 rows affected and the row reappears on
      // next load while the admin thinks it was deleted.
      const { data, error } = await client.from(table).delete().eq('id', id).select('id');
      if (!error && (!data || data.length === 0)) {
        return {
          error: {
            message:
              `Delete changed 0 rows in ${table} — the row was already gone, ` +
              'or row-level security blocked it (sign in as the admin). Nothing was deleted.',
          },
        };
      }
      return { error };
    };
  }, []);

  const updateSiteSettings = useCallback(
    async (next: SiteSettings) => {
      // Merge the payload over the existing settings: the admin form
      // only sends the fields it edits, and fields it omits (hero card
      // captions, CTA types, community URLs…) must keep their current
      // values instead of being dropped/reset by the save.
      const clean = sanitizeSettings({ ...dataRef.current.site_settings, ...next });
      const write = upsert('site_settings', clean as unknown as Record<string, unknown>);
      await mutate('site_settings', (prev) => ({ ...prev, site_settings: clean }), write, 'Site settings save');
    },
    [mutate, upsert],
  );

  const upsertStudioBlock = useCallback(
    async (rawBlock: StudioBlock) => {
      const block = sanitizeBlocks([rawBlock])[0];
      const write = upsert('studio_blocks', block as unknown as Record<string, unknown>);
      await mutate(
        'studio_blocks',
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
        'studio_blocks',
        (prev) => ({ ...prev, studio_blocks: prev.studio_blocks.filter((b) => b.id !== id) }),
        remove('studio_blocks', id),
        'Block delete',
      );
    },
    [mutate, remove],
  );

  const upsertVenture = useCallback(
    async (rawVenture: Venture) => {
      const venture = sanitizeVentures([rawVenture])[0];
      const write = upsert('ventures', venture as unknown as Record<string, unknown>);
      await mutate(
        'ventures',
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
        'ventures',
        (prev) => ({ ...prev, ventures: prev.ventures.filter((v) => v.id !== id) }),
        remove('ventures', id),
        'Venture delete',
      );
    },
    [mutate, remove],
  );

  const upsertTeamPanel = useCallback(
    async (rawPanel: TeamPanel) => {
      const panel = sanitizePanels([rawPanel])[0];
      const write = upsert('team_panels', panel as unknown as Record<string, unknown>);
      await mutate(
        'team_panels',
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
        'team_panels',
        // Schema: team_members.panel_id REFERENCES team_panels(id)
        // ON DELETE SET NULL — mirror that locally so members of the
        // deleted panel show as panel-less, exactly as a reload would.
        (prev) => ({
          ...prev,
          team_panels: prev.team_panels.filter((p) => p.id !== id),
          team_members: prev.team_members.map((m) =>
            m.panel_id === id ? { ...m, panel_id: '' } : m,
          ),
        }),
        remove('team_panels', id),
        'Panel delete',
      );
    },
    [mutate, remove],
  );

  const upsertTeamMember = useCallback(
    async (rawMember: TeamMember) => {
      const member = sanitizeMembers([rawMember])[0];
      const write = upsert('team_members', member as unknown as Record<string, unknown>);
      await mutate(
        'team_members',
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
        'team_members',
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
    if (isSupabaseConfigured) {
      // Seed is now showing while live data exists: block every save
      // until a retry reloads live rows, so seed cannot overwrite them.
      setTableStatus(
        Object.fromEntries(ALL_TABLES.map((t) => [t, 'seed'])) as Record<
          ContentTable, TableLoadStatus
        >,
      );
      setSyncNotice(
        'Local copy reset to built-in copy. CMS saves are blocked until live content is reloaded.',
      );
    }
  }, []);

  const failedTables = useMemo(
    () => ALL_TABLES.filter((t) => tableStatus[t] === 'seed'),
    [tableStatus],
  );
  const blockedTables = useMemo(
    () =>
      isSupabaseConfigured
        ? ALL_TABLES.filter((t) => tableStatus[t] !== 'supabase')
        : [],
    [tableStatus],
  );
  const isTableSaveBlocked = useCallback(
    (table: ContentTable) =>
      isSupabaseConfigured && tableStatusRef.current[table] !== 'supabase',
    [],
  );

  const value = useMemo<StudioDataContextValue>(
    () => ({
      data,
      loading,
      sourceMode,
      syncNotice,
      tableStatus,
      failedTables,
      blockedTables,
      savesBlocked: blockedTables.length > 0,
      isTableSaveBlocked,
      retryLoad: hydrateData,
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
      tableStatus,
      failedTables,
      blockedTables,
      isTableSaveBlocked,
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
