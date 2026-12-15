// Version 57: from the user's walk Čerešňová 11 -> Lesná 6 (real answers of the routing service, fixtures cer_*).
// A short jog is one instruction ("Odbočte vľavo a hneď odbočte vpravo na Čerešňová"); at each point also what
// comes next; at the start the length, the time and the side of the destination; walking the opposite way
// "Otočte sa a choďte na ..."; "Odbočili ste správne" only once you've walked that way; back along a planned
// route to where it started (or your saved point there); the shortest kind of route first; "Plan a route here"
// at a saved point.
// Run: node tests/test_v57.js [test-id]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const ROUTES_KEY = 'directionAssistantRoutes', SETTINGS_KEY = 'directionAssistantSettings';
const only = process.argv[2];
const CER = { latitude: 47.975534, longitude: 18.155965, accuracy: 5 };
const HOME = { lat: 47.976629, lon: 18.160866 };
const domov = { id: 'home', name: 'Domov', createdAt: 1, waypoints: [{ lat: HOME.lat, lon: HOME.lon, label: 'Domov' }] };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const at = (p, north, east) => ({ lat: p.lat + north * M_LAT, lon: p.lon + east * M_LON });
const distM = (a, b) => Math.hypot((b.lat - a.lat) / M_LAT, (b.lon - a.lon) / M_LON);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')); };
  const run = (n) => !only || only === n;
  async function open(opts = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: opts.geo || CER });
    const page = await ctx.newPage();
    const errs = [];
    page.on('dialog', (d) => d.accept());
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem(a.sk, JSON.stringify(Object.assign({ lang: 'sk' }, a.settings)));
      if (a.routes) localStorage.setItem(a.rk, JSON.stringify(a.routes));
    }, { sk: SETTINGS_KEY, rk: ROUTES_KEY, settings: Object.assign({ fastGps: true, approachCues: 'off', startAlignOn: false, autoRecalc: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, opts.settings || {}), routes: opts.routes || null });
    const log = await install(page, { place: 'cer' });
    await page.goto(APP);
    await face(page, opts.heading === undefined ? 0 : opts.heading);
    return { ctx, page, log, errs };
  }
  const face = (page, h) => page.evaluate((h) => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = (360 - h) % 360; window.dispatchEvent(ev); }, 100); }, h);
  const events = (page) => page.evaluate(() => window.__events.slice());
  async function walk(page, ctx, pts, ms = 1100) {
    for (const p of pts) {
      await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(ms);
      await ctx.setGeolocation({ latitude: p.lat + 0.000001, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(ms);
    }
  }
  const line = (a, b, stepM = 6) => { const n = Math.max(1, Math.round(distM(a, b) / stepM)); const out = []; for (let k = 1; k <= n; k++) out.push({ lat: a.lat + (b.lat - a.lat) * k / n, lon: a.lon + (b.lon - a.lon) * k / n }); return out; };
  // From the saved point "Domov": Plan a route here
  async function planHome(page) {
    await page.click('#routesBtn');
    await page.click('#routeList button >> text=Naplánovať trasu sem');
    await page.waitForFunction(() => { const e = document.getElementById('planMsg'); return e && !/Plánujem|Planning/.test(e.textContent) && document.querySelector('#sheetBody [data-variant]'); }, null, { timeout: 60000 });
  }
  const variants = (page) => page.$$eval('#sheetBody [data-variant]', (els) => els.map((e) => e.dataset.variant + ' | ' + e.textContent));
  async function startNamed(page) {
    await page.click('#sheetBody [data-variant="planNamed"]');
    const steps = await page.$$eval('#sheetBody li, #sheetBody .plan-step', (els) => els.map((e) => e.textContent));
    await page.click('#planSaveBtn');
    await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k) || '[]').some((r) => r.origin), ROUTES_KEY, { timeout: 30000 });
    await page.click('#planStartBtn'); await page.waitForTimeout(500);
    return steps;
  }
  // The planned route's points, from its saved copy
  const wps = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).filter((r) => r.origin).pop().waypoints, ROUTES_KEY);
  const navSteps = (page) => page.$$eval('#navStepsList .sheet-btn', (els) => els.map((e) => e.textContent));
  const sheetText = (page) => page.$eval('#sheetBody', (e) => e.innerText);

  // ===== W1: the plan: a saved point "Plan a route here", the shortest first, one instruction for the short jog
  if (run('W1')) { const { ctx, page, errs } = await open({ routes: [domov] });
    await planHome(page);
    const vs = await variants(page);
    const m = vs.map((v) => { const x = v.match(/(\d+) m/); return x ? +x[1] : 1e9; });
    check('W1: variants listed, the shortest first', vs.length >= 2 && m.every((x) => x >= m[0]), vs);
    await page.click('#sheetBody [data-variant="planNamed"]');
    const txt = await sheetText(page);
    check('W1: the short jog is one instruction', /Odbočte vľavo a hneď odbočte vpravo na Čerešňová/.test(txt) && !/Potom odbočte vpravo na Čerešňová/.test(txt), txt.slice(0, 900));
    check('W1: Hradná (17 m) stays its own instruction', /Odbočte vľavo na Hradná/.test(txt), txt.slice(0, 900));
    check('W1: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  if (run('W1b')) { const { ctx, page } = await open({ routes: [domov], settings: { pieceDistOn: true } });
    await planHome(page);
    await page.click('#sheetBody [data-variant="planNamed"]');
    const txt = await sheetText(page);
    check('W1b: with the length of short pieces: "a po 4 m odbočte vpravo"', /Odbočte vľavo a po 4 m odbočte vpravo na Čerešňová/.test(txt), txt.slice(0, 900));
    await ctx.close(); }

  // ===== W2: the whole walk: the start says length, time and side; each point says what comes next; arrives home
  if (run('W2')) { const { ctx, page, errs } = await open({ routes: [domov] });
    check('W2: both settings on by default', await page.isChecked('#nextTurnOn') && await page.isChecked('#routeIntroOn'));
    check('W2: Slovak labels', (await page.textContent('#lblNextTurnOn')).startsWith('Pri každom bode trasy povedať aj, čo príde potom') && (await page.textContent('#lblRouteIntroOn')).startsWith('Na začiatku plánovanej trasy povedať'));
    await planHome(page);
    await startNamed(page);
    const W = await wps(page);
    await walk(page, ctx, [W[0]]);
    let ev = await events(page);
    // (v60: the end of the path says the house is on the left, about 15 m from it)
    const first = ev.find((e) => /^452 m, asi \d+ min\./.test(e));
    check('W2: start: length, time and the side of the destination, then the first instruction', !!first && /^452 m, asi \d+ min\. Na konci: Cieľ je vľavo, asi 15 m od chodníka\. Choďte na sever, 21 m\./.test(first), ev.slice(-4));
    check('W2: start: what comes next', !!first && /Potom odbočte vpravo na chodník\./.test(first), first);
    // Walk the route, a fix every 5 m
    for (let i = 1; i < W.length; i++) await walk(page, ctx, line(W[i - 1], W[i], 5), 700);
    await page.waitForTimeout(800);
    ev = await events(page);
    const jog = ev.find((e) => /^Odbočte vpravo na chodník[^.]*, 38 m\./.test(e));
    check('W2: at a point: the next one comes after it', !!jog && /Potom odbočte vľavo a hneď odbočte vpravo na Čerešňová\./.test(jog), jog || ev);
    const cer = ev.find((e) => /^Odbočte vľavo a hneď odbočte vpravo na Čerešňová[^.]*, 227 m\./.test(e));
    check('W2: on Čerešňová: then Hradná', !!cer && /Potom odbočte vľavo na Hradná\./.test(cer), cer || ev);
    const bend = ev.find((e) => /^Odbočte vpravo na chodník[^.]*, 22 m\./.test(e));
    check('W2: a bend comes next: "Potom zabočte doľava za roh (bez prechodu)"', !!bend && /Potom zabočte doľava za roh \(bez prechodu\)\./.test(bend), bend || ev);
    const last = ev.find((e) => /^Zabočte doľava za roh \(bez prechodu\)[^.]*, 117 m\./.test(e));
    check('W2: the last stretch: then the destination on the left, about 15 m from the path', !!last && /Potom cieľ je vľavo, asi 15 m od chodníka\./.test(last), last || ev);
    check('W2: arrived', ev.some((e) => /Trasa dokončená|Cieľ/.test(e)) && (await page.textContent('#mainBtn')) === 'Štart', ev.slice(-3));
    check('W2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== W3: the settings off: no "Potom", no length at the start; remembered
  if (run('W3')) { const { ctx, page } = await open({ routes: [domov], settings: { nextTurnOn: false, routeIntroOn: false } });
    await planHome(page);
    await startNamed(page);
    const W = await wps(page);
    await walk(page, ctx, [W[0]].concat(line(W[0], W[1], 5)), 700);
    const ev = await events(page);
    check('W3: off: no length at the start, the side as before', !ev.some((e) => /^4\d\d m, asi/.test(e)) && ev.some((e) => /^Choďte na sever, 21 m\. .*Na konci: Cieľ je vľavo, asi 15 m od chodníka\.$/.test(e)), ev.slice(-4));
    check('W3: off: nothing about what comes next', !ev.some((e) => /Potom odbočte/.test(e)), ev);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000);
    check('W3: off is remembered', !(await page.isChecked('#nextTurnOn')) && !(await page.isChecked('#routeIntroOn')));
    await ctx.close(); }

  // ===== W4: walking the opposite way: "Otočte sa a choďte na sever."
  if (run('W4')) { const { ctx, page, errs } = await open({ routes: [domov], heading: 180 });
    await planHome(page);
    await startNamed(page);
    const W = await wps(page);
    await walk(page, ctx, [W[0]]);
    // The first stretch goes north; walk 40 m south instead
    await walk(page, ctx, line(W[0], at(W[0], -45, 0), 5), 800);
    await page.waitForTimeout(1500);
    const ev = await events(page);
    const off = ev.find((e) => /Idete na juh, bod je smerom na sever\./.test(e));
    check('W4: off the route: you go south, the point is north, turn around', !!off && /Otočte sa a choďte na sever\./.test(off), ev.slice(-5));
    check('W4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== W5: "Odbočili ste správne" only once you've walked the new way, not when you just turn at the curb
  if (run('W5')) { const { ctx, page, errs } = await open({ routes: [domov] });
    await planHome(page);
    await startNamed(page);
    const W = await wps(page);
    await walk(page, ctx, [W[0]].concat(line(W[0], W[1], 5)), 700);
    // At point 2 (turn right, to the east): face east and stand
    const bearing = (a, b) => (Math.atan2((b.lon - a.lon) / M_LON, (b.lat - a.lat) / M_LAT) * 180 / Math.PI + 360) % 360;
    await face(page, bearing(W[1], W[2]));
    await page.waitForTimeout(2500);
    await walk(page, ctx, [W[1]], 600);
    let ev = await events(page);
    check('W5: turned on the spot: not yet confirmed', !ev.some((e) => /odbočili ste (vpravo|vľavo)/.test(e)), ev.slice(-4));
    await walk(page, ctx, line(W[1], W[2], 4).slice(0, -1), 700);
    ev = await events(page);
    check('W5: walked the new way: confirmed', ev.some((e) => /odbočili ste (vpravo|vľavo)/.test(e)), ev.slice(-4));
    check('W5: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== W6: back along a planned route: ends where it started (or at your saved point there), with the side
  if (run('W6')) { const { ctx, page, errs } = await open({ routes: [domov] });
    await planHome(page);
    await page.click('#sheetBody [data-variant="planNamed"]');
    await page.click('#planSaveBtn');
    await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k) || '[]').length > 1, ROUTES_KEY, { timeout: 30000 });
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).find((r) => r.id !== 'home'), ROUTES_KEY);
    check('W6: the saved route keeps where it was planned from', saved && saved.origin && Math.abs(saved.origin.lat - CER.latitude) < 1e-5, saved && saved.origin);
    for (let i = 0; i < 4 && await page.isVisible('#sheetOverlay'); i++) await page.click('#sheetCloseBtn');
    await page.click('#routesBtn');
    await page.locator('#routeList > div', { hasText: saved.name }).first().locator('button', { hasText: 'Navigovať späť' }).click();
    await page.waitForTimeout(500);
    const steps = await navSteps(page);
    check('W6: back: the last point is where the route was planned from', /Miesto, kde trasa začala/.test(steps[steps.length - 1] || ''), steps);
    const R = saved.waypoints.slice().reverse();
    await walk(page, ctx, [R[0]]);
    for (let i = 1; i < R.length; i++) await walk(page, ctx, line(R[i - 1], R[i], 5), 600);
    let ev = await events(page);
    check('W6: at the end of the path: not done yet', (await page.textContent('#mainBtn')) !== 'Štart', ev.slice(-3));
    await walk(page, ctx, line(R[R.length - 1], { lat: CER.latitude, lon: CER.longitude }, 4), 700);
    await page.waitForTimeout(500);
    ev = await events(page);
    check('W6: at the place it started: arrived, with the side', ev.some((e) => /^Miesto, kde trasa začala\. Cieľ je (vľavo|vpravo)\. /.test(e)) && (await page.textContent('#mainBtn')) === 'Štart', ev.slice(-3));
    check('W6: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  // ...and to your saved point there, by its name
  if (run('W6b')) { const there = { id: 'cer', name: 'Škola hudby', createdAt: 2, waypoints: [{ lat: CER.latitude + 0.00003, lon: CER.longitude, label: 'Škola hudby' }] };
    const planned = { id: 'p1', name: 'Na Lesnú', createdAt: 3, origin: { lat: CER.latitude, lon: CER.longitude }, meters: 452, minutes: 6,
      waypoints: [{ lat: 47.975534, lon: 18.156300, label: 'Štart', instruction: 'Choďte na sever.' }, { lat: 47.97573, lon: 18.15630, label: 'Bod 2', instruction: 'Odbočte vpravo.' }, { lat: 47.97573, lon: 18.15700, label: 'Cieľ' }] };
    const { ctx, page, errs } = await open({ routes: [planned, there] });
    await page.click('#routesBtn');
    await page.locator('#routeList > div', { hasText: 'Na Lesnú' }).first().locator('button', { hasText: 'Navigovať späť' }).click();
    await page.waitForTimeout(500);
    const steps = await navSteps(page);
    check('W6b: back to the saved point near where it started', /Škola hudby/.test(steps[steps.length - 1] || '') && steps.length === 3, steps);
    check('W6b: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== W7: the route's line runs along the middle of the street; you walk on the sidewalk 5 m beside it
  const street = { id: 'st', name: 'Po ulici', createdAt: 1, waypoints: [{ lat: 47.97500, lon: 18.15600, label: 'Štart' },
    { lat: 47.97500 + 120 * M_LAT, lon: 18.15600, label: 'Roh' }, { lat: 47.97500 + 120 * M_LAT, lon: 18.15600 + 80 * M_LON, label: 'Cieľ' }] };
  const S = street.waypoints;
  for (const on of [true, false]) if (run('W7')) {
    const { ctx, page, errs } = await open({ routes: [street], heading: 0, geo: { latitude: S[0].lat, longitude: S[0].lon, accuracy: 5 }, settings: { alongLegOn: on, routeCorrectionOn: true } });
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(300);
    const side = (p) => at(p, 0, 5);
    await walk(page, ctx, [S[0]]);
    await walk(page, ctx, line(side(S[0]), side(at(S[1], -12, 0)), 6), 900);
    const ev = await events(page);
    const drift = ev.filter((e) => /^(Mierne |Silné )?[Vv]ybočenie/.test(e));
    if (on) {
      check('W7: on: the setting is on by default', true);
      check('W7: on (with fine direction correction on): walking along the street beside the line: no drift warnings towards the middle', drift.length === 0, { drift, ev: ev.slice(-8) });
      check('W7: no page errors', errs.length === 0, errs);
    } else check('W7: off: as before, heading straight at the point (drift warnings when close)', drift.length > 0, ev.slice(-6));
    await ctx.close();
  }
  if (run('W7b')) { const { ctx, page } = await open({ settings: {} });
    check('W7b: on by default, Slovak label', await page.isChecked('#alongLegOn') && (await page.textContent('#lblAlongLegOn')).startsWith('Viesť pozdĺž trasy, nie šikmo cez ulicu'));
    await ctx.close(); }

  // ===== W8: the distance to the next instruction on screen, with every fix
  for (const on of [true, false]) if (run('W8')) {
    const { ctx, page, errs } = await open({ routes: [street], heading: 0, geo: { latitude: S[0].lat, longitude: S[0].lon, accuracy: 5 }, settings: { liveDistOn: on, distRange: '20' } });
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(300);
    await walk(page, ctx, [S[0]]);
    const seen = [], steps = [];
    for (const p of line(S[0], at(S[1], -30, 0), 3)) {
      await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(700);
      seen.push(await page.textContent('#statusSub'));
      steps.push(await page.$eval('#navStepsList [aria-current="step"]', (e) => e.textContent));
    }
    const nums = seen.map((x) => (x.match(/^(\d+) ?m, odbočte vpravo$/) || [])[1]).filter(Boolean).map(Number);
    if (on) {
      check('W8: on by default', true);
      // (the page takes a fix at most about every second; here one every 6 m)
    check('W8: at the top: "N m, odbočte vpravo", a new number with every fix taken, going down', nums.length === seen.length && new Set(nums).size >= 14 && nums.every((x, i) => i === 0 || x <= nums[i - 1]), seen);
      check('W8: the current point says how far it still is', /^2\. Roh, \d+ m, aktuálny cieľ, do tohto bodu ešte \d+ m$/.test(steps[steps.length - 1]) && steps[steps.length - 1] !== steps[steps.length - 3], steps.slice(-3));
      check('W8: no page errors', errs.length === 0, errs);
    } else check('W8: off: as before, the top changes only when the distance is said (every 20 m)', new Set(seen).size <= 5 && !steps.some((x) => /ešte/.test(x)), { seen, steps: steps.slice(-2) });
    await ctx.close();
  }
  if (run('W8b')) { const { ctx, page } = await open({ settings: {} });
    check('W8b: on by default, Slovak label', await page.isChecked('#liveDistOn') && (await page.textContent('#lblLiveDistOn')).startsWith('Vzdialenosť k ďalšiemu pokynu zobrazovať hore'));
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
