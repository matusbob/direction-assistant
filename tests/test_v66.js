// Version 66: connections by train, bus or tram (Transitous) and a trip on foot + bus: the list (the same train from
// two sources once), the connection with its stops, the trip: walking parts with the walking navigation, the ride
// followed by GPS (boarding, the timetabled countdown with about 30 s, how much is done, the next stop, prepare to get
// off, get off), then on to the destination.
// Run: node tests/test_v66.js [T1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const iso = (ms) => new Date(ms).toISOString();
const NAMES = ['Ružová', 'Hradná', 'Lesná', 'Park', 'Škola'];
const STOPS = [0, 300, 600, 900, 1200].map((n, k) => Object.assign({ name: NAMES[k] }, P(n, 0)));
function itin(depIn, line = '40') {
  const dep = Date.now() + depIn * 1000;
  return { duration: 600, startTime: iso(dep - 60000), endTime: iso(dep + 500000), transfers: 0, legs: [
    { mode: 'WALK', duration: 60, startTime: iso(dep - 60000), endTime: iso(dep), from: Object.assign({ name: 'START' }, O), to: Object.assign({}, STOPS[0]) },
    { mode: 'BUS', routeShortName: line, displayName: line, headsign: 'Nové SND', realTime: false, duration: 480, startTime: iso(dep), endTime: iso(dep + 480000),
      from: Object.assign({ track: 'B', departure: iso(dep) }, STOPS[0]), intermediateStops: STOPS.slice(1, 4).map((x, k) => Object.assign({ arrival: iso(dep + (k + 1) * 120000) }, x)),
      to: Object.assign({ arrival: iso(dep + 480000) }, STOPS[4]) },
    { mode: 'WALK', duration: 30, startTime: iso(dep + 480000), endTime: iso(dep + 500000), from: Object.assign({}, STOPS[4]), to: Object.assign({ name: 'END' }, STOPS[4]) }] };
}
const school = { id: 'sk', name: 'Škola', createdAt: 1, waypoints: [Object.assign({ label: 'Škola' }, STOPS[4])] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(mode, settings = {}) {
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
      localStorage.setItem('directionAssistantRoutes', JSON.stringify([a.school]));
    }, { settings, school });
    const log = await install(page, mode);
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs, log };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  async function connections(page) {
    await page.click('#routesBtn'); await page.click('#routeList button >> text=Vlak, bus, električka sem');
    await page.waitForFunction(() => { const e = document.getElementById('transitMsg'); return e && !/Hľadám/.test(e.textContent); }, null, { timeout: 20000 });
    await page.waitForTimeout(200);
    return page.$$eval('#sheetBody [data-it]', (els) => els.map((e) => e.textContent));
  }

  // ===== T1: the list and one connection
  if (run('T1')) { const { ctx, page, errs, log } = await open({ transit: (() => { const a = itin(600); return { itineraries: [a, JSON.parse(JSON.stringify(a)), itin(1200, '70')], nextPageCursor: 'LATER|1' }; })() });
    const items = await connections(page);
    check('T1: asked from where you are to the place', log.transit.length === 1 && /fromPlace=47\.975000,18\.160000&toPlace=/.test(log.transit[0]), log.transit);
    check('T1: walks of up to 45 minutes to and from the stops (a home 2.5 km from its station)', /&maxPreTransitTime=2700&maxPostTransitTime=2700/.test(log.transit[0]), log.transit);
    check('T1: the same bus from two sources once: two connections', items.length === 2, items);
    check('T1: a connection in words', /^Odchod \d\d:\d\d \(o 9 min\), príchod \d\d:\d\d, 10 min, bez prestupu: pešo 1 min do: Ružová; autobus 40 smer Nové SND, odchod \d\d:\d\d z: Ružová \(nástupište alebo koľaj B\), príchod \d\d:\d\d do: Škola, zastávky po ceste: 3; pešo 1 min do: Škola\.$/.test(items[0]), items[0]);
    check('T1: said at once, the cursor on the first', /^Spojení: 2, najskoršie prvé\. Odchod /.test((await events(page)).slice(-1)[0]) && await page.evaluate(() => document.activeElement && document.activeElement.dataset.it === '0'));
    check('T1: later connections and where the timetables come from', await page.isVisible('#transitLaterBtn') && /Transitous/.test(await page.textContent('#sheetBody')));
    await page.click('#sheetBody [data-it="0"]'); await page.waitForTimeout(300);
    const detail = await page.$$eval('#sheetBody li', (els) => els.map((e) => e.textContent));
    check('T1: the connection with its stops and their times', detail.some((x) => /^Hradná, \d\d:\d\d$/.test(x)) && detail.some((x) => /^Park, \d\d:\d\d$/.test(x)) && await page.isVisible('#tripStartBtn'), detail);
    check('T1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== T2: the trip: at the stop, the countdown, the ride, get off, done
  if (run('T2')) { const { ctx, page, errs } = await open({ transit: { itineraries: [itin(38)] } });
    await connections(page);
    await page.click('#sheetBody [data-it="0"]'); await page.waitForTimeout(300);
    await page.click('#tripStartBtn'); await page.waitForTimeout(1500);
    let ev = await events(page);
    const board = ev.find((e) => /^Nastúpte:/.test(e)) || '';
    check('T2: at the stop already: boarding at once', /^Nastúpte: autobus 40 smer Nové SND, odchod \d\d:\d\d z: Ružová\. \(nástupište alebo koľaj B\)\. Vystúpite: Škola, príchod \d\d:\d\d, zastávok pred ňou: 3\. Časy sú podľa cestovného poriadku\.$/.test(board), board);
    check('T2: the trip buttons', await page.isVisible('#tripInfoBtn') && await page.isVisible('#tripNextBtn') && await page.isVisible('#tripStopBtn'));
    await page.waitForTimeout(10000);
    ev = await events(page);
    check('T2: by the timetable: about 30 s', ev.includes('Odchod podľa cestovného poriadku približne o 30 sekúnd.'), ev.slice(-3));
    for (let n = 50; n <= 1200; n += 50) { const p = P(n, 0); await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(500); }
    ev = await events(page);
    const ride = ev.filter((e) => /^(Za vami je|Ďalšia zastávka|Pripravte sa|Vystúpte)/.test(e));
    check('T2: how much is done: 20, 50, 75, 90, 95 %', ['20', '50', '75', '90', '95'].every((n) => ride.some((e) => new RegExp('^Za vami je ' + n + ' % jazdy, do: Škola ešte ').test(e))), ride);
    check('T2: the next stops (Lesná, Park), then prepare to get off, then get off', (() => { const i1 = ride.findIndex((e) => /^Ďalšia zastávka: Lesná, /.test(e)), i2 = ride.findIndex((e) => /^Ďalšia zastávka: Park, /.test(e)), i3 = ride.indexOf('Pripravte sa vystúpiť: ďalšia zastávka je Škola.'), i4 = ride.indexOf('Vystúpte: Škola.'); return i1 >= 0 && i1 < i2 && i2 < i3 && i3 < i4; })(), ride);
    check('T2: prepare to get off once', ride.filter((e) => /^Pripravte sa/.test(e)).length === 1, ride);
    await page.click('#tripInfoBtn'); await page.waitForTimeout(200);
    check('T2: where am I on the trip', /^autobus 40 do: Škola, 100 %\. Vystúpite: Škola/.test((await events(page)).slice(-1)[0]), (await events(page)).slice(-1)[0]);
    await page.click('#tripNextBtn'); await page.waitForTimeout(1500);
    check('T2: off the bus at the destination: done', (await events(page)).includes('Ste v cieli: Škola. Cesta skončila.'), (await events(page)).slice(-3));
    check('T2: the trip buttons gone', !(await page.isVisible('#tripInfoBtn')) && !(await page.isVisible('#tripStopBtn')));
    check('T2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== T3: nothing found / the service does not answer
  if (run('T3')) { let { ctx, page, errs } = await open({ transit: { itineraries: [] } });
    await connections(page);
    check('T3: no connection: says what it knows', /^Spojenie sa nenašlo\. Transitous pozná vlaky na Slovensku/.test(await page.textContent('#transitMsg')), await page.textContent('#transitMsg'));
    await ctx.close();
    ({ ctx, page, errs } = await open({}));
    await connections(page);
    check('T3: no answer: says so', (await page.textContent('#transitMsg')) === 'Služba cestovných poriadkov neodpovedá. Skúste to o chvíľu znova.');
    check('T3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== T4: ending the trip
  if (run('T4')) { const { ctx, page, errs } = await open({ transit: { itineraries: [itin(600)] } });
    await connections(page);
    await page.click('#sheetBody [data-it="0"]'); await page.waitForTimeout(300);
    await page.click('#tripStartBtn'); await page.waitForTimeout(1500);
    await page.click('#tripStopBtn'); await page.waitForTimeout(300);
    check('T4: ended', (await events(page)).slice(-1)[0] === 'Cesta verejnou dopravou je ukončená.' && !(await page.isVisible('#tripInfoBtn')));
    check('T4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
