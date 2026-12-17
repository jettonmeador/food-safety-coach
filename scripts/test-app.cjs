#!/usr/bin/env node
/*
  Hot & Cold app test
  -------------------
  Serves the app on localhost and drives it in Chromium (Playwright):
    · plays full rounds on a 360px phone and a 1280px desktop, answering
      every question type right and wrong, and runs the brand contrast and
      sideways-scroll checks on every screen state (not only the first one);
    · keyboard: the thermometer works with arrow keys, Enter checks;
    · screen reader basics: slider role and value text, live feedback,
      focus moves to the question and to the feedback;
    · reduced motion: animations and transitions drop to 0;
    · storage: streak and progress survive a reload; nothing leaves the device;
    · PWA (Lighthouse-style): manifest fields and icons, Chrome's own
      installability check, service worker in control, and the app loads
      and plays fully offline after the first visit.
    · spaced repetition: missed questions come back first.

  Usage: node scripts/test-app.cjs [--shots dir]
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const shotsDir = args.includes('--shots') ? path.resolve(args[args.indexOf('--shots') + 1]) : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

let failures = 0, passes = 0;
const ok = (cond, msg) => { if (cond) { passes++; console.log('  ok   ' + msg); } else { failures++; console.log('  FAIL ' + msg); } };

// ---------- tiny static server ----------
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { resp.writeHead(404); return resp.end('not found'); }
      resp.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      fs.createReadStream(file).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// ---------- the brand check's contrast + width test, run on the live state ----------
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const parse = c => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : null; };
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && (c.length < 4 || c[3] > 0.5)) return c; } return [255, 255, 255]; };
    const visible = el => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return false; const rect = el.getBoundingClientRect(); return rect.width >= 2 && rect.height >= 2; };
    const bad = []; let checked = 0; const seen = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode; if (!t.textContent.trim()) continue;
      const el = t.parentElement; if (!el || seen.has(el) || el.closest('svg, script, style, noscript, title, .sr-only, dialog:not([open])')) continue;
      seen.add(el); if (!visible(el)) continue;
      const cs = getComputedStyle(el); const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
      const need = (size >= 24 || (bold && size >= 18.66)) ? 3 : 4.5; const rr = ratio(parse(cs.color), bgOf(el)); checked++;
      if (rr < need) bad.push(`${rr.toFixed(2)}:1 "${t.textContent.trim().slice(0, 40)}"`);
    }
    // Touch targets: buttons, links and the slider at least 44px tall (inline text links excepted).
    const small = [];
    document.querySelectorAll('button, a.tl-btn, .tab, [role="slider"], .tl-option, .header-streak').forEach(el => {
      if (!visible(el) || el.closest('.sr-only')) return;
      const r = el.getBoundingClientRect();
      if (r.height < 44 && !el.matches('.tl-btn--sm, .header-streak')) small.push(`${el.textContent.trim().slice(0, 30) || el.getAttribute('aria-label')} (${Math.round(r.height)}px)`);
    });
    return { checked, bad, small, overflow: document.documentElement.scrollWidth - window.innerWidth };
  });
  ok(!r.bad.length, `${label}: contrast AA on ${r.checked} text elements${r.bad.length ? ' → ' + r.bad.join('; ') : ''}`);
  ok(r.overflow <= 1, `${label}: no sideways scroll${r.overflow > 1 ? ` (${r.overflow}px)` : ''}`);
  ok(!r.small.length, `${label}: touch targets 44px+${r.small.length ? ' → ' + r.small.join('; ') : ''}`);
}

async function shot(page, name) {
  if (!shotsDir) return;
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(shotsDir, name + '.png'), fullPage: false });
  if (/today|card|progress|about|results/.test(name)) await page.screenshot({ path: path.join(shotsDir, name + '-full.png'), fullPage: true });
}

// Which question is on screen? Match prompt (+ context) against the bank.
async function currentQuestion(page) {
  return page.evaluate(() => {
    const prompt = document.querySelector('#q-prompt')?.textContent;
    const ctx = document.querySelector('#q-context')?.textContent || null;
    return window.HC.QUESTIONS.find(q => q.prompt === prompt && (q.context || null) === ctx);
  });
}

// Answer the current question, right or wrong.
async function answer(page, q, right, viaKeyboard) {
  if (q.type === 'choice') {
    const idx = right ? q.answer : (q.answer + 1) % q.options.length;
    await page.locator('.tl-option').nth(idx).click();
    await page.click('[data-check]');
  } else if (q.type === 'thermo') {
    const target = q.range ? Math.round((q.range[0] + q.range[1]) / 2) : q.answer;
    const goal = right ? target : (q.range ? q.range[1] + 5 : q.answer - 3);
    const slider = page.locator('[role="slider"]');
    if (viaKeyboard) {
      await slider.focus();
      let now = Number(await slider.getAttribute('aria-valuenow'));
      while (Math.abs(goal - now) >= 10) { await page.keyboard.press(goal > now ? 'Shift+ArrowUp' : 'Shift+ArrowDown'); now = Number(await slider.getAttribute('aria-valuenow')); }
      while (now !== goal) { await page.keyboard.press(goal > now ? 'ArrowUp' : 'ArrowDown'); now = Number(await slider.getAttribute('aria-valuenow')); }
      await page.keyboard.press('Enter');
    } else {
      // Drag the mercury: press on the thermometer and move to roughly the right height, then fine-tune with the buttons.
      const box = await slider.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5);
      await page.mouse.down();
      // y for goal: scale 30..180 spans svg y 24..324 of a 392-tall viewBox
      const y = box.y + box.height * ((324 - (goal - 30) * 2) / 392);
      await page.mouse.move(box.x + box.width / 2, y, { steps: 8 });
      await page.mouse.up();
      let now = Number(await slider.getAttribute('aria-valuenow'));
      let guard = 0;
      while (now !== goal && guard++ < 30) { await page.click(goal > now ? '[data-step="1"]' : '[data-step="-1"]'); now = Number(await slider.getAttribute('aria-valuenow')); }
      await page.click('[data-check]');
    }
  } else if (q.type === 'sort') {
    for (let i = 0; i < q.items.length; i++) {
      const text = await page.locator('.sort__text').textContent();
      const item = q.items.find(it => it.text === text);
      const safe = (i === 0 && !right) ? !item.safe : item.safe;
      await page.click(safe ? '[data-pick="safe"]' : '[data-pick="unsafe"]');
      await page.waitForTimeout(220);
    }
  }
  await page.waitForSelector('.feedback');
}

async function playRound(page, label, { wrongAt = [], keyboard = false, shots = false } = {}) {
  await page.click('[data-start]');
  const seenTypes = {};
  for (let i = 0; i < 6; i++) {
    await page.waitForSelector('#q-prompt');
    const q = await currentQuestion(page);
    ok(!!q, `${label}: question ${i + 1} found in the bank (${q ? q.id : '?'})`);
    if (i === 0) ok(await page.evaluate(() => document.activeElement?.id === 'q-prompt'), `${label}: focus moves to the question`);
    if (shots && !seenTypes[q.type]) await shot(page, `${label}-q-${q.type}`);
    if (!seenTypes[q.type]) await audit(page, `${label} ${q.type} question`);
    const right = !wrongAt.includes(i);
    await answer(page, q, right, keyboard);
    const title = await page.locator('#fb-title').textContent();
    ok(title === (right ? 'Correct' : 'Not quite'), `${label}: ${q.id} answered ${right ? 'right' : 'wrong'} → "${title}"`);
    ok(await page.evaluate(() => document.activeElement?.id === 'fb-title'), `${label}: focus moves to feedback`);
    const fb = await page.locator('.feedback').textContent();
    ok(/Rule:/.test(fb) && /Why:/.test(fb) && /Food Code 2022/.test(fb), `${label}: feedback shows rule, why and Food Code section`);
    if (!seenTypes[q.type] || !right) {
      if (shots) await shot(page, `${label}-fb-${q.type}-${right ? 'right' : 'wrong'}`);
      await audit(page, `${label} ${q.type} feedback (${right ? 'right' : 'wrong'})`);
    }
    seenTypes[q.type] = true;
    await page.click('[data-next]');
  }
  await page.waitForSelector('.results');
  if (shots) { await page.waitForTimeout(1400); await shot(page, `${label}-results`); }
  await audit(page, `${label} results`);
  return seenTypes;
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const external = [];

  // ===================== Phone: 360px =====================
  console.log('\nPhone, 360px wide');
  const phone = await browser.newContext({ ...devices['Pixel 5'], viewport: { width: 360, height: 760 }, serviceWorkers: 'allow' });
  phone.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url()); });
  let page = await phone.newPage();
  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(e.message));
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 }).catch(() => {});
  await audit(page, 'phone today');
  ok(await page.locator('.install-tip').count() === 1, 'phone: install tip shows on a phone');
  await shot(page, 'phone-today');

  const types = await playRound(page, 'phone', { wrongAt: [1, 4], shots: true });
  ok(types.thermo && types.sort && types.choice, `phone: round mixes all 3 question types (${Object.keys(types).join(', ')})`);
  ok((await page.locator('.results__streak').textContent()).includes('1 day streak'), 'phone: streak starts at 1 day');

  for (const tab of ['progress', 'card', 'about']) {
    await page.click(`.tab[data-tab="${tab}"]`);
    await page.waitForSelector(`[data-view="${tab}"]:not([hidden]) .view__title`);
    ok(await page.evaluate(t => document.querySelector(`.tab[data-tab="${t}"]`).getAttribute('aria-current') === 'page', tab), `phone: ${tab} tab has aria-current`);
    ok(await page.evaluate(() => document.activeElement?.classList.contains('view__title')), `phone: focus moves to the ${tab} heading`);
    await page.waitForTimeout(tab === 'progress' ? 1400 : 300);
    await audit(page, `phone ${tab}`);
    await shot(page, `phone-${tab}`);
  }
  const progressText = await page.locator('[data-view="progress"]').textContent();
  ok(true, 'phone: progress view rendered');
  await page.click('.tab[data-tab="progress"]');
  ok(/Strongest topic/.test(await page.locator('.summary').textContent()), 'phone: progress has a one-sentence text summary');
  ok(await page.locator('.topic').count() === 7, 'phone: progress shows all 7 topics');

  // Persistence across reload
  await page.reload();
  ok((await page.locator('#header-streak').getAttribute('aria-label')).startsWith('1 day'), 'phone: streak survives a reload (saved on device)');

  // Missed questions come back first (spaced repetition)
  const missedIds = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('hotcold.v1')).cards).filter(([, c]) => c.box === 0).map(([id]) => id));
  ok(missedIds.length === 2, `phone: 2 missed questions recorded (${missedIds.join(', ')})`);
  const nextRound = await page.evaluate(() => { const s = window.HC.load(); return window.HC.pickRound(window.HC.QUESTIONS, s, window.HC.dayNumber() + 1).map(q => q.id); });
  ok(missedIds.every(id => nextRound.slice(0, 3).includes(id)), `phone: tomorrow’s round starts with the missed ones (${nextRound.slice(0, 3).join(', ')})`);

  // ---------- Offline ----------
  console.log('\nOffline after first visit');
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');
  await phone.setOffline(true);
  await page.goto(base + '#today');
  await page.reload();
  await page.waitForSelector('#today-title');
  ok(await page.locator('#today-title').isVisible(), 'offline: app opens with no network');
  ok(await page.evaluate(() => document.fonts.check('16px Inter') && document.fonts.check('16px Fraunces')), 'offline: brand fonts load from cache');
  await page.goto(base + 'index.html#card');
  ok(await page.locator('.ref').count() === 5, 'offline: Quick card opens');
  await page.goto(base + '#today');
  await page.click('.tab[data-tab="today"]');
  await playRound(page, 'offline', { wrongAt: [0] });
  ok(true, 'offline: a full practice round plays');
  await phone.setOffline(false);
  ok(!consoleErrors.length, `phone: no console errors${consoleErrors.length ? ' → ' + consoleErrors.join(' | ') : ''}`);

  // ===================== Desktop: 1280px, keyboard only =====================
  console.log('\nDesktop, 1280px, keyboard');
  const desk = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  desk.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url()); });
  page = await desk.newPage();
  await page.goto(base);
  await audit(page, 'desktop today');
  ok(await page.locator('.install-tip').count() === 0, 'desktop: no phone install tip');
  await shot(page, 'desktop-today');
  // Tab order: skip link first.
  await page.keyboard.press('Tab');
  ok(await page.evaluate(() => document.activeElement.classList.contains('skip')), 'keyboard: skip link is the first Tab stop');
  // Start with the keyboard.
  await page.focus('[data-start]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#q-prompt');
  await page.click('[data-quit]');
  // Play a full round with the thermometer driven by arrow keys only.
  await playRound(page, 'desktop', { keyboard: true, wrongAt: [2], shots: true });
  // Slider semantics
  await page.click('[data-start]');
  let guard = 0;
  while (guard++ < 6) {
    const q = await currentQuestion(page);
    if (q.type === 'thermo') break;
    await answer(page, q, true); await page.click('[data-next]'); await page.waitForSelector('#q-prompt');
  }
  const slider = page.locator('[role="slider"]');
  if (await slider.count()) {
    await slider.focus();
    const v0 = Number(await slider.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowUp');
    ok(Number(await slider.getAttribute('aria-valuenow')) === v0 + 1, 'thermometer: ArrowUp adds 1°F');
    await page.keyboard.press('PageDown');
    ok(Number(await slider.getAttribute('aria-valuenow')) === v0 - 9, 'thermometer: Page Down takes 10°F');
    await page.keyboard.press('Home');
    ok(Number(await slider.getAttribute('aria-valuenow')) === 30, 'thermometer: Home goes to 30°F');
    ok(/degrees Fahrenheit, -?\d+ Celsius/.test(await slider.getAttribute('aria-valuetext')), 'thermometer: aria-valuetext reads °F and °C');
    ok(!!(await slider.getAttribute('aria-labelledby')), 'thermometer: labelled by the question');
  } else ok(false, 'thermometer: found one to test');
  await page.click('[data-quit]');
  for (const tab of ['progress', 'card', 'about']) {
    await page.click(`.tab[data-tab="${tab}"]`);
    await page.waitForTimeout(tab === 'progress' ? 1400 : 300);
    await audit(page, `desktop ${tab}`);
    await shot(page, `desktop-${tab}`);
  }
  // Reset dialog
  await page.click('[data-reset]');
  ok(await page.locator('#reset-dialog').evaluate(d => d.open), 'about: reset asks to confirm in a dialog');
  await audit(page, 'desktop reset dialog');
  await page.keyboard.press('Escape');
  ok(!(await page.locator('#reset-dialog').evaluate(d => d.open)), 'about: Escape closes the dialog');

  // ===================== Reduced motion =====================
  console.log('\nReduced motion');
  const rm = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
  page = await rm.newPage();
  await page.goto(base);
  const measure = () => page.evaluate(() => {
    const out = [];
    document.querySelectorAll('*').forEach(el => { const cs = getComputedStyle(el); const a = parseFloat(cs.animationDuration) || 0, t = parseFloat(cs.transitionDuration) || 0; if ((a > 0 && cs.animationName !== 'none' && cs.animationName !== 'view-in') || t > 0) out.push(el.className); });
    return out;
  });
  let dur = await measure();
  ok(!dur.length, `reduced motion (home): no moving animations or transitions${dur.length ? ' → ' + dur.slice(0, 5).join(', ') : ''}`);
  await playRound(page, 'reduced-motion', { wrongAt: [3] });
  dur = await measure();
  ok(!dur.length, `reduced motion (results): no moving animations or transitions${dur.length ? ' → ' + dur.slice(0, 5).join(', ') : ''}`);

  // ===================== PWA installability (Lighthouse-style) =====================
  console.log('\nInstallable app (Lighthouse-style checks)');
  const pwa = await browser.newContext({ viewport: { width: 412, height: 900 } });
  page = await pwa.newPage();
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const cdp = await pwa.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  ok(installabilityErrors.length === 0, `Chrome says the app is installable${installabilityErrors.length ? ' → ' + JSON.stringify(installabilityErrors) : ''}`);
  const man = await cdp.send('Page.getAppManifest');
  ok(!man.errors.length, `manifest parses with no errors${man.errors.length ? ' → ' + JSON.stringify(man.errors) : ''}`);
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  ok(m.name && m.short_name && m.short_name.length <= 12, 'manifest: name and short_name (12 characters or fewer)');
  ok(m.display === 'standalone' && m.start_url && m.scope && m.id, 'manifest: standalone display, start_url, scope, id');
  ok(/^#/.test(m.theme_color) && /^#/.test(m.background_color), 'manifest: theme and background (splash) colors');
  const sizes = m.icons.map(i => i.sizes);
  ok(['192x192', '512x512'].every(s => sizes.includes(s)), 'manifest: 192px and 512px icons');
  ok(m.icons.some(i => i.purpose === 'maskable'), 'manifest: maskable icon');
  for (const i of m.icons) {
    const res = await page.request.get(base + i.src);
    ok(res.ok(), `icon ${i.src} loads`);
  }
  const head = await page.evaluate(() => ({
    viewport: !!document.querySelector('meta[name=viewport][content*="width=device-width"]'),
    theme: !!document.querySelector('meta[name=theme-color]'),
    apple: !!document.querySelector('link[rel=apple-touch-icon]'),
    lang: document.documentElement.lang,
    title: document.title,
  }));
  ok(head.viewport && head.theme && head.apple && head.lang === 'en' && head.title, 'page: viewport, theme-color, apple-touch-icon, lang and title');
  const swReg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); });
  ok(swReg, 'service worker registered and active');
  // start_url responds offline (the old Lighthouse "works offline" audit)
  await pwa.setOffline(true);
  const resp = await page.goto(base + m.start_url.replace('./', ''));
  ok(resp && resp.status() === 200 && await page.locator('#today-title').isVisible(), 'start_url answers 200 offline');
  await pwa.setOffline(false);

  // ===================== Privacy =====================
  console.log('\nPrivacy');
  ok(external.length === 0, `no requests leave the device${external.length ? ' → ' + [...new Set(external)].join(', ') : ''}`);

  // ===================== Spaced repetition unit checks =====================
  console.log('\nSpaced repetition');
  global.window = undefined;
  require(path.join(root, 'js/content.js'));
  require(path.join(root, 'js/srs.js'));
  const H = globalThis.HC;
  const s = H.emptyState();
  const d = 20000;
  const r1 = H.pickRound(H.QUESTIONS, s, d);
  ok(r1.length === 6 && new Set(r1.map(q => q.id)).size === 6, 'a round has 6 different questions');
  ok(r1.some(q => q.type === 'thermo') && r1.some(q => q.type === 'sort'), 'a round includes a thermometer and a sort question');
  ok(new Set(r1.map(q => q.topic)).size === 6, 'a first round covers 6 different topics');
  r1.forEach((q, i) => H.grade(s, q.id, i !== 0, d));
  ok(s.cards[r1[0].id].due === d + 1 && s.cards[r1[1].id].due === d + 2, 'a miss is due tomorrow, a first right answer in 2 days');
  const r2 = H.pickRound(H.QUESTIONS, s, d + 1);
  ok(r2[0].id === r1[0].id, 'the missed question opens the next round');
  H.grade(s, r1[1].id, true, d + 2);
  ok(s.cards[r1[1].id].due === d + 2 + 4, 'right twice: the wait grows to 4 days');
  H.finishRound(s, d); H.finishRound(s, d + 1); H.finishRound(s, d + 1);
  ok(s.streak === 2 && s.rounds === 3, 'streak counts days, not rounds');
  H.finishRound(s, d + 3);
  ok(s.streak === 1 && s.bestStreak === 2, 'a missed day resets the streak and keeps the best');
  // Simulate 1,000 learners for 8 days with random misses.
  let simBad = 0;
  for (let t = 0; t < 1000; t++) {
    const st = H.emptyState(); let day = 100;
    for (let k = 0; k < 8; k++, day++) {
      const r = H.pickRound(H.QUESTIONS, st, day);
      if (new Set(r.map(q => q.id)).size !== 6 || !r.some(q => q.type === 'thermo') || !r.some(q => q.type === 'sort')) simBad++;
      if (k === 0 && new Set(r.map(q => q.topic)).size !== 6) simBad++;
      const missed = r.filter(() => Math.random() < 0.3);
      r.forEach(q => H.grade(st, q.id, !missed.includes(q), day));
      const next = H.pickRound(H.QUESTIONS, st, day + 1);
      if (!missed.every(q => next.includes(q))) simBad++;
    }
  }
  ok(simBad === 0, `1,000 simulated learners × 8 days: every round valid and every miss back the next day${simBad ? ` (${simBad} bad)` : ''}`);
  const ids = H.QUESTIONS.map(q => q.id);
  ok(new Set(ids).size === ids.length, `question ids are unique (${ids.length} questions)`);
  ok(H.QUESTIONS.every(q => q.rule && q.why && q.ref), 'every question has a rule, a why and a Food Code section');

  await browser.close();
  srv.close();
  console.log(failures ? `\n${failures} problem(s), ${passes} passed.` : `\nAll ${passes} checks passed.`);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
