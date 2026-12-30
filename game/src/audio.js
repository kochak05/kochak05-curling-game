// All sound is synthesised with WebAudio — no audio files, no network.
// Granite rumbling on pebbled ice, the clack of a take-out, broom swishes,
// and a little warung bell when a score lands.

let ctx = null;
let slideGain = null;
let slideFilter = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  // The running-stone rumble: looped noise through a low filter, its
  // loudness follows the fastest stone on the sheet.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  slideFilter = ctx.createBiquadFilter();
  slideFilter.type = "lowpass";
  slideFilter.frequency.value = 420;
  slideGain = ctx.createGain();
  slideGain.gain.value = 0;
  source.connect(slideFilter).connect(slideGain).connect(ctx.destination);
  source.start();
}

export function setSlide(speed, sweeping) {
  if (!ctx || !slideGain) return;
  const target = muted ? 0 : Math.min(0.22, speed / 2600) * (sweeping ? 1.5 : 1);
  slideGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  slideFilter.frequency.setTargetAtTime(
    320 + speed * 0.9 + (sweeping ? 500 : 0), ctx.currentTime, 0.08);
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function clack(force) {
  const v = Math.min(1, force / 420);
  tone(1900 + Math.random() * 500, 0.07, "triangle", 0.05 + v * 0.16);
  tone(640, 0.1, "sine", 0.04 + v * 0.1);
}

export function release() {
  tone(300, 0.18, "sine", 0.06, 0, 170);
}

export function sweepSwish() {
  if (!ctx || muted) return;
  const len = ctx.sampleRate * 0.16;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2400;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  source.connect(filter).connect(g).connect(ctx.destination);
  source.start();
}

export function scoreBell(points) {
  for (let i = 0; i < Math.min(4, points); i++) {
    tone(1180, 0.5, "sine", 0.09, i * 0.16);
    tone(1770, 0.35, "sine", 0.04, i * 0.16);
  }
}

export function sadHorn() {
  tone(233, 0.4, "triangle", 0.07, 0, 196);
  tone(196, 0.55, "triangle", 0.07, 0.32, 165);
}

export function click() {
  tone(880, 0.05, "square", 0.025);
}

export function toggleMute() {
  muted = !muted;
  if (muted) setSlide(0, false);
  return muted;
}
