// Version 61: a sound beacon from the direction to go (setting, best with headphones); exploring the intersections
// around you (what leaves each one, which way, and the crossings on it); a point of the route you walk: go to it,
// your own note (said there, kept in the saved route), places around it, save it; your own platform point saved a few
// metres off the platform (or of another kind, named "3. nástupište") names the platform you are on.
// Run: node tests/test_v61.js [B1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const route = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(60, 0), { label: 'Roh' }), Object.assign(P(60, 60), { label: 'Lesná 6' })] };
// Around O: Lesná north-south, Čerešňová east (a crossing with lights 10 m out), a footpath west, a sidewalk drawn
// as its own line across Čerešňová (not an intersection), a driveway (left out)
const N = (id, n, e, tags) => Object.assign({ type: 'node', id: id }, P(n, e), tags ? { tags: tags } : {});
const W = (id, tags, pts) => ({ type: 'way', id: id, tags: tags, geometry: pts.map(([n, e]) => P(n, e)) });
const IX = { elements: [
  W(1, { highway: 'residential', name: 'Lesná' }, [[-60, 0], [0, 0], [60, 0]]),
  W(2, { highway: 'residential', name: 'Čerešňová' }, [[0, 0], [0, 10], [0, 30], [0, 60]]),
  W(3, { highway: 'footway' }, [[0, 0], [0, -40]]),
  W(4, { highway: 'footway', footway: 'sidewalk' }, [[-10, 30], [0, 30], [10, 30]]),
  W(5, { highway: 'service', service: 'driveway' }, [[30, 0], [30, -20]]),
  Object.assign(N(9, 0, 10), { tags: { highway: 'crossing', crossing: 'traffic_signals' } }),
] };
// A made-up station (as in test_v58): an island platform (x 13..19) without a number
const S0 = { lat: 47.9900, lon: 18.1700 };
const KX = 1 / (111320 * Math.cos(S0.lat * Math.PI / 180)), KY = 1 / 111320;
const SP = (x, y) => ({ lat: S0.lat + y * KY, lon: S0.lon + x * KX });
const G = (pts) => pts.map(([x, y]) => SP(x, y));
const box = (x1, x2, y1, y2) => G([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
const STATION = { elements: [
  { type: 'way', id: 1, tags: { railway: 'rail', 'railway:track_ref': '1' }, geometry: G([[0, -300], [0, 300]]) },
  { type: 'way', id: 2, tags: { railway: 'rail', 'railway:track_ref': '2' }, geometry: G([[10, -300], [10, 300]]) },
  { type: 'way', id: 10, tags: { railway: 'platform', public_transport: 'platform', loc_ref: '3' }, geometry: box(-7, -3, -150, 150) },
  { type: 'way', id: 11, tags: { railway: 'platform', public_transport: 'platform' }, geometry: box(13, 19, -150, 150) },
] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(o = {}) {
    const start = o.start || O;
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: start.lat, longitude: start.lon, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    const dialogs = (o.dialogs || []).slice();
    page.on('dialog', (d) => { const a = dialogs.shift(); if (a === null) d.dismiss(); else if (d.type() !== 'prompt') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    // Every tone the page plays: its pitch and where it is (left -1 .. right 1)
    await page.addInitScript(() => {
      window.__tones = [];
      class Param { constructor() { this.value = 0; } setValueAtTime() {} exponentialRampToValueAtTime() {} }
      class Node { constructor(kind) { this.kind = kind; this.frequency = new Param(); this.gain = new Param(); this.pan = new Param(); this.type = 'sine'; }
        connect(n) { this.next = n; return n; }
        start() { let n = this, pan = 0; while (n) { if (n.kind === 'pan') pan = n.pan.value; n = n.next; } window.__tones.push({ f: this.frequency.value, pan: Math.round(pan * 100) / 100, type: this.type, t: Date.now() }); }
        stop() {} }
      window.AudioContext = window.webkitAudioContext = class { constructor() { this.currentTime = 0; this.state = 'running'; this.destination = new Node('dest'); }
        createOscillator() { return new Node('osc'); } createGain() { return new Node('gain'); } createStereoPanner() { return new Node('pan'); } resume() { return Promise.resolve(); } };
    });
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, startAlignOn: false, autoRecalc: false, settingsOpen: true, voiceMode: 'off', unit: 'degrees', approachCues: 'off' }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify([a.route]));
    }, { settings: o.settings || {}, route: route });
    const log = await install(page, o.mode || {});
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.__alpha = 0; clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = window.__alpha; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs, log };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  const lastEv = async (page) => (await events(page)).slice(-1)[0];
  const setGeo = (ctx, p) => ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 });
  async function startRoute(page, ctx) {
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> text=/Domov/'); await page.waitForTimeout(300);
    await setGeo(ctx, P(0, 0)); await page.waitForTimeout(1200);
    await setGeo(ctx, P(3, 0)); await page.waitForTimeout(1000);
  }
  // The beacon's tones while the phone faces alpha (heading = 360 - alpha)
  async function tonesFacing(page, alpha, ms = 3000) {
    await page.evaluate((a) => { window.__alpha = a; }, alpha); await page.waitForTimeout(500);
    const from = await page.evaluate(() => window.__tones.length);
    await page.waitForTimeout(ms);
    return page.evaluate((from) => window.__tones.slice(from), from);
  }

  // ===== B1: the beacon (the next point is north): ahead high and in the middle, left/right by side, deep behind
  if (run('B1')) { const { ctx, page, errs } = await open({ settings: { beaconOn: true, soundOn: false } });
    await startRoute(page, ctx);
    const ahead = await tonesFacing(page, 0), east = await tonesFacing(page, 270), west = await tonesFacing(page, 90), south = await tonesFacing(page, 180);
    check('B1: facing the point: bright high tone in the middle, about every 1.2 s', ahead.length >= 2 && ahead.length <= 4 && ahead.every((x) => x.f === 880 && x.pan === 0 && x.type === 'triangle'), ahead);
    check('B1: facing east (the point is to the left): from the left', east.length >= 2 && east.every((x) => x.f === 620 && x.pan === -1), east);
    check('B1: facing west (the point is to the right): from the right', west.length >= 2 && west.every((x) => x.f === 620 && x.pan === 1), west);
    check('B1: facing away: a deep tone', south.length >= 2 && south.every((x) => x.f === 300), south);
    // Near the point (under 20 m): faster
    await page.evaluate(() => { window.__alpha = 0; });
    await setGeo(ctx, P(45, 0)); await page.waitForTimeout(1200);
    const near = await tonesFacing(page, 0, 3000);
    check('B1: near the point (15 m): faster, about every 0.6 s', near.length >= 4, near.length);
    check('B1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== B2: off by default: no tone
  if (run('B2')) { const { ctx, page, errs } = await open({ settings: { soundOn: false } });
    check('B2: the setting is off by default', !(await page.isChecked('#beaconOn')));
    await startRoute(page, ctx);
    const tones = await tonesFacing(page, 0, 3000);
    check('B2: off: no tone', tones.length === 0, tones);
    // Turned on: a tone at once (the tap lets the phone start the sound), then the beacon
    await page.check('#beaconOn'); await page.waitForTimeout(200);
    const after = await tonesFacing(page, 0, 2500);
    check('B2: turned on during the navigation: tones from now on', after.length >= 2, after);
    check('B2: remembered', JSON.parse(await page.evaluate(() => localStorage.getItem('directionAssistantSettings'))).beaconOn === true);
    check('B2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== I1: explore intersections: Lesná, Čerešňová and a footpath meet 20 m ahead
  if (run('I1')) { const { ctx, page, errs, log } = await open({ start: P(-20, 0), settings: { dirStyle: 'clock' }, mode: { ixWays: IX } });
    await page.click('#exploreIxBtn');
    await page.waitForFunction(() => { const e = document.getElementById('ixInfo'); return e && !/Hľadám/.test(e.textContent); }, null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const said = await lastEv(page);
    check('I1: said at once: the nearest intersection, where it is, and every way out of it clockwise from ahead, with the crossing',
      said === 'Križovatka Lesná, Čerešňová a chodník, 20 m, na 12 hodinách: Lesná, na 12 hodinách; Čerešňová, na 3 hodinách, s priechodom so semaforom; Lesná, na 6 hodinách; chodník, na 9 hodinách.', said);
    const heads = await page.$$eval('#sheetBody h3', (els) => els.map((e) => e.textContent));
    check('I1: one intersection: the sidewalk drawn across Čerešňová and the driveway are not intersections', heads.length === 1 && heads[0] === 'Križovatka Lesná, Čerešňová a chodník, 20 m, na 12 hodinách', heads);
    const items = await page.$$eval('#sheetBody li', (els) => els.map((e) => e.textContent));
    check('I1: the ways out as a list', items.length === 4 && items[1] === 'Čerešňová, na 3 hodinách, s priechodom so semaforom', items);
    check('I1: text at the top: how many and how directions are given', /^Križovatky do 130 m: 1, najbližšia prvá\. Smery sú podľa toho, kam je telefón otočený teraz\.$/.test(await page.textContent('#ixInfo')), await page.textContent('#ixInfo'));
    // Turned to face east: said again from there
    await page.evaluate(() => { window.__alpha = 270; }); await page.waitForTimeout(500);
    await page.click('#ixRefreshBtn'); await page.waitForTimeout(300);
    check('I1: directions again after turning (facing east)', /^Križovatka Lesná, Čerešňová a chodník, 20 m, na 9 hodinách: Čerešňová, na 12 hodinách, s priechodom so semaforom; Lesná, na 3 hodinách; chodník, na 6 hodinách; Lesná, na 9 hodinách\.$/.test(await lastEv(page)), await lastEv(page));
    check('I1: one download', log.ix === 1, log.ix);
    check('I1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== I2: the map servers don't answer (and the routing service neither): says so
  if (run('I2')) { const { ctx, page, errs } = await open({ start: P(-20, 0) });
    await page.click('#exploreIxBtn');
    await page.waitForFunction(() => { const e = document.getElementById('ixInfo'); return e && !/Hľadám/.test(e.textContent); }, null, { timeout: 30000 });
    check('I2: no data: says so', (await page.textContent('#ixInfo')) === 'Mapové servery neodpovedajú. Skúste to o chvíľu znova.', await page.textContent('#ixInfo'));
    check('I2: a button to try again', await page.isVisible('#ixReloadBtn'));
    check('I2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R1: a point of the route: your own note, said there and kept in the saved route
  if (run('R1')) { const { ctx, page, errs } = await open({ dialogs: ['Odbočte pri bytovke'], settings: { showNavSteps: true } });
    await startRoute(page, ctx);
    await page.click('#navStepsList button[data-i="1"]'); await page.waitForTimeout(300);
    check('R1: the point\'s options', (await page.textContent('#sheetTitle')) === '2. Roh' && await page.isVisible('#rpNoteBtn') && await page.isVisible('#rpAroundBtn') && await page.isVisible('#rpSavePlaceBtn'), await page.textContent('#sheetTitle'));
    check('R1: a saved route: no "save this route"', !(await page.isVisible('#rpSaveRouteBtn')));
    await page.click('#rpNoteBtn'); await page.waitForTimeout(300);
    // (version 62: then asked when to say it; the default is right at the point)
    check('R1: note saved, also for next time', (await lastEv(page)) === 'Poznámka uložená. Povie sa pri tomto bode, aj nabudúce na tejto trase. Povie sa presne pri bode.', await lastEv(page));
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes'))[0].waypoints[1].note);
    check('R1: kept in the saved route', stored === 'Odbočte pri bytovke', stored);
    check('R1: shown in the route instructions', /poznámka: Odbočte pri bytovke/.test(await page.textContent('#navStepsList button[data-i="1"]')), await page.textContent('#navStepsList button[data-i="1"]'));
    await page.click('#sheetCloseBtn');
    for (let n = 10; n <= 60; n += 10) { await setGeo(ctx, P(n, 0)); await page.waitForTimeout(900); }
    const ev = await events(page);
    const at = ev.find((e) => /^Roh\./.test(e));
    check('R1: said at the point', !!at && /Odbočte pri bytovke\./.test(at), ev.slice(-4));
    check('R1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R2: go to a later point; places around a point
  if (run('R2')) { const { ctx, page, errs } = await open({ settings: { showNavSteps: true } });
    await startRoute(page, ctx);
    await page.click('#navStepsList button[data-i="2"]'); await page.waitForTimeout(300);
    await page.click('#rpGoBtn'); await page.waitForTimeout(800);
    check('R2: "go to this point": it is the current target now', (await page.getAttribute('#navStepsList button[data-i="2"]', 'aria-current')) === 'step');
    await page.click('#navStepsList button[data-i="1"]'); await page.waitForTimeout(300);
    await page.click('#rpAroundBtn'); await page.waitForTimeout(300);
    check('R2: places around the point', (await page.textContent('#sheetTitle')) === 'Okolie: Roh', await page.textContent('#sheetTitle'));
    check('R2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== S1: your own platform point, saved 9 m off the platform, names it ("3. nástupište")
  for (const kind of ['Nástupište', 'Iné']) if (run('S1')) { const { ctx, page, errs } = await open({ start: SP(16, 0), mode: { station: STATION }, dialogs: ['Stanica', '', '3. nástupište', ''] });
    await page.click('#stationsBtn'); await page.click('#stNewBtn'); await page.waitForTimeout(800);
    await page.click('#stMapBtn');
    await page.waitForFunction(() => window.__events.some((e) => /^Z mapy: /.test(e)), null, { timeout: 15000 });
    await page.click('#stAddBtn'); await page.waitForTimeout(300);
    await page.click('#pickerList .picker-item >> text="' + kind + '"'); await page.waitForTimeout(1500);
    // (the GPS put it 9 m off the platform's edge)
    await page.evaluate((p) => { const pls = JSON.parse(localStorage.getItem('directionAssistantPlaces')); const o = pls[0].points.find((x) => !x.fromMap); o.lat = p.lat; o.lon = p.lon; localStorage.setItem('directionAssistantPlaces', JSON.stringify(pls)); }, SP(28, 40));
    const own = (await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantPlaces'))))[0].points.filter((x) => !x.fromMap);
    check('S1 (' + kind + '): your point saved with its name', own.length === 1 && own[0].label === '3. nástupište', own);
    await ctx.setGeolocation({ latitude: SP(16, 0).lat, longitude: SP(16, 0).lon, accuracy: 5 }); await page.waitForTimeout(1500);
    const n = (await events(page)).length;
    await page.click('#sheetBody .sheet-btn >> text=Kde som tu');
    await page.waitForFunction((n) => window.__events.length > n && !/^Zisťujem/.test(window.__events[window.__events.length - 1]), n, { timeout: 15000 });
    await page.waitForTimeout(300);
    const said = await lastEv(page);
    check('S1 (' + kind + '): on the platform: "Ste na nástupišti: 3. nástupište."', /^Ste na nástupišti: 3\. nástupište\./.test(said), said);
    check('S1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
