import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Library as LibraryIcon, Loader2, LogOut, Mail, Music, X } from 'lucide-react';
import PurchasedSongsSection, { PurchasedSongItem } from '../components/PurchasedSongsSection';
import { trackStudioEvent } from '../lib/outboundTracker';

interface ActiveLibraryUpsell {
  parent_hash: string;
  expires_at: string;
  remaining_seconds: number;
  max_selectable: number;
  currency_symbol?: string;
  tier_totals?: Record<string, number>;
}

interface LibraryProps {
  onBack: () => void;
  language: string;
  showToast: (message: string) => void;
}

const SESSION_STORAGE_KEY = 'meloscribe_library_session';
const LEGACY_TOKEN_STORAGE_KEY = 'meloscribe_library_token';

const translations = {
  en: {
    pageTitle: 'My Library',
    loginTitle: 'Your Sheet Music Library',
    loginSubtitle:
      'Enter the email from your purchase or free download to access all your sheets and the Practice Studio, no password needed.',
    emailPlaceholder: 'you@example.com',
    sendMagicLink: 'Send Access Link',
    sending: 'Sending...',
    sentMessage:
      'Check your inbox. If sheets were purchased or unlocked for free with this email, your 1-click access link is on the way. It stays valid for 2 hours, and once opened your browser stays signed in for 60 days.',
    sendAnother: 'Use a different email',
    loadingLibrary: 'Loading your sheet music library...',
    songCountOne: '1 arrangement',
    songCountMany: '{count} arrangements',
    signOut: 'Log out',
    emptyTitle: 'No sheets in your library yet',
    emptyDesc: 'Browse the catalog to grab your first piano arrangement.',
    browseCatalog: 'Browse Sheets',
    backHome: 'Back to Home',
    supportLink: 'Email support',
    invalidEmailErr: 'Please enter a valid email address.',
    requestErr: 'Could not send link right now. Please try again.',
    linkExpiredErr: 'This login link has expired or is invalid. Please request a new one below.',
    linkAlreadyUsedErr: 'This login link has already been used. Please request a fresh login link below.',
    studioHintText: 'Curious what piano, audio setup, or ear-training tools I use?',
    studioHintCta: 'Explore My Gear',
    upsellReminder3For2: '24h order bundle active: add 3 more sheets for the price of 2',
    upsellReminderLimited: '24h order bundle active: add up to {max} more sheets at a discount',
    upsellCountdownHours: '{h}h {m}m left',
    upsellCountdownMinutes: '{m}m left',
    upsellReminderCta: 'View offer',
    upsellReminderDismiss: 'Dismiss bundle reminder',
  },
  de: {
    pageTitle: 'Meine Bibliothek',
    loginTitle: 'Deine Noten-Bibliothek',
    loginSubtitle:
      'Gib die E-Mail-Adresse von deinem Kauf oder kostenlosen Download ein, um alle deine Noten und das Practice Studio ganz ohne Passwort zu öffnen.',
    emailPlaceholder: 'deine@email.de',
    sendMagicLink: 'Zugangslink senden',
    sending: 'Sende...',
    sentMessage:
      'Schau in dein Postfach. Falls mit dieser Adresse Noten gekauft oder kostenlos freigeschaltet wurden, ist dein Zugangslink unterwegs. Er gilt 2 Stunden, danach bleibst du auf diesem Gerät 60 Tage angemeldet.',
    sendAnother: 'Andere E-Mail-Adresse eingeben',
    loadingLibrary: 'Lade deine Noten-Bibliothek...',
    songCountOne: '1 Arrangement',
    songCountMany: '{count} Arrangements',
    signOut: 'Abmelden',
    emptyTitle: 'Noch keine Noten in deiner Bibliothek',
    emptyDesc: 'Entdecke den Katalog und hol dir dein erstes Klavier-Arrangement.',
    browseCatalog: 'Noten entdecken',
    backHome: 'Zurück zur Startseite',
    supportLink: 'Support anschreiben',
    invalidEmailErr: 'Bitte gib eine gültige E-Mail-Adresse ein.',
    requestErr: 'Link konnte gerade nicht gesendet werden. Bitte versuche es erneut.',
    linkExpiredErr: 'Dieser Anmelde-Link ist abgelaufen oder ungültig. Fordere unten einfach einen neuen an.',
    linkAlreadyUsedErr: 'Dieser Anmelde-Link wurde bereits verwendet. Fordere unten einen frischen Link an.',
    studioHintText: 'Neugierig, welches Klavier, Audio-Setup oder Gehörbildungs-Tool ich nutze?',
    studioHintCta: 'Mein Equipment ansehen',
    upsellReminder3For2: '24h-Angebot aktiv: 3 weitere Songs zum Preis von 2',
    upsellReminderLimited: '24h-Angebot aktiv: bis zu {max} weitere Songs zum Vorteilspreis',
    upsellCountdownHours: 'noch {h}h {m}m',
    upsellCountdownMinutes: 'noch {m}m',
    upsellReminderCta: 'Angebot ansehen',
    upsellReminderDismiss: 'Hinweis ausblenden',
  },
  fr: {
    pageTitle: 'Ma Bibliothèque',
    loginTitle: 'Votre Bibliothèque Musicale',
    loginSubtitle:
      'Entrez l’e-mail utilisé lors de votre achat ou téléchargement gratuit pour accéder à toutes vos partitions et au Practice Studio, sans mot de passe.',
    emailPlaceholder: 'vous@exemple.com',
    sendMagicLink: 'Envoyer le lien d’accès',
    sending: 'Envoi...',
    sentMessage:
      'Vérifiez votre boîte de réception. Si des partitions ont été achetées ou débloquées gratuitement avec cet e-mail, votre lien d’accès en 1 clic est en route. Ce lien est valable 2 heures, puis votre navigateur reste connecté 60 jours.',
    sendAnother: 'Utiliser un autre e-mail',
    loadingLibrary: 'Chargement de votre bibliothèque...',
    songCountOne: '1 arrangement',
    songCountMany: '{count} arrangements',
    signOut: 'Déconnexion',
    emptyTitle: 'Aucune partition pour le moment',
    emptyDesc: 'Parcourez le catalogue pour obtenir votre premier arrangement piano.',
    browseCatalog: 'Voir les partitions',
    backHome: "Retour à l'accueil",
    supportLink: 'Contacter le support',
    invalidEmailErr: 'Veuillez entrer une adresse e-mail valide.',
    requestErr: "Impossible d'envoyer le lien pour le moment. Veuillez réessayer.",
    linkExpiredErr: 'Ce lien de connexion a expiré ou est invalide. Demandez-en un nouveau ci-dessous.',
    linkAlreadyUsedErr: 'Ce lien de connexion a déjà été utilisé. Veuillez demander un nouveau lien ci-dessous.',
    studioHintText: 'Curieux de découvrir mon piano, mon setup audio ou mes outils d’oreille musicale ?',
    studioHintCta: 'Voir mon matériel',
    upsellReminder3For2: 'Offre 24h active : 3 partitions en plus pour le prix de 2',
    upsellReminderLimited: "Offre 24h active : jusqu'à {max} partitions en plus à tarif réduit",
    upsellCountdownHours: 'encore {h}h {m}m',
    upsellCountdownMinutes: 'encore {m}m',
    upsellReminderCta: "Voir l'offre",
    upsellReminderDismiss: 'Masquer le rappel',
  },
  es: {
    pageTitle: 'Mi Biblioteca',
    loginTitle: 'Tu Biblioteca de Partituras',
    loginSubtitle:
      'Introduce el correo usado en tu compra o descarga gratuita para acceder a todas tus partituras y al Practice Studio, sin contraseña.',
    emailPlaceholder: 'tu@ejemplo.com',
    sendMagicLink: 'Enviar enlace de acceso',
    sending: 'Enviando...',
    sentMessage:
      'Revisa tu correo. Si se compraron o desbloquearon partituras gratis con esta dirección, tu enlace de acceso en 1 clic ya está en camino. Es válido durante 2 horas y luego permanecerás conectado 60 días en este dispositivo.',
    sendAnother: 'Usar otro correo',
    loadingLibrary: 'Cargando tu biblioteca de partituras...',
    songCountOne: '1 arreglo',
    songCountMany: '{count} arreglos',
    signOut: 'Cerrar sesión',
    emptyTitle: 'Aún no hay partituras en tu biblioteca',
    emptyDesc: 'Explora el catálogo para conseguir tu primer arreglo de piano.',
    browseCatalog: 'Explorar partituras',
    backHome: 'Volver al inicio',
    supportLink: 'Contactar soporte',
    invalidEmailErr: 'Por favor, introduce un correo electrónico válido.',
    requestErr: 'No se pudo enviar el enlace ahora mismo. Inténtalo de nuevo.',
    linkExpiredErr: 'Este enlace de acceso ha caducado o no es válido. Solicita uno nuevo abajo.',
    linkAlreadyUsedErr: 'Este enlace de acceso ya se ha utilizado. Solicita un enlace nuevo abajo.',
    studioHintText: '¿Tienes curiosidad por el piano, setup de audio o herramientas de oído que uso?',
    studioHintCta: 'Ver mi equipo',
    upsellReminder3For2: 'Paquete 24h activo: 3 partituras más al precio de 2',
    upsellReminderLimited: 'Paquete 24h activo: hasta {max} partituras más con descuento',
    upsellCountdownHours: 'quedan {h}h {m}m',
    upsellCountdownMinutes: 'quedan {m}m',
    upsellReminderCta: 'Ver oferta',
    upsellReminderDismiss: 'Ocultar aviso',
  },
  it: {
    pageTitle: 'La mia libreria',
    loginTitle: 'La tua Libreria di Spartiti',
    loginSubtitle:
      'Inserisci l’email usata per il tuo acquisto o download gratuito per accedere a tutti i tuoi spartiti e al Practice Studio, senza password.',
    emailPlaceholder: 'tu@esempio.com',
    sendMagicLink: 'Invia link di accesso',
    sending: 'Invio...',
    sentMessage:
      'Controlla la tua casella di posta. Se sono stati acquistati o sbloccati spartiti gratuitamente con questa email, il tuo link di accesso con 1 clic è in arrivo. Resta valido per 2 ore e poi il tuo browser rimarrà connesso per 60 giorni.',
    sendAnother: 'Usa un’altra email',
    loadingLibrary: 'Caricamento della tua libreria...',
    songCountOne: '1 arrangiamento',
    songCountMany: '{count} arrangiamenti',
    signOut: 'Esci',
    emptyTitle: 'Nessuno spartito nella tua libreria',
    emptyDesc: 'Sfoglia il catalogo per ottenere il tuo primo arrangiamento per pianoforte.',
    browseCatalog: 'Sfoglia spartiti',
    backHome: 'Torna alla home',
    supportLink: 'Contatta supporto',
    invalidEmailErr: 'Inserisci un indirizzo email valido.',
    requestErr: 'Impossibile inviare il link in questo momento. Riprova.',
    linkExpiredErr: 'Questo link di accesso è scaduto o non è valido. Richiedine uno nuovo qui sotto.',
    linkAlreadyUsedErr: 'Questo link di accesso è già stato utilizzato. Richiedi un nuovo link qui sotto.',
    studioHintText: 'Curioso di scoprire il piano, il setup audio e gli strumenti per l’orecchio che uso?',
    studioHintCta: 'Scopri la mia attrezzatura',
    upsellReminder3For2: 'Bundle 24h attivo: 3 spartiti in più al prezzo di 2',
    upsellReminderLimited: 'Bundle 24h attivo: fino a {max} spartiti in più scontati',
    upsellCountdownHours: 'ancora {h}h {m}m',
    upsellCountdownMinutes: 'ancora {m}m',
    upsellReminderCta: 'Vedi offerta',
    upsellReminderDismiss: 'Nascondi promemoria',
  },
};

export default function Library({ onBack, language, showToast }: LibraryProps) {
  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = (['de', 'en', 'fr', 'es', 'it'].includes(cleanLang)
    ? cleanLang
    : 'en') as keyof typeof translations;
  const t = translations[activeLang];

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

  const [loading, setLoading] = useState<boolean>(true);
  const [libraryEmail, setLibraryEmail] = useState<string | null>(null);
  const [items, setItems] = useState<PurchasedSongItem[]>([]);
  const [activePracticeHash, setActivePracticeHash] = useState<string>('');
  const [activeUpsell, setActiveUpsell] = useState<ActiveLibraryUpsell | null>(null);
  const [upsellRemainingSec, setUpsellRemainingSec] = useState<number>(0);
  const [upsellDismissed, setUpsellDismissed] = useState<boolean>(false);

  const [emailInput, setEmailInput] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [linkSent, setLinkSent] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const exchangedTokenRef = useRef<string | null>(null);

  const loadLibraryWithToken = useCallback(
    async (token: string) => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/library/${encodeURIComponent(token)}`);
        if (!res.ok) {
          try {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
          } catch {}
          setLibraryEmail(null);
          setItems([]);
          setActiveUpsell(null);
          return;
        }
        const data = await res.json();
        const loadedItems: PurchasedSongItem[] = Array.isArray(data?.items) ? data.items : [];
        const resolvedEmail = data?.email || null;
        setLibraryEmail(resolvedEmail);
        if (resolvedEmail) {
          try {
            localStorage.setItem('meloscribe_verified_email', String(resolvedEmail).trim().toLowerCase());
          } catch {}
        }
        setItems(loadedItems);
        const upsellData: ActiveLibraryUpsell | null =
          data?.active_upsell && data.active_upsell.parent_hash ? data.active_upsell : null;
        setActiveUpsell(upsellData);
        if (upsellData) {
          try {
            setUpsellDismissed(
              sessionStorage.getItem(`meloscribe_lib_upsell_dismissed_${upsellData.parent_hash}`) === '1'
            );
          } catch {
            setUpsellDismissed(false);
          }
          const initialSec = upsellData.expires_at
            ? Math.max(0, Math.floor((new Date(upsellData.expires_at).getTime() - Date.now()) / 1000))
            : Math.max(0, upsellData.remaining_seconds || 0);
          setUpsellRemainingSec(initialSec);
        } else {
          setUpsellDismissed(false);
          setUpsellRemainingSec(0);
        }
        if (loadedItems.length > 0) {
          setActivePracticeHash((prev) =>
            prev && loadedItems.some((it) => it.download_hash === prev)
              ? prev
              : loadedItems[0].download_hash
          );
        }
      } catch {
        setLibraryEmail(null);
        setItems([]);
        setActiveUpsell(null);
      } finally {
        setLoading(false);
      }
    },
    [API_BASE]
  );

  useEffect(() => {
    if (!activeUpsell || upsellDismissed) return;
    const updateCountdown = () => {
      const next = activeUpsell.expires_at
        ? Math.max(0, Math.floor((new Date(activeUpsell.expires_at).getTime() - Date.now()) / 1000))
        : Math.max(0, upsellRemainingSec - 15);
      setUpsellRemainingSec(next);
    };
    const timer = window.setInterval(updateCountdown, 15000);
    return () => window.clearInterval(timer);
  }, [activeUpsell, upsellDismissed, upsellRemainingSec]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);

    if (import.meta.env.DEV && params.get('demo') === '1') {
      const demoExpires = new Date(Date.now() + 23 * 3600 * 1000).toISOString();
      setLibraryEmail('demo@meloscribe.local');
      setItems([
        {
          song_name: 'Carol of the Bells',
          download_hash: 'demo-carol',
          download_count: 1,
          created_at: new Date().toISOString(),
          rating: null,
          is_upsell: false,
        },
        {
          song_name: 'Goodbye To A Lover Again',
          download_hash: 'demo-goodbye',
          download_count: 0,
          created_at: new Date().toISOString(),
          rating: null,
          is_upsell: false,
        },
        {
          song_name: 'Floating in Reverie',
          download_hash: 'demo-floating',
          download_count: 0,
          created_at: new Date().toISOString(),
          rating: null,
          is_upsell: false,
        },
      ]);
      setActivePracticeHash('demo-carol');
      setActiveUpsell({
        parent_hash: 'demo-goodbye',
        expires_at: demoExpires,
        remaining_seconds: 23 * 3600,
        max_selectable: 3,
        currency_symbol: '€',
        tier_totals: { '1': 4, '2': 7, '3': 8 },
      });
      setUpsellRemainingSec(23 * 3600);
      setUpsellDismissed(false);
      setLoading(false);
      return;
    }

    const urlToken = (params.get('token') || '').trim();

    if (urlToken) {
      if (exchangedTokenRef.current === urlToken) {
        return;
      }
      exchangedTokenRef.current = urlToken;
      try {
        window.history.replaceState({}, '', '/library');
      } catch {}

      const exchangeAndLoad = async () => {
        setLoading(true);
        setFormError(null);
        setLinkSent(false);
        try {
          const exRes = await fetch(`${API_BASE}/api/library/exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: urlToken }),
          });
          const exData = await exRes.json().catch(() => ({}));
          if (!exRes.ok || !exData?.session_token) {
            try {
              localStorage.removeItem(SESSION_STORAGE_KEY);
              localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
            } catch {}
            const isAlreadyUsed = exRes.status === 410 || exData?.detail === 'link_already_used';
            setFormError(isAlreadyUsed ? t.linkAlreadyUsedErr : t.linkExpiredErr);
            setLibraryEmail(null);
            setItems([]);
            setActiveUpsell(null);
            setLoading(false);
            return;
          }

          try {
            localStorage.setItem(SESSION_STORAGE_KEY, exData.session_token);
            localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
            if (exData.email) {
              localStorage.setItem('meloscribe_verified_email', String(exData.email).trim().toLowerCase());
            }
          } catch {}

          await loadLibraryWithToken(exData.session_token);
        } catch {
          try {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
          } catch {}
          setFormError(t.linkExpiredErr);
          setLibraryEmail(null);
          setItems([]);
          setActiveUpsell(null);
          setLoading(false);
        }
      };

      exchangeAndLoad();
      return;
    }

    let storedSession: string | null = null;
    try {
      storedSession =
        localStorage.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(LEGACY_TOKEN_STORAGE_KEY);
    } catch {}

    if (storedSession) {
      loadLibraryWithToken(storedSession);
    } else {
      setLoading(false);
    }
  }, [API_BASE, loadLibraryWithToken, t.linkAlreadyUsedErr, t.linkExpiredErr]);

  const handleRequestMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed || !trimmed.includes('@') || !trimmed.split('@')[1]?.includes('.')) {
      setFormError(t.invalidEmailErr);
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/library/request-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, locale: activeLang }),
      });
      if (!res.ok) {
        setFormError(t.requestErr);
        return;
      }
      setLinkSent(true);
    } catch {
      setFormError(t.requestErr);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = () => {
    let existingSession: string | null = null;
    try {
      existingSession =
        localStorage.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(LEGACY_TOKEN_STORAGE_KEY);
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
      localStorage.removeItem('meloscribe_verified_email');
    } catch {}
    if (existingSession) {
      fetch(`${API_BASE}/api/library/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_token: existingSession }),
        keepalive: true,
      }).catch(() => {});
    }
    setLibraryEmail(null);
    setItems([]);
    setActivePracticeHash('');
    setActiveUpsell(null);
    setUpsellDismissed(false);
    setUpsellRemainingSec(0);
    setLinkSent(false);
    setFormError(null);
  };

  const handleUpdateItemCount = (itemHash: string, nextCount: number) => {
    setItems((prev) =>
      prev.map((it) =>
        it.download_hash === itemHash
          ? { ...it, download_count: Math.max(it.download_count, nextCount) }
          : it
      )
    );
  };

  if (loading) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-5 py-20">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-steel" />
          <span className="text-[13px] text-muted">{t.loadingLibrary}</span>
        </div>
      </section>
    );
  }

  // Unauthenticated view: calm editorial magic-link card
  if (!libraryEmail) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-5 py-16 sm:py-24">
        <div className="w-full text-center">
          <div
            className="mx-auto mb-6 inline-flex h-12 w-12 items-center justify-center rounded-btn border bg-surface"
            style={{ borderColor: 'rgba(126, 166, 204, 0.32)' }}
          >
            <LibraryIcon className="h-5 w-5 text-[#92B0CE]" strokeWidth={1.7} />
          </div>
          <h1 className="font-display text-[36px] font-medium leading-tight text-ivory sm:text-[42px]">
            {t.loginTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">{t.loginSubtitle}</p>
        </div>

        <div
          className="mx-auto mt-8 w-full max-w-md rounded-card border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6"
        >
          {linkSent ? (
            <div className="space-y-4 text-center">
              <div
                className="flex items-start gap-3 rounded-btn border bg-sunken p-4 text-left"
                style={{ borderColor: 'rgba(72, 137, 109, 0.45)' }}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-light" />
                <p className="text-[13px] leading-relaxed text-ivory">{t.sentMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLinkSent(false);
                  setEmailInput('');
                }}
                className="studio-link cursor-pointer text-[12px] text-muted hover:text-ivory"
              >
                {t.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleRequestMagicLink} className="space-y-3">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-meta" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="studio-input h-11 w-full pl-10 pr-4 text-[13.5px]"
                />
              </div>

              {formError && <p className="px-0.5 text-[12px] text-crimson-light">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="group inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-btn bg-[#EDE8DD] px-4 text-[13.5px] font-medium text-[#111215] transition-colors duration-200 hover:bg-[#F5F1E8] focus:outline-none focus-visible:ring-1 focus-visible:ring-gold disabled:opacity-50"
              >
                <span>{submitting ? t.sending : t.sendMagicLink}</span>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                )}
              </button>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-8 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.backHome}</span>
        </button>
      </section>
    );
  }

  const songCountLabel =
    items.length === 1
      ? t.songCountOne
      : t.songCountMany.replace('{count}', String(items.length));

  const showSubtleUpsell = Boolean(
    activeUpsell &&
      !upsellDismissed &&
      upsellRemainingSec > 0 &&
      activeUpsell.max_selectable >= 1
  );

  const formatSubtleCountdown = (): string => {
    const h = Math.floor(upsellRemainingSec / 3600);
    const m = Math.max(1, Math.floor((upsellRemainingSec % 3600) / 60));
    if (h > 0) {
      return t.upsellCountdownHours.replace('{h}', String(h)).replace('{m}', String(m).padStart(2, '0'));
    }
    return t.upsellCountdownMinutes.replace('{m}', String(m));
  };

  // Authenticated view: shared PurchasedSongsSection + PracticePlayground inside uniform max-w-7xl layout
  return (
    <section className="mx-auto min-h-[80vh] max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="space-y-6 md:space-y-8">
        <div
          className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end"
          style={{ borderColor: 'var(--ms-hairline)' }}
        >
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              meloscribe
            </p>
            <h1 className="font-display mt-2 text-[36px] font-medium leading-tight text-ivory sm:text-[42px]">
              {t.pageTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 shrink-0 text-meta" />
              <span className="truncate">{libraryEmail}</span>
            </span>
            <span className="text-meta">·</span>
            <span className="tnum font-medium text-gold">{songCountLabel}</span>
            <span className="text-meta">·</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-muted transition-colors hover:text-ivory"
            >
              <LogOut className="h-3 w-3" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>

        {/* Subtle 24h Order Bundle Reminder */}
        {showSubtleUpsell && activeUpsell && (
          <div
            id="library-upsell-reminder"
            className="flex items-center justify-between gap-3 rounded-card border bg-surface px-4 py-2.5 text-[12.5px] text-muted"
            style={{ borderColor: 'rgba(196, 164, 109, 0.22)' }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span className="truncate text-ivory">
                {activeUpsell.max_selectable >= 3
                  ? t.upsellReminder3For2
                  : t.upsellReminderLimited.replace('{max}', String(activeUpsell.max_selectable))}
              </span>
              <span className="hidden shrink-0 text-meta sm:inline">·</span>
              <span className="tnum hidden shrink-0 whitespace-nowrap text-[11.5px] text-muted sm:inline">
                {formatSubtleCountdown()}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <a
                href={`/order/${encodeURIComponent(activeUpsell.parent_hash)}#upsell-section`}
                onClick={(e) => {
                  e.preventDefault();
                  const targetUrl = `/order/${encodeURIComponent(activeUpsell.parent_hash)}#upsell-section`;
                  window.history.pushState(null, '', targetUrl);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap font-medium text-gold transition-colors hover:text-gold-hover"
              >
                <span>{t.upsellReminderCta}</span>
                <ArrowRight className="h-3 w-3" />
              </a>
              <button
                type="button"
                aria-label={t.upsellReminderDismiss}
                title={t.upsellReminderDismiss}
                onClick={() => {
                  setUpsellDismissed(true);
                  try {
                    sessionStorage.setItem(
                      `meloscribe_lib_upsell_dismissed_${activeUpsell.parent_hash}`,
                      '1'
                    );
                  } catch {}
                }}
                className="cursor-pointer rounded p-0.5 text-meta transition-colors hover:text-ivory"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div
            className="rounded-card border bg-surface px-6 py-12 text-center"
            style={{ borderColor: 'var(--ms-hairline)' }}
          >
            <Music className="mx-auto mb-3 h-6 w-6 text-meta" strokeWidth={1.5} />
            <h2 className="font-display text-[26px] font-medium text-ivory">{t.emptyTitle}</h2>
            <p className="mt-1.5 text-[13.5px] text-muted">{t.emptyDesc}</p>
            <a
              href="/sheets"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState(null, '', '/sheets');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="studio-btn-cream mt-5 h-10 px-5 text-[13px]"
            >
              {t.browseCatalog}
            </a>
          </div>
        ) : (
          <PurchasedSongsSection
            items={items}
            activePracticeHash={activePracticeHash}
            onSelectPracticeHash={(nextHash) => setActivePracticeHash(nextHash)}
            onUpdateItemCount={handleUpdateItemCount}
            language={language}
            apiBase={API_BASE}
            showToast={showToast}
          />
        )}

        {/* Quiet Studio Setup Link */}
        <div
          id="library-studio-hint"
          className="flex flex-col justify-between gap-2.5 rounded-card border bg-surface px-5 py-3.5 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--ms-hairline)' }}
        >
          <div className="flex items-center gap-2.5 text-[13px] text-muted">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-steel" aria-hidden="true" />
            <span>{t.studioHintText}</span>
          </div>
          <a
            href="/setup?src=library"
            onClick={(e) => {
              e.preventDefault();
              trackStudioEvent({
                event_type: 'node_inspect',
                item_slug: 'library_teaser',
                active_mode: 'full_setup',
                source_page: '/library',
              });
              window.history.pushState(null, '', '/setup?src=library');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-end whitespace-nowrap text-[12.5px] font-medium text-ivory transition-colors hover:text-gold sm:self-auto"
          >
            <span>{t.studioHintCta}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="flex items-center justify-center pt-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backHome}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
