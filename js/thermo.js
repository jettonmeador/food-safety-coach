// The big draggable thermometer. An ARIA slider: drag it, tap the scale,
// use the -1 / +1 buttons, or the keyboard (arrows 1°F, Shift+arrows or
// Page Up/Down 10°F, Home/End for the ends of the scale).
(function (HC) {
  'use strict';
  const MIN = 30, MAX = 180;          // °F shown on the scale
  const TOP = 24, BOTTOM = 324;       // y of MAX and MIN in the SVG (2 units per °F)
  const X = 56, W = 28;               // tube position and width
  const BULB_Y = 356, BULB_R = 30;
  const yOf = f => BOTTOM - (f - MIN) * (BOTTOM - TOP) / (MAX - MIN);
  const clamp = v => Math.max(MIN, Math.min(MAX, Math.round(v)));
  const NS = 'http://www.w3.org/2000/svg';

  function zoneOf(f) {
    if (f <= 41) return 'cold holding range';
    if (f >= 135) return 'hot holding range';
    return 'danger zone';
  }

  function build({ labelledBy, describedBy, start = 100, onChange }) {
    let value = clamp(start);
    let locked = false;

    const wrap = document.createElement('div');
    wrap.className = 'thermo-q';

    const thermo = document.createElement('div');
    thermo.className = 'thermo';
    thermo.tabIndex = 0;
    thermo.setAttribute('role', 'slider');
    thermo.setAttribute('aria-valuemin', MIN);
    thermo.setAttribute('aria-valuemax', MAX);
    thermo.setAttribute('aria-orientation', 'vertical');
    if (labelledBy) thermo.setAttribute('aria-labelledby', labelledBy);
    if (describedBy) thermo.setAttribute('aria-describedby', describedBy);

    // Ticks: majors every 10°F with labels, minors every 5°F.
    let ticks = '';
    for (let f = MIN; f <= MAX; f += 5) {
      const y = yOf(f);
      const major = f % 10 === 0;
      ticks += `<line class="thermo__tick${major ? '' : ' thermo__tick--minor'}" x1="${X + W + 6}" x2="${X + W + (major ? 18 : 12)}" y1="${y}" y2="${y}"/>`;
      if (major && f % 20 === 0) ticks += `<text class="thermo__label" x="${X + W + 22}" y="${y + 4}">${f}°</text>`;
    }
    const zoneRect = (from, to, cls) => `<rect class="thermo__zone--${cls}" x="2" width="${X + W + 50}" y="${yOf(to)}" height="${yOf(from) - yOf(to)}" rx="2"/>`;

    thermo.innerHTML = `
      <svg viewBox="0 0 140 392" aria-hidden="true" focusable="false">
        <g class="thermo__zones">
          ${zoneRect(MIN, 41, 'cold')}${zoneRect(41, 135, 'danger')}${zoneRect(135, MAX, 'hot')}
          <text class="thermo__zone-label thermo__zone-label--hot" x="6" y="${yOf(170)}">Hot</text>
          <text class="thermo__zone-label thermo__zone-label--danger" x="6" y="${yOf(92)}" transform="rotate(-90 13 ${yOf(92)})">Danger zone</text>
          <text class="thermo__zone-label thermo__zone-label--cold" x="6" y="${yOf(36)}">Cold</text>
        </g>
        <g class="thermo__answer-g"></g>
        ${ticks}
        <rect class="thermo__tube" x="${X}" y="${TOP - 14}" width="${W}" height="${BULB_Y - TOP}" rx="${W / 2}"/>
        <rect class="thermo__mercury" x="${X + 7}" width="${W - 14}" rx="${(W - 14) / 2}" y="0" height="0"/>
        <circle class="thermo__bulb" cx="${X + W / 2}" cy="${BULB_Y}" r="${BULB_R}"/>
        <path class="thermo__shine" d="M${X + W / 2 - 14} ${BULB_Y - 8}a16 16 0 0 1 8-12"/>
        <g class="thermo__knob-g">
          <rect class="thermo__knob" x="${X - 12}" y="-11" width="${W + 24}" height="22" rx="11"/>
          <line class="thermo__grip" x1="${X + 4}" x2="${X + W - 4}" y1="-3" y2="-3"/>
          <line class="thermo__grip" x1="${X + 4}" x2="${X + W - 4}" y1="3" y2="3"/>
        </g>
      </svg>`;

    const side = document.createElement('div');
    side.className = 'readout';
    side.innerHTML = `
      <span class="readout__f" aria-hidden="true"></span>
      <span class="readout__c" aria-hidden="true"></span>
      <div class="stepper">
        <button class="tl-btn tl-btn--secondary" type="button" data-step="-10" aria-label="Down 10 degrees">${HC.icon.minus}<span aria-hidden="true">10°</span></button>
        <button class="tl-btn tl-btn--secondary" type="button" data-step="10" aria-label="Up 10 degrees">${HC.icon.plus}<span aria-hidden="true">10°</span></button>
        <button class="tl-btn tl-btn--secondary" type="button" data-step="-1" aria-label="Down 1 degree">${HC.icon.minus}<span aria-hidden="true">1°</span></button>
        <button class="tl-btn tl-btn--secondary" type="button" data-step="1" aria-label="Up 1 degree">${HC.icon.plus}<span aria-hidden="true">1°</span></button>
      </div>`;
    wrap.append(thermo, side);

    const svgEl = thermo.querySelector('svg');
    const mercury = thermo.querySelector('.thermo__mercury');
    const knob = thermo.querySelector('.thermo__knob-g');
    const fEl = side.querySelector('.readout__f');
    const cEl = side.querySelector('.readout__c');

    function render() {
      const y = yOf(value);
      mercury.setAttribute('y', y);
      mercury.setAttribute('height', BULB_Y - y);
      knob.setAttribute('transform', `translate(0 ${y})`);
      // Color the liquid by zone as it moves: cold, danger zone, hot.
      const zone = value <= 41 ? 'cold' : value >= 135 ? 'hot' : 'danger';
      thermo.classList.toggle('zone-cold', zone === 'cold');
      thermo.classList.toggle('zone-danger', zone === 'danger');
      thermo.classList.toggle('zone-hot', zone === 'hot');
      fEl.textContent = `${value}°F`;
      cEl.textContent = `${HC.toC(value)}°C`;
      thermo.setAttribute('aria-valuenow', value);
      thermo.setAttribute('aria-valuetext', `${value} degrees Fahrenheit, ${HC.toC(value)} Celsius`);
    }
    function set(v) {
      if (locked) return;
      const nv = clamp(v);
      if (nv === value) return;
      // A light tick every 10°F on phones that support it.
      if (Math.floor(nv / 10) !== Math.floor(value / 10) && dragging && navigator.vibrate && !HC.reducedMotion()) navigator.vibrate(4);
      value = nv;
      render();
      onChange && onChange(value);
    }

    // Pointer drag anywhere on the thermometer.
    let dragging = false;
    const fromEvent = e => {
      const pt = svgEl.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svgEl.getScreenCTM().inverse());
      return MIN + (BOTTOM - p.y) * (MAX - MIN) / (BOTTOM - TOP);
    };
    thermo.addEventListener('pointerdown', e => {
      if (locked) return;
      dragging = true;
      thermo.classList.add('is-dragging');
      thermo.setPointerCapture(e.pointerId);
      thermo.focus({ preventScroll: true });
      set(fromEvent(e));
      e.preventDefault();
    });
    thermo.addEventListener('pointermove', e => { if (dragging) set(fromEvent(e)); });
    const end = () => { dragging = false; thermo.classList.remove('is-dragging'); };
    thermo.addEventListener('pointerup', end);
    thermo.addEventListener('pointercancel', end);

    thermo.addEventListener('keydown', e => {
      if (locked) return;
      const big = e.shiftKey ? 10 : 1;
      const map = { ArrowUp: big, ArrowRight: big, ArrowDown: -big, ArrowLeft: -big, PageUp: 10, PageDown: -10 };
      if (e.key in map) set(value + map[e.key]);
      else if (e.key === 'Home') set(MIN);
      else if (e.key === 'End') set(MAX);
      else return;
      e.preventDefault();
    });

    // -10 / +10 and -1 / +1 buttons, with press-and-hold repeat.
    side.querySelectorAll('[data-step]').forEach(btn => {
      let timer = null, delay = null;
      const step = Number(btn.dataset.step);
      const stop = () => { clearTimeout(delay); clearInterval(timer); timer = delay = null; };
      btn.addEventListener('click', e => { if (e.detail === 0) set(value + step); }); // keyboard activation
      btn.addEventListener('pointerdown', e => {
        if (locked) return;
        e.preventDefault();
        set(value + step);
        delay = setTimeout(() => { timer = setInterval(() => set(value + step), 70); }, 380);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, stop));
    });

    render();

    return {
      el: wrap,
      focusEl: thermo,
      get value() { return value; },
      lock() {
        locked = true;
        thermo.classList.add('is-locked');
        thermo.setAttribute('aria-readonly', 'true');
        side.querySelectorAll('[data-step]').forEach(b => { b.disabled = true; });
      },
      // Show the zones and the right answer (a line, or a band for a range).
      reveal(q, correct) {
        const g = thermo.querySelector('.thermo__answer-g');
        let html = '';
        if (q.range) {
          const [a, b] = q.range;
          html = `<rect class="thermo__answer-band" x="${X - 16}" width="${W + 32}" y="${yOf(b)}" height="${yOf(a) - yOf(b)}"/>`;
        } else {
          const y = yOf(q.answer);
          html = `<line class="thermo__answer" x1="${X - 18}" x2="${X + W + 20}" y1="${y}" y2="${y}"/>`;
        }
        g.innerHTML = html;
        thermo.classList.add('is-revealed');
        if (correct) thermo.classList.add('is-correct');
        const zoneTag = document.createElement('span');
        zoneTag.className = 'tl-tag readout__zone ' + (value <= 41 ? 'tone-cold' : value >= 135 ? 'tone-hot' : 'tone-zone');
        zoneTag.textContent = value <= 41 ? 'Cold range' : value >= 135 ? 'Hot range' : 'Danger zone';
        side.querySelector('.stepper').replaceWith(zoneTag);
      },
    };
  }

  HC.thermometer = { build, MIN, MAX, zoneOf };
})(window.HC = window.HC || {});
