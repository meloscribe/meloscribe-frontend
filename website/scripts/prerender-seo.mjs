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

let renderedCount = 0;

for (const song of visibleSongs) {
  const canonicalUrl = `${BASE_URL}/sheets/${song.slug}`;
  const pageTitle = `${song.title} – ${song.artist} | Piano Sheet Music (PDF & MIDI) | meloscribe`;
  const difficultyLabel = song.difficulty || 'Original';
  const pageDesc = `PDF Sheet Music, expressive live-recorded MIDI & practice tutorial for ${song.title} by ${song.artist} (${difficultyLabel}).`;

  const rawCover = song.coverImage && String(song.coverImage).startsWith('/')
    ? String(song.coverImage)
    : '/meloscribe.png';
  const imageUrl = encodeURI(`${BASE_URL}${rawCover}`);
  const isJpeg = /\.(jpe?g)$/i.test(rawCover);

  let html = baseHtml;

  // Replace <title> and inject <meta name="description">
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(pageTitle)}</title>\n    <meta name="description" content="${escapeHtml(pageDesc)}" />`
  );

  // Update canonical URL
  html = html.replace(
    /(<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["'])[^"']*(["'][^>]*>)/i,
    `$1${canonicalUrl}$2`
  );

  // Update hreflang links to canonical song URL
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
  html = replaceMetaByAttr(html, 'property', 'og:image:type', isJpeg ? 'image/jpeg' : 'image/png');
  html = replaceMetaByAttr(html, 'property', 'og:image:alt', `${song.title} by ${song.artist} piano sheet cover`);

  html = replaceMetaByAttr(html, 'name', 'twitter:url', canonicalUrl);
  html = replaceMetaByAttr(html, 'name', 'twitter:title', pageTitle);
  html = replaceMetaByAttr(html, 'name', 'twitter:description', pageDesc);
  html = replaceMetaByAttr(html, 'name', 'twitter:image', imageUrl);
  html = replaceMetaByAttr(html, 'name', 'twitter:image:alt', `${song.title} by ${song.artist} piano sheet cover`);

  // Semantic initial HTML fallback inside <div id="root"> (cleanly replaced on React mount)
  const fallbackHtml =
    `<div id="root"><main data-seo-fallback="true" style="max-width:760px;margin:48px auto;padding:24px;color:#e4e4e7;font-family:system-ui,-apple-system,sans-serif;">` +
    `<h1 style="font-size:28px;font-weight:700;margin:0 0 10px 0;">${escapeHtml(song.title)} – ${escapeHtml(song.artist)} Piano Sheet Music</h1>` +
    `<p style="font-size:15px;color:#a1a1aa;margin:0 0 12px 0;">Difficulty: ${escapeHtml(difficultyLabel)} &bull; Instant PDF Sheet Music, Live-Recorded MIDI &amp; Practice Tutorial</p>` +
    `<p style="font-size:15px;line-height:1.6;color:#d4d4d8;margin:0;">${escapeHtml(pageDesc)}</p>` +
    `</main></div>`;

  html = html.replace(/<div\s+id=["']root["']\s*><\/div>/i, fallbackHtml);

  // Replace generic <noscript> H1 with song-specific note to prevent duplicate H1 signals
  html = html.replace(
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript><p style="padding:16px 24px;color:#d4d4d8;text-align:center;">JavaScript is required to open the interactive sheet music preview and checkout for ${escapeHtml(song.title)} by ${escapeHtml(song.artist)}. Contact <a href="mailto:info@meloscribe.dev" style="color:#00f5ff;">info@meloscribe.dev</a> for assistance.</p></noscript>`
  );

  const outDir = path.join(distDir, 'sheets', song.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  renderedCount += 1;
}

// Generate Apex sitemap.xml in both dist/ and public/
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

console.log(`[prerender-seo] Generated ${renderedCount} song HTML pages and updated sitemap.xml (${staticUrls.length + songUrls.length} URLs).`);
