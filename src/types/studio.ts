export type Language = 'en' | 'bn';
export type DataSourceMode = 'supabase' | 'local';

export interface SiteSettings {
  id: string;
  studio_name_en: string;
  studio_name_bn: string;
  status_badge_en?: string;
  status_badge_bn?: string;
  tagline_en: string;
  tagline_bn: string;
  hero_headline_en: string;
  hero_headline_bn: string;
  hero_subheadline_en: string;
  hero_subheadline_bn: string;
  cta_label_en: string;
  cta_label_bn: string;
  cta_type?: 'scroll' | 'route' | 'external';
  cta_href: string;
  secondary_cta_label_en: string;
  secondary_cta_label_bn: string;
  secondary_cta_type?: 'modal' | 'scroll' | 'external';
  secondary_cta_href: string;
  hero_image_url: string;
  hero_image_alt_en?: string;
  hero_image_alt_bn?: string;
  hero_card_caption_en?: string;
  hero_card_caption_bn?: string;
  hero_card_sub_en?: string;
  hero_card_sub_bn?: string;
  hero_video_url?: string;
  hero_video_ratio?: string;
  hero_video_enabled?: boolean | string | number | null;
  hero_video_title_bn?: string;
  hero_video_title_en?: string;
  hero_video_caption_bn?: string;
  hero_video_caption_en?: string;
  contact_email: string;
  location_en: string;
  location_bn: string;
  founder_quote_en: string;
  founder_quote_bn: string;
  linkedin_url: string;
  /** Legacy column still in DB; never shown/sent (X unconfirmed). */
  x_url?: string;
  github_url: string;
  facebook_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  facebook_group_url?: string;
  whatsapp_community_url?: string;
  telegram_channel_url?: string;
  discord_url?: string;
  enable_internal_form?: boolean;
  external_form_url?: string;
  base_form_url?: string;
  client_form_url?: string;
  partner_form_url?: string;
  apps_script_form_endpoint?: string;
  footer_b2b_label_en?: string;
  footer_b2b_label_bn?: string;
  footer_b2b_url?: string;
  /** FBVS AI chat widget; shown unless explicitly false. */
  ai_chat_enabled?: boolean;
  ai_chat_greeting_bn?: string;
  ai_chat_greeting_en?: string;
}

export type StudioBlockSection = 'thesis' | 'engine' | 'hero_metric' | 'execution_track';

export interface StudioBlock {
  id: string;
  section: StudioBlockSection;
  step_number: string;
  kicker_en: string;
  kicker_bn: string;
  title_en: string;
  title_bn: string;
  body_en: string;
  body_bn: string;
  metric_value?: string;
  metric_unit_en?: string;
  metric_unit_bn?: string;
  deliverables_en?: string[];
  deliverables_bn?: string[];
  duration_en?: string;
  duration_bn?: string;
  cta_label_en?: string;
  cta_label_bn?: string;
  cta_href?: string;
  is_active?: boolean;
  sort_order: number;
}

export type MemberTier = 1 | 2 | 3;

export interface TeamPanel {
  id: string;
  slug: string;
  tier?: MemberTier;
  hierarchy_tier?: MemberTier;
  name_en: string;
  name_bn: string;
  description_en: string;
  description_bn: string;
  sort_order: number;
}

export interface TeamMember {
  id: string;
  /** FK team_panels(id) ON DELETE SET NULL in DB; '' locally = no panel. */
  panel_id: string;
  tier?: MemberTier;
  name_en: string;
  name_bn: string;
  role_en: string;
  role_bn: string;
  stage_badge_en?: string;
  stage_badge_bn?: string;
  focus_en: string;
  focus_bn: string;
  bio_en: string;
  bio_bn: string;
  avatar_url?: string;
  initials: string;
  profile_slug?: string;
  /** Not shown on the member card; used in crawler/SEO structured data. */
  linkedin_url?: string;
  x_url?: string;
  github_url?: string;
  facebook_url?: string;
  /** Saved in CMS; not shown on the member card yet. */
  whatsapp_url?: string;
  instagram_url?: string;
  /** Saved in CMS; not shown on the member card yet. */
  telegram_url?: string;
  portfolio_url?: string;
  email?: string;
  is_founder?: boolean;
  sort_order: number;
}

export type VentureStatus = 'live' | 'building' | 'stealth';

export interface Venture {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  one_liner_en: string;
  one_liner_bn: string;
  description_en: string;
  description_bn: string;
  category_en: string;
  category_bn: string;
  status: VentureStatus;
  traction_metric_en: string;
  traction_metric_bn: string;
  distribution_channel_en: string;
  distribution_channel_bn: string;
  launch_year: string;
  image_url?: string;
  website_url?: string;
  featured: boolean;
  sort_order: number;
}

export interface StudioDataset {
  site_settings: SiteSettings;
  studio_blocks: StudioBlock[];
  team_panels: TeamPanel[];
  team_members: TeamMember[];
  ventures: Venture[];
}
