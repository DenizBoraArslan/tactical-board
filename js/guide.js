/* Touchline — guide player
   Lesson list with progress, the step-by-step lesson player, and the end-of-lesson quiz. */

const gsvg = $('gpitch');
const tx = o => (o && (o[lang] || o.en)) || '';
const G = { L: null, F: [], cur: 0, raf: 0, timer: 0, auto: false, anim: false, quiz: null };
const GP_KEY = 'touchline.guide';
const guideProg = () => store.get(GP_KEY) || {};
const gtok = {};
let gBallBody, gBallShadow;
for (let i = 0; i < 10; i++) el('rect', { x: -3 + i * 11.1, y: -3, width: 11.1, height: 74, class: i % 2 ? 'stripe-b' : 'stripe-a' }, $('gTurf'));
{ const l = $('lines').cloneNode(true); l.removeAttribute('id'); l.setAttribute('class', 'lines'); $('gLines').replaceWith(l); }

function lessonFrames(L) {
  const h = L.start.h.map(p => p.slice()), a = L.start.a.map(p => p.slice());
  return L.steps.map(s => {
    for (const k in s.h || {}) h[k] = s.h[k];
    for (const k in s.a || {}) a[k] = s.a[k];
    const c = (s.ball[0] === 'h' ? h : a)[+s.ball.slice(1)];
    return { h: h.map(p => p.slice()), a: a.map(p => p.slice()), ball: [r1(c[0] + 1.3), r1(c[1] + 1.1)],
      arrows: (s.arrows || []).map(([x1, y1, x2, y2, kind]) => ({ x1, y1, x2, y2, t: kind })),
      zones: (s.zones || []).map(([x, y, w, hh]) => ({ x, y, w, h: hh })),
      note: s.note, focus: s.focus || null, carrier: s.ball };
  });
}

/* ---------- lesson list ---------- */
function openGuide() {
  $('gBoard').dataset.pitch = prefs.pitch;
  if (G.L) renderLesson(); else showGuide();
}
function showGuide() {
  fsExit(); stopLesson(); G.L = null;
  $('gLesson').hidden = true; $('gList').hidden = false;
  const P = guideProg(), box = $('gChapters');
  box.innerHTML = '';
  const done = LESSONS.filter(l => P[l.id]).length;
  $('gTotal').textContent = t('guideTotal', { d: done, n: LESSONS.length });
  $('gTotalBar').style.width = `${LESSONS.length ? done / LESSONS.length * 100 : 0}%`;
  for (let ci = 0; ci < GUIDE_CHAPTERS; ci++) {
    const list = LESSONS.filter(l => l.ch === ci);
    if (!list.length) continue;
    const sec = document.createElement('section'); sec.className = 'chapter';
    const h = document.createElement('h3');
    h.append(span('label', t('chapter', { n: ci + 1 })), t('gch' + ci), span('counter', `${list.filter(l => P[l.id]).length} / ${list.length}`));
    const p = document.createElement('p'); p.className = 'help'; p.textContent = t('gchd' + ci);
    const grid = document.createElement('div'); grid.className = 'lvls';
    for (const L of list) {
      const b = document.createElement('button');
      b.className = 'lvl' + (P[L.id] ? ' done' : '');
      b.title = tx(L.idea);
      b.append(span('n', L.id), span('t', tx(L.title)), span('s', P[L.id] ? t('doneMark') : t('lessonMeta', { n: L.steps.length, q: (L.quiz || []).length })));
      b.onclick = () => openLesson(L.id);
      grid.appendChild(b);
    }
    sec.append(h, p, grid); box.appendChild(sec);
  }
}

/* ---------- lesson player ---------- */
function openLesson(id) {
  stopLesson();
  const L = LESSONS.find(l => l.id === id);
  if (!L) { showGuide(); return; }
  G.L = L; G.F = lessonFrames(L); G.cur = 0;
  G.quiz = { i: 0, done: !!guideProg()[L.id], started: false, answered: false, wrong: [] };
  $('gList').hidden = true; $('gLesson').hidden = false;
  const s = gsvg.style;
  s.setProperty('--kit-h', T.kits.h); s.setProperty('--kit-h-ink', inkFor(T.kits.h));
  s.setProperty('--kit-a', T.kits.a); s.setProperty('--kit-a-ink', inkFor(T.kits.a));
  $('gBoard').dataset.pitch = prefs.pitch;
  buildGTokens();
  renderLesson();
  window.scrollTo({ top: 0 });
}
function buildGTokens() {
  const g = $('gTokens'); g.innerHTML = '';
  for (const k in gtok) delete gtok[k];
  const an = NUMS[G.L.away], hn = NUMS[G.L.home];
  G.F[0].a.forEach((p, i) => { gtok['a' + i] = cTok(g, 'a' + i, 'a', String(an[i]), i === 0); });
  G.F[0].h.forEach((p, i) => { gtok['h' + i] = cTok(g, 'h' + i, 'h', String(hn[i]), false); });
  const b = el('g', { class: 'tok' }, g);
  gBallShadow = el('ellipse', { rx: 1.1, ry: .75, cx: .35, cy: .55, fill: 'rgba(0,0,0,.4)' }, b);
  gBallBody = el('g', {}, b);
  el('circle', { r: 1.15, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': .2 }, gBallBody);
  el('path', { d: 'M0,-.5 L.48,-.15 L.3,.4 L-.3,.4 L-.48,-.15 Z', fill: '#1a1a1a' }, gBallBody);
  gtok.ball = b;
}
function placeG(f, lift = 0) {
  f.h.forEach((p, i) => gtok['h' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  f.a.forEach((p, i) => gtok['a' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  gtok.ball.setAttribute('transform', `translate(${f.ball[0]} ${f.ball[1]})`);
  gBallBody.setAttribute('transform', `translate(0 ${-lift}) scale(${1 + lift * .12})`);
  gBallShadow.setAttribute('transform', `scale(${1 - lift * .08})`);
  gBallShadow.setAttribute('opacity', 1 - lift * .12);
}
function drawG(f, enter) {
  const ga = $('gArrows'), gz = $('gZones');
  ga.innerHTML = ''; gz.innerHTML = '';
  ga.removeAttribute('opacity'); gz.removeAttribute('opacity');
  if (!f) return;
  f.zones.forEach(z => el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 1.2, class: 'zone' + (enter ? ' enter' : '') }, gz));
  f.arrows.forEach(a => {
    const ball = a.t !== 'run';
    el('line', { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, style: `stroke:${ball ? 'var(--accent)' : 'var(--mark)'}`,
      'stroke-width': .45, 'stroke-dasharray': a.t === 'pass' ? 'none' : a.t === 'lob' ? '2 .7' : '1.2 .9', 'stroke-linecap': 'round',
      'marker-end': `url(#${ball ? 'gHeadPass' : 'gHeadRun'})`, class: enter ? 'enter' : '' }, ga);
  });
}
function renderLesson() {
  const L = G.L;
  $('gNum').textContent = t('lessonN', { n: L.id });
  $('gName').textContent = tx(L.title);
  $('gIdea').textContent = tx(L.idea);
  $('gCoach').textContent = tx(L.coach);
  $('gMistake').textContent = tx(L.mistake);
  $('gDrill').textContent = tx(L.drill);
  $('gWhoSec').hidden = !L.who;
  $('gWho').textContent = tx(L.who);
  const ul = $('gPoints'); ul.innerHTML = '';
  for (const p of L.points[lang] || L.points.en) { const li = document.createElement('li'); li.textContent = p; ul.appendChild(li); }
  $('gTry').hidden = !L.level;
  if (L.level) $('gTry').textContent = t('tryIt', { n: L.level });
  showG(G.cur, false);
  renderQuiz();
}
/* quizView: show the moment without arrows, notes or highlights, so the answer isn't on screen */
function showG(i, enter = true, quizView = false) {
  const f = G.F[i];
  G.cur = i; G.quizView = quizView;
  placeG(f);
  for (const k in gtok) if (k !== 'ball') {
    gtok[k].classList.toggle('dim', !quizView && !!f.focus && !f.focus.includes(k));
    gtok[k].classList.toggle('carrier', k === f.carrier);
  }
  drawG(quizView ? null : f, enter);
  const note = $('gNote'); note.innerHTML = '';
  const b = document.createElement('b'); b.textContent = t('stepCap', { n: i + 1 });
  note.append(b, quizView ? t('quizLook') : tx(f.note));
  $('gCounter').textContent = t('stepCount', { n: i + 1, total: G.F.length });
  const s = $('gSteps'); s.innerHTML = '';
  G.F.forEach((fr, j) => {
    const btn = document.createElement('button');
    btn.className = 'step' + (j === i ? ' active' : '');
    btn.textContent = j + 1;
    btn.onclick = () => { pauseG(); if (!G.anim) showG(j); };
    s.appendChild(btn);
  });
  setPlayG();
}
function setPlayG() {
  const last = G.cur >= G.F.length - 1, btn = $('gPlay');
  const k = G.auto ? 'pause' : last ? 'replayLesson' : 'play';
  btn.textContent = t(k);
  btn.title = t(G.auto ? 'pauseTitle' : 'playTitle');
  $('gPrev').disabled = G.anim || G.cur === 0;
  $('gNext').disabled = G.anim || last;
}
/* animate from the current step to the next one; long passes are lifted like on the board */
function stepG(to, then) {
  const A = G.F[G.cur], B = G.F[to], t0 = performance.now();
  const d = dist(A.ball, B.ball), lift = d > 18 ? Math.min(4, d / 8) : 0;
  if (G.quizView) drawG(A, false);
  G.anim = true; setPlayG();
  for (const k in gtok) if (k !== 'ball') gtok[k].classList.remove('carrier');
  const frame = now => {
    const k = Math.min(1, (now - t0) / 1300), e = ease(k);
    placeG(mix(A, B, e), lift ? Math.sin(Math.PI * e) * lift : 0);
    $('gArrows').setAttribute('opacity', Math.max(0, 1 - k * 1.6));
    $('gZones').setAttribute('opacity', Math.max(0, 1 - k * 1.6));
    if (k < 1) { G.raf = requestAnimationFrame(frame); return; }
    G.anim = false;
    showG(to);
    if (then) then();
  };
  G.raf = requestAnimationFrame(frame);
}
const holdFor = f => 2200 + tx(f.note).length * 40;   // time to read the step before moving on
function scheduleG(ms) {
  clearTimeout(G.timer);
  G.timer = setTimeout(() => {
    if (!G.auto) return;
    if (G.cur >= G.F.length - 1) { G.auto = false; setPlayG(); return; }
    stepG(G.cur + 1, () => { if (G.auto) scheduleG(holdFor(G.F[G.cur])); });
  }, ms);
}
function playG() {
  if (G.anim) return;
  if (G.cur >= G.F.length - 1) { showG(0); G.auto = true; setPlayG(); scheduleG(holdFor(G.F[0])); return; }
  if (G.quizView) showG(G.cur);
  G.auto = true; setPlayG(); scheduleG(600);
}
function pauseG() { G.auto = false; clearTimeout(G.timer); if (G.L) setPlayG(); }
function stopLesson() {
  G.auto = false; clearTimeout(G.timer); cancelAnimationFrame(G.raf);
  if (G.anim) { G.anim = false; if (G.L) showG(G.cur); }
}
function nextG() { pauseG(); if (!G.anim && G.cur < G.F.length - 1) stepG(G.cur + 1); }
function prevG() { pauseG(); if (!G.anim && G.cur > 0) showG(G.cur - 1); }

/* ---------- quiz: a lesson counts as done once every question is answered correctly ---------- */
function renderQuiz() {
  const L = G.L, Q = L.quiz || [], S = G.quiz;
  $('gQuiz').hidden = !Q.length;
  if (!Q.length) return;
  const opts = $('gOpts'), why = $('gWhy'), next = $('gQNext'), after = $('gAfter');
  opts.innerHTML = ''; why.hidden = true; next.hidden = true; after.hidden = true;
  $('gQStart').hidden = S.done || S.started;
  if (S.done) {
    $('gQNum').textContent = '';
    $('gQText').textContent = t('lessonDoneText');
    $('gQText').className = 'gQ good';
    after.hidden = false;
    const nextL = LESSONS[LESSONS.indexOf(L) + 1];
    $('gNextLesson').textContent = nextL ? t('nextLesson') : t('allLessons');
    return;
  }
  if (!S.started) {
    $('gQNum').textContent = '';
    $('gQText').textContent = t('quizIntro', { n: Q.length });
    $('gQText').className = 'gQ';
    return;
  }
  const q = Q[S.i];
  $('gQNum').textContent = t('quizN', { i: S.i + 1, n: Q.length });
  $('gQText').textContent = tx(q.q);
  $('gQText').className = 'gQ';
  q.options.forEach((o, j) => {
    const b = document.createElement('button');
    b.className = 'gOpt';
    b.textContent = tx(o);
    if (S.answered && j === q.answer) b.classList.add('right');
    if (S.wrong.includes(j)) { b.classList.add('wrong'); b.disabled = true; }
    if (S.answered) b.disabled = true;
    b.onclick = () => answerQ(j);
    opts.appendChild(b);
  });
  if (S.answered) {
    why.hidden = false;
    why.textContent = '';
    why.append(span('good', t('quizRight') + ' '), tx(q.why));
    next.hidden = false;
    next.textContent = S.i < Q.length - 1 ? t('nextQ') : t('finishLesson');
  } else if (S.wrong.length) {
    why.hidden = false;
    why.textContent = '';
    why.append(span('bad', t('quizWrong')));
  }
  if (q.step != null && !S.answered && !G.anim) { pauseG(); showG(q.step, false, true); }
}
function answerQ(j) {
  const q = G.L.quiz[G.quiz.i];
  if (j === q.answer) {
    G.quiz.answered = true;
    if (q.step != null) { pauseG(); showG(q.step); }   // now show the move itself
  } else G.quiz.wrong.push(j);
  renderQuiz();
}
$('gQNext').onclick = () => {
  const S = G.quiz, Q = G.L.quiz;
  if (S.i < Q.length - 1) { S.i++; S.answered = false; S.wrong = []; }
  else {
    S.done = true;
    const P = guideProg(); P[G.L.id] = 1; store.set(GP_KEY, P);
  }
  renderQuiz();
};
$('gNextLesson').onclick = () => {
  const nextL = LESSONS[LESSONS.indexOf(G.L) + 1];
  if (nextL) openLesson(nextL.id); else showGuide();
};
$('gRetake').onclick = () => { G.quiz = { i: 0, done: false, started: true, answered: false, wrong: [] }; renderQuiz(); };
$('gQStart').onclick = () => { G.quiz.started = true; renderQuiz(); $('gQuiz').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

$('gBack').onclick = showGuide;
/* full screen (js/fullscreen.js): step buttons on the left, playback on the right, lesson notes behind ℹ */
fsSetup($('gBoard'), {
  fsL1: ['gSteps'], fsR1: ['gPlay'], fsR2: ['gPrev', 'gNext'],
  fsM1: [() => document.querySelector('#gLesson .gInfo')], fsStrip: ['gNote'],
});
$('gPlay').onclick = () => { if (G.auto) pauseG(); else playG(); };
$('gNext').onclick = nextG;
$('gPrev').onclick = prevG;
$('gTry').onclick = () => { const n = G.L.level; setMode('challenge'); openLevel(n); };
/* copy the lesson onto the board as an ordinary tactic the user can edit */
$('gToBoard').onclick = () => {
  const L = G.L;
  const tac = normalize({ name: tx(L.title), home: L.home, away: L.away, kits: clone(T.kits),
    hp: roster(L.home), ap: roster(L.away),
    frames: G.F.map(f => ({ h: clone(f.h), a: clone(f.a), ball: f.ball.slice(),
      arrows: f.arrows.map(a => ({ ...a, t: a.t === 'run' ? 'run' : 'pass' })), zones: clone(f.zones), note: tx(f.note) })) });
  setMode('board');
  openTactic(tac, t('opened', { name: tac.name }));
};
document.addEventListener('keydown', e => {
  if (mode !== 'guide' || !G.L || $('gLesson').hidden) return;
  if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space' && !e.target.matches('button')) { e.preventDefault(); $('gPlay').click(); }
  else if (e.key === 'ArrowRight') nextG();
  else if (e.key === 'ArrowLeft') prevG();
  else if (e.key === 'Escape') showGuide();
});
/* re-word the guide after a language change */
function relangG() {
  if (!$('gList').hidden) { showGuide(); return; }
  if (G.L) { stopLesson(); renderLesson(); }
}
