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
      'Your payment could not be verified or was canceled. No worries, you were not charged if the payment failed.',
    failedError: 'Payment failed or was canceled. Please return to the catalog and try again.',
    packageReady: 'Your package is ready',
    downloadZip: 'Download Sheet Package (.zip)',
    emailSent: 'We also sent a backup copy of the link to your inbox.',
    backHome: 'Back to Home',
    secureDownload: 'Secure Direct Download',
  },
  de: {
    verifyingTitle: 'Zahlung wird geprüft...',
    verifyingSubtitle:
      'Einen kurzen Moment bitte. Deine Zahlung wird bestätigt und deine Noten sowie das Practice Studio werden vorbereitet.',
    title: 'Zahlung erfolgreich!',
    subtitle:
      'Danke für deine Unterstützung! Dein Paket mit Noten (PDF), MIDIs und Übungsvideos ist bereit.',
    verifying: 'Kauf wird bestätigt und dein Zugangslink vorbereitet...',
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
    secureDownload: 'Sicherer Direkt-Download',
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
    secureDownload: 'Téléchargement direct sécurisé',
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
    secureDownload: 'Descarga directa segura',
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
    secureDownload: 'Download diretto sicuro',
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
    <section className="mx-auto flex min-h-[75vh] max-w-lg items-center justify-center px-5 py-16 sm:py-24">
      <div className="w-full text-center">
        {status === 'failed' ? (
          <div
            className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-btn border bg-surface"
            style={{ borderColor: 'rgba(158, 79, 73, 0.45)' }}
          >
            <AlertCircle className="h-6 w-6 text-crimson-light" />
          </div>
        ) : status === 'timeout' ? (
          <div
            className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-btn border bg-surface"
            style={{ borderColor: 'rgba(196, 164, 109, 0.45)' }}
          >
            <Clock className="h-6 w-6 text-gold" />
          </div>
        ) : status === 'verified' ? (
          <div
            className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-btn border bg-surface"
            style={{ borderColor: 'rgba(72, 137, 109, 0.5)' }}
          >
            <CheckCircle2 className="h-6 w-6 text-sage-light" />
          </div>
        ) : (
          <div
            className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-btn border bg-surface"
            style={{ borderColor: 'var(--ms-hairline)' }}
          >
            <Loader2 className="h-6 w-6 animate-spin text-steel" />
          </div>
        )}

        <h1 className="font-display text-[36px] font-medium leading-tight sm:text-[42px]">
          <span
            className={
              status === 'failed'
                ? 'text-crimson-light'
                : status === 'timeout'
                  ? 'text-gold'
                  : 'text-ivory'
            }
          >
            {headingTitle}
          </span>
        </h1>

        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-muted">
          {headingSubtitle}
        </p>

        <div
          className="mt-8 rounded-card border bg-surface p-6 sm:p-8"
          style={{ borderColor: 'var(--ms-hairline)' }}
        >
          {status === 'verifying' ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <Loader2 className="h-6 w-6 animate-spin text-steel" />
              <span className="text-[13px] text-muted">{t.verifying}</span>
            </div>
          ) : status === 'timeout' ? (
            <div className="space-y-4 py-3">
              <p className="text-[13.5px] text-ivory">{t.timeout}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRetryCount((c) => c + 1);
                    setStatus('verifying');
                  }}
                  className="studio-btn-primary h-10 cursor-pointer px-4 text-[12.5px]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t.retryCheck}</span>
                </button>
                <a
                  href={`mailto:info@meloscribe.dev?subject=${encodeURIComponent(`Order Verification (${checkoutId})`)}`}
                  className="studio-btn-ghost h-10 px-4 text-[12.5px]"
                >
                  <Mail className="h-3.5 w-3.5 text-gold" />
                  <span>{t.contactSupport}</span>
                </a>
              </div>
            </div>
          ) : status === 'failed' ? (
            <div className="py-4">
              <span className="text-[13.5px] font-medium text-crimson-light">{t.failedError}</span>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold">
                  {t.secureDownload}
                </span>
                <h3 className="font-display mt-1 text-[26px] font-medium text-ivory">
                  {t.packageReady}
                </h3>
              </div>

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="studio-btn-primary h-12 w-full cursor-pointer text-[13.5px]"
                >
                  <Download className="h-4 w-4" />
                  <span>{t.downloadZip}</span>
                </a>
              )}

              <div
                className="flex items-center justify-center gap-2 border-t pt-4 text-[12px] text-muted"
                style={{ borderColor: 'var(--ms-hairline)' }}
              >
                <Mail className="h-3.5 w-3.5 text-meta" />
                <span>{t.emailSent}</span>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mx-auto mt-8 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-ivory"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.backHome}</span>
        </button>
      </div>
    </section>
  );
}
