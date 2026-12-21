// Dynamic team SEO: CMS (Supabase) teammates are rendered into /team and
// /image-sitemap.xml at request time, so adding a member in the CMS admin
// makes their name, role, photo and Person schema indexable on the same
// /team page — no separate page and no redeploy needed.
// Docs: docs/seo-aeo-geo/README.md
export const ORIGIN = 'https://future-builders-venture.vercel.app';
export const ORG_NAME = 'Future Builders Venture Studio (FBVS)';

const FALLBACK_PANELS = [
  { id: 'panel-exec', name_en: 'Founder', name_bn: '', description_en: '', sort_order: 1 },
];
const FALLBACK_MEMBERS = [
  {
    id: 'member-hadi',
    panel_id: 'panel-exec',
    name_en: 'Abdullah Al Hadi',
    name_bn: 'আব্দুল্লাহ আল হাদি',
    role_en: 'Founder',
    role_bn: '',
    focus_en: '',
    bio_en:
      'Abdullah Al Hadi is the founder of Future Builders Venture Studio (FBVS), a venture studio in Bangladesh building its founding team before its first product.',
    avatar_url: '/abdullah-al-hadi.jpg',
    profile_slug: 'abdullah-al-hadi',
    is_founder: true,
    sort_order: 1,
  },
];

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Serialize JSON-LD for inline <script> embedding: a literal "</script>"
// (or any "<") inside CMS text must never break out of the script tag.
export function safeJsonLd(value) {
  return JSON.stringify(value, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

// Returns true when the request was rejected (caller must stop).
export function rejectNonGetHead(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') return false;
  res.setHeader('Allow', 'GET, HEAD');
  res.status(405).send('Method Not Allowed');
  return true;
}

export function isHead(req) {
  return (req.method || 'GET').toUpperCase() === 'HEAD';
}

export function slugify(member) {
  const raw = member.profile_slug || member.name_en || member.id || 'member';
  const slug = String(raw)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'member';
}

export function absoluteUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return `${ORIGIN}${trimmed}`;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

const MAX_PANELS = 50;
const MAX_MEMBERS = 200;

async function fetchTable(base, key, table, limit) {
  // Deterministic order (sort_order, then id as tiebreak) and a hard
  // limit so a bloated/poisoned table cannot blow up the page.
  const res = await fetch(
    `${base}/rest/v1/${table}?select=*&order=sort_order.asc,id.asc&limit=${limit}`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!res.ok) throw new Error(`${table} ${res.status}`);
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error(`${table} not array`);
  return rows;
}

// Returns { panels, members, source } — never throws; falls back to the
// confirmed founder so /team is never broken or empty for crawlers.
export async function loadTeam() {
  const base = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (base && key) {
    // allSettled: a panels failure must not discard good members
    // (members render under a generic section), and vice versa.
    const [panelsResult, membersResult] = await Promise.allSettled([
      fetchTable(base, key, 'team_panels', MAX_PANELS),
      fetchTable(base, key, 'team_members', MAX_MEMBERS),
    ]);
    for (const [table, result] of [
      ['team_panels', panelsResult],
      ['team_members', membersResult],
    ]) {
      if (result.status === 'rejected') {
        console.warn(
          `loadTeam: ${table} read failed:`,
          result.reason instanceof Error ? result.reason.message : String(result.reason)
        );
      }
    }
    if (membersResult.status === 'fulfilled') {
      const byOrderThenId = (a, b) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
        String(a.id).localeCompare(String(b.id));
      const clean = membersResult.value
        .filter((m) => m && typeof m.name_en === 'string' && m.name_en.trim())
        .sort(byOrderThenId);
      if (clean.length > 0) {
        const panels =
          panelsResult.status === 'fulfilled' && panelsResult.value.length
            ? [...panelsResult.value].sort(byOrderThenId)
            : FALLBACK_PANELS;
        return { panels, members: clean, source: 'supabase' };
      }
    }
    // Fall through to the confirmed-founder fallback so /team is
    // never broken or empty for crawlers.
  }
  return { panels: FALLBACK_PANELS, members: FALLBACK_MEMBERS, source: 'fallback' };
}

export function personId(member) {
  return member.is_founder
    ? `${ORIGIN}/founder/abdullah-al-hadi#person`
    : `${ORIGIN}/team#${slugify(member)}`;
}

export function personSchema(member) {
  const slug = slugify(member);
  const image = absoluteUrl(member.avatar_url);
  // X is unconfirmed: x_url is deliberately never emitted.
  const sameAs = [member.linkedin_url, member.github_url]
    .map(absoluteUrl)
    .filter(Boolean);
  const person = {
    '@type': 'Person',
    '@id': personId(member),
    name: member.name_en.trim(),
    jobTitle: (member.role_en || '').trim() || undefined,
    url: member.is_founder ? `${ORIGIN}/founder/abdullah-al-hadi` : `${ORIGIN}/team#${slug}`,
    worksFor: { '@id': `${ORIGIN}/#organization` },
    description:
      (member.bio_en || '').trim() ||
      `${member.name_en.trim()}${member.role_en ? `, ${member.role_en.trim()},` : ''} at ${ORG_NAME} in Bangladesh.`,
  };
  if (member.name_bn && member.name_bn.trim() && member.name_bn.trim() !== member.name_en.trim()) {
    person.alternateName = member.name_bn.trim();
  }
  if (image) person.image = image;
  if (sameAs.length) person.sameAs = sameAs;
  return person;
}

export function memberAlt(member) {
  const role = (member.role_en || '').trim();
  return `${member.name_en.trim()}${role ? `, ${role}` : ''} at ${ORG_NAME}`;
}

export function teamGraph(panels, members) {
  const persons = members.map(personSchema);
  return [
    {
      '@type': 'Organization',
      '@id': `${ORIGIN}/#organization`,
      name: 'Future Builders Venture Studio',
      alternateName: 'FBVS',
      url: `${ORIGIN}/`,
      logo: `${ORIGIN}/icon-512.png`,
      image: `${ORIGIN}/og-share-v3-20261221.png`,
      description:
        'Future Builders Venture Studio (FBVS) is a venture studio in Bangladesh, founded by Abdullah Al Hadi. We are building the founding team before the product: a user base open to everyone, whose real problems decide what we build, test in closed/beta with that base, and launch through it. Client work is our revenue model, not our main purpose.',
      email: 'fbventure.contact@gmail.com',
      founder: { '@id': `${ORIGIN}/founder/abdullah-al-hadi#person` },
      employee: persons.map((p) => ({ '@id': p['@id'] })),
      sameAs: [
        'https://www.facebook.com/share/1AQhZvKXAo/',
        'https://www.instagram.com/futurebuildersvs',
        'https://github.com/futurebuildersvs',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${ORIGIN}/#website`,
      url: `${ORIGIN}/`,
      name: ORG_NAME,
      alternateName: 'FBVS',
      publisher: { '@id': `${ORIGIN}/#organization` },
      inLanguage: ['en', 'bn'],
    },
    {
      '@type': 'CollectionPage',
      '@id': `${ORIGIN}/team#webpage`,
      url: `${ORIGIN}/team`,
      name: `Team | ${ORG_NAME} Bangladesh`,
      about: { '@id': `${ORIGIN}/#organization` },
      mainEntity: {
        '@type': 'ItemList',
        name: `Team members of ${ORG_NAME}`,
        numberOfItems: persons.length,
        itemListElement: persons.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: { '@id': p['@id'] },
        })),
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: ORG_NAME, item: `${ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'FBVS Team', item: `${ORIGIN}/team` },
      ],
    },
    ...persons,
  ];
}

export function teamBody(panels, members) {
  const byPanel = new Map();
  for (const m of members) {
    const key = m.panel_id || '__none';
    if (!byPanel.has(key)) byPanel.set(key, []);
    byPanel.get(key).push(m);
  }
  const knownIds = new Set(panels.map((p) => p.id));
  const sections = [];
  const renderMember = (m) => {
    const slug = slugify(m);
    const img = absoluteUrl(m.avatar_url);
    const nameBn =
      m.name_bn && m.name_bn.trim() && m.name_bn.trim() !== m.name_en.trim()
        ? ` (${esc(m.name_bn.trim())})`
        : '';
    const role = (m.role_en || '').trim();
    const focus = (m.focus_en || '').trim();
    const bio = (m.bio_en || '').trim();
    const founderLink = m.is_founder
      ? ` <a href="/founder/abdullah-al-hadi">Founder profile</a>`
      : '';
    return `<article id="${esc(slug)}">${img ? `<img src="${esc(img)}" alt="${esc(memberAlt(m))}" width="400" height="400" loading="lazy" />` : ''}<h3>${esc(m.name_en.trim())}${nameBn}</h3>${role ? `<p><strong>${esc(role)}</strong> at ${ORG_NAME}, Bangladesh.</p>` : ''}${focus ? `<p>${esc(focus)}</p>` : ''}${bio ? `<p>${esc(bio)}</p>` : ''}${founderLink}</article>`;
  };
  for (const panel of panels) {
    const list = byPanel.get(panel.id) || [];
    if (!list.length) continue;
    sections.push(
      `<section><h2>${esc(panel.name_en || 'Team')}</h2>${panel.description_en ? `<p>${esc(panel.description_en)}</p>` : ''}${list.map(renderMember).join('\n')}</section>`
    );
  }
  const orphans = members.filter((m) => !knownIds.has(m.panel_id));
  if (orphans.length) {
    sections.push(`<section><h2>Team members</h2>${orphans.map(renderMember).join('\n')}</section>`);
  }
  return `<header><h1>FBVS Team</h1><p>The founding team of ${ORG_NAME} is being built now in Bangladesh. Only confirmed members are listed here, with their real roles. Founder: <a href="/founder/abdullah-al-hadi">Abdullah Al Hadi</a>.</p></header><main>
${sections.join('\n')}
<section><h2>Join the FBVS team</h2><p>New founding partners are added here only after they are confirmed. Interested in joining? See <a href="/join">Join FBVS</a> or email <a href="mailto:fbventure.contact@gmail.com">fbventure.contact@gmail.com</a>.</p></section>
<nav><a href="/">Home</a> · <a href="/about">About FBVS</a> · <a href="/founder/abdullah-al-hadi">Founder</a> · <a href="/team">Team</a> · <a href="/join">Join FBVS</a> · <a href="/bn">বাংলা</a></nav></main>`;
}
