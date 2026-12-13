// Version 56: a railway station of the map near you made a place with one press, a station found by its name,
// the station building and its entrances from the map, "where am I here" with the platforms and the station
// building, a link to arrivals and departures and the train's position (ŽSR).
// Run: node tests/test_v56.js [U1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const fs = require('fs');
const { install, INIT } = require('./mocks.js');
const APP = 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
// A made-up station around S0: track 1 at x = 0 m with a side platform to its west (x -7..-3), track 2 at x = 10,
// an island platform (x 13..19), track 3 at x = 22; all running north-south. Stairs on the island 30 m north, a lift 40 m south.
const S0 = { lat: 47.9900, lon: 18.1700 };
const KX = 1 / (111320 * Math.cos(S0.lat * Math.PI / 180)), KY = 1 / 111320;
const P = (x, y) => ({ lat: S0.lat + y * KY, lon: S0.lon + x * KX });
const G = (pts) => pts.map(([x, y]) => P(x, y));
const line = (x) => G([[x, -300], [x, -100], [x, 100], [x, 300]]);
const box = (x1, x2, y1, y2) => G([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
const STATION = { elements: [
  { type: 'way', id: 1, tags: { railway: 'rail', 'railway:track_ref': '1' }, geometry: line(0) },
  { type: 'way', id: 2, tags: { railway: 'rail', 'railway:track_ref': '2' }, geometry: line(10) },
  { type: 'way', id: 3, tags: { railway: 'rail', 'railway:track_ref': '3' }, geometry: line(22) },
  { type: 'way', id: 10, tags: { railway: 'platform', ref: '1' }, geometry: box(-7, -3, -150, 150) },
  { type: 'way', id: 11, tags: { railway: 'platform', ref: '2' }, geometry: box(13, 19, -150, 150) },
  { type: 'way', id: 20, tags: { highway: 'steps' }, geometry: G([[16, 28], [16, 32]]) },
  Object.assign({ type: 'node', id: 30, tags: { highway: 'elevator' } }, P(16, -40)),
  { type: 'way', id: 40, tags: { building: 'train_station', name: 'Stanica' }, geometry: box(-45, -12, -20, 20) },
  Object.assign({ type: 'node', id: 41, tags: { entrance: 'main' } }, P(-12, 0)),
] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800) : '')); };
  const run = (n) => !only || only === n;
  async function open(dialogs = [], places = null, settings = {}, mode = null, geo = null) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: Object.assign({ latitude: P(16, 0).lat, longitude: P(16, 0).lon, accuracy: 5 }, geo || {}), acceptDownloads: true });
    const page = await ctx.newPage();
    const errs = [], asked = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    page.on('dialog', (d) => { asked.push(d.message()); const a = dialogs.shift(); if (a === null) d.dismiss(); else if (d.type() === 'confirm' || d.type() === 'alert') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, nextTurnOn: false, routeIntroOn: false, liveDistOn: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, a.settings)));
      if (a.places) localStorage.setItem('directionAssistantPlaces', JSON.stringify(a.places));
    }, { places, settings });
    const log = await install(page, Object.assign({ station: STATION }, mode || {}));
    await page.goto(APP);
    await page.waitForTimeout(400);
    return { ctx, page, log, errs, asked };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  const lastEv = async (page) => (await events(page)).slice(-1)[0];
  const btns = (page) => page.$$eval('#sheetBody .sheet-btn', (els) => els.map((e) => e.textContent));
  const at = (ctx, x, y) => ctx.setGeolocation({ latitude: P(x, y).lat, longitude: P(x, y).lon, accuracy: 5 });
  const placesNow = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantPlaces') || '[]'));
  // A place made from the map, ready to use
  async function stationPlace(page) {
    await page.click('#stationsBtn'); await page.click('#stNewBtn'); await page.waitForTimeout(800);
    await page.click('#stMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
  }
  // The train comes in on track x going north (dir 1) or south (-1), and stops at y = 0
  async function trainArrives(page, ctx, x, dir) {
    await page.click('#stTrainBtn'); await page.waitForTimeout(300);
    for (let k = -16; k <= 0; k++) { await at(ctx, x, dir * k * 10); await page.waitForTimeout(1000); }
    for (let k = 0; k < 8; k++) { await at(ctx, x + (k % 2 ? 0.3 : -0.3), 0); await page.waitForTimeout(1000); }
  }

  const NEAR = [Object.assign({ type: 'node', id: 900, tags: { railway: 'station', name: 'Šurany' } }, P(-20, 0))];
  const nomStations = (page, list) => page.route('https://nominatim.openstreetmap.org/search**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(list) }));

  if (run('U1')) { const { ctx, page, log, errs } = await open([], null, {}, { stationsNear: NEAR });
    await page.click('#stationsBtn');
    await page.waitForSelector('#stNearMapBtn', { timeout: 15000 });
    check('U1: a station of the map near you offered', /^Stanica z mapy: Šurany, \d+ m \(vytvoriť aj s nástupišťami a koľajami\)$/.test(await page.textContent('#stNearMapBtn')), await page.textContent('#stNearMapBtn'));
    await page.click('#stNearMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    check('U1: made a place and filled in from the map, with the station building', (await lastEv(page)) === 'Z mapy: nástupištia 2, koľaje 3, schody 1, výťahy 1, staničná budova áno.' && (await page.textContent('#sheetTitle')) === 'Šurany', await lastEv(page));
    const pl = (await placesNow(page))[0];
    check('U1: the building and its entrance as points', pl.points.some((x) => x.kind === 'hall') && pl.points.some((x) => x.kind === 'entrance' && /^Vchod \(mapa\)$/.test(x.label)) && pl.buildings.length === 1, pl.points.map((x) => x.label));
    // Back to the list: the station is a place now, so it isn't offered again
    await page.click('#sheetBackTop'); await page.waitForTimeout(1500);
    check('U1: not offered again', !(await page.$('#stNearMapBtn')));
    check('U1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U1b')) { const { ctx, page, errs } = await open([], null, {}, { stationsNear: [] });
    await page.click('#stationsBtn'); await page.waitForTimeout(2500);
    check('U1b: no station nearby: nothing offered', !(await page.$('#stNearMapBtn')));
    check('U1b: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U2')) { const { ctx, page, errs } = await open([], null, {}, { stationsNear: NEAR }, { latitude: P(-30, 0).lat, longitude: P(-30, 0).lon });
    await page.click('#stationsBtn'); await page.waitForSelector('#stNearMapBtn', { timeout: 15000 }); await page.click('#stNearMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    // In the hall
    await page.click('#sheetBody .sheet-btn >> text=Kde som tu'); await page.waitForTimeout(800);
    const w = await lastEv(page);
    check('U2: in the hall: says so, and where the platforms are', /^Ste v staničnej budove\. Nástupištia: (1 )?[^,]+, (2[0-9]|3[0-9]) m[.;]/.test(w), w);
    // Outside on the island platform: where the station building is
    await ctx.setGeolocation({ latitude: P(16, 0).lat, longitude: P(16, 0).lon, accuracy: 5 }); await page.waitForTimeout(3000);
    await page.click('#sheetBody .sheet-btn >> text=Kde som tu'); await page.waitForTimeout(800);
    const w2 = await lastEv(page);
    check('U2: on a platform: which one, and where the station building is', /^Ste na nástupišti 2\. (.*\. )?Staničná budova: [^,]+, (2[0-9]|3[0-9]) m\./.test(w2) && !/Ste v staničnej budove/.test(w2), w2);
    check('U2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U3')) { const { ctx, page, log, errs } = await open(['Bratislava hlavna']);
    await nomStations(page, [{ name: 'Bratislava hlavná stanica', category: 'railway', type: 'station', lat: String(S0.lat), lon: String(S0.lon) }, { name: 'Bratislava hlavná stanica', category: 'building', type: 'train_station', lat: '48', lon: '17' }]);
    await page.click('#stationsBtn'); await page.click('#stByNameBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    check('U3: found by its name (without accents), made with the map', (await page.textContent('#sheetTitle')) === 'Bratislava hlavná stanica' && (await placesNow(page)).length === 1, await page.textContent('#sheetTitle'));
    check('U3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U3b')) { const { ctx, page, log, errs } = await open(['Surany'], null, {}, { stationsByName: [Object.assign({ type: 'node', id: 901, tags: { railway: 'station', name: 'Šurany' } }, P(0, 0)), Object.assign({ type: 'node', id: 902, tags: { railway: 'halt', name: 'Šurany zastávka' } }, P(0, 900))] });
    await nomStations(page, []);
    await page.click('#stationsBtn'); await page.click('#stByNameBtn');
    await page.waitForFunction(() => document.getElementById('sheetTitle').textContent === 'Nájdené stanice', null, { timeout: 15000 });
    const b = await btns(page);
    check('U3b: the address service had none: the map\'s stations by name, to choose', b.length === 2 && /^Šurany, \d+ m$/.test(b[0]) && /^Šurany zastávka/.test(b[1]), b);
    await page.click('#sheetBody .sheet-btn >> nth=1');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    check('U3b: the chosen one made', (await page.textContent('#sheetTitle')) === 'Šurany zastávka');
    check('U3b: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U3c')) { const { ctx, page, errs } = await open(['Neexistuje'], null, {}, { stationsByName: [] });
    await nomStations(page, []);
    await page.click('#stationsBtn'); await page.click('#stByNameBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Na mape som nenašiel/.test(e)), null, { timeout: 15000 });
    check('U3c: nothing found: says so', (await lastEv(page)) === 'Na mape som nenašiel stanicu s názvom Neexistuje.');
    check('U3c: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('U4')) { const { ctx, page, errs } = await open(['Stanica', '', 'www.zssk.sk', 'https://example.org/odchody?st=Surany']);
    await page.click('#stationsBtn'); await page.click('#stNewBtn'); await page.waitForTimeout(800);
    check('U4: no link yet', !(await page.$('#stLinkBtn')));
    await page.click('#stSetLinkBtn'); await page.waitForTimeout(300);
    check('U4: not a web address: refused', (await lastEv(page)) === 'To nie je webová adresa (musí začínať https://).' && !(await page.$('#stLinkBtn')));
    await page.click('#stSetLinkBtn'); await page.waitForTimeout(300);
    await page.click('#stLinkBtn'); await page.waitForTimeout(200);
    await page.click('#stTrainPosBtn'); await page.waitForTimeout(200);
    await page.click('#stBoardsBtn'); await page.waitForTimeout(200);
    const op = await page.evaluate(() => window.__opened);
    check('U4: your link, the ŽSR train position and the ŽSR boards opened in the browser', JSON.stringify(op) === JSON.stringify(['https://example.org/odchody?st=Surany', 'https://tis.zsr.sk/elis/pohybvlaku?jazyk_stranky=sk', 'https://aplikacie.zsr.sk/TabuleZsr/']), op);
    check('U4: the boards button says what it is', (await page.textContent('#stBoardsBtn')) === 'Informačné tabule: príchody a odchody (ŽSR)');
    check('U4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
