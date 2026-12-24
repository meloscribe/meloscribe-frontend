import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MeloLogo } from './MeloLogo';
import {
  playSoundLogoAudio,
  preloadSalamanderSamples,
  releaseAllSalamanderNotes,
  releaseSalamanderNote,
  startSalamanderNote,
} from '../lib/salamanderPiano';

interface HeroShowcaseProps {
  facts: string[];
  onSoundLogoTrigger?: () => void;
}

interface PianoKeySpec {
  id: string;
  note: string;
  midi: number;
  freq: number;
  isBlack: boolean;
  /** Left position in white-key widths relative to C3 (0..21) */
  xUnit: number;
  /** Center position in white-key widths relative to C3 */
  centerUnit: number;
}

const WHITE_NOTES: ReadonlyArray<{ name: string; semi: number }> = [
  { name: 'C', semi: 0 },
  { name: 'D', semi: 2 },
  { name: 'E', semi: 4 },
  { name: 'F', semi: 5 },
  { name: 'G', semi: 7 },
  { name: 'A', semi: 9 },
  { name: 'B', semi: 11 },
];

const BLACK_OFFSETS: ReadonlyArray<{ name: string; idPart: string; semi: number; offset: number }> = [
  { name: 'C#', idPart: 'Cs', semi: 1, offset: 0.68 },
  { name: 'D#', idPart: 'Ds', semi: 3, offset: 1.72 },
  { name: 'F#', idPart: 'Fs', semi: 6, offset: 3.66 },
  { name: 'G#', idPart: 'Gs', semi: 8, offset: 4.7 },
  { name: 'A#', idPart: 'As', semi: 10, offset: 5.74 },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Build complete 3 octaves (C3..B5: 21 white keys + 15 black keys)
const WHITE_KEYS_3: PianoKeySpec[] = [];
const BLACK_KEYS_3: PianoKeySpec[] = [];

for (let octIdx = 0; octIdx < 3; octIdx++) {
  const octave = 3 + octIdx;
  const baseUnit = octIdx * 7;
  WHITE_NOTES.forEach((n, i) => {
    const midi = (octave + 1) * 12 + n.semi;
    WHITE_KEYS_3.push({
      id: `${n.name}${octave}`,
      note: n.name,
      midi,
      freq: midiToFreq(midi),
      isBlack: false,
      xUnit: baseUnit + i,
      centerUnit: baseUnit + i + 0.5,
    });
  });
  BLACK_OFFSETS.forEach((b) => {
    const midi = (octave + 1) * 12 + b.semi;
    BLACK_KEYS_3.push({
      id: `${b.idPart}${octave}`,
      note: b.name,
      midi,
      freq: midiToFreq(midi),
      isBlack: true,
      xUnit: baseUnit + b.offset,
      centerUnit: baseUnit + b.offset + 0.31,
    });
  });
}

const ALL_KEYS_3: PianoKeySpec[] = [...WHITE_KEYS_3, ...BLACK_KEYS_3];
const KEY_BY_ID = new Map<string, PianoKeySpec>(ALL_KEYS_3.map((k) => [k.id, k]));

interface AmbientBar {
  keyUnit: number;
  width: number;
  height: number;
  hand: 'lh' | 'rh';
  isBlack: boolean;
  dur: number;
  delay: number;
}

// Calm ambient falling brushed-metal bars across 3 octaves (C3..B5), zero overlapping neighbors
const AMBIENT_BARS_3: ReadonlyArray<AmbientBar> = [
  { keyUnit: 0.1, width: 0.8, height: 28, hand: 'lh', isBlack: false, dur: 8.6, delay: -0.6 },
  { keyUnit: 2.1, width: 0.8, height: 24, hand: 'lh', isBlack: false, dur: 8.6, delay: -4.2 },
  { keyUnit: 3.68, width: 0.58, height: 20, hand: 'lh', isBlack: true, dur: 8.6, delay: -2.1 },
  { keyUnit: 4.1, width: 0.8, height: 30, hand: 'lh', isBlack: false, dur: 8.6, delay: -6.4 },
  { keyUnit: 6.1, width: 0.8, height: 22, hand: 'lh', isBlack: false, dur: 8.6, delay: -1.4 },
  { keyUnit: 7.1, width: 0.8, height: 32, hand: 'lh', isBlack: false, dur: 8.6, delay: -3.5 },
  { keyUnit: 8.72, width: 0.58, height: 19, hand: 'lh', isBlack: true, dur: 8.6, delay: -0.7 },
  { keyUnit: 9.1, width: 0.8, height: 26, hand: 'lh', isBlack: false, dur: 8.6, delay: -5.0 },
  { keyUnit: 11.1, width: 0.8, height: 30, hand: 'rh', isBlack: false, dur: 8.6, delay: -0.9 },
  { keyUnit: 12.74, width: 0.58, height: 20, hand: 'rh', isBlack: true, dur: 8.6, delay: -4.8 },
  { keyUnit: 13.1, width: 0.8, height: 24, hand: 'rh', isBlack: false, dur: 8.6, delay: -2.4 },
  { keyUnit: 14.1, width: 0.8, height: 34, hand: 'rh', isBlack: false, dur: 8.6, delay: -6.0 },
  { keyUnit: 16.1, width: 0.8, height: 25, hand: 'rh', isBlack: false, dur: 8.6, delay: -3.9 },
  { keyUnit: 17.68, width: 0.58, height: 19, hand: 'rh', isBlack: true, dur: 8.6, delay: -3.1 },
  { keyUnit: 18.1, width: 0.8, height: 28, hand: 'rh', isBlack: false, dur: 8.6, delay: -7.4 },
  { keyUnit: 20.1, width: 0.8, height: 22, hand: 'rh', isBlack: false, dur: 8.6, delay: -5.3 },
];

// Live rising brushed-metal bar emitted behind the walnut rail while a user holds a key
interface RisingBar {
  id: number;
  keyId: string;
  xUnit: number;
  width: number;
  hand: 'lh' | 'rh';
  isBlack: boolean;
  startTime: number;
  endTime: number | null;
}

const RISING_SPEED_PX_PER_SEC = 128;
const MAX_RISING_BARS = 40;

// Official meloscribe sound logo Easter egg trigger: exact MIDI B4 -> D5 -> D5 (German H4 -> D5 -> D5)
const EASTER_PATTERN_MIDI: ReadonlyArray<number> = [71, 74, 74];
const EASTER_MAX_GAP_MS = 1600;
const EASTER_MIN_TOTAL_MS = 180;
const EASTER_MAX_TOTAL_MS = 3500;

interface EasterRibbon {
  id: number;
  centerUnit: number;
  durMs: number;
}

export default function HeroShowcase({
  facts,
  onSoundLogoTrigger,
}: HeroShowcaseProps) {
  // Responsive key range: 3 octaves (C3..B5) on tablet/desktop, 2 octaves (C4..B5) on mobile
  const [isWide, setIsWide] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsWide(e.matches);
    setIsWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const whiteCount = isWide ? 21 : 14;
  const unitOffset = isWide ? 0 : 7; // Skip C3..B3 on mobile so C4 sits at x=0
  const splitUnit = isWide ? 11 : 14; // 3 oct: C3..F4 LH, G4..B5 RH | 2 oct: C4..B4 LH, C5..B5 RH

  const visibleWhiteKeys = useMemo(
    () => (isWide ? WHITE_KEYS_3 : WHITE_KEYS_3.slice(7)),
    [isWide]
  );
  const visibleBlackKeys = useMemo(
    () => (isWide ? BLACK_KEYS_3 : BLACK_KEYS_3.slice(5)),
    [isWide]
  );
  const visibleAllKeys = useMemo(
    () => [...visibleWhiteKeys, ...visibleBlackKeys],
    [visibleBlackKeys, visibleWhiteKeys]
  );

  const visibleAmbientBars = useMemo(() => {
    if (isWide) return AMBIENT_BARS_3;
    return AMBIENT_BARS_3.filter((b) => b.keyUnit >= 7).map((b) => ({
      ...b,
      keyUnit: b.keyUnit - 7,
      hand: (b.keyUnit < 14 ? 'lh' : 'rh') as 'lh' | 'rh',
    }));
  }, [isWide]);

  const [userPressedKeys, setUserPressedKeys] = useState<Set<string>>(() => new Set());
  const [isUserPlaying, setIsUserPlaying] = useState(false);
  const [risingBars, setRisingBars] = useState<RisingBar[]>([]);
  const [, setBarTick] = useState(0);

  const [easterPressedKeys, setEasterPressedKeys] = useState<Set<string>>(() => new Set());
  const [easterActive, setEasterActive] = useState(false);
  const [easterRunId, setEasterRunId] = useState(0);
  const [easterRibbons, setEasterRibbons] = useState<EasterRibbon[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const stageHeightRef = useRef<number>(230);
  const activePointersRef = useRef<Map<number, string>>(new Map());
  const keyPressCountsRef = useRef<Map<string, number>>(new Map());
  const keyboardPressedRef = useRef<Set<string>>(new Set());
  const recentUserNotesRef = useRef<Array<{ midi: number; time: number }>>([]);
  const tapFlashTimersRef = useRef<Map<string, number>>(new Map());
  const idleTimerRef = useRef<number | null>(null);

  const risingBarsRef = useRef<RisingBar[]>([]);
  const barIdCounterRef = useRef(0);
  const activeBarByVoiceRef = useRef<Map<string, number>>(new Map());
  const barRafRef = useRef<number | null>(null);

  const easterTimersRef = useRef<number[]>([]);
  const easterActiveRef = useRef(false);
  const ribbonCounterRef = useRef(0);
  const onSoundLogoTriggerRef = useRef(onSoundLogoTrigger);

  useEffect(() => {
    onSoundLogoTriggerRef.current = onSoundLogoTrigger;
  }, [onSoundLogoTrigger]);

  const ensureBarLoop = useCallback(() => {
    if (barRafRef.current !== null) return;
    const step = () => {
      const now = performance.now();
      const stageH = stageHeightRef.current || 230;
      const alive = risingBarsRef.current.filter((bar) => {
        if (bar.endTime === null) return true;
        const bottomPx = ((now - bar.endTime) / 1000) * RISING_SPEED_PX_PER_SEC;
        return bottomPx < stageH + 40;
      });
      risingBarsRef.current = alive;
      setRisingBars(alive);
      setBarTick((n) => (n + 1) & 1023);

      if (alive.length > 0) {
        barRafRef.current = requestAnimationFrame(step);
      } else {
        barRafRef.current = null;
      }
    };
    barRafRef.current = requestAnimationFrame(step);
  }, []);

  const markUserActivity = useCallback(() => {
    setIsUserPlaying(true);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setIsUserPlaying(false);
      idleTimerRef.current = null;
    }, 2800);
  }, []);

  const clearEasterTimers = useCallback(() => {
    easterTimersRef.current.forEach((id) => window.clearTimeout(id));
    easterTimersRef.current = [];
  }, []);

  const syncVisualUserKey = useCallback((keyId: string) => {
    const count = keyPressCountsRef.current.get(keyId) || 0;
    if (count > 0) {
      const pendingFlash = tapFlashTimersRef.current.get(keyId);
      if (pendingFlash) {
        window.clearTimeout(pendingFlash);
        tapFlashTimersRef.current.delete(keyId);
      }
      setUserPressedKeys((prev) => {
        if (prev.has(keyId)) return prev;
        const next = new Set(prev);
        next.add(keyId);
        return next;
      });
    } else {
      const existing = tapFlashTimersRef.current.get(keyId);
      if (existing) window.clearTimeout(existing);
      const tid = window.setTimeout(() => {
        tapFlashTimersRef.current.delete(keyId);
        if ((keyPressCountsRef.current.get(keyId) || 0) === 0) {
          setUserPressedKeys((prev) => {
            if (!prev.has(keyId)) return prev;
            const next = new Set(prev);
            next.delete(keyId);
            return next;
          });
        }
      }, 85);
      tapFlashTimersRef.current.set(keyId, tid);
    }
  }, []);

  const spawnRibbons = useCallback((keyIds: ReadonlyArray<string>, durMs: number) => {
    const batch: EasterRibbon[] = [];
    for (const id of keyIds) {
      const spec = KEY_BY_ID.get(id);
      if (spec) {
        batch.push({ id: ++ribbonCounterRef.current, centerUnit: spec.centerUnit, durMs });
      }
    }
    if (batch.length === 0) return;
    setEasterRibbons((prev) => [...prev, ...batch]);
    const tid = window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setEasterRibbons((prev) => prev.filter((r) => !ids.has(r.id)));
    }, durMs + 60);
    easterTimersRef.current.push(tid);
  }, []);

  const triggerEasterEgg = useCallback(() => {
    if (easterActiveRef.current) return;
    easterActiveRef.current = true;
    clearEasterTimers();
    recentUserNotesRef.current = [];

    setEasterActive(true);
    setEasterRunId((prev) => prev + 1);
    onSoundLogoTriggerRef.current?.();

    const schedule = (ms: number, fn: () => void) => {
      const tid = window.setTimeout(fn, ms);
      easterTimersRef.current.push(tid);
    };

    const audioOffset = 150;

    schedule(audioOffset, () => {
      playSoundLogoAudio().catch(() => { });
    });

    // Chord 1: Full 3-octave Cmaj7 voicing from meloscribe.mid
    schedule(audioOffset, () => {
      const chord = ['C3', 'G3', 'C4', 'E4', 'G4', 'B4'];
      setEasterPressedKeys(new Set(chord));
      spawnRibbons(chord, 1150);
    });
    schedule(audioOffset + 780, () => {
      setEasterPressedKeys(new Set());
    });

    // Chord 2: Full 3-octave Ebmaj7 voicing from meloscribe.mid
    schedule(audioOffset + 850, () => {
      const chord = ['Ds3', 'As3', 'Ds4', 'G4', 'As4', 'D5'];
      setEasterPressedKeys(new Set(chord));
      spawnRibbons(chord, 1200);
    });
    schedule(audioOffset + 1720, () => {
      setEasterPressedKeys(new Set());
    });

    // Chord 3: Full rolled Gadd9 arpeggio from meloscribe.mid
    const roll: ReadonlyArray<{ keyId: string; dt: number }> = [
      { keyId: 'G3', dt: 0 },
      { keyId: 'D4', dt: 35 },
      { keyId: 'A4', dt: 65 },
      { keyId: 'B4', dt: 95 },
      { keyId: 'D5', dt: 125 },
    ];
    roll.forEach(({ keyId, dt }) => {
      schedule(audioOffset + 1800 + dt, () => {
        setEasterPressedKeys((prev) => {
          const next = new Set(prev);
          next.add(keyId);
          return next;
        });
        spawnRibbons([keyId], 1900);
      });
    });

    // Release final Gadd9 chord cleanly and fade resonance out calmly (no left-to-right key sweep)
    schedule(audioOffset + 3800, () => {
      setEasterPressedKeys(new Set());
    });

    // Complete sequence cleanly at 5.45s (matches faded 5.28s sound logo)
    schedule(5450, () => {
      setEasterPressedKeys(new Set());
      setEasterRibbons([]);
      setEasterActive(false);
      easterActiveRef.current = false;
    });
  }, [clearEasterTimers, spawnRibbons]);

  const registerUserNoteForEasterEgg = useCallback(
    (key: PianoKeySpec) => {
      const now = performance.now();
      const prev = recentUserNotesRef.current;
      // Reset sequence on long pause so stray earlier notes never carry over
      if (prev.length > 0 && now - prev[prev.length - 1].time > EASTER_MAX_GAP_MS) {
        recentUserNotesRef.current = [{ midi: key.midi, time: now }];
        return;
      }

      const next = [...prev, { midi: key.midi, time: now }].slice(-8);
      recentUserNotesRef.current = next;

      if (easterActiveRef.current || next.length < 3) return;
      const tail = next.slice(-3);
      if (!tail.every((entry, idx) => entry.midi === EASTER_PATTERN_MIDI[idx])) return;

      // Reject repeated leading B4 spam (e.g. H H H D D)
      if (next.length >= 4 && next[next.length - 4].midi === EASTER_PATTERN_MIDI[0]) return;

      const totalMs = tail[2].time - tail[0].time;
      if (totalMs < EASTER_MIN_TOTAL_MS || totalMs > EASTER_MAX_TOTAL_MS) return;

      triggerEasterEgg();
    },
    [triggerEasterEgg]
  );

  const pressUserKey = useCallback(
    (voiceId: string, key: PianoKeySpec) => {
      markUserActivity();
      const prevCount = keyPressCountsRef.current.get(key.id) || 0;
      keyPressCountsRef.current.set(key.id, prevCount + 1);
      syncVisualUserKey(key.id);
      startSalamanderNote(voiceId, key.midi, key.freq, {
        velocity: 0.86 + Math.random() * 0.08,
      });

      // Spawn a live rising brushed-metal note bar behind the walnut rail
      if (stageRef.current) {
        stageHeightRef.current = stageRef.current.clientHeight || 230;
      }
      const barId = ++barIdCounterRef.current;
      const hand: 'lh' | 'rh' = key.centerUnit < splitUnit ? 'lh' : 'rh';
      const newBar: RisingBar = {
        id: barId,
        keyId: key.id,
        xUnit: key.isBlack ? key.xUnit + 0.02 : key.xUnit + 0.1,
        width: key.isBlack ? 0.58 : 0.8,
        hand,
        isBlack: key.isBlack,
        startTime: performance.now(),
        endTime: null,
      };
      risingBarsRef.current = [...risingBarsRef.current.slice(-(MAX_RISING_BARS - 1)), newBar];
      activeBarByVoiceRef.current.set(voiceId, barId);
      setRisingBars(risingBarsRef.current);
      ensureBarLoop();

      registerUserNoteForEasterEgg(key);
    },
    [ensureBarLoop, markUserActivity, registerUserNoteForEasterEgg, splitUnit, syncVisualUserKey]
  );

  const releaseUserKey = useCallback(
    (voiceId: string, keyId: string) => {
      if (!keyId) return;
      releaseSalamanderNote(voiceId, 0.22);

      const barId = activeBarByVoiceRef.current.get(voiceId);
      if (barId !== undefined) {
        activeBarByVoiceRef.current.delete(voiceId);
        const now = performance.now();
        risingBarsRef.current = risingBarsRef.current.map((b) =>
          b.id === barId && b.endTime === null ? { ...b, endTime: now } : b
        );
        setRisingBars(risingBarsRef.current);
      }

      const prevCount = keyPressCountsRef.current.get(keyId) || 0;
      const nextCount = Math.max(0, prevCount - 1);
      if (nextCount === 0) keyPressCountsRef.current.delete(keyId);
      else keyPressCountsRef.current.set(keyId, nextCount);
      syncVisualUserKey(keyId);
    },
    [syncVisualUserKey]
  );

  // Release any held pointer voices on global pointerup/pointercancel/blur so nothing sticks
  useEffect(() => {
    const releasePointer = (pointerId: number) => {
      const heldKeyId = activePointersRef.current.get(pointerId);
      if (heldKeyId === undefined) return;
      activePointersRef.current.delete(pointerId);
      if (heldKeyId) {
        releaseUserKey(`ptr-${pointerId}-${heldKeyId}`, heldKeyId);
      }
    };

    const handlePointerUp = (e: PointerEvent) => releasePointer(e.pointerId);
    const handlePointerCancel = (e: PointerEvent) => releasePointer(e.pointerId);
    const handleWindowBlur = () => {
      activePointersRef.current.forEach((heldKeyId, pointerId) => {
        if (heldKeyId) releaseUserKey(`ptr-${pointerId}-${heldKeyId}`, heldKeyId);
      });
      activePointersRef.current.clear();
      keyboardPressedRef.current.forEach((keyId) => releaseUserKey(`kbd-${keyId}`, keyId));
      keyboardPressedRef.current.clear();
    };

    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [releaseUserKey]);

  // Preload Salamander + sound logo MP3 lazily & clean up timers/rAF on unmount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadSalamanderSamples();
    }, 900);
    return () => {
      window.clearTimeout(timer);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (barRafRef.current !== null) cancelAnimationFrame(barRafRef.current);
      clearEasterTimers();
      tapFlashTimersRef.current.forEach((id) => window.clearTimeout(id));
      tapFlashTimersRef.current.clear();
      releaseAllSalamanderNotes(0.14);
    };
  }, [clearEasterTimers]);

  const handleKeyPointerDown = (e: React.PointerEvent<HTMLButtonElement>, key: PianoKeySpec) => {
    e.preventDefault();
    e.stopPropagation();
    activePointersRef.current.set(e.pointerId, key.id);
    pressUserKey(`ptr-${e.pointerId}-${key.id}`, key);
  };

  const handleKeyboardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    const prevKeyId = activePointersRef.current.get(e.pointerId) || '';
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const keyBtn = el?.closest('[data-key-id]') as HTMLElement | null;
    const nextKeyId = keyBtn?.getAttribute('data-key-id') || '';

    if (nextKeyId === prevKeyId) return;

    if (prevKeyId) {
      releaseUserKey(`ptr-${e.pointerId}-${prevKeyId}`, prevKeyId);
    }

    if (nextKeyId) {
      const nextSpec = KEY_BY_ID.get(nextKeyId);
      if (nextSpec) {
        activePointersRef.current.set(e.pointerId, nextKeyId);
        pressUserKey(`ptr-${e.pointerId}-${nextKeyId}`, nextSpec);
        return;
      }
    }
    activePointersRef.current.set(e.pointerId, '');
  };

  const handleKeyKeyboardDown = (e: React.KeyboardEvent<HTMLButtonElement>, key: PianoKeySpec) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      if (!keyboardPressedRef.current.has(key.id)) {
        keyboardPressedRef.current.add(key.id);
        pressUserKey(`kbd-${key.id}`, key);
      }
    }
  };

  const handleKeyKeyboardUp = (e: React.KeyboardEvent<HTMLButtonElement>, key: PianoKeySpec) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (keyboardPressedRef.current.has(key.id)) {
        keyboardPressedRef.current.delete(key.id);
        releaseUserKey(`kbd-${key.id}`, key.id);
      }
    }
  };

  const getKeyVisual = useCallback(
    (key: PianoKeySpec): { active: boolean; hand: 'lh' | 'rh'; isEaster: boolean } => {
      if (easterPressedKeys.has(key.id)) {
        return { active: true, hand: 'rh', isEaster: true };
      }
      if (userPressedKeys.has(key.id)) {
        return { active: true, hand: key.centerUnit < splitUnit ? 'lh' : 'rh', isEaster: false };
      }
      return { active: false, hand: key.centerUnit < splitUnit ? 'lh' : 'rh', isEaster: false };
    },
    [easterPressedKeys, splitUnit, userPressedKeys]
  );

  const activeFlares = useMemo(() => {
    const out: Array<{
      id: string;
      centerUnit: number;
      hand: 'lh' | 'rh';
      isEaster: boolean;
      isBlack: boolean;
    }> = [];
    for (const key of visibleAllKeys) {
      const vis = getKeyVisual(key);
      if (vis.active) {
        out.push({
          id: key.id,
          centerUnit: key.centerUnit - unitOffset,
          hand: vis.hand,
          isEaster: vis.isEaster,
          isBlack: key.isBlack,
        });
      }
    }
    return out;
  }, [getKeyVisual, unitOffset, visibleAllKeys]);

  const nowMs = performance.now();
  const stageH = stageHeightRef.current || 230;
  const guidePositions = isWide ? [33.3333, 66.6667] : [50];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-8 sm:pb-16">
      {/* Full-width Panoramic Dark Concert Studio Piano */}
      <div
        onPointerEnter={() => preloadSalamanderSamples()}
        onFocus={() => preloadSalamanderSamples()}
        className="relative h-[250px] w-full select-none overflow-hidden rounded-card border transition-colors duration-700 sm:h-[325px]"
        style={{
          borderColor: easterActive ? 'rgba(196, 164, 109, 0.52)' : 'var(--ms-hairline)',
          background:
            'radial-gradient(ellipse 85% 75% at 50% 42%, #191A1E 0%, #101114 100%)',
          boxShadow: easterActive ? '0 0 48px rgba(196, 164, 109, 0.16)' : 'none',
        }}
      >
        {/* Stage region above the walnut fallboard rail */}
        <div
          ref={stageRef}
          className="pointer-events-none absolute inset-x-0 top-0 bottom-[32%] overflow-hidden sm:bottom-[30%]"
          aria-hidden="true"
        >
          {/* Subtle B|C octave guide hairlines (colors.txt: rgba(255,255,255,0.058)) */}
          {guidePositions.map((pct) => (
            <div
              key={pct}
              className="absolute inset-y-0 w-px"
              style={{ left: `${pct}%`, background: 'rgba(255, 255, 255, 0.058)' }}
            />
          ))}

          {/* Calm ambient falling brushed-metal bars (fade gently when user plays or Easter egg triggers) */}
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: easterActive ? 0.1 : isUserPlaying ? 0.16 : 1 }}
          >
            {visibleAmbientBars.map((bar, idx) => {
              const isLh = bar.hand === 'lh';
              const fill = isLh
                ? bar.isBlack
                  ? 'linear-gradient(180deg, #2E4257 0%, #243445 100%)'
                  : 'linear-gradient(180deg, #506D8C 0%, #3E5875 100%)'
                : bar.isBlack
                  ? 'linear-gradient(180deg, #7A6037 0%, #634D2B 100%)'
                  : 'linear-gradient(180deg, #C2A266 0%, #9E8149 100%)';
              const rim = isLh
                ? bar.isBlack
                  ? 'rgba(97, 133, 171, 0.50)'
                  : 'rgba(126, 166, 204, 0.50)'
                : bar.isBlack
                  ? 'rgba(196, 161, 101, 0.50)'
                  : 'rgba(229, 205, 152, 0.50)';

              return (
                <div
                  key={idx}
                  className="ms-note-drop absolute top-0 rounded-[2.5px]"
                  style={{
                    left: `${(bar.keyUnit / whiteCount) * 100}%`,
                    width: `${(bar.width / whiteCount) * 100}%`,
                    height: `${bar.height}%`,
                    background: fill,
                    boxShadow: `inset 0 0 0 1px ${rim}, 0 6px 14px rgba(0,0,0,0.45)`,
                    ['--dur' as string]: `${bar.dur}s`,
                    ['--delay' as string]: `${bar.delay}s`,
                  }}
                />
              );
            })}
          </div>

          {/* Live rising brushed-metal note bars spawned by user key presses */}
          {risingBars.map((bar) => {
            const relX = bar.xUnit - unitOffset;
            if (relX + bar.width < 0 || relX > whiteCount) return null;

            const bottomPx =
              bar.endTime === null
                ? 0
                : Math.max(0, ((nowMs - bar.endTime) / 1000) * RISING_SPEED_PX_PER_SEC);
            const holdEnd = bar.endTime ?? nowMs;
            const heightPx = Math.max(
              10,
              ((holdEnd - bar.startTime) / 1000) * RISING_SPEED_PX_PER_SEC
            );
            const fadeProgress = Math.max(0, Math.min(1, bottomPx / (stageH * 0.92)));
            const opacity = bar.endTime === null ? 0.94 : Math.max(0, 0.94 * (1 - fadeProgress * 0.95));

            const isLh = bar.hand === 'lh';
            const fill = isLh
              ? bar.isBlack
                ? 'linear-gradient(180deg, #2E4257 0%, #243445 100%)'
                : 'linear-gradient(180deg, #506D8C 0%, #3E5875 100%)'
              : bar.isBlack
                ? 'linear-gradient(180deg, #7A6037 0%, #634D2B 100%)'
                : 'linear-gradient(180deg, #C2A266 0%, #9E8149 100%)';
            const rim = isLh
              ? bar.isBlack
                ? 'rgba(97, 133, 171, 0.65)'
                : 'rgba(126, 166, 204, 0.65)'
              : bar.isBlack
                ? 'rgba(196, 161, 101, 0.65)'
                : 'rgba(229, 205, 152, 0.65)';

            return (
              <div
                key={bar.id}
                data-rising-bar="true"
                className="absolute rounded-[2.5px]"
                style={{
                  left: `${(relX / whiteCount) * 100}%`,
                  width: `${(bar.width / whiteCount) * 100}%`,
                  bottom: `${bottomPx}px`,
                  height: `${heightPx}px`,
                  opacity,
                  background: fill,
                  boxShadow: `inset 0 0 0 1px ${rim}, 0 6px 14px rgba(0,0,0,0.42)`,
                }}
              />
            );
          })}

          {/* Sound Logo Easter Egg editorial bloom, gilded harmonic ribbons & panoramic signature */}
          {easterActive && (
            <div key={easterRunId} className="absolute inset-0 z-20">
              <div
                className="ms-easter-bloom absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 72% at 50% 96%, rgba(207, 154, 60, 0.30) 0%, rgba(196, 164, 109, 0.08) 50%, transparent 80%)',
                }}
              />
              {easterRibbons.map((ribbon) => {
                const relCenter = ribbon.centerUnit - unitOffset;
                if (relCenter < 0 || relCenter > whiteCount) return null;
                return (
                  <div
                    key={ribbon.id}
                    className="ms-easter-ribbon absolute bottom-0"
                    style={{
                      left: `${(relCenter / whiteCount) * 100}%`,
                      width: isWide ? '4.4%' : '6.2%',
                      height: '92%',
                      transform: 'translateX(-50%)',
                      background:
                        'linear-gradient(180deg, transparent 0%, rgba(240, 203, 127, 0.14) 55%, rgba(255, 244, 220, 0.34) 100%)',
                      filter: 'blur(3.5px)',
                      ['--ribbon-dur' as string]: `${ribbon.durMs}ms`,
                    }}
                  />
                );
              })}
              <div className="ms-easter-sig absolute inset-0 flex items-center justify-center px-4 pb-2">
                <MeloLogo
                  className="h-[46px] w-[47px] sm:h-[58px] sm:w-[60px]"
                  fill="#ECE7DC"
                  style={{ filter: 'drop-shadow(0 0 18px rgba(236, 231, 220, 0.28))' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Slim dark walnut fallboard rail */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[31.1%] z-10 h-[3.2%] sm:bottom-[29.1%]"
          style={{
            background: 'linear-gradient(180deg, #432D21 0%, #2B1C14 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255, 232, 205, 0.09)',
          }}
          aria-hidden="true"
        />
        {/* Continuous crimson felt strip */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[30.1%] z-10 h-[1.1%] sm:bottom-[28.1%]"
          style={{ background: '#5E131B' }}
          aria-hidden="true"
        />

        {/* Localized optical contact flares tucked strictly inside the crimson felt seam slit */}
        {activeFlares.length > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-[29.8%] z-20 h-[1.5%] overflow-hidden sm:bottom-[27.8%]"
            aria-hidden="true"
          >
            {activeFlares.map((flare) => {
              const isLh = flare.hand === 'lh' && !flare.isEaster;
              const rim = isLh ? '#6EB8FF' : '#FFCF73';
              return (
                <div
                  key={flare.id}
                  className="absolute inset-y-0 -translate-x-1/2"
                  style={{
                    left: `${(flare.centerUnit / whiteCount) * 100}%`,
                    width: flare.isBlack ? (isWide ? '3.4%' : '4.6%') : isWide ? '5.4%' : '7.4%',
                    background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${rim} 0%, transparent 72%)`,
                    opacity: flare.isEaster ? 0.85 : 0.62,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Interactive polyphonic warm ivory + ebony keyboard (multi-touch + glissando) */}
        <div
          onPointerMove={handleKeyboardPointerMove}
          className="absolute inset-x-0 bottom-0 h-[30.1%] touch-none select-none sm:h-[28.1%]"
        >
          <div
            className="grid h-full w-full"
            style={{ gridTemplateColumns: `repeat(${whiteCount}, 1fr)` }}
          >
            {visibleWhiteKeys.map((key) => {
              const vis = getKeyVisual(key);
              const activeBg =
                vis.hand === 'lh' && !vis.isEaster
                  ? 'linear-gradient(180deg, #3874B8 0%, #2D629E 100%)'
                  : 'linear-gradient(180deg, #CF9A3C 0%, #B3822E 100%)';
              return (
                <button
                  key={key.id}
                  type="button"
                  data-key-id={key.id}
                  aria-label={`Play piano key ${key.note}`}
                  onPointerDown={(e) => handleKeyPointerDown(e, key)}
                  onKeyDown={(e) => handleKeyKeyboardDown(e, key)}
                  onKeyUp={(e) => handleKeyKeyboardUp(e, key)}
                  className="relative h-full cursor-pointer border-r outline-none transition-[transform,filter] duration-75 hover:brightness-[1.04] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-steel/80 last:border-r-0"
                  style={{
                    borderColor: 'rgba(18, 19, 21, 0.55)',
                    background: vis.active
                      ? activeBg
                      : 'linear-gradient(180deg, #DFD9CC 0%, #ECE6D8 90%, #D1CDC4 100%)',
                    boxShadow: vis.active ? 'inset 0 2px 6px rgba(0, 0, 0, 0.22)' : 'none',
                    transform: vis.active ? 'translateY(1px)' : 'none',
                    WebkitTapHighlightColor: 'transparent',
                  }}
                />
              );
            })}
          </div>

          {visibleBlackKeys.map((key) => {
            const vis = getKeyVisual(key);
            // Unified pressed key color per colors.txt Theme 1; anchored flush to top-0 with zero translateY
            const activeBg =
              vis.hand === 'lh' && !vis.isEaster
                ? 'linear-gradient(180deg, #3874B8 0%, #2D629E 100%)'
                : 'linear-gradient(180deg, #CF9A3C 0%, #B3822E 100%)';
            return (
              <button
                key={key.id}
                type="button"
                data-key-id={key.id}
                aria-label={`Play piano key ${key.note}`}
                onPointerDown={(e) => handleKeyPointerDown(e, key)}
                onKeyDown={(e) => handleKeyKeyboardDown(e, key)}
                onKeyUp={(e) => handleKeyKeyboardUp(e, key)}
                className="absolute top-0 z-10 h-[62%] cursor-pointer rounded-b-[2px] outline-none focus:outline-none focus-visible:ring-1 focus-visible:ring-steel/80"
                style={{
                  left: `${((key.xUnit - unitOffset) / whiteCount) * 100}%`,
                  width: `${(0.62 / whiteCount) * 100}%`,
                  background: vis.active
                    ? activeBg
                    : 'linear-gradient(180deg, #28292C 0%, #141518 82%, #0B0C0E 100%)',
                  boxShadow: vis.active
                    ? 'inset 0 2px 5px rgba(0, 0, 0, 0.30), 0 1px 2px rgba(0, 0, 0, 0.42)'
                    : '0 2px 4px rgba(0, 0, 0, 0.55), inset 0 -1px 0 rgba(236, 231, 221, 0.14)',
                  WebkitTapHighlightColor: 'transparent',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Quiet inline facts row */}
      <div
        className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t pt-4 text-[12px] text-muted sm:gap-x-3"
        style={{ borderColor: 'var(--ms-hairline)' }}
      >
        {facts.map((fact, i) => (
          <span key={fact} className="inline-flex items-center gap-3 whitespace-nowrap">
            {i > 0 && <span className="hidden h-1 w-1 rounded-full bg-meta sm:inline-block" aria-hidden="true" />}
            {fact}
          </span>
        ))}
      </div>
    </div>
  );
}
