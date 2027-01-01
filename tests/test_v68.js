// Version 68: my stop for a saved place (the stops around it, one item per name; connections end there), staying on a
// tram that turns at its last stop and goes on to my stop (two trips in the timetables), extra time for changes,
// "prepare to get off" minutes before arriving, and my own saved route for the walk from my stop.
// Run: node tests/test_v68.js [V1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 48.1500, lon: 17.1000 };
const M_LAT = 1 / 111320, M_LON = 1 / 74300;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const iso = (ms) => new Date(ms).toISOString();
// A tram line north: Ružová, Hradná, Jesenského, then its last stop Nám. Ľ. Štúra; it turns there and goes on east to
// Šafárikovo nám. (my stop, 100 m from the place) and Centrum
const st = (name, id, n, e, t) => Object.assign({ name: name, stopId: id, arrival: iso(t), departure: iso(t) }, P(n, e));
const place = P(900, 400);
let T0;
function world() {
  T0 = Date.now() + 20000;
  const m = 60000;
  const a = [st('Ružová', 'ru', 0, 0, T0), st('Hradná', 'hr', 300, 0, T0 + 2 * m), st('Jesenského', 'je', 600, 0, T0 + 4 * m), st('Nám. Ľ. Štúra', 'stu', 900, 0, T0 + 6 * m)];
  const b = [st('Nám. Ľ. Štúra', 'stu', 900, 0, T0 + 7 * m), st('Šafárikovo nám.', 'saf1', 900, 500, T0 + 9 * m), st('Centrum', 'ce', 900, 900, T0 + 11 * m)];
  const tram = { mode: 'TRAM', routeShortName: '1', displayName: '1', headsign: 'Nám. Ľ. Štúra', tripId: 'T1a', realTime: false, startTime: a[0].departure, endTime: a[2].arrival, duration: 240,
    from: Object.assign({ track: 'A' }, a[0]), intermediateStops: [a[1]], to: a[2] };
  const plan = { itineraries: [{ startTime: iso(T0 - 60000), endTime: iso(T0 + 4 * m + 300000), duration: 600, transfers: 0, legs: [
    { mode: 'WALK', duration: 60, startTime: iso(T0 - 60000), endTime: iso(T0), from: Object.assign({ name: 'START' }, O), to: Object.assign({}, a[0]) },
    tram,
    { mode: 'WALK', duration: 300, distance: 420, startTime: a[2].arrival, endTime: iso(T0 + 4 * m + 300000), from: Object.assign({}, a[2]), to: Object.assign({ name: 'END' }, place) }] }] };
  const trip = (stops, id) => ({ legs: [{ mode: 'TRAM', tripId: id, from: stops[0], intermediateStops: stops.slice(1, -1), to: stops[stops.length - 1] }] });
  return { a, b, plan, trip };
}
const routes = [
  { id: 'kat', name: 'Katedra', createdAt: 1, waypoints: [Object.assign({ label: 'Katedra' }, place)] },
  { id: 'own', name: 'Zo Šafka do školy', createdAt: 2, waypoints: [Object.assign({ label: 'Zastávka' }, P(900, 500)), Object.assign({ label: 'Katedra' }, place)] }];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(transit, settings = {}, seed = routes) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: O.lat, longitude: O.lon, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    page.on('dialog', (d) => d.accept());
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, settingsOpen: true, voiceMode: 'off' }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify(a.seed));
    }, { settings, seed });
    const log = await install(page, { transit: transit });
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs, log };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  const waitMsg = (page, id, re) => page.waitForFunction(([i, r]) => { const e = document.getElementById(i); return e && !new RegExp(r).test(e.textContent); }, [id, re], { timeout: 20000 });
  async function connections(page) {
    await page.click('#routesBtn');
    await page.click('#routeList button >> text=Vlak, bus, električka sem');
    await waitMsg(page, 'transitMsg', 'Hľadám'); await page.waitForTimeout(200);
  }
  const items = (page) => page.$$eval('#sheetBody [data-it]', (els) => els.map((e) => e.textContent));
  // The answers: the plan, the trips, the departures at the last stop, the stops around the place
  function answers(w, opt = {}) {
    return (url) => {
      if (/\/map\/stops/.test(url)) return [
        { stopId: 'saf1', name: 'Šafárikovo nám.', lat: P(900, 500).lat, lon: P(900, 500).lon }, { stopId: 'saf2', name: 'Šafárikovo nám.', lat: P(880, 520).lat, lon: P(880, 520).lon },
        { stopId: 'je', name: 'Jesenského', lat: P(600, 0).lat, lon: P(600, 0).lon }, { stopId: 'stu', name: 'Nám. Ľ. Štúra', lat: P(900, 0).lat, lon: P(900, 0).lon }];
      if (/\/trip\?tripId=T1a/.test(url)) return w.trip(w.a, 'T1a');
      if (/\/trip\?tripId=T1b/.test(url)) return w.trip(w.b, 'T1b');
      if (/\/stoptimes/.test(url)) return opt.noTurn ? { stopTimes: [] } : { stopTimes: [{ tripId: 'T1b', mode: 'TRAM', routeShortName: '1', displayName: '1', headsign: 'Centrum', place: w.b[0] }] };
      if (/\/plan/.test(url) && /toPlace=saf1/.test(url)) return opt.direct ? { itineraries: [{ startTime: iso(T0 - 60000), endTime: iso(T0 + 480000), duration: 540, transfers: 0, legs: [
        { mode: 'WALK', duration: 60, startTime: iso(T0 - 60000), endTime: iso(T0), from: Object.assign({ name: 'START' }, O), to: Object.assign({}, w.a[0]) },
        { mode: 'BUS', routeShortName: '93', displayName: '93', headsign: 'Centrum', tripId: 'B93', startTime: iso(T0), endTime: w.b[1].arrival, duration: 540, from: Object.assign({}, w.a[0]), intermediateStops: [], to: Object.assign({}, w.b[1]) },
        { mode: 'WALK', duration: 10, startTime: w.b[1].arrival, endTime: w.b[1].arrival, from: Object.assign({}, w.b[1]), to: Object.assign({ name: 'END' }, w.b[1]) }] }] } : { itineraries: [] };
      if (/\/plan/.test(url)) return w.plan;
      return null;
    };
  }

  // ===== V1: choosing my stop, the connection stays on the tram to it
  if (run('V1')) { const w = world(); const { ctx, page, errs, log } = await open(answers(w));
    await connections(page);
    check('V1: extra time for changes, 5 min by default', /&additionalTransferTime=5(&|$)/.test(log.transit[0]), log.transit[0]);
    check('V1: without my stop, the planner\'s connection (off at Jesenského)', /električka 1 smer Nám\. Ľ\. Štúra, .*príchod \d\d:\d\d do: Jesenského/.test((await items(page))[0] || ''), await items(page));
    check('V1: my stop can be set', (await page.textContent('#myStopBtn')) === 'Nastaviť moju zastávku pre toto miesto (kde chcem vystupovať)');
    await page.click('#myStopBtn'); await waitMsg(page, 'myStopMsg', 'Hľadám');
    const list = await page.$$eval('#sheetBody [data-stop]', (els) => els.map((e) => e.textContent));
    check('V1: the stops around, one per name, the nearest first', list[0] === 'Šafárikovo nám., 100 m od miesta' && list.filter((x) => /^Šafárikovo/.test(x)).length === 1 && list.length === 3, list);
    check('V1: the cursor on the nearest', await page.evaluate(() => document.activeElement && document.activeElement.dataset.stop === '0'));
    await page.click('#sheetBody [data-stop="0"]');
    await waitMsg(page, 'transitMsg', 'Hľadám'); await page.waitForTimeout(300);
    const ev = await events(page);
    check('V1: my stop saved and said', ev.includes('Moja zastávka pre Katedra: Šafárikovo nám.. Spojenia budú končiť tam.') || ev.some((e) => /^Moja zastávka pre Katedra: Šafárikovo nám\./.test(e)), ev.slice(-3));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes')).find((r) => r.id === 'kat').transitStop);
    check('V1: stored with the place, all its platforms', saved && saved.name === 'Šafárikovo nám.' && saved.ids.join() === 'saf1,saf2', saved);
    const it = (await items(page))[0] || '';
    check('V1: the tram to my stop: it turns at Štúra, stay on', /električka 1 smer Nám\. Ľ\. Štúra, odchod \d\d:\d\d z: Ružová \(nástupište alebo koľaj A\), na zastávke Nám\. Ľ\. Štúra sa otáča, zostaňte sedieť, príchod \d\d:\d\d do: Šafárikovo nám\., zastávky po ceste: 3; pešo 1 min do: Katedra\.$/.test(it), it);
    check('V1: said where you get off', /Vystupujete na mojej zastávke: Šafárikovo nám\./.test(await page.textContent('#transitMsg')), await page.textContent('#transitMsg'));
    check('V1: the button names my stop', (await page.textContent('#myStopBtn')) === 'Moja zastávka pre toto miesto: Šafárikovo nám. (zmeniť)');
    check('V1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== V2: the ride: stay on where it turns, prepare minutes before, get off at my stop, my own route from there
  if (run('V2')) { const w = world();
    const seed = JSON.parse(JSON.stringify(routes)); seed[0].transitStop = { name: 'Šafárikovo nám.', lat: P(900, 500).lat, lon: P(900, 500).lon, ids: ['saf1', 'saf2'] };
    const { ctx, page, errs } = await open(answers(w), { rideDepCount: 'off' }, seed);
    await connections(page);
    await page.click('#sheetBody [data-it="0"]'); await page.waitForTimeout(300);
    await page.click('#tripStartBtn'); await page.waitForTimeout(1500);
    let ev = await events(page);
    const board = ev.find((e) => /^Nastúpte:/.test(e)) || '';
    check('V2: boarding says it turns and to stay on', /Vystúpite: Šafárikovo nám\., príchod \d\d:\d\d, zastávok pred ňou: 3\. Na zastávke Nám\. Ľ\. Štúra sa otáča a pokračuje ďalej: zostaňte sedieť\. Časy sú podľa cestovného poriadku\.$/.test(board), board);
    await page.waitForTimeout(19000);
    const way = [];
    for (let n = 50; n <= 900; n += 50) way.push(P(n, 0));
    for (let e = 50; e <= 500; e += 50) way.push(P(900, e));
    for (const p of way) { await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(1100); }
    await page.waitForTimeout(3500);
    ev = await events(page);
    const ride = ev.filter((e) => /^(Ďalšia zastávka|Pripravte sa|Vystúpte|Pešo)/.test(e));
    check('V2: at Štúra: it turns here, stay on', ride.some((e) => /^Ďalšia zastávka: Nám\. Ľ\. Štúra, \d\d:\d\d\. Tu sa otáča: zostaňte sedieť, vystupujete na: Šafárikovo nám\.$/.test(e)), ride);
    check('V2: prepare to get off minutes before (3 min setting, by the GPS)', ride.filter((e) => /^Pripravte sa vystúpiť: o \d+ min ste v: Šafárikovo nám\.$/.test(e)).length === 1, ride);
    check('V2: get off at my stop, not before', ride.includes('Vystúpte: Šafárikovo nám.') && !ride.some((e) => /^Vystúpte: (Jesenského|Nám)/.test(e)), ride);
    await page.click('#tripNextBtn'); await page.waitForTimeout(2500);
    ev = await events(page);
    check('V2: then on foot by my own route from my stop', ev.includes('Pešo po mojej trase: Zo Šafka do školy.'), ev.slice(-4));
    check('V2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== V3: no way to my stop by the planner's trams: connections to my stop itself, first
  if (run('V3')) { const w = world();
    const seed = JSON.parse(JSON.stringify(routes)); seed[0].transitStop = { name: 'Šafárikovo nám.', lat: P(900, 500).lat, lon: P(900, 500).lon, ids: ['saf1', 'saf2'] };
    const { ctx, page, errs, log } = await open(answers(w, { noTurn: true, direct: true }), { transferExtra: '0' }, seed);
    await connections(page);
    const its = await items(page);
    check('V3: no extra change time when set to no', !/additionalTransferTime/.test(log.transit[0]), log.transit[0]);
    check('V3: asked for connections to my stop', log.transit.some((u) => /\/plan\?.*toPlace=saf1/.test(u)), log.transit);
    check('V3: the one to my stop first, then the planner\'s', /autobus 93 .*do: Šafárikovo nám\./.test(its[0] || '') && /do: Jesenského/.test(its[1] || ''), its);
    check('V3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== V4: my stop removed; a place that isn't saved has no my-stop button; settings in English
  if (run('V4')) { const w = world();
    const seed = JSON.parse(JSON.stringify(routes)); seed[0].transitStop = { name: 'Šafárikovo nám.', lat: P(900, 500).lat, lon: P(900, 500).lon, ids: ['saf1'] };
    const { ctx, page, errs } = await open(answers(w), {}, seed);
    await connections(page);
    await page.click('#myStopBtn'); await waitMsg(page, 'myStopMsg', 'Hľadám');
    await page.click('#myStopClearBtn'); await waitMsg(page, 'transitMsg', 'Hľadám'); await page.waitForTimeout(300);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes')).find((r) => r.id === 'kat').transitStop);
    check('V4: removed', saved === undefined && (await events(page)).some((e) => e === 'Moja zastávka zrušená: kde vystúpiť, vyberie plánovač.'), saved);
    check('V4: the settings and their defaults', await page.evaluate(() => document.getElementById('ridePrepMin').value === '3' && document.getElementById('transferExtra').value === '5' && document.getElementById('ownWalkRoutes').checked));
    check('V4: the labels in Slovak', (await page.textContent('#lblTransferExtra')) === 'Pri prestupe počítať s časom navyše (spojenia s kratším prestupom sa neponúknu)' && (await page.$eval('#ridePrepMin', (e) => e.options[0].text)) === 'Nie');
    check('V4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
