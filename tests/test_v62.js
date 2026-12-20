// Version 62/63: your note is always said at its point; it can also be said a chosen distance before ("Za 20 m:
// Odbočte pri bytovke."): for one point (its options during the navigation, Early in Edit route, also for a note from
// the prepared list and your own point's name) or for every note (setting, off by default).
// A pedestrian crossing that starts with a turn says which way first (found by comparing with OSRM and BRouter:
// "Odbočte vľavo a prejdite cez priechod pre chodcov cez ulicu S. H. Vajanského" on Lesná 6 -> G. Bethlena 30).
// Run: node tests/test_v62.js [N1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT, LESNA, BETHLENA } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const route = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(60, 0), { label: 'Roh' }), Object.assign(P(60, 60), { label: 'Lesná 6' })] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(o = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: O.lat, longitude: O.lon, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    const dialogs = (o.dialogs || []).slice();
    page.on('dialog', (d) => { const a = dialogs.shift(); if (a === null) d.dismiss(); else if (d.type() !== 'prompt') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, startAlignOn: false, autoRecalc: false, settingsOpen: true, voiceMode: 'off', unit: 'degrees', approachCues: 'off', showNavSteps: true }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify([a.route]));
      if (a.notes) localStorage.setItem('directionAssistantNotes', JSON.stringify(a.notes));
    }, { settings: o.settings || {}, route: o.route || route, notes: o.notes || null });
    await install(page, o.mode || {});
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  const lastEv = async (page) => (await events(page)).slice(-1)[0];
  const setGeo = (ctx, p) => ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 });
  const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes'))[0]);
  async function startRoute(page, ctx) {
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> text=/Domov/'); await page.waitForTimeout(300);
    await setGeo(ctx, P(0, 0)); await page.waitForTimeout(1200);
    await setGeo(ctx, P(3, 0)); await page.waitForTimeout(1000);
  }
  async function walkTo(page, ctx, n) { for (let k = 10; k <= n; k += 5) { await setGeo(ctx, P(k, 0)); await page.waitForTimeout(700); } }

  // ===== N1: a new note during the navigation: by default only at the point (no question); "also 20 m before" by
  // the button: said early once and again at the point
  if (run('N1')) { const { ctx, page, errs } = await open({ dialogs: ['Odbočte pri bytovke', '20'] });
    await startRoute(page, ctx);
    await page.click('#navStepsList button[data-i="1"]'); await page.waitForTimeout(300);
    await page.click('#rpNoteBtn'); await page.waitForTimeout(300);
    check('N1: saved, no question when', (await lastEv(page)) === 'Poznámka uložená. Povie sa pri tomto bode, aj nabudúce na tejto trase.', await lastEv(page));
    check('N1: by default only at the point', (await page.textContent('#rpWhenBtn')) === 'Povedať moju poznámku aj vopred: nie, len pri bode', await page.textContent('#rpWhenBtn'));
    await page.click('#rpWhenBtn'); await page.waitForTimeout(300);
    check('N1: also 20 m before', (await lastEv(page)) === 'Povie sa aj 20 m pred bodom.', await lastEv(page));
    const w = (await stored(page)).waypoints[1];
    check('N1: kept in the saved route', w.note === 'Odbočte pri bytovke' && w.sayAt === 20, w);
    check('N1: Route instructions show it', /poznámka: Odbočte pri bytovke, povie sa aj 20 m pred bodom/.test(await page.textContent('#navStepsList button[data-i="1"]')), await page.textContent('#navStepsList button[data-i="1"]'));
    await page.click('#sheetCloseBtn');
    await walkTo(page, ctx, 60);
    const ev = await events(page);
    const early = ev.filter((e) => /^Za \d+ m: Roh\. Odbočte pri bytovke\.$/.test(e));
    check('N1: said once about 20 m before (own route: the point\'s name and the note)', early.length === 1 && /^Za (20|15) m/.test(early[0]), ev.filter((e) => /Za|Roh/.test(e)));
    const at = ev.find((e) => /^Roh\./.test(e));
    check('N1: at the point: said again', !!at && /Odbočte pri bytovke\./.test(at), at);
    check('N1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== N2: by default: only at the point
  if (run('N2')) { const { ctx, page, errs } = await open({ dialogs: ['Odbočte pri bytovke'] });
    await startRoute(page, ctx);
    await page.click('#navStepsList button[data-i="1"]'); await page.waitForTimeout(300);
    await page.click('#rpNoteBtn'); await page.waitForTimeout(300);
    await page.click('#sheetCloseBtn');
    await walkTo(page, ctx, 60);
    const ev = await events(page);
    check('N2: nothing early', !ev.some((e) => /^Za \d+ m:/.test(e)), ev.slice(-5));
    const at = ev.find((e) => /^Roh\./.test(e));
    check('N2: said at the point', !!at && /Odbočte pri bytovke\./.test(at), at);
    check('N2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== N4: the setting "also 20 m before" for every note (a point without a note: nothing early)
  if (run('N4')) { const r = JSON.parse(JSON.stringify(route)); r.waypoints[1].note = 'Odbočte pri bytovke';
    const { ctx, page, errs } = await open({ route: r, settings: { noteAhead: '20' } });
    check('N4: the setting', (await page.inputValue('#noteAhead')) === '20' && (await page.textContent('#noteAhead option[value="20"]')) === 'Aj 20 m pred bodom' && (await page.textContent('#noteAhead option[value="0"]')) === 'Nie, len pri bode');
    await startRoute(page, ctx);
    await walkTo(page, ctx, 60);
    const ev = await events(page);
    check('N4: said early once', ev.filter((e) => /^Za (20|15) m: Roh\. Odbočte pri bytovke\.$/.test(e)).length === 1, ev.filter((e) => /Za|Roh/.test(e)));
    const at = ev.find((e) => /^Roh\./.test(e));
    check('N4: and at the point', !!at && /Odbočte pri bytovke\./.test(at), at);
    check('N4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== N3: Edit route: Early for your own point's name (30 m before)
  if (run('N3')) { const { ctx, page, errs } = await open({ dialogs: ['30'] });
    check('N3: the setting is off by default', (await page.inputValue('#noteAhead')) === '0');
    await page.click('#routesBtn');
    await page.click('#routeList .menubtn >> text=/Upraviť/');
    const rows = await page.$$eval('#editRouteList > div', (els) => els.map((e) => Array.from(e.children).map((c) => c.textContent).join(' | ')));
    check('N3: every own point has Early', rows.length === 3 && rows.every((x) => /\| Vopred \| ✕$/.test(x)), rows);
    check('N3: its label says what and when', (await page.getAttribute('#editRouteList > div:nth-child(2) .menubtn >> text=Vopred', 'aria-label')) === 'Povedať moju poznámku aj vopred: nie, len pri bode: Roh');
    await page.click('#editRouteList > div:nth-child(2) .menubtn >> text=Vopred'); await page.waitForTimeout(200);
    check('N3: set', (await stored(page)).waypoints[1].sayAt === 30 && (await lastEv(page)) === 'Povie sa aj 30 m pred bodom.', [(await stored(page)).waypoints[1], await lastEv(page)]);
    const row = await page.$eval('#editRouteList > div:nth-child(2) .picker-item', (e) => e.textContent);
    check('N3: shown in the list', row === 'Roh, povie sa aj 30 m pred bodom', row);
    check('N3: the button shows the distance', (await page.textContent('#editRouteList > div:nth-child(2) .menubtn >> nth=-2')) === '30 m');
    check('N3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== C1: Lesná 6 -> G. Bethlena 30: the crossing of S. H. Vajanského starts with a left turn of 90 degrees
  if (run('C1')) { const home = { id: 'b1', name: 'Bethlena', createdAt: 2, waypoints: [{ lat: 47.979293, lon: 18.162951, label: 'Bethlena' }] };
    const { ctx, page, errs } = await open({ route: home, mode: { place: 'bet' } });
    await ctx.setGeolocation(LESNA); await page.waitForTimeout(800);
    await page.click('#routesBtn');
    await page.click('#routeList button >> text=Naplánovať trasu sem');
    await page.waitForFunction(() => { const e = document.getElementById('planMsg'); return e && !/Plánujem/.test(e.textContent) && document.querySelector('#sheetBody [data-variant]'); }, null, { timeout: 60000 });
    await page.click('#sheetBody [data-variant="planRecommended"]'); await page.waitForTimeout(4000);
    const steps = await page.$$eval('#sheetBody li, #sheetBody .plan-step', (els) => els.map((e) => e.textContent));
    const cross = steps.find((x) => /priechod pre chodcov cez ulicu S\. H\. Vajanského/.test(x)) || '';
    check('C1: "Odbočte vľavo a prejdite cez priechod pre chodcov cez ulicu S. H. Vajanského"', /^Odbočte vľavo a prejdite cez priechod pre chodcov cez ulicu S\. H\. Vajanského/.test(cross), steps);
    check('C1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
