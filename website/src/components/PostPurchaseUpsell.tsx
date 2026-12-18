import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Headphones,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  AlertCircle,
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import type {
  Stripe,
  StripeElements,
  StripeExpressCheckoutElement,
  StripePaymentElement,
} from '@stripe/stripe-js';

export interface UpsellPricingTier {
  regular: number;
  upsell: number;
}

export interface UpsellSong {
  id: string;
  title: string;
  artist: string;
  theme?: string;
  cover?: string;
  audioPreview?: string;
  hasEasy?: boolean;
  availableDifficulties: ('Original' | 'Easy')[];
  pricing: Partial<Record<'Original' | 'Easy', UpsellPricingTier>>;
  isSiblingVersion?: boolean;
}

export interface UpsellContextData {
  eligible: boolean;
  expires_at?: string;
  remaining_seconds?: number;
  currency?: string;
  currency_symbol?: string;
  prefill_email?: string;
  eligible_songs?: UpsellSong[];
  regular_unit_price?: number;
  tier_totals?: Record<string, number>;
  tier_prices_cents?: Record<string, number>;
  max_savings?: number;
}

interface SelectedUpsellItem {
  songId: string;
  difficulty: 'Original' | 'Easy';
  title: string;
}

interface PostPurchaseUpsellProps {
  upsell?: UpsellContextData | null;
  parentHash: string;
  language: string;
  apiBase: string;
  showToast: (message: string) => void;
  onSuccess: () => Promise<void> | void;
}

const DEFAULT_STRIPE_PK =
  'pk_live_51ToYxLQ4cuBqoYoXMPF7D2Nk9JzfGtwuWJrgKnKR6mSfslf99PS3S8h8yPPRlSCPZ6C3g87ZdoK0Mz6biHuJZaCp00NeL1qzfU';

const DEFAULT_TIER_TOTALS: Record<number, number> = {
  1: 5,
  2: 10,
  3: 12,
};

const translations = {
  en: {
    badge: '24h Order Bundle',
    title: 'Add More Arrangements to Your Order',
    subtitle: 'Pick up to 3 additional sheets: get 3 for the price of 2 ({p12} instead of {p18}).',
    countdown: '{h}h {m}m left',
    countdownShort: '{m}m {s}s left',
    slot1Label: '1 Sheet',
    slot2Label: '2 Sheets',
    slot3Label: '3 Sheets',
    free1Badge: '1 FREE',
    slot3UnlockedLabel: '+ 3rd Sheet',
    searchPlaceholder: 'Search songs or artists...',
    noResults: 'No matching arrangements found.',
    addBtn: 'Add',
    addedBtn: 'Selected',
    thirdSlotDeal: '1 Sheet Free',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    siblingTag: 'Matching version',
    ctaEmpty: 'Select up to 3 sheets above',
    ctaLabel: 'Add {count} {unit} to Order · {total}',
    ctaLabel3Free: 'Add 3 Sheets to Order · {total} (1 Free)',
    nudge2To3: 'Add 1 more sheet for just +{diff} and unlock the 3-for-2 deal!',
    unlocked3: '3-for-2 Deal unlocked: 1 sheet FREE!',
    sheetSingular: 'Sheet',
    sheetPlural: 'Sheets',
    loadingCheckout: 'Loading secure checkout...',
    payNow: 'Pay {total}',
    processing: 'Processing payment...',
    paymentFailed: 'Payment failed. Please check your details.',
    checkoutError: 'Could not start checkout. Please try again.',
    upsellSuccess: 'New arrangements unlocked and added above!',
    upsellProcessing: 'Payment is processing. Your new sheets will unlock shortly.',
    subtitleLimited: 'Pick up to {max} additional sheets at a special bundle discount.',
    securedByStripe: 'Payments secured by Stripe',
    backToSelection: 'Change selection',
    videoPreviewTitle: 'Video Preview',
    closePreview: 'Close preview',
    playVideoTitle: 'Watch video preview',
    listenAudioTitle: 'Listen to audio preview',
  },
  de: {
    badge: '24h Bestell-Bundle',
    title: 'Weitere Songs ergänzen',
    subtitle: 'Wähle bis zu 3 weitere Songs: 3 zum Preis von 2 ({p12} statt {p18}).',
    countdown: 'noch {h}h {m}m',
    countdownShort: 'noch {m}m {s}s',
    slot1Label: '1 Song',
    slot2Label: '2 Songs',
    slot3Label: '3 Songs',
    free1Badge: '1 GRATIS',
    slot3UnlockedLabel: '+ 3. Song',
    searchPlaceholder: 'Nach Song oder Künstler suchen...',
    noResults: 'Keine passenden Arrangements gefunden.',
    addBtn: 'Hinzufügen',
    addedBtn: 'Ausgewählt',
    thirdSlotDeal: '1 Song Gratis',
    diffOriginal: 'Original',
    diffEasy: 'Easy',
    siblingTag: 'Passende Version',
    ctaEmpty: 'Wähle oben bis zu 3 Songs aus',
    ctaLabel: '{count} {unit} hinzufügen · {total}',
    ctaLabel3Free: '3 Songs hinzufügen · {total} (1 Gratis)',
    nudge2To3: 'Tipp: Nimm noch 1 Song für nur +{diff} dazu und sichere dir den 3-für-2-Deal!',
    unlocked3: '3-für-2-Deal aktiviert: 1 Song GRATIS!',
    sheetSingular: 'Song',
    sheetPlural: 'Songs',
    loadingCheckout: 'Sicherer Checkout wird geladen...',
    payNow: 'Jetzt {total} bezahlen',
    processing: 'Zahlung wird verarbeitet...',
    paymentFailed: 'Zahlung fehlgeschlagen. Bitte prüfe deine Angaben.',
    checkoutError: 'Checkout konnte nicht geladen werden.',
    upsellSuccess: 'Neue Arrangements freigeschaltet und oben hinzugefügt!',
    upsellProcessing: 'Zahlung wird verarbeitet. Deine neuen Noten werden gleich freigeschaltet.',
    subtitleLimited: 'Wähle bis zu {max} weitere Songs zum Bundle-Vorteilspreis.',
    securedByStripe: 'Sichere Zahlung über Stripe',
    backToSelection: 'Auswahl ändern',
    videoPreviewTitle: 'Video-Vorschau',
    closePreview: 'Vorschau schließen',
    playVideoTitle: 'Video-Vorschau ansehen',
    listenAudioTitle: 'Audio-Vorschau anhören',
  },
  fr: {
    badge: 'Offre 24h',
    title: 'Ajouter d’autres arrangements',
    subtitle: 'Choisissez jusqu’à 3 partitions en plus : 3 pour le prix de 2 ({p12} au lieu de {p18}).',
    countdown: 'encore {h}h {m}m',
    countdownShort: 'encore {m}m {s}s',
    slot1Label: '1 partition',
    slot2Label: '2 partitions',
    slot3Label: '3 partitions',
    free1Badge: '1 OFFERTE',
    slot3UnlockedLabel: '+ 3e partition',
    searchPlaceholder: 'Rechercher un titre ou artiste...',
    noResults: 'Aucun arrangement trouvé.',
    addBtn: 'Ajouter',
    addedBtn: 'Sélectionné',
    thirdSlotDeal: '1 Offerte',
    diffOriginal: 'Original',
    diffEasy: 'Facile',
    siblingTag: 'Version complémentaire',
    ctaEmpty: 'Sélectionnez jusqu’à 3 partitions ci-dessus',
    ctaLabel: 'Ajouter {count} {unit} · {total}',
    ctaLabel3Free: 'Ajouter 3 partitions · {total} (1 Offerte)',
    nudge2To3: 'Astuce : Ajoutez 1 partition de plus pour seulement +{diff} et profitez du 3 pour 2 !',
    unlocked3: 'Offre 3 pour 2 activée : 1 partition OFFERTE !',
    sheetSingular: 'partition',
    sheetPlural: 'partitions',
    loadingCheckout: 'Chargement du paiement sécurisé...',
    payNow: 'Payer {total}',
    processing: 'Traitement du paiement...',
    paymentFailed: 'Le paiement a échoué. Vérifiez vos informations.',
    checkoutError: 'Impossible d’ouvrir le paiement.',
    upsellSuccess: 'Nouveaux arrangements débloqués ci-dessus !',
    upsellProcessing: 'Paiement en cours de traitement. Vos partitions seront débloquées sous peu.',
    subtitleLimited: 'Choisissez jusqu’à {max} partitions supplémentaires à tarif groupé.',
    securedByStripe: 'Paiement sécurisé par Stripe',
    backToSelection: 'Modifier la sélection',
    videoPreviewTitle: 'Aperçu vidéo',
    closePreview: 'Fermer l’aperçu',
    playVideoTitle: 'Voir l’aperçu vidéo',
    listenAudioTitle: 'Écouter l’aperçu audio',
  },
  es: {
    badge: 'Paquete 24h',
    title: 'Añadir más arreglos a tu pedido',
    subtitle: 'Elige hasta 3 partituras más: 3 por el precio de 2 ({p12} en lugar de {p18}).',
    countdown: 'quedan {h}h {m}m',
    countdownShort: 'quedan {m}m {s}s',
    slot1Label: '1 partitura',
    slot2Label: '2 partituras',
    slot3Label: '3 partituras',
    free1Badge: '1 GRATIS',
    slot3UnlockedLabel: '+ 3.ª partitura',
    searchPlaceholder: 'Buscar canción o artista...',
    noResults: 'No se encontraron arreglos.',
    addBtn: 'Añadir',
    addedBtn: 'Elegido',
    thirdSlotDeal: '1 Gratis',
    diffOriginal: 'Original',
    diffEasy: 'Fácil',
    siblingTag: 'Versión complementaria',
    ctaEmpty: 'Elige hasta 3 partituras arriba',
    ctaLabel: 'Añadir {count} {unit} · {total}',
    ctaLabel3Free: 'Añadir 3 partituras · {total} (1 Gratis)',
    nudge2To3: 'Consejo: Añade 1 partitura más por solo +{diff} y desbloquea el 3x2.',
    unlocked3: '¡Oferta 3x2 desbloqueada: 1 partitura GRATIS!',
    sheetSingular: 'partitura',
    sheetPlural: 'partituras',
    loadingCheckout: 'Cargando pago seguro...',
    payNow: 'Pagar {total}',
    processing: 'Procesando el pago...',
    paymentFailed: 'El pago falló. Revisa tus datos.',
    checkoutError: 'No se pudo iniciar el pago.',
    upsellSuccess: '¡Nuevos arreglos desbloqueados arriba!',
    upsellProcessing: 'El pago se está procesando. Tus partituras se desbloquearán en breve.',
    subtitleLimited: 'Elige hasta {max} partituras adicionales con descuento de paquete.',
    securedByStripe: 'Pagos protegidos por Stripe',
    backToSelection: 'Cambiar selección',
    videoPreviewTitle: 'Vista previa de vídeo',
    closePreview: 'Cerrar vista previa',
    playVideoTitle: 'Ver vista previa de vídeo',
    listenAudioTitle: 'Escuchar vista previa de audio',
  },
  it: {
    badge: 'Bundle 24h',
    title: 'Aggiungi altri arrangiamenti',
    subtitle: 'Scegli fino a 3 spartiti in più: 3 al prezzo di 2 ({p12} invece di {p18}).',
    countdown: 'ancora {h}h {m}m',
    countdownShort: 'ancora {m}m {s}s',
    slot1Label: '1 spartito',
    slot2Label: '2 spartiti',
    slot3Label: '3 spartiti',
    free1Badge: '1 GRATIS',
    slot3UnlockedLabel: '+ 3° spartito',
    searchPlaceholder: 'Cerca brano o artista...',
    noResults: 'Nessun arrangiamento trovato.',
    addBtn: 'Aggiungi',
    addedBtn: 'Selezionato',
    thirdSlotDeal: '1 Gratis',
    diffOriginal: 'Originale',
    diffEasy: 'Facile',
    siblingTag: 'Altra versione',
    ctaEmpty: 'Seleziona fino a 3 spartiti qui sopra',
    ctaLabel: 'Aggiungi {count} {unit} · {total}',
    ctaLabel3Free: 'Aggiungi 3 spartiti · {total} (1 Gratis)',
    nudge2To3: 'Consiglio: Aggiungi ancora 1 spartito per soli +{diff} e sblocca il 3x2!',
    unlocked3: 'Offerta 3x2 sbloccata: 1 spartito GRATIS!',
    sheetSingular: 'spartito',
    sheetPlural: 'spartiti',
    loadingCheckout: 'Caricamento pagamento sicuro...',
    payNow: 'Paga {total}',
    processing: 'Elaborazione pagamento...',
    paymentFailed: 'Pagamento non riuscito. Controlla i dati.',
    checkoutError: 'Impossibile avviare il pagamento.',
    upsellSuccess: 'Nuovi arrangiamenti sbloccati qui sopra!',
    upsellProcessing: 'Pagamento in elaborazione. I tuoi spartiti saranno sbloccati a breve.',
    subtitleLimited: 'Scegli fino a {max} spartiti aggiuntivi con sconto bundle.',
    securedByStripe: 'Pagamenti protetti da Stripe',
    backToSelection: 'Modifica selezione',
    videoPreviewTitle: 'Anteprima video',
    closePreview: 'Chiudi anteprima',
    playVideoTitle: 'Guarda anteprima video',
    listenAudioTitle: 'Ascolta anteprima audio',
  },
};

const normalizeSearch = (val: string) =>
  val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const encodePublicAssetPath = (rawPath: string): string => {
  if (!rawPath) return '';
  if (/^https?:\/\//i.test(rawPath)) return encodeURI(rawPath);
  const leadingSlash = rawPath.startsWith('/');
  const encoded = rawPath
    .split('/')
    .filter((seg, idx) => !(idx === 0 && seg === ''))
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return leadingSlash ? `/${encoded}` : encoded;
};

export default function PostPurchaseUpsell({
  upsell,
  parentHash,
  language,
  apiBase,
  showToast,
  onSuccess,
}: PostPurchaseUpsellProps) {
  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = (['de', 'en', 'fr', 'es', 'it'].includes(cleanLang) ? cleanLang : 'en') as keyof typeof translations;
  const t = translations[activeLang];

  const computeInitialRemaining = (): number => {
    if (!upsell?.eligible) return 0;
    if (upsell.expires_at) {
      const diff = Math.floor((new Date(upsell.expires_at).getTime() - Date.now()) / 1000);
      if (!Number.isNaN(diff)) return Math.max(0, diff);
    }
    return Math.max(0, upsell.remaining_seconds || 0);
  };

  const [remainingSeconds, setRemainingSeconds] = useState<number>(computeInitialRemaining);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<SelectedUpsellItem[]>([]);
  const [activeDiffBySong, setActiveDiffBySong] = useState<Record<string, 'Original' | 'Easy'>>({});

  // Single shared audio element for click-only preview
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);

  // Video preview modal state
  const [videoModalSong, setVideoModalSong] = useState<{
    title: string;
    difficulty: 'Original' | 'Easy';
    streamUrl: string;
  } | null>(null);

  // Embedded Stripe checkout states
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [isCheckoutReady, setIsCheckoutReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [paymentFormError, setPaymentFormError] = useState<string | null>(null);
  const [expressAvailable, setExpressAvailable] = useState(false);

  const stripeRef = useRef<Stripe | null>(null);
  const elementsRef = useRef<StripeElements | null>(null);
  const expressCheckoutRef = useRef<StripeExpressCheckoutElement | null>(null);
  const paymentElementRef = useRef<StripePaymentElement | null>(null);
  const hasWalletsRef = useRef<boolean>(false);
  const mountSessionRef = useRef(0);

  const sym = upsell?.currency_symbol || '€';

  const formatMoney = (amount: number): string => {
    if (sym === '$' || sym === '£') return `${sym}${amount}`;
    return `${amount} ${sym}`;
  };

  const formatCompactMoney = (amount: number): string => {
    if (sym === '$' || sym === '£') return `${sym}${amount}`;
    return `${amount}${sym}`;
  };

  useEffect(() => {
    setRemainingSeconds(computeInitialRemaining());
  }, [upsell?.eligible, upsell?.expires_at, upsell?.remaining_seconds]);

  useEffect(() => {
    if (!upsell?.eligible) return;
    const timer = window.setInterval(() => {
      if (upsell.expires_at) {
        const diff = Math.floor((new Date(upsell.expires_at).getTime() - Date.now()) / 1000);
        setRemainingSeconds(Math.max(0, diff));
      } else {
        setRemainingSeconds((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [upsell?.eligible, upsell?.expires_at]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingAudioKey(null);
  };

  const cleanupStripeElements = () => {
    mountSessionRef.current += 1;
    if (expressCheckoutRef.current) {
      try {
        expressCheckoutRef.current.destroy();
      } catch {}
      expressCheckoutRef.current = null;
    }
    if (paymentElementRef.current) {
      try {
        paymentElementRef.current.destroy();
      } catch {}
      paymentElementRef.current = null;
    }
    elementsRef.current = null;
    stripeRef.current = null;
    hasWalletsRef.current = false;
    setCheckoutOpen(false);
    setIsLoadingCheckout(false);
    setIsCheckoutReady(false);
    setIsSubmitting(false);
    setCheckoutError(null);
    setPaymentFormError(null);
    setExpressAvailable(false);
  };

  useEffect(() => {
    return () => {
      cleanupStripeElements();
      stopAudio();
      if (audioRef.current) {
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  const totalAvailableArrangements = useMemo(
    () => (upsell?.eligible_songs || []).reduce((acc, s) => acc + s.availableDifficulties.length, 0),
    [upsell?.eligible_songs]
  );
  const maxSelectable = Math.min(3, totalAvailableArrangements);

  const filteredSongs = useMemo(() => {
    const list = upsell?.eligible_songs || [];
    const q = normalizeSearch(searchQuery);
    if (!q) return list;
    return list.filter(
      (s) =>
        normalizeSearch(s.title).includes(q) ||
        normalizeSearch(s.artist).includes(q)
    );
  }, [upsell?.eligible_songs, searchQuery]);

  if (!upsell?.eligible || !upsell.eligible_songs?.length || remainingSeconds <= 0) {
    return null;
  }

  const tier1Price = upsell?.tier_totals?.['1'] ?? DEFAULT_TIER_TOTALS[1];
  const tier2Price = upsell?.tier_totals?.['2'] ?? DEFAULT_TIER_TOTALS[2];
  const tier3Price = upsell?.tier_totals?.['3'] ?? DEFAULT_TIER_TOTALS[3];
  const tierTotals: Record<number, number> = { 1: tier1Price, 2: tier2Price, 3: tier3Price };
  const regular1Price = upsell?.regular_unit_price ?? 6;
  const regular3Price = regular1Price * 3;
  const diff2To3 = Math.max(0, tier3Price - tier2Price);

  const isThirdSlotActive = maxSelectable === 3 && selected.length === 2;
  const isFull = selected.length >= maxSelectable;
  const totalAmount = tierTotals[selected.length] ?? 0;

  const getActiveDifficulty = (song: UpsellSong): 'Original' | 'Easy' => {
    const stored = activeDiffBySong[song.id];
    if (stored && song.availableDifficulties.includes(stored)) return stored;
    if (song.availableDifficulties.includes('Original')) return 'Original';
    return song.availableDifficulties[0];
  };

  const formatCountdown = (): string => {
    const h = Math.floor(remainingSeconds / 3600);
    const m = Math.floor((remainingSeconds % 3600) / 60);
    const s = remainingSeconds % 60;
    if (h > 0) {
      return t.countdown.replace('{h}', String(h)).replace('{m}', String(m).padStart(2, '0'));
    }
    return t.countdownShort.replace('{m}', String(m)).replace('{s}', String(s).padStart(2, '0'));
  };

  const removeSelectedItem = (songId: string, difficulty: 'Original' | 'Easy') => {
    if (checkoutOpen) {
      cleanupStripeElements();
    }
    setSelected((prev) =>
      prev.filter((s) => !(s.songId === songId && s.difficulty === difficulty))
    );
  };

  const toggleCardSelection = (song: UpsellSong) => {
    const diff = getActiveDifficulty(song);
    if (!song.pricing?.[diff]) return;

    if (checkoutOpen) {
      cleanupStripeElements();
    }

    setSelected((prev) => {
      const existsIdx = prev.findIndex((i) => i.songId === song.id && i.difficulty === diff);
      if (existsIdx !== -1) {
        return prev.filter((_, idx) => idx !== existsIdx);
      }
      if (prev.length >= maxSelectable) return prev;
      return [
        ...prev,
        {
          songId: song.id,
          difficulty: diff,
          title: song.title,
        },
      ];
    });
  };

  const handleSwitchDifficulty = (
    e: React.MouseEvent,
    song: UpsellSong,
    nextDiff: 'Original' | 'Easy'
  ) => {
    e.stopPropagation();
    if (!song.availableDifficulties.includes(nextDiff)) return;
    // Only switch the displayed difficulty on the card so users can select BOTH Original and Easy independently.
    setActiveDiffBySong((prev) => ({ ...prev, [song.id]: nextDiff }));
  };

  const resolvePreviewAudioUrl = (song: UpsellSong, diff: 'Original' | 'Easy'): string => {
    if (diff === 'Easy') {
      return `/audio-previews/${song.title} Easy.mp3`;
    }
    return song.audioPreview || `/audio-previews/${song.title}.mp3`;
  };

  const handleAudioClick = (e: React.MouseEvent, song: UpsellSong, diff: 'Original' | 'Easy') => {
    e.stopPropagation();
    const key = `${song.id}:${diff}`;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('ended', () => {
        setPlayingAudioKey(null);
      });
    }

    const audio = audioRef.current;
    if (playingAudioKey === key && !audio.paused) {
      stopAudio();
      return;
    }

    const primaryUrl = encodePublicAssetPath(resolvePreviewAudioUrl(song, diff));
    const fallbackUrl = song.audioPreview ? encodePublicAssetPath(song.audioPreview) : '';

    audio.onerror = () => {
      if (fallbackUrl && audio.src && !audio.src.endsWith(fallbackUrl)) {
        audio.src = fallbackUrl;
        audio.play().catch(() => stopAudio());
      } else {
        stopAudio();
      }
    };

    audio.pause();
    audio.src = primaryUrl;
    audio.currentTime = 0;
    setPlayingAudioKey(key);
    audio.play().catch(() => {
      setPlayingAudioKey(null);
    });
  };

  const handleOpenVideoPreview = (
    e: React.MouseEvent,
    song: UpsellSong,
    diff: 'Original' | 'Easy'
  ) => {
    e.stopPropagation();
    stopAudio();
    const querySong = diff === 'Easy' ? `${song.title} Easy` : song.title;
    setVideoModalSong({
      title: diff === 'Easy' ? `${song.title} (Easy)` : song.title,
      difficulty: diff,
      streamUrl: `${apiBase}/api/public/video-stream?song_name=${encodeURIComponent(querySong)}`,
    });
  };

  const confirmAndRefresh = async (paymentIntentId: string) => {
    const res = await fetch(`${apiBase}/api/upsell/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parent_hash: parentHash,
        payment_intent_id: paymentIntentId,
      }),
    });
    if (res.status === 202) {
      cleanupStripeElements();
      setSelected([]);
      showToast(t.upsellProcessing);
      await onSuccess();
      return;
    }
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || errData.error || t.paymentFailed);
    }
    cleanupStripeElements();
    setSelected([]);
    showToast(t.upsellSuccess);
    await onSuccess();
  };

  const handleOpenCheckout = async () => {
    if (selected.length === 0 || isLoadingCheckout) return;

    const activeMountId = ++mountSessionRef.current;
    setCheckoutOpen(true);
    setIsLoadingCheckout(true);
    setIsCheckoutReady(false);
    setCheckoutError(null);
    setPaymentFormError(null);
    setExpressAvailable(false);

    try {
      const res = await fetch(`${apiBase}/api/upsell/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_hash: parentHash,
          items: selected.map((i) => ({ songId: i.songId, difficulty: i.difficulty })),
          email: upsell.prefill_email || undefined,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || errData.error || t.checkoutError);
      }

      const data = await res.json();
      if (mountSessionRef.current !== activeMountId) return;

      const pk = data.publishableKey || DEFAULT_STRIPE_PK;
      if (!data.clientSecret || !pk) {
        throw new Error(t.checkoutError);
      }

      const stripe = await loadStripe(pk);
      if (mountSessionRef.current !== activeMountId) return;
      if (!stripe) throw new Error(t.checkoutError);
      stripeRef.current = stripe;

      if (expressCheckoutRef.current) {
        try {
          expressCheckoutRef.current.destroy();
        } catch {}
        expressCheckoutRef.current = null;
      }
      if (paymentElementRef.current) {
        try {
          paymentElementRef.current.destroy();
        } catch {}
        paymentElementRef.current = null;
      }

      const elements = stripe.elements({
        clientSecret: data.clientSecret,
        locale: activeLang as any,
        appearance: {
          theme: 'night',
          variables: {
            colorPrimary: '#00F5FF',
            colorBackground: '#111111',
            colorText: '#FFFFFF',
            colorDanger: '#FF4D4D',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            borderRadius: '10px',
            colorTextSecondary: '#94A3B8',
            colorIcon: '#94A3B8',
            spacingUnit: '4px',
            gridRowSpacing: '12px',
            gridColumnSpacing: '12px',
          },
          rules: {
            '.Tab, .AccordionItem': {
              backgroundColor: '#161616',
              border: '1px solid #262626',
              borderRadius: '10px',
              color: '#94A3B8',
            },
            '.Tab--selected, .AccordionItem--selected': {
              backgroundColor: '#161616',
              borderColor: '#00F5FF',
              boxShadow: '0 0 12px rgba(0, 245, 255, 0.2)',
              color: '#00F5FF',
            },
            '.Input': {
              backgroundColor: '#161616',
              border: '1px solid #262626',
              borderRadius: '10px',
              color: '#FFFFFF',
              fontSize: '14px',
            },
            '.Input:focus': {
              borderColor: '#00F5FF',
              boxShadow: '0 0 10px rgba(0, 245, 255, 0.25)',
            },
          },
        },
      });
      elementsRef.current = elements;

      let revealed = false;
      const reveal = () => {
        if (revealed || mountSessionRef.current !== activeMountId) return;
        revealed = true;
        setIsLoadingCheckout(false);
        setIsCheckoutReady(true);
      };
      const safetyTimer = window.setTimeout(reveal, 3000);

      const expressCheckout = elements.create('expressCheckout', {
        buttonHeight: 44,
        layout: { maxColumns: 2, maxRows: 0, overflow: 'never' },
        emailRequired: true,
        paymentMethods: {
          link: 'never',
          klarna: 'never',
          amazonPay: 'never',
          applePay: 'auto',
          googlePay: 'auto',
          paypal: 'auto',
        },
        buttonTheme: {
          applePay: 'black',
          googlePay: 'black',
          paypal: 'gold',
        },
      });
      expressCheckoutRef.current = expressCheckout;

      expressCheckout.on('ready', ({ availablePaymentMethods }) => {
        const hasWallets = Boolean(
          availablePaymentMethods &&
            (availablePaymentMethods.applePay || availablePaymentMethods.googlePay)
        );
        const hasAny = Boolean(
          availablePaymentMethods &&
            (availablePaymentMethods.applePay ||
              availablePaymentMethods.googlePay ||
              availablePaymentMethods.paypal)
        );
        hasWalletsRef.current = hasWallets;
        setExpressAvailable(hasAny);
        if (hasWallets && paymentElementRef.current) {
          try {
            paymentElementRef.current.collapse();
          } catch {}
        }
      });

      expressCheckout.on('confirm', async (event: any) => {
        setIsSubmitting(true);
        setPaymentFormError(null);
        try {
          const { error: submitError } = await elements.submit();
          if (submitError) {
            event?.paymentFailed?.({ reason: 'fail', message: submitError.message });
            setPaymentFormError(submitError.message || t.paymentFailed);
            setIsSubmitting(false);
            return;
          }
          const returnUrl = `${window.location.origin}/order/${parentHash}?upsell=success`;
          const confirmParams: any = { return_url: returnUrl };
          const evEmail = event?.billingDetails?.email || upsell.prefill_email || '';
          if (evEmail && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(evEmail)) {
            confirmParams.receipt_email = evEmail;
            confirmParams.payment_method_data = { billing_details: { email: evEmail } };
          }
          const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            clientSecret: data.clientSecret,
            confirmParams,
            redirect: 'if_required',
          });
          if (error) {
            event?.paymentFailed?.({ reason: 'fail', message: error.message });
            setPaymentFormError(error.message || t.paymentFailed);
            setIsSubmitting(false);
          } else if (paymentIntent && paymentIntent.status === 'succeeded') {
            await confirmAndRefresh(paymentIntent.id);
          } else if (paymentIntent && paymentIntent.status === 'processing') {
            cleanupStripeElements();
            setSelected([]);
            showToast(t.upsellProcessing);
            await onSuccess();
          } else {
            setIsSubmitting(false);
          }
        } catch (err: any) {
          event?.paymentFailed?.({ reason: 'fail', message: err?.message });
          setPaymentFormError(err?.message || t.paymentFailed);
          setIsSubmitting(false);
        }
      });

      const paymentElement = elements.create('payment', {
        layout: {
          type: 'accordion',
          defaultCollapsed: false,
          radios: 'always',
          spacedAccordionItems: true,
        },
        paymentMethodOrder: ['card', 'paypal', 'ideal', 'eps'],
        wallets: {
          link: 'never',
          applePay: 'never',
          googlePay: 'never',
        },
      });
      paymentElementRef.current = paymentElement;

      paymentElement.on('ready', () => {
        if (hasWalletsRef.current) {
          try {
            paymentElement.collapse();
          } catch {}
        }
        window.clearTimeout(safetyTimer);
        reveal();
      });

      requestAnimationFrame(() => {
        if (mountSessionRef.current !== activeMountId) return;
        const expressEl = document.getElementById('upsell-stripe-express');
        if (expressEl) expressCheckout.mount('#upsell-stripe-express');
        const payEl = document.getElementById('upsell-stripe-payment');
        if (payEl) paymentElement.mount('#upsell-stripe-payment');
      });
    } catch (err: any) {
      if (mountSessionRef.current !== activeMountId) return;
      setCheckoutError(err?.message || t.checkoutError);
      setIsLoadingCheckout(false);
    }
  };

  const handleConfirmInlinePayment = async () => {
    if (!stripeRef.current || !elementsRef.current || isSubmitting) return;

    setIsSubmitting(true);
    setPaymentFormError(null);

    try {
      const returnUrl = `${window.location.origin}/order/${parentHash}?upsell=success`;
      const confirmParams: any = { return_url: returnUrl };
      const prefill = (upsell.prefill_email || '').trim();
      if (prefill && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(prefill)) {
        confirmParams.receipt_email = prefill;
        confirmParams.payment_method_data = { billing_details: { email: prefill } };
      }

      const { error, paymentIntent } = await stripeRef.current.confirmPayment({
        elements: elementsRef.current,
        confirmParams,
        redirect: 'if_required',
      });

      if (error) {
        setPaymentFormError(error.message || t.paymentFailed);
        setIsSubmitting(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        await confirmAndRefresh(paymentIntent.id);
      } else if (paymentIntent && paymentIntent.status === 'processing') {
        cleanupStripeElements();
        setSelected([]);
        showToast(t.upsellProcessing);
        await onSuccess();
      } else {
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setPaymentFormError(err?.message || t.paymentFailed);
      setIsSubmitting(false);
    }
  };

  const ctaUnit = selected.length === 1 ? t.sheetSingular : t.sheetPlural;
  const ctaText =
    selected.length === 0
      ? t.ctaEmpty
      : selected.length === 3
      ? t.ctaLabel3Free.replace('{total}', formatMoney(totalAmount))
      : t.ctaLabel
          .replace('{count}', String(selected.length))
          .replace('{unit}', ctaUnit)
          .replace('{total}', formatMoney(totalAmount));

  return (
    <div
      id="upsell-section"
      className="rounded-2xl border border-white/10 bg-[#111111]/95 backdrop-blur-xl p-3.5 sm:p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.45)] relative overflow-hidden"
    >
      <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-[#00f5ff]/10 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="mb-3.5 sm:mb-5 relative z-10">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00f5ff]/10 border border-[#00f5ff]/30 text-[#00f5ff] text-[11px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.badge}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161616] border border-white/10 text-[11px] sm:text-xs font-medium text-gray-300 tabular-nums shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#00f5ff]" />
            <span>{formatCountdown()}</span>
          </div>
        </div>

        <h2 className="font-display text-lg sm:text-2xl font-bold text-white tracking-tight leading-tight">
          {t.title}
        </h2>
        <p className="text-xs sm:text-sm text-gray-400 mt-1 leading-snug">
          {maxSelectable < 3
            ? t.subtitleLimited.replace('{max}', String(maxSelectable))
            : t.subtitle
                .replace('{p12}', formatMoney(tier3Price))
                .replace('{p18}', formatMoney(regular3Price))}
        </p>
      </div>

      {/* 3-Slot Visual Price-Anchor Bar (Tier 3 highlighted as 3-for-2 Hero) */}
      <div
        className={`grid ${
          maxSelectable === 1 ? 'grid-cols-1' : maxSelectable === 2 ? 'grid-cols-2' : 'grid-cols-3'
        } gap-1.5 sm:gap-2 mb-3.5 sm:mb-5 relative z-10`}
      >
        {[0, 1, 2].slice(0, maxSelectable).map((slotIdx) => {
          const item = selected[slotIdx];
          const isSlot3Lit = slotIdx === 2 && isThirdSlotActive && !item;

          return (
            <div
              key={slotIdx}
              className={`min-w-0 min-h-[54px] sm:min-h-[52px] px-2 py-1.5 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-center sm:justify-between gap-1 sm:gap-2 transition-all duration-300 ${
                item
                  ? 'bg-[#00f5ff]/12 border-[#00f5ff]/60 text-white justify-between'
                  : isSlot3Lit
                  ? 'border-neon-pink/70 bg-gradient-to-b sm:bg-gradient-to-r from-neon-pink/15 via-[#161616] to-neon-cyan/15 text-white shadow-[0_0_20px_rgba(255,45,146,0.22)]'
                  : slotIdx === 2
                  ? 'border-neon-pink/50 bg-gradient-to-b sm:bg-gradient-to-r from-neon-pink/10 via-[#161616] to-neon-cyan/10 text-gray-200 shadow-[0_0_16px_rgba(255,45,146,0.14)]'
                  : 'bg-[#161616] border-white/10 text-gray-400'
              }`}
            >
              {item ? (
                <>
                  <span className="truncate text-[11px] sm:text-sm font-semibold">
                    {item.title}
                    {item.difficulty === 'Easy' ? ` (${t.diffEasy})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSelectedItem(item.songId, item.difficulty)}
                    className="p-0.5 rounded-md hover:bg-white/10 text-gray-300 hover:text-white shrink-0 cursor-pointer"
                    aria-label="Remove"
                  >
                    <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </>
              ) : slotIdx === 0 ? (
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 whitespace-nowrap tabular-nums text-center">
                  <span className="text-gray-300 font-semibold text-[11px] sm:text-sm leading-tight">
                    {t.slot1Label}
                    <span className="hidden sm:inline"> •</span>
                  </span>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="line-through decoration-gray-300/80 decoration-[1.5px] text-gray-400 font-medium text-[10px] sm:text-sm">
                      {formatCompactMoney(regular1Price)}
                    </span>
                    <span className="font-extrabold text-white text-xs sm:text-base">{formatMoney(tier1Price)}</span>
                  </div>
                </div>
              ) : slotIdx === 1 ? (
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 whitespace-nowrap tabular-nums text-center">
                  <span className="text-gray-300 font-semibold text-[11px] sm:text-sm leading-tight">
                    {t.slot2Label}
                    <span className="hidden sm:inline"> •</span>
                  </span>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="line-through decoration-gray-300/80 decoration-[1.5px] text-gray-400 font-medium text-[10px] sm:text-sm">
                      {formatCompactMoney(regular1Price * 2)}
                    </span>
                    <span className="font-extrabold text-white text-xs sm:text-base">{formatMoney(tier2Price)}</span>
                  </div>
                </div>
              ) : isSlot3Lit ? (
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 whitespace-nowrap tabular-nums text-center">
                  <span className="font-semibold text-neon-cyan text-[11px] sm:text-sm leading-tight truncate max-w-full">
                    {t.slot3UnlockedLabel}
                    <span className="hidden sm:inline"> •</span>
                  </span>
                  <div className="flex items-center justify-center gap-1 flex-wrap">
                    <span className="line-through decoration-gray-300/80 decoration-[1.5px] text-gray-400 font-medium text-[10px] sm:text-sm">
                      {formatCompactMoney(regular1Price)}
                    </span>
                    <span className="font-extrabold text-white text-xs sm:text-base">+{formatMoney(diff2To3)}</span>
                    <span className="px-1.5 sm:px-2 py-[1px] sm:py-0.5 rounded-full bg-neon-pink/20 text-neon-pink border border-neon-pink/45 text-[9px] sm:text-[11px] font-bold tracking-wide">
                      {t.free1Badge}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 whitespace-nowrap tabular-nums text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-gray-200 font-semibold text-[11px] sm:text-sm leading-tight">
                      {t.slot3Label}
                      <span className="hidden sm:inline"> •</span>
                    </span>
                    <span className="sm:hidden px-1.5 py-[1px] rounded-full bg-neon-pink/20 text-neon-pink border border-neon-pink/45 text-[9px] font-bold tracking-wide">
                      {t.free1Badge}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="line-through decoration-gray-300/80 decoration-[1.5px] text-gray-400 font-medium text-[10px] sm:text-sm">
                      {formatCompactMoney(regular3Price)}
                    </span>
                    <span className="font-extrabold text-white text-xs sm:text-base">{formatMoney(tier3Price)}</span>
                    <span className="hidden sm:inline-block ml-0.5 px-2 py-0.5 rounded-full bg-neon-pink/20 text-neon-pink border border-neon-pink/45 text-[11px] font-bold tracking-wide">
                      {t.free1Badge}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="relative mb-3 sm:mb-4 z-10">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#161616] border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#00f5ff] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Song Grid */}
      {filteredSongs.length === 0 ? (
        <div className="py-10 text-center text-sm text-gray-400 bg-[#161616]/60 rounded-xl border border-white/5 mb-5">
          {t.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5 mb-4 sm:mb-6 relative z-10 max-h-[420px] sm:max-h-[460px] overflow-y-auto pr-0.5">
          {filteredSongs.map((song) => {
            const activeDiff = getActiveDifficulty(song);
            const activeTier = song.pricing?.[activeDiff] || { regular: regular1Price, upsell: tier1Price };
            const isSelected = selected.some(
              (item) => item.songId === song.id && item.difficulty === activeDiff
            );
            const isDisabled = !isSelected && isFull;
            const isJumpPrice = isThirdSlotActive && !isSelected;
            const displayedDeal = isJumpPrice ? diff2To3 : activeTier.upsell;
            const hasDualDiffs = song.availableDifficulties.length === 2;
            const audioKey = `${song.id}:${activeDiff}`;
            const isAudioPlaying = playingAudioKey === audioKey;

            return (
              <div
                key={song.id}
                role="button"
                tabIndex={isDisabled ? -1 : 0}
                aria-disabled={isDisabled}
                onClick={() => {
                  if (!isDisabled) toggleCardSelection(song);
                }}
                onKeyDown={(e) => {
                  if (!isDisabled && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    toggleCardSelection(song);
                  }
                }}
                className={`flex flex-col rounded-xl bg-[#161616] border overflow-hidden transition-all select-none ${
                  isSelected
                    ? 'border-[#00f5ff] ring-1 ring-[#00f5ff]/50 shadow-[0_0_20px_rgba(0,245,255,0.16)] cursor-pointer'
                    : isDisabled
                    ? 'border-white/5 opacity-45 cursor-not-allowed'
                    : 'border-white/10 hover:border-[#00f5ff]/60 cursor-pointer'
                }`}
              >
                {/* Cover + Dual Media Preview Buttons */}
                <div className="relative aspect-[16/10] sm:aspect-[4/3] bg-[#0c0c0f] overflow-hidden flex items-center justify-center shrink-0">
                  {song.cover ? (
                    <img
                      src={encodePublicAssetPath(song.cover)}
                      alt={song.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <Music className="w-6 h-6 sm:w-7 sm:h-7 text-[#00f5ff]/50" />
                  )}

                  {song.isSiblingVersion ? (
                    <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 px-1.5 sm:px-2 py-0.5 rounded-full bg-black/75 border border-[#00f5ff]/50 text-[9px] sm:text-[10px] font-semibold text-[#00f5ff] backdrop-blur-sm">
                      {t.siblingTag}
                    </span>
                  ) : isJumpPrice ? (
                    <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 px-1.5 sm:px-2 py-0.5 rounded-full bg-[#00f5ff]/15 border border-[#00f5ff]/60 text-[9px] sm:text-[10px] font-semibold text-[#00f5ff] backdrop-blur-sm">
                      {t.thirdSlotDeal}
                    </span>
                  ) : null}

                  {/* Preview Controls: Headphones (Click-only Audio) & Play (Video Lightbox) */}
                  <div className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 flex items-center gap-1 sm:gap-1.5 z-10">
                    <button
                      type="button"
                      onClick={(e) => handleAudioClick(e, song, activeDiff)}
                      title={t.listenAudioTitle}
                      aria-label={t.listenAudioTitle}
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center backdrop-blur-md border transition-all cursor-pointer ${
                        isAudioPlaying
                          ? 'bg-[#00f5ff] text-black border-[#00f5ff] shadow-[0_0_10px_rgba(0,245,255,0.6)]'
                          : 'bg-black/75 text-white border-white/25 hover:border-[#00f5ff] hover:text-[#00f5ff]'
                      }`}
                    >
                      {isAudioPlaying ? (
                        <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      ) : (
                        <Headphones className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleOpenVideoPreview(e, song, activeDiff)}
                      title={t.playVideoTitle}
                      aria-label={t.playVideoTitle}
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center backdrop-blur-md border bg-black/75 text-white border-white/25 hover:border-[#00f5ff] hover:text-[#00f5ff] transition-all cursor-pointer"
                    >
                      <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-0.5" />
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-2 sm:p-2.5 flex flex-col flex-1 gap-1.5 sm:gap-2">
                  <div>
                    <h3 className="font-semibold text-xs sm:text-sm text-white leading-snug line-clamp-1">
                      {song.title}
                    </h3>
                    <p className="text-[10.5px] sm:text-[11px] text-gray-400 truncate mt-0.5">
                      {song.artist}
                    </p>
                  </div>

                  {/* Version Selector Row (fixed h-6 height on every card for perfect baseline alignment) */}
                  <div className="h-6 flex items-center">
                    {hasDualDiffs ? (
                      <div
                        className="inline-flex rounded-md bg-black/50 border border-white/10 p-0.5 gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(['Original', 'Easy'] as const).map((diff) => {
                          const active = activeDiff === diff;
                          const diffSelected = selected.some(
                            (item) => item.songId === song.id && item.difficulty === diff
                          );
                          return (
                            <button
                              key={diff}
                              type="button"
                              onClick={(e) => handleSwitchDifficulty(e, song, diff)}
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#00f5ff]/20 text-[#00f5ff]'
                                  : diffSelected
                                  ? 'text-[#00f5ff]/80 hover:text-[#00f5ff]'
                                  : 'text-gray-400 hover:text-white'
                              }`}
                            >
                              <span>{diff === 'Easy' ? t.diffEasy : t.diffOriginal}</span>
                              {diffSelected && <Check className="w-2.5 h-2.5" />}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-white/[0.04] border border-white/10 text-[10px] font-medium text-gray-400">
                        {activeDiff === 'Easy' ? t.diffEasy : t.diffOriginal}
                      </span>
                    )}
                  </div>

                  {/* Consistent Bottom Row: identical height, alignment & +/Check on every card */}
                  <div className="mt-auto pt-1.5 sm:pt-2 border-t border-white/10 flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold truncate ${
                        isSelected ? 'text-[#00f5ff]' : 'text-gray-200'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      ) : (
                        <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#00f5ff]" />
                      )}
                      <span className="truncate">{isSelected ? t.addedBtn : t.addBtn}</span>
                    </span>

                    <span className="inline-flex items-baseline gap-1 tabular-nums shrink-0">
                      <span className="line-through text-gray-500 text-[10px] sm:text-[11px]">
                        {formatCompactMoney(activeTier.regular)}
                      </span>
                      <span
                        className={`font-bold text-xs sm:text-sm ${
                          isJumpPrice || isSelected ? 'text-[#00f5ff]' : 'text-white'
                        }`}
                      >
                        {formatMoney(displayedDeal)}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Summary CTA (no redundant email input) */}
      <div className="pt-4 border-t border-white/10 space-y-2.5 relative z-10">
        {!checkoutOpen ? (
          <>
            {maxSelectable === 3 && selected.length === 2 && (
              <div className="flex items-center justify-center gap-2 text-xs text-neon-cyan font-medium py-1 px-3 rounded-lg bg-neon-cyan/5 border border-neon-cyan/25">
                <Sparkles className="w-3.5 h-3.5 text-neon-pink shrink-0" />
                <span>{t.nudge2To3.replace('{diff}', formatMoney(diff2To3))}</span>
              </div>
            )}
            <button
              id="upsell-cta-button"
              type="button"
              disabled={selected.length === 0 || isLoadingCheckout}
              onClick={handleOpenCheckout}
              className={`w-full px-3 sm:px-5 py-3 rounded-xl font-bold text-[12.5px] sm:text-sm transition-all tabular-nums ${
                selected.length === 0 || isLoadingCheckout
                  ? 'bg-white/[0.04] text-gray-500 border border-white/10 opacity-60 cursor-not-allowed'
                  : 'bg-gradient-to-r from-neon-cyan to-neon-pink text-white shadow-[0_0_24px_rgba(0,245,255,0.28)] hover:brightness-110 cursor-pointer'
              }`}
            >
              {ctaText}
            </button>
          </>
        ) : (
          <div className="rounded-xl bg-[#161616] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={cleanupStripeElements}
                className="text-xs text-gray-400 hover:text-white underline cursor-pointer"
              >
                {t.backToSelection}
              </button>
              <span className="text-sm font-bold text-[#00f5ff] tabular-nums">
                {formatMoney(totalAmount)}
              </span>
            </div>

            {isLoadingCheckout && (
              <div className="py-6 flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
                <Loader2 className="w-5 h-5 text-[#00f5ff] animate-spin" />
                <span>{t.loadingCheckout}</span>
              </div>
            )}

            {checkoutError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            <div className={isCheckoutReady ? 'space-y-3' : 'opacity-0 h-0 overflow-hidden'}>
              <div id="upsell-stripe-express" className={expressAvailable ? 'mb-2' : 'hidden'} />
              <div id="upsell-stripe-payment" />

              {paymentFormError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{paymentFormError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isSubmitting || !isCheckoutReady}
                onClick={handleConfirmInlinePayment}
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#00f5ff] to-[#38bdf8] text-black hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all cursor-pointer tabular-nums"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.processing}</span>
                  </>
                ) : (
                  <span>{t.payNow.replace('{total}', formatMoney(totalAmount))}</span>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00f5ff]" />
                <span>{t.securedByStripe}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Preview Lightbox */}
      {videoModalSong &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setVideoModalSong(null)}
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl bg-[#111111] border border-white/15 overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#00f5ff]/15 text-[#00f5ff] shrink-0">
                    {t.videoPreviewTitle}
                  </span>
                  <span className="text-sm font-semibold text-white truncate">
                    {videoModalSong.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setVideoModalSong(null)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label={t.closePreview}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-black aspect-video flex items-center justify-center">
                <video
                  src={videoModalSong.streamUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
