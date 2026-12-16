import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Library as LibraryIcon, Loader2, LogOut, Mail, Music, Send, X } from 'lucide-react';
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
      'Enter the email you used at checkout to access all your sheets and the Practice Studio, no password needed.',
    emailPlaceholder: 'you@example.com',
    sendMagicLink: 'Send Magic Link',
    sending: 'Sending...',
    sentMessage:
      'Check your inbox. If you have purchased sheets with this email, your 1-click access link is on the way. It stays valid for 2 hours, and once opened your browser stays signed in for 60 days.',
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
      'Gib die E-Mail-Adresse von deinem Kauf ein, um alle deine Noten und das Practice Studio ganz ohne Passwort zu öffnen.',
    emailPlaceholder: 'deine@email.de',
    sendMagicLink: 'Magic Link senden',
    sending: 'Sende...',
    sentMessage:
      'Prüfe dein Postfach. Falls zu dieser E-Mail-Adresse Noten gekauft wurden, ist dein 1-Klick-Zugangslink unterwegs. Der Link ist 2 Stunden gültig; danach bleibst du auf diesem Gerät 60 Tage angemeldet.',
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
    studioHintText: 'Neugierig, welches Piano, Audio-Setup oder Gehörbildungs-Tool ich nutze?',
    studioHintCta: 'Mein Equipment ansehen',
    upsellReminder3For2: '24h-Bestell-Bundle aktiv: 3 weitere Songs zum Preis von 2',
    upsellReminderLimited: '24h-Bestell-Bundle aktiv: bis zu {max} weitere Songs reduziert',
    upsellCountdownHours: 'noch {h}h {m}m',
    upsellCountdownMinutes: 'noch {m}m',
    upsellReminderCta: 'Angebot ansehen',
    upsellReminderDismiss: 'Bundle-Hinweis ausblenden',
  },
  fr: {
    pageTitle: 'Ma Bibliothèque',
    loginTitle: 'Votre Bibliothèque Musicale',
    loginSubtitle:
      'Entrez l’e-mail utilisé lors de votre achat pour accéder à toutes vos partitions et au Practice Studio, sans mot de passe.',
    emailPlaceholder: 'vous@exemple.com',
    sendMagicLink: 'Envoyer le lien magique',
    sending: 'Envoi...',
    sentMessage:
      'Vérifiez votre boîte de réception. Si vous avez acheté des partitions avec cet e-mail, votre lien d’accès en 1 clic est en route. Ce lien est valable 2 heures, puis votre navigateur reste connecté 60 jours.',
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
      'Introduce el correo usado en tu compra para acceder a todas tus partituras y al Practice Studio, sin contraseña.',
    emailPlaceholder: 'tu@ejemplo.com',
    sendMagicLink: 'Enviar Magic Link',
    sending: 'Enviando...',
    sentMessage:
      'Revisa tu correo. Si compraste partituras con esta dirección, tu enlace de acceso en 1 clic ya está en camino. Es válido durante 2 horas y luego permanecerás conectado 60 días en este dispositivo.',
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
      'Inserisci l’email usata al momento dell’acquisto per accedere a tutti i tuoi spartiti e al Practice Studio, senza password.',
    emailPlaceholder: 'tu@esempio.com',
    sendMagicLink: 'Invia Magic Link',
    sending: 'Invio...',
    sentMessage:
      'Controlla la tua casella di posta. Se hai acquistato spartiti con questa email, il tuo link di accesso con 1 clic è in arrivo. Resta valido per 2 ore e poi il tuo browser rimarrà connesso per 60 giorni.',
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
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="w-8 h-8 text-neon-cyan animate-spin" />
          <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
            {t.loadingLibrary}
          </span>
        </div>
      </section>
    );
  }

  // Unauthenticated view: clean Magic-Link access card
  if (!libraryEmail) {
    return (
      <section className="relative pt-28 sm:pt-36 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh] flex items-center justify-center">
        <div className="max-w-md w-full mx-auto">
          <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white/80 dark:bg-[#111117]/90 backdrop-blur-xl p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.45)] text-center">
            <div className="inline-flex p-3.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/25 mb-5 relative">
              <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
              <LibraryIcon className="w-7 h-7 text-neon-cyan relative z-10" />
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2.5">
              {t.loginTitle}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm leading-relaxed mb-6">
              {t.loginSubtitle}
            </p>

            {linkSent ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-[#00f5ff]/30 bg-[#00f5ff]/10 text-left flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#00f5ff] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-100 leading-relaxed">
                    {t.sentMessage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLinkSent(false);
                    setEmailInput('');
                  }}
                  className="text-xs text-gray-400 hover:text-[#00f5ff] transition-colors cursor-pointer"
                >
                  {t.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestMagicLink} className="space-y-3 text-left">
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-white/15 bg-white/90 dark:bg-[#09090d]/90 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:border-[#00f5ff] transition-colors"
                  />
                </div>

                {formError && <p className="text-xs text-neon-pink px-1">{formError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#00f5ff] to-[#38bdf8] text-black font-bold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer shadow-[0_0_20px_rgba(0,245,255,0.28)]"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{submitting ? t.sending : t.sendMagicLink}</span>
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-neon-cyan mx-auto mt-8 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backHome}</span>
          </button>
        </div>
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
    <section className="relative pt-20 sm:pt-28 pb-16 sm:pb-20 px-3 sm:px-6 lg:px-8 min-h-[85vh]">
      <div className="max-w-7xl w-full mx-auto space-y-5 md:space-y-8">
        {/* Compact Library Header */}
        <div className="text-center">
          <div className="inline-flex p-2.5 sm:p-3 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 mb-2.5 sm:mb-3.5 relative">
            <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
            <Music className="w-6 h-6 sm:w-7 sm:h-7 text-neon-cyan relative z-10" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-2.5">
            {t.pageTitle}
          </h1>

          <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-4 py-2 rounded-xl border border-gray-200/70 dark:border-white/10 bg-white/60 dark:bg-[#14141a]/80 backdrop-blur-md text-xs text-gray-600 dark:text-gray-300 max-w-full">
            <span className="inline-flex items-center gap-1.5 font-medium max-w-full min-w-0">
              <Mail className="w-3.5 h-3.5 text-neon-pink shrink-0" />
              <span className="truncate">{libraryEmail}</span>
            </span>
            <span className="hidden sm:inline text-gray-500">·</span>
            <div className="inline-flex items-center gap-2.5 shrink-0">
              <span className="text-[#00f5ff] font-semibold tabular-nums">{songCountLabel}</span>
              <span className="text-gray-500">·</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3 h-3" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Subtle Non-Intrusive 24h Order Bundle Reminder */}
        {showSubtleUpsell && activeUpsell && (
          <div
            id="library-upsell-reminder"
            className="rounded-xl border border-gray-200/75 dark:border-white/10 bg-white/75 dark:bg-[#0d121a]/80 backdrop-blur-md px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs text-gray-700 dark:text-gray-300 hover:border-[#00f5ff]/35 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-3.5 h-3.5 text-[#00f5ff] shrink-0" />
              <span className="truncate">
                {activeUpsell.max_selectable >= 3
                  ? t.upsellReminder3For2
                  : t.upsellReminderLimited.replace('{max}', String(activeUpsell.max_selectable))}
              </span>
              <span className="hidden sm:inline text-gray-500 shrink-0">·</span>
              <span className="hidden sm:inline text-[11px] text-gray-400 tabular-nums whitespace-nowrap shrink-0">
                {formatSubtleCountdown()}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`/order/${encodeURIComponent(activeUpsell.parent_hash)}#upsell-section`}
                onClick={(e) => {
                  e.preventDefault();
                  const targetUrl = `/order/${encodeURIComponent(activeUpsell.parent_hash)}#upsell-section`;
                  window.history.pushState(null, '', targetUrl);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#00f5ff] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.upsellReminderCta}</span>
                <ArrowRight className="w-3 h-3" />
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
                className="p-0.5 rounded text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white/70 dark:bg-[#111117]/85 p-8 text-center">
            <h2 className="font-display text-lg font-bold text-gray-900 dark:text-white mb-2">
              {t.emptyTitle}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-5">{t.emptyDesc}</p>
            <a
              href="/sheets"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState(null, '', '/sheets');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00f5ff] to-[#38bdf8] text-black font-bold text-xs"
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

        {/* Subtle Single-Row Studio Context Bar */}
        <div
          id="library-studio-hint"
          className="rounded-2xl border border-white/[0.08] bg-[#0c1219]/85 backdrop-blur-xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-neon-cyan/35 transition-colors"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-gray-300">
            <span className="w-2 h-2 rounded-full bg-neon-cyan shadow-[0_0_8px_#00f5ff] shrink-0" />
            <span>{t.studioHintText}</span>
          </div>
          <a
            href="/studio?src=library"
            onClick={(e) => {
              e.preventDefault();
              trackStudioEvent({
                event_type: 'node_inspect',
                item_slug: 'library_teaser',
                active_mode: 'full_setup',
                source_page: '/library',
              });
              window.history.pushState(null, '', '/studio?src=library');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neon-cyan hover:text-white transition-colors whitespace-nowrap shrink-0 self-end sm:self-auto cursor-pointer"
          >
            <span>{t.studioHintCta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-neon-cyan cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backHome}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
