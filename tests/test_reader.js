// Text reader (reader.html, version 70): camera guidance, taking the photo by itself, reading on the phone
// (Tesseract, Slovak), a page in parts (what is missing, where to move, the parts put together), Gemini with
// the person's key (mocked), reading aloud sentence by sentence, settings, English.
// The camera is a drawn page (canvas.captureStream) that the test moves around; speech is recorded.
// Run: node tests/test_reader.js   (serves the app folder on a local port: workers don't run from file://)
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.gz': 'application/gzip', '.md': 'text/plain' };

const PAGE = [
  'Vážený pán študent,',
  'oznamujeme Vám, že skúška zo žurnalistiky',
  'sa uskutoční v pondelok 12. januára o 9:00',
  'v miestnosti 215 na Šafárikovom námestí.',
  'Prineste si index a občiansky preukaz.',
  'Študijné oddelenie fakulty',
];
const LONG = [
  'Cestovný poriadok linky 93 platí od 14. decembra.',
  'V pracovné dni premáva každých desať minút,',
  'v sobotu a v nedeľu každých pätnásť minút.',
  'Zastávka Hlavná stanica je pri vchode do haly.',
  'Autobus stojí na nástupišti G pri kvetinárstve.',
  'Na Hodžovom námestí zastavuje pred palácom.',
  'Cestujúci so psom si kupujú zľavnený lístok.',
  'Bicykel sa v autobuse neprepravuje.',
  'Nevidiaci cestujú so sprievodcom zadarmo.',
  'Informácie na linke dopravného podniku.',
  'Ďakujeme, že cestujete verejnou dopravou.',
  'Dopravný podnik Bratislava, akciová spoločnosť',
];

(async () => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  let failed = 0;
  const check = (n, c, d) => { if (!c) failed++; console.log((c ? 'PASS' : 'FAIL') + ' - ' + n + (d !== undefined ? ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); };
  const only = process.argv[2];
  const run = (n) => !only || only === n;

  async function open(reader, lang) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 420, height: 900 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript((a) => {
      if (!sessionStorage.getItem('__seeded')) {
        sessionStorage.setItem('__seeded', '1');
        localStorage.setItem('directionAssistantSettings', JSON.stringify({ lang: a.lang }));
        if (a.reader) localStorage.setItem('directionAssistantReader', JSON.stringify(a.reader));
      }
      // Speech is recorded, not spoken; each utterance "ends" after 30 ms
      window.__said = [];
      const fake = { speaking: false, cancel() { this.speaking = false; }, pause() {}, resume() {}, getVoices() { return []; },
        speak(u) { window.__said.push(u.text); this.speaking = true; setTimeout(() => { this.speaking = false; if (u.onend) u.onend(); }, 30); } };
      Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
      // The camera: a page drawn on a canvas; window.__cam moves it (x, y: where the page's top left corner is, s: scale)
      window.__cam = { x: 2000, y: 2000, s: 1, lines: [], blur: 0 };
      navigator.mediaDevices.getUserMedia = async () => {
        const c = document.createElement('canvas'); c.width = 1280; c.height = 960;
        const x = c.getContext('2d');
        const draw = () => {
          const m = window.__cam;
          x.filter = 'none'; x.fillStyle = '#5a4a3a'; x.fillRect(0, 0, c.width, c.height); // a wooden table
          const top = m.pic ? 450 : 0; // a children's book: a picture above the text
          const h = top + 80 + m.lines.length * 64;
          x.save(); x.translate(m.x, m.y); x.scale(m.s, m.s);
          if (m.rot) { x.translate(500, h / 2); x.rotate(m.rot * Math.PI / 180); x.translate(-500, -h / 2); }
          if (m.blur) x.filter = 'blur(' + m.blur + 'px)';
          x.fillStyle = '#fbfbf6'; x.fillRect(0, 0, 1000, h);
          if (m.pic) {
            const gr = x.createLinearGradient(0, 20, 0, 420); gr.addColorStop(0, '#4aa8ff'); gr.addColorStop(1, '#7fd67a');
            x.fillStyle = gr; x.fillRect(40, 20, 920, 400);
            x.fillStyle = '#ffcc33'; x.beginPath(); x.arc(780, 110, 60, 0, 7); x.fill();
            x.fillStyle = '#c0392b'; x.fillRect(200, 220, 220, 160); x.fillStyle = '#8e5a2b'; x.beginPath(); x.moveTo(180, 230); x.lineTo(310, 130); x.lineTo(440, 230); x.fill();
            x.fillStyle = '#2d7a2d'; x.beginPath(); x.arc(600, 300, 70, 0, 7); x.fill();
          }
          x.fillStyle = '#111'; x.font = '36px serif';
          m.lines.forEach((l, i) => x.fillText(l, 50, top + 80 + i * 64));
          x.restore();
          requestAnimationFrame(draw);
        };
        draw();
        return c.captureStream(15);
      };
    }, { lang: lang || 'sk', reader: reader || null });
    await page.goto(BASE + 'reader.html');
    await page.waitForTimeout(400);
    return { ctx, page, errs };
  }
  const said = (page) => page.evaluate(() => window.__said.slice());
  const cam = (page, v) => page.evaluate((v) => Object.assign(window.__cam, v), v);
  const waitSaid = (page, re, ms) => page.waitForFunction((src) => window.__said.some((s) => new RegExp(src).test(s)), re.source, { timeout: ms || 30000 }).then(() => true).catch(() => false);
  const outText = (page) => page.$$eval('#out p', (ps) => ps.map((p) => p.textContent));

  // ===== R1: guidance, taking the photo by itself, reading it, the whole text
  if (run('R1')) { const { ctx, page, errs } = await open();
    check('R1: the page: heading, the camera button first, then the text part, then settings', (await page.$$eval('h1,h2', (h) => h.map((x) => x.textContent))).join('|') === 'Čítačka textu|Prečítaný text|Nastavenia čítačky');
    await cam(page, { lines: PAGE, x: 2000, y: 2000 });
    await page.click('#camBtn');
    check('R1: camera on, said', await waitSaid(page, /^Kamera zapnutá/));
    check('R1: nothing in the picture: "Nevidím text"', await waitSaid(page, /^Nevidím text/, 8000));
    await cam(page, { x: -400, y: 300 }); // the page's left part is outside the picture
    check('R1: the text goes on to the left: move left', await waitSaid(page, /Text pokračuje vľavo/, 8000), await said(page));
    await cam(page, { x: 140, y: 250 });
    check('R1: before the photo: how many lines are in the picture', await waitSaid(page, /^V zábere je 6 riadkov\. Odfotené, fotka 1\. Čítam\./, 30000), await said(page));
    check('R1: the whole page: taken by itself, with a sound', await waitSaid(page, /Odfotené, fotka 1\. Čítam\./, 15000), await said(page));
    check('R1: read: the text is whole, read aloud', await waitSaid(page, /^Text je celý: riadkov 6/, 60000), await said(page));
    await page.waitForTimeout(1500);
    const out = await outText(page);
    const all = out.join(' ');
    check('R1: the text as on the page (Slovak letters)', /Vážený pán študent/.test(all) && /skúška zo žurnalistiky/.test(all) && /Šafárikovom námestí/.test(all) && /občiansky preukaz/.test(all), out);
    check('R1: the camera stopped by itself', !(await page.evaluate(() => !!window.__reader.stream)) && (await page.textContent('#camBtn')) === 'Zapnúť kameru a navádzanie');
    const s = await said(page);
    check('R1: then read aloud sentence by sentence ("12. januára" is not a sentence end)', s.some((x) => /^Vážený pán študent,/.test(x)) && s.some((x) => /^oznamujeme Vám.*12\. januára o 9:00.*námestí\.$/.test(x)) && s.some((x) => /^Prineste si index/.test(x)), s.slice(-6));
    check('R1: "Čo na fotkách chýba?": nothing', (await page.click('#missingBtn'), await waitSaid(page, /Na fotkách nič nechýba/, 3000)));
    check('R1: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R2: a long page in two parts: what is missing, where to move, the parts put together once
  if (run('R2')) { const { ctx, page, errs } = await open({ autoRead: false });
    await cam(page, { lines: LONG, x: 60, y: 60, s: 1.25 }); // 12 lines: the bottom ones are below the picture
    await page.click('#camBtn');
    check('R2: the text goes on at the bottom: move down', await waitSaid(page, /Text pokračuje dole/, 10000), await said(page));
    check('R2: held still: after a while taken as a part', await waitSaid(page, /Odfotené, fotka 1, časť textu chýba/, 15000), await said(page));
    check('R2: what is missing: the bottom, move down; the next part will be taken by itself', await waitSaid(page, /Fotka 1: riadkov \d+\. Chýba spodok textu, posuňte telefón nižšie\. Keď posuniete, samo odfotím ďalšiu časť\./, 60000), await said(page));
    check('R2: not moved since: says again where to move (no second photo of it)', await waitSaid(page, /^Chýba spodok textu, posuňte telefón nižšie\.$/, 10000) && !(await said(page)).some((x) => /fotka 2/.test(x)), (await said(page)).slice(-3));
    await cam(page, { y: -350 }); // the lower part, with several lines of the first part again
    check('R2: the second part taken by itself (going on at the top is fine now)', await waitSaid(page, /Odfotené, fotka 2\. Čítam\./, 15000), (await said(page)).slice(-4));
    check('R2: the text is whole', await waitSaid(page, /^Text je celý: riadkov 12\. Text je nižšie/, 60000), (await said(page)).slice(-3));
    const out = (await outText(page)).join(' ');
    const idx = LONG.map((l) => out.indexOf(l.split(' ').slice(0, 3).join(' ')));
    check('R2: every line once, in order', idx.every((i, k) => i >= 0 && (k === 0 || i > idx[k - 1])) && LONG.every((l) => out.split(l.split(' ').slice(0, 3).join(' ')).length === 2), { idx, out });
    await page.waitForTimeout(1700);
    check('R2: the focus moves to the text heading', await page.evaluate(() => document.activeElement && document.activeElement.id === 'textH'));
    check('R2: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R7: the first letters cut off on the left: move left, the second photo, lines joined
  if (run('R7')) { const { ctx, page, errs } = await open({ autoRead: false });
    await cam(page, { lines: PAGE, x: -75, y: 250 }); // the first letters of every line are outside the picture
    await page.click('#camBtn');
    check('R7: live: the text goes on to the left', await waitSaid(page, /Text pokračuje vľavo/, 10000), await said(page));
    check('R7: held still: taken as a part', await waitSaid(page, /Odfotené, fotka 1, časť textu chýba/, 15000), await said(page));
    check('R7: the start of the lines cut off: move left', await waitSaid(page, /Fotka 1: riadkov \d+\. Text je odrezaný vľavo, posuňte telefón doľava\./, 60000), await said(page));
    check('R7: not moved: says again to move left', await waitSaid(page, /^Text je odrezaný vľavo, posuňte telefón doľava\.$/, 10000));
    await cam(page, { x: 200 });
    check('R7: moved left: the second photo by itself', await waitSaid(page, /Odfotené, fotka 2\./, 15000), (await said(page)).slice(-3));
    check('R7: whole now', await waitSaid(page, /^Text je celý: riadkov 6/, 60000), (await said(page)).slice(-3));
    const out = (await outText(page)).join(' ');
    check('R7: the lines whole, each word once', PAGE.every((l) => out.indexOf(l) >= 0) && out.split('žurnalistiky').length === 2 && out.split('Vážený').length === 2, out);
    check('R7: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R8: a children's book: a picture above, the text below
  if (run('R8')) { const { ctx, page, errs } = await open({ autoRead: false });
    await cam(page, { lines: PAGE, pic: true, x: 140, y: 460 }); // only the picture; the paper goes on below
    await page.click('#camBtn');
    check('R8: only a picture: says so, and that the paper goes on at the bottom', await waitSaid(page, /^Vidím obrázok, nie text\. Papier pokračuje dole, posuňte telefón nižšie\./, 10000), await said(page));
    check('R8: no photo of the picture', !(await said(page)).some((x) => /Odfotené/.test(x)));
    await cam(page, { y: 150 }); // the picture and the top of the text
    check('R8: the picture above, the text below: move down', await waitSaid(page, /^Hore je obrázok, text je dole\. Text pokračuje dole\. Posuňte telefón nižšie\./, 10000), (await said(page)).slice(-3));
    await cam(page, { y: -300 }); // the text whole, a bit of the picture at the top
    check('R8: the text whole: taken', await waitSaid(page, /Odfotené, fotka 1\. Čítam\./, 20000), (await said(page)).slice(-3));
    check('R8: read, whole', await waitSaid(page, /^Text je celý: riadkov 6/, 60000), (await said(page)).slice(-3));
    check('R8: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R9: the book upside down: said before any photo
  if (run('R9')) { const { ctx, page, errs } = await open({ autoRead: false });
    await cam(page, { lines: PAGE, x: 140, y: 250, rot: 180 });
    await page.click('#camBtn');
    check('R9: upside down: said, no photo', await waitSaid(page, /^Text je hore nohami\. Otočte knihu alebo telefón\./, 30000) && !(await said(page)).some((x) => /Odfotené/.test(x)), await said(page));
    check('R9: said again while nothing changes', await page.waitForFunction(() => window.__said.filter((x) => /hore nohami/.test(x)).length >= 2, null, { timeout: 12000 }).then(() => true).catch(() => false));
    await cam(page, { rot: 0 });
    check('R9: turned round: taken and read', await waitSaid(page, /^Text je celý: riadkov 6/, 60000), (await said(page)).slice(-3));
    check('R9: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R10: offline: after the first use, the reader and its reading work without internet
  if (run('R10')) {
    const ctx = await browser.newContext({ viewport: { width: 420, height: 900 } });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => { errs.push(e.message); console.log('PAGEERROR', e.message); });
    await page.addInitScript(() => { if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); localStorage.setItem('directionAssistantSettings', JSON.stringify({ lang: 'sk' })); localStorage.setItem('directionAssistantReader', JSON.stringify({ autoRead: false, guide: 'sr' })); } });
    await page.goto(BASE + 'reader.html');
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) { await page.reload(); await page.waitForTimeout(1500); }
    const png = async () => Buffer.from(await page.evaluate((lines) => { const c = document.createElement('canvas'); c.width = 1100; c.height = 500; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1100, 500); x.fillStyle = '#111'; x.font = '36px serif'; lines.forEach((l, i) => x.fillText(l, 60, 80 + i * 64)); return c.toDataURL('image/png').split(',')[1]; }, PAGE), 'base64');
    const img = await png();
    await page.setInputFiles('#fileInput', { name: 'list.png', mimeType: 'image/png', buffer: img });
    const info = () => page.textContent('#textInfo');
    check('R10: online: a chosen photo read', await page.waitForFunction(() => /riadkov: 6/.test(document.getElementById('textInfo').textContent), null, { timeout: 60000 }).then(() => true).catch(() => false), await info());
    const cached = await page.evaluate(async () => { const c = await caches.open('direction-assistant-ocr-1'); return (await c.keys()).map((r) => r.url.split('/').pop()).sort(); });
    check('R10: the reading files saved for offline use', cached.indexOf('slk.traineddata.gz') >= 0 && cached.indexOf('worker.min.js') >= 0 && cached.some((n) => /lstm\.wasm\.js$/.test(n)), cached);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(800);
    check('R10: offline: the reader opens', (await page.textContent('h1')) === 'Čítačka textu');
    await page.setInputFiles('#fileInput', { name: 'list.png', mimeType: 'image/png', buffer: img });
    check('R10: offline: and reads', await page.waitForFunction(() => /riadkov: 6/.test(document.getElementById('textInfo').textContent), null, { timeout: 60000 }).then(() => true).catch(() => false), await info());
    check('R10: the text', /Šafárikovom námestí/.test((await outText(page)).join(' ')));
    check('R10: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R11: not guided to the middle (setting off): taken as soon as the text is whole in the picture
  if (run('R11')) { const { ctx, page, errs } = await open({ autoRead: false, center: false, sayLines: false });
    await cam(page, { lines: PAGE.slice(0, 3), x: 100, y: 620 }); // whole, but in the lower left part
    await page.click('#camBtn');
    check('R11: taken without "move it to the middle", no line count', await waitSaid(page, /^Odfotené, fotka 1\. Čítam\./, 30000) && !(await said(page)).some((x) => /trochu/.test(x)), await said(page));
    check('R11: read', await waitSaid(page, /^Text je celý: riadkov 3/, 60000));
    check('R11: no page errors', errs.length === 0, errs);
    await ctx.close();
    const b = await open({ autoRead: false });
    await cam(b.page, { lines: PAGE.slice(0, 3), x: 100, y: 620 });
    await b.page.click('#camBtn');
    check('R11: with the setting on (default): guided to the middle first', await waitSaid(b.page, /Text je dole\. Posuňte telefón trochu nižšie\./, 10000), await said(b.page));
    check('R11: the new settings shown', await b.page.isChecked('#sayLines') && await b.page.isChecked('#center'));
    await b.ctx.close(); }

  // ===== R3: putting lines together (no camera)
  if (run('R3')) { const { ctx, page, errs } = await open();
    const r = await page.evaluate(() => {
      const R = window.__reader, L = (a, c) => a.map((t) => ({ text: t, conf: c || 90 }));
      const a = R.mergeInto([], L(['jeden dva', 'tri štyri', 'päť šesť']));
      const b = R.mergeInto(a, L(['tri styri', 'pät šesť', 'sedem osem'], 95));
      const c = R.mergeInto(b, L(['jeden dva', 'tri štyri'], 50));
      const right = [{ text: 'án študent,', conf: 90, cutL: true }, { text: 'nujeme Vám, že skúška zo žurnalistiky', conf: 90, cutL: true }];
      const left = [{ text: 'Vážený pán študen', conf: 90, cutR: true }, { text: 'oznamujeme Vám, že skú', conf: 90, cutR: true }];
      const lr = R.mergeInto(right, left, 'left').map((x) => x.text);
      return { lr, b: b.map((x) => x.text), c: c.map((x) => x.text), joined: R.textOf([{ text: 'Dnes je pekná informá-', para: true }, { text: 'cia o počasí.' }, { text: 'Nový odsek.', para: true }]) };
    });
    check('R3: left part joined to the right part, cut words from the photo where they are whole', r.lr.join('|') === 'Vážený pán študent,|oznamujeme Vám, že skúška zo žurnalistiky', r.lr);
    check('R3: overlapping lines once; the clearer reading kept', r.b.join('|') === 'jeden dva|tri styri|pät šesť|sedem osem', r.b);
    check('R3: the same part again, less clear: nothing changes', r.c.join('|') === r.b.join('|'), r.c);
    check('R3: a word split at the line end joined; paragraphs kept', r.joined.join('|') === 'Dnes je pekná informácia o počasí.|Nový odsek.', r.joined);
    check('R3: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R4: Gemini with the person's key (mocked), what is missing from its answer
  if (run('R4')) { const { ctx, page, errs } = await open({ mode: 'gemini', key: 'TESTKEY', autoRead: false });
    const calls = [];
    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
      const req = route.request();
      calls.push({ url: req.url(), key: req.headers()['x-goog-api-key'], body: req.postData() });
      if (/\/models\?/.test(req.url())) return route.fulfill({ json: { models: [{ name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3.5-pro', supportedGenerationMethods: ['generateContent'] }] } });
      const n = (JSON.parse(req.postData()).contents[0].parts || []).filter((p) => p.inline_data).length;
      const ans = n === 1 ? { text: 'Prvá časť listu.\n\nDruhý odsek', missing: 'Chýba spodok stránky, posuňte telefón nižšie.', complete: false } : { text: 'Prvá časť listu.\n\nDruhý odsek pokračuje.\n\nKoniec listu.', missing: '', complete: true };
      return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(ans) }] } }] } });
    });
    check('R4: the key is shown hidden, the Gemini part shown', (await page.inputValue('#gkey')) === '••••••••' && await page.isVisible('#gkey'));
    await cam(page, { lines: PAGE, x: 140, y: 250 });
    await page.click('#camBtn');
    check('R4: first photo: Gemini says what is missing', await waitSaid(page, /Fotka 1: riadkov 2\. Chýba spodok stránky, posuňte telefón nižšie\./, 30000), await said(page));
    const gen = calls.filter((c) => /generateContent/.test(c.url));
    check('R4: the newest Flash model, key in a header (not in the address)', gen.length === 1 && /models\/gemini-3\.5-flash:generateContent$/.test(gen[0].url) && gen[0].key === 'TESTKEY' && !/key=/.test(gen[0].url), gen.map((c) => c.url));
    await cam(page, { y: -100 });
    await page.click('#shotBtn');
    check('R4: second photo: both sent, the text whole', await waitSaid(page, /^Text je celý: riadkov 3/, 30000), (await said(page)).slice(-3));
    const gen2 = calls.filter((c) => /generateContent/.test(c.url));
    check('R4: the second request had both photos', gen2.length === 2 && JSON.parse(gen2[1].body).contents[0].parts.filter((p) => p.inline_data).length === 2);
    check('R4: the text in paragraphs', (await outText(page)).join('|') === 'Prvá časť listu.|Druhý odsek pokračuje.|Koniec listu.', await outText(page));
    await page.route('https://generativelanguage.googleapis.com/**', (route) => route.fulfill({ status: 403, json: { error: { message: 'API key not valid' } } }));
    await page.click('#resetBtn');
    check('R4: start again: photos and text deleted', (await outText(page)).length === 0 && await waitSaid(page, /Fotky a text zmazané/, 3000));
    await page.click('#camBtn'); await page.waitForTimeout(500);
    await page.click('#shotBtn');
    check('R4: a refused key: said, not read on the phone instead', await waitSaid(page, /Gemini odmietol kľúč/, 15000));
    check('R4: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  // ===== R5: reading aloud: pause, next, previous, stop; settings remembered; English
  if (run('R5')) { const { ctx, page, errs } = await open({ autoRead: false });
    await page.evaluate(() => { const out = document.getElementById('out'); ['Prvá veta. Druhá veta! Tretia veta?', 'Štvrtá veta.'].forEach((t) => { const p = document.createElement('p'); p.textContent = t; out.appendChild(p); }); });
    await page.evaluate(() => { document.getElementById('speakBtn').disabled = false; window.__said.length = 0; });
    await page.evaluate(() => { window.speechSynthesis.speak = function (u) { window.__said.push(u.text); this.speaking = true; window.__last = u; }; });
    await page.click('#speakBtn');
    const end = () => page.evaluate(() => { const u = window.__last; window.speechSynthesis.speaking = false; if (u.onend) u.onend(); });
    check('R5: reads the first sentence', (await said(page)).join('|') === 'Prvá veta.');
    await end();
    check('R5: then the next', (await said(page)).slice(-1)[0] === 'Druhá veta!');
    await page.click('#pauseBtn');
    check('R5: pause: the button says Pokračovať', (await page.textContent('#pauseBtn')) === 'Pokračovať');
    await page.click('#pauseBtn');
    check('R5: resume: the same sentence again', (await said(page)).slice(-1)[0] === 'Druhá veta!');
    await page.click('#nextSentBtn');
    check('R5: next sentence', (await said(page)).slice(-1)[0] === 'Tretia veta?');
    await page.click('#backSentBtn'); await page.click('#backSentBtn');
    check('R5: previous sentence (twice)', (await said(page)).slice(-1)[0] === 'Prvá veta.');
    await page.click('#stopSpeakBtn');
    check('R5: stopped: the buttons off', await page.isDisabled('#pauseBtn') && await page.isDisabled('#nextSentBtn'));
    await page.selectOption('#mode', 'gemini'); await page.selectOption('#guide', 'sr'); await page.uncheck('#parts'); await page.selectOption('#rate', '1.5');
    await page.fill('#gkey', 'ABC123'); await page.click('#keySaveBtn');
    await page.reload(); await page.waitForTimeout(300);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('directionAssistantReader')));
    check('R5: settings remembered, the key saved but not shown', st.mode === 'gemini' && st.guide === 'sr' && st.parts === false && st.rate === '1.5' && st.key === 'ABC123' && (await page.inputValue('#gkey')) === '••••••••' && (await page.inputValue('#mode')) === 'gemini', st);
    check('R5: no page errors', errs.length === 0, errs);
    await ctx.close();
    const e = await open(null, 'en');
    check('R5: English', (await e.page.textContent('h1')) === 'Text reader' && (await e.page.textContent('#camBtn')) === 'Turn on the camera and guidance' && (await e.page.getAttribute('html', 'lang')) === 'en');
    await cam(e.page, { lines: PAGE, x: 2000, y: 2000 });
    await e.page.click('#camBtn');
    check('R5: English guidance', await waitSaid(e.page, /^I can't see any text/, 8000));
    check('R5: no page errors (en)', e.errs.length === 0, e.errs);
    await e.ctx.close(); }

  // ===== R6: from the app: Quick actions, Reading text
  if (run('R6')) { const { ctx, page, errs } = await open();
    await page.goto(BASE + 'index.html'); await page.waitForTimeout(600);
    const h = await page.$$eval('#quickBar h3', (x) => x.map((e) => e.textContent));
    check('R6: Quick actions have "Čítanie textu" with the reader', h.includes('Čítanie textu') && (await page.textContent('#readerLink')).trim() === 'Čítačka textu (fotoaparát)', h);
    await page.click('#readerLink'); await page.waitForTimeout(500);
    check('R6: it opens the reader', /reader\.html$/.test(page.url()) && (await page.textContent('h1')) === 'Čítačka textu');
    await page.click('#backLink'); await page.waitForTimeout(500);
    check('R6: and back', /\/(index\.html)?$/.test(page.url()));
    check('R6: no page errors', errs.length === 0, errs);
    await ctx.close(); }

  console.log(failed ? failed + ' TEST(S) FAILED' : 'ALL TESTS PASSED');
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
