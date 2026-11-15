// Screenshots of dev.html:   node test/shots.cjs [out dir] [level 0-2] [width] [height]      (see browser.cjs)
// With no arguments: the seven pictures in the README, at High detail and 1600x900, into ../.github/screenshots.
// SHOTS below is the script: each step is a camera placement (which draws a frame and saves it under that name) or
// a call into window.dev. Without a graphics card a High-detail frame takes minutes.
const fs = require('node:fs'), path = require('node:path');
const { open } = require('./browser.cjs');
const [out = path.join(__dirname, '..', '..', '.github', 'screenshots'), level = '0', width = '1600', height = '900'] = process.argv.slice(2);

// pose: one of the six viewpoints. rel: [viewpoint, forward, right, up] for the camera, then the same for what it
// looks at, in metres from that viewpoint along its heading. run: code for window.dev (d), on its own or (with a
// name) once the camera is in place.
const SHOTS = [
  { name: 'the-hand', pose: 1 },
  { name: 'wreck', pose: 2 },
  { name: 'whale-fall', pose: 5 },
  // in the hollow, the one of the ring nearest the camera has turned round
  { name: 'red-hollow', rel: [6, 9, 0, 0.6, 21.8, -4.2, 3.2], run: `const s = d.state(), D = s.drowned, c = s.cam; let b = 0;
    for (let i = 0; i < D.length; i += 4) if (Math.hypot(D[i] - c[0], D[i + 2] - c[2]) < Math.hypot(D[b] - c[0], D[b + 2] - c[2])) b = i;
    d.wake(b / 4, D[b], D[b + 2], Math.atan2(c[0] - D[b], c[2] - D[b + 2]), 1)` },
  { run: 'd.lamp(0)' }, { name: 'eyes', pose: 4 }, { run: 'd.lamp(1)' },
  // the leviathan is over the hand 49 s into its loop
  { run: 'd.time(49.2)' }, { name: 'leviathan', rel: [1, 0, 0, 0, 10, 0, 7] },
  // two of the Drowned stood in front of the first viewpoint: one reaching at 3 m, one standing behind it
  { run: 'd.time(70); d.wake(25, 7.95, 4.5, 0.687, 1); d.wake(26, 2.04, 3.9, 1.2, 0)' }, { name: 'the-drowned', rel: [1, 0, 0, 0.2, 10, 0, 0.1] },
];

(async () => {
  const { page, close } = await open({ level: +level, width: +width, height: +height, gate: true });
  fs.mkdirSync(out, { recursive: true });
  for (const s of SHOTS) {
    if (s.run && !s.name) { await page.evaluate(`{ const d = window.dev; ${s.run} }`); continue; }
    await page.evaluate((s) => {
      const d = window.dev, P = d.state().poses;
      if (s.pose) return d.at(...P[s.pose - 1]);
      const [n, f, r, u, tf, tr, tu] = s.rel, p = P[n - 1]; let fx = p[3] - p[0], fz = p[5] - p[2]; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
      const q = (f, r, u) => [p[0] + fx * f - fz * r, p[1] + u, p[2] + fz * f + fx * r];
      d.at(...q(f, r, u), ...q(tf, tr, tu));
    }, s);
    if (s.run) await page.evaluate(`{ const d = window.dev; ${s.run} }`);
    const t0 = Date.now(), n0 = await page.evaluate(() => window.__n);
    await page.evaluate(() => window.__go(1));
    await page.waitForFunction((n) => window.__n > n, n0, { timeout: 30 * 60e3, polling: 250 });
    await page.evaluate(() => window.dev.done());
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(out, s.name + '.jpg'), type: 'jpeg', quality: 90, timeout: 10 * 60e3 });
    console.log(`${s.name}.jpg  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  await close();
})().catch((e) => { console.error(e); process.exit(1); });
