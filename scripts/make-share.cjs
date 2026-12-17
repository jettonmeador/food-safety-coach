#!/usr/bin/env node
// Renders the share preview image (share.png, 1200x630, for Open Graph and
// Twitter cards) and favicon.ico, in the Tideline brand style.
// Run after changing the icon, the name or the brand colors: npm run share
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const url = f => 'file://' + path.join(root, f);
const icon = fs.readFileSync(path.join(root, 'icons', 'icon-source.svg'), 'utf8');
const html = `<!DOCTYPE html><html><head>
<link rel="stylesheet" href="${url('fonts.css')}"><link rel="stylesheet" href="${url('tokens.css')}">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; }
  body { background: var(--tl-bg); color: var(--tl-text); font-family: var(--tl-font-body); position: relative; overflow: hidden; }
  .top { position: absolute; left: 0; right: 0; top: 0; height: 10px; background: var(--tl-accent); }
  .wrap { position: absolute; left: 88px; top: 70px; right: 88px; display: grid; grid-template-columns: 196px 1fr; gap: 48px; align-items: center; }
  .wrap svg { width: 196px; height: 196px; border-radius: 40px; display: block; }
  .label { font-size: 22px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tl-action); margin: 0 0 10px; }
  h1 { font-family: var(--tl-font-heading); font-weight: 600; font-size: 96px; line-height: 1; letter-spacing: -0.015em; margin: 0; }
  p.lead { font-size: 31px; line-height: 1.35; margin: 22px 0 0; max-width: 760px; }
  .strip { position: absolute; left: 88px; right: 88px; bottom: 196px; display: flex; height: 22px; border: 2px solid var(--tl-border-control); border-radius: 4px; overflow: hidden; }
  .strip span { display: block; }
  .c { flex: 41; background: var(--tl-cold); } .d { flex: 94; background: var(--tl-accent); } .h { flex: 45; background: var(--tl-hot); }
  .ticks { position: absolute; left: 88px; right: 88px; bottom: 150px; height: 34px; font-size: 24px; font-weight: 600; }
  .ticks span { position: absolute; top: 0; transform: translateX(-50%); }
  .foot { position: absolute; left: 88px; right: 88px; bottom: 48px; height: 56px; border-top: 2px solid var(--tl-border); padding-top: 22px; display: flex; justify-content: space-between; align-items: center; font-size: 22px; color: var(--tl-text-muted); }
  .foot img { height: 52px; width: auto; display: block; }
</style></head><body>
<div class="top"></div>
<div class="wrap">${icon}<div><p class="label">Food safety coach</p><h1>Hot &amp; Cold</h1>
<p class="lead">3-minute temperature practice for new restaurant hires, from the FDA Food Code 2022. Works offline.</p></div></div>
<div class="strip" aria-hidden="true"><span class="c"></span><span class="d"></span><span class="h"></span></div>
<div class="ticks"><span style="left:${(41 / 180 * 100).toFixed(2)}%">41°F</span><span style="left:${(135 / 180 * 100).toFixed(2)}%">135°F</span></div>
<div class="foot"><img src="${url('assets/logo-lockup.svg')}" alt="Tideline Learning Studio"><span>Cold · Danger zone · Hot</span></div>
</body></html>`;

(async () => {
  const tmp = path.join(root, '.share.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + tmp);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'share.png') });
  console.log('wrote share.png');
  // favicon.ico: 16, 32 and 48px PNGs inside one ICO file.
  const sizes = [16, 32, 48];
  // 16px uses a simpler drawing (no tick marks) so it stays crisp.
  const pngs = [];
  for (const s of sizes) {
    const svg = fs.readFileSync(path.join(root, 'icons', s === 16 ? 'favicon-16.svg' : 'favicon.svg'), 'utf8');
    const p = await browser.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg style="display:block;width:${s}px;height:${s}px" `)}</body></html>`);
    pngs.push(await p.screenshot({ omitBackground: true }));
    await p.close();
  }
  await browser.close();
  fs.unlinkSync(tmp);
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  fs.writeFileSync(path.join(root, 'favicon.ico'), Buffer.concat([head, ...pngs]));
  console.log('wrote favicon.ico');
})();
