import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return false;
  }
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const hasValidCredentials =
  isValidHttpUrl(rawUrl) &&
  typeof rawAnonKey === 'string' &&
  rawAnonKey.trim().length > 10;

let clientInstance: SupabaseClient | null = null;

if (hasValidCredentials) {
  try {
    clientInstance = createClient(rawUrl.trim(), rawAnonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  } catch {
    clientInstance = null;
  }
}

export const supabase: SupabaseClient | null = clientInstance;
export const isSupabaseConfigured: boolean = clientInstance !== null;

// Schema, RLS policies and seed copy live in supabase/setup.sql
// (security model + fresh install) and supabase/content-20261221.sql
// (one-time live-content migration). Do not embed SQL here: it drifts.
