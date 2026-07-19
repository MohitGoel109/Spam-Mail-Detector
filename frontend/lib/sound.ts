"use client";

const STORAGE_KEY = "spamshield-sound-enabled";

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "true";
}

export function setSoundEnabled(enabled: boolean) {
  localStorage.setItem(STORAGE_KEY, String(enabled));
}

function playTone(freq: number, duration: number, type: OscillatorType, gainPeak = 0.08, delay = 0) {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(0, ctx.currentTime + delay);
  gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + delay + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration);
}

function playNoiseBurst(duration: number, gainPeak = 0.06) {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** Small click/swipe for buttons and navigation. */
export function playSwipe() {
  playTone(600, 0.08, "sine", 0.05);
  playTone(900, 0.05, "sine", 0.03, 0.03);
}

/** Theme-specific sound for the switch-flash moment. */
export function playThemeSwitchSound(themeId: string) {
  switch (themeId) {
    case "thunder":
      playNoiseBurst(0.25, 0.09);
      playTone(120, 0.3, "sawtooth", 0.06);
      break;
    case "inferno":
      playNoiseBurst(0.3, 0.07);
      playTone(80, 0.35, "triangle", 0.05);
      break;
    case "frost":
      playTone(1400, 0.2, "sine", 0.04);
      playTone(1800, 0.15, "sine", 0.03, 0.05);
      break;
    case "radiant":
      playTone(1200, 0.4, "sine", 0.04);
      playTone(1600, 0.3, "sine", 0.03, 0.08);
      break;
    case "sakura":
      playTone(1000, 0.15, "sine", 0.04);
      playTone(1200, 0.15, "sine", 0.03, 0.06);
      break;
    case "abyss":
      playTone(90, 0.5, "sine", 0.05);
      break;
    case "verdant":
      playTone(500, 0.2, "square", 0.03);
      break;
    default:
      playSwipe();
  }
}

/** Result reveal sound - different tone for spam vs safe. */
export function playResultSound(isSpam: boolean) {
  if (isSpam) {
    playTone(200, 0.15, "sawtooth", 0.06);
    playTone(150, 0.2, "sawtooth", 0.05, 0.08);
  } else {
    playTone(700, 0.12, "sine", 0.05);
    playTone(1000, 0.15, "sine", 0.04, 0.06);
  }
}
