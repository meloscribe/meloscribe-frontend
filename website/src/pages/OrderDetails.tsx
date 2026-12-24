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
    upsellProcessing: 'Payment is processing. Your new sheets will unlock shortly.',
    upsellPaymentFailed: 'Bundle payment could not be completed.',
    upsellBadge: 'LIMITED 24H DEAL',
    upsellIntro: 'Add 1–3 more sheets:',
    upsellIntroLimited: 'Add up to {max} more sheets:',
    upsellStrong: 'Get 3 for the price of 2',
    upsellStrongLimited: 'Bundle discount active',
    upsellFreeBadge: '1 SHEET FREE',
    upsellCountdown: '{h}h {m}m left',
    upsellCountdownShort: '{m}m {s}s left',
    upsellCta: 'Claim Deal',
  },
  de: {
    title: 'Dein Lernpaket',
    subtitle: 'Hier findest du deine Klaviernoten und Übungsdateien. Speichere dir den Link, damit du jederzeit zurückkommst.',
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
    tiktokNoticeDesc: 'Downloads sind im TikTok-Browser blockiert: Tippe ganz oben rechts auf „...“ und wähle „Im Browser öffnen“ (Safari / Chrome).',
    inAppNoticeTitle: 'Hinweis für In-App-Browser',
    inAppNoticeDesc: 'Falls Downloads nicht starten oder geblockt werden: Tippe oben rechts auf „...“ und wähle „Im Browser öffnen“ (Safari / Chrome).',
    downloadSuccess: 'Download erfolgreich gestartet!',
    upsellUnlocked: 'Neue Arrangements freigeschaltet!',
    upsellProcessing: 'Zahlung wird verarbeitet. Deine neuen Noten werden gleich freigeschaltet.',
    upsellPaymentFailed: 'Zahlung konnte nicht abgeschlossen werden.',
    upsellBadge: '24H-ANGEBOT',
    upsellIntro: '1–3 weitere Songs:',
    upsellIntroLimited: 'Bis zu {max} weitere Songs:',
    upsellStrong: '3 zum Preis von 2',
    upsellStrongLimited: 'Paket-Rabatt aktiv',
    upsellFreeBadge: '1 SONG GRATIS',
    upsellCountdown: 'noch {h}h {m}m',
    upsellCountdownShort: 'noch {m}m {s}s',
    upsellCta: 'Angebot ansehen',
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
    upsellProcessing: 'Paiement en cours. Vos partitions seront débloquées sous peu.',
    upsellPaymentFailed: 'Le paiement du pack a échoué.',
    upsellBadge: 'OFFRE LIMITÉE 24H',
    upsellIntro: '1 à 3 partitions en plus :',
    upsellIntroLimited: "Jusqu'à {max} partitions en plus :",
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
    upsellProcessing: 'El pago se está procesando. Tus partituras se desbloquearán pronto.',
    upsellPaymentFailed: 'No se pudo completar el pago del paquete.',
    upsellBadge: 'OFERTA LIMITADA 24H',
    upsellIntro: 'Añade 1–3 partituras:',
    upsellIntroLimited: 'Añade hasta {max} partituras:',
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
    upsellProcessing: 'Pagamento in elaborazione. I nuovi spartiti saranno disponibili a breve.',
    upsellPaymentFailed: 'Impossibile completare il pagamento del bundle.',
    upsellBadge: 'OFFERTA LIMITATA 24H',
    upsellIntro: 'Aggiungi 1–3 spartiti:',
    upsellIntroLimited: 'Aggiungi fino a {max} spartiti:',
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
      if (import.meta.env.DEV && hash.startsWith('demo-')) {
        const demoExpires = new Date(Date.now() + 23 * 3600 * 1000).toISOString();
        const primaryName = hash === 'demo-carol' ? 'Carol of the Bells' : 'Goodbye To A Lover Again';
        setOrderInfo({
          song_name: primaryName,
          email: 'demo@meloscribe.local',
          download_count: 1,
          created_at: new Date().toISOString(),
          rating: null,
          items: [
            {
              song_name: primaryName,
              download_hash: hash,
              download_count: 1,
              created_at: new Date().toISOString(),
              rating: null,
              is_upsell: false,
            },
            {
              song_name: 'Carol of the Bells',
              download_hash: 'demo-carol',
              download_count: 0,
              created_at: new Date().toISOString(),
              rating: null,
              is_upsell: true,
            },
          ],
          upsell: {
            eligible: true,
            expires_at: demoExpires,
            remaining_seconds: 23 * 3600,
            currency: 'eur',
            currency_symbol: '€',
            prefill_email: 'demo@meloscribe.local',
            tier_totals: { '1': 5, '2': 10, '3': 12 },
            regular_unit_price: 6,
            max_savings: 6,
            eligible_songs: [
              {
                id: 'demo-gb',
                title: 'Golden Brown',
                artist: 'The Stranglers',
                cover: '/sheet-previews/golden-brown.png',
                audioPreview: '/audio-previews/Golden Brown.mp3',
                hasEasy: true,
                availableDifficulties: ['Original', 'Easy'],
                pricing: {
                  Original: { regular: 6, upsell: 5 },
                  Easy: { regular: 6, upsell: 5 },
                },
              },
              {
                id: 'demo-idk',
                title: "I don't know",
                artist: 'Erika',
                cover: '/sheet-previews/i-dont-know.png',
                audioPreview: "/audio-previews/I don't know.mp3",
                hasEasy: true,
                availableDifficulties: ['Original', 'Easy'],
                pricing: {
                  Original: { regular: 6, upsell: 5 },
                  Easy: { regular: 6, upsell: 5 },
                },
              },
              {
                id: 'demo-its',
                title: 'In This Shirt',
                artist: 'The Irrepressibles',
                cover: '/sheet-previews/in-this-shirt.png',
                audioPreview: '/audio-previews/In This Shirt.mp3',
                hasEasy: false,
                availableDifficulties: ['Original'],
                pricing: {
                  Original: { regular: 6, upsell: 5 },
                },
              },
              {
                id: 'demo-wh',
                title: 'Wet Hands',
                artist: 'C418',
                cover: '/sheet-previews/wet-hands.png',
                audioPreview: '/audio-previews/Wet Hands.mp3',
                hasEasy: false,
                availableDifficulties: ['Original'],
                pricing: {
                  Original: { regular: 6, upsell: 5 },
                },
              },
            ],
          } as UpsellContextData,
        });
        setActivePracticeHash(preferUpsell ? 'demo-carol' : hash);
        setError(null);
        setLoading(false);
        return;
      }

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
      <section className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-5 py-20">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-steel" />
          <span className="text-[13px] text-muted">{t.loadingInfo}</span>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-5 py-20">
        <div
          className="w-full rounded-card border bg-surface p-8 text-center"
          style={{ borderColor: 'rgba(158, 79, 73, 0.42)' }}
        >
          <div className="mx-auto mb-4 inline-flex h-10 w-10 items-center justify-center rounded-btn bg-crimson/15">
            <AlertCircle className="h-5 w-5 text-crimson-light" />
          </div>
          <h2 className="font-display text-[28px] font-medium text-ivory">{t.accessDenied}</h2>
          <p className="mt-2 text-[13px] text-muted">{error}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-ivory transition-colors hover:text-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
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
              className="cursor-pointer text-[12.5px] text-muted underline underline-offset-4 transition-colors hover:text-ivory"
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
    <section className="mx-auto min-h-[80vh] max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="space-y-8 md:space-y-10">
        {/* Header Block */}
        <div
          className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end"
          style={{ borderColor: 'var(--ms-hairline)' }}
        >
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              <Music className="h-3.5 w-3.5 text-steel" />
              meloscribe
            </p>
            <h1 className="font-display mt-2 text-[36px] font-medium leading-tight text-ivory sm:text-[44px]">
              {t.title}
            </h1>
            <p className="mt-1.5 max-w-xl text-[13.5px] text-muted">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted">
            {orderInfo?.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-meta" />
                <span>{orderInfo.email}</span>
              </span>
            )}
            {orderInfo?.created_at && (
              <span className="tnum text-meta">
                {t.purchasedOn} {formatOrderDate(orderInfo.created_at)}
              </span>
            )}
            <a
              href={`mailto:info@meloscribe.dev?subject=${encodeURIComponent(t.emailSubject)} - Order #${hash}`}
              className="studio-link text-ivory hover:text-gold"
            >
              {t.supportLinkText}
            </a>
          </div>
        </div>

        {/* Limited-Time 24h Deal Banner */}
        {showTopUpsellBanner && (
          <button
            id="upsell-top-banner"
            type="button"
            onClick={() => {
              document.getElementById('upsell-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-card border bg-surface px-4 py-3 text-left transition-colors hover:border-gold/40 sm:flex-nowrap"
            style={{ borderColor: 'rgba(196, 164, 109, 0.22)' }}
          >
            <span className="order-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-badge bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
              <Zap className="h-3 w-3 shrink-0" />
              <span>{t.upsellBadge}</span>
            </span>

            <span className="tnum order-2 ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-gold sm:order-3 sm:ml-0">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{formatBannerCountdown()}</span>
            </span>

            <span className="order-3 flex min-w-0 basis-full flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 sm:order-2 sm:flex-1 sm:basis-auto">
              <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                <span>
                  {maxBannerSelectable < 3
                    ? t.upsellIntroLimited.replace('{max}', String(maxBannerSelectable))
                    : t.upsellIntro}{' '}
                  <strong className="font-semibold text-ivory">
                    {maxBannerSelectable < 3 ? t.upsellStrongLimited : t.upsellStrong}
                  </strong>
                </span>
                {maxBannerSelectable === 3 && (
                  <span className="whitespace-nowrap rounded-badge border border-gold/40 bg-sunken px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-gold">
                    {t.upsellFreeBadge}
                  </span>
                )}
              </span>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium text-ivory sm:hidden">
                <span>{t.upsellCta}</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
            </span>

            <span className="order-4 hidden shrink-0 items-center gap-1 whitespace-nowrap text-[12.5px] font-medium text-ivory sm:inline-flex">
              <span>{t.upsellCta}</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </span>
          </button>
        )}

        {/* Social In-App Browser Notice */}
        {/TikTok|ByteLocale|ByteFullApp|Instagram|FBAN|FBAV/i.test(navigator.userAgent) && (
          <div
            className="flex items-start gap-3 rounded-card border bg-surface p-4 text-[13px] text-muted"
            style={{ borderColor: 'rgba(196, 164, 109, 0.36)' }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <span className="mb-0.5 block font-medium text-ivory">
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

        <PurchasedSongsSection
          items={orderItems}
          activePracticeHash={activePracticeHash}
          onSelectPracticeHash={(nextHash) => setActivePracticeHash(nextHash)}
          onUpdateItemCount={handleUpdateItemCount}
          language={language}
          apiBase={API_BASE}
          showToast={showToast}
        />

        <PostPurchaseUpsell
          upsell={orderInfo?.upsell}
          parentHash={hash}
          language={language}
          apiBase={API_BASE}
          showToast={showToast}
          onSuccess={() => fetchOrderDetails(true)}
        />

        <div className="pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-meta">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-steel" /> {t.secureSsl}
            </span>
            <span>{t.merchantOfRecord}</span>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="mx-auto mt-8 flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backHome}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

