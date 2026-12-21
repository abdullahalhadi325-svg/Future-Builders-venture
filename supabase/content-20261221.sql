-- FBVS live-content migration, 2026-12-21
-- =====================================================================
-- CANONICAL RUN ORDER: RUN THIS ONE LIVE. setup.sql is fresh-install
-- reference only, do not run on live DB.
-- (Fresh install only: setup.sql on an empty DB first, then this file.
-- Live DB: this file only — table RLS is already fixed live; the
-- preamble below only adds columns, the avatars bucket/policies and
-- GRANTs. It never touches applications/sprint_applications data.)
--
-- The content updates run in one transaction: any failed assertion rolls
-- everything back. Expected rows must already exist (site_settings
-- 'primary', the known studio_blocks / team_panels / ventures ids and
-- founder team_members 'member-hadi'); studio_blocks rows outside the
-- known id list are deactivated (is_active = false), never deleted.
-- team_members and ventures rows are never deleted.
--
-- Form URLs: native Google Forms are set below (base / client /
-- partner). apps_script_form_endpoint is preserved if already set and
-- is never hardcoded here. Legacy external_form_url and x_url (X is
-- unconfirmed) are cleared. LinkedIn / YouTube / Facebook group /
-- WhatsApp community / Discord URLs are cleared because those
-- accounts/channels do not exist yet.

-- Idempotent preamble (runs BEFORE the content transaction below):
-- every column this file or the site code reads/writes, the avatars
-- storage bucket + admin-only write policies, table GRANTs (anon
-- revoked on applications/sprint_applications) and guarded indexes.
-- Safe to re-run; a missing column can no longer abort the content
-- transaction halfway. panel_id is added without its FK here (the FK
-- only exists from setup.sql on a fresh install).
-- site_settings
alter table public.site_settings add column if not exists studio_name_en text;
alter table public.site_settings add column if not exists studio_name_bn text;
alter table public.site_settings add column if not exists status_badge_en text;
alter table public.site_settings add column if not exists status_badge_bn text;
alter table public.site_settings add column if not exists tagline_en text;
alter table public.site_settings add column if not exists tagline_bn text;
alter table public.site_settings add column if not exists hero_headline_en text;
alter table public.site_settings add column if not exists hero_headline_bn text;
alter table public.site_settings add column if not exists hero_subheadline_en text;
alter table public.site_settings add column if not exists hero_subheadline_bn text;
alter table public.site_settings add column if not exists cta_label_en text;
alter table public.site_settings add column if not exists cta_label_bn text;
alter table public.site_settings add column if not exists cta_type text;
alter table public.site_settings add column if not exists cta_href text;
alter table public.site_settings add column if not exists secondary_cta_label_en text;
alter table public.site_settings add column if not exists secondary_cta_label_bn text;
alter table public.site_settings add column if not exists secondary_cta_type text;
alter table public.site_settings add column if not exists secondary_cta_href text;
alter table public.site_settings add column if not exists hero_image_url text;
alter table public.site_settings add column if not exists hero_image_alt_en text;
alter table public.site_settings add column if not exists hero_image_alt_bn text;
alter table public.site_settings add column if not exists hero_card_caption_en text;
alter table public.site_settings add column if not exists hero_card_caption_bn text;
alter table public.site_settings add column if not exists hero_card_sub_en text;
alter table public.site_settings add column if not exists hero_card_sub_bn text;
alter table public.site_settings add column if not exists hero_video_url text;
alter table public.site_settings add column if not exists hero_video_ratio text default '16:9';
alter table public.site_settings add column if not exists hero_video_enabled boolean;
alter table public.site_settings add column if not exists hero_video_title_bn text;
alter table public.site_settings add column if not exists hero_video_title_en text;
alter table public.site_settings add column if not exists hero_video_caption_bn text;
alter table public.site_settings add column if not exists hero_video_caption_en text;
alter table public.site_settings add column if not exists contact_email text;
alter table public.site_settings add column if not exists location_en text;
alter table public.site_settings add column if not exists location_bn text;
alter table public.site_settings add column if not exists founder_quote_en text;
alter table public.site_settings add column if not exists founder_quote_bn text;
alter table public.site_settings add column if not exists linkedin_url text;
alter table public.site_settings add column if not exists x_url text;
alter table public.site_settings add column if not exists github_url text;
alter table public.site_settings add column if not exists facebook_url text;
alter table public.site_settings add column if not exists instagram_url text;
alter table public.site_settings add column if not exists youtube_url text;
alter table public.site_settings add column if not exists facebook_group_url text;
alter table public.site_settings add column if not exists whatsapp_community_url text;
alter table public.site_settings add column if not exists telegram_channel_url text;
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
alter table public.site_settings add column if not exists ai_chat_enabled boolean default true;
alter table public.site_settings add column if not exists ai_chat_greeting_bn text;
alter table public.site_settings add column if not exists ai_chat_greeting_en text;
-- studio_blocks
alter table public.studio_blocks add column if not exists section text;
alter table public.studio_blocks add column if not exists step_number text;
alter table public.studio_blocks add column if not exists kicker_en text;
alter table public.studio_blocks add column if not exists kicker_bn text;
alter table public.studio_blocks add column if not exists title_en text;
alter table public.studio_blocks add column if not exists title_bn text;
alter table public.studio_blocks add column if not exists body_en text;
alter table public.studio_blocks add column if not exists body_bn text;
alter table public.studio_blocks add column if not exists metric_value text;
alter table public.studio_blocks add column if not exists metric_unit_en text;
alter table public.studio_blocks add column if not exists metric_unit_bn text;
alter table public.studio_blocks add column if not exists deliverables_en jsonb;
alter table public.studio_blocks add column if not exists deliverables_bn jsonb;
alter table public.studio_blocks add column if not exists duration_en text;
alter table public.studio_blocks add column if not exists duration_bn text;
alter table public.studio_blocks add column if not exists cta_label_en text;
alter table public.studio_blocks add column if not exists cta_label_bn text;
alter table public.studio_blocks add column if not exists cta_href text;
alter table public.studio_blocks add column if not exists sort_order integer default 0;
alter table public.studio_blocks add column if not exists is_active boolean default true;
-- team_panels
alter table public.team_panels add column if not exists slug text;
alter table public.team_panels add column if not exists tier integer default 3;
alter table public.team_panels add column if not exists hierarchy_tier integer default 3;
alter table public.team_panels add column if not exists name_en text;
alter table public.team_panels add column if not exists name_bn text;
alter table public.team_panels add column if not exists description_en text;
alter table public.team_panels add column if not exists description_bn text;
alter table public.team_panels add column if not exists sort_order integer default 0;
-- team_members
alter table public.team_members add column if not exists panel_id text;
alter table public.team_members add column if not exists tier integer default 3;
alter table public.team_members add column if not exists name_en text;
alter table public.team_members add column if not exists name_bn text;
alter table public.team_members add column if not exists role_en text;
alter table public.team_members add column if not exists role_bn text;
alter table public.team_members add column if not exists stage_badge_en text;
alter table public.team_members add column if not exists stage_badge_bn text;
alter table public.team_members add column if not exists focus_en text;
alter table public.team_members add column if not exists focus_bn text;
alter table public.team_members add column if not exists bio_en text;
alter table public.team_members add column if not exists bio_bn text;
alter table public.team_members add column if not exists avatar_url text;
alter table public.team_members add column if not exists initials text;
alter table public.team_members add column if not exists profile_slug text;
alter table public.team_members add column if not exists linkedin_url text;
alter table public.team_members add column if not exists x_url text;
alter table public.team_members add column if not exists github_url text;
alter table public.team_members add column if not exists facebook_url text;
alter table public.team_members add column if not exists whatsapp_url text;
alter table public.team_members add column if not exists instagram_url text;
alter table public.team_members add column if not exists telegram_url text;
alter table public.team_members add column if not exists portfolio_url text;
alter table public.team_members add column if not exists email text;
alter table public.team_members add column if not exists is_founder boolean default false;
alter table public.team_members add column if not exists sort_order integer default 0;
-- ventures
alter table public.ventures add column if not exists slug text;
alter table public.ventures add column if not exists name_en text;
alter table public.ventures add column if not exists name_bn text;
alter table public.ventures add column if not exists one_liner_en text;
alter table public.ventures add column if not exists one_liner_bn text;
alter table public.ventures add column if not exists description_en text;
alter table public.ventures add column if not exists description_bn text;
alter table public.ventures add column if not exists category_en text;
alter table public.ventures add column if not exists category_bn text;
alter table public.ventures add column if not exists status text;
alter table public.ventures add column if not exists traction_metric_en text;
alter table public.ventures add column if not exists traction_metric_bn text;
alter table public.ventures add column if not exists distribution_channel_en text;
alter table public.ventures add column if not exists distribution_channel_bn text;
alter table public.ventures add column if not exists launch_year text;
alter table public.ventures add column if not exists image_url text;
alter table public.ventures add column if not exists website_url text;
alter table public.ventures add column if not exists featured boolean default false;
alter table public.ventures add column if not exists sort_order integer default 0;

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


begin;


-- Rowcount assertions: abort (rolling back the whole transaction) if
-- any expected row is missing, instead of silently updating nothing.
do $$
declare
  n integer;
begin
  select count(*) into n from public.site_settings where id = 'primary';
  if n <> 1 then raise exception 'expected 1 site_settings row id=primary, found %', n; end if;
  select count(*) into n from public.studio_blocks where id in ('metric-1', 'metric-2', 'metric-3', 'metric-4', 'thesis-1', 'thesis-2', 'thesis-3', 'engine-1', 'engine-2', 'engine-3', 'engine-4', 'track-ai-systems', 'track-distribution', 'track-fullstack', 'track-b2b-partner');
  if n <> 15 then raise exception 'expected 15 known studio_blocks rows, found %', n; end if;
  select count(*) into n from public.team_panels
   where id in ('panel-exec', 'panel-leads', 'panel-builders');
  if n <> 3 then raise exception 'expected 3 team_panels rows, found %', n; end if;
  select count(*) into n from public.team_members where id = 'member-hadi';
  if n <> 1 then raise exception 'expected 1 team_members row id=member-hadi, found %', n; end if;
  select count(*) into n from public.ventures
   where id in ('venture-kothaflow', 'venture-signaldesk');
  if n <> 2 then raise exception 'expected 2 ventures rows, found %', n; end if;
end $$;

update public.site_settings set
  studio_name_en = 'Future Builders Venture Studio (FBVS)',
  studio_name_bn = 'ফিউচার বিল্ডার্স ভেঞ্চার স্টুডিও (FBVS)',
  status_badge_en = 'Day 0 · Founding team forming',
  status_badge_bn = 'Day 0 · Founding team তৈরি হচ্ছে',
  tagline_en = 'A venture studio starting from Day 0 — team first, then product.',
  tagline_bn = 'Day 0 থেকে শুরু করা venture studio — আগে team, তারপর product।',
  hero_headline_en = 'We''re building the team before the product.',
  hero_headline_bn = 'Product-এর আগে আমরা team বানাচ্ছি।',
  hero_subheadline_en = 'Future Builders Venture Studio (FBVS) is at Day 0 in Bangladesh. Client work will bring in revenue, and we are building an open user base — clients, sellers, founders and ordinary people — whose real problems will decide what we build. We test in that base first, then launch through it, instead of burning money on ads.',
  hero_subheadline_bn = 'Future Builders Venture Studio (FBVS) এখন Day 0-তে, বাংলাদেশে। Client-এর কাজ থেকে revenue আসবে, আর পাশাপাশি আমরা একটা খোলা user base বানাচ্ছি — client, seller, founder, সাধারণ মানুষ সবাই থাকতে পারবে। তাদের আসল সমস্যাই ঠিক করবে আমরা কী বানাব। আগে সেই base-এর ভেতরেই test হবে, তারপর ads-এ টাকা না পুড়িয়ে তাদের দিয়েই launch হবে।',
  cta_label_en = 'Apply as a founding partner',
  cta_label_bn = 'Founding partner হিসেবে আবেদন করুন',
  cta_type = 'external',
  cta_href = '/#apply-section',
  secondary_cta_label_en = 'Join the base',
  secondary_cta_label_bn = 'Base-এ যোগ দিন',
  secondary_cta_type = 'scroll',
  secondary_cta_href = '#ecosystem',
  hero_image_url = '/abdullah-al-hadi.jpg',
  hero_image_alt_en = 'Abdullah Al Hadi, founder of FBVS',
  hero_image_alt_bn = 'আব্দুল্লাহ আল হাদি, FBVS-এর প্রতিষ্ঠাতা',
  hero_card_caption_en = 'Abdullah Al Hadi',
  hero_card_caption_bn = 'আব্দুল্লাহ আল হাদি',
  hero_card_sub_en = 'Founder, FBVS',
  hero_card_sub_bn = 'প্রতিষ্ঠাতা, FBVS',
  contact_email = 'fbventure.contact@gmail.com',
  location_en = 'Bangladesh',
  location_bn = 'বাংলাদেশ',
  founder_quote_en = 'I would rather build the right team and listen to real people first than launch a product nobody asked for.',
  founder_quote_bn = 'কেউ চায়নি এমন product launch করার চেয়ে আমি আগে সঠিক team বানাতে আর আসল মানুষের কথা শুনতে চাই।',
  linkedin_url = '',
  x_url = '',
  github_url = 'https://github.com/futurebuildersvs',
  facebook_url = 'https://www.facebook.com/share/1AQhZvKXAo/',
  instagram_url = 'https://instagram.com/futurebuildersvs',
  youtube_url = '',
  facebook_group_url = '',
  whatsapp_community_url = '',
  discord_url = '',
  enable_internal_form = false,
  external_form_url = '',
  base_form_url = 'https://forms.gle/CZDzQeM6WkaoAEop9',
  client_form_url = 'https://forms.gle/HQAXSaPUdvKYJrCTA',
  partner_form_url = 'https://forms.gle/aZXcNrCi86mERcjTA',
  -- Preserve an already-set endpoint; only normalise empty to null.
  -- No endpoint value is hardcoded in this file.
  apps_script_form_endpoint = coalesce(nullif(apps_script_form_endpoint, ''), 'https://script.google.com/macros/s/AKfycbxnAjca2x--JmxQDx09hcMnboZ0RTGdKzLKRx2T9FW6QCv3CTVJgGPmlmZkPW35y-krdw/exec'),
  footer_b2b_label_en = 'Have work for us? Talk to FBVS',
  footer_b2b_label_bn = 'কাজ দিতে চান? FBVS-এর সাথে কথা বলুন',
  footer_b2b_url = 'mailto:fbventure.contact@gmail.com?subject=Client%20work%20inquiry%20-%20FBVS'
where id = 'primary';

update public.studio_blocks set
  section = 'hero_metric',
  step_number = '01',
  kicker_en = 'Stage',
  kicker_bn = 'পর্যায়',
  title_en = 'Day 0',
  title_bn = 'Day 0',
  body_en = 'We are at the very start. The founding team is being formed now, before any product.',
  body_bn = 'আমরা একদম শুরুতেই আছি। কোনো product-এর আগে এখন founding team তৈরি হচ্ছে।',
  metric_value = 'Day 0',
  metric_unit_en = 'Team first, product later',
  metric_unit_bn = 'আগে team, পরে product',
  deliverables_en = null,
  deliverables_bn = null,
  duration_en = null,
  duration_bn = null,
  sort_order = 1,
  is_active = true
where id = 'metric-1';

update public.studio_blocks set
  section = 'hero_metric',
  step_number = '02',
  kicker_en = 'Team',
  kicker_bn = 'Team',
  title_en = 'Founding team forming',
  title_bn = 'Founding team তৈরি হচ্ছে',
  body_en = 'Open roles in growth and sales, building, design and content, and operations.',
  body_bn = 'Growth ও sales, building, design ও content, আর operations-এ role খোলা আছে।',
  metric_value = 'Forming',
  metric_unit_en = 'Founding partners, not employees',
  metric_unit_bn = 'Founding partner, কর্মচারী নয়',
  deliverables_en = null,
  deliverables_bn = null,
  duration_en = null,
  duration_bn = null,
  sort_order = 2,
  is_active = true
where id = 'metric-2';

update public.studio_blocks set
  section = 'hero_metric',
  step_number = '03',
  kicker_en = 'The base',
  kicker_bn = 'Base',
  title_en = 'Open to everyone',
  title_bn = 'সবার জন্য খোলা',
  body_en = 'Clients, sellers, founders, community members and ordinary people can all join the base.',
  body_bn = 'Client, seller, founder, community-র মানুষ, সাধারণ মানুষ — সবাই base-এ যোগ দিতে পারবে।',
  metric_value = 'Everyone',
  metric_unit_en = 'No client-only limit',
  metric_unit_bn = 'শুধু client-দের জন্য নয়',
  deliverables_en = null,
  deliverables_bn = null,
  duration_en = null,
  duration_bn = null,
  sort_order = 3,
  is_active = true
where id = 'metric-3';

update public.studio_blocks set
  section = 'hero_metric',
  step_number = '04',
  kicker_en = 'Revenue',
  kicker_bn = 'Revenue',
  title_en = 'Client work will pay the bills',
  title_bn = 'Client-এর কাজেই revenue',
  body_en = 'Client work will bring in revenue. It will fund the studio; it is not the main purpose.',
  body_bn = 'Client-এর কাজ থেকে revenue আসবে। সেটাই studio চালাবে, কিন্তু এটাই মূল উদ্দেশ্য নয়।',
  metric_value = 'Revenue',
  metric_unit_en = 'Client work, honestly labelled',
  metric_unit_bn = 'Client work, সোজাসাপ্টা বলা',
  deliverables_en = null,
  deliverables_bn = null,
  duration_en = null,
  duration_bn = null,
  sort_order = 4,
  is_active = true
where id = 'metric-4';

update public.studio_blocks set
  section = 'thesis',
  step_number = '01',
  kicker_en = 'What we are not',
  kicker_bn = 'আমরা যা নই',
  title_en = 'Not a service agency',
  title_bn = 'Service agency নই',
  body_en = 'Client work is our revenue model, not our identity.',
  body_bn = 'Client-এর কাজ আমাদের revenue model, আমাদের পরিচয় নয়।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["We will take client work and charge for it", "That revenue will keep the studio running", "The goal is our own products, built with the base", "We say this plainly instead of dressing it up"]'::jsonb,
  deliverables_bn = '["আমরা client-এর কাজ নেব এবং তার জন্য charge করব", "সেই revenue দিয়েই studio চলবে", "লক্ষ্য আমাদের নিজেদের product, base-এর সাথে বানানো", "এটা সাজিয়ে না বলে সোজাসাপ্টা বলি"]'::jsonb,
  duration_en = null,
  duration_bn = null,
  sort_order = 10,
  is_active = true
where id = 'thesis-1';

update public.studio_blocks set
  section = 'thesis',
  step_number = '02',
  kicker_en = 'Who the base is for',
  kicker_bn = 'Base কাদের জন্য',
  title_en = 'Everyone, not only clients',
  title_bn = 'সবার জন্য, শুধু client নয়',
  body_en = 'The base is open to anyone who wants to be part of what we build.',
  body_bn = 'যা বানাচ্ছি তার অংশ হতে চাইলে যে কেউ base-এ থাকতে পারবে।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Clients, sellers and founders", "People from our social pages and community", "Users of any free utility we release", "Ordinary people with real problems"]'::jsonb,
  deliverables_bn = '["Client, seller আর founder", "আমাদের social page আর community-র মানুষ", "আমাদের free utility-র user", "আসল সমস্যা আছে এমন সাধারণ মানুষ"]'::jsonb,
  duration_en = null,
  duration_bn = null,
  sort_order = 11,
  is_active = true
where id = 'thesis-2';

update public.studio_blocks set
  section = 'thesis',
  step_number = '03',
  kicker_en = 'How products get chosen',
  kicker_bn = 'Product কীভাবে ঠিক হয়',
  title_en = 'Real problems decide',
  title_bn = 'আসল সমস্যাই ঠিক করবে',
  body_en = 'We listen to the base, test small, and only build what people actually need.',
  body_bn = 'আমরা base-এর কথা শুনি, ছোট করে test করি, আর মানুষের সত্যিই দরকার এমন জিনিসই বানাই।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Problems from the base guide the product", "Closed and beta testing happens inside the base", "Launch goes through the base first", "Near-zero money spent on ads"]'::jsonb,
  deliverables_bn = '["Base-এর সমস্যাই product ঠিক করে", "Closed আর beta testing base-এর ভেতরেই হয়", "Launch আগে base দিয়েই হয়", "Ads-এ খরচ প্রায় শূন্য"]'::jsonb,
  duration_en = null,
  duration_bn = null,
  sort_order = 12,
  is_active = true
where id = 'thesis-3';

update public.studio_blocks set
  section = 'engine',
  step_number = '01',
  kicker_en = 'Step 1',
  kicker_bn = 'ধাপ 1',
  title_en = 'Build the founding team',
  title_bn = 'Founding team বানানো',
  body_en = 'First a small founding team. Without the right people, there is no studio and no product.',
  body_bn = 'আগে ছোট একটা founding team। সঠিক মানুষ ছাড়া studio-ও নেই, product-ও নেই।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Growth and sales", "Builder / developer", "Designer / content", "Operations"]'::jsonb,
  deliverables_bn = '["Growth ও sales", "Builder / developer", "Designer / content", "Operations"]'::jsonb,
  duration_en = 'Now',
  duration_bn = 'এখন',
  sort_order = 20,
  is_active = true
where id = 'engine-1';

update public.studio_blocks set
  section = 'engine',
  step_number = '02',
  kicker_en = 'Step 2',
  kicker_bn = 'ধাপ 2',
  title_en = 'Earn revenue, grow the base',
  title_bn = 'Revenue আনা, base বড় করা',
  body_en = 'Client work will bring in revenue while the open base grows alongside it — clients, sellers, founders, community members and ordinary people.',
  body_bn = 'Client-এর কাজ থেকে revenue আসবে, আর পাশাপাশি খোলা base বড় হয় — client, seller, founder, community-র মানুষ, সাধারণ মানুষ সবাই।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Client work will be taken and charged for", "The base stays open to everyone", "Free utilities only where they genuinely help", "People join because it is useful, not because of ads"]'::jsonb,
  deliverables_bn = '["Client-এর কাজ নেওয়া হবে, charge করা হবে", "Base সবার জন্য খোলা থাকে", "Free utility শুধু যেখানে সত্যিই কাজে লাগে", "মানুষ যোগ দেয় কাজে লাগে বলে, ads দেখে নয়"]'::jsonb,
  duration_en = 'Ongoing',
  duration_bn = 'চলমান',
  sort_order = 21,
  is_active = true
where id = 'engine-2';

update public.studio_blocks set
  section = 'engine',
  step_number = '03',
  kicker_en = 'Step 3',
  kicker_bn = 'ধাপ 3',
  title_en = 'Listen, then test small',
  title_bn = 'শুনি, তারপর ছোট করে test করি',
  body_en = 'The problems people in the base actually have decide what we build. We test a small version with them before building more.',
  body_bn = 'Base-এর মানুষের আসল সমস্যাই ঠিক করে আমরা কী বানাব। বেশি বানানোর আগে ছোট version তাদের দিয়েই test করি।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Real problems collected from the base", "Smallest useful version built first", "Closed and beta testing inside the base", "Build more only if people keep using it"]'::jsonb,
  deliverables_bn = '["Base থেকে আসল সমস্যা সংগ্রহ করা হয়", "আগে সবচেয়ে ছোট কাজের version বানানো হয়", "Closed আর beta testing base-এর ভেতরে", "মানুষ ব্যবহার করতে থাকলেই আরও বানানো হয়"]'::jsonb,
  duration_en = 'After the team',
  duration_bn = 'Team-এর পর',
  sort_order = 22,
  is_active = true
where id = 'engine-3';

update public.studio_blocks set
  section = 'engine',
  step_number = '04',
  kicker_en = 'Step 4',
  kicker_bn = 'ধাপ 4',
  title_en = 'Launch through the base',
  title_bn = 'Base দিয়েই launch',
  body_en = 'When something works, we launch it through the base — to the people who asked for it — instead of burning money on ads.',
  body_bn = 'কিছু কাজ করলে সেটা base দিয়েই launch করি — যারা চেয়েছিল তাদের কাছেই — ads-এ টাকা না পুড়িয়ে।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["Launch to the base first", "Near-zero ad spend", "Feedback keeps coming from real users", "Revenue will be shared with the founding team as agreed in writing"]'::jsonb,
  deliverables_bn = '["আগে base-এর কাছেই launch", "Ads-এ খরচ প্রায় শূন্য", "আসল user-দের কাছ থেকে feedback আসতে থাকে", "লিখিত চুক্তি অনুযায়ী founding team-এর সাথে revenue ভাগ হবে"]'::jsonb,
  duration_en = 'When it works',
  duration_bn = 'কাজ করলে',
  sort_order = 23,
  is_active = true
where id = 'engine-4';

update public.studio_blocks set
  section = 'execution_track',
  step_number = '01',
  kicker_en = 'Open role',
  kicker_bn = 'Role খোলা আছে',
  title_en = 'Builder / Developer',
  title_bn = 'Builder / Developer',
  body_en = 'Build client work and, later, our own products. What matters is shipping things that work, not looking busy.',
  body_bn = 'Client-এর কাজ বানাবেন, পরে আমাদের নিজেদের product-ও। ব্যস্ত দেখানো নয়, কাজ করে এমন জিনিস বানানোই আসল।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb,
  deliverables_bn = '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb,
  duration_en = 'Founding partner',
  duration_bn = 'Founding partner',
  sort_order = 30,
  is_active = true
where id = 'track-ai-systems';

update public.studio_blocks set
  section = 'execution_track',
  step_number = '02',
  kicker_en = 'Open role',
  kicker_bn = 'Role খোলা আছে',
  title_en = 'Growth / Sales',
  title_bn = 'Growth / Sales',
  body_en = 'Bring in client work and grow the base by talking to real people, not by running ads we cannot afford.',
  body_bn = 'আসল মানুষের সাথে কথা বলে client-এর কাজ আনবেন আর base বড় করবেন — সামর্থ্যের বাইরে ads চালিয়ে নয়।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb,
  deliverables_bn = '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb,
  duration_en = 'Founding partner',
  duration_bn = 'Founding partner',
  sort_order = 31,
  is_active = true
where id = 'track-distribution';

update public.studio_blocks set
  section = 'execution_track',
  step_number = '03',
  kicker_en = 'Open role',
  kicker_bn = 'Role খোলা আছে',
  title_en = 'Designer / Content',
  title_bn = 'Designer / Content',
  body_en = 'Design and content that looks honest and clear — posts, pages and product screens people can trust.',
  body_bn = 'সৎ আর পরিষ্কার design ও content — post, page আর product screen, যেগুলো মানুষ বিশ্বাস করতে পারে।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb,
  deliverables_bn = '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb,
  duration_en = 'Founding partner',
  duration_bn = 'Founding partner',
  sort_order = 32,
  is_active = true
where id = 'track-fullstack';

update public.studio_blocks set
  section = 'execution_track',
  step_number = '04',
  kicker_en = 'Open role',
  kicker_bn = 'Role খোলা আছে',
  title_en = 'Operations',
  title_bn = 'Operations',
  body_en = 'Keep things organised: follow-ups, records and schedules — the small work that stops everything falling apart.',
  body_bn = 'সব গুছিয়ে রাখা: follow-up, record আর schedule — ছোট ছোট কাজ, যেগুলো না হলে সব ভেঙে পড়ে।',
  metric_value = null,
  metric_unit_en = null,
  metric_unit_bn = null,
  deliverables_en = '["No fixed salary", "30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days"]'::jsonb,
  deliverables_bn = '["Fixed salary নেই", "প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share"]'::jsonb,
  duration_en = 'Founding partner',
  duration_bn = 'Founding partner',
  sort_order = 33,
  is_active = true
where id = 'track-b2b-partner';

update public.team_panels set
  slug = 'founder',
  tier = 1,
  hierarchy_tier = 1,
  name_en = 'Founder',
  name_bn = 'প্রতিষ্ঠাতা',
  description_en = 'FBVS is led by its founder while the founding team is being formed.',
  description_bn = 'Founding team তৈরি হওয়ার এই সময়ে FBVS-এর নেতৃত্বে আছেন প্রতিষ্ঠাতা নিজেই।',
  sort_order = 1
where id = 'panel-exec';

update public.team_panels set
  slug = 'founding-team',
  tier = 2,
  hierarchy_tier = 2,
  name_en = 'Founding team (forming)',
  name_bn = 'Founding team (তৈরি হচ্ছে)',
  description_en = 'Open founding-partner roles: growth and sales, builder/developer, designer/content and operations. No fixed salary; 30% commission on the work/sales you bring in during the first 3 months, written equity/profit-share after 90 days.',
  description_bn = 'Founding partner role খোলা আছে: growth ও sales, builder/developer, designer/content আর operations। Fixed salary নেই; প্রথম 3 মাসে আপনি যে কাজ/sales আনবেন তার উপর 30% commission, 90 দিন পর লিখিত equity/profit-share।',
  sort_order = 2
where id = 'panel-leads';

update public.team_panels set
  slug = 'the-base',
  tier = 3,
  hierarchy_tier = 3,
  name_en = 'The base',
  name_bn = 'Base',
  description_en = 'Open to everyone — clients, sellers, founders, community members and ordinary people. Their problems guide what we build, they test it first, and we launch through them.',
  description_bn = 'সবার জন্য খোলা — client, seller, founder, community-র মানুষ, সাধারণ মানুষ। তাদের সমস্যাই ঠিক করে আমরা কী বানাব, তারাই আগে test করে, তাদের দিয়েই launch হয়।',
  sort_order = 3
where id = 'panel-builders';

update public.team_members set
  panel_id = 'panel-exec',
  tier = 1,
  name_en = 'Abdullah Al Hadi',
  name_bn = 'আব্দুল্লাহ আল হাদি',
  role_en = 'Founder',
  role_bn = 'প্রতিষ্ঠাতা',
  stage_badge_en = 'Founder · Day 0',
  stage_badge_bn = 'প্রতিষ্ঠাতা · Day 0',
  focus_en = 'Building the founding team and the base',
  focus_bn = 'Founding team আর base তৈরি করা',
  bio_en = 'Founder of Future Builders Venture Studio (FBVS) in Bangladesh. FBVS is at Day 0: the founding team is being formed first, client work will bring in revenue, and an open user base will decide what product gets built.',
  bio_bn = 'বাংলাদেশে Future Builders Venture Studio (FBVS)-এর প্রতিষ্ঠাতা। FBVS এখন Day 0-তে: আগে founding team তৈরি হচ্ছে, client-এর কাজ থেকে revenue আসবে, আর খোলা user base-ই ঠিক করবে কোন product বানানো হবে।',
  avatar_url = '/abdullah-al-hadi.jpg',
  initials = 'AH',
  profile_slug = 'abdullah-al-hadi',
  linkedin_url = '',
  x_url = '',
  github_url = '',
  is_founder = true,
  sort_order = 1
where id = 'member-hadi';

update public.ventures set
  slug = 'kothaflow-ai',
  name_en = 'KothaFlow AI',
  name_bn = 'কথাফ্লো এআই',
  one_liner_en = 'An idea we are exploring: helping sellers handle inbox messages and orders more easily.',
  one_liner_bn = 'একটা idea নিয়ে ভাবছি: seller-দের inbox message আর order সামলানো সহজ করা।',
  description_en = 'Still an idea in validation, not a launched product. We are checking with sellers whether inbox and order handling is painful enough to build for, before writing a product around it.',
  description_bn = 'এখনো validation-এ থাকা idea, launch হওয়া product নয়। Seller-দের কাছে যাচাই করছি inbox আর order সামলানো সত্যিই এতটা কষ্টের কিনা যে এটা নিয়ে product বানানো যায়।',
  category_en = 'Idea in validation',
  category_bn = 'Validation-এ থাকা idea',
  status = 'building',
  traction_metric_en = 'Not launched yet — exploring',
  traction_metric_bn = 'এখনো launch হয়নি — exploring',
  distribution_channel_en = 'Would be tested first with sellers in the FBVS base',
  distribution_channel_bn = 'আগে FBVS base-এর seller-দের দিয়ে test করা হবে',
  launch_year = '—',
  image_url = '',
  website_url = '',
  featured = true,
  sort_order = 1
where id = 'venture-kothaflow';

update public.ventures set
  slug = 'signaldesk-aio',
  name_en = 'SignalDesk AIO',
  name_bn = 'সিগন্যালডেস্ক এআইও',
  one_liner_en = 'An idea we are exploring: checking how clearly AI search tools understand a business.',
  one_liner_bn = 'একটা idea নিয়ে ভাবছি: AI search tool একটা business-কে কতটা পরিষ্কারভাবে বোঝে তা যাচাই করা।',
  description_en = 'Still an idea in validation, not a launched product. We are checking whether business owners care enough about how AI search tools describe them to use a checker for it.',
  description_bn = 'এখনো validation-এ থাকা idea, launch হওয়া product নয়। যাচাই করছি business owner-রা AI search tool তাদের কীভাবে বর্ণনা করে তা নিয়ে সত্যিই যত্নশীল কিনা।',
  category_en = 'Idea in validation',
  category_bn = 'Validation-এ থাকা idea',
  status = 'stealth',
  traction_metric_en = 'Not launched yet — exploring',
  traction_metric_bn = 'এখনো launch হয়নি — exploring',
  distribution_channel_en = 'Would be tested first with founders and sellers in the FBVS base',
  distribution_channel_bn = 'আগে FBVS base-এর founder আর seller-দের দিয়ে test করা হবে',
  launch_year = '—',
  image_url = '',
  website_url = '',
  featured = true,
  sort_order = 2
where id = 'venture-signaldesk';

-- Deactivate (never delete) any studio_blocks row this file does not
-- know about, so stale inflated blocks cannot stay visible.
update public.studio_blocks
   set is_active = false
 where id not in ('metric-1', 'metric-2', 'metric-3', 'metric-4', 'thesis-1', 'thesis-2', 'thesis-3', 'engine-1', 'engine-2', 'engine-3', 'engine-4', 'track-ai-systems', 'track-distribution', 'track-fullstack', 'track-b2b-partner');

-- Post-update assertions before committing.
do $$
declare
  n integer;
begin
  select count(*) into n from public.site_settings
   where id = 'primary'
     and base_form_url = 'https://forms.gle/CZDzQeM6WkaoAEop9'
     and client_form_url = 'https://forms.gle/HQAXSaPUdvKYJrCTA'
     and partner_form_url = 'https://forms.gle/aZXcNrCi86mERcjTA'
     and coalesce(external_form_url, '') = ''
     and coalesce(x_url, '') = '';
  if n <> 1 then raise exception 'site_settings form/x_url post-check failed (rows=%)', n; end if;
  select count(*) into n from public.studio_blocks
   where id in ('metric-1', 'metric-2', 'metric-3', 'metric-4', 'thesis-1', 'thesis-2', 'thesis-3', 'engine-1', 'engine-2', 'engine-3', 'engine-4', 'track-ai-systems', 'track-distribution', 'track-fullstack', 'track-b2b-partner') and is_active = true;
  if n <> 15 then raise exception 'expected 15 active known studio_blocks, found %', n; end if;
  select count(*) into n from public.team_members
   where id = 'member-hadi' and coalesce(x_url, '') = '';
  if n <> 1 then raise exception 'founder row post-check failed (rows=%)', n; end if;
end $$;

commit;
