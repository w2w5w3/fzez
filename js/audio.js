/* ==========================================================================
   audio.js —— 纯 WebAudio 合成音效（无外部音频素材依赖）
   素材目录（美术/ 音频/）准备好后，可在 load() 里替换为真实音频
   ========================================================================== */

let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  return ctx;
}

function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.55;
}

function env(gainNode, t0, a, d, peak = 1) {
  gainNode.gain.cancelScheduledValues(t0);
  gainNode.gain.setValueAtTime(0.0001, t0);
  gainNode.gain.exponentialRampToValueAtTime(peak, t0 + a);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
}

function tone({ freq = 440, type = 'sine', dur = 0.18, gain = 0.25, slideTo = null, delay = 0, a = 0.006 }) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env(g, t0, a, dur, gain);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + a + 0.05);
}

let noiseBuf = null;
function noiseBuffer(c) {
  if (noiseBuf) return noiseBuf;
  const len = c.sampleRate * 1.2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  return buf;
}

function noise({ dur = 0.2, gain = 0.3, type = 'lowpass', freq = 1200, q = 0.8, delay = 0, sweepTo = null }) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const flt = c.createBiquadFilter();
  flt.type = type;
  flt.frequency.setValueAtTime(freq, t0);
  if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  flt.Q.value = q;
  const g = c.createGain();
  env(g, t0, 0.004, dur, gain);
  src.connect(flt).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.06);
}

const SFX = {
  hover() { tone({ freq: 1320, type: 'sine', dur: 0.05, gain: 0.05 }); },
  click() { tone({ freq: 880, type: 'triangle', dur: 0.07, gain: 0.16 }); tone({ freq: 1320, type: 'sine', dur: 0.05, gain: 0.08, delay: 0.02 }); },
  back() { tone({ freq: 520, type: 'triangle', dur: 0.09, gain: 0.14, slideTo: 320 }); },
  pickup() { tone({ freq: 420, type: 'sine', dur: 0.14, gain: 0.14, slideTo: 760 }); noise({ dur: 0.12, gain: 0.06, type: 'highpass', freq: 1800 }); },
  drop() { tone({ freq: 190, type: 'sine', dur: 0.16, gain: 0.24, slideTo: 110 }); },
  slot() {
    tone({ freq: 660, type: 'sine', dur: 0.22, gain: 0.18, slideTo: 990 });
    tone({ freq: 990, type: 'sine', dur: 0.3, gain: 0.1, delay: 0.08 });
    noise({ dur: 0.3, gain: 0.05, type: 'highpass', freq: 2400 });
  },
  hit() {
    noise({ dur: 0.26, gain: 0.42, type: 'lowpass', freq: 1600, sweepTo: 220 });
    tone({ freq: 96, type: 'sine', dur: 0.3, gain: 0.42, slideTo: 44 });
    tone({ freq: 240, type: 'square', dur: 0.06, gain: 0.1 });
  },
  hitBig() {
    noise({ dur: 0.42, gain: 0.5, type: 'lowpass', freq: 2200, sweepTo: 140 });
    tone({ freq: 78, type: 'sine', dur: 0.5, gain: 0.5, slideTo: 34 });
    tone({ freq: 320, type: 'square', dur: 0.09, gain: 0.12 });
  },
  heal() {
    [523.25, 659.25, 783.99].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.34, gain: 0.13, delay: i * 0.07 }));
  },
  shield() {
    tone({ freq: 1180, type: 'triangle', dur: 0.26, gain: 0.16, slideTo: 1560 });
    noise({ dur: 0.16, gain: 0.08, type: 'highpass', freq: 3200 });
  },
  buff() {
    [440, 554.37, 659.25, 880].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.26, gain: 0.1, delay: i * 0.05, a: 0.01 }));
  },
  debuff() {
    [392, 349.23, 293.66].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.22, gain: 0.07, delay: i * 0.06 }));
  },
  levelup() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.14, delay: i * 0.075, a: 0.01 });
      tone({ freq: f * 2, type: 'sine', dur: 0.4, gain: 0.05, delay: i * 0.075 });
    });
    noise({ dur: 0.7, gain: 0.07, type: 'highpass', freq: 3000, sweepTo: 6000 });
  },
  deal() { noise({ dur: 0.18, gain: 0.1, type: 'bandpass', freq: 2600, q: 1.4, sweepTo: 900 }); },
  round() {
    tone({ freq: 110, type: 'sine', dur: 1.5, gain: 0.4, slideTo: 96 });
    tone({ freq: 220, type: 'sine', dur: 1.2, gain: 0.18 });
    tone({ freq: 330, type: 'sine', dur: 0.9, gain: 0.1 });
    noise({ dur: 0.5, gain: 0.08, type: 'lowpass', freq: 900 });
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.7, gain: 0.15, delay: i * 0.12 }));
  },
  lose() {
    [392, 329.63, 261.63, 196].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.8, gain: 0.1, delay: i * 0.14 }));
  },
  whiff() { noise({ dur: 0.22, gain: 0.12, type: 'bandpass', freq: 900, q: 0.9, sweepTo: 2400 }); },
  turn() { tone({ freq: 740, type: 'sine', dur: 0.12, gain: 0.09 }); tone({ freq: 1108, type: 'sine', dur: 0.1, gain: 0.05, delay: 0.06 }); }
};

/** 资源预载：返回进度 0..1 */
async function preload(onProgress) {
  const manifest = window.__ASSET_MANIFEST__ || [];
  const total = manifest.length + 1;
  let done = 0;
  const bump = () => { done++; onProgress?.(Math.min(1, done / total)); };
  await Promise.all(manifest.map((src) => new Promise((res) => {
    const img = new Image();
    img.onload = img.onerror = () => { bump(); res(); };
    img.src = src;
  })));
  bump();
}
