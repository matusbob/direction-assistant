// Version 65: the names you gave points last (presets and your own) at the top of the name list when you name a point
// (setting, on); in Saved routes the places and routes used or saved most recently at the top of their part (setting, on).
// Run: node tests/test_v65.js [L1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const pt = (id, name, created, n) => ({ id: id, name: name, createdAt: created, waypoints: [Object.assign(P(n, 0), { label: name })] });
const rt = (id, name, created) => ({ id: id, name: name, createdAt: created, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(60, 0), { label: 'Cieľ' })] });
const ROUTES = [pt('a', 'Domov', 1, 300), pt('b', 'Zastávka', 2, 400), rt('r', 'Do školy', 3), rt('s', 'Na stanicu', 4)];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(settings = {}, dialogs = []) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: O.lat, longitude: O.lon, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    const ds = dialogs.slice();
    page.on('dialog', (d) => { const a = ds.shift(); if (d.type() !== 'prompt') d.accept(); else d.accept(a === undefined ? d.defaultValue() : a); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, settingsOpen: true, voiceMode: 'off' }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify(a.routes));
    }, { settings, routes: ROUTES });
    await install(page, {});
    await page.goto(APP);
    await page.waitForTimeout(400);
    return { ctx, page, errs };
  }
  const list = async (page) => { await page.click('#routesBtn'); await page.waitForTimeout(200); return page.$$eval('#routeList h3, #routeList .picker-item', (els) => els.map((e) => e.textContent.split(' (')[0])); };
  const names = (page) => page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
  async function savePlace(page, pick) {
    await page.click('#savePlaceBtn'); await page.waitForSelector('#pickerList .picker-item', { state: 'visible', timeout: 15000 }); await page.waitForTimeout(200);
    const n = await names(page);
    await page.click('#pickerList .picker-item >> text="' + pick + '"'); await page.waitForTimeout(600);
    return n;
  }

  // ===== L1: the names used last on top, your own names too
  if (run('L1')) { const { ctx, page, errs } = await open({}, ['Bytovka']);
    let n = await savePlace(page, 'Odbočka');
    check('L1: at first as before: your own name first, then the usual names', n[0] === 'Vlastný názov...' && n[1] === 'Vchod' && n.length === 10, n);
    n = await savePlace(page, 'Vlastný názov...');
    check('L1: then the one used last on top, your own name after it', n[0] === 'Odbočka' && n[1] === 'Vlastný názov...' && n.filter((x) => x === 'Odbočka').length === 1, n);
    n = await savePlace(page, 'Priechod pre chodcov');
    check('L1: your own name kept too, the most recent first', n[0] === 'Bytovka' && n[1] === 'Odbočka' && n[2] === 'Vlastný názov...', n);
    await page.click('#savePlaceBtn'); await page.waitForSelector('#pickerList .picker-item', { state: 'visible' }); await page.waitForTimeout(200);
    n = await names(page);
    check('L1: three used, newest first', JSON.stringify(n.slice(0, 4)) === JSON.stringify(['Priechod pre chodcov', 'Bytovka', 'Odbočka', 'Vlastný názov...']), n);
    check('L1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== L2: off: always as before
  if (run('L2')) { const { ctx, page, errs } = await open({ recentLabelsOn: false });
    await savePlace(page, 'Odbočka');
    const n = await savePlace(page, 'Vchod');
    check('L2: off: as before', n[0] === 'Vlastný názov...' && n[1] === 'Vchod', n);
    check('L2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== U1: Saved routes: the most recent first; after using one it is at the top of its part
  if (run('U1')) { const { ctx, page, errs } = await open();
    check('U1: on by default', await page.isChecked('#recentFirst') && await page.isChecked('#recentLabelsOn'));
    let l = await list(page);
    check('U1: newest saved first in each part', JSON.stringify(l) === JSON.stringify(['Moje miesta', 'Zastávka', 'Domov', 'Trasy', 'Na stanicu', 'Do školy']), l);
    await page.click('#routeList .picker-item >> text=/^Domov/'); await page.waitForTimeout(600);
    await page.click('#routesBtn'); await page.waitForTimeout(200);
    await page.click('#routeList .picker-item >> text=/^Do školy/'); await page.waitForTimeout(300);
    const used = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantRoutes')).filter((r) => r.usedAt).map((r) => r.id).sort().join(','));
    check('U1: when each was used is kept (Domov, then Do školy during the navigation, after confirming)', used === 'a,r', used);
    await page.goto(APP); await page.waitForTimeout(400);
    l = await list(page);
    check('U1: the used ones on top of their parts', JSON.stringify(l) === JSON.stringify(['Moje miesta', 'Domov', 'Zastávka', 'Trasy', 'Do školy', 'Na stanicu']), l);
    check('U1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== U2: off: the order saved
  if (run('U2')) { const { ctx, page, errs } = await open({ recentFirst: false });
    const l = await list(page);
    check('U2: off: as saved', JSON.stringify(l) === JSON.stringify(['Moje miesta', 'Domov', 'Zastávka', 'Trasy', 'Do školy', 'Na stanicu']), l);
    check('U2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
