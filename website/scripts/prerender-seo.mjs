import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const websiteRoot = path.resolve(__dirname, '..');

const BASE_URL = 'https://meloscribesheets.com';
const songsPath = path.join(websiteRoot, 'src', 'data', 'songs.json');
const distDir = path.join(websiteRoot, 'dist');
const distHtmlPath = path.join(distDir, 'index.html');
const publicDir = path.join(websiteRoot, 'public');

function toSlug(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseNumericPrice(priceStr) {
  if (!priceStr) return '0';
  const raw = String(priceStr).trim().toLowerCase();
  if (raw === 'free' || raw.startsWith('free')) return '0';
  const match = raw.replace(',', '.').match(/[0-9]+(?:\.[0-9]+)?/);
  return match ? match[0] : '6';
}

function replaceMetaByAttr(html, attrName, attrValue, newContent) {
  const escapedAttr = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(<meta\\b[^>]*\\b${attrName}=["']${escapedAttr}["'][^>]*\\bcontent=["'])[^"']*(["'][^>]*>)`,
    'i'
  );
  if (pattern.test(html)) {
    return html.replace(pattern, `$1${escapeHtml(newContent)}$2`);
  }
  return html;
}

function setHeadMetadata(
  baseHtml,
  {
    canonicalUrl,
    pageTitle,
    pageDesc,
    imageUrl = `${BASE_URL}/meloscribe.png`,
    imageType = 'image/png',
    imageAlt = 'meloscribe logo',
    jsonLd = null,
  }
) {
  let html = baseHtml;

  // Replace <title> and inject/replace <meta name="description">
  html = html.replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, '');
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(pageTitle)}</title>\n    <meta name="description" content="${escapeHtml(pageDesc)}" />`
  );

  // Update canonical URL
  html = html.replace(
    /(<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["'])[^"']*(["'][^>]*>)/i,
    `$1${canonicalUrl}$2`
  );

  // Update hreflang links to the page's canonical URL
  html = html.replace(
    /(<link\b[^>]*\brel=["']alternate["'][^>]*\bhreflang=["'](?:en|de|x-default)["'][^>]*\bhref=["'])[^"']*(["'][^>]*>)/gi,
    `$1${canonicalUrl}$2`
  );

  // Open Graph & Twitter tags
  html = replaceMetaByAttr(html, 'property', 'og:url', canonicalUrl);
  html = replaceMetaByAttr(html, 'property', 'og:title', pageTitle);
  html = replaceMetaByAttr(html, 'property', 'og:description', pageDesc);
  html = replaceMetaByAttr(html, 'property', 'og:image', imageUrl);
  html = replaceMetaByAttr(html, 'property', 'og:image:secure_url', imageUrl);
  html = replaceMetaByAttr(html, 'property', 'og:image:type', imageType);
  html = replaceMetaByAttr(html, 'property', 'og:image:alt', imageAlt);

  html = replaceMetaByAttr(html, 'name', 'twitter:url', canonicalUrl);
  html = replaceMetaByAttr(html, 'name', 'twitter:title', pageTitle);
  html = replaceMetaByAttr(html, 'name', 'twitter:description', pageDesc);
  html = replaceMetaByAttr(html, 'name', 'twitter:image', imageUrl);
  html = replaceMetaByAttr(html, 'name', 'twitter:image:alt', imageAlt);

  if (jsonLd) {
    const jsonStr = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    html = html.replace(
      '</head>',
      `    <script type="application/ld+json">${jsonStr}</script>\n  </head>`
    );
  }

  return html;
}

if (!fs.existsSync(distHtmlPath)) {
  console.error(`[prerender-seo] Missing built index.html at ${distHtmlPath}`);
  process.exit(1);
}

const baseHtml = fs.readFileSync(distHtmlPath, 'utf8');
const allSongs = JSON.parse(fs.readFileSync(songsPath, 'utf8'));

const seenSlugs = new Set();
const visibleSongs = [];

for (const song of allSongs) {
  if (!song || song.hidden || song.id === 'global_settings') continue;
  const slug = toSlug(song?.title);
  if (!slug || seenSlugs.has(slug)) continue;
  seenSlugs.add(slug);
  visibleSongs.push({ ...song, slug });
}

// 1. Prerender each visible song page (/sheets/<slug>) with rich HTML + JSON-LD + internal cross-links
let renderedCount = 0;

for (let i = 0; i < visibleSongs.length; i++) {
  const song = visibleSongs[i];
  const canonicalUrl = `${BASE_URL}/sheets/${song.slug}`;
  const pageTitle = `${song.title} - ${song.artist} | Piano Sheet Music (PDF & MIDI) | meloscribe`;
  const difficultyLabel = song.difficulty || 'Original';
  const isArrangeMe = Boolean(song.arrangemeUrl || song.arrangemeEasyUrl) && (song.isArrangeMe ?? true);
  const priceText = song.hasEasy && song.easyPrice && song.easyPrice !== song.price
    ? `${song.price} / ${song.easyPrice}`
    : (song.price || '6 €');
  const pagesInfo = song.pdfPages ? `${song.pdfPages} pages PDF` : 'Printable PDF sheet music';
  const pageDesc = isArrangeMe
    ? `Official solo piano sheet music PDF for ${song.title} by ${song.artist} (${difficultyLabel}), arranged by meloscribe and licensed via Sheet Music Direct.`
    : `Download handcrafted piano sheet music (PDF), expressive live-recorded MIDI, 60fps tutorial video, and Interactive Practice Studio access for ${song.title} by ${song.artist} (${difficultyLabel}, ${pagesInfo}).`;

  const rawCover = song.coverImage && String(song.coverImage).startsWith('/')
    ? String(song.coverImage)
    : '/meloscribe.png';
  const imageUrl = encodeURI(`${BASE_URL}${rawCover}`);
  const isJpeg = /\.(jpe?g)$/i.test(rawCover);

  const numericPrice = parseNumericPrice(song.price);
  const offerUrl = isArrangeMe ? (song.arrangemeUrl || song.arrangemeEasyUrl || canonicalUrl) : canonicalUrl;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'meloscribe', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Sheet Music Catalog', item: `${BASE_URL}/sheets` },
          { '@type': 'ListItem', position: 3, name: `${song.title} - ${song.artist}`, item: canonicalUrl },
        ],
      },
      {
        '@type': 'Product',
        name: `${song.title} - ${song.artist} (Piano Sheet Music)`,
        description: pageDesc,
        image: imageUrl,
        url: canonicalUrl,
        brand: { '@type': 'Brand', name: 'meloscribe' },
        category: 'Sheet Music & Digital Piano Arrangements',
        offers: {
          '@type': 'Offer',
          url: offerUrl,
          priceCurrency: 'EUR',
          price: numericPrice,
          availability: song.paymentsDisabled && !isArrangeMe
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
        },
      },
      {
        '@type': 'MusicComposition',
        name: song.title,
        composer: { '@type': 'Person', name: song.artist },
        musicalKey: undefined,
        musicArrangement: {
          '@type': 'MusicComposition',
          name: `${song.title} (${difficultyLabel} Solo Piano Arrangement)`,
          lyricist: undefined,
        },
      },
    ],
  };

  let html = setHeadMetadata(baseHtml, {
    canonicalUrl,
    pageTitle,
    pageDesc,
    imageUrl,
    imageType: isJpeg ? 'image/jpeg' : 'image/png',
    imageAlt: `${song.title} by ${song.artist} piano sheet cover`,
    jsonLd,
  });

  // Related internal links to eliminate orphan graphs
  const related = [];
  for (let offset = 1; offset <= 6 && offset < visibleSongs.length; offset++) {
    related.push(visibleSongs[(i + offset) % visibleSongs.length]);
  }
  const relatedHtml = related
    .map(
      (r) =>
        `<li><a href="/sheets/${escapeHtml(r.slug)}" style="color:#00f5ff;text-decoration:underline;">${escapeHtml(r.title)} &mdash; ${escapeHtml(r.artist)} (${escapeHtml(r.difficulty || 'Original')})</a></li>`
    )
    .join('');

  const includedLine = isArrangeMe
    ? `Licensed solo piano score distributed via Hal Leonard / Sheet Music Direct (${pagesInfo}).`
    : `Includes ${pagesInfo}, expressive live-recorded MIDI file, 60fps overhead piano tutorial video, and Interactive Practice Studio with Live Score playback.`;

  const fallbackHtml =
    `<div id="root"><main data-seo-fallback="true" style="max-width:780px;margin:48px auto;padding:24px;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;">` +
    `<nav aria-label="Breadcrumb" style="font-size:13px;color:#a1a1aa;margin-bottom:16px;"><a href="/" style="color:#00f5ff;">Home</a> / <a href="/sheets" style="color:#00f5ff;">Sheet Music Catalog</a> / <span>${escapeHtml(song.title)}</span></nav>` +
    `<h1 style="font-size:30px;font-weight:700;margin:0 0 10px 0;">${escapeHtml(song.title)} &mdash; ${escapeHtml(song.artist)} Piano Sheet Music</h1>` +
    `<p style="font-size:15px;color:#a1a1aa;margin:0 0 16px 0;">Difficulty: ${escapeHtml(difficultyLabel)} &bull; Price: ${escapeHtml(priceText)} &bull; ${escapeHtml(pagesInfo)}</p>` +
    `<img src="${escapeHtml(rawCover)}" alt="${escapeHtml(song.title)} by ${escapeHtml(song.artist)} piano sheet cover" width="640" height="480" style="max-width:100%;height:auto;border-radius:12px;margin:0 0 18px 0;" />` +
    `<p style="font-size:16px;line-height:1.65;color:#e4e4e7;margin:0 0 14px 0;">${escapeHtml(pageDesc)}</p>` +
    `<p style="font-size:15px;line-height:1.6;color:#d4d4d8;margin:0 0 24px 0;">${escapeHtml(includedLine)} Arranged by ear by pianist Tobias Baumann (meloscribe).</p>` +
    `<section style="border-top:1px solid #27272a;padding-top:18px;margin-top:20px;">` +
    `<h2 style="font-size:18px;font-weight:600;margin:0 0 10px 0;">More Piano Sheet Music Arrangements</h2>` +
    `<ul style="line-height:1.8;padding-left:20px;margin:0 0 14px 0;">${relatedHtml}</ul>` +
    `<p style="margin:0;"><a href="/sheets" style="color:#00f5ff;text-decoration:underline;">Browse all ${visibleSongs.length} piano arrangements in the catalog</a></p>` +
    `</section>` +
    `</main></div>`;

  html = html.replace(/<div\s+id=["']root["']\s*><\/div>/i, fallbackHtml);
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript><p style="padding:16px 24px;color:#d4d4d8;text-align:center;">JavaScript enables the interactive audio preview and instant checkout for ${escapeHtml(song.title)} by ${escapeHtml(song.artist)}. <a href="/sheets" style="color:#00f5ff;">Back to catalog</a>.</p></noscript>`
  );

  const outDir = path.join(distDir, 'sheets', song.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  renderedCount += 1;
}

// 2. Prerender /sheets catalog with its own self-canonical and full semantic list of internal links
const catalogListHtml = visibleSongs
  .map(
    (s) =>
      `<li><a href="/sheets/${escapeHtml(s.slug)}" style="color:#00f5ff;text-decoration:underline;">${escapeHtml(s.title)} &mdash; ${escapeHtml(s.artist)}</a> (${escapeHtml(s.difficulty || 'Original')}, ${escapeHtml(s.price || '6 €')})</li>`
  )
  .join('');

const catalogJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Piano Sheet Music Catalog | meloscribe',
  url: `${BASE_URL}/sheets`,
  description: `Browse all ${visibleSongs.length} handcrafted piano sheet music arrangements (PDF, expressive MIDI, and Practice Studio tutorials) by meloscribe.`,
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: visibleSongs.length,
    itemListElement: visibleSongs.map((s, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${BASE_URL}/sheets/${s.slug}`,
      name: `${s.title} - ${s.artist}`,
    })),
  },
};

let sheetsIndexHtml = setHeadMetadata(baseHtml, {
  canonicalUrl: `${BASE_URL}/sheets`,
  pageTitle: 'Sheet Music Catalog | Piano Sheets (PDF & MIDI) | meloscribe',
  pageDesc: `Browse all ${visibleSongs.length} handcrafted piano sheet music arrangements, expressive live-recorded MIDIs, and practice tutorials by meloscribe.`,
  jsonLd: catalogJsonLd,
});
sheetsIndexHtml = sheetsIndexHtml.replace(
  /<div\s+id=["']root["']\s*><\/div>/i,
  `<div id="root"><main data-seo-fallback="true" style="max-width:860px;margin:48px auto;padding:24px;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;"><h1 style="font-size:30px;font-weight:700;margin:0 0 12px 0;">Piano Sheet Music Catalog</h1><p style="font-size:15px;line-height:1.6;color:#d4d4d8;margin:0 0 18px 0;">Explore all ${visibleSongs.length} piano arrangements arranged by ear by Tobias Baumann. Each arrangement includes printable PDF sheet music, live-recorded MIDI, and interactive practice tools.</p><ul style="line-height:1.9;padding-left:20px;">${catalogListHtml}</ul></main></div>`
);
fs.mkdirSync(path.join(distDir, 'sheets'), { recursive: true });
fs.writeFileSync(path.join(distDir, 'sheets', 'index.html'), sheetsIndexHtml, 'utf8');

// 3. Prerender secondary public routes with self-canonicals so they never collide with '/'
const secondaryRoutes = [
  {
    route: 'suggestions',
    title: 'Song Suggestions | meloscribe',
    desc: 'Request and vote on upcoming piano sheet music arrangements for meloscribe.',
    heading: 'Community Song Requests & Voting',
  },
  {
    route: 'setup',
    title: 'My Piano & Audio Setup | meloscribe',
    desc: 'The digital piano, recording chain, visualizer software, and headphones behind meloscribe.',
    heading: 'My Piano, Recording & Practice Setup',
  },
  {
    route: 'imprint',
    title: 'Imprint | meloscribe',
    desc: 'Legal disclosure and contact details for meloscribe (Tobias Baumann).',
    heading: 'Imprint / Legal Notice',
  },
  {
    route: 'privacy',
    title: 'Privacy Policy | meloscribe',
    desc: 'Privacy policy and GDPR information for meloscribesheets.com.',
    heading: 'Privacy Policy',
  },
  {
    route: 'terms',
    title: 'Terms of Service | meloscribe',
    desc: 'Terms of service for digital sheet music purchases on meloscribesheets.com.',
    heading: 'Terms of Service',
  },
  {
    route: 'refunds',
    title: 'Refund Policy | meloscribe',
    desc: '14-day refund policy for digital sheet music purchases on meloscribesheets.com.',
    heading: 'Refund Policy',
  },
];

for (const page of secondaryRoutes) {
  let routeHtml = setHeadMetadata(baseHtml, {
    canonicalUrl: `${BASE_URL}/${page.route}`,
    pageTitle: page.title,
    pageDesc: page.desc,
  });
  routeHtml = routeHtml.replace(
    /<div\s+id=["']root["']\s*><\/div>/i,
    `<div id="root"><main data-seo-fallback="true" style="max-width:780px;margin:48px auto;padding:24px;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;"><h1 style="font-size:28px;font-weight:700;margin:0 0 12px 0;">${escapeHtml(page.heading)}</h1><p style="font-size:15px;line-height:1.6;color:#d4d4d8;margin:0 0 16px 0;">${escapeHtml(page.desc)}</p><p><a href="/sheets" style="color:#00f5ff;text-decoration:underline;">Browse Sheet Music Catalog</a></p></main></div>`
  );
  const routeDir = path.join(distDir, page.route);
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf8');
}

// 4. Enrich home dist/index.html with semantic song links inside #root + WebSite JSON-LD
const featuredOrTop = visibleSongs.slice(0, 12);
const homeSongLinks = featuredOrTop
  .map(
    (s) =>
      `<li><a href="/sheets/${escapeHtml(s.slug)}" style="color:#00f5ff;text-decoration:underline;">${escapeHtml(s.title)} &mdash; ${escapeHtml(s.artist)} Piano Sheet Music</a></li>`
  )
  .join('');
const homeJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'meloscribe',
  url: `${BASE_URL}/`,
  description: 'Handcrafted piano arrangements, digital PDF sheet music, live-recorded MIDI files, and Interactive Practice Studio tutorials.',
  publisher: { '@type': 'Person', name: 'Tobias Baumann' },
};
let homeHtml = setHeadMetadata(baseHtml, {
  canonicalUrl: `${BASE_URL}/`,
  pageTitle: 'meloscribe | Handcrafted Piano Sheet Music, MIDI & Tutorials',
  pageDesc: 'Handcrafted piano arrangements, printable PDF sheet music, expressive live-recorded MIDI files, and Interactive Practice Studio tutorials.',
  jsonLd: homeJsonLd,
});
homeHtml = homeHtml.replace(
  /<div\s+id=["']root["']\s*><\/div>/i,
  `<div id="root"><main data-seo-fallback="true" style="max-width:860px;margin:48px auto;padding:24px;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;"><h1 style="font-size:32px;font-weight:700;margin:0 0 12px 0;">meloscribe &mdash; Handcrafted Piano Sheet Music, MIDI &amp; Tutorials</h1><p style="font-size:16px;line-height:1.6;color:#d4d4d8;margin:0 0 18px 0;">Discover ${visibleSongs.length} solo piano arrangements transcribed by ear, complete with printable PDF sheet music, live-recorded MIDI, and 60fps overhead tutorials.</p><nav aria-label="Primary"><a href="/sheets" style="color:#00f5ff;margin-right:16px;">Sheet Music Catalog (${visibleSongs.length})</a><a href="/suggestions" style="color:#00f5ff;margin-right:16px;">Song Suggestions</a><a href="/setup" style="color:#00f5ff;">Piano Setup</a></nav><h2 style="font-size:20px;margin:24px 0 10px 0;">Featured Piano Arrangements</h2><ul style="line-height:1.9;padding-left:20px;">${homeSongLinks}</ul></main></div>`
);
fs.writeFileSync(distHtmlPath, homeHtml, 'utf8');

// 5. Generate Apex sitemap.xml in both dist/ and public/
const todayIso = new Date().toISOString().slice(0, 10);
const staticUrls = [
  { loc: `${BASE_URL}/`, changefreq: 'weekly', priority: '1.0' },
  { loc: `${BASE_URL}/sheets`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${BASE_URL}/suggestions`, changefreq: 'weekly', priority: '0.7' },
  { loc: `${BASE_URL}/setup`, changefreq: 'monthly', priority: '0.7' },
];

const songUrls = visibleSongs.map((s) => ({
  loc: `${BASE_URL}/sheets/${s.slug}`,
  changefreq: 'monthly',
  priority: '0.8',
}));

const xmlLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...staticUrls, ...songUrls].map(
    (entry) =>
      `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
  ),
  '</urlset>',
  '',
];

const sitemapContent = xmlLines.join('\n');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapContent, 'utf8');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapContent, 'utf8');

console.log(`[prerender-seo] Prerendered ${renderedCount} song pages + catalog/core routes, updated index.html & sitemap.xml (${staticUrls.length + songUrls.length} URLs).`);
