-- Future Builders Venture — Supabase PostgreSQL Schema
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
);

alter table public.site_settings add column if not exists status_badge_en text;
alter table public.site_settings add column if not exists status_badge_bn text;
alter table public.site_settings add column if not exists hero_card_caption_en text;
alter table public.site_settings add column if not exists hero_card_caption_bn text;
alter table public.site_settings add column if not exists hero_card_sub_en text;
alter table public.site_settings add column if not exists hero_card_sub_bn text;
alter table public.studio_blocks add column if not exists is_active boolean default true;
alter table public.team_panels add column if not exists hierarchy_tier integer default 3;

alter table public.site_settings enable row level security;
drop policy if exists "fbvs public read" on public.site_settings;
create policy "fbvs public read" on public.site_settings for select using (true);
drop policy if exists "fbvs public write" on public.site_settings;
create policy "fbvs public write" on public.site_settings for all using (true) with check (true);

alter table public.studio_blocks enable row level security;
drop policy if exists "fbvs public read" on public.studio_blocks;
create policy "fbvs public read" on public.studio_blocks for select using (true);
drop policy if exists "fbvs public write" on public.studio_blocks;
create policy "fbvs public write" on public.studio_blocks for all using (true) with check (true);

alter table public.team_panels enable row level security;
drop policy if exists "fbvs public read" on public.team_panels;
create policy "fbvs public read" on public.team_panels for select using (true);
drop policy if exists "fbvs public write" on public.team_panels;
create policy "fbvs public write" on public.team_panels for all using (true) with check (true);

alter table public.team_members enable row level security;
drop policy if exists "fbvs public read" on public.team_members;
create policy "fbvs public read" on public.team_members for select using (true);
drop policy if exists "fbvs public write" on public.team_members;
create policy "fbvs public write" on public.team_members for all using (true) with check (true);

alter table public.ventures enable row level security;
drop policy if exists "fbvs public read" on public.ventures;
create policy "fbvs public read" on public.ventures for select using (true);
drop policy if exists "fbvs public write" on public.ventures;
create policy "fbvs public write" on public.ventures for all using (true) with check (true);

alter table public.applications enable row level security;
drop policy if exists "fbvs public read" on public.applications;
create policy "fbvs public read" on public.applications for select using (true);
drop policy if exists "fbvs public write" on public.applications;
create policy "fbvs public write" on public.applications for all using (true) with check (true);

alter table public.sprint_applications enable row level security;
drop policy if exists "fbvs public read" on public.sprint_applications;
create policy "fbvs public read" on public.sprint_applications for select using (true);
drop policy if exists "fbvs public write" on public.sprint_applications;
create policy "fbvs public write" on public.sprint_applications for all using (true) with check (true);

insert into public.site_settings (id, studio_name_en, studio_name_bn, status_badge_en, status_badge_bn, tagline_en, tagline_bn, hero_headline_en, hero_headline_bn, hero_subheadline_en, hero_subheadline_bn, cta_label_en, cta_label_bn, cta_href, secondary_cta_label_en, secondary_cta_label_bn, secondary_cta_href, hero_image_url, contact_email, location_en, location_bn, founder_quote_en, founder_quote_bn, linkedin_url, x_url, github_url, facebook_url, instagram_url, youtube_url, facebook_group_url, whatsapp_community_url, telegram_channel_url, enable_internal_form, external_form_url, telegram_bot_token, telegram_chat_id, footer_b2b_label_en, footer_b2b_label_bn, footer_b2b_url) values ('primary', 'Future Builders Venture', 'ফিউচার বিল্ডার্স ভেঞ্চার', 'Cohort 01 • 3 Founding Seats Open', 'কোহর্ট ০১ • ৩টি ফাউন্ডিং সিট খোলা', 'Distribution-First AI Venture Studio & Startup Factory', 'ডিস্ট্রিবিউশন-ফার্স্ট এআই ভেঞ্চার স্টুডিও এবং স্টার্টআপ ফ্যাক্টরি', 'Stop Building Products Nobody Wants.', 'কেউ চায় না এমন প্রোডাক্ট বানানো বন্ধ করুন।', 'We build free tools to capture real demand first, fund growth with 14-day B2B MVPs, and launch AI Micro-SaaS with zero ad spend.', 'আমরা আগে ফ্রি টুল দিয়ে বাস্তব চাহিদা যাচাই করি, ১৪ দিনের B2B MVP দিয়ে গ্রোথ ফান্ড করি এবং শূন্য বিজ্ঞাপন খরচে AI Micro-SaaS লঞ্চ করি।', 'Apply for Cohort 01', 'কোহর্ট ০১-এ আবেদন', '/#apply-section', 'Join Our Ecosystem', 'ইকোসিস্টেমে যুক্ত হোন', '#ecosystem', '/src/assets/images/studio_hero_obsidian_1796194571439.jpg', 'fbventure.contact@gmail.com', 'Dhaka, Bangladesh · Cohort 01 — Active Lab', 'ঢাকা, বাংলাদেশ · কোহর্ট ০১ — সক্রিয় ল্যাব', 'Code is cheap now. Real demand, owned distribution, and 7-day execution speed are the only moats left.', 'এখন কোড লেখা সহজ। বাস্তব চাহিদা, নিজস্ব ডিস্ট্রিবিউশন আর ৭ দিনে কাজ শেষ করার গতিই একমাত্র আসল শক্তি।', '', 'https://x.com/futurebuildersv', '', 'https://facebook.com/futurebuildersventure', 'https://instagram.com/futurebuildersvs', '', 'https://facebook.com/groups/futurebuildersventure', 'https://chat.whatsapp.com/futurebuildersventure', 'https://t.me/futurebuildersventure', true, '', '', '', 'Request a 14-Day B2B MVP Pilot', '১৪-দিনের B2B MVP পাইলট অনুরোধ', 'https://future-builders-venture.vercel.app/#apply-section') on conflict (id) do update set studio_name_en=excluded.studio_name_en, studio_name_bn=excluded.studio_name_bn, status_badge_en=excluded.status_badge_en, status_badge_bn=excluded.status_badge_bn, tagline_en=excluded.tagline_en, tagline_bn=excluded.tagline_bn, hero_headline_en=excluded.hero_headline_en, hero_headline_bn=excluded.hero_headline_bn, hero_subheadline_en=excluded.hero_subheadline_en, hero_subheadline_bn=excluded.hero_subheadline_bn, cta_label_en=excluded.cta_label_en, cta_label_bn=excluded.cta_label_bn, cta_href=excluded.cta_href, secondary_cta_label_en=excluded.secondary_cta_label_en, secondary_cta_label_bn=excluded.secondary_cta_label_bn, secondary_cta_href=excluded.secondary_cta_href, hero_image_url=excluded.hero_image_url, contact_email=excluded.contact_email, location_en=excluded.location_en, location_bn=excluded.location_bn, founder_quote_en=excluded.founder_quote_en, founder_quote_bn=excluded.founder_quote_bn, linkedin_url=excluded.linkedin_url, x_url=excluded.x_url, github_url=excluded.github_url, facebook_url=excluded.facebook_url, instagram_url=excluded.instagram_url, youtube_url=excluded.youtube_url, facebook_group_url=excluded.facebook_group_url, whatsapp_community_url=excluded.whatsapp_community_url, telegram_channel_url=excluded.telegram_channel_url, enable_internal_form=excluded.enable_internal_form, external_form_url=excluded.external_form_url, telegram_bot_token=excluded.telegram_bot_token, telegram_chat_id=excluded.telegram_chat_id, footer_b2b_label_en=excluded.footer_b2b_label_en, footer_b2b_label_bn=excluded.footer_b2b_label_bn, footer_b2b_url=excluded.footer_b2b_url;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, sort_order) values ('metric-1', 'hero_metric', '01', 'Studio Stage', 'স্টুডিও ধাপ', 'Active Lab', 'সক্রিয় ল্যাব', 'Founding cohort actively validating utilities and shipping B2B MVPs.', 'ফাউন্ডিং কোহর্ট সরাসরি ইউটিলিটি টুল ও বিটুবি এমভিপি নির্মাণ করছে।', 'Cohort 01', 'Active Lab · Dhaka & Global', 'সক্রিয় ল্যাব · ঢাকা ও গ্লোবাল', 1) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, metric_value=excluded.metric_value, metric_unit_en=excluded.metric_unit_en, metric_unit_bn=excluded.metric_unit_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, sort_order) values ('metric-2', 'hero_metric', '02', 'Entry Gate', 'প্রবেশ ধাপ', 'Proof-of-Work Sprint', 'প্রুফ-অব-ওয়ার্ক স্প্রিন্ট', 'No resume theater. Earn Track Lead or Partner seats by shipping in 7 days.', 'সিভি নয়—৭ দিনের বাস্তব কাজে ট্র্যাক লিড বা পার্টনার আসন অর্জন।', '7 Days', 'Merit-only builder evaluation', 'বাস্তব কাজের মাধ্যমে মূল্যায়ন', 2) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, metric_value=excluded.metric_value, metric_unit_en=excluded.metric_unit_en, metric_unit_bn=excluded.metric_unit_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, sort_order) values ('metric-3', 'hero_metric', '03', 'Cashflow Engine', 'ক্যাশফ্লো ইঞ্জিন', 'Lean B2B MVPs', 'লিন বিটুবি এমভিপি', 'Fixed-scope 14-day B2B builds that fund our internal AI Micro-SaaS lab.', '১৪ দিনের নির্দিষ্ট বিটুবি এমভিপি যা স্টুডিওর নিজস্ব সাস ল্যাব ফান্ড করে।', '14 Days', 'Demand-backed B2B MVP cycle', 'চাহিদা-ভিত্তিক B2B MVP সাইকেল', 3) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, metric_value=excluded.metric_value, metric_unit_en=excluded.metric_unit_en, metric_unit_bn=excluded.metric_unit_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, metric_value, metric_unit_en, metric_unit_bn, sort_order) values ('metric-4', 'hero_metric', '04', 'Acquisition Rule', 'গ্রোথ নীতি', 'Zero Ad Spend', 'শূন্য বিজ্ঞাপন খরচ', 'Free tools and organic creator loops validate every product before launch.', 'পেইড বিজ্ঞাপন ছাড়াই ফ্রি টুল ও অর্গানিক লুপে প্রতিটি প্রোডাক্ট যাচাই।', '$0 Ads', 'Free-tool & organic demand first', 'ফ্রি টুল ও অর্গানিক চাহিদা প্রথম', 4) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, metric_value=excluded.metric_value, metric_unit_en=excluded.metric_unit_en, metric_unit_bn=excluded.metric_unit_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, is_active, sort_order) values ('thesis-1', 'thesis', '01', 'Hourly Trap', 'ঘণ্টাভিত্তিক ফাঁদ', 'Traditional Agency', 'প্রচলিত এজেন্সি', 'Trades time for one-off client code.', 'সময়ের বিনিময়ে কেবল ক্লায়েন্টের কাজ।', '["Builds client specs with zero IP ownership", "Zero equity or compounding recurring revenue", "Starts at zero every single month", "Slow resume hiring & bloated retainers"]'::jsonb, '["ক্লায়েন্টের কাজ—নিজস্ব কোনো প্রোডাক্ট মালিকানা নেই", "ইক্যুইটি বা রিকারিং রেভিনিউয়ের সুযোগ নেই", "প্রতি মাসে শূন্য থেকে নতুন ক্লায়েন্ট খুঁজতে হয়", "ধীরগতির নিয়োগ ও অপ্রয়োজনীয় এজেন্সি খরচ"]'::jsonb, true, 10) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, is_active=excluded.is_active, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, is_active, sort_order) values ('thesis-2', 'thesis', '02', 'Distribution Blindspot', 'ডিস্ট্রিবিউশন সংকট', 'Solo Dev', 'সোলো ডেভেলপার', 'Ships quietly into an empty room.', 'গ্রাহক যাচাই ছাড়াই একা কোড করে।', '["Months coding before proving real demand", "No owned audience or launch channel", "High burnout juggling code, sales & design", "Cash runs dry before product-market fit"]'::jsonb, '["চাহিদা যাচাইয়ের আগেই মাসের পর মাস কোডিং", "নিজস্ব অডিয়েন্স বা অর্গানিক লঞ্চ চ্যানেল নেই", "কোড, সেলস ও ডিজাইন একা সামলাতে গিয়ে ক্লান্তি", "প্রোডাক্ট-মার্কেট ফিটের আগেই ফান্ড শেষ"]'::jsonb, true, 11) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, is_active=excluded.is_active, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, is_active, sort_order) values ('thesis-3', 'thesis', '03', 'Cohort 01 · Active Lab', 'কোহর্ট ০১ · সক্রিয় ল্যাব', 'Future Builders Venture', 'ফিউচার বিল্ডার্স ভেঞ্চার', 'Demand first. Funded builds. Shared equity.', 'আগে চাহিদা। ফান্ডেড নির্মাণ। যৌথ ইক্যুইটি।', '["Free tools capture verified pain data first", "14-day B2B MVPs fund studio runway", "Zero-ad-spend AI Micro-SaaS launches", "7-day sprint earns revenue-share & equity"]'::jsonb, '["ফ্রি টুলে আগে বাস্তব সমস্যার প্রমাণ সংগ্রহ", "১৪-দিনের B2B MVP স্টুডিওর গ্রোথ ফান্ড করে", "শূন্য বিজ্ঞাপন খরচে AI Micro-SaaS লঞ্চ", "৭-দিনের স্প্রিন্টে রেভিনিউ-শেয়ার ও ইক্যুইটি অর্জন"]'::jsonb, true, 12) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, is_active=excluded.is_active, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, duration_en, duration_bn, deliverables_en, deliverables_bn, sort_order) values ('engine-1', 'engine', '01', 'Stage 01', 'ধাপ ০১', 'Free Utility Tool', 'ফ্রি ইউটিলিটি টুল', 'Drop a fast, single-purpose free tool into active communities to capture real pain points.', 'সক্রিয় কমিউনিটিতে একটি কার্যকর ফ্রি টুল ছেড়ে ব্যবহারকারীদের আসল সমস্যা শনাক্ত করি।', 'Days 1–5', 'দিন ১–৫', '["Live single-purpose free web tool", "Verified usage telemetry & user pain logs", "Organic waitlist with zero ad spend"]'::jsonb, '["লাইভ সিঙ্গেল-পারপাস ফ্রি ওয়েব টুল", "ব্যবহারকারীর বাস্তব সমস্যার প্রমাণিত ডেটা", "বিজ্ঞাপন ছাড়াই অর্গানিক ওয়েটলিস্ট"]'::jsonb, 20) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, duration_en=excluded.duration_en, duration_bn=excluded.duration_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, duration_en, duration_bn, deliverables_en, deliverables_bn, sort_order) values ('engine-2', 'engine', '02', 'Stage 02', 'ধাপ ০২', 'Verified Pain Data', 'যাচাইকৃত পেইন ডেটা', 'Filter out nice-to-haves. Only workflows people repeatedly struggle with pass the studio gate.', 'অনুমান বাদ দিয়ে কেবল যে সমস্যাগুলো মানুষ বারবার মুখোমুখি হয় তা-ই পরবর্তী ধাপে যায়।', 'Days 6–9', 'দিন ৬–৯', '["Direct buyer interviews & willingness-to-pay proof", "Locked single-workflow product spec", "Clear pricing & distribution channel plan"]'::jsonb, '["সরাসরি গ্রাহক ইন্টারভিউ ও পেমেন্ট আগ্রহের প্রমাণ", "নির্দিষ্ট একটি সমস্যার প্রোডাক্ট স্পেক", "স্পষ্ট প্রাইসিং ও ডিস্ট্রিবিউশন পরিকল্পনা"]'::jsonb, 21) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, duration_en=excluded.duration_en, duration_bn=excluded.duration_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, duration_en, duration_bn, deliverables_en, deliverables_bn, sort_order) values ('engine-3', 'engine', '03', 'Stage 03', 'ধাপ ০৩', '14-Day B2B MVP', '১৪-দিনের B2B MVP', 'Ship a paid lean B2B version in two weeks on shared studio rails to fund continued product velocity.', 'শেয়ার্ড স্টুডিও স্ট্যাকে দুই সপ্তাহে পেইড বিটুবি এমভিপি লঞ্চ করে পরবর্তী গ্রোথ ফান্ড করি।', 'Days 10–23', 'দিন ১০–২৩', '["Production B2B MVP with auth & billing", "First paid pilot customers onboarded", "Weekly retention & workflow accuracy loop"]'::jsonb, '["অথ ও বিলিংসহ প্রোডাকশন B2B MVP", "প্রথম পেইড পাইলট গ্রাহক অনবোর্ডিং", "সাপ্তাহিক রিটেনশন ও ওয়ার্কফ্লো উন্নয়ন"]'::jsonb, 22) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, duration_en=excluded.duration_en, duration_bn=excluded.duration_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, duration_en, duration_bn, deliverables_en, deliverables_bn, sort_order) values ('engine-4', 'engine', '04', 'Stage 04', 'ধাপ ০৪', 'AI Micro-SaaS Launch', 'AI Micro-SaaS লঞ্চ', 'Turn proven B2B demand into an independent AI Micro-SaaS with revenue-share and founding equity.', 'প্রমাণিত চাহিদাকে রেভিনিউ-শেয়ার ও ফাউন্ডিং ইক্যুইটিসহ স্বতন্ত্র AI Micro-SaaS কোম্পানিতে রূপ দিই।', 'Day 24+', 'দিন ২৪+', '["Self-serve Micro-SaaS launched to owned audience", "Track Lead promoted to Venture Partner with equity", "Compounding organic distribution loop"]'::jsonb, '["নিজস্ব অডিয়েন্সে সেলফ-সার্ভ Micro-SaaS লঞ্চ", "ট্র্যাক লিডের ইক্যুইটিসহ ভেঞ্চার পার্টনারে উন্নীত হওয়া", "স্বয়ংক্রিয় অর্গানিক ডিস্ট্রিবিউশন লুপ"]'::jsonb, 23) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, duration_en=excluded.duration_en, duration_bn=excluded.duration_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, sort_order) values ('track-ai-systems', 'execution_track', '01', 'Cohort 01 · Seat Open', 'কোহর্ট ০১ · আসন খোলা', 'AI Systems & Agent Track', 'এআই সিস্টেমস ও এজেন্ট ট্র্যাক', 'Own deterministic LLM pipelines, tool calling, and real-world agent reliability.', 'নির্ভরযোগ্য এলএলএম পাইপলাইন, টুল অর্কেস্ট্রেশন এবং এআই এজেন্ট সিস্টেমের দায়িত্ব।', '["What You Own: AI core architecture & evaluation rails", "7-Day Deliverable: Working AI agent workflow solving 1 real bottleneck"]'::jsonb, '["আপনি যা পরিচালনা করবেন: এআই কোর আর্কিটেকচার ও ইভ্যালুয়েশন সিস্টেম", "৭ দিনের আউটপুট: ১টি বাস্তব সমস্যা সমাধানকারী লাইভ এআই এজেন্ট ওয়ার্কফ্লো"]'::jsonb, 30) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, sort_order) values ('track-distribution', 'execution_track', '02', 'Cohort 01 · Seat Open', 'কোহর্ট ০১ · আসন খোলা', 'Organic Distribution Track', 'অর্গানিক ডিস্ট্রিবিউশন ট্র্যাক', 'Own zero-ad-spend product drops, creator hooks, and community waitlist loops.', 'পেইড বিজ্ঞাপন ছাড়াই প্রোডাক্ট ড্রপ, কনটেন্ট হুক এবং কমিউনিটি ওয়েটলিস্ট লুপ পরিচালনা।', '["What You Own: Free-tool launches & organic demand funnels", "7-Day Deliverable: 3 distribution assets driving live tool signups"]'::jsonb, '["আপনি যা পরিচালনা করবেন: ফ্রি-টুল লঞ্চ ও অর্গানিক ডিমান্ড ফানেল", "৭ দিনের আউটপুট: লাইভ টুল সাইনআপ আনার ৩টি ডিস্ট্রিবিউশন অ্যাসেট"]'::jsonb, 31) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, sort_order) values ('track-fullstack', 'execution_track', '03', 'Cohort 01 · Seat Open', 'কোহর্ট ০১ · আসন খোলা', 'Full-Stack Micro-SaaS Track', 'ফুল-স্ট্যাক মাইক্রো-সাস ট্র্যাক', 'Ship crisp free utilities and 14-day B2B MVPs on React, TypeScript, and Supabase.', 'রিঅ্যাক্ট, টাইপস্ক্রিপ্ট ও সুপাবেসে দ্রুত ফ্রি টুল ও ১৪-দিনের বিটুবি এমভিপি নির্মাণ।', '["What You Own: Product frontend, auth, billing & deployment speed", "7-Day Deliverable: Shipped responsive utility tool live on Vercel"]'::jsonb, '["আপনি যা পরিচালনা করবেন: প্রোডাক্ট ফ্রন্টএন্ড, অথ, বিলিং ও দ্রুত ডিপ্লয়মেন্ট", "৭ দিনের আউটপুট: ভার্সেলে লাইভ একটি পূর্ণাঙ্গ রেসপন্সিভ ইউটিলিটি টুল"]'::jsonb, 32) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.studio_blocks (id, section, step_number, kicker_en, kicker_bn, title_en, title_bn, body_en, body_bn, deliverables_en, deliverables_bn, sort_order) values ('track-b2b-partner', 'execution_track', '04', 'B2B Partnerships', 'বিটুবি পার্টনারশিপ', 'Venture Partner & B2B Pilot Track', 'ভেঞ্চার পার্টনার ও বিটুবি পাইলট ট্র্যাক', 'Bring a verified industry bottleneck and co-lead a 14-day MVP spin-out with equity.', 'বাস্তব ইন্ডাস্ট্রি সমস্যা নিয়ে ১৪-দিনের এমভিপি ও ইক্যুইটি স্পিন-আউটে সহ-নেতৃত্ব দিন।', '["What You Own: Customer discovery, pilot closing & vertical GTM", "7-Day Deliverable: Validated pain spec + 3 B2B pilot commitments"]'::jsonb, '["আপনি যা পরিচালনা করবেন: কাস্টমার ডিসকভারি, পাইলট ক্লোজিং ও ভার্টিক্যাল জিটিএম", "৭ দিনের আউটপুট: যাচাইকৃত সমস্যার স্পেক + ৩টি বিটুবি পাইলট আগ্রহ"]'::jsonb, 33) on conflict (id) do update set section=excluded.section, step_number=excluded.step_number, kicker_en=excluded.kicker_en, kicker_bn=excluded.kicker_bn, title_en=excluded.title_en, title_bn=excluded.title_bn, body_en=excluded.body_en, body_bn=excluded.body_bn, deliverables_en=excluded.deliverables_en, deliverables_bn=excluded.deliverables_bn, sort_order=excluded.sort_order;
insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order) values ('panel-exec', 'chief-leadership', 1, 1, 'Founder & Chief Panel', 'প্রতিষ্ঠাতা ও চিফ প্যানেল', 'Studio thesis, distribution architecture, and Cohort 01 lab direction.', 'স্টুডিও থিসিস, ডিস্ট্রিবিউশন আর্কিটেকচার এবং কোহর্ট ০১ ল্যাব পরিচালনা।', 1) on conflict (id) do update set slug=excluded.slug, tier=excluded.tier, hierarchy_tier=excluded.hierarchy_tier, name_en=excluded.name_en, name_bn=excluded.name_bn, description_en=excluded.description_en, description_bn=excluded.description_bn, sort_order=excluded.sort_order;
insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order) values ('panel-leads', 'track-leads', 2, 2, 'Cohort 01 · Track Leads', 'কোহর্ট ০১ · ট্র্যাক লিডস', '3 founding seats currently open via the 7-Day Proof-of-Work Sprint.', '৭-দিনের প্রুফ-অব-ওয়ার্ক স্প্রিন্টের মাধ্যমে ৩টি ফাউন্ডিং আসন খোলা রয়েছে।', 2) on conflict (id) do update set slug=excluded.slug, tier=excluded.tier, hierarchy_tier=excluded.hierarchy_tier, name_en=excluded.name_en, name_bn=excluded.name_bn, description_en=excluded.description_en, description_bn=excluded.description_bn, sort_order=excluded.sort_order;
insert into public.team_panels (id, slug, tier, hierarchy_tier, name_en, name_bn, description_en, description_bn, sort_order) values ('panel-builders', 'sprint-builders', 3, 3, 'Sprint Builders', 'স্প্রিন্ট বিল্ডারস', 'Graduates who ship real deliverables during active Cohort 01 sprints.', 'কোহর্ট ০১ স্প্রিন্টে বাস্তব কাজ সম্পন্নকারী নির্মাতারা এখানে যুক্ত হবেন।', 3) on conflict (id) do update set slug=excluded.slug, tier=excluded.tier, hierarchy_tier=excluded.hierarchy_tier, name_en=excluded.name_en, name_bn=excluded.name_bn, description_en=excluded.description_en, description_bn=excluded.description_bn, sort_order=excluded.sort_order;
insert into public.team_members (id, panel_id, tier, name_en, name_bn, role_en, role_bn, stage_badge_en, stage_badge_bn, focus_en, focus_bn, bio_en, bio_bn, avatar_url, initials, profile_slug, linkedin_url, x_url, github_url, is_founder, sort_order) values ('member-hadi', 'panel-exec', 1, 'Abdullah Al Hadi', 'আব্দুল্লাহ আল হাদী', 'Founder & CEO', 'প্রতিষ্ঠাতা ও প্রধান নির্বাহী (CEO)', 'Founder · Cohort 01', 'প্রতিষ্ঠাতা · কোহর্ট ০১', 'Distribution Strategy · Venture Architecture · AI Product Lab', 'ডিস্ট্রিবিউশন কৌশল · ভেঞ্চার আর্কিটেকচার · এআই প্রোডাক্ট ল্যাব', 'Founder of Future Builders Venture in Dhaka. Leading Cohort 01 to prove a repeatable path from free demand-capture utilities to 14-day funded B2B MVPs and zero-ad-spend AI Micro-SaaS.', 'ঢাকায় ফিউচার বিল্ডার্স ভেঞ্চারের প্রতিষ্ঠাতা। ফ্রি ইউটিলিটি টুল থেকে ১৪ দিনের ফান্ডেড B2B MVP এবং শূন্য বিজ্ঞাপন খরচে AI Micro-SaaS নির্মাণের পুনরাবৃত্তিযোগ্য ল্যাব কোহর্ট ০১ পরিচালনা করছেন।', '/abdullah-al-hadi.jpg', 'AH', 'abdullah-al-hadi', '', 'https://x.com/futurebuildersv', '', true, 1) on conflict (id) do update set panel_id=excluded.panel_id, tier=excluded.tier, name_en=excluded.name_en, name_bn=excluded.name_bn, role_en=excluded.role_en, role_bn=excluded.role_bn, stage_badge_en=excluded.stage_badge_en, stage_badge_bn=excluded.stage_badge_bn, focus_en=excluded.focus_en, focus_bn=excluded.focus_bn, bio_en=excluded.bio_en, bio_bn=excluded.bio_bn, avatar_url=excluded.avatar_url, initials=excluded.initials, profile_slug=excluded.profile_slug, linkedin_url=excluded.linkedin_url, x_url=excluded.x_url, github_url=excluded.github_url, is_founder=excluded.is_founder, sort_order=excluded.sort_order;
insert into public.ventures (id, slug, name_en, name_bn, one_liner_en, one_liner_bn, description_en, description_bn, category_en, category_bn, status, traction_metric_en, traction_metric_bn, distribution_channel_en, distribution_channel_bn, launch_year, image_url, website_url, featured, sort_order) values ('venture-kothaflow', 'kothaflow-ai', 'KothaFlow AI', 'কথাফ্লো এআই', 'Bangla & Banglish inbox triage tool built for busy social commerce teams.', 'ব্যস্ত সোশ্যাল কমার্স টিমের জন্য বাংলা ও বাংলিশ ইনবক্স অটোমেশন টুল।', 'Currently in Cohort 01 lab validation. Starts as a free order-reply template & sizing helper to capture real merchant workflow bottlenecks before expanding into a lean B2B inbox copilot.', 'বর্তমানে কোহর্ট ০১ ল্যাবে ভ্যালিডেশন পর্যায়ে রয়েছে। মার্চেন্টদের বাস্তব ইনবক্স সমস্যা যাচাইয়ের জন্য ফ্রি রিপ্লাই ও অর্ডার হেল্পার দিয়ে শুরু হয়ে লিন বিটুবি কোপাইলটে রূপান্তরিত হচ্ছে।', 'Commerce Utility', 'কমার্স ইউটিলিটি', 'building', 'Cohort 01 · Active Lab Build', 'কোহর্ট ০১ · সক্রিয় ল্যাব নির্মাণ', 'Free merchant utility tool & Facebook operator groups', 'ফ্রি মার্চেন্ট ইউটিলিটি টুল ও ফেসবুক অপারেটর গ্রুপ', '2026', '/src/assets/images/venture_distribution_ai_1796194573701.jpg', 'https://future-builders-venture.vercel.app/#apply-section', true, 1) on conflict (id) do update set slug=excluded.slug, name_en=excluded.name_en, name_bn=excluded.name_bn, one_liner_en=excluded.one_liner_en, one_liner_bn=excluded.one_liner_bn, description_en=excluded.description_en, description_bn=excluded.description_bn, category_en=excluded.category_en, category_bn=excluded.category_bn, status=excluded.status, traction_metric_en=excluded.traction_metric_en, traction_metric_bn=excluded.traction_metric_bn, distribution_channel_en=excluded.distribution_channel_en, distribution_channel_bn=excluded.distribution_channel_bn, launch_year=excluded.launch_year, image_url=excluded.image_url, website_url=excluded.website_url, featured=excluded.featured, sort_order=excluded.sort_order;
insert into public.ventures (id, slug, name_en, name_bn, one_liner_en, one_liner_bn, description_en, description_bn, category_en, category_bn, status, traction_metric_en, traction_metric_bn, distribution_channel_en, distribution_channel_bn, launch_year, image_url, website_url, featured, sort_order) values ('venture-signaldesk', 'signaldesk-aio', 'SignalDesk AIO', 'সিগন্যালডেস্ক এআইও', 'Free JSON-LD & AI search readiness checker turning into a B2B visibility suite.', 'ফ্রি JSON-LD ও এআই সার্চ রেডিনেস চেকার থেকে বিটুবি ভিজিবিলিটি স্যুট।', 'Tests how clearly ChatGPT, Perplexity, and Google parse a brand entity. Validating demand through an open schema & llms.txt audit wedge before scaling the automated monitoring tier.', 'চ্যাটজিপিটি, পারপ্লেক্সিটি ও গুগল একটি ব্র্যান্ডকে কতটা স্পষ্টভাবে বুঝতে পারে তা যাচাই করে। ফ্রি স্কিমা ও llms.txt অডিট টুলের মাধ্যমে চাহিদা যাচাই চলছে।', 'AIO Infrastructure', 'এআইও অবকাঠামো', 'stealth', 'Cohort 01 · Validating Free Wedge', 'কোহর্ট ০১ · ফ্রি টুল ভ্যালিডেশন', 'Free schema auditor & founder teardowns', 'ফ্রি স্কিমা অডিটর ও ফাউন্ডার টিয়ারডাউন', '2026', '/src/assets/images/venture_factory_engine_1796194574294.jpg', 'https://future-builders-venture.vercel.app/#apply-section', true, 2) on conflict (id) do update set slug=excluded.slug, name_en=excluded.name_en, name_bn=excluded.name_bn, one_liner_en=excluded.one_liner_en, one_liner_bn=excluded.one_liner_bn, description_en=excluded.description_en, description_bn=excluded.description_bn, category_en=excluded.category_en, category_bn=excluded.category_bn, status=excluded.status, traction_metric_en=excluded.traction_metric_en, traction_metric_bn=excluded.traction_metric_bn, distribution_channel_en=excluded.distribution_channel_en, distribution_channel_bn=excluded.distribution_channel_bn, launch_year=excluded.launch_year, image_url=excluded.image_url, website_url=excluded.website_url, featured=excluded.featured, sort_order=excluded.sort_order;
