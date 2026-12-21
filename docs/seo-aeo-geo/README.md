# FBVS SEO / AEO / GEO — Reusable Setup

Canonical identity: **Future Builders Venture Studio (FBVS)**, Bangladesh.
Founder: **Abdullah Al Hadi**. Contact: fbventure.contact@gmail.com.
Live origin (no custom domain yet): https://future-builders-venture.vercel.app

This folder is the rebuild-proof record. If the website is rebuilt or
replaced, re-apply everything here and the search/AI visibility setup is
restored. Nothing here guarantees ranking — it maximises indexation,
entity clarity, and AI-answer citability. Brand searches are winnable;
generic category searches need time and genuine third-party mentions.

## Architecture (what exists and where)

| Piece | File | Purpose |
|---|---|---|
| Identity source of truth | `src/seo/routes.ts` | Canonical name, origin, route meta |
| Home meta + JSON-LD graph | `index.html` (`SEO_JSONLD` / `SEO_STATIC` markers) | One title/description/canonical/OG set, Organization + WebSite + founder Person |
| Static prerender shells | `scripts/prerender.mjs` | Per-route HTML for non-JS crawlers: `/about`, `/founder/abdullah-al-hadi`, `/join`, `/bn`, real `404.html` (`/team` is dynamic, see below — no static shell, it would shadow the function) |
| Dynamic team page | `api/team.mjs` + `api/_team-seo.mjs` | `/team` rendered at request time from Supabase CMS: every confirmed teammate's name (EN+BN), role, focus, bio, photo + alt text, Person schema, ItemList, Organization `employee` — on the one team page, no per-member page needed |
| Dynamic image sitemap | `api/image-sitemap.mjs` | `/image-sitemap.xml` with logo, founder, and every teammate photo (name/role/FBVS captions) for Google Images |
| Routing | `vercel.json` | `rewrites` **array** (Vercel has no `beforeFiles`/`afterFiles` — that is Next.js and fails deploy validation): `/team` → `/api/team`, `/image-sitemap.xml` → `/api/image-sitemap`, prerendered routes → their `index.html`. Filesystem wins over rewrites, so never ship a static `dist/team/index.html` or `public/image-sitemap.xml` |
| Crawler access | `public/robots.txt` | Explicit allow: Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Google-Extended, GPTBot, ClaudeBot; `/admin` disallowed; both sitemaps declared |
| Sitemap | `public/sitemap.xml` | 6 canonical URLs + en/bn hreflang |
| AI summary file | `public/llms.txt` | Optional, cheap; no measurable ranking effect — keep expectations zero |
| Favicon / site name | `scripts/generate-icons.mjs`, `public/site.webmanifest` | Square lime FB icons (favicon.ico 16/32/48, 48/96/192/512, apple-touch 180), manifest name "Future Builders Venture Studio (FBVS)", short_name "FBVS" — fixes Google showing "Vercel" + globe icon |
| Photo alt text | `src/components/PortraitMemberCard.tsx` | `"<Name>, <Role> at Future Builders Venture Studio (FBVS)"` |

## How CMS teammates become searchable (no SEO work per member)

1. Add the member in the CMS admin (Supabase `team_members` + panel in
   `team_panels`): name EN + BN, role, focus, bio, photo (`avatar_url`),
   optional LinkedIn/X/GitHub, `profile_slug`.
2. Within ~5 minutes (edge cache `s-maxage=300`), `/team` static HTML and
   Person JSON-LD include them, anchored at `/team#<profile-slug>`, and
   `/image-sitemap.xml` includes their photo.
3. Google/AI crawlers pick it up on next crawl. Searches like
   "<Name>", "<Name> FBVS", "FBVS <Role> <Name>", "Future Builders <Role>"
   can then match the team page; the photo can appear in Google Images.
4. Only confirmed members belong in the CMS team tables — everything there
   is public and indexable. Never add unconfirmed leads.

Requirements: Vercel env `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
(same values the browser app uses; anon key is public, RLS must allow
public SELECT on `team_panels`/`team_members`). If Supabase is unreachable,
`/team` falls back to founder-only content — never broken, never empty.

## Rebuild / replace checklist

1. Keep one canonical name everywhere: "Future Builders Venture Studio
   (FBVS)". No aliases ("FB Studio", "FB Venture") in title/meta/schema/UI.
2. Server-render or prerender every public route: unique title, meta
   description, canonical, OG/Twitter, answer-first visible text readable
   without JS. AI crawlers do not render JS.
3. JSON-LD graph: Organization (alternateName "FBVS", logo square ≥512,
   email, founder, sameAs socials, employee list), WebSite, founder Person
   + ProfilePage, per-member Person on /team, BreadcrumbList. Schema must
   match visible text; never invent members, clients, revenue, funding.
4. Square favicon set + webmanifest + `og:site_name` (see above) so Google
   shows FBVS name/logo, not the host's.
5. `robots.txt` allowing search + AI crawlers, `sitemap.xml`,
   dynamic `image-sitemap.xml`, `llms.txt` (optional).
6. Real 404 for unknown URLs (no soft-404 homepage).
7. Honest Day-0 framing in copy: team first → free utility → pain points →
   MVP → closed beta; not an agency; audience = business owners,
   e-commerce sellers, startup founders.
8. Bengali landing (`/bn`) with hreflang pair to home.
9. After deploy: Google Search Console (URL-prefix property, HTML-file
   verification) — submit both sitemaps, request indexing per page
   (daily quota exists; retry next day). Bing Webmaster — import from
   Search Console, submit sitemap. IndexNow ping for Bing/Yandex/Naver
   (key file in `public/`, POST URLs to api.indexnow.org).
10. Align social profiles (Facebook Page, Instagram @futurebuildersvs,
    GitHub org futurebuildersvs): identical name, definition bio, website
    link. Cross-link founder portfolio ↔ FBVS.
11. Custom domain later: replace origin in `src/seo/routes.ts`,
    `index.html`, `api/_team-seo.mjs`, `scripts/prerender.mjs`,
    robots/sitemap/llms, then 301 the vercel.app origin. Do this before
    building citations if possible.

## Keyword / query targets (clusters, not stuffing)

- Brand: "Future Builders Venture Studio", "FBVS Bangladesh",
  "Future Builders Venture Studio Bangladesh"
- Founder: "Abdullah Al Hadi Future Builders", "Abdullah Al Hadi founder
  FBVS", "আব্দুল্লাহ আল হাদি FBVS" — never bare "Hadi" (news collision)
- Team: "<Member name>", "<Member name> FBVS", "FBVS <role>",
  "Future Builders <role> <name>"
- Category long-tail: "AI venture studio Bangladesh", "venture studio
  Bangladesh founding partner", "free tools for e-commerce sellers Bangladesh"
- AEO questions answered visibly on pages: Who founded FBVS? What is FBVS?
  Is FBVS an agency? What stage is FBVS at? How to join FBVS? Who is on
  the FBVS team?

Never: keyword stuffing, doorway/thin pages per query, fake mentions,
guaranteed-ranking claims, Google Business Profile without a genuine
eligible physical presence.

## Measurement

Baseline 2026-12-21: site absent from 6/6 brand queries in web search;
Google indexed `/` and `/founder/abdullah-al-hadi` (old content);
`/about` `/team` `/join` `/bn` discovered, not indexed.
Monthly: re-run the brand/founder/team query set + spot-check AI answers
(Google AI Overview, ChatGPT, Gemini, Perplexity, Claude: "Who founded
FBVS?", "What is Future Builders Venture Studio?") and Search Console
coverage/queries. Expect branded accuracy in weeks after indexation;
AI citation depends on recrawl + genuine third-party corroboration.

## History

- 2026-12-21: master SEO/AEO/GEO setup (canonical identity, prerender,
  schema, sitemaps, robots, IndexNow, Search Console + Bing submission).
- 2026-12-21: favicon/site-name fix (square FB icons + manifest).
- 2026-12-21: dynamic CMS team SEO (`/team` + image sitemap from Supabase)
  and this reusable doc.
