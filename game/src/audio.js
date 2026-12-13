// audio.js — tiny WebAudio synth sounds, no audio files.
// Everything is an oscillator blip so the game ships no assets at all.
let ctx = null;
let muted = false;

/** Create the audio context on the first user gesture. */
export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.08, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playCardSound() { tone(520, 0.09, 'triangle', 0.07, 760); }
export function hitSound() { tone(180, 0.12, 'sawtooth', 0.09, 70); }
export function blockSound() { tone(300, 0.08, 'square', 0.05, 420); }
export function coinSound() { tone(880, 0.07, 'sine', 0.06); setTimeout(() => tone(1320, 0.1, 'sine', 0.06), 70); }
export function endTurnSound() { tone(240, 0.15, 'triangle', 0.06, 160); }
export function victorySound() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.07), i * 110)); }
export function defeatSound() { [320, 240, 160].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.06), i * 140)); }
export function clickSound() { tone(700, 0.05, 'sine', 0.04); }
