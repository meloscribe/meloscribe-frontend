import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cursor, GraphicalNote, OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { AlertCircle, ExternalLink, Loader2, Minus, Moon, Music, Plus, Sun } from 'lucide-react';

export interface TempoPoint {
  tick: number;
  beat: number;
  time_sec: number;
  bpm: number;
}

export interface ScoreBeatEvent {
  t: number;
  slow_t?: number;
  downbeat: boolean;
  beat_in_bar: number;
  numerator: number;
  denominator: number;
  bpm: number;
}

export interface ScoreTimeSignatureChange {
  beat: number;
  time_sec: number;
  numerator: number;
  denominator: number;
  beats_per_bar: number;
  beat_quarters: number;
  bar_quarters: number;
}

export interface ScoreSyncData {
  song_name: string;
  ticks_per_beat: number;
  first_note_sec: number;
  slow_first_note_sec?: number;
  midi_duration_sec: number;
  recommended_video_offset_sec: number;
  slow_video_offset_sec?: number;
  slow_tempo_ratio?: number;
  numerator?: number;
  denominator?: number;
  beats_per_bar?: number;
  beat_quarters?: number;
  bar_quarters?: number;
  pickup_beats?: number;
  bar1_start_sec?: number;
  slow_bar1_start_sec?: number;
  measure_starts_sec?: number[];
  slow_measure_starts_sec?: number[];
  beat_starts_sec?: number[];
  slow_beat_starts_sec?: number[];
  beat_events?: ScoreBeatEvent[];
  ts_changes?: ScoreTimeSignatureChange[];
  tempo_map: TempoPoint[];
  slow_tempo_map?: TempoPoint[];
  display_tempo_map?: Array<{ beat: number; time_sec: number; bpm: number }>;
}

interface ScoreCursorStep {
  wholeNotes: number;
  measureIndex: number;
  x: number;
  y: number;
  height: number;
  jumpOccurred: boolean;
}

interface MeasureEnrolledPass {
  startBeat: number;
  endBeat: number;
}

interface MeasureHitBox {
  measureIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  startBeat: number;
  durationBeats: number;
  enrolledPasses: MeasureEnrolledPass[];
}

interface InteractiveScorePaneProps {
  activeHash: string;
  apiBase: string;
  language: string;
  activeSource: 'video' | 'video_slow';
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  normalDuration: number | null;
  slowDuration: number | null;
  isPlaying: boolean;
  syncData: ScoreSyncData | null;
  loopA: number | null;
  loopB: number | null;
  onSeekVideo: (targetSec: number) => void;
  onSetLoopRange?: (startSec: number, endSec: number) => void;
  isFullscreen?: boolean;
  visible?: boolean;
  streamReady?: boolean;
}

type ScoreTheme = 'dark' | 'light';

const THEME_PALETTES: Record<
  ScoreTheme,
  {
    bg: string;
    note: string;
    label: string;
    title: string;
    rest: string;
    staffLine: string;
  }
> = {
  dark: {
    bg: '#111116',
    note: '#F3F4F6',
    label: '#E5E7EB',
    title: '#FFFFFF',
    rest: '#D1D5DB',
    staffLine: '#9CA3AF',
  },
  light: {
    bg: '#FAFAFA',
    note: '#111827',
    label: '#1F2937',
    title: '#111827',
    rest: '#374151',
    staffLine: '#6B7280',
  },
};

const labels = {
  en: {
    liveScoreTab: 'Live Score',
    openPdfBtn: 'Open PDF',
    lightLabel: 'Light',
    darkLabel: 'Dark',
    themeToggleTitle: 'Switch score appearance',
    zoomOutTitle: 'Zoom out score',
    zoomInTitle: 'Zoom in score',
    zoomResetTitle: 'Reset score zoom to 100%',
    loadingScore: 'Rendering interactive score...',
    mxlUnavailable: 'Interactive score unavailable for this piece.',
    dragLoopHint: 'Drag bars to loop',
    barSingle: 'Bar {a}',
    barRange: 'Bars {a}–{b}',
  },
  de: {
    liveScoreTab: 'Live Score',
    openPdfBtn: 'PDF öffnen',
    lightLabel: 'Hell',
    darkLabel: 'Dunkel',
    themeToggleTitle: 'Noten-Darstellung wechseln',
    zoomOutTitle: 'Noten verkleinern',
    zoomInTitle: 'Noten vergrößern',
    zoomResetTitle: 'Zoom auf 100 % zurücksetzen',
    loadingScore: 'Interaktive Noten werden geladen...',
    mxlUnavailable: 'Interaktive Noten sind für dieses Stück nicht verfügbar.',
    dragLoopHint: 'Takte ziehen = Loop',
    barSingle: 'Takt {a}',
    barRange: 'Takte {a}–{b}',
  },
  fr: {
    liveScoreTab: 'Live Score',
    openPdfBtn: 'Ouvrir PDF',
    lightLabel: 'Clair',
    darkLabel: 'Sombre',
    themeToggleTitle: 'Changer le thème de la partition',
    zoomOutTitle: 'Réduire la partition',
    zoomInTitle: 'Agrandir la partition',
    zoomResetTitle: 'Réinitialiser le zoom à 100 %',
    loadingScore: 'Chargement de la partition interactive...',
    mxlUnavailable: 'Partition interactive indisponible pour ce morceau.',
    dragLoopHint: 'Glisser mesures = boucle',
    barSingle: 'Mesure {a}',
    barRange: 'Mesures {a}–{b}',
  },
  es: {
    liveScoreTab: 'Live Score',
    openPdfBtn: 'Abrir PDF',
    lightLabel: 'Claro',
    darkLabel: 'Oscuro',
    themeToggleTitle: 'Cambiar tema de partitura',
    zoomOutTitle: 'Alejar partitura',
    zoomInTitle: 'Acercar partitura',
    zoomResetTitle: 'Restablecer zoom al 100 %',
    loadingScore: 'Renderizando partitura interactiva...',
    mxlUnavailable: 'Partitura interactiva no disponible para esta pieza.',
    dragLoopHint: 'Arrastra compases = bucle',
    barSingle: 'Compás {a}',
    barRange: 'Compases {a}–{b}',
  },
  it: {
    liveScoreTab: 'Live Score',
    openPdfBtn: 'Apri PDF',
    lightLabel: 'Chiaro',
    darkLabel: 'Scuro',
    themeToggleTitle: 'Cambia tema spartito',
    zoomOutTitle: 'Riduci spartito',
    zoomInTitle: 'Ingrandisci spartito',
    zoomResetTitle: 'Ripristina zoom al 100%',
    loadingScore: 'Caricamento spartito interattivo...',
    mxlUnavailable: 'Spartito interattivo non disponibile per questo brano.',
    dragLoopHint: 'Trascina battute = loop',
    barSingle: 'Battuta {a}',
    barRange: 'Battute {a}–{b}',
  },
};

// OSMD 0.80 is the calibrated baseline and presented visually as 100% (0.04 = 5% steps).
const DEFAULT_SCORE_ZOOM = 0.8;
const SCORE_ZOOM_STEP = 0.04;
const MIN_SCORE_ZOOM = 0.6;
const MAX_SCORE_ZOOM = 1.2;

function quantizeScoreZoom(raw: number): number {
  const clamped = Math.max(MIN_SCORE_ZOOM, Math.min(MAX_SCORE_ZOOM, raw));
  const stepped = Math.round(clamped / SCORE_ZOOM_STEP) * SCORE_ZOOM_STEP;
  return Number(stepped.toFixed(2));
}

function detectInitialScoreZoom(): number {
  if (typeof window === 'undefined') return DEFAULT_SCORE_ZOOM;
  try {
    const raw = localStorage.getItem('meloscribe_score_zoom');
    if (!raw) return DEFAULT_SCORE_ZOOM;
    const val = parseFloat(raw);
    if (Number.isFinite(val) && val >= MIN_SCORE_ZOOM && val <= MAX_SCORE_ZOOM) {
      return quantizeScoreZoom(val);
    }
  } catch {}
  return DEFAULT_SCORE_ZOOM;
}

function detectInitialScoreTheme(): ScoreTheme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem('meloscribe_score_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch {}
  return 'dark';
}

export function timeSecToBeat(tempoMap: TempoPoint[], audioSec: number): number {
  if (!tempoMap.length || audioSec <= 0) return 0;
  let lo = 0;
  let hi = tempoMap.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tempoMap[mid].time_sec <= audioSec) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const seg = tempoMap[lo];
  const dt = Math.max(0, audioSec - seg.time_sec);
  return seg.beat + dt * (seg.bpm / 60);
}

export function beatToTimeSec(tempoMap: TempoPoint[], targetBeat: number): number {
  if (!tempoMap.length || targetBeat <= 0) return 0;
  let lo = 0;
  let hi = tempoMap.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tempoMap[mid].beat <= targetBeat) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const seg = tempoMap[lo];
  const db = Math.max(0, targetBeat - seg.beat);
  return seg.time_sec + db * (60 / seg.bpm);
}

export function videoTimeToAudioSec(
  videoTimeSec: number,
  syncData: ScoreSyncData | null,
  activeSource: 'video' | 'video_slow',
  _normalDuration: number | null,
  _slowDuration: number | null
): number {
  const normalOffset = syncData?.recommended_video_offset_sec ?? 3.061;
  const slowOffset = syncData?.slow_video_offset_sec ?? normalOffset;
  const firstNoteSec = syncData?.first_note_sec ?? 0;

  if (activeSource === 'video_slow') {
    const slowMusicElapsed = Math.max(0, videoTimeSec - slowOffset);
    if (syncData?.slow_tempo_map?.length && syncData?.tempo_map?.length) {
      const slowFirstNote = syncData.slow_first_note_sec ?? 0;
      const beat = timeSecToBeat(syncData.slow_tempo_map, slowMusicElapsed + slowFirstNote);
      return beatToTimeSec(syncData.tempo_map, beat);
    }
    const fallbackRatio =
      typeof syncData?.slow_tempo_ratio === 'number' &&
      syncData.slow_tempo_ratio >= 0.25 &&
      syncData.slow_tempo_ratio <= 0.95
        ? syncData.slow_tempo_ratio
        : 0.5;
    return slowMusicElapsed * fallbackRatio + firstNoteSec;
  }
  const normMusicElapsed = Math.max(0, videoTimeSec - normalOffset);
  return normMusicElapsed + firstNoteSec;
}

export function audioSecToVideoTime(
  audioSec: number,
  syncData: ScoreSyncData | null,
  activeSource: 'video' | 'video_slow',
  _normalDuration: number | null,
  _slowDuration: number | null
): number {
  const normalOffset = syncData?.recommended_video_offset_sec ?? 3.061;
  const slowOffset = syncData?.slow_video_offset_sec ?? normalOffset;
  const firstNoteSec = syncData?.first_note_sec ?? 0;

  const normMusicElapsed = Math.max(0, audioSec - firstNoteSec);
  if (activeSource === 'video_slow') {
    if (syncData?.slow_tempo_map?.length && syncData?.tempo_map?.length) {
      const beat = timeSecToBeat(syncData.tempo_map, audioSec);
      const slowAudio = beatToTimeSec(syncData.slow_tempo_map, beat);
      const slowFirstNote = syncData.slow_first_note_sec ?? 0;
      return slowOffset + Math.max(0, slowAudio - slowFirstNote);
    }
    const fallbackRatio =
      typeof syncData?.slow_tempo_ratio === 'number' &&
      syncData.slow_tempo_ratio >= 0.25 &&
      syncData.slow_tempo_ratio <= 0.95
        ? syncData.slow_tempo_ratio
        : 0.5;
    return slowOffset + normMusicElapsed / fallbackRatio;
  }
  return normMusicElapsed + normalOffset;
}

function isPureBlackPaint(val: string | null): boolean {
  if (!val) return false;
  const norm = val.trim().toLowerCase().replace(/\s+/g, '');
  return norm === '#000' || norm === '#000000' || norm === 'black' || norm === 'rgb(0,0,0)';
}

function isActiveCyanPaint(val: string | null): boolean {
  if (!val) return false;
  const norm = val.trim().toLowerCase().replace(/\s+/g, '');
  return (
    norm === '#7ea6cc' ||
    norm === 'rgb(126,166,204)' ||
    norm === '#4e6e8e' ||
    norm === 'rgb(78,110,142)'
  );
}

function fixDarkModeSvgColors(mountEl: HTMLElement | null): void {
  if (!mountEl) return;
  const svgEls = mountEl.querySelectorAll('svg');
  svgEls.forEach((svg) => {
    const nodes = svg.querySelectorAll('text, tspan, path, line, rect, polygon');
    nodes.forEach((el) => {
      const tag = el.tagName.toLowerCase();
      const fillAttr = el.getAttribute('fill');
      const fillStyle = (el as HTMLElement).style?.fill || '';
      const strokeAttr = el.getAttribute('stroke');
      const strokeStyle = (el as HTMLElement).style?.stroke || '';

      if (
        isActiveCyanPaint(fillAttr) ||
        isActiveCyanPaint(fillStyle) ||
        isActiveCyanPaint(strokeAttr) ||
        isActiveCyanPaint(strokeStyle)
      ) {
        return;
      }

      if (tag === 'text' || tag === 'tspan') {
        if (!fillAttr && !fillStyle) {
          el.setAttribute('fill', '#E5E7EB');
        } else if (isPureBlackPaint(fillAttr)) {
          el.setAttribute('fill', '#E5E7EB');
        }
        if (isPureBlackPaint(fillStyle)) {
          (el as HTMLElement).style.fill = '#E5E7EB';
        }
      } else {
        if (isPureBlackPaint(fillAttr)) {
          el.setAttribute('fill', '#E5E7EB');
        }
        if (isPureBlackPaint(fillStyle)) {
          (el as HTMLElement).style.fill = '#E5E7EB';
        }
        if (isPureBlackPaint(strokeAttr)) {
          el.setAttribute('stroke', '#E5E7EB');
        }
        if (isPureBlackPaint(strokeStyle)) {
          (el as HTMLElement).style.stroke = '#E5E7EB';
        }
      }
    });
  });
}

function applyThemeToOsmd(osmd: OpenSheetMusicDisplay, theme: ScoreTheme, zoom: number): void {
  const palette = THEME_PALETTES[theme];
  osmd.Zoom = zoom;
  osmd.setOptions({
    pageBackgroundColor: palette.bg,
    defaultColorMusic: palette.note,
    defaultColorNotehead: palette.note,
    defaultColorStem: palette.note,
    defaultColorRest: palette.rest,
    defaultColorLabel: palette.label,
    defaultColorTitle: palette.title,
    defaultColorLyrics: palette.label,
    defaultColorChordSymbol: palette.label,
    drawPartNames: false,
    drawPartAbbreviations: false,
    drawMeasureNumbers: true,
    drawMeasureNumbersOnlyAtSystemStart: true,
    drawFingerings: true,
    drawSlurs: true,
    drawDynamics: true,
    drawWords: true,
    drawExpressions: true,
  } as Record<string, unknown>);
  try {
    osmd.EngravingRules.StaffLineColor = palette.staffLine;
    osmd.EngravingRules.LedgerLineColorDefault = palette.staffLine;
    osmd.EngravingRules.DefaultColorMusic = palette.note;
    osmd.EngravingRules.DefaultColorNotehead = palette.note;
    osmd.EngravingRules.DefaultColorStem = palette.note;
    osmd.EngravingRules.DefaultColorRest = palette.rest;
    osmd.EngravingRules.DefaultColorLabel = palette.label;
    osmd.EngravingRules.DefaultColorTitle = palette.title;
    osmd.EngravingRules.RenderPartNames = false;
    osmd.EngravingRules.RenderPartGroupNames = false;
    osmd.EngravingRules.RenderPartAbbreviations = false;
    osmd.EngravingRules.RenderMeasureNumbers = true;
    osmd.EngravingRules.RenderMeasureNumbersOnlyAtSystemStart = true;
    osmd.EngravingRules.RenderFingerings = true;
    osmd.EngravingRules.RenderSlurs = true;
    osmd.EngravingRules.RenderPedals = true;
    osmd.EngravingRules.RenderFirstTempoExpression = true;
    osmd.EngravingRules.RenderExpressionDashes = true;
    osmd.EngravingRules.PageLeftMargin = 1.5;
    osmd.EngravingRules.PageRightMargin = 1.5;
    osmd.EngravingRules.PageTopMargin = 1.5;
    osmd.EngravingRules.PageBottomMargin = 2.0;
    osmd.EngravingRules.SystemLeftMargin = 0;
    osmd.EngravingRules.SystemRightMargin = 0;
  } catch {}
}

export default function InteractiveScorePane({
  activeHash,
  apiBase,
  language,
  activeSource,
  videoRef,
  normalDuration,
  slowDuration,
  isPlaying,
  syncData,
  loopA,
  loopB,
  onSeekVideo,
  onSetLoopRange,
  isFullscreen = false,
  visible = true,
  streamReady = true,
}: InteractiveScorePaneProps) {
  const cleanLang = (language || '').toLowerCase().split('-')[0].split('_')[0];
  const activeLang = (['de', 'en', 'fr', 'es', 'it'].includes(cleanLang)
    ? cleanLang
    : 'en') as keyof typeof labels;
  const t = labels[activeLang];

  const [scoreTheme, setScoreTheme] = useState<ScoreTheme>(detectInitialScoreTheme);
  const [scoreZoom, setScoreZoom] = useState<number>(detectInitialScoreZoom);
  const [isThemeFading, setIsThemeFading] = useState<boolean>(false);
  const [mxlAvailable, setMxlAvailable] = useState<boolean>(true);
  const [loadingScore, setLoadingScore] = useState<boolean>(true);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [scoreRenderVersion, setScoreRenderVersion] = useState<number>(0);
  const [hasOpenedSheet, setHasOpenedSheet] = useState<boolean>(visible);
  const [dragMeasureRange, setDragMeasureRange] = useState<{ startIdx: number; endIdx: number } | null>(null);

  useEffect(() => {
    if (visible && !hasOpenedSheet) {
      setHasOpenedSheet(true);
    }
  }, [visible, hasOpenedSheet]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const osmdMountRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);
  const osmdRef = useRef<OpenSheetMusicDisplay | null>(null);
  const stepsRef = useRef<ScoreCursorStep[]>([]);
  const stepNotesRef = useRef<GraphicalNote[][]>([]);
  const hitBoxesRef = useRef<MeasureHitBox[]>([]);
  const hitBoxByMeasureIdxRef = useRef<Map<number, MeasureHitBox>>(new Map());
  const svgOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scoreDragRef = useRef<{
    source: 'mouse' | 'touch';
    id: number;
    startX: number;
    startY: number;
    startIdx: number;
    currentIdx: number;
    isDragging: boolean;
    longPressReady: boolean;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const dragClientPosRef = useRef<{ x: number; y: number } | null>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const dragCallbacksRef = useRef<{
    findMeasureBoxAtClientPoint: (x: number, y: number) => { box: MeasureHitBox; relX: number } | null;
    measureRangeToVideoTimes: (idxA: number, idxB: number) => { startSec: number; endSec: number } | null;
    onSetLoopRange?: (startSec: number, endSec: number) => void;
    syncPlayheadToVideoTime: (videoTimeSec: number, allowAutoScroll: boolean, colorNotes: boolean) => void;
    isPlaying: boolean;
  }>({
    findMeasureBoxAtClientPoint: () => null,
    measureRangeToVideoTimes: () => null,
    onSetLoopRange: undefined,
    syncPlayheadToVideoTime: () => {},
    isPlaying: false,
  });
  const cursorStepIdxRef = useRef<number>(-1);
  const lastCursorRowTopRef = useRef<number>(-9999);
  const lastRenderedWidthRef = useRef<number>(0);
  const activeNotesRef = useRef<GraphicalNote[]>([]);
  const scoreThemeRef = useRef<ScoreTheme>(scoreTheme);
  scoreThemeRef.current = scoreTheme;
  const scoreZoomRef = useRef<number>(scoreZoom);
  scoreZoomRef.current = scoreZoom;

  const pdfInlineUrl =
    import.meta.env.DEV && activeHash.startsWith('demo-')
      ? '/dev-demo/practice-demo.pdf'
      : `${apiBase}/api/order/stream?hash=${encodeURIComponent(activeHash)}&type=pdf`;

  const clearActiveNoteColors = useCallback(() => {
    const defaultNoteColor = THEME_PALETTES[scoreThemeRef.current].note;
    for (const gn of activeNotesRef.current) {
      try {
        gn.setColor(defaultNoteColor, {
          applyToNoteheads: true,
          applyToStem: true,
          applyToBeams: false,
        });
      } catch {}
    }
    activeNotesRef.current = [];
  }, []);

  const hideNativeCursorBox = (cursor: Cursor) => {
    if (cursor.cursorElement) {
      cursor.cursorElement.style.opacity = '0';
      cursor.cursorElement.style.width = '1px';
      cursor.cursorElement.style.pointerEvents = 'none';
    }
  };

  const extractScoreIndices = useCallback(
    (osmd: OpenSheetMusicDisplay) => {
      clearActiveNoteColors();
      const cursor: Cursor | undefined = osmd.cursor;
      const mountEl = osmdMountRef.current;
      const mountRect = mountEl?.getBoundingClientRect();
      const svgEl = mountEl?.querySelector('svg');
      const svgRect = svgEl?.getBoundingClientRect();
      svgOffsetRef.current =
        mountRect && svgRect
          ? { x: svgRect.left - mountRect.left, y: svgRect.top - mountRect.top }
          : { x: 0, y: 0 };

      const steps: ScoreCursorStep[] = [];
      const stepNotes: GraphicalNote[][] = [];
      const passesByMeasure = new Map<number, MeasureEnrolledPass[]>();
      if (cursor && mountEl && mountRect) {
        try {
          cursor.SkipInvisibleNotes = false;
          cursor.reset();
          cursor.show();
          hideNativeCursorBox(cursor);

          const guardLimit = 15000;
          let guard = 0;
          while (!cursor.iterator.EndReached && guard < guardLimit) {
            cursor.update();
            hideNativeCursorBox(cursor);
            const ce = cursor.cursorElement;
            let x = 0;
            let y = 0;
            let height = 60;
            if (ce) {
              const r = ce.getBoundingClientRect();
              x = r.left - mountRect.left;
              y = r.top - mountRect.top;
              height = Math.max(24, r.height || parseFloat(ce.style.height || '60') || 60);
            }
            const ts = cursor.iterator.CurrentEnrolledTimestamp;
            const wholeNotes = ts ? ts.RealValue : 0;
            const measureIndex = cursor.iterator.CurrentMeasureIndex ?? 0;
            const iterAny = cursor.iterator as unknown as {
              JumpOccurred?: boolean;
              backJumpOccurred?: boolean;
              forwardJumpOccurred?: boolean;
              CurrentRelativeInMeasureTimestamp?: { RealValue: number };
              CurrentMeasure?: { Duration?: { RealValue: number } };
            };
            const relWholeNotes = iterAny.CurrentRelativeInMeasureTimestamp?.RealValue ?? 0;
            const jumpOccurred = Boolean(
              iterAny.JumpOccurred || iterAny.backJumpOccurred || iterAny.forwardJumpOccurred
            );
            const passStartBeat = Math.max(0, (wholeNotes - relWholeNotes) * 4);
            const mDurBeats = (iterAny.CurrentMeasure?.Duration?.RealValue ?? 1) * 4;
            const existingPasses = passesByMeasure.get(measureIndex);
            if (!existingPasses) {
              passesByMeasure.set(measureIndex, [
                { startBeat: passStartBeat, endBeat: passStartBeat + mDurBeats },
              ]);
            } else if (!existingPasses.some((p) => Math.abs(p.startBeat - passStartBeat) < 0.02)) {
              existingPasses.push({ startBeat: passStartBeat, endBeat: passStartBeat + mDurBeats });
            }

            steps.push({
              wholeNotes,
              measureIndex,
              x,
              y,
              height,
              jumpOccurred,
            });
            try {
              stepNotes.push(cursor.GNotesUnderCursor?.() || []);
            } catch {
              stepNotes.push([]);
            }
            cursor.iterator.moveToNext();
            guard += 1;
          }
          cursor.reset();
          cursor.update();
          hideNativeCursorBox(cursor);
        } catch (err) {
          console.warn('[InteractiveScore] Failed indexing cursor steps:', err);
        }
      }

      stepsRef.current = steps;
      stepNotesRef.current = stepNotes;
      cursorStepIdxRef.current = -1;
      lastCursorRowTopRef.current = -9999;

      const boxes: MeasureHitBox[] = [];
      try {
        const unitToPx = 10 * (osmd.Zoom || 1);
        const gs = (osmd as unknown as {
          GraphicSheet?: {
            MeasureList?: Array<
              Array<{
                parentSourceMeasure?: {
                  AbsoluteTimestamp?: { RealValue: number };
                  Duration?: { RealValue: number };
                };
                PositionAndShape?: {
                  AbsolutePosition: { x: number; y: number };
                  Size: { width: number; height: number };
                };
              }>
            >;
          };
        }).GraphicSheet;

        const measureList = gs?.MeasureList || [];
        for (let mIdx = 0; mIdx < measureList.length; mIdx += 1) {
          const staves = measureList[mIdx];
          if (!staves || !staves.length) continue;
          const topStaff = staves[0];
          const bottomStaff = staves[staves.length - 1];
          const topPos = topStaff?.PositionAndShape?.AbsolutePosition;
          const topSize = topStaff?.PositionAndShape?.Size;
          const botPos = bottomStaff?.PositionAndShape?.AbsolutePosition;
          const botSize = bottomStaff?.PositionAndShape?.Size;
          if (!topPos || !topSize || !botPos || !botSize) continue;

          const yTop = topPos.y * unitToPx;
          const yBottom = (botPos.y + botSize.height) * unitToPx;
          const startBeat = (topStaff.parentSourceMeasure?.AbsoluteTimestamp?.RealValue ?? 0) * 4;
          const durationBeats = (topStaff.parentSourceMeasure?.Duration?.RealValue ?? 1) * 4;
          const rawPasses = passesByMeasure.get(mIdx);
          const enrolledPasses: MeasureEnrolledPass[] =
            rawPasses && rawPasses.length > 0
              ? [...rawPasses]
                  .sort((a, b) => a.startBeat - b.startBeat)
                  .map((p) => ({ startBeat: p.startBeat, endBeat: p.startBeat + durationBeats }))
              : [{ startBeat, endBeat: startBeat + durationBeats }];

          boxes.push({
            measureIndex: mIdx,
            x: topPos.x * unitToPx,
            y: yTop,
            width: Math.max(8, topSize.width * unitToPx),
            height: Math.max(24, yBottom - yTop),
            startBeat: enrolledPasses[0].startBeat,
            durationBeats,
            enrolledPasses,
          });
        }

        // Normalize measures per horizontal system row so loop/drag highlights stay completely flush top & bottom
        const rows: MeasureHitBox[][] = [];
        let curRow: MeasureHitBox[] = [];
        let curRowMinY = 0;
        let curRowMaxBottom = 0;
        let curRowLastX = -1;
        for (const box of boxes) {
          const boxBottom = box.y + box.height;
          const overlapsVertically =
            curRow.length > 0 &&
            Math.min(boxBottom, curRowMaxBottom) - Math.max(box.y, curRowMinY) > 12;
          const continuesRight = curRow.length > 0 && box.x >= curRowLastX - 10;
          if (overlapsVertically && continuesRight) {
            curRow.push(box);
            curRowMinY = Math.min(curRowMinY, box.y);
            curRowMaxBottom = Math.max(curRowMaxBottom, boxBottom);
            curRowLastX = Math.max(curRowLastX, box.x);
          } else {
            if (curRow.length) rows.push(curRow);
            curRow = [box];
            curRowMinY = box.y;
            curRowMaxBottom = boxBottom;
            curRowLastX = box.x;
          }
        }
        if (curRow.length) rows.push(curRow);

        for (const row of rows) {
          const rowTop = Math.min(...row.map((b) => b.y));
          const rowBottom = Math.max(...row.map((b) => b.y + b.height));
          const rowHeight = Math.max(24, rowBottom - rowTop);
          for (const b of row) {
            b.y = rowTop;
            b.height = rowHeight;
          }
        }
      } catch (err) {
        console.warn('[InteractiveScore] Failed indexing measure boxes:', err);
      }
      hitBoxesRef.current = boxes;
      const boxMap = new Map<number, MeasureHitBox>();
      for (const b of boxes) {
        boxMap.set(b.measureIndex, b);
      }
      hitBoxByMeasureIdxRef.current = boxMap;
      setScoreRenderVersion((v) => v + 1);

      lastRenderedWidthRef.current = scrollContainerRef.current?.clientWidth || 0;
      if (playheadRef.current && steps.length > 0) {
        const s0 = steps[0];
        playheadRef.current.style.transform = `translate3d(${s0.x}px, ${s0.y}px, 0)`;
        playheadRef.current.style.height = `${s0.height}px`;
        playheadRef.current.style.opacity = '1';
      } else if (playheadRef.current) {
        playheadRef.current.style.opacity = '0';
      }
    },
    [clearActiveNoteColors]
  );

  const finalizeScoreRender = useCallback(
    (osmd: OpenSheetMusicDisplay) => {
      if (scoreThemeRef.current === 'dark') {
        fixDarkModeSvgColors(osmdMountRef.current);
      }
      extractScoreIndices(osmd);
    },
    [extractScoreIndices]
  );

  // Load .mxl when song changes (deferred until sheet has been opened at least once)
  useEffect(() => {
    if (!hasOpenedSheet) return;
    let cancelled = false;
    const abortCtrl = new AbortController();
    setMxlAvailable(true);
    setFallbackNotice(null);
    setLoadingScore(true);
    stepsRef.current = [];
    stepNotesRef.current = [];
    hitBoxesRef.current = [];
    clearActiveNoteColors();

    if (osmdRef.current) {
      try {
        osmdRef.current.clear();
      } catch {}
    }

    const loadMxl = async () => {
      try {
        const isDevDemo = import.meta.env.DEV && activeHash.startsWith('demo-');
        const mxlRes = await fetch(
          isDevDemo
            ? '/dev-demo/practice-demo.mxl'
            : `${apiBase}/api/order/stream?hash=${encodeURIComponent(activeHash)}&type=mxl`,
          { signal: abortCtrl.signal }
        );
        if (cancelled) return;

        if (!mxlRes.ok) {
          setMxlAvailable(false);
          setFallbackNotice(t.mxlUnavailable);
          setLoadingScore(false);
          return;
        }

        let loadContent: string | Blob;
        const ctype = (mxlRes.headers.get('content-type') || '').toLowerCase();
        if (ctype.includes('application/json')) {
          const jsonBody = await mxlRes.json();
          if (!jsonBody?.url) throw new Error('Missing MXL stream URL');
          const r2Res = await fetch(jsonBody.url, { signal: abortCtrl.signal });
          if (!r2Res.ok) throw new Error('Failed fetching MXL from R2');
          loadContent = await r2Res.blob();
        } else {
          loadContent = await mxlRes.blob();
        }

        if (cancelled || !osmdMountRef.current) return;

        if (!osmdRef.current) {
          osmdMountRef.current.innerHTML = '';
          const instance = new OpenSheetMusicDisplay(osmdMountRef.current, {
            backend: 'svg',
            autoResize: false,
            coloringEnabled: true,
            drawTitle: false,
            drawSubtitle: false,
            drawComposer: false,
            drawLyricist: false,
            drawCredits: false,
            followCursor: false,
            drawPartNames: false,
            drawPartAbbreviations: false,
            drawMeasureNumbers: true,
            drawMeasureNumbersOnlyAtSystemStart: true,
            drawFingerings: true,
            drawSlurs: true,
            drawDynamics: true,
            drawWords: true,
            drawExpressions: true,
            cursorsOptions: [
              {
                type: 1,
                color: '#C4A46D',
                alpha: 0,
                follow: false,
              },
            ],
          } as Record<string, unknown>);
          instance.Zoom = scoreZoomRef.current;
          osmdRef.current = instance;
        }

        const osmd = osmdRef.current;
        applyThemeToOsmd(osmd, scoreThemeRef.current, scoreZoomRef.current);
        osmd.OnRender = undefined as unknown as () => void;

        await osmd.load(loadContent);
        if (cancelled) return;
        applyThemeToOsmd(osmd, scoreThemeRef.current, scoreZoomRef.current);
        osmd.render();
        finalizeScoreRender(osmd);

        if (!cancelled) {
          setLoadingScore(false);
        }
      } catch (err: unknown) {
        if (cancelled || (err instanceof Error && err.name === 'AbortError')) return;
        console.warn('[InteractiveScore] Load error:', err);
        setMxlAvailable(false);
        setFallbackNotice(t.mxlUnavailable);
        setLoadingScore(false);
      }
    };

    loadMxl();

    return () => {
      cancelled = true;
      abortCtrl.abort();
    };
  }, [activeHash, apiBase, hasOpenedSheet, finalizeScoreRender, clearActiveNoteColors, t.mxlUnavailable]);

  // Debounced resize handler so CSS transitions glide cleanly
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    let lastWidth = container.clientWidth;
    let timerId: number | null = null;

    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width || 0;
      if (w < 140 || Math.abs(w - lastWidth) < 28) return;
      if (timerId) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        lastWidth = w;
        const osmd = osmdRef.current;
        if (osmd && mxlAvailable) {
          try {
            clearActiveNoteColors();
            applyThemeToOsmd(osmd, scoreThemeRef.current, scoreZoomRef.current);
            osmd.render();
            finalizeScoreRender(osmd);
          } catch {}
        }
      }, 520);
    });

    ro.observe(container);
    return () => {
      if (timerId) window.clearTimeout(timerId);
      ro.disconnect();
    };
  }, [mxlAvailable, clearActiveNoteColors, finalizeScoreRender]);

  const handleToggleTheme = () => {
    const next: ScoreTheme = scoreTheme === 'dark' ? 'light' : 'dark';
    setIsThemeFading(true);
    setScoreTheme(next);
    try {
      localStorage.setItem('meloscribe_score_theme', next);
    } catch {}

    window.setTimeout(() => {
      const osmd = osmdRef.current;
      if (osmd) {
        clearActiveNoteColors();
        applyThemeToOsmd(osmd, next, scoreZoomRef.current);
        try {
          osmd.render();
          finalizeScoreRender(osmd);
        } catch {}
      }
      window.requestAnimationFrame(() => {
        setIsThemeFading(false);
      });
    }, 120);
  };

  const handleChangeZoom = (nextZoomRaw: number) => {
    const nextZoom = quantizeScoreZoom(nextZoomRaw);
    if (Math.abs(nextZoom - scoreZoom) < 0.001) return;
    setScoreZoom(nextZoom);
    scoreZoomRef.current = nextZoom;
    try {
      localStorage.setItem('meloscribe_score_zoom', String(nextZoom));
    } catch {}

    const osmd = osmdRef.current;
    if (osmd && mxlAvailable) {
      clearActiveNoteColors();
      applyThemeToOsmd(osmd, scoreThemeRef.current, nextZoom);
      try {
        osmd.render();
        finalizeScoreRender(osmd);
      } catch {}
    }
  };

  useEffect(() => {
    return () => {
      clearActiveNoteColors();
      if (osmdRef.current) {
        try {
          osmdRef.current.clear();
        } catch {}
        osmdRef.current = null;
      }
    };
  }, [clearActiveNoteColors]);

  // Compute persistent subtle Cyan overlay rectangles for active A-B loop measures
  const loopHighlightBoxes = useMemo(() => {
    void scoreRenderVersion;
    if (loopA === null || loopB === null || loopB <= loopA + 0.1 || !hitBoxesRef.current.length) {
      return [];
    }
    const tempoMap = syncData?.tempo_map?.length
      ? syncData.tempo_map
      : [{ tick: 0, beat: 0, time_sec: 0, bpm: 120 }];

    const aAudio = videoTimeToAudioSec(loopA, syncData, activeSource, normalDuration, slowDuration);
    const bAudio = videoTimeToAudioSec(loopB, syncData, activeSource, normalDuration, slowDuration);
    const aBeat = timeSecToBeat(tempoMap, aAudio);
    const bBeat = timeSecToBeat(tempoMap, bAudio);

    const { x: offX, y: offY } = svgOffsetRef.current;
    const matched = hitBoxesRef.current
      .filter((box) =>
        box.enrolledPasses.some(
          (p) => p.startBeat < bBeat - 0.05 && p.endBeat > aBeat + 0.05
        )
      )
      .sort((a, b) => a.measureIndex - b.measureIndex);

    return matched.map((box, idx) => {
      const prev = idx > 0 ? matched[idx - 1] : null;
      const next = idx < matched.length - 1 ? matched[idx + 1] : null;
      const sameRowPrev = Boolean(prev && Math.abs(prev.y - box.y) < 4);
      const sameRowNext = Boolean(next && Math.abs(next.y - box.y) < 4);
      const snappedWidth =
        sameRowNext && next && Math.abs(box.x + box.width - next.x) <= 4
          ? next.x - box.x
          : box.width;
      return {
        key: box.measureIndex,
        left: offX + box.x,
        top: offY + box.y - 4,
        width: snappedWidth,
        height: box.height + 8,
        isFirst: !sameRowPrev,
        isLast: !sameRowNext,
      };
    });
  }, [loopA, loopB, syncData, activeSource, normalDuration, slowDuration, scoreRenderVersion]);

  const dragPreviewBoxes = useMemo(() => {
    void scoreRenderVersion;
    if (!dragMeasureRange || !hitBoxesRef.current.length) return [];
    const minIdx = Math.min(dragMeasureRange.startIdx, dragMeasureRange.endIdx);
    const maxIdx = Math.max(dragMeasureRange.startIdx, dragMeasureRange.endIdx);
    const { x: offX, y: offY } = svgOffsetRef.current;
    return hitBoxesRef.current
      .filter((box) => box.measureIndex >= minIdx && box.measureIndex <= maxIdx)
      .map((box) => ({
        key: box.measureIndex,
        left: offX + box.x,
        top: offY + box.y - 4,
        width: box.width,
        height: box.height + 8,
      }));
  }, [dragMeasureRange, scoreRenderVersion]);

  const syncPlayheadToVideoTime = useCallback(
    (videoTimeSec: number, allowAutoScroll: boolean, colorNotes: boolean) => {
      const osmd = osmdRef.current;
      const steps = stepsRef.current;
      const playhead = playheadRef.current;
      if (!osmd || !steps.length || !playhead) return;

      const audioSec = videoTimeToAudioSec(
        videoTimeSec,
        syncData,
        activeSource,
        normalDuration,
        slowDuration
      );

      const tempoMap = syncData?.tempo_map?.length
        ? syncData.tempo_map
        : [{ tick: 0, beat: 0, time_sec: 0, bpm: 120 }];
      const currentBeat = timeSecToBeat(tempoMap, audioSec);
      const targetWholeNotes = currentBeat / 4;

      let lo = 0;
      let hi = steps.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (steps[mid].wholeNotes <= targetWholeNotes + 0.0001) {
          lo = mid;
        } else {
          hi = mid - 1;
        }
      }

      const curStep = steps[lo];
      let nextDiffIdx = lo + 1;
      while (nextDiffIdx < steps.length && steps[nextDiffIdx].wholeNotes <= curStep.wholeNotes + 0.0001) {
        nextDiffIdx += 1;
      }
      const nextStep = nextDiffIdx < steps.length ? steps[nextDiffIdx] : null;
      const nextIsJump =
        Boolean(nextStep) &&
        (nextStep!.jumpOccurred ||
          nextStep!.measureIndex < curStep.measureIndex ||
          nextStep!.measureIndex > curStep.measureIndex + 1);
      const sameSystem =
        Boolean(nextStep) &&
        !nextIsJump &&
        Math.abs((nextStep as ScoreCursorStep).y - curStep.y) < 16 &&
        (nextStep as ScoreCursorStep).x >= curStep.x - 4;

      let smoothX = curStep.x;
      if (nextStep && sameSystem && nextStep.wholeNotes > curStep.wholeNotes) {
        const frac = Math.max(
          0,
          Math.min(1, (targetWholeNotes - curStep.wholeNotes) / (nextStep.wholeNotes - curStep.wholeNotes))
        );
        smoothX = curStep.x + frac * (nextStep.x - curStep.x);
      } else {
        const mBox = hitBoxByMeasureIdxRef.current.get(curStep.measureIndex) || hitBoxesRef.current[curStep.measureIndex];
        const curBeat = curStep.wholeNotes * 4;
        const curPass = mBox?.enrolledPasses.find(
          (p) => curBeat >= p.startBeat - 0.05 && curBeat <= p.endBeat + 0.05
        );
        const mEndWholeNotes = curPass
          ? curPass.endBeat / 4
          : mBox && mBox.durationBeats > 0
            ? (mBox.startBeat + mBox.durationBeats) / 4
            : curStep.wholeNotes + 0.25;
        const measureRightX = mBox
          ? Math.max(curStep.x + 10, svgOffsetRef.current.x + mBox.x + mBox.width - 2)
          : curStep.x + 18;
        const spanEndWholeNotes =
          nextStep && nextStep.wholeNotes > curStep.wholeNotes && !nextIsJump
            ? Math.min(nextStep.wholeNotes, mEndWholeNotes)
            : Math.max(curStep.wholeNotes + 0.25, mEndWholeNotes);
        if (measureRightX > curStep.x && spanEndWholeNotes > curStep.wholeNotes) {
          const frac = Math.max(
            0,
            Math.min(1, (targetWholeNotes - curStep.wholeNotes) / (spanEndWholeNotes - curStep.wholeNotes))
          );
          smoothX = curStep.x + frac * (measureRightX - curStep.x);
        }
      }

      playhead.style.transform = `translate3d(${smoothX}px, ${curStep.y}px, 0)`;
      playhead.style.height = `${curStep.height}px`;
      playhead.style.opacity = '1';

      if (lo !== cursorStepIdxRef.current) {
        cursorStepIdxRef.current = lo;

        if (colorNotes) {
          clearActiveNoteColors();
          try {
            const gNotes = stepNotesRef.current[lo] || [];
            for (const gn of gNotes) {
              gn.setColor(scoreThemeRef.current === 'dark' ? '#7EA6CC' : '#4E6E8E', {
                applyToNoteheads: true,
                applyToStem: true,
                applyToBeams: false,
              });
            }
            activeNotesRef.current = gNotes;
          } catch {}
        }

        if (allowAutoScroll && Math.abs(curStep.y - lastCursorRowTopRef.current) > 18) {
          lastCursorRowTopRef.current = curStep.y;
          const container = scrollContainerRef.current;
          if (container && container.scrollHeight > container.clientHeight + 4) {
            const maxScroll = container.scrollHeight - container.clientHeight;
            const targetTop = Math.max(0, Math.min(maxScroll, curStep.y - 22));
            if (Math.abs(container.scrollTop - targetTop) > 8) {
              container.scrollTo({
                top: targetTop,
                behavior: 'smooth',
              });
            }
          }
        }
      }
    },
    [syncData, activeSource, slowDuration, normalDuration, clearActiveNoteColors]
  );

  // Immediately re-layout if container width changed while sheet was hidden, then sync playhead
  useEffect(() => {
    if (!visible || !mxlAvailable || loadingScore) return;
    const container = scrollContainerRef.current;
    const osmd = osmdRef.current;
    if (container && osmd && container.clientWidth >= 140) {
      if (Math.abs(container.clientWidth - lastRenderedWidthRef.current) >= 24) {
        try {
          clearActiveNoteColors();
          applyThemeToOsmd(osmd, scoreThemeRef.current, scoreZoomRef.current);
          osmd.render();
          finalizeScoreRender(osmd);
        } catch {}
      }
    }
    const vid = videoRef.current;
    if (vid) {
      syncPlayheadToVideoTime(vid.currentTime, false, isPlaying);
    }
  }, [visible, mxlAvailable, loadingScore, clearActiveNoteColors, finalizeScoreRender, syncPlayheadToVideoTime, videoRef, isPlaying]);

  useEffect(() => {
    if (!mxlAvailable || !visible) return;
    let rafId = 0;

    if (!isPlaying) {
      clearActiveNoteColors();
      const vid = videoRef.current;
      if (vid) {
        syncPlayheadToVideoTime(vid.currentTime, false, false);
      }
      return;
    }

    const tick = () => {
      const vid = videoRef.current;
      if (vid) {
        // Align visual score cursor with the physical piano attack transient (~28ms)
        const compensatedTime = Math.max(0, vid.currentTime - 0.028 * (vid.playbackRate || 1));
        syncPlayheadToVideoTime(compensatedTime, true, true);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mxlAvailable, visible, isPlaying, syncPlayheadToVideoTime, clearActiveNoteColors, videoRef]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !mxlAvailable || !streamReady) return;
    const onSeeked = () => syncPlayheadToVideoTime(vid.currentTime, true, isPlaying);
    vid.addEventListener('seeked', onSeeked);
    return () => vid.removeEventListener('seeked', onSeeked);
  }, [videoRef, mxlAvailable, streamReady, activeSource, isPlaying, syncPlayheadToVideoTime]);

  const stopEdgeAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) {
      window.cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const clearDragSelectionState = useCallback(() => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    stopEdgeAutoScroll();
    dragClientPosRef.current = null;
    scoreDragRef.current = null;
    setDragMeasureRange(null);
  }, [stopEdgeAutoScroll]);

  useEffect(() => {
    clearDragSelectionState();
  }, [activeHash, clearDragSelectionState]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
      }
    };
  }, []);

  const startEdgeAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) return;
    let lastTs = performance.now();
    const EDGE_ZONE = 68;

    const step = (now: number) => {
      const drag = scoreDragRef.current;
      const pos = dragClientPosRef.current;
      const container = scrollContainerRef.current;
      if (!drag || !drag.isDragging || !pos || !container) {
        autoScrollRafRef.current = null;
        return;
      }

      const dt = Math.min(48, Math.max(8, now - lastTs));
      lastTs = now;
      const rect = container.getBoundingClientRect();
      let scrolled = false;

      if (pos.y > rect.bottom - EDGE_ZONE) {
        const intensity = Math.min(1.8, (pos.y - (rect.bottom - EDGE_ZONE)) / EDGE_ZONE);
        const delta = (3.5 + intensity * 7.5) * (dt / 16.67);
        const before = container.scrollTop;
        container.scrollTop += delta;
        scrolled = container.scrollTop !== before;
      } else if (pos.y < rect.top + EDGE_ZONE) {
        const intensity = Math.min(1.8, (rect.top + EDGE_ZONE - pos.y) / EDGE_ZONE);
        const delta = (3.5 + intensity * 7.5) * (dt / 16.67);
        const before = container.scrollTop;
        container.scrollTop -= delta;
        scrolled = container.scrollTop !== before;
      }

      if (scrolled) {
        const probeX = Math.max(rect.left + 8, Math.min(rect.right - 8, pos.x));
        const probeY = Math.max(rect.top + 8, Math.min(rect.bottom - 8, pos.y));
        const hit = dragCallbacksRef.current.findMeasureBoxAtClientPoint(probeX, probeY);
        if (hit && hit.box.measureIndex !== drag.currentIdx) {
          drag.currentIdx = hit.box.measureIndex;
          setDragMeasureRange({ startIdx: drag.startIdx, endIdx: drag.currentIdx });
        }
      }

      autoScrollRafRef.current = window.requestAnimationFrame(step);
    };

    autoScrollRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const findMeasureBoxAtClientPoint = useCallback(
    (clientX: number, clientY: number): { box: MeasureHitBox; relX: number } | null => {
      if (!mxlAvailable || !hitBoxesRef.current.length || !osmdMountRef.current) return null;
      const svg = osmdMountRef.current.querySelector('svg');
      if (!svg) return null;

      const svgRect = svg.getBoundingClientRect();
      const clickX = clientX - svgRect.left;
      const clickY = clientY - svgRect.top;
      if (clickX < 0 || clickY < 0) return null;

      let matched = hitBoxesRef.current.find(
        (b) => clickX >= b.x && clickX <= b.x + b.width && clickY >= b.y - 14 && clickY <= b.y + b.height + 14
      );

      if (!matched) {
        let bestDist = Infinity;
        for (const b of hitBoxesRef.current) {
          const cx = b.x + b.width / 2;
          const cy = b.y + b.height / 2;
          const dy = Math.abs(clickY - cy);
          const dx = Math.abs(clickX - cx);
          const dist = dy * 4 + dx;
          if (dist < bestDist) {
            bestDist = dist;
            matched = b;
          }
        }
      }

      if (!matched) return null;
      return {
        box: matched,
        relX: Math.max(0, Math.min(1, (clickX - matched.x) / matched.width)),
      };
    },
    [mxlAvailable]
  );

  const getCurrentAudioBeat = useCallback(
    (tempoMap: TempoPoint[]): number | null => {
      const vid = videoRef.current;
      if (!vid || !Number.isFinite(vid.currentTime)) return null;
      const audioSec = videoTimeToAudioSec(
        vid.currentTime,
        syncData,
        activeSource,
        normalDuration,
        slowDuration
      );
      return timeSecToBeat(tempoMap, audioSec);
    },
    [videoRef, syncData, activeSource, normalDuration, slowDuration]
  );

  const pickEnrolledPassForMeasure = useCallback(
    (box: MeasureHitBox, curBeat: number | null): MeasureEnrolledPass => {
      const passes = box.enrolledPasses;
      if (!passes.length) {
        return { startBeat: box.startBeat, endBeat: box.startBeat + box.durationBeats };
      }
      if (passes.length === 1 || curBeat === null) {
        return passes[0];
      }
      const firstStart = passes[0].startBeat;
      const lastEnd = passes[passes.length - 1].endBeat;
      if (curBeat >= firstStart - 1 && curBeat <= lastEnd + 1) {
        let bestPass = passes[0];
        let bestDist = Infinity;
        for (const p of passes) {
          const dist = Math.abs(0.5 * (p.startBeat + p.endBeat) - curBeat);
          if (dist < bestDist) {
            bestDist = dist;
            bestPass = p;
          }
        }
        return bestPass;
      }
      return passes[0];
    },
    []
  );

  const measureRangeToVideoTimes = useCallback(
    (idxA: number, idxB: number): { startSec: number; endSec: number } | null => {
      const minIdx = Math.min(idxA, idxB);
      const maxIdx = Math.max(idxA, idxB);
      const startBox =
        hitBoxByMeasureIdxRef.current.get(minIdx) ||
        hitBoxesRef.current.find((b) => b.measureIndex === minIdx);
      const endBox =
        hitBoxByMeasureIdxRef.current.get(maxIdx) ||
        hitBoxesRef.current.find((b) => b.measureIndex === maxIdx);
      if (!startBox || !endBox) return null;

      const tempoMap = syncData?.tempo_map?.length
        ? syncData.tempo_map
        : [{ tick: 0, beat: 0, time_sec: 0, bpm: 120 }];

      const curBeat = getCurrentAudioBeat(tempoMap);
      const pairs: Array<{ sp: MeasureEnrolledPass; ep: MeasureEnrolledPass; span: number }> = [];
      for (const sp of startBox.enrolledPasses) {
        for (const ep of endBox.enrolledPasses) {
          if (ep.endBeat > sp.startBeat + 0.05) {
            pairs.push({ sp, ep, span: ep.endBeat - sp.startBeat });
          }
        }
      }

      let bestStart = startBox.enrolledPasses[0];
      let bestEnd = endBox.enrolledPasses[endBox.enrolledPasses.length - 1];
      if (pairs.length > 0) {
        let minSpan = Infinity;
        for (const pair of pairs) {
          if (pair.span < minSpan) minSpan = pair.span;
        }
        const candidates = pairs.filter((pair) => pair.span <= minSpan + 0.5);
        const firstPassStart = candidates[0].sp.startBeat;
        const lastPassEnd = candidates[candidates.length - 1].ep.endBeat;
        if (curBeat !== null && curBeat >= firstPassStart - 1 && curBeat <= lastPassEnd + 1) {
          let chosen = candidates[0];
          let bestDist = Infinity;
          for (const pair of candidates) {
            const dist = Math.abs(0.5 * (pair.sp.startBeat + pair.ep.endBeat) - curBeat);
            if (dist < bestDist) {
              bestDist = dist;
              chosen = pair;
            }
          }
          bestStart = chosen.sp;
          bestEnd = chosen.ep;
        } else {
          bestStart = candidates[0].sp;
          bestEnd = candidates[0].ep;
        }
      }

      const startAudioSec = beatToTimeSec(tempoMap, bestStart.startBeat);
      const endAudioSec = beatToTimeSec(tempoMap, bestEnd.endBeat);

      const startSec = audioSecToVideoTime(
        startAudioSec,
        syncData,
        activeSource,
        normalDuration,
        slowDuration
      );
      const endSec = audioSecToVideoTime(
        endAudioSec,
        syncData,
        activeSource,
        normalDuration,
        slowDuration
      );
      return { startSec, endSec };
    },
    [syncData, activeSource, normalDuration, slowDuration, getCurrentAudioBeat]
  );

  dragCallbacksRef.current = {
    findMeasureBoxAtClientPoint,
    measureRangeToVideoTimes,
    onSetLoopRange,
    syncPlayheadToVideoTime,
    isPlaying,
  };

  // Native non-passive touch listeners so mobile long-press drag locks out native scrolling mid-gesture without pointercancel
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !mxlAvailable) return;

    const findTouchById = (list: TouchList, id: number): Touch | null => {
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].identifier === id) return list[i];
      }
      return null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || !dragCallbacksRef.current.onSetLoopRange) {
        if (scoreDragRef.current?.source === 'touch') {
          clearDragSelectionState();
        }
        return;
      }
      const touch = e.touches[0];
      const hit = dragCallbacksRef.current.findMeasureBoxAtClientPoint(touch.clientX, touch.clientY);
      if (!hit) return;

      clearDragSelectionState();
      const startIdx = hit.box.measureIndex;
      const touchId = touch.identifier;
      const clientX = touch.clientX;
      const clientY = touch.clientY;

      scoreDragRef.current = {
        source: 'touch',
        id: touchId,
        startX: clientX,
        startY: clientY,
        startIdx,
        currentIdx: startIdx,
        isDragging: false,
        longPressReady: false,
      };

      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        const cur = scoreDragRef.current;
        if (!cur || cur.source !== 'touch' || cur.id !== touchId) return;
        cur.longPressReady = true;
        cur.isDragging = true;
        dragClientPosRef.current = { x: clientX, y: clientY };
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(18);
          }
        } catch {}
        setDragMeasureRange({ startIdx, endIdx: startIdx });
        startEdgeAutoScroll();
      }, 300);
    };

    const onTouchMove = (e: TouchEvent) => {
      const drag = scoreDragRef.current;
      if (!drag || drag.source !== 'touch') return;
      if (e.touches.length !== 1) return;
      const touch = findTouchById(e.touches, drag.id);
      if (!touch) return;

      const dist = Math.hypot(touch.clientX - drag.startX, touch.clientY - drag.startY);
      if (!drag.longPressReady) {
        // Moved before 300ms hold -> abort selection immediately so native touch scrolling runs smoothly
        if (dist > 8) {
          clearDragSelectionState();
        }
        return;
      }

      if (e.cancelable) {
        e.preventDefault();
      }

      dragClientPosRef.current = { x: touch.clientX, y: touch.clientY };
      const rect = container.getBoundingClientRect();
      const probeX = Math.max(rect.left + 8, Math.min(rect.right - 8, touch.clientX));
      const probeY = Math.max(rect.top + 8, Math.min(rect.bottom - 8, touch.clientY));
      const hit = dragCallbacksRef.current.findMeasureBoxAtClientPoint(probeX, probeY);
      if (hit && hit.box.measureIndex !== drag.currentIdx) {
        drag.currentIdx = hit.box.measureIndex;
        setDragMeasureRange({ startIdx: drag.startIdx, endIdx: drag.currentIdx });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const drag = scoreDragRef.current;
      if (!drag || drag.source !== 'touch') return;
      const finished = findTouchById(e.changedTouches, drag.id);
      if (!finished) return;

      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      stopEdgeAutoScroll();
      dragClientPosRef.current = null;

      const wasDragging = drag.isDragging;
      const minIdx = Math.min(drag.startIdx, drag.currentIdx);
      const maxIdx = Math.max(drag.startIdx, drag.currentIdx);
      scoreDragRef.current = null;
      setDragMeasureRange(null);

      if (wasDragging && dragCallbacksRef.current.onSetLoopRange) {
        const rangeTimes = dragCallbacksRef.current.measureRangeToVideoTimes(minIdx, maxIdx);
        if (rangeTimes && rangeTimes.endSec > rangeTimes.startSec + 0.2) {
          dragCallbacksRef.current.onSetLoopRange(rangeTimes.startSec, rangeTimes.endSec);
          dragCallbacksRef.current.syncPlayheadToVideoTime(
            rangeTimes.startSec,
            true,
            dragCallbacksRef.current.isPlaying
          );
        }
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 350);
      }
    };

    const onTouchCancel = () => {
      if (scoreDragRef.current?.source === 'touch') {
        clearDragSelectionState();
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [mxlAvailable, clearDragSelectionState, startEdgeAutoScroll, stopEdgeAutoScroll]);

  const handleScorePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!onSetLoopRange || !mxlAvailable || !hitBoxesRef.current.length) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const hit = findMeasureBoxAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;

    clearDragSelectionState();
    scoreDragRef.current = {
      source: 'mouse',
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startIdx: hit.box.measureIndex,
      currentIdx: hit.box.measureIndex,
      isDragging: false,
      longPressReady: true,
    };
  };

  const handleScorePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const drag = scoreDragRef.current;
    if (!drag || drag.source !== 'mouse' || drag.id !== e.pointerId) return;

    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const container = scrollContainerRef.current;
    const rect = container?.getBoundingClientRect();
    const probeX = rect ? Math.max(rect.left + 8, Math.min(rect.right - 8, e.clientX)) : e.clientX;
    const probeY = rect ? Math.max(rect.top + 8, Math.min(rect.bottom - 8, e.clientY)) : e.clientY;
    const hit = findMeasureBoxAtClientPoint(probeX, probeY);
    if (!hit) return;

    if (!drag.isDragging) {
      if (dist <= 10 && hit.box.measureIndex === drag.startIdx) return;
      drag.isDragging = true;
      dragClientPosRef.current = { x: e.clientX, y: e.clientY };
      startEdgeAutoScroll();
      try {
        container?.setPointerCapture(drag.id);
      } catch {}
    } else {
      dragClientPosRef.current = { x: e.clientX, y: e.clientY };
    }

    if (drag.currentIdx !== hit.box.measureIndex) {
      drag.currentIdx = hit.box.measureIndex;
    }
    setDragMeasureRange({ startIdx: drag.startIdx, endIdx: drag.currentIdx });
  };

  const handleScorePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const drag = scoreDragRef.current;
    if (!drag || drag.source !== 'mouse' || drag.id !== e.pointerId) return;

    stopEdgeAutoScroll();
    dragClientPosRef.current = null;

    try {
      if (scrollContainerRef.current?.hasPointerCapture(drag.id)) {
        scrollContainerRef.current.releasePointerCapture(drag.id);
      }
    } catch {}

    const wasDragging = drag.isDragging;
    const minIdx = Math.min(drag.startIdx, drag.currentIdx);
    const maxIdx = Math.max(drag.startIdx, drag.currentIdx);
    scoreDragRef.current = null;
    setDragMeasureRange(null);

    if (wasDragging && onSetLoopRange) {
      const rangeTimes = measureRangeToVideoTimes(minIdx, maxIdx);
      if (rangeTimes && rangeTimes.endSec > rangeTimes.startSec + 0.2) {
        onSetLoopRange(rangeTimes.startSec, rangeTimes.endSec);
        syncPlayheadToVideoTime(rangeTimes.startSec, true, isPlaying);
      }
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);
    }
  };

  const handleScoreClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    const hit = findMeasureBoxAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;

    if (e.shiftKey && onSetLoopRange) {
      const rangeTimes = measureRangeToVideoTimes(hit.box.measureIndex, hit.box.measureIndex);
      if (rangeTimes && rangeTimes.endSec > rangeTimes.startSec + 0.2) {
        onSetLoopRange(rangeTimes.startSec, rangeTimes.endSec);
        syncPlayheadToVideoTime(rangeTimes.startSec, true, isPlaying);
        return;
      }
    }

    const tempoMap = syncData?.tempo_map?.length
      ? syncData.tempo_map
      : [{ tick: 0, beat: 0, time_sec: 0, bpm: 120 }];
    const curBeat = getCurrentAudioBeat(tempoMap);
    const chosenPass = pickEnrolledPassForMeasure(hit.box, curBeat);
    const clickedBeat = chosenPass.startBeat + hit.relX * hit.box.durationBeats;
    const audioSec = beatToTimeSec(tempoMap, clickedBeat);
    const targetVideoSec = audioSecToVideoTime(
      audioSec,
      syncData,
      activeSource,
      normalDuration,
      slowDuration
    );

    onSeekVideo(targetVideoSec);
    syncPlayheadToVideoTime(targetVideoSec, true, isPlaying);
  };

  const palette = THEME_PALETTES[scoreTheme];

  const dragSelectionLabel = useMemo(() => {
    if (!dragMeasureRange) return '';
    const minBar = Math.min(dragMeasureRange.startIdx, dragMeasureRange.endIdx) + 1;
    const maxBar = Math.max(dragMeasureRange.startIdx, dragMeasureRange.endIdx) + 1;
    if (minBar === maxBar) {
      return t.barSingle.replace('{a}', String(minBar));
    }
    return t.barRange.replace('{a}', String(minBar)).replace('{b}', String(maxBar));
  }, [dragMeasureRange, t.barSingle, t.barRange]);

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0b0b10]">
      {/* Sheet Header: Live Score + Dark/Light Theme Toggle + Subtle Open PDF link */}
      <div className="px-3.5 py-2 border-b border-white/10 bg-[#14141a]/90 flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7EA6CC] min-w-0">
          <Music className="w-3.5 h-3.5 shrink-0" />
          <span>{t.liveScoreTab}</span>
          {mxlAvailable && onSetLoopRange && (
            <span className="hidden xl:inline text-[10px] font-normal text-gray-500 ml-1 truncate">
              · {t.dragLoopHint}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          {mxlAvailable && (
            <div className="inline-flex items-center gap-0.5 text-[11px] font-medium text-gray-300 mr-0.5 select-none">
              <button
                type="button"
                onClick={() => handleChangeZoom(scoreZoom - SCORE_ZOOM_STEP)}
                disabled={scoreZoom <= MIN_SCORE_ZOOM + 0.001}
                title={t.zoomOutTitle}
                aria-label={t.zoomOutTitle}
                className="p-1 rounded text-gray-400 hover:text-[#7EA6CC] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleChangeZoom(DEFAULT_SCORE_ZOOM)}
                title={t.zoomResetTitle}
                aria-label={t.zoomResetTitle}
                className={`px-1 py-0.5 rounded tabular-nums transition-colors cursor-pointer ${
                  Math.abs(scoreZoom - DEFAULT_SCORE_ZOOM) > 0.01
                    ? 'text-[#7EA6CC] hover:text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {Math.round((scoreZoom / DEFAULT_SCORE_ZOOM) * 100)}%
              </button>
              <button
                type="button"
                onClick={() => handleChangeZoom(scoreZoom + SCORE_ZOOM_STEP)}
                disabled={scoreZoom >= MAX_SCORE_ZOOM - 0.001}
                title={t.zoomInTitle}
                aria-label={t.zoomInTitle}
                className="p-1 rounded text-gray-400 hover:text-[#7EA6CC] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}

          {mxlAvailable && (
            <button
              type="button"
              onClick={handleToggleTheme}
              title={t.themeToggleTitle}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.04] hover:border-[#7EA6CC]/50 text-[11px] font-medium text-gray-200 transition-colors cursor-pointer"
            >
              {scoreTheme === 'dark' ? (
                <>
                  <Sun className="w-3 h-3 text-[#C4A46D]" />
                  <span>{t.lightLabel}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3 h-3 text-[#92B0CE]" />
                  <span>{t.darkLabel}</span>
                </>
              )}
            </button>
          )}

          {mxlAvailable && (
            <a
              href={pdfInlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.04] hover:border-white/20 hover:text-ivory text-[11px] font-medium text-neutral-300 transition-colors"
            >
              <span>{t.openPdfBtn}</span>
              <ExternalLink className="w-3 h-3 opacity-75" />
            </a>
          )}
        </div>
      </div>

      {/* Interactive Score Container */}
      {mxlAvailable ? (
        <div
          ref={scrollContainerRef}
          onClick={handleScoreClick}
          onPointerDown={handleScorePointerDown}
          onPointerMove={handleScorePointerMove}
          onPointerUp={handleScorePointerUp}
          onPointerCancel={(e) => {
            if (e.pointerType !== 'touch') clearDragSelectionState();
          }}
          onContextMenu={(e) => {
            if (onSetLoopRange) e.preventDefault();
          }}
          style={{
            backgroundColor: palette.bg,
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            userSelect: 'none',
          }}
          className={`relative ${
            isFullscreen ? 'flex-1 min-h-[200px] h-full' : 'h-[380px] lg:h-full lg:flex-1 lg:min-h-0'
          } overflow-y-auto overflow-x-hidden overscroll-y-contain px-2 py-2 cursor-pointer transition-colors duration-300 ease-out [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
            dragMeasureRange ? 'touch-none select-none' : ''
          }`}
        >
          {loadingScore && (
            <div
              style={{ backgroundColor: palette.bg }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 opacity-95 transition-opacity duration-200"
            >
              <Loader2 className="w-6 h-6 text-[#7EA6CC] animate-spin" />
              <span className="text-xs text-gray-400">{t.loadingScore}</span>
            </div>
          )}

          <div
            className={`relative w-full min-h-[320px] transition-opacity duration-200 ease-out ${
              isThemeFading ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ contain: 'layout style' }}
          >
            {/* Persistent Subtle Cyan Active A-B Loop Measure Highlight (above OSMD SVG canvas, below playhead) */}
            {dragPreviewBoxes.length === 0 &&
              loopHighlightBoxes.map((box) => {
                const topBottomBorder =
                  scoreTheme === 'dark'
                    ? '1px solid rgba(126, 166, 204, 0.35)'
                    : '1px solid rgba(78, 110, 142, 0.35)';
                const endEdgeColor = scoreTheme === 'dark' ? '#7EA6CC' : '#4E6E8E';
                return (
                  <div
                    key={`active-loop-${box.key}`}
                    data-active-loop-highlight="true"
                    className="pointer-events-none absolute z-10 transition-opacity duration-200"
                    style={{
                      left: `${box.left}px`,
                      top: `${box.top}px`,
                      width: `${box.width}px`,
                      height: `${box.height}px`,
                      backgroundColor:
                        scoreTheme === 'dark'
                          ? 'rgba(126, 166, 204, 0.18)'
                          : 'rgba(78, 110, 142, 0.16)',
                      borderTop: topBottomBorder,
                      borderBottom: topBottomBorder,
                      borderLeft: box.isFirst ? `2.5px solid ${endEdgeColor}` : 'none',
                      borderRight: box.isLast ? `2.5px solid ${endEdgeColor}` : 'none',
                      borderTopLeftRadius: box.isFirst ? '4px' : '0px',
                      borderBottomLeftRadius: box.isFirst ? '4px' : '0px',
                      borderTopRightRadius: box.isLast ? '4px' : '0px',
                      borderBottomRightRadius: box.isLast ? '4px' : '0px',
                    }}
                  />
                );
              })}

            {/* Interactive Drag-Select Measure Loop Preview */}
            {dragPreviewBoxes.map((box, idx) => (
              <div
                key={`drag-${box.key}`}
                className="pointer-events-none absolute rounded-[3px] z-[15]"
                style={{
                  left: `${box.left}px`,
                  top: `${box.top}px`,
                  width: `${box.width}px`,
                  height: `${box.height}px`,
                  backgroundColor: 'rgba(78, 110, 142, 0.18)',
                  border: '1.5px solid rgba(126, 166, 204, 0.70)',
                }}
              >
                {idx === 0 && dragSelectionLabel && (
                  <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#4E6E8E] text-black text-[10px] font-bold whitespace-nowrap shadow">
                    {dragSelectionLabel}
                  </span>
                )}
              </div>
            ))}

            <div
              ref={playheadRef}
              id="interactive-score-playhead"
              className={`pointer-events-none absolute top-0 left-0 w-[2px] rounded-full z-20 will-change-transform opacity-0 ${
                scoreTheme === 'dark' ? 'bg-[#C4A46D]' : 'bg-[#B08B4A]'
              }`}
              style={{
                boxShadow:
                  scoreTheme === 'dark'
                    ? '0 0 6px rgba(196, 164, 109, 0.55)'
                    : '0 0 4px rgba(176, 139, 74, 0.35)',
              }}
            />
            <div
              ref={osmdMountRef}
              id="interactive-score-canvas"
              className="w-full min-h-[320px] select-none"
              style={{ contain: 'layout style paint' }}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#0b0b10]">
          <AlertCircle className="w-6 h-6 text-[#C4A46D]" />
          <p className="text-xs text-gray-300 max-w-xs">{fallbackNotice || t.mxlUnavailable}</p>
          <a
            href={pdfInlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/12 bg-white/[0.05] text-ivory text-xs font-medium hover:bg-white/[0.09] hover:border-white/22 transition-colors"
          >
            <span>{t.openPdfBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
