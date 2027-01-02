// Version 69: headings to jump by (VoiceOver rotor, TalkBack headings): Quick actions in groups, the saved routes part,
// and every settings section as a heading with a button that opens and closes it (collapsed until opened, remembered),
// trips by train, bus or tram in their own section; "Right now" only while one of its buttons is shown.
// Run: node tests/test_v69.js
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const path = require('path');
const { install, INIT } = require('./mocks.js');
const APP = process.env.APP_FILE ? 'file://' + process.env.APP_FILE : 'file://' + path.join(__dirname, '..', 'smerasistentv3.html');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  async function open(settings, lang = 'sk') {
    const ctx = await browser.newContext({ permissions: ['geolocation'], geolocation: { latitude: 48.15, longitude: 17.1, accuracy: 5 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript(INIT);
    await page.addInitScript((a) => { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); localStorage.setItem('directionAssistantSettings', JSON.stringify(a)); }, Object.assign({ lang: lang, voiceMode: 'off' }, settings));
    await install(page, {});
    await page.goto(APP);
    await page.waitForTimeout(500);
    return { ctx, page, errs };
  }
  const heads = (page) => page.$$eval('h2,h3', (els) => els.filter((e) => e.offsetParent).map((e) => e.tagName + ' ' + e.textContent.trim()));
  { const { ctx, page, errs } = await open({ settingsOpen: false });
    const h = await heads(page);
    check('Q1: Quick actions in groups with headings', ['H2 Rýchle akcie', 'H3 Kde som', 'H3 Miesta a hľadanie', 'H3 Priechody a mapa', 'H3 Hlásenia', 'H2 Okolie a vyskúšanie'].every((x) => h.includes(x)), h);
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main h1, main h2, main h3, #mainBtn, #resetBtn, #routesBtn, #myLocationBtn, #nearbyBtn, #settingsToggle, #desc')).filter((e) => e.offsetParent).map((e) => e.id || e.tagName));
    check('P1: the app heading first, then Start and Set direction, then Navigation with Saved routes, then Quick actions, Nearby, Settings', order.join(',') === 'title,mainBtn,resetBtn,hNav,routesBtn,quickBarTitle,qbWhere,myLocationBtn,qbPlaces,qbMap,qbSay,qbRead,hMore,nearbyBtn,H2,settingsToggle,desc', order.join(','));
    check('P1: headings: the app, Navigation, Quick actions…; the status is not a heading', h[0] === 'H2 Navigácia' && (await page.$eval('#statusText', (e) => e.tagName)) === 'DIV' && (await page.textContent('h1')) === 'Smerový Asistent', h);
    check('Q1: "Right now" hidden with nothing going on', !h.includes('H3 Práve prebieha'), h);
    check('Q1: the buttons under their headings', await page.evaluate(() => { const order = Array.from(document.querySelectorAll('#quickBar h3, #quickBar button')).map((e) => e.id); const at = (id) => order.indexOf(id); return at('qbWhere') < at('myLocationBtn') && at('myLocationBtn') < at('qbPlaces') && at('qbPlaces') < at('searchBtn') && at('searchBtn') < at('qbMap') && at('qbMap') < at('markCrossingBtn') && at('qbSay') < at('repeatLastBtn'); }));
    await page.evaluate(() => { document.getElementById('tripInfoBtn').hidden = false; });
    await page.waitForTimeout(100);
    const h2 = await heads(page);
    check('Q2: "Right now" shown while one of its buttons is, under Navigation', h2.indexOf('H3 Práve prebieha') === h2.indexOf('H2 Navigácia') + 1, h2);
    await page.evaluate(() => { document.getElementById('tripInfoBtn').hidden = true; });
    await page.waitForTimeout(100);
    check('Q2: and hidden again', !(await heads(page)).includes('H3 Práve prebieha'));
    await page.click('#settingsToggle');
    const secs = await page.$$eval('.settings-h', (els) => els.map((e) => ({ text: e.textContent.trim(), exp: e.querySelector('button').getAttribute('aria-expanded') })));
    check('S1: every settings section a heading, collapsed', secs.map((x) => x.text).join('|') === 'Chôdza rovno|Hlas, zvuk a vibrácie|Navigácia po trase|Priechody|Čo hovorí trasa|Cesta vlakom, autobusom a električkou|Miesta, obrazovka a ostatné' && secs.every((x) => x.exp === 'false'), secs);
    check('S1: their settings hidden until opened', !(await page.isVisible('#ridePrepMin')) && !(await page.isVisible('#voiceMode')));
    await page.click('[aria-controls="sec_hTrip"]');
    check('S2: opened: the trip settings in their own section', await page.isVisible('#ridePrepMin') && await page.isVisible('#rideProgress') && await page.isVisible('#transferExtra') && await page.getAttribute('[aria-controls="sec_hTrip"]', 'aria-expanded') === 'true');
    check('S2: the others stay closed', !(await page.isVisible('#voiceMode')));
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
    check('S3: remembered after reopening the app', await page.isVisible('#ridePrepMin') && !(await page.isVisible('#voiceMode')));
    await page.click('[aria-controls="sec_hTrip"]');
    check('S3: and closed again', !(await page.isVisible('#ridePrepMin')) && await page.getAttribute('[aria-controls="sec_hTrip"]', 'aria-expanded') === 'false');
    check('no page errors', errs.length === 0, errs);
    await ctx.close(); }
  { const { ctx, page, errs } = await open({ settingsOpen: true }, 'en');
    check('S4: settings open from before version 69: all sections open', await page.$$eval('.settings-sec', (els) => els.every((b) => b.getAttribute('aria-expanded') === 'true')) && await page.isVisible('#voiceMode'));
    const h = await heads(page);
    check('S4: in English', ['H3 Where I am', 'H3 Trips by train, bus or tram', 'H2 Nearby and trying out'].every((x) => h.includes(x)), h);
    check('no page errors (en)', errs.length === 0, errs);
    await ctx.close(); }
  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
