import React, { useEffect, useState } from 'react';
import { X, LifeBuoy, Bug, CheckCircle2, AlertCircle, Mail, ArrowRight } from 'lucide-react';
import type { SupportCategory } from '../lib/supportTrigger';

export type SupportedLocale = 'en' | 'de' | 'fr' | 'es' | 'it';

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

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: string;
  initialCategory?: SupportCategory;
  initialErrorContext?: string;
  initialEmail?: string;
  initialPageUrl?: string;
  initialMessage?: string;
}

const MODAL_TEXT: Record<
  SupportedLocale,
  {
    title: string;
    subtitle: string;
    tabSupport: string;
    tabBug: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabelSupport: string;
    messageLabelBug: string;
    messagePlaceholderSupport: string;
    messagePlaceholderBug: string;
    autoContextLabel: string;
    errorContextLabel: string;
    pageLabel: string;
    submitSupport: string;
    submitBug: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    ticketRef: string;
    closeBtn: string;
    directEmailPrefix: string;
    errMinLength: string;
    errInvalidEmail: string;
    errGeneric: string;
  }
> = {
  en: {
    title: 'Support & Feedback',
    subtitle: 'Questions about an order or spotted a technical issue? Let me know directly.',
    tabSupport: 'Support & Orders',
    tabBug: 'Report a Bug',
    emailLabel: 'Email (optional, for a reply)',
    emailPlaceholder: 'you@example.com',
    messageLabelSupport: 'How can I help?',
    messageLabelBug: 'What happened?',
    messagePlaceholderSupport: 'e.g. Missing download link, order question, or sheet request...',
    messagePlaceholderBug: 'Briefly describe what went wrong or what you clicked...',
    autoContextLabel: 'Diagnostic info attached automatically',
    errorContextLabel: 'Error details',
    pageLabel: 'Page',
    submitSupport: 'Send Message',
    submitBug: 'Send Bug Report',
    submitting: 'Sending...',
    successTitle: 'Message received',
    successBody: 'Thanks for reaching out! I usually reply within 24 hours.',
    ticketRef: 'Reference',
    closeBtn: 'Done',
    directEmailPrefix: 'Or email directly:',
    errMinLength: 'Please enter at least 5 characters.',
    errInvalidEmail: 'Please enter a valid email address.',
    errGeneric: 'Could not send right now. Please try again or email info@meloscribe.dev.',
  },
  de: {
    title: 'Support & Feedback',
    subtitle: 'Frage zu einer Bestellung oder ein technischer Fehler? Schreib mir direkt.',
    tabSupport: 'Support & Bestellungen',
    tabBug: 'Fehler melden',
    emailLabel: 'E-Mail (optional, für eine Antwort)',
    emailPlaceholder: 'du@beispiel.de',
    messageLabelSupport: 'Wie kann ich helfen?',
    messageLabelBug: 'Was ist passiert?',
    messagePlaceholderSupport: 'z. B. Download-Link fehlt, Frage zur Bestellung oder Wunschsong...',
    messagePlaceholderBug: 'Beschreibe kurz, was schiefgelaufen ist...',
    autoContextLabel: 'Diagnosedaten werden automatisch mitgesendet',
    errorContextLabel: 'Fehlerdetails',
    pageLabel: 'Seite',
    submitSupport: 'Nachricht senden',
    submitBug: 'Fehlerbericht senden',
    submitting: 'Wird gesendet...',
    successTitle: 'Nachricht erhalten',
    successBody: 'Danke dir! Ich antworte in der Regel innerhalb von 24 Stunden.',
    ticketRef: 'Ticket-Nr.',
    closeBtn: 'Schließen',
    directEmailPrefix: 'Oder direkt per E-Mail:',
    errMinLength: 'Bitte gib mindestens 5 Zeichen ein.',
    errInvalidEmail: 'Bitte gib eine gültige E-Mail-Adresse ein.',
    errGeneric: 'Konnte gerade nicht gesendet werden. Bitte erneut versuchen oder direkt an info@meloscribe.dev schreiben.',
  },
  fr: {
    title: 'Support & Assistance',
    subtitle: 'Une question sur une commande ou un souci technique ? Écris-moi directement.',
    tabSupport: 'Support & Commandes',
    tabBug: 'Signaler un bug',
    emailLabel: 'E-mail (optionnel, pour la réponse)',
    emailPlaceholder: 'vous@exemple.fr',
    messageLabelSupport: 'Comment puis-je t’aider ?',
    messageLabelBug: 'Que s’est-il passé ?',
    messagePlaceholderSupport: 'ex. Lien de téléchargement manquant, question sur une commande...',
    messagePlaceholderBug: 'Décris brièvement ce qui n’a pas fonctionné...',
    autoContextLabel: 'Infos techniques jointes automatiquement',
    errorContextLabel: 'Détails de l’erreur',
    pageLabel: 'Page',
    submitSupport: 'Envoyer le message',
    submitBug: 'Envoyer le rapport',
    submitting: 'Envoi...',
    successTitle: 'Message reçu',
    successBody: 'Merci pour ton message ! Je réponds généralement sous 24 heures.',
    ticketRef: 'Référence',
    closeBtn: 'Fermer',
    directEmailPrefix: 'Ou par e-mail direct :',
    errMinLength: 'Merci de saisir au moins 5 caractères.',
    errInvalidEmail: 'Merci de saisir une adresse e-mail valide.',
    errGeneric: 'Impossible d’envoyer pour le moment. Réessaie ou écris à info@meloscribe.dev.',
  },
  es: {
    title: 'Soporte y Ayuda',
    subtitle: '¿Dudas con tu pedido o encontraste un error técnico? Escríbeme directamente.',
    tabSupport: 'Soporte y Pedidos',
    tabBug: 'Reportar un error',
    emailLabel: 'Correo (opcional, para responderte)',
    emailPlaceholder: 'tu@ejemplo.com',
    messageLabelSupport: '¿En qué puedo ayudarte?',
    messageLabelBug: '¿Qué ocurrió?',
    messagePlaceholderSupport: 'ej. Enlace de descarga faltante, duda sobre tu pedido...',
    messagePlaceholderBug: 'Describe brevemente qué falló...',
    autoContextLabel: 'Información técnica adjunta automáticamente',
    errorContextLabel: 'Detalles del error',
    pageLabel: 'Página',
    submitSupport: 'Enviar mensaje',
    submitBug: 'Enviar reporte',
    submitting: 'Enviando...',
    successTitle: 'Mensaje recibido',
    successBody: '¡Gracias por escribir! Normalmente respondo en menos de 24 horas.',
    ticketRef: 'Referencia',
    closeBtn: 'Cerrar',
    directEmailPrefix: 'O escribe directamente a:',
    errMinLength: 'Introduce al menos 5 caracteres.',
    errInvalidEmail: 'Introduce una dirección de correo válida.',
    errGeneric: 'No se pudo enviar ahora. Inténtalo de nuevo o escribe a info@meloscribe.dev.',
  },
  it: {
    title: 'Supporto e Assistenza',
    subtitle: 'Domande su un ordine o un problema tecnico? Scrivimi direttamente.',
    tabSupport: 'Supporto e Ordini',
    tabBug: 'Segnala un bug',
    emailLabel: 'Email (opzionale, per la risposta)',
    emailPlaceholder: 'tu@esempio.it',
    messageLabelSupport: 'Come posso aiutarti?',
    messageLabelBug: 'Cosa è successo?',
    messagePlaceholderSupport: 'es. Link di download mancante, domanda sull’ordine...',
    messagePlaceholderBug: 'Descrivi brevemente cosa è andato storto...',
    autoContextLabel: 'Dati diagnostici allegati automaticamente',
    errorContextLabel: 'Dettagli errore',
    pageLabel: 'Pagina',
    submitSupport: 'Invia messaggio',
    submitBug: 'Invia segnalazione',
    submitting: 'Invio in corso...',
    successTitle: 'Messaggio ricevuto',
    successBody: 'Grazie per aver scritto! Di solito rispondo entro 24 ore.',
    ticketRef: 'Riferimento',
    closeBtn: 'Chiudi',
    directEmailPrefix: 'Oppure scrivi a:',
    errMinLength: 'Inserisci almeno 5 caratteri.',
    errInvalidEmail: 'Inserisci un indirizzo email valido.',
    errGeneric: 'Impossibile inviare ora. Riprova o scrivi a info@meloscribe.dev.',
  },
};

export const SupportModal: React.FC<SupportModalProps> = ({
  isOpen,
  onClose,
  language,
  initialCategory = 'support',
  initialErrorContext = '',
  initialEmail = '',
  initialPageUrl = '',
  initialMessage = '',
}) => {
  const cleanLang = (language || 'en').toLowerCase().split('-')[0].split('_')[0];
  const activeLocale = (['en', 'de', 'fr', 'es', 'it'].includes(cleanLang)
    ? cleanLang
    : 'en') as SupportedLocale;
  const t = MODAL_TEXT[activeLocale];
  const [category, setCategory] = useState<SupportCategory>(initialCategory);
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState(initialMessage);
  const [errorContext, setErrorContext] = useState(initialErrorContext);
  const [pageUrl, setPageUrl] = useState(initialPageUrl);
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicketId, setSubmittedTicketId] = useState<number | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialCategory || 'support');
    setErrorContext(initialErrorContext || '');
    setEmail(initialEmail || '');
    setMessage(initialMessage || '');
    setPageUrl(initialPageUrl || (typeof window !== 'undefined' ? window.location.href : ''));
    setHoneypot('');
    setSubmitError(null);
    setSubmittedTicketId(null);
    setIsSuccess(false);
  }, [isOpen, initialCategory, initialErrorContext, initialEmail, initialPageUrl, initialMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 5) {
      setSubmitError(t.errMinLength);
      return;
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setSubmitError(t.errInvalidEmail);
      return;
    }

    setIsSubmitting(true);
    try {
      const resp = await fetch(`${API_BASE}/api/public/support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          email: trimmedEmail || null,
          message: trimmedMsg,
          page_url: pageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
          error_context: errorContext || null,
          user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          locale: language,
          website: honeypot,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setSubmitError(data?.error || t.errGeneric);
        return;
      }
      setSubmittedTicketId(typeof data?.ticket_id === 'number' ? data.ticket_id : null);
      setIsSuccess(true);
    } catch {
      setSubmitError(t.errGeneric);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-[6px] border border-white/[0.1] bg-[#181A1D] text-[#ECE7DD] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[#ECE7DD]">{t.title}</h2>
            <p className="mt-1 text-xs text-[#9A968F] leading-relaxed">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-[4px] text-[#7A7670] hover:text-[#ECE7DD] hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#5E9476]/15 border border-[#5E9476]/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-[#8FBE9F]" />
            </div>
            <div>
              <h3 className="font-display text-xl font-medium text-[#ECE7DD]">{t.successTitle}</h3>
              <p className="mt-1 text-sm text-[#9A968F]">{t.successBody}</p>
              {submittedTicketId !== null && (
                <p className="mt-2 text-xs text-[#C4A46D] font-mono tabular-nums">
                  {t.ticketRef} #{submittedTicketId}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-[4px] bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-sm font-medium text-[#ECE7DD] transition-colors"
            >
              {t.closeBtn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Two-tab selector */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[4px] bg-[#0E0F11] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setCategory('support')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-medium transition-all ${
                  category === 'support'
                    ? 'bg-[#4E6E8E]/20 text-[#ECE7DD] border border-[#4E6E8E]/50'
                    : 'text-[#9A968F] hover:text-[#ECE7DD] border border-transparent'
                }`}
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[#7EA6CC]" />
                {t.tabSupport}
              </button>
              <button
                type="button"
                onClick={() => setCategory('bug')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-[3px] text-xs font-medium transition-all ${
                  category === 'bug'
                    ? 'bg-[#9E4F49]/20 text-[#ECE7DD] border border-[#9E4F49]/50'
                    : 'text-[#9A968F] hover:text-[#ECE7DD] border border-transparent'
                }`}
              >
                <Bug className="w-3.5 h-3.5 text-[#C4635B]" />
                {t.tabBug}
              </button>
            </div>

            {/* Invisible honeypot field */}
            <div
              style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0, overflow: 'hidden' }}
              aria-hidden="true"
            >
              <label htmlFor="support-website-hp">Website</label>
              <input
                id="support-website-hp"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Optional Email */}
            <div>
              <label className="block text-xs font-medium text-[#9A968F] mb-1.5">
                {t.emailLabel}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="studio-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-medium text-[#9A968F] mb-1.5">
                {category === 'bug' ? t.messageLabelBug : t.messageLabelSupport}
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={category === 'bug' ? t.messagePlaceholderBug : t.messagePlaceholderSupport}
                className="studio-input w-full px-3.5 py-2.5 text-sm resize-none"
              />
            </div>

            {/* Automatic technical context badge for Bug Reports or prefilled context */}
            {(category === 'bug' || errorContext) && (
              <div className="rounded-[4px] bg-[#0E0F11] border border-white/[0.08] p-3 space-y-1.5 text-[11px] text-[#9A968F]">
                <div className="font-medium text-[#ECE7DD]">{t.autoContextLabel}</div>
                {pageUrl && (
                  <div className="truncate">
                    <span className="text-[#7A7670]">{t.pageLabel}: </span>
                    <span className="font-mono text-[#9A968F]">{pageUrl}</span>
                  </div>
                )}
                {errorContext && (
                  <div className="max-h-16 overflow-y-auto font-mono text-[10px] text-[#C4635B] break-words">
                    <span className="text-[#84807A]">{t.errorContextLabel}: </span>
                    {errorContext}
                  </div>
                )}
              </div>
            )}

            {submitError && (
              <div className="flex items-start gap-2 rounded-[4px] bg-[#9E4F49]/10 border border-[#9E4F49]/35 p-3 text-xs text-[#ECE7DD]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C4635B]" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="studio-btn-cream w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              <span>{isSubmitting ? t.submitting : category === 'bug' ? t.submitBug : t.submitSupport}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-[#84807A]">
              <Mail className="w-3 h-3" />
              <span>{t.directEmailPrefix}</span>
              <a
                href="mailto:info@meloscribe.dev"
                className="text-[#9A968F] hover:text-[#C4A46D] underline underline-offset-4 transition-colors"
              >
                info@meloscribe.dev
              </a>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default SupportModal;
