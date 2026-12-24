import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ChevronUp, Music, Sparkles, Check, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchSuggestions, insertSuggestion, incrementVote, decrementVote, Suggestion } from '../lib/supabaseClient';
import songsData from '../data/songs.json';

interface SuggestionsProps {
  onBack: () => void;
  language: string;
  showToast: (message: string) => void;
  onSelectSong?: (song: any) => void;
}

export interface CompletedItem {
  id: string;
  title: string;
  artist: string;
  song?: any;
}

const CURATED_COMPLETED_TITLES = [
  'In This Shirt',
];

// Normalize strings for fuzzy matching
function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents/diacritics
    .replace(/[^a-z0-9\s]/g, "") // remove punctuation, apostrophes, special chars
    .replace(/\s+/g, " ") // collapse consecutive whitespace
    .trim(); // remove trailing/leading whitespace
}

// Compute Levenshtein distance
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

// Compute similarity score
function getSimilarityScore(a: string, b: string): number {
  const normA = normalizeString(a);
  const normB = normalizeString(b);
  if (!normA && !normB) return 1.0;
  if (!normA || !normB) return 0.0;
  if (normA === normB) return 1.0;

  const distance = getLevenshteinDistance(normA, normB);
  const maxLength = Math.max(normA.length, normB.length);
  return (maxLength - distance) / maxLength;
}

// Strip parentheses / brackets / braces to get core song title
export function stripParentheses(str: string): string {
  return str
    .replace(/[\(\[\{][^\)\]\}]*[\)\]\}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Extract content inside parentheses / brackets
export function extractParenthesesContent(str: string): string[] {
  const matches = str.matchAll(/[\(\[\{]([^\)\]\}]*)[\)\]\}]/g);
  const results: string[] = [];
  for (const m of matches) {
    if (m[1] && m[1].trim()) {
      results.push(m[1].trim());
    }
  }
  return results;
}

// Check if an artist string is a placeholder, unknown, brand name, or duplicate of title
export function isPlaceholderOrUnknownArtist(artist?: string, title?: string): boolean {
  if (!artist || !artist.trim()) return true;
  const normArtist = normalizeString(artist);
  if (!normArtist || normArtist.length <= 2) return true;

  // Brand names (e.g. users attributing piano channel to meloscribe)
  if (normArtist.includes('meloscribe') || normArtist.includes('melo scribe')) return true;

  // Common unknown / placeholder phrases
  const unknownTokens = [
    'unknown', 'unbekannt', 'idk', 'dont know', 'dont care', 'no idea',
    'keine ahnung', 'weiss nicht', 'weiß nicht', 'none', 'all', 'alle',
    'someone', 'anyone', 'nobody', 'various', 'various artists', 'various artist',
    'piano', 'pianist', 'klavier', 'tiktok', 'youtube', 'ost', 'soundtrack',
    'composer', 'author', 'interpret', 'kuenstler', 'künstler', 'na', 'n a'
  ];
  if (unknownTokens.some(tok => normArtist === tok || normArtist.startsWith(tok + ' ') || normArtist.endsWith(' ' + tok))) {
    return true;
  }

  // If title is provided, check if artist is effectively the title duplicated
  // e.g. Title: "Aria math", Artist: "Aria math"
  if (title) {
    const normTitle = normalizeString(title);
    const normBaseTitle = normalizeString(stripParentheses(title));
    if (normArtist === normTitle || (normBaseTitle && normArtist === normBaseTitle)) {
      return true;
    }
    if (normTitle && (normTitle.startsWith(normArtist) || normArtist.startsWith(normTitle))) {
      return true;
    }
    if (normBaseTitle && (normBaseTitle.startsWith(normArtist) || normArtist.startsWith(normBaseTitle))) {
      return true;
    }
  }

  return false;
}

// Check if two artists match with typo, substring, parenthetical, and placeholder tolerance
export function areArtistsMatching(
  artistA?: string,
  artistB?: string,
  titleA?: string,
  titleB?: string
): boolean {
  if (!artistA || !artistB) return true;

  // If either artist is unknown / placeholder / meloscribe / duplicate of title, don't penalize
  if (isPlaceholderOrUnknownArtist(artistA, titleA) || isPlaceholderOrUnknownArtist(artistB, titleB)) {
    return true;
  }

  const normA = normalizeString(artistA);
  const normB = normalizeString(artistB);
  if (!normA || !normB) return true;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) return true;

  // Also check if title contained artist in parentheses e.g. "Song (Artist)"
  if (titleA) {
    const extrasA = extractParenthesesContent(titleA);
    for (const extra of extrasA) {
      const normExtra = normalizeString(extra);
      if (normExtra === normB || normExtra.includes(normB) || normExtra.includes(normExtra)) return true;
    }
  }
  if (titleB) {
    const extrasB = extractParenthesesContent(titleB);
    for (const extra of extrasB) {
      const normExtra = normalizeString(extra);
      if (normExtra === normA || normExtra.includes(normA) || normExtra.includes(normExtra)) return true;
    }
  }

  const maxLen = Math.max(normA.length, normB.length);
  const dist = getLevenshteinDistance(normA, normB);
  const sim = (maxLen - dist) / maxLen;
  return maxLen <= 5 ? dist <= 1 : (dist <= 2 || sim >= 0.75);
}

// Check if two song titles match with token-level stemming, typo, stopword, and parenthesis tolerance
export function areTitlesMatching(titleA: string, titleB: string, artistMatches = false): boolean {
  const normA = normalizeString(titleA);
  const normB = normalizeString(titleB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  // Check stripped parentheses / base titles (e.g. "Every Snowflake is Different (just like you)" vs "Every Snowflake is Different")
  const baseA = normalizeString(stripParentheses(titleA));
  const baseB = normalizeString(stripParentheses(titleB));
  if (baseA && baseB) {
    if (baseA === baseB) return true;
    if (baseA === normB || normA === baseB) return true;

    // Fuzzy check on base titles
    const baseMaxLen = Math.max(baseA.length, baseB.length);
    const baseDist = getLevenshteinDistance(baseA, baseB);
    const baseSim = (baseMaxLen - baseDist) / baseMaxLen;
    if (baseMaxLen <= 5 ? baseDist <= 1 : (baseDist <= 2 || baseSim >= 0.82)) return true;
  }

  const maxLen = Math.max(normA.length, normB.length);
  const dist = getLevenshteinDistance(normA, normB);
  const sim = (maxLen - dist) / maxLen;
  if (maxLen <= 5 ? dist <= 1 : (dist <= 2 || sim >= 0.82)) return true;

  // Word token matching on base title if parentheses existed, else full title
  const targetA = (baseA && baseA.length >= 3) ? baseA : normA;
  const targetB = (baseB && baseB.length >= 3) ? baseB : normB;

  const stopWords = new Set(['the', 'a', 'an', 'and', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'part', 'pt']);
  const wordsA = targetA.split(' ').filter(w => w.length > 0 && !stopWords.has(w));
  const wordsB = targetB.split(' ').filter(w => w.length > 0 && !stopWords.has(w));

  // If one title has 1 word and the other has multiple, reject unless character distance was <= 2
  if ((wordsA.length === 1 && wordsB.length > 1) || (wordsB.length === 1 && wordsA.length > 1)) {
    return false;
  }

  if (wordsA.length >= 2 && wordsB.length >= 2 && Math.abs(wordsA.length - wordsB.length) <= (artistMatches ? 1 : 0)) {
    const usedB = new Set<number>();
    let matchedCount = 0;

    for (const wA of wordsA) {
      for (let i = 0; i < wordsB.length; i++) {
        if (usedB.has(i)) continue;
        const wB = wordsB[i];
        const exact = wA === wB;
        const stemMatch = (wA.startsWith(wB) || wB.startsWith(wA)) && Math.min(wA.length, wB.length) >= 4;
        const minL = Math.min(wA.length, wB.length);
        const wordDist = getLevenshteinDistance(wA, wB);
        const typoMatch = (minL <= 4 && wordDist <= 1) || (minL > 4 && wordDist <= 2);

        if (exact || stemMatch || typoMatch) {
          usedB.add(i);
          matchedCount++;
          break;
        }
      }
    }

    const maxWords = Math.max(wordsA.length, wordsB.length);
    const minWords = Math.min(wordsA.length, wordsB.length);
    // For 2-word titles, both non-stop words must match (e.g. sweet & rain matches sweetest & rain)
    if (minWords === 2) {
      return matchedCount === 2;
    }
    // For 3+ words: if artist matches, allow 1 missing word, otherwise require minWords
    return artistMatches ? matchedCount >= maxWords - 1 : matchedCount >= minWords;
  }

  return false;
}

// Fuzzy matching against published catalog songs
export function findMatchingCatalogSong(inputTitle: string, inputArtist?: string): any | null {
  const isFullRequest = /\b(full|ganzer|ganze)\b/i.test(inputTitle);
  const isEasyRequest = /\b(easy|einfach|leichte)\b/i.test(inputTitle);
  const isReworkRequest = /\b(rework|re-work|v2)\b/i.test(inputTitle);

  for (const song of (songsData as any[])) {
    if (song.hidden || song.id === 'global_settings') continue;

    const artistMatches = areArtistsMatching(inputArtist, song.artist, inputTitle, song.title);
    const titleMatches = areTitlesMatching(inputTitle, song.title, artistMatches);

    if (titleMatches && artistMatches) {
      if (isReworkRequest) continue;
      if (isFullRequest && song.format !== 'full_arrangement') continue;
      if (isEasyRequest && !song.hasEasy) continue;
      return song;
    }
  }
  return null;
}

export default function Suggestions({ onBack, language, showToast, onSelectSong }: SuggestionsProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [openSuggestions, setOpenSuggestions] = useState<Suggestion[]>([]);
  const [completedList, setCompletedList] = useState<CompletedItem[]>([]);
  const [matchedSongBanner, setMatchedSongBanner] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});

  // Strip scrolling states & refs
  const stripRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const isMouseDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  // Input states
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');

  // Translations
  const translations = {
    en: {
      title: 'Community Requests',
      subtitle: 'Vote for your favorite tracks or suggest new ones. Arrangements are created based on community demand.',
      suggestHeading: "Don't see your song? Suggest it here...",
      inputTitle: 'Song Title *',
      inputArtist: 'Artist / Band *',
      btnSubmit: 'Submit Suggestion',
      leaderboard: 'Leaderboard',
      noSuggestions: 'No suggestions yet. Be the first to make a request!',
      backBtn: 'Back',
      voteRemoved: 'Removed vote for "{song}".',
      voteAdded: 'Added vote for "{song}"!',
      fillFields: 'Please fill in all required fields!',
      alreadyVoted: 'Match found! You have already voted for "{title}".',
      similarVoted: 'Close match found! Added your vote to the existing request: {title}.',
      suggestSuccess: 'Successfully suggested: "{song}"',
      suggestError: 'Error saving your request.',
      placeholderTitle: 'e.g. In The End',
      placeholderArtist: 'e.g. Linkin Park',
      requestsLabel: 'requests',
      loading: 'Loading suggestions...',
      alreadyPublished: 'This song is already available on meloscribe!',
      alreadyPublishedMsg: 'Great news! "{title}" is already available on meloscribe.',
      viewSheetMusic: 'View Sheet Music',
      completedStripTitle: 'You Voted, I Arranged',
      requestsTab: 'Requests',
      completedTab: 'Completed',
      availableInCatalog: 'Available in Catalog',
      noCompleted: 'No completed arrangements yet.',
    },
    de: {
      title: 'Community-Wunschliste',
      subtitle: 'Stimme für deine Lieblingssongs ab oder schlag neue vor. Die gefragtesten Wünsche nehme ich als Nächstes dran.',
      suggestHeading: 'Dein Song ist noch nicht dabei? Schlag ihn vor',
      inputTitle: 'Songtitel *',
      inputArtist: 'Künstler / Interpret *',
      btnSubmit: 'Vorschlag senden',
      leaderboard: 'Rangliste',
      noSuggestions: 'Noch keine Wünsche da. Mach gern den Anfang!',
      backBtn: 'Zurück',
      voteRemoved: 'Stimme für „{song}“ entfernt.',
      voteAdded: 'Stimme für „{song}“ hinzugefügt!',
      fillFields: 'Bitte fülle alle Pflichtfelder aus!',
      alreadyVoted: 'Du hast für „{title}“ bereits abgestimmt.',
      similarVoted: 'Gibt es schon als Wunsch: Deine Stimme wurde bei „{title}“ ergänzt.',
      suggestSuccess: 'Vorgeschlagen: „{song}“',
      suggestError: 'Fehler beim Speichern deiner Anfrage.',
      placeholderTitle: 'z. B. In The End',
      placeholderArtist: 'z. B. Linkin Park',
      requestsLabel: 'Anfragen',
      loading: 'Wünsche werden geladen...',
      alreadyPublished: 'Dieser Song ist bereits auf meloscribe verfügbar!',
      alreadyPublishedMsg: 'Gute Nachricht: „{title}“ ist bereits auf meloscribe verfügbar.',
      viewSheetMusic: 'Noten ansehen',
      completedStripTitle: 'Von euch gewünscht, von mir arrangiert',
      requestsTab: 'Offene Wünsche',
      completedTab: 'Bereits arrangiert',
      availableInCatalog: 'Im Noten-Katalog',
      noCompleted: 'Noch keine arrangierten Wünsche.',
    },
    fr: {
      title: 'Demandes de la Communauté',
      subtitle: 'Votez pour vos chansons préférées ou suggérez-en de nouvelles. Les arrangements sont créés selon la demande.',
      suggestHeading: 'Vous ne voyez pas votre chanson ? Suggérez-la...',
      inputTitle: 'Titre de la chanson *',
      inputArtist: 'Artiste / Groupe *',
      btnSubmit: 'Envoyer la demande',
      leaderboard: 'Classement',
      noSuggestions: 'Aucune demande pour le moment. Soyez le premier !',
      backBtn: 'Retour',
      voteRemoved: 'Vote pour "{song}" supprimé.',
      voteAdded: 'Vote pour "{song}" ajouté !',
      fillFields: 'Veuillez remplir tous les champs obligatoires !',
      alreadyVoted: 'Match trouvé ! Vous avez déjà voté pour "{title}".',
      similarVoted: 'Match proche trouvé ! Votre vote a été ajouté à la demande existante : {title}.',
      suggestSuccess: 'Suggéré avec succès : "{song}"',
      suggestError: 'Erreur lors de l\'enregistrement de votre demande.',
      placeholderTitle: 'par ex. In The End',
      placeholderArtist: 'par ex. Linkin Park',
      requestsLabel: 'demandes',
      loading: 'Chargement des demandes...',
      alreadyPublished: 'Cette chanson est déjà disponible sur meloscribe !',
      alreadyPublishedMsg: 'Bonne nouvelle ! "{title}" est déjà disponible sur meloscribe.',
      viewSheetMusic: 'Voir la partition',
      completedStripTitle: 'Vous avez voté, j\'ai arrangé',
      requestsTab: 'Demandes',
      completedTab: 'Terminées',
      availableInCatalog: 'Dans le catalogue',
      noCompleted: 'Aucune demande terminée pour le moment.',
    },
    es: {
      title: 'Lista de Peticiones',
      subtitle: 'Vota por tus canciones favoritas o sugiere otras nuevas. Las canciones más votadas se arreglarán primero.',
      suggestHeading: '¿No ves tu canción? Sugiérela aquí...',
      inputTitle: 'Título de la canción *',
      inputArtist: 'Artista / Grupo *',
      btnSubmit: 'Enviar sugerencia',
      leaderboard: 'Clasificación',
      noSuggestions: 'Aún no hay sugerencias. ¡Sé el primero!',
      backBtn: 'Atrás',
      voteRemoved: 'Voto para "{song}" eliminado.',
      voteAdded: '¡Voto para "{song}" añadido!',
      fillFields: 'Por favor, completa todos los campos obligatorios.',
      alreadyVoted: '¡Petición encontrada! Ya has votado por "{title}".',
      similarVoted: '¡Petición similar encontrada! Tu voto ha sido añadido a la petición existente: {title}.',
      suggestSuccess: 'Sugerido con éxito: "{song}"',
      suggestError: 'Error al guardar tu petición.',
      placeholderTitle: 'p. ej. In The End',
      placeholderArtist: 'p. ej. Linkin Park',
      requestsLabel: 'peticiones',
      loading: 'Cargando peticiones...',
      alreadyPublished: '¡Esta canción ya está disponible en meloscribe!',
      alreadyPublishedMsg: '¡Buenas noticias! "{title}" ya está disponible en meloscribe.',
      viewSheetMusic: 'Ver partitura',
      completedStripTitle: 'Lo elegisteis, yo lo arreglé',
      requestsTab: 'Peticiones',
      completedTab: 'Completadas',
      availableInCatalog: 'En el catálogo',
      noCompleted: 'Aún no hay peticiones completadas.',
    },
    it: {
      title: 'Richieste della Community',
      subtitle: 'Vota le tue canzoni preferite o suggeriscine di nuove. Le canzoni più votate saranno arrangiate per prime.',
      suggestHeading: 'Non vedi la tua canzone? Suggeriscila qui...',
      inputTitle: 'Titolo della canzone *',
      inputArtist: 'Artista / Gruppo *',
      btnSubmit: 'Invia suggerimento',
      leaderboard: 'Classifica',
      noSuggestions: 'Nessun suggerimento ancora. Sii il primo!',
      backBtn: 'Indietro',
      voteRemoved: 'Voto per "{song}" rimosso.',
      voteAdded: 'Voto per "{song}" aggiunto!',
      fillFields: 'Compila tutti i campi obbligatori.',
      alreadyVoted: 'Richiesta duplicata rilevata! "{title}" è già nell\'elenco.',
      similarVoted: 'Esiste già una richiesta simile: Aggiunto il tuo voto alla richiesta esistente: {title}.',
      suggestSuccess: 'Suggerito con successo: "{song}"',
      suggestError: 'Errore durante il salvataggio della richiesta.',
      placeholderTitle: 'es. In The End',
      placeholderArtist: 'es. Linkin Park',
      requestsLabel: 'richieste',
      loading: 'Caricamento dei suggerimenti...',
      alreadyPublished: 'Questa canzone è già disponibile su meloscribe!',
      alreadyPublishedMsg: 'Ottima notizia! "{title}" è già disponibile su meloscribe.',
      viewSheetMusic: 'Vedi spartito',
      completedStripTitle: 'Avete votato, l\'ho arrangiato',
      requestsTab: 'Richieste',
      completedTab: 'Completate',
      availableInCatalog: 'Nel catalogo',
      noCompleted: 'Nessuna richiesta completata ancora.',
    }
  };

  const activeLang = ['de', 'en', 'fr', 'es', 'it'].includes(language) ? language : 'en';
  const t = translations[activeLang as keyof typeof translations];

  const loadData = async () => {
    setLoading(true);
    const data = await fetchSuggestions();
    
    const openList: Suggestion[] = [];
    const completedItems: CompletedItem[] = [];
    const seenTitles = new Set<string>();

    // 1. Process DB suggestions (auto-completing any that match published catalog songs)
    data.forEach(sug => {
      const catalogMatch = findMatchingCatalogSong(sug.title, sug.artist);
      const isCompleted = sug.status === 'completed' || !!catalogMatch;

      if (isCompleted) {
        const titleToUse = catalogMatch ? catalogMatch.title : sug.title;
        const normKey = normalizeString(titleToUse);
        if (!seenTitles.has(normKey)) {
          seenTitles.add(normKey);
          completedItems.push({
            id: sug.id,
            title: titleToUse,
            artist: catalogMatch ? catalogMatch.artist : sug.artist,
            song: catalogMatch,
          });
        }
      } else {
        openList.push(sug);
      }
    });

    // 2. Ensure rich social proof by adding curated catalog community arrangements
    for (const curTitle of CURATED_COMPLETED_TITLES) {
      const normKey = normalizeString(curTitle);
      if (!seenTitles.has(normKey)) {
        const catalogSong = (songsData as any[]).find(s => !s.hidden && normalizeString(s.title) === normKey);
        if (catalogSong) {
          seenTitles.add(normKey);
          completedItems.push({
            id: catalogSong.id,
            title: catalogSong.title,
            artist: catalogSong.artist,
            song: catalogSong,
          });
        }
      }
    }

    setOpenSuggestions(openList);
    setSuggestions(openList);
    setCompletedList(completedItems);
    setLoading(false);
  };

  useEffect(() => {
    loadData();

    // Load voted keys from localStorage
    const keys: Record<string, boolean> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('meloscribe_voted_')) {
        const id = key.replace('meloscribe_voted_', '');
        keys[id] = true;
      }
    }
    setVotedIds(keys);
  }, []);

  const updateScrollButtons = () => {
    const el = stripRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScroll - 2);
  };

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;

    updateScrollButtons();
    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons, { passive: true });

    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey || Math.abs(e.deltaY) < 1) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;

      const isScrollingRight = e.deltaY > 0;
      const hasRoomRight = el.scrollLeft < maxScroll - 2;
      const hasRoomLeft = el.scrollLeft > 2;

      if ((isScrollingRight && hasRoomRight) || (!isScrollingRight && hasRoomLeft)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
        updateScrollButtons();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
      el.removeEventListener('wheel', onWheel);
    };
  }, [completedList]);

  const scrollStrip = (direction: 'left' | 'right') => {
    if (stripRef.current) {
      const scrollAmount = 320;
      stripRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
      setTimeout(updateScrollButtons, 350);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const el = stripRef.current;
    if (!el) return;
    isMouseDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDownRef.current || !stripRef.current) return;
    const el = stripRef.current;
    const x = e.pageX - el.offsetLeft;
    const walk = x - startXRef.current;
    if (Math.abs(walk) > 5) {
      hasDraggedRef.current = true;
    }
    el.scrollLeft = scrollLeftRef.current - walk;
    updateScrollButtons();
  };

  const handleMouseUpOrLeave = () => {
    isMouseDownRef.current = false;
    setTimeout(() => {
      hasDraggedRef.current = false;
    }, 50);
  };

  const handleUpvote = async (id: string, currentVotes: number, songTitle: string) => {
    if (votedIds[id]) {
      // Unvote logic
      const updater = (prev: Suggestion[]) =>
        prev.map(s => (s.id === id ? { ...s, votes: Math.max(0, s.votes - 1) } : s)).sort((a, b) => b.votes - a.votes);
      setSuggestions(updater);
      setOpenSuggestions(updater);
      setVotedIds(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      localStorage.removeItem(`meloscribe_voted_${id}`);

      try {
        await decrementVote(id, currentVotes);
        showToast(t.voteRemoved.replace('{song}', songTitle));
      } catch (err) {
        console.error(err);
      }
    } else {
      // Upvote logic
      const updater = (prev: Suggestion[]) =>
        prev.map(s => (s.id === id ? { ...s, votes: s.votes + 1 } : s)).sort((a, b) => b.votes - a.votes);
      setSuggestions(updater);
      setOpenSuggestions(updater);
      setVotedIds(prev => ({ ...prev, [id]: true }));
      localStorage.setItem(`meloscribe_voted_${id}`, 'true');

      try {
        await incrementVote(id, currentVotes);
        showToast(t.voteAdded.replace('{song}', songTitle));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      showToast(t.fillFields);
      return;
    }

    setSubmitting(true);

    // 0. Check if already published on website with requested format (with Fuzzy Matching)
    const matchedCatalogSong = findMatchingCatalogSong(title, artist);

    if (matchedCatalogSong) {
      setSubmitting(false);
      setTitle('');
      setArtist('');
      setMatchedSongBanner(matchedCatalogSong);

      showToast(t.alreadyPublishedMsg.replace('{title}', matchedCatalogSong.title));

      if (onSelectSong) {
        onSelectSong(matchedCatalogSong);
      }
      return;
    }

    // 1. Fuzzy Check against existing suggestions for smart upvote
    let matchFound: Suggestion | null = null;
    for (const sug of openSuggestions) {
      const artistMatches = areArtistsMatching(artist, sug.artist, title, sug.title);
      const titleMatches = areTitlesMatching(title, sug.title, artistMatches);

      if (titleMatches && artistMatches) {
        matchFound = sug;
        break;
      }
    }

    if (matchFound) {
      // Duplication Intercept: Increment existing vote count
      const existingId = matchFound.id;
      const currentVotes = matchFound.votes;
      const matchedTitle = matchFound.title;

      setTitle('');
      setArtist('');
      setSubmitting(false);

      if (votedIds[existingId]) {
        showToast(t.alreadyVoted.replace('{title}', matchedTitle));
        return;
      }

      // Perform upvote on existing
      await handleUpvote(existingId, currentVotes, matchedTitle);
      showToast(t.similarVoted.replace('{title}', matchedTitle));
      return;
    }

    // 2. Perform fresh insert
    try {
      const newSug = await insertSuggestion(title, artist);
      
      // Auto upvote for user
      localStorage.setItem(`meloscribe_voted_${newSug.id}`, 'true');
      setVotedIds(prev => ({ ...prev, [newSug.id]: true }));

      // Reload suggestions list
      await loadData();

      setTitle('');
      setArtist('');
      showToast(t.suggestSuccess.replace('{song}', newSug.title));
    } catch (err) {
      console.error(err);
      showToast(t.suggestError);
    }
    setSubmitting(false);
  };

  return (
    <section className="mx-auto min-h-[80vh] max-w-3xl px-4 py-12 sm:px-8 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t.backBtn}</span>
      </button>

      <div className="mb-10 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
          <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-gold align-middle" aria-hidden="true" />
          {t.requestsTab}
        </p>
        <h1 className="font-display mt-3 text-[40px] font-medium leading-tight text-ivory sm:text-[48px]">
          {t.title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
          {t.subtitle}
        </p>
      </div>

      {/* Suggestion Form Card */}
      <div
        className="mb-10 rounded-card border bg-surface p-6 sm:p-8"
        style={{ borderColor: 'var(--ms-hairline)' }}
      >
        <div className="mb-5 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-gold" strokeWidth={1.7} />
          <h3 className="font-display text-[22px] font-medium text-ivory">{t.suggestHeading}</h3>
        </div>

        {matchedSongBanner && (
          <div
            className="mb-6 flex flex-col items-start justify-between gap-3 rounded-btn border bg-sunken p-4 sm:flex-row sm:items-center"
            style={{ borderColor: 'rgba(72, 137, 109, 0.45)' }}
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage/20 text-sage-light">
                <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              <div>
                <p className="text-[13px] font-medium text-ivory">
                  {t.alreadyPublishedMsg.replace('{title}', matchedSongBanner.title)}
                </p>
                <p className="text-[12px] text-muted">{matchedSongBanner.artist}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectSong?.(matchedSongBanner)}
              className="studio-btn-cream h-9 w-full shrink-0 cursor-pointer px-4 text-[12px] sm:w-auto"
            >
              <span>{t.viewSheetMusic}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-meta">
              {t.inputTitle}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.placeholderTitle}
              className="studio-input h-10 w-full px-3.5 text-[13.5px]"
            />
          </div>

          <div className="flex flex-1 flex-col gap-1.5">
            <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-meta">
              {t.inputArtist}
            </label>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder={t.placeholderArtist}
              className="studio-input h-10 w-full px-3.5 text-[13.5px]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="studio-btn-cream h-10 w-full shrink-0 cursor-pointer px-5 text-[13px] disabled:opacity-50 sm:w-auto"
          >
            {submitting ? '...' : t.btnSubmit}
          </button>
        </form>
      </div>

      {/* Completed Community Songs Strip */}
      {completedList.length > 0 && (
        <div className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              {t.completedStripTitle}
            </span>
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollStrip('left')}
                disabled={!canScrollLeft}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-btn border bg-surface text-muted transition-colors hover:border-hairline-hover hover:text-ivory disabled:pointer-events-none disabled:opacity-25"
                style={{ borderColor: 'var(--ms-hairline)' }}
                title="Scroll left"
                aria-label="Scroll left"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip('right')}
                disabled={!canScrollRight}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-btn border bg-surface text-muted transition-colors hover:border-hairline-hover hover:text-ivory disabled:pointer-events-none disabled:opacity-25"
                style={{ borderColor: 'var(--ms-hairline)' }}
                title="Scroll right"
                aria-label="Scroll right"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div
            ref={stripRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            className="no-scrollbar flex cursor-grab select-none items-center gap-2 overflow-x-auto py-1 active:cursor-grabbing"
          >
            {completedList.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (hasDraggedRef.current) return;
                  if (item.song && onSelectSong) onSelectSong(item.song);
                }}
                className="group inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-btn border bg-surface px-3.5 text-[12px] font-medium text-ivory transition-colors hover:border-sage/55 hover:bg-surface-hover"
                style={{ borderColor: 'rgba(72, 137, 109, 0.36)' }}
                title={`${item.title} - ${item.artist} (${t.viewSheetMusic})`}
              >
                <Check className="h-3.5 w-3.5 text-sage-light" strokeWidth={2} />
                <span>{item.title}</span>
                <ArrowUpRight className="h-3 w-3 text-meta transition-colors group-hover:text-sage-light" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Editorial Leaderboard */}
      <div>
        <div
          className="mb-2 flex items-center justify-between border-b pb-3"
          style={{ borderColor: 'var(--ms-hairline)' }}
        >
          <h3 className="flex items-center gap-2 font-display text-[24px] font-medium text-ivory">
            <Music className="h-4 w-4 text-gold" strokeWidth={1.6} />
            <span>{t.leaderboard}</span>
          </h3>
          <span className="tnum text-[11.5px] uppercase tracking-[0.12em] text-[#ECE7DD]/75">
            {openSuggestions.length} {t.requestsLabel}
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-[13px] text-muted">{t.loading}</div>
        ) : openSuggestions.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-muted">{t.noSuggestions}</div>
        ) : (
          <ul>
            {openSuggestions.map((sug, idx) => {
              const hasVoted = votedIds[sug.id];
              return (
                <li
                  key={sug.id}
                  className="flex items-center justify-between gap-4 border-b px-1 py-4"
                  style={{ borderColor: 'var(--ms-hairline)' }}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="tnum w-6 shrink-0 font-display text-[17px] text-meta">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-[21px] font-medium leading-tight text-ivory">
                        {sug.title}
                      </h4>
                      <p className="truncate text-[12px] text-muted">{sug.artist}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUpvote(sug.id, sug.votes, sug.title)}
                    className="tnum inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-btn border px-3 text-[12.5px] font-medium transition-colors duration-200"
                    style={
                      hasVoted
                        ? {
                            background: 'rgba(78, 110, 142, 0.22)',
                            borderColor: '#4E6E8E',
                            color: '#ECE7DD',
                          }
                        : {
                            background: 'transparent',
                            borderColor: 'var(--ms-hairline)',
                            color: '#9A968F',
                          }
                    }
                    title={hasVoted ? 'Remove vote' : 'Upvote song request'}
                  >
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>{sug.votes}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
