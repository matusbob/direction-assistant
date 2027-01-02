// Version 58: from the user's day at the stations and in Bratislava. Platform numbers the map writes as loc_ref
// (Nové Zámky); on a platform without a number your own platform point names it; your own point before the map's in
// "you are at"; a search result made of several names ("Katedra marketingovej komunikácie, ..., Katedra
// žurnalistiky") with the one you looked for first; a record of the last route navigations to send.
// Run: node tests/test_v58.js [X1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const fs = require('fs');
const { install, INIT } = require('./mocks.js');
const APP = 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
// A made-up station: a side platform (x -7..-3) the map numbers with loc_ref 3, an island platform (x 13..19) without a number
const S0 = { lat: 47.9900, lon: 18.1700 };
const KX = 1 / (111320 * Math.cos(S0.lat * Math.PI / 180)), KY = 1 / 111320;
const P = (x, y) => ({ lat: S0.lat + y * KY, lon: S0.lon + x * KX });
const G = (pts) => pts.map(([x, y]) => P(x, y));
const line = (x) => G([[x, -300], [x, -100], [x, 100], [x, 300]]);
const box = (x1, x2, y1, y2) => G([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
const STATION = { elements: [
  { type: 'way', id: 1, tags: { railway: 'rail', 'railway:track_ref': '1' }, geometry: line(0) },
  { type: 'way', id: 2, tags: { railway: 'rail', 'railway:track_ref': '2' }, geometry: line(10) },
  { type: 'way', id: 10, tags: { railway: 'platform', public_transport: 'platform', loc_ref: '3' }, geometry: box(-7, -3, -150, 150) },
  { type: 'way', id: 11, tags: { railway: 'platform', public_transport: 'platform' }, geometry: box(13, 19, -150, 150) },
  { type: 'way', id: 20, tags: { highway: 'steps' }, geometry: G([[16, 28], [16, 32]]) },
] };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const at = (p, north, east) => ({ lat: p.lat + north * M_LAT, lon: p.lon + east * M_LON });
const line2 = (a, b, stepM = 6) => { const d = Math.hypot((b.lat - a.lat) / M_LAT, (b.lon - a.lon) / M_LON); const n = Math.max(1, Math.round(d / stepM)); const out = []; for (let k = 1; k <= n; k++) out.push({ lat: a.lat + (b.lat - a.lat) * k / n, lon: a.lon + (b.lon - a.lon) * k / n }); return out; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); };
  const run = (n) => !only || only === n;
  async function open(opts = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: Object.assign({ latitude: P(16, 0).lat, longitude: P(16, 0).lon, accuracy: 5 }, opts.geo || {}), acceptDownloads: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    const dialogs = (opts.dialogs || []).slice();
    page.on('dialog', (d) => { const a = dialogs.shift(); if (a === null) d.dismiss(); else if (d.type() !== 'prompt') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
    // No share sheet in the test browser: the record is downloaded
    await page.addInitScript(() => { try { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); } catch (e) {} });
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, approachCues: 'off', startAlignOn: false, autoRecalc: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, a.settings)));
      if (a.routes) localStorage.setItem('directionAssistantRoutes', JSON.stringify(a.routes));
    }, { settings: opts.settings || {}, routes: opts.routes || null });
    const log = await install(page, Object.assign({ station: STATION }, opts.mode || {}));
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, log, errs };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  const lastEv = async (page) => (await events(page)).slice(-1)[0];
  const placesNow = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantPlaces') || '[]'));
  const setGeo = (ctx, p) => ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 });
  async function stationPlace(page) {
    await page.click('#stationsBtn'); await page.click('#stNewBtn'); await page.waitForTimeout(800);
    await page.click('#stMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
  }
  async function where(page) {
    const n = (await events(page)).length;
    await page.click('#sheetBody .sheet-btn >> text=Kde som tu');
    await page.waitForFunction((n) => window.__events.length > n && !/^Zisťujem/.test(window.__events[window.__events.length - 1]), n, { timeout: 15000 });
    await page.waitForTimeout(300);
    return lastEv(page);
  }

  // ===== X1: the map numbers the platform with loc_ref (as at Nové Zámky)
  if (run('X1')) { const { ctx, page, errs } = await open({ dialogs: ['Stanica Nové Zámky'], geo: { latitude: P(-5, 0).lat, longitude: P(-5, 0).lon } });
    await stationPlace(page);
    const pl = (await placesNow(page))[0];
    check('X1: the platform keeps its number from loc_ref', pl.platforms.some((x) => x.ref === '3') && pl.points.some((x) => x.label === 'Nástupište 3 (mapa)'), pl.platforms.map((x) => x.ref));
    const said = await where(page);
    check('X1: where am I: "Ste na nástupišti 3."', /^Ste na nástupišti 3\./.test(said), said);
    check('X1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X2: a platform without a number: your own point "Perón 3" on it names it; your own point is said before the map's
  if (run('X2')) { const { ctx, page, errs } = await open({ dialogs: ['Stanica Nové Zámky'] });
    await stationPlace(page);
    let said = await where(page);
    check('X2: without your point: "Ste na nástupišti." as before', /^Ste na nástupišti\. /.test(said), said);
    await page.evaluate((a) => {
      const pls = JSON.parse(localStorage.getItem('directionAssistantPlaces'));
      pls[0].points.push({ id: 'o1', kind: 'platform', label: 'Perón 3', note: 'koľaj 2 a 3', lat: a.pf.lat, lon: a.pf.lon });
      pls[0].points.push({ id: 'o2', kind: 'other', label: 'Lavička', note: '', lat: a.bench.lat, lon: a.bench.lon });
      localStorage.setItem('directionAssistantPlaces', JSON.stringify(pls));
    }, { pf: P(16, 40), bench: P(17, 8) });
    said = await where(page);
    check('X2: your platform point names the platform you are on', /^Ste na nástupišti: Perón 3 \(koľaj 2 a 3\)\./.test(said), said);
    check('X2: your own point before the map\'s in "Ste pri"', /Ste pri: Lavička, 8 m\./.test(said) && !/Ste pri: Nástupište \(mapa\)/.test(said), said);
    check('X2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X3: a search result made of several names: the one you looked for first
  if (run('X3')) { const { ctx, page, errs } = await open({ geo: { latitude: 48.1429548, longitude: 17.1119484 } });
    await page.route('https://nominatim.openstreetmap.org/search**', (r) => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify([{ place_id: 5, lat: '48.1428894', lon: '17.1141576', category: 'amenity', type: 'university',
      name: 'Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, Katedra žurnalistiky', display_name: 'Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, Katedra žurnalistiky, Štúrova, Bratislava', address: { road: 'Štúrova', city: 'Bratislava' } }]) }));
    const texts = [];
    for (const q of ['katedra zurnalistiky', 'Katedra marketingu a žurnalistiky', 'katedra marketingovej']) {
      await page.click('#searchBtn'); await page.fill('#searchInput', q); await page.click('#searchGoBtn');
      await page.waitForFunction(() => /Nájdených/.test((document.getElementById('searchMsg') || {}).textContent || ''), null, { timeout: 15000 });
      texts.push((await page.$$eval('#sheetBody .sheet-btn', (els) => els.map((e) => e.textContent))).find((x) => /Katedra/.test(x)));
      for (let i = 0; i < 4 && await page.isVisible('#sheetOverlay'); i++) await page.click('#sheetCloseBtn');
    }
    check('X3: "katedra zurnalistiky" (without accents): Katedra žurnalistiky first', /^Katedra žurnalistiky, Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, univerzita, /.test(texts[0]), texts[0]);
    check('X3: "Katedra marketingu a žurnalistiky": the part with more of the words first (marketingovej)', /^Katedra marketingovej komunikácie, /.test(texts[1]), texts[1]);
    check('X3: a name that already starts with what you looked for stays', /^Katedra marketingovej komunikácie, Katedra porovnávacej religionistiky, Katedra žurnalistiky, /.test(texts[2]), texts[2]);
    check('X3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X4: the record of the last navigation: kept in the phone, sent (here: downloaded) when you choose
  const street = { id: 'st', name: 'Po ulici', createdAt: 1, waypoints: [{ lat: 47.97500, lon: 18.15600, label: 'Štart' },
    { lat: 47.97500 + 60 * M_LAT, lon: 18.15600, label: 'Roh' }, { lat: 47.97500 + 60 * M_LAT, lon: 18.15600 + 40 * M_LON, label: 'Cieľ' }] };
  const W = street.waypoints;
  if (run('X4')) { const { ctx, page, errs } = await open({ routes: [street], geo: { latitude: W[0].lat, longitude: W[0].lon } });
    check('X4: on by default, Slovak label', await page.isChecked('#navLogOn') && (await page.textContent('#lblNavLogOn')).startsWith('Uchovať v telefóne záznam posledných 3 navigácií'));
    await page.click('#navLogBtn'); await page.waitForTimeout(300);
    check('X4: no record yet: says so', (await lastEv(page)) === 'Zatiaľ nie je žiadny záznam navigácie.', await lastEv(page));
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(300);
    const pts = [W[0]].concat(line2(W[0], W[1], 6), line2(W[1], W[2], 6));
    for (const p of pts) { await setGeo(ctx, p); await page.waitForTimeout(700); await setGeo(ctx, at(p, 0.1, 0)); await page.waitForTimeout(700); }
    await page.waitForTimeout(500);
    const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantNavLogs') || '[]'));
    const L = logs[logs.length - 1] || {};
    check('X4: a record of the navigation, with the route, the fixes, the compass and what was said', logs.length === 1 && L.app === 'direction-assistant-navlog' && L.version >= 58 && L.route.name === 'Po ulici' && L.route.waypoints.length === 3 && L.fixes.length >= 15 && L.headings.length >= 3 && L.events.some((e) => /Trasa dokončená/.test(e[1])), { n: logs.length, fixes: L.fixes && L.fixes.length, headings: L.headings && L.headings.length, events: L.events });
    check('X4: each fix has its time, position and accuracy', Array.isArray(L.fixes[0]) && L.fixes[0].length === 4 && L.fixes.every((f, i) => i === 0 || f[0] >= L.fixes[i - 1][0]), L.fixes.slice(0, 3));
    const dl = page.waitForEvent('download', { timeout: 10000 });
    await page.click('#navLogBtn');
    const d = await dl;
    await page.waitForTimeout(400);
    const tmp = path.join(require('os').tmpdir(), 'navlog-test.json');
    await d.saveAs(tmp);
    const got = JSON.parse(fs.readFileSync(tmp, 'utf8'));
    check('X4: sent: the file is the last record', /^navigacia-\d{4}-\d\d-\d\d-\d\d-\d\d\.json$/.test(d.suggestedFilename()) && got.t0 === L.t0 && got.fixes.length === L.fixes.length, d.suggestedFilename());
    check('X4: and it says so', /^Záznam navigácie Po ulici je pripravený/.test(await lastEv(page)), await lastEv(page));
    check('X4: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  // Only the last 3 are kept; off: none
  if (run('X4b')) { const { ctx, page } = await open({ routes: [street], geo: { latitude: W[0].lat, longitude: W[0].lon } });
    for (let k = 0; k < 4; k++) {
      await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(400);
      await setGeo(ctx, at(W[0], 0, k * 0.5 + 0.2)); await page.waitForTimeout(800);
      await page.click('#mainBtn'); await page.waitForTimeout(500);
    }
    const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantNavLogs') || '[]'));
    check('X4b: only the last 3 kept', logs.length === 3, logs.length);
    await page.click('#navLogOn'); await page.waitForTimeout(200);
    await page.evaluate(() => localStorage.removeItem('directionAssistantNavLogs'));
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(400);
    await setGeo(ctx, W[0]); await page.waitForTimeout(1500);
    await page.click('#mainBtn'); await page.waitForTimeout(400);
    check('X4b: off: no record kept', (await page.evaluate(() => localStorage.getItem('directionAssistantNavLogs'))) === null);
    await ctx.close(); }

  // ===== X5: recalculated by itself: the same record goes on, with the new route
  if (run('X5')) { const L0 = { lat: 47.9766298, lon: 18.1608662 };
    const { ctx, page, errs } = await open({ geo: { latitude: L0.lat, longitude: L0.lon }, settings: { autoRecalc: true } });
    await page.click('#searchBtn'); await page.fill('#searchInput', 'G. Bethlena 30 Nové Zámky'); await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=/Bethlena/'); await page.click('#sheetBody .sheet-btn >> text=/Bethlena/');
    await page.click('#actPlanBtn');
    await page.waitForSelector('#sheetBody [data-variant="planNamed"]', { timeout: 60000 });
    await page.click('#sheetBody [data-variant="planNamed"]'); await page.click('#planStartBtn'); await page.waitForTimeout(500);
    const away = at(L0, -60, -60);
    for (const p of line2(L0, away, 6).concat([away, at(away, -2, 0), at(away, -4, 0), at(away, -6, 0)])) { await setGeo(ctx, p); await page.waitForTimeout(1100); await setGeo(ctx, at(p, 0.1, 0)); await page.waitForTimeout(1100); }
    await page.waitForFunction(() => window.__events.some((e) => e === 'Trasa prepočítaná.'), null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.click('#mainBtn'); await page.waitForTimeout(500);
    const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantNavLogs') || '[]'));
    const L = logs[logs.length - 1] || {};
    check('X5: one record, the recalculated route in it, and what was said after', logs.length === 1 && L.reroutes.length >= 1 && L.reroutes[0].waypoints.length > 1 && L.events.some((e) => e[1] === '(recalculated: new route)') && L.events[L.events.length - 1][1] === '(stop)', { n: logs.length, re: L.reroutes && L.reroutes.length, ev: (L.events || []).slice(-4) });
    check('X5: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X6: Settings: one button shows or hides them (hidden at first, remembered)
  if (run('X6')) { const { ctx, page, errs } = await open({ settings: { settingsOpen: null } });
    const st = async () => ({ label: (await page.textContent('#settingsToggle')).trim(), exp: await page.getAttribute('#settingsToggle', 'aria-expanded'), shown: await page.isVisible('[aria-controls="sec_hStraight"]') }); // since version 69 the sections inside are collapsed: their headings show
    let a = await st();
    check('X6: at first: hidden, the button says "Nastavenia", collapsed', a.label === 'Nastavenia' && a.exp === 'false' && !a.shown, a);
    await page.click('#settingsToggle'); await page.waitForTimeout(200);
    a = await st();
    check('X6: pressed: shown, expanded', a.exp === 'true' && a.shown, a);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.waitForFunction(() => document.getElementById('settingsToggle').getAttribute('aria-expanded') === 'true', null, { timeout: 5000 }).catch(() => {});
    a = await st();
    check('X6: remembered after a restart', a.exp === 'true' && a.shown, a);
    await page.click('#settingsToggle'); await page.waitForTimeout(200);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    a = await st();
    check('X6: hidden again, remembered too', a.exp === 'false' && !a.shown, a);
    check('X6: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X7: planning with an imprecise position says so first
  for (const acc of [60, 5]) if (run('X7')) { const L0 = { lat: 47.9766298, lon: 18.1608662 };
    const { ctx, page, errs } = await open({ geo: { latitude: L0.lat, longitude: L0.lon, accuracy: acc } });
    await page.click('#searchBtn'); await page.fill('#searchInput', 'G. Bethlena 30 Nové Zámky'); await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=/Bethlena/'); await page.click('#sheetBody .sheet-btn >> text=/Bethlena/');
    await page.click('#actPlanBtn');
    await page.waitForSelector('#sheetBody [data-variant]', { timeout: 60000 });
    const msg = await page.textContent('#planMsg');
    if (acc === 60) check('X7: within 60 m: "Poloha je teraz nepresná (asi do 60 m)..." before the routes', /^Poloha je teraz nepresná \(asi do 60 m\), trasa preto môže začínať inde, než stojíte\. .* Po pomenovaných uliciach: /.test(msg), msg.slice(0, 300));
    else check('X7: within 5 m: no warning', /^Po chodníkoch/.test(msg), msg.slice(0, 120));
    check('X7: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X8: planning waits a few seconds for a precise fix (standing still) and plans from it
  if (run('X8')) { const L0 = { lat: 47.9766298, lon: 18.1608662 }, off = at(L0, 0, -25);
    const { ctx, page, errs } = await open({ geo: { latitude: off.lat, longitude: off.lon, accuracy: 40 } });
    await page.click('#searchBtn'); await page.fill('#searchInput', 'G. Bethlena 30 Nové Zámky'); await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=/Bethlena/'); await page.click('#sheetBody .sheet-btn >> text=/Bethlena/');
    await page.click('#actPlanBtn');
    await page.waitForTimeout(1500);
    const mid = await page.textContent('#planMsg');
    await ctx.setGeolocation({ latitude: L0.lat, longitude: L0.lon, accuracy: 5 });
    await page.waitForSelector('#sheetBody [data-variant]', { timeout: 60000 });
    const msg = await page.textContent('#planMsg');
    check('X8: says it is getting a more precise position', /^Spresňujem polohu, pár sekúnd\. Prosím, chvíľu stojte\.$/.test(mid) && (await events(page)).includes('Spresňujem polohu, pár sekúnd. Prosím, chvíľu stojte.'), mid);
    check('X8: then plans from the precise fix, without the warning', !/nepresná/.test(msg), msg.slice(0, 120));
    await page.click('#sheetBody [data-variant="planNamed"]'); await page.click('#planSaveBtn');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('directionAssistantRoutes') || '[]').some((r) => r.origin), null, { timeout: 30000 });
    const o = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes')).find((r) => r.origin).origin);
    check('X8: the route starts from the precise position', Math.abs(o.lat - L0.lat) < 1e-6 && Math.abs(o.lon - L0.lon) < 1e-6, o);
    check('X8: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X9: a position from a few seconds ago (a few steps back, or in the tram) is not used: a new one is taken
  if (run('X9')) { const L0 = { lat: 47.9766298, lon: 18.1608662 }, before = at(L0, 0, -30);
    const { ctx, page, errs } = await open({ geo: { latitude: before.lat, longitude: before.lon, accuracy: 5 } });
    await page.click('#searchBtn'); await page.fill('#searchInput', 'G. Bethlena 30 Nové Zámky'); await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=/Bethlena/');
    // Walked on 30 m meanwhile
    await page.waitForTimeout(3500);
    await ctx.setGeolocation({ latitude: L0.lat, longitude: L0.lon, accuracy: 5 });
    await page.click('#sheetBody .sheet-btn >> text=/Bethlena/');
    await page.click('#actPlanBtn');
    await page.waitForSelector('#sheetBody [data-variant]', { timeout: 60000 });
    await page.click('#sheetBody [data-variant="planNamed"]'); await page.click('#planSaveBtn');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('directionAssistantRoutes') || '[]').some((r) => r.origin), null, { timeout: 30000 });
    const o = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes')).find((r) => r.origin).origin);
    check('X9: planned from where you are now, not from the position of the search a few seconds ago', Math.abs(o.lat - L0.lat) < 1e-6 && Math.abs(o.lon - L0.lon) < 1e-6, o);
    check('X9: a precise position: not announced as getting a more precise one', !(await events(page)).some((e) => /Spresňujem/.test(e)));
    check('X9: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X10: your number for the platform you stand on; then where am I says it, the stairs on it and the other platforms
  if (run('X10')) { const { ctx, page, errs } = await open({ dialogs: ['Stanica Nové Zámky', '4', '4'], geo: { latitude: P(16, 0).lat, longitude: P(16, 0).lon } });
    await stationPlace(page);
    let said = await where(page);
    check('X10: before: a platform without a number', /^Ste na nástupišti\. /.test(said), said);
    check('X10: the platform with a number is said with its side', /Ďalšie nástupištia: 3 (vľavo|smerom na západ), \d+ m\./.test(said), said);
    await page.click('#stPfNumBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Uložené: toto je nástupište 4\.$/.test(e)), null, { timeout: 15000 });
    said = await where(page);
    check('X10: after: "Ste na nástupišti 4."', /^Ste na nástupišti 4\. /.test(said), said);
    check('X10: the stairs on this platform, said once', /Na tomto nástupišti: Schody \(mapa\), (vpredu|smerom na sever), \d+ m\./.test(said) && !/Najbližšie: Schody/.test(said), said);
    let pl = (await placesNow(page))[0];
    check('X10: the map\'s point of the platform says the number too', pl.points.some((x) => x.fromMap && x.label === 'Nástupište 4 (mapa)'), pl.points.filter((x) => x.kind === 'platform').map((x) => x.label));
    // Filled in from the map again: your number stays
    await page.click('#stMapBtn');
    await page.waitForFunction(() => window.__events.filter((e) => /^Z mapy: /.test(e)).length >= 2, null, { timeout: 15000 });
    pl = (await placesNow(page))[0];
    check('X10: filled in from the map again: your number stays', pl.platforms.some((x) => x.ref === '4' && x.ownRef) && pl.points.some((x) => x.label === 'Nástupište 4 (mapa)'), pl.platforms.map((x) => x.ref));
    // Off any platform: says so
    await setGeo(ctx, P(-80, 0)); await page.waitForTimeout(1200);
    await page.click('#stPfNumBtn'); await page.waitForTimeout(1500);
    check('X10: not on a platform: says so', (await lastEv(page)) === 'Nie ste na nástupišti, ktoré pozná mapa (ani do 12 m od neho).', await lastEv(page));
    check('X10: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== X11: arrivals and departures of the station now (meskanievlakov.info), found by the station's name
  for (const [name, want] of [['Stanica Nové Zámky', 'https://meskanievlakov.info/stanica/nove-zamky/134361/'], ['Bratislava hlavná stanica', 'https://meskanievlakov.info/stanica/bratislava-hl-st/132068/'], ['Moja zastávka', 'https://meskanievlakov.info/stanica/']]) if (run('X11')) {
    const { ctx, page, errs } = await open({ dialogs: [name] });
    await stationPlace(page);
    const label = await page.textContent('#stMvBtn');
    await page.click('#stMvBtn'); await page.waitForTimeout(200);
    const opened = await page.evaluate(() => window.__opened.slice(-1)[0]);
    check('X11: ' + name + ': the button and the page it opens', opened === want && (/zoznam staníc/.test(label) === (name === 'Moja zastávka')) && /^Príchody a odchody/.test(label), [label, opened]);
    if (errs.length) check('X11: no page errors', false, errs);
    await ctx.close();
  }

  // ===== X12: a newer version published: loaded by itself (once), your data and settings stay
  if (run('X12')) {
    const os = require('os'), cp = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'da-upd-'));
    for (const f of ['smerasistentv3.html', 'manifest.json', 'icon-192.png', 'icon-512.png']) { try { fs.copyFileSync(path.join(__dirname, '..', f), path.join(dir, f)); } catch (e) {} }
    fs.copyFileSync(path.join(__dirname, '..', 'smerasistentv3.html'), path.join(dir, 'index.html'));
    fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').replace(/direction-assistant-v\d+/, 'direction-assistant-v99'));
    const port = 18000 + Math.floor(Math.random() * 1000);
    const srv = cp.spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 1200));
    const ctx = await browser.newContext({ locale: 'sk-SK' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.addInitScript(INIT);
    let loads = 0;
    page.on('load', () => { loads++; });
    await page.goto('http://127.0.0.1:' + port + '/index.html');
    await page.evaluate(() => localStorage.setItem('directionAssistantRoutes', JSON.stringify([{ id: 'r', name: 'Domov', createdAt: 1, waypoints: [{ lat: 48, lon: 17, label: 'Domov' }] }])));
    await page.waitForTimeout(9000);
    check('X12: reloaded by itself once for the new version (and not again)', loads === 2, loads);
    const saidBefore = await page.evaluate(() => window.__events.slice());
    check('X12: the language of the phone (Slovak) at first', (await page.textContent('#settingsTitle')) === 'Nastavenia' && (await page.textContent('#hNav')) === 'Navigácia', await page.textContent('#settingsTitle'));
    check('X12: your data stays', await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes'))[0].name === 'Domov'));
    check('X12: no page errors', errs.length === 0, errs);
    await ctx.close(); srv.kill();
    // The announcement before the reload, seen on a page that doesn't reload (the version said, in Slovak)
    const ctx2 = await browser.newContext({ locale: 'sk-SK' }); const p2 = await ctx2.newPage();
    await p2.addInitScript(INIT);
    await p2.addInitScript(() => { try { sessionStorage.setItem('x', '1'); } catch (e) {} });
    const srv2 = cp.spawn('python3', ['-m', 'http.server', String(port + 1), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 1200));
    await p2.goto('http://127.0.0.1:' + (port + 1) + '/index.html');
    await p2.waitForFunction(() => window.__events.some((e) => /^Je nová verzia 99/.test(e)), null, { timeout: 12000 }).catch(() => {});
    const ev = await p2.evaluate(() => window.__events.slice()).catch(() => []);
    check('X12: it says so first: "Je nová verzia 99, načítavam ju. Vaše údaje a nastavenia ostanú."', ev.includes('Je nová verzia 99, načítavam ju. Vaše údaje a nastavenia ostanú.'), ev.concat(saidBefore));
    await ctx2.close(); srv2.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
  // ===== X13: headings: Navigation, Settings (a button in a heading) and its parts
  if (run('X13')) { const { ctx, page, errs } = await open();
    const hs = await page.$$eval('h1, h2, h3', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.tagName + ' ' + e.textContent.trim()));
    check('X13: headings Navigácia, Rýchle akcie, Nastavenia', hs.includes('H2 Navigácia') && hs.some((x) => /^H2 Rýchle akcie/.test(x)) && hs.includes('H2 Nastavenia'), hs);
    check('X13: the parts of the settings are headings', ['Chôdza rovno', 'Hlas, zvuk a vibrácie', 'Navigácia po trase', 'Priechody', 'Čo hovorí trasa', 'Miesta, obrazovka a ostatné'].every((x) => hs.includes('H3 ' + x)), hs);
    check('X13: the Settings heading is the button that shows or hides them', await page.$eval('#settingsToggle', (b) => b.parentElement.tagName === 'H2'));
    check('X13: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
