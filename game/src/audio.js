// Synthesized WebAudio sounds: no audio files, nothing loaded.
// A soft thump for playing a card, a crack for a hit, a chime for a heal,
// and a little two-note fall or rise when the duel ends.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function audioContext() {
  if (!context) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type, volume, slideTo) {
  const ctx = audioContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.02);
}

export function playCardSound() {
  tone(180, 0, 0.14, "triangle", 0.16, 90);
  tone(520, 0.02, 0.08, "sine", 0.05);
}

export function playHitSound() {
  tone(320, 0, 0.12, "square", 0.07, 70);
  tone(90, 0, 0.18, "triangle", 0.18, 45);
}

export function playHealSound() {
  tone(660, 0, 0.16, "sine", 0.08);
  tone(880, 0.09, 0.2, "sine", 0.08);
}

export function playDrawSound() {
  tone(440, 0, 0.07, "sine", 0.05, 620);
}

export function playEndTurnSound() {
  tone(392, 0, 0.1, "triangle", 0.09);
  tone(294, 0.09, 0.14, "triangle", 0.09);
}

export function playWinSound() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.13, 0.3, "triangle", 0.12));
}

export function playLoseSound() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, i * 0.16, 0.34, "triangle", 0.12));
}
