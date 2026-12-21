// GET /team (via vercel.json rewrites array) — serves the SPA shell
// with CMS teammates prerendered into static HTML + Person schema, so
// non-JS crawlers (Google, AI search) index every confirmed member's
// name/role/photo on this one page. React replaces the static content
// on mount with the live CMS-driven UI. Docs: docs/seo-aeo-geo/README.md
import {
  ORIGIN,
  ORG_NAME,
  esc,
  isHead,
  loadTeam,
  rejectNonGetHead,
  safeJsonLd,
  teamBody,
  teamGraph,
} from './_team-seo.mjs';

const TITLE = `Team | ${ORG_NAME}, Bangladesh`;
const DESCRIPTION =
  'The founding team of Future Builders Venture Studio (FBVS) is being built now in Bangladesh. Only confirmed members are listed here, with their real roles.';

// Fetch the SPA shell from the deployment actually serving this request
// (preview deployments included), derived from the forwarded host.
// Canonical/OG URLs below always stay on the production ORIGIN.
function fetchOrigin(req) {
  const headers = req.headers || {};
  const first = (value) =>
    String(Array.isArray(value) ? value[0] : value || '')
      .split(',')[0]
      .trim();
  const host = first(headers['x-forwarded-host']) || first(headers.host);
  const proto = first(headers['x-forwarded-proto']) || 'https';
  if (/^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host) && (proto === 'https' || proto === 'http')) {
    return `${proto}://${host}`;
  }
  return ORIGIN;
}

export default async function handler(req, res) {
  if (rejectNonGetHead(req, res)) return;
  const { panels, members, source } = await loadTeam();
  let html;
  try {
    const shell = await fetch(`${fetchOrigin(req)}/index.html`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!shell.ok) throw new Error(`shell ${shell.status}`);
    html = await shell.text();
  } catch {
    // Minimal crawler-readable fallback if the shell cannot be fetched.
    html = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}" /><link rel="canonical" href="${ORIGIN}/team" /></head><body><div id="root"><!--SEO_STATIC_START--><!--SEO_STATIC_END--></div></body></html>`;
  }

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': teamGraph(panels, members),
  });
  // Replacer functions everywhere: a string replacement would interpret
  // "$&" / "$'" etc. inside CMS content as substitution patterns.
  html = html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(TITLE)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*" \/>/,
      () => `<meta name="description" content="${esc(DESCRIPTION)}" />`
    )
    .replace(
      /<link rel="canonical" href="[^"]*" \/>/,
      () => `<link rel="canonical" href="${ORIGIN}/team" />`
    )
    .replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g, () => '')
    .replace(
      /<meta property="og:url" content="[^"]*" \/>/,
      () => `<meta property="og:url" content="${ORIGIN}/team" />`
    )
    .replace(
      /<meta property="og:title" content="[^"]*" \/>/,
      () => `<meta property="og:title" content="${esc(TITLE)}" />`
    )
    .replace(
      /<meta property="og:description" content="[^"]*" \/>/,
      () => `<meta property="og:description" content="${esc(DESCRIPTION)}" />`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*" \/>/,
      () => `<meta name="twitter:title" content="${esc(TITLE)}" />`
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*" \/>/,
      () => `<meta name="twitter:description" content="${esc(DESCRIPTION)}" />`
    );

  if (html.includes('<!--SEO_JSONLD_START-->')) {
    html = html.replace(
      /<!--SEO_JSONLD_START-->[\s\S]*?<!--SEO_JSONLD_END-->/,
      () =>
        `<!--SEO_JSONLD_START-->\n    <script type="application/ld+json">\n${jsonLd}\n    </script>\n    <!--SEO_JSONLD_END-->`
    );
  } else {
    html = html.replace(
      '</head>',
      () => `<script type="application/ld+json">\n${jsonLd}\n</script></head>`
    );
  }
  if (html.includes('<!--SEO_STATIC_START-->')) {
    html = html.replace(
      /<!--SEO_STATIC_START-->[\s\S]*?<!--SEO_STATIC_END-->/,
      () => `<!--SEO_STATIC_START-->\n${teamBody(panels, members)}\n      <!--SEO_STATIC_END-->`
    );
  } else {
    html = html.replace('</body>', () => `${teamBody(panels, members)}</body>`);
  }

  // A template change that breaks the replace patterns above must be
  // visible in function logs, not silently ship home-page meta on /team.
  for (const marker of [
    `<title>${esc(TITLE)}</title>`,
    `<meta name="description" content="${esc(DESCRIPTION)}" />`,
    `<link rel="canonical" href="${ORIGIN}/team" />`,
    `<meta property="og:url" content="${ORIGIN}/team" />`,
    `<meta property="og:title" content="${esc(TITLE)}" />`,
    `<meta property="og:description" content="${esc(DESCRIPTION)}" />`,
  ]) {
    if (!html.includes(marker)) {
      console.warn(`api/team: shell marker not replaced: ${marker.slice(0, 60)}`);
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Makes a CMS-read fallback visible instead of silently serving it.
  res.setHeader('X-FBVS-Team-Source', source || 'unknown');
  // Short edge cache: a CMS-added teammate appears within minutes,
  // crawlers still get a fast cached page.
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  if (isHead(req)) {
    res.status(200).end();
    return;
  }
  res.status(200).send(html);
}
