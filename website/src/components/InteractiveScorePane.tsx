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
}

interface MeasureHitBox {
  measureIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  startBeat: number;
  durationBeats: number;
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
  isFullscreen?: boolean;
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
    loadingScore: 'Interaktive Partitur wird geladen...',
    mxlUnavailable: 'Interaktive Partitur für dieses Stück nicht verfügbar.',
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
  return norm === '#00f5ff' || norm === 'rgb(0,245,255)';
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
  isFullscreen = false,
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

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const osmdMountRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef<HTMLDivElement | null>(null);
  const osmdRef = useRef<OpenSheetMusicDisplay | null>(null);
  const stepsRef = useRef<ScoreCursorStep[]>([]);
  const hitBoxesRef = useRef<MeasureHitBox[]>([]);
  const hitBoxByMeasureIdxRef = useRef<Map<number, MeasureHitBox>>(new Map());
  const svgOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cursorStepIdxRef = useRef<number>(-1);
  const lastCursorRowTopRef = useRef<number>(-9999);
  const activeNotesRef = useRef<GraphicalNote[]>([]);
  const scoreThemeRef = useRef<ScoreTheme>(scoreTheme);
  scoreThemeRef.current = scoreTheme;
  const scoreZoomRef = useRef<number>(scoreZoom);
  scoreZoomRef.current = scoreZoom;

  const pdfInlineUrl = `${apiBase}/api/order/stream?hash=${encodeURIComponent(activeHash)}&type=pdf`;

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
            steps.push({
              wholeNotes: ts ? ts.RealValue : 0,
              measureIndex: cursor.iterator.CurrentMeasureIndex ?? 0,
              x,
              y,
              height,
            });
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

          boxes.push({
            measureIndex: mIdx,
            x: topPos.x * unitToPx,
            y: yTop,
            width: Math.max(8, topSize.width * unitToPx),
            height: Math.max(24, yBottom - yTop),
            startBeat,
            durationBeats,
          });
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

  // Load .mxl when song changes
  useEffect(() => {
    let cancelled = false;
    const abortCtrl = new AbortController();
    setMxlAvailable(true);
    setFallbackNotice(null);
    setLoadingScore(true);
    stepsRef.current = [];
    hitBoxesRef.current = [];
    clearActiveNoteColors();

    if (osmdRef.current) {
      try {
        osmdRef.current.clear();
      } catch {}
    }

    const loadMxl = async () => {
      try {
        const mxlRes = await fetch(
          `${apiBase}/api/order/stream?hash=${encodeURIComponent(activeHash)}&type=mxl`,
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
                color: '#00f5ff',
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

        osmd.OnRender = () => {
          if (!cancelled && osmdRef.current === osmd) {
            if (scoreThemeRef.current === 'dark') {
              fixDarkModeSvgColors(osmdMountRef.current);
            }
            extractScoreIndices(osmd);
          }
        };

        await osmd.load(loadContent);
        if (cancelled) return;
        applyThemeToOsmd(osmd, scoreThemeRef.current, scoreZoomRef.current);
        osmd.render();
        if (scoreThemeRef.current === 'dark') {
          fixDarkModeSvgColors(osmdMountRef.current);
        }
        extractScoreIndices(osmd);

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
  }, [activeHash, apiBase, extractScoreIndices, clearActiveNoteColors, t.mxlUnavailable]);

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
            if (scoreThemeRef.current === 'dark') {
              fixDarkModeSvgColors(osmdMountRef.current);
            }
            extractScoreIndices(osmd);
          } catch {}
        }
      }, 520);
    });

    ro.observe(container);
    return () => {
      if (timerId) window.clearTimeout(timerId);
      ro.disconnect();
    };
  }, [mxlAvailable, clearActiveNoteColors, extractScoreIndices]);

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
          if (next === 'dark') {
            fixDarkModeSvgColors(osmdMountRef.current);
          }
          extractScoreIndices(osmd);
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
        if (scoreThemeRef.current === 'dark') {
          fixDarkModeSvgColors(osmdMountRef.current);
        }
        extractScoreIndices(osmd);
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

  // Compute subtle Cyan loop measure overlay rectangles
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
    return hitBoxesRef.current
      .filter((box) => box.startBeat < bBeat - 0.05 && box.startBeat + box.durationBeats > aBeat + 0.05)
      .map((box) => ({
        key: box.measureIndex,
        left: offX + box.x,
        top: offY + box.y - 4,
        width: box.width,
        height: box.height + 8,
      }));
  }, [loopA, loopB, syncData, activeSource, normalDuration, slowDuration, scoreRenderVersion]);

  const moveOsmdCursorToIndex = useCallback(
    (osmd: OpenSheetMusicDisplay, targetIdx: number) => {
      const cursor = osmd.cursor;
      if (!cursor) return;
      const curIdx = cursorStepIdxRef.current;
      if (targetIdx === curIdx) return;

      try {
        if (curIdx >= 0 && targetIdx === curIdx + 1) {
          cursor.iterator.moveToNext();
        } else if (curIdx >= 0 && targetIdx > curIdx && targetIdx - curIdx <= 14) {
          for (let i = curIdx; i < targetIdx; i += 1) {
            cursor.iterator.moveToNext();
          }
        } else if (curIdx >= 0 && targetIdx < curIdx && curIdx - targetIdx <= 14) {
          for (let i = curIdx; i > targetIdx; i -= 1) {
            cursor.iterator.moveToPrevious();
          }
        } else {
          cursor.reset();
          for (let i = 0; i < targetIdx; i += 1) {
            cursor.iterator.moveToNext();
          }
        }
        cursorStepIdxRef.current = targetIdx;
      } catch {}
    },
    []
  );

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
      const sameSystem =
        Boolean(nextStep) &&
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
        const mEndWholeNotes = mBox && mBox.durationBeats > 0 ? (mBox.startBeat + mBox.durationBeats) / 4 : curStep.wholeNotes + 0.25;
        const measureRightX = mBox
          ? Math.max(curStep.x + 10, svgOffsetRef.current.x + mBox.x + mBox.width - 2)
          : curStep.x + 18;
        const spanEndWholeNotes =
          nextStep && nextStep.wholeNotes > curStep.wholeNotes
            ? nextStep.wholeNotes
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
        moveOsmdCursorToIndex(osmd, lo);

        if (colorNotes) {
          clearActiveNoteColors();
          try {
            const gNotes = osmd.cursor?.GNotesUnderCursor?.() || [];
            for (const gn of gNotes) {
              gn.setColor('#00f5ff', {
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
    [syncData, activeSource, slowDuration, normalDuration, moveOsmdCursorToIndex, clearActiveNoteColors]
  );

  useEffect(() => {
    if (!mxlAvailable) return;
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
  }, [mxlAvailable, isPlaying, syncPlayheadToVideoTime, clearActiveNoteColors, videoRef]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !mxlAvailable) return;
    const onSeeked = () => syncPlayheadToVideoTime(vid.currentTime, true, isPlaying);
    vid.addEventListener('seeked', onSeeked);
    return () => vid.removeEventListener('seeked', onSeeked);
  }, [videoRef, mxlAvailable, isPlaying, syncPlayheadToVideoTime]);

  const handleScoreClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mxlAvailable || !hitBoxesRef.current.length || !osmdMountRef.current) return;
    const svg = osmdMountRef.current.querySelector('svg');
    if (!svg) return;

    const svgRect = svg.getBoundingClientRect();
    const clickX = e.clientX - svgRect.left;
    const clickY = e.clientY - svgRect.top;
    if (clickX < 0 || clickY < 0) return;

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

    if (!matched) return;
    const fracX = Math.max(0, Math.min(1, (clickX - matched.x) / matched.width));
    const clickedBeat = matched.startBeat + fracX * matched.durationBeats;

    const tempoMap = syncData?.tempo_map?.length
      ? syncData.tempo_map
      : [{ tick: 0, beat: 0, time_sec: 0, bpm: 120 }];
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

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0b0b10]">
      {/* Sheet Header: Live Score + Dark/Light Theme Toggle + Subtle Open PDF link */}
      <div className="px-3.5 py-2 border-b border-white/10 bg-[#14141a]/90 flex items-center justify-between gap-2 shrink-0">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00f5ff]">
          <Music className="w-3.5 h-3.5" />
          <span>{t.liveScoreTab}</span>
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
                className="p-1 rounded text-gray-400 hover:text-[#00f5ff] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                    ? 'text-[#00f5ff] hover:text-white'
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
                className="p-1 rounded text-gray-400 hover:text-[#00f5ff] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.04] hover:border-[#00f5ff]/50 text-[11px] font-medium text-gray-200 transition-colors cursor-pointer"
            >
              {scoreTheme === 'dark' ? (
                <>
                  <Sun className="w-3 h-3 text-amber-300" />
                  <span>{t.lightLabel}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3 h-3 text-sky-300" />
                  <span>{t.darkLabel}</span>
                </>
              )}
            </button>
          )}

          <a
            href={pdfInlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.04] hover:border-[#00f5ff]/50 hover:text-[#00f5ff] text-[11px] font-medium text-gray-300 transition-colors"
          >
            <span>{t.openPdfBtn}</span>
            <ExternalLink className="w-3 h-3 opacity-75" />
          </a>
        </div>
      </div>

      {/* Interactive Score Container */}
      {mxlAvailable ? (
        <div
          ref={scrollContainerRef}
          onClick={handleScoreClick}
          style={{ backgroundColor: palette.bg }}
          className={`relative ${
            isFullscreen ? 'flex-1 min-h-[200px] h-full' : 'h-[380px] lg:h-full lg:flex-1 lg:min-h-0'
          } overflow-y-auto overflow-x-hidden overscroll-y-contain px-2 py-2 cursor-pointer transition-colors duration-300 ease-out [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]`}
        >
          {loadingScore && (
            <div
              style={{ backgroundColor: palette.bg }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 opacity-95 transition-opacity duration-200"
            >
              <Loader2 className="w-6 h-6 text-[#00f5ff] animate-spin" />
              <span className="text-xs text-gray-400">{t.loadingScore}</span>
            </div>
          )}

          <div
            className={`relative w-full min-h-[320px] transition-opacity duration-200 ease-out ${
              isThemeFading ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ contain: 'layout style', willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
          >
            {/* Subtle Cyan Active A-B Loop Measure Highlight */}
            {loopHighlightBoxes.map((box) => (
              <div
                key={box.key}
                className="pointer-events-none absolute rounded-[3px] transition-opacity duration-200"
                style={{
                  left: `${box.left}px`,
                  top: `${box.top}px`,
                  width: `${box.width}px`,
                  height: `${box.height}px`,
                  backgroundColor: 'rgba(0, 245, 255, 0.06)',
                  border: '1px solid rgba(0, 245, 255, 0.16)',
                }}
              />
            ))}

            <div
              ref={playheadRef}
              id="interactive-score-playhead"
              className="pointer-events-none absolute top-0 left-0 w-[2px] bg-[#00f5ff] rounded-full z-20 will-change-transform opacity-0"
              style={{ boxShadow: '0 0 8px rgba(0, 245, 255, 0.7)' }}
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
          <AlertCircle className="w-6 h-6 text-amber-400" />
          <p className="text-xs text-gray-300 max-w-xs">{fallbackNotice || t.mxlUnavailable}</p>
          <a
            href={pdfInlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#00f5ff]/50 bg-[#00f5ff]/10 text-[#00f5ff] text-xs font-semibold hover:bg-[#00f5ff]/20 transition-colors"
          >
            <span>{t.openPdfBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
