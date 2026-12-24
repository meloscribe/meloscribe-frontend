/**
 * Polyphonic Accurate-Salamander / Noct-Salamander Grand Piano sampler powered
 * directly by native Web Audio API (zero external runtime dependencies).
 *
 * Uses 9 minor-third-spaced Yamaha C5 v06 samples (C4..C6) fetched lazily from
 * /audio/piano/*.mp3, pitched polyphonically across all 24 hero keys, with true
 * key-down/key-up damper release physics and a subtle warm stereo ConvolverNode
 * concert-studio room reverb. Also preloads and plays the official meloscribe
 * sound logo MP3 for the hero piano Easter egg.
 *
 * Samples: Accurate-Salamander Project (Chisato Yamauchi), based on Salamander
 * Grand Piano V3 (Alexander Holm), licensed under CC BY 3.0.
 */

const SAMPLE_ENTRIES: ReadonlyArray<{ midi: number; url: string }> = [
  { midi: 48, url: '/audio/piano/C3.mp3' },
  { midi: 51, url: '/audio/piano/Ds3.mp3' },
  { midi: 54, url: '/audio/piano/Fs3.mp3' },
  { midi: 57, url: '/audio/piano/A3.mp3' },
  { midi: 60, url: '/audio/piano/C4.mp3' },
  { midi: 63, url: '/audio/piano/Ds4.mp3' },
  { midi: 66, url: '/audio/piano/Fs4.mp3' },
  { midi: 69, url: '/audio/piano/A4.mp3' },
  { midi: 72, url: '/audio/piano/C5.mp3' },
  { midi: 75, url: '/audio/piano/Ds5.mp3' },
  { midi: 78, url: '/audio/piano/Fs5.mp3' },
  { midi: 81, url: '/audio/piano/A5.mp3' },
  { midi: 84, url: '/audio/piano/C6.mp3' },
];

const SOUND_LOGO_URL = '/audio/meloscribe-logo.mp3';

interface ActiveVoice {
  release: (releaseSec?: number) => void;
}

export interface StartNoteOptions {
  velocity?: number;
  maxHoldSec?: number;
}

let audioCtx: AudioContext | null = null;
let compressorNode: DynamicsCompressorNode | null = null;
let dryBus: GainNode | null = null;
let wetBus: GainNode | null = null;
let fetchPromise: Promise<void> | null = null;

const rawBuffers = new Map<number, ArrayBuffer>();
const decodedBuffers = new Map<number, AudioBuffer>();
const decodePromises = new Map<number, Promise<AudioBuffer | null>>();

let logoRawBuffer: ArrayBuffer | null = null;
let logoDecodedBuffer: AudioBuffer | null = null;
let logoDecodePromise: Promise<AudioBuffer | null> | null = null;
let activeLogoSource: AudioBufferSourceNode | null = null;
let activeLogoGain: GainNode | null = null;

const activeVoices = new Map<string, ActiveVoice>();
let ephemeralVoiceCounter = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioCtx) {
    audioCtx = new AudioCtx();

    // Gentle polyphonic dynamics protection so dense chords never clip
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    compressor.knee.setValueAtTime(18, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(3.2, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.008, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.22, audioCtx.currentTime);
    compressor.connect(audioCtx.destination);
    compressorNode = compressor;

    // Subtle warm felt-like top roll-off to match the intimate Noct-Salamander aesthetic
    const warmthFilter = audioCtx.createBiquadFilter();
    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.setValueAtTime(5200, audioCtx.currentTime);
    warmthFilter.Q.setValueAtTime(0.45, audioCtx.currentTime);
    warmthFilter.connect(compressor);

    dryBus = audioCtx.createGain();
    dryBus.gain.setValueAtTime(0.34, audioCtx.currentTime);
    dryBus.connect(warmthFilter);

    // Subtle stereo concert-studio room reverb via procedural ConvolverNode
    const convolver = audioCtx.createConvolver();
    convolver.buffer = buildWarmStudioImpulse(audioCtx, 1.85);

    const reverbFilter = audioCtx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.setValueAtTime(2800, audioCtx.currentTime);
    reverbFilter.Q.setValueAtTime(0.3, audioCtx.currentTime);

    wetBus = audioCtx.createGain();
    wetBus.gain.setValueAtTime(0.105, audioCtx.currentTime);
    wetBus.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(compressor);
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Generates a natural, non-metallic stereo concert-studio impulse response
 * (~14ms pre-delay, sparse early reflections, and warm frequency-damped decay).
 */
function buildWarmStudioImpulse(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  const preDelaySamples = Math.floor(sampleRate * 0.014);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lpState = 0;
    let seed = ch === 0 ? 1234567 : 7654321;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 1073741823.5 - 1;
    };

    for (let i = preDelaySamples; i < length; i++) {
      const t = (i - preDelaySamples) / (length - preDelaySamples);
      const envelope = Math.pow(1 - t, 3.4);
      const coeff = 0.28 + 0.55 * t;
      lpState = lpState * coeff + rand() * (1 - coeff);
      data[i] = lpState * envelope * 0.52;
    }

    const reflections = ch === 0 ? [0.02, 0.035, 0.054] : [0.024, 0.041, 0.06];
    reflections.forEach((sec, idx) => {
      const pos = Math.floor(sec * sampleRate);
      if (pos < length) {
        data[pos] += (0.26 - idx * 0.07) * (ch === 0 ? 1 : -1);
      }
    });
  }
  return impulse;
}

function findNearestSample(midiNote: number): { midi: number; url: string } {
  let best = SAMPLE_ENTRIES[0];
  let bestDist = Math.abs(midiNote - best.midi);
  for (let i = 1; i < SAMPLE_ENTRIES.length; i++) {
    const d = Math.abs(midiNote - SAMPLE_ENTRIES[i].midi);
    if (d < bestDist) {
      best = SAMPLE_ENTRIES[i];
      bestDist = d;
    }
  }
  return best;
}

async function decodeSample(ctx: AudioContext, midi: number): Promise<AudioBuffer | null> {
  const cached = decodedBuffers.get(midi);
  if (cached) return cached;

  const inflight = decodePromises.get(midi);
  if (inflight) return inflight;

  const raw = rawBuffers.get(midi);
  if (!raw) return null;

  const promise = ctx
    .decodeAudioData(raw.slice(0))
    .then((buf) => {
      decodedBuffers.set(midi, buf);
      return buf;
    })
    .catch(() => null)
    .finally(() => {
      decodePromises.delete(midi);
    });
  decodePromises.set(midi, promise);
  return promise;
}

async function decodeSoundLogo(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (logoDecodedBuffer) return logoDecodedBuffer;
  if (logoDecodePromise) return logoDecodePromise;

  if (!logoRawBuffer) {
    try {
      const res = await fetch(SOUND_LOGO_URL, { cache: 'force-cache' });
      if (res.ok) logoRawBuffer = await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  if (!logoRawBuffer) return null;

  logoDecodePromise = ctx
    .decodeAudioData(logoRawBuffer.slice(0))
    .then((buf) => {
      logoDecodedBuffer = buf;
      return buf;
    })
    .catch(() => null)
    .finally(() => {
      logoDecodePromise = null;
    });
  return logoDecodePromise;
}

/**
 * Fetches all 9 minor-third MP3 buffers and the sound logo MP3 quietly into memory.
 * Safe to invoke on mount idle or pointer hover without creating an AudioContext.
 */
export function preloadSalamanderSamples(): Promise<void> {
  if (fetchPromise) return fetchPromise;
  const sampleFetches = SAMPLE_ENTRIES.map(async ({ midi, url }) => {
    if (rawBuffers.has(midi)) return;
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) return;
      rawBuffers.set(midi, await res.arrayBuffer());
    } catch {
      // Silent failure: fallback tone remains active
    }
  });
  const logoFetch = (async () => {
    if (logoRawBuffer) return;
    try {
      const res = await fetch(SOUND_LOGO_URL, { cache: 'force-cache' });
      if (!res.ok) return;
      logoRawBuffer = await res.arrayBuffer();
    } catch {
      // Silent failure: Easter egg visual still plays cleanly
    }
  })();

  fetchPromise = Promise.all([...sampleFetches, logoFetch]).then(() => {});
  return fetchPromise;
}

function rampDownGain(gainParam: AudioParam, now: number, timeConstSec: number) {
  const safeTau = Math.max(0.03, timeConstSec);
  const cancelAndHold = (gainParam as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam })
    .cancelAndHoldAtTime;
  if (typeof cancelAndHold === 'function') {
    cancelAndHold.call(gainParam, now);
  } else {
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
  }
  // Natural felt-damper exponential tail (smooth decay, never staccato)
  gainParam.setTargetAtTime(0.0001, now, safeTau);
}

/** Soft warm synth fallback played only if a user clicks before sample buffers finish decoding. */
function triggerFallbackVoice(
  ctx: AudioContext,
  freq: number,
  velocity: number,
  maxHoldSec: number
): ActiveVoice {
  if (!dryBus || !wetBus) {
    return { release: () => {} };
  }
  const now = ctx.currentTime;
  const peak = Math.max(0.02, Math.min(0.11, velocity * 0.085));

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.01, peak * 0.35), now + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + maxHoldSec);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, now);
  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, now);
  g2.gain.setValueAtTime(0.16, now);

  osc1.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + maxHoldSec + 0.05);
  osc2.stop(now + maxHoldSec + 0.05);

  let released = false;
  return {
    release: (releaseSec = 0.2) => {
      if (released) return;
      released = true;
      const t = ctx.currentTime;
      rampDownGain(gain.gain, t, releaseSec);
      const stopAt = t + Math.max(0.03, releaseSec) * 5.2 + 0.05;
      try {
        osc1.stop(stopAt);
        osc2.stop(stopAt);
      } catch {
        // Already stopped
      }
    },
  };
}

function triggerBufferVoice(
  ctx: AudioContext,
  buffer: AudioBuffer,
  midiNote: number,
  sampleMidi: number,
  velocity: number,
  maxHoldSec: number
): ActiveVoice {
  if (!dryBus || !wetBus) {
    return { release: () => {} };
  }
  const now = ctx.currentTime;

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.setValueAtTime(Math.pow(2, (midiNote - sampleMidi) / 12), now);

  // Subtle organic damper & natural string decay while key is held down
  const noteGain = ctx.createGain();
  const clampedVel = Math.max(0.05, Math.min(1, velocity));
  noteGain.gain.setValueAtTime(clampedVel, now);
  noteGain.gain.setValueAtTime(clampedVel, now + Math.min(0.65, maxHoldSec * 0.28));
  noteGain.gain.exponentialRampToValueAtTime(0.0001, now + maxHoldSec);

  source.connect(noteGain);
  noteGain.connect(dryBus);
  noteGain.connect(wetBus);
  source.start(now);
  source.stop(now + maxHoldSec + 0.06);

  let released = false;
  return {
    release: (releaseSec = 0.2) => {
      if (released) return;
      released = true;
      const t = ctx.currentTime;
      rampDownGain(noteGain.gain, t, releaseSec);
      const stopAt = t + Math.max(0.03, releaseSec) * 5.2 + 0.05;
      try {
        source.stop(stopAt);
      } catch {
        // Already stopped
      }
    },
  };
}

/**
 * Starts a sustained piano voice keyed by voiceId. Release it on pointerup/pointerleave
 * via releaseSalamanderNote(voiceId) so damper behavior feels authentic and crisp.
 */
export function startSalamanderNote(
  voiceId: string,
  midiNote: number,
  fallbackFreq: number,
  options?: StartNoteOptions
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Gently damp any prior voice occupying the same voiceId
  const prev = activeVoices.get(voiceId);
  if (prev) {
    prev.release(0.045);
    activeVoices.delete(voiceId);
  }

  const velocity = options?.velocity ?? 0.86 + Math.random() * 0.09;
  const maxHoldSec = options?.maxHoldSec ?? 3.4;

  const nearest = findNearestSample(midiNote);
  const ready = decodedBuffers.get(nearest.midi);
  if (ready) {
    const voice = triggerBufferVoice(ctx, ready, midiNote, nearest.midi, velocity, maxHoldSec);
    activeVoices.set(voiceId, voice);
    return;
  }

  if (rawBuffers.has(nearest.midi)) {
    let releasedEarly = false;
    const pendingHandle: ActiveVoice = {
      release: () => {
        releasedEarly = true;
      },
    };
    activeVoices.set(voiceId, pendingHandle);

    decodeSample(ctx, nearest.midi).then((buf) => {
      if (releasedEarly || activeVoices.get(voiceId) !== pendingHandle) return;
      const voice = buf
        ? triggerBufferVoice(ctx, buf, midiNote, nearest.midi, velocity, maxHoldSec)
        : triggerFallbackVoice(ctx, fallbackFreq, velocity, maxHoldSec);
      activeVoices.set(voiceId, voice);
    });
    return;
  }

  const fallback = triggerFallbackVoice(ctx, fallbackFreq, velocity, maxHoldSec);
  activeVoices.set(voiceId, fallback);
  preloadSalamanderSamples().then(() => {
    decodeSample(ctx, nearest.midi);
  });
}

/** Releases a sustained piano voice with a natural concert-felt damper curve. */
export function releaseSalamanderNote(voiceId: string, releaseSec = 0.22): void {
  const voice = activeVoices.get(voiceId);
  if (!voice) return;
  activeVoices.delete(voiceId);
  voice.release(releaseSec);
}

/** Releases every currently held piano voice cleanly. */
export function releaseAllSalamanderNotes(releaseSec = 0.14): void {
  activeVoices.forEach((voice) => voice.release(releaseSec));
  activeVoices.clear();
}

/**
 * Convenience helper for scheduled demo notes: starts a temporary voice and
 * automatically damps it after durationSec. Returns a cancel function.
 */
export function playSalamanderNote(
  midiNote: number,
  fallbackFreq: number,
  durationSec = 0.65,
  velocity = 0.85
): () => void {
  const id = `auto-${++ephemeralVoiceCounter}-${midiNote}`;
  startSalamanderNote(id, midiNote, fallbackFreq, {
    velocity,
    maxHoldSec: Math.max(durationSec + 1.2, 2.2),
  });
  const timer = window.setTimeout(() => {
    releaseSalamanderNote(id, 0.22);
  }, Math.max(40, durationSec * 1000));

  return () => {
    window.clearTimeout(timer);
    releaseSalamanderNote(id, 0.14);
  };
}

/**
 * Plays the official meloscribe sound logo MP3 through the shared studio compressor.
 * Returns true if audio playback started, false if unavailable/failed.
 */
export async function playSoundLogoAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx || !compressorNode) return false;

  const buf = await decodeSoundLogo(ctx);
  if (!buf) return false;

  // Fade out any overlapping sound logo playback cleanly
  if (activeLogoSource && activeLogoGain) {
    try {
      const now = ctx.currentTime;
      rampDownGain(activeLogoGain.gain, now, 0.08);
      activeLogoSource.stop(now + 0.12);
    } catch {
      // Ignore already ended source
    }
    activeLogoSource = null;
    activeLogoGain = null;
  }

  const source = ctx.createBufferSource();
  source.buffer = buf;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.46, ctx.currentTime);

  source.connect(gain);
  gain.connect(compressorNode);
  source.start(ctx.currentTime);

  activeLogoSource = source;
  activeLogoGain = gain;
  source.onended = () => {
    if (activeLogoSource === source) {
      activeLogoSource = null;
      activeLogoGain = null;
    }
  };
  return true;
}
