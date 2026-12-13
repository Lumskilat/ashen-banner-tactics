// Synthesized sound effects: no audio files, everything is WebAudio.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is decoration */ }
}

function noise(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const g = a.createGain(); g.gain.value = gain;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  } catch { /* ignore */ }
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  select() { tone(660, 0.07, "triangle", 0.07); },
  move() { noise(0.12, 0.05); tone(220, 0.1, "triangle", 0.04, 180); },
  swing() { noise(0.14, 0.09); },
  hit() { noise(0.18, 0.16); tone(140, 0.2, "square", 0.08, 70); },
  crit() { noise(0.25, 0.2); tone(880, 0.25, "sawtooth", 0.07, 220); },
  miss() { tone(520, 0.18, "sine", 0.06, 300); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, "sine", 0.08, null, i * 0.09)); },
  fire() { noise(0.45, 0.18); tone(180, 0.45, "sawtooth", 0.05, 60); },
  death() { tone(330, 0.5, "triangle", 0.1, 82); },
  turn() { tone(392, 0.14, "triangle", 0.09); tone(587, 0.18, "triangle", 0.09, null, 0.12); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, null, i * 0.16)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.1, null, i * 0.2)); },
};
