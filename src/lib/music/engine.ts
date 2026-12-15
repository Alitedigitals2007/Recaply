import type { CategoryId } from "@/data/mock";

/**
 * Original generative music: soft chord-pad loops scheduled with WebAudio.
 * No audio files, no copyrighted recordings — the browser synthesises a
 * gentle instrumental mood per category. Starts only after a user gesture.
 */

type MoodId = CategoryId;

const BAR_SECONDS = 3.4;

/** Chord progressions as MIDI note arrays (root position voicings). */
const MOODS: Record<MoodId, { chords: number[][]; pluckChance: number; cutoff: number }> = {
  // warm, friendly, plucky
  whatsapp: {
    chords: [
      [48, 55, 59, 62], // C add9
      [45, 52, 55, 59], // Am7
      [41, 48, 53, 57], // Fmaj7
      [43, 50, 55, 59], // G6
    ],
    pluckChance: 0.75,
    cutoff: 1400,
  },
  // smooth, laid-back low-end groove
  opay: {
    chords: [
      [45, 52, 56, 59], // Am9
      [41, 48, 52, 55], // Fmaj7
      [48, 55, 59, 62], // Cmaj9
      [43, 50, 53, 57], // G7 sus feel
    ],
    pluckChance: 0.45,
    cutoff: 1100,
  },
  // dreamy arpeggiated night-drive
  ai: {
    chords: [
      [50, 57, 61, 64], // Dm9
      [46, 53, 57, 60], // Bbmaj7
      [48, 55, 59, 64], // Cmaj9
      [45, 52, 56, 60], // Am9
    ],
    pluckChance: 0.9,
    cutoff: 1800,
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
  let filter: BiquadFilterNode | null = null;
  let timer: number | null = null;
  let nextBarTime = 0;
  let chordIndex = 0;
  let mood: MoodId = "whatsapp";
  let muted = false;
  let disposed = false;

  function ensureContext() {
    if (ctx) return;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) throw new Error("Audio is not supported in this browser.");
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = MOODS[mood].cutoff;
    filter.connect(master);
    master.connect(ctx.destination);
  }

  function pad(chord: number[], at: number, dur: number) {
    if (!ctx || !filter) return;
    for (const midi of chord) {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = midiFreq(midi);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.055, at + 0.7);
      g.gain.linearRampToValueAtTime(0.035, at + dur * 0.6);
      g.gain.linearRampToValueAtTime(0, at + dur + 0.4);
      osc.connect(g);
      g.connect(filter);
      osc.start(at);
      osc.stop(at + dur + 0.5);
    }
    // soft sub root
    const root = ctx.createOscillator();
    root.type = "sine";
    root.frequency.value = midiFreq(chord[0] - 12);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0, at);
    rg.gain.linearRampToValueAtTime(0.09, at + 0.5);
    rg.gain.linearRampToValueAtTime(0, at + dur + 0.3);
    root.connect(rg);
    rg.connect(filter);
    root.start(at);
    root.stop(at + dur + 0.4);
  }

  function pluck(midi: number, at: number) {
    if (!ctx || !filter) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = midiFreq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.07, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
    osc.connect(g);
    g.connect(filter);
    osc.start(at);
    osc.stop(at + 1);
  }

  function scheduleBar() {
    if (!ctx) return;
    const cfg = MOODS[mood];
    const chord = cfg.chords[chordIndex % cfg.chords.length];
    chordIndex++;
    pad(chord, nextBarTime, BAR_SECONDS);
    // gentle generative plucks over the chord (octave up, pentatonic-ish picks)
    const pool = [...chord.slice(1), chord[0] + 24, chord[1] + 24];
    for (let beat = 0; beat < 4; beat++) {
      if (Math.random() < cfg.pluckChance) {
        const note = pool[Math.floor(Math.random() * pool.length)];
        pluck(note, nextBarTime + beat * (BAR_SECONDS / 4) + 0.05);
      }
    }
    nextBarTime += BAR_SECONDS;
  }

  function tick() {
    if (!ctx || disposed) return;
    while (nextBarTime < ctx.currentTime + BAR_SECONDS * 1.5) scheduleBar();
  }

  return {
    setMood(next) {
      mood = next;
      chordIndex = 0;
      if (filter && ctx) {
        filter.frequency.setTargetAtTime(MOODS[mood].cutoff, ctx.currentTime, 0.4);
      }
    },
    async start() {
      ensureContext();
      if (!ctx || !master) return;
      await ctx.resume();
      master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.25);
      if (timer === null) {
        chordIndex = 0;
        nextBarTime = ctx.currentTime + 0.08;
        tick();
        timer = window.setInterval(tick, 400);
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
        filter = null;
        void closing.close().catch(() => undefined);
      }
    },
  };
}
