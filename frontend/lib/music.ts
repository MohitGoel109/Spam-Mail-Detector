"use client";

import type { ThemeId } from "@/lib/theme/themes";

const ENABLED_KEY = "spamshield-music-enabled";
const VOLUME_KEY = "spamshield-music-volume";

interface ThemeSound {
  freqs: number[]; // oscillator base frequencies (a simple chord/drone)
  type: OscillatorType;
  filterFreq: number;
  lfoRate: number; // slow gain wobble, in Hz
  lfoDepth: number; // 0-1, fraction of base gain
  detune: number; // cents, spread across oscillators for thickness
}

const THEME_SOUNDS: Record<ThemeId, ThemeSound> = {
  inferno: { freqs: [55, 82.4, 110], type: "sawtooth", filterFreq: 500, lfoRate: 0.15, lfoDepth: 0.4, detune: 12 },
  thunder: { freqs: [49, 98, 146.8], type: "square", filterFreq: 350, lfoRate: 0.3, lfoDepth: 0.5, detune: 8 },
  abyss: { freqs: [41.2, 61.7, 92.5], type: "sine", filterFreq: 220, lfoRate: 0.08, lfoDepth: 0.3, detune: 5 },
  verdant: { freqs: [65.4, 98, 130.8], type: "triangle", filterFreq: 600, lfoRate: 0.2, lfoDepth: 0.35, detune: 10 },
  frost: { freqs: [220, 330, 440], type: "sine", filterFreq: 1800, lfoRate: 0.1, lfoDepth: 0.25, detune: 6 },
  radiant: { freqs: [130.8, 164.8, 196], type: "triangle", filterFreq: 1200, lfoRate: 0.12, lfoDepth: 0.3, detune: 7 },
  sakura: { freqs: [174.6, 220, 261.6], type: "sine", filterFreq: 1000, lfoRate: 0.18, lfoDepth: 0.3, detune: 9 },
};

class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private currentTheme: ThemeId | null = null;
  private playing = false;

  private getContext(): AudioContext {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getVolume();
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private teardownVoice() {
    this.oscillators.forEach((o) => {
      try { o.stop(); } catch { /* already stopped */ }
    });
    this.oscillators = [];
    if (this.lfo) {
      try { this.lfo.stop(); } catch { /* already stopped */ }
      this.lfo = null;
    }
  }

  private buildVoice(themeId: ThemeId) {
    const ctx = this.getContext();
    const sound = THEME_SOUNDS[themeId];
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0;
    voiceGain.connect(this.masterGain!);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = sound.filterFreq;
    filter.connect(voiceGain);

    sound.freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = sound.type;
      osc.frequency.value = f;
      osc.detune.value = (i - 1) * sound.detune;
      osc.connect(filter);
      osc.start();
      this.oscillators.push(osc);
    });

    // slow LFO modulating the voice gain for a "breathing" ambient feel
    const lfo = ctx.createOscillator();
    lfo.frequency.value = sound.lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = sound.lfoDepth * 0.08;
    lfo.connect(lfoGain);
    lfoGain.connect(voiceGain.gain);
    lfo.start();
    this.lfo = lfo;

    // fade in
    voiceGain.gain.setValueAtTime(0, ctx.currentTime);
    voiceGain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 1.5);
  }

  setTheme(themeId: ThemeId) {
    this.currentTheme = themeId;
    if (this.playing) {
      this.teardownVoice();
      this.buildVoice(themeId);
    }
  }

  play() {
    if (!this.currentTheme) return;
    const ctx = this.getContext();
    if (ctx.state === "suspended") ctx.resume();
    this.teardownVoice();
    this.buildVoice(this.currentTheme);
    this.playing = true;
  }

  stop() {
    this.teardownVoice();
    this.playing = false;
  }

  setVolume(v: number) {
    localStorage.setItem(VOLUME_KEY, String(v));
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  getVolume(): number {
    if (typeof window === "undefined") return 0.3;
    const stored = localStorage.getItem(VOLUME_KEY);
    return stored ? parseFloat(stored) : 0.3;
  }
}

export const musicEngine = new AmbientMusicEngine();

export function isMusicEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(ENABLED_KEY) === "true";
}

export function setMusicEnabled(enabled: boolean) {
  localStorage.setItem(ENABLED_KEY, String(enabled));
}
