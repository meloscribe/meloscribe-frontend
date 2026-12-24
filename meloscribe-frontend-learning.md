# meloscribe-frontend — Learning & Bug Ledger

Technical insights and resolved bugs specific to the meloscribe website (`C:\Dev\meloscribe-frontend`).

---

### 2026-12-23: Dark Concert Studio Rework, Duplicate `<head>` Regression & Mobile Facts Wrap
- **Duplicate `<head>` Tag (`website/index.html`)**: An open editor tab re-saved a stray second `<head>` block causing Vite `parse5` error `misplaced-start-tag-for-head-element`. Overwrote cleanly with a single `<head>` including `?v=11` transparent Cream-Ivory favicons.
- **Mobile Hero Facts Wrapping & Euro Line-Break**: On `390px` viewports, bullet separators wrapped onto orphan lines and `12 €` split across lines. Fixed with `hidden sm:inline-block` dots + `whitespace-nowrap` in `HeroShowcase.tsx` and non-breaking space (`\u00A0€`) in `PostPurchaseUpsell.tsx`.
- **Keyboard Accessibility Note (`PaddleModal.tsx`)**: Modal currently lacks an `Escape` key handler (good polish item before merging `rework/dark-concert-studio` -> `main`).
- **ArrangeMe Truthfulness**: Never claim `Offline Video & MIDI included` globally in hero copy since ArrangeMe/Sheet Music Direct songs redirect externally; replaced with `Arranged by ear · Printable PDF Sheets · Original & Easy Versions` across all 5 locales.

---

### 2026-12-17: Private Master Catalog Stripping & Historical Purchase Cover Fallback (`PurchasedSongsSection.tsx`)
- **Zero-Byte Public Repo Cleanup**: Moving `hidden: true` songs solely to the private backend repos + stripping hidden `.mp3` previews and `.jpg` covers from `website/public/` prevents copyright/scraper exposure in the public `meloscribe-frontend` repo and JS/HTML bundle (`0` hidden title hits across `dist/`).
- **No 404 Cover Requests on Legacy Orders**: Historical purchases or unlocks of hidden songs still resolve downloads via R2/SQLite on `/order/:hash` and `/library`; updating `getSongCoverSrc()` in `PurchasedSongsSection.tsx` to return `""` when absent from `CATALOG_COVER_BY_TITLE` (rendering `<Music />` only) eliminates 404 image requests without restoring song artwork or filenames to the public repo.

### 2026-12-16: Google Indexing Failure on SPA Song Pages (`/sheets/<slug>`)
- **Root Causes**:
  1. **Zero Internal `<a href>` Links (`App.tsx`)**: Wrapping song cards in `<div onClick>` and "View All" in `<button onClick>` left all `/sheets/<slug>` URLs invisible in the internal link graph (orphan pages).
  2. **Shared Root Canonical on `/sheets`**: Because `prerender-seo.mjs` only generated `/sheets/<slug>/index.html` and omitted `/sheets/index.html`, Vercel served `/` HTML with `<link rel="canonical" href="https://meloscribesheets.com/" />` for `/sheets`, telling Google to drop the catalog page as a homepage duplicate.
  3. **Thin 35-Word Fallback & Missing Structured Data**: Prerendered `/sheets/<slug>` HTML lacked `Product`/`MusicComposition` JSON-LD and internal cross-links (`Crawled - currently not indexed` risk).
- **Fix**: Wrap card headers in semantic `<a href="/sheets/<slug>">` (keeping left-click `preventDefault()` modal UX intact), sync `<link rel="canonical">` + meta description in `App.tsx`, prerender `/sheets` and secondary routes with self-canonicals, and keep `<div id="root"></div>` empty while placing static fallback HTML + related-song links inside `<noscript>` alongside `<head>` JSON-LD (`BreadcrumbList`, `Product`, `MusicComposition`) so human visitors never see an unstyled FOUC flash on page reload.

### 2026-11-16: Fail-Safe Multi-Touch Checkout Attribution (`utm_source`, `referrer`, In-App WebViews)
- **Context**: In-app browsers (TikTok, Facebook, Instagram) and returning Safari/Chrome buyers previously lost external origin context when reaching Stripe Checkout on Vercel, because SPA navigation sets `Referer` on API requests to `meloscribesheets.com`.
- **Implementation (`website/src/utils/attribution.ts`, `main.tsx`, `PaddleModal.tsx`)**: Captures UTM params, platform click IDs (`fbclid`, `ttclid`, `gclid`, `epik`, `igsh`/`igshid`), WebView User-Agents, and non-internal `document.referrer` at app bootstrap (stored in `sessionStorage` + 14-day `localStorage` fallback), passing clipped values optionally into `/api/checkout/create-session`. Wrapped in defensive `try/catch` blocks so storage restrictions can never block checkout.

---

### Ko-fi Widget limitations — use iframe modal instead
- The official `overlay-widget.js` only supports tip/floating chat. It cannot target specific shop products. Use a clean React iframe modal for product-specific checkouts.

---

### Vite SPA Routing without a full router
- Bind basic React state to `window.location.pathname` and intercept navigation. Provides lightweight zero-dependency routing without React Router overhead.

---

### Tailwind Header Border Transition Flashing
- Transitioning from `border-transparent` or `bg-transparent` to a dark color causes a brief white flash as the browser interpolates from `currentColor`.
- Fix: Use exact color bases with `0` opacity (e.g. `border-dark-600/0`, `bg-dark-900/0`) so the transition only interpolates the alpha channel — fully clean scroll shift.

---

### TypeScript AST fragility — use JSON for mutable data
- Overwriting structured TypeScript files via regex breaks with code formatters. Store the song array in `songs.json` and cast it in TypeScript (`as Song[]`). Both Python scripts and React components can safely read/write it.

---

### PowerShell Desktop Shortcuts — use Shell COM, not VBS
- Running `.vbs` files via WScript can be blocked by Windows Script Host execution policies.
- Fix: Use a PowerShell script that instantiates the Shell COM object directly. Allows `WindowStyle = 7` (minimized) without WScript.

---

### Bypassing Audio CORS Restrictions — use HTML5 Audio, not Web Audio API
- `MediaElementAudioSourceNode` (Web Audio API) triggers strict CORS checks on external CDN audio.
- Fix: Use a plain HTML5 `Audio` instance with `window.setInterval` for programmatic volume control. Smooth 300ms fade-in and 200ms fade-out without CORS issues.

---

### Card Hitbox Expansion — pointer-events on overlay effects
- Absolute overlay effects (neon hover glow cards) intercept user interactions and block underlying buttons.
- Fix: Set `pointer-events-none` on purely visual overlay elements so child buttons and links remain fully clickable.

---

### Vercel SPA Routing — must add vercel.json catch-all
- On Vercel, reloading or directly entering a nested path (e.g. `/imprint`, `/order/abc123`) results in `404 NOT_FOUND` because Vercel tries to find a physical file.
- Fix: Add `vercel.json` with `{"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]}` at the project root.

---

### Let's Encrypt Certbot — DNS must resolve first
- Certbot's HTTP-01 challenge fails if DNS hasn't propagated or if Cloudflare's orange proxy (CDN) is active (it intercepts the challenge request).
- Fix: Set Cloudflare records to DNS-Only (grey cloud). Verify resolution with `nslookup api.meloscribe.dev` before running certbot.

---

### Paddle Legal Compliance & Domain Review — harte Lektion
- **Issue**: Paddle hat die Domain-Verifizierung für meloscribe.dev abgelehnt ("Action required" im Dashboard). Kein Live-Checkout möglich trotz funktionierender technischer Integration.
- **Lesson**: Paddle führt einen manuellen Review durch. Folgendes muss zum Zeitpunkt des Reviews **physisch sichtbar und erreichbar** auf der Website sein:
  - Alle vier Rechtstexte auf Englisch: `/imprint`, `/privacy`, `/terms`, `/refunds`
  - Transparente Preisangaben direkt auf der Produktseite
  - Kein "Under Construction" Banner oder leere Seiten
  - Die Domain muss aktiv mit echten Inhalten laufen (kein Platzhalter)
- **Paddle-spezifisch**: Der 10%-Flat-Fee-Tarif (Mikrozahlungen) ist nicht im Dashboard dokumentiert. Klärung via Support-Ticket an sellers@paddle.com notwendig.
- **Status (2026-06-26)**: Support-Ticket läuft. Alle Rechtsseiten sind live. Warte auf manuelle Freischaltung.

---

### SQLite ALTER TABLE — no inline UNIQUE constraints
- `ALTER TABLE t ADD COLUMN c TEXT UNIQUE` fails in SQLite. `ALTER TABLE` does not support constraint keywords.
- Fix: Add column as plain `TEXT`/`INTEGER`. Enforce uniqueness in application logic.

---

### SQLite WAL mode for concurrent FastAPI workers
- Multiple background sync threads attempting concurrent SQLite writes cause `OperationalError: database is locked`.
- Fix: `sqlite3.connect(..., timeout=30.0)` + `PRAGMA journal_mode=WAL` at DB init. WAL allows one writer and multiple readers simultaneously.

---

### Ko-Fi cookie names — never assume ASP.NET defaults
- Actual Ko-Fi cookie names: `kofi_identity_cookie` and `kofiweb.session` — not the ASP.NET Core default `.AspNetCore.Identity.Application`.
- Fix: Always verify via DevTools (F12 → Application → Cookies → domain). Update `kofi_cookie.txt` with correct names.

---

### songs.json sync — Private Master writes, stripped public export for React
- Private Master `songs.json` (including all `hidden: true` entries) lives exclusively in `meloscribe-app`, `meloscribe-backend`, and Oracle VM (`resolve_master_songs_path` / `sync_catalog_repos_and_public_assets` in `shared.py`).
- `C:\Dev\meloscribe-frontend\website\src\data\songs.json` receives ONLY visible songs (`not s.get("hidden")`) plus technical `global_settings`, while `.mp3` previews and `.jpg` covers for hidden songs are automatically archived out of `website/public/`. React reads the stripped catalog at build time (`vite build` + `prerender-seo.mjs`).
- Songs use `stripePriceId` (or `isArrangeMe` + `arrangemeUrl`) as the primary purchase/redirect identifier.

---

### Social Crawler & Pinterest Spam Flag Prevention (hreflang & OpenGraph)
- **hreflang domain consistency**: Hardcoded canonical or `hreflang` tags pointing to an unowned or parked domain (e.g. `.com` instead of `.dev`) trigger anti-cloaking/phishing flags in automated social crawlers (Pinterestbot, Meta Crawler). Ensure all alternate links match the active canonical domain.
- **Client-Side SPA OpenGraph Hydration**: Because Pinterestbot does not run heavy client-side JavaScript, critical OpenGraph tags (`og:image`, `og:url`, `og:site_name`) must be pre-rendered in static `index.html`.
- **Sitemap 404s**: When `robots.txt` specifies a sitemap, ensure `public/sitemap.xml` exists physically so crawler requests do not fail with 404 or fall back to client-side HTML.

---

### Action Button Disabled States in Modern CSS
- Visually styling a button with `opacity-50` and `cursor-not-allowed` is insufficient for accessibility and touch devices.
- Always apply `disabled={isPaymentsDisabled}`, `tabIndex={-1}`, and `pointer-events-none` to prevent empty modal triggers and accidental clicks.

---

### Floating Cover Badges for UI Cleanliness
- Placing multiple badges (Difficulty, Format, Pricing) in a secondary metadata row below card covers clutters the vertical rhythm.
- Moving the single difficulty indicator (`Original` / `Easy`) into a floating frosted glass badge (`absolute top-2.5 left-2.5 z-10 backdrop-blur-md`) directly on the cover artwork creates a much cleaner, app-like aesthetic and frees up space for the primary action button.

---

### Typographic Baseline & x-Height Alignment for Monogram Icons
- Pairing an SVG emblem/monogram with lowercase brand text via `flex items-center` centers on the entire font line-height bounding box (including empty descender space), causing the icon to float noticeably higher than lowercase letters without descenders (`m`, `e`, `o`, `s`, `c`, `r`).
- Fix: Measure the font's actual x-height (`13.2px` at `24px` in *Space Grotesk*), scale the SVG to this exact height, and align via `items-baseline` with `vertical-align: -1px` so the icon's top curves and bottom stems sit on the exact same pixel lines as the text.

---

### Single-Card Consolidation with Interactive Version Switching
- Rendering separate catalog cards for minor variations (e.g. *Easy* vs *Original* arrangement of the same piece) artificially inflates the catalog, dilutes SEO authority, and creates visual duplicates.
- Consolidating into a single card with a unified `Original / Easy` badge and providing an interactive version toggle (`[ Original ]` | `[ Easy ]`) inside the checkout modal keeps the catalog clean while dynamically updating preview videos, audio samples, pricing, and feature checklists.
- To prevent accidental purchases, the final CTA button must dynamically reflect the active variant (e.g. `Buy Original Version` vs `Buy Easy Version`) with full multi-language localization.

---

### Mobile 2-Column Card Flex Orientation Bug
- **Bug:** On mobile 2-column grids (`grid-cols-2`), song cards in the homepage "Favorite Arrangements" section collapsed into tiny horizontal splits with overlapping text, squished covers, and deformed buttons.
- **Root Cause:** In Tailwind, writing conditional classes like `${idx === 2 ? 'hidden md:flex' : 'flex'}` causes elements on mobile to evaluate to plain `flex`, which defaults to `flex-direction: row`. Consequently, inside a 170px mobile column, the cover image was forced onto the left (width ~105px) and the buy button was squeezed onto the right (width ~65px).
- **Fix:** Explicitly declare `flex flex-col` so cards always maintain vertical stacking across all responsive breakpoints. Additionally, scale title typography responsively (`text-xs sm:text-base`) and position the floating badge with `top-1.5 left-1.5` to ensure generous clearance above and below song titles.

---

### Tree-Shaking & Unused Import Removal Precautions (Black Screen Prevention)
- **Bug (2026-09-12):** Live production site `meloscribe.dev` showed a black screen with `ReferenceError: Music is not defined`.
- **Root Cause:** When replacing the generic Lucide `Music` note icon in the header and footer with the custom `MeloLogo` SVG component, `Music` was removed from the `import { ... } from 'lucide-react'` statement in `App.tsx`. However, `Music` was still used as the fallback icon in `getPlatformIcon()` and in the hero button (`<Music className="w-5 h-5" />{t.followUs}`). Because `body` has class `bg-black`, an uncaught runtime ReferenceError during initial React rendering crashes the component tree, leaving `<div id="root"></div>` empty and producing a black screen.
- **Rule & Prevention:**
  1. Never delete an icon or utility import solely based on replacing one or two instances. Always grep for all remaining usages in the file (`Music` in `App.tsx`).
  2. Always run a headless browser check with Playwright/CDP against the production build (`dist/`) before or immediately after deploying to catch uncaught runtime JavaScript exceptions that TypeScript/Vite may miss when unreferenced identifiers are not captured by TS strict flags or are shadowed/aliased.

---

### Browser Favicon Tab-Bar Caching & Edge-to-Edge Icon Sizing
- **Bug / Phenomenon:** Replacing `favicon.png` or `favicon.ico` on the server frequently fails to reflect in users' browser tabs even after hard-refreshing (Ctrl+F5). The browser tab retains an old, stale icon (e.g. black background) indefinitely. Furthermore, favicons designed with generous whitespace padding appear microscopic in browser tabs (16x16 / 32x32 px).
- **Root Cause:**
  1. Chromium and Firefox maintain dedicated internal SQLite databases (`Favicons` db) that bind icon data to origin URLs independently of standard HTTP Cache-Control headers. The browser tab bar does not re-query the network unless the `<link rel="icon">` URL string changes.
  2. Tab bars render icons at 16x16 logical pixels. A 512x512 canvas with 10% transparent padding reduces the glyph to ~12px inside the tab, losing fine curves and sharpness.
- **Rule & Solution:**
  1. **Edge-to-Edge Maximization:** Tightly crop the SVG/raster bounding box to remove 100% of empty margins, then scale the glyph so its widest axis touches the 0 and 511 pixel boundaries. This ensures every single subpixel of a 16x16 tab icon is utilized.
  2. **Query String Cache-Busting:** In `index.html`, always append an explicit version parameter to all favicon declarations (e.g. `<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png?v=4" />`). Any change to the icon file must increment this version parameter to immediately force browsers to invalidate their internal favicon database.

---

### Adblocker & Brave Shields Evasion (Anti-ERR_BLOCKED_BY_CLIENT)
- **Phenomenon:** Calling endpoints like `/api/track/affiliate-click` or attaching DOM attributes like `data-affiliate` triggers uBlock Origin, AdGuard, and Brave Shields cosmetic and network filters, causing `net::ERR_BLOCKED_BY_CLIENT` on 40–50% of tech- and gaming-savvy visitors.
- **Solution:** Use completely neutral names across the board:
  - API Endpoint: `POST /api/events/outbound` (with `/api/events` whitelisted in backend security middleware).
  - Payload & Handler: `{ target, source }` and `onOutboundClick(target, source)`.
  - Asynchronous Dispatch: Use `navigator.sendBeacon(url, blob)` with fallback to `fetch(..., { keepalive: true })` so requests complete cleanly even if users close tabs immediately upon clicking out.

---

### Post-Purchase Psychology (Supportive Guidance vs Aggressive Upselling)
- **Problem:** Placing large, loud affiliate cards directly below the post-purchase download button can trigger buyer remorse or banner fatigue right after checkout.
- **Solution:** Reframe recommendations as helpful practice progression rather than an upsell:
  - Keep the post-purchase page lightweight and uncluttered with a single, sleek glass note: *"Stuck on this arrangement? Learn it measure by measure..."* linking to the full `/studio` stack.
  - Maintain complete localization across all languages (`en`, `de`, `fr`, `es`, `it`) to preserve a native, high-trust user experience.

---

### Vercel Root Directory Config Isolation & vercel.json Precedence
- **Bug / Phenomenon:** HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`, etc.) configured in the repository root `vercel.json` were never sent by Vercel edge nodes, returning only the default headers on production.
- **Root Cause:** In monorepos or nested directories where Vercel Project Settings configure the **Root Directory** as `website`, Vercel reads exclusively `website/vercel.json` and ignores the top-level repository `vercel.json`.
- **Solution:** Always duplicate or maintain runtime configs (`headers`, `rewrites`, `redirects`) in both the nested root directory (`website/vercel.json`) and the repository root (`vercel.json`).

---

### Social Crawler & Pinterest Compatibility (308 vs 301 Redirects)
- **Problem:** Many legacy search spiders, validation services, and social crawlers (such as Pinterestbot) fail to process modern HTTP `308 Permanent Redirect` responses correctly, treating them as broken links or failing domain verification appeals.
- **Solution:**
  1. In `vercel.json`, use explicit `"statusCode": 301` inside the `redirects` array rather than `"permanent": true` (which defaults to 308).
  2. For domain-level redirection (apex to `www` or vice versa), configure the redirect directly in the Vercel Dashboard under **Project Settings > Domains** and set the status code dropdown explicitly to **301 Moved Permanently**.



---

### OSMD 3.0 Repeats, Voltas, D.S. / Coda & Enrolled Timestamps (`InteractiveScorePane.tsx`, 2026-12-15)
- **Bug / Phenomenon:** On scores containing repeats (`<repeat>`), 1st/2nd endings (`<ending>`), or jumps (`D.C.` / `D.S.` / `Coda`), Live Score playhead playback jumped back properly, but clicking measures after a repeat sought to the wrong video timestamp, Shift/drag looping mapped the wrong bars, and Cyan loop highlights highlighted earlier bars or disappeared altogether. Forward jumps on the same system row also interpolated smoothly across skipped 1st endings.
- **Root Cause:** `cursor.iterator.CurrentEnrolledTimestamp` tracks the unrolled performance timeline, whereas `MeasureHitBox.startBeat` read `parentSourceMeasure.AbsoluteTimestamp` (the written notated score measure start).
- **Solution:**
  1. During the single `cursor.iterator` indexing walk, collect `enrolledPasses: Array<{ startBeat, endBeat }>` per `measureIndex` using `(CurrentEnrolledTimestamp - CurrentRelativeInMeasureTimestamp) * 4`, plus `jumpOccurred` (`JumpOccurred || backJumpOccurred || forwardJumpOccurred`).
  2. Filter `loopHighlightBoxes` against all `enrolledPasses` overlapping the A-B range; pick the closest/active enrolled pass in `handleScoreClick` and minimal-span pass pairs in `measureRangeToVideoTimes`.
  3. Set `nextIsJump = nextStep.jumpOccurred || nextStep.measureIndex < curStep.measureIndex || nextStep.measureIndex > curStep.measureIndex + 1` in `syncPlayheadToVideoTime` so the playhead snaps across jumps cleanly instead of gliding over skipped bars.
