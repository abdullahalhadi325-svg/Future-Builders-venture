// GET /image-sitemap.xml (via vercel.json rewrites array) — image
// sitemap with only images that really exist: the FBVS logo, the OG
// card, and CMS team members' avatars (via loadTeam, same source as
// /team, so a member added in the CMS appears here too; the founder
// fallback covers a CMS read failure). No venture/product imagery is
// listed while ventures are still exploring/in validation.
import {
  ORIGIN,
  ORG_NAME,
  absoluteUrl,
  esc,
  isHead,
  loadTeam,
  memberAlt,
  rejectNonGetHead,
} from './_team-seo.mjs';

function imageEntry(loc, title, caption) {
  return `    <image:image>\n      <image:loc>${esc(loc)}</image:loc>\n      <image:title>${esc(title)}</image:title>\n      <image:caption>${esc(caption)}</image:caption>\n    </image:image>`;
}

export default async function handler(req, res) {
  if (rejectNonGetHead(req, res)) return;

  const { members, source } = await loadTeam();
  const seen = new Set();
  const memberImages = [];
  for (const member of members) {
    const image = absoluteUrl(member.avatar_url);
    if (!image || seen.has(image)) continue;
    seen.add(image);
    const role = (member.role_en || '').trim();
    memberImages.push({
      image,
      title: `${member.name_en.trim()}${role ? `, ${role}` : ''} at ${ORG_NAME}`,
      caption:
        `${memberAlt(member)} in Bangladesh.` +
        (member.name_bn && member.name_bn.trim()
          ? ` (${member.name_bn.trim()})`
          : ''),
      isFounder: Boolean(member.is_founder),
    });
  }
  const founder = memberImages.find((m) => m.isFounder);
  const founderEntries = founder
    ? `\n${imageEntry(founder.image, founder.title, founder.caption)}`
    : '';
  const teamEntries = memberImages
    .map((m) => `\n${imageEntry(m.image, m.title, m.caption)}`)
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${ORIGIN}/</loc>
${imageEntry(`${ORIGIN}/logo.png`, `${ORG_NAME} logo`, `Logo of ${ORG_NAME}, a Day-0 venture studio in Bangladesh founded by Abdullah Al Hadi.`)}
${imageEntry(`${ORIGIN}/og-image.png`, `${ORG_NAME}`, `${ORG_NAME} — building the founding team before the product, in Bangladesh.`)}${founderEntries}
  </url>
  <url>
    <loc>${ORIGIN}/founder/abdullah-al-hadi</loc>${founderEntries}
  </url>
  <url>
    <loc>${ORIGIN}/team</loc>${teamEntries}
  </url>
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('X-FBVS-Team-Source', source || 'unknown');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  if (isHead(req)) {
    res.status(200).end();
    return;
  }
  res.status(200).send(xml);
}
