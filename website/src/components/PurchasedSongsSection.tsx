import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Info,
  Loader2,
  Music,
  Play,
  Tv,
  X,
} from 'lucide-react';
import { MeloThumbDown, MeloThumbUp } from './MeloThumb';
import PracticePlayground from './PracticePlayground';
import songsCatalog from '../data/songs.json';
import { openSupportModal } from '../lib/supportTrigger';

export interface PurchasedSongItem {
  song_name: string;
  download_hash: string;
  download_count: number;
  created_at?: string;
  purchased_at?: string;
  rating?: string | null;
  is_upsell?: boolean;
  downloaded_types?: string;
  files?: string[];
}

export const isEasyArrangementName = (songName: string): boolean =>
  /(?:\(\s*Easy(?:\s+Version)?\s*\)|\s+Easy(?:\s+Version)?$)/i.test(songName || '');

export const getCanonicalSongTitle = (songName: string): string =>
  (songName || '')
    .replace(/\s*\((All Parts|Part \d+|Easy|Easy Version|Original|Original \/ Easy)\)/gi, '')
    .replace(/\s+(Easy|Easy Version|Original)$/i, '')
    .trim();

const CATALOG_COVER_BY_TITLE: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const s of songsCatalog as Array<{ id?: string; title?: string; coverImage?: string }>) {
    if (!s || s.id === 'global_settings') continue;
    const title = (s.title || '').trim();
    const cover = (s.coverImage || '').trim();
    if (title && cover) {
      map[title.toLowerCase()] = cover;
    }
  }
  return map;
})();

export const getSongCoverSrc = (songName: string): string => {
  const canon = getCanonicalSongTitle(songName);
  return CATALOG_COVER_BY_TITLE[canon.toLowerCase()] || '';
};

const translations = {
  en: {
    downloading: 'Preparing download...',
    downloadSuccess: 'Download started successfully!',
    downloadsUsed: 'Downloads used',
    emailSubject: 'Reset Download Limit',
    limitWarningText: 'Limit reached? No stress. Message me at info@meloscribe.dev and I will get you unlocked.',
    emailBtnText: 'Email support',
    reportIssue: 'Report this issue',
    pdfBtnText: 'Download Sheets',
    pdfBtnShort: 'Sheets',
    originalVideoLabel: 'Video (Original Speed)',
    originalVideoTooltip: 'The 2K HD Keysight visualization video at full speed for offline reference.',
    originalVideoDesc: 'Video at full speed (2K HD MP4).',
    videoBtnText: 'Download Video',
    slowVideoLabel: 'Video (Slow Practice Speed)',
    slowVideoTooltip: 'The Keysight visualization video at slow speed (with metronome) for easy offline practice.',
    slowVideoDesc: 'Video in slow tempo (2K HD MP4).',
    originalMidiLabel: 'MIDI (Original Speed)',
    originalMidiTooltip: 'The piano MIDI file at original speed. Load it into Synthesia, your DAW, or digital keyboard.',
    originalMidiDesc: 'Piano MIDI file in full speed.',
    midiBtnText: 'Download MIDI',
    slowMidiLabel: 'MIDI (Slow Practice Speed)',
    slowMidiTooltip: 'The piano MIDI file slowed down by 30% for easier practice of complex sections.',
    slowMidiDesc: 'Piano MIDI file at reduced speed.',
    errDownload: 'Error triggering download',
    errFailed: 'Download failed',
    errNetwork: 'Network error during download',
    tapHere: 'Tap "..." top right',
    tiktokModalTitle: 'Open in Browser to Download',
    tiktokStep1: 'Tap the "..." menu at the very top right of TikTok.',
    tiktokStep2: 'Choose "Open in Browser" (Safari or Chrome).',
    copyLinkBtn: 'Copy Link',
    copiedLinkBtn: 'Link Copied',
    closeBtn: 'Close',
    ratingTitle: 'How was this arrangement?',
    rateTooltip: 'Rate this arrangement',
    ratingUp: 'Love it',
    ratingDown: 'Needs work',
    ratingThankYou: 'Thank you for your feedback!',
    practiceBtn: 'Practice',
    closeStudioBtn: 'Close',
    offlineFilesBtn: 'Offline Files',
    offlineFilesShort: 'Files',
    variantOriginal: 'Original',
    variantEasy: 'Easy',
  },
  de: {
    downloading: 'Bereite Download vor...',
    downloadSuccess: 'Download erfolgreich gestartet!',
    downloadsUsed: 'Downloads verbraucht',
    emailSubject: 'Freischaltung Download-Limit',
    limitWarningText: 'Limit erreicht? Kein Stress. Schreib mir kurz an info@meloscribe.dev und ich schalte dich wieder frei.',
    emailBtnText: 'Support mailen',
    reportIssue: 'Problem melden',
    pdfBtnText: 'Noten laden',
    pdfBtnShort: 'Noten',
    originalVideoLabel: 'Video (Originalgeschwindigkeit)',
    originalVideoTooltip: 'Das 2K HD Keysight Visualisierungsvideo in Originalgeschwindigkeit zum Mitspielen offline.',
    originalVideoDesc: 'Video in Originalgeschwindigkeit (2K HD MP4).',
    videoBtnText: 'Video laden',
    slowVideoLabel: 'Video (Verlangsamt zum Üben)',
    slowVideoTooltip: 'Das Keysight Visualisierungsvideo offline im langsamen Übungstempo (mit Metronom) zum einfachen Nachspielen.',
    slowVideoDesc: 'Video im langsamen Tempo (2K HD MP4).',
    originalMidiLabel: 'MIDI (Originalgeschwindigkeit)',
    originalMidiTooltip: 'Die Klavier-MIDI-Datei im originalen Tempo. Lade sie in Synthesia, deine DAW oder dein Keyboard.',
    originalMidiDesc: 'Klavier-MIDI-Datei im Originaltempo.',
    midiBtnText: 'MIDI laden',
    slowMidiLabel: 'MIDI (Verlangsamt zum Üben)',
    slowMidiTooltip: 'Die Klavier-MIDI-Datei um 30% verlangsamt zum einfacheren Lernen schwieriger Stellen.',
    slowMidiDesc: 'Klavier-MIDI-Datei im reduzierten Übungstempo.',
    errDownload: 'Fehler beim Herunterladen',
    errFailed: 'Download fehlgeschlagen',
    errNetwork: 'Netzwerkfehler beim Download',
    tapHere: 'Oben rechts auf „...“ tippen',
    tiktokModalTitle: 'Zum Laden im Browser öffnen',
    tiktokStep1: 'Tippe ganz oben rechts bei TikTok auf das „...“-Menü.',
    tiktokStep2: 'Wähle „In Browser öffnen“ (Safari oder Chrome).',
    copyLinkBtn: 'Link kopieren',
    copiedLinkBtn: 'Link kopiert',
    closeBtn: 'Schließen',
    ratingTitle: 'Wie gefällt dir das Arrangement?',
    rateTooltip: 'Arrangement bewerten',
    ratingUp: 'Gefällt mir',
    ratingDown: 'Verbesserungswürdig',
    ratingThankYou: 'Vielen Dank für dein Feedback!',
    practiceBtn: 'Üben',
    closeStudioBtn: 'Schließen',
    offlineFilesBtn: 'Offline-Dateien',
    offlineFilesShort: 'Dateien',
    variantOriginal: 'Original',
    variantEasy: 'Easy',
  },
  fr: {
    downloading: 'Préparation du téléchargement...',
    downloadSuccess: 'Téléchargement démarré avec succès !',
    downloadsUsed: 'Téléchargements utilisés',
    emailSubject: 'Réinitialiser la limite de téléchargement',
    limitWarningText: 'Limite atteinte ? Pas de stress. Écrivez-moi à info@meloscribe.dev et je vous débloquerai.',
    emailBtnText: 'Envoyer un e-mail',
    reportIssue: 'Signaler un problème',
    pdfBtnText: 'Télécharger les partitions',
    pdfBtnShort: 'Partitions',
    originalVideoLabel: 'Vidéo (Vitesse originale)',
    originalVideoTooltip: 'La vidéo de visualisation Keysight en 2K HD à pleine vitesse pour référence hors ligne.',
    originalVideoDesc: 'Vidéo à pleine vitesse (2K HD MP4).',
    videoBtnText: 'Télécharger la vidéo',
    slowVideoLabel: 'Vidéo (Vitesse lente)',
    slowVideoTooltip: 'La vidéo de visualisation Keysight hors ligne à vitesse lente (avec métronome) pour une pratique facile.',
    slowVideoDesc: 'Vidéo à vitesse lente (2K HD MP4).',
    originalMidiLabel: 'MIDI (Vitesse originale)',
    originalMidiTooltip: 'Le fichier MIDI pour piano à vitesse originale. Chargez-le dans Synthesia, votre DAW ou votre clavier.',
    originalMidiDesc: 'Fichier MIDI pour piano à pleine vitesse.',
    midiBtnText: 'Télécharger le MIDI',
    slowMidiLabel: 'MIDI (Vitesse lente)',
    slowMidiTooltip: 'Le fichier MIDI pour piano ralenti de 30% pour une pratique plus facile des sections complexes.',
    slowMidiDesc: 'Fichier MIDI pour piano à vitesse réduite.',
    errDownload: 'Erreur lors du téléchargement',
    errFailed: 'Téléchargement échoué',
    errNetwork: 'Erreur réseau lors du téléchargement',
    tapHere: 'Appuyez sur « ... » en haut',
    tiktokModalTitle: 'Ouvrir dans le navigateur',
    tiktokStep1: 'Appuyez sur le menu « ... » tout en haut à droite de TikTok.',
    tiktokStep2: 'Choisissez « Ouvrir dans le navigateur » (Safari ou Chrome).',
    copyLinkBtn: 'Copier le lien',
    copiedLinkBtn: 'Lien copié',
    closeBtn: 'Fermer',
    ratingTitle: "Comment trouvez-vous l'arrangement ?",
    rateTooltip: 'Noter cet arrangement',
    ratingUp: "J'adore",
    ratingDown: 'À améliorer',
    ratingThankYou: 'Merci pour votre retour !',
    practiceBtn: 'Pratiquer',
    closeStudioBtn: 'Fermer',
    offlineFilesBtn: 'Fichiers hors ligne',
    offlineFilesShort: 'Fichiers',
    variantOriginal: 'Original',
    variantEasy: 'Easy',
  },
  es: {
    downloading: 'Preparando descarga...',
    downloadSuccess: '¡Descarga iniciada con éxito!',
    downloadsUsed: 'Descargas utilizadas',
    emailSubject: 'Restablecer límite de descarga',
    limitWarningText: '¿Límite alcanzado? Sin estrés. Escríbeme a info@meloscribe.dev y te desbloquearé.',
    emailBtnText: 'Enviar correo',
    reportIssue: 'Reportar este problema',
    pdfBtnText: 'Descargar partituras',
    pdfBtnShort: 'Partituras',
    originalVideoLabel: 'Video (Velocidad original)',
    originalVideoTooltip: 'El video de visualización de Keysight 2K HD a velocidad completa para referencia sin conexión.',
    originalVideoDesc: 'Video a velocidad completa (2K HD MP4).',
    videoBtnText: 'Descargar video',
    slowVideoLabel: 'Video (Velocidad lenta)',
    slowVideoTooltip: 'El video de visualización de Keysight sin conexión a velocidad lenta (con metrónomo) para practicar fácilmente.',
    slowVideoDesc: 'Video en ritmo lento (2K HD MP4).',
    originalMidiLabel: 'MIDI (Velocidad original)',
    originalMidiTooltip: 'El archivo MIDI de piano a velocidad original. Cárgalo en Synthesia, tu DAW o teclado digital.',
    originalMidiDesc: 'Archivo MIDI de piano a velocidad completa.',
    midiBtnText: 'Descargar MIDI',
    slowMidiLabel: 'MIDI (Velocidad lenta)',
    slowMidiTooltip: 'El archivo MIDI de piano ralentizado en un 30% para practicar fácilmente secciones complejas.',
    slowMidiDesc: 'Archivo MIDI de piano a velocidad reducida.',
    errDownload: 'Error al iniciar la descarga',
    errFailed: 'Descarga fallida',
    errNetwork: 'Error de red durante la descarga',
    tapHere: 'Toca "..." arriba a la derecha',
    tiktokModalTitle: 'Abrir en el navegador',
    tiktokStep1: 'Toca el menú "..." en la esquina superior derecha de TikTok.',
    tiktokStep2: 'Selecciona "Abrir en el navegador" (Safari o Chrome).',
    copyLinkBtn: 'Copiar enlace',
    copiedLinkBtn: 'Enlace copiado',
    closeBtn: 'Cerrar',
    ratingTitle: '¿Qué te pareció el arreglo?',
    rateTooltip: 'Valorar este arreglo',
    ratingUp: 'Me encanta',
    ratingDown: 'Necesita mejorar',
    ratingThankYou: '¡Muchas gracias por tu valoración!',
    practiceBtn: 'Practicar',
    closeStudioBtn: 'Cerrar',
    offlineFilesBtn: 'Archivos offline',
    offlineFilesShort: 'Archivos',
    variantOriginal: 'Original',
    variantEasy: 'Easy',
  },
  it: {
    downloading: 'Preparazione del download...',
    downloadSuccess: 'Download avviato con successo!',
    downloadsUsed: 'Download utilizzati',
    emailSubject: 'Ripristina limite di download',
    limitWarningText: 'Limite raggiunto? Niente stress. Scrivimi a info@meloscribe.dev e ti sbloccherò.',
    emailBtnText: 'Invia email',
    reportIssue: 'Segnala questo problema',
    pdfBtnText: 'Scarica spartiti',
    pdfBtnShort: 'Spartiti',
    originalVideoLabel: 'Video (Velocità originale)',
    originalVideoTooltip: 'Il video di visualizzazione Keysight 2K HD a piena velocità per riferimento offline.',
    originalVideoDesc: 'Video a piena velocità (2K HD MP4).',
    videoBtnText: 'Scarica video',
    slowVideoLabel: 'Video (Velocità rallentata)',
    slowVideoTooltip: 'Il video di visualizzazione Keysight offline a velocità rallentata (con metronomo) per un facile studio.',
    slowVideoDesc: 'Video a tempo rallentato (2K HD MP4).',
    originalMidiLabel: 'MIDI (Velocità originale)',
    originalMidiTooltip: 'Il file MIDI per pianoforte a velocità originale. Caricalo in Synthesia, nella tua DAW o tastiera.',
    originalMidiDesc: 'File MIDI per pianoforte a piena velocità.',
    midiBtnText: 'Scarica MIDI',
    slowMidiLabel: 'MIDI (Velocità rallentata)',
    slowMidiTooltip: 'Il file MIDI per pianoforte rallentato del 30% per studiare facilmente le sezioni complesse.',
    slowMidiDesc: 'File MIDI per pianoforte a velocità ridotta.',
    errDownload: 'Errore durante il download',
    errFailed: 'Download fallito',
    errNetwork: 'Errore di rete durante il download',
    tapHere: 'Tocca "..." in alto a destra',
    tiktokModalTitle: 'Apri nel browser per scaricare',
    tiktokStep1: 'Tocca il menu "..." in alto a destra su TikTok.',
    tiktokStep2: 'Seleziona "Apri nel browser" (Safari o Chrome).',
    copyLinkBtn: 'Copia link',
    copiedLinkBtn: 'Link copiato',
    closeBtn: 'Chiudi',
    ratingTitle: "Come valuti l'arrangiamento?",
    rateTooltip: 'Valuta questo arrangiamento',
    ratingUp: 'Mi piace molto',
    ratingDown: 'Da migliorare',
    ratingThankYou: 'Grazie mille per il tuo feedback!',
    practiceBtn: 'Pratica',
    closeStudioBtn: 'Chiudi',
    offlineFilesBtn: 'File offline',
    offlineFilesShort: 'File',
    variantOriginal: 'Original',
    variantEasy: 'Easy',
  },
};

interface SongGroup {
  key: string;
  title: string;
  original?: PurchasedSongItem;
  easy?: PurchasedSongItem;
  fallbackItems: PurchasedSongItem[];
}

interface PurchasedSongsSectionProps {
  items: PurchasedSongItem[];
  activePracticeHash: string;
  onSelectPracticeHash: (hash: string) => void;
  onUpdateItemCount: (itemHash: string, nextCount: number) => void;
  language: string;
  apiBase: string;
  showToast: (message: string) => void;
}

export default function PurchasedSongsSection({
  items,
  activePracticeHash,
  onSelectPracticeHash,
  onUpdateItemCount,
  language,
  apiBase,
  showToast,
}: PurchasedSongsSectionProps) {
  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = (['de', 'en', 'fr', 'es', 'it'].includes(cleanLang)
    ? cleanLang
    : 'en') as keyof typeof translations;
  const t = translations[activeLang];

  const [downloadingKeys, setDownloadingKeys] = useState<Set<string>>(new Set());
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedSongKey, setExpandedSongKey] = useState<string | null>(null);
  const [selectedVariantByGroup, setSelectedVariantByGroup] = useState<Record<string, 'original' | 'easy'>>({});
  const [ratingsMap, setRatingsMap] = useState<Record<string, 'up' | 'down' | null>>({});
  const [submittingRatingHash, setSubmittingRatingHash] = useState<string | null>(null);
  const [showTiktokModal, setShowTiktokModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const initializedAccordionRef = useRef(false);
  const showToastRef = useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    const nextRatings: Record<string, 'up' | 'down' | null> = {};
    for (const item of items) {
      let rVal: 'up' | 'down' | null =
        item.rating === 'up' || item.rating === 'down' ? item.rating : null;
      if (item.rating !== undefined) {
        try {
          if (rVal) {
            localStorage.setItem(`meloscribe_rating_${item.download_hash}`, rVal);
          } else {
            localStorage.removeItem(`meloscribe_rating_${item.download_hash}`);
          }
        } catch {}
      } else if (typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem(`meloscribe_rating_${item.download_hash}`);
          if (stored === 'up' || stored === 'down') rVal = stored;
        } catch {}
      }
      nextRatings[item.download_hash] = rVal;
    }
    setRatingsMap(nextRatings);
  }, [items]);

  // Group items by canonical song title into Original | Easy pairs (preserving first appearance order)
  const songGroups = useMemo<SongGroup[]>(() => {
    const groups: SongGroup[] = [];
    const indexByKey = new Map<string, number>();

    for (const item of items) {
      const title = getCanonicalSongTitle(item.song_name) || item.song_name;
      const key = title.toLowerCase();
      const easy = isEasyArrangementName(item.song_name);

      let idx = indexByKey.get(key);
      if (idx === undefined) {
        idx = groups.length;
        indexByKey.set(key, idx);
        groups.push({
          key,
          title,
          original: easy ? undefined : item,
          easy: easy ? item : undefined,
          fallbackItems: [item],
        });
      } else {
        const g = groups[idx];
        g.fallbackItems.push(item);
        if (easy && !g.easy) {
          g.easy = item;
        } else if (!easy && !g.original) {
          g.original = item;
        }
      }
    }
    return groups;
  }, [items]);

  // Default-open the very first song card on initial load (Single-Accordion)
  useEffect(() => {
    if (songGroups.length === 0) {
      initializedAccordionRef.current = false;
      setExpandedSongKey(null);
      return;
    }
    if (!initializedAccordionRef.current) {
      initializedAccordionRef.current = true;
      const firstGroup = songGroups[0];
      setExpandedSongKey(firstGroup.key);
      const firstItem = firstGroup.original || firstGroup.easy || firstGroup.fallbackItems[0];
      if (firstItem && firstItem.download_hash !== activePracticeHash) {
        onSelectPracticeHash(firstItem.download_hash);
      }
      return;
    }
    if (expandedSongKey && !songGroups.some((g) => g.key === expandedSongKey)) {
      setExpandedSongKey(songGroups[0].key);
    }
  }, [songGroups, expandedSongKey, activePracticeHash, onSelectPracticeHash]);

  const handleToggleStudio = (groupKey: string, targetHash: string) => {
    const isClosing = expandedSongKey === groupKey;
    setExpandedSongKey(isClosing ? null : groupKey);
    if (!isClosing) {
      onSelectPracticeHash(targetHash);
    }
  };

  const handleRating = async (itemHash: string, rating: 'up' | 'down') => {
    if (submittingRatingHash) return;
    const current = ratingsMap[itemHash] ?? null;
    const isRemoving = current === rating;
    const newRating = isRemoving ? null : rating;
    setRatingsMap((prev) => ({ ...prev, [itemHash]: newRating }));
    try {
      if (newRating) {
        localStorage.setItem(`meloscribe_rating_${itemHash}`, newRating);
      } else {
        localStorage.removeItem(`meloscribe_rating_${itemHash}`);
      }
    } catch {}
    if (!isRemoving) {
      showToastRef.current(t.ratingThankYou);
    }
    setSubmittingRatingHash(itemHash);
    try {
      await fetch(`${apiBase}/api/order/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hash: itemHash, rating: newRating || 'none' }),
      });
    } catch (err) {
      console.warn('Failed to submit rating:', err);
    } finally {
      setSubmittingRatingHash(null);
    }
  };

  const handleDownload = async (
    itemHash: string,
    itemSongName: string,
    type: 'pdf' | 'zip' | 'midi' | 'midi_slow' | 'video' | 'video_slow'
  ) => {
    const dlKey = `${itemHash}:${type}`;
    if (downloadingKeys.has(dlKey)) return;

    const ua = navigator.userAgent || '';
    if (/TikTok|ByteLocale|ByteFullApp/i.test(ua)) {
      setShowTiktokModal(true);
      return;
    }

    setDownloadingKeys((prev) => {
      const next = new Set(prev);
      next.add(dlKey);
      return next;
    });
    setDownloadErrors((prev) => {
      if (!prev[itemHash]) return prev;
      const next = { ...prev };
      delete next[itemHash];
      return next;
    });
    showToastRef.current(t.downloading);

    try {
      const res = await fetch(`${apiBase}/api/download/request?hash=${encodeURIComponent(itemHash)}&type=${type}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.download_url) {
          const isAndroid = /Android/i.test(ua);
          const isIOS = /iPhone|iPad|iPod/i.test(ua);
          const isInAppWebview = /Instagram|FBAN|FBAV/i.test(ua);

          if (type === 'pdf' || type === 'midi' || type === 'midi_slow') {
            if (isIOS || isInAppWebview) {
              window.location.href = data.download_url;
            } else {
              const cleanSongName = (itemSongName || 'Meloscribe')
                .replace(/[/\\?%*:|"<>]/g, '')
                .trim();
              let filename = `${cleanSongName}.pdf`;
              if (type === 'midi') filename = `${cleanSongName}.mid`;
              else if (type === 'midi_slow') filename = `${cleanSongName} slow.mid`;

              try {
                const fileRes = await fetch(data.download_url);
                if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status}`);
                const blob = await fileRes.blob();
                const blobUrl = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
              } catch {
                const link = document.createElement('a');
                link.href = data.download_url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.setAttribute('download', filename);
                document.body.appendChild(link);
                link.click();
                setTimeout(() => {
                  if (document.body.contains(link)) document.body.removeChild(link);
                }, 2000);
              }
            }
          } else if (isAndroid || isIOS) {
            window.location.href = data.download_url;
          } else {
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.style.position = 'absolute';
            iframe.style.width = '0px';
            iframe.style.height = '0px';
            iframe.style.border = 'none';
            iframe.src = data.download_url;
            document.body.appendChild(iframe);
            setTimeout(() => {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            }, 60000);
          }

          showToastRef.current(t.downloadSuccess);
          if (typeof data.download_count === 'number') {
            onUpdateItemCount(itemHash, data.download_count);
          } else {
            const currentItem = items.find((i) => i.download_hash === itemHash);
            onUpdateItemCount(itemHash, (currentItem?.download_count || 0) + 1);
          }
        } else {
          showToastRef.current(t.errDownload);
          setDownloadErrors((prev) => ({ ...prev, [itemHash]: t.errDownload }));
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        const errMsg = errData.error || t.errFailed;
        showToastRef.current(errMsg);
        setDownloadErrors((prev) => ({ ...prev, [itemHash]: String(errMsg) }));
        if (
          res.status === 403 &&
          (errData.code === 'DOWNLOAD_LIMIT_REACHED' ||
            (typeof errMsg === 'string' && errMsg.toLowerCase().includes('limit reached')))
        ) {
          onUpdateItemCount(itemHash, 50);
        }
      }
    } catch (err) {
      console.error('Download request failed:', err);
      showToastRef.current(t.errNetwork);
      setDownloadErrors((prev) => ({ ...prev, [itemHash]: t.errNetwork }));
    } finally {
      setDownloadingKeys((prev) => {
        const next = new Set(prev);
        next.delete(dlKey);
        return next;
      });
    }
  };

  const toggleGroupDrawer = (groupKey: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  return (
    <>
      <div className="space-y-2.5">
        {songGroups.map((group) => {
          const hasBoth = Boolean(group.original && group.easy);
          const groupActiveMatchesEasy = group.easy?.download_hash === activePracticeHash;
          const groupActiveMatchesOrig = group.original?.download_hash === activePracticeHash;
          const explicitChoice = selectedVariantByGroup[group.key];
          const chosenVariant: 'original' | 'easy' =
            hasBoth
              ? explicitChoice || (groupActiveMatchesEasy ? 'easy' : 'original')
              : group.original
                ? 'original'
                : 'easy';

          const activeItem =
            (chosenVariant === 'easy' ? group.easy : group.original) ||
            group.original ||
            group.easy ||
            group.fallbackItems[0];

          if (!activeItem) return null;

          const itemHash = activeItem.download_hash;
          const isLimitReached = activeItem.download_count >= 50;
          const downloadPct = Math.min((activeItem.download_count / 50) * 100, 100);
          const itemRating = ratingsMap[itemHash] ?? null;
          const isExpanded = expandedGroups.has(group.key);
          const isStudioOpen = expandedSongKey === group.key;
          const coverSrc = getSongCoverSrc(activeItem.song_name);

          return (
            <div
              key={group.key}
              data-song-card={group.key}
              className={`max-w-7xl mx-auto w-full rounded-2xl bg-[#0c1219]/90 border backdrop-blur-md overflow-hidden transition-all duration-200 ${
                isStudioOpen
                  ? 'border-cyan-400/45 shadow-[0_0_25px_rgba(34,211,238,0.08)]'
                  : 'border-white/10 hover:border-white/25'
              }`}
            >
              {/* Compact Row (Click header to toggle inline Practice Studio) */}
              <div
                onClick={() => handleToggleStudio(group.key, itemHash)}
                className="min-h-[60px] px-3 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5 cursor-pointer select-none"
              >
                <div className="flex items-center justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-dark-900 flex-shrink-0 flex items-center justify-center border border-white/10 overflow-hidden relative">
                      {coverSrc && (
                        <img
                          src={coverSrc}
                          alt={group.title}
                          className="w-full h-full object-cover relative z-10"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                      <Music className="w-4 h-4 text-neon-cyan absolute" />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="font-semibold text-white text-sm sm:text-base truncate">
                        {group.title}
                      </span>

                      {hasBoth ? (
                        <div
                          role="group"
                          aria-label={`${group.title} difficulty switch`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center rounded-lg bg-black/30 border border-white/10 p-0.5 shrink-0"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVariantByGroup((prev) => ({ ...prev, [group.key]: 'original' }));
                              if (group.original && isStudioOpen) {
                                onSelectPracticeHash(group.original.download_hash);
                              }
                            }}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              chosenVariant === 'original'
                                ? 'bg-[#00f5ff]/20 text-[#00f5ff] border border-[#00f5ff]/40'
                                : 'text-gray-400 hover:text-white border border-transparent'
                            }`}
                          >
                            {t.variantOriginal}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVariantByGroup((prev) => ({ ...prev, [group.key]: 'easy' }));
                              if (group.easy && isStudioOpen) {
                                onSelectPracticeHash(group.easy.download_hash);
                              }
                            }}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                              chosenVariant === 'easy'
                                ? 'bg-[#00f5ff]/20 text-[#00f5ff] border border-[#00f5ff]/40'
                                : 'text-gray-400 hover:text-white border border-transparent'
                            }`}
                          >
                            {t.variantEasy}
                          </button>
                        </div>
                      ) : (
                        isEasyArrangementName(activeItem.song_name) && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-neon-cyan/15 text-neon-cyan border border-neon-cyan/30 shrink-0">
                            {t.variantEasy}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Mobile inline thumbs rating cleanly aligned right on Row 1 */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="sm:hidden inline-flex items-center gap-0.5 shrink-0"
                    title={t.rateTooltip}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRating(itemHash, 'up');
                      }}
                      disabled={submittingRatingHash === itemHash}
                      className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                        itemRating === 'up'
                          ? 'bg-neon-cyan/15 text-neon-cyan scale-105'
                          : 'text-gray-400 hover:text-neon-cyan hover:bg-white/[0.04]'
                      }`}
                      aria-label="Thumbs up"
                      aria-pressed={itemRating === 'up'}
                    >
                      <MeloThumbUp className="w-3.5 h-3.5" active={itemRating === 'up'} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRating(itemHash, 'down');
                      }}
                      disabled={submittingRatingHash === itemHash}
                      className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                        itemRating === 'down'
                          ? 'bg-neon-pink/15 text-neon-pink scale-105'
                          : 'text-gray-400 hover:text-neon-pink hover:bg-white/[0.04]'
                      }`}
                      aria-label="Thumbs down"
                      aria-pressed={itemRating === 'down'}
                    >
                      <MeloThumbDown className="w-3.5 h-3.5" active={itemRating === 'down'} />
                    </button>
                  </div>
                </div>

                {/* Direct Action Controls — Single Clean Horizontal Line on Mobile & Desktop */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1.5 sm:gap-2 sm:shrink-0 cursor-default"
                >
                  <button
                    type="button"
                    data-practice-toggle={group.key}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStudio(group.key, itemHash);
                    }}
                    aria-expanded={isStudioOpen}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      isStudioOpen
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200 hover:bg-cyan-400/25 shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                        : 'border-cyan-400/45 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 hover:border-cyan-400/70'
                    }`}
                  >
                    {isStudioOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>{t.closeStudioBtn}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>{t.practiceBtn}</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(itemHash, activeItem.song_name, 'pdf');
                    }}
                    disabled={isLimitReached || downloadingKeys.has(`${itemHash}:pdf`)}
                    className="px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white border border-neon-cyan bg-gradient-to-r from-neon-cyan/20 to-neon-pink/20 hover:from-neon-cyan/30 hover:to-neon-pink/30 hover:shadow-neon-cyan-subtle disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {downloadingKeys.has(`${itemHash}:pdf`) ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-neon-cyan" />
                    )}
                    <span className="sm:hidden">{t.pdfBtnShort}</span>
                    <span className="hidden sm:inline">{t.pdfBtnText}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleGroupDrawer(group.key);
                    }}
                    aria-expanded={isExpanded}
                    className="ml-auto sm:ml-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25 inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer tabular-nums whitespace-nowrap shrink-0"
                  >
                    <span className="sm:hidden">{t.offlineFilesShort}</span>
                    <span className="hidden sm:inline">{t.offlineFilesBtn}</span>
                    <span className="font-mono text-[10px] text-gray-400">
                      {activeItem.download_count}/50
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-neon-cyan' : ''
                      }`}
                    />
                  </button>

                  {/* Desktop inline MeloThumbs Rating */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="hidden sm:inline-flex items-center gap-0.5 pl-0.5"
                    title={t.rateTooltip}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRating(itemHash, 'up');
                      }}
                      disabled={submittingRatingHash === itemHash}
                      className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                        itemRating === 'up'
                          ? 'bg-neon-cyan/15 text-neon-cyan scale-105'
                          : 'text-gray-400 hover:text-neon-cyan hover:bg-white/[0.04]'
                      }`}
                      title={`${t.rateTooltip} — ${t.ratingUp}`}
                      aria-label="Thumbs up"
                      aria-pressed={itemRating === 'up'}
                    >
                      <MeloThumbUp className="w-3.5 h-3.5" active={itemRating === 'up'} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRating(itemHash, 'down');
                      }}
                      disabled={submittingRatingHash === itemHash}
                      className={`p-1.5 rounded-lg transition-all duration-200 cursor-pointer ${
                        itemRating === 'down'
                          ? 'bg-neon-pink/15 text-neon-pink scale-105'
                          : 'text-gray-400 hover:text-neon-pink hover:bg-white/[0.04]'
                      }`}
                      title={`${t.rateTooltip} — ${t.ratingDown}`}
                      aria-label="Thumbs down"
                      aria-pressed={itemRating === 'down'}
                    >
                      <MeloThumbDown className="w-3.5 h-3.5" active={itemRating === 'down'} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Collapsible Offline Files Drawer */}
              {isExpanded && (
                <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-white/10 bg-black/25">
                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 mb-1.5">
                    <span>{t.downloadsUsed}</span>
                    <span className="font-mono font-semibold text-gray-700 dark:text-gray-300 tabular-nums">
                      {activeItem.download_count} / 50
                    </span>
                  </div>
                  <div className="w-full h-1 bg-gray-200 dark:bg-dark-950 rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                        isLimitReached ? 'from-neon-pink to-neon-pink' : 'from-neon-cyan to-neon-pink'
                      }`}
                      style={{ width: `${downloadPct}%` }}
                    />
                  </div>

                  {isLimitReached && (
                    <div className="mb-3 p-3 rounded-xl border border-neon-pink/20 bg-neon-pink/5 text-xs text-neon-pink flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                      <span className="leading-relaxed">{t.limitWarningText}</span>
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <a
                          href={`mailto:info@meloscribe.dev?subject=${encodeURIComponent(t.emailSubject)} - Order #${itemHash}`}
                          className="px-3 py-1.5 bg-neon-pink hover:bg-neon-pink/90 text-white font-bold rounded-lg text-xs transition-all shrink-0 cursor-pointer text-center flex-1 sm:flex-none"
                        >
                          {t.emailBtnText}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            openSupportModal({
                              category: 'support',
                              errorContext: `Download limit reached for "${activeItem.song_name}" (Order #${itemHash})`,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-gray-200 font-semibold text-xs transition-colors cursor-pointer shrink-0"
                        >
                          {t.reportIssue}
                        </button>
                      </div>
                    </div>
                  )}

                  {downloadErrors[itemHash] && (
                    <div className="mb-3 p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <span className="leading-relaxed">{downloadErrors[itemHash]}</span>
                      <button
                        type="button"
                        onClick={() =>
                          openSupportModal({
                            category: 'bug',
                            errorContext: `Download error for "${activeItem.song_name}" (#${itemHash}): ${downloadErrors[itemHash]}`,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-white font-semibold text-xs transition-colors cursor-pointer shrink-0"
                      >
                        {t.reportIssue}
                      </button>
                    </div>
                  )}

                  {/* 2-Column Offline Files Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Video (Original) */}
                    <div className="p-3 rounded-xl border border-gray-200/80 bg-white/60 dark:border-white/10 dark:bg-[#14141a]/80 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/20 flex-shrink-0">
                          <Tv className="w-4 h-4 text-neon-cyan" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-gray-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5 leading-tight">
                            <span className="truncate">{t.originalVideoLabel}</span>
                            <span className="group relative inline-block cursor-help shrink-0">
                              <Info className="w-3 h-3 text-gray-400 hover:text-neon-cyan transition-colors" />
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-dark-900/95 border border-dark-600 text-gray-300 text-[11px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 shadow-2xl z-50 text-center font-normal backdrop-blur-md">
                                {t.originalVideoTooltip}
                              </span>
                            </span>
                          </h4>
                          <p className="text-gray-500 text-[11px] mt-0.5 truncate">{t.originalVideoDesc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownload(itemHash, activeItem.song_name, 'video')}
                        disabled={isLimitReached || downloadingKeys.has(`${itemHash}:video`)}
                        className="w-full py-2 px-3 rounded-lg font-semibold text-xs text-white transition-all border border-neon-cyan bg-gradient-to-r from-neon-cyan/20 to-neon-pink/20 hover:from-neon-cyan/30 hover:to-neon-pink/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {downloadingKeys.has(`${itemHash}:video`) ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-neon-cyan" />
                        )}
                        <span>{t.videoBtnText}</span>
                      </button>
                    </div>

                    {/* Video (Slow) */}
                    <div className="p-3 rounded-xl border border-gray-200/80 bg-white/60 dark:border-white/10 dark:bg-[#14141a]/80 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/20 flex-shrink-0">
                          <Tv className="w-4 h-4 text-neon-cyan opacity-80" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-gray-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5 leading-tight">
                            <span className="truncate">{t.slowVideoLabel}</span>
                            <span className="group relative inline-block cursor-help shrink-0">
                              <Info className="w-3 h-3 text-gray-400 hover:text-neon-cyan transition-colors" />
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-dark-900/95 border border-dark-600 text-gray-300 text-[11px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 shadow-2xl z-50 text-center font-normal backdrop-blur-md">
                                {t.slowVideoTooltip}
                              </span>
                            </span>
                          </h4>
                          <p className="text-gray-500 text-[11px] mt-0.5 truncate">{t.slowVideoDesc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownload(itemHash, activeItem.song_name, 'video_slow')}
                        disabled={isLimitReached || downloadingKeys.has(`${itemHash}:video_slow`)}
                        className="w-full py-2 px-3 rounded-lg font-semibold text-xs text-white transition-all border border-neon-cyan/60 bg-gradient-to-r from-neon-cyan/10 to-neon-pink/10 hover:from-neon-cyan/20 hover:to-neon-pink/20 hover:border-neon-cyan disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {downloadingKeys.has(`${itemHash}:video_slow`) ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-neon-cyan" />
                        )}
                        <span>{t.videoBtnText}</span>
                      </button>
                    </div>

                    {/* MIDI (Original) */}
                    <div className="p-3 rounded-xl border border-gray-200/80 bg-white/60 dark:border-white/10 dark:bg-[#14141a]/80 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 rounded-lg bg-neon-pink/10 border border-neon-pink/20 flex-shrink-0">
                          <Music className="w-4 h-4 text-neon-pink" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-gray-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5 leading-tight">
                            <span className="truncate">{t.originalMidiLabel}</span>
                            <span className="group relative inline-block cursor-help shrink-0">
                              <Info className="w-3 h-3 text-gray-400 hover:text-neon-pink transition-colors" />
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-dark-900/95 border border-dark-600 text-gray-300 text-[11px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 shadow-2xl z-50 text-center font-normal backdrop-blur-md">
                                {t.originalMidiTooltip}
                              </span>
                            </span>
                          </h4>
                          <p className="text-gray-500 text-[11px] mt-0.5 truncate">{t.originalMidiDesc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownload(itemHash, activeItem.song_name, 'midi')}
                        disabled={isLimitReached || downloadingKeys.has(`${itemHash}:midi`)}
                        className="w-full py-2 px-3 rounded-lg font-semibold text-xs text-white transition-all border border-neon-pink bg-gradient-to-r from-neon-cyan/15 to-neon-pink/15 hover:from-neon-cyan/25 hover:to-neon-pink/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {downloadingKeys.has(`${itemHash}:midi`) ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-neon-pink" />
                        )}
                        <span>{t.midiBtnText}</span>
                      </button>
                    </div>

                    {/* MIDI (Slow) */}
                    <div className="p-3 rounded-xl border border-gray-200/80 bg-white/60 dark:border-white/10 dark:bg-[#14141a]/80 flex flex-col justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 rounded-lg bg-neon-pink/10 border border-neon-pink/20 flex-shrink-0">
                          <Music className="w-4 h-4 text-neon-pink opacity-80" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-gray-900 dark:text-white text-xs sm:text-sm flex items-center gap-1.5 leading-tight">
                            <span className="truncate">{t.slowMidiLabel}</span>
                            <span className="group relative inline-block cursor-help shrink-0">
                              <Info className="w-3 h-3 text-gray-400 hover:text-neon-pink transition-colors" />
                              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-dark-900/95 border border-dark-600 text-gray-300 text-[11px] rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 shadow-2xl z-50 text-center font-normal backdrop-blur-md">
                                {t.slowMidiTooltip}
                              </span>
                            </span>
                          </h4>
                          <p className="text-gray-500 text-[11px] mt-0.5 truncate">{t.slowMidiDesc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownload(itemHash, activeItem.song_name, 'midi_slow')}
                        disabled={isLimitReached || downloadingKeys.has(`${itemHash}:midi_slow`)}
                        className="w-full py-2 px-3 rounded-lg font-semibold text-xs text-white transition-all border border-neon-pink/60 bg-gradient-to-r from-neon-cyan/10 to-neon-pink/10 hover:from-neon-cyan/20 hover:to-neon-pink/20 hover:border-neon-pink disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {downloadingKeys.has(`${itemHash}:midi_slow`) ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-neon-pink" />
                        )}
                        <span>{t.midiBtnText}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Inline Practice Studio Accordion inside the expanded song card */}
              {isStudioOpen && (
                <div id="practice-studio-wrapper" className="w-full border-t border-white/10">
                  <PracticePlayground
                    items={[{ song_name: activeItem.song_name, download_hash: itemHash }]}
                    activeHash={itemHash}
                    onSelectSong={(nextHash) => onSelectPracticeHash(nextHash)}
                    language={language}
                    apiBase={apiBase}
                    embedded
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* TikTok In-App Helper Modal */}
      {showTiktokModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowTiktokModal(false)}
            className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
          >
            <div className="flex justify-end pt-1 pr-1 pointer-events-none">
              <div className="inline-flex items-center gap-2 rounded-full bg-dark-900/95 border border-neon-cyan/50 px-3.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] text-xs font-semibold text-neon-cyan">
                <span>{t.tapHere}</span>
                <ArrowUpRight className="w-4 h-4 flex-shrink-0" />
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center">
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-500/80 p-5 shadow-2xl text-left"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="font-display font-bold text-base text-gray-900 dark:text-white">
                    {t.tiktokModalTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowTiktokModal(false)}
                    className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
                    aria-label={t.closeBtn}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <ol className="space-y-2.5 text-sm text-gray-600 dark:text-gray-300 mb-5">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-neon-cyan/15 text-neon-cyan font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                      1
                    </span>
                    <span>{t.tiktokStep1}</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-neon-pink/15 text-neon-pink font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                      2
                    </span>
                    <span>{t.tiktokStep2}</span>
                  </li>
                </ol>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.href).catch(() => {});
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2500);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan text-xs font-semibold hover:bg-neon-cyan/20 transition-colors"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? t.copiedLinkBtn : t.copyLinkBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTiktokModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-dark-600 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors"
                  >
                    {t.closeBtn}
                  </button>
                </div>
              </div>
            </div>

            <div />
          </div>,
          document.body
        )}
    </>
  );
}
