// Version 59: from the walk S. H. Vajanského -> Lesná: walking beside the route's line (a parallel sidewalk) past its
// silent way points, the distance to the next instruction went up ("64 m ... 76 m") as if walking away, though
// the way was right. Now it is measured to the best point of the route ahead and only goes down.
// Run: node tests/test_v59.js [Y1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT, BETHLENA } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
// A planned route: north, a gentle curve to the right through silent way points, then a bend point, then east
const W = (n, e, extra) => Object.assign(P(n, e), extra);
const route = { id: 'pl1', name: 'Na Lesnú', createdAt: 1, meters: 260, minutes: 4, origin: P(0, 0), waypoints: [
  W(0, 0, { label: 'Štart', instruction: 'Choďte na sever po chodníku.' }),
  W(30, 2, { label: 'Priebežný bod', via: true, turn: 'straight' }),
  W(60, 7, { label: 'Priebežný bod', via: true, turn: 'straight' }),
  W(90, 15, { label: 'Priebežný bod', via: true, turn: 'straight' }),
  W(120, 26, { label: 'Trasa zatáča doprava, pri ulici Lesná', instruction: 'Trasa zatáča doprava, pri ulici Lesná.', turn: 'right' }),
  W(125, 100, { label: 'Lesná 6', dest: true }),
] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const run = (n) => !only || only === n;
  async function open(settings = {}) {
    const ctx = await browser.newContext({ permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], geolocation: { latitude: O.lat, longitude: O.lon, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, approachCues: 'off', startAlignOn: false, autoRecalc: false, settingsOpen: true, unit: 'degrees', voiceMode: 'drift', distRange: '10' }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify([a.route]));
    }, { settings, route });
    await install(page, {});
    await page.goto(APP);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());
  // Walk beside the line: side meters to the west (-) or east (+) of it, a fix every 4 m
  const besideLine = (side) => { const out = []; const pts = route.waypoints.slice(0, 5); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const n = Math.round(Math.hypot((b.lat - a.lat) / M_LAT, (b.lon - a.lon) / M_LON) / 4); for (let k = 1; k <= n; k++) out.push({ lat: a.lat + (b.lat - a.lat) * k / n, lon: a.lon + (b.lon - a.lon) * k / n + side * M_LON }); } return out.slice(0, -4); };

  for (const side of [-15, 12]) if (run('Y1')) {
    const { ctx, page, errs } = await open();
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> nth=0'); await page.waitForTimeout(300);
    await ctx.setGeolocation({ latitude: O.lat, longitude: O.lon, accuracy: 5 }); await page.waitForTimeout(1200);
    const seen = [];
    for (const p of besideLine(side)) {
      await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(1050);
      const m = (await page.textContent('#statusSub')).match(/^(\d+) ?m, Trasa zatáča/);
      if (m) seen.push(+m[1]);
    }
    const ev = await events(page);
    const ups = seen.filter((x, i) => i > 0 && x > seen[i - 1]);
    const jumps = seen.filter((x, i) => i > 0 && seen[i - 1] - x > 8);
    check('Y1: ' + Math.abs(side) + ' m ' + (side < 0 ? 'west' : 'east') + ' of the line: the distance to "Trasa zatáča doprava" only goes down, steadily (a fix every 4 m)', seen.length >= 20 && ups.length === 0 && jumps.length === 0, seen);
    check('Y1: ... and nothing says you are off the route', !ev.some((e) => /Nie ste na trase|Vzďaľujete/.test(e)), ev.filter((e) => /trase|Vzďaľ/.test(e)));
    const said = ev.filter((e) => /^\d+m, Trasa zatáča/.test(e)).map((e) => +e.match(/^(\d+)/)[1]);
    check('Y1: ... and the distances said go down too', said.every((x, i) => i === 0 || x <= said[i - 1]), said);
    check('Y1: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ===== Y2: voice off unless you turn it on (remembered); the page's language for the screen reader
  if (run('Y2')) {
    const ctx = await browser.newContext({ locale: 'sk-SK' }); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.addInitScript(INIT); await install(page, {});
    // (after the first-start question, answered Cancel here)
    await page.goto(APP); await page.waitForTimeout(1500);
    check('Y2: first start: the voice is off', (await page.inputValue('#voiceMode')) === 'off');
    check('Y2: the page says it is in Slovak (lang="sk")', (await page.getAttribute('html', 'lang')) === 'sk');
    await page.click('#settingsToggle'); await page.click('[aria-controls="sec_hVoice"]'); await page.selectOption('#voiceMode', 'drift'); await page.waitForTimeout(200);
    await page.click('#langBtn'); await page.waitForTimeout(200);
    check('Y2: switched to English: lang="en"', (await page.getAttribute('html', 'lang')) === 'en');
    await page.click('#langBtn'); await page.waitForTimeout(200);
    await page.reload(); await page.waitForTimeout(800);
    check('Y2: after a restart: your voice and language as you left them', (await page.inputValue('#voiceMode')) === 'drift' && (await page.getAttribute('html', 'lang')) === 'sk' && (await page.textContent('#settingsTitle')) === 'Nastavenia');
    check('Y2: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ===== Y3: Saved routes and What's nearby during a navigation; another one asks to end the current one first
  const home = { id: 'home', name: 'Domov', createdAt: 2, waypoints: [P(70, -70)] };
  home.waypoints[0].label = 'Domov';
  if (run('Y3')) { const dialogs = [];
    const { ctx, page, errs } = await open();
    await page.evaluate((h) => { const r = JSON.parse(localStorage.getItem('directionAssistantRoutes')); r.push(h); localStorage.setItem('directionAssistantRoutes', JSON.stringify(r)); }, home);
    let answer = false;
    page.on('dialog', (d) => { dialogs.push(d.message()); if (answer) d.accept(); else d.dismiss(); });
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> text=/Na Lesnú/'); await page.waitForTimeout(500);
    check('Y3: during the navigation: Saved routes and What\'s nearby can be opened', !(await page.isDisabled('#routesBtn')) && !(await page.isDisabled('#nearbyBtn')));
    await page.click('#nearbyBtn'); await page.waitForTimeout(1200);
    const items = await page.$$eval('#pickerList .picker-item', (els) => els.map((e) => e.textContent));
    check('Y3: What\'s nearby lists Domov', items.some((x) => /^Domov/.test(x)), items);
    await page.click('#pickerList .picker-item >> text=/^Domov/'); await page.waitForTimeout(400);
    check('Y3: choosing Domov asks first', dialogs[0] === 'Ukončiť navigáciu, ktorá teraz beží, a spustiť Domov?', dialogs);
    check('Y3: cancelled: the navigation goes on', /Trasa zatáča|Choďte|Štart/.test(await page.textContent('#navStepsList')), await page.textContent('#navStepsList'));
    answer = true;
    if (!(await page.isVisible('#pickerList'))) await page.click('#nearbyBtn'), await page.waitForTimeout(1200);
    await page.click('#pickerList .picker-item >> text=/^Domov/'); await page.waitForTimeout(800);
    const steps = await page.textContent('#navStepsList');
    const ev2 = await events(page);
    check('Y3: confirmed: the route ended, now to Domov', ev2.some((e) => /^Navigácia trasy zastavená\. Stlačte/.test(e)) && ev2.includes('Navigujem trasu. Ďalší bod: Domov.') && /Domov/.test(steps) && !/Trasa zatáča/.test(steps), [steps, ev2.slice(-3)]);
    check('Y3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Y4: a place saved from the search: under "Moje miesta" in Saved routes, its name without the date
  if (run('Y4')) { const { ctx, page, errs } = await open();
    await ctx.setGeolocation({ latitude: BETHLENA.lat, longitude: BETHLENA.lon, accuracy: 5 });
    await page.click('#searchBtn'); await page.fill('#searchInput', 'Lesná 6 Nové Zámky'); await page.click('#searchGoBtn');
    await page.waitForSelector('#sheetBody .sheet-btn >> text=/Bethlena/'); await page.click('#sheetBody .sheet-btn >> text=/Bethlena/');
    await page.click('#actSaveBtn'); await page.waitForTimeout(600);
    for (let i = 0; i < 4 && await page.isVisible('#sheetOverlay'); i++) await page.click('#sheetCloseBtn');
    await page.click('#routesBtn'); await page.waitForTimeout(300);
    const list = await page.$$eval('#routeList h3, #routeList .picker-item', (els) => els.map((e) => e.tagName + ' ' + e.textContent));
    check('Y4: Moje miesta first (with the place, named without a date), then Trasy', list[0] === 'H3 Moje miesta (1)' && /^BUTTON G\. Bethlena 32\/30, Nové Zámky \(1\)/.test(list[1]) && list[2] === 'H3 Trasy (1)', list);
    check('Y4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== Y5: the very first start asks once whether the app should also speak with its own voice
  for (const yes of [false, true]) if (run('Y5')) {
    const ctx = await browser.newContext({ locale: 'sk-SK' }); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const asked = [];
    page.on('dialog', (d) => { asked.push(d.message()); if (yes) d.accept(); else d.dismiss(); });
    await page.addInitScript(INIT); await install(page, {});
    await page.goto(APP); await page.waitForTimeout(1500);
    check('Y5: first start: asked once', asked.length === 1 && /^Má aplikácia hovoriť aj vlastným hlasom\? Ak používate VoiceOver alebo TalkBack, zvoľte Zrušiť/.test(asked[0]), asked);
    check('Y5: ' + (yes ? 'OK: its own voice on (when drifting)' : 'Cancel: its own voice off'), (await page.inputValue('#voiceMode')) === (yes ? 'drift' : 'off') && (await page.evaluate(() => window.__events.slice(-1)[0])).startsWith(yes ? 'Vlastný hlas aplikácie je zapnutý' : 'Vlastný hlas aplikácie je vypnutý'));
    await page.reload(); await page.waitForTimeout(1500);
    check('Y5: not asked again, the choice remembered', asked.length === 1 && (await page.inputValue('#voiceMode')) === (yes ? 'drift' : 'off'));
    check('Y5: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ===== Y6: meters at first; degrees when chosen (remembered)
  if (run('Y6')) {
    const ctx = await browser.newContext({ locale: 'sk-SK' }); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.addInitScript(INIT); await install(page, {});
    await page.goto(APP); await page.waitForTimeout(1200);
    await page.click('#settingsToggle'); await page.click('[aria-controls="sec_hStraight"]');
    check('Y6: first start: drift in meters (the meters slider shown, the degrees one hidden)', await page.isChecked('#unitMet') && await page.isVisible('#thresholdMet') && !(await page.isVisible('#thresholdDeg')));
    await page.click('label[for="unitDeg"]'); await page.waitForTimeout(200);
    await page.reload(); await page.waitForTimeout(1200);
    check('Y6: degrees chosen: remembered', await page.isChecked('#unitDeg') && await page.isVisible('#thresholdDeg') && !(await page.isVisible('#thresholdMet')));
    check('Y6: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
