import { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Music, ShoppingBag, Play, Youtube, Globe, ChevronDown, Instagram, Sun, Moon, Sparkles, Volume2, VolumeX, Download, ArrowUpRight, Flame } from 'lucide-react';
import { songs, Song, globalPaymentsDisabled } from './data/songs';
import { socialPlatforms as configPlatforms, formattedTotalFollowers, formattedTotalSheets, formattedTotalCustomers, formatCustomersCount, formatFollowersCount } from './data/siteConfig';
import PaddleModal from './components/PaddleModal';
import SupportModal from './components/SupportModal';
import { onOpenSupportModal, openSupportModal, SupportTriggerPayload } from './lib/supportTrigger';
import { MeloLogo } from './components/MeloLogo';
import Impressum from './pages/Impressum';
import Datenschutz from './pages/Datenschutz';
import Terms from './pages/Terms';
import Refunds from './pages/Refunds';
import Suggestions from './pages/Suggestions';
import Success from './pages/Success';
import OrderDetails from './pages/OrderDetails';
import Studio from './pages/Studio';
import Library from './pages/Library';

// Format auto-detection helper removed: all items are Full Arrangements

const toSlug = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const isSongFree = (priceStr: string | number | undefined): boolean => {
  if (priceStr === undefined || priceStr === null || priceStr === '') return true;
  const p = priceStr.toString().trim().toLowerCase();
  if (p === 'free' || p.startsWith('free')) return true;
  const num = parseFloat(p.replace(',', '.').replace(/[^0-9.]/g, ''));
  return !isNaN(num) && num <= 0;
};

const getThemeIconColorClass = (theme: string | undefined): string => {
  if (theme === 'cold') return 'text-neon-cyan dark:text-neon-cyan/80';
  if (theme === 'green') return 'text-emerald-500 dark:text-emerald-400';
  if (theme === 'violet') return 'text-violet-500 dark:text-violet-400';
  if (theme === 'crimson') return 'text-rose-500 dark:text-rose-400';
  if (theme === 'major_to_minor') return 'text-sky-400 dark:text-sky-300';
  if (theme === 'minor_to_major') return 'text-amber-500 dark:text-amber-400';
  return 'text-orange-500 dark:text-orange-400'; // warm or default
};

const getLocalizedDifficulty = (diff: string | undefined, tObj: any): string => {
  if (!diff) return '';
  if (diff === 'Original') return tObj.diffOriginal || 'Original';
  if (diff === 'Easy') return tObj.diffEasy || 'Easy';
  if (diff === 'Original / Easy') return `${tObj.diffOriginal || 'Original'} / ${tObj.diffEasy || 'Easy'}`;
  return diff;
};



const resolveAudioUrl = (song: Song): string => {
  if (song.audioPreviewUrl) {
    return song.audioPreviewUrl;
  }
  const cleanTitle = song.title.replace(" (Easy Version)", "").replace(" (Easy)", "").trim();
  const h = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const isLocal = h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.') || h.startsWith('10.') || h.startsWith('172.');
  const apiBaseUrl = isLocal
    ? `http://${h}:8787`
    : 'https://api.meloscribe.dev';

  return `${apiBaseUrl}/api/public/audio-stream?song_name=${encodeURIComponent(cleanTitle)}`;
};

// Translations
const translations = {
  en: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Handcrafted piano arrangements for your favorite soundtracks. ',
    subtitleHighlight: 'Ready to play.',
    badgeText: 'New sheets added weekly',
    browseSheets: 'Browse Sheets',
    suggestSongShortcut: 'Suggest a Song',
    followUs: 'Follow Us',
    scrollToExplore: 'Scroll',
    popularArrangements: 'Trending Arrangements',
    popularDesc: 'Discover our most popular piano sheets and arrangements',
    downloadSheets: 'Buy Sheets',
    currentlyDisabled: 'Currently Unavailable',
    getOnArrangeMe: 'Get on Sheet Music Direct',
    viewAll: 'View All Arrangements',
    joinCommunity: 'Join the Community',
    communityDesc: 'Follow us for tutorials, new releases, and behind-the-scenes',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    instagram: 'Instagram',
    pinterest: 'Pinterest',
    facebook: 'Facebook',
    threads: 'Threads',
    statsFollowers: 'Total Followers',
    statsSheets: 'Sheet Arrangements',
    statsCustomers: 'Customers',
    copyright: 'All rights reserved.',
    imprint: 'Imprint',
    supportLabel: 'Support',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    refunds: 'Refund Policy',
    allArrangements: 'All Arrangements',
    allArrangementsDesc: 'Explore our full catalog of premium piano sheets and learning packages.',
    searchPlaceholder: 'Search songs or artists...',
    difficulty: 'Difficulty:',
    missingSongTitle: 'Missing a song you want to play?',
    missingSongDesc: "Whether it's an arrangement from one of my videos or a brand-new piece you'd love to learn, submit it below and I'll prioritize arranging and uploading it next.",
    suggestSongBtn: 'Suggest Song',
    switchLight: 'Switch to Light Mode',
    switchDark: 'Switch to Dark Mode',
    formatLabel: 'Format:',
    formatAll: 'All',
    formatViral: 'Viral Part',
    formatFull: 'Full Arrangement',
    formatFullCondensed: 'Full Arr.',
    suggestions: 'Suggestions',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Playing piano by ear since I was 8. Every sheet, MIDI and tutorial here is recorded and crafted by hand.',
    navSheets: 'Sheets',
    navSuggestions: 'Suggestions',
    navSuggestionsShort: 'Suggestions',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'My Library',
    navLibraryShort: 'Library',
    muteAudio: 'Mute Audio Preview',
    unmuteAudio: 'Unmute Audio Preview',
    trending: 'Trending',
    diffAll: 'All',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    sortBy: 'Sort:',
    sortLatest: 'Latest',
    sortTrending: 'Trending',
    sortAZ: 'A–Z',
  },
  de: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Handgefertigte Klavierarrangements für deine Lieblings-Soundtracks. ',
    subtitleHighlight: 'Bereit zum Spielen.',
    badgeText: 'Jede Woche neue Noten',
    browseSheets: 'Noten durchsuchen',
    suggestSongShortcut: 'Song vorschlagen',
    followUs: 'Folgen',
    scrollToExplore: 'Scrollen',
    popularArrangements: 'Trending Arrangements',
    popularDesc: 'Entdecke unsere beliebtesten Klaviernoten und Arrangements',
    downloadSheets: 'Noten kaufen',
    currentlyDisabled: 'Derzeit nicht verfügbar',
    getOnArrangeMe: 'Auf Sheet Music Direct holen',
    viewAll: 'Alle Arrangements ansehen',
    joinCommunity: 'Werde Teil der Community',
    communityDesc: 'Folge uns für Tutorials, Neuerscheinungen und Hinter den Kulissen',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    instagram: 'Instagram',
    pinterest: 'Pinterest',
    facebook: 'Facebook',
    threads: 'Threads',
    statsFollowers: 'Follower insgesamt',
    statsSheets: 'Noten Arrangements',
    statsCustomers: 'Kunden',
    copyright: 'Alle Rechte vorbehalten.',
    imprint: 'Impressum',
    supportLabel: 'Support',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    refunds: 'Erstattungsrichtlinie',
    allArrangements: 'Alle Arrangements',
    allArrangementsDesc: 'Entdecke unseren gesamten Katalog an Premium-Klaviernoten und Lernpaketen.',
    searchPlaceholder: 'Suche nach Liedern oder Künstlern...',
    difficulty: 'Schwierigkeit:',
    missingSongTitle: 'Fehlt dir ein bestimmter Song?',
    missingSongDesc: 'Egal ob ein Arrangement aus meinen Videos oder ein komplett neuer Wunschsong, schlag ihn unten vor und ich priorisiere ihn für die nächsten Uploads.',
    suggestSongBtn: 'Song vorschlagen',
    switchLight: 'In den hellen Modus wechseln',
    switchDark: 'In den dunklen Modus wechseln',
    formatLabel: 'Format:',
    formatAll: 'Alle',
    formatViral: 'Viraler Part',
    formatFull: 'Komplettes Arrangement',
    formatFullCondensed: 'Komplett',
    suggestions: 'Vorschläge',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Ich spiele Klavier nach Gehör, seit ich 8 bin. Jedes Notenblatt, MIDI und Tutorial entsteht hier in Handarbeit.',
    navSheets: 'Noten',
    navSuggestions: 'Wunschliste',
    navSuggestionsShort: 'Wünsche',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'Meine Bibliothek',
    navLibraryShort: 'Bibliothek',
    muteAudio: 'Audio-Vorschau stummschalten',
    unmuteAudio: 'Audio-Vorschau aktivieren',
    trending: 'Trending',
    diffAll: 'Alle',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    sortBy: 'Sortierung:',
    sortLatest: 'Neueste',
    sortTrending: 'Trending',
    sortAZ: 'A–Z',
  },
  fr: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Partitions et arrangements de piano précis pour les bandes sonores pop et cinématographiques. Pas de devinettes, pas de recherche sans fin. ',
    subtitleHighlight: 'Prenez vos partitions et commencez à jouer.',
    badgeText: 'Nouvelles partitions chaque semaine',
    browseSheets: 'Parcourir les partitions',
    suggestSongShortcut: 'Suggérer un morceau',
    followUs: 'Suivez-nous',
    scrollToExplore: 'Défiler',
    popularArrangements: 'Arrangements tendance',
    popularDesc: 'Découvrez nos partitions de piano et arrangements les plus populaires',
    downloadSheets: 'Acheter',
    currentlyDisabled: 'Actuellement indisponible',
    getOnArrangeMe: 'Obtenir sur Sheet Music Direct',
    viewAll: 'Voir tous les arrangements',
    joinCommunity: 'Reignez la communauté',
    communityDesc: 'Suivez-nous pour des tutoriels, de nouvelles sorties et les coulisses',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    instagram: 'Instagram',
    pinterest: 'Pinterest',
    facebook: 'Facebook',
    threads: 'Threads',
    statsFollowers: 'Total des abonnés',
    statsSheets: 'Arrangements',
    statsCustomers: 'Clients',
    copyright: 'Tous droits réservés.',
    imprint: 'Mentions légales',
    supportLabel: 'Support',
    privacy: 'Politique de confidentialité',
    terms: 'Conditions d\'utilisation',
    refunds: 'Politique de remboursement',
    allArrangements: 'Tous les Arrangements',
    allArrangementsDesc: 'Explorez notre catalogue complet de partitions de piano haut de gamme et de packs d\'apprentissage.',
    searchPlaceholder: 'Rechercher des chansons ou des artistes...',
    difficulty: 'Difficulté :',
    missingSongTitle: 'Il te manque un morceau à jouer ?',
    missingSongDesc: "Qu'il s'agisse d'un arrangement de mes vidéos ou d'une toute nouvelle envie, propose-le ci-dessous et je le mettrai en priorité pour les prochains ajouts.",
    suggestSongBtn: 'Suggérer une chanson',
    switchLight: 'Passer en mode clair',
    switchDark: 'Passer en mode sombre',
    formatLabel: 'Format :',
    formatAll: 'Tous',
    formatViral: 'Partie virale',
    formatFull: 'Arrangement complet',
    formatFullCondensed: 'Arr. complet',
    suggestions: 'Suggestions',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Je joue du piano d’oreille depuis mes 8 ans. Chaque partition, MIDI et tutoriel est enregistré à la main.',
    navSheets: 'Partitions',
    navSuggestions: 'Suggestions',
    navSuggestionsShort: 'Suggestions',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'Ma Bibliothèque',
    navLibraryShort: 'Bibliothèque',
    muteAudio: 'Couper l\'aperçu audio',
    unmuteAudio: 'Activer l\'aperçu audio',
    trending: 'Tendance',
    diffAll: 'Tous',
    diffOriginal: 'Original',
    diffEasy: 'Facile',
    sortBy: 'Trier :',
    sortLatest: 'Récents',
    sortTrending: 'Tendances',
    sortAZ: 'A–Z',
  },
  es: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Partituras y arreglos de piano precisos para bandas sonoras de pop y cine. Sin adivinanzas, sin búsquedas interminables. ',
    subtitleHighlight: 'Consigue tus partituras y empieza a jugar.',
    badgeText: 'Nuevas partituras añadidas semanalmente',
    browseSheets: 'Explorar partituras',
    suggestSongShortcut: 'Sugerir una canción',
    followUs: 'Síguenos',
    scrollToExplore: 'Desplazarse',
    popularArrangements: 'Arreglos en tendencia',
    popularDesc: 'Descubre nuestros arreglos y partituras más populares',
    downloadSheets: 'Comprar',
    currentlyDisabled: 'Actuellement no disponible',
    getOnArrangeMe: 'Obtener en Sheet Music Direct',
    viewAll: 'Ver todos los arreglos',
    joinCommunity: 'Únete a la comunidad',
    communityDesc: 'Síguenos para tutoriales, nuevos lanzamientos y detrás de escena',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    instagram: 'Instagram',
    pinterest: 'Pinterest',
    facebook: 'Facebook',
    threads: 'Threads',
    statsFollowers: 'Seguidores totales',
    statsSheets: 'Arreglos de partituras',
    statsCustomers: 'Clientes',
    copyright: 'Todos los derechos reservados.',
    imprint: 'Aviso legal',
    supportLabel: 'Soporte',
    privacy: 'Política de privacidad',
    terms: 'Condiciones de servicio',
    refunds: 'Política de reembolso',
    allArrangements: 'Todos los Arreglos',
    allArrangementsDesc: 'Explora nuestro catálogo completo de partituras de piano premium y paquetes de aprendizaje.',
    searchPlaceholder: 'Buscar canciones o artistas...',
    difficulty: 'Dificultad:',
    missingSongTitle: '¿Te falta alguna canción que quieras tocar?',
    missingSongDesc: 'Tanto si es un arreglo de mis vídeos como si es un tema nuevo que te apetece aprender, propónlo abajo y le daré prioridad en los próximos lanzamientos.',
    suggestSongBtn: 'Sugerir canción',
    switchLight: 'Cambiar a modo claro',
    switchDark: 'Cambiar a modo oscuro',
    formatLabel: 'Formato:',
    formatAll: 'Todos',
    formatViral: 'Parte viral',
    formatFull: 'Arreglo completo',
    formatFullCondensed: 'Arr. compl.',
    suggestions: 'Sugerencias',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Toco el piano de oído desde los 8 años. Cada partitura, MIDI y tutorial está grabado a mano.',
    navSheets: 'Partituras',
    navSuggestions: 'Sugerencias',
    navSuggestionsShort: 'Ideas',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'Mi Biblioteca',
    navLibraryShort: 'Biblioteca',
    muteAudio: 'Silenciar vista previa de audio',
    unmuteAudio: 'Activar vista previa de audio',
    trending: 'Tendencia',
    diffAll: 'Todos',
    diffOriginal: 'Original',
    diffEasy: 'Fácil',
    sortBy: 'Ordenar:',
    sortLatest: 'Más recientes',
    sortTrending: 'Tendencias',
    sortAZ: 'A–Z',
  },
  it: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Spartiti e arrangiamenti per pianoforte precisi per colonne sonore pop e cinematografiche. Nessuna congettura, nessuna ricerca infinita. ',
    subtitleHighlight: 'Prendi i tuoi spartiti e inizia a suonare.',
    badgeText: 'Nuovi spartiti aggiunti ogni settimana',
    browseSheets: 'Sfoglia gli spartiti',
    suggestSongShortcut: 'Suggerisci un brano',
    followUs: 'Seguici',
    scrollToExplore: 'Scorri',
    popularArrangements: 'Arrangiamenti di tendenza',
    popularDesc: 'Scopri i nostri spartiti e arrangiamenti più popolari',
    downloadSheets: 'Acquista',
    currentlyDisabled: 'Attualmente non disponibile',
    getOnArrangeMe: 'Ottieni su Sheet Music Direct',
    viewAll: 'Visualizza tutti gli arrangiamenti',
    joinCommunity: 'Unisciti alla comunità',
    communityDesc: 'Seguici per tutorial, nuove uscite e dietro le quinte',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    instagram: 'Instagram',
    pinterest: 'Pinterest',
    facebook: 'Facebook',
    threads: 'Threads',
    statsFollowers: 'Follower totali',
    statsSheets: 'Arrangamenti spartiti',
    statsCustomers: 'Clienti',
    copyright: 'Tutti i diritti riservati.',
    imprint: 'Note legali',
    supportLabel: 'Supporto',
    privacy: 'Informativa sulla privacy',
    terms: 'Termini di servizio',
    refunds: 'Politica di rimborso',
    allArrangements: 'Tutti gli Arrangiamenti',
    allArrangementsDesc: 'Esplora il nostro catalogo completo di spartiti per pianoforte premium e pacchetti di abbandono.',
    searchPlaceholder: 'Cerca canzoni o artisti...',
    difficulty: 'Difficoltà:',
    missingSongTitle: 'Manca un brano che vorresti suonare?',
    missingSongDesc: 'Che sia un arrangiamento preso dai miei video o un pezzo nuovo che sogni di imparare, suggeriscilo qui sotto e gli darò priorità nei prossimi caricamenti.',
    suggestSongBtn: 'Suggerisci canzone',
    switchLight: 'Passa alla modalità chiara',
    switchDark: 'Passa alla modalità scura',
    formatLabel: 'Formato:',
    formatAll: 'Tutti',
    formatViral: 'Parte virale',
    formatFull: 'Arrangiamento completo',
    formatFullCondensed: 'Arr. compl.',
    suggestions: 'Suggerimenti',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Suono il pianoforte ad orecchio da quando avevo 8 anni. Ogni spartito, MIDI e tutorial è registrato a mano.',
    navSheets: 'Spartiti',
    navSuggestions: 'Suggerimenti',
    navSuggestionsShort: 'Idee',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'La mia libreria',
    navLibraryShort: 'Libreria',
    muteAudio: 'Disattiva l\'anteprima audio',
    unmuteAudio: 'Attiva l\'anteprima audio',
    trending: 'Popolare',
    diffAll: 'Tutti',
    diffOriginal: 'Originale',
    diffEasy: 'Facile',
    sortBy: 'Ordina:',
    sortLatest: 'Più recenti',
    sortTrending: 'Di tendenza',
    sortAZ: 'A–Z',
  },
};

// Smart Search Helpers
function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents/diacritics
    .replace(/[^a-z0-9\s]/g, ""); // remove punctuation
}

function getLevenshteinDistance(a: string, b: string): number {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function smartSearchMatch(title: string, artist: string, query: string): boolean {
  if (!query.trim()) return true;
  
  const normTitle = normalizeString(title);
  const normArtist = normalizeString(artist);
  const normQuery = normalizeString(query);
  
  const combined = normTitle + " " + normArtist;
  const collapsedCombined = combined.replace(/\s+/g, "");
  const collapsedQuery = normQuery.replace(/\s+/g, "");
  
  // 1. Spacing / substring check
  if (combined.includes(normQuery) || collapsedCombined.includes(collapsedQuery)) return true;
  
  // 2. Full collapsed Levenshtein check (handles spaces omitted + typo)
  const fullDistance = getLevenshteinDistance(collapsedQuery, collapsedCombined.substring(0, collapsedQuery.length));
  const maxFullDistance = collapsedQuery.length <= 6 ? 1 : 2;
  if (fullDistance <= maxFullDistance) return true;
  
  // 3. Token-by-token fuzzy matching with prefix comparison
  const queryTokens = normQuery.split(/\s+/).filter(Boolean);
  const songTokens = [...normTitle.split(/\s+/), ...normArtist.split(/\s+/)].filter(Boolean);
  
  return queryTokens.every(qToken => {
    if (normTitle.includes(qToken) || normArtist.includes(qToken)) return true;
    
    return songTokens.some(sToken => {
      const sPrefix = sToken.substring(0, qToken.length);
      const maxDistance = qToken.length <= 4 ? 1 : (qToken.length <= 8 ? 2 : 3);
      return getLevenshteinDistance(qToken, sPrefix) <= maxDistance;
    });
  });
}

type Language = keyof typeof translations;

export const normalizeLanguage = (raw: string | null | undefined): Language => {
  if (!raw) return 'en';
  const clean = raw.toLowerCase().split('-')[0].split('_')[0];
  return (['en', 'de', 'fr', 'es', 'it'].includes(clean) ? clean : 'en') as Language;
};

// Custom SVG Icons
function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function ThreadsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.468l-2.04.569c-1.104-3.96-3.806-5.937-8.277-6.072-3.097.08-5.403 1.076-6.86 2.964-1.337 1.729-2.032 4.21-2.067 7.376.033 3.167.73 5.648 2.067 7.377 1.458 1.888 3.765 2.883 6.861 2.965 2.583-.066 4.484-.67 5.81-1.843 1.48-1.307 2.22-3.246 2.205-5.77-.014-1.24-.264-2.304-.741-3.164-.475-.856-1.148-1.507-2.021-1.95-.874-.446-1.843-.67-2.906-.67-.752 0-1.434.091-2.046.273-.61.18-1.133.417-1.57.71-.438.295-.79.635-1.06 1.02-.27.385-.43.78-.48 1.188l-.072.54.007.038c.18 1.025.625 1.773 1.336 2.24.71.468 1.603.703 2.68.703 1.02 0 1.83-.18 2.43-.541.596-.36.99-.76 1.18-1.2l-1.96-.87c-.18.325-.45.574-.81.748-.36.174-.81.261-1.35.261-.61 0-1.1-.14-1.47-.42-.36-.28-.59-.69-.68-1.23v-.01c.08-.49.33-.93.75-1.33.42-.4 1.04-.6 1.86-.6.58 0 1.1.1 1.55.3.45.2.82.47 1.11.82.29.35.51.75.66 1.21.15.46.22.94.22 1.45 0 .67-.12 1.29-.35 1.86-.23.57-.57 1.07-1.01 1.49-.44.42-.98.75-1.61.98-.63.23-1.34.34-2.13.34-1.18 0-2.18-.24-3-.71-.82-.48-1.46-1.12-1.92-1.94-.46-.82-.69-1.75-.69-2.79 0-.88.15-1.71.46-2.5.31-.79.75-1.49 1.34-2.1.58-.61 1.29-1.1 2.11-1.46.82-.36 1.74-.54 2.75-.54 1.07 0 2.06.18 2.96.54.9.36 1.67.87 2.33 1.53.65.66 1.15 1.44 1.5 2.34.35.9.53 1.88.53 2.94v.03c.02 2.72-.73 4.86-2.25 6.42-1.52 1.56-3.71 2.38-6.56 2.47l-.02.05z" />
    </svg>
  );
}

function PinterestIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.492 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.413c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

const getPlatformIcon = (name: string) => {
  switch (name.toLowerCase()) {
    case 'tiktok': return TikTokIcon;
    case 'youtube': return Youtube;
    case 'instagram': return Instagram;
    case 'pinterest': return PinterestIcon;
    case 'facebook': return FacebookIcon;
    case 'threads': return ThreadsIcon;
    default: return Music;
  }
};

function LanguageDropdown({ language, setLanguage }: { language: Language; setLanguage: (lang: Language) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages: { code: Language; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'de', name: 'Deutsch' },
    { code: 'fr', name: 'Français' },
    { code: 'es', name: 'Español' },
    { code: 'it', name: 'Italiano' },
  ];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 sm:gap-2 px-1.5 py-1.5 sm:px-3 sm:py-2 rounded-lg bg-gray-100 border border-gray-300 text-gray-600 hover:text-gray-900 hover:border-gray-400 dark:bg-dark-700/50 dark:border-dark-500/50 dark:text-gray-300 dark:hover:text-white dark:hover:border-dark-400 transition-all duration-300"
      >
        <Globe className="w-4 h-4" />
        <span className="text-sm font-medium hidden sm:inline">{language.toUpperCase()}</span>
        <ChevronDown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} hidden sm:inline`} />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-40 rounded-lg bg-white border border-gray-200 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200 dark:bg-dark-800 dark:border-dark-600">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => {
                setLanguage(lang.code);
                setIsOpen(false);
              }}
              className={`w-full px-4 py-2.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors ${
                language === lang.code ? 'text-neon-cyan bg-gray-100 dark:bg-dark-700/50' : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const API_BASE = import.meta.env.VITE_API_URL || 
  (typeof window !== 'undefined' && (
    window.location.hostname === 'localhost' || 
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.startsWith('192.168.') ||
    window.location.hostname.startsWith('10.') ||
    window.location.hostname.startsWith('172.')
  )
    ? `http://${window.location.hostname}:8787`
    : 'https://api.meloscribe.dev');

const isLocalhost = typeof window !== 'undefined' && (
  window.location.hostname === 'localhost' || 
  window.location.hostname === '127.0.0.1'
);

function App() {
  const { i18n } = useTranslation();
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const scrollThumbRef = useRef<HTMLDivElement>(null);
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang') || params.get('locale');
      if (urlLang) {
        return normalizeLanguage(urlLang);
      }
    }
    const current = i18n.resolvedLanguage || i18n.language;
    if (current) {
      return normalizeLanguage(current);
    }
    if (typeof navigator !== 'undefined') {
      return normalizeLanguage(navigator.language);
    }
    return 'en';
  });
  const [liveCustomers, setLiveCustomers] = useState<string>(formattedTotalCustomers);
  const [liveFollowers, setLiveFollowers] = useState<string>(formattedTotalFollowers);
  const t = translations[language];

  // Audio Preview States & Refs
  const [isMuted, setIsMuted] = useState(() => {
    const saved = localStorage.getItem('isMuted');
    return saved !== null ? saved === 'true' : true;
  });
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const audioPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const currentPlayingAudioRef = useRef<{ id: string; audio: HTMLAudioElement } | null>(null);
  const debounceTimeoutRef = useRef<number | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const hoveredSongIdRef = useRef<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  const [allSongs, setAllSongs] = useState<Song[]>(songs);

  useEffect(() => {
    const fetchDynamicSongs = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/public/songs`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setAllSongs(data);
            setSelectedSong(prev => {
              if (!prev) return prev;
              return data.find((s: Song) => s.id === prev.id) || prev;
            });
          }
        }
      } catch (err) {
        console.warn("[App] Dynamic catalog loading bypassed (using fallback):", err);
      }
    };
    fetchDynamicSongs();
  }, []);

  // Pre-warm audio conservatively to avoid saturating browser network connections
  useEffect(() => {
    if (isMuted) return;
    const timer = window.setTimeout(() => {
      allSongs.slice(0, 3).forEach(song => {
        if (!audioPoolRef.current.has(song.id)) {
          const audio = new Audio();
          audio.src = resolveAudioUrl(song);
          audio.preload = 'none';
          audioPoolRef.current.set(song.id, audio);
        }
      });
    }, 3000);
    return () => clearTimeout(timer);
  }, [allSongs, isMuted]);

  const playMuteSound = (muted: boolean) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (muted) {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.15);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.exponentialRampToValueAtTime(550, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (e) {
      console.warn("Failed to play UI sound", e);
    }
  };

  // Get or instantiate the persistent Audio element for a song
  const getSongAudio = (song: Song): HTMLAudioElement => {
    let audio = audioPoolRef.current.get(song.id);
    if (!audio) {
      audio = new Audio();
      audio.src = resolveAudioUrl(song);
      audio.preload = 'auto';
      audioPoolRef.current.set(song.id, audio);
    }
    return audio;
  };

  // Stop currently playing audio preview smoothly without throwing away buffered bytes
  const stopAudio = (immediate = false) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
    const current = currentPlayingAudioRef.current;
    if (current) {
      const audio = current.audio;
      if (immediate) {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = 0;
        currentPlayingAudioRef.current = null;
        setPlayingSongId(null);
      } else {
        const start = performance.now();
        const startVol = audio.volume;
        fadeIntervalRef.current = window.setInterval(() => {
          const elapsed = performance.now() - start;
          const progress = Math.min(elapsed / 120, 1);
          audio.volume = startVol * (1 - progress);
          if (progress >= 1) {
            clearInterval(fadeIntervalRef.current!);
            fadeIntervalRef.current = null;
            audio.pause();
            audio.currentTime = 0;
            if (currentPlayingAudioRef.current?.id === current.id) {
              currentPlayingAudioRef.current = null;
            }
            setPlayingSongId(null);
          }
        }, 16);
      }
    } else {
      setPlayingSongId(null);
    }
  };

  // Play audio preview with 180ms smooth fade-in
  const playAudio = (song: Song) => {
    if (isMuted) return;
    if (hoveredSongIdRef.current !== song.id) return;

    // Stop previous audio immediately to avoid clashing
    if (currentPlayingAudioRef.current && currentPlayingAudioRef.current.id !== song.id) {
      const prev = currentPlayingAudioRef.current.audio;
      prev.pause();
      prev.currentTime = 0;
      prev.volume = 0;
      currentPlayingAudioRef.current = null;
    }

    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }

    const audio = getSongAudio(song);
    currentPlayingAudioRef.current = { id: song.id, audio };
    audio.volume = 0;

    const previewStart = song.previewStart ?? song.highlightStart ?? song.trailerStart ?? 0;
    if (previewStart > 0) {
      const applySeek = () => {
        if (audio.duration && previewStart < audio.duration) {
          try {
            audio.currentTime = previewStart;
          } catch (e) {}
        } else {
          try {
            audio.currentTime = 0;
          } catch (e) {}
        }
      };
      if (audio.readyState >= 1) {
        applySeek();
      } else {
        audio.addEventListener('loadedmetadata', applySeek, { once: true });
      }
    } else {
      try {
        audio.currentTime = 0;
      } catch (e) {}
    }

    const startFade = () => {
      // Guard: Don't fade in if user already hovered away
      if (hoveredSongIdRef.current !== song.id) {
        audio.pause();
        audio.currentTime = 0;
        return;
      }
      setPlayingSongId(song.id);
      const start = performance.now();
      const targetVolume = 0.40;
      fadeIntervalRef.current = window.setInterval(() => {
        const elapsed = performance.now() - start;
        const progress = Math.min(elapsed / 180, 1);
        audio.volume = progress * targetVolume;
        if (progress >= 1) {
          clearInterval(fadeIntervalRef.current!);
          fadeIntervalRef.current = null;
        }
      }, 16);
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(startFade)
        .catch((err) => {
          if (err.name !== 'AbortError') {
            console.warn('Audio preview autoplay failed:', err);
          }
        });
    }
  };

  // Card Mouse Hover handlers with fast 75ms debounce
  const handleCardMouseEnter = (song: Song) => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches || ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (isMobile) return;

    hoveredSongIdRef.current = song.id;

    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // If another song is actively playing, fade it out immediately
    if (currentPlayingAudioRef.current && currentPlayingAudioRef.current.id !== song.id) {
      stopAudio(true);
    }

    // Instantly pre-warm this song's audio element
    if (!isMuted) {
      getSongAudio(song);
    }

    debounceTimeoutRef.current = window.setTimeout(() => {
      playAudio(song);
    }, 75);
  };

  const handleCardMouseLeave = () => {
    hoveredSongIdRef.current = null;
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }
    stopAudio();
  };

  // Stop audio immediately when window loses focus or user scrolls while hovering
  useEffect(() => {
    const handleCancelAudio = () => {
      if (hoveredSongIdRef.current) {
        handleCardMouseLeave();
      }
    };
    window.addEventListener('blur', handleCancelAudio);
    window.addEventListener('scroll', handleCancelAudio, { passive: true });
    return () => {
      window.removeEventListener('blur', handleCancelAudio);
      window.removeEventListener('scroll', handleCancelAudio);
    };
  }, []);

  // Mute effect
  useEffect(() => {
    if (isMuted) {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      if (currentPlayingAudioRef.current) {
        currentPlayingAudioRef.current.audio.pause();
        currentPlayingAudioRef.current.audio.currentTime = 0;
        currentPlayingAudioRef.current.audio.volume = 0;
        currentPlayingAudioRef.current = null;
      }
      setPlayingSongId(null);
    }
  }, [isMuted]);



  // Wrapper function to change language in i18n and state
  const setLanguage = (lang: Language) => {
    const norm = normalizeLanguage(lang);
    i18n.changeLanguage(norm);
    setLanguageState(norm);
    try {
      localStorage.setItem('i18nextLng', norm);
    } catch (_) {}
  };

  // Sync language state with i18n resolved language
  useEffect(() => {
    const handleLangChange = (lng: string) => {
      const norm = normalizeLanguage(lng);
      setLanguageState(norm);
    };
    const current = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
    if (current !== language) {
      setLanguageState(current);
    }
    i18n.on('languageChanged', handleLangChange);
    return () => {
      i18n.off('languageChanged', handleLangChange);
    };
  }, [i18n, i18n.resolvedLanguage, i18n.language]);

  // Fetch live customers and followers from the backend on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/public/stats`);
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.customers === 'number') {
            setLiveCustomers(formatCustomersCount(data.customers));
          }
          if (data && typeof data.followers === 'number') {
            setLiveFollowers(formatFollowersCount(data.followers));
          }
        }
      } catch (err) {
        console.warn('Backend public stats unreachable, using fallback siteConfig stats.', err);
      }
    };
    fetchStats();

    // Audio preloading loop removed to prevent browser connection pool exhaustion (limit of 6 connections/domain).

    // Premium Ghost Scrollbar: direct DOM updates inside requestAnimationFrame to prevent re-rendering App
    let scrollTimeout: number;
    let rAF: number | null = null;
    const handleScrollProgress = () => {
      if (rAF) cancelAnimationFrame(rAF);
      rAF = requestAnimationFrame(() => {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (totalHeight > 0 && scrollThumbRef.current && scrollTrackRef.current) {
          const progress = Math.min(Math.max(window.scrollY / totalHeight, 0), 1);
          const color = `rgb(${Math.round(255 * progress)}, ${Math.round(245 - 200 * progress)}, ${Math.round(255 - 109 * progress)})`;
          scrollThumbRef.current.style.transform = `translateY(${(window.innerHeight - 69) * progress}px)`;
          scrollThumbRef.current.style.background = `linear-gradient(to bottom, rgba(0,0,0,0) 0%, ${color} 15%, ${color} 85%, rgba(0,0,0,0) 100%)`;
          scrollThumbRef.current.style.boxShadow = `0 0 5px ${color}`;
          scrollTrackRef.current.style.opacity = '0.65';
        }
      });
      clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        if (scrollTrackRef.current) {
          scrollTrackRef.current.style.opacity = '0';
        }
      }, 1000);
    };

    window.addEventListener('scroll', handleScrollProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollProgress);
      clearTimeout(scrollTimeout);
      if (rAF) cancelAnimationFrame(rAF);
    };
  }, [allSongs]);



  // Dark/Light Theme state (forced to dark mode for now)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Routing State
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Redirect /admin immediately to homepage
  useEffect(() => {
    if (window.location.pathname === '/admin') {
      window.location.replace('/');
    }
  }, []);

  // Ko-fi Modal State
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [isKofiModalOpen, setIsKofiModalOpen] = useState(false);
  const [modalInitialDifficulty, setModalInitialDifficulty] = useState<'Original' | 'Easy' | undefined>(undefined);

  // Support & Contextual Bug Modal State
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportPayload, setSupportPayload] = useState<SupportTriggerPayload>({});

  useEffect(() => {
    return onOpenSupportModal((payload) => {
      setSupportPayload(payload);
      setSupportModalOpen(true);
    });
  }, []);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  type SortOption = 'latest' | 'trending' | 'az';
  const [sortBy, setSortBy] = useState<SortOption>('trending');
  const [showFilters, setShowFilters] = useState(window.innerWidth >= 768);

  // Toast notifications state
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const filteredSongs = useMemo(() => {
    const list = allSongs.filter((song) => {
      if (song.hidden) return false;
      
      const matchesSearch = smartSearchMatch(song.title, song.artist, searchQuery);
        
      const matchesDifficulty = 
        difficultyFilter === 'All' || 
        (difficultyFilter === 'Original' && (song.difficulty === 'Original' || song.difficulty === 'Original / Easy' || song.hasOriginal)) ||
        (difficultyFilter === 'Easy' && (song.difficulty === 'Easy' || song.difficulty === 'Original / Easy' || song.hasEasy));
        
      return matchesSearch && matchesDifficulty;
    });

    if (sortBy === 'trending') {
      return [...list].sort((a, b) => {
        if (a.trending && !b.trending) return -1;
        if (!a.trending && b.trending) return 1;
        return 0;
      });
    } else if (sortBy === 'az') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    // Default: 'latest' (catalog array order)
    return list;
  }, [allSongs, searchQuery, difficultyFilter, sortBy]);



  const isGearPath = (p: string) => ['/studio', '/gear', '/setup'].includes(p.replace(/\/+$/, ''));
  const isSheetsPath = (p: string) => {
    const norm = p.replace(/\/+$/, '');
    return norm === '/sheets' || norm.startsWith('/sheets/');
  };

  // Sync state with back/forward history buttons
  useEffect(() => {
    const handlePopState = () => {
      const raw = window.location.pathname;
      setCurrentPath(raw.length > 1 ? raw.replace(/\/+$/, '') : raw);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auto-open product modal based on query parameter (?song=...) or path (/sheets/[song-slug])
  useEffect(() => {
    const normPath = currentPath.length > 1 ? currentPath.replace(/\/+$/, '') : currentPath;
    if ((normPath === '/sheets' || normPath.startsWith('/sheets/') || normPath === '/') && allSongs.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const pathSlug = normPath.startsWith('/sheets/')
        ? decodeURIComponent(normPath.slice('/sheets/'.length)).split('/')[0]
        : null;
      const rawSongSlug = params.get('song') || pathSlug;
      if (rawSongSlug) {
        let versionParam = params.get('version')?.toLowerCase() || null;
        
        let songSlug = rawSongSlug.toLowerCase();
        if (songSlug.endsWith('-easy')) {
          songSlug = songSlug.replace(/-easy$/, '');
          if (!versionParam) versionParam = 'easy';
        } else if (songSlug.endsWith('-original')) {
          songSlug = songSlug.replace(/-original$/, '');
          if (!versionParam) versionParam = 'original';
        }

        const matchedSongs = allSongs.filter((s: Song) => toSlug(s.title) === toSlug(songSlug) || toSlug(s.title) === toSlug(rawSongSlug));
        if (matchedSongs.length > 0) {
          let selected = matchedSongs[0];
          if (versionParam) {
            const versionMatch = matchedSongs.find((s: Song) => s.difficulty?.toLowerCase() === versionParam);
            if (versionMatch) {
              selected = versionMatch;
            }
            if (versionParam === 'easy') setModalInitialDifficulty('Easy');
            else if (versionParam === 'original') setModalInitialDifficulty('Original');
          }
          setSelectedSong(selected);
          setIsKofiModalOpen(true);
        }
      }
    }
  }, [currentPath, allSongs]);

  // Dynamically update document title, canonical URL, and meta description for browser & crawler navigation
  useEffect(() => {
    const normPath = currentPath.length > 1 ? currentPath.replace(/\/+$/, '') : currentPath;
    let nextTitle = 'meloscribe';
    let nextCanonical = 'https://meloscribesheets.com/';
    let nextDesc = 'Handcrafted piano arrangements, digital PDF sheet music, expressive live-recorded MIDI files, and Interactive Practice Studio tutorials.';

    if (selectedSong) {
      const slug = toSlug(selectedSong.title);
      nextTitle = `${selectedSong.title} - ${selectedSong.artist} | Piano Sheet Music (PDF & MIDI) | meloscribe`;
      nextCanonical = `https://meloscribesheets.com/sheets/${slug}`;
      nextDesc = `PDF Sheet Music, expressive live-recorded MIDI & practice tutorial for ${selectedSong.title} by ${selectedSong.artist} (${selectedSong.difficulty || 'Original'}).`;
    } else if (normPath === '/library') {
      nextTitle = 'My Library | meloscribe';
      nextCanonical = 'https://meloscribesheets.com/library';
    } else if (isGearPath(currentPath)) {
      nextTitle = 'My Piano & Audio Setup | meloscribe';
      nextCanonical = 'https://meloscribesheets.com/setup';
    } else if (isSheetsPath(currentPath)) {
      nextTitle = 'Sheet Music Catalog | Piano Sheets (PDF & MIDI) | meloscribe';
      nextCanonical = 'https://meloscribesheets.com/sheets';
    } else if (normPath === '/suggestions') {
      nextTitle = 'Song Suggestions | meloscribe';
      nextCanonical = 'https://meloscribesheets.com/suggestions';
    }

    document.title = nextTitle;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', nextCanonical);
    const ogUrlEl = document.querySelector('meta[property="og:url"]');
    if (ogUrlEl) ogUrlEl.setAttribute('content', nextCanonical);
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', nextDesc);
  }, [selectedSong, currentPath]);

  const navigate = (path: string) => {
    if (path === currentPath) return;
    setTransitioning(true);
    setTimeout(() => {
      window.history.pushState(null, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0 });
      setTimeout(() => {
        setTransitioning(false);
      }, 50);
    }, 200);
  };

  const handleDownloadClick = (song: Song, preferredDifficulty?: 'Original' | 'Easy') => {
    setModalInitialDifficulty(preferredDifficulty);
    setSelectedSong(song);
    setIsKofiModalOpen(true);
  };

  return (

    <div className="min-h-screen bg-neon-gradient overflow-x-hidden">
      {/* Ambient Glow Orbs */}
      <div className="glow-orb-container">
        <div className="glow-orb glow-orb-cyan w-96 h-96 -top-48 -left-48" />
        <div className="glow-orb glow-orb-pink w-96 h-96 top-1/3 -right-48" />
        <div className="glow-orb glow-orb-cyan w-72 h-72 bottom-20 left-1/4 opacity-20" />
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b header-blur bg-white/80 border-gray-200/50 dark:bg-dark-900/80 dark:border-dark-700/50">
        <div className="max-w-7xl mx-auto px-2 min-[390px]:px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-20 gap-1.5 sm:gap-4">
            {/* Logo and Single-Row Nav Links (Right next to logo on Mobile & Desktop) */}
            <div className="flex items-center gap-1.5 min-[390px]:gap-3 sm:gap-8 min-w-0 flex-1">
              <a 
                href="/" 
                onClick={(e) => { e.preventDefault(); navigate('/'); }}
                className="flex items-baseline gap-1 sm:gap-2 group shrink-0"
              >
                <MeloLogo className="w-[11px] h-[10.5px] sm:w-[14px] sm:h-[13.2px] logo-m-icon" fill="#00f5ff" />
                <span className="font-display text-[14.5px] min-[390px]:text-base sm:text-2xl font-bold tracking-tight">
                  <span className="text-gradient">{t.brand}</span>
                </span>
              </a>

              <nav className="flex items-center justify-evenly sm:justify-start gap-1 min-[390px]:gap-2.5 sm:gap-6 flex-1 min-w-0 pr-0.5 sm:pr-0">
                <a 
                  href="/sheets" 
                  onClick={(e) => { e.preventDefault(); navigate('/sheets'); }}
                  className={`text-[10.5px] min-[390px]:text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-300 ${
                    isSheetsPath(currentPath)
                      ? 'text-neon-cyan'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {t.navSheets}
                </a>
                <a 
                  href="/suggestions" 
                  onClick={(e) => { e.preventDefault(); navigate('/suggestions'); }}
                  className={`text-[10.5px] min-[390px]:text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-300 ${
                    currentPath === '/suggestions'
                      ? 'text-neon-cyan'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{t.navSuggestionsShort || t.navSuggestions}</span>
                  <span className="hidden sm:inline">{t.navSuggestions}</span>
                </a>
                <a 
                  href="/library" 
                  onClick={(e) => { e.preventDefault(); navigate('/library'); }}
                  className={`text-[10.5px] min-[390px]:text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-300 ${
                    currentPath.replace(/\/+$/, '') === '/library'
                      ? 'text-neon-cyan'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{t.navLibraryShort || t.navLibrary || 'Library'}</span>
                  <span className="hidden sm:inline">{t.navLibrary || 'My Library'}</span>
                </a>
                <a 
                  href="/setup" 
                  onClick={(e) => { e.preventDefault(); navigate('/setup'); }}
                  className={`text-[10.5px] min-[390px]:text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-300 ${
                    isGearPath(currentPath)
                      ? 'text-neon-cyan'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{t.navStudioShort || t.navStudio || 'Setup'}</span>
                  <span className="hidden sm:inline">{t.navStudio || 'Setup'}</span>
                </a>
              </nav>
            </div>

            {/* Right side - Audio Toggle + Language */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Audio Preview Mute Toggle - desktop PC only */}
              <button
                onClick={() => {
                  const newMuted = !isMuted;
                  setIsMuted(newMuted);
                  localStorage.setItem('isMuted', String(newMuted));
                  playMuteSound(newMuted);
                }}
                className={`hidden md:flex items-center justify-center p-1.5 sm:p-2 rounded-lg border transition-all duration-300 ${
                  !isMuted 
                    ? 'bg-neon-cyan/10 border-neon-cyan text-neon-cyan shadow-neon-cyan-subtle' 
                    : 'bg-gray-100 border-gray-300 text-gray-600 dark:bg-dark-700/50 dark:border-dark-500/50 dark:text-gray-300 hover:text-neon-cyan hover:border-neon-cyan'
                }`}
                title={isMuted ? t.unmuteAudio : t.muteAudio}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 animate-pulse" />}
              </button>

              {/* Theme Toggle Button commented out for now
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="flex items-center justify-center p-1.5 sm:p-2 rounded-lg bg-gray-100 border border-gray-300 text-gray-600 dark:bg-dark-700/50 dark:border-dark-500/50 dark:text-gray-300 hover:text-neon-cyan dark:hover:text-neon-cyan hover:border-neon-cyan dark:hover:border-neon-cyan transition-all duration-300"
                title={theme === 'dark' ? t.switchLight : t.switchDark}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              */}

              {/* Language Dropdown */}
              <LanguageDropdown language={language} setLanguage={setLanguage} />

            </div>
          </div>
        </div>
      </header>

      {/* Conditionally render page content */}
      <main 
        style={{ 
          transition: 'all 350ms cubic-bezier(0.32, 0.94, 0.6, 1)'
        }}
        className={`transform-gpu ${transitioning ? 'opacity-0 translate-y-6 scale-[0.98]' : 'opacity-100 translate-y-0 scale-100'}`}
      >
      {currentPath === '/' ? (
        <>
          {/* Hero */}
          <section className="relative min-h-screen flex items-center justify-center pt-28 sm:pt-20 pb-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 border border-gray-300 dark:bg-dark-700/50 dark:border-dark-500/50 mb-8 animate-float">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-neon-cyan"></span>
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-300">{t.badgeText}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-tight">
                <span className="text-gray-900 dark:text-white">{t.tagline}</span>
                <br />
                <span className="text-gradient neon-text-cyan">{t.taglineHighlight}</span>
              </h1>

              <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed px-4">
                {t.subtitle}
                <br className="hidden sm:block" />
                <span className="premium-gradient-text">{t.subtitleHighlight}</span>
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
                <a 
                  href="/sheets" 
                  onClick={(e) => { e.preventDefault(); navigate('/sheets'); }}
                  className="btn-neon-solid min-w-[200px] flex items-center justify-center gap-2 text-gray-900 dark:text-white"
                >
                  <span className="flex items-center gap-2"><Play className="w-5 h-5" />{t.browseSheets}</span>
                </a>
                <a 
                  href="/suggestions" 
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/suggestions');
                  }}
                  className="btn-neon min-w-[200px] flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5 text-neon-cyan" />
                  <span>{t.suggestSongShortcut}</span>
                </a>
              </div>
            </div>

            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-60">
              <span className="text-xs text-gray-500 dark:text-gray-500 uppercase tracking-widest">{t.scrollToExplore}</span>
              <div className="w-6 h-10 rounded-full border-2 border-gray-400 dark:border-gray-600 flex items-start justify-center p-1">
                <div className="w-1.5 h-3 bg-neon-cyan rounded-full animate-bounce" />
              </div>
            </div>
          </section>

          {/* Sheet Music Grid (only first row = 3 songs) */}
          <section id="sheets" className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-12 sm:mb-16">
                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
                  <span className="text-gray-900 dark:text-white">{t.popularArrangements}</span>
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-lg max-w-xl mx-auto">{t.popularDesc}</p>
              </div>

              {/* Dynamic Song Grid: 2 cards side-by-side on mobile, 3 cards on desktop */}
              {(() => {
                // Only genuinely trending songs are featured in this section
                const featuredSongs = allSongs.filter(song => !song.hidden && song.trending).slice(0, 3);
                return (
                  <div className={`grid gap-3 sm:gap-6 ${featuredSongs.length === 2 ? 'grid-cols-2 max-w-4xl mx-auto' : 'grid-cols-2 md:grid-cols-3'}`}>
                    {featuredSongs.map((song, idx) => {
                      const isPaymentsDisabled = globalPaymentsDisabled || song.paymentsDisabled;
                      const isArrangeMe = !isPaymentsDisabled && Boolean(song.arrangemeUrl || song.arrangemeEasyUrl) && (song.isArrangeMe ?? true);
                      return (
                        <div
                          key={song.id}
                          className={`sheet-card sheet-card-${song.theme || (song.difficulty === 'Original' ? 'warm' : 'cold')} flex flex-col ${featuredSongs.length >= 3 && idx === 2 ? 'hidden md:flex' : 'flex'}`}
                          onMouseEnter={() => handleCardMouseEnter(song)}
                          onMouseLeave={handleCardMouseLeave}
                        >
                      {/* Header visual - crawlable link + modal trigger */}
                      <a
                        href={`/sheets/${toSlug(song.title)}`}
                        aria-label={`${song.title} - ${song.artist}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          if (!isPaymentsDisabled) handleDownloadClick(song);
                        }}
                        className={`block relative w-full aspect-[4/3] overflow-hidden select-none ${isPaymentsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {song.coverImage ? (
                          <img 
                            src={song.coverImage} 
                            alt={song.title} 
                            className="w-full h-full object-cover object-[center_35%] transform hover:scale-105 transition-transform duration-500" 
                          />
                        ) : (
                          <div 
                            className="w-full h-full relative overflow-hidden bg-dark-950 dark:bg-dark-950" 
                            style={{
                              backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(0, 245, 255, 0.08) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255, 45, 146, 0.08) 0%, transparent 50%)'
                            }}
                          >
                            {/* Ambient dark grid mesh */}
                            <div className="absolute inset-0 opacity-5 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]" />
                          </div>
                        )}
                        
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                        
                        {/* Clean Cover Text Overlay — Centered vertically and enhanced */}
                        {song.coverImage && (song.coverImage.includes('_clean') || song.coverImage.includes('-clean')) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 sm:pt-0 px-2 sm:px-4 text-center select-none pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.45)_0%,transparent_75%)]">
                            <div className="min-h-[40px] sm:min-h-[60px] md:min-h-[70px] lg:min-h-[80px] flex items-center justify-center w-full mb-0.5 sm:mb-1">
                              <h3 className="text-white font-display font-bold text-sm sm:text-base md:text-xl lg:text-2xl leading-tight sm:leading-snug tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] max-w-[95%] break-words m-0">
                                {song.title}
                              </h3>
                            </div>
                            <p className="text-gray-200 text-[10.5px] sm:text-xs md:text-sm font-medium tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] max-w-[90%] truncate m-0">
                              {song.artist}
                            </p>
                          </div>
                        )}
                        
                        {/* Floating Difficulty Badge */}
                        <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 pointer-events-none">
                          <span className="px-1.5 py-0.5 sm:px-2 rounded-full text-[8px] sm:text-[10px] font-semibold tracking-normal sm:tracking-wide backdrop-blur-md border shadow-sm bg-dark-950/70 border-white/15 text-gray-200 dark:bg-dark-950/80 dark:border-white/20 dark:text-gray-200">
                            {getLocalizedDifficulty(song.difficulty, t)}
                          </span>
                        </div>
                        
                        {/* Floating Trending Badge on Featured Cards */}
                        {song.trending && (
                          <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 pointer-events-none">
                            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9.5px] font-semibold bg-rose-500/20 border border-rose-500/40 text-rose-300 backdrop-blur-md shadow-sm">
                              <Flame className="w-2.5 h-2.5 text-rose-400 fill-current" />
                              <span>{t.trending}</span>
                            </span>
                          </div>
                        )}

                        {/* Audio Visualizer Overlay */}
                        <div className={`audio-visualizer-overlay ${playingSongId === song.id ? 'active' : ''}`}>
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                        </div>
                      </a>
  
                      <div className="p-2 sm:p-3 bg-white/40 dark:bg-dark-900/40 border-t border-gray-100 dark:border-dark-700/50 flex flex-col mt-auto">
                        <button
                          onClick={() => !isPaymentsDisabled && handleDownloadClick(song)}
                          disabled={isPaymentsDisabled}
                          tabIndex={isPaymentsDisabled ? -1 : 0}
                          className={`kofi-download-btn w-full flex items-center justify-center gap-1.5 py-2 px-2 sm:py-2.5 sm:px-3 rounded-lg font-semibold transition-all duration-300 text-xs sm:text-sm ${
                            isPaymentsDisabled
                              ? 'bg-gray-100/30 dark:bg-dark-800/30 border-gray-200 dark:border-dark-700 text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-50 pointer-events-none'
                              : `bg-gray-100/60 dark:bg-dark-600/50 border ${isSongFree(song.price) ? 'border-transparent' : 'border-gray-300 dark:border-dark-500'} text-gray-800 dark:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-dark-500/30 cursor-pointer active:scale-[0.98]`
                          }`}
                        >
                          {isPaymentsDisabled ? (
                            <span className="truncate">{t.currentlyDisabled}</span>
                          ) : isArrangeMe ? (
                            <>
                              <span className="font-semibold">{song.price}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 h-4 text-cyan-600 dark:text-neon-cyan flex-shrink-0" />
                            </>
                          ) : isSongFree(song.price) ? (
                            <>
                              <span className="font-semibold">FREE</span>
                              <Download className="w-3.5 h-3.5 sm:w-4 h-4 text-cyan-600 dark:text-neon-cyan flex-shrink-0" />
                            </>
                          ) : (
                            <span className="font-semibold">{song.price}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

              <div className="text-center mt-12">
                <a
                  href="/sheets"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    navigate('/sheets');
                  }}
                  className="btn-neon px-8 py-3 inline-block cursor-pointer bg-transparent"
                >
                  {t.viewAll}
                </a>
              </div>
            </div>
          </section>

          {/* Social CTA */}
          <section id="socials" className="relative py-20 sm:py-28 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12 sm:mb-16">
                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
                  <span className="text-gray-900 dark:text-white">{t.joinCommunity}</span>
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-lg max-w-xl mx-auto">{t.communityDesc}</p>
              </div>

              {/* Social Grid - Dynamically mapping all 6 configured platforms */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {configPlatforms.map((platform) => {
                  const Icon = getPlatformIcon(platform.name);
                  return (
                    <a
                      key={platform.name}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`social-btn social-btn-${platform.name.toLowerCase()} w-full`}
                    >
                      <Icon className="w-6 h-6 flex-shrink-0" />
                      <div className="flex flex-col items-start">
                        <span className="font-medium">{platform.name}</span>
                        <span className="text-gray-400 text-xs">{platform.handle}</span>
                      </div>
                    </a>
                  );
                })}
              </div>

              {/* Stats Section with dynamic Total Followers calculation and threshold-based customer showcase */}
              <div className="mt-16 pt-16 border-t border-gray-200 dark:border-dark-600/50">
                <div className={`grid ${liveCustomers ? 'grid-cols-3 max-w-3xl' : 'grid-cols-2 max-w-xl'} gap-4 sm:gap-8 mx-auto`}>
                  <div className="text-center">
                    <div className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-gradient mb-2">
                      {liveFollowers}
                    </div>
                    <div className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">{t.statsFollowers}</div>
                  </div>
                  <div className="text-center">
                    <div className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-gradient mb-2">{formattedTotalSheets}</div>
                    <div className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">{t.statsSheets}</div>
                  </div>
                  {liveCustomers ? (
                    <div className="text-center animate-in fade-in duration-300">
                      <div className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-gradient mb-2">{liveCustomers}</div>
                      <div className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm">{t.statsCustomers}</div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </>
      ) : isSheetsPath(currentPath) ? (
        /* Render All Sheets Catalog Page */
        <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[75vh]">
          <div className="max-w-7xl mx-auto">
            {/* Title & Description */}
            <div className="text-center mb-12">
              <h1 className="font-display text-4xl sm:text-5xl font-bold mb-4 animate-in fade-in slide-in-from-top-3 duration-300">
                <span className="text-gradient neon-text-cyan">
                  {t.allArrangements}
                </span>
              </h1>
              <p className="text-gray-500 dark:text-gray-400 text-base sm:text-lg max-w-xl mx-auto">
                {t.allArrangementsDesc}
              </p>
            </div>

            {/* Search & Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-12 bg-white/70 border border-gray-200 dark:bg-dark-800/40 dark:border-dark-600/40 p-4 rounded-xl backdrop-blur-md">
              {/* Search Bar & Filter Toggle */}
              <div className="flex items-center gap-3 w-full sm:max-w-md">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder={t.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2.5 pl-10 rounded-lg bg-white border border-gray-300 text-gray-800 placeholder-gray-400 dark:bg-dark-800 dark:border-dark-600 dark:text-gray-100 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-neon-cyan/40 focus:border-neon-cyan dark:focus:border-neon-cyan transition-[border-color,box-shadow] duration-300"
                  />
                  <svg className="w-5 h-5 text-gray-400 dark:text-gray-500 absolute left-3 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                
                {/* Filter Toggle Button */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`p-2.5 rounded-lg border transition-all duration-300 cursor-pointer flex items-center justify-center flex-shrink-0 ${
                    showFilters 
                      ? 'bg-neon-cyan/20 border-neon-cyan/45 text-neon-cyan shadow-[0_0_12px_rgba(0,245,255,0.2)]'
                      : 'bg-neon-pink/10 border-neon-pink/25 text-neon-pink shadow-[0_0_10px_rgba(255,45,146,0.15)] hover:bg-neon-pink/20 hover:border-neon-pink/40'
                  }`}
                  title="Toggle search filters"
                  aria-label="Toggle search filters"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 8.293A1 1 0 013 7.586V4z" />
                  </svg>
                </button>
              </div>

              {/* Filters Container */}
              <div className={`${showFilters ? 'flex' : 'hidden'} flex-col sm:flex-row items-center gap-4 w-full sm:w-auto justify-end animate-in slide-in-from-top-2 duration-200`}>
                {/* Sort Filter */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  <span className="text-sm text-gray-500 dark:text-gray-400">{t.sortBy}</span>
                  <div className="flex bg-white dark:bg-dark-900/60 p-1 rounded-lg border border-gray-200 dark:border-dark-500/50">
                    {[
                      { id: 'latest', label: t.sortLatest },
                      { id: 'trending', label: t.sortTrending },
                      { id: 'az', label: t.sortAZ }
                    ].map(({ id, label }) => (
                      <button
                        key={id}
                        onClick={() => setSortBy(id as SortOption)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-all duration-300 cursor-pointer flex items-center gap-1 ${
                          sortBy === id
                            ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-transparent'
                        }`}
                      >
                        {id === 'trending' && <Flame className="w-2.5 h-2.5 text-rose-400 fill-current" />}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Filter */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                  <span className="text-sm text-gray-500 dark:text-gray-400">{t.difficulty}</span>
                  <div className="flex bg-white dark:bg-dark-900/60 p-1 rounded-lg border border-gray-200 dark:border-dark-500/50">
                    {[
                      { id: 'All', label: t.diffAll || 'All' },
                      { id: 'Original', label: t.diffOriginal || 'Original' },
                      { id: 'Easy', label: t.diffEasy || 'Easy' }
                    ].map(({ id, label }) => (
                      <button
                        key={id}
                        onClick={() => setDifficultyFilter(id)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-all duration-300 cursor-pointer ${
                          difficultyFilter === id
                            ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-transparent'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Song Cards Grid */}
            {filteredSongs.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                {filteredSongs.map((song) => {
                  const isPaymentsDisabled = globalPaymentsDisabled || song.paymentsDisabled;
                  const isArrangeMe = !isPaymentsDisabled && Boolean(song.arrangemeUrl || song.arrangemeEasyUrl) && (song.isArrangeMe ?? true);
                  return (
                    <div
                      key={song.id}
                      className={`sheet-card sheet-card-${song.theme || (song.difficulty === 'Original' ? 'warm' : 'cold')}`}
                      onMouseEnter={() => handleCardMouseEnter(song)}
                      onMouseLeave={handleCardMouseLeave}
                    >
                      {/* Header visual - crawlable link + modal trigger */}
                      <a
                        href={`/sheets/${toSlug(song.title)}`}
                        aria-label={`${song.title} - ${song.artist}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          if (!isPaymentsDisabled) handleDownloadClick(song);
                        }}
                        className={`block relative w-full aspect-[4/3] overflow-hidden select-none ${isPaymentsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {song.coverImage ? (
                          <img 
                            src={song.coverImage} 
                            alt={song.title} 
                            className="w-full h-full object-cover object-[center_35%] transform hover:scale-105 transition-transform duration-500" 
                          />
                        ) : (
                          <div 
                            className="w-full h-full relative overflow-hidden bg-dark-950 dark:bg-dark-950" 
                            style={{
                              backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(0, 245, 255, 0.08) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255, 45, 146, 0.08) 0%, transparent 50%)'
                            }}
                          >
                            <div className="absolute inset-0 opacity-5 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]" />
                          </div>
                        )}
                        
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                        
                        {/* Clean Cover Text Overlay — Centered vertically and enhanced */}
                        {song.coverImage && (song.coverImage.includes('_clean') || song.coverImage.includes('-clean')) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 sm:pt-0 px-2 sm:px-4 text-center select-none pointer-events-none bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.45)_0%,transparent_75%)]">
                            <div className="min-h-[40px] sm:min-h-[60px] md:min-h-[70px] lg:min-h-[80px] flex items-center justify-center w-full mb-0.5 sm:mb-1">
                              <h3 className="text-white font-display font-bold text-sm sm:text-base md:text-xl lg:text-2xl leading-tight sm:leading-snug tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] max-w-[95%] break-words m-0">
                                {song.title}
                              </h3>
                            </div>
                            <p className="text-gray-300 font-sans text-[10.5px] sm:text-xs md:text-sm tracking-wider sm:tracking-widest drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap truncate max-w-[92%]">
                              {song.artist}
                            </p>
                          </div>
                        )}
                        
                        {/* Floating Difficulty Badge */}
                        <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 pointer-events-none">
                          <span className="px-1.5 py-0.5 sm:px-2 rounded-full text-[8px] sm:text-[10px] font-semibold tracking-normal sm:tracking-wide backdrop-blur-md border shadow-sm bg-dark-950/70 border-white/15 text-gray-200 dark:bg-dark-950/80 dark:border-white/20 dark:text-gray-200">
                            {getLocalizedDifficulty(song.difficulty, t)}
                          </span>
                        </div>

                        {/* Floating Trending Badge */}
                        {song.trending && (
                          <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 pointer-events-none">
                            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9.5px] font-semibold bg-rose-500/20 border border-rose-500/40 text-rose-300 backdrop-blur-md shadow-sm">
                              <Flame className="w-2.5 h-2.5 text-rose-400 fill-current" />
                              <span>{t.trending}</span>
                            </span>
                          </div>
                        )}

                        {/* Audio Visualizer Overlay */}
                        <div className={`audio-visualizer-overlay ${playingSongId === song.id ? 'active' : ''}`}>
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                          <div className="visualizer-bar" />
                        </div>
                      </a>
  
                      <div className="p-2 sm:p-3 bg-white/40 dark:bg-dark-900/40 border-t border-gray-100 dark:border-dark-700/50 flex flex-col mt-auto">
                        <button
                          onClick={() => !isPaymentsDisabled && handleDownloadClick(song)}
                          disabled={isPaymentsDisabled}
                          tabIndex={isPaymentsDisabled ? -1 : 0}
                          className={`kofi-download-btn w-full flex items-center justify-center gap-1.5 py-2 px-2 sm:py-2.5 sm:px-3 rounded-lg font-semibold transition-all duration-300 text-xs sm:text-sm ${
                            isPaymentsDisabled
                              ? 'bg-gray-100/30 dark:bg-dark-800/30 border-gray-200 dark:border-dark-700 text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-50 pointer-events-none'
                              : `bg-gray-100/60 dark:bg-dark-600/50 border ${isSongFree(song.price) ? 'border-transparent' : 'border-gray-300 dark:border-dark-500'} text-gray-800 dark:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-dark-500/30 cursor-pointer active:scale-[0.98]`
                          }`}
                        >
                          {isPaymentsDisabled ? (
                            <span className="truncate">{t.currentlyDisabled}</span>
                          ) : isArrangeMe ? (
                            <>
                              <span className="font-semibold">{song.price}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 h-4 text-cyan-600 dark:text-neon-cyan flex-shrink-0" />
                            </>
                          ) : isSongFree(song.price) ? (
                            <>
                              <span className="font-semibold">FREE</span>
                              <Download className="w-3.5 h-3.5 sm:w-4 h-4 text-cyan-600 dark:text-neon-cyan flex-shrink-0" />
                            </>
                          ) : (
                            <span className="font-semibold">{song.price}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="max-w-2xl mx-auto mt-16 p-6 sm:p-8 rounded-2xl border border-gray-200/80 bg-white/40 dark:border-dark-600/30 dark:bg-dark-800/20 text-center backdrop-blur-md">
                <h3 className="text-lg sm:text-xl font-display font-semibold text-gray-900 dark:text-white mb-2">
                  {t.missingSongTitle}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 leading-relaxed max-w-lg mx-auto">
                  {t.missingSongDesc}
                </p>
                <button 
                  onClick={() => navigate('/suggestions')}
                  className="btn-neon px-6 py-2.5 inline-flex items-center gap-2 cursor-pointer bg-transparent text-sm"
                >
                  <Sparkles className="w-4 h-4 text-neon-cyan" />
                  <span>{t.suggestSongBtn}</span>
                </button>
              </div>
            </>
            ) : (
              <div className="max-w-2xl mx-auto py-12 p-6 sm:p-8 rounded-2xl border border-dark-600/30 bg-dark-800/20 text-center backdrop-blur-md animate-in fade-in duration-300">
                <h3 className="text-lg sm:text-xl font-display font-semibold text-gray-900 dark:text-white mb-2">
                  {t.missingSongTitle}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 leading-relaxed max-w-lg mx-auto">
                  {t.missingSongDesc}
                </p>
                <button 
                  onClick={() => navigate('/suggestions')}
                  className="btn-neon px-6 py-2.5 inline-flex items-center gap-2 cursor-pointer bg-transparent text-sm"
                >
                  <Sparkles className="w-4 h-4 text-neon-cyan" />
                  <span>{t.suggestSongBtn}</span>
                </button>
              </div>
            )}
          </div>
        </section>
      ) : currentPath.replace(/\/+$/, '') === '/library' ? (
        <Library onBack={() => navigate('/')} language={language} showToast={showToast} />
      ) : isGearPath(currentPath) ? (
        <Studio onBack={() => navigate('/')} language={language} />
      ) : currentPath.replace(/\/+$/, '') === '/imprint' ? (
        <Impressum onBack={() => navigate('/')} language={language} />
      ) : currentPath.replace(/\/+$/, '') === '/privacy' ? (
        <Datenschutz onBack={() => navigate('/')} language={language} />
      ) : currentPath.replace(/\/+$/, '') === '/terms' ? (
        <Terms onBack={() => navigate('/')} language={language} />
      ) : currentPath.replace(/\/+$/, '') === '/refunds' ? (
        <Refunds onBack={() => navigate('/')} language={language} />
      ) : currentPath.replace(/\/+$/, '') === '/suggestions' ? (
        <Suggestions 
          onBack={() => navigate('/')} 
          language={language} 
          showToast={showToast} 
          onSelectSong={(song) => handleDownloadClick(song)} 
        />
      ) : currentPath.replace(/\/+$/, '') === '/success' ? (
        <Success onBack={() => navigate('/')} language={language} showToast={showToast} />
      ) : currentPath.startsWith('/order/') ? (
        <OrderDetails onBack={() => navigate('/')} language={language} showToast={showToast} hash={currentPath.substring('/order/'.length).replace(/\/+$/, '')} />
      ) : null}
      </main>


      {/* Footer */}
      <footer className="relative border-t border-gray-200 dark:border-dark-600/50 bg-white/80 dark:bg-dark-900/50 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col gap-8">
            {/* Top row - Logo + Socials */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex flex-col items-center sm:items-start gap-1">
                <a 
                  href="/" 
                  onClick={(e) => { e.preventDefault(); navigate('/'); }}
                  className="flex items-baseline gap-2 group"
                >
                  <MeloLogo className="w-[13px] h-[12.2px] logo-m-icon" fill="#00f5ff" />
                  <span className="font-display text-xl font-bold text-gradient">{t.brand}</span>
                </a>
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  {t.taglineSubtitle}
                </span>
                <p className="text-xs text-gray-500 dark:text-gray-400/90 max-w-md text-center sm:text-left leading-relaxed mt-0.5">
                  {t.footerBio}
                </p>
              </div>
            </div>

            {/* Bottom row - Copyright + Legal */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-dark-700">
              <p className="text-gray-500 dark:text-gray-500 text-sm text-center sm:text-left">
                &copy; {new Date().getFullYear()} {t.brand}. {t.copyright}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6">
                <a 
                  href="/imprint" 
                  onClick={(e) => { e.preventDefault(); navigate('/imprint'); }}
                  className="link-underline text-gray-500 dark:text-gray-400 hover:text-neon-cyan transition-colors text-sm"
                >
                  {t.imprint}
                </a>
                <button
                  type="button"
                  onClick={() => openSupportModal({ category: 'support' })}
                  className="link-underline text-gray-500 dark:text-gray-400 hover:text-neon-cyan transition-colors text-sm cursor-pointer"
                >
                  {t.supportLabel}
                </button>
                <a 
                  href="/privacy" 
                  onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}
                  className="link-underline text-gray-500 dark:text-gray-400 hover:text-neon-cyan transition-colors text-sm"
                >
                  {t.privacy}
                </a>
                <a 
                  href="/terms" 
                  onClick={(e) => { e.preventDefault(); navigate('/terms'); }}
                  className="link-underline text-gray-500 dark:text-gray-400 hover:text-neon-cyan transition-colors text-sm"
                >
                  {t.terms}
                </a>
                <a 
                  href="/refunds" 
                  onClick={(e) => { e.preventDefault(); navigate('/refunds'); }}
                  className="link-underline text-gray-500 dark:text-gray-400 hover:text-neon-cyan transition-colors text-sm"
                >
                  {t.refunds}
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Stripe Payment Overlay Modal */}
      {selectedSong && (
        <PaddleModal 
          isOpen={isKofiModalOpen}
          onClose={() => {
            setIsKofiModalOpen(false);
            setSelectedSong(null);
            const url = new URL(window.location.href);
            url.searchParams.delete('song');
            url.searchParams.delete('version');
            const normPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
            if (normPath.startsWith('/sheets/')) {
              window.history.replaceState(null, '', '/sheets' + url.search);
              setCurrentPath('/sheets');
            } else {
              window.history.replaceState(null, '', url.pathname + url.search);
            }
          }}
          songId={selectedSong.id}
          stripePriceId={selectedSong.stripePriceId}
          songTitle={selectedSong.title}
          songArtist={selectedSong.artist}
          language={language}
          difficulty={selectedSong.difficulty}
          initialDifficulty={modalInitialDifficulty}
          hasEasy={selectedSong.hasEasy}
          easyStripePriceId={selectedSong.easyStripePriceId}
          easyPrice={selectedSong.easyPrice}
          easySongId={selectedSong.easyId}
          videoPreviewUrl={selectedSong.videoPreviewUrl}
          price={selectedSong.price}
          coverImage={selectedSong.coverImage}
          isArrangeMe={Boolean(selectedSong.arrangemeUrl || selectedSong.arrangemeEasyUrl) && (selectedSong.isArrangeMe ?? true)}
          paymentsDisabled={(globalPaymentsDisabled || Boolean(selectedSong.paymentsDisabled)) && !(Boolean(selectedSong.arrangemeUrl || selectedSong.arrangemeEasyUrl) && (selectedSong.isArrangeMe ?? true))}
          arrangemeUrl={selectedSong.arrangemeUrl}
          arrangemeEasyUrl={selectedSong.arrangemeEasyUrl}
          pdfPages={selectedSong.pdfPages}
          easyPdfPages={selectedSong.easyPdfPages}
        />
      )}

      {/* Support & Contextual Bug Modal */}
      <SupportModal
        isOpen={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        language={language}
        initialCategory={supportPayload.category}
        initialErrorContext={supportPayload.errorContext}
        initialEmail={supportPayload.email}
        initialPageUrl={supportPayload.pageUrl}
        initialMessage={supportPayload.message}
      />

      {/* Elegant Cyberpunk Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-2 duration-300 border border-neon-cyan/40 bg-white/80 dark:bg-dark-900/90 text-gray-800 dark:text-white px-5 py-3 rounded-xl shadow-neon-cyan-subtle flex items-center gap-3 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-neon-cyan animate-pulse" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Premium Ghost Scrollbar (Direct DOM ref, zero re-renders) */}
      <div 
        ref={scrollTrackRef}
        className="fixed right-1 top-3 bottom-3 w-[3px] z-[9999] pointer-events-none hidden md:block opacity-0 transition-opacity duration-300"
      >
        <div 
          ref={scrollThumbRef}
          className="w-full rounded-full"
          style={{
            height: '45px',
            transform: 'translateY(0px)',
            willChange: 'transform',
            background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgb(0, 245, 146) 15%, rgb(0, 245, 146) 85%, rgba(0,0,0,0) 100%)',
            boxShadow: '0 0 5px rgb(0, 245, 146)'
          }}
        />
      </div>
    </div>
  );
}

export default App;
