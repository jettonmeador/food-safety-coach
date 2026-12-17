// Hot & Cold: Food Safety Coach · app
// Plain JavaScript, no build step, no network calls. Progress lives in
// localStorage on this device only.
(function (HC) {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOPIC = Object.fromEntries(HC.TOPICS.map(t => [t.id, t]));
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  HC.reducedMotion = () => motionQuery.matches;

  let state = HC.load();
  let round = null;      // { qs, idx, results, answered, extra }
  HC.APP_VERSION = '3.0';
  let lastResult = null; // results screen data
  let deferredInstall = null;
  let firstRender = true;

  const persist = () => HC.save(state);
  const today = () => HC.dayNumber();
  const announcer = $('#announcer');
  function announce(msg) {
    announcer.textContent = '';
    setTimeout(() => { announcer.textContent = msg; }, 60);
  }
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.append(t);
    setTimeout(() => t.remove(), 3200);
  }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const fmtF = f => `${f}°F (${HC.toC(f)}°C)`;
  const toneClass = t => `tone-${TOPIC[t] ? TOPIC[t].tone : t}`;
  const topicTag = id => `<span class="tl-tag tag-tone ${toneClass(id)}">${HC.icon[HC.topicIcon[id]]}${esc(TOPIC[id].name)}</span>`;

  // ---------------------------------------------------------------- header
  function renderHeader() {
    const s = HC.liveStreak(state, today());
    const el = $('#header-streak');
    el.innerHTML = `${HC.icon.flame}<span>${s}</span><span class="sr-only"> day streak. See progress</span>`;
    el.setAttribute('aria-label', `${plural(s, 'day', 'days')} streak. See progress`);
    el.classList.toggle('is-zero', s === 0);
  }

  // ---------------------------------------------------------------- router
  const VIEWS = ['today', 'progress', 'card', 'about'];
  function route() {
    const name = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    document.querySelectorAll('[data-view]').forEach(v => { v.hidden = v.dataset.view !== name; });
    document.querySelectorAll('[data-tab]').forEach(a => {
      if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#main').classList.toggle('is-wide', name === 'card');
    const titles = { today: 'Today', progress: 'Progress', card: 'Quick card', about: 'About' };
    document.title = `${titles[name]} · Hot & Cold: Food Safety Coach`;
    ({ today: renderToday, progress: renderProgress, card: renderCard, about: renderAbout })[name]();
    renderHeader();
    if (!firstRender) {
      window.scrollTo(0, 0);
      const h = $(`[data-view="${name}"] [data-focus]`);
      h && h.focus({ preventScroll: true });
    }
    firstRender = false;
  }
  window.addEventListener('hashchange', route);

  // ---------------------------------------------------------------- today
  function weekStrip() {
    const days = new Set(state.days || []);
    const t = today();
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let html = '<ol class="week" aria-label="Your last 7 days">';
    for (let d = t - 6; d <= t; d++) {
      const date = new Date(d * 86400000);
      const name = names[date.getUTCDay()];
      const done = days.has(d);
      html += `<li class="${done ? 'is-done' : ''} ${d === t ? 'is-today' : ''}"><span class="week__dot">${done ? HC.icon.check : ''}</span><span aria-hidden="true">${name.slice(0, 1)}</span><span class="sr-only">${d === t ? 'Today' : name}: ${done ? 'practiced' : 'no practice'}</span></li>`;
    }
    return html + '</ol>';
  }

  function ruleOfDay() {
    const rows = HC.REFERENCE.flatMap(s => s.rows.map(r => ({ s, r })));
    const { s, r } = rows[today() % rows.length];
    const icon = s.tone === 'cold' ? 'snow' : s.tone === 'hot' ? 'flame' : 'zone';
    return `<article class="tl-card app-card rule-card" aria-labelledby="rule-title">
      <span class="rule-card__icon tone-${s.tone}">${HC.icon[icon]}</span>
      <div>
        <h2 class="tl-label" id="rule-title">Rule to remember</h2>
        <p class="tl-small">${esc(s.title)} · ${esc(r[0])}</p>
        <p class="rule-card__big">${esc(r[1])}</p>
        <p class="tl-fine">FDA Food Code 2022, ${esc(r[2])}</p>
      </div>
    </article>`;
  }

  function installTip() {
    if (state.installTipDismissed) return '';
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const phone = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
    if (standalone || !phone) return '';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let body;
    if (deferredInstall) {
      body = `<p>Add Hot &amp; Cold to your home screen. It opens like an app and works with no signal in the walk-in.</p>
        <button class="tl-btn tl-btn--primary" type="button" data-install>${HC.icon.download}Install the app</button>`;
    } else if (ios) {
      body = `<p>Add it to your home screen so it opens like an app and works offline:</p>
        <ol class="tl-small"><li>Tap ${HC.icon.share.replace('<svg', '<svg class="inline-icon"')} <strong>Share</strong> in Safari.</li><li>Choose ${HC.icon.plusSquare.replace('<svg', '<svg class="inline-icon"')} <strong>Add to Home Screen</strong>.</li></ol>`;
    } else {
      body = `<p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. It works offline after that.</p>`;
    }
    return `<aside class="tl-card app-card install-tip" aria-labelledby="install-title">
      <p class="install-tip__title" id="install-title">Tip: keep it on your phone</p>
      <button class="icon-btn install-tip__close" type="button" data-dismiss-install aria-label="Dismiss install tip">${HC.icon.close}</button>
      ${body}
    </aside>`;
  }

  const localNote = `<aside class="tl-callout tl-callout--note" aria-label="Local rules note">
      <span class="tl-callout__title">Good to know</span>
      <p>These rules come from the FDA Food Code 2022. Your state or local health code can differ. When they do, follow your local code and your manager.</p>
    </aside>`;

  // Weak-topic review: offer a focus round on the 1 or 2 trickiest topics.
  function focusCard() {
    if (!state.rounds) return '';
    const weak = HC.weakTopics(HC.QUESTIONS, state, HC.TOPICS).slice(0, 2);
    if (!weak.length) return '';
    const names = weak.map(id => TOPIC[id].name);
    return `<section class="tl-card app-card focus-card" aria-labelledby="focus-title">
      <h2 class="tl-label" id="focus-title">Focus round</h2>
      <p class="focus-card__lead">Your trickiest ${weak.length === 1 ? 'topic' : 'topics'} right now: <strong>${esc(names.join(' and '))}</strong>.</p>
      <p class="tl-small">6 questions from ${weak.length === 1 ? 'that topic' : 'those topics'}, missed ones first.</p>
      <button class="tl-btn tl-btn--secondary btn-block" type="button" data-focus-start="${weak.join(',')}">Practice ${weak.length === 1 ? 'it' : 'them'}</button>
    </section>`;
  }

  function renderToday() {
    const view = $('[data-view="today"]');
    if (round) return renderQuestion();
    if (lastResult) return renderResults();
    const t = today();
    const doneToday = state.lastRoundDay === t;
    const dueCount = HC.QUESTIONS.filter(q => state.cards[q.id] && state.cards[q.id].due <= t).length;
    const newCount = HC.QUESTIONS.filter(q => !state.cards[q.id]).length;
    const first = !state.rounds;
    const streak = HC.liveStreak(state, t);
    view.innerHTML = `
      <span class="tl-label">${first ? 'Welcome' : 'Before your shift'}</span>
      <h1 class="view__title" id="today-title" tabindex="-1" data-focus>${first ? 'Practice the temperatures that keep guests safe' : doneToday ? 'Today’s round is done' : 'Your 3-minute warm-up'}</h1>
      <div class="stack">
        <section class="tl-card app-card today-hero" aria-labelledby="hero-title">
          <h2 class="today-hero__title" id="hero-title">${doneToday ? 'Nice work. Your streak is safe for today.' : '6 questions, about 3 minutes'}</h2>
          <p class="today-hero__meta">
            <span>${HC.icon.flame}${plural(streak, 'day', 'days')} streak</span>
            ${dueCount ? `<span>${HC.icon.reheat}${dueCount} due for review</span>` : ''}
            ${newCount ? `<span>${HC.icon.list}${newCount} new to try</span>` : ''}
          </p>
          ${weekStrip()}
          ${doneToday
            ? `<button class="tl-btn tl-btn--secondary btn-block" type="button" data-start="extra">Practice 6 more</button>`
            : `<button class="tl-btn tl-btn--primary btn-block" type="button" data-start="daily">${first ? 'Start your first round' : 'Start today’s round'}${HC.icon.arrowRight}</button>`}
        </section>
        ${focusCard()}
        ${installTip()}
        ${ruleOfDay()}
        ${localNote}
      </div>`;
  }

  // ---------------------------------------------------------------- glossary terms
  // The first time a learner meets a term (like "TCS food"), its meaning opens
  // right there. After that the term stays a button they can tap to see it again.
  let screenTerms = new Set();
  const TERM = Object.fromEntries(HC.GLOSSARY.map(g => [g.id, g]));
  function termify(text) {
    let html = esc(text);
    for (const g of HC.GLOSSARY) {
      if (!g.inline || screenTerms.has(g.id)) continue;
      const m = html.match(g.inline);
      if (!m) continue;
      screenTerms.add(g.id);
      const first = !state.termsSeen[g.id];
      html = html.slice(0, m.index) + `<button class="term" type="button" data-term="${g.id}" aria-expanded="${first}" aria-controls="def-${g.id}">${m[0]}</button>` + html.slice(m.index + m[0].length);
    }
    return html;
  }
  // Definition boxes for the terms used in a block of text, placed after it.
  function termDefs(ids) {
    return ids.map(id => {
      const g = TERM[id];
      const open = !state.termsSeen[id];
      if (open) state.termsSeen[id] = true;
      return `<div class="term-def" id="def-${id}"${open ? '' : ' hidden'}><span class="term-def__label">${open ? 'New term' : 'Term'}</span><p><strong>${esc(g.term)}:</strong> ${esc(g.def)}</p></div>`;
    }).join('');
  }
  // A new term that shows up only in the answers (not the question) still gets
  // its definition box under the question, so nobody meets it unexplained.
  function answerTermDefs(texts) {
    const ids = HC.GLOSSARY.filter(g => g.inline && !screenTerms.has(g.id) && !state.termsSeen[g.id] && texts.some(t => g.inline.test(t))).map(g => g.id);
    ids.forEach(id => screenTerms.add(id));
    return termDefs(ids);
  }
  function withTerms(fn) {
    const before = new Set(screenTerms);
    const html = fn();
    const added = [...screenTerms].filter(id => !before.has(id));
    return { html, defs: termDefs(added) };
  }

  // ---------------------------------------------------------------- round
  function startRound(kind, focusTopics) {
    const qs = kind === 'focus' ? HC.pickFocus(HC.QUESTIONS, state, focusTopics, today()) : HC.pickRound(HC.QUESTIONS, state, today());
    round = { qs, idx: 0, results: [], answered: false, kind, focusTopics: focusTopics || null };
    lastResult = null;
    if (location.hash !== '#today' && location.hash !== '') location.hash = '#today';
    renderQuestion(true);
  }

  function progressBar() {
    const segs = round.qs.map((q, i) => {
      const r = round.results[i];
      const cls = r === true ? 'is-done' : r === false ? 'is-miss' : i === round.idx ? 'is-current' : '';
      return `<span class="round__seg ${cls}"></span>`;
    }).join('');
    return `<div class="round__top">
      <button class="icon-btn" type="button" data-quit aria-label="End this round">${HC.icon.close}</button>
      <div class="round__bar" role="progressbar" aria-label="Round progress" aria-valuemin="0" aria-valuemax="${round.qs.length}" aria-valuenow="${round.results.length}" aria-valuetext="${round.results.length} of ${round.qs.length} answered">${segs}</div>
      <span class="round__count" aria-hidden="true">${Math.min(round.idx + 1, round.qs.length)} of ${round.qs.length}</span>
    </div>`;
  }

  let widget = null; // current thermometer, sort or match widget
  let choiceValue = null;
  const TYPE_NAME = { choice: 'Pick one', thermo: 'Thermometer', sort: 'Sort it', match: 'Match it' };

  function renderQuestion(focus) {
    const view = $('[data-view="today"]');
    const q = round.qs[round.idx];
    const topic = TOPIC[q.topic];
    widget = null;
    choiceValue = null;
    screenTerms = new Set();
    const head = withTerms(() => `
        <h2 class="qcard__prompt" id="q-prompt" tabindex="-1" data-focus>${termify(q.prompt)}</h2>
        ${q.context ? `<p class="qcard__context" id="q-context">${termify(q.context)}</p>` : ''}`);
    view.innerHTML = `
      ${progressBar()}
      <h1 class="sr-only" id="today-title">Question ${round.idx + 1} of ${round.qs.length}</h1>
      <article class="tl-card qcard tone-border-${topic.tone}" data-qid="${q.id}" aria-labelledby="q-prompt">
        <div class="qcard__tags">${topicTag(q.topic)}<span class="tl-tag">${TYPE_NAME[q.type]}</span>${round.kind === 'focus' ? '<span class="tl-tag tl-tag--gold">Focus round</span>' : ''}</div>
        ${head.html}
        ${head.defs}
        ${answerTermDefs(q.options || (q.items || []).map(it => it.text).concat((q.pairs || []).map(p => p.left)))}
        <div class="qcard__body"></div>
      </article>
      <div class="feedback-slot"></div>
      <div class="action-bar"></div>`;
    persist();
    const body = $('.qcard__body', view);
    const bar = $('.action-bar', view);

    if (q.type === 'choice') {
      const name = `q-${q.id}`;
      body.innerHTML = `<form class="tl-quiz"><fieldset class="tl-quiz__fieldset"><legend class="sr-only">${esc(q.prompt)}</legend>
        ${q.options.map((o, i) => `<label class="tl-option"><input class="tl-option__input" type="radio" name="${name}" value="${i}"><span class="tl-option__letter" aria-hidden="true">${LETTERS[i]}</span><span class="tl-option__text">${esc(o)}</span><span class="tl-option__status"></span></label>`).join('')}
      </fieldset></form>`;
      bar.innerHTML = `<button class="tl-btn tl-btn--primary" type="button" data-check disabled>Check answer</button>`;
      body.querySelectorAll('input').forEach(inp => inp.addEventListener('change', () => {
        choiceValue = Number(inp.value);
        $('[data-check]', view).disabled = false;
      }));
    } else if (q.type === 'thermo') {
      const start = q.range ? (q.range[0] > 60 ? 160 : 100) : (q.answer >= 100 ? 90 : 110);
      widget = HC.thermometer.build({ labelledBy: 'q-prompt', describedBy: q.context ? 'q-context thermo-help' : 'thermo-help', start });
      const help = document.createElement('p');
      help.className = 'thermo-help';
      help.id = 'thermo-help';
      // No hint about the answer here: the acceptable range shows only in the feedback.
      help.textContent = 'Drag the thermometer or tap the buttons. Arrow keys work too (Shift for 10°).';
      body.append(help, widget.el);
      bar.innerHTML = `<button class="tl-btn tl-btn--primary" type="button" data-check>Check temperature</button>`;
    } else if (q.type === 'sort') {
      widget = HC.sortGame.build({
        items: q.items, labels: q.labels, labelledBy: 'q-prompt', announce,
        onDone: (allRight, results, details) => answer(allRight, { results, details }),
      });
      body.append(widget.el);
      bar.hidden = true;
    } else if (q.type === 'match') {
      widget = HC.matchGame.build({
        q, labelledBy: 'q-prompt', announce,
        onChange: done => { $('[data-check]', view).disabled = !done; },
      });
      body.append(widget.el);
      bar.innerHTML = `<button class="tl-btn tl-btn--primary" type="button" data-check disabled>Check matches</button>`;
    }
    if (focus) $('#q-prompt').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function check() {
    const q = round.qs[round.idx];
    if (round.answered) return;
    if (q.type === 'choice') {
      if (choiceValue === null) return;
      answer(choiceValue === q.answer, { picked: choiceValue });
    } else if (q.type === 'thermo') {
      const v = widget.value;
      const ok = q.range ? v >= q.range[0] && v <= q.range[1] : v === q.answer;
      answer(ok, { value: v });
    } else if (q.type === 'match') {
      if (!widget.complete()) return;
      const picks = widget.picks;
      const results = q.pairs.map((p, i) => picks[i] === p.right);
      answer(results.every(Boolean), { picks, results });
    }
  }

  // A compact strip with the three zones, where the learner landed and the
  // answer, so the zones stay in view next to the feedback.
  const STRIP_MAX = 180;
  const pct = f => `${Math.max(0, Math.min(100, (f / STRIP_MAX) * 100)).toFixed(2)}%`;
  function zoneStrip(q, value) {
    const ans = q.range ? `${q.range[0]}°F to ${q.range[1]}°F` : `${q.answer}°F`;
    return `<figure class="zstrip" aria-label="Where your answer sits: ${value}°F. Answer: ${ans}. Cold is 41°F and below, the danger zone is 41°F to 135°F, hot is 135°F and above.">
      <div class="zstrip__you" aria-hidden="true"><span class="zstrip__pin" data-left="${value}">You: ${value}°F</span></div>
      <div class="zstrip__bar" aria-hidden="true">
        <span class="zstrip__seg zstrip__seg--cold" data-w="41"></span>
        <span class="zstrip__seg zstrip__seg--danger" data-w="94"></span>
        <span class="zstrip__seg zstrip__seg--hot" data-w="45"></span>
        ${q.range ? `<span class="zstrip__band" data-left="${q.range[0]}" data-right="${q.range[1]}"></span>` : `<span class="zstrip__line" data-left="${q.answer}"></span>`}
        <span class="zstrip__dot" data-left="${value}"></span>
      </div>
      <div class="zstrip__ticks" aria-hidden="true"><span data-left="41">41°F</span><span data-left="135">135°F</span></div>
      <div class="zstrip__names" aria-hidden="true"><span class="zstrip__name--cold" data-w="41">Cold</span><span class="zstrip__name--danger" data-w="94">Danger zone</span><span class="zstrip__name--hot" data-w="45">Hot</span></div>
      <figcaption class="zstrip__key"><span class="zstrip__key-ans"></span>Answer: ${ans}</figcaption>
    </figure>`;
  }
  function layoutStrip(root) {
    root.querySelectorAll('.zstrip [data-w]').forEach(el => { el.style.width = pct(Number(el.dataset.w)); });
    root.querySelectorAll('.zstrip [data-left]').forEach(el => { el.style.left = pct(Number(el.dataset.left)); });
    // Keep the "You" label inside the strip near either end.
    root.querySelectorAll('.zstrip__pin').forEach(el => {
      const v = Number(el.dataset.left);
      el.style.transform = `translateX(${v < 40 ? -15 : v > 150 ? -85 : -50}%)`;
    });
    root.querySelectorAll('.zstrip [data-right]').forEach(el => { el.style.width = `calc(${pct(Number(el.dataset.right))} - ${pct(Number(el.dataset.left))})`; });
  }

  function answer(correct, detail) {
    const q = round.qs[round.idx];
    const view = $('[data-view="today"]');
    round.answered = true;
    round.results.push(correct);
    const card = HC.grade(state, q.id, correct, today());

    // Mark the question itself, and build the per-item lines for the feedback.
    let answerLine = '';
    let extra = '';
    if (q.type === 'choice') {
      const form = $('.tl-quiz', view);
      form.setAttribute('data-answered', '');
      form.querySelectorAll('.tl-option').forEach((opt, i) => {
        const inp = opt.querySelector('input');
        inp.disabled = true;
        const status = opt.querySelector('.tl-option__status');
        if (i === q.answer) { opt.classList.add('is-correct'); status.textContent = 'Correct'; }
        else if (i === detail.picked) { opt.classList.add('is-incorrect'); status.textContent = 'Not quite'; }
      });
      answerLine = correct ? '' : `The answer: ${esc(q.options[q.answer])}.`;
    } else if (q.type === 'thermo') {
      widget.lock();
      widget.reveal(q, correct);
      if (q.range) answerLine = `${correct ? `${fmtF(detail.value)} works.` : `You chose ${fmtF(detail.value)}.`} Any temperature from ${q.range[0]}°F to ${q.range[1]}°F counts.`;
      else if (correct) answerLine = `${fmtF(q.answer)} exactly.`;
      // Hotter than a minimum (or colder than a maximum) is safe, just not the line itself: say so.
      else if ((q.side === 'min' && detail.value > q.answer) || (q.side === 'max' && detail.value < q.answer)) answerLine = `You chose ${fmtF(detail.value)}. That’s safe, but the ${q.side === 'min' ? 'minimum' : 'limit'} is ${fmtF(q.answer)}: the number to know.`;
      else answerLine = `You chose ${fmtF(detail.value)}. The ${q.side === 'min' ? 'minimum' : q.side === 'max' ? 'limit' : 'answer'} is ${fmtF(q.answer)}.`;
      extra = zoneStrip(q, detail.value);
    } else if (q.type === 'sort') {
      // The reasons list below says it all; hide the piles so the phone scroll stays short.
      const bins = $('.sort__bins', view); if (bins) bins.hidden = true;
      const n = detail.results.filter(Boolean).length;
      answerLine = `You sorted ${n} of ${q.items.length} correctly.`;
      extra = `<ul class="reasons" aria-label="Each card explained">${detail.details.map(d => `
        <li class="${d.right ? 'is-right' : 'is-wrong'}"><span class="reasons__mark">${d.right ? 'Correct' : 'Not quite'}</span><span class="reasons__item">${esc(d.text)}: <strong>${esc(((d.safe ? (q.labels || {}).safe : (q.labels || {}).unsafe) || (d.safe ? 'safe' : 'unsafe')).toLowerCase())}</strong>.</span> ${esc(d.why)}</li>`).join('')}</ul>`;
    } else if (q.type === 'match') {
      widget.lock(detail.results);
      const n = detail.results.filter(Boolean).length;
      answerLine = `You matched ${n} of ${q.pairs.length} correctly.`;
      extra = `<ul class="reasons" aria-label="Each match explained">${q.pairs.map((p, i) => `
        <li class="${detail.results[i] ? 'is-right' : 'is-wrong'}"><span class="reasons__mark">${detail.results[i] ? 'Correct' : 'Not quite'}</span><span class="reasons__item">${esc(p.left)}: <strong>${p.right}°F</strong>${detail.results[i] ? '' : ` (you chose ${detail.picks[i]}°F${q.prompt.includes('minimum') && detail.picks[i] > p.right ? ': safe, but more than the minimum' : ''})`}.</span> ${esc(p.why)}</li>`).join('')}</ul>`;
    }
    if (!correct && !HC.reducedMotion()) $('.qcard', view).classList.add('is-wrong');

    const next = correct ? `Nice. You’ll see this again in ${plural(HC.INTERVALS[card.box], 'day', 'days')}.` : 'This one comes back tomorrow, so you can lock it in.';
    const burst = correct
      ? `<span class="burst" aria-hidden="true"><svg viewBox="0 0 44 44"><g class="burst__dots">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, k) => `<circle cx="${22 + 19 * Math.cos(a * Math.PI / 180)}" cy="${22 + 19 * Math.sin(a * Math.PI / 180)}" r="${k % 2 ? 2 : 2.8}" fill="currentColor"/>`).join('')}</g><circle class="burst__disc" cx="22" cy="22" r="16" fill="currentColor"/><path class="burst__check burst__mark" d="M14.5 22.5l5 5 10-10.5" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
      : `<span class="burst" aria-hidden="true"><svg viewBox="0 0 44 44"><circle class="burst__disc" cx="22" cy="22" r="16" fill="currentColor"/><path class="burst__mark" d="M22 14v10" stroke-width="3.2" stroke-linecap="round"/><circle cx="22" cy="29.5" r="2" class="burst__dot"/></svg></span>`;
    const ruleWhy = withTerms(() => `<p><strong>Rule:</strong> ${termify(q.rule)}</p>
        <p><strong>Why:</strong> ${termify(q.why)}</p>`);
    $('.feedback-slot', view).innerHTML = `
      <section class="feedback ${correct ? '' : 'is-miss'}" aria-labelledby="fb-title">
        <div class="feedback__head">${burst}<h2 class="feedback__title" id="fb-title" tabindex="-1">${correct ? 'Correct' : 'Not quite'}</h2></div>
        ${answerLine ? `<p class="feedback__answer">${answerLine}</p>` : ''}
        ${extra}
        ${ruleWhy.html}
        ${ruleWhy.defs}
        ${/^(tphc|date)$/.test(q.topic) || /Annex 5/.test(q.ref) ? '<p class="feedback__next">Local codes often differ on this one: check with your manager.</p>' : ''}
        <p class="feedback__next">${next}</p>
        <p class="tl-fine">${/^FDA/.test(q.ref) ? esc(q.ref) : `FDA Food Code 2022, section ${esc(q.ref)}`}</p>
      </section>`;
    persist();
    layoutStrip(view);
    const last = round.idx === round.qs.length - 1;
    const ab = $('.action-bar', view);
    ab.hidden = false;
    ab.innerHTML = `<button class="tl-btn tl-btn--primary" type="button" data-next>${last ? 'See your results' : 'Next question'}${HC.icon.arrowRight}</button>`;
    // Update the progress bar in place so the segment animates.
    const segs = view.querySelectorAll('.round__seg');
    segs[round.idx].classList.remove('is-current');
    segs[round.idx].classList.add(correct ? 'is-done' : 'is-miss');
    const pb = $('.round__bar', view);
    pb.setAttribute('aria-valuenow', round.results.length);
    pb.setAttribute('aria-valuetext', `${round.results.length} of ${round.qs.length} answered`);
    if (correct && navigator.vibrate && !HC.reducedMotion()) navigator.vibrate(15);
    $('#fb-title').focus({ preventScroll: true });
    // Bring the feedback's top just under the header, so its title and (for
    // thermometer questions) the zone strip are in full view.
    const fb = $('.feedback', view);
    const headerH = $('.app-header').getBoundingClientRect().height;
    const top = fb.getBoundingClientRect().top + window.scrollY - headerH - 12;
    if (fb.getBoundingClientRect().bottom > window.innerHeight - 140 || fb.getBoundingClientRect().top < headerH) {
      window.scrollTo({ top: Math.max(0, top), behavior: HC.reducedMotion() ? 'auto' : 'smooth' });
    }
    const plain = s => String(s).replace(/<[^>]+>/g, '');
    announce(`${correct ? 'Correct' : 'Not quite'}. ${plain(answerLine)} Rule: ${q.rule} Why: ${q.why}`);
  }

  function nextQuestion() {
    if (round.idx < round.qs.length - 1) {
      round.idx += 1;
      round.answered = false;
      renderQuestion(true);
      return;
    }
    // Round finished.
    const t = today();
    const firstToday = state.lastRoundDay !== t;
    HC.finishRound(state, t);
    state.days = [...new Set([...(state.days || []), t])].filter(d => d > t - 60);
    persist();
    lastResult = { qs: round.qs, results: round.results, firstToday, streak: state.streak, kind: round.kind };
    round = null;
    renderResults(true);
    renderHeader();
  }

  function renderResults(focus) {
    const view = $('[data-view="today"]');
    const { qs, results, firstToday, streak } = lastResult;
    const score = results.filter(Boolean).length;
    const C = 2 * Math.PI * 62;
    const msg = score === qs.length ? 'A perfect round. You know these cold, and hot.'
      : score >= 4 ? 'Solid work. The ones you missed come back tomorrow.'
      : 'Good start. Every miss comes back tomorrow, and that’s how they stick.';
    const missedTopics = [...new Set(qs.filter((q, i) => !results[i]).map(q => TOPIC[q.topic].name))];
    view.innerHTML = `
      <div class="results">
        <span class="tl-label">${lastResult.kind === 'focus' ? 'Focus round complete' : 'Round complete'}</span>
        <h1 class="view__title" id="today-title" tabindex="-1" data-focus>${msg}</h1>
        <div class="results__ring" role="img" aria-label="${score} of ${qs.length} correct">
          <svg viewBox="0 0 148 148" aria-hidden="true"><circle class="results__ring-bg" cx="74" cy="74" r="62"/><circle class="results__ring-fg" cx="74" cy="74" r="62" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
          <span class="results__score" aria-hidden="true">${score}/${qs.length}<small>correct</small></span>
        </div>
        ${firstToday ? `<p><span class="results__streak">${HC.icon.flame}${plural(streak, 'day', 'days')} streak</span></p>` : ''}
        <ul class="results__list" aria-label="Your answers">
          ${qs.map((q, i) => `<li><span class="results__q"><strong>${esc(TOPIC[q.topic].name)}</strong> ${esc(q.prompt)}</span><span class="${results[i] ? 'ok' : 'miss'}">${results[i] ? 'Correct' : 'Not quite'}</span></li>`).join('')}
        </ul>
        ${missedTopics.length ? `<p class="tl-small">Coming back tomorrow: ${esc(missedTopics.join(', '))}.</p>` : ''}
        <div class="stack">
          <a class="tl-btn tl-btn--primary btn-block" href="#progress" data-clear-results>See your progress</a>
          <button class="tl-btn tl-btn--secondary btn-block" type="button" data-start="extra">Practice 6 more</button>
          <button class="tl-btn tl-btn--quiet" type="button" data-clear-results data-home>Back to Today</button>
        </div>
      </div>`;
    const fg = $('.results__ring-fg', view);
    requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDashoffset = String(C * (1 - score / qs.length)); }));
    if (focus) { window.scrollTo(0, 0); $('#today-title').focus({ preventScroll: true }); }
    announce(`Round complete. ${score} of ${qs.length} correct.${firstToday ? ` ${plural(streak, 'day', 'days')} streak.` : ''}`);
  }

  // ---------------------------------------------------------------- progress
  function renderProgress() {
    const view = $('[data-view="progress"]');
    const stats = HC.TOPICS.map(t => ({ t, s: HC.topicStats(HC.QUESTIONS, state, t.id) }));
    const acc = state.answered ? Math.round(100 * state.correct / state.answered) : null;
    const tried = stats.filter(x => x.s.seen);
    let summary;
    if (!tried.length) summary = 'You haven’t practiced yet. Finish a round and your progress for each topic shows up here.';
    else {
      const best = tried.slice().sort((a, b) => b.s.mastery - a.s.mastery)[0];
      const weakest = stats.slice().sort((a, b) => a.s.mastery - b.s.mastery)[0];
      const pctOf = x => Math.round(x.s.mastery * 100);
      // Only name a strongest topic once one actually stands out.
      if (pctOf(best) === 0) summary = `You’ve tried ${tried.length} of ${stats.length} topics. Mastery grows as you get questions right on different days, so keep your streak going.`;
      else if (pctOf(best) === pctOf(weakest)) summary = `All topics are level at ${pctOf(best)}%. Keep going to pull ahead.`;
      else summary = `Strongest topic: ${best.t.name} (${pctOf(best)}%). Most room to grow: ${weakest.t.name} (${pctOf(weakest)}%).`;
    }
    view.innerHTML = `
      <span class="tl-label">Saved on this device only</span>
      <h1 class="view__title" id="progress-title" tabindex="-1" data-focus>Your progress</h1>
      <dl class="stats">
        <div class="stat"><dt>Current streak</dt><dd>${plural(HC.liveStreak(state, today()), 'day', 'days')}</dd></div>
        <div class="stat"><dt>Best streak</dt><dd>${plural(state.bestStreak, 'day', 'days')}</dd></div>
        <div class="stat"><dt>Rounds done</dt><dd>${state.rounds}</dd></div>
        <div class="stat"><dt>Answers right</dt><dd>${acc === null ? '–' : acc + '%'}</dd></div>
      </dl>
      <h2 class="tl-h4">By topic</h2>
      <p class="summary tl-small">${summary}</p>
      <ul class="topics">
        ${stats.map(({ t, s }) => {
          const pct = Math.round(s.mastery * 100);
          return `<li class="topic">
            <span class="topic__icon tone-${t.tone}">${HC.icon[HC.topicIcon[t.id]]}</span>
            <span class="topic__name">${esc(t.name)}</span>
            <span class="topic__pct">${pct}%</span>
            <div class="topic__bar tl-progress" role="progressbar" aria-label="${esc(t.name)} mastery" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span class="tl-progress__bar" data-w="${pct}"></span></div>
            <span class="topic__meta">${s.learned} of ${s.total} learned · ${s.seen ? `${s.total - s.seen} not tried yet` : 'Not tried yet'}${s.accuracy !== null ? ` · ${Math.round(s.accuracy * 100)}% right` : ''}</span>
            <button class="tl-btn tl-btn--quiet topic__practice" type="button" data-focus-start="${t.id}">Practice<span class="sr-only"> ${esc(t.name)}</span></button>
          </li>`;
        }).join('')}
      </ul>
      <section class="tl-callout tl-callout--tip" aria-labelledby="how-title">
        <span class="tl-callout__title" id="how-title">How review works</span>
        <p>Miss a question and it comes back tomorrow. Get it right and the wait grows: 2 days, then 4, 7 and 14. A question counts as learned once you’ve got it right twice in a row. Tap Practice on any topic for a focus round on it.</p>
      </section>`;
    view.querySelectorAll('[data-w]').forEach(b => { b.style.width = `${Math.max(b.dataset.w, 0)}%`; });
    view.querySelector('.tl-callout').style.marginTop = 'var(--tl-space-5)';
  }

  // ---------------------------------------------------------------- card
  function renderCard() {
    const view = $('[data-view="card"]');
    const iconFor = tone => HC.icon[tone === 'cold' ? 'snow' : tone === 'hot' ? 'flame' : 'zone'];
    view.innerHTML = `
      <div class="ref-head">
        <div>
          <span class="tl-label">For the back of the house</span>
          <h1 class="view__title" id="card-title" tabindex="-1" data-focus>Quick reference</h1>
        </div>
        <button class="tl-btn tl-btn--secondary tl-btn--sm no-print" type="button" data-print>${HC.icon.print}Print card</button>
      </div>
      <div class="big-temps">
        <div class="big-temp tone-cold"><span class="big-temp__label">Cold holding</span><span class="big-temp__value">41°F or below</span><span class="big-temp__sub">5°C or below</span></div>
        <div class="big-temp tone-hot"><span class="big-temp__label">Hot holding</span><span class="big-temp__value">135°F or above</span><span class="big-temp__sub">57°C or above</span></div>
      </div>
      <div class="ref-grid">
        ${HC.REFERENCE.map((s, k) => `
          <section class="tl-card ref" aria-labelledby="ref-${k}">
            <h2 class="ref__title tone-${s.tone}" id="ref-${k}">${iconFor(s.tone)}${esc(s.title)}</h2>
            <table>
              <tbody>
                ${s.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td><strong>${esc(r[1])}</strong><span class="tl-fine">Food Code ${esc(r[2])}</span></td></tr>`).join('')}
              </tbody>
            </table>
          </section>`).join('')}
      </div>
      <div class="stack">
        <p class="tl-fine" id="ref-foot">Source: FDA Food Code 2022. Temperatures are the food’s internal temperature, read with a calibrated probe thermometer. Your state or local health code can differ: when it does, follow your local code and your manager.</p>
      </div>`;
    view.querySelector('#ref-foot').parentElement.style.marginTop = 'var(--tl-space-5)';
  }

  // ---------------------------------------------------------------- about
  function renderAbout() {
    const view = $('[data-view="about"]');
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    view.innerHTML = `
      <div class="about">
        <span class="tl-label">Hot &amp; Cold · Version ${HC.APP_VERSION}</span>
        <h1 class="view__title" id="about-title" tabindex="-1" data-focus>About this coach</h1>
        <p class="tl-lead">A 3-minute practice round before each shift, for your first 2 weeks in a restaurant kitchen and beyond. It covers the temperature and time rules that matter most on the line.</p>
        ${localNote}
        <h2>Your privacy</h2>
        <p>There’s no account and nothing to sign up for. Your answers, streak and review schedule are saved on this device only. The app sends nothing anywhere: no tracking, no ads, no analytics.</p>
        <h2>Works offline</h2>
        <p>${standalone ? 'You’re using the installed app. It works with no signal.' : 'After your first visit, the app works with no signal, even in the walk-in. Install it to keep it one tap away:'}</p>
        ${standalone ? '' : `<ul>
          <li><strong>iPhone or iPad:</strong> in Safari, tap Share, then Add to Home Screen.</li>
          <li><strong>Android:</strong> in Chrome, open the menu and tap Install app or Add to Home screen.</li>
          <li><strong>Computer:</strong> in Chrome or Edge, click the install icon in the address bar.</li>
        </ul>`}
        ${deferredInstall ? `<p><button class="tl-btn tl-btn--primary" type="button" data-install>${HC.icon.download}Install the app</button></p>` : ''}
        <h2 id="glossary">Kitchen words</h2>
        <dl class="glossary">
          ${HC.GLOSSARY.map(g => `<div class="glossary__row"><dt>${esc(g.term)}</dt><dd>${esc(g.def)}</dd></div>`).join('')}
        </dl>
        <h2>Where the rules come from</h2>
        <p>Every number comes from the U.S. FDA Food Code 2022, and each answer shows its section. This is a practice tool, not legal advice or a certification course.</p>
        <h2>For kitchen managers</h2>
        <p>Rolling this out to a crew? The <a href="manager.html">kitchen manager guide</a> has a 5-minute pre-shift routine and how to read the Progress tab. It prints on one page.</p>
        <h2>Your data</h2>
        <p>Starting over? This clears your progress from this device.</p>
        <p><button class="tl-btn tl-btn--secondary" type="button" data-reset>Reset progress</button></p>
      </div>`;
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', async e => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.matches('[data-start]')) startRound(t.dataset.start);
    else if (t.matches('[data-focus-start]')) startRound('focus', t.dataset.focusStart.split(','));
    else if (t.matches('.term')) {
      const def = document.getElementById(t.getAttribute('aria-controls'));
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      if (def) def.hidden = !open;
    }
    else if (t.matches('[data-update]')) applyUpdate();
    else if (t.matches('[data-check]')) check();
    else if (t.matches('[data-next]')) nextQuestion();
    else if (t.matches('[data-quit]')) {
      round = null;
      renderToday();
      $('#today-title').focus();
      toast('Round ended. Your answers so far are saved.');
    } else if (t.matches('[data-clear-results]')) {
      lastResult = null;
      if (t.matches('[data-home]')) { renderToday(); $('#today-title').focus(); }
    } else if (t.matches('[data-print]')) window.print();
    else if (t.matches('[data-dismiss-install]')) {
      state.installTipDismissed = true; persist();
      t.closest('.install-tip').remove();
      $('#today-title').focus();
    } else if (t.matches('[data-install]') && deferredInstall) {
      deferredInstall.prompt();
      const { outcome } = await deferredInstall.userChoice;
      deferredInstall = null;
      if (outcome === 'accepted') toast('Installed. Find Hot & Cold on your home screen.');
      route();
    } else if (t.matches('[data-reset]')) $('#reset-dialog').showModal();
    else if (t.matches('[data-close]')) $('#reset-dialog').close();
    else if (t.matches('[data-confirm-reset]')) {
      state = HC.emptyState(); persist();
      round = null; lastResult = null;
      $('#reset-dialog').close();
      renderHeader(); route();
      toast('Progress reset.');
    }
  });
  document.addEventListener('submit', e => e.preventDefault());
  // Enter on the thermometer checks the answer, like a form.
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.thermo') && round && !round.answered) { e.preventDefault(); check(); }
  });

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    if (!round && !lastResult) route();
  });
  window.addEventListener('appinstalled', () => { deferredInstall = null; });

  // Keep the streak honest across midnight if the app stays open.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { state = HC.load(); renderHeader(); if (!round && !lastResult) route(); } });

  document.querySelectorAll('[data-app-version]').forEach(el => { el.textContent = `version ${HC.APP_VERSION}`; });

  // ---------------------------------------------------------------- offline and updates
  // A new version installs in the background and waits. We show an
  // "Update ready" bar; tapping it switches to the new version and reloads.
  let swReg = null;
  let reloading = false;
  // In the first seconds after opening, before a round starts, switch to the
  // new version straight away: a clean takeover the learner hardly notices.
  // Later, never reload under someone: show the bar and let them choose.
  HC.autoUpdateMs = 8000;
  function updateReady() {
    if (!round && !lastResult && performance.now() < HC.autoUpdateMs) applyUpdate();
    else showUpdateBar();
  }
  function showUpdateBar() {
    if (document.querySelector('.update-bar')) return;
    const bar = document.createElement('div');
    bar.className = 'update-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = `<p><strong>Update ready.</strong> ${round ? 'Your answers so far are saved.' : 'A newer version of Hot &amp; Cold is here.'}</p>
      <button class="tl-btn tl-btn--primary tl-btn--sm" type="button" data-update>Update now</button>`;
    document.body.append(bar);
  }
  function applyUpdate() {
    const waiting = swReg && swReg.waiting;
    if (!waiting) { location.reload(); return; }
    reloading = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }
  function watchForUpdates(reg) {
    swReg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) updateReady();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller && reg.waiting === w) updateReady();
        if (w.state === 'activated' && !navigator.serviceWorker.controller && !round) toast('Ready to work offline.');
      });
    });
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(watchForUpdates)
        .catch(() => { /* offline support is a bonus; the app still runs */ });
    });
    // Check for a new version when the app comes back to the front.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && swReg) swReg.update().catch(() => {}); });
  }
  HC.checkForUpdate = () => (swReg ? swReg.update() : Promise.resolve());

  route();
})(window.HC);
