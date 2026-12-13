// Version 54: when a recorded route is finished, the streets it went along are found and offered as its name,
// with "from - to" by the addresses of its start and end, the usual name by date and your own name.
// Run: node tests/test_v54.js [N1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT, LESNA } = require('./mocks.js');
const APP = 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const M_LAT = 1 / 111320;
const P0 = { lat: LESNA.latitude, lon: LESNA.longitude };
// Edges as the routing service answers them: names, length in km
const EDGES = [{ names: ['Lesná'], length: 0.08 }, { names: [], length: 0.05, begin_shape_index: 1 }, { names: ['S. H. Vajanského'], length: 0.06 }, { names: ['S. H. Vajanského'], length: 0.03 },
  { names: ['Nábrežná'], length: 0.01 }, { names: ['G. Bethlena'], length: 0.12 }];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); };
  const run = (n) => !only || only === n;
  async function open(mode = {}, settings = {}, dialogs = []) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: LESNA });
    const page = await ctx.newPage();
    const errs = [], asked = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    page.on('dialog', (d) => { asked.push(d.message() + ' [' + d.defaultValue() + ']'); const a = dialogs.shift(); if (a === null) d.dismiss(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, nextTurnOn: false, routeIntroOn: false, liveDistOn: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift' }, a)));
    }, settings);
    const log = await install(page, mode);
    await page.goto(APP);
    await page.waitForTimeout(400);
    return { ctx, page, log, errs, asked };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  async function record(page, ctx) {
    await page.click('#routesBtn'); await page.click('#recordRouteBtn'); await page.waitForTimeout(400);
    // North 150 m, a fix a second
    for (let m = 0; m <= 150; m += 6) { await ctx.setGeolocation({ latitude: P0.lat + m * M_LAT, longitude: P0.lon, accuracy: 5 }); await page.waitForTimeout(350); }
    await page.waitForTimeout(400);
    await page.click('#finishRouteBtn');
  }
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes') || '[]'));

  if (run('N1')) { const { ctx, page, log, errs } = await open({ trackEdges: EDGES });
    check('N1: setting on by default', await page.isChecked('#routeNameStreets'));
    await record(page, ctx);
    await page.waitForSelector('#pickerOverlay:not([hidden])', { timeout: 20000 });
    check('N1: says it is finding the streets', (await events(page)).includes('Zisťujem, cez ktoré ulice ide trasa...'));
    check('N1: asked the router once with the track', log.track === 1, log.track);
    check('N1: titled', (await page.textContent('#pickerTitle')) === 'Pomenujte trasu');
    const opts = await page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
    // Lesná; the unnamed 50 m beside a street (address service: by latitude); Vajanského 90 m; Nábrežná 10 m is too short; Bethlena
    check('N1: names by the streets, from-to, by date, own name', /^Lesná – S\. H\. Vajanského – G\. Bethlena$/.test(opts[0]) && /^Lesná 6 – .+ 6$/.test(opts[1]) && /^Trasa /.test(opts[2]) && opts[3] === 'Vlastný názov' && opts.length === 4, opts);
    await page.click('#pickerList .picker-item >> nth=0'); await page.waitForTimeout(300);
    const r = (await saved(page))[0];
    check('N1: saved with that name and its streets', r && r.name === opts[0] && JSON.stringify(r.streets) === JSON.stringify(['Lesná', 'S. H. Vajanského', 'G. Bethlena']), r && { name: r.name, streets: r.streets });
    check('N1: said saved', (await events(page)).includes('Trasa uložená.') || (await events(page)).some((e) => /uložen/.test(e)), (await events(page)).slice(-2));
    const btn = await page.$$eval('#routeList .picker-item', (els) => els.map((e) => e.textContent));
    check('N1: the list doesn\'t repeat the streets when the name has them', btn.some((t) => /^Lesná – S\. H\. Vajanského – G\. Bethlena \(\d+\)$/.test(t)), btn);
    check('N1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('N2')) { const { ctx, page, errs, asked } = await open({ trackEdges: EDGES }, {}, ['Do práce']);
    await record(page, ctx);
    await page.waitForSelector('#pickerOverlay:not([hidden])', { timeout: 20000 });
    await page.click('#pickerList .picker-item >> text=Vlastný názov'); await page.waitForTimeout(300);
    check('N2: own name: asked with the streets filled in', /^Pomenuj túto trasu: \[Lesná – S\. H\. Vajanského – G\. Bethlena\]$/.test(asked[0] || ''), asked);
    const r = (await saved(page))[0];
    check('N2: saved with your name', r && r.name === 'Do práce', r && r.name);
    const btn = await page.$$eval('#routeList .picker-item', (els) => els.map((e) => e.textContent));
    check('N2: the list says which streets', btn.some((t) => /^Do práce \(\d+\), cez Lesná, S\. H\. Vajanského, G\. Bethlena$/.test(t)), btn);
    check('N2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('N3')) { const { ctx, page, errs, asked } = await open({ trackEdges: EDGES }, {}, [undefined]);
    await record(page, ctx);
    await page.waitForSelector('#pickerOverlay:not([hidden])', { timeout: 20000 });
    // Closed without choosing (Back): not lost, the name is asked as before, the first suggestion filled in
    await page.click('#pickerOverlay .topback'); await page.waitForTimeout(400);
    check('N3: closed: asked for a name', /^Pomenuj túto trasu: \[Lesná – /.test(asked[0] || ''), asked);
    check('N3: saved', (await saved(page)).length === 1);
    check('N3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('N4')) { const { ctx, page, log, errs, asked } = await open({ traceFail: true, nomiFail: true }, {}, [undefined]);
    await record(page, ctx);
    await page.waitForSelector('#pickerOverlay:not([hidden])', { timeout: 25000 });
    const opts = await page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
    check('N4: no internet: the name by date and your own name', opts.length === 2 && /^Trasa /.test(opts[0]) && opts[1] === 'Vlastný názov', opts);
    check('N4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('N5')) { const { ctx, page, log, errs, asked } = await open({ trackEdges: EDGES }, { routeNameStreets: false }, [undefined]);
    await record(page, ctx);
    await page.waitForTimeout(600);
    check('N5: setting off: asked as before', /^Pomenuj túto trasu: \[Trasa /.test(asked[0] || ''), asked);
    check('N5: nothing looked up', !log.track);
    check('N5: saved', (await saved(page)).length === 1);
    check('N5: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // The usual labels for a point keep their order: your own label first
  if (run('N6')) { const { ctx, page, errs } = await open();
    await page.click('#routesBtn'); await page.click('#recordRouteBtn'); await page.waitForTimeout(1500);
    await page.click('#markPointBtn'); await page.waitForTimeout(300);
    const opts = await page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
    check('N6: point labels as before', opts[0] === 'Vlastný...' || /^Vlastn/.test(opts[0]), opts.slice(0, 3));
    check('N6: title as before', (await page.textContent('#pickerTitle')) !== 'Pomenujte trasu', await page.textContent('#pickerTitle'));
    check('N6: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Another way towards the destination; navigation vibrations
  const M_LON = 1 / 74600;
  const at = (p, n, e) => ({ lat: p.lat + n * M_LAT, lon: p.lon + e * M_LON });
  const mk = (id, side) => ({ id, name: 'Trasa ' + id, createdAt: 1, waypoints: [{ lat: P0.lat, lon: P0.lon, label: 'Štart' }, Object.assign(at(P0, 0, 60), { label: 'Roh' }), Object.assign(at(P0, side * 100, 60), { label: 'Cieľ' })] });
  async function walkTo(page, ctx, from, to, stepM = 5) {
    const d = Math.hypot((to.lat - from.lat) / M_LAT, (to.lon - from.lon) / M_LON), n = Math.max(1, Math.round(d / stepM));
    for (let k = 1; k <= n; k++) { await ctx.setGeolocation({ latitude: from.lat + (to.lat - from.lat) * k / n, longitude: from.lon + (to.lon - from.lon) * k / n, accuracy: 4 }); await page.waitForTimeout(1000); }
  }
  async function startRoute(page) { await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(500); }
  const seed = (routes) => ({ approachCues: 'off', startAlignOn: false });

  if (run('N7')) { const r = mk('a', 1);
    const { ctx, page, errs } = await open({}, seed());
    await page.evaluate((r) => localStorage.setItem('directionAssistantRoutes', JSON.stringify([r])), r);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await startRoute(page);
    await walkTo(page, ctx, P0, at(P0, 0, 0.1), 1);
    // North, straight towards the destination, not to the corner first
    await walkTo(page, ctx, at(P0, 0, 0.1), at(P0, 70, 20));
    await page.waitForTimeout(9000); await walkTo(page, ctx, at(P0, 70, 20), at(P0, 75, 25));
    const ev = await events(page);
    check('N7: another way towards the destination: no "not on the route" warning', !ev.some((e) => /^Nie ste na trase/.test(e)), ev.slice(-6));
    check('N7: "You\'re going another way" and on from the nearest point', ev.some((e) => /^Idete inou cestou\. Pokračujem k najbližšiemu bodu trasy: /.test(e)), ev.slice(-6));
    check('N7: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  if (run('N8')) { const r = mk('b', 1);
    const { ctx, page, errs } = await open({}, seed());
    await page.evaluate((r) => localStorage.setItem('directionAssistantRoutes', JSON.stringify([r])), r);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await startRoute(page);
    await walkTo(page, ctx, P0, at(P0, 0, 0.1), 1);
    // South: away from the corner and from the destination
    await walkTo(page, ctx, at(P0, 0, 0.1), at(P0, -40, 0));
    const ev = await events(page);
    check('N8: away from the destination too: the warning as before', ev.some((e) => /^Nie ste na trase/.test(e)), ev.slice(-4));
    const v = await page.evaluate(() => window.__vibes.map((x) => JSON.stringify(x)));
    check('N8: off the route: 2 long or 3 long (the opposite way)', v.includes('[500,200,500]') || v.includes('[500,200,500,200,500]'), v);
    check('N8: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  for (const [id, side, turn] of [['N9', 1, 'left'], ['N9b', -1, 'right']]) {
    if (!run(id)) continue;
    const r = mk(id, side);
    const { ctx, page, errs } = await open({}, { startAlignOn: false });
    await page.evaluate((r) => localStorage.setItem('directionAssistantRoutes', JSON.stringify([r])), r);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    check(id + ': setting on by default', await page.isChecked('#navVibes'));
    await startRoute(page);
    await walkTo(page, ctx, P0, at(P0, 0, 0.1), 1);
    await page.evaluate(() => { window.__vibes = []; });
    await walkTo(page, ctx, at(P0, 0, 0.1), at(P0, 0, 60), 2);
    const v = await page.evaluate(() => window.__vibes.map((x) => JSON.stringify(x)));
    const exp = turn === 'left' ? ['[120]', '[250]', '[450]'] : ['[120,150,120]', '[250,150,250]', '[450,150,450]'];
    check(id + ': ' + turn + ' turn: at 10 m, 5 m and now', JSON.stringify(v.filter((x) => exp.includes(x))) === JSON.stringify(exp), v);
    check(id + ': not the usual arrival buzz at a turn', !v.includes('[100]'), v);
    check(id + ': no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  if (run('N10')) { const r = mk('c', 1);
    const { ctx, page, errs } = await open({}, { startAlignOn: false, navVibes: false });
    await page.evaluate((r) => localStorage.setItem('directionAssistantRoutes', JSON.stringify([r])), r);
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
    await startRoute(page);
    await walkTo(page, ctx, P0, at(P0, 0, 0.1), 1);
    await page.evaluate(() => { window.__vibes = []; });
    await walkTo(page, ctx, at(P0, 0, 0.1), at(P0, 0, 60), 2);
    const v = await page.evaluate(() => window.__vibes.map((x) => JSON.stringify(x)));
    check('N10: setting off: as before, only the arrival buzz', v.includes('[100]') && !v.some((x) => /450|250|120/.test(x)), v);
    check('N10: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
