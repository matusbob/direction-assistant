// Version 64: the first metres of a route say every 5 m whether you are getting closer to the point ("Dobrý smer,
// 35 m." / "Pozor, vzďaľujete sa. Bod je ..."; setting, 30 m by default); how much of the route is left (setting, off
// by default: "Do cieľa ešte 2 pokyny.", "Toto je posledný pokyn pred cieľom.", halfway and thirds); the plan list has
// one item per different path and the cursor on the shortest (or the kind chosen in Settings), each with how many
// turns ("odbočiek: 2" / "bez odbočiek, stále rovno"); after the last turn "Potom už stále rovno až do cieľa, 120 m.".
// Run: node tests/test_v64.js [S1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT, LESNA, BETHLENA } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const route = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(80, 0), { label: 'Roh' }), Object.assign(P(80, 60), { label: 'Lesná 6' })] };
const corner = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(60, 0), { label: 'Roh' }), Object.assign(P(60, 60), { label: 'Lavička' }), Object.assign(P(60, 120), { label: 'Strom' }), Object.assign(P(60, 180), { label: 'Cieľ' })] };
const straight = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(60, 0), { label: 'Lavička' }), Object.assign(P(120, 0), { label: 'Strom' }), Object.assign(P(180, 0), { label: 'Cieľ' })] };
const long = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(40, 0), { label: 'A' }), Object.assign(P(80, 0), { label: 'B' }), Object.assign(P(120, 0), { label: 'C' }), Object.assign(P(160, 0), { label: 'Cieľ' })] };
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
  async function walkTo(page, ctx, n, from = 10, step = 5) { for (let k = from; step > 0 ? k <= n : k >= n; k += step) { await setGeo(ctx, P(k, 0)); await page.waitForTimeout(1000); } }

  // ===== S1: the first 30 m: every 5 m "Dobrý smer, N m.", then nothing more of it
  if (run('S1')) { const { ctx, page, errs } = await open();
    await startRoute(page, ctx);
    await walkTo(page, ctx, 58, 8, 5);
    const ok = (await events(page)).filter((e) => /^Dobrý smer, \d+ m\.$/.test(e));
    check('S1: right way, every 5 m for about 30 m', ok.length >= 4 && ok.length <= 7, ok);
    check('S1: the distance goes down', ok.length >= 2 && parseInt(ok[0].match(/\d+/)[0], 10) > parseInt(ok[ok.length - 1].match(/\d+/)[0], 10), ok);
    check('S1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== S2: the wrong way at the start: said at once, with where the point is
  if (run('S2')) { const { ctx, page, errs } = await open();
    await startRoute(page, ctx);
    await walkTo(page, ctx, -14, -2, -6);
    const away = (await events(page)).filter((e) => /^Pozor, vzďaľujete sa\. Bod je .+, \d+ m\.$/.test(e));
    check('S2: "Pozor, vzďaľujete sa. Bod je vpredu, 85 m."', away.length >= 1 && /Bod je vpredu, \d+ m/.test(away[0]), (await events(page)).slice(-4));
    check('S2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== S3: turned off: nothing
  if (run('S3')) { const { ctx, page, errs } = await open({ settings: { startCheckM: '0' } });
    await startRoute(page, ctx);
    await walkTo(page, ctx, 33, 8, 5);
    check('S3: off: nothing', !(await events(page)).some((e) => /^(Dobrý smer|Pozor, vzďaľujete|Nepribližujete)/.test(e)));
    check('S3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== P1: how much is left (setting): thirds, halfway and the last instructions
  if (run('P1')) { const { ctx, page, errs } = await open({ route: long, settings: { progressSay: 'thirds', startCheckM: '0' } });
    await startRoute(page, ctx);
    await walkTo(page, ctx, 160, 10, 5);
    const ev = await events(page);
    const prog = ev.filter((e) => /^(Tretina trasy za vami|Polovica trasy|Dve tretiny trasy za vami), do cieľa \d+ m\.$/.test(e));
    check('P1: a third, halfway, two thirds, each once and in order', prog.length === 3 && /^Tretina/.test(prog[0]) && /^Polovica/.test(prog[1]) && /^Dve tretiny/.test(prog[2]), prog);
    const at = (lbl) => ev.find((e) => e.startsWith(lbl + '.')) || '';
    check('P1: at A: "Do cieľa ešte 2 pokyny."', /Do cieľa ešte 2 pokyny\.$/.test(at('A')), at('A'));
    check('P1: at B: "Do cieľa ešte 1 pokyn."', /Do cieľa ešte 1 pokyn\.$/.test(at('B')), at('B'));
    check('P1: at C: "Toto je posledný pokyn pred cieľom."', /Toto je posledný pokyn pred cieľom\.$/.test(at('C')), at('C'));
    check('P1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== P2: off by default
  if (run('P2')) { const { ctx, page, errs } = await open({ route: long, settings: { startCheckM: '0' } });
    check('P2: off by default', (await page.inputValue('#progressSay')) === 'off' && (await page.inputValue('#startCheckM')) === '0');
    await startRoute(page, ctx);
    await walkTo(page, ctx, 125, 10, 5);
    check('P2: nothing said', !(await events(page)).some((e) => /pokyn(y)? pred cieľom|Do cieľa ešte|Polovica trasy|Tretina trasy/.test(e)));
    check('P2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R1: after the last turn: straight on to the destination; a route with no turn: at its start
  if (run('R1')) { const { ctx, page, errs } = await open({ route: corner, settings: { startCheckM: '0' } });
    await startRoute(page, ctx);
    await walkTo(page, ctx, 60, 10, 10);
    for (let e = 10; e <= 30; e += 10) { await ctx.setGeolocation({ latitude: P(60, e).lat, longitude: P(60, e).lon, accuracy: 5 }); await page.waitForTimeout(1000); }
    const at = (await events(page)).find((e) => /^Roh\./.test(e)) || '';
    check('R1: at the last turn: "Potom už stále rovno až do cieľa, 180 m."', /Potom už stále rovno až do cieľa, 180 m\.$/.test(at), at);
    check('R1: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  if (run('R2')) { const { ctx, page, errs } = await open({ route: straight, settings: { startCheckM: '0' } });
    await startRoute(page, ctx);
    const st = (await events(page)).find((e) => /^Štart\./.test(e)) || '';
    check('R2: no turn at all: "Celá trasa je stále rovno, 180 m." at the start', /Celá trasa je stále rovno, 180 m\.$/.test(st), st);
    check('R2: no page errors', errs.length === 0, errs);
    await ctx.close(); }
  if (run('R3')) { const { ctx, page, errs } = await open({ route: corner, settings: { startCheckM: '0', straightEndOn: false } });
    await startRoute(page, ctx);
    await walkTo(page, ctx, 60, 10, 10);
    check('R3: turned off: not said', !(await events(page)).some((e) => /stále rovno až do cieľa/.test(e)));
    check('R3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== L1: the plan list: the cursor on the kind chosen in Settings
  if (run('L1')) { const home = { id: 'b1', name: 'Bethlena', createdAt: 2, waypoints: [{ lat: BETHLENA.lat, lon: BETHLENA.lon, label: 'Bethlena' }] };
    for (const want of ['shortest', 'planNamed']) {
      const { ctx, page, errs } = await open({ route: home, settings: { planFocus: want } });
      await ctx.setGeolocation(LESNA); await page.waitForTimeout(800);
      await page.click('#routesBtn');
      await page.click('#routeList button >> text=Naplánovať trasu sem');
      await page.waitForFunction(() => { const e = document.getElementById('planMsg'); return e && !/Plánujem/.test(e.textContent) && document.querySelector('#sheetBody [data-variants]'); }, null, { timeout: 60000 });
      await page.waitForTimeout(300);
      const act = await page.evaluate(() => document.activeElement && document.activeElement.dataset.variants);
      const first = await page.getAttribute('#sheetBody [data-variants] >> nth=0', 'data-variants');
      const items = await page.$$eval('#sheetBody [data-variants]', (els) => els.map((e) => e.textContent));
      check('L1: each item says how many turns', items.length > 0 && items.every((x) => /, (odbočiek: \d+|bez odbočiek, stále rovno)(,|$)/.test(x)), items);
      check('L1 (' + want + '): the cursor', want === 'shortest' ? act === first : act && act.split(' ').includes('planNamed'), [act, first]);
      check('L1: no page errors', errs.length === 0, errs);
      await ctx.close();
    } }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
