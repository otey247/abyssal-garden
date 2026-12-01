// Shared by rules.cjs and shots.cjs: serves ../../dev.html on localhost (WebGPU needs a secure context) and opens it
// in Playwright's Chromium.
//
// Needs Playwright and its Chromium, which are not dependencies of the build:
//   npm install --no-save playwright && npx playwright install chromium
// and dev.html:   npm run build:dev
//
// With a graphics card, run with HEADED=1. Without one (CI, containers) the default flags fall back to SwiftShader,
// Chrome's software renderer: everything works, but one frame takes tens of seconds.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');

exports.open = async ({ level = 2, width = 960, height = 540, gate = false } = {}) => {
  const file = path.join(__dirname, '..', '..', 'dev.html');
  if (!fs.existsSync(file)) throw new Error('dev.html not found: run "npm run build:dev" first');
  const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }); r.end(fs.readFileSync(file)); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({
    headless: !process.env.HEADED,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--mute-audio', ...(process.env.HEADED ? [] : ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader'])],
  });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  // detail level; and requestAnimationFrame behind a gate, so a script decides how many frames are drawn:
  // __go(n) lets n more through
  await ctx.addInitScript(([lv, gate]) => {
    try { localStorage.grave = lv; } catch {}
    const raf = window.requestAnimationFrame.bind(window); let held = [];
    window.__n = 0; window.__budget = gate ? 1e9 : Infinity;
    window.requestAnimationFrame = (cb) => raf((t) => { if (window.__budget <= 0) { held.push(cb); return; } window.__budget--; window.__n++; cb(t); });
    window.__go = (k) => { window.__budget = k; const h = held; held = []; for (const cb of h) window.requestAnimationFrame(cb); };
  }, [String(level), gate]);
  const page = await ctx.newPage(), errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { errors.push(m.text()); console.log(`[${m.type()}]`, m.text().slice(0, 600)); } });
  page.on('pageerror', (e) => { errors.push(e.message); console.log('[page error]', e.message.slice(0, 600)); });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => document.body.className === 'm' || document.body.className.includes('e'), null, { timeout: 30 * 60e3 });
  if ((await page.evaluate(() => document.body.className)).includes('e')) throw new Error('the page failed to start: ' + await page.evaluate(() => document.getElementById('s').textContent));
  console.log(`world built in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // leave the menu with the frame loop stopped; hold the resolution and the lamp steady
  await page.evaluate(() => { window.__budget = 0; document.getElementById('d').click(); window.dev.hold(); });
  await page.addStyleTag({ content: 'canvas{transition:none!important}' });
  return { page, errors, close: async () => { await browser.close(); server.close(); } };
};
