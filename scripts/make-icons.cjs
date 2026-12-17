#!/usr/bin/env node
// Renders the app icons from icons/*-source.svg with Playwright's Chromium.
// Run after changing the source art: node scripts/make-icons.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const dir = path.resolve(__dirname, '..', 'icons');
const jobs = [
  ...[32, 48, 72, 96, 128, 144, 152, 192, 256, 384, 512].map(s => ({ src: 'icon-source.svg', out: `icon-${s}.png`, size: s })),
  { src: 'maskable-source.svg', out: 'apple-touch-icon.png', size: 180 },
  { src: 'maskable-source.svg', out: 'maskable-192.png', size: 192 },
  { src: 'maskable-source.svg', out: 'maskable-512.png', size: 512 },
];
(async () => {
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.size, height: j.size } });
    const svg = fs.readFileSync(path.join(dir, j.src), 'utf8');
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg style="display:block;width:${j.size}px;height:${j.size}px" `)}</body></html>`);
    await page.screenshot({ path: path.join(dir, j.out), omitBackground: true });
    await page.close();
    console.log('wrote', j.out);
  }
  await browser.close();
})();
