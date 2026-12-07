"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CHORD = [110, 164.81, 220, 246.94, 329.63];

export function useAmbientMusic() {
  const contextRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const nodesRef = useRef<OscillatorNode[]>([]);
  const [enabled, setEnabled] = useState(false);

  const stop = useCallback(() => {
    const context = contextRef.current;
    const master = masterRef.current;
    if (!context || !master) {
      setEnabled(false);
      return;
    }
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0.0001, now + 0.8);
    const oscillators = nodesRef.current;
    window.setTimeout(() => {
      oscillators.forEach((oscillator) => {
        try {
          oscillator.stop();
        } catch {
          // already stopped
        }
      });
      context.close().catch(() => {});
    }, 900);
    contextRef.current = null;
    masterRef.current = null;
    nodesRef.current = [];
    setEnabled(false);
  }, []);

  const start = useCallback(() => {
    if (contextRef.current) return;
    const AudioContextCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return;
    const context = new AudioContextCtor();
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.linearRampToValueAtTime(0.075, context.currentTime + 1.6);

    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 780;
    filter.Q.value = 0.6;

    filter.connect(master);
    master.connect(context.destination);

    const oscillators: OscillatorNode[] = [];
    CHORD.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = index % 2 === 0 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index % 2 === 0 ? -4 : 5;

      const voiceGain = context.createGain();
      voiceGain.gain.value = index === 0 ? 0.5 : 0.22;
      oscillator.connect(voiceGain);
      voiceGain.connect(filter);
      oscillator.start();
      oscillators.push(oscillator);
    });

    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    lfo.frequency.value = 0.055;
    lfoGain.gain.value = 230;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    oscillators.push(lfo);

    contextRef.current = context;
    masterRef.current = master;
    nodesRef.current = oscillators;
    setEnabled(true);
  }, []);

  const toggle = useCallback(() => {
    if (contextRef.current) stop();
    else start();
  }, [start, stop]);

  useEffect(() => {
    return () => {
      const context = contextRef.current;
      if (context) context.close().catch(() => {});
    };
  }, []);

  return { enabled, toggle };
}
