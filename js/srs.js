(function (HC) {
'use strict';
// Simple spaced repetition (Leitner boxes) and on-device storage.
// Nothing here talks to a network. All data lives in localStorage on this device.

const STORE_KEY = 'hotcold.v1';
const ROUND_SIZE = 6;
// Days until a question is due again, by box. A miss drops it to box 0 (due tomorrow).
const INTERVALS = [1, 2, 4, 7, 14];
const MAX_BOX = INTERVALS.length - 1;

const dayNumber = (d = new Date()) =>
  Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);

function emptyState() {
  return { version: 1, cards: {}, streak: 0, bestStreak: 0, lastRoundDay: null, rounds: 0, answered: 0, correct: 0, installTipDismissed: false, termsSeen: {} };
}

function load(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(STORE_KEY);
    if (!raw) return emptyState();
    return { ...emptyState(), ...JSON.parse(raw) };
  } catch (e) {
    return emptyState();
  }
}

function save(state, storage = globalThis.localStorage) {
  try { storage && storage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode or full: keep going */ }
}

// Record one answer. Correct moves the card up a box; a miss sends it back to box 0.
function grade(state, id, correct, today = dayNumber()) {
  const c = state.cards[id] || { box: 0, due: today, seen: 0, right: 0, misses: 0, last: null };
  c.seen += 1;
  c.last = today;
  if (correct) {
    c.right += 1;
    c.box = Math.min(MAX_BOX, c.seen === 1 ? 1 : c.box + 1);
  } else {
    c.misses += 1;
    c.box = 0;
  }
  c.due = today + INTERVALS[c.box];
  state.cards[id] = c;
  state.answered += 1;
  if (correct) state.correct += 1;
  return c;
}

// Pick a round: missed and overdue cards first (lowest box, oldest due),
// then new cards, then whatever is due soonest. Mixes topics and makes sure
// a full round has a thermometer, a sort and a match question when it can.
function pickRound(questions, state, today = dayNumber(), size = ROUND_SIZE, rand = Math.random) {
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const seenQs = questions.filter(q => state.cards[q.id]);
  const due = shuffle(seenQs.filter(q => state.cards[q.id].due <= today))
    .sort((a, b) => (state.cards[a.id].box - state.cards[b.id].box) || (state.cards[a.id].due - state.cards[b.id].due));
  const fresh = shuffle(questions.filter(q => !state.cards[q.id]));
  const later = shuffle(seenQs.filter(q => state.cards[q.id].due > today))
    .sort((a, b) => state.cards[a.id].due - state.cards[b.id].due);
  const pool = [...due, ...fresh, ...later];

  const picked = [];
  const perTopic = {};
  const take = q => { picked.push(q); perTopic[q.topic] = (perTopic[q.topic] || 0) + 1; };
  // Pass 0: every missed card gets in, whatever its topic.
  for (const q of due) {
    const c = state.cards[q.id];
    if (picked.length < size && c.box === 0 && c.misses > 0) take(q);
  }
  // Pass 1: at most 1 per topic. Pass 2: at most 2. Pass 3: anything.
  for (const cap of [1, 2, Infinity]) {
    for (const q of pool) {
      if (picked.length >= size) break;
      if (picked.includes(q) || (perTopic[q.topic] || 0) >= cap) continue;
      take(q);
    }
  }
  // Variety: ensure one thermometer and one sort question. Swap out a
  // low-priority pick, keeping topics spread out and never dropping a miss.
  const protectedAt = i => {
    const c = state.cards[picked[i].id];
    const isMiss = c && c.box === 0 && c.misses > 0;
    const onlyOfType = picked[i].type !== 'choice' && picked.filter(q => q.type === picked[i].type).length === 1;
    return isMiss || onlyOfType;
  };
  const wanted = size >= 6 ? ['thermo', 'sort', 'match'] : ['thermo', 'sort'];
  for (const type of wanted) {
    if (picked.some(q => q.type === type)) continue;
    let done = false;
    for (const cand of pool.filter(q => q.type === type && !picked.includes(q))) {
      // Best: replace a pick from the same topic. Next best: the candidate brings a new topic.
      let at = -1;
      for (let i = picked.length - 1; i >= 0; i--) if (picked[i].topic === cand.topic && !protectedAt(i)) { at = i; break; }
      if (at < 0 && !picked.some(q => q.topic === cand.topic)) {
        for (let i = picked.length - 1; i >= 0; i--) if (!protectedAt(i)) { at = i; break; }
      }
      if (at >= 0) { picked[at] = cand; done = true; break; }
    }
    if (!done && type !== 'match') {
      const cand = pool.find(q => q.type === type && !picked.includes(q));
      for (let i = picked.length - 1; cand && i >= 0; i--) if (!protectedAt(i)) { picked[i] = cand; break; }
    }
  }
  return picked;
}

// Weak topics: tried topics ranked by recent misses, then lowest mastery.
// Returns topic ids, weakest first. Topics never tried aren't "weak" yet.
function weakTopics(questions, state, topics) {
  const rows = topics.map(t => {
    const qs = questions.filter(q => q.topic === t.id && state.cards[q.id]);
    if (!qs.length) return null;
    const misses = qs.filter(q => state.cards[q.id].box === 0 && state.cards[q.id].misses > 0).length;
    const st = topicStats(questions, state, t.id);
    const acc = st.accuracy === null ? 1 : st.accuracy;
    return { id: t.id, misses, acc, mastery: st.mastery };
  }).filter(Boolean).filter(r => r.misses > 0 || r.acc < 0.8);
  return rows.sort((a, b) => (b.misses - a.misses) || (a.acc - b.acc) || (a.mastery - b.mastery)).map(r => r.id);
}

// A focus round on 1 or 2 topics: their questions first (misses first),
// topped up from the rest of the bank if the topics are small.
function pickFocus(questions, state, topicIds, today = dayNumber(), size = ROUND_SIZE, rand = Math.random) {
  const inFocus = questions.filter(q => topicIds.includes(q.topic));
  const score = q => { const c = state.cards[q.id]; if (!c) return 1; return c.box === 0 && c.misses > 0 ? 0 : 2 + c.box; };
  const shuffled = inFocus.slice().sort(() => rand() - 0.5).sort((a, b) => score(a) - score(b));
  const picked = shuffled.slice(0, size);
  if (picked.length < size) {
    const rest = pickRound(questions.filter(q => !picked.includes(q)), state, today, size - picked.length, rand);
    picked.push(...rest);
  }
  return picked;
}

// Streak: one finished round per day keeps it going. A missed day resets to 1.
function finishRound(state, today = dayNumber()) {
  if (state.lastRoundDay === today) {
    state.rounds += 1;
    return state;
  }
  state.streak = state.lastRoundDay === today - 1 ? state.streak + 1 : 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.lastRoundDay = today;
  state.rounds += 1;
  return state;
}

// The streak shown on screen: still alive if the last round was today or yesterday.
function liveStreak(state, today = dayNumber()) {
  if (state.lastRoundDay === today || state.lastRoundDay === today - 1) return state.streak;
  return 0;
}

// Mastery per topic: average box position (0 to 1) over all its questions; unseen count as 0.
function topicStats(questions, state, topicId) {
  const qs = questions.filter(q => q.topic === topicId);
  let sum = 0, seen = 0, learned = 0, right = 0, tries = 0;
  for (const q of qs) {
    const c = state.cards[q.id];
    if (!c) continue;
    seen += 1;
    tries += c.seen;
    right += c.right;
    sum += c.box / MAX_BOX;
    if (c.box >= 2) learned += 1;
  }
  return { total: qs.length, seen, learned, mastery: qs.length ? sum / qs.length : 0, accuracy: tries ? right / tries : null };
}

HC.STORE_KEY = STORE_KEY;
HC.ROUND_SIZE = ROUND_SIZE;
HC.INTERVALS = INTERVALS;
HC.MAX_BOX = MAX_BOX;
HC.dayNumber = dayNumber;
HC.emptyState = emptyState;
HC.load = load;
HC.save = save;
HC.grade = grade;
HC.pickRound = pickRound;
HC.finishRound = finishRound;
HC.liveStreak = liveStreak;
HC.topicStats = topicStats;
HC.weakTopics = weakTopics;
HC.pickFocus = pickFocus;
})(typeof window !== 'undefined' ? (window.HC = window.HC || {}) : (globalThis.HC = globalThis.HC || {}));
