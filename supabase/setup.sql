-- Future Builders Venture Studio (FBVS) — Supabase schema + security model
-- =====================================================================
-- FRESH-INSTALL REFERENCE ONLY. Canonical run order: setup.sql only on
-- an empty DB, then content-20261221.sql; never setup.sql on live.
-- RUN content-20261221.sql LIVE instead (live RLS is already fixed).
--
-- Whole file runs in one transaction and ends with a pg_policies
-- verification SELECT. Seeds insert only missing rows
-- (on conflict do nothing) and never overwrite existing copy.
--
-- Security model:
--   * Content tables (site_settings, studio_blocks, team_panels,
--     team_members, ventures): anyone may SELECT; only the signed-in
--     admin (abdullahalhadi325@gmail.com) may insert/update/delete.
--   * applications / sprint_applications: legacy tables, kept but locked.
--     No public policy at all — only the admin email can read or write.
--     The website no longer reads or writes them (forms are Google Forms
--     whose URLs live in site_settings.base/client/partner_form_url).
--   * No bot-token columns: a token must never sit in a publicly
--     readable table, so no such column is created here.

begin;

create table if not exists public.site_settings (
  id text primary key default 'primary',
  studio_name_en text not null,
  studio_name_bn text not null,
  status_badge_en text,
  status_badge_bn text,
  tagline_en text not null,
  tagline_bn text not null,
  hero_headline_en text not null,
  hero_headline_bn text not null,
  hero_subheadline_en text not null,
  hero_subheadline_bn text not null,
  cta_label_en text not null,
  cta_label_bn text not null,
  cta_type text,
  cta_href text not null default '/#apply-section',
  secondary_cta_label_en text not null,
  secondary_cta_label_bn text not null,
  secondary_cta_type text,
  secondary_cta_href text not null default '#ecosystem',
  hero_image_url text,
  hero_image_alt_en text,
  hero_image_alt_bn text,
  hero_card_caption_en text,
  hero_card_caption_bn text,
  hero_card_sub_en text,
  hero_card_sub_bn text,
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
  discord_url text,
  enable_internal_form boolean default false,
  external_form_url text,
  base_form_url text,
  client_form_url text,
  partner_form_url text,
  apps_script_form_endpoint text,
  footer_b2b_label_en text,
  footer_b2b_label_bn text,
  footer_b2b_url text,
  hero_video_url text,
  hero_video_ratio text default '16:9',
  hero_video_enabled boolean,
  hero_video_title_bn text,
  hero_video_title_en text,
  hero_video_caption_bn text,
  hero_video_caption_en text,
  ai_chat_enabled boolean default true,
  ai_chat_greeting_bn text,
  ai_chat_greeting_en text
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
  sort_order integer not null default 0,
  is_active boolean default true
);

create table if not exists public.team_panels (
  id text primary key,
  slug text unique not null,
  tier integer default 3,
  hierarchy_tier integer default 3,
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
  facebook_url text,
  whatsapp_url text,
  instagram_url text,
  telegram_url text,
  portfolio_url text,
  email text,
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

-- Legacy applicant tables: kept for history, locked down below.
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
);

-- Migration for an existing live database: add newer columns if missing.
alter table public.site_settings add column if not exists status_badge_en text;
alter table public.site_settings add column if not exists status_badge_bn text;
alter table public.site_settings add column if not exists cta_type text;
alter table public.site_settings add column if not exists secondary_cta_type text;
alter table public.site_settings add column if not exists hero_image_alt_en text;
alter table public.site_settings add column if not exists hero_image_alt_bn text;
alter table public.site_settings add column if not exists hero_card_caption_en text;
alter table public.site_settings add column if not exists hero_card_caption_bn text;
alter table public.site_settings add column if not exists hero_card_sub_en text;
alter table public.site_settings add column if not exists hero_card_sub_bn text;
alter table public.site_settings add column if not exists facebook_url text;
alter table public.site_settings add column if not exists instagram_url text;
alter table public.site_settings add column if not exists youtube_url text;
alter table public.site_settings add column if not exists facebook_group_url text;
alter table public.site_settings add column if not exists whatsapp_community_url text;
alter table public.site_settings add column if not exists discord_url text;
alter table public.site_settings add column if not exists enable_internal_form boolean default false;
alter table public.site_settings add column if not exists external_form_url text;
alter table public.site_settings add column if not exists base_form_url text;
alter table public.site_settings add column if not exists client_form_url text;
alter table public.site_settings add column if not exists partner_form_url text;
alter table public.site_settings add column if not exists apps_script_form_endpoint text;
alter table public.site_settings add column if not exists footer_b2b_label_en text;
alter table public.site_settings add column if not exists footer_b2b_label_bn text;
alter table public.site_settings add column if not exists footer_b2b_url text;
alter table public.site_settings add column if not exists hero_video_url text;
alter table public.site_settings add column if not exists hero_video_ratio text default '16:9';
alter table public.site_settings add column if not exists hero_video_enabled boolean;
alter table public.site_settings add column if not exists hero_video_title_bn text;
alter table public.site_settings add column if not exists hero_video_title_en text;
alter table public.site_settings add column if not exists hero_video_caption_bn text;
alter table public.site_settings add column if not exists hero_video_caption_en text;
alter table public.site_settings add column if not exists ai_chat_enabled boolean default true;
alter table public.site_settings add column if not exists ai_chat_greeting_bn text;
alter table public.site_settings add column if not exists ai_chat_greeting_en text;
alter table public.site_settings add column if not exists telegram_channel_url text;
alter table public.team_members add column if not exists facebook_url text;
alter table public.team_members add column if not exists whatsapp_url text;
alter table public.team_members add column if not exists instagram_url text;
alter table public.team_members add column if not exists telegram_url text;
alter table public.team_members add column if not exists portfolio_url text;
alter table public.team_members add column if not exists email text;
alter table public.studio_blocks add column if not exists is_active boolean default true;
alter table public.team_panels add column if not exists hierarchy_tier integer default 3;


-- Row level security ---------------------------------------------------
-- Drop ALL existing policies on the 7 tables first (whatever their
-- names), so no stale permissive policy can survive alongside the
-- new ones.

alter table public.site_settings enable row level security;
alter table public.studio_blocks enable row level security;
alter table public.team_panels enable row level security;
alter table public.team_members enable row level security;
alter table public.ventures enable row level security;
alter table public.applications enable row level security;
alter table public.sprint_applications enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname from pg_policies
     where schemaname = 'public'
       and tablename in ('site_settings', 'studio_blocks', 'team_panels', 'team_members', 'ventures', 'applications', 'sprint_applications')
  loop
    execute format('drop policy if exists %I on %I.%I',
                   pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end $$;

create policy "fbvs public select" on public.site_settings
  for select using (true);
create policy "fbvs admin write" on public.site_settings
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

create policy "fbvs public select" on public.studio_blocks
  for select using (true);
create policy "fbvs admin write" on public.studio_blocks
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

create policy "fbvs public select" on public.team_panels
  for select using (true);
create policy "fbvs admin write" on public.team_panels
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

create policy "fbvs public select" on public.team_members
  for select using (true);
create policy "fbvs admin write" on public.team_members
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

create policy "fbvs public select" on public.ventures
  for select using (true);
create policy "fbvs admin write" on public.ventures
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

-- No public policy on applications: only the admin email, signed in,
-- can touch this table.
create policy "fbvs admin only" on public.applications
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

-- No public policy on sprint_applications: only the admin email, signed in,
-- can touch this table.
create policy "fbvs admin only" on public.sprint_applications
  for all to authenticated
  using (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');


-- Indexes (guarded: dirty live data must warn, not abort the install) --
create index if not exists team_members_panel_sort_idx
  on public.team_members (panel_id, sort_order, id);
do $$
begin
  begin
    create unique index if not exists team_members_profile_slug_uidx
      on public.team_members (lower(profile_slug))
      where profile_slug is not null and profile_slug <> '';
  exception when others then
    raise warning 'team_members_profile_slug_uidx skipped (duplicate slugs?): %', sqlerrm;
  end;
  begin
    create unique index if not exists team_members_one_founder_uidx
      on public.team_members ((true))
      where is_founder is true;
  exception when others then
    raise warning 'team_members_one_founder_uidx skipped (multiple founders?): %', sqlerrm;
  end;
end $$;

-- Storage: avatars bucket (admin avatar uploads, WebP only) -----------
-- Public bucket so avatar URLs render without auth; writes are
-- admin-only (lower-cased email check, same as the table RLS).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fbvs avatars public read" on storage.objects;
drop policy if exists "fbvs avatars admin insert" on storage.objects;
drop policy if exists "fbvs avatars admin update" on storage.objects;
drop policy if exists "fbvs avatars admin delete" on storage.objects;
create policy "fbvs avatars public read" on storage.objects
  for select using (bucket_id = 'avatars');
create policy "fbvs avatars admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');
create policy "fbvs avatars admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com')
  with check (bucket_id = 'avatars' and lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');
create policy "fbvs avatars admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and lower(auth.jwt() ->> 'email') = 'abdullahalhadi325@gmail.com');

-- Table privileges (RLS still decides row access) ---------------------
-- Content tables: anon/authenticated may read; only authenticated may
-- attempt writes (RLS then restricts them to the admin email).
-- applications / sprint_applications: anon gets nothing at all.
revoke all on public.site_settings, public.studio_blocks,
  public.team_panels, public.team_members, public.ventures,
  public.applications, public.sprint_applications
  from public, anon, authenticated;
grant select on public.site_settings, public.studio_blocks,
  public.team_panels, public.team_members, public.ventures
  to anon, authenticated;
grant insert, update, delete on public.site_settings,
  public.studio_blocks, public.team_panels, public.team_members,
  public.ventures to authenticated;
grant select, insert, update, delete
  on public.applications, public.sprint_applications to authenticated;

-- Honest Day-0 seed copy (inserted only when the row does not exist yet;
-- use content-20261221.sql to overwrite existing live rows) -------------
insert into public.site_settings (id, studio_name_en, studio_name_bn, status_badge_en, status_badge_bn, tagline_en, tagline_bn, hero_headline_en, hero_headline_bn, hero_subheadline_en, hero_subheadline_bn, cta_label_en, cta_label_bn, cta_type, cta_href, secondary_cta_label_en, secondary_cta_label_bn, secondary_cta_type, secondary_cta_href, hero_image_url, hero_image_alt_en, hero_image_alt_bn, hero_card_caption_en, hero_card_caption_bn, hero_card_sub_en, hero_card_sub_bn, contact_email, location_en, location_bn, founder_quote_en, founder_quote_bn, linkedin_url, x_url, github_url, facebook_url, instagram_url, youtube_url, facebook_group_url, whatsapp_community_url, discord_url, enable_internal_form, external_form_url, base_form_url, client_form_url, partner_form_url, apps_script_form_endpoint, footer_b2b_label_en, footer_b2b_label_bn, footer_b2b_url)
values ('primary', 'Future Builders Venture Studio (FBVS)', 'ফিউচার বিল্ডার্স ভেঞ্চার স্টুডিও (FBVS)', 'Day 0 · Founding team forming', 'Day 0 · Founding team তৈরি হচ্ছে', 'A venture studio starting from Day 0 — team first, then product.', 'Day 0 থেকে শুরু করা venture studio — আগে team, তারপর product।', 'We''re building the team before the product.', 'Product-এর আগে আমরা team বানাচ্ছি।', 'Future Builders Venture Studio (FBVS) is at Day 0 in Bangladesh. Client work will bring in revenue, and we are building an open user base — clients, sellers, founders and ordinary people — whose real problems will decide what we build. We test in that base first, then launch through it, instead of burning money on ads.', 'Future Builders Venture Studio (FBVS) এখন Day 0-তে, বাংলাদেশে। Client-এর কাজ থেকে revenue আসবে, আর পাশাপাশি আমরা একটা খোলা user base বানাচ্ছি — client, seller, founder, সাধারণ মানুষ সবাই থাকতে পারবে। তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব। আগে সেই base-এর ভেতরেই test হবে, তারপর ads-এ টাকা না পুড়িয়ে তাদের দিয়েই launch হবে।', 'Apply as a founding partner', 'Founding partner হিসেবে আবেদন করুন', 'external', '/#apply-section', 'Join the base', 'Base-এ যোগ দিন', 'scroll', '#ecosystem', '/abdullah-al-hadi.jpg', 'Abdullah Al Hadi, founder of FBVS', 'আব্দুল্লাহ আল হাদি, FBVS-এর প্রতিষ্ঠাতা', 'Abdullah Al Hadi', 'আব্দুল্লাহ আল হাদি', 'Founder, FBVS', 'প্রতিষ্ঠাতা, FBVS', 'fbventure.contact@gmail.com', 'Bangladesh', 'বাংলাদেশ', 'I would rather build the right team and listen to real people first than launch a product nobody asked for.', 'কেউ চায়নি এমন product launch করার চেয়ে আমি আগে সঠিক team বানাতে আর আসল মানুষের কথা শুনতে চাই।', '', '', 'https://github.com/futurebuildersvs', 'https://www.facebook.com/share/1AQhZvKXAo/', 'https://instagram.com/futurebuildersvs', '', '', '', '', false, '', 'https://forms.gle/CZDzQeM6WkaoAEop9', 'https://forms.gle/HQAXSaPUdvKYJrCTA', 'https://forms.gle/aZXcNrCi86mERcjTA', '', 'Have work for us? Talk to FBVS', 'কাজ দিতে চান? FBVS-এর সাথে কথা বলুন', 'mailto:fbventure.contact@gmail.com?subject=Client%20work%20inquiry%20-%20FBVS')
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('metric-1', 'hero_metric', '01', 'Stage', 'পর্যায়', 'Day 0', 'Day 0', 'We are at the very start. The founding team is being formed now, before any product.', 'আমরা একদম শুরুতেই আছি। কোনো product-এর আগে এখন founding team তৈরি হচ্ছে।', 'Day 0', 'Team first, product later', 'আগে team, পরে product', null, null, null, null, 1, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('metric-2', 'hero_metric', '02', 'Team', 'Team', 'Founding team forming', 'Founding team তৈরি হচ্ছে', 'Open roles in growth and sales, building, design and content, and operations.', 'Growth ও sales, building, design ও content, আর operations-এ role খোলা আছে।', 'Forming', 'Founding partners, not employees', 'Founding partner, কর্মচারী নয়', null, null, null, null, 2, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('metric-3', 'hero_metric', '03', 'The base', 'Base', 'Open to everyone', 'সবার জন্য খোলা', 'Clients, sellers, founders, community members and ordinary people can all join the base.', 'Client, seller, founder, community-র মানুষ, সাধারণ মানুষ — সবাই base-এ যোগ দিতে পারবে।', 'Everyone', 'No client-only limit', 'শুধু client-দের জন্য নয়', null, null, null, null, 3, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('metric-4', 'hero_metric', '04', 'Revenue', 'Revenue', 'Client work will pay the bills', 'Client-এর কাজেই revenue', 'Client work will bring in revenue. It will fund the studio; it is not the main purpose.', 'Client-এর কাজ থেকে revenue আসবে। সেটাই studio চালাবে, কিন্তু এটাই মূল উদ্দেশ্য নয়।', 'Revenue', 'Client work, honestly labelled', 'Client work, সোজাসাপ্টা বলা', null, null, null, null, 4, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('thesis-1', 'thesis', '01', 'What we are not', 'আমরা যা নই', 'Not a service agency', 'Service agency নই', 'Client work is our revenue model, not our identity.', 'Client-এর কাজ আমাদের revenue model, আমাদের পরিচয় নয়।', null, null, null, '["We will take client work and charge for it", "That revenue will keep the studio running", "The goal is our own products, built with the base", "We say this plainly instead of dressing it up"]'::jsonb, '["আমরা client-এর কাজ নেব এবং তার জন্য charge করব", "সেই revenue দিয়েই studio চলবে", "লক্ষ্য আমাদের নিজেদের product, base-এর সাথে বানানো", "এটা সাজিয়ে না বলে সোজাসাপ্টা বলি"]'::jsonb, null, null, 10, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('thesis-2', 'thesis', '02', 'Who the base is for', 'Base কাদের জন্য', 'Everyone, not only clients', 'সবার জন্য, শুধু client নয়', 'The base is open to anyone who wants to be part of what we build.', 'যা বানাচ্ছি তার অংশ হতে চাইলে যে কেউ base-এ থাকতে পারবে।', null, null, null, '["Clients, sellers and founders", "People from our social pages and community", "Users of any free utility we release", "Ordinary people with real problems"]'::jsonb, '["Client, seller আর founder", "আমাদের social page আর community-র মানুষ", "আমাদের free utility-র user", "আসল সমস্যা আছে এমন সাধারণ মানুষ"]'::jsonb, null, null, 11, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('thesis-3', 'thesis', '03', 'How products get chosen', 'Product কীভাবে ঠিক হয়', 'Real problems decide', 'আসল সমস্যাই ঠিক করবে', 'We listen to the base, test small, and only build what people actually need.', 'আমরা base-এর কথা শুনি, ছোট করে test করি, আর মানুষের সত্যিই দরকার এমন জিনিসই বানাই।', null, null, null, '["Problems from the base guide the product", "Closed and beta testing happens inside the base", "Launch goes through the base first", "Near-zero money spent on ads"]'::jsonb, '["Base-এর সমস্যাই product ঠিক করে", "Closed আর beta testing base-এর ভেতরেই হয়", "Launch আগে base দিয়েই হয়", "Ads-এ খরচ প্রায় শূন্য"]'::jsonb, null, null, 12, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('engine-1', 'engine', '01', 'Step 1', 'ধাপ 1', 'Build the founding team', 'Founding team বানানো', 'First a small founding team. Without the right people, there is no studio and no product.', 'আগে ছোট একটা founding team। সঠিক মানুষ ছাড়া studio-ও নেই, product-ও নেই।', null, null, null, '["Growth and sales", "Builder / developer", "Designer / content", "Operations"]'::jsonb, '["Growth ও sales", "Builder / developer", "Designer / content", "Operations"]'::jsonb, 'Now', 'এখন', 20, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('engine-2', 'engine', '02', 'Step 2', 'ধাপ 2', 'Earn revenue, grow the base', 'Revenue আনা, base বড় করা', 'Client work will bring in revenue while the open base grows alongside it — clients, sellers, founders, community members and ordinary people.', 'Client-এর কাজ থেকে revenue আসবে, আর পাশাপাশি খোলা base বড় হয় — client, seller, founder, community-র মানুষ, সাধারণ মানুষ সবাই।', null, null, null, '["Client work will be taken and charged for", "The base stays open to everyone", "Free utilities only where they genuinely help", "People join because it is useful, not because of ads"]'::jsonb, '["Client-এর কাজ নেওয়া হবে, charge করা হবে", "Base সবার জন্য খোলা থাকে", "Free utility শুধু যেখানে সত্যিই কাজে লাগে", "মানুষ যোগ দেয় কাজে লাগে বলে, ads দেখে নয়"]'::jsonb, 'Ongoing', 'চলমান', 21, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('engine-3', 'engine', '03', 'Step 3', 'ধাপ 3', 'Listen, then test small', 'শুনি, তারপর ছোট করে test করি', 'The problems people in the base actually have decide what we build. We test a small version with them before building more.', 'Base-এর মানুষের আসল সমস্যাই ঠিক করে আমরা কী বানাব। বেশি বানানোর আগে ছোট version তাদের দিয়েই test করি।', null, null, null, '["Real problems collected from the base", "Smallest useful version built first", "Closed and beta testing inside the base", "Build more only if people keep using it"]'::jsonb, '["Base থেকে আসল সমস্যা সংগ্রহ করা হয়", "আগে সবচেয়ে ছোট কাজের version বানানো হয়", "Closed আর beta testing base-এর ভেতরে", "মানুষ ব্যবহার করতে থাকলেই আরও বানানো হয়"]'::jsonb, 'After the team', 'Team-এর পর', 22, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('engine-4', 'engine', '04', 'Step 4', 'ধাপ 4', 'Launch through the base', 'Base দিয়েই launch', 'When something works, we launch it through the base — to the people who asked for it — instead of burning money on ads.', 'কিছু কাজ করলে সেটা base দিয়েই launch করি — যারা চেয়েছিল তাদের কাছেই — ads-এ টাকা না পুড়িয়ে।', null, null, null, '["Launch to the base first", "Near-zero ad spend", "Feedback keeps coming from real users", "Revenue will be shared with the founding team as agreed in writing"]'::jsonb, '["আগে base-এর কাছেই launch", "Ads-এ খরচ প্রায় শূন্য", "আসল user-দের কাছ থেকে feedback আসতে থাকে", "লিখিত চুক্তি অনুযায়ী founding team-এর সাথে revenue ভাগ হবে"]'::jsonb, 'When it works', 'কাজ করলে', 23, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('track-ai-systems', 'execution_track', '01', 'Open role', 'Role খোলা আছে', 'Builder / Developer', 'Builder / Developer', 'Build client work and, later, our own products. What matters is shipping things that work, not looking busy.', 'Client-এর কাজ বানাবেন, পরে আমাদের নিজেদের product-ও। ব্যস্ত দেখানো নয়, কাজ করে এমন জিনিস বানানোই আসল।', null, null, null, '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb, '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb, 'Founding partner', 'Founding partner', 30, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('track-distribution', 'execution_track', '02', 'Open role', 'Role খোলা আছে', 'Growth / Sales', 'Growth / Sales', 'Bring in client work and grow the base by talking to real people, not by running ads we cannot afford.', 'আসল মানুষের সাথে কথা বলে client-এর কাজ আনবেন আর base বড় করবেন — সামর্থ্যের বাইরে ads চালিয়ে নয়।', null, null, null, '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb, '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb, 'Founding partner', 'Founding partner', 31, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('track-fullstack', 'execution_track', '03', 'Open role', 'Role খোলা আছে', 'Designer / Content', 'Designer / Content', 'Design and content that looks honest and clear — posts, pages and product screens people can trust.', 'সৎ আর পরিষ্কার design ও content — post, page আর product screen, যেগুলো মানুষ বিশ্বাস করতে পারে।', null, null, null, '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb, '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb, 'Founding partner', 'Founding partner', 32, true)
on conflict (id) do nothing;

insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, deliverables_en, deliverables_bn, duration_en, duration_bn, sort_order, is_active)
values ('track-b2b-partner', 'execution_track', '04', 'Open role', 'Role খোলা আছে', 'Operations', 'Operations', 'Keep things organised: follow-ups, records and schedules — the small work that stops everything falling apart.', 'সব গুছিয়ে রাখা: follow-up, record আর schedule — ছোট ছোট কাজ, যেগুলো না হলে সব ভেঙে পড়ে।', null, null, null, '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb, '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb, 'Founding partner', 'Founding partner', 33, true)
on conflict (id) do nothing;

insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order)
values ('panel-exec', 'founder', 1, 1, 'Founder', 'প্রতিষ্ঠাতা', 'FBVS is led by its founder while the founding team is being formed.', 'Founding team তৈরি হওয়ার এই সময়ে FBVS-এর নেতৃত্বে আছেন প্রতিষ্ঠাতা নিজেই।', 1)
on conflict (id) do nothing;

insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order)
values ('panel-leads', 'founding-team', 2, 2, 'Founding team (forming)', 'Founding team (তৈরি হচ্ছে)', 'Open founding-partner roles: growth and sales, builder/developer, designer/content and operations. No fixed salary; 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.', 'Founding partner role খোলা আছে: growth ও sales, builder/developer, designer/content আর operations। Fixed salary নেই; প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share।', 2)
on conflict (id) do nothing;

insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order)
values ('panel-builders', 'the-base', 3, 3, 'The base', 'Base', 'Open to everyone — clients, sellers, founders, community members and ordinary people. Their problems guide what we build, they test it first, and we launch through them.', 'সবার জন্য খোলা — client, seller, founder, community-র মানুষ, সাধারণ মানুষ। তাদের সমস্যাই ঠিক করে আমরা কী বানাব, তারাই আগে test করে, তাদের দিয়েই launch হয়।', 3)
on conflict (id) do nothing;

insert into public.team_members (id, panel_id, tier, name_en, name_bn, role_en, role_bn, stage_badge_en, stage_badge_bn, focus_en, focus_bn, bio_en, bio_bn, avatar_url, initials, profile_slug, linkedin_url, x_url, github_url, is_founder, sort_order)
values ('member-hadi', 'panel-exec', 1, 'Abdullah Al Hadi', 'আব্দুল্লাহ আল হাদি', 'Founder', 'প্রতিষ্ঠাতা', 'Founder · Day 0', 'প্রতিষ্ঠাতা · Day 0', 'Building the founding team and the base', 'Founding team আর base তৈরি করা', 'Founder of Future Builders Venture Studio (FBVS) in Bangladesh. FBVS is at Day 0: the founding team is being formed first, client work will bring in revenue, and an open user base will decide what product gets built.', 'বাংলাদেশে Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা। FBVS এখন Day 0-তে: আগে founding team তৈরি হচ্ছে, client-এর কাজ থেকে revenue আসবে, আর খোলা user base-ই ঠিক করবে কোন product বানানো হবে।', '/abdullah-al-hadi.jpg', 'AH', 'abdullah-al-hadi', '', '', '', true, 1)
on conflict (id) do nothing;

insert into public.ventures (id, slug, name_en, name_bn, one_liner_en, one_liner_bn, description_en, description_bn, category_en, category_bn, status, traction_metric_en, traction_metric_bn, distribution_channel_en, distribution_channel_bn, launch_year, image_url, website_url, featured, sort_order)
values ('venture-kothaflow', 'kothaflow-ai', 'KothaFlow AI', 'কথাফ্লো এআই', 'An idea we are exploring: helping sellers handle inbox messages and orders more easily.', 'একটা idea নিয়ে ভাবছি: seller-দের inbox message আর order সামলানো সহজ করা।', 'Still an idea in validation, not a launched product. We are checking with sellers whether inbox and order handling is painful enough to build for, before writing a product around it.', 'এখনো validation-এ থাকা idea, launch হওয়া product নয়। Seller-দের কাছে যাচাই করছি inbox আর order সামলানো সত্যিই এতটা কষ্টের কিনা যে এটা নিয়ে product বানানো যায়।', 'Idea in validation', 'Validation-এ থাকা idea', 'building', 'Not launched yet — exploring', 'এখনো launch হয়নি — exploring', 'Would be tested first with sellers in the FBVS base', 'আগে FBVS base-এর seller-দের দিয়ে test করা হবে', '—', '', '', true, 1)
on conflict (id) do nothing;

insert into public.ventures (id, slug, name_en, name_bn, one_liner_en, one_liner_bn, description_en, description_bn, category_en, category_bn, status, traction_metric_en, traction_metric_bn, distribution_channel_en, distribution_channel_bn, launch_year, image_url, website_url, featured, sort_order)
values ('venture-signaldesk', 'signaldesk-aio', 'SignalDesk AIO', 'সিগন্যালডেস্ক এআইও', 'An idea we are exploring: checking how clearly AI search tools understand a business.', 'একটা idea নিয়ে ভাবছি: AI search tool একটা business-কে কতটা পরিষ্কারভাবে বোঝে তা যাচাই করা।', 'Still an idea in validation, not a launched product. We are checking whether business owners care enough about how AI search tools describe them to use a checker for it.', 'এখনো validation-এ থাকা idea, launch হওয়া product নয়। যাচাই করছি business owner-রা AI search tool তাদের কীভাবে বর্ণনা করে তা নিয়ে সত্যিই যত্নশীল কিনা।', 'Idea in validation', 'Validation-এ থাকা idea', 'stealth', 'Not launched yet — exploring', 'এখনো launch হয়নি — exploring', 'Would be tested first with founders and sellers in the FBVS base', 'আগে FBVS base-এর founder আর seller-দের দিয়ে test করা হবে', '—', '', '', true, 2)
on conflict (id) do nothing;

-- Verification: exactly the policies above should be listed
-- (public SELECT + admin write on the 5 content tables,
-- admin-only on applications / sprint_applications).
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
  from pg_policies
 where schemaname = 'public'
   and tablename in ('site_settings', 'studio_blocks', 'team_panels',
                     'team_members', 'ventures', 'applications',
                     'sprint_applications')
 order by tablename, policyname;

commit;
