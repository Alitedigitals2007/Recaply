import type { CategoryId } from "@/data/mock";

/**
 * Original generative music, v2: a small produced band synthesised live with
 * WebAudio — chord pads, a bass groove, kick/hats/snare drums, a lead melody
 * motif with echo, and a master compressor. No audio files and no copyrighted
 * recordings; each category gets its own tempo, groove and motif. Starts only
 * after a user gesture (the big Play button on the story page).
 */

type MoodId = CategoryId;

interface MoodCfg {
  bpm: number;
  cutoff: number;
  chords: number[][];
  /** bass pattern over 16 sixteenth slots, semitone offsets from the chord root (null = rest) */
  bass: (number | null)[];
  /** kick pattern over 16 sixteenth slots */
  kick: boolean[];
  /** snare/clap on these beat indexes (0-3) */
  snares: number[];
  /** hat velocity per eighth slot (0 = off) */
  hats: number[];
  /** lead motif over 8 eighth slots: index into the chord-tone pool (null = rest) */
  melody: (number | null)[];
  leadGain: number;
  bassGain: number;
}

const MOODS: Record<MoodId, MoodCfg> = {
  // warm pop groove
  whatsapp: {
    bpm: 102,
    cutoff: 2600,
    chords: [
      [48, 55, 59, 62], // C add9
      [45, 52, 55, 59], // Am7
      [41, 48, 53, 57], // Fmaj7
      [43, 50, 55, 59], // G6
    ],
    // 16 sixteenth slots per bar
    bass: [0, null, null, null, 0, null, null, 12, null, null, 0, null, 7, null, null, null],
    kick: [true, false, false, false, false, false, false, false, true, false, false, false, false, false, true, false],
    snares: [1, 3],
    hats: [0.5, 0.9, 0.5, 1, 0.5, 0.9, 0.5, 1],
    // 8 eighth slots per bar
    melody: [2, null, 3, null, 2, null, 1, 0],
    leadGain: 0.16,
    bassGain: 0.13,
  },
  // laid-back low-end groove, half-time feel
  opay: {
    bpm: 90,
    cutoff: 2000,
    chords: [
      [45, 52, 56, 59], // Am9
      [41, 48, 52, 55], // Fmaj7
      [48, 55, 59, 62], // Cmaj9
      [43, 50, 53, 57], // G7 sus feel
    ],
    bass: [0, null, null, 0, null, null, null, null, 12, null, null, 0, null, null, 7, null],
    kick: [true, false, false, false, false, false, true, false, false, false, true, false, false, false, false, false],
    snares: [2],
    hats: [0.4, 0.7, 0.4, 0.7, 0.4, 0.7, 0.4, 0.8],
    melody: [0, null, 1, null, 2, null, 1, 0],
    leadGain: 0.13,
    bassGain: 0.16,
  },
  // dreamy night-drive arpeggio + soft pulse
  ai: {
    bpm: 108,
    cutoff: 3200,
    chords: [
      [50, 57, 61, 64], // Dm9
      [46, 53, 57, 60], // Bbmaj7
      [48, 55, 59, 64], // Cmaj9
      [45, 52, 56, 60], // Am9
    ],
    bass: [0, null, null, null, null, null, null, null, 0, null, null, null, null, null, 7, null],
    kick: [true, false, false, false, false, false, false, false, true, false, false, false, false, false, false, true],
    snares: [],
    hats: [0.3, 0.5, 0.3, 0.5, 0.3, 0.5, 0.3, 0.6],
    melody: [3, null, 2, null, 1, null, 2, 1],
    leadGain: 0.14,
    bassGain: 0.1,
  },
};

const midiFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export interface MusicEngine {
  setMood: (mood: MoodId) => void;
  start: () => Promise<void>;
  setMuted: (muted: boolean) => void;
  dispose: () => void;
}

export function createMusicEngine(): MusicEngine {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let bus: BiquadFilterNode | null = null; // lowpass "air" bus everything routes through
  let delay: DelayNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let timer: number | null = null;
  let nextBarTime = 0;
  let chordIndex = 0;
  let mood: MoodId = "whatsapp";
  let muted = false;
  let disposed = false;

  const beat = () => 60 / MOODS[mood].bpm;
  const bar = () => beat() * 4;

  function ensureContext() {
    if (ctx) return;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) throw new Error("Audio is not supported in this browser.");
    ctx = new AC();

    // reused white-noise buffer for hats/snare
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    comp.connect(ctx.destination);

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp);

    bus = ctx.createBiquadFilter();
    bus.type = "lowpass";
    bus.frequency.value = MOODS[mood].cutoff;
    bus.Q.value = 0.4;
    bus.connect(master);

    // dotted-eighth echo send for the lead
    delay = ctx.createDelay(2);
    delay.delayTime.value = (60 / MOODS[mood].bpm) * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(bus);
  }

  function env(at: number, peak: number, attack: number, end: number) {
    if (!ctx || !bus) return null;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + end);
    g.connect(bus);
    return g;
  }

  function pad(chord: number[], at: number, dur: number) {
    if (!ctx || !bus) return;
    for (const midi of chord) {
      for (const detune of [0, 4]) {
        const osc = ctx.createOscillator();
        osc.type = detune ? "triangle" : "sine";
        osc.frequency.value = midiFreq(midi);
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(detune ? 0.016 : 0.032, at + dur * 0.25);
        g.gain.linearRampToValueAtTime(0.02, at + dur * 0.65);
        g.gain.linearRampToValueAtTime(0, at + dur + 0.3);
        osc.connect(g);
        g.connect(bus);
        osc.start(at);
        osc.stop(at + dur + 0.4);
      }
    }
  }

  function bassNote(midi: number, at: number, dur: number, gain: number) {
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(midiFreq(midi), at);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(520, at);
    f.frequency.exponentialRampToValueAtTime(140, at + dur);
    const g = env(at, gain, 0.008, dur);
    if (!g) return;
    osc.connect(f);
    f.connect(g);
    osc.start(at);
    osc.stop(at + dur + 0.05);
    // sine sub underneath for weight
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = midiFreq(midi);
    const sg = env(at, gain * 0.7, 0.01, dur);
    if (sg) {
      sub.connect(sg);
      sub.start(at);
      sub.stop(at + dur + 0.05);
    }
  }

  function kick(at: number) {
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(130, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.12);
    const g = env(at, 0.5, 0.002, 0.22);
    if (!g) return;
    osc.connect(g);
    osc.start(at);
    osc.stop(at + 0.3);
  }

  function noiseHit(at: number, dur: number, peak: number, type: BiquadFilterType, freq: number, q = 0.8) {
    if (!ctx || !bus || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = env(at, peak, 0.001, dur);
    if (!g) return;
    src.connect(f);
    f.connect(g);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  function lead(midi: number, at: number, gain: number) {
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = midiFreq(midi);
    const harm = ctx.createOscillator();
    harm.type = "sine";
    harm.frequency.value = midiFreq(midi) * 2;
    const hg = ctx.createGain();
    hg.gain.value = 0.25;
    const g = env(at, gain, 0.01, 0.55);
    if (!g) return;
    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    osc.start(at);
    osc.stop(at + 0.7);
    harm.start(at);
    harm.stop(at + 0.7);
    if (delay) {
      const send = ctx.createGain();
      send.gain.value = 0.6;
      g.connect(send);
      send.connect(delay);
    }
  }

  function scheduleBar() {
    if (!ctx) return;
    const cfg = MOODS[mood];
    const chord = cfg.chords[chordIndex % cfg.chords.length];
    chordIndex++;
    const at = nextBarTime;
    const b = beat();
    const eighth = b / 2;
    const sixteenth = b / 4;

    pad(chord, at, bar());

    // drums
    for (let i = 0; i < 16; i++) {
      if (cfg.kick[i]) kick(at + i * sixteenth);
    }
    for (const snareBeat of cfg.snares) {
      noiseHit(at + snareBeat * b, 0.16, 0.14, "bandpass", 1800, 0.9);
    }
    for (let i = 0; i < 8; i++) {
      const v = cfg.hats[i % cfg.hats.length];
      if (v > 0) noiseHit(at + i * eighth, 0.045, v * 0.07, "highpass", 6500);
    }

    // bass groove over 16th slots (root = chord[0], an octave below the pad voicing)
    const root = chord[0] - 12;
    for (let i = 0; i < 16; i++) {
      const step = cfg.bass[i];
      if (step !== null && step !== undefined) {
        bassNote(root + step, at + i * sixteenth, eighth * 1.6, cfg.bassGain);
      }
    }

    // lead motif over chord tones (+ octave colour notes), eighth slots
    const pool = [...chord, chord[0] + 24, chord[1] + 24];
    for (let i = 0; i < 8; i++) {
      const idx = cfg.melody[i];
      if (idx !== null && idx !== undefined && pool[idx] !== undefined) {
        lead(pool[idx] + 12, at + i * eighth, cfg.leadGain);
      }
    }

    nextBarTime += bar();
  }

  function tick() {
    if (!ctx || disposed) return;
    while (nextBarTime < ctx.currentTime + bar() * 1.5) scheduleBar();
  }

  return {
    setMood(next) {
      mood = next;
      chordIndex = 0;
      if (bus && ctx) bus.frequency.setTargetAtTime(MOODS[mood].cutoff, ctx.currentTime, 0.4);
      if (delay && ctx) delay.delayTime.setTargetAtTime((60 / MOODS[mood].bpm) * 0.75, ctx.currentTime, 0.3);
    },
    async start() {
      ensureContext();
      if (!ctx || !master) return;
      await ctx.resume();
      master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.25);
      if (timer === null) {
        chordIndex = 0;
        nextBarTime = ctx.currentTime + 0.1;
        tick();
        timer = window.setInterval(tick, 300);
      }
    },
    setMuted(next) {
      muted = next;
      if (ctx && master) master.gain.setTargetAtTime(next ? 0 : 0.9, ctx.currentTime, 0.15);
    },
    dispose() {
      disposed = true;
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
      if (ctx) {
        const closing = ctx;
        ctx = null;
        master = null;
        bus = null;
        delay = null;
        void closing.close().catch(() => undefined);
      }
    },
  };
}
