// All sounds are synthesised with the Web Audio API — no audio files, no network.
// Each effect is a short envelope over an oscillator (or filtered noise for water).

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function context() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = new AudioCtx();
  return audioContext;
}

function tone(freq, dur, type, gainValue, slideTo) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.05);
}

function splashNoise(dur) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export const sfx = {
  plant() { tone(320, 0.12, 'sine', 0.16, 520); },
  water() { splashNoise(0.35); tone(520, 0.2, 'sine', 0.05, 300); },
  harvest() { tone(660, 0.1, 'triangle', 0.18); setTimeout(() => tone(880, 0.14, 'triangle', 0.18), 70); },
  coin() { tone(990, 0.09, 'square', 0.07); setTimeout(() => tone(1320, 0.16, 'square', 0.07), 80); },
  error() { tone(160, 0.16, 'sawtooth', 0.08, 110); },
  click() { tone(440, 0.05, 'sine', 0.08); },
  day() { tone(392, 0.12, 'triangle', 0.12); setTimeout(() => tone(523, 0.12, 'triangle', 0.12), 110); setTimeout(() => tone(659, 0.18, 'triangle', 0.12), 220); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 130)); },
};

export function unlockAudio() {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
