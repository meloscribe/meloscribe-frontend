import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, Clock, Loader2, Music, ShieldCheck, Mail, AlertCircle, Info, Zap } from 'lucide-react';
import PurchasedSongsSection, { PurchasedSongItem } from '../components/PurchasedSongsSection';
import PostPurchaseUpsell, { UpsellContextData } from '../components/PostPurchaseUpsell';
import { openSupportModal } from '../lib/supportTrigger';

interface OrderDetailsProps {
  onBack: () => void;
  language: string;
  showToast: (message: string) => void;
  hash: string;
}

interface OrderInfo {
  song_name: string;
  email: string;
  download_count: number;
  created_at?: string;
  rating?: string | null;
  items?: PurchasedSongItem[];
  upsell?: UpsellContextData | null;
  library_token?: string | null;
}

const translations = {
  en: {
    title: 'Your Music Bundle',
    subtitle: 'Access your sheet music and practice tools. Bookmark this page if you want to access it later.',
    orderNotFound: 'Order details could not be found. Please contact support.',
    loadingInfo: 'Loading order details...',
    purchasedOn: 'Purchased on',
    secureSsl: 'Secure SSL Connection',
    merchantOfRecord: 'Payments processed by Stripe',
    backHome: 'Back to Home',
    reportIssue: 'Report this issue',
    emailSubject: 'Reset Download Limit',
    supportLinkText: 'Email support',
    accessDenied: 'Access Denied',
    tiktokNoticeTitle: 'TikTok Browser Notice',
    tiktokNoticeDesc: 'Downloads are blocked inside the TikTok browser: Tap "..." at the very top right and select "Open in Browser" (Safari / Chrome).',
    inAppNoticeTitle: 'In-App Browser Notice',
    inAppNoticeDesc: 'If downloads do not start: Tap "..." in top right and select "Open in Browser" (Safari / Chrome).',
    downloadSuccess: 'Download started successfully!',
    upsellUnlocked: 'New arrangements unlocked!',
    upsellProcessing: 'Payment is processing — your new sheets will unlock shortly.',
    upsellPaymentFailed: 'Bundle payment could not be completed.',
    upsellBadge: 'LIMITED 24H DEAL',
    upsellIntro: 'Add 1–3 more sheets —',
    upsellIntroLimited: 'Add up to {max} more sheets —',
    upsellStrong: 'Get 3 for the price of 2',
    upsellStrongLimited: 'Bundle discount active',
    upsellFreeBadge: '1 SHEET FREE',
    upsellCountdown: '{h}h {m}m left',
    upsellCountdownShort: '{m}m {s}s left',
    upsellCta: 'Claim Deal',
  },
  de: {
    title: 'Dein Lernpaket',
    subtitle: 'Greife auf deine Klaviernoten und Übungsdateien zu. Speichere diesen Link, um später wiederzukommen.',
    orderNotFound: 'Bestelldetails wurden nicht gefunden. Bitte kontaktiere den Support.',
    loadingInfo: 'Lade Bestelldetails...',
    purchasedOn: 'Gekauft am',
    secureSsl: 'Sichere SSL-Verbindung',
    merchantOfRecord: 'Zahlungsabwickler: Stripe',
    backHome: 'Zurück zur Startseite',
    reportIssue: 'Problem melden',
    emailSubject: 'Freischaltung Download-Limit',
    supportLinkText: 'Support anschreiben',
    accessDenied: 'Fehler',
    tiktokNoticeTitle: 'Hinweis für TikTok-Browser',
    tiktokNoticeDesc: 'Downloads sind im TikTok-Browser blockiert: Tippe ganz oben rechts auf „...“ und wähle „In Browser öffnen“ (Safari / Chrome).',
    inAppNoticeTitle: 'Hinweis für In-App-Browser',
    inAppNoticeDesc: 'Falls Downloads nicht starten oder geblockt werden: Tippe oben rechts auf „...“ und wähle „In Browser öffnen“ (Safari / Chrome).',
    downloadSuccess: 'Download erfolgreich gestartet!',
    upsellUnlocked: 'Neue Arrangements freigeschaltet!',
    upsellProcessing: 'Zahlung wird verarbeitet – deine neuen Noten werden gleich freigeschaltet.',
    upsellPaymentFailed: 'Bundle-Zahlung konnte nicht abgeschlossen werden.',
    upsellBadge: '24H EXKLUSIV-DEAL',
    upsellIntro: '1–3 weitere Songs —',
    upsellIntroLimited: 'Bis zu {max} weitere Songs —',
    upsellStrong: '3 zum Preis von 2',
    upsellStrongLimited: 'Bundle-Rabatt aktiv',
    upsellFreeBadge: '1 SONG GRATIS',
    upsellCountdown: 'noch {h}h {m}m',
    upsellCountdownShort: 'noch {m}m {s}s',
    upsellCta: 'Angebot sichern',
  },
  fr: {
    title: 'Votre Pack Musical',
    subtitle: 'Accédez à vos partitions et outils de pratique. Enregistrez cette page si vous souhaitez y accéder plus tard.',
    orderNotFound: "Les détails de la commande n'ont pas pu être trouvés. Veuillez contacter le support.",
    loadingInfo: 'Chargement des détails de la commande...',
    purchasedOn: 'Acheté le',
    secureSsl: 'Connexion SSL Sécurisée',
    merchantOfRecord: 'Paiements traités par Stripe',
    backHome: "Retour à l'accueil",
    reportIssue: 'Signaler un problème',
    emailSubject: 'Réinitialiser la limite de téléchargement',
    supportLinkText: 'Contacter le support',
    accessDenied: 'Accès refusé',
    tiktokNoticeTitle: 'Navigateur TikTok',
    tiktokNoticeDesc: 'Les téléchargements sont bloqués dans le navigateur TikTok : appuyez sur « ... » tout en haut à droite et choisissez « Ouvrir dans le navigateur » (Safari / Chrome).',
    inAppNoticeTitle: 'Remarque pour le navigateur intégré',
    inAppNoticeDesc: 'Si les téléchargements ne démarrent pas : appuyez sur « ... » en haut à droite et sélectionnez « Ouvrir dans le navigateur » (Safari / Chrome).',
    downloadSuccess: 'Téléchargement démarré avec succès !',
    upsellUnlocked: 'Nouveaux arrangements débloqués !',
    upsellProcessing: 'Paiement en cours — vos partitions seront débloquées sous peu.',
    upsellPaymentFailed: 'Le paiement du pack a échoué.',
    upsellBadge: 'OFFRE LIMITÉE 24H',
    upsellIntro: '1 à 3 partitions en plus —',
    upsellIntroLimited: "Jusqu'à {max} partitions en plus —",
    upsellStrong: '3 pour le prix de 2',
    upsellStrongLimited: 'Tarif groupé actif',
    upsellFreeBadge: '1 OFFERTE',
    upsellCountdown: 'encore {h}h {m}m',
    upsellCountdownShort: 'encore {m}m {s}s',
    upsellCta: "Voir l'offre",
  },
  es: {
    title: 'Tu Paquete de Música',
    subtitle: 'Accede a tus partituras y herramientas de práctica. Guarda esta página si quieres acceder a ella más tarde.',
    orderNotFound: 'No se pudieron encontrar los detalles del pedido. Por favor, contacta con el soporte.',
    loadingInfo: 'Cargando detalles del pedido...',
    purchasedOn: 'Comprado el',
    secureSsl: 'Conexión SSL Segura',
    merchantOfRecord: 'Pagos procesados por Stripe',
    backHome: 'Volver al inicio',
    reportIssue: 'Reportar este problema',
    emailSubject: 'Restablecer límite de descarga',
    supportLinkText: 'Contactar al soporte',
    accessDenied: 'Acceso denegado',
    tiktokNoticeTitle: 'Navegador de TikTok',
    tiktokNoticeDesc: 'Las descargas están bloqueadas en el navegador de TikTok: toca "..." arriba a la derecha y selecciona "Abrir en el navegador" (Safari / Chrome).',
    inAppNoticeTitle: 'Aviso para el navegador integrado',
    inAppNoticeDesc: 'Si las descargas no se inician: toca "..." en la esquina superior derecha y selecciona "Abrir en el navegador" (Safari / Chrome).',
    downloadSuccess: '¡Descarga iniciada con éxito!',
    upsellUnlocked: '¡Nuevos arreglos desbloqueados!',
    upsellProcessing: 'El pago se está procesando — tus partituras se desbloquearán pronto.',
    upsellPaymentFailed: 'No se pudo completar el pago del paquete.',
    upsellBadge: 'OFERTA LIMITADA 24H',
    upsellIntro: 'Añade 1–3 partituras —',
    upsellIntroLimited: 'Añade hasta {max} partituras —',
    upsellStrong: '3 por el precio de 2',
    upsellStrongLimited: 'Descuento de paquete activo',
    upsellFreeBadge: '1 GRATIS',
    upsellCountdown: 'quedan {h}h {m}m',
    upsellCountdownShort: 'quedan {m}m {s}s',
    upsellCta: 'Ver oferta',
  },
  it: {
    title: 'Il tuo Pacchetto Musicale',
    subtitle: 'Accedi ai tuoi spartiti e strumenti di pratica. Salva questa pagina se desideri accedervi in seguito.',
    orderNotFound: "Impossibile trovare i dettagli dell'ordine. Contatta il supporto.",
    loadingInfo: "Caricamento dei dettagli dell'ordine...",
    purchasedOn: 'Acquistato il',
    secureSsl: 'Connessione SSL Sicura',
    merchantOfRecord: 'Pagamenti elaborati da Stripe',
    backHome: 'Torna alla home',
    reportIssue: 'Segnala questo problema',
    emailSubject: 'Ripristina limite di download',
    supportLinkText: 'Contatta il supporto',
    accessDenied: 'Accesso negato',
    tiktokNoticeTitle: 'Browser TikTok',
    tiktokNoticeDesc: 'I download sono bloccati nel browser TikTok: tocca "..." in alto a destra e seleziona "Apri nel browser" (Safari / Chrome).',
    inAppNoticeTitle: 'Avviso per il browser in-app',
    inAppNoticeDesc: 'Se i download non si avviano: tocca "..." in alto a destra e seleziona "Apri nel browser" (Safari / Chrome).',
    downloadSuccess: 'Download avviato con successo!',
    upsellUnlocked: 'Nuovi arrangiamenti sbloccati!',
    upsellProcessing: 'Pagamento in elaborazione — i nuovi spartiti saranno disponibili a breve.',
    upsellPaymentFailed: 'Impossibile completare il pagamento del bundle.',
    upsellBadge: 'OFFERTA LIMITATA 24H',
    upsellIntro: 'Aggiungi 1–3 spartiti —',
    upsellIntroLimited: 'Aggiungi fino a {max} spartiti —',
    upsellStrong: '3 al prezzo di 2',
    upsellStrongLimited: 'Sconto bundle attivo',
    upsellFreeBadge: '1 GRATIS',
    upsellCountdown: 'ancora {h}h {m}m',
    upsellCountdownShort: 'ancora {m}m {s}s',
    upsellCta: 'Vedi offerta',
  },
};

export default function OrderDetails({ onBack, language, showToast, hash }: OrderDetailsProps) {
  const [loading, setLoading] = useState(true);
  const [orderInfo, setOrderInfo] = useState<OrderInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activePracticeHash, setActivePracticeHash] = useState<string>(hash);
  const [upsellRemainingSec, setUpsellRemainingSec] = useState<number | null>(null);

  useEffect(() => {
    const u = orderInfo?.upsell;
    if (!u?.eligible) {
      setUpsellRemainingSec(null);
      return;
    }
    const computeSec = (): number => {
      if (u.expires_at) {
        const diff = Math.floor((new Date(u.expires_at).getTime() - Date.now()) / 1000);
        if (!Number.isNaN(diff)) return Math.max(0, diff);
      }
      return Math.max(0, u.remaining_seconds || 0);
    };
    setUpsellRemainingSec(computeSec());
    const timer = window.setInterval(() => {
      setUpsellRemainingSec(computeSec());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [orderInfo?.upsell?.eligible, orderInfo?.upsell?.expires_at, orderInfo?.upsell?.remaining_seconds]);

  const showToastRef = useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = ['de', 'en', 'fr', 'es', 'it'].includes(cleanLang) ? cleanLang : 'en';
  const t = translations[activeLang as keyof typeof translations];

  const orderNotFoundRef = useRef(t.orderNotFound);
  const upsellUnlockedRef = useRef(t.upsellUnlocked);
  const upsellProcessingRef = useRef(t.upsellProcessing);
  const upsellFailedRef = useRef(t.upsellPaymentFailed);
  const scrolledToUpsellHashRef = useRef(false);
  useEffect(() => {
    orderNotFoundRef.current = t.orderNotFound;
    upsellUnlockedRef.current = t.upsellUnlocked;
    upsellProcessingRef.current = t.upsellProcessing;
    upsellFailedRef.current = t.upsellPaymentFailed;
  }, [t.orderNotFound, t.upsellUnlocked, t.upsellProcessing, t.upsellPaymentFailed]);

  useEffect(() => {
    scrolledToUpsellHashRef.current = false;
  }, [hash]);

  useEffect(() => {
    if (loading || !orderInfo?.upsell?.eligible || scrolledToUpsellHashRef.current) return;
    if (typeof window === 'undefined' || window.location.hash !== '#upsell-section') return;
    scrolledToUpsellHashRef.current = true;
    const tId = window.setTimeout(() => {
      document.getElementById('upsell-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
    return () => window.clearTimeout(tId);
  }, [loading, orderInfo?.upsell?.eligible]);

  const formatOrderDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const localeTag =
        activeLang === 'de'
          ? 'de-DE'
          : activeLang === 'fr'
            ? 'fr-FR'
            : activeLang === 'es'
              ? 'es-ES'
              : activeLang === 'it'
                ? 'it-IT'
                : 'en-US';
      return date.toLocaleDateString(localeTag, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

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

  const fetchOrderDetails = useCallback(
    async (preferUpsell = false) => {
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/order/details?hash=${encodeURIComponent(hash)}`);
        if (res.ok) {
          const data: OrderInfo = await res.json();
          setOrderInfo(data);

          if (data.library_token) {
            try {
              localStorage.setItem('meloscribe_library_token', data.library_token);
            } catch {}
          }
          if (data.email) {
            try {
              localStorage.setItem('meloscribe_verified_email', String(data.email).trim().toLowerCase());
            } catch {}
          }

          const itemsList: PurchasedSongItem[] =
            data.items && data.items.length > 0
              ? data.items
              : [
                  {
                    song_name: data.song_name,
                    download_hash: hash,
                    download_count: data.download_count,
                    created_at: data.created_at,
                    rating: data.rating,
                    is_upsell: false,
                  },
                ];

          if (itemsList.length > 0) {
            if (preferUpsell) {
              const firstUpsell = itemsList.find((it) => it.is_upsell) || itemsList[1] || itemsList[0];
              setActivePracticeHash(firstUpsell.download_hash);
            } else {
              setActivePracticeHash((prev) =>
                prev && itemsList.some((it) => it.download_hash === prev)
                  ? prev
                  : itemsList[0].download_hash
              );
            }
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          setError(errData.error || orderNotFoundRef.current);
        }
      } catch (err) {
        console.error('Failed to load order details:', err);
        setError(orderNotFoundRef.current);
      } finally {
        setLoading(false);
      }
    },
    [hash, API_BASE]
  );

  useEffect(() => {
    let cancelled = false;
    const initLoad = async () => {
      setLoading(true);
      let cameFromUpsellRedirect = false;
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const upsellFlag = params.get('upsell');
        const paymentIntentId = params.get('payment_intent');
        const redirectStatus = params.get('redirect_status');

        if (upsellFlag === 'success') {
          try {
            if (redirectStatus === 'failed' || redirectStatus === 'canceled') {
              if (!cancelled) showToastRef.current(upsellFailedRef.current);
            } else if (paymentIntentId) {
              cameFromUpsellRedirect = true;
              const confirmRes = await fetch(`${API_BASE}/api/upsell/confirm`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  parent_hash: hash,
                  payment_intent_id: paymentIntentId,
                }),
              });
              if (!cancelled) {
                if (confirmRes.status === 202 || redirectStatus === 'processing') {
                  showToastRef.current(upsellProcessingRef.current);
                } else if (confirmRes.ok) {
                  showToastRef.current(upsellUnlockedRef.current);
                } else {
                  const errData = await confirmRes.json().catch(() => ({}));
                  showToastRef.current(errData.detail || errData.error || upsellFailedRef.current);
                }
              }
            }
          } catch (confirmErr) {
            console.warn('Upsell redirect confirmation failed:', confirmErr);
            if (!cancelled) showToastRef.current(upsellFailedRef.current);
          } finally {
            try {
              window.history.replaceState({}, '', `/order/${encodeURIComponent(hash)}`);
            } catch {}
          }
        }
      }
      if (!cancelled) {
        await fetchOrderDetails(cameFromUpsellRedirect);
      }
    };
    initLoad();
    return () => {
      cancelled = true;
    };
  }, [hash, API_BASE, fetchOrderDetails]);

  const handleUpdateItemCount = (itemHash: string, nextCount: number) => {
    setOrderInfo((prev) => {
      if (!prev) return null;
      const updateCount = (oldVal: number) => Math.max(oldVal, nextCount);
      const nextMainCount = itemHash === hash ? updateCount(prev.download_count) : prev.download_count;
      const nextItems = prev.items?.map((it) =>
        it.download_hash === itemHash ? { ...it, download_count: updateCount(it.download_count) } : it
      );
      return { ...prev, download_count: nextMainCount, items: nextItems };
    });
  };

  if (loading) {
    return (
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="w-8 h-8 text-neon-cyan animate-spin" />
          <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
            {t.loadingInfo}
          </span>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh] flex items-center justify-center">
        <div className="max-w-md w-full mx-auto text-center glass-card p-8 rounded-2xl border border-neon-pink/20 dark:border-neon-pink/30 bg-white/70 dark:bg-dark-800/80 backdrop-blur-md">
          <div className="inline-flex p-3 rounded-full bg-neon-pink/10 border border-neon-pink/20 mb-4">
            <AlertCircle className="w-8 h-8 text-neon-pink" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t.accessDenied}</h2>
          <p className="text-gray-550 dark:text-gray-400 text-sm mb-6">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-sm text-neon-cyan hover:text-neon-cyan/80 cursor-pointer transition-colors duration-300"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.backHome}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                openSupportModal({
                  category: 'bug',
                  errorContext: `OrderDetails error (${hash}): ${error}`,
                })
              }
              className="text-sm text-gray-300 hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
            >
              {t.reportIssue}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const orderItems: PurchasedSongItem[] = orderInfo
    ? orderInfo.items && orderInfo.items.length > 0
      ? orderInfo.items
      : [
          {
            song_name: orderInfo.song_name,
            download_hash: hash,
            download_count: orderInfo.download_count,
            created_at: orderInfo.created_at,
            rating: orderInfo.rating,
            is_upsell: false,
          },
        ]
    : [];

  const totalUpsellArrangements = (orderInfo?.upsell?.eligible_songs || []).reduce(
    (acc, s) => acc + (s.availableDifficulties?.length || 0),
    0
  );
  const maxBannerSelectable = Math.min(3, totalUpsellArrangements);

  const effectiveUpsellRemaining =
    upsellRemainingSec !== null
      ? upsellRemainingSec
      : orderInfo?.upsell?.expires_at
      ? Math.max(0, Math.floor((new Date(orderInfo.upsell.expires_at).getTime() - Date.now()) / 1000))
      : Math.max(0, orderInfo?.upsell?.remaining_seconds || 0);
  const showTopUpsellBanner = Boolean(
    orderInfo?.upsell?.eligible &&
      (orderInfo?.upsell?.eligible_songs?.length ?? 0) > 0 &&
      effectiveUpsellRemaining > 0
  );
  const formatBannerCountdown = (): string => {
    const h = Math.floor(effectiveUpsellRemaining / 3600);
    const m = Math.floor((effectiveUpsellRemaining % 3600) / 60);
    const s = effectiveUpsellRemaining % 60;
    if (h > 0) {
      return t.upsellCountdown.replace('{h}', String(h)).replace('{m}', String(m).padStart(2, '0'));
    }
    return t.upsellCountdownShort.replace('{m}', String(m)).replace('{s}', String(s).padStart(2, '0'));
  };

  return (
    <section className="relative pt-28 sm:pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh]">
      <div className="max-w-7xl w-full mx-auto space-y-8 md:space-y-10">
        {/* 1. Header Block + Single Deduplicated Order Meta Strip */}
        <div className="text-center">
          <div className="inline-flex p-3 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 mb-4 relative">
            <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
            <Music className="w-7 h-7 text-neon-cyan relative z-10" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2">
            {t.title}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm max-w-md mx-auto">
            {t.subtitle}
          </p>

          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-2 rounded-xl border border-gray-200/70 dark:border-white/10 bg-white/60 dark:bg-[#14141a]/80 backdrop-blur-md text-xs text-gray-600 dark:text-gray-300">
            {orderInfo?.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-neon-pink" />
                <span>{orderInfo.email}</span>
              </span>
            )}
            {orderInfo?.created_at && (
              <span className="text-gray-500 dark:text-gray-400">
                {t.purchasedOn} {formatOrderDate(orderInfo.created_at)}
              </span>
            )}
            <a
              href={`mailto:info@meloscribe.dev?subject=${encodeURIComponent(t.emailSubject)} - Order #${hash}`}
              className="text-neon-cyan hover:underline font-medium cursor-pointer"
            >
              {t.supportLinkText}
            </a>
          </div>
        </div>

        {/* Clickable Limited-Time 24h Deal Banner (3-for-2 Dual-Tone Conversion Banner) */}
        {showTopUpsellBanner && (
          <button
            id="upsell-top-banner"
            type="button"
            onClick={() => {
              document.getElementById('upsell-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full px-4 py-3 rounded-xl border border-pink-500/35 bg-gradient-to-r from-pink-500/15 via-[#0d1520] to-cyan-500/15 hover:border-cyan-400/70 shadow-[0_0_24px_rgba(236,72,153,0.12)] hover:shadow-[0_0_28px_rgba(34,211,238,0.2)] transition-all cursor-pointer text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2"
          >
            <span className="order-1 shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/50 text-[10px] sm:text-[11px] font-bold tracking-wide uppercase whitespace-nowrap">
              <Zap className="w-3 h-3 fill-current shrink-0" />
              <span>{t.upsellBadge}</span>
            </span>

            <span className="order-2 sm:order-3 ml-auto sm:ml-0 shrink-0 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-neon-cyan tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{formatBannerCountdown()}</span>
            </span>

            <span className="order-3 sm:order-2 basis-full sm:basis-auto sm:flex-1 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 min-w-0">
              <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <span className="text-xs sm:text-sm text-gray-200 leading-snug">
                  {maxBannerSelectable < 3
                    ? t.upsellIntroLimited.replace('{max}', String(maxBannerSelectable))
                    : t.upsellIntro}{' '}
                  <strong className="font-bold text-white">
                    {maxBannerSelectable < 3 ? t.upsellStrongLimited : t.upsellStrong}
                  </strong>
                </span>
                {maxBannerSelectable === 3 && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-400/15 text-cyan-200 border border-cyan-400/45 text-[10px] sm:text-[11px] font-bold tracking-wide whitespace-nowrap">
                    {t.upsellFreeBadge}
                  </span>
                )}
              </span>
              <span className="sm:hidden inline-flex items-center gap-1 text-xs font-bold text-neon-cyan shrink-0 ml-auto whitespace-nowrap">
                <span>{t.upsellCta}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </span>
            </span>

            <span className="hidden sm:inline-flex order-4 items-center gap-1 text-xs sm:text-sm font-bold text-neon-cyan shrink-0 whitespace-nowrap">
              <span>{t.upsellCta}</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </span>
          </button>
        )}

        {/* Social In-App Browser Warning Banner */}
        {/TikTok|ByteLocale|ByteFullApp|Instagram|FBAN|FBAV/i.test(navigator.userAgent) && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs sm:text-sm flex items-start gap-3">
            <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-500" />
            <div>
              <span className="font-bold block mb-1">
                {/TikTok|ByteLocale|ByteFullApp/i.test(navigator.userAgent)
                  ? t.tiktokNoticeTitle
                  : t.inAppNoticeTitle}
              </span>
              <span>
                {/TikTok|ByteLocale|ByteFullApp/i.test(navigator.userAgent)
                  ? t.tiktokNoticeDesc
                  : t.inAppNoticeDesc}
              </span>
            </div>
          </div>
        )}

        {/* Section 1: Song Cards with Inline Practice Studio Accordion */}
        <PurchasedSongsSection
          items={orderItems}
          activePracticeHash={activePracticeHash}
          onSelectPracticeHash={(nextHash) => setActivePracticeHash(nextHash)}
          onUpdateItemCount={handleUpdateItemCount}
          language={language}
          apiBase={API_BASE}
          showToast={showToast}
        />

        {/* Section 2: 24h Post-Purchase Upsell */}
        <PostPurchaseUpsell
          upsell={orderInfo?.upsell}
          parentHash={hash}
          language={language}
          apiBase={API_BASE}
          showToast={showToast}
          onSuccess={() => fetchOrderDetails(true)}
        />

        {/* Footer Support Info & Back Button */}
        <div className="pt-2">
          <div className="flex items-center justify-between px-4 text-[11px] text-gray-500 dark:text-gray-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-neon-cyan" /> {t.secureSsl}
            </span>
            <span>{t.merchantOfRecord}</span>
          </div>

          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-gray-550 dark:text-gray-400 hover:text-neon-cyan mx-auto mt-8 cursor-pointer transition-colors duration-300"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backHome}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

