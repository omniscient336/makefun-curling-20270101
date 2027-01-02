// Tiny WebAudio rink sounds: stone rumble, collision clack, crowd swell.
// No audio files, everything synthesized, M mutes.
let actx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === "suspended") actx.resume();
  return actx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  throwStone: () => tone(140, 0.5, "triangle", 0.10, 70),
  clack: () => { tone(1900, 0.09, "square", 0.08); tone(2600, 0.06, "sine", 0.06); },
  sweep: () => tone(600, 0.18, "sawtooth", 0.025, 900),
  score: () => { tone(523, 0.22); setTimeout(() => tone(784, 0.3), 140); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35), i * 150)),
};
