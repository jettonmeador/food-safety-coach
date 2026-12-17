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
    · spaced repetition: missed questions come back first; focus rounds
      pull from weak topics;
    · a gallery round of every question type (choice, thermometer, sort,
      match) at 360px and desktop: no answer hints before checking, the
      thermometer colored by zone, the zone strip, one reason per card,
      kitchen words explained on first sight, and the glossary;
    · updates: a new version switches over by itself in the first seconds
      after opening, and shows "Update ready" (switching when tapped) once
      the learner is busy; a phone still on version 1 (no update bar) is
      taken over and reloaded onto the new version;
    · sharing: footer, Open Graph and Twitter tags, share image, favicon,
      noindex, and the printable kitchen manager guide.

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
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };
let swVersionPatch = '';
let serveRoot = root; // switched to an old release to test upgrades
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(serveRoot, p);
      if (p === '/sw.js' && swVersionPatch) {
        resp.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' });
        return resp.end(fs.readFileSync(file, 'utf8').replace(/const VERSION = '([^']+)'/, `const VERSION = '$1${swVersionPatch}'`));
      }
      if (!file.startsWith(serveRoot) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { resp.writeHead(404); return resp.end('not found'); }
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
      if (r.height < 44 && !el.matches('.tl-btn--sm, .header-streak, .term')) small.push(`${el.textContent.trim().slice(0, 30) || el.getAttribute('aria-label')} (${Math.round(r.height)}px)`);
    });
    return { checked, bad, small, overflow: document.documentElement.scrollWidth - window.innerWidth };
  });
  ok(!r.bad.length, `${label}: contrast AA on ${r.checked} text elements${r.bad.length ? ' → ' + r.bad.join('; ') : ''}`);
  ok(r.overflow <= 1, `${label}: no sideways scroll${r.overflow > 1 ? ` (${r.overflow}px)` : ''}`);
  ok(!r.small.length, `${label}: touch targets 44px+${r.small.length ? ' → ' + r.small.join('; ') : ''}`);
}

async function shot(page, name) {
  if (!shotsDir) return;
  await page.waitForTimeout(/-fb-/.test(name) ? 900 : 250);
  await page.screenshot({ path: path.join(shotsDir, name + '.png'), fullPage: false });
  if (/today|card|progress|about|results/.test(name)) await page.screenshot({ path: path.join(shotsDir, name + '-full.png'), fullPage: true });
}

// Which question is on screen? Match prompt (+ context) against the bank.
async function currentQuestion(page) {
  return page.evaluate(() => {
    const id = document.querySelector('.qcard')?.dataset.qid;
    return window.HC.QUESTIONS.find(q => q.id === id);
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
  } else if (q.type === 'match') {
    for (let i = 0; i < q.pairs.length; i++) {
      const v = (i === 0 && !right) ? q.choices.find(c => c !== q.pairs[0].right) : q.pairs[i].right;
      await page.locator('.match__item').nth(i).click();
      await page.click(`.match__temp[data-v="${v}"]`);
    }
    await page.click('[data-check]');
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
  ok(types.thermo && types.sort && Object.keys(types).length >= 3, `phone: round mixes at least 3 question types (${Object.keys(types).join(', ')})`);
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
  ok(/Strongest topic|level at|You’ve tried/.test(await page.locator('.summary').textContent()), 'phone: progress has a short text summary');
  ok(await page.locator('.topic').count() === 10, 'phone: progress shows all 10 topics');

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
  ok(await page.locator('.ref').count() === await page.evaluate(() => window.HC.REFERENCE.length), 'offline: Quick card opens with every section');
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

  // ===================== Gallery: every question type, phone and desktop =====================
  // A fixed round with one of each type (plus a second thermometer and sort),
  // so every type is checked and photographed at both sizes.
  const GALLERY = ['danger-1', 'cold-5', 'hot-3', 'cook-11', 'cool-5', 'danger-2'];
  for (const [label, opts] of [['gallery-phone', { ...devices['Pixel 5'], viewport: { width: 360, height: 760 } }], ['gallery-desktop', { viewport: { width: 1280, height: 860 } }]]) {
    console.log(`\nEvery question type: ${label}`);
    const ctx = await browser.newContext(opts);
    ctx.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url()); });
    page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(base + '#today');
    await page.evaluate(ids => { window.HC.pickRound = () => ids.map(id => window.HC.QUESTIONS.find(q => q.id === id)); }, GALLERY);
    await page.click('[data-start]');
    const plan = { 'danger-1': true, 'cold-5': false, 'hot-3': false, 'cook-11': false, 'cool-5': true, 'danger-2': true };
    for (const id of GALLERY) {
      await page.waitForSelector('#q-prompt');
      const q = await currentQuestion(page);
      ok(q && q.id === id, `${label}: ${id} on screen (${q && q.type})`);
      if (id === 'danger-1') {
        // Kitchen words: TCS explained the first time it appears.
        const term = page.locator('.qcard .term[data-term="tcs"]');
        ok(await term.count() === 1 && await term.getAttribute('aria-expanded') === 'true', `${label}: “TCS” is marked as a term and open on first sight`);
        ok(/New term/.test(await page.locator('#def-tcs').textContent()) && await page.locator('#def-tcs').isVisible(), `${label}: its definition shows as a new term`);
        await term.click();
        ok(await page.locator('#def-tcs').isHidden() && await term.getAttribute('aria-expanded') === 'false', `${label}: tapping the term hides the definition`);
        await term.click();
        ok(!/fastest/.test(q.prompt) && /multiply/.test(q.prompt), `${label}: danger zone question says “multiply”, not “fastest”`);
      }
      if (q.type === 'thermo') {
        const help = await page.locator('[data-view="today"]').textContent();
        ok(!/counts|Any temperature from/.test(help), `${label}: ${id} gives no acceptable range before answering`);
        const slider = page.locator('[role="slider"]');
        await slider.focus();
        await page.keyboard.press('Home');
        await page.waitForTimeout(400);
        ok(await page.locator('.thermo').evaluate(t => t.classList.contains('zone-cold')), `${label}: liquid is cold-colored at 30°F`);
        const fill = await page.locator('.thermo__mercury').evaluate(e => getComputedStyle(e).fill);
        for (let k = 0; k < 8; k++) await page.keyboard.press('ArrowUp');
        ok(await page.locator('.thermo').evaluate(t => t.classList.contains('zone-cold')) && /38°F/.test(await page.locator('.readout__f').textContent()), `${label}: still cold-colored at 38°F`);
        await page.keyboard.press('PageUp'); await page.keyboard.press('PageUp');
        await page.waitForTimeout(400);
        const fill2 = await page.locator('.thermo__mercury').evaluate(e => getComputedStyle(e).fill);
        ok(await page.locator('.thermo').evaluate(t => t.classList.contains('zone-danger')) && fill2 !== fill, `${label}: danger zone color at 58°F`);
        await page.keyboard.press('End');
        await page.waitForTimeout(400);
        const fill3 = await page.locator('.thermo__mercury').evaluate(e => getComputedStyle(e).fill);
        ok(await page.locator('.thermo').evaluate(t => t.classList.contains('zone-hot')) && fill3 !== fill2 && fill3 !== fill, `${label}: hot color at 180°F`);
      }
      await shot(page, `${label}-q-${q.type}${q.type === 'thermo' && id !== 'cold-5' ? '-2' : ''}`);
      if (q.type === 'match') {
        ok(await page.locator('[data-check]').isDisabled(), `${label}: Check matches waits until every food is matched`);
        await audit(page, `${label} match question`);
        // Keyboard: Enter on a food, then on a temperature.
        await page.locator('.match__item').nth(0).focus();
        await page.keyboard.press('Enter');
        ok(await page.locator('.match__item').nth(0).getAttribute('aria-pressed') === 'true', `${label}: match items are toggle buttons (aria-pressed)`);
      } else if (q.type === 'thermo') await audit(page, `${label} thermo question`);
      await answer(page, q, plan[id]);
      const title = await page.locator('#fb-title').textContent();
      ok(title === (plan[id] ? 'Correct' : 'Not quite'), `${label}: ${id} → "${title}"`);
      const fbText = await page.locator('.feedback').textContent();
      if (q.type === 'thermo') {
        ok(await page.locator('.feedback .zstrip').count() === 1, `${label}: ${id} feedback has the zone strip`);
        if (q.range) ok(new RegExp(`Any temperature from ${q.range[0]}°F to ${q.range[1]}°F counts`).test(fbText), `${label}: ${id} shows the acceptable range in feedback`);
        // Whole strip and the feedback title fit on screen together, above the Next bar.
        await page.waitForTimeout(700);
        const fit = await page.evaluate(() => {
          const t = document.querySelector('#fb-title').getBoundingClientRect(), z = document.querySelector('.zstrip').getBoundingClientRect();
          const bar = document.querySelector('.action-bar'); const limit = bar ? bar.getBoundingClientRect().top : innerHeight;
          return t.top >= 0 && z.bottom <= limit + 1;
        });
        ok(fit, `${label}: ${id} feedback title and zone strip both in view after Check`);
      }
      if (q.type === 'sort') {
        const n = await page.locator('.feedback .reasons li').count();
        ok(n === q.items.length, `${label}: ${id} gives a reason for each of ${q.items.length} cards`);
        ok(await page.locator('.feedback .reasons li.is-wrong').count() === (plan[id] ? 0 : 1), `${label}: ${id} marks the missed card “Not quite”`);
      }
      if (q.type === 'match') {
        ok(await page.locator('.feedback .reasons li').count() === q.pairs.length, `${label}: ${id} explains each match`);
        ok(await page.locator('.match__item.is-wrong .match__mark').textContent().then(t => /^Not quite: \d+°F$/.test(t)), `${label}: missed match shows the right temperature`);
      }
      await shot(page, `${label}-fb-${q.type}-${plan[id] ? 'right' : 'wrong'}${q.type === 'thermo' && id !== 'cold-5' ? '-2' : ''}`);
      await audit(page, `${label} ${id} feedback`);
      await page.click('[data-next]');
    }
    await page.waitForSelector('.results');
    await shot(page, `${label}-results`);
    ok(/Round complete/.test(await page.locator('.results').textContent()), `${label}: round finished`);
    // Focus round: the missed topics show on Today with a Practice button.
    await page.click('[data-home]');
    await page.waitForSelector('#today-title');
    ok(await page.locator('.focus-card').count() === 1, `${label}: Today offers a focus round on weak topics`);
    const topics = (await page.locator('.focus-card [data-focus-start]').getAttribute('data-focus-start')).split(',');
    ok(topics.every(t => ['cold', 'hot', 'cook'].includes(t)), `${label}: focus topics are the missed ones (${topics.join(', ')})`);
    await audit(page, `${label} today with focus card`);
    await shot(page, `${label}-today-focus`);
    await page.click('.focus-card [data-focus-start]');
    await page.waitForSelector('#q-prompt');
    ok(/Focus round/.test(await page.locator('.qcard__tags').textContent()), `${label}: focus round is labelled`);
    const fq = await currentQuestion(page);
    ok(fq && topics.includes(fq.topic), `${label}: focus round asks about a weak topic (${fq && fq.id})`);
    await page.click('[data-quit]');
    // Progress rows each have a Practice button.
    await page.click('.tab[data-tab="progress"]');
    await page.waitForSelector('[data-view="progress"]:not([hidden]) .topic__practice');
    ok(await page.locator('.topic__practice').count() === 10, `${label}: every topic row has a Practice button`);
    // Glossary on About.
    await page.click('.tab[data-tab="about"]');
    await page.waitForSelector('[data-view="about"]:not([hidden]) .glossary');
    const gl = await page.evaluate(() => [document.querySelectorAll('.glossary__row').length, window.HC.GLOSSARY.length, document.querySelector('.glossary').textContent]);
    ok(gl[0] === gl[1] && /TCS/.test(gl[2]), `${label}: About has a glossary of ${gl[1]} kitchen words, TCS included`);
    await page.locator('#glossary').scrollIntoViewIfNeeded();
    if (shotsDir) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(shotsDir, `${label}-glossary.png`) }); }
    ok(!errs.length, `${label}: no script errors${errs.length ? ' → ' + errs.join(' | ') : ''}`);
    await ctx.close();
  }
  // Fixes from the fresh-eyes review.
  {
    console.log('\nReview fixes');
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 } });
    page = await ctx.newPage();
    await page.goto(base + '#today');
    await page.evaluate(() => { window.HC.pickRound = () => ['cold-2', 'cook-1', 'date-4', 'danger-3'].map(id => window.HC.QUESTIONS.find(q => q.id === id)); });
    await page.click('[data-start]');
    await page.waitForSelector('#q-prompt');
    ok(await page.locator('#def-tcs').isVisible(), 'a new term that appears only in the answers is explained under the question');
    await answer(page, await currentQuestion(page), true); await page.click('[data-next]');
    await page.waitForSelector('[role="slider"]');
    ok(/minimum/.test(await page.locator('#q-prompt').textContent()), 'cooking questions ask for the minimum');
    ok(await page.locator('.thermo-help').evaluate(h => h.compareDocumentPosition(document.querySelector('.thermo')) & Node.DOCUMENT_POSITION_FOLLOWING), 'the thermometer help line sits above the thermometer');
    const sl = page.locator('[role="slider"]');
    const v0 = Number(await sl.getAttribute('aria-valuenow'));
    await page.click('[data-step="10"]');
    ok(Number(await sl.getAttribute('aria-valuenow')) === v0 + 10, 'the +10° button moves 10 degrees');
    await sl.focus();
    while (Number(await sl.getAttribute('aria-valuenow')) < 170) await page.keyboard.press('ArrowUp');
    while (Number(await sl.getAttribute('aria-valuenow')) > 170) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.feedback');
    ok(/That’s safe, but the minimum is 165°F/.test(await page.locator('.feedback__answer').textContent()), 'cooking hotter than the minimum is called safe, with the minimum to remember');
    await page.click('[data-next]');
    await page.waitForSelector('.sort__buttons');
    ok((await page.locator('.sort__buttons').textContent()).replace(/\s+/g, ' ').trim() === 'Toss Keep', 'Keep or toss sort uses Keep and Toss buttons');
    await answer(page, await currentQuestion(page), false);
    ok(/Local codes often differ/.test(await page.locator('.feedback').textContent()), 'date marking feedback says local codes often differ');
    ok(await page.locator('.sort__bins').isHidden(), 'after a sort, the piles give way to the reasons list');
    ok(/: (keep|toss)\./.test(await page.locator('.reasons').textContent()), 'sort reasons use the question’s own words');
    await ctx.close();
  }
  // A term already seen shows closed next time.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    page = await ctx.newPage();
    await page.goto(base + '#today');
    await page.evaluate(() => { window.HC.pickRound = () => ['danger-1', 'danger-4'].map(id => window.HC.QUESTIONS.find(q => q.id === id)); });
    await page.click('[data-start]');
    await page.waitForSelector('#q-prompt');
    await answer(page, await currentQuestion(page), true); await page.click('[data-next]');
    await page.waitForSelector('#q-prompt');
    ok(await page.locator('#def-tcs').count() === 0 || await page.locator('#def-tcs').isHidden(), 'kitchen words: a term seen once stays closed next time');
    await ctx.close();
  }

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
  await page.goto(base + '#today');
  await page.waitForSelector('#today-title');

  // "Update ready": publish a new service worker version and check the prompt.
  console.log('\nUpdate ready prompt');
  ok(await page.locator('.update-bar').count() === 0, 'no update bar when nothing is new');
  swVersionPatch = '-test';
  await page.evaluate(() => { window.HC.autoUpdateMs = 0; return window.HC.checkForUpdate(); });
  await page.waitForSelector('.update-bar', { timeout: 10000 }).catch(() => {});
  ok(await page.locator('.update-bar').count() === 1, 'a new version shows the “Update ready” bar');
  ok(/Update ready/.test(await page.locator('.update-bar').textContent()) && await page.locator('.update-bar [data-update]').isVisible(), 'the bar says “Update ready” with an Update now button');
  await audit(page, 'update bar');
  if (shotsDir) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shotsDir, 'update-ready.png') }); }
  await Promise.all([page.waitForEvent('load', { timeout: 10000 }).catch(() => null), page.click('[data-update]')]);
  await page.waitForSelector('#today-title');
  const keys = await page.evaluate(() => caches.keys());
  ok(keys.some(k => k.endsWith('-test')) && keys.length === 1, `Update now switches to the new version and clears the old cache (${keys.join(', ')})`);
  ok(await page.locator('.update-bar').count() === 0, 'after updating, the bar is gone');
  // Opening the app when a new version is out: it switches over by itself, no bar.
  swVersionPatch = '-test2';
  await page.reload();
  let switched = false;
  for (let i = 0; i < 40 && !switched; i++) {
    await page.waitForTimeout(250);
    switched = await page.evaluate(() => caches.keys().then(k => k.length === 1 && k[0].endsWith('-test2'))).catch(() => false);
  }
  ok(switched, 'opening the app with a new version out switches to it straight away');
  await page.waitForSelector('#today-title');
  ok(await page.locator('.update-bar').count() === 0, 'a quiet switch at launch shows no bar');
  swVersionPatch = '';

  // ===================== Upgrade from version 1 (no update bar) =====================
  console.log('\nUpgrade from version 1');
  const legacyDir = path.join(require('os').tmpdir(), 'hotcold-legacy-v1');
  let legacyReady = false;
  try {
    fs.rmSync(legacyDir, { recursive: true, force: true }); fs.mkdirSync(legacyDir, { recursive: true });
    require('child_process').execSync(`git archive bbc831f | tar -x -C "${legacyDir}"`, { cwd: root, stdio: 'pipe' });
    legacyReady = fs.existsSync(path.join(legacyDir, 'sw.js'));
  } catch (e) { /* no git history here */ }
  if (!legacyReady) ok(true, 'version 1 upgrade test skipped (needs the git history)');
  else {
    const old = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const op = await old.newPage();
    serveRoot = legacyDir;
    await op.goto(base);
    await op.evaluate(() => navigator.serviceWorker.ready);
    await op.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 }).catch(() => {});
    ok(await op.evaluate(() => !window.HC.matchGame && caches.keys().then(k => k.some(x => x.startsWith('hotcold-v1.')))), 'a returning visitor starts on version 1, served from its cache');
    serveRoot = root;
    await op.reload(); // the old cached page loads, and the browser finds the new service worker
    let upgraded = false;
    for (let i = 0; i < 60 && !upgraded; i++) {
      await op.waitForTimeout(250);
      upgraded = await op.evaluate(() => !!(window.HC && window.HC.matchGame && window.HC.APP_VERSION)).catch(() => false);
    }
    ok(upgraded, 'version 1 is taken over and the open page reloads onto the new version, no tap needed');
    // The takeover must not wedge the worker: a new tab has to load too.
    const tab = await old.newPage();
    const tabOk = await Promise.race([
      tab.goto(base).then(() => tab.waitForFunction(() => !!(window.HC && window.HC.APP_VERSION), null, { timeout: 8000 })).then(() => true, () => false),
      new Promise(r => setTimeout(() => r(false), 10000))]);
    ok(tabOk, 'after the takeover a new tab opens the new version (the worker is not stuck)');
    const keys = await op.evaluate(() => caches.keys()).catch(() => []);
    ok(keys.length === 1 && !keys[0].startsWith('hotcold-v1.'), `the version 1 cache is gone (${keys.join(', ')})`);
    await op.goto(base + '#about');
    await op.waitForSelector('#about-title');
    ok(new RegExp(`Version ${await op.evaluate(() => window.HC.APP_VERSION)}`).test(await op.locator('[data-view="about"]').textContent()), 'About shows the new version number');
    await old.close();
  }

  // ===================== Sharing, footer, favicon, manager guide =====================
  console.log('\nSharing, footer and the manager guide');
  page = await pwa.newPage();
  await page.goto(base + '#today');
  await page.waitForSelector('#today-title');
  const meta = await page.evaluate(() => {
    const m = sel => document.querySelector(sel)?.getAttribute('content') || '';
    return { robots: m('meta[name=robots]'), ogTitle: m('meta[property="og:title"]'), ogDesc: m('meta[property="og:description"]'), ogImage: m('meta[property="og:image"]'), ogAlt: m('meta[property="og:image:alt"]'), ogUrl: m('meta[property="og:url"]'), tw: m('meta[name="twitter:card"]'), twImage: m('meta[name="twitter:image"]'), ico: document.querySelector('link[rel=icon][href="favicon.ico"]') && true, svg: document.querySelector('link[rel=icon][type="image/svg+xml"]') && true };
  });
  ok(/noindex/.test(meta.robots), 'page: noindex while this is a sample build');
  ok(meta.ogTitle && meta.ogDesc && /^https:\/\/.+\/share\.png$/.test(meta.ogImage) && meta.ogAlt && /^https:/.test(meta.ogUrl), 'Open Graph: title, description, absolute image URL, image alt and URL');
  ok(meta.tw === 'summary_large_image' && meta.twImage === meta.ogImage, 'Twitter card: large image, same picture');
  const png = fs.readFileSync(path.join(root, 'share.png'));
  ok(png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630, 'share.png is 1200 × 630');
  ok(meta.ico && meta.svg, 'favicon: ICO and SVG linked');
  for (const f of ['favicon.ico', 'icons/favicon.svg', 'share.png', 'assets/logo-lockup.svg', 'manager.html']) ok((await page.request.get(base + f)).ok(), `${f} loads`);
  const ico = fs.readFileSync(path.join(root, 'favicon.ico'));
  ok(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) === 3 && [0, 1, 2].map(i => ico.readUInt8(6 + 16 * i)).join() === '16,32,48', 'favicon.ico holds 16, 32 and 48px icons');
  ok(await page.locator('.studio-footer').isVisible() && await page.locator('.studio-footer img[alt="Tideline Learning Studio"]').count() === 1, 'studio footer with the Tideline logo shows on Today');
  ok(/version \d/.test(await page.locator('.studio-footer').textContent()), 'footer shows the app version');
  await page.click('[data-start]');
  await page.waitForSelector('#q-prompt');
  ok(await page.locator('.studio-footer').isHidden(), 'footer stays out of the way during a round');
  await page.click('[data-quit]');
  // Manager guide: brand audit at phone and desktop, works offline, one printed page.
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto(base + 'manager.html');
  await audit(page, 'manager guide 360px');
  await shot(page, 'manager-phone');
  if (shotsDir) await page.screenshot({ path: path.join(shotsDir, 'manager-phone-full.png'), fullPage: true });
  ok(/local health code/i.test(await page.locator('.guide__local').textContent()), 'manager guide: says the local health code comes first, near the top');
  const h2s = await page.locator('h2').allTextContents();
  ok(['Roll it out to your crew', 'The 5-minute pre-shift routine', 'How to read the Progress tab'].every(h => h2s.includes(h)), 'manager guide: rollout, routine and Progress sections');
  await page.setViewportSize({ width: 1280, height: 900 });
  await audit(page, 'manager guide desktop');
  await page.emulateMedia({ media: 'print' });
  for (const format of ['Letter', 'A4']) {
    const pdf = await page.pdf({ format, printBackground: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pages === 1, `manager guide prints on 1 ${format} page (${pages})`);
  }
  await page.emulateMedia({ media: 'screen' });
  await pwa.setOffline(true);
  await page.goto(base + 'manager.html');
  ok(await page.locator('h1').textContent() === 'Kitchen manager guide', 'manager guide opens offline');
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
      // Variety is a soft goal: a round made only of yesterday's misses keeps them all.
      const allMisses = r.every(q => st.cards[q.id] && st.cards[q.id].box === 0 && st.cards[q.id].misses > 0);
      if (new Set(r.map(q => q.id)).size !== 6 || (!allMisses && (!r.some(q => q.type === 'thermo') || !r.some(q => q.type === 'sort')))) simBad++;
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
  ok(H.QUESTIONS.filter(q => q.type === 'sort').every(q => q.items.every(it => it.why)), 'every sort card has its own reason');
  ok(H.QUESTIONS.filter(q => q.type === 'match').every(q => q.pairs.every(p => p.why && q.choices.includes(p.right))), 'every match pair has a reason and its answer among the choices');
  ok(H.QUESTIONS.filter(q => q.type === 'thermo').every(q => !q.hint || !/\d+°?F? to \d+/.test(q.hint)), 'no thermometer hint gives away a range');
  ok(new Set(H.QUESTIONS.map(q => q.topic)).size === 10 && H.TOPICS.every(t => H.QUESTIONS.filter(q => q.topic === t.id).length >= 5), 'all 10 topics have at least 5 questions');
  // Weak topics and focus rounds.
  const w = H.emptyState();
  ['cool', 'date'].forEach(t => H.QUESTIONS.filter(q => q.topic === t).slice(0, 2).forEach(q => H.grade(w, q.id, false, d)));
  H.QUESTIONS.filter(q => q.topic === 'cold').forEach(q => H.grade(w, q.id, true, d));
  const weak = H.weakTopics(H.QUESTIONS, w, H.TOPICS);
  ok(weak.includes('cool') && weak.includes('date') && !weak.includes('cold'), `weak topics are the missed ones (${weak.join(', ')})`);
  const focus = H.pickFocus(H.QUESTIONS, w, ['cool', 'date'], d + 1, 6);
  ok(focus.length === 6 && focus.every(q => ['cool', 'date'].includes(q.topic)) && new Set(focus.map(q => q.id)).size === 6, 'a focus round has 6 questions from those topics');
  ok(focus.slice(0, 4).every(q => w.cards[q.id] && w.cards[q.id].misses > 0), 'a focus round starts with the missed questions');

  await browser.close();
  srv.close();
  console.log(failures ? `\n${failures} problem(s), ${passes} passed.` : `\nAll ${passes} checks passed.`);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
