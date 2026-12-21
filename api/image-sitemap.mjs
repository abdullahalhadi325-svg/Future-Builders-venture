// GET /image-sitemap.xml (via vercel.json beforeFiles rewrite) — dynamic
// image sitemap: logo, founder photo, and every CMS teammate's photo with
// name/role captions, so member photos can surface in Google Images under
// their name and FBVS searches. Docs: docs/seo-aeo-geo/README.md
import { ORIGIN, ORG_NAME, absoluteUrl, esc, loadTeam, memberAlt } from './_team-seo.mjs';

function imageEntry(loc, title, caption) {
  return `    <image:image>\n      <image:loc>${esc(loc)}</image:loc>\n      <image:title>${esc(title)}</image:title>\n      <image:caption>${esc(caption)}</image:caption>\n    </image:image>`;
}

export default async function handler(req, res) {
  const { members } = await loadTeam();
  const founderCaption =
    'Abdullah Al Hadi (আব্দুল্লাহ আল হাদি), founder of Future Builders Venture Studio (FBVS) in Bangladesh.';
  const teamImages = members
    .map((m) => {
      const loc = absoluteUrl(m.avatar_url);
      if (!loc) return null;
      const role = (m.role_en || '').trim();
      return imageEntry(
        loc,
        memberAlt(m),
        `${m.name_en.trim()}${m.name_bn ? ` (${m.name_bn.trim()})` : ''}${role ? `, ${role}` : ''} at ${ORG_NAME}, Bangladesh.`
      );
    })
    .filter(Boolean);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${ORIGIN}/</loc>
${imageEntry(`${ORIGIN}/logo.png`, `${ORG_NAME} logo`, `Logo of ${ORG_NAME}, a Day-0 audience-first AI venture studio in Bangladesh founded by Abdullah Al Hadi.`)}
${imageEntry(`${ORIGIN}/abdullah-al-hadi.jpg`, 'Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)', founderCaption)}
  </url>
  <url>
    <loc>${ORIGIN}/founder/abdullah-al-hadi</loc>
${imageEntry(`${ORIGIN}/abdullah-al-hadi.jpg`, 'Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)', founderCaption)}
  </url>
  <url>
    <loc>${ORIGIN}/team</loc>
${teamImages.join('\n')}
  </url>
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).send(xml);
}
