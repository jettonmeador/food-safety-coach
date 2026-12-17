#!/usr/bin/env node
// Renders the iOS launch screens (apple-touch-startup-image) and writes their
// <link> tags into index.html between the splash markers.
// Run after changing the icon or the brand colors: node scripts/make-splash.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'icons', 'splash');
// CSS width, CSS height, pixel ratio: every portrait iPhone and iPad screen size.
const DEVICES = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3],
  [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [440, 956, 3],
  [768, 1024, 2], [744, 1133, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2], [834, 1194, 2], [1024, 1366, 2],
];
const url = f => 'file://' + path.join(root, f);
const icon = fs.readFileSync(path.join(root, 'icons', 'icon-source.svg'), 'utf8');
const html = `<!DOCTYPE html><html><head>
<link rel="stylesheet" href="${url('fonts.css')}"><link rel="stylesheet" href="${url('tokens.css')}">
<style>
  html, body { margin: 0; height: 100%; }
  body { background: var(--tl-bg); color: var(--tl-text); display: grid; place-content: center; text-align: center; font-family: var(--tl-font-body); }
  svg { display: block; width: 120px; height: 120px; margin: 0 auto 28px; border-radius: 26px; }
  h1 { font-family: var(--tl-font-heading); font-weight: 600; font-size: 34px; letter-spacing: -0.01em; margin: 0; }
  p { margin: 8px 0 0; font-size: 13px; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; color: var(--tl-text-muted); }
  .rule { width: 40px; height: 3px; background: var(--tl-accent); margin: 18px auto 0; }
</style></head><body>${icon}<h1>Hot &amp; Cold</h1><div class="rule"></div><p>Food safety coach</p></body></html>`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const tmp = path.join(out, '.splash.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const links = [];
  for (const [w, h, dpr] of DEVICES) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await page.goto('file://' + tmp);
    await page.evaluate(() => document.fonts.ready);
    const name = `splash-${w * dpr}x${h * dpr}.png`;
    await page.screenshot({ path: path.join(out, name) });
    await page.close();
    links.push(`<link rel="apple-touch-startup-image" href="icons/splash/${name}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)">`);
    console.log('wrote', name);
  }
  await browser.close();
  fs.unlinkSync(tmp);
  const index = path.join(root, 'index.html');
  let src = fs.readFileSync(index, 'utf8');
  const block = `<!-- splash:start (made by scripts/make-splash.cjs) -->\n${links.join('\n')}\n<!-- splash:end -->`;
  if (/<!-- splash:start[\s\S]*?splash:end -->/.test(src)) src = src.replace(/<!-- splash:start[\s\S]*?splash:end -->/, block);
  else src = src.replace('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">', m => `${m}\n${block}`);
  fs.writeFileSync(index, src);
  console.log('updated index.html');
})();
