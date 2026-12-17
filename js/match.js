// Match it: pair each item on the left with a temperature on the right.
// Tap (or press Enter on) an item, then tap a temperature. Temperatures can be
// used more than once. All buttons, so it works with a keyboard and a screen
// reader; each pairing is announced.
(function (HC) {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function build({ q, labelledBy, onChange, announce }) {
    const picks = q.pairs.map(() => null);
    let active = 0;
    let locked = false;
    const wrap = document.createElement('div');
    wrap.className = 'match';
    wrap.setAttribute('role', 'group');
    if (labelledBy) wrap.setAttribute('aria-labelledby', labelledBy);
    wrap.innerHTML = `
      <p class="match__how" id="match-how">Tap a food, then tap its temperature. A temperature can match more than one food.</p>
      <div class="match__cols">
        <ol class="match__left" aria-label="Foods">
          ${q.pairs.map((p, i) => `<li><button class="match__item" type="button" data-i="${i}" aria-describedby="match-how"><span class="match__text">${esc(p.left)}</span><span class="match__slot" aria-hidden="true">?</span></button></li>`).join('')}
        </ol>
        <ul class="match__right" aria-label="Temperatures">
          ${q.choices.map(c => `<li><button class="match__temp" type="button" data-v="${c}"><span class="match__f">${c}°F</span><span class="match__c">${HC.toC(c)}°C</span></button></li>`).join('')}
        </ul>
      </div>`;
    const items = [...wrap.querySelectorAll('.match__item')];
    const temps = [...wrap.querySelectorAll('.match__temp')];

    function label(i) {
      const v = picks[i];
      return `${q.pairs[i].left}: ${v === null ? 'no temperature yet' : `matched to ${v} degrees Fahrenheit`}${i === active && !locked ? '. Selected, now choose a temperature' : ''}`;
    }
    function render() {
      items.forEach((b, i) => {
        b.classList.toggle('is-active', i === active && !locked);
        b.classList.toggle('is-set', picks[i] !== null);
        b.setAttribute('aria-pressed', String(i === active && !locked));
        b.setAttribute('aria-label', label(i));
        b.querySelector('.match__slot').textContent = picks[i] === null ? '?' : `${picks[i]}°F`;
      });
      temps.forEach(t => t.setAttribute('aria-label', `${t.dataset.v}°F${active !== null && !locked ? ` for ${q.pairs[active].left}` : ''}`));
    }
    items.forEach((b, i) => b.addEventListener('click', () => {
      if (locked) return;
      active = i;
      render();
      announce && announce(`${q.pairs[i].left} selected. Now choose a temperature.`);
    }));
    temps.forEach(t => t.addEventListener('click', () => {
      if (locked) return;
      if (active === null) active = picks.findIndex(p => p === null);
      if (active < 0) active = 0;
      const i = active;
      picks[i] = Number(t.dataset.v);
      const slot = items[i].querySelector('.match__slot');
      slot.classList.remove('pop'); void slot.offsetWidth; slot.classList.add('pop');
      // Move on to the next food without a temperature.
      const next = picks.findIndex((p, k) => p === null && k > i);
      const anyEmpty = picks.findIndex(p => p === null);
      active = next >= 0 ? next : anyEmpty >= 0 ? anyEmpty : i;
      render();
      const done = picks.every(p => p !== null);
      announce && announce(`${q.pairs[i].left}: ${picks[i]}°F.${done ? ' All matched. Check your answers when you’re ready.' : ` Next: ${q.pairs[active].left}.`}`);
      onChange && onChange(done);
    }));
    render();

    return {
      el: wrap,
      focusEl: items[0],
      get picks() { return picks.slice(); },
      complete: () => picks.every(p => p !== null),
      lock(results) {
        locked = true;
        render();
        items.forEach((b, i) => {
          b.disabled = true;
          const ok = results[i];
          b.classList.add(ok ? 'is-right' : 'is-wrong');
          const mark = document.createElement('span');
          mark.className = 'match__mark';
          mark.textContent = ok ? 'Correct' : `Not quite: ${q.pairs[i].right}°F`;
          b.querySelector('.match__text').append(mark);
          b.setAttribute('aria-label', `${q.pairs[i].left}: you chose ${picks[i]}°F. ${ok ? 'Correct' : `Not quite, it’s ${q.pairs[i].right}°F`}.`);
        });
        temps.forEach(t => { t.disabled = true; });
      },
    };
  }

  HC.matchGame = { build };
})(window.HC = window.HC || {});
