/* Touchline — challenges screen
   Level list, planning a turn on the pitch, animation and results. Rules live in engine.js. */

const CHAPTERS = 4;
const CH_KEY = 'touchline.challenges';
const chProg = () => store.get(CH_KEY) || {};
const csvg = $('cpitch'), cboard = $('cBoard');
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const blankPlan = () => ({ runs: {}, act: null });
const posOf = S => ({ me: S.me, opp: S.opp, ball: S.ball || S.me[S.c] });
const shorten = (a, b, d) => { const l = dist(a, b); return l <= d ? a : [b[0] + (a[0] - b[0]) * d / l, b[1] + (a[1] - b[1]) * d / l]; };
const BALL_OFF = [1.3, 1.2];
/* level text in the current language (English is stored on the level itself) */
const lt = (L, k) => LEVEL_TEXT[lang]?.[L.id]?.[k] || (k === 'label' ? L.goal.label : L[k]);
/* an engine message { k, v } in words; o = an opponent, p/r = our shirt numbers */
function msg(m) {
  if (!m) return '';
  const v = {};
  for (const k in m.v) { const x = m.v[k]; v[k] = x && typeof x === 'object' ? t(x.gk ? 'oppGK' : 'oppN', { n: x.n }) : x; }
  return capFirst(t('m_' + m.k, v));
}
const msgs = list => list.map(msg).join(' ');
let C = null;        // the level being played: { L, S, plan, hist, busy, over, hint, gen, raf, timers, restore }
let cdrag = null;

/* pitch: same turf and markings as the board */
for (let i = 0; i < 10; i++) el('rect', { x: -3 + i * 11.1, y: -3, width: 11.1, height: 74, class: i % 2 ? 'stripe-b' : 'stripe-a' }, $('cTurf'));
{ const l = $('lines').cloneNode(true); l.removeAttribute('id'); l.setAttribute('class', 'lines'); $('cLines').replaceWith(l); }


/* ---------- level select ---------- */
function span(cls, text) { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }
function showLevels() {
  fsExit();
  cancelC(); C = null;
  $('chPlay').hidden = true; $('chLevels').hidden = false;
  const P = chProg(), list = $('chList');
  list.innerHTML = '';
  let total = 0;
  for (let ci = 0; ci < CHAPTERS; ci++) {
    const sec = document.createElement('section'); sec.className = 'chapter';
    const h = document.createElement('h3'); h.append(span('label', t('chapter', { n: ci + 1 })), t('chapter' + ci));
    const grid = document.createElement('div'); grid.className = 'lvls';
    for (const L of LEVELS.filter(l => l.ch === ci)) {
      const s = P[L.id] || 0, open = L.id === 1 || !!P[L.id - 1];
      total += s;
      const b = document.createElement('button');
      b.className = 'lvl' + (s ? ' done' : '');
      b.disabled = !open;
      b.title = open ? lt(L, 'brief') : t('unlockTitle', { n: L.id - 1 });
      b.append(span('n', L.id), span('t', lt(L, 'title')), span('s', !open ? t('locked') : s ? starText(s) : t('parN', { n: L.par })));
      b.onclick = () => openLevel(L.id);
      grid.appendChild(b);
    }
    sec.append(h, grid); list.appendChild(sec);
  }
  $('chTotal').textContent = `${total} / ${LEVELS.length * 3} ★`;
}

/* ---------- play screen ---------- */
const goalText = L => L.goal.type === 'goal' ? t('goalScore', { n: L.max }) : t('goalReach', { label: lt(L, 'label'), n: L.max });
function headC() {
  const L = C.L;
  $('chNum').textContent = t('levelN', { n: L.id });
  $('chName').textContent = lt(L, 'title');
  $('chGoal').textContent = goalText(L);
}
function openLevel(id) {
  cancelC();
  const L = LEVELS.find(l => l.id === id);
  if (!L) { showLevels(); return; }
  C = { L, S: CE.start(L), plan: blankPlan(), hist: [], busy: false, over: null, hint: 0, gen: 0, raf: 0, timers: [], restore: null, result: null };
  $('chLevels').hidden = true; $('chPlay').hidden = false; $('chResult').hidden = true;
  headC();
  const s = csvg.style;
  s.setProperty('--kit-h', T.kits.h); s.setProperty('--kit-h-ink', inkFor(T.kits.h));
  s.setProperty('--kit-a', T.kits.a); s.setProperty('--kit-a-ink', inkFor(T.kits.a));
  cboard.dataset.pitch = prefs.pitch;
  buildCTokens();
  renderC();
  logC(() => lt(L, 'brief'));
  captionC(lt(L, 'brief'));
}

const ctok = {};
let cBallBody, cBallShadow;
function cTok(parent, key, side, label, gk, cls = 'tok') {
  const t = el('g', { class: cls, 'data-k': key }, parent);
  el('circle', { r: 2.3, class: 'hit', fill: 'transparent' }, t); // grows on touch screens (CSS)
  el('circle', { r: 2.45, fill: 'rgba(0,0,0,.3)', cx: .4, cy: .55 }, t);
  el('circle', { r: 2.4, class: 'carry-ring' }, t);
  const fill = gk ? '#4cc38a' : `var(--kit-${side})`, ink = gk ? '#1a1a10' : `var(--kit-${side}-ink)`;
  el('circle', { r: 2.3, style: `fill:${fill}`, stroke: 'rgba(0,0,0,.35)', 'stroke-width': .2 }, t);
  el('circle', { r: 1.75, fill: 'none', stroke: 'rgba(255,255,255,.22)', 'stroke-width': .15 }, t);
  const tx = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', style: `fill:${ink}`,
    'font-size': gk ? 1.8 : 2.3, 'font-family': 'Barlow Condensed, Arial Narrow, sans-serif', 'font-weight': 600, y: .1 }, t);
  tx.textContent = label;
  return t;
}
function buildCTokens() {
  const g = $('cTokens'); g.innerHTML = '';
  for (const k in ctok) delete ctok[k];
  C.L.opp.forEach((p, i) => { ctok['o' + i] = cTok(g, 'o' + i, 'a', p[2], CE.isGK(C.L, i)); });
  C.L.me.forEach((p, i) => { ctok['m' + i] = cTok(g, 'm' + i, 'h', p[2], false); });
  const b = el('g', { class: 'tok', 'data-k': 'ball' }, g);
  el('circle', { r: 1.2, class: 'hit hit-ball', fill: 'transparent' }, b);
  cBallShadow = el('ellipse', { rx: 1.1, ry: .75, cx: .35, cy: .55, fill: 'rgba(0,0,0,.4)' }, b);
  cBallBody = el('g', {}, b);
  el('circle', { r: 1.15, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': .2 }, cBallBody);
  el('path', { d: 'M0,-.5 L.48,-.15 L.3,.4 L-.3,.4 L-.48,-.15 Z', fill: '#1a1a1a' }, cBallBody);
  ctok.ball = b;
}
function placeC(pos, lift = 0, car = null) {
  pos.me.forEach((p, i) => ctok['m' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  pos.opp.forEach((p, i) => ctok['o' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  const b = pos.ball;
  ctok.ball.setAttribute('transform', `translate(${b[0] + BALL_OFF[0]} ${b[1] + BALL_OFF[1]})`);
  cBallBody.setAttribute('transform', `translate(0 ${-lift}) scale(${1 + lift * .12})`);
  cBallShadow.setAttribute('transform', `scale(${1 - lift * .08})`);
  cBallShadow.setAttribute('opacity', 1 - lift * .12);
  for (const k in ctok) if (k !== 'ball') ctok[k].classList.toggle('carrier', k === car);
}

function renderC() {
  if (!C) return;
  const { L, S } = C, live = !C.busy && !C.over, n = C.hist.length;
  placeC(posOf(S), 0, C.over === 'lost' ? null : 'm' + S.c);
  drawZoneC(live);
  drawReachC(live);
  drawPlanC(S, live ? C.plan : null);
  $('chTurn').textContent = C.over ? t('turnsPlayed', { t: n, par: L.par }) : t('turnOf', { t: n + 1, max: L.max, par: L.par });
  $('chPlan').textContent = live ? planText() : '';
  const empty = !C.plan.act && !Object.keys(C.plan.runs).length;
  $('chPlayTurn').disabled = !live;
  $('chShoot').disabled = !live;
  $('chShoot').setAttribute('aria-pressed', C.plan.act?.type === 'shoot');
  $('chClear').disabled = !live || empty;
  $('chUndo').disabled = C.busy || !n;
  $('chRestart').disabled = C.busy;
  $('chHint').disabled = C.busy;
  $('chHint').textContent = t(C.hint ? 'showSolution' : 'hint');
}
function drawZoneC(live) {
  const g = $('cZone'), G = C.L.goal;
  g.innerHTML = '';
  if (G.type === 'reach') {
    const [x1, y1, x2, y2] = G.zone;
    el('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, class: 'target' }, g);
    el('text', { x: x1 + 1, y: y1 + 2.6, class: 'zone-t' }, g).textContent = t('target');
  } else el('rect', { x: 105, y: 30.34, width: 2, height: 7.32, class: 'target-goal' }, g);
  if (live) el('rect', { x: 102, y: 27, width: 6, height: 14, fill: 'transparent', 'data-k': 'goal' }, g);
}
function drawReachC(show) {
  const g = $('cReach'); g.innerHTML = '';
  if (!show) return;
  const { L, S } = C;
  S.opp.forEach((p, i) => {
    if (CE.isGK(L, i)) el('circle', { cx: p[0], cy: p[1], r: CE.R.GK_REACH, class: 'reach', 'clip-path': 'url(#cBoxClip)' }, g);
    else el('circle', { cx: p[0], cy: p[1], r: CE.R.REACH, class: 'reach' }, g);
  });
  const ol = CE.offsideLine(L, S.opp);
  if (ol > 52.5) {
    el('line', { x1: ol, y1: 0, x2: ol, y2: 68, class: 'offside' }, g);
    el('text', { x: ol, y: -.9, 'text-anchor': 'middle', class: 'offside-t' }, g).textContent = t('offsideLine');
  }
}
function passEnd(S, plan) { const r = plan.act.to; return plan.runs[r] || S.me[r]; }
function drawPlanC(S, plan) {
  const g = $('cPlan'); g.innerHTML = '';
  if (!plan) return;
  const c = S.c, from = S.me[c], ends = S.me.slice();
  for (const k in plan.runs) {
    const i = +k, a = S.me[i], b = plan.runs[k];
    ends[i] = b;
    const e = shorten(a, b, 2.6);
    el('line', { x1: a[0], y1: a[1], x2: e[0], y2: e[1], class: 'p-run', 'marker-end': 'url(#cHeadRun)' }, g);
  }
  const act = plan.act;
  if (act?.type === 'dribble') {
    ends[c] = act.to;
    const e = shorten(from, act.to, 2.6);
    el('line', { x1: from[0], y1: from[1], x2: e[0], y2: e[1], class: 'p-drib', 'marker-end': 'url(#cHeadRun)' }, g);
  } else if (act?.type === 'pass') {
    const b = ends[act.to], len = dist(from, b), e = shorten(from, b, 2.8);
    const bad = len > CE.R.PASS_MAX, cls = 'p-pass' + (len > CE.R.LOFT ? ' p-loft' : '');
    const style = bad ? 'stroke:#ff7468' : '';
    if (len > CE.R.LOFT) {
      const m = [(from[0] + e[0]) / 2, (from[1] + e[1]) / 2], k = len * .14;
      const n = [-(e[1] - from[1]) / len * k, (e[0] - from[0]) / len * k];
      el('path', { d: `M${from[0]},${from[1]} Q${m[0] + n[0]},${m[1] + n[1]} ${e[0]},${e[1]}`, class: cls, style, 'marker-end': 'url(#cHeadPass)' }, g);
    } else el('line', { x1: from[0], y1: from[1], x2: e[0], y2: e[1], class: cls, style, 'marker-end': 'url(#cHeadPass)' }, g);
  } else if (act?.type === 'shoot') {
    el('line', { x1: from[0], y1: from[1], x2: 104.6, y2: 34, class: 'p-pass', 'marker-end': 'url(#cHeadPass)' }, g);
  }
  for (const k in plan.runs) cTok(g, 'g' + k, 'h', C.L.me[k][2], false, 'tok ghost-tok').setAttribute('transform', `translate(${ends[k][0]} ${ends[k][1]})`);
  if (act?.type === 'dribble') cTok(g, 'g' + c, 'h', C.L.me[c][2], false, 'tok ghost-tok').setAttribute('transform', `translate(${ends[c][0]} ${ends[c][1]})`);
  if (cdrag && cdrag.moved) {
    const i = cdrag.i, p = S.me[i];
    el('circle', { cx: p[0], cy: p[1], r: i === c ? CE.R.DRIB : CE.R.RUN, class: 'range' }, g);
  }
}
function planText() {
  const { L, S, plan } = C, a = plan.act, n = Object.keys(plan.runs).length;
  let ball = t('ballKeep');
  if (a?.type === 'pass') ball = t('ballPass', { r: L.me[a.to][2] }) + (dist(S.me[S.c], passEnd(S, plan)) > CE.R.LOFT ? t('inAir') : '');
  else if (a?.type === 'dribble') ball = t('ballDribble');
  else if (a?.type === 'shoot') ball = t('ballShoot');
  return `${t('runsN', { n, max: CE.R.MAX_RUNS })} · ${ball}`;
}
let lastLog = null;
function logC(text, cls) {
  lastLog = [text, cls];
  const p = $('chLog'), s = text();
  p.innerHTML = '';
  if (cls) p.appendChild(span(cls, s)); else p.textContent = s;
}
function captionC(text) {
  const c = $('cCaption');
  c.hidden = true; c.textContent = text;
  void c.offsetWidth; c.hidden = false;
}

/* ---------- planning a turn: drag = run or dribble, tap = pass, goal = shoot ---------- */
function cpt(e) {
  const q = fsPoint(csvg, e);
  return [r1(q.x), r1(q.y)];
}
csvg.addEventListener('pointerdown', e => {
  if (!C || C.busy || C.over) return;
  const tg = e.target.closest('[data-k]'), p = cpt(e);
  const k = tg ? tg.dataset.k : '';
  // the goal mouth counts as "shoot" even when the keeper is standing in it
  if (k === 'goal' || (k[0] !== 'm' && k[0] !== 'g' && p[0] > 101.5 && Math.abs(p[1] - 34) < 7)) { toggleShoot(); return; }
  if (!tg) return;
  let i;
  if (k === 'ball') i = C.S.c;
  else if (k[0] === 'm' || k[0] === 'g') i = +k.slice(1);
  else return;
  cdrag = { i, start: cpt(e), moved: false, warned: false };
  $('cCaption').hidden = true;
  e.preventDefault();
  csvg.setPointerCapture(e.pointerId);
});
csvg.addEventListener('pointermove', e => {
  if (!cdrag) return;
  const p = cpt(e);
  if (!cdrag.moved && dist(p, cdrag.start) < .8) return;
  const { i } = cdrag, S = C.S, runs = C.plan.runs;
  if (i === S.c) C.plan.act = { type: 'dribble', to: CE.dribEnd(S, p) };
  else {
    if (!(i in runs) && Object.keys(runs).length >= CE.R.MAX_RUNS) {
      if (!cdrag.warned) toast(t('maxRuns', { n: CE.R.MAX_RUNS }));
      cdrag.warned = true; return;
    }
    runs[i] = CE.runEnd(S, i, p);
  }
  cdrag.moved = true;
  drawPlanC(S, C.plan);
  $('chPlan').textContent = planText();
});
function endCDrag() {
  if (!cdrag) return;
  const d = cdrag, S = C.S, plan = C.plan;
  cdrag = null;
  if (!d.moved) { if (!d.warned) tapC(d.i); }
  else if (d.i === S.c) { if (dist(plan.act.to, S.me[S.c]) < 1) plan.act = null; }
  else if (plan.runs[d.i] && dist(plan.runs[d.i], S.me[d.i]) < 1) delete plan.runs[d.i];
  renderC();
}
csvg.addEventListener('pointerup', endCDrag);
csvg.addEventListener('pointercancel', endCDrag);

function tapC(i) {
  const { S, plan, L } = C;
  if (i === S.c) {
    if (plan.act) { plan.act = null; toast(t('ballCleared')); }
    else toast(t('dragHint'));
    return;
  }
  if (plan.act?.type === 'pass' && plan.act.to === i) { plan.act = null; return; }
  const len = dist(S.me[S.c], plan.runs[i] || S.me[i]);
  if (len > CE.R.PASS_MAX) { toast(t('tooFarPass', { r: L.me[i][2], d: Math.round(len), max: CE.R.PASS_MAX })); return; }
  plan.act = { type: 'pass', to: i };
}
function toggleShoot() {
  if (!C || C.busy || C.over) return;
  if (C.plan.act?.type === 'shoot') C.plan.act = null;
  else {
    const d = CE.shotDist(C.S);
    if (d > CE.R.SHOT_MAX) { toast(t('tooFarShot', { d: Math.round(d), max: CE.R.SHOT_MAX })); return; }
    C.plan.act = { type: 'shoot' };
  }
  renderC();
}

/* ---------- playing a turn ---------- */
function animC(A, B, ms, lift, done) {
  const gen = C.gen, t0 = performance.now();
  const step = now => {
    if (!C || C.gen !== gen) return;
    const t = Math.min(1, (now - t0) / ms), e = ease(t);
    placeC({ me: A.me.map((p, i) => lerp(p, B.me[i], e)), opp: A.opp.map((p, i) => lerp(p, B.opp[i], e)), ball: lerp(A.ball, B.ball, e) },
      lift ? Math.sin(Math.PI * e) * lift : 0);
    if (t < 1) C.raf = requestAnimationFrame(step); else done();
  };
  C.raf = requestAnimationFrame(step);
}
function waitC(ms, fn) {
  const gen = C.gen;
  C.timers.push(setTimeout(() => { if (C && C.gen === gen) fn(); }, ms));
}
function cancelC() {
  if (!C) return;
  C.gen++; cancelAnimationFrame(C.raf);
  C.timers.forEach(clearTimeout); C.timers = [];
  C.busy = false;
  cboard.classList.remove('broadcast');
  $('cPlan').removeAttribute('opacity');
  if (C.restore) { const r = C.restore; C.restore = null; r(); }
}
/* one turn on screen: your move, then their answer */
function animTurn(S, plan, res, done) {
  drawPlanC(S, plan);
  $('cPlan').setAttribute('opacity', .45);
  animC(posOf(S), res.mid, 950, res.lift, () => {
    $('cPlan').innerHTML = ''; $('cPlan').removeAttribute('opacity');
    if (res.end === res.mid) waitC(250, done); else animC(res.mid, res.end, 700, 0, done);
  });
}
function playTurn() {
  if (!C || C.busy || C.over) return;
  const { L, S, plan } = C;
  if (plan.act?.type === 'pass' && dist(S.me[S.c], passEnd(S, plan)) > CE.R.PASS_MAX) {
    toast(t('passTooLong')); return;
  }
  const res = CE.resolve(L, S, plan);
  C.busy = true;
  $('cCaption').hidden = true;
  renderC();
  animTurn(S, plan, res, () => {
    C.hist.push({ S, plan });
    C.S = res.next; C.plan = blankPlan(); C.busy = false;
    const j = CE.judge(L, res);
    if (j === 'play') { const n = C.hist.length; logC(() => t('turnLog', { n, text: msgs(res.log) })); renderC(); }
    else finishC(j, res);
  });
}
function finishC(j, res) {
  const L = C.L;
  C.over = j;
  if (j === 'won') {
    const s = CE.stars(L, C.hist.length), P = chProg();
    if (s > (P[L.id] || 0)) { P[L.id] = s; store.set(CH_KEY, P); }
  }
  C.result = { j, res };
  renderC();
  drawResult().focus();
  if (j === 'won') logC(() => res.goal ? msgs(res.log) : t('objectiveDone'), 'good');
  else logC(() => j === 'lost' ? msg(res.reason) : t('outOfTurns') + '.', 'bad');
}
function drawResult() {
  const { j, res } = C.result, L = C.L, n = C.hist.length;
  const btns = $('chResBtns'); btns.innerHTML = '';
  const btn = (label, fn, primary) => {
    const b = document.createElement('button'); b.textContent = label; b.onclick = fn;
    if (primary) b.className = 'primary';
    btns.appendChild(b); return b;
  };
  let first;
  if (j === 'won') {
    const s = CE.stars(L, n);
    $('chResTitle').textContent = t(res.goal ? 'resGoal' : 'resDone');
    $('chResStars').textContent = starText(s);
    $('chResText').textContent = t('solvedIn', { t: n, par: L.par }) + (s < 3 ? ' ' + t('forThree', { par: L.par }) : '');
    const nextL = LEVELS.find(l => l.id === L.id + 1);
    first = nextL ? btn(t('nextLevel'), () => openLevel(nextL.id), true) : btn(t('allLevels'), showLevels, true);
    btn(t('watchReplay'), () => watchLine(C.hist.map(h => h.plan), 'replay'));
    btn(t('tryAgain'), () => openLevel(L.id));
  } else {
    $('chResTitle').textContent = t(j === 'lost' ? 'ballLost' : 'outOfTurns');
    $('chResStars').textContent = '';
    $('chResText').textContent = j === 'lost' ? msg(res.reason) : t('hadTurns', { max: L.max, goal: goalText(L) });
    first = btn(t('takeBack'), takeBack, true);
    btn(t('restart'), () => openLevel(L.id));
    btn(t(C.hint ? 'showSolution' : 'hint'), () => { $('chResult').hidden = true; hintC(); });
  }
  $('chCard').classList.toggle('lost', j !== 'won');
  $('chResult').hidden = false;
  return first;
}
function takeBack() {
  if (!C || C.busy || !C.hist.length) return;
  const h = C.hist.pop();
  C.S = h.S; C.plan = clone(h.plan); C.over = null;
  $('chResult').hidden = true;
  logC(() => t('takenBack'));
  renderC();
}
function hintC() {
  if (!C || C.busy) return;
  if (!C.hint) {
    C.hint = 1;
    logC(() => t('hintText', { h: lt(C.L, 'hint') }), 'good');
    $('chHint').textContent = t('showSolution');
    return;
  }
  watchLine(SOLUTIONS[C.L.id], 'solution');
}
/* play a list of turns from the start of the level, then return to where you were */
function watchLine(plans, label) {
  const keep = { S: C.S, plan: C.plan, over: C.over };
  const back = () => {
    Object.assign(C, keep);
    cboard.classList.remove('broadcast');
    $('cCaption').hidden = true;
    renderC();
    if (C.over) $('chResult').hidden = false;
  };
  $('chResult').hidden = true;
  C.busy = true; C.restore = back;
  renderC();
  cboard.classList.toggle('broadcast', prefs.broadcast);
  let S = CE.start(C.L), i = 0;
  placeC(posOf(S));
  const next = () => {
    if (i >= plans.length) { waitC(1100, () => { C.restore = null; C.busy = false; back(); }); return; }
    const plan = plans[i++], res = CE.resolve(C.L, S, plan);
    captionC(t('watchCaption', { label: t(label), i, n: plans.length }));
    drawPlanC(S, plan);
    waitC(800, () => animTurn(S, plan, res, () => { S = res.next; waitC(350, next); }));
  };
  waitC(300, next);
}

$('chBack').onclick = showLevels;
/* full screen (js/fullscreen.js): turn tools on the left, play turn and the turn count on the right, goal and rules behind ℹ */
fsSetup($('cBoard'), {
  fsL1: ['chShoot', 'chClear', 'chUndo', 'chRestart', 'chHint'], fsR1: ['chPlayTurn', 'chTurn', 'chPlan'],
  fsM1: ['chGoal', () => document.querySelector('#chPlay .timeline .help')], fsStrip: ['chLog'],
});
$('chPlayTurn').onclick = playTurn;
$('chShoot').onclick = toggleShoot;
$('chClear').onclick = () => { if (C && !C.busy) { C.plan = blankPlan(); renderC(); } };
$('chUndo').onclick = takeBack;
$('chRestart').onclick = () => { if (C && !C.busy) openLevel(C.L.id); };
$('chHint').onclick = hintC;

document.addEventListener('keydown', e => {
  if (mode !== 'challenge' || !C || $('chPlay').hidden) return;
  if (e.target.matches('input, select, textarea')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); takeBack(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (C.busy) { if (C.restore) cancelC(); }
    else if (C.plan.act || Object.keys(C.plan.runs).length) { C.plan = blankPlan(); renderC(); }
    else showLevels();
  }
  else if (e.key === 'Enter' && !e.target.matches('button')) { e.preventDefault(); playTurn(); }
  else if (k === 's') toggleShoot();
  else if (k === 'h') hintC();
});

/* re-word whatever challenge screen is showing after a language change */
function relangC() {
  if (!$('chLevels').hidden) { showLevels(); return; }
  if (!C) return;
  headC();
  $('cCaption').hidden = true;
  if (!C.busy) renderC();
  if (lastLog) logC(...lastLog);
  if (C.result && !$('chResult').hidden) drawResult();
}
