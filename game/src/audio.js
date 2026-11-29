// Ember Clash — sound. Every sound is synthesised with WebAudio; the game
// loads no audio files and makes no network request.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, low) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low || 1200;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  jab() { noise(0.08, 0.25, 2500); tone(220, 0.07, 'square', 0.12, 140); },
  kick() { noise(0.12, 0.3, 1400); tone(150, 0.1, 'square', 0.16, 70); },
  block() { tone(320, 0.06, 'triangle', 0.18, 260); noise(0.05, 0.12, 3000); },
  special() { tone(520, 0.25, 'sawtooth', 0.14, 1200); noise(0.2, 0.15, 4000); },
  hit() { noise(0.1, 0.35, 900); tone(90, 0.12, 'sine', 0.3, 50); },
  jump() { tone(300, 0.12, 'sine', 0.1, 520); },
  bell() { tone(880, 0.5, 'sine', 0.22); tone(1320, 0.4, 'sine', 0.12); },
  ko() { tone(220, 0.7, 'sawtooth', 0.2, 55); noise(0.5, 0.3, 700); },
  select() { tone(660, 0.08, 'triangle', 0.15, 880); },
};
