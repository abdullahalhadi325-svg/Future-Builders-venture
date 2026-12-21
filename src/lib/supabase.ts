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

export const SUPABASE_SCHEMA_SQL = `-- Future Builders Venture Studio (FBVS) — Supabase PostgreSQL Schema
create table if not exists public.site_settings (
  id text primary key default 'primary',
  studio_name_en text not null,
  studio_name_bn text not null,
  tagline_en text not null,
  tagline_bn text not null,
  hero_headline_en text not null,
  hero_headline_bn text not null,
  hero_subheadline_en text not null,
  hero_subheadline_bn text not null,
  cta_label_en text not null,
  cta_label_bn text not null,
  cta_href text not null default '/#apply',
  secondary_cta_label_en text not null,
  secondary_cta_label_bn text not null,
  secondary_cta_href text not null default '/#thesis',
  hero_image_url text,
  contact_email text not null,
  location_en text not null,
  location_bn text not null,
  founder_quote_en text not null,
  founder_quote_bn text not null,
  linkedin_url text,
  x_url text,
  github_url text,
  facebook_url text,
  instagram_url text,
  youtube_url text,
  facebook_group_url text,
  whatsapp_community_url text,
  telegram_channel_url text,
  enable_internal_form boolean default true,
  external_form_url text,
  telegram_bot_token text,
  telegram_chat_id text,
  footer_b2b_label_en text,
  footer_b2b_label_bn text,
  footer_b2b_url text
);

create table if not exists public.studio_blocks (
  id text primary key,
  section text not null check (section in ('thesis', 'engine', 'hero_metric', 'execution_track')),
  step_number text not null,
  kicker_en text not null,
  kicker_bn text not null,
  title_en text not null,
  title_bn text not null,
  body_en text not null,
  body_bn text not null,
  metric_value text,
  metric_unit_en text,
  metric_unit_bn text,
  deliverables_en jsonb,
  deliverables_bn jsonb,
  duration_en text,
  duration_bn text,
  sort_order integer not null default 0
);

create table if not exists public.team_panels (
  id text primary key,
  slug text unique not null,
  tier integer default 3,
  name_en text not null,
  name_bn text not null,
  description_en text not null,
  description_bn text not null,
  sort_order integer not null default 0
);

create table if not exists public.team_members (
  id text primary key,
  panel_id text references public.team_panels(id) on delete set null,
  tier integer default 3,
  name_en text not null,
  name_bn text not null,
  role_en text not null,
  role_bn text not null,
  stage_badge_en text,
  stage_badge_bn text,
  focus_en text not null,
  focus_bn text not null,
  bio_en text not null,
  bio_bn text not null,
  avatar_url text,
  initials text not null,
  profile_slug text,
  linkedin_url text,
  x_url text,
  github_url text,
  is_founder boolean default false,
  sort_order integer not null default 0
);

create table if not exists public.ventures (
  id text primary key,
  slug text unique not null,
  name_en text not null,
  name_bn text not null,
  one_liner_en text not null,
  one_liner_bn text not null,
  description_en text not null,
  description_bn text not null,
  category_en text not null,
  category_bn text not null,
  status text not null check (status in ('live', 'building', 'stealth')),
  traction_metric_en text not null,
  traction_metric_bn text not null,
  distribution_channel_en text not null,
  distribution_channel_bn text not null,
  launch_year text not null,
  image_url text,
  website_url text,
  featured boolean default false,
  sort_order integer not null default 0
);

create table if not exists public.applications (
  id text primary key,
  track text not null,
  full_name text not null,
  email text not null,
  profile_url text,
  pitch text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists public.sprint_applications (
  id text primary key,
  full_name text not null,
  whatsapp_number text not null,
  portfolio_url text not null,
  track_id text not null,
  track_name text not null,
  daily_commitment text not null,
  proof_of_work text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);`;
