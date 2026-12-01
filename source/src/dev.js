// ============================================================================
// development tools: only in dev.html (npm run build:dev), never in index.html
// ============================================================================
//   P    fly the camera along the scripted path (FLY in main.js), one minute through the whole world
//   B    the same flight as a benchmark: the resolution stays fixed, every frame is timed, the result is shown at the end
//   P, B or 1-6 during a flight stop it
//   window.dev, for scripted screenshots and tests: at(x, y, z, tx, ty, tz) puts the camera somewhere, time(t) sets
//   the clock, hold() stops the resolution and the lamp from changing, wake() stands one of the Drowned somewhere,
//   step(dt, n) runs the lamp and the Drowned for n ticks without drawing, state() reports where everything is
{
  const LOGN = 1 << 16, logFrame = new Float32Array(LOGN), logGpu = new Float32Array(LOGN);
  let flying = false, bench = false, steady = false, last = 0, nFrame = 0, nGpu = 0;
  const stop = () => { flying = bench = false; dynT = 0; };
  const report = () => {
    const st = (a, n) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); let sum = 0; for (const v of s) sum += v; return { n, avg: sum / n, p99: s[min(n - 1, floor(n * 0.99))], max: s[n - 1] }; };
    const fm = (o) => `avg ${o.avg.toFixed(2)}  p99 ${o.p99.toFixed(2)}  max ${o.max.toFixed(2)} ms`;
    const f = st(logFrame, nFrame);
    info.textContent = `Fly-through ${W}x${H}, ${f.n} frames\nframe  ${fm(f)}\nGPU    ${nGpu ? fm(st(logGpu, nGpu)) : 'timestamp-query unavailable'}`;
  };
  // hold() keeps the lamp from flickering, whatever is near
  const flick = lamp;
  lamp = (dt) => { flick(dt); if (steady) { F[FLK] = 0; F[FLN] = 1e9; F[LAMP] = F[TAKE] ? 0 : lampOn * 0.96; } };
  // frame() moves the free camera and then calls render(): step in between and put the camera on the path instead
  const draw = render;
  render = () => {
    if (flying) {
      const dtr = F[LAST] - last; last = F[LAST];
      F[FLT] += min(dtr / 1000, 0.1); flyAt();
      if (bench) { if (nFrame < LOGN) logFrame[nFrame++] = dtr; if (F[GPU] > 0 && nGpu < LOGN) logGpu[nGpu++] = F[GPU]; }
      if (F[FLT] >= FLYT) { if (bench) report(); stop(); }
    }
    draw();
  };
  addEventListener('keydown', (e) => {
    if (menu || e.repeat) return;
    if (e.code === 'KeyP' || e.code === 'KeyB') {
      if (flying) stop();
      else {
        flying = true; bench = e.code === 'KeyB'; F[FLT] = 0; last = F[LAST]; nFrame = nGpu = 0;
        // a benchmark hides the stats line and holds the resolution: dynT at -Infinity keeps frame() from tuning it
        if (bench) { hud = false; info.textContent = ''; dynT = -Infinity; }
      }
    } else if (/Digit[1-6]/.test(e.code)) stop();
  });
  window.dev = {
    at: (...a) => { lookAt(...a); lamp(0); }, time: (t) => { F[TIME] = t; }, hold: (v = true) => { dynT = v ? -Infinity : 0; steady = v; }, lamp: (v) => { lampOn = v; },
    wake: (i, x, z, yaw, reach) => { DA[i] = 1; DR[i * 4] = x; DR[i * 4 + 1] = ground(x, z) - 0.07; DR[i * 4 + 2] = z; DR[i * 4 + 3] = yaw; DP[i] = reach; },
    step: (dt, n) => { for (let i = 0; i < n; i++) { F[TIME] += dt; lamp(dt); haunt(dt); } }, take: () => { F[TAKE] = 1e-3; }, flicker: (s) => { F[FLK] = F[TIME] + s; },
    ground, mkSound, F, done: () => Q.onSubmittedWorkDone(),
    state: () => ({ cam: [F[CX], F[CY], F[CZ]], fear: F[FEAR], lamp: F[LAMP], lev: F[LEVD], take: F[TAKE], time: F[TIME], drowned: Array.from(DR), awake: Array.from(DA), reach: Array.from(DP), poses: POSES, pix, det, W, H }),
  };
}
