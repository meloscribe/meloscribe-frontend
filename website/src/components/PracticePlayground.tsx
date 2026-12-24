import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import InteractiveScorePane, { beatToTimeSec, ScoreSyncData, timeSecToBeat } from './InteractiveScorePane';
import { openSupportModal } from '../lib/supportTrigger';
import {
  AlertCircle,
  Bookmark,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Repeat,
  Settings,
  Timer,
  TrendingUp,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export interface PracticeSongItem {
  song_name: string;
  download_hash: string;
}

interface PracticePlaygroundProps {
  items: PracticeSongItem[];
  activeHash: string;
  onSelectSong: (hash: string) => void;
  onDownloadPdf?: (hash: string, songName: string) => void;
  onShowSheetChange?: (show: boolean) => void;
  embedded?: boolean;
  language: string;
  apiBase: string;
}

type StreamSourceType = 'video' | 'video_slow';

interface StoredPracticeState {
  targetRate: number;
  countInEnabled: boolean;
  countInSoundEnabled: boolean;
  metronomeEnabled: boolean;
  loopARatio: number | null;
  loopBRatio: number | null;
  bookmarks: number[];
}

const STREAM_CACHE_TTL_MS = 45 * 60 * 1000;
const DEFAULT_KEYSIGHT_PREROLL_SEC = 3.061;
const AUDIO_PREFS_KEY = 'meloscribe_studio_audio_prefs';

const MOBILE_AUDIO_GAIN_BOOST = 2.6;

const isMobileAudioDevice = (): boolean => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return Boolean(coarse && navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
};

interface StudioAudioPrefs {
  videoVolume: number;
  videoMuted: boolean;
  metronomeVolume: number;
  metronomeSyncMs: number;
  volCalibratedV2?: boolean;
  metronomeDefaultV2?: boolean;
}

const loadStudioAudioPrefs = (): StudioAudioPrefs => {
  const mobile = isMobileAudioDevice();
  const defaults: StudioAudioPrefs = {
    videoVolume: mobile ? 0.8 : 0.5,
    videoMuted: false,
    metronomeVolume: 0.5,
    metronomeSyncMs: 0,
    volCalibratedV2: true,
    metronomeDefaultV2: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    const rawVol =
      typeof p.videoVolume === 'number' && p.videoVolume >= 0 && p.videoVolume <= 1
        ? p.videoVolume
        : defaults.videoVolume;
    // Calibrate once when transitioning to +6 dB boosted practice streams so old 80–100% users aren't blasted
    const calibratedVol = !p.volCalibratedV2 && rawVol > 0.65 ? 0.5 : rawVol;
    const rawMet =
      typeof p.metronomeVolume === 'number' && p.metronomeVolume >= 0.1 && p.metronomeVolume <= 1
        ? p.metronomeVolume
        : 0.5;
    // Migrate legacy default (0.75) once to 50%
    const calibratedMet = !p.metronomeDefaultV2 && Math.abs(rawMet - 0.75) < 0.01 ? 0.5 : rawMet;
    return {
      videoVolume: calibratedVol,
      videoMuted: Boolean(p.videoMuted),
      metronomeVolume: calibratedMet,
      metronomeSyncMs:
        typeof p.metronomeSyncMs === 'number' && p.metronomeSyncMs >= -200 && p.metronomeSyncMs <= 100
          ? p.metronomeSyncMs
          : 0,
      volCalibratedV2: true,
      metronomeDefaultV2: true,
    };
  } catch {
    return defaults;
  }
};

function MetronomeIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 20h14L14.5 4h-5L5 20Z" />
      <path d="M12 16l4.5-9.5" />
      <circle cx="15.5" cy="9" r="1.5" fill="currentColor" />
    </svg>
  );
}

const translations = {
  en: {
    studioTitle: 'Practice Studio',
    fullscreenEnter: 'Fullscreen',
    fullscreenExit: 'Exit Fullscreen',
    showSheet: 'Show Sheet',
    hideSheet: 'Hide Sheet',
    showSheetShort: 'Sheet',
    hideSheetShort: 'Hide',
    openSheet: 'Open Sheet',
    loadingStream: 'Loading practice video...',
    streamError: 'Could not load the practice video stream.',
    retry: 'Retry',
    reportIssue: 'Report this issue',
    metronomeBadge: 'Metronome',
    metronomeTitle: 'Toggle warm acoustic beat metronome during playback',
    countInBadge: 'Count-In',
    countInTitle: '1-bar beat count-in before play',
    countInSoundTitle: 'Toggle count-in click sound',
    loopSection: 'Loop Section',
    loopSectionShort: 'Loop',
    setEnd: 'Set End',
    pinTitle: 'Save measure pin (max 3)',
    speedResetTitle: 'Tap to reset speed to 1.0x',
    tapCancelCountIn: 'Tap to cancel',
    settingsTitle: 'Audio & Studio Settings',
    metronomeVolumeLabel: 'Metronome Volume',
    countInAudioLabel: 'Count-In Click Sound',
    metronomeSyncLabel: 'Click Sync Trim',
    videoVolumeTitle: 'Video Volume',
    muteLabel: 'Mute',
    unmuteLabel: 'Unmute',
    onLabel: 'On',
    offLabel: 'Off',
    resetSyncTitle: 'Reset to 0 ms',
    playVideo: 'Start video',
    rampShort: 'Auto-Ramp',
    rampTitle: 'Auto-Ramp Speed Trainer',
    rampTargetLabel: 'Target speed',
    rampStepLabel: 'Step',
    rampEveryLabel: 'Increase every',
    rampEvery1: '1 loop',
    rampEvery2: '2 loops',
    rampGoalReached: 'Target reached',
    rampLowerHint: 'Lower speed below target to start ramping automatically.',
  },
  de: {
    studioTitle: 'Practice Studio',
    fullscreenEnter: 'Vollbild',
    fullscreenExit: 'Vollbild aus',
    showSheet: 'Noten zeigen',
    hideSheet: 'Noten ausblenden',
    showSheetShort: 'Noten',
    hideSheetShort: 'Aus',
    openSheet: 'Noten öffnen',
    loadingStream: 'Übungsvideo wird geladen...',
    streamError: 'Das Übungsvideo konnte nicht geladen werden.',
    retry: 'Erneut laden',
    reportIssue: 'Problem melden',
    metronomeBadge: 'Metronom',
    metronomeTitle: 'Akustisches Metronom beim Abspielen an/aus',
    countInBadge: 'Vorzähler',
    countInTitle: '1 Takt Vorzähler vor dem Start',
    countInSoundTitle: 'Klick-Ton an/aus',
    loopSection: 'Loop setzen',
    loopSectionShort: 'Loop',
    setEnd: 'Ende setzen',
    pinTitle: 'Takt-Lesezeichen setzen (max. 3)',
    speedResetTitle: 'Tippen für 1.0x',
    tapCancelCountIn: 'Tippen zum Abbrechen',
    settingsTitle: 'Audio- & Studio-Einstellungen',
    metronomeVolumeLabel: 'Metronom-Lautstärke',
    countInAudioLabel: 'Vorzähler-Klickton',
    metronomeSyncLabel: 'Klick-Feinabgleich',
    videoVolumeTitle: 'Video-Lautstärke',
    muteLabel: 'Stumm',
    unmuteLabel: 'Ton an',
    onLabel: 'An',
    offLabel: 'Aus',
    resetSyncTitle: 'Auf 0 ms zurücksetzen',
    playVideo: 'Video starten',
    rampShort: 'Tempo +',
    rampTitle: 'Auto-Ramp Tempo-Trainer',
    rampTargetLabel: 'Zieltempo',
    rampStepLabel: 'Schritt',
    rampEveryLabel: 'Steigern alle',
    rampEvery1: '1 Loop',
    rampEvery2: '2 Loops',
    rampGoalReached: 'Ziel erreicht',
    rampLowerHint: 'Stell das Tempo unter dein Ziel, damit es pro Loop automatisch steigt.',
  },
  fr: {
    studioTitle: 'Practice Studio',
    fullscreenEnter: 'Plein écran',
    fullscreenExit: 'Quitter',
    showSheet: 'Voir partition',
    hideSheet: 'Masquer partition',
    showSheetShort: 'Part.',
    hideSheetShort: 'Masq.',
    openSheet: 'Ouvrir partition',
    loadingStream: 'Chargement de la vidéo...',
    streamError: 'Impossible de charger le flux vidéo.',
    retry: 'Réessayer',
    reportIssue: 'Signaler un problème',
    metronomeBadge: 'Métronome',
    metronomeTitle: 'Activer/désactiver le métronome acoustique pendant la lecture',
    countInBadge: 'Décompte',
    countInTitle: 'Décompte d’une mesure avant lecture',
    countInSoundTitle: 'Son du clic activé/désactivé',
    loopSection: 'Boucler section',
    loopSectionShort: 'Boucle',
    setEnd: 'Fin boucle',
    pinTitle: 'Ajouter un repère (max 3)',
    speedResetTitle: 'Toucher pour réinitialiser à 1.0x',
    tapCancelCountIn: 'Toucher pour annuler',
    settingsTitle: 'Paramètres audio',
    metronomeVolumeLabel: 'Volume du métronome',
    countInAudioLabel: 'Clic du décompte',
    metronomeSyncLabel: 'Décalage du clic',
    videoVolumeTitle: 'Volume vidéo',
    muteLabel: 'Muet',
    unmuteLabel: 'Son activé',
    onLabel: 'Activé',
    offLabel: 'Désactivé',
    resetSyncTitle: 'Réinitialiser à 0 ms',
    playVideo: 'Démarrer la vidéo',
    rampShort: 'Tempo +',
    rampTitle: 'Accélération progressive',
    rampTargetLabel: 'Vitesse cible',
    rampStepLabel: 'Palier',
    rampEveryLabel: 'Augmenter chaque',
    rampEvery1: '1 boucle',
    rampEvery2: '2 boucles',
    rampGoalReached: 'Objectif atteint',
    rampLowerHint: 'Réduisez la vitesse sous la cible pour démarrer.',
  },
  es: {
    studioTitle: 'Practice Studio',
    fullscreenEnter: 'Pantalla completa',
    fullscreenExit: 'Salir',
    showSheet: 'Ver partitura',
    hideSheet: 'Ocultar partitura',
    showSheetShort: 'Part.',
    hideSheetShort: 'Ocult.',
    openSheet: 'Abrir partitura',
    loadingStream: 'Cargando vídeo de práctica...',
    streamError: 'No se pudo cargar el vídeo.',
    retry: 'Reintentar',
    reportIssue: 'Reportar este problema',
    metronomeBadge: 'Metrónomo',
    metronomeTitle: 'Activar/desactivar metrónomo acústico durante la reproducción',
    countInBadge: 'Cuenta',
    countInTitle: '1 compás de cuenta atrás antes de reproducir',
    countInSoundTitle: 'Activar/desactivar clic',
    loopSection: 'Crear bucle',
    loopSectionShort: 'Bucle',
    setEnd: 'Fijar fin',
    pinTitle: 'Guardar marcador (máx. 3)',
    speedResetTitle: 'Toca para volver a 1.0x',
    tapCancelCountIn: 'Toca para cancelar',
    settingsTitle: 'Ajustes de audio',
    metronomeVolumeLabel: 'Volumen del metrónomo',
    countInAudioLabel: 'Sonido de cuenta atrás',
    metronomeSyncLabel: 'Ajuste de clic',
    videoVolumeTitle: 'Volumen del vídeo',
    muteLabel: 'Silenciar',
    unmuteLabel: 'Activar audio',
    onLabel: 'Sí',
    offLabel: 'No',
    resetSyncTitle: 'Restablecer a 0 ms',
    playVideo: 'Iniciar vídeo',
    rampShort: 'Tempo +',
    rampTitle: 'Entrenador Auto-Ramp',
    rampTargetLabel: 'Velocidad objetivo',
    rampStepLabel: 'Paso',
    rampEveryLabel: 'Subir cada',
    rampEvery1: '1 bucle',
    rampEvery2: '2 bucles',
    rampGoalReached: 'Meta alcanzada',
    rampLowerHint: 'Baja la velocidad por debajo del objetivo para empezar.',
  },
  it: {
    studioTitle: 'Practice Studio',
    fullscreenEnter: 'Schermo intero',
    fullscreenExit: 'Esci',
    showSheet: 'Mostra spartito',
    hideSheet: 'Nascondi spartito',
    showSheetShort: 'Spart.',
    hideSheetShort: 'Nascondi',
    openSheet: 'Apri spartito',
    loadingStream: 'Caricamento video di studio...',
    streamError: 'Impossibile caricare il video.',
    retry: 'Riprova',
    reportIssue: 'Segnala questo problema',
    metronomeBadge: 'Metronomo',
    metronomeTitle: 'Attiva/disattiva metronomo acustico durante la riproduzione',
    countInBadge: 'Conteggio',
    countInTitle: '1 battuta di conteggio prima di iniziare',
    countInSoundTitle: 'Suono clic on/off',
    loopSection: 'Imposta loop',
    loopSectionShort: 'Loop',
    setEnd: 'Fine loop',
    pinTitle: 'Salva segnalibro (max 3)',
    speedResetTitle: 'Tocca per 1.0x',
    tapCancelCountIn: 'Tocca per annullare',
    settingsTitle: 'Impostazioni audio',
    metronomeVolumeLabel: 'Volume metronomo',
    countInAudioLabel: 'Suono conteggio',
    metronomeSyncLabel: 'Calibrazione clic',
    videoVolumeTitle: 'Volume video',
    muteLabel: 'Muto',
    unmuteLabel: 'Attiva audio',
    onLabel: 'On',
    offLabel: 'Off',
    resetSyncTitle: 'Ripristina a 0 ms',
    playVideo: 'Avvia video',
    rampShort: 'Tempo +',
    rampTitle: 'Trainer Auto-Ramp',
    rampTargetLabel: 'Velocità target',
    rampStepLabel: 'Passo',
    rampEveryLabel: 'Aumenta ogni',
    rampEvery1: '1 loop',
    rampEvery2: '2 loop',
    rampGoalReached: 'Obiettivo raggiunto',
    rampLowerHint: "Abbassa la velocità sotto l'obiettivo per iniziare.",
  },
};

const formatSec = (secs: number | null | undefined): string => {
  if (secs === null || secs === undefined || !Number.isFinite(secs) || secs < 0) return '0:00';
  const total = Math.floor(secs);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const formatRate = (rate: number): string => {
  const rounded = Math.round(rate * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded.toFixed(1) : rounded.toString()}x`;
};

const loadStoredState = (hash: string): StoredPracticeState => {
  const defaults: StoredPracticeState = {
    targetRate: 1.0,
    countInEnabled: false,
    countInSoundEnabled: true,
    metronomeEnabled: false,
    loopARatio: null,
    loopBRatio: null,
    bookmarks: [],
  };
  if (!hash || typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(`meloscribe_practice_${hash}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const savedRate =
      typeof parsed.targetRate === 'number'
        ? parsed.targetRate
        : typeof parsed.playbackRate === 'number'
          ? parsed.playbackRate
          : 1.0;
    return {
      targetRate: savedRate >= 0.45 && savedRate <= 1.2 ? savedRate : 1.0,
      countInEnabled: Boolean(parsed.countInEnabled),
      countInSoundEnabled: parsed.countInSoundEnabled === undefined ? true : Boolean(parsed.countInSoundEnabled),
      metronomeEnabled: Boolean(parsed.metronomeEnabled),
      loopARatio:
        typeof parsed.loopARatio === 'number' && parsed.loopARatio >= 0 && parsed.loopARatio <= 1
          ? parsed.loopARatio
          : null,
      loopBRatio:
        typeof parsed.loopBRatio === 'number' && parsed.loopBRatio >= 0 && parsed.loopBRatio <= 1
          ? parsed.loopBRatio
          : null,
      bookmarks: Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks.filter((n: unknown) => typeof n === 'number' && n >= 0).slice(0, 3)
        : [],
    };
  } catch {
    return defaults;
  }
};

export default function PracticePlayground({
  items,
  activeHash,
  onSelectSong: _onSelectSong,
  onShowSheetChange,
  embedded = false,
  language,
  apiBase,
}: PracticePlaygroundProps) {
  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = (['de', 'en', 'fr', 'es', 'it'].includes(cleanLang)
    ? cleanLang
    : 'en') as keyof typeof translations;
  const t = translations[activeLang];

  const activeItem = items.find((i) => i.download_hash === activeHash) || items[0];
  const activeSongHash = activeItem?.download_hash || activeHash;

  const initialState = loadStoredState(activeSongHash);

  const [targetRate, setTargetRate] = useState<number>(initialState.targetRate);
  const [slowAvailableByHash, setSlowAvailableByHash] = useState<Record<string, boolean>>({});
  const [durationsByHash, setDurationsByHash] = useState<
    Record<string, { normal: number | null; slow: number | null }>
  >({});

  const [syncData, setSyncData] = useState<ScoreSyncData | null>(null);
  const [countInEnabled, setCountInEnabled] = useState<boolean>(initialState.countInEnabled);
  const [countInSoundEnabled, setCountInSoundEnabled] = useState<boolean>(initialState.countInSoundEnabled);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(initialState.metronomeEnabled);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<number[]>(initialState.bookmarks);
  const [autoRampEnabled, setAutoRampEnabled] = useState<boolean>(false);
  const [rampStep, setRampStep] = useState<number>(0.05);
  const [rampTargetRate, setRampTargetRate] = useState<number>(1.0);
  const [rampEveryLoops, setRampEveryLoops] = useState<1 | 2>(1);
  const [showRampPopover, setShowRampPopover] = useState<boolean>(false);
  const [rampReachedTarget, setRampReachedTarget] = useState<boolean>(false);

  const [showSheet, setShowSheet] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  useEffect(() => {
    onShowSheetChange?.(showSheet);
  }, [showSheet, onShowSheetChange]);

  interface DeckMediaState {
    url: string | null;
    cors: boolean;
    loading: boolean;
    error: string | null;
  }
  const [deckStates, setDeckStates] = useState<Record<StreamSourceType, DeckMediaState>>({
    video: { url: null, cors: false, loading: true, error: null },
    video_slow: { url: null, cors: false, loading: false, error: null },
  });
  const [streamSourceLoaded, setStreamSourceLoaded] = useState<StreamSourceType>(() =>
    initialState.targetRate < 0.85 ? 'video_slow' : 'video'
  );
  const streamUrl = deckStates[streamSourceLoaded].url;
  const loadingStream = deckStates[streamSourceLoaded].loading && !deckStates[streamSourceLoaded].url;
  const streamError = deckStates[streamSourceLoaded].error;

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [countInDisplay, setCountInDisplay] = useState<{ beat: number; isDownbeat: boolean } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isNativeFs, setIsNativeFs] = useState<boolean>(false);

  const initialAudioPrefs = useMemo(() => loadStudioAudioPrefs(), []);
  const [videoVolume, setVideoVolume] = useState<number>(initialAudioPrefs.videoVolume);
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(initialAudioPrefs.videoMuted);
  const [metronomeVolume, setMetronomeVolume] = useState<number>(initialAudioPrefs.metronomeVolume);
  const [metronomeSyncMs, setMetronomeSyncMs] = useState<number>(initialAudioPrefs.metronomeSyncMs);
  const [showSettingsPopover, setShowSettingsPopover] = useState<boolean>(false);
  const [seekFeedback, setSeekFeedback] = useState<{ dir: 'left' | 'right'; totalSec: number } | null>(null);
  const [stageHoverActive, setStageHoverActive] = useState<boolean>(false);

  const studioSectionRef = useRef<HTMLElement | null>(null);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);
  const rampPopoverRef = useRef<HTMLDivElement | null>(null);
  const autoRampEnabledRef = useRef<boolean>(autoRampEnabled);
  autoRampEnabledRef.current = autoRampEnabled;
  const rampStepRef = useRef<number>(rampStep);
  rampStepRef.current = rampStep;
  const rampTargetRateRef = useRef<number>(rampTargetRate);
  rampTargetRateRef.current = rampTargetRate;
  const rampEveryLoopsRef = useRef<1 | 2>(rampEveryLoops);
  rampEveryLoopsRef.current = rampEveryLoops;
  const rampLoopCountRef = useRef<number>(0);
  const lastStageTapRef = useRef<{ time: number; side: 'left' | 'right' | 'center' }>({ time: 0, side: 'center' });
  const singleTapTimerRef = useRef<number | null>(null);
  const seekFeedbackTimerRef = useRef<number | null>(null);
  const stageActiveTimerRef = useRef<number | null>(null);
  const speedSwitchTimerRef = useRef<number | null>(null);
  const speedUnmuteTimerRef = useRef<number | null>(null);
  const isSpeedAdjustingRef = useRef<boolean>(false);
  const handoffTokenRef = useRef<number>(0);
  const targetRateRef = useRef<number>(targetRate);
  targetRateRef.current = targetRate;
  const streamSourceLoadedRef = useRef<StreamSourceType>(streamSourceLoaded);
  streamSourceLoadedRef.current = streamSourceLoaded;
  const deckStatesRef = useRef(deckStates);
  deckStatesRef.current = deckStates;
  const metronomeVolumeRef = useRef<number>(metronomeVolume);
  metronomeVolumeRef.current = metronomeVolume;
  const metronomeSyncMsRef = useRef<number>(metronomeSyncMs);
  metronomeSyncMsRef.current = metronomeSyncMs;
  const effectiveVideoVolume = isVideoMuted ? 0 : videoVolume;
  const effectiveVideoVolumeRef = useRef<number>(effectiveVideoVolume);
  effectiveVideoVolumeRef.current = effectiveVideoVolume;
  const normVideoRef = useRef<HTMLVideoElement | null>(null);
  const slowVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  videoRef.current =
    streamSourceLoaded === 'video_slow' ? slowVideoRef.current : normVideoRef.current;
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const scrubberFillRef = useRef<HTMLDivElement | null>(null);
  const scrubberThumbRef = useRef<HTMLDivElement | null>(null);
  const lastUiTimeRef = useRef<number>(-1);
  const isScrubbingRef = useRef<boolean>(false);
  const draggingHandleRef = useRef<'A' | 'B' | null>(null);
  const streamCacheRef = useRef<Record<string, { url: string; cors: boolean; fetchedAt: number }>>({});
  const corsHostCacheRef = useRef<Record<string, boolean>>({});
  const pendingSyncRatioRef = useRef<number | null>(null);
  const pendingSwitchNormSecRef = useRef<number | null>(null);
  const pendingLoopRatiosRef = useRef<{ a: number | null; b: number | null } | null>(
    initialState.loopARatio !== null || initialState.loopBRatio !== null
      ? { a: initialState.loopARatio, b: initialState.loopBRatio }
      : null
  );
  const pendingSwitchLoopNormRef = useRef<{ a: number | null; b: number | null } | null>(null);
  const pendingBookmarkRatiosRef = useRef<number[] | null>(null);
  const pendingSwitchBookmarksNormRef = useRef<number[] | null>(null);
  const resumeAfterSwitchRef = useRef<boolean>(false);
  const countInTimerRef = useRef<number | null>(null);
  const loopJumpLockRef = useRef<boolean>(false);
  const volumeFadeRafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const hookedVideosRef = useRef<
    WeakMap<HTMLVideoElement, { ctx: AudioContext; source: MediaElementAudioSourceNode; gain: GainNode }>
  >(new WeakMap());
  const woodblockBufRef = useRef<{ sampleRate: number; downbeat: AudioBuffer; beat: AudioBuffer } | null>(null);
  const metronomeAnchorRef = useRef<{ offset: number; rate: number } | null>(null);
  const lastMetronomeBeatIdxRef = useRef<number>(-1);
  const lastMetronomeVideoTimeRef = useRef<number>(0);
  const lastSampledVidTimeRef = useRef<number>(-1);
  const loadedHashRef = useRef<string>(activeSongHash);

  const isSlowAvailable = slowAvailableByHash[activeSongHash] !== false;
  const isSlowAvailableRef = useRef<boolean>(isSlowAvailable);
  isSlowAvailableRef.current = isSlowAvailable;
  const activeSource: StreamSourceType = targetRate < 0.85 && isSlowAvailable ? 'video_slow' : 'video';

  const songDurations = durationsByHash[activeSongHash];
  const normalOffsetSec = syncData?.recommended_video_offset_sec ?? DEFAULT_KEYSIGHT_PREROLL_SEC;
  const slowOffsetSec = syncData?.slow_video_offset_sec ?? normalOffsetSec;

  const slowRatio = useMemo(() => {
    if (
      typeof syncData?.slow_tempo_ratio === 'number' &&
      Number.isFinite(syncData.slow_tempo_ratio) &&
      syncData.slow_tempo_ratio >= 0.25 &&
      syncData.slow_tempo_ratio <= 0.95
    ) {
      return syncData.slow_tempo_ratio;
    }
    return 0.5;
  }, [syncData?.slow_tempo_ratio]);

  // Convert between normal-video seconds (syncData space) and any source timeline seconds via slow MIDI tempo map
  const normSecToSourceSec = useCallback(
    (normSec: number, source: StreamSourceType): number => {
      if (source !== 'video_slow') return normSec;
      if (normSec <= normalOffsetSec) {
        return normalOffsetSec > 0 ? normSec * (slowOffsetSec / normalOffsetSec) : normSec;
      }
      if (syncData?.slow_tempo_map?.length && syncData?.tempo_map?.length) {
        const normAudio = Math.max(0, normSec - normalOffsetSec) + (syncData.first_note_sec ?? 0);
        const beat = timeSecToBeat(syncData.tempo_map, normAudio);
        const slowAudio = beatToTimeSec(syncData.slow_tempo_map, beat);
        const slowFirstNote = syncData.slow_first_note_sec ?? 0;
        return slowOffsetSec + Math.max(0, slowAudio - slowFirstNote);
      }
      return slowOffsetSec + (normSec - normalOffsetSec) / slowRatio;
    },
    [syncData, normalOffsetSec, slowOffsetSec, slowRatio]
  );

  const sourceSecToNormSec = useCallback(
    (vidSec: number, source: StreamSourceType): number => {
      if (source !== 'video_slow') return vidSec;
      if (vidSec <= slowOffsetSec) {
        return slowOffsetSec > 0 ? vidSec * (normalOffsetSec / slowOffsetSec) : vidSec;
      }
      if (syncData?.slow_tempo_map?.length && syncData?.tempo_map?.length) {
        const slowFirstNote = syncData.slow_first_note_sec ?? 0;
        const slowAudio = Math.max(0, vidSec - slowOffsetSec) + slowFirstNote;
        const beat = timeSecToBeat(syncData.slow_tempo_map, slowAudio);
        const normAudio = beatToTimeSec(syncData.tempo_map, beat);
        return normalOffsetSec + Math.max(0, normAudio - (syncData.first_note_sec ?? 0));
      }
      return normalOffsetSec + (vidSec - slowOffsetSec) * slowRatio;
    },
    [syncData, normalOffsetSec, slowOffsetSec, slowRatio]
  );

  const normSecToActiveVideoSec = useCallback(
    (normSec: number): number => normSecToSourceSec(normSec, streamSourceLoaded),
    [normSecToSourceSec, streamSourceLoaded]
  );

  const activeVideoSecToNormSec = useCallback(
    (vidSec: number): number => sourceSecToNormSec(vidSec, streamSourceLoaded),
    [sourceSecToNormSec, streamSourceLoaded]
  );

  const activeMeasureStarts = useMemo(() => {
    if (streamSourceLoaded === 'video_slow' && syncData?.slow_measure_starts_sec?.length) {
      return syncData.slow_measure_starts_sec;
    }
    const raw = syncData?.measure_starts_sec;
    if (!raw || !raw.length) return [];
    return raw.map((t) => normSecToActiveVideoSec(t));
  }, [streamSourceLoaded, syncData, normSecToActiveVideoSec]);

  const activeBeatStarts = useMemo(() => {
    if (streamSourceLoaded === 'video_slow' && syncData?.slow_beat_starts_sec?.length) {
      return syncData.slow_beat_starts_sec;
    }
    const raw = syncData?.beat_starts_sec;
    if (!raw || !raw.length) return [];
    return raw.map((t) => normSecToActiveVideoSec(t));
  }, [streamSourceLoaded, syncData, normSecToActiveVideoSec]);

  const activeBeatEvents = useMemo(() => {
    const rawEvents = syncData?.beat_events;
    if (rawEvents && rawEvents.length) {
      return rawEvents.map((ev) => ({
        ...ev,
        t:
          streamSourceLoaded === 'video_slow' && typeof ev.slow_t === 'number'
            ? ev.slow_t
            : normSecToActiveVideoSec(ev.t),
      }));
    }
    if (!activeBeatStarts.length) return [];
    const fallbackNum = syncData?.numerator ?? 4;
    const fallbackDen = syncData?.denominator ?? 4;
    return activeBeatStarts.map((t) => {
      let downbeat = false;
      for (let i = 0; i < activeMeasureStarts.length; i += 1) {
        if (Math.abs(activeMeasureStarts[i] - t) <= 0.045) {
          downbeat = true;
          break;
        }
        if (activeMeasureStarts[i] > t + 0.06) break;
      }
      return {
        t,
        downbeat,
        beat_in_bar: downbeat ? 1 : 2,
        numerator: fallbackNum,
        denominator: fallbackDen,
        bpm: 120,
      };
    });
  }, [streamSourceLoaded, syncData, activeBeatStarts, activeMeasureStarts, normSecToActiveVideoSec]);

  // Snap helpers (Measure Start, Measure End, Beat)
  const snapToMeasureStart = useCallback(
    (tSec: number): number => {
      if (!activeMeasureStarts.length) return Math.max(0, tSec);
      const tolerance = 0.08;
      let chosen = activeMeasureStarts[0];
      for (const mStart of activeMeasureStarts) {
        if (mStart <= tSec + tolerance) {
          chosen = mStart;
        } else {
          break;
        }
      }
      return chosen;
    },
    [activeMeasureStarts]
  );

  const snapToMeasureEnd = useCallback(
    (tSec: number): number => {
      if (!activeMeasureStarts.length) return Math.max(0, tSec);
      const tolerance = 0.08;
      for (let i = 0; i < activeMeasureStarts.length; i += 1) {
        if (activeMeasureStarts[i] > tSec + tolerance) {
          return activeMeasureStarts[i];
        }
      }
      return duration > 0 ? duration : tSec;
    },
    [activeMeasureStarts, duration]
  );

  const snapToBeat = useCallback(
    (tSec: number): number => {
      if (!activeBeatStarts.length) return Math.max(0, tSec);
      let best = activeBeatStarts[0];
      let bestDist = Math.abs(tSec - best);
      for (const b of activeBeatStarts) {
        const d = Math.abs(tSec - b);
        if (d < bestDist) {
          bestDist = d;
          best = b;
        } else if (b > tSec && d > bestDist) {
          break;
        }
      }
      return best;
    },
    [activeBeatStarts]
  );

  const applyVideoVolumeGain = useCallback((targetVol: number, vidEl?: HTMLVideoElement | null) => {
    const vid = vidEl ?? videoRef.current;
    const clamped = Math.max(0, Math.min(1, targetVol));
    if (!vid) return;
    const hooked = hookedVideosRef.current.get(vid);
    const boost = isMobileAudioDevice() ? MOBILE_AUDIO_GAIN_BOOST : 1.0;
    if (hooked && hooked.ctx === audioCtxRef.current) {
      try {
        hooked.gain.gain.setTargetAtTime(clamped * boost, hooked.ctx.currentTime, 0.008);
        vid.volume = 1;
        vid.muted = false;
        return;
      } catch { }
    }
    try {
      vid.volume = clamped;
      vid.muted = clamped <= 0.001;
    } catch { }
  }, []);

  const ensureAudioCtx = useCallback(
    (targetVid?: HTMLVideoElement | null, targetCors?: boolean): AudioContext | null => {
      if (typeof window === 'undefined') return null;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          try {
            audioCtxRef.current = new Ctx({ latencyHint: 'interactive' });
          } catch {
            audioCtxRef.current = new Ctx();
          }
          woodblockBufRef.current = null;
          metronomeAnchorRef.current = null;
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => { });
        }
        const vid = targetVid ?? videoRef.current;
        const canHookCors =
          targetCors !== undefined
            ? targetCors
            : vid === slowVideoRef.current
              ? deckStatesRef.current.video_slow.cors
              : deckStatesRef.current.video.cors;
        if (vid && canHookCors && !hookedVideosRef.current.has(vid)) {
          try {
            const source = ctx.createMediaElementSource(vid);
            const gain = ctx.createGain();
            const isMobile = isMobileAudioDevice();
            const boost = isMobile ? MOBILE_AUDIO_GAIN_BOOST : 1.0;
            const initGain = vid === videoRef.current ? effectiveVideoVolumeRef.current * boost : 0;
            gain.gain.setValueAtTime(initGain, ctx.currentTime);
            source.connect(gain);
            if (isMobile && typeof ctx.createDynamicsCompressor === 'function') {
              const limiter = ctx.createDynamicsCompressor();
              limiter.threshold.setValueAtTime(-8, ctx.currentTime);
              limiter.knee.setValueAtTime(6, ctx.currentTime);
              limiter.ratio.setValueAtTime(12, ctx.currentTime);
              limiter.attack.setValueAtTime(0.002, ctx.currentTime);
              limiter.release.setValueAtTime(0.12, ctx.currentTime);
              gain.connect(limiter);
              limiter.connect(ctx.destination);
            } else {
              gain.connect(ctx.destination);
            }
            hookedVideosRef.current.set(vid, { ctx, source, gain });
            vid.volume = 1;
            vid.muted = false;
          } catch {
            // Leave direct HTMLMediaElement audio untouched if element cannot be captured safely
          }
        }
        if (!woodblockBufRef.current || woodblockBufRef.current.sampleRate !== ctx.sampleRate) {
          const sr = ctx.sampleRate;
          const durSec = 0.072;
          const len = Math.max(1, Math.floor(sr * durSec));

          // Deterministic PRNG for clean tactile mallet strike transient (no oscillator pitch glide)
          let seed = 0x51a9c3d1;
          const nextRand = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return (seed / 0xffffffff) * 2 - 1;
          };

          const synthesizeModalWood = (downbeat: boolean): AudioBuffer => {
            const buf = ctx.createBuffer(1, len, sr);
            const ch = buf.getChannelData(0);
            // Modal percussion resonances (fixed frequencies -> real acoustic woodblock cavity, zero synth sweep)
            const f0 = downbeat ? 390 : 280;
            const t0 = downbeat ? 0.011 : 0.009;
            const a0 = downbeat ? 0.24 : 0.16;

            const f1 = downbeat ? 1320 : 920;
            const t1 = downbeat ? 0.020 : 0.015;
            const a1 = downbeat ? 0.62 : 0.48;

            const f2 = downbeat ? 2980 : 2160;
            const t2 = downbeat ? 0.0085 : 0.0065;
            const a2 = downbeat ? 0.24 : 0.16;

            const twoPi = Math.PI * 2;
            let lpNoise = 0;
            let maxAbs = 0;
            for (let i = 0; i < len; i += 1) {
              const t = i / sr;
              const envAtk = t < 0.0008 ? t / 0.0008 : 1.0;
              const m0 = a0 * Math.exp(-t / t0) * Math.sin(twoPi * f0 * t);
              const m1 = a1 * Math.exp(-t / t1) * Math.sin(twoPi * f1 * t);
              const m2 = a2 * Math.exp(-t / t2) * Math.sin(twoPi * f2 * t);

              // Band-limited stick impact during initial 3ms
              lpNoise = lpNoise * 0.55 + nextRand() * 0.45;
              const tapEnv = t < 0.0032 ? Math.exp(-t / 0.0011) * (downbeat ? 0.22 : 0.15) : 0;
              const sample = Math.tanh(envAtk * (m0 + m1 + m2 + lpNoise * tapEnv) * 1.15);
              ch[i] = sample;
              const abs = Math.abs(sample);
              if (abs > maxAbs) maxAbs = abs;
            }

            const targetPeak = downbeat ? 0.88 : 0.64;
            if (maxAbs > 0) {
              const scale = targetPeak / maxAbs;
              for (let i = 0; i < len; i += 1) {
                ch[i] *= scale;
              }
            }
            return buf;
          };

          woodblockBufRef.current = {
            sampleRate: sr,
            downbeat: synthesizeModalWood(true),
            beat: synthesizeModalWood(false),
          };
        }
        return ctx;
      } catch {
        return null;
      }
    },
    []
  );

  const playWoodblockClick = useCallback(
    (isDownbeat: boolean, atTime?: number) => {
      const ctx = ensureAudioCtx();
      const bank = woodblockBufRef.current;
      if (!ctx || !bank) return;
      try {
        const when = atTime !== undefined ? Math.max(ctx.currentTime, atTime) : ctx.currentTime;
        const src = ctx.createBufferSource();
        const volGain = ctx.createGain();
        src.buffer = isDownbeat ? bank.downbeat : bank.beat;
        volGain.gain.setValueAtTime(Math.max(0.05, Math.min(1.0, metronomeVolumeRef.current)), when);
        src.connect(volGain);
        volGain.connect(ctx.destination);
        src.start(when);
      } catch { }
    },
    [ensureAudioCtx]
  );

  const computeEffectiveRate = useCallback(
    (desiredRate: number, source: StreamSourceType): number => {
      if (source === 'video_slow') {
        return Math.min(2.0, Math.max(0.25, desiredRate / slowRatio));
      }
      return Math.min(2.0, Math.max(0.25, desiredRate));
    },
    [slowRatio]
  );

  const applyVideoPlaybackRate = useCallback((effectiveRate: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      vid.playbackRate = effectiveRate;
      vid.preservesPitch = true;
      (vid as unknown as { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;
      (vid as unknown as { mozPreservesPitch?: boolean }).mozPreservesPitch = true;
    } catch { }
  }, []);

  const clearCountIn = useCallback(() => {
    if (countInTimerRef.current) {
      window.clearTimeout(countInTimerRef.current);
      countInTimerRef.current = null;
    }
    setCountInDisplay(null);
  }, []);

  const fadeVolumeSmoothly = useCallback((toVol: number, durationMs: number, onDone?: () => void) => {
    const vid = videoRef.current;
    if (!vid) {
      onDone?.();
      return;
    }
    const hooked = hookedVideosRef.current.get(vid);
    const boost = isMobileAudioDevice() ? MOBILE_AUDIO_GAIN_BOOST : 1.0;
    if (hooked && hooked.ctx === audioCtxRef.current) {
      try {
        const now = hooked.ctx.currentTime;
        const clamped = Math.max(0, Math.min(1, toVol));
        hooked.gain.gain.cancelScheduledValues(now);
        hooked.gain.gain.setValueAtTime(hooked.gain.gain.value, now);
        hooked.gain.gain.linearRampToValueAtTime(clamped * boost, now + Math.max(0.005, durationMs / 1000));
        window.setTimeout(() => onDone?.(), Math.max(1, durationMs));
        return;
      } catch { }
    }
    if (volumeFadeRafRef.current) {
      window.cancelAnimationFrame(volumeFadeRafRef.current);
      volumeFadeRafRef.current = null;
    }
    const startVol = vid.volume;
    const startTs = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - startTs) / Math.max(1, durationMs));
      try {
        vid.volume = Math.max(0, Math.min(1, startVol + (toVol - startVol) * p));
      } catch { }
      if (p < 1) {
        volumeFadeRafRef.current = window.requestAnimationFrame(step);
      } else {
        volumeFadeRafRef.current = null;
        onDone?.();
      }
    };
    volumeFadeRafRef.current = window.requestAnimationFrame(step);
  }, []);

  // Fetch /api/order/score-sync whenever song changes
  useEffect(() => {
    setSyncData(null);
    const abortCtrl = new AbortController();
    const syncUrl =
      import.meta.env.DEV && activeSongHash.startsWith('demo-')
        ? '/dev-demo/practice-demo-sync.json'
        : `${apiBase}/api/order/score-sync?hash=${encodeURIComponent(activeSongHash)}`;
    fetch(syncUrl, {
      signal: abortCtrl.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && !abortCtrl.signal.aborted) {
          setSyncData(data as ScoreSyncData);
        }
      })
      .catch(() => { });

    return () => {
      abortCtrl.abort();
    };
  }, [activeSongHash, apiBase]);

  // Load persisted settings whenever active song changes
  useEffect(() => {
    clearCountIn();
    handoffTokenRef.current += 1;
    if (speedSwitchTimerRef.current) {
      window.clearTimeout(speedSwitchTimerRef.current);
      speedSwitchTimerRef.current = null;
    }
    pendingSyncRatioRef.current = null;
    pendingSwitchNormSecRef.current = null;
    pendingSwitchLoopNormRef.current = null;
    pendingBookmarkRatiosRef.current = null;
    pendingSwitchBookmarksNormRef.current = null;
    resumeAfterSwitchRef.current = false;
    loopJumpLockRef.current = false;
    lastMetronomeBeatIdxRef.current = -1;
    lastMetronomeVideoTimeRef.current = 0;
    lastSampledVidTimeRef.current = -1;
    lastUiTimeRef.current = -1;
    loadedHashRef.current = activeSongHash;

    const restored = loadStoredState(activeSongHash);
    const initSrc: StreamSourceType = restored.targetRate < 0.85 ? 'video_slow' : 'video';
    setTargetRate(restored.targetRate);
    targetRateRef.current = restored.targetRate;
    setStreamSourceLoaded(initSrc);
    streamSourceLoadedRef.current = initSrc;
    setDeckStates({
      video: { url: null, cors: false, loading: initSrc === 'video', error: null },
      video_slow: { url: null, cors: false, loading: initSrc === 'video_slow', error: null },
    });
    setCountInEnabled(restored.countInEnabled);
    setCountInSoundEnabled(restored.countInSoundEnabled);
    setMetronomeEnabled(restored.metronomeEnabled);
    setLoopA(null);
    setLoopB(null);
    setAutoRampEnabled(false);
    setShowRampPopover(false);
    setRampReachedTarget(false);
    rampLoopCountRef.current = 0;
    pendingLoopRatiosRef.current =
      restored.loopARatio !== null || restored.loopBRatio !== null
        ? { a: restored.loopARatio, b: restored.loopBRatio }
        : null;
    setBookmarks(restored.bookmarks);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [activeSongHash, clearCountIn]);

  // Persist practice state to localStorage per song hash
  useEffect(() => {
    if (!activeSongHash || loadedHashRef.current !== activeSongHash) return;
    try {
      const loopARatio =
        duration > 0 && loopA !== null ? Math.max(0, Math.min(1, loopA / duration)) : null;
      const loopBRatio =
        duration > 0 && loopB !== null ? Math.max(0, Math.min(1, loopB / duration)) : null;
      const payload: StoredPracticeState = {
        targetRate,
        countInEnabled,
        countInSoundEnabled,
        metronomeEnabled,
        loopARatio: loopARatio ?? pendingLoopRatiosRef.current?.a ?? null,
        loopBRatio: loopBRatio ?? pendingLoopRatiosRef.current?.b ?? null,
        bookmarks,
      };
      localStorage.setItem(`meloscribe_practice_${activeSongHash}`, JSON.stringify(payload));
    } catch { }
  }, [activeSongHash, targetRate, countInEnabled, countInSoundEnabled, metronomeEnabled, loopA, loopB, bookmarks, duration]);

  const probeExternalCors = useCallback(async (url: string): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    try {
      const parsed = new URL(url, window.location.origin);
      if (parsed.origin === window.location.origin) return true;
      const cachedHost = corsHostCacheRef.current[parsed.origin];
      if (cachedHost !== undefined) return cachedHost;
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 2200);
      try {
        const resp = await fetch(url, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          mode: 'cors',
          signal: ctrl.signal,
        });
        const ok = resp.ok || resp.status === 206;
        corsHostCacheRef.current[parsed.origin] = ok;
        return ok;
      } catch (err) {
        // Only cache explicit CORS/network rejections, never transient timeouts
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          corsHostCacheRef.current[parsed.origin] = false;
        }
        return false;
      } finally {
        window.clearTimeout(timer);
      }
    } catch {
      return false;
    }
  }, []);

  const resolveStreamAsset = useCallback(
    async (
      hashToLoad: string,
      modeToLoad: StreamSourceType,
      options?: { forceRefresh?: boolean; silent?: boolean }
    ): Promise<{ url: string; cors: boolean } | null> => {
      if (!hashToLoad) return null;
      if (import.meta.env.DEV && hashToLoad.startsWith('demo-')) {
        const demoUrl = '/dev-demo/practice-demo.mp4';
        if (modeToLoad === 'video_slow') {
          setSlowAvailableByHash((prev) => ({ ...prev, [hashToLoad]: false }));
          if (loadedHashRef.current === hashToLoad) {
            setDeckStates((prev) => ({
              ...prev,
              video_slow: { url: null, cors: false, loading: false, error: null },
            }));
          }
          return null;
        }
        if (loadedHashRef.current === hashToLoad) {
          setDeckStates((prev) => ({
            ...prev,
            [modeToLoad]: { url: demoUrl, cors: true, loading: false, error: null },
          }));
        }
        return { url: demoUrl, cors: true };
      }
      const cacheKey = `${hashToLoad}:${modeToLoad}`;
      const cached = streamCacheRef.current[cacheKey];
      if (!options?.forceRefresh && cached && Date.now() - cached.fetchedAt < STREAM_CACHE_TTL_MS) {
        if (loadedHashRef.current === hashToLoad) {
          setDeckStates((prev) => ({
            ...prev,
            [modeToLoad]: { url: cached.url, cors: cached.cors, loading: false, error: null },
          }));
        }
        return { url: cached.url, cors: cached.cors };
      }

      if (!options?.silent) {
        setDeckStates((prev) => ({
          ...prev,
          [modeToLoad]: { ...prev[modeToLoad], loading: true, error: null },
        }));
      }

      try {
        const res = await fetch(
          `${apiBase}/api/order/stream?hash=${encodeURIComponent(hashToLoad)}&type=${modeToLoad}`
        );
        if (!res.ok) {
          if (modeToLoad === 'video_slow' && res.status === 404) {
            setSlowAvailableByHash((prev) => ({ ...prev, [hashToLoad]: false }));
            setDeckStates((prev) => ({
              ...prev,
              [modeToLoad]: { url: null, cors: false, loading: false, error: null },
            }));
            if (loadedHashRef.current === hashToLoad && streamSourceLoadedRef.current === 'video_slow') {
              setStreamSourceLoaded('video');
              streamSourceLoadedRef.current = 'video';
            }
            return null;
          }
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || t.streamError);
        }
        const data = await res.json();
        if (!data?.url) throw new Error(t.streamError);
        let resolvedUrl =
          typeof data.url === 'string' && data.url.startsWith('/')
            ? `${apiBase}${data.url}`
            : data.url;
        let corsOk = await probeExternalCors(resolvedUrl);
        if (!corsOk && data?.cors_url) {
          // Backend cors_url (/api/order/stream-file) explicitly serves CORS + 206 Byte-Range headers
          resolvedUrl =
            typeof data.cors_url === 'string' && data.cors_url.startsWith('/')
              ? `${apiBase}${data.cors_url}`
              : data.cors_url;
          corsOk = true;
        }
        const entry = { url: resolvedUrl, cors: corsOk, fetchedAt: Date.now() };
        streamCacheRef.current[cacheKey] = entry;
        if (loadedHashRef.current === hashToLoad) {
          setDeckStates((prev) => ({
            ...prev,
            [modeToLoad]: { url: resolvedUrl, cors: corsOk, loading: false, error: null },
          }));
        }
        return { url: resolvedUrl, cors: corsOk };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : t.streamError;
        if (!options?.silent && loadedHashRef.current === hashToLoad) {
          setDeckStates((prev) => ({
            ...prev,
            [modeToLoad]: { url: null, cors: false, loading: false, error: msg || t.streamError },
          }));
        }
        return null;
      }
    },
    [apiBase, probeExternalCors, t.streamError]
  );

  // Fetch initial deck for active song, then silently warm the standby deck
  useEffect(() => {
    const initialMode: StreamSourceType = targetRateRef.current < 0.85 && isSlowAvailable ? 'video_slow' : 'video';
    void resolveStreamAsset(activeSongHash, initialMode);
  }, [activeSongHash, isSlowAvailable, resolveStreamAsset]);

  useEffect(() => {
    if (!isSpeedAdjustingRef.current && !speedUnmuteTimerRef.current && !speedSwitchTimerRef.current) {
      applyVideoVolumeGain(effectiveVideoVolumeRef.current);
    }
    applyVideoPlaybackRate(computeEffectiveRate(targetRate, streamSourceLoaded));
  }, [targetRate, streamSourceLoaded, computeEffectiveRate, applyVideoPlaybackRate, applyVideoVolumeGain]);

  useEffect(() => {
    const eff = isVideoMuted ? 0 : videoVolume;
    applyVideoVolumeGain(eff);
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({
          videoVolume,
          videoMuted: isVideoMuted,
          metronomeVolume,
          metronomeSyncMs,
          volCalibratedV2: true,
          metronomeDefaultV2: true,
        })
      );
    } catch { }
  }, [videoVolume, isVideoMuted, metronomeVolume, metronomeSyncMs, applyVideoVolumeGain]);

  useEffect(() => {
    if (!showSettingsPopover && !showRampPopover) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (showSettingsPopover && settingsPopoverRef.current && !settingsPopoverRef.current.contains(target)) {
        setShowSettingsPopover(false);
      }
      if (showRampPopover && rampPopoverRef.current && !rampPopoverRef.current.contains(target)) {
        setShowRampPopover(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showSettingsPopover, showRampPopover]);

  const scheduleSpeedUnmute = useCallback(
    (delayMs = 240) => {
      if (speedUnmuteTimerRef.current) {
        window.clearTimeout(speedUnmuteTimerRef.current);
      }
      speedUnmuteTimerRef.current = window.setTimeout(() => {
        speedUnmuteTimerRef.current = null;
        if (!isSpeedAdjustingRef.current && !speedSwitchTimerRef.current) {
          applyVideoVolumeGain(effectiveVideoVolumeRef.current);
        }
      }, delayMs);
    },
    [applyVideoVolumeGain]
  );

  useEffect(() => {
    const finishSpeedPointerDrag = () => {
      if (!isSpeedAdjustingRef.current) return;
      isSpeedAdjustingRef.current = false;
      if (!speedSwitchTimerRef.current) {
        scheduleSpeedUnmute(180);
      }
    };
    window.addEventListener('pointerup', finishSpeedPointerDrag, { passive: true });
    window.addEventListener('pointercancel', finishSpeedPointerDrag, { passive: true });
    return () => {
      window.removeEventListener('pointerup', finishSpeedPointerDrag);
      window.removeEventListener('pointercancel', finishSpeedPointerDrag);
    };
  }, [scheduleSpeedUnmute]);

  useEffect(() => {
    return () => {
      clearCountIn();
      handoffTokenRef.current += 1;
      if (volumeFadeRafRef.current) window.cancelAnimationFrame(volumeFadeRafRef.current);
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      if (seekFeedbackTimerRef.current) window.clearTimeout(seekFeedbackTimerRef.current);
      if (stageActiveTimerRef.current) window.clearTimeout(stageActiveTimerRef.current);
      if (speedSwitchTimerRef.current) window.clearTimeout(speedSwitchTimerRef.current);
      if (speedUnmuteTimerRef.current) window.clearTimeout(speedUnmuteTimerRef.current);
    };
  }, [clearCountIn]);

  const updateScrubberDom = useCallback((curSec: number, durSec: number) => {
    const pct = durSec > 0 ? Math.min(100, Math.max(0, (curSec / durSec) * 100)) : 0;
    if (scrubberFillRef.current) {
      scrubberFillRef.current.style.width = `${pct}%`;
    }
    if (scrubberThumbRef.current) {
      scrubberThumbRef.current.style.left = `${pct}%`;
    }
  }, []);

  const executeDeckHandoff = useCallback(
    async (toSource: StreamSourceType) => {
      clearCountIn();
      const myToken = ++handoffTokenRef.current;
      const hashSnap = activeSongHash;
      const fromSource = streamSourceLoadedRef.current;
      if (toSource === fromSource) return;
      if (toSource === 'video_slow' && !isSlowAvailableRef.current) return;

      const asset = await resolveStreamAsset(hashSnap, toSource, { silent: true });
      if (!asset || handoffTokenRef.current !== myToken || loadedHashRef.current !== hashSnap) {
        return;
      }

      const waitFrames = async (ms: number) =>
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, ms);
        });

      let toVid = toSource === 'video_slow' ? slowVideoRef.current : normVideoRef.current;
      for (let i = 0; i < 8 && !toVid; i += 1) {
        await waitFrames(25);
        if (handoffTokenRef.current !== myToken) return;
        toVid = toSource === 'video_slow' ? slowVideoRef.current : normVideoRef.current;
      }
      const fromVid = fromSource === 'video_slow' ? slowVideoRef.current : normVideoRef.current;
      if (!toVid || !fromVid) return;

      try {
        toVid.preload = 'auto';
        if (toVid.readyState < 1) {
          await new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              toVid.removeEventListener('loadedmetadata', finish);
              toVid.removeEventListener('error', finish);
              window.clearTimeout(tId);
              resolve();
            };
            const tId = window.setTimeout(finish, 8000);
            toVid.addEventListener('loadedmetadata', finish, { once: true });
            toVid.addEventListener('error', finish, { once: true });
          });
        }
        if (handoffTokenRef.current !== myToken || !Number.isFinite(toVid.duration) || toVid.duration <= 0) {
          return;
        }

        const wasPlaying = !fromVid.paused;
        const fromNormNow = sourceSecToNormSec(fromVid.currentTime, fromSource);
        const leadNorm = wasPlaying ? 0.25 * targetRateRef.current : 0;
        const preTarget = Math.max(0, Math.min(toVid.duration, normSecToSourceSec(fromNormNow + leadNorm, toSource)));
        toVid.currentTime = preTarget;

        await new Promise<void>((resolve) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            toVid.removeEventListener('canplay', checkReady);
            toVid.removeEventListener('seeked', checkReady);
            toVid.removeEventListener('error', finish);
            window.clearTimeout(tId);
            resolve();
          };
          const checkReady = () => {
            if (!toVid.seeking && toVid.readyState >= 3) {
              finish();
            }
          };
          const tId = window.setTimeout(finish, 8000);
          toVid.addEventListener('canplay', checkReady);
          toVid.addEventListener('seeked', checkReady);
          toVid.addEventListener('error', finish, { once: true });
          checkReady();
        });

        if (handoffTokenRef.current !== myToken || isScrubbingRef.current) return;

        ensureAudioCtx(toVid, asset.cors);
        applyVideoVolumeGain(0, toVid);
        const desiredRate = targetRateRef.current;
        const newEffRate = computeEffectiveRate(desiredRate, toSource);
        toVid.playbackRate = newEffRate;
        toVid.preservesPitch = true;
        (toVid as unknown as { webkitPreservesPitch?: boolean }).webkitPreservesPitch = true;
        (toVid as unknown as { mozPreservesPitch?: boolean }).mozPreservesPitch = true;

        const liveNormNow = sourceSecToNormSec(fromVid.currentTime, fromSource);
        const exactTarget = Math.max(0, Math.min(toVid.duration, normSecToSourceSec(liveNormNow, toSource)));
        if (Math.abs(toVid.currentTime - exactTarget) > 0.14) {
          toVid.currentTime = exactTarget;
          await new Promise<void>((resolve) => {
            const tId = window.setTimeout(resolve, 1500);
            toVid.addEventListener(
              'seeked',
              () => {
                window.clearTimeout(tId);
                resolve();
              },
              { once: true }
            );
          });
        }
        if (handoffTokenRef.current !== myToken || isScrubbingRef.current) return;

        if (!fromVid.paused) {
          await toVid.play().catch(() => { });
        }
        if (handoffTokenRef.current !== myToken) {
          toVid.pause();
          return;
        }

        // Map existing A/B loop & bookmarks cleanly onto the new timeline
        setLoopA((prevA) =>
          prevA !== null ? Math.max(0, Math.min(toVid.duration, normSecToSourceSec(sourceSecToNormSec(prevA, fromSource), toSource))) : null
        );
        setLoopB((prevB) =>
          prevB !== null ? Math.max(0, Math.min(toVid.duration, normSecToSourceSec(sourceSecToNormSec(prevB, fromSource), toSource))) : null
        );
        setBookmarks((prevBm) =>
          prevBm.map((b) => Math.max(0, Math.min(toVid.duration, normSecToSourceSec(sourceSecToNormSec(b, fromSource), toSource))))
        );

        applyVideoVolumeGain(0, fromVid);
        if (!isSpeedAdjustingRef.current) {
          applyVideoVolumeGain(effectiveVideoVolumeRef.current, toVid);
        }
        fromVid.pause();

        videoRef.current = toVid;
        streamSourceLoadedRef.current = toSource;
        setStreamSourceLoaded(toSource);
        setDuration(toVid.duration);
        lastUiTimeRef.current = toVid.currentTime;
        setCurrentTime(toVid.currentTime);
        updateScrubberDom(toVid.currentTime, toVid.duration);
        lastMetronomeBeatIdxRef.current = -1;
        metronomeAnchorRef.current = null;
        lastSampledVidTimeRef.current = -1;
      } catch {
        // Keep playing seamlessly on active deck if standby load fails
        if (!isSpeedAdjustingRef.current) {
          applyVideoVolumeGain(effectiveVideoVolumeRef.current, fromVid);
        }
      }
    },
    [
      activeSongHash,
      clearCountIn,
      resolveStreamAsset,
      sourceSecToNormSec,
      normSecToSourceSec,
      ensureAudioCtx,
      applyVideoVolumeGain,
      computeEffectiveRate,
      updateScrubberDom,
    ]
  );

  const handleSelectTargetRate = useCallback(
    (nextRate: number, forceAutoPlay = false, isAutoRamp = false) => {
      clearCountIn();
      const clampedRate = Math.max(0.5, Math.min(1.15, Math.round(nextRate * 100) / 100));
      const nextSource: StreamSourceType = clampedRate < 0.85 && isSlowAvailable ? 'video_slow' : 'video';
      const vid = videoRef.current;

      targetRateRef.current = clampedRate;
      setTargetRate(clampedRate);
      if (!isAutoRamp) {
        rampLoopCountRef.current = 0;
        setRampReachedTarget(
          autoRampEnabledRef.current && clampedRate >= rampTargetRateRef.current - 0.005
        );
      }

      // Mute audio cleanly while adjusting speed so playbackRate shifts never crackle
      if (!isAutoRamp && vid) {
        applyVideoVolumeGain(0, vid);
      }

      // Immediately glide current deck's playbackRate with 0ms pause & 0 black frames
      if (vid) {
        applyVideoPlaybackRate(computeEffectiveRate(clampedRate, streamSourceLoadedRef.current));
        if (forceAutoPlay && vid.paused) {
          ensureAudioCtx(vid);
          if (isAutoRamp) {
            applyVideoVolumeGain(effectiveVideoVolumeRef.current, vid);
          }
          vid.play().catch(() => { });
        }
      } else if (forceAutoPlay) {
        resumeAfterSwitchRef.current = true;
      }

      if (speedSwitchTimerRef.current) {
        window.clearTimeout(speedSwitchTimerRef.current);
        speedSwitchTimerRef.current = null;
      }

      if (nextSource !== streamSourceLoadedRef.current) {
        if (speedUnmuteTimerRef.current) {
          window.clearTimeout(speedUnmuteTimerRef.current);
          speedUnmuteTimerRef.current = null;
        }
        speedSwitchTimerRef.current = window.setTimeout(() => {
          speedSwitchTimerRef.current = null;
          void executeDeckHandoff(nextSource);
        }, 160);
      } else {
        // User slid back into the active deck's native range -> cancel any pending handoff
        handoffTokenRef.current += 1;
        if (!isAutoRamp && !isSpeedAdjustingRef.current) {
          scheduleSpeedUnmute(240);
        }
      }
    },
    [
      isSlowAvailable,
      clearCountIn,
      applyVideoPlaybackRate,
      computeEffectiveRate,
      ensureAudioCtx,
      applyVideoVolumeGain,
      executeDeckHandoff,
      scheduleSpeedUnmute,
    ]
  );

  const getBpmAtVideoTime = useCallback(
    (vidSec: number): number => {
      const tempoMap = syncData?.tempo_map;
      if (!tempoMap || !tempoMap.length) return 120;
      const normSec = activeVideoSecToNormSec(vidSec);
      const audioSec = Math.max(0, normSec - normalOffsetSec + (syncData?.first_note_sec ?? 0));
      let curBpm = tempoMap[0].bpm || 120;
      for (const pt of tempoMap) {
        if (pt.time_sec <= audioSec + 0.001) {
          curBpm = pt.bpm || curBpm;
        } else {
          break;
        }
      }
      return curBpm;
    },
    [syncData, activeVideoSecToNormSec, normalOffsetSec]
  );

  const getDisplayBpmAtVideoTime = useCallback(
    (vidSec: number): number => {
      const dispMap = syncData?.display_tempo_map;
      if (dispMap && dispMap.length) {
        const normSec = activeVideoSecToNormSec(vidSec);
        let curBpm = dispMap[0].bpm || 120;
        for (const pt of dispMap) {
          if (pt.time_sec <= normSec + 0.03) {
            curBpm = pt.bpm || curBpm;
          } else {
            break;
          }
        }
        return curBpm;
      }
      return getBpmAtVideoTime(vidSec);
    },
    [syncData, activeVideoSecToNormSec, getBpmAtVideoTime]
  );

  const getMeterAtVideoTime = useCallback(
    (vidSec: number) => {
      const fallback = {
        numerator: syncData?.numerator ?? 4,
        denominator: syncData?.denominator ?? 4,
        beats_per_bar: syncData?.beats_per_bar ?? 4,
        beat_quarters: syncData?.beat_quarters ?? 1.0,
        bar_quarters: syncData?.bar_quarters ?? 4.0,
      };
      const changes = syncData?.ts_changes;
      if (!changes || !changes.length) return fallback;
      const normSec = activeVideoSecToNormSec(vidSec);
      let active = changes[0];
      for (const ts of changes) {
        if (ts.time_sec <= normSec + 0.03) {
          active = ts;
        } else {
          break;
        }
      }
      return active || fallback;
    },
    [syncData, activeVideoSecToNormSec]
  );

  const startPlaybackWithOptionalCountIn = useCallback(
    (bypassCountIn = false) => {
      const vid = videoRef.current;
      if (!vid || !streamUrl) return;

      const effRate = computeEffectiveRate(targetRate, streamSourceLoaded);

      if (!bypassCountIn && countInEnabled && vid.paused) {
        if (countInTimerRef.current) {
          clearCountIn();
          return;
        }

        const currentBpm = getDisplayBpmAtVideoTime(vid.currentTime);
        const curMeter = getMeterAtVideoTime(vid.currentTime);
        const beatsPerBar = curMeter.beats_per_bar ?? 4;
        const beatQuarters = curMeter.beat_quarters ?? 1.0;
        const barQuarters = curMeter.bar_quarters ?? 4.0;
        const pickupBeats = syncData?.pickup_beats ?? 0;

        const bar1ActiveSec = normSecToActiveVideoSec(syncData?.bar1_start_sec ?? normalOffsetSec);
        const firstNoteActiveSec = normSecToActiveVideoSec(normalOffsetSec);

        const isPickupStart = pickupBeats > 0 && vid.currentTime <= bar1ActiveSec + 0.08;
        const countBeats = isPickupStart
          ? Math.max(1, Math.round((barQuarters - pickupBeats) / Math.max(0.25, beatQuarters)))
          : Math.max(1, beatsPerBar);

        const effectiveBeatMs = Math.max(
          180,
          Math.min(2000, (((60 / Math.max(25, currentBpm)) * beatQuarters) / targetRate) * 1000)
        );

        let stepIdx = 0;
        const startPerfMs = performance.now();
        const fireBeat = () => {
          stepIdx += 1;
          if (stepIdx > countBeats) {
            clearCountIn();
            if (videoRef.current) {
              if (videoRef.current.currentTime < firstNoteActiveSec - 0.15) {
                videoRef.current.currentTime = firstNoteActiveSec;
                setCurrentTime(firstNoteActiveSec);
              }
              applyVideoVolumeGain(effectiveVideoVolumeRef.current, videoRef.current);
              applyVideoPlaybackRate(effRate);
              videoRef.current.play().catch(() => { });
            }
            return;
          }

          setCountInDisplay({ beat: stepIdx, isDownbeat: stepIdx === 1 });
          if (countInSoundEnabled) {
            playWoodblockClick(stepIdx === 1);
          }
          const nextTargetMs = startPerfMs + stepIdx * effectiveBeatMs;
          const driftDelayMs = Math.max(12, nextTargetMs - performance.now());
          countInTimerRef.current = window.setTimeout(fireBeat, driftDelayMs);
        };

        fireBeat();
        return;
      }

      applyVideoVolumeGain(effectiveVideoVolumeRef.current, vid);
      applyVideoPlaybackRate(effRate);
      vid.play().catch(() => { });
    },
    [
      streamUrl,
      countInEnabled,
      countInSoundEnabled,
      clearCountIn,
      computeEffectiveRate,
      targetRate,
      streamSourceLoaded,
      getBpmAtVideoTime,
      getDisplayBpmAtVideoTime,
      getMeterAtVideoTime,
      syncData,
      normSecToActiveVideoSec,
      normalOffsetSec,
      applyVideoPlaybackRate,
      applyVideoVolumeGain,
      playWoodblockClick,
    ]
  );

  const togglePlayPause = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !streamUrl) return;
    ensureAudioCtx();
    if (countInDisplay !== null) {
      clearCountIn();
      return;
    }
    if (vid.paused) {
      startPlaybackWithOptionalCountIn(false);
    } else {
      vid.pause();
    }
  }, [streamUrl, ensureAudioCtx, countInDisplay, clearCountIn, startPlaybackWithOptionalCountIn]);

  const seekBy = useCallback(
    (deltaSec: number) => {
      const vid = videoRef.current;
      if (!vid || !Number.isFinite(vid.duration)) return;
      handoffTokenRef.current += 1;
      const next = Math.max(0, Math.min(vid.duration, vid.currentTime + deltaSec));
      vid.currentTime = next;
      lastUiTimeRef.current = next;
      setCurrentTime(next);
      updateScrubberDom(next, vid.duration);
    },
    [updateScrubberDom]
  );

  const flashStageControls = useCallback(() => {
    setStageHoverActive(true);
    if (stageActiveTimerRef.current) window.clearTimeout(stageActiveTimerRef.current);
    stageActiveTimerRef.current = window.setTimeout(() => {
      setStageHoverActive(false);
    }, 2000);
  }, []);

  const handleVideoStageTap = useCallback(
    (clientX: number, rect: DOMRect) => {
      if (!streamUrl) return;
      ensureAudioCtx();
      const rel = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
      const side: 'left' | 'right' | 'center' = rel < 0.35 ? 'left' : rel > 0.65 ? 'right' : 'center';
      const now = performance.now();
      const prev = lastStageTapRef.current;

      if (now - prev.time < 280 && (side === 'left' || side === 'right') && prev.side === side) {
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastStageTapRef.current = { time: now, side };
        seekBy(side === 'left' ? -5 : 5);
        setSeekFeedback((cur) => ({
          dir: side,
          totalSec: cur && cur.dir === side ? cur.totalSec + 5 : 5,
        }));
        if (seekFeedbackTimerRef.current) window.clearTimeout(seekFeedbackTimerRef.current);
        seekFeedbackTimerRef.current = window.setTimeout(() => {
          setSeekFeedback(null);
        }, 650);
        return;
      }

      lastStageTapRef.current = { time: now, side };
      flashStageControls();

      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      if (side === 'center') {
        togglePlayPause();
      } else {
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;
          togglePlayPause();
        }, 230);
      }
    },
    [streamUrl, ensureAudioCtx, seekBy, flashStageControls, togglePlayPause]
  );

  const seekTo = useCallback(
    (targetSec: number) => {
      const vid = videoRef.current;
      if (!vid) return;
      handoffTokenRef.current += 1;
      const maxD = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : targetSec;
      const clamped = Math.max(0, Math.min(maxD, targetSec));
      vid.currentTime = clamped;
      lastUiTimeRef.current = clamped;
      setCurrentTime(clamped);
      updateScrubberDom(clamped, maxD);
    },
    [updateScrubberDom]
  );

  const handleResetLoop = useCallback(() => {
    loopJumpLockRef.current = false;
    pendingLoopRatiosRef.current = null;
    setLoopA(null);
    setLoopB(null);
    setAutoRampEnabled(false);
    setShowRampPopover(false);
    setRampReachedTarget(false);
    rampLoopCountRef.current = 0;
    applyVideoVolumeGain(effectiveVideoVolumeRef.current);
  }, [applyVideoVolumeGain]);

  const handleScoreLoopRange = useCallback(
    (rawStartSec: number, rawEndSec: number) => {
      const vid = videoRef.current;
      const maxDur =
        vid && Number.isFinite(vid.duration) && vid.duration > 0
          ? vid.duration
          : duration > 0
            ? duration
            : Math.max(rawEndSec, 0);
      const startSec = Math.max(0, Math.min(maxDur, rawStartSec));
      const endSec = Math.max(0, Math.min(maxDur, rawEndSec));
      if (endSec <= startSec + 0.2) return;
      loopJumpLockRef.current = false;
      pendingLoopRatiosRef.current = null;
      pendingSwitchLoopNormRef.current = null;
      rampLoopCountRef.current = 0;
      setRampReachedTarget(
        autoRampEnabledRef.current && targetRateRef.current >= rampTargetRateRef.current - 0.005
      );
      setLoopA(startSec);
      setLoopB(endSec);
      seekTo(startSec);
    },
    [duration, seekTo]
  );

  // Guided 2-step loop flow with automatic Measure Snap
  const handleGuidedLoopAction = useCallback(() => {
    const tNow = videoRef.current ? videoRef.current.currentTime : currentTime;
    if (loopA === null) {
      const snappedA = snapToMeasureStart(tNow);
      setLoopA(snappedA);
      setLoopB(null);
    } else if (loopB === null) {
      let snappedB = snapToMeasureEnd(tNow);
      if (snappedB <= loopA + 0.25) {
        snappedB = snapToMeasureEnd(loopA + 0.05);
      }
      if (snappedB <= loopA + 0.25) {
        snappedB = Math.min(duration || loopA + 2, loopA + 2.0);
      }
      setLoopB(snappedB);
    } else {
      handleResetLoop();
    }
  }, [currentTime, loopA, loopB, snapToMeasureStart, snapToMeasureEnd, duration, handleResetLoop]);

  const handleAddBookmark = () => {
    const tNow = videoRef.current ? videoRef.current.currentTime : currentTime;
    const snapped = snapToMeasureStart(tNow);
    setBookmarks((prev) => {
      if (prev.length >= 3) return prev;
      if (prev.some((p) => Math.abs(p - snapped) < 0.75)) return prev;
      return [...prev, snapped].sort((a, b) => a - b);
    });
  };

  const handleRemoveBookmark = (targetPin: number) => {
    setBookmarks((prev) => prev.filter((p) => p !== targetPin));
  };

  const applyAutoRampOnLoopWrap = useCallback(() => {
    if (!autoRampEnabledRef.current) return;
    rampLoopCountRef.current += 1;
    if (rampLoopCountRef.current % rampEveryLoopsRef.current !== 0) return;
    const cur = targetRateRef.current;
    const goal = rampTargetRateRef.current;
    if (cur >= goal - 0.005) {
      setRampReachedTarget(true);
      return;
    }
    const nextRate = Math.min(goal, Math.round((cur + rampStepRef.current) * 100) / 100);
    handleSelectTargetRate(nextRate, false, true);
    if (nextRate >= goal - 0.005) {
      setRampReachedTarget(true);
    }
  }, [handleSelectTargetRate]);

  const performSmoothLoopJump = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || loopA === null || loopJumpLockRef.current) return;
    loopJumpLockRef.current = true;
    const targetVol = effectiveVideoVolumeRef.current;
    if (targetVol <= 0.02) {
      vid.currentTime = loopA;
      setCurrentTime(loopA);
      lastMetronomeBeatIdxRef.current = -1;
      metronomeAnchorRef.current = null;
      lastSampledVidTimeRef.current = -1;
      applyAutoRampOnLoopWrap();
      loopJumpLockRef.current = false;
      return;
    }

    fadeVolumeSmoothly(Math.min(0.02, targetVol), 22, () => {
      if (videoRef.current && loopA !== null) {
        videoRef.current.currentTime = loopA;
        setCurrentTime(loopA);
        applyAutoRampOnLoopWrap();
      }
      lastMetronomeBeatIdxRef.current = -1;
      metronomeAnchorRef.current = null;
      lastSampledVidTimeRef.current = -1;
      fadeVolumeSmoothly(effectiveVideoVolumeRef.current, 42, () => {
        loopJumpLockRef.current = false;
      });
    });
  }, [loopA, fadeVolumeSmoothly, applyAutoRampOnLoopWrap]);

  const handleTimeCheck = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const cur = vid.currentTime;
    const vidDur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration;
    updateScrubberDom(cur, vidDur);
    if (
      vid.paused ||
      lastUiTimeRef.current < 0 ||
      Math.floor(cur) !== Math.floor(lastUiTimeRef.current) ||
      Math.abs(cur - lastUiTimeRef.current) >= 1.0
    ) {
      lastUiTimeRef.current = cur;
      setCurrentTime(cur);
    }

    if (
      !loopJumpLockRef.current &&
      loopA !== null &&
      loopB !== null &&
      loopB > loopA + 0.2 &&
      cur >= loopB - 0.03
    ) {
      performSmoothLoopJump();
    }
  }, [duration, loopA, loopB, performSmoothLoopJump, updateScrubberDom]);

  // Unified 60fps rAF loop: smooth scrubber DOM animation, 1Hz React timer sync & de-clicked A->B->A loop monitoring
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const syncFrame = () => {
      const vid = videoRef.current;
      if (vid) {
        const cur = vid.currentTime;
        const vidDur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration;
        if (!isScrubbingRef.current && vidDur > 0) {
          updateScrubberDom(cur, vidDur);
        }
        if (
          lastUiTimeRef.current < 0 ||
          Math.floor(cur) !== Math.floor(lastUiTimeRef.current) ||
          Math.abs(cur - lastUiTimeRef.current) >= 1.0
        ) {
          lastUiTimeRef.current = cur;
          setCurrentTime(cur);
        }
        if (
          !loopJumpLockRef.current &&
          loopA !== null &&
          loopB !== null &&
          loopB > loopA + 0.2 &&
          cur >= loopB - 0.03
        ) {
          performSmoothLoopJump();
        }
      }
      rafId = window.requestAnimationFrame(syncFrame);
    };
    rafId = window.requestAnimationFrame(syncFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, duration, loopA, loopB, performSmoothLoopJump, updateScrubberDom]);

  // Crystal-locked PLL WebAudio lookahead metronome synced with visual score & video speakers
  useEffect(() => {
    if (!metronomeEnabled || !isPlaying || !activeBeatEvents.length) {
      lastMetronomeBeatIdxRef.current = -1;
      metronomeAnchorRef.current = null;
      lastSampledVidTimeRef.current = -1;
      return;
    }

    ensureAudioCtx();

    // Matches verified speaker alignment (vidNow - 0.028 * rate) minus AudioContext buffer lead
    const VIDEO_SPEAKER_OFFSET_SEC = 0.028;
    const isMobileUa =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isAndroidUa =
      typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

    const scheduleUpcomingBeats = () => {
      const vid = videoRef.current;
      const ctx = audioCtxRef.current;
      if (
        !vid ||
        vid.paused ||
        vid.seeking ||
        vid.readyState < 2 ||
        isScrubbingRef.current ||
        draggingHandleRef.current !== null ||
        !ctx ||
        ctx.state !== 'running'
      ) {
        return;
      }

      const rate = Math.max(0.25, vid.playbackRate || 1);
      const vidNow = vid.currentTime;
      const ctxNow = ctx.currentTime;
      const observedOffset = ctxNow - vidNow / rate;

      // Wait until the video decoder actually starts advancing currentTime before locking the initial anchor
      if (lastMetronomeBeatIdxRef.current === -1 || !metronomeAnchorRef.current) {
        if (lastSampledVidTimeRef.current < 0) {
          lastSampledVidTimeRef.current = vidNow;
          lastMetronomeVideoTimeRef.current = vidNow;
          return;
        }
        if (vid.readyState < 2 || Math.abs(vidNow - lastSampledVidTimeRef.current) <= 0.0005) {
          return;
        }
      }

      const isSeekOrJump =
        lastMetronomeBeatIdxRef.current === -1 ||
        !metronomeAnchorRef.current ||
        Math.abs(metronomeAnchorRef.current.rate - rate) > 0.005 ||
        vidNow < lastMetronomeVideoTimeRef.current - 0.12 ||
        vidNow > lastMetronomeVideoTimeRef.current + 0.5;

      if (isSeekOrJump) {
        metronomeAnchorRef.current = { offset: observedOffset, rate };
        lastSampledVidTimeRef.current = vidNow;
        let idx = 0;
        while (idx < activeBeatEvents.length && activeBeatEvents[idx].t < vidNow - 0.03 * rate) {
          idx += 1;
        }
        lastMetronomeBeatIdxRef.current = idx - 1;
      } else if (Math.abs(vidNow - lastSampledVidTimeRef.current) > 0.0005) {
        // Only phase-lock when video.currentTime actually advances; never bias anchor upward on frozen frames
        lastSampledVidTimeRef.current = vidNow;
        if (Math.abs(observedOffset - metronomeAnchorRef.current.offset) > 0.16) {
          metronomeAnchorRef.current = { offset: observedOffset, rate };
        } else {
          metronomeAnchorRef.current.offset +=
            (observedOffset - metronomeAnchorRef.current.offset) * 0.08;
        }
      }
      lastMetronomeVideoTimeRef.current = vidNow;

      const anchorOffset = metronomeAnchorRef.current.offset;
      const hooked = hookedVideosRef.current.get(vid);
      const isRoutedThroughCtx = Boolean(hooked && hooked.ctx === ctx);

      let ctxOutLead: number;
      if (isRoutedThroughCtx) {
        // Video audio and metronome exit the exact same AudioContext destination buffer -> zero relative HW lag
        ctxOutLead = 0;
      } else if (isMobileUa) {
        let reportedOut =
          typeof ctx.outputLatency === 'number' && ctx.outputLatency > 0.015
            ? ctx.outputLatency
            : isAndroidUa
              ? 0.105
              : 0.042;
        if (typeof ctx.getOutputTimestamp === 'function') {
          try {
            const ts = ctx.getOutputTimestamp();
            if (ts && typeof ts.contextTime === 'number' && typeof ts.performanceTime === 'number' && ts.contextTime > 0 && ts.performanceTime > 0) {
              const perfDeltaSec = Math.max(0, (performance.now() - ts.performanceTime) / 1000);
              const tsLag = Math.max(0, ctxNow - ts.contextTime - perfDeltaSec);
              if (tsLag > 0.015 && tsLag < 0.35) {
                reportedOut = Math.max(reportedOut, tsLag);
              }
            }
          } catch { }
        }
        ctxOutLead = Math.min(0.35, Math.max(0.01, (ctx.baseLatency || 0.01) + reportedOut));
      } else {
        ctxOutLead = Math.max(0.01, (ctx.baseLatency || 0.01) + (ctx.outputLatency || 0.012));
      }
      const netShiftReal = VIDEO_SPEAKER_OFFSET_SEC - ctxOutLead + metronomeSyncMsRef.current / 1000;

      const lookaheadSec = 0.14 + Math.max(0, -netShiftReal);
      const horizonVid = vidNow + lookaheadSec * rate;
      while (
        lastMetronomeBeatIdxRef.current + 1 < activeBeatEvents.length &&
        activeBeatEvents[lastMetronomeBeatIdxRef.current + 1].t <= horizonVid
      ) {
        const nextIdx = lastMetronomeBeatIdxRef.current + 1;
        lastMetronomeBeatIdxRef.current = nextIdx;
        const beatEv = activeBeatEvents[nextIdx];
        const triggerAt = anchorOffset + beatEv.t / rate + netShiftReal;
        if (triggerAt >= ctxNow - 0.015) {
          playWoodblockClick(beatEv.downbeat, triggerAt);
        }
      }
    };

    const vidEl = videoRef.current;
    let seekDebounceId: number | null = null;
    const onSeeked = () => {
      lastMetronomeBeatIdxRef.current = -1;
      metronomeAnchorRef.current = null;
      lastSampledVidTimeRef.current = -1;
      if (seekDebounceId) window.clearTimeout(seekDebounceId);
      seekDebounceId = window.setTimeout(() => {
        seekDebounceId = null;
        if (!isScrubbingRef.current && draggingHandleRef.current === null && !vidEl?.seeking) {
          scheduleUpcomingBeats();
        }
      }, 65);
    };
    vidEl?.addEventListener('seeked', onSeeked);

    scheduleUpcomingBeats();
    const timerId = window.setInterval(scheduleUpcomingBeats, 20);
    return () => {
      window.clearInterval(timerId);
      if (seekDebounceId) window.clearTimeout(seekDebounceId);
      vidEl?.removeEventListener('seeked', onSeeked);
    };
  }, [metronomeEnabled, isPlaying, streamSourceLoaded, activeBeatEvents, ensureAudioCtx, playWoodblockClick]);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => Promise<void> | void };
    const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (fsEl) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch { }
      setIsNativeFs(false);
      setIsFullscreen(false);
      return;
    }

    if (isFullscreen) {
      setIsFullscreen(false);
      return;
    }

    const el = studioSectionRef.current as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    if (el) {
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          setIsNativeFs(true);
          setIsFullscreen(true);
          return;
        }
        if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
          setIsNativeFs(true);
          setIsFullscreen(true);
          return;
        }
      } catch {
        // Fallback seamlessly to viewport fullscreen overlay (e.g. iOS Safari or blocked fullscreen)
      }
    }
    setIsNativeFs(false);
    setIsFullscreen(true);
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element };
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      setIsNativeFs(active);
      setIsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen || isNativeFs || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen, isNativeFs]);

  // Desktop keyboard shortcuts (Space, Left/Right, Shift+Left/Right ±0.25s, L loop, R, F fullscreen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (showSettingsPopover || showRampPopover) {
          setShowSettingsPopover(false);
          setShowRampPopover(false);
          return;
        }
        if (isFullscreen && !isNativeFs) setIsFullscreen(false);
        return;
      }

      if (!streamUrl) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(e.shiftKey ? -0.25 : -3);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(e.shiftKey ? 0.25 : 3);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        handleGuidedLoopAction();
      } else if (e.key === 'r' || e.key === 'R') {
        seekTo(loopA !== null ? loopA : 0);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, isNativeFs, showSettingsPopover, showRampPopover, toggleFullscreen, streamUrl, togglePlayPause, seekBy, handleGuidedLoopAction, seekTo, loopA]);

  const scrubToClientX = (clientX: number) => {
    const bar = scrubberRef.current;
    const vid = videoRef.current;
    if (!bar || !vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const rawTime = ratio * vid.duration;

    if (draggingHandleRef.current === 'A') {
      const snappedBeat = snapToBeat(rawTime);
      const maxAllowed = loopB !== null ? loopB - 0.35 : vid.duration;
      setLoopA(Math.max(0, Math.min(maxAllowed, snappedBeat)));
      return;
    }
    if (draggingHandleRef.current === 'B') {
      const snappedBeat = snapToBeat(rawTime);
      const minAllowed = loopA !== null ? loopA + 0.35 : 0.35;
      setLoopB(Math.max(minAllowed, Math.min(vid.duration, snappedBeat)));
      return;
    }

    lastMetronomeBeatIdxRef.current = -1;
    metronomeAnchorRef.current = null;
    lastSampledVidTimeRef.current = -1;
    seekTo(rawTime);
  };

  if (!activeItem) return null;

  const hasActiveLoop = loopA !== null && loopB !== null && loopB > loopA + 0.2;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const loopAPct = duration > 0 && loopA !== null ? Math.min(100, (loopA / duration) * 100) : null;
  const loopBPct = duration > 0 && loopB !== null ? Math.min(100, (loopB / duration) * 100) : null;
  const pdfInlineUrl =
    import.meta.env.DEV && activeSongHash.startsWith('demo-')
      ? '/dev-demo/practice-demo.pdf'
      : `${apiBase}/api/order/stream?hash=${encodeURIComponent(activeSongHash)}&type=pdf`;
  const liveMeter = syncData ? getMeterAtVideoTime(currentTime) : null;
  const liveBpm = syncData ? Math.max(1, Math.round(getDisplayBpmAtVideoTime(currentTime) * targetRate)) : null;

  const syncDurationFromVideo = (vid: HTMLVideoElement, sourceType: StreamSourceType) => {
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      const metaDur = vid.duration;
      if (sourceType === streamSourceLoadedRef.current) {
        setDuration(metaDur);
      }
      setDurationsByHash((prev) => {
        const existing = prev[activeSongHash] || { normal: null, slow: null };
        if (
          (sourceType === 'video_slow' && existing.slow === metaDur) ||
          (sourceType === 'video' && existing.normal === metaDur)
        ) {
          return prev;
        }
        return {
          ...prev,
          [activeSongHash]:
            sourceType === 'video_slow'
              ? { ...existing, slow: metaDur }
              : { ...existing, normal: metaDur },
        };
      });
      return metaDur;
    }
    return 0;
  };

  return (
    <section
      ref={studioSectionRef}
      id="practice-studio-section"
      className={
        isFullscreen
          ? `${isNativeFs ? 'w-full h-full' : 'fixed inset-0 z-[9990] w-screen h-[100dvh]'
          } flex flex-col bg-[#09090d] text-white overflow-hidden rounded-none border-0`
          : embedded
            ? 'relative bg-[#0a0f16]/90 text-white overflow-hidden'
            : 'relative rounded-2xl border border-white/10 bg-[#0e0e13]/95 backdrop-blur-xl text-white shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden transition-[box-shadow,border-color] duration-300'
      }
    >
      {/* Top Studio Bar — Single Clean Row on Mobile & Desktop */}
      <div
        className={`border-b border-white/10 bg-[#14141a]/90 flex items-center justify-between gap-2 shrink-0 ${isFullscreen ? 'px-2.5 sm:px-4 py-1.5' : 'px-3 sm:px-5 py-2 sm:py-2.5'
          }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#4E6E8E]  shrink-0" />
          <h2 className="font-display font-bold text-xs sm:text-base text-white tracking-tight whitespace-nowrap truncate">
            {t.studioTitle}
          </h2>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
          <button
            type="button"
            onClick={() => setShowSheet((s) => !s)}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${showSheet
              ? 'border-white/18 bg-white/[0.08] text-ivory hover:bg-white/[0.11]'
              : 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/20 hover:text-ivory'
              }`}
          >
            {showSheet ? (
              <PanelRightClose className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="sm:hidden">{showSheet ? t.hideSheetShort : t.showSheetShort}</span>
            <span className="hidden sm:inline">{showSheet ? t.hideSheet : t.showSheet}</span>
          </button>

          {!isFullscreen && (
            <a
              href={pdfInlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t.openSheet}
              aria-label={t.openSheet}
              className="lg:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-gray-200 hover:border-[#7EA6CC]/50 hover:text-[#7EA6CC] text-[11px] font-medium transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#7EA6CC] shrink-0" />
              <span>PDF</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
            </a>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-pressed={isFullscreen}
            title={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
            aria-label={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
            className={`inline-flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${isFullscreen
              ? 'border-white/18 bg-white/[0.08] text-ivory hover:bg-white/[0.11]'
              : 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/20 hover:text-ivory'
              }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? t.fullscreenExit : t.fullscreenEnter}</span>
          </button>

          <div ref={settingsPopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setShowSettingsPopover((s) => !s)}
              aria-label={t.settingsTitle}
              aria-expanded={showSettingsPopover}
              title={t.settingsTitle}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer inline-flex items-center justify-center ${showSettingsPopover
                ? 'border-white/18 bg-white/[0.08] text-ivory hover:bg-white/[0.11]'
                : 'border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/20 hover:text-ivory'
                }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {showSettingsPopover && (
              <div className="absolute right-0 top-full mt-2 w-64 p-3.5 rounded-xl bg-[#14141a]/95 border border-white/15 backdrop-blur-xl shadow-2xl z-40 space-y-3.5 text-xs">
                <div>
                  <div className="flex items-center justify-between text-gray-200 font-medium mb-1.5">
                    <span>{t.metronomeVolumeLabel}</span>
                    <span className="tabular-nums text-[#7EA6CC] font-semibold">
                      {Math.round(metronomeVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={metronomeVolume}
                    onChange={(e) => setMetronomeVolume(parseFloat(e.target.value))}
                    onPointerUp={() => {
                      ensureAudioCtx();
                      playWoodblockClick(true);
                    }}
                    aria-label={t.metronomeVolumeLabel}
                    className="w-full h-1.5 accent-[#C4A46D] bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-gray-200 font-medium mb-1.5">
                    <span>{t.metronomeSyncLabel}</span>
                    <button
                      type="button"
                      onClick={() => setMetronomeSyncMs(0)}
                      className="tabular-nums text-[#7EA6CC] font-semibold hover:underline cursor-pointer"
                      title={t.resetSyncTitle}
                    >
                      {metronomeSyncMs > 0 ? `+${metronomeSyncMs}` : metronomeSyncMs} ms
                    </button>
                  </div>
                  <input
                    type="range"
                    min={-200}
                    max={100}
                    step={5}
                    value={metronomeSyncMs}
                    onChange={(e) => setMetronomeSyncMs(parseInt(e.target.value, 10) || 0)}
                    aria-label={t.metronomeSyncLabel}
                    className="w-full h-1.5 accent-[#C4A46D] bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-gray-300 font-medium">{t.countInAudioLabel}</span>
                  <button
                    type="button"
                    onClick={() => setCountInSoundEnabled((v) => !v)}
                    aria-pressed={countInSoundEnabled}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${countInSoundEnabled
                      ? 'border-[#7EA6CC]/60 bg-[#4E6E8E]/15 text-[#7EA6CC]'
                      : 'border-white/15 bg-white/[0.04] text-gray-400 hover:text-white'
                      }`}
                  >
                    {countInSoundEnabled ? t.onLabel : t.offLabel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Studio Body — Zero Wasted Fullscreen Space + Edge-to-Edge 16:9 Stage */}
      <div
        className={`grid items-stretch ${isFullscreen
          ? showSheet
            ? 'p-0 gap-1 flex-1 min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] [@media(orientation:landscape)]:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] [@media(orientation:landscape)]:grid-rows-1'
            : 'p-0 flex-1 min-h-0 grid-cols-1 grid-rows-1'
          : showSheet
            ? 'p-3.5 sm:p-4 gap-4 grid-cols-1 lg:grid-cols-2'
            : 'p-3.5 sm:p-4 gap-4 grid-cols-1'
          }`}
      >
        <div
          id="practice-video-panel"
          className={`w-full flex flex-col min-h-0 overflow-hidden bg-[#14141a]/80 ${isFullscreen
            ? `rounded-none border-0 ${showSheet ? 'h-auto [@media(orientation:landscape)]:h-full' : 'h-full'}`
            : 'rounded-xl border border-white/10'
            }`}
        >
          {/* Video Stage Outer Flex Wrapper */}
          <div
            onContextMenu={(e) => e.preventDefault()}
            onMouseEnter={() => setStageHoverActive(true)}
            onMouseLeave={() => setStageHoverActive(false)}
            onClick={(e) => {
              if (loadingStream || streamError || !streamUrl || countInDisplay !== null) return;
              handleVideoStageTap(e.clientX, e.currentTarget.getBoundingClientRect());
            }}
            style={{
              WebkitTouchCallout: 'none',
              userSelect: 'none',
              WebkitUserSelect: 'none',
            } as React.CSSProperties}
            className={`relative bg-[#09090d] w-full overflow-hidden select-none flex items-center justify-center ${isFullscreen
              ? showSheet
                ? 'aspect-video max-h-[42dvh] [@media(orientation:landscape)]:aspect-auto [@media(orientation:landscape)]:max-h-none [@media(orientation:landscape)]:flex-1 min-h-0 [container-type:size]'
                : 'flex-1 min-h-0 [container-type:size]'
              : 'aspect-video'
              }`}
          >
            {loadingStream ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#09090d]">
                <Loader2 className="w-7 h-7 text-[#7EA6CC] animate-spin" />
                <span className="text-xs text-gray-400">{t.loadingStream}</span>
              </div>
            ) : streamError || !streamUrl ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#09090d] px-4 text-center">
                <AlertCircle className="w-7 h-7 text-[#C4A46D]" />
                <p className="text-xs sm:text-sm text-gray-300 max-w-sm">
                  {streamError || t.streamError}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void resolveStreamAsset(activeSongHash, streamSourceLoaded, { forceRefresh: true })}
                    className="px-3.5 py-1.5 rounded-lg border border-[#7EA6CC]/60 bg-[#4E6E8E]/10 text-[#7EA6CC] text-xs font-semibold hover:bg-[#4E6E8E]/20 transition-colors cursor-pointer"
                  >
                    {t.retry}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSupportModal({
                        category: 'bug',
                        errorContext: `PracticePlayground stream error (${activeSongHash}): ${streamError || t.streamError}`,
                      })
                    }
                    className="px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 text-gray-300 text-xs font-medium hover:text-white hover:border-white/30 transition-colors cursor-pointer"
                  >
                    {t.reportIssue}
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="relative overflow-hidden bg-black flex items-center justify-center"
                style={
                  isFullscreen
                    ? {
                      width: 'min(100cqw, calc(100cqh * 16 / 9))',
                      height: 'min(100cqh, calc(100cqw * 9 / 16))',
                    }
                    : { width: '100%', height: '100%' }
                }
              >
                {(['video', 'video_slow'] as const).map((slot) => {
                  const deck = deckStates[slot];
                  if (!deck.url) return null;
                  const isActiveDeck = streamSourceLoaded === slot;
                  return (
                    <video
                      key={`${activeSongHash}:${slot}:${deck.url}:${deck.cors ? 'cors' : 'nocors'}`}
                      ref={(el) => {
                        if (slot === 'video') normVideoRef.current = el;
                        else slowVideoRef.current = el;
                        if (slot === streamSourceLoadedRef.current) {
                          videoRef.current = el;
                        }
                      }}
                      src={deck.url}
                      crossOrigin={deck.cors ? 'anonymous' : undefined}
                      playsInline
                      preload={isActiveDeck ? 'metadata' : 'metadata'}
                      controlsList="nodownload noplaybackrate"
                      disablePictureInPicture
                      disableRemotePlayback
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      style={{
                        WebkitTouchCallout: 'none',
                        userSelect: 'none',
                        WebkitUserSelect: 'none',
                      } as React.CSSProperties}
                      onDurationChange={(e) => {
                        syncDurationFromVideo(e.currentTarget, slot);
                      }}
                      onLoadedMetadata={(e) => {
                        const vid = e.currentTarget;
                        const metaDur = syncDurationFromVideo(vid, slot);

                        if (slot !== streamSourceLoadedRef.current) {
                          applyVideoVolumeGain(0, vid);
                          return;
                        }

                        if (metaDur > 0) {
                          if (pendingSwitchNormSecRef.current !== null) {
                            const targetSec = Math.max(
                              0,
                              Math.min(metaDur, normSecToSourceSec(pendingSwitchNormSecRef.current, slot))
                            );
                            vid.currentTime = targetSec;
                            lastUiTimeRef.current = targetSec;
                            setCurrentTime(targetSec);
                            updateScrubberDom(targetSec, metaDur);
                            pendingSwitchNormSecRef.current = null;
                          } else if (pendingSyncRatioRef.current !== null) {
                            const targetSec = Math.max(0, Math.min(metaDur, pendingSyncRatioRef.current * metaDur));
                            vid.currentTime = targetSec;
                            lastUiTimeRef.current = targetSec;
                            setCurrentTime(targetSec);
                            updateScrubberDom(targetSec, metaDur);
                            pendingSyncRatioRef.current = null;
                          }
                          if (pendingSwitchLoopNormRef.current) {
                            const { a, b } = pendingSwitchLoopNormRef.current;
                            if (a !== null) setLoopA(Math.max(0, Math.min(metaDur, normSecToSourceSec(a, slot))));
                            if (b !== null) setLoopB(Math.max(0, Math.min(metaDur, normSecToSourceSec(b, slot))));
                            pendingSwitchLoopNormRef.current = null;
                          } else if (pendingLoopRatiosRef.current) {
                            const { a, b } = pendingLoopRatiosRef.current;
                            if (a !== null) setLoopA(Math.max(0, Math.min(metaDur, a * metaDur)));
                            if (b !== null) setLoopB(Math.max(0, Math.min(metaDur, b * metaDur)));
                            pendingLoopRatiosRef.current = null;
                          }
                          if (pendingSwitchBookmarksNormRef.current) {
                            setBookmarks(
                              pendingSwitchBookmarksNormRef.current
                                .map((normSec) => Math.max(0, Math.min(metaDur, normSecToSourceSec(normSec, slot))))
                                .slice(0, 3)
                            );
                            pendingSwitchBookmarksNormRef.current = null;
                          } else if (pendingBookmarkRatiosRef.current) {
                            setBookmarks(
                              pendingBookmarkRatiosRef.current
                                .map((r) => Math.max(0, Math.min(metaDur, r * metaDur)))
                                .slice(0, 3)
                            );
                            pendingBookmarkRatiosRef.current = null;
                          }
                        }

                        applyVideoVolumeGain(effectiveVideoVolumeRef.current, vid);
                        applyVideoPlaybackRate(computeEffectiveRate(targetRateRef.current, slot));

                        // Silently resolve the alternate speed deck in the background so switching has 0ms fetch lag
                        const otherSlot: StreamSourceType = slot === 'video' ? 'video_slow' : 'video';
                        if (
                          !deckStatesRef.current[otherSlot].url &&
                          (otherSlot === 'video' || isSlowAvailableRef.current)
                        ) {
                          void resolveStreamAsset(activeSongHash, otherSlot, { silent: true });
                        }

                        if (resumeAfterSwitchRef.current) {
                          resumeAfterSwitchRef.current = false;
                          vid.play().catch(() => { });
                        }
                      }}
                      onTimeUpdate={() => {
                        if (slot === streamSourceLoadedRef.current) {
                          handleTimeCheck();
                        }
                      }}
                      onPlay={() => {
                        if (slot === streamSourceLoadedRef.current) {
                          ensureAudioCtx(
                            slot === 'video_slow' ? slowVideoRef.current : normVideoRef.current,
                            deck.cors
                          );
                          setIsPlaying(true);
                        }
                      }}
                      onPause={() => {
                        if (slot === streamSourceLoadedRef.current) {
                          setIsPlaying(false);
                        }
                      }}
                      onEnded={() => {
                        if (slot === streamSourceLoadedRef.current) {
                          setIsPlaying(false);
                        }
                      }}
                      className={`absolute inset-0 w-full h-full object-contain cursor-pointer ${isActiveDeck ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 -z-10 pointer-events-none'
                        }`}
                    />
                  );
                })}
              </div>
            )}

            {/* Double-Tap Left/Right Seek Feedback Overlay */}
            {seekFeedback && (
              <div
                data-seek-feedback={seekFeedback.dir}
                className={`pointer-events-none absolute top-0 bottom-0 z-15 flex items-center justify-center w-[34%] bg-white/[0.08] backdrop-blur-[1px] transition-opacity duration-150 ${seekFeedback.dir === 'left' ? 'left-0 rounded-r-full' : 'right-0 rounded-l-full'
                  }`}
              >
                <span className="px-3 py-1.5 rounded-full bg-black/75 border border-[#7EA6CC]/60 text-xs sm:text-sm font-bold text-[#7EA6CC] tabular-nums ">
                  {seekFeedback.dir === 'left' ? `-${seekFeedback.totalSec}s` : `+${seekFeedback.totalSec}s`}
                </span>
              </div>
            )}

            {/* Center YouTube-Style Video Play/Pause Overlay */}
            {!loadingStream && !streamError && Boolean(streamUrl) && countInDisplay === null && (
              <div
                className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-150 ${!isPlaying
                  ? 'bg-gradient-to-t from-black/40 via-black/15 to-transparent opacity-100'
                  : stageHoverActive
                    ? 'opacity-100'
                    : 'opacity-0'
                  }`}
              >
                <button
                  type="button"
                  data-video-play-overlay="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (singleTapTimerRef.current) {
                      window.clearTimeout(singleTapTimerRef.current);
                      singleTapTimerRef.current = null;
                    }
                    flashStageControls();
                    togglePlayPause();
                  }}
                  title={isPlaying ? 'Pause' : t.playVideo}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#090d14]/80 backdrop-blur-md border border-[#7EA6CC]/70 text-[#7EA6CC]  hover:bg-[#4E6E8E] hover:text-black hover:scale-105 hover: active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current translate-x-[1.5px]" />
                  )}
                </button>
              </div>
            )}

            {/* Beat-Calibrated Count-In Overlay */}
            {countInDisplay !== null && (
              <div
                onClick={clearCountIn}
                className="absolute inset-0 z-20 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <span
                  className={`font-display text-6xl sm:text-7xl font-bold tabular-nums animate-pulse ${countInDisplay.isDownbeat
                    ? 'text-[#7EA6CC] '
                    : 'text-white drop-shadow-[0_0_16px_rgba(255,255,255,0.35)]'
                    }`}
                >
                  {countInDisplay.beat}
                </span>
                <span className="text-[11px] text-gray-300">{t.tapCancelCountIn}</span>
              </div>
            )}
          </div>

          {/* Minimalist Timeline Scrubber (with draggable A/B beat-snap handles) + Single Horizontal Control Row */}
          <div
            className={`bg-[#14141a]/85 shrink-0 ${isFullscreen ? 'px-2.5 sm:px-3.5 pt-1 pb-2 space-y-1.5' : 'px-3 sm:px-3.5 pt-2 pb-3 space-y-2'
              }`}
          >
            <div>
              <div
                ref={scrubberRef}
                onPointerDown={(e) => {
                  isScrubbingRef.current = true;
                  draggingHandleRef.current = null;
                  (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                  scrubToClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isScrubbingRef.current) scrubToClientX(e.clientX);
                }}
                onPointerUp={() => {
                  isScrubbingRef.current = false;
                  draggingHandleRef.current = null;
                  lastMetronomeBeatIdxRef.current = -1;
                  metronomeAnchorRef.current = null;
                  lastSampledVidTimeRef.current = -1;
                }}
                onPointerCancel={() => {
                  isScrubbingRef.current = false;
                  draggingHandleRef.current = null;
                  lastMetronomeBeatIdxRef.current = -1;
                  metronomeAnchorRef.current = null;
                  lastSampledVidTimeRef.current = -1;
                }}
                className="relative h-7 flex items-center cursor-pointer touch-none group"
              >
                <div className="w-full h-1.5 rounded-full bg-white/10 relative overflow-visible">
                  {loopAPct !== null && loopBPct !== null && loopBPct > loopAPct && (
                    <div
                      className="absolute top-0 bottom-0 bg-[#4E6E8E]/35 border-x border-[#7EA6CC] rounded-sm pointer-events-none"
                      style={{ left: `${loopAPct}%`, width: `${loopBPct - loopAPct}%` }}
                    />
                  )}

                  <div
                    ref={scrubberFillRef}
                    className="h-full rounded-full bg-[#C4A46D]/85 pointer-events-none"
                    style={{ width: `${progressPct}%` }}
                  />

                  {/* Draggable Beat-Snapping Loop Start Handle (A) */}
                  {loopAPct !== null && (
                    <div
                      role="slider"
                      aria-label="Loop start marker"
                      aria-valuenow={Math.round(loopA || 0)}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        isScrubbingRef.current = true;
                        draggingHandleRef.current = 'A';
                        scrubberRef.current?.setPointerCapture(e.pointerId);
                      }}
                      className="absolute -top-2 -translate-x-1/2 w-3.5 h-5 flex items-center justify-center cursor-ew-resize z-10"
                      style={{ left: `${loopAPct}%` }}
                    >
                      <span className="w-1.5 h-4 rounded-full bg-[#4E6E8E] " />
                    </div>
                  )}

                  {/* Draggable Beat-Snapping Loop End Handle (B) */}
                  {loopBPct !== null && (
                    <div
                      role="slider"
                      aria-label="Loop end marker"
                      aria-valuenow={Math.round(loopB || 0)}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        isScrubbingRef.current = true;
                        draggingHandleRef.current = 'B';
                        scrubberRef.current?.setPointerCapture(e.pointerId);
                      }}
                      className="absolute -top-2 -translate-x-1/2 w-3.5 h-5 flex items-center justify-center cursor-ew-resize z-10"
                      style={{ left: `${loopBPct}%` }}
                    >
                      <span className="w-1.5 h-4 rounded-full bg-[#4E6E8E] " />
                    </div>
                  )}

                  {duration > 0 &&
                    bookmarks.map((pin) => {
                      const pinPct = Math.min(100, (pin / duration) * 100);
                      return (
                        <button
                          key={pin}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            seekTo(pin);
                          }}
                          title={formatSec(pin)}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#C4A46D] border border-black shadow cursor-pointer hover:scale-125 transition-transform"
                          style={{ left: `${pinPct}%` }}
                        />
                      );
                    })}

                  <div
                    ref={scrubberThumbRef}
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white  pointer-events-none transition-transform group-hover:scale-110"
                    style={{ left: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Timestamp + Compact Transport Play/Pause + Volume Left */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400 tabular-nums">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={!streamUrl}
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="p-1 rounded-md text-[#7EA6CC] hover:bg-[#4E6E8E]/15 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  </button>

                  <span>
                    {formatSec(currentTime)} / {formatSec(duration)}
                  </span>

                  <div className="group/vol inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isVideoMuted || videoVolume <= 0.01) {
                          if (videoVolume <= 0.01) setVideoVolume(0.5);
                          setIsVideoMuted(false);
                        } else {
                          setIsVideoMuted(true);
                        }
                      }}
                      aria-label={isVideoMuted || videoVolume <= 0.01 ? t.unmuteLabel : t.muteLabel}
                      title={t.videoVolumeTitle}
                      className={`p-0.5 rounded transition-colors cursor-pointer ${isVideoMuted || videoVolume <= 0.01
                        ? 'text-gray-500 hover:text-gray-200'
                        : 'text-gray-300 hover:text-white'
                        }`}
                    >
                      {isVideoMuted || videoVolume <= 0.01 ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : videoVolume < 0.5 ? (
                        <Volume1 className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isVideoMuted ? 0 : videoVolume}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setVideoVolume(val);
                        if (val > 0 && isVideoMuted) setIsVideoMuted(false);
                        else if (val <= 0) setIsVideoMuted(true);
                      }}
                      aria-label={t.videoVolumeTitle}
                      className="w-14 sm:w-16 h-1 accent-white group-hover/vol:accent-[#C4A46D] bg-white/15 rounded-lg cursor-pointer"
                    />
                  </div>

                  {liveMeter && liveBpm && (
                    <span
                      data-testid="live-meter-tempo"
                      className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] border text-[10px] font-mono tabular-nums transition-colors ${metronomeEnabled
                        ? 'border-[#7EA6CC]/40 text-[#7EA6CC]'
                        : 'border-white/10 text-gray-400'
                        }`}
                    >
                      <span>{liveMeter.numerator}/{liveMeter.denominator}</span>
                      <span className="opacity-50">·</span>
                      <span>{liveBpm} BPM</span>
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {bookmarks.map((pin) => (
                      <span
                        key={pin}
                        className="inline-flex items-center gap-1 text-[10px] text-[#D4BA8A]/90"
                      >
                        <button
                          type="button"
                          onClick={() => seekTo(pin)}
                          className="hover:text-[#ECE7DD] cursor-pointer"
                        >
                          {formatSec(pin)}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveBookmark(pin)}
                          className="text-gray-500 hover:text-white cursor-pointer"
                          aria-label="Remove pin"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      disabled={bookmarks.length >= 3 || duration <= 0}
                      onClick={handleAddBookmark}
                      title={t.pinTitle}
                      aria-label="Pin"
                      className="inline-flex items-center gap-1 text-gray-400 hover:text-[#C4A46D] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer p-0.5"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Single Calm Horizontal Control Row */}
              <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-1 pt-0.5">
                {/* Left: Guided 1-Button Loop + Metronome + Musical Beat Count-In */}
                <div className="flex items-center gap-0.5 xl:gap-1 shrink-0">
                  {loopA === null ? (
                    <button
                      type="button"
                      onClick={handleGuidedLoopAction}
                      className="min-h-[30px] px-1.5 lg:px-1 xl:px-2 rounded-lg border border-white/10 bg-white/[0.03] hover:border-white/25 text-[10px] xl:text-[11px] font-medium text-gray-300 inline-flex items-center gap-0.5 xl:gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Repeat className="w-3 h-3 shrink-0" />
                      <span className="sm:hidden">{t.loopSectionShort}</span>
                      <span className="hidden sm:inline">{t.loopSection}</span>
                    </button>
                  ) : !hasActiveLoop ? (
                    <div className="inline-flex items-center rounded-lg border border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC] overflow-hidden">
                      <button
                        type="button"
                        onClick={handleGuidedLoopAction}
                        className="min-h-[30px] px-1.5 lg:px-1 xl:px-2 text-[10px] xl:text-[11px] font-semibold inline-flex items-center gap-0.5 xl:gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Repeat className="w-3 h-3 shrink-0" />
                        <span>{t.setEnd}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetLoop}
                        aria-label="Cancel loop"
                        className="min-h-[30px] px-1 border-l border-[#7EA6CC]/30 hover:bg-[#4E6E8E]/20 text-[#7EA6CC] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="inline-flex items-center rounded-lg border border-[#7EA6CC]/60 bg-[#4E6E8E]/12 text-[#7EA6CC] overflow-hidden tabular-nums">
                        <button
                          type="button"
                          onClick={handleResetLoop}
                          className="min-h-[30px] px-1.5 lg:px-1 xl:px-2 text-[10px] xl:text-[11px] font-semibold inline-flex items-center gap-0.5 xl:gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            {formatSec(loopA)} – {formatSec(loopB)}
                          </span>
                          <X className="w-3 h-3 opacity-80" />
                        </button>
                      </div>

                      <div ref={rampPopoverRef} className="relative">
                        <button
                          type="button"
                          onClick={() => setShowRampPopover((v) => !v)}
                          aria-expanded={showRampPopover}
                          aria-label={t.rampTitle}
                          title={t.rampTitle}
                          className={`min-h-[30px] px-1.5 lg:px-1 xl:px-2 rounded-lg border text-[10px] xl:text-[11px] font-semibold inline-flex items-center gap-0.5 xl:gap-1 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                            autoRampEnabled
                              ? rampReachedTarget
                                ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-300'
                                : 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                              : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                          }`}
                        >
                          <TrendingUp className="w-3 h-3 shrink-0" />
                          <span>
                            {autoRampEnabled
                              ? rampReachedTarget
                                ? `${Math.round(rampTargetRate * 100)}%`
                                : `+${Math.round(rampStep * 100)}%→${Math.round(rampTargetRate * 100)}%`
                              : t.rampShort}
                          </span>
                        </button>

                        {showRampPopover && (
                          <div className="absolute bottom-full left-0 mb-2 w-60 p-3 rounded-xl bg-[#14141a]/95 border border-white/15 backdrop-blur-xl shadow-2xl z-40 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                              <span className="font-semibold text-white">{t.rampTitle}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = !autoRampEnabled;
                                  setAutoRampEnabled(next);
                                  rampLoopCountRef.current = 0;
                                  setRampReachedTarget(next && targetRate >= rampTargetRate - 0.005);
                                }}
                                aria-pressed={autoRampEnabled}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                  autoRampEnabled
                                    ? 'border-[#7EA6CC]/60 bg-[#4E6E8E]/15 text-[#7EA6CC]'
                                    : 'border-white/15 bg-white/[0.04] text-gray-400 hover:text-white'
                                }`}
                              >
                                {autoRampEnabled ? t.onLabel : t.offLabel}
                              </button>
                            </div>

                            <div>
                              <span className="block text-[11px] text-gray-400 mb-1">{t.rampTargetLabel}</span>
                              <div className="grid grid-cols-5 gap-1">
                                {[0.85, 0.9, 0.95, 1.0, 1.1].map((goalOpt) => {
                                  const active = Math.abs(rampTargetRate - goalOpt) < 0.005;
                                  return (
                                    <button
                                      key={goalOpt}
                                      type="button"
                                      onClick={() => {
                                        setRampTargetRate(goalOpt);
                                        rampLoopCountRef.current = 0;
                                        setRampReachedTarget(autoRampEnabled && targetRate >= goalOpt - 0.005);
                                      }}
                                      className={`py-1 rounded text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                                        active
                                          ? 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                                          : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                                      }`}
                                    >
                                      {Math.round(goalOpt * 100)}%
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="block text-[11px] text-gray-400 mb-1">{t.rampStepLabel}</span>
                                <div className="grid grid-cols-2 gap-1">
                                  {[0.05, 0.1].map((stepOpt) => {
                                    const active = Math.abs(rampStep - stepOpt) < 0.005;
                                    return (
                                      <button
                                        key={stepOpt}
                                        type="button"
                                        onClick={() => setRampStep(stepOpt)}
                                        className={`py-1 rounded text-[10px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                                          active
                                            ? 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                                            : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                                        }`}
                                      >
                                        +{Math.round(stepOpt * 100)}%
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <span className="block text-[11px] text-gray-400 mb-1">{t.rampEveryLabel}</span>
                                <div className="grid grid-cols-2 gap-1">
                                  {([1, 2] as const).map((everyOpt) => {
                                    const active = rampEveryLoops === everyOpt;
                                    return (
                                      <button
                                        key={everyOpt}
                                        type="button"
                                        onClick={() => {
                                          setRampEveryLoops(everyOpt);
                                          rampLoopCountRef.current = 0;
                                        }}
                                        className={`py-1 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                                          active
                                            ? 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                                            : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                                        }`}
                                      >
                                        {everyOpt === 1 ? t.rampEvery1 : t.rampEvery2}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            {autoRampEnabled && (
                              <p className="text-[10px] leading-snug text-gray-400 pt-1 border-t border-white/10">
                                {targetRate >= rampTargetRate - 0.005
                                  ? rampReachedTarget
                                    ? `${t.rampGoalReached} (${Math.round(rampTargetRate * 100)}%)`
                                    : t.rampLowerHint
                                  : `${Math.round(targetRate * 100)}% → ${Math.round(rampTargetRate * 100)}% (+${Math.round(rampStep * 100)}%)`}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      ensureAudioCtx();
                      setMetronomeEnabled((m) => {
                        const next = !m;
                        if (next && videoRef.current?.paused) {
                          playWoodblockClick(true);
                        }
                        return next;
                      });
                    }}
                    title={t.metronomeTitle}
                    aria-pressed={metronomeEnabled}
                    className={`min-h-[30px] px-1.5 lg:px-1 xl:px-2 rounded-lg border text-[10px] xl:text-[11px] font-semibold inline-flex items-center gap-0.5 xl:gap-1 transition-colors cursor-pointer whitespace-nowrap ${metronomeEnabled
                      ? 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                      }`}
                  >
                    <MetronomeIcon className="w-3 h-3 shrink-0" />
                    <span>{t.metronomeBadge}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCountInEnabled((v) => !v)}
                    title={t.countInTitle}
                    className={`min-h-[30px] px-1.5 lg:px-1 xl:px-2 rounded-lg border text-[10px] xl:text-[11px] font-semibold inline-flex items-center gap-0.5 xl:gap-1 transition-colors cursor-pointer whitespace-nowrap ${countInEnabled
                      ? 'border-[#7EA6CC] bg-[#4E6E8E]/15 text-[#7EA6CC]'
                      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25'
                      }`}
                  >
                    <Timer className="w-3 h-3 shrink-0" />
                    <span>{t.countInBadge}</span>
                  </button>
                </div>

                {/* Right: Minimalist Tempo Range Slider + Tap-to-Reset */}
                <div className="flex items-center gap-1 ml-auto lg:ml-0 shrink-0">
                  <input
                    type="range"
                    min={0.5}
                    max={1.15}
                    step={0.05}
                    value={targetRate}
                    onPointerDown={() => {
                      isSpeedAdjustingRef.current = true;
                      if (speedUnmuteTimerRef.current) {
                        window.clearTimeout(speedUnmuteTimerRef.current);
                        speedUnmuteTimerRef.current = null;
                      }
                      applyVideoVolumeGain(0);
                    }}
                    onChange={(e) => handleSelectTargetRate(parseFloat(e.target.value))}
                    aria-label="Playback speed"
                    className="w-16 sm:w-20 lg:w-10 xl:w-[76px] h-1.5 accent-[#C4A46D] bg-white/10 rounded-lg cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectTargetRate(1.0)}
                    title={t.speedResetTitle}
                    className={`min-w-[26px] xl:min-w-[30px] text-right text-[10px] xl:text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${Math.abs(targetRate - 1.0) > 0.01
                      ? 'text-[#7EA6CC] hover:text-white'
                      : 'text-gray-300 hover:text-white'
                      }`}
                  >
                    {formatRate(targetRate)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Score Pane (Maximum Space in Fullscreen + Flush Grid Alignment) */}
        <div
          id="practice-score-panel"
          aria-hidden={!showSheet}
          className={`w-full overflow-hidden bg-[#0b0b10] flex flex-col ${isFullscreen
            ? showSheet
              ? 'rounded-none border-0 border-t [@media(orientation:landscape)]:border-t-0 [@media(orientation:landscape)]:border-l border-white/10 min-h-0 h-full opacity-100'
              : 'hidden'
            : showSheet
              ? 'rounded-xl border border-white/10 lg:relative opacity-100 max-h-[760px] lg:max-h-none'
              : 'hidden'
            }`}
        >
          <div
            className={`w-full flex flex-col min-h-0 ${isFullscreen ? 'h-full flex-1' : 'lg:absolute lg:inset-0'
              }`}
          >
            <InteractiveScorePane
              activeHash={activeSongHash}
              apiBase={apiBase}
              language={language}
              activeSource={streamSourceLoaded}
              videoRef={videoRef}
              normalDuration={songDurations?.normal ?? null}
              slowDuration={songDurations?.slow ?? null}
              isPlaying={isPlaying}
              syncData={syncData}
              loopA={loopA}
              loopB={loopB}
              onSeekVideo={seekTo}
              onSetLoopRange={handleScoreLoopRange}
              isFullscreen={isFullscreen}
              visible={showSheet}
              streamReady={Boolean(streamUrl)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
