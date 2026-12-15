// (walking 15 m east of the line: the destination is on the left)
// Version 60: from the walks to Lesná 6. A sharp bend of the path is said as a turn round the corner ("Zabočte
// doprava za roh (bez prechodu)"); near the destination "Blížite sa k cieľu" once, and "Minuli ste cieľ" with
// where it is; a planned route goes on from the end of the path to the house (in test_v57 W2: "Cieľ je vľavo, 15 m").
// Run: node tests/test_v60.js [Z1]
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
const only = process.argv[2];
const O = { lat: 47.9750, lon: 18.1600 };
const M_LAT = 1 / 111320, M_LON = 1 / 74600;
const P = (n, e) => ({ lat: O.lat + n * M_LAT, lon: O.lon + e * M_LON });
const route = { id: 'r1', name: 'Domov', createdAt: 1, waypoints: [Object.assign(P(0, 0), { label: 'Štart' }), Object.assign(P(100, 0), { label: 'Lesná 6' })] };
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
      localStorage.setItem('directionAssistantSettings', JSON.stringify(Object.assign({ lang: 'sk', fastGps: true, startAlignOn: false, autoRecalc: false, settingsOpen: true, voiceMode: 'drift', unit: 'degrees' }, a.settings)));
      localStorage.setItem('directionAssistantRoutes', JSON.stringify([a.route]));
    }, { settings, route });
    await install(page, {});
    await page.goto(APP);
    await page.evaluate(() => { clearInterval(window.__cmp); window.__cmp = setInterval(() => { const ev = new Event('deviceorientation'); ev.alpha = 0; window.dispatchEvent(ev); }, 100); });
    return { ctx, page, errs };
  }
  const events = (page) => page.evaluate(() => window.__events.slice());

  // ===== Z1: walking past the destination 15 m beside it (GPS never shows you at it)
  for (const cues of ['10,5', 'off']) if (run('Z1')) {
    const { ctx, page, errs } = await open({ approachCues: cues });
    await page.click('#routesBtn'); await page.click('#routeList .picker-item >> text=/Domov/'); await page.waitForTimeout(300);
    await ctx.setGeolocation({ latitude: O.lat, longitude: O.lon, accuracy: 5 }); await page.waitForTimeout(1200);
    for (let n = 4; n <= 136; n += 4) { const p = P(n, 15); await ctx.setGeolocation({ latitude: p.lat, longitude: p.lon, accuracy: 5 }); await page.waitForTimeout(900); }
    const ev = await events(page);
    const near = ev.filter((e) => /^Blížite sa k cieľu: Lesná 6, \d+ m, vľavo vpredu\.$/.test(e));
    const passed = ev.filter((e) => /^Minuli ste cieľ: Lesná 6 je vľavo vzadu, \d+ m\.$/.test(e));
    check('Z1 (countdown ' + cues + '): "Blížite sa k cieľu: Lesná 6, ... vľavo vpredu." once', near.length === 1, ev.filter((e) => /cieľ/i.test(e)));
    check('Z1 (countdown ' + cues + '): walked past: "Minuli ste cieľ: Lesná 6 je vľavo vzadu, N m." once, not also "Nie ste na trase"', passed.length === 1 && !ev.some((e) => /^Nie ste na trase/.test(e)), ev.slice(-6));
    check('Z1: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
