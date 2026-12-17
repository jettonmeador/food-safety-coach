// Live contrast ratings for the brand additions page.
(function () {
  'use strict';
  const root = getComputedStyle(document.documentElement);
  const hex = v => root.getPropertyValue(v).trim();
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const pairs = {
    '--tl-color-cold': [['on surface', '--tl-color-surface'], ['on paper', '--tl-color-paper'], ['on cold tint', '--tl-color-cold-tint'], ['white text on it', '--tl-color-surface']],
    '--tl-color-hot': [['on surface', '--tl-color-surface'], ['on paper', '--tl-color-paper'], ['on hot tint', '--tl-color-hot-tint'], ['white text on it', '--tl-color-surface']],
    '--tl-color-cold-tint': [['ink text on it', '--tl-color-ink'], ['muted text on it', '--tl-color-ink-muted']],
    '--tl-color-hot-tint': [['ink text on it', '--tl-color-ink'], ['muted text on it', '--tl-color-ink-muted']],
  };
  document.querySelectorAll('.swatch').forEach(li => {
    const t = li.dataset.token;
    li.querySelector('.swatch__chip').style.background = `var(${t})`;
    li.querySelector('.swatch__ratings').textContent = (pairs[t] || []).map(([label, other]) => {
      const r = ratio(hex(t), hex(other));
      return `${r.toFixed(2)}:1 ${label} (${r >= 4.5 ? 'AA text' : r >= 3 ? 'AA large text and shapes' : 'fails'})`;
    }).join(' · ') + ` · ${hex(t)}`;
  });
})();
