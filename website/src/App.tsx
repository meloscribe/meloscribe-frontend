import { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Music,
  Play,
  Youtube,
  Globe,
  ChevronDown,
  Instagram,
  Search,
  SlidersHorizontal,
  Check,
  Sparkles,
} from 'lucide-react';
import { songs, Song, globalPaymentsDisabled } from './data/songs';
import {
  socialPlatforms as configPlatforms,
  formattedTotalFollowers,
  formattedTotalSheets,
  formattedTotalCustomers,
  formatCustomersCount,
  formatFollowersCount,
} from './data/siteConfig';
import PaddleModal from './components/PaddleModal';
import SupportModal from './components/SupportModal';
import HeroShowcase from './components/HeroShowcase';
import SongCard from './components/SongCard';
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

const getLocalizedDifficulty = (diff: string | undefined, tObj: Record<string, string>): string => {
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
  const cleanTitle = song.title.replace(' (Easy Version)', '').replace(' (Easy)', '').trim();
  const h = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const isLocal =
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.startsWith('192.168.') ||
    h.startsWith('10.') ||
    h.startsWith('172.');
  const apiBaseUrl = isLocal ? `http://${h}:8787` : 'https://api.meloscribe.dev';
  return `${apiBaseUrl}/api/public/audio-stream?song_name=${encodeURIComponent(cleanTitle)}`;
};

const translations = {
  en: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Handcrafted piano arrangements for your favorite soundtracks, pop songs, and film scores. ',
    subtitleHighlight: 'Ready to play.',
    browseSheets: 'Browse Sheets',
    suggestSongShortcut: 'Suggest a Song',
    fact1: 'Arranged by ear',
    fact2: 'Printable PDF Sheets',
    fact3: 'Original & Easy Versions',
    popularArrangements: 'Featured Arrangements',
    popularDesc: 'Selected piano sheets, ready to download or practice right in the browser.',
    currentlyDisabled: 'Unavailable',
    freeLabel: 'FREE',
    arrangeMeLabel: 'Sheet Music Direct',
    minorRewriteDirection: 'Major → Minor',
    majorRewriteDirection: 'Minor → Major',
    viewAll: 'View All Arrangements',
    joinCommunity: 'Follow Me',
    communityDesc: 'New arrangements, tutorials, and occasional behind-the-scenes clips.',
    statsFollowers: 'Total Followers',
    statsSheets: 'Sheet Arrangements',
    statsCustomers: 'Pianists',
    copyright: 'All rights reserved.',
    imprint: 'Imprint',
    supportLabel: 'Support',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    refunds: 'Refund Policy',
    allArrangements: 'All Arrangements',
    allArrangementsDesc: 'Every sheet is arranged by ear and tested at the piano before release.',
    searchPlaceholder: 'Search songs or artists...',
    difficulty: 'Difficulty',
    missingSongTitle: 'Missing a song you want to play?',
    missingSongDesc:
      "Whether it's from one of my videos or a brand new piece, add it to the request list and I'll look into arranging it next.",
    suggestSongBtn: 'Suggest a Song',
    suggestions: 'Suggestions',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: 'Playing piano by ear since I was 8. Every sheet, MIDI, and tutorial here is recorded and crafted by hand.',
    navSheets: 'Sheets',
    navSuggestions: 'Suggestions',
    navSuggestionsShort: 'Requests',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'My Library',
    navLibraryShort: 'Library',
    trending: 'Trending',
    diffAll: 'All',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    sortLatest: 'Latest',
    sortTrending: 'Trending',
    sortAZ: 'A–Z',
    noResultsTitle: 'No matching arrangements',
  },
  de: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Handgemachte Klavierarrangements für deine Lieblings-Soundtracks, Pop-Songs und Filmmusik. ',
    subtitleHighlight: 'Bereit zum Spielen.',
    browseSheets: 'Noten durchsuchen',
    suggestSongShortcut: 'Song vorschlagen',
    fact1: 'Nach Gehör arrangiert',
    fact2: 'Druckbare PDF-Noten',
    fact3: 'Original- & Easy-Versionen',
    popularArrangements: 'Ausgewählte Arrangements',
    popularDesc: 'Ausgewählte Klaviernoten zum Herunterladen oder direkten Üben im Browser.',
    currentlyDisabled: 'Nicht verfügbar',
    freeLabel: 'GRATIS',
    arrangeMeLabel: 'Sheet Music Direct',
    minorRewriteDirection: 'Dur → Moll',
    majorRewriteDirection: 'Moll → Dur',
    viewAll: 'Alle Arrangements ansehen',
    joinCommunity: 'Folg mir',
    communityDesc: 'Neue Arrangements, Tutorials und gelegentliche Einblicke hinter die Kulissen.',
    statsFollowers: 'Follower insgesamt',
    statsSheets: 'Arrangements',
    statsCustomers: 'Pianisten',
    copyright: 'Alle Rechte vorbehalten.',
    imprint: 'Impressum',
    supportLabel: 'Support',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    refunds: 'Erstattungsrichtlinie',
    allArrangements: 'Alle Arrangements',
    allArrangementsDesc: 'Jedes Arrangement entsteht nach Gehör und wird vorher selbst am Klavier eingespielt.',
    searchPlaceholder: 'Nach Songs oder Künstlern suchen...',
    difficulty: 'Schwierigkeit',
    missingSongTitle: 'Fehlt dir ein bestimmter Song?',
    missingSongDesc:
      'Egal ob aus einem meiner Videos oder eine ganz neue Idee: Trag den Song in der Wunschliste ein, dann nehme ich ihn als Nächstes in Angriff.',
    suggestSongBtn: 'Song vorschlagen',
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
    trending: 'Trending',
    diffAll: 'Alle',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    sortLatest: 'Neueste',
    sortTrending: 'Trending',
    sortAZ: 'A–Z',
    noResultsTitle: 'Keine passenden Arrangements',
  },
  fr: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Arrangements de piano faits main pour tes bandes originales et morceaux préférés. ',
    subtitleHighlight: 'Prêts à jouer.',
    browseSheets: 'Parcourir les partitions',
    suggestSongShortcut: 'Suggérer un morceau',
    fact1: "Arrangé à l'oreille",
    fact2: 'Partitions PDF imprimables',
    fact3: 'Versions Original & Facile',
    popularArrangements: 'Arrangements à la une',
    popularDesc: 'Sélection de partitions prêtes à télécharger ou à travailler directement dans le navigateur.',
    currentlyDisabled: 'Indisponible',
    freeLabel: 'GRATUIT',
    arrangeMeLabel: 'Sheet Music Direct',
    minorRewriteDirection: 'Majeur → Mineur',
    majorRewriteDirection: 'Mineur → Majeur',
    viewAll: 'Voir tous les arrangements',
    joinCommunity: 'Suis-moi',
    communityDesc: 'Nouveaux arrangements, tutoriels et quelques aperçus en coulisses.',
    statsFollowers: 'Total des abonnés',
    statsSheets: 'Arrangements',
    statsCustomers: 'Pianistes',
    copyright: 'Tous droits réservés.',
    imprint: 'Mentions légales',
    supportLabel: 'Support',
    privacy: 'Politique de confidentialité',
    terms: "Conditions d'utilisation",
    refunds: 'Politique de remboursement',
    allArrangements: 'Tous les Arrangements',
    allArrangementsDesc: "Chaque partition est arrangée à l'oreille et testée au piano avant publication.",
    searchPlaceholder: 'Rechercher des chansons ou artistes...',
    difficulty: 'Difficulté',
    missingSongTitle: 'Il te manque un morceau à jouer ?',
    missingSongDesc:
      "Qu'il vienne de mes vidéos ou que ce soit une nouvelle idée, ajoute-le à la liste et je m'en occuperai en priorité.",
    suggestSongBtn: 'Suggérer un morceau',
    suggestions: 'Suggestions',
    taglineSubtitle: 'Arranged by ear. Played by you.',
    footerBio: "Je joue du piano d'oreille depuis mes 8 ans. Chaque partition, MIDI et tutoriel est enregistré à la main.",
    navSheets: 'Partitions',
    navSuggestions: 'Suggestions',
    navSuggestionsShort: 'Idées',
    navStudio: 'Setup',
    navStudioShort: 'Setup',
    navLibrary: 'Ma Bibliothèque',
    navLibraryShort: 'Bibliothèque',
    trending: 'Tendance',
    diffAll: 'Tous',
    diffOriginal: 'Original',
    diffEasy: 'Facile',
    sortLatest: 'Récents',
    sortTrending: 'Tendances',
    sortAZ: 'A–Z',
    noResultsTitle: 'Aucun arrangement trouvé',
  },
  es: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Arreglos de piano hechos a mano para tus bandas sonoras y canciones favoritas. ',
    subtitleHighlight: 'Listos para tocar.',
    browseSheets: 'Explorar partituras',
    suggestSongShortcut: 'Sugerir canción',
    fact1: 'Arreglado de oído',
    fact2: 'Partituras PDF imprimibles',
    fact3: 'Versiones Original y Fácil',
    popularArrangements: 'Arreglos destacados',
    popularDesc: 'Partituras seleccionadas listas para descargar o practicar en el navegador.',
    currentlyDisabled: 'No disponible',
    freeLabel: 'GRATIS',
    arrangeMeLabel: 'Sheet Music Direct',
    minorRewriteDirection: 'Mayor → Menor',
    majorRewriteDirection: 'Menor → Mayor',
    viewAll: 'Ver todos los arreglos',
    joinCommunity: 'Sígueme',
    communityDesc: 'Nuevos arreglos, tutoriales y algún vistazo entre bastidores.',
    statsFollowers: 'Seguidores totales',
    statsSheets: 'Arreglos',
    statsCustomers: 'Pianistas',
    copyright: 'Todos los derechos reservados.',
    imprint: 'Aviso legal',
    supportLabel: 'Soporte',
    privacy: 'Política de privacidad',
    terms: 'Condiciones de servicio',
    refunds: 'Política de reembolso',
    allArrangements: 'Todos los Arreglos',
    allArrangementsDesc: 'Cada partitura se arregla de oído y se prueba al piano antes de publicarse.',
    searchPlaceholder: 'Buscar canciones o artistas...',
    difficulty: 'Dificultad',
    missingSongTitle: '¿Te falta una canción que quieras tocar?',
    missingSongDesc: 'Tanto si sale en uno de mis vídeos como si es una idea nueva, añádelo a la lista y lo tendré en cuenta para los próximos arreglos.',
    suggestSongBtn: 'Sugerir canción',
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
    trending: 'Tendencia',
    diffAll: 'Todos',
    diffOriginal: 'Original',
    diffEasy: 'Fácil',
    sortLatest: 'Recientes',
    sortTrending: 'Tendencias',
    sortAZ: 'A–Z',
    noResultsTitle: 'No hay arreglos coincidentes',
  },
  it: {
    brand: 'meloscribe',
    tagline: 'Arranged by ear.',
    taglineHighlight: 'Played by you.',
    subtitle: 'Arrangiamenti per pianoforte fatti a mano per le tue colonne sonore e canzoni preferite. ',
    subtitleHighlight: 'Pronti da suonare.',
    browseSheets: 'Sfoglia gli spartiti',
    suggestSongShortcut: 'Suggerisci brano',
    fact1: 'Arrangiato ad orecchio',
    fact2: 'Spartiti PDF stampabili',
    fact3: 'Versioni Originale e Facile',
    popularArrangements: 'Arrangiamenti in evidenza',
    popularDesc: 'Spartiti selezionati pronti da scaricare o studiare direttamente nel browser.',
    currentlyDisabled: 'Non disponibile',
    freeLabel: 'GRATIS',
    arrangeMeLabel: 'Sheet Music Direct',
    minorRewriteDirection: 'Maggiore → Minore',
    majorRewriteDirection: 'Minore → Maggiore',
    viewAll: 'Visualizza tutti gli arrangiamenti',
    joinCommunity: 'Seguimi',
    communityDesc: 'Nuovi arrangiamenti, tutorial e qualche scorcio dietro le quinte.',
    statsFollowers: 'Follower totali',
    statsSheets: 'Arrangiamenti',
    statsCustomers: 'Pianisti',
    copyright: 'Tutti i diritti riservati.',
    imprint: 'Note legali',
    supportLabel: 'Supporto',
    privacy: 'Informativa sulla privacy',
    terms: 'Termini di servizio',
    refunds: 'Politica di rimborso',
    allArrangements: 'Tutti gli Arrangiamenti',
    allArrangementsDesc: 'Ogni spartito è arrangiato ad orecchio e provato al pianoforte prima del rilascio.',
    searchPlaceholder: 'Cerca canzoni o artisti...',
    difficulty: 'Difficoltà',
    missingSongTitle: 'Manca un brano che vorresti suonare?',
    missingSongDesc: 'Che sia tratto da un mio video o un brano nuovo, aggiungilo alla lista delle richieste e lo terrò in cima per i prossimi arrangiamenti.',
    suggestSongBtn: 'Suggerisci brano',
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
    trending: 'Tendenza',
    diffAll: 'Tutti',
    diffOriginal: 'Originale',
    diffEasy: 'Facile',
    sortLatest: 'Più recenti',
    sortTrending: 'Tendenza',
    sortAZ: 'A–Z',
    noResultsTitle: 'Nessun arrangiamento trovato',
  },
};

// Smart Search Helpers
function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '');
}

function getLevenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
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
  const combined = normTitle + ' ' + normArtist;
  const collapsedCombined = combined.replace(/\s+/g, '');
  const collapsedQuery = normQuery.replace(/\s+/g, '');

  if (combined.includes(normQuery) || collapsedCombined.includes(collapsedQuery)) return true;

  const fullDistance = getLevenshteinDistance(collapsedQuery, collapsedCombined.substring(0, collapsedQuery.length));
  const maxFullDistance = collapsedQuery.length <= 6 ? 1 : 2;
  if (fullDistance <= maxFullDistance) return true;

  const queryTokens = normQuery.split(/\s+/).filter(Boolean);
  const songTokens = [...normTitle.split(/\s+/), ...normArtist.split(/\s+/)].filter(Boolean);

  return queryTokens.every((qToken) => {
    if (normTitle.includes(qToken) || normArtist.includes(qToken)) return true;
    return songTokens.some((sToken) => {
      const sPrefix = sToken.substring(0, qToken.length);
      const maxDistance = qToken.length <= 4 ? 1 : qToken.length <= 8 ? 2 : 3;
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
    case 'tiktok':
      return TikTokIcon;
    case 'youtube':
      return Youtube;
    case 'instagram':
      return Instagram;
    case 'pinterest':
      return PinterestIcon;
    case 'facebook':
      return FacebookIcon;
    case 'threads':
      return ThreadsIcon;
    default:
      return Music;
  }
};

function LanguageDropdown({
  language,
  setLanguage,
}: {
  language: Language;
  setLanguage: (lang: Language) => void;
}) {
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
    function handleEsc(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Select language"
        className="flex h-8 items-center gap-1.5 rounded-btn border px-2 text-[12px] font-medium text-muted transition-colors duration-200 hover:border-hairline-hover hover:text-ivory sm:h-9 sm:px-2.5"
        style={{ borderColor: 'var(--ms-hairline)', background: '#16181B' }}
      >
        <Globe className="h-3.5 w-3.5 text-meta" strokeWidth={1.6} />
        <span className="hidden sm:inline">{language.toUpperCase()}</span>
        <ChevronDown
          className={`hidden h-3 w-3 text-meta transition-transform duration-200 sm:inline ${isOpen ? 'rotate-180' : ''}`}
          strokeWidth={1.8}
        />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-36 overflow-hidden rounded-btn border bg-surface py-1"
          style={{
            borderColor: 'var(--ms-hairline-hover)',
            boxShadow: '0 14px 32px rgba(0, 0, 0, 0.55)',
          }}
        >
          {languages.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setLanguage(lang.code);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[12.5px] transition-colors ${
                  active ? 'bg-sunken text-ivory' : 'text-muted hover:bg-surface-hover hover:text-ivory'
                }`}
              >
                <span>{lang.name}</span>
                {active && <Check className="h-3.5 w-3.5 text-gold" strokeWidth={2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.startsWith('192.168.') ||
    window.location.hostname.startsWith('10.') ||
    window.location.hostname.startsWith('172.'))
    ? `http://${window.location.hostname}:8787`
    : 'https://api.meloscribe.dev');

function App() {
  const { i18n } = useTranslation();
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang') || params.get('locale');
      if (urlLang) return normalizeLanguage(urlLang);
    }
    const current = i18n.resolvedLanguage || i18n.language;
    if (current) return normalizeLanguage(current);
    if (typeof navigator !== 'undefined') return normalizeLanguage(navigator.language);
    return 'en';
  });
  const [liveCustomers, setLiveCustomers] = useState<string>(formattedTotalCustomers);
  const [liveFollowers, setLiveFollowers] = useState<string>(formattedTotalFollowers);
  const t = translations[language];

  // Audio Preview States & Refs (explicit click/tap play button on desktop & mobile)
  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const audioPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const currentPlayingAudioRef = useRef<{ id: string; audio: HTMLAudioElement } | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const [transitioning, setTransitioning] = useState(false);

  const [allSongs, setAllSongs] = useState<Song[]>(songs);
  const [logoPulseKey, setLogoPulseKey] = useState(0);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    const fetchDynamicSongs = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/public/songs`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const localById = new Map(songs.map((s) => [String(s.id), s]));
            const merged = data.map((s: Song) => {
              const local = localById.get(String(s.id));
              if (!local) return s;
              return {
                ...s,
                sheetPreviewImage: s.sheetPreviewImage || local.sheetPreviewImage,
                pdfPages: s.pdfPages ?? local.pdfPages,
                easyPdfPages: s.easyPdfPages ?? local.easyPdfPages,
              };
            });
            setAllSongs(merged);
            setSelectedSong((prev) => {
              if (!prev) return prev;
              return merged.find((s: Song) => s.id === prev.id) || prev;
            });
          }
        }
      } catch {
        // Fallback silently to bundled songs.json
      }
    };
    fetchDynamicSongs();
  }, []);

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

  const stopAudio = (immediate = false) => {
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
          const progress = Math.min(elapsed / 140, 1);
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

  const playAudio = (song: Song) => {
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
        try {
          audio.currentTime = audio.duration && previewStart < audio.duration ? previewStart : 0;
        } catch {}
      };
      if (audio.readyState >= 1) applySeek();
      else audio.addEventListener('loadedmetadata', applySeek, { once: true });
    } else {
      try {
        audio.currentTime = 0;
      } catch {}
    }

    const startFade = () => {
      if (currentPlayingAudioRef.current?.id !== song.id) return;
      setPlayingSongId(song.id);
      const start = performance.now();
      const targetVolume = 0.4;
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

    audio.onended = () => {
      if (currentPlayingAudioRef.current?.id === song.id) {
        currentPlayingAudioRef.current = null;
      }
      setPlayingSongId((prev) => (prev === song.id ? null : prev));
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.then(startFade).catch(() => {});
    }
  };

  const handleToggleAudioPreview = (song: Song) => {
    if (playingSongId === song.id) {
      stopAudio(false);
    } else {
      playAudio(song);
    }
  };

  const setLanguage = (lang: Language) => {
    const norm = normalizeLanguage(lang);
    i18n.changeLanguage(norm);
    setLanguageState(norm);
    try {
      localStorage.setItem('i18nextLng', norm);
    } catch {}
  };

  useEffect(() => {
    const handleLangChange = (lng: string) => {
      setLanguageState(normalizeLanguage(lng));
    };
    const current = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
    if (current !== language) setLanguageState(current);
    i18n.on('languageChanged', handleLangChange);
    return () => {
      i18n.off('languageChanged', handleLangChange);
    };
  }, [i18n, i18n.resolvedLanguage, i18n.language]);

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
      } catch {
        // Use static siteConfig fallback
      }
    };
    fetchStats();
  }, []);

  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    if (window.location.pathname === '/admin') {
      window.location.replace('/');
    }
  }, []);

  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [isKofiModalOpen, setIsKofiModalOpen] = useState(false);
  const [modalInitialDifficulty, setModalInitialDifficulty] = useState<'Original' | 'Easy' | undefined>(undefined);

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportPayload, setSupportPayload] = useState<SupportTriggerPayload>({});

  useEffect(() => {
    return onOpenSupportModal((payload) => {
      setSupportPayload(payload);
      setSupportModalOpen(true);
    });
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  type SortOption = 'latest' | 'trending' | 'az';
  const [sortBy, setSortBy] = useState<SortOption>('trending');
  const [showFilters, setShowFilters] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => setToast(message);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const featuredSongs = useMemo(() => {
    const visible = allSongs.filter((s) => !s.hidden && !String(s.id).startsWith('demo-'));
    const trending = visible.filter((s) => s.trending);
    if (trending.length >= 3) return trending.slice(0, 3);
    const ids = new Set(trending.map((s) => s.id));
    const filler = visible.filter((s) => !ids.has(s.id));
    return [...trending, ...filler].slice(0, 3);
  }, [allSongs]);

  const filteredSongs = useMemo(() => {
    const list = allSongs.filter((song) => {
      if (song.hidden) return false;
      if (!import.meta.env.DEV && String(song.id).startsWith('demo-')) return false;
      const matchesSearch = smartSearchMatch(song.title, song.artist, searchQuery);
      const matchesDifficulty =
        difficultyFilter === 'All' ||
        (difficultyFilter === 'Original' &&
          (song.difficulty === 'Original' || song.difficulty === 'Original / Easy' || song.hasOriginal)) ||
        (difficultyFilter === 'Easy' &&
          (song.difficulty === 'Easy' || song.difficulty === 'Original / Easy' || song.hasEasy));
      return matchesSearch && matchesDifficulty;
    });

    if (sortBy === 'trending') {
      return [...list].sort((a, b) => {
        if (a.trending && !b.trending) return -1;
        if (!a.trending && b.trending) return 1;
        return 0;
      });
    }
    if (sortBy === 'az') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [allSongs, searchQuery, difficultyFilter, sortBy]);

  const isGearPath = (p: string) => ['/studio', '/gear', '/setup'].includes(p.replace(/\/+$/, ''));
  const isSheetsPath = (p: string) => {
    const norm = p.replace(/\/+$/, '');
    return norm === '/sheets' || norm.startsWith('/sheets/');
  };

  useEffect(() => {
    const handlePopState = () => {
      const raw = window.location.pathname;
      setCurrentPath(raw.length > 1 ? raw.replace(/\/+$/, '') : raw);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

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

        const matchedSongs = allSongs.filter(
          (s: Song) => toSlug(s.title) === toSlug(songSlug) || toSlug(s.title) === toSlug(rawSongSlug)
        );
        if (matchedSongs.length > 0) {
          let selected = matchedSongs[0];
          if (versionParam) {
            const versionMatch = matchedSongs.find((s: Song) => s.difficulty?.toLowerCase() === versionParam);
            if (versionMatch) selected = versionMatch;
            if (versionParam === 'easy') setModalInitialDifficulty('Easy');
            else if (versionParam === 'original') setModalInitialDifficulty('Original');
          }
          setSelectedSong(selected);
          setIsKofiModalOpen(true);
        }
      }
    }
  }, [currentPath, allSongs]);

  useEffect(() => {
    const normPath = currentPath.length > 1 ? currentPath.replace(/\/+$/, '') : currentPath;
    let nextTitle = 'meloscribe';
    let nextCanonical = 'https://meloscribesheets.com/';
    let nextDesc =
      'Handcrafted piano arrangements, digital PDF sheet music, expressive live-recorded MIDI files, and Interactive Practice Studio tutorials.';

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
      setTimeout(() => setTransitioning(false), 40);
    }, 150);
  };

  const handleDownloadClick = (song: Song, preferredDifficulty?: 'Original' | 'Easy') => {
    if (String(song.id).startsWith('demo-')) {
      showToast('Demo rewrite card preview (local only)');
      return;
    }
    stopAudio(true);
    setModalInitialDifficulty(preferredDifficulty);
    setSelectedSong(song);
    setIsKofiModalOpen(true);
  };

  const navItems: Array<{ href: string; active: boolean; label: string; shortLabel: string }> = [
    { href: '/sheets', active: isSheetsPath(currentPath), label: t.navSheets, shortLabel: t.navSheets },
    {
      href: '/suggestions',
      active: currentPath.replace(/\/+$/, '') === '/suggestions',
      label: t.navSuggestions,
      shortLabel: t.navSuggestionsShort,
    },
    {
      href: '/library',
      active: currentPath.replace(/\/+$/, '') === '/library',
      label: t.navLibrary,
      shortLabel: t.navLibraryShort,
    },
    { href: '/setup', active: isGearPath(currentPath), label: t.navStudio, shortLabel: t.navStudioShort },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-bg text-ivory">
      {/* Subtle static matte studio grain */}
      <div className="grain-overlay" aria-hidden="true" />

      {/* Sticky Matte Navbar */}
      <header
        className="sticky top-0 z-50 border-b"
        style={{
          borderColor: 'var(--ms-hairline)',
          background: 'rgba(18, 19, 21, 0.95)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-6 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-9">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="group flex shrink-0 items-baseline gap-1.5 rounded-[3px] focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/70"
            >
              <MeloLogo
                key={logoPulseKey}
                className={`logo-m-icon h-[11px] w-[11.5px] sm:h-[12.5px] sm:w-[13px] ${logoPulseKey > 0 ? 'ms-logo-shimmer' : ''}`}
                fill="#ECE7DC"
              />
              <span className="font-display text-[20px] font-medium tracking-[0.01em] text-ivory sm:text-[23px]">
                {t.brand}
              </span>
            </a>

            <nav className="flex min-w-0 flex-1 items-center justify-evenly gap-1 sm:flex-none sm:justify-start sm:gap-6">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href);
                  }}
                  className={`relative whitespace-nowrap rounded-[3px] py-1 text-[11px] font-medium tracking-[0.02em] transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/70 sm:text-[13px] ${
                    item.active ? 'text-ivory' : 'text-muted hover:text-ivory'
                  }`}
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {item.active && (
                    <span
                      className="absolute -bottom-[15px] left-0 h-[2px] w-full bg-steel sm:-bottom-[17px]"
                      aria-hidden="true"
                    />
                  )}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <LanguageDropdown language={language} setLanguage={setLanguage} />
          </div>
        </div>
      </header>

      <main
        className={`transition-all duration-200 ease-out ${
          transitioning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {currentPath === '/' ? (
          <>
            {/* Editorial Hero */}
            <section className="border-b" style={{ borderColor: 'var(--ms-hairline)' }}>
              <div className="mx-auto flex max-w-3xl flex-col items-center px-5 pb-10 pt-14 text-center sm:pb-12 sm:pt-20">
                <h1 className="ms-reveal font-display text-[46px] font-medium leading-[1.08] tracking-[-0.01em] text-ivory sm:text-[62px]">
                  {t.tagline}
                  <br />
                  {t.taglineHighlight}
                </h1>

                <p className="ms-reveal ms-reveal-d2 font-ui mt-5 max-w-xl text-balance text-[14.5px] leading-[1.65] text-muted sm:text-[15.5px]">
                  {t.subtitle}
                  <span className="text-ivory/90">{t.subtitleHighlight}</span>
                </p>

                <div className="ms-reveal ms-reveal-d3 mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
                  <a
                    href="/sheets"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/sheets');
                    }}
                    className="studio-btn-primary h-11 w-full px-6 text-[13px] tracking-[0.02em] sm:w-auto"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.8} />
                    {t.browseSheets}
                  </a>
                  <a
                    href="/suggestions"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/suggestions');
                    }}
                    className="studio-btn-gold h-11 w-full px-6 text-[13px] tracking-[0.02em] sm:w-auto"
                  >
                    {t.suggestSongShortcut}
                  </a>
                </div>
              </div>

              <HeroShowcase
                facts={[t.fact1, t.fact2, t.fact3]}
                onSoundLogoTrigger={() => setLogoPulseKey((k) => k + 1)}
              />
            </section>

            {/* Featured / Trending Arrangements */}
            <section id="sheets" className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-20">
              <div className="mb-8 flex flex-col gap-2 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-[34px] font-medium leading-tight text-ivory sm:text-[42px]">
                    {t.popularArrangements}
                  </h2>
                  <p className="mt-1.5 max-w-xl text-[13.5px] text-muted sm:text-[14px]">{t.popularDesc}</p>
                </div>
                <a
                  href="/sheets"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/sheets');
                  }}
                  className="studio-link self-start text-[12.5px] font-medium tracking-[0.03em] text-muted hover:text-ivory sm:self-auto"
                >
                  {t.viewAll} →
                </a>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {featuredSongs.map((song) => {
                  const isPaymentsDisabled = globalPaymentsDisabled || Boolean(song.paymentsDisabled);
                  const isArrangeMe =
                    !isPaymentsDisabled &&
                    Boolean(song.arrangemeUrl || song.arrangemeEasyUrl) &&
                    (song.isArrangeMe ?? true);
                  return (
                    <SongCard
                      key={song.id}
                      song={song}
                      href={`/sheets/${toSlug(song.title)}`}
                      difficultyLabel={getLocalizedDifficulty(song.difficulty, t)}
                      trendingLabel={t.trending}
                      unavailableLabel={t.currentlyDisabled}
                      freeLabel={t.freeLabel}
                      arrangeMeLabel={t.arrangeMeLabel}
                      minorRewriteLabel={t.minorRewriteDirection}
                      majorRewriteLabel={t.majorRewriteDirection}
                      isFree={isSongFree(song.price)}
                      isArrangeMe={isArrangeMe}
                      isPaymentsDisabled={isPaymentsDisabled}
                      isPlaying={playingSongId === song.id}
                      onOpen={(s) => handleDownloadClick(s)}
                      onToggleAudioPreview={handleToggleAudioPreview}
                    />
                  );
                })}
              </div>

              <div className="mt-10 text-center md:hidden">
                <a
                  href="/sheets"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    navigate('/sheets');
                  }}
                  className="studio-btn-ghost h-10 px-6 text-[13px]"
                >
                  {t.viewAll}
                </a>
              </div>
            </section>

            {/* Community & Quiet Studio Ledger */}
            <section
              id="socials"
              className="border-t"
              style={{ borderColor: 'var(--ms-hairline)', background: '#101113' }}
            >
              <div className="mx-auto max-w-5xl px-4 py-14 sm:px-8 sm:py-20">
                <div className="mb-10 text-center">
                  <h2 className="font-display text-[32px] font-medium text-ivory sm:text-[40px]">
                    {t.joinCommunity}
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-[13.5px] text-muted sm:text-[14px]">
                    {t.communityDesc}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3">
                  {configPlatforms.map((platform) => {
                    const Icon = getPlatformIcon(platform.name);
                    return (
                      <a
                        key={platform.name}
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-3 rounded-card border bg-surface px-4 py-3.5 transition-colors duration-200 hover:border-hairline-hover hover:bg-surface-hover sm:px-5"
                        style={{ borderColor: 'var(--ms-hairline)' }}
                      >
                        <Icon className="h-5 w-5 shrink-0 text-muted transition-colors duration-200 group-hover:text-gold" />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-ivory">{platform.name}</div>
                          <div className="truncate text-[11px] text-meta">{platform.handle}</div>
                        </div>
                      </a>
                    );
                  })}
                </div>

                <div
                  className="mt-12 border-t pt-10"
                  style={{ borderColor: 'var(--ms-hairline)' }}
                >
                  <div
                    className={`mx-auto grid gap-4 sm:gap-8 ${
                      liveCustomers ? 'max-w-3xl grid-cols-3' : 'max-w-xl grid-cols-2'
                    }`}
                  >
                    <div className="text-center">
                      <div className="font-display tnum text-[30px] font-medium leading-none text-ivory sm:text-[40px]">
                        {liveFollowers}
                      </div>
                      <div className="mt-2 text-[11px] uppercase tracking-[0.14em] text-meta sm:text-[11.5px]">
                        {t.statsFollowers}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="font-display tnum text-[30px] font-medium leading-none text-ivory sm:text-[40px]">
                        {formattedTotalSheets}
                      </div>
                      <div className="mt-2 text-[11px] uppercase tracking-[0.14em] text-meta sm:text-[11.5px]">
                        {t.statsSheets}
                      </div>
                    </div>
                    {liveCustomers ? (
                      <div className="text-center">
                        <div className="font-display tnum text-[30px] font-medium leading-none text-gold sm:text-[40px]">
                          {liveCustomers}
                        </div>
                        <div className="mt-2 text-[11px] uppercase tracking-[0.14em] text-meta sm:text-[11.5px]">
                          {t.statsCustomers}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : isSheetsPath(currentPath) ? (
          /* All Arrangements Catalog */
          <section className="mx-auto min-h-[75vh] max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
            <div className="mb-8 sm:mb-10">
              <h1 className="font-display text-[38px] font-medium leading-tight text-ivory sm:text-[46px]">
                {t.allArrangements}
              </h1>
              <p className="mt-2 max-w-2xl text-[14px] text-muted">{t.allArrangementsDesc}</p>
            </div>

            {/* Clean Matte Filter Row */}
            <div
              className="mb-8 flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between"
              style={{ borderColor: 'var(--ms-hairline)' }}
            >
              <div className="flex items-center gap-2.5">
                <div className="relative w-full sm:w-72">
                  <Search
                    size={14}
                    strokeWidth={1.6}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-meta"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="studio-input h-10 w-full pl-9 pr-3 text-[13px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  aria-pressed={showFilters}
                  title="Toggle search filters"
                  aria-label="Toggle search filters"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-btn border transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/70 lg:hidden"
                  style={{
                    borderColor: showFilters ? 'rgba(78, 110, 142, 0.5)' : 'var(--ms-hairline)',
                    background: showFilters ? 'rgba(78, 110, 142, 0.14)' : 'var(--ms-sunken)',
                    color: showFilters ? '#ECE7DD' : '#7A7670',
                  }}
                >
                  <SlidersHorizontal size={14} strokeWidth={1.6} />
                </button>
              </div>

              <div className={`${showFilters ? 'flex' : 'hidden lg:flex'} flex-col gap-3 sm:flex-row sm:items-center sm:gap-7`}>
                  <div className="flex items-center gap-4">
                    {(
                      [
                        { id: 'latest', label: t.sortLatest },
                        { id: 'trending', label: t.sortTrending },
                        { id: 'az', label: t.sortAZ },
                      ] as const
                    ).map(({ id, label }) => {
                      const active = sortBy === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setSortBy(id)}
                          className={`relative pb-1 text-[12px] font-medium tracking-[0.04em] transition-colors duration-200 ${
                            active ? 'text-ivory' : 'text-muted hover:text-ivory'
                          }`}
                        >
                          {label}
                          {active && (
                            <span
                              className="absolute bottom-0 left-0 h-[1.5px] w-full bg-steel"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden h-4 w-px sm:block" style={{ background: 'var(--ms-hairline)' }} aria-hidden="true" />

                  <div className="flex items-center gap-4">
                    {(
                      [
                        { id: 'All', label: t.diffAll },
                        { id: 'Original', label: t.diffOriginal },
                        { id: 'Easy', label: t.diffEasy },
                      ] as const
                    ).map(({ id, label }) => {
                      const active = difficultyFilter === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setDifficultyFilter(id)}
                          className={`relative pb-1 text-[12px] font-medium tracking-[0.04em] transition-colors duration-200 ${
                            active ? 'text-ivory' : 'text-muted hover:text-ivory'
                          }`}
                        >
                          {label}
                          {active && (
                            <span
                              className="absolute bottom-0 left-0 h-[1.5px] w-full bg-gold"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
            </div>

            {filteredSongs.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {filteredSongs.map((song) => {
                  const isPaymentsDisabled = globalPaymentsDisabled || Boolean(song.paymentsDisabled);
                  const isArrangeMe =
                    !isPaymentsDisabled &&
                    Boolean(song.arrangemeUrl || song.arrangemeEasyUrl) &&
                    (song.isArrangeMe ?? true);
                  return (
                    <SongCard
                      key={song.id}
                      song={song}
                      href={`/sheets/${toSlug(song.title)}`}
                      difficultyLabel={getLocalizedDifficulty(song.difficulty, t)}
                      trendingLabel={t.trending}
                      unavailableLabel={t.currentlyDisabled}
                      freeLabel={t.freeLabel}
                      arrangeMeLabel={t.arrangeMeLabel}
                      minorRewriteLabel={t.minorRewriteDirection}
                      majorRewriteLabel={t.majorRewriteDirection}
                      isFree={isSongFree(song.price)}
                      isArrangeMe={isArrangeMe}
                      isPaymentsDisabled={isPaymentsDisabled}
                      isPlaying={playingSongId === song.id}
                      onOpen={(s) => handleDownloadClick(s)}
                      onToggleAudioPreview={handleToggleAudioPreview}
                    />
                  );
                })}
              </div>
            ) : (
              <div
                className="mx-auto max-w-lg rounded-card border bg-surface px-6 py-10 text-center"
                style={{ borderColor: 'var(--ms-hairline)' }}
              >
                <p className="font-display text-[26px] text-ivory">{t.noResultsTitle}</p>
              </div>
            )}

            {/* Quiet Suggestion Callout */}
            <div
              className="mx-auto mt-14 max-w-2xl rounded-card border bg-surface px-6 py-8 text-center sm:px-10"
              style={{ borderColor: 'var(--ms-hairline)' }}
            >
              <h3 className="font-display text-[26px] font-medium text-ivory sm:text-[30px]">
                {t.missingSongTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-[13.5px] leading-relaxed text-muted">
                {t.missingSongDesc}
              </p>
              <button
                type="button"
                onClick={() => navigate('/suggestions')}
                className="studio-btn-gold mt-6 h-10 px-6 text-[13px]"
              >
                {t.suggestSongBtn}
              </button>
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
          <OrderDetails
            onBack={() => navigate('/')}
            language={language}
            showToast={showToast}
            hash={currentPath.substring('/order/'.length).replace(/\/+$/, '')}
          />
        ) : null}
      </main>

      {/* Minimal Matte Footer */}
      <footer
        className="border-t bg-[#101113]"
        style={{ borderColor: 'var(--ms-hairline)' }}
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-12">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-1.5 sm:items-start">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="group flex items-baseline gap-1.5"
              >
                <MeloLogo className="logo-m-icon h-[11px] w-[11.5px]" fill="#ECE7DC" />
                <span className="font-display text-[21px] font-medium text-ivory">{t.brand}</span>
              </a>
              <p className="max-w-md text-center text-[12.5px] leading-relaxed text-muted sm:text-left">
                {t.footerBio}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] tracking-[0.02em] text-muted sm:justify-end">
              <a
                href="/imprint"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/imprint');
                }}
                className="studio-link hover:text-ivory"
              >
                {t.imprint}
              </a>
              <button
                type="button"
                onClick={() => openSupportModal({ category: 'support' })}
                className="studio-link cursor-pointer hover:text-ivory"
              >
                {t.supportLabel}
              </button>
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/privacy');
                }}
                className="studio-link hover:text-ivory"
              >
                {t.privacy}
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/terms');
                }}
                className="studio-link hover:text-ivory"
              >
                {t.terms}
              </a>
              <a
                href="/refunds"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/refunds');
                }}
                className="studio-link hover:text-ivory"
              >
                {t.refunds}
              </a>
            </div>
          </div>

          <div
            className="mt-8 flex flex-col items-center justify-between gap-2 border-t pt-6 text-[11.5px] text-meta sm:flex-row"
            style={{ borderColor: 'var(--ms-hairline)' }}
          >
            <p>
              &copy; {new Date().getFullYear()} {t.brand}. {t.copyright}
            </p>
            <a
              href="mailto:info@meloscribe.dev"
              className="transition-colors duration-200 hover:text-ivory"
            >
              info@meloscribe.dev
            </a>
          </div>
        </div>
      </footer>

      {/* Checkout / Song Detail Modal */}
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
          sheetPreviewImage={selectedSong.sheetPreviewImage}
          isArrangeMe={
            Boolean(selectedSong.arrangemeUrl || selectedSong.arrangemeEasyUrl) &&
            (selectedSong.isArrangeMe ?? true)
          }
          paymentsDisabled={
            (globalPaymentsDisabled || Boolean(selectedSong.paymentsDisabled)) &&
            !(
              Boolean(selectedSong.arrangemeUrl || selectedSong.arrangemeEasyUrl) &&
              (selectedSong.isArrangeMe ?? true)
            )
          }
          arrangemeUrl={selectedSong.arrangemeUrl}
          arrangemeEasyUrl={selectedSong.arrangemeEasyUrl}
          pdfPages={selectedSong.pdfPages}
          easyPdfPages={selectedSong.easyPdfPages}
        />
      )}

      {/* Support & Bug Modal */}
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

      {/* Calm Matte Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-btn border bg-surface px-4 py-3 text-[13px] font-medium text-ivory"
          style={{
            borderColor: 'rgba(196, 164, 109, 0.42)',
            boxShadow: '0 12px 28px rgba(0, 0, 0, 0.55)',
          }}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" strokeWidth={1.8} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
