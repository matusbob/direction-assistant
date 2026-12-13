// Version 53: from a walk where the route was left. Tapping a point of the route list asks before it becomes the
// target; off the route the route is recalculated by itself (setting, on); off the route and at a later point or
// the destination, the route goes on from there.
// Run: node tests/test_v53.js [test-id]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT, LESNA, NEDBALOVA } = require('./mocks.js');
const APP = 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const ROUTES_KEY = 'directionAssistantRoutes', SETTINGS_KEY = 'directionAssistantSettings';
const only = process.argv[2];
const recorded = { id: 'rec1', name: 'Domov - obchod', createdAt: 1, waypoints: [
  { lat: 47.97663, lon: 18.16087, label: 'Štart' }, { lat: 47.97720, lon: 18.16150, label: 'Vchod do parku' },
  { lat: 47.97790, lon: 18.16120, label: 'Lavička' }, { lat: 47.97840, lon: 18.16200, label: 'Cieľ' }] };
// Meters to degrees around Nové Zámky
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const at = (p, north, east) => ({ lat: p.lat + north * M_LAT, lon: p.lon + east * M_LON });
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { executablePath: '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); };
  const run = (n) => !only || only === n;
  async function open(mode = {}, opts = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: opts.geo || LESNA });
    const page = await ctx.newPage();
    const errs = [];
    page.on('dialog', (d) => { const a = (opts.dialogs || []).shift(); if (a === false) d.dismiss(); else d.accept(); });
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem(a.sk, JSON.stringify(Object.assign({ lang: 'sk' }, a.settings)));
      if (a.routes) localStorage.setItem(a.rk, JSON.stringify(a.routes));
    }, { sk: SETTINGS_KEY, rk: ROUTES_KEY, settings: Object.assign({ fastGps: true, approachCues: 'off', startAlignOn: false, nextTurnOn: false, routeIntroOn: false, liveDistOn: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, opts.settings || {}), routes: opts.routes || null });
    const log = await install(page, mode);
    await page.goto(APP);
    await face(page, opts.heading === undefined ? 45 : opts.heading);
    return { ctx, page, log, errs };
  }
  const face = (page, h) => page.evaluate((h) => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = (360 - h) % 360; window.dispatchEvent(ev); }, 100); }, h);
  const events = (page) => page.evaluate(() => window.__events.slice());
  const btns = (page, sel = '#sheetBody .sheet-btn') => page.$$eval(sel, (els) => els.map((e) => e.textContent));
  async function walk(page, ctx, pts) {
    for (const p of pts) {
      await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(1100);
      await ctx.setGeolocation({ latitude: p.lat + 0.000001, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(1100);
    }
  }
  const line = (a, b, stepM = 6) => { const d = Math.hypot((b.lat - a.lat) / M_LAT, (b.lon - a.lon) / M_LON); const n = Math.max(1, Math.round(d / stepM)); const out = []; for (let k = 1; k <= n; k++) out.push({ lat: a.lat + (b.lat - a.lat) * k / n, lon: a.lon + (b.lon - a.lon) * k / n }); return out; };
  async function openPlan(page, q, re) {
    await page.click('#searchBtn');
    await page.fill('#searchInput', q);
    await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=' + re);
    await page.click('#sheetBody .sheet-btn >> text=' + re);
    await page.click('#actPlanBtn');
    await page.waitForFunction(() => { const e = document.getElementById('planMsg'); return e && !/Plánujem|Planning/.test(e.textContent); }, null, { timeout: 60000 });
  }
  const variants = (page) => page.$$eval('#sheetBody [data-variant]', (els) => els.map((e) => e.dataset.variant + ' | ' + e.textContent));
  const startRecorded = async (page) => { await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(300); };


  const last = async (page, n = 4) => (await events(page)).slice(-n);
  const S = recorded.waypoints;

  // ===== Q1: off the route and at the destination: the route ends there (the user's walk: another way home)
  if (run('Q1')) { const { ctx, page, errs } = await open({}, { routes: [recorded], settings: { autoRecalc: false } });
    await startRecorded(page);
    await walk(page, ctx, [S[0]]);
    // Another way: first away from the next point (off the route), then round to the destination
    await walk(page, ctx, line(S[0], at(S[0], -30, 0)).concat(line(at(S[0], -30, 0), at(S[3], 0, 60))).concat(line(at(S[3], 0, 60), S[3])));
    await page.waitForTimeout(500);
    const ev = await events(page);
    check('Q1: it said it was off the route', ev.some((e) => /^Nie ste na trase/.test(e)), ev.slice(0, 8));
    check('Q1: at the destination: "Cieľ" and the route is done', ev.some((e) => /^Cieľ\. .*/.test(e)) && (await page.textContent('#mainBtn')) === 'Štart', ev.slice(-3));
    check('Q1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Q2: a route that comes back the same way isn't cut short when on it
  if (run('Q2')) { const loop = { id: 'loop', name: 'Tam a späť', createdAt: 1, waypoints: [S[0], S[1], S[2], { lat: S[1].lat + 0.00002, lon: S[1].lon, label: 'Vchod do parku späť' }, { lat: S[0].lat, lon: S[0].lon + 0.00002, label: 'Domov' }] };
    const { ctx, page, errs } = await open({}, { routes: [loop], settings: { autoRecalc: false } });
    await startRecorded(page);
    await walk(page, ctx, [S[0]].concat(line(S[0], S[1])));
    await page.waitForTimeout(300);
    const cur = await page.$eval('#navStepsList [aria-current="step"]', (e) => e.textContent);
    check('Q2: on the route, the point on the way back is not taken for this one', /^3\. Lavička/.test(cur), cur);
    check('Q2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Q3: recalculated by itself: my own route goes on to its nearest point
  if (run('Q3')) { const { ctx, page, errs } = await open({}, { routes: [recorded] });
    check('Q3: the setting is on by default', await page.isChecked('#autoRecalc'));
    check('Q3: Slovak label', (await page.textContent('label[for="autoRecalc"]')).startsWith('Keď odídem z trasy, sama ju prepočíta'));
    await startRecorded(page);
    await walk(page, ctx, [S[0]]);
    // Off the route towards Lavička (point 3) for a while
    await walk(page, ctx, line(S[0], at(S[2], -20, -30), 5));
    await walk(page, ctx, [at(S[2], -20, -30), at(S[2], -18, -30), at(S[2], -16, -30), at(S[2], -14, -30)]);
    const ev = await events(page);
    check('Q3: goes on to the nearest point by itself', ev.some((e) => /^(Idete inou cestou\. )?Pokračujem k najbližšiemu bodu trasy: /.test(e)), ev.slice(-5));
    check('Q3: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  if (run('Q3b')) { const { ctx, page } = await open({}, { routes: [recorded], settings: { autoRecalc: false } });
    await startRecorded(page);
    await walk(page, ctx, [S[0]]);
    await walk(page, ctx, line(S[0], at(S[2], -20, -30), 5));
    await walk(page, ctx, [at(S[2], -20, -30), at(S[2], -18, -30), at(S[2], -16, -30), at(S[2], -14, -30)]);
    check('Q3b: setting off: not recalculated', !(await events(page)).some((e) => /^Pokračujem k najbližšiemu/.test(e)));
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000);
    check('Q3b: off is remembered', !(await page.isChecked('#autoRecalc')));
    await ctx.close(); }

  // ===== Q4: a planned route: a new route from where you are, by itself
  if (run('Q4')) { const { ctx, page, log, errs } = await open();
    await openPlan(page, 'G. Bethlena 30 Nové Zámky', '/Bethlena/');
    await page.click('#sheetBody [data-variant="planNamed"]');
    await page.click('#planStartBtn'); await page.waitForTimeout(500);
    const n0 = log.route.length;
    const away = at(LESNA_P(), -60, -60);
    await walk(page, ctx, line(LESNA_P(), away, 6));
    await walk(page, ctx, [away, at(away, -2, 0), at(away, -4, 0), at(away, -6, 0)]);
    await page.waitForFunction(() => window.__events.some((e) => e === 'Trasa prepočítaná.'), null, { timeout: 30000 }).catch(() => {});
    const ev = await events(page);
    check('Q4: recalculated by itself', ev.includes('Prepočítavam trasu od miesta, kde ste...') && ev.includes('Trasa prepočítaná.'), ev.slice(-6));
    check('Q4: asked once for the same kind of route', log.route.length - n0 === 1, log.route.slice(n0));
    check('Q4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Q5: tapping a point of the list asks before it becomes the target
  if (run('Q5')) { const opts = { routes: [recorded], settings: { autoRecalc: false }, dialogs: [false, true] };
    const { ctx, page, errs } = await open({}, opts);
    await startRecorded(page);
    await walk(page, ctx, [S[0]]);
    const before = await page.$eval('#navStepsList [aria-current="step"]', (e) => e.textContent);
    let asked = null; page.once('dialog', (d) => { asked = d.message(); });
    await page.click('#navStepsList .sheet-btn >> nth=3'); await page.waitForTimeout(300);
    check('Q5: it asks', /^Navigovať odteraz k bodu „Cieľ“ \(\d+ m odtiaľto\)\? Zrušiť: navigácia pokračuje ako doteraz\.$/.test(asked || ''), asked);
    check('Q5: cancelled: the target stays', (await page.$eval('#navStepsList [aria-current="step"]', (e) => e.textContent)) === before, before);
    await page.click('#navStepsList .sheet-btn >> nth=3'); await page.waitForTimeout(300);
    const cur = await page.$eval('#navStepsList [aria-current="step"]', (e) => e.textContent);
    check('Q5: confirmed: Cieľ is the target', /^4\. Cieľ/.test(cur) && (await events(page)).includes('Nový cieľ: Cieľ.'), cur);
    check('Q5: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
function LESNA_P() { return { lat: LESNA.latitude, lon: LESNA.longitude }; }
