// Sort it: one card at a time, tap Safe or Unsafe (or swipe right / left).
// Each card is marked Correct or Not quite as soon as it lands in a bin.
(function (HC) {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function build({ items, labels, labelledBy, onDone, announce }) {
    let i = 0;
    const results = [];
    const details = [];
    // Button words: Safe / Unsafe unless the question names its own (Keep / Toss).
    const L = Object.assign({ safe: 'Safe', unsafe: 'Unsafe' }, labels || {});
    const word = safe => (safe ? L.safe : L.unsafe).toLowerCase();
    const wrap = document.createElement('div');
    wrap.className = 'sort';
    wrap.setAttribute('role', 'group');
    if (labelledBy) wrap.setAttribute('aria-labelledby', labelledBy);
    wrap.innerHTML = `
      <div class="sort__stage"></div>
      <div class="sort__buttons">
        <button class="tl-btn sort__btn--unsafe" type="button" data-pick="unsafe">${HC.icon.cross}${esc(L.unsafe)}</button>
        <button class="tl-btn sort__btn--safe" type="button" data-pick="safe">${HC.icon.check}${esc(L.safe)}</button>
      </div>
      <p class="sort__swipe">${HC.icon.swipe.replace('<svg', '<svg class="inline-icon"')} Or swipe: right for ${esc(L.safe.toLowerCase())}, left for ${esc(L.unsafe.toLowerCase())}</p>
      <div class="sort__bins">
        <section class="bin bin--unsafe" aria-label="${esc(L.unsafe)} pile"><h3 class="bin__title">${HC.icon.cross}${esc(L.unsafe)}</h3><ul></ul></section>
        <section class="bin bin--safe" aria-label="${esc(L.safe)} pile"><h3 class="bin__title">${HC.icon.check}${esc(L.safe)}</h3><ul></ul></section>
      </div>`;
    const stage = wrap.querySelector('.sort__stage');
    const buttons = wrap.querySelectorAll('[data-pick]');
    let card = null;

    function showCard() {
      const it = items[i];
      stage.innerHTML = `<div class="sort__card" aria-live="off"><span class="sort__count">Card ${i + 1} of ${items.length}</span><span class="sort__text">${esc(it.text)}</span></div>`;
      card = stage.firstElementChild;
      attachSwipe(card);
    }

    function pick(choice) {
      if (i >= items.length || !card) return;
      const it = items[i];
      const saidSafe = choice === 'safe';
      const right = saidSafe === it.safe;
      results.push(right);
      details.push({ text: it.text, safe: it.safe, saidSafe, right, why: it.why });
      const c = card;
      card = null;
      c.classList.add(saidSafe ? 'fly-safe' : 'fly-unsafe');
      const li = document.createElement('li');
      li.className = 'chip ' + (right ? 'is-right' : 'is-wrong');
      li.innerHTML = `${esc(it.text)}<span class="chip__mark">${right ? 'Correct' : `Not quite: ${word(it.safe)}`}</span>`;
      wrap.querySelector(saidSafe ? '.bin--safe ul' : '.bin--unsafe ul').append(li);
      announce && announce(`${it.text}: you said ${word(saidSafe)}. ${right ? 'Correct.' : `Not quite: ${word(it.safe)}.`}`);
      if (right && navigator.vibrate && !HC.reducedMotion()) navigator.vibrate(8);
      i += 1;
      const next = () => {
        if (i < items.length) { showCard(); }
        else {
          stage.innerHTML = '';
          stage.hidden = true;
          wrap.querySelector('.sort__buttons').hidden = true;
          wrap.querySelector('.sort__swipe').hidden = true;
          onDone && onDone(results.every(Boolean), results, details);
        }
      };
      HC.reducedMotion() ? next() : setTimeout(next, 180);
    }

    buttons.forEach(b => b.addEventListener('click', () => pick(b.dataset.pick)));

    function attachSwipe(el) {
      let x0 = null, dx = 0, id = null;
      el.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        x0 = e.clientX; dx = 0; id = e.pointerId;
        el.setPointerCapture(id);
        el.classList.add('is-dragging');
      });
      el.addEventListener('pointermove', e => {
        if (x0 === null) return;
        dx = e.clientX - x0;
        el.style.transform = `translateX(${dx}px) rotate(${dx / 24}deg)`;
        el.classList.toggle('lean-safe', dx > 40);
        el.classList.toggle('lean-unsafe', dx < -40);
      });
      const end = () => {
        if (x0 === null) return;
        x0 = null;
        el.classList.remove('is-dragging', 'lean-safe', 'lean-unsafe');
        el.style.transform = '';
        if (Math.abs(dx) > 80) pick(dx > 0 ? 'safe' : 'unsafe');
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    }

    showCard();
    return { el: wrap, focusEl: buttons[0] };
  }

  HC.sortGame = { build };
})(window.HC = window.HC || {});
