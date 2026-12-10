/* Touchline — analysis view: whole moves step by step, with notes for each line of the team,
   player focus (follow one player through the move) and the analysis layers from layers.js. */

const asvg = $('apitch');
const A = { S: null, F: [], cur: 0, raf: 0, timer: 0, auto: false, anim: false, follow: null };
prefs.alayers = Object.assign({ shape: true, trail: true }, prefs.alayers);
const atok = {};
let aBallBody, aBallShadow;
for (let i = 0; i < 10; i++) el('rect', { x: -3 + i * 11.1, y: -3, width: 11.1, height: 74, class: i % 2 ? 'stripe-b' : 'stripe-a' }, $('aTurf'));
{ const l = $('lines').cloneNode(true); l.removeAttribute('id'); l.setAttribute('class', 'lines'); $('aLines').replaceWith(l); }

/* position names by formation slot (same order as FORMS in board.js) */
const POS = {
  '4-3-3': {
    en: ['Goalkeeper', 'Left-back', 'Left centre-back', 'Right centre-back', 'Right-back', 'Left central midfielder', 'Defensive midfielder', 'Right central midfielder', 'Left winger', 'Striker', 'Right winger'],
    tr: ['Kaleci', 'Sol bek', 'Sol stoper', 'Sağ stoper', 'Sağ bek', 'Sol iç orta saha', 'Defansif orta saha', 'Sağ iç orta saha', 'Sol kanat', 'Santrfor', 'Sağ kanat'] },
  '4-4-2': {
    en: ['Goalkeeper', 'Left-back', 'Left centre-back', 'Right centre-back', 'Right-back', 'Left midfielder', 'Left central midfielder', 'Right central midfielder', 'Right midfielder', 'Striker', 'Striker'],
    tr: ['Kaleci', 'Sol bek', 'Sol stoper', 'Sağ stoper', 'Sağ bek', 'Sol kanat orta saha', 'Sol merkez orta saha', 'Sağ merkez orta saha', 'Sağ kanat orta saha', 'Forvet', 'Forvet'] },
};
const posName = (form, i) => POS[form] ? (POS[form][lang] || POS[form].en)[i] : '';

/* ---------- list ---------- */
function openAnalysis() {
  $('aBoard').dataset.pitch = prefs.pitch;
  if (A.S) renderScenario(); else showAnalyses();
}
function showAnalyses() {
  fsExit();
  stopA(); A.S = null;
  $('aPlay').hidden = true; $('aList').hidden = false;
  const box = $('aCards'); box.innerHTML = '';
  for (const S of ANALYSES) {
    const b = document.createElement('button'); b.className = 'lvl';
    b.title = tx(S.intro);
    b.append(span('n', S.id), span('t', tx(S.title)), span('s', t('anMeta', { n: S.steps.length, p: S.phases.length })));
    b.onclick = () => openScenario(S.id);
    box.appendChild(b);
  }
}

/* ---------- player ---------- */
function openScenario(id) {
  stopA();
  const S = ANALYSES.find(s => s.id === id);
  if (!S) { showAnalyses(); return; }
  A.S = S; A.F = lessonFrames(S); A.cur = 0; A.follow = null;
  /* each step's team shape carries on until a later step changes it */
  let sh = {};
  A.shapes = S.steps.map(s => (sh = { ...sh, ...s.shape },
    { h: sh.h && { label: sh.h, counts: shapeCounts(sh.h) }, a: sh.a && { label: sh.a, counts: shapeCounts(sh.a) } }));
  $('aList').hidden = true; $('aPlay').hidden = false;
  const st = asvg.style;
  st.setProperty('--kit-h', T.kits.h); st.setProperty('--kit-h-ink', inkFor(T.kits.h));
  st.setProperty('--kit-a', T.kits.a); st.setProperty('--kit-a-ink', inkFor(T.kits.a));
  $('aBoard').dataset.pitch = prefs.pitch;
  buildATokens();
  renderScenario();
  window.scrollTo({ top: 0 });
}
function buildATokens() {
  const g = $('aTokens'); g.innerHTML = '';
  for (const k in atok) delete atok[k];
  const an = NUMS[A.S.away], hn = NUMS[A.S.home];
  A.F[0].a.forEach((p, i) => { atok['a' + i] = cTok(g, 'a' + i, 'a', String(an[i]), i === 0); });
  A.F[0].h.forEach((p, i) => { atok['h' + i] = cTok(g, 'h' + i, 'h', String(hn[i]), false); });
  const b = el('g', { class: 'tok' }, g);
  aBallShadow = el('ellipse', { rx: 1.1, ry: .75, cx: .35, cy: .55, fill: 'rgba(0,0,0,.4)' }, b);
  aBallBody = el('g', {}, b);
  el('circle', { r: 1.15, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': .2 }, aBallBody);
  el('path', { d: 'M0,-.5 L.48,-.15 L.3,.4 L-.3,.4 L-.48,-.15 Z', fill: '#1a1a1a' }, aBallBody);
  atok.ball = b;
}
function placeA(f, lift = 0) {
  f.h.forEach((p, i) => atok['h' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  f.a.forEach((p, i) => atok['a' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  atok.ball.setAttribute('transform', `translate(${f.ball[0]} ${f.ball[1]})`);
  aBallBody.setAttribute('transform', `translate(0 ${-lift}) scale(${1 + lift * .12})`);
  aBallShadow.setAttribute('transform', `scale(${1 - lift * .08})`);
  aBallShadow.setAttribute('opacity', 1 - lift * .12);
}
function drawAMarks(f, enter) {
  const ga = $('aArrows'), gz = $('aZones');
  ga.innerHTML = ''; gz.innerHTML = '';
  ga.removeAttribute('opacity'); gz.removeAttribute('opacity');
  f.zones.forEach(z => el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 1.2, class: 'zone' + (enter ? ' enter' : '') }, gz));
  f.arrows.forEach(a => {
    const ball = a.t !== 'run';
    el('line', { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, style: `stroke:${ball ? 'var(--accent)' : 'var(--mark)'}`,
      'stroke-width': .45, 'stroke-dasharray': a.t === 'pass' ? 'none' : a.t === 'lob' ? '2 .7' : '1.2 .9', 'stroke-linecap': 'round',
      'marker-end': `url(#${ball ? 'aHeadPass' : 'aHeadRun'})`, class: enter ? 'enter' : '' }, ga);
  });
}
const phaseIndex = i => { let k = 0; A.S.phases.forEach((p, j) => { if (p.from <= i) k = j; }); return k; };
function renderScenario() {
  $('aName').textContent = tx(A.S.title);
  $('aIntro').textContent = tx(A.S.intro);
  showA(A.cur, false);
}
function showA(i, enter = true) {
  const S = A.S, f = A.F[i];
  A.cur = i;
  placeA(f);
  for (const k in atok) if (k !== 'ball') {
    atok[k].classList.toggle('carrier', k === f.carrier);
    atok[k].classList.toggle('followed', k === A.follow);
  }
  drawAMarks(f, enter);
  drawLayers($('aLayers'), A.F, i, prefs.alayers, A.follow, A.shapes[i]);
  const note = $('aNote'); note.innerHTML = '';
  const b = document.createElement('b'); b.textContent = t('stepCap', { n: i + 1 });
  note.append(b, tx(f.note));
  const pi = phaseIndex(i);
  $('aPhase').textContent = tx(S.phases[pi].name);
  $('aCounter').textContent = t('stepCount', { n: i + 1, total: A.F.length });
  $('aStepN').textContent = t('stepCount', { n: i + 1, total: A.F.length });
  /* timeline grouped by phase */
  const box = $('aPhases'); box.innerHTML = '';
  S.phases.forEach((ph, j) => {
    const end = j < S.phases.length - 1 ? S.phases[j + 1].from : A.F.length;
    const wrap = document.createElement('div'); wrap.className = 'aPhase' + (j === pi ? ' active' : '');
    const steps = document.createElement('div'); steps.className = 'steps';
    for (let s = ph.from; s < end; s++) {
      const btn = document.createElement('button');
      btn.className = 'step' + (s === i ? ' active' : '');
      btn.textContent = s + 1;
      btn.onclick = () => { pauseA(); if (!A.anim) showA(s); };
      steps.appendChild(btn);
    }
    wrap.append(span('', tx(ph.name)), steps);
    box.appendChild(wrap);
  });
  /* what each line of the team is doing */
  const units = S.steps[i].units || {}, dl = $('aUnits'); dl.innerHTML = '';
  for (const [k, key] of [['def', 'unitDef'], ['mid', 'unitMid'], ['att', 'unitAtt'], ['opp', 'unitOpp']]) {
    if (!units[k]) continue;
    const dt = document.createElement('dt'); dt.textContent = t(key);
    const dd = document.createElement('dd'); dd.textContent = tx(units[k]);
    dl.append(dt, dd);
  }
  renderFollow();
  setPlayA();
}
function renderFollow() {
  const S = A.S;
  $('aUnfollow').hidden = !A.follow;
  if (!A.follow) { $('aFollowName').textContent = ''; $('aFollowText').textContent = t('anFollowHint'); return; }
  const side = A.follow[0], i = +A.follow.slice(1), form = side === 'h' ? S.home : S.away;
  $('aFollowName').textContent = t(side === 'h' ? 'anPlayer' : 'anPlayerOpp', { n: NUMS[form][i], pos: posName(form, i) });
  $('aFollowText').textContent = tx((S.roles && S.roles[side] || {})[i]) || t('anNoRole');
}
function setFollow(k) {
  A.follow = A.follow === k ? null : k;
  if (A.follow && !prefs.alayers.trail) { prefs.alayers.trail = true; savePrefs(); syncALayerBtns(); }
  for (const key in atok) if (key !== 'ball') atok[key].classList.toggle('followed', key === A.follow);
  drawLayers($('aLayers'), A.F, A.cur, prefs.alayers, A.follow, A.shapes[A.cur]);
  renderFollow();
}
function setPlayA() {
  const last = A.cur >= A.F.length - 1, btn = $('aPlayBtn');
  const k = A.auto ? 'pause' : last ? 'replayLesson' : 'play';
  btn.textContent = t(k);
  btn.title = t(A.auto ? 'pauseTitle' : 'playTitle');
  $('aPrev').disabled = A.anim || A.cur === 0;
  $('aNext').disabled = A.anim || last;
}
function stepA(to, then) {
  const P = A.F[A.cur], Q = A.F[to], t0 = performance.now();
  const d = dist(P.ball, Q.ball), lift = d > 18 ? Math.min(4, d / 8) : 0;
  A.anim = true; setPlayA();
  $('aLayers').innerHTML = '';
  for (const k in atok) if (k !== 'ball') atok[k].classList.remove('carrier');
  const frame = now => {
    const k = Math.min(1, (now - t0) / 1300), e = ease(k);
    placeA(mix(P, Q, e), lift ? Math.sin(Math.PI * e) * lift : 0);
    $('aArrows').setAttribute('opacity', Math.max(0, 1 - k * 1.6));
    $('aZones').setAttribute('opacity', Math.max(0, 1 - k * 1.6));
    if (k < 1) { A.raf = requestAnimationFrame(frame); return; }
    A.anim = false;
    showA(to);
    if (then) then();
  };
  A.raf = requestAnimationFrame(frame);
}
function scheduleA(ms) {
  clearTimeout(A.timer);
  A.timer = setTimeout(() => {
    if (!A.auto) return;
    if (A.cur >= A.F.length - 1) { A.auto = false; setPlayA(); return; }
    stepA(A.cur + 1, () => { if (A.auto) scheduleA(holdFor(A.F[A.cur])); });
  }, ms);
}
function playA() {
  if (A.anim) return;
  if (A.cur >= A.F.length - 1) { showA(0); A.auto = true; setPlayA(); scheduleA(holdFor(A.F[0])); return; }
  A.auto = true; setPlayA(); scheduleA(600);
}
function pauseA() { A.auto = false; clearTimeout(A.timer); if (A.S) setPlayA(); }
function stopA() {
  A.auto = false; clearTimeout(A.timer); cancelAnimationFrame(A.raf);
  if (A.anim) { A.anim = false; if (A.S) showA(A.cur); }
}
function nextA() { pauseA(); if (!A.anim && A.cur < A.F.length - 1) stepA(A.cur + 1); }
function prevA() { pauseA(); if (!A.anim && A.cur > 0) showA(A.cur - 1); }

function syncALayerBtns() {
  for (const b of document.querySelectorAll('[data-alayer]')) b.setAttribute('aria-pressed', !!prefs.alayers[b.dataset.alayer]);
}
syncALayerBtns();
for (const b of document.querySelectorAll('[data-alayer]')) b.onclick = () => {
  const k = b.dataset.alayer;
  prefs.alayers[k] = !prefs.alayers[k]; savePrefs(); syncALayerBtns();
  if (k === 'trail' && prefs.alayers.trail && !A.follow) toast(t('lyTrailHint'));
  if (A.S && !A.anim) drawLayers($('aLayers'), A.F, A.cur, prefs.alayers, A.follow, A.shapes[A.cur]);
};
asvg.addEventListener('click', e => {
  const tk = e.target.closest('[data-k]');
  if (tk && A.S && !A.anim) setFollow(tk.dataset.k);
});
$('aUnfollow').onclick = () => setFollow(A.follow);
$('aBack').onclick = showAnalyses;
/* full screen (js/fullscreen.js): analysis layers on the left, playback on the right, phases and notes behind ℹ */
fsSetup($('aBoard'), {
  fsL1: ['aLayerBar'], fsR1: ['aPlayBtn'], fsR2: ['aPrev', 'aNext'], fsR3: ['aStepN'],
  fsM1: ['aPhases', () => document.querySelector('#aPlay .gInfo')], fsStrip: ['aNote'],
});
$('aPlayBtn').onclick = () => { if (A.auto) pauseA(); else playA(); };
$('aNext').onclick = nextA;
$('aPrev').onclick = prevA;
$('aToBoard').onclick = () => {
  const S = A.S;
  const tac = normalize({ name: tx(S.title), home: S.home, away: S.away, kits: clone(T.kits),
    hp: roster(S.home), ap: roster(S.away),
    frames: A.F.map(f => ({ h: clone(f.h), a: clone(f.a), ball: f.ball.slice(),
      arrows: f.arrows.map(a => ({ ...a, t: a.t === 'run' ? 'run' : 'pass' })), zones: clone(f.zones), note: tx(f.note) })) });
  setMode('board');
  openTactic(tac, t('opened', { name: tac.name }));
};
document.addEventListener('keydown', e => {
  if (mode !== 'analysis' || !A.S || $('aPlay').hidden) return;
  if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space' && !e.target.matches('button')) { e.preventDefault(); $('aPlayBtn').click(); }
  else if (e.key === 'ArrowRight') nextA();
  else if (e.key === 'ArrowLeft') prevA();
  else if (e.key === 'Escape') { if (A.follow) setFollow(A.follow); else showAnalyses(); }
});
function relangA() {
  if (!$('aList').hidden) { showAnalyses(); return; }
  if (A.S) { stopA(); renderScenario(); }
}
