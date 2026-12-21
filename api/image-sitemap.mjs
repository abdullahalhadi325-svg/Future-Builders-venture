// GET /image-sitemap.xml (via vercel.json rewrites array) — image
// sitemap with only images that really exist: the FBVS logo, the OG
// card, and the founder's photo. No venture/product imagery is listed
// while ventures are still exploring/in validation.
import { ORIGIN, ORG_NAME, esc, isHead, rejectNonGetHead } from './_team-seo.mjs';

function imageEntry(loc, title, caption) {
  return `    <image:image>\n      <image:loc>${esc(loc)}</image:loc>\n      <image:title>${esc(title)}</image:title>\n      <image:caption>${esc(caption)}</image:caption>\n    </image:image>`;
}

export default async function handler(req, res) {
  if (rejectNonGetHead(req, res)) return;

  const founderCaption =
    'Abdullah Al Hadi (আব্দুল্লাহ আল হাদি), founder of Future Builders Venture Studio (FBVS) in Bangladesh.';
  const founderTitle = 'Abdullah Al Hadi, founder of Future Builders Venture Studio (FBVS)';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${ORIGIN}/</loc>
${imageEntry(`${ORIGIN}/logo.png`, `${ORG_NAME} logo`, `Logo of ${ORG_NAME}, a Day-0 venture studio in Bangladesh founded by Abdullah Al Hadi.`)}
${imageEntry(`${ORIGIN}/og-image.png`, `${ORG_NAME}`, `${ORG_NAME} — building the founding team before the product, in Bangladesh.`)}
${imageEntry(`${ORIGIN}/abdullah-al-hadi.jpg`, founderTitle, founderCaption)}
  </url>
  <url>
    <loc>${ORIGIN}/founder/abdullah-al-hadi</loc>
${imageEntry(`${ORIGIN}/abdullah-al-hadi.jpg`, founderTitle, founderCaption)}
  </url>
  <url>
    <loc>${ORIGIN}/team</loc>
${imageEntry(`${ORIGIN}/abdullah-al-hadi.jpg`, founderTitle, founderCaption)}
  </url>
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  if (isHead(req)) {
    res.status(200).end();
    return;
  }
  res.status(200).send(xml);
}
