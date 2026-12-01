// ============================================================================
// audio: procedural dread (no sample files)
// ============================================================================
// A fixed Web Audio graph, built on the first click / key / touch and driven by a 10 Hz timer, not the frame loop.
// Layers: rumble, water rush (follows camera speed), a drone of low notes a semitone and a tritone apart, a thin high
// cluster that swells with fear, the diver's breath through the regulator, a heartbeat locked to the pulse on screen,
// whispers, the wreck groaning, the leviathan's call, a music box that has run down, and the blow of being taken.
let AC, OUT, muted = false;
const VOL = 0.6; // master level: about -18 dB RMS when nothing is near, peaks near -5 dBFS
function mkSound(ac) {
  const sr = ac.sampleRate;
  // node of class C with options o, connected to every node / param in `to`; sources start at once
  const N = (C, o, ...to) => { const n = new C(ac, o); for (const d of to) n.connect(d); if (n.start) n.start(); return n; };
  const G = (gain, ...to) => N(GainNode, { gain }, ...to);
  const BQ = (type, frequency, Q, ...to) => N(BiquadFilterNode, { type, frequency, Q }, ...to);
  const lfo = (frequency, depth, to) => N(OscillatorNode, { frequency }, G(depth, to));
  const noise = (secs, f) => { const n = sr * secs | 0, b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); f(b.getChannelData(0), n); f(b.getChannelData(1), n); return b; };
  // seamless brown noise loop (the end cross-fades into the start), and a short loop of white noise for breath and voices
  const nb = noise(11, (d, n) => { for (let i = 0, b = 0; i < n + 4096; i++) { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; if (i < n) d[i] = b * 3.5; else { const k = (i - n) / 4096; d[i - n] = d[i - n] * k + b * 3.5 * (1 - k); } } });
  const nw = noise(3, (d, n) => { for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; });
  // reverb impulse: 7 s of noise that fades out and gets darker, a flooded hall
  const ir = noise(7, (d, n) => { for (let i = 0, b = 0; i < n; i++) { const t = i / sr; b += (rnd() * 2 - 1 - b) * (0.03 + 0.4 * exp(-t * 2)); d[i] = b * (1 - exp(-t * 30)) * exp(-t * 1.1) * (1 - i / n); } });

  const lim = N(DynamicsCompressorNode, { threshold: -6, knee: 6, ratio: 20, attack: 0.003, release: 0.3 }, ac.destination);
  const out = OUT = G(0, lim), wet = N(ConvolverNode, { buffer: ir }, out);
  const src = (buffer, playbackRate, ...to) => N(AudioBufferSourceNode, { buffer, loop: true, playbackRate }, ...to);
  // rumble: the weight of the water, heaving slowly
  const rum = G(0.3, out); src(nb, 1, BQ('lowpass', 95, 0.7, rum)); lfo(0.05, 0.12, rum.gain); lfo(0.083, 0.08, rum.gain);
  // water rush: the same noise played at another speed, so the loops never line up
  const rush = G(0, out), rushF = BQ('bandpass', 300, 0.9, rush); src(nb, 0.63, rushF);
  // drone: E with F and B flat set against it, each note a pair of sines that slowly beat
  const pad = G(1, out, G(1.2, wet));
  [[41.2, 0.036], [43.65, 0.026], [58.27, 0.026], [82.41, 0.016], [116.54, 0.008], [174.61, 0.004]].forEach(([f, v]) => { const g = G(v, pad); N(OscillatorNode, { frequency: f }, g); N(OscillatorNode, { frequency: f + rr(0.05, 0.2) }, g); });
  lfo(0.031, 0.35, pad.gain);
  // tension: three high notes a semitone apart, only there when something is near
  const ten = G(0, out, G(0.8, wet));
  [1864.7, 1975.5, 2093].forEach((f) => N(OscillatorNode, { frequency: f + rr(-4, 4) }, G(0.33, ten)));
  // breath: white noise through the regulator's narrow throat
  const br = G(0, out, G(0.12, wet)), brF = BQ('bandpass', 900, 1.4, br); src(nw, 1, brF);
  // whispers: the same noise through two formants that jump from syllable to syllable
  const whP = N(StereoPannerNode, {}, out, G(1.6, wet)), wh = G(0, whP), wh1 = BQ('bandpass', 600, 5, wh), wh2 = BQ('bandpass', 1900, 7, G(0.7, wh)); src(nw, 0.83, wh1, wh2);
  // pooled voices: oscillator -> low-pass -> envelope -> pan -> dry + reverb
  const pool = (n, send, type, cut = 20000) => Array.from({ length: n }, () => { const p = N(StereoPannerNode, {}, out, G(send, wet)), g = G(0, p); return { p, g, o: N(OscillatorNode, { type }, BQ('lowpass', cut, 0.7, g)) }; });
  const bub = pool(4, 0.12), box = pool(3, 1.6), call = pool(3, 2.2, 'sawtooth', 260), groan = pool(3, 2.5, 'sawtooth', 700), heart = pool(2, 0.05), blow = pool(4, 1.5, 'sawtooth', 500);
  // one note: pitch glides f0 -> f1 over dur, level rises to vol in att then dies away
  const play = (vs, t, f0, f1, dur, vol, att, pan = rr(-0.7, 0.7)) => {
    const v = vs.shift(), f = v.o.frequency, g = v.g.gain; vs.push(v);
    v.p.pan.setValueAtTime(pan, t);
    f.cancelScheduledValues(t); f.setValueAtTime(f0, t); f.exponentialRampToValueAtTime(f1, t + dur);
    g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(vol, t + att); g.setTargetAtTime(0, t + att, (dur - att) / 5);
  };
  const BOX = [0, 3, 7, 2, 8, 5, 12, 7, 3]; // a lullaby in a minor key, in semitones above A5; the box plays it flat
  let lt = ac.currentTime, tBr = lt + 2, tBox = lt + 9, tCall = lt + 20, tGr = lt + 14, tWh = lt + 25, nBeat = 0, bx = 0, wasLamp = 1, wasTake = 0, lx = F[CX], ly = F[CY], lz = F[CZ];
  out.gain.setTargetAtTime(VOL, lt, 1);
  return () => {
    const now = ac.currentTime, t = now + 0.05, dt = now - lt;
    if (dt <= 0) return;
    let v = hypot(F[CX] - lx, F[CY] - ly, F[CZ] - lz) / dt; if (v > 60) v = 0; // ignore jumps to a viewpoint
    lt = now; lx = F[CX]; ly = F[CY]; lz = F[CZ];
    const fear = F[FEAR], lev = F[LEVD];
    rush.gain.setTargetAtTime(0.5 * pow(min(v / 26, 1), 1.2), t, 0.3); rushF.frequency.setTargetAtTime(220 + v * 14, t, 0.3);
    ten.gain.setTargetAtTime(0.012 * fear * fear, t, 0.6);
    rum.gain.setTargetAtTime(0.3 + 0.4 * sstep(70, 15, lev), t, 0.8);
    if (t > tBr) { // one breath, quicker and shallower with fear: in (a bright hiss), out (lower, and the bubbles leave with it)
      const k = 1 / (1 + 1.3 * fear), ti = 1.3 * k, te = 2 * k, e0 = t + ti + 0.35 * k, g = br.gain, f = brF.frequency;
      f.setValueAtTime(1500, t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(0.05, t + ti * 0.3); g.linearRampToValueAtTime(0.03, t + ti * 0.8); g.linearRampToValueAtTime(0, t + ti);
      f.setValueAtTime(560, e0); g.setValueAtTime(0, e0); g.linearRampToValueAtTime(0.085, e0 + te * 0.15); g.linearRampToValueAtTime(0, e0 + te);
      let tt = e0 + 0.1;
      for (let n = 3 + rnd() * 5 | 0; n--;) { const b = rr(300, 1100); play(bub, tt, b, b * rr(1.4, 2.2), 0.05 + 40 / b, rr(0.02, 0.06), 0.006); tt += rr(0.08, 0.3) * k; }
      tBr = e0 + te + rr(0.5, 1.1) * k;
    }
    // heartbeat: frame() runs the beat (F[BEAT]) for the pulse on screen; each one is scheduled here just before it lands
    const rate = 0.9 + 1.45 * fear, nb1 = floor(F[BEAT]) + 1, due = (nb1 - F[BEAT]) / rate;
    if (nb1 !== nBeat && due < 0.16) {
      nBeat = nb1; const hv = 0.05 + 0.5 * fear;
      play(heart, t + due, 62, 36, 0.16, hv, 0.012, 0); play(heart, t + due + 0.3 / rate, 74, 44, 0.13, hv * 0.7, 0.012, 0);
    }
    if (t > tBox) { // one or two notes from the music box, each sagging as the spring gives out
      const f = 880 * pow(2, (BOX[bx++ % 9] + rr(-0.35, 0.1)) / 12); play(box, t, f, f * 0.985, 4, rr(0.012, 0.024), 0.004);
      tBox = t + (rnd() < 0.45 ? rr(0.5, 0.9) : rr(8, 26));
    }
    if (t > tCall) { // the leviathan: two or three long falling notes, far off, or shaking the water when it is near
      const k = sstep(90, 18, lev); let tt = t;
      for (let n = 2 + rnd() * 2 | 0; n--;) { const f = rr(38, 58), d = rr(2.6, 4.6); play(call, tt, f, f * rr(0.62, 0.85), d, 0.05 + 0.3 * k, d * 0.35); play(call, tt + 0.1, f * 2.02, f * 1.5, d, 0.02 + 0.1 * k, d * 0.4); tt += d * 0.8; }
      tCall = tt + mix(rr(35, 80), rr(5, 9), k);
    }
    if (t > tGr) { // the wreck's timbers and iron, louder near it
      const k = sstep(75, 15, hypot(F[CX] - 59.5, F[CY] + 23, F[CZ] - 6)), f = rr(46, 95), d = rr(1.8, 4.5);
      play(groan, t, f, f * rr(0.8, 1.12), d, 0.02 + 0.07 * k, d * 0.5); play(groan, t + rr(0, 0.4), f * 1.498, f * 1.498 * rr(0.85, 1.05), d, 0.012 + 0.04 * k, d * 0.6);
      tGr = t + rr(18, 55) * (1 - 0.6 * k);
    }
    if (t > tWh) { // a whispered phrase at one ear: more of them in the dark, and when they are close
      const g = wh.gain; let tt = t; whP.pan.setValueAtTime(rnd() < 0.5 ? rr(-1, -0.5) : rr(0.5, 1), t);
      for (let n = 3 + rnd() * 5 | 0; n--;) {
        const d = rr(0.09, 0.26);
        wh1.frequency.setValueAtTime(rr(320, 900), tt); wh2.frequency.setValueAtTime(rr(1300, 2900), tt);
        g.setValueAtTime(0, tt); g.linearRampToValueAtTime(rr(0.05, 0.12) * (0.5 + fear), tt + d * 0.3); g.linearRampToValueAtTime(0, tt + d);
        tt += d + rr(0.01, 0.12);
      }
      tWh = tt + rr(14, 45) * (F[LAMP] < 0.2 ? 0.3 : 1) * (1 - 0.7 * fear);
    }
    // the lamp going dark with something near: a breath of noise and a cluster, as if the dark itself moved
    if (F[LAMP] < 0.2 && wasLamp >= 0.2 && fear > 0.15) for (let i = 0; i < 3; i++) play(blow, t, 110 * pow(1.06, i * 7) * rr(0.98, 1.02), 70 + i * 9, 0.5, 0.05 * fear, 0.25);
    wasLamp = F[LAMP];
    // taken: everything drops away under one blow
    if (F[TAKE] && !wasTake) {
      for (let i = 0; i < 4; i++) play(blow, t, [88, 93.2, 124.5, 186][i] * rr(0.99, 1.01), [24, 30, 41, 52][i], 2.6, 0.22, 0.02, rr(-0.4, 0.4));
      play(heart, t, 90, 22, 1.6, 0.9, 0.01, 0);
      out.gain.setValueAtTime(muted ? 0 : VOL, t + 0.6); out.gain.linearRampToValueAtTime(muted ? 0 : VOL * 0.25, t + 1.6); out.gain.linearRampToValueAtTime(muted ? 0 : VOL, t + 3.6);
    }
    wasTake = F[TAKE];
  };
}
// called on every click / key / touch: builds the graph once and resumes it when the browser allows
function sound() {
  if (!AC) { AC = new AudioContext({ latencyHint: 'playback' }); setInterval(mkSound(AC), 100); }
  if (AC.state === 'suspended' && !document.hidden) AC.resume();
}
const mute = () => { muted = !muted; OUT.gain.cancelScheduledValues(AC.currentTime); OUT.gain.setTargetAtTime(muted ? 0 : VOL, AC.currentTime, 0.08); };
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });
