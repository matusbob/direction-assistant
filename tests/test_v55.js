// Version 55: stations and places. Your own points with notes, filled in from the map (platforms, numbered tracks,
// stairs, lifts), where am I here, notes on tracks, export / import, and in the train: when it stops, which side to
// get off, from the track you heard announced (or a guess from GPS) and the direction of travel.
// Run: node tests/test_v55.js [T1]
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
] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800) : '')); };
  const run = (n) => !only || only === n;
  async function open(dialogs = [], places = null, settings = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: P(16, 0).lat, longitude: P(16, 0).lon, accuracy: 5 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errs = [], asked = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    page.on('dialog', (d) => { asked.push(d.message()); const a = dialogs.shift(); if (a === null) d.dismiss(); else if (d.type() === 'confirm' || d.type() === 'alert') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, nextTurnOn: false, routeIntroOn: false, liveDistOn: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, a.settings)));
      if (a.places) localStorage.setItem('directionAssistantPlaces', JSON.stringify(a.places));
    }, { places, settings });
    const log = await install(page, { station: STATION });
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

  if (run('T1')) { const { ctx, page, log, errs, asked } = await open(['Stanica Nové Zámky', 'Z haly prvé dvere vľavo do podchodu']);
    check('T1: the quick action', (await page.textContent('#stationsBtn')) === 'Stanice a miesta');
    await page.click('#stationsBtn');
    check('T1: no places yet', (await page.textContent('#sheetBody')).includes('Zatiaľ žiadne miesta'));
    await page.click('#stNewBtn'); await page.waitForTimeout(800);
    check('T1: name and description asked', asked[0] === 'Názov miesta (napríklad Stanica Nové Zámky):' && /^Popis/.test(asked[1]), asked);
    check('T1: the place opens with its description', (await page.textContent('#sheetTitle')) === 'Stanica Nové Zámky' && (await page.textContent('#sheetBody')).includes('Z haly prvé dvere vľavo do podchodu'));
    await page.click('#stMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    check('T1: filled in from the map', (await lastEv(page)) === 'Z mapy: nástupištia 2, koľaje 3, schody 1, výťahy 1, staničná budova nie je v mape.', await lastEv(page));
    const b = await btns(page);
    check('T1: points from the map listed, nearest first', /^Nástupište 2 \(mapa\), \d+ m, /.test(b.find((x) => /Nástupište 2/.test(x)) || '') && b.some((x) => /^Schody \(mapa\)/.test(x)) && b.some((x) => /^Výťah \(mapa\)/.test(x)), b);
    check('T1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('T2')) { const { ctx, page, errs } = await open(['Stanica', '', 'Schody do podchodu', 'Vedú do podchodu, potom vpravo na 3. koľaj', 'Od Bratislavy vystupovať vľavo']);
    await stationPlace(page);
    // Your own point, here, with a note
    await page.click('#stAddBtn'); await page.waitForTimeout(300);
    check('T2: what is here', (await page.textContent('#pickerTitle')) === 'Čo je tu?');
    await page.click('#pickerList .picker-item >> text=Podchod'); await page.waitForTimeout(800);
    let pl = (await placesNow(page))[0];
    const own = pl.points.find((x) => !x.fromMap);
    check('T2: saved with its kind, name and note', own && own.kind === 'underpass' && own.label === 'Schody do podchodu' && /3\. koľaj/.test(own.note), own);
    // Where am I here
    await at(ctx, 16, 1); await page.waitForTimeout(1200);
    await page.click('#sheetBody .sheet-btn >> text=Kde som tu'); await page.waitForTimeout(800);
    const w = await lastEv(page);
    // (version 58: the stairs and lift on this platform as such, and the other numbered platforms)
    check('T2: where am I: at my point, then the stairs and lift on this platform', /^(Ste na nástupišti 2\. )?Ste pri: Schody do podchodu \(Vedú do podchodu, potom vpravo na 3\. koľaj\), \d+ m\. (Na tomto nástupišti|Najbližšie): Schody \(mapa\), .*\d+ m.*\. (Na tomto nástupišti|Najbližšie): Výťah \(mapa\), /.test(w), w);
    // A note on track 3
    await page.click('#sheetBody .sheet-btn >> text=Poznámky ku koľajam'); await page.waitForTimeout(300);
    check('T2: the tracks from the map', JSON.stringify(await btns(page)) === JSON.stringify(['Koľaj 1: bez poznámky', 'Koľaj 2: bez poznámky', 'Koľaj 3: bez poznámky']), await btns(page));
    await page.click('#sheetBody .sheet-btn >> text=Koľaj 3'); await page.waitForTimeout(300);
    check('T2: the note kept', (await btns(page))[2] === 'Koľaj 3: Od Bratislavy vystupovať vľavo', await btns(page));
    check('T2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  for (const [id, x, dir, pick, exp] of [
    ['T3', 22, 1, 'Koľaj 3', /^Vystupujte vľavo v smere jazdy\. Nástupište 2\. Najbližšie: Schody \(mapa\), \d+ m vpredu\.$/],
    ['T3b', 22, -1, 'Koľaj 3', /^Vystupujte vpravo v smere jazdy\. Nástupište 2\. Najbližšie: Schody \(mapa\), \d+ m vzadu\.$/],
    ['T3c', 10, 1, 'Koľaj 2', /^Vystupujte vpravo v smere jazdy\. Nástupište 2\./],
    ['T3d', 0, 1, 'Koľaj 1', /^Vystupujte vľavo v smere jazdy\. Nástupište 1\./],
    ['T4', 22, 1, 'Neviem, odhadni podľa GPS', /^Pravdepodobne: vystupujte vľavo v smere jazdy\. Nástupište 2\./],
    ['T4b', 16, 1, 'Neviem, odhadni podľa GPS', /^Podľa GPS to neviem povedať s istotou: (na koľaji 3 vľavo, na koľaji 2 vpravo|na koľaji 2 vpravo, na koľaji 3 vľavo)\. Vyberte koľaj, ktorú ste počuli v hlásení\.$/],
  ]) {
    if (!run(id)) continue;
    const { ctx, page, errs } = await open(['Stanica', '']);
    await stationPlace(page);
    await trainArrives(page, ctx, x, dir);
    const ev = await events(page);
    check(id + ': the stop is noticed and the track asked', ev.includes('Vlak zastal v mieste Stanica. Na ktorej koľaji? Ak ste ju počuli v hlásení, vyberte ju.') && (await page.textContent('#pickerTitle')) === 'Ktorá koľaj?', ev.slice(-3));
    const opts = await page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
    check(id + ': nearest tracks first, then the guess, then another', /^Koľaj \d$/.test(opts[0]) && opts.includes('Neviem, odhadni podľa GPS') && /^Iná koľaj/.test(opts[opts.length - 1]), opts);
    await page.click('#pickerList .picker-item >> text=' + pick); await page.waitForTimeout(400);
    check(id + ': which side', exp.test(await lastEv(page)), await lastEv(page));
    check(id + ': no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  if (run('T5')) { const { ctx, page, errs } = await open(['Stanica', '', 'Od Bratislavy vystupovať vľavo']);
    await stationPlace(page);
    await page.click('#sheetBody .sheet-btn >> text=Poznámky ku koľajam'); await page.waitForTimeout(300);
    await page.click('#sheetBody .sheet-btn >> text=Koľaj 3'); await page.waitForTimeout(300);
    await page.click('#sheetBackTop'); await page.waitForTimeout(300);
    // Facing the direction of travel (north), by the compass
    await page.evaluate(() => { window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    await trainArrives(page, ctx, 22, 1);
    await page.click('#pickerList .picker-item >> text=Koľaj 3'); await page.waitForTimeout(400);
    const e = await lastEv(page);
    check('T5: your own side by the compass and your note on the track', /^Vystupujte vľavo v smere jazdy\. Nástupište 2\. Podľa kompasu ste otočený v smere jazdy, teda vľavo od vás\. Vaša poznámka ku koľaji 3: Od Bratislavy vystupovať vľavo\./.test(e), e);
    check('T5: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('T6')) { const { ctx, page, errs } = await open(['Stanica', '']);
    await stationPlace(page);
    // Without watching the train first: no direction of travel
    await page.click('#stSideBtn'); await page.waitForTimeout(800);
    await page.click('#pickerList .picker-item >> text=Koľaj 3'); await page.waitForTimeout(400);
    check('T6: without the direction of travel it says so', /^Neviem, ktorým smerom ide vlak\./.test(await lastEv(page)), await lastEv(page));
    // Watching can be stopped
    await page.click('#stTrainBtn'); await page.waitForTimeout(200);
    check('T6: watching on, the button says stop', (await page.textContent('#stTrainBtn')) === 'Ukončiť sledovanie vlaku' && /^Sledujem vlak/.test(await lastEv(page)));
    await page.click('#stTrainBtn'); await page.waitForTimeout(200);
    check('T6: and off', (await page.textContent('#stTrainBtn')) === 'Vo vlaku: sledovať zastavenie' && (await lastEv(page)) === 'Vlak už nesledujem.');
    check('T6: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('T7')) { const { ctx, page, errs } = await open(['Stanica Bratislava', 'Hala']);
    await page.click('#stationsBtn'); await page.click('#stNewBtn'); await page.waitForTimeout(800);
    await page.click('#stMapBtn'); await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    // Export
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sheetBody .sheet-btn >> text=Exportovať (súbor)')]);
    const file = path.join(require('os').tmpdir(), 'v55-place-' + Date.now() + '.json');
    await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    check('T7: exported as a place file', data.app === 'direction-assistant-place' && data.name === 'Stanica Bratislava' && data.tracks.length === 3 && dl.suggestedFilename() === 'Stanica Bratislava.json', dl.suggestedFilename());
    await ctx.close();
    // Imported on another phone
    const o2 = await open();
    await o2.page.click('#stationsBtn');
    const [fc] = await Promise.all([o2.page.waitForEvent('filechooser'), o2.page.click('#stImportBtn')]);
    await fc.setFiles(file); await o2.page.waitForTimeout(500);
    check('T7: imported', (await lastEv(o2.page)) === 'Miesto importované: Stanica Bratislava.' && (await btns(o2.page)).some((x) => /^Ste pri: Stanica Bratislava|^Stanica Bratislava/.test(x)), await btns(o2.page));
    const bad = path.join(path.dirname(file), 'bad.json'); fs.writeFileSync(bad, '{"x":1}');
    const [fc2] = await Promise.all([o2.page.waitForEvent('filechooser'), o2.page.click('#stImportBtn')]);
    await fc2.setFiles(bad); await o2.page.waitForTimeout(500);
    check('T7: another file refused', (await lastEv(o2.page)) === 'Tento súbor nie je miesto z tejto aplikácie.');
    check('T7: no page errors', errs.length === 0 && o2.errs.length === 0, errs.concat(o2.errs));
    await o2.ctx.close(); }

  if (run('T8')) { const { ctx, page, errs } = await open(['Stanica', '']);
    await stationPlace(page);
    await page.click('#sheetBody .sheet-btn >> text=Vymazať toto miesto'); await page.waitForTimeout(400);
    check('T8: place deleted', (await placesNow(page)).length === 0 && (await lastEv(page)) === 'Vymazané.');
    check('T8: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Shared stations and routes, and a route shared as a file with its notes
  const SHARED = 'https://matusbob.github.io/direction-assistant/data/shared/';
  const sharedPlace = { app: 'direction-assistant-place', name: 'Stanica Bratislava hlavná', desc: 'Z haly rovno do podchodu', lat: S0.lat, lon: S0.lon, points: [Object.assign({ id: 'a', kind: 'stairs', label: 'Schody na 2. nástupište', note: 'Vpravo od pokladní' }, P(16, 10))], tracks: [], platforms: [], trackNotes: { '3': 'Vystupovať vľavo' } };
  const sharedRoute = { app: 'direction-assistant-route', name: 'Stanica – škola', waypoints: [Object.assign({ label: 'Vchod do haly', note: 'Dvere sa otvárajú samy' }, P(0, 0)), Object.assign({ label: 'Škola' }, P(0, 200))] };
  async function withShared(page, index) {
    await page.route(SHARED + '**', (r) => {
      const u = new URL(r.request().url());
      if (index === null) return r.abort();
      if (u.pathname.endsWith('/index.json')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(index) });
      if (u.pathname.endsWith('/places/ba.json')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(sharedPlace) });
      if (u.pathname.endsWith('/routes/skola.json')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(sharedRoute) });
      return r.fulfill({ status: 404, body: '' });
    });
  }
  if (run('T9')) { const { ctx, page, errs } = await open([true]);
    await withShared(page, { items: [{ type: 'place', file: 'places/ba.json', name: 'Stanica Bratislava hlavná', updated: '2026-11-30' }, { type: 'route', file: 'routes/skola.json', name: 'Stanica – škola', desc: 'Pešo 15 minút', updated: '2026-11-30' }, { type: 'place', file: '../x.json', name: 'Zlé' }] });
    await page.click('#stationsBtn'); await page.click('#stSharedBtn');
    await page.waitForSelector('#sheetBody .sh-item');
    const items = await page.$$eval('#sheetBody .sh-item', (els) => els.map((e) => e.textContent));
    check('T9: the shared list (a bad file name left out)', JSON.stringify(items) === JSON.stringify(['Stanica Bratislava hlavná (stanica alebo miesto), aktualizované 30. 11. 2026', 'Stanica – škola (trasa), aktualizované 30. 11. 2026. Pešo 15 minút']), items);
    check('T9: says how to share your own', (await page.textContent('#sheetBody')).includes('súbor pošlite správcovi aplikácie'));
    await page.click('#sheetBody .sh-item >> nth=0'); await page.waitForTimeout(500);
    let pls = await placesNow(page);
    check('T9: the station downloaded with its points and track notes', (await lastEv(page)) === 'Stiahnuté: Stanica Bratislava hlavná.' && pls.length === 1 && pls[0].points[0].note === 'Vpravo od pokladní' && pls[0].trackNotes['3'] === 'Vystupovať vľavo', pls.map((x) => x.name));
    await page.click('#sheetBody .sh-item >> nth=0'); await page.waitForTimeout(500);
    pls = await placesNow(page);
    check('T9: again: replaced (after asking), not doubled', pls.length === 1, pls.length);
    await page.click('#sheetBody .sh-item >> nth=1'); await page.waitForTimeout(500);
    const routes = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes') || '[]'));
    check('T9: the route downloaded into Saved routes with its notes', routes.length === 1 && routes[0].name === 'Stanica – škola' && routes[0].waypoints[0].note === 'Dvere sa otvárajú samy', routes.map((x) => x.name));
    check('T9: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  if (run('T9b')) { const { ctx, page, errs } = await open();
    await withShared(page, null);
    await page.click('#routesBtn'); await page.click('#sharedRoutesBtn');
    await page.waitForFunction(() => /nepodarilo/.test(document.getElementById('sheetBody').textContent), null, { timeout: 15000 });
    await page.waitForTimeout(300);
    check('T9b: from Saved routes too; no internet: says so', (await page.textContent('#sheetTitle')) === 'Zdieľané stanice a trasy' && (await lastEv(page)) === 'Zoznam sa nepodarilo načítať. Skontrolujte pripojenie na internet.', [await page.textContent('#sheetTitle'), await lastEv(page)]);
    await ctx.close();
    const o = await open(); await withShared(o.page, { items: [] });
    await o.page.click('#stationsBtn'); await o.page.click('#stSharedBtn'); await o.page.waitForTimeout(800);
    check('T9b: nothing shared yet', (await o.page.textContent('#shStatus')) === 'Zatiaľ tu nikto nič nezdieľal.');
    check('T9b: no page errors', errs.length === 0 && o.errs.length === 0, errs.concat(o.errs));
    await o.ctx.close(); }
  if (run('T10')) { const route = { id: 'r1', name: 'Domov - stanica', createdAt: 1, waypoints: [Object.assign({ label: 'Domov', note: 'Pozor na obrubník' }, P(0, 0)), Object.assign({ label: 'Stanica', type: 'point' }, P(0, 100))] };
    const { ctx, page, errs } = await open();
    await page.evaluate((r) => localStorage.setItem('directionAssistantRoutes', JSON.stringify([r])), route);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await page.click('#routesBtn'); await page.waitForTimeout(300);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#routesOverlay button:has-text("Zdieľať trasu (súbor)")')]);
    const file = path.join(require('os').tmpdir(), 'v55-route-' + Date.now() + '.json');
    await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    check('T10: the route shared as a file with its notes', data.app === 'direction-assistant-route' && data.waypoints[0].note === 'Pozor na obrubník' && dl.suggestedFilename() === 'Domov - stanica.json', dl.suggestedFilename());
    await ctx.close();
    const o = await open();
    await o.page.click('#routesBtn');
    const [fc] = await Promise.all([o.page.waitForEvent('filechooser'), o.page.click('#importGpxBtn')]);
    await fc.setFiles(file); await o.page.waitForTimeout(500);
    const routes = await o.page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes') || '[]'));
    check('T10: imported on another phone with everything', (await lastEv(o.page)) === 'Trasa importovaná aj s bodmi a poznámkami: Domov - stanica.' && routes.length === 1 && routes[0].waypoints[0].note === 'Pozor na obrubník', await lastEv(o.page));
    check('T10: no page errors', errs.length === 0 && o.errs.length === 0, errs.concat(o.errs));
    await o.ctx.close(); }

  if (run('T11')) { const { ctx, page, errs } = await open(['Stanica', '']);
    await stationPlace(page);
    await page.click('#stTrainBtn'); await page.waitForTimeout(300);
    // A stop at a signal 3 km before the station: nothing said
    for (let k = -12; k <= 0; k++) { await at(ctx, 22, -3000 + k * 10); await page.waitForTimeout(1000); }
    for (let k = 0; k < 9; k++) { await at(ctx, 22 + (k % 2 ? 0.3 : -0.3), -3000); await page.waitForTimeout(1000); }
    check('T11: a stop far from the station: nothing asked', !(await events(page)).some((e) => /^Vlak zastal/.test(e)), (await events(page)).slice(-2));
    // On to the station; it stands there 15 s: asked once
    for (let k = -12; k <= 0; k++) { await at(ctx, 22, k * 10); await page.waitForTimeout(1000); }
    for (let k = 0; k < 15; k++) { await at(ctx, 22 + (k % 2 ? 0.3 : -0.3), 0); await page.waitForTimeout(1000); }
    check('T11: at the station: asked once, not again while it stands', (await events(page)).filter((e) => /^Vlak zastal/.test(e)).length === 1, (await events(page)).filter((e) => /^Vlak zastal/.test(e)).length);
    check('T11: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
