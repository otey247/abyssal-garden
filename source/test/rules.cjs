// Tests of the rules, against the real code in dev.html:   node test/rules.cjs      (see browser.cjs for what it needs)
//   1. the Drowned: still while watched, walking when not, arms up when close, lunging in a flicker, taking the
//      diver on contact, and everything reset afterwards
//   2. the leviathan comes through the main canyon once a loop
//   3. the sound: a minute of the real audio graph rendered offline (calm, fear rising, the leviathan passing, a
//      flicker, being taken) must not error, clip or go silent
// Nothing is drawn: window.dev.step() runs the game logic alone, so this takes a minute even without a graphics card.
const { open } = require('./browser.cjs');

(async () => {
  const { page, errors, close } = await open({ width: 640, height: 360 });
  const fails = [], check = (name, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}  ${JSON.stringify(got)}`); if (!ok) fails.push(name); };

  const r = await page.evaluate(() => {
    const d = window.dev, S = () => d.state(), dist = (i) => { const s = S(); return Math.hypot(s.drowned[i * 4] - s.cam[0], s.drowned[i * 4 + 2] - s.cam[2]); };
    const P = S().poses[0], l = Math.hypot(P[3] - P[0], P[5] - P[2]), ux = (P[3] - P[0]) / l, uz = (P[5] - P[2]) / l, out = { count: S().drowned.length / 4 };
    const look = (s) => d.at(P[0], P[1], P[2], P[0] + s * ux * 10, P[1], P[2] + s * uz * 10);
    const N = 20; // one of the scattered ones, stood 12 m in front of the first viewpoint
    d.hold(false); // the lamp is free to fail again
    look(1); d.wake(N, P[0] + ux * 12, P[2] + uz * 12, 0, 0);
    let a = dist(N); d.step(1 / 60, 300); out.watched = [a, dist(N)];
    look(-1); d.step(1 / 60, 120); out.unwatched = [dist(N), S().reach[N], S().fear];
    look(1); a = dist(N); d.step(1 / 60, 120); out.watchedAgain = [a, dist(N)];
    d.flicker(0.4); a = dist(N); d.step(1 / 60, 40); out.flicker = [a, dist(N)];
    look(-1); let n = 0; while (!S().take && n++ < 3000) d.step(1 / 60, 1);
    out.taken = [n / 60, dist(N)];
    d.step(1 / 60, 60); out.taking = [S().take, S().lamp];
    look(1); d.step(1 / 60, 200); const s = S();
    out.after = { take: s.take, awake: s.awake.reduce((x, y) => x + y, 0), moved: Math.hypot(s.cam[0] - P[0], s.cam[1] - P[1], s.cam[2] - P[2]), fear: s.fear };
    let best = 1e9, t0 = s.time, at = 0; for (let i = 0; i < 1500; i++) { d.step(0.1, 1); const v = S().lev; if (v < best) { best = v; at = S().time - t0; } }
    out.leviathan = [best, at];
    return out;
  });
  const near = (x, y, e = 1e-3) => Math.abs(x - y) < e;
  check('there are 31 of the Drowned', r.count === 31, r.count);
  check('watched for 5 s: it does not move', near(...r.watched), r.watched);
  check('not watched for 2 s: it walks 4.6 m closer', near(r.watched[1] - r.unwatched[0], 4.6, 0.1), r.unwatched[0]);
  check('inside 9 m its arms are up, and the diver is afraid', r.unwatched[1] === 1 && r.unwatched[2] > 0.5, r.unwatched.slice(1));
  check('watched again: it stops', near(...r.watchedAgain), r.watchedAgain);
  check('the lamp out for 0.4 s: it lunges, though watched', r.flicker[0] - r.flicker[1] > 1.4, r.flicker);
  check('left unwatched, it reaches the diver', r.taken[0] < 10 && r.taken[1] < 1.15, r.taken);
  check('being taken: the lamp is dead', r.taking[0] > 0 && r.taking[1] === 0, r.taking);
  check('afterwards: back at the first viewpoint, all of them asleep, no fear', r.after.take === 0 && r.after.awake === 0 && r.after.moved < 1e-6 && r.after.fear < 0.05, r.after);
  check('the leviathan passes within 25 m of the first viewpoint', r.leviathan[0] < 25, r.leviathan);

  const au = await page.evaluate(async () => {
    const d = window.dev, F = d.F, sr = 44100, secs = 60, ac = new OfflineAudioContext(2, sr * secs, sr), tick = d.mkSound(ac);
    // the 10 Hz timer by hand, feeding it the state frame() would: F[28] lamp, 29 fear, 30 taken, 33 heartbeat, 34 leviathan
    for (let i = 1; i < secs * 10; i++) ac.suspend(i / 10).then(() => {
      const t = i / 10;
      F[29] = t < 20 ? 0 : t < 40 ? Math.min((t - 20) / 8, 1) : 0.3; F[33] += 0.1 * (0.9 + 1.45 * F[29]);
      F[34] = t > 30 && t < 40 ? 15 : 200; F[28] = t > 25 && t < 25.5 ? 0 : 1; F[30] = t > 48 && t < 51 ? t - 48 : 0;
      tick(); ac.resume();
    });
    const buf = await ac.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)], rms = [];
    let peak = 0, bad = 0;
    for (let s = 0; s < secs; s += 5) { let sum = 0; for (let i = s * sr; i < (s + 5) * sr; i++) for (const c of ch) { const v = c[i]; if (!(v === v)) bad++; sum += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); } rms.push(+(10 * Math.log10(sum / (10 * sr) + 1e-12)).toFixed(1)); }
    return { rms, peak: +(20 * Math.log10(peak + 1e-9)).toFixed(1), bad };
  });
  console.log('sound, RMS per 5 s (dB):', au.rms.join(' '), '| peak', au.peak, 'dB');
  check('sound: no NaN, peak under 0 dBFS', au.bad === 0 && au.peak < 0, au.peak);
  check('sound: never silent, never louder than -10 dB RMS', Math.min(...au.rms) > -40 && Math.max(...au.rms) < -10, [Math.min(...au.rms), Math.max(...au.rms)]);
  check('sound: fear and the leviathan make it louder than calm', au.rms[7] > au.rms[3] + 1, [au.rms[3], au.rms[7]]);
  check('no errors or warnings in the console', errors.length === 0, errors.length);
  await close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
