import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Download, Loader2, Mail, RefreshCw } from 'lucide-react';

interface SuccessProps {
  onBack: () => void;
  language: string;
  showToast: (message: string) => void;
}

type VerificationStatus = 'verifying' | 'verified' | 'timeout' | 'failed';

const translations = {
  en: {
    verifyingTitle: 'Verifying Your Payment...',
    verifyingSubtitle:
      'Please wait a moment while we confirm your payment and prepare your sheet music & Practice Studio.',
    title: 'Payment Successful!',
    subtitle:
      'Thank you for your support! Your learning package containing sheet music (PDF), MIDIs, and practice videos is now ready.',
    verifying: 'Verifying transaction & constructing secure link...',
    timeoutTitle: 'Still Processing Your Order',
    timeoutSubtitle:
      'Payment confirmation is taking slightly longer than usual. Your personal access link will also be sent by email as soon as it clears.',
    timeout: 'Verification is still in progress. Check again below or check your inbox.',
    retryCheck: 'Check Again',
    contactSupport: 'Contact Support',
    failedTitle: 'Payment Not Completed',
    failedSubtitle:
      'Your payment could not be verified or was canceled. No worries — you were not charged if the payment failed.',
    failedError: 'Payment failed or was canceled. Please return to the catalog and try again.',
    packageReady: 'Your package is ready',
    downloadZip: 'Download Sheet Package (.zip)',
    emailSent: 'We also sent a backup copy of the link to your inbox.',
    backHome: 'Back to Home',
    secureDownload: 'Secure Cloudflare R2 Download',
  },
  de: {
    verifyingTitle: 'Zahlung wird geprüft...',
    verifyingSubtitle:
      'Einen kleinen Moment bitte — wir bestätigen deine Zahlung und bereiten deine Noten & das Practice Studio vor.',
    title: 'Zahlung erfolgreich!',
    subtitle:
      'Vielen Dank für deine Unterstützung! Dein Lernpaket mit Noten (PDF), MIDIs und Videos ist jetzt bereit.',
    verifying: 'Verifiziere Kauf & generiere sicheren Link...',
    timeoutTitle: 'Bestellung wird noch verarbeitet',
    timeoutSubtitle:
      'Die Zahlungsbestätigung dauert gerade etwas länger als üblich. Deinen persönlichen Zugangslink erhältst du zusätzlich per E-Mail, sobald die Buchung durch ist.',
    timeout: 'Die Bestätigung läuft noch. Prüfe erneut oder schau in dein Postfach.',
    retryCheck: 'Erneut prüfen',
    contactSupport: 'Support kontaktieren',
    failedTitle: 'Zahlung nicht abgeschlossen',
    failedSubtitle:
      'Deine Zahlung wurde abgebrochen oder konnte nicht bestätigt werden. Bei fehlgeschlagener Zahlung erfolgt keine Abbuchung.',
    failedError:
      'Zahlung fehlgeschlagen oder abgebrochen. Bitte kehre zum Katalog zurück und versuche es erneut.',
    packageReady: 'Dein Paket steht bereit',
    downloadZip: 'Notenpaket herunterladen (.zip)',
    emailSent: 'Der Link wurde dir zur Sicherheit auch per E-Mail zugeschickt.',
    backHome: 'Zurück zur Startseite',
    secureDownload: 'Sicherer Cloudflare R2 Download',
  },
  fr: {
    verifyingTitle: 'Vérification du paiement...',
    verifyingSubtitle:
      'Veuillez patienter un instant pendant que nous confirmons votre paiement et préparons vos partitions et le Practice Studio.',
    title: 'Paiement Réussi !',
    subtitle:
      "Merci pour votre soutien ! Votre pack d'apprentissage avec partitions (PDF), MIDIs et vidéos est prêt.",
    verifying: 'Vérification de la transaction et construction du lien sécurisé...',
    timeoutTitle: 'Commande en cours de traitement',
    timeoutSubtitle:
      'La confirmation du paiement prend un peu plus de temps que prévu. Votre lien d’accès personnel vous sera aussi envoyé par e-mail dès validation.',
    timeout: 'La vérification est toujours en cours. Réessayez ou vérifiez vos e-mails.',
    retryCheck: 'Vérifier à nouveau',
    contactSupport: 'Contacter le support',
    failedTitle: 'Paiement non finalisé',
    failedSubtitle:
      "Votre paiement a été annulé ou n'a pas pu être confirmé. Aucun montant n'est débité en cas d'échec.",
    failedError:
      'Le paiement a échoué ou a été annulé. Veuillez réessayer depuis le catalogue.',
    packageReady: 'Votre pack est prêt',
    downloadZip: 'Télécharger le pack de partitions (.zip)',
    emailSent:
      'Nous avons également envoyé une copie de sauvegarde du lien dans votre boîte de réception.',
    backHome: "Retour à l'accueil",
    secureDownload: 'Téléchargement Sécurisé Cloudflare R2',
  },
  es: {
    verifyingTitle: 'Verificando tu pago...',
    verifyingSubtitle:
      'Espera un momento mientras confirmamos tu pago y preparamos tus partituras y el Practice Studio.',
    title: '¡Pago Exitoso!',
    subtitle:
      '¡Gracias por tu apoyo! Tu paquete de aprendizaje que contiene partituras (PDF), MIDIs y videos de práctica ya está listo.',
    verifying: 'Verificando transacción y construyendo enlace seguro...',
    timeoutTitle: 'Tu pedido aún se está procesando',
    timeoutSubtitle:
      'La confirmación del pago está tardando un poco más de lo habitual. También recibirás tu enlace de acceso por correo en cuanto se complete.',
    timeout: 'La verificación sigue en curso. Comprueba de nuevo o revisa tu correo.',
    retryCheck: 'Comprobar de nuevo',
    contactSupport: 'Contactar soporte',
    failedTitle: 'Pago no completado',
    failedSubtitle:
      'Tu pago fue cancelado o no pudo completarse. No se realizó ningún cargo si el pago falló.',
    failedError:
      'El pago falló o fue cancelado. Por favor, vuelve al catálogo e inténtalo de nuevo.',
    packageReady: 'Tu paquete está listo',
    downloadZip: 'Descargar paquete de partituras (.zip)',
    emailSent: 'También enviamos una copia de seguridad del enlace a tu bandeja de entrada.',
    backHome: 'Volver al inicio',
    secureDownload: 'Descarga Segura de Cloudflare R2',
  },
  it: {
    verifyingTitle: 'Verifica del pagamento...',
    verifyingSubtitle:
      'Attendi un momento mentre confermiamo il pagamento e prepariamo i tuoi spartiti e il Practice Studio.',
    title: 'Pagamento Completato!',
    subtitle:
      'Grazie per il tuo supporto! Il tuo pacchetto di apprendimento contenente spartiti (PDF), file MIDI e video di pratica è ora pronto.',
    verifying: 'Verifica della transazione e creazione del link sicuro...',
    timeoutTitle: 'Ordine ancora in elaborazione',
    timeoutSubtitle:
      'La conferma del pagamento richiede un po’ più tempo del solito. Riceverai comunque il tuo link personale via email appena confermato.',
    timeout: 'Verifica ancora in corso. Ricontrolla tra poco o controlla la tua email.',
    retryCheck: 'Ricontrolla',
    contactSupport: 'Contatta il supporto',
    failedTitle: 'Pagamento non completato',
    failedSubtitle:
      'Il pagamento è stato annullato o non è andato a buon fine. Nessun addebito viene effettuato se il pagamento fallisce.',
    failedError: 'Pagamento non riuscito o annullato. Torna al catalogo e riprova.',
    packageReady: 'Il tuo pacchetto è pronto',
    downloadZip: 'Scarica pacchetto spartiti (.zip)',
    emailSent: 'Abbiamo anche inviato una copia di backup del link alla tua casella di posta.',
    backHome: 'Torna alla home',
    secureDownload: 'Download Sicuro Cloudflare R2',
  },
};

export default function Success({ onBack, language }: SuccessProps) {
  const [status, setStatus] = useState<VerificationStatus>('verifying');
  const [downloadUrl] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = ['de', 'en', 'fr', 'es', 'it'].includes(cleanLang) ? cleanLang : 'en';
  const t = translations[activeLang as keyof typeof translations];

  // Get checkout_id and redirect_status from URL params
  const queryParams = new URLSearchParams(window.location.search);
  const rawCheckoutId =
    queryParams.get('payment_intent') ||
    queryParams.get('checkout_id') ||
    queryParams.get('checkout') ||
    '';
  const redirectStatus = (queryParams.get('redirect_status') || '').toLowerCase();
  const isRedirectFailure = redirectStatus === 'failed' || redirectStatus === 'canceled';
  const checkoutId = rawCheckoutId || 'demo_checkout_123';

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

  useEffect(() => {
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isRedirectFailure || (!rawCheckoutId && !isLocalhost)) {
      setStatus('failed');
      return;
    }

    if (isLocalhost && (checkoutId === 'demo_checkout_123' || checkoutId.startsWith('demo_'))) {
      setStatus('verifying');
      const demoTimer = window.setTimeout(() => {
        setStatus('verified');
        window.history.pushState(null, '', `/order/demo_hash_${checkoutId}`);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 1200);
      return () => window.clearTimeout(demoTimer);
    }

    let cancelled = false;
    let intervalId = 0;
    let attempts = 0;
    let inFlight = false;
    const maxAttempts = 20; // 20 attempts * 1.5s = 30s max polling before offering calm retry

    setStatus('verifying');

    const checkHash = async () => {
      if (inFlight || cancelled) return;
      inFlight = true;
      try {
        const res = await fetch(
          `${API_BASE}/api/order/hash-by-checkout?checkout_id=${encodeURIComponent(checkoutId)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data && data.download_hash && !cancelled) {
            window.clearInterval(intervalId);
            setStatus('verified');
            window.history.pushState(null, '', `/order/${data.download_hash}`);
            window.dispatchEvent(new PopStateEvent('popstate'));
            return;
          }
        }
      } catch (err) {
        console.warn('Polling hash failed:', err);
      } finally {
        inFlight = false;
      }

      attempts += 1;
      if (attempts >= maxAttempts && !cancelled) {
        window.clearInterval(intervalId);
        setStatus('timeout');
      }
    };

    intervalId = window.setInterval(checkHash, 1500);
    checkHash();

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [checkoutId, rawCheckoutId, isRedirectFailure, API_BASE, retryCount]);

  const headingTitle =
    status === 'verified'
      ? t.title
      : status === 'failed'
        ? t.failedTitle
        : status === 'timeout'
          ? t.timeoutTitle
          : t.verifyingTitle;

  const headingSubtitle =
    status === 'verified'
      ? t.subtitle
      : status === 'failed'
        ? t.failedSubtitle
        : status === 'timeout'
          ? t.timeoutSubtitle
          : t.verifyingSubtitle;

  return (
    <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 min-h-[85vh] flex items-center justify-center">
      <div className="max-w-xl w-full mx-auto text-center">
        {/* Status Icon */}
        {status === 'failed' ? (
          <div className="inline-flex p-3 rounded-full bg-neon-pink/10 border border-neon-pink/20 mb-6 relative">
            <AlertCircle className="w-12 h-12 text-neon-pink relative z-10" />
          </div>
        ) : status === 'timeout' ? (
          <div className="inline-flex p-3 rounded-full bg-amber-500/10 border border-amber-400/25 mb-6 relative">
            <Clock className="w-12 h-12 text-amber-300 relative z-10" />
          </div>
        ) : status === 'verified' ? (
          <div className="inline-flex p-3 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 mb-6 relative">
            <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
            <CheckCircle2 className="w-12 h-12 text-neon-cyan relative z-10" />
          </div>
        ) : (
          <div className="inline-flex p-3 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 mb-6 relative">
            <div className="absolute inset-0 bg-neon-cyan/10 rounded-full blur-xl animate-pulse" />
            <Loader2 className="w-12 h-12 text-neon-cyan animate-spin relative z-10" />
          </div>
        )}

        {/* Heading */}
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          <span
            className={
              status === 'failed'
                ? 'text-neon-pink'
                : status === 'timeout'
                  ? 'text-amber-300'
                  : 'text-gradient neon-text-cyan'
            }
          >
            {headingTitle}
          </span>
        </h1>

        <p className="text-gray-400 text-sm sm:text-base max-w-md mx-auto mb-10">
          {headingSubtitle}
        </p>

        {/* Action Card */}
        <div className="glass-card p-6 sm:p-8 rounded-2xl border border-gray-200/80 bg-white/70 backdrop-blur-md dark:border-dark-500/50 dark:bg-dark-800/80 mb-8 relative overflow-hidden">
          <div className="absolute -top-12 -left-12 w-24 h-24 bg-neon-cyan/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-neon-pink/10 rounded-full blur-2xl pointer-events-none" />

          {status === 'verifying' ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <Loader2 className="w-8 h-8 text-neon-cyan animate-spin" />
              <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                {t.verifying}
              </span>
            </div>
          ) : status === 'timeout' ? (
            <div className="py-4 space-y-4 relative z-10">
              <p className="text-sm text-gray-300 font-medium">{t.timeout}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRetryCount((c) => c + 1);
                    setStatus('verifying');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00f5ff] to-[#38bdf8] text-black font-bold text-xs cursor-pointer hover:opacity-95 transition-opacity"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.retryCheck}</span>
                </button>
                <a
                  href={`mailto:info@meloscribe.dev?subject=${encodeURIComponent(`Order Verification (${checkoutId})`)}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-gray-200 hover:border-[#00f5ff]/50 text-xs font-semibold transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-neon-cyan" />
                  <span>{t.contactSupport}</span>
                </a>
              </div>
            </div>
          ) : status === 'failed' ? (
            <div className="py-6">
              <span className="text-sm text-neon-pink font-semibold">{t.failedError}</span>
            </div>
          ) : (
            <div className="space-y-6 relative z-10">
              <div>
                <span className="text-[11px] font-semibold text-neon-cyan uppercase tracking-wider">
                  {t.secureDownload}
                </span>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {t.packageReady}
                </h3>
              </div>

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full relative group overflow-hidden px-6 py-4 rounded-xl font-bold text-white transition-all duration-300 border border-neon-cyan bg-gradient-to-r from-neon-cyan/20 to-neon-pink/20 hover:from-neon-cyan/30 hover:to-neon-pink/30 hover:border-neon-cyan hover:shadow-neon-cyan focus:outline-none flex items-center justify-center gap-3 cursor-pointer"
                >
                  <Download className="w-5 h-5 text-neon-cyan group-hover:translate-y-0.5 transition-transform" />
                  <span>{t.downloadZip}</span>
                </a>
              )}

              <div className="flex items-center justify-center gap-2 text-xs text-gray-500 pt-2 border-t border-gray-200/50 dark:border-dark-600/50">
                <Mail className="w-4 h-4 text-neon-pink" />
                <span>{t.emailSent}</span>
              </div>
            </div>
          )}
        </div>

        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-neon-cyan mx-auto cursor-pointer transition-colors duration-300"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backHome}</span>
        </button>
      </div>
    </section>
  );
}
