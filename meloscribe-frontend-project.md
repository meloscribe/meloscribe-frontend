# meloscribe-frontend — Project Status & Roadmap

Living documentation for the meloscribe website (`C:\Dev\meloscribe-frontend`). Last updated: 2026-12-24.

**GitHub repo:** https://github.com/meloscribe/meloscribe-frontend (public)
**Hosted on:** Vercel (auto-deploy on push to `main`)
**Live URL:** https://meloscribesheets.com (Redirect von www und meloscribe.dev)

---

## Latest Status (2026-12-24 — Dark Concert Studio LIVE on `main` `83d4b47`)
> **Design System Migration:** The legacy neon cyan-magenta / glassmorphism look documented in older milestones below has been **completely superseded** by the **Dark Concert Studio** flat matte editorial system (`#121315`, `#181A1D`, `#ECE7DC` Cream-Ivory monogram & primary buttons, muted steel-blue/champagne-gold/sage-mint/crimson accents, `Cormorant Garamond` + `Inter`).
- [x] **Full Dark Concert Studio Rework LIVE (`6425249` + `83d4b47`):** Merged `rework/dark-concert-studio` into `main` and deployed to `https://meloscribesheets.com/` (`17` prerendered song pages, `21` URLs). Includes Salamander/Noct-Salamander interactive mini piano hero with Easter egg, engraved sheet-music card covers, Minor/Major rewrite accents, Cream-Ivory `#ECE7DC` logo & `?v=11` transparent favicons, flat matte button system, `Escape`-key modal close, and refreshed Dark Concert Studio `_clean.jpg` fallback covers (`18` visible songs).
- [x] **R2 Assets & Production Safeguards Live:** All `100/100` verified Dark Concert Studio MP4s (`4.90 GB`: normal/slow masters, 1080p practice, `_preview.mp4`) uploaded to Cloudflare R2 `meloscribe-assets` preserving exact casing (`mismatches=0`). Fixed `filteredSongs` in `App.tsx` so `demo-*` rewrite cards never leak to live `/sheets` (`demo_links=0`), and added API-merge preservation + Oracle VM Master `songs.json` sync so `17/17` visible songs serve `sheetPreviewImage`.
- [x] **Live Production Playwright QA (`15/15 PASS`):** Verified `https://meloscribesheets.com/` (`1440×900`, `390×844`, `360×800`: `/`, `/sheets`, `/suggestions`, `/library`, `/setup`, checkout modal + `Escape`) and `https://pulse.meloscribesheets.com/` (`1440×900`, `390×844`): all HTTP `200`, `0px` horizontal overflow, `0` broken images, `0` page errors, `LIVE_API_SONGS: total=17, has_sheetPreviewImage=17`, engraved sheet-music previews verified visually on desktop and mobile.
- [x] **5-Locale Natural Copy & Hero Facts Polish:** Refined EN/DE/FR/ES/IT translations for natural human tone; updated hero facts strip (`Arranged by ear · Printable PDF Sheets · Original & Easy Versions`); replaced `keysight` with `meloscribe-visualizer` in `src/data/studioGear.json`. Gitignored `website/public/dev-demo/`.

---

## Overview

A premium React + TypeScript + Tailwind CSS single-page app offering sheet music arrangements for pianists. Integrates Stripe Checkout for payments, Cloudflare R2 for secure downloads, and Vercel Analytics for audience insights.


**Local dev:**
```bash
cd C:\Dev\meloscribe-frontend\website
npm run dev
```

---

## Architecture Notes

- **Framework:** React SPA built with Vite + TypeScript
- **Styling:** Tailwind CSS + flat matte **Dark Concert Studio** editorial system (`#121315` / `#181A1D` / `#ECE7DC`, `Cormorant Garamond` + `Inter`; legacy neon/glassmorphism superseded on `rework/dark-concert-studio`)
- **Routing:** Lightweight client-side routing via `window.location.pathname` state
- **Song catalog:** `website/src/data/songs.json` — filtered public export generated automatically from private Master `songs.json` (`meloscribe-app` / `meloscribe-backend` + Oracle VM). Hidden entries (`hidden: true`) and their public audio previews/covers are stripped before pushing to GitHub/Vercel so zero bytes exist in the public repo or JS bundle.
- **Payment:** Stripe Checkout redirect & embedded flow (FastAPI session creation)
- **Download security:** `/order/:hash` success page → `api.meloscribe.dev/api/order/details` → 15-min R2 presigned URLs (max 50 downloads, max 12 unique IPs)

- **Audio previews:** HTML5 `Audio` with programmatic 300ms fade-in / 200ms fade-out (no Web Audio API to avoid CORS)
- **Analytics:** Vercel Analytics (no cookie consent required)

**Vercel environment variables** (set in Vercel dashboard — not in repo):
- None (all payment integrations are managed securely via backend Stripe API)


---

## Completed Milestones

- [x] Data-driven song architecture (`songs.json`)
- [x] Dynamic social media metrics (`siteConfig.ts`)
- [x] Ko-fi overlay modal → replaced with Stripe Checkout

- [x] Legal compliance pages: Imprint `/imprint`, Privacy `/privacy`, Terms `/terms`, Refunds `/refunds`
- [x] Premium song cards: 3/4 aspect ratio, difficulty + price badges overlay
- [x] Dark/light theme toggle with localStorage persistence (default: dark)
- [x] Light mode: full readability pass (headings, badges, footer, header)
- [x] Global audio preview hover system on catalog page
- [x] Diacritic-cleaning, space-insensitive, typo-tolerant search
- [x] Secure 3-step Stripe payment flow with permanent `/order/:hash` success pages
- [x] R2 presigned download links (15 min TTL, max 50 downloads per purchase)
- [x] SQLite `purchases` table with `download_hash` + `download_count` + `downloaded_types`

- [x] Mobile layout fixes: header, footer, logo, language toggle, Buy Me Coffee button
- [x] `vercel.json` SPA fallback routing (all paths → `index.html`)
- [x] Vercel deployment linked to GitHub main branch
- [x] Product card visual redesign (Format badge on top-right, price inside the buy button, text block removed)
- [x] Persistent player mute preference stored in localStorage
- [x] Fixed iOS page transition blank screen in Safari by using state transitions
- [x] Enabled dual-state upvote/unvote toggling on community suggestions page
- [x] Configured seekable video stream proxy to bypass R2 CORS restrictions
- [x] Disabled hover audio on mobile/touch screens
- [x] Implemented dynamic client-side IP-based localized currency and pricing previews
- [x] Intercepted client checkout completion events to redirect parent window using transaction ID, resolving success page verification timeouts

- [x] Completely hid desktop & mobile checkout iframe scrollbars
- [x] Removed legacy ZIP package cards to optimize duplicate Cloudflare R2 storage usage
- [x] Fully translated website pages (OrderDetails, Suggestions, Success, App) into English, German, French, Spanish, and Italian
- [x] Resolved tag syntax/div mismatch issues in `OrderDetails.tsx` and validated production build (`npm run build` compiles cleanly)
- [x] Updated all email/support references on the website from support@meloscribe.dev to info@meloscribe.dev
- [x] Suchfilter (Format & Schwierigkeit) standardmäßig eingeklappt auf Mobile (mit Neon-Pink/Neon-Cyan Toggle-Button) und standardmäßig ausgeklappt auf Desktop (Toggle-Button ausgeblendet)
- [x] Checkout-Gate-Modal (`PaddleModal.tsx`) UX optimiert:
  - Scrollen auf dem Hauptdokument gesperrt und erzwungene Backdrop-Weichzeichnung (blur(16px)) auf allen Endgeräten bei geöffnetem Modal
  - Steuer- und Support-Methoden-Hinweistexte unter dem Checkout-Button entfernt, Button in "Pay Securely" umbenannt und Stripe-Titel durch "Proceed to secure checkout to get instant access" ersetzt
  - Mobilversion restrukturiert: Features-Checkliste ausgeblendet, kompakter Song-Header und eine Inhaltsangabe direkt über dem Checkout-Button
  - "Secure SSL Connection" Footer auf Mobile ausgeblendet
  - Checkout-Modal vollständig auf Full Arrangements ausgerichtet: Sämtliche Viral-Part- und Condensed-Texte restlos entfernt.
- [x] "Get on Sheet Music Direct ↗" Redirect & "Currently Unavailable" Status:
  - `Song` Interface um `arrangemeUrl` und `isArrangeMe` erweitert.
  - Karten auf Startseite & Notenkatalog (`/sheets`) zeigen bei ArrangeMe/Sheet Music Direct-Produkten einen stylischen "Get on Sheet Music Direct ↗" Button mit `ArrowUpRight` Icon und violetter Akzentuierung.
  - Klick auf Karte oder Button öffnet direkt das Sheet Music Direct Produkt in einem neuen Tab.
  - "Currently Unavailable" / "Derzeit nicht verfügbar" als sauberer, deaktivierter Button-Zustand für deaktivierte Zahlungen (`paymentsDisabled: true`).
  - Vollständige Lokalisierung in allen 5 Sprachen (DE, EN, FR, ES, IT).
- [x] Vollständige Bereinigung von Viral Part & Card-Neugestaltung:
  - Sämtliche "Viral Part" und "Full Arrangement" Format-Tags von den Song-Karten und aus dem Suchfilter entfernt.
  - Schwierigkeitsgrad-Badge (`Original` / `Easy`) als schwebendes Glass-Pill oben links über das Cover-Bild gelegt (`absolute top-2.5 left-2.5 z-10 pointer-events-none`).
  - Untere Badge-Reihe unter dem Cover restlos entfernt für ein ruhiges, modernes Layout.
  - "Currently Unavailable" Buttons technisch abgesichert mit `disabled`, `tabIndex={-1}` und `pointer-events-none cursor-not-allowed`.
- [x] SEO-, Crawler- & OpenGraph-Reparatur für Social Media (Pinterest / Meta / Google):
  - Fehlerhafte `hreflang`-Tags in `index.html`, die fälschlicherweise auf die fremde Domain `meloscribe.com` verwiesen, auf `https://www.meloscribe.dev` korrigiert.
  - Vollständige OpenGraph- und Twitter-Metatags hinzugefügt (`og:image`, `og:url`, `og:site_name`, `og:title`, `og:description`).
  - Valide `sitemap.xml` im `public/`-Ordner angelegt, um 404-Fehler von Crawlern (`robots.txt`) zu beheben.
- [x] Dual Difficulty Single-Card Consolidation & Interactive Version Toggle in Checkout:
  - Streamlined catalog to single cards for songs with both Original and Easy arrangements (*River Flows in You*, *Golden Brown*, *I don't know*) with unified grey glassmorphism badge (`Original / Easy`). Reduced catalog entries from 30 to 27.
  - Interactive cyber-toggle (`[ Original ]` | `[ Easy ]`) in `PaddleModal.tsx` dynamically updating video preview, cover, price, and feature checklist.
  - Explicit purchase button text displaying target version and price (e.g. `Buy Original Version • 6 €` vs `Buy Easy Version • 6 €` / `Originalversion kaufen • 6 €` vs `Easy-Version kaufen • 6 €`) with 5-language localization (EN, DE, FR, ES, IT) to prevent accidental checkout errors.
- [x] Mobile Favorite Arrangements Layout Fix:
  - Resolved mobile layout bug on homepage where cards defaulted to horizontal row (`flex`) instead of column (`flex-col`), squashing cover images into miniature boxes and causing title text, difficulty badges, and buy buttons to collide.
- [x] Brand Monogram & Typography Harmonization (Variante A):
  - Replaced generic Lucide Music note in header and footer with custom Cyan M-monogram (`MeloLogo.tsx`).
  - Scaled M-monogram to exact lowercase x-height (`13.2px` desktop / `10.5px` mobile) and aligned to `items-baseline` with `vertical-align: -1px` to sit flush on the baseline with `meloscribe`.
  - Implemented silky smooth micro-hover animation: `-1.5px` float, `1.06` scale, electric cyan bloom (`drop-shadow: 0 0 8px rgba(0, 245, 255, 0.85)`), removing the erratic `musicBounce` tilt.
  - Purged residual legacy Ko-fi comments and unused `kofiUrl` export in `siteConfig.ts`.
  - Hotfix (2026-09-12): Restored `Music` import in `App.tsx` used in `getPlatformIcon` fallback and hero follow button, eliminating runtime ReferenceError crash on production.
- [x] Maximized Transparent Favicon & Complete Transparent Asset Suite:
  - Generated edge-to-edge transparent M-monogram favicon (`512x512`, `32x32`, `16x16`, multi-size `.ico`) with 0px horizontal padding, utilizing 100% of browser tab rendering real estate.
  - Implemented `?v=4` cache-busting on all favicon declarations in `index.html` to instantly force browsers to invalidate stale internal SQLite favicon caches.
  - Deployed live to production on Vercel (`https://www.meloscribe.dev`).
  - Generated full transparent asset suite in `tools/pfps/` (high-resolution PNG + SVG) for website logos (with and without icon) and 1024x1024 square PFP avatars (with and without cyan glow).
- [x] Social Preview & OpenGraph Assets synchronisiert:
  - Altes Klaviertasten-Vorschaubild (`meloscribe-website.jpg`) restlos durch kanonisches 1024x1024 Brand-Logo (`meloscribe.png`) ersetzt.
  - `og:image` und `twitter:image` in `index.html` auf `https://www.meloscribe.dev/meloscribe.png` (1024x1024, `image/png`) umgestellt.
  - `meloscribe-website.jpg` im `public/`-Ordner als Fallback mit dem neuen Logo überschrieben, um alte Crawler-Caches abzufangen.
- [x] Trending Arrangements & Dynamic Social-Proof Stats Threshold:
  - Homepage-Sektion von "Favorite Arrangements" zu "Trending Arrangements" umbenannt (inkl. angepasster Beschreibungen in allen 5 Sprachen DE, EN, FR, ES, IT).
  - Social-Proof Anti-Pattern ("14 Customers") behoben: Solange die Kundenzahl unter 100 liegt, wird die Kunden-Spalte vollständig ausgeblendet und die Stats zentrieren sich im harmonischen 2-Spalten-Grid (Follower + Noten-Arrangements).
  - Automatisches Einblenden ab 100+ mit stufenloser Hunderter-Progression (`100+`, `200+`, `300+`, ..., `1K+`, `1.1K+` usw.) in `siteConfig.ts` und `App.tsx` implementiert.

- [x] Security Hardening & Headers:
  - Added modern HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`) in `vercel.json`.
- [x] Translation Completeness (i18n):
  - Localized difficulty filter buttons (`diffAll`, `diffOriginal`, `diffEasy`) and floating song card badges across all 5 languages (`en`, `de`, `fr`, `es`, `it`) using `getLocalizedDifficulty`.
  - Localized inline error notifications (`invalidEmail`, `paymentFailed`, `paymentProcessingError`, `failedToLoadCheckout`), retry CTA, email placeholder, and security badges in `PaddleModal.tsx`.
- [x] Legal Pages & Checkout Text Modernization:
  - Updated `Datenschutz.tsx`, `Terms.tsx`, and `Refunds.tsx`, replacing outdated Paddle references with accurate Stripe payment processing and PCI-DSS compliance specifications.
  - Replaced legacy Paddle copy in `PaddleModal.tsx` (`buttonPay`, `encrypted`, `merchantOfRecord`) with Stripe.
- [x] Stripe Checkout Accordion Default-Collapsed State:
  - In `PaddleModal.tsx` `paymentElement.collapse()` upon `ready` (and tick fallback) implemented to prevent Card option from auto-expanding on mount.
  - All payment methods (Card, iDEAL, EPS) start in clean, compact collapsed rows with no pre-selected radio buttons, focusing attention on Express Checkout (PayPal / Google Pay).

- [x] Domain Migration auf `meloscribesheets.com`:
  - `index.html`: Canonical-Link, OpenGraph-Tags (`og:url`, `og:image`, `og:image:secure_url`), Twitter-Cards (`twitter:url`, `twitter:image`) und Hreflang-Tags (`en`, `de`, `x-default`) auf `https://www.meloscribesheets.com` migriert.
  - `sitemap.xml` und `robots.txt` auf `https://www.meloscribesheets.com/` aktualisiert.
  - `Terms.tsx`: Sämtliche rechtlichen Verweise in den Nutzungsbedingungen auf `meloscribesheets.com` aktualisiert.
  - `vercel.json`: Explizite permanente Host-Redirects (308) von `meloscribe.dev` und `www.meloscribe.dev` auf `https://www.meloscribesheets.com/$1` hinzugefügt, sodass sämtliche bestehenden Order-Links (`/order/:hash`) nahtlos weiterfunktionieren.
- [x] In This Shirt Widescreen Cover Sync & Video Preview Asset Fix:
  - Aktualisierte `In This Shirt_wide.jpg` (und Varianten) aus `C:\Dev\meloscribe\Covers` in `website/public/covers/` synchronisiert und nach Git gepusht (`b0ce8ee`).
  - Video-Preview Modal (`PaddleModal.tsx`) lädt nun das aktuelle Widescreen-Vorschaubild statt des alten Templates.
- [x] Dynamische Trending-Erkennung & Badge-Logik:
  - `Song`-Interface in `songs.ts` um `trending?: boolean` und `isTrending?: boolean` erweitert.
  - `App.tsx`: Featured-Grid filtert Songs nun primär nach echtem `song.trending === true` und zeigt das Flame-Badge ("Trending") sowohl auf der Homepage als auch im Notenkatalog (`/sheets`) nur noch datengetrieben an.
  - `songs.json`: Datengetriebene Top-Hits hinterlegt (*River Flows in You*, *Sweetest Rain*).
- [x] Katalog-Sortierung (Neueste, Trending, A–Z) & Homepage-Grid Fix:
  - Sortier-Pills (`latest`, `trending`, `az`) mit Flame-Icon und vollständiger Lokalisierung (`en`, `de`, `fr`, `es`, `it`) integriert.
  - Responsives Layout: Auf Desktop horizontal neben dem Schwierigkeitsgrad-Filter platziert; auf Mobilgeräten im ausklappbaren Filtermenü untergebracht.
  - Homepage Trending Arrangements: Nicht-trendende Songs (wie *In This Shirt*) werden nicht mehr als Lückenfüller angezeigt. Das Grid zentriert sich bei 2 Hits harmonisch (`grid-cols-2 max-w-4xl mx-auto`), und jede Karte trägt konsistent das Trending-Badge.



- [x] Studio & Practice Recommendation Ecosystem:
  - Zentrales Datenmodell `website/src/data/affiliates.ts` für die 4 Säulen (Pianoforall mit aktivem Hoplink, Skoove mit aktivem Partnerlink, flowkey, Thomann) angelegt.
  - Neuer Hauptnavigations-Reiter `Studio` (`/studio`) in der Navbar, im Footer und im SPA-Routing von `App.tsx` integriert (inkl. Lokalisierung über alle 5 Sprachen).
  - Kuratierte `/studio`-Seite (`Studio.tsx`) mit Hero-Bereich, Learning Stack (Pianoforall, flowkey, Skoove), Thomann-Hardwareempfehlungen (Digital Piano, Kopfhörer, Zubehör) und rechtlicher Transparenz-Offenlegung implementiert.
  - Visuelles Polishing der Studio-Seite: 6 hochauflösende 16:9-Previewbilder generiert und integriert, einheitliche Dark-Glass-Buttons, psychologisch optimierte, reibungsarme CTAs (*"Explore Pianoforall →"*, *"Try flowkey for Free →"*, *"Explore Skoove →"*, *"View on Thomann →"*).
  - Adblock & Brave Shields sicheres Tracking: Neutraler Dispatcher `outboundTracker.ts` (`onOutboundClick`) via `POST /api/events/outbound` mit `navigator.sendBeacon` und `keepalive: true`. Keine Werbe-Keywords (`data-affiliate` etc.) im DOM, wodurch `ERR_BLOCKED_BY_CLIENT` komplett vermieden wird.
  - Post-Purchase Support auf `OrderDetails.tsx`: Schlanke, dezente Glass-Notiz direkt unter dem Download-Button (*"Stuck on this arrangement?"*), die Kunden nicht mit Abo-Werbung überrumpelt, sondern diskret und hilfreich auf den `/studio`-Stack verlinkt. Vollständig lokalisiert in `en`, `de`, `fr`, `es`, `it`.
  - Vollständiger Produktions-Build (`npm run build`) und End-to-End-Browser-Verifikation im Localhost-Dev-Server erfolgreich abgeschlossen.

- [x] Suggestions Page Mobile Swipe-Strip & Catalog Fuzzy Duplication Guard:
  - Horizontaler Swipe-Strip (`overflow-x-auto no-scrollbar`) für umgesetzte Community-Wünsche (*In This Shirt*) direkt zwischen Vorschlags-Box und Leaderboard platziert.
  - Streng im Meloscribe Brand-Farbschema gehalten: Reines Cyan/Magenta (`neon-cyan` & `neon-pink`), kein Fremd-Grün (`emerald`).
  - Direkter Checkout-Funnel: Tap auf die Song-Pill öffnet ohne Umwege das interaktive Noten-Modal (`PaddleModal.tsx`) mit Audio-Player und Kauf-Option.
  - Intelligenter Duplikat-Schutz mit Levenshtein- und Ähnlichkeits-Fuzzy-Matching (`findMatchingCatalogSong`) gegen existierende Katalog-Songs in `songs.json` (fängt Tippfehler wie z. B. *"Experiance"* oder *"In The Shirt"* ab).
  - Sofortige Conversion bei Katalog-Treffer: Zeigt eine positive Benachrichtigung (*"Great news! '{title}' is already available on Meloscribe."*), öffnet das Noten-Modal direkt und blendet ein interaktives Aktions-Banner ein, anstatt eine Sackgassen-Fehlermeldung zu werfen.
  - Vollständige 5-Sprachen-Lokalisierung (`en`, `de`, `fr`, `es`, `it`).
  - `.no-scrollbar` CSS-Utility in `index.css` ergänzt für sauberes, nahtloses horizontales Swipen auf iOS und Android ohne sichtbare Scrollbalken.
- [x] 1-Click Order Download Rating System (MeloThumbs):
  - Eigene Cyber-Daumen-Icons (`MeloThumbUp` / `MeloThumbDown`) im unverwechselbaren Meloscribe-Stil mit Synthwave-Equalizer-Cuff, Knuckle-Circuit-Lines und energetischem Glow-Kern.
  - Luminous Gradient-Border Capsule (`from-neon-cyan/40 via-white/10 to-neon-pink/40`) am Ende der Download-Karte (`OrderDetails.tsx`), wodurch der Songtitel unberührt und edel bleibt.
  - Vollständige Lokalisierung in allen 5 Sprachen (DE, EN, FR, ES, IT), `localStorage`-Persistierung und subtiler 2-Sekunden-Toast zur Bestätigung.
  - Backend-Anbindung via `POST /api/order/rating` auf Oracle VM (`152.70.23.171`) mit Validierung von `rating` (`up` / `down`) und SQLite-Spalten `rating` & `rated_at` in `purchases`.
  - Admin-Analytics in `WebsiteTab.jsx`: Satisfaction-Score KPI-Card, Daumen-Statistik (👍 / 👎) und Feedback-Verteilung pro Song.
- [x] Landing Page Hero CTA Optimization (Suggest a Song Shortcut):
  - Den überflüssigen "Follow Us"-Button im Hero-Bereich durch einen direkten "Suggest a Song"-Shortcut (`/suggestions`) ersetzt.
  - Konsistentes Neon-Design mit Sparkles-Icon (`Sparkles` in `text-neon-cyan`), nahtloses Client-Routing via SPA-Navigator.
  - Vollständige 5-Sprachen-Lokalisierung (`en`: 'Suggest a Song', `de`: 'Song vorschlagen', `fr`: 'Suggérer un morceau', `es`: 'Sugerir una canción', `it`: 'Suggerisci un brano').
- [x] Suggestions Recently Arranged Desktop Scroll Controls:
  - Horizontaler Wheel-Event-Listener (`deltaY` → `scrollLeft` Konvertierung), wodurch das Mausrad auf Desktop-Mäusen die Leiste nahtlos horizontal scrollt, ohne dass der Nutzer Shift gedrückt halten muss.
  - Desktop-Pfeiltasten (`ChevronLeft` / `ChevronRight`) in der Titelleiste mit fließender `smooth`-Animation und dynamischer Deaktivierung (`disabled`) an den Enden.
  - Desktop Drag-to-Scroll mit Mauszeiger (`cursor-grab` / `active:cursor-grabbing`) und Drag-Schutz (verhindert ungewollten Klick beim Ziehen).

- [x] Vercel Routing & Security Header Cleanup (Pinterest / SEO Compliance):
  - In `website/vercel.json` (Vercel Root Directory build context) und im Repo-Root `headers`-Block für HTTP-Sicherheits-Header (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`) implementiert.
  - Expliziten `redirects`-Block mit `statusCode: 301` für Host `www.meloscribesheets.com` auf `https://meloscribesheets.com/:path*` hinterlegt.
  - Sämtliche Canonical-, OpenGraph-, Twitter-, Hreflang- und Noscript-URLs in `website/index.html` sowie `sitemap.xml` und `robots.txt` konsistent auf Apex-Domain `https://meloscribesheets.com/` harmonisiert.
  - Im Vercel Dashboard Weiterleitung von `www.meloscribesheets.com` &rarr; `https://meloscribesheets.com` auf `301 - Moved Permanently` verifiziert.

- [x] Suggestions Page Catalog Auto-Exclusion & Smart Parenthesis/Artist Matching:
  - Automatischer Katalog-Ausschluss: Offene Vorschläge werden beim Laden (`loadData`) direkt gegen `songs.json` abgeglichen. Bereits veröffentlichte Songs (*Experience*, *River Flows in You*) werden automatisch aus der offenen Wunschliste gefiltert und stattdessen mit Noten-Modal-Verlinkung im "Recently Arranged"-Strip angezeigt, selbst wenn ihr DB-Status noch auf `open` stand.
  - Klammern-Bereinigung & Subtitle-Toleranz: Funktion `stripParentheses` und `extractParenthesesContent` extrahieren Kern-Titel (z.B. *"Every Snowflake is Different (just like you)"* &harr; *"Every Snowflake is Different"*, *"Aria Math (Minecraft)"* &harr; *"Aria Math"*), wodurch Dubletten zuverlässig abgefangen und auf denselben Eintrag hochgevotet werden.
  - Platzhalter- & Brand-Autoren-Erkennung: `isPlaceholderOrUnknownArtist` erkennt, wenn Nutzer keinen echten Autor kennen (z.B. "Meloscribe", identisch zum Songtitel wie *"Aria math von Aria math"*, "unknown", "All", "Piano"). Dadurch blockieren fehlerhafte oder unbekannte Interpreten-Eingaben nicht mehr den Match gegen den echten Notenkatalog oder bestehende Wünsche.
  - Bereinigung der Live-Datenbank: Bestehende Datensätze auf Oracle VM und lokal bereinigt (*Experience* & *River Flows in You* auf `completed`; *Aria Math* auf Interpret `C418`; *Welcome to the Black Parade* Rechtschreibkorrektur).
  - Backend Auto-Sync in `routes_public.py`: Beim Abruf und Erstellen von Vorschlägen gleicht auch das Backend automatisch gegen `songs.json` ab und fängt Dubletten mit Klammern- und Interpreten-Toleranz ab.
  - Social Proof Phrasing (Solo Creator): Leisten-Titel von formalem "Recently Arranged (Community Requests)" auf direkte Solo-Creator-Perspektive umgestellt: `"You Voted, I Arranged"` (DE: `"Von euch gewünscht – von mir arrangiert"`, FR: `"Vous avez voté, j'ai arrangé"`, ES: `"Ustedes votaron, yo lo arreglé"`, IT: `"Avete votato, l'ho arrangiato"`).
- [x] **`/studio` (`/gear`, `/setup`) Interactive Gear Map, `/sheets/[slug]` Routing & `My Library` Context Bar (2026-11-27):**
  - Legacy affiliate files (`affiliates.ts`, `PracticeGearStack.tsx`, `affiliateTracker.ts`) and old promo images purged.
  - Navbar label updated across all 5 languages (`Gear` / `Equipment` / `Matériel` / `Equipo` / `Attrezzatura`, short mobile label `Gear`), route aliases `/gear` and `/setup` wired alongside `/studio`, `/sheets/[song-slug]` opens song checkout modals directly, and `Explore My Gear` link CTA updated in `Library.tsx`.
  - `website/src/data/studioGear.json` & `website/src/pages/Studio.tsx` humanized across all 5 languages (`en`, `de`, `fr`, `es`, `it`) with zero AI clichés or leaked currency symbols (`Keysight` scales dynamically `~$20` / `~€18` / `~£16` alongside `StudioMapBlueprint.tsx`).
  - Cookie-free first-party funnel & traffic source tracking (`?src=youtube`, `?src=library`, referrer fallback) wired through `outboundTracker.ts` (`/api/track-studio-event`, `/api/track-click`, `/go/earmaster?surface=...&mode=...&src=...`) with native Amazon links (`rel="noopener noreferrer sponsored"`).
  - Main nav order: `Sheets | Suggestions | My Library | Gear`; footer cleaned to legal links only; `Suggest Song` copy replaced with timeless wish wording across all 5 languages.
  - Mobile 2-row responsive header (`< sm`): Row 1 logo + language selector, Row 2 spacious `justify-around` navigation links; `StudioMapBlueprint.tsx` simplified (`Casio PX-870`, removed `Optional`), removed `My Desk: ... Discontinued` row, added `noteByMode.budget_midi` ASIO explanation in `studioGear.json`, and added mobile `AudioContext` `latencyHint: 'interactive'` + `getOutputTimestamp` / Android-iOS output latency compensation + `-200..+100 ms` click sync trim in `PracticePlayground.tsx`.
  - **YouTube-Style Practice Player, Anti-Download Hardening & 1-Click Free Unlock (2026-11-27):** Redesigned `PracticePlayground.tsx` with centered Play/Pause video overlay, double-tap left/right `±5s` seek gestures, compact bottom controls (`Loop Section`, `Metronome`, `Count-In`, speed slider), `controlsList="nodownload noplaybackrate"` + `disablePictureInPicture` + `onContextMenu` / `WebkitTouchCallout: 'none'` block, and default `videoVolume = 0.5` calibration (`volCalibratedV2`). Added `meloscribe_verified_email` persistence and 1-click free arrangement unlock UI (`Unlock Now` / 5 languages) with immediate `/order/{download_hash}` redirect across `PaddleModal.tsx`, `Library.tsx`, and `OrderDetails.tsx`.
  - **Single-Row Mobile Navbar, Decluttered Mobile Library/Studio & Sample-Locked Metronome Sync (2026-11-27):** Collapsed mobile `<header>` navigation (`App.tsx`) into one compact single row (`Sheets | Suggestions | Library | Gear` beside the `meloscribe` logo with 5-language mobile labels) verified cleanly across `360px` DE and `390px` EN. Streamlined `Library.tsx` header pill, moved `PurchasedSongsSection.tsx` mobile rating thumbs inline with song title + single-row action strip (`Close`, `Sheets`, `Files 5/50`), and compacted `PracticePlayground.tsx` top bar (`• Practice Studio   [Sheet] [PDF] [Fullscreen] [Settings]`) and mobile `Loop` button. Eliminated stale `vid.currentTime` frame-plateau delay bias in the PLL metronome scheduler, updated mobile Android fallback calibration (`0.105s`), and added automatic CORS probe + `createMediaElementSource(vid)` + `GainNode` audio-graph locking when stream CORS is present (`PracticePlayground.tsx`).
  - **Container-Only Score Scroll, Smooth System Transitions & Production CORS Audio Lock (2026-11-27):** Replaced `playhead.scrollIntoView()` in `InteractiveScorePane.tsx` with bounded internal `scrollContainerRef.current.scrollTo()` so mobile viewports stay pinned on the video across system line changes. Indexed measure hitboxes by `measureIndex` (`hitBoxByMeasureIdxRef`), deduplicated same-timestamp cursor steps for interpolation (`nextDiffIdx`), and interpolated smoothly across the full span to `nextDiffIdx.wholeNotes` so the playhead never pauses at staff line ends. Updated `PracticePlayground.tsx` to automatically use backend `cors_url` when R2 lacks CORS headers so `<video crossOrigin="anonymous">` routes through `createMediaElementSource` on mobile and desktop alike.
- **Top-Aligned Score System & Touch Scroll Containment (2026-11-27):** Updated `InteractiveScorePane.tsx` auto-scroll target from vertically centered (`0.42 * clientHeight`) to top-aligned (`curStep.y - 22`, guarded by `Math.abs(container.scrollTop - targetTop) > 8`) and added `overscroll-y-contain` on `scrollContainerRef` so the active staff row sits consistently at the top without outer page scrolling or per-line jitter.
- **Slow-Version Metronome & Score Beat-Map Sync (2026-11-27):** Replaced MP4 container duration ratio math (`normalDuration / slowDuration`) in `PracticePlayground.tsx` and `InteractiveScorePane.tsx` with `slow_tempo_map`, `slow_tempo_ratio`, `slow_measure_starts_sec`, `slow_beat_starts_sec`, and per-beat `slow_t` from `/api/order/score-sync`, wired beat-accurate `pendingSwitchNormSecRef` seeks across `video <-> video_slow` switches, and guarded initial metronome anchor lock until `video.currentTime` advances cleanly (`readyState >= 2`) plus reset `lastSampledVidTimeRef` in `performSmoothLoopJump`. Also tightened Gear page (`Studio.tsx`, `studioGear.json`) hero subtitle & English prose across all 5 languages to match the digital piano / budget PC setup without em-dashes.

- **Practice Studio Dual-Deck Speed Switch, Zero-Pillarbox Fullscreen, GPU Score Isolation & Mobile CORS Sync Fix (`PracticePlayground.tsx`, `InteractiveScorePane.tsx`):**
  - Replaced abrupt unmount/reload speed transitions (`0.85x` normal/slow threshold) with preloaded Dual-Deck `<video>` elements (`normVideoRef` + `slowVideoRef`, instant `playbackRate` glide + 160ms background handoff).
  - Fixed fullscreen geometry across portrait & landscape (`390x844`, `460x1024`, `844x390`, `1280x800`) using exact `aspect-video` sizing in portrait (`w-[min(100%,calc(42dvh*16/9))]`) and `[container-type:size]` 16:9 clamping in landscape / Sheet-OFF so video frames have zero left/right pillarbox bars while maximizing Live Score space.
  - Added GPU compositor layer isolation (`contain`, `willChange: 'transform'`, `translate3d(0,0,0)`) in `InteractiveScorePane.tsx`, throttled scrubber React timer updates to ~1 Hz via direct DOM refs (`scrubberFillRef`, `scrubberThumbRef`), guarded metronome scheduling against scrubbing/seeking with 65ms `onSeeked` debounce, and prevented `AbortError` timeouts on `/api/order/stream-file` (`2200ms` CORS probe, no false cache poisoning) so mobile Web Audio metronome sync stays active.

- **Bundle/Affiliate Edge-Case Fixes & Practice Studio Performance Pass (2026-11-28):**
  - `PostPurchaseUpsell.tsx` & `OrderDetails.tsx`: Reset embedded Stripe Elements when removing items from the top 3-slot pill bar (`removeSelectedItem`) so checkout totals always match selected items; adapted UI/banner slots cleanly when `< 3` arrangements remain eligible; encoded asset paths per segment; surfaced HTTP 202 `processing` and failed redirect states cleanly while always stripping URL query params; fixed countdown expiry fallback at `0s`.
  - `Studio.tsx` & `outboundTracker.ts`: Replaced `data-affiliate-*` DOM attributes with `data-gear-*` and routed beacons through adblock-safe `/api/studio/pulse` and `/api/studio/out`.
  - `PracticePlayground.tsx` & `InteractiveScorePane.tsx`: Eliminated duplicate OSMD render/SVG post-processing pass (50% faster score load/resize/zoom/theme), replaced O(N) `cursor.reset()` stepping with O(1) `stepNotesRef` lookup during 60fps playback/loops, added visibility-gated lazy `.mxl` loading & automatic resize sync when opening Sheet, merged duplicate `rAF` loops into one, removed multi-page GPU texture `willChange` bloat, added `onPointerCancel` scrubber recovery, and drift-corrected Count-In timers. Verified with `npm run build` (`vite build` exit 0).
- **Subtle Library 24h Bundle Reminder, Auto-Ramp Speed Trainer & Direct Live Score Measure Looping (2026-11-28):**
  - `Library.tsx` & `OrderDetails.tsx`: Added a quiet, session-dismissible single-row `active_upsell` strip below the Library header (`#library-upsell-reminder`) with live countdown (15s tick so PracticePlayground doesn't re-render every second) linking smoothly to `/order/:hash#upsell-section` across all 5 languages (`en/de/fr/es/it`).
  - `PracticePlayground.tsx`: Added the `Auto-Ramp Speed Trainer` popover next to active A-B loop controls (`Ramp` -> configurable target speed `85%-110%`, step `+5%/+10%`, cadence `Every 1/2 loops`) that steps tempo cleanly on each loop wrap.
  - `InteractiveScorePane.tsx` & `PracticePlayground.tsx`: Added direct click-drag (desktop), Shift+Click (1-bar), and 300ms long-press drag via native non-passive `touchmove` (`e.preventDefault()` lock after hold + haptic feedback + 68px edge auto-scroll across multiple score lines) for measure-range looping in Live Score with cyan preview boxes and automatic `Bar X–Y` badge. Verified with `npx tsc --noEmit` and `npm run build` (`vite build` exit 0).
- **Minimal Song SEO (`/sheets/<slug>`), Support/Bug-Report System & Authenticity Copy (2026-11-29):**
  - **Minimal Song SEO (`scripts/prerender-seo.mjs`, `package.json`, `vercel.json`, `App.tsx`):** Added post-build SEO pre-renderer generating static `dist/sheets/<slug>/index.html` pages for all 29 visible songs (`!hidden && id !== 'global_settings'`) with Apex canonicals (`https://meloscribesheets.com/sheets/<slug>`), song-specific `<title>`/`<meta name="description">`, OG/Twitter tags (encoded cover URLs), single `<h1>` semantic fallback in `#root`, plus generated Apex `dist/sitemap.xml` & `public/sitemap.xml` (33 URLs). Added `"trailingSlash": false` in both `vercel.json` files, diacritic-normalized `toSlug` in `App.tsx`, and `/sheets/<slug>` -> `/sheets` close handling in `PaddleModal.onClose`.
  - **Support & Bug-Report System (`SupportModal.tsx`, `supportTrigger.ts`, `App.tsx`, `PaddleModal.tsx`, `OrderDetails.tsx`, `PracticePlayground.tsx`, `PurchasedSongsSection.tsx`):** Added discreet footer `Support` button next to `Imprint`, 2-tab Dark-Glass `SupportModal` (`Support & Orders` / `Report a Bug`, invisible honeypot `website`, automatic diagnostic URL/browser/error context, `info@meloscribe.dev` fallback), and contextual `Report this issue` buttons in all error states across checkout, order details, download/limit errors, and practice video streaming.
  - **Human Authenticity Copy (5 languages: `en`, `de`, `fr`, `es`, `it`):** Added subtle 1-line `footerBio` ("since I was 8") under the footer tagline (`App.tsx`) and 1-line `trustLine` below the checkout Buy/Pay buttons (`PaddleModal.tsx`). Verified `npm run build` (`vite build` + 29 SEO pages + 33-URL sitemap).
- **Prose Dash Cleanup Across Website & Translations (2026-11-30):**
  - Removed all AI-looking prose em- and en-dashes across `index.html`, `scripts/prerender-seo.mjs`, `src/App.tsx`, `PaddleModal.tsx`, `PostPurchaseUpsell.tsx`, `StudioMapBlueprint.tsx`, `src/data/studioGear.json`, `Library.tsx`, `OrderDetails.tsx`, `Studio.tsx`, `Success.tsx`, and `Suggestions.tsx` (all 5 languages: EN/DE/FR/ES/IT), while retaining genuine numeric/alphabetic ranges (`A–Z`, `1–3`, `1–2`, `2–3`, `Bars {a}–{b}`, price ranges) and cover art framing (`— {song.artist} —`). Verified `npm run build` (29 SEO pages + 33-URL sitemap) and zero remaining prose dashes across `website/src/`. Local build ready; pending user go-ahead to push/deploy.
- **Persistent Live Score Loop Highlights & Navbar `Setup` Consistency (2026-11-30):**
  - `InteractiveScorePane.tsx`: Fixed z-index stacking where opaque OSMD SVG canvas painted over `loopHighlightBoxes` after releasing bar drag; rendered persistent `bg-cyan-400/12`-style fills + start/end `2.5px` Cyan bar borders at `z-10` (`data-active-loop-highlight="true"`) across zoom, light/dark themes, and Dual-Deck speed switches until loop clear. Also normalized measure hit-box `y`/`height` per system row in `extractScoreIndices` + snapped subpixel adjacent bar seams in `loopHighlightBoxes` so multi-bar highlights stay completely flush top & bottom.
  - `PracticePlayground.tsx`: Muted playback cleanly via Web Audio `GainNode` (`applyVideoVolumeGain(0)`) during speed slider pointer drags, key steps, and `executeDeckHandoff` switches, smoothly restoring volume once speed adjustment settles (`scheduleSpeedUnmute`) so WSOLA pitch-shift grain crackling is eliminated. Also updated default `metronomeVolume` from `0.75` to `0.5` (50%) and added a mobile-only Web Audio `2.6x` gain boost (`MOBILE_AUDIO_GAIN_BOOST`) routed through a soft `DynamicsCompressorNode` limiter (`threshold -8 dB`, `ratio 12:1`) so handheld phones play loudly without affecting PC volume.
  - `App.tsx`: Standardized top navbar `navStudio` / `navStudioShort` across all 5 languages (`en/de/fr/es/it`), `href="/setup"`, and document title (`My Piano & Audio Setup | meloscribe`) to `Setup`. Verified cleanly with `npm run build` and live deployment (`meloscribesheets.com`).
- **Updated Theme Shop Covers, Hyphen-Free Card Artists & ArrangeMe PDF-Only Modal Clarity (`2026-12-09`):**
  - Replaced website `/covers/*_clean.jpg` assets (`cold`, `green`, `platinum`) to match the updated stage backdrops and removed em-/en-dashes around song card artists.
  - Updated `PaddleModal.tsx` across all 5 languages (`en`, `de`, `fr`, `es`, `it`) so licensed ArrangeMe / Sheet Music Direct entries no longer display bundle/practice-asset/Stripe wording: switches modal header to *"Get Official Sheet Music"*, left heading to *"Included via Sheet Music Direct:"*, displays an explicit copyright licensing note (*"only the sheet music PDF is available; MIDI files, practice videos, and the Interactive Practice Studio cannot be included"*), states Hal Leonard distribution above the CTA, keeps mobile summaries clean and readable, and hides the `"Payments secured by Stripe"` footer.
  - Updated `handleDownloadClick()` in `App.tsx` so ALL ArrangeMe songs (including single Original-only titles without Easy) open `PaddleModal` consistently instead of triggering an instant external redirect.
- **Stripe Express Checkout Hardening (`PaddleModal.tsx`, `2026-12-11`):**
  - Added automatic `loaderror` Hosted Checkout fallback, `expressCheckout.on('cancel')` state reset, email prefill with automatic error-clear on edit, and a non-blocking Apple Pay browser hint for iOS Facebook/Instagram In-App Browsers (`fec0b6d`).
- **OSMD Live Score Repeat/Jump Enrollment Sync & Hallelujah ArrangeMe Catalog Update (`InteractiveScorePane.tsx`, `songs.json`, `2026-12-15`):**
  - Fixed all 4 repeat/volta/`D.C.`/`D.S.`/`Coda` bugs in `InteractiveScorePane.tsx` by recording every enrolled measure pass (`enrolledPasses`) and `jumpOccurred` flag from OSMD's `CurrentEnrolledTimestamp` + `CurrentRelativeInMeasureTimestamp` during cursor indexing (`7e6552b`).
  - Updated click-to-seek (`handleScoreClick`), drag/Shift-click measure loop selection (`measureRangeToVideoTimes`), cyan A-B loop measure highlights (`loopHighlightBoxes`), and playhead interpolation (`syncPlayheadToVideoTime`) to use the active enrolled pass and suppress forward-jump glide over skipped endings/codas. Verified with `npx tsc --noEmit` + `npm run build` (`vite build` + 29 SEO pages).
  - Updated `Hallelujah` in `website/src/data/songs.json` (`d2af763`) as copyright-managed `isArrangeMe: true` / `paymentsDisabled: true` awaiting automatic Sheet Music Direct URL sync.

- [x] **Google Index Fix: Internal Song `<a href>` Links, Self-Canonicals & Rich JSON-LD Prerender (`2026-12-16`):**
  - Diagnosed why `site:meloscribesheets.com` indexed only `/` without individual `/sheets/<slug>` pages: (1) all homepage & `/sheets` song cards used `<div onClick>`/`<button>` instead of `<a href="/sheets/<slug>">` leaving all 29 song pages as crawl-orphans; (2) `/sheets`, `/suggestions`, and `/setup` lacked prerendered `dist/<route>/index.html` files, so Vercel served the root `index.html` with `<link rel="canonical" href="https://meloscribesheets.com/" />` causing Google to treat the catalog as a homepage duplicate; (3) prerendered `/sheets/<slug>` pages contained only a 35-word stub with no JSON-LD or internal links.
  - Updated `website/src/App.tsx` (crawlable `<a href="/sheets/<slug>">` on all song cards and `<a href="/sheets">` on View All CTA, plus dynamic `<title>`, `<meta name="description">`, `<link rel="canonical">`, and `og:url` updates on SPA transitions), removed legacy `cdn.paddle.com/paddle/v2/paddle.js` from `website/index.html`, and upgraded `website/scripts/prerender-seo.mjs` to prerender `/`, `/sheets` (full 29-song semantic list + `CollectionPage`/`ItemList` JSON-LD), `/suggestions`, `/setup`, legal routes (each with its own self-canonical), and rich `/sheets/<slug>` pages (`BreadcrumbList` + `Product` + `MusicComposition` JSON-LD, cover image, details, and 6 internal related-song links). Verified with `npm run build` (`vite build` + 29 song pages + 33-URL sitemap).

- [x] **Two-Token `/library` Session Auth, Stripped 17-Song Public Catalog & Safe Purchase Cover Fallback (2026-12-16 / 2026-12-17):**
  - Updated `website/src/pages/Library.tsx` for Two-Token Auth: strips `?token=...` immediately via `window.history.replaceState`, exchanges the 2h single-use link via `POST /api/library/exchange` for a 60-day `localStorage` session (`meloscribe_library_session`), displays localized expired/used errors (`401`/`410`) and 2h email notices across all 5 languages (`en/de/fr/es/it`), and adds a localized Logout button calling `POST /api/library/logout`.
  - Switched catalog publishing to strip all `12` copyright-sensitive `hidden: true` songs (*Experience*, *River Flows in You*, *Icarus*, *Cornfield Chase*, *Succession Theme*, *No Surprises*, *Mary On A Cross*, *Past Lives*, *Your love is my drug*, *The Scientist*, *Mockingbird*, *Believer*) plus their `99` `.mp3`/`.jpg` assets out of `meloscribe-frontend`, leaving `17` visible songs (`+ global_settings`) and verified `0` bundle/sitemap leaks (`vite build` + `prerender-seo.mjs` prerenders `17` song pages / `21` URLs). Updated `Hallelujah` with live Sheet Music Direct link (`ID 2349289`).
  - Updated `PurchasedSongsSection.tsx` (`getSongCoverSrc`) to return `""` instead of guessing `/covers/${canon}.jpg` for removed hidden covers, avoiding 404 requests while cleanly rendering `<Music />` fallback icons on existing customer `/order/:hash` and `/library` views.
  - Removed all `platinum` theme styles/helpers (`App.tsx`, `index.css`) and replaced them with `major_to_minor` & `minor_to_major` card theme accents (`0` remaining `platinum` occurrences in website source).

## Active Blockers / Next Steps

- Keine aktiven Blockaden. Das Payment-Gateway läuft über Stripe Checkout mit dynamischer Währungsumrechnung. Vercel-Deployment ist live.
- Pinterest Domain-Unblock Appeal nach Verifikation via curl einreichen.



