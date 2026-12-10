/* Touchline — tactics board
   Formations, the editable pitch, step playback, library and share codes. */

const W = 105, H = 68;
const FORMS = {
  '4-3-3':   [[0,.5],[.25,.15],[.22,.38],[.22,.62],[.25,.85],[.55,.25],[.45,.5],[.55,.75],[.85,.15],[.9,.5],[.85,.85]],
  '4-4-2':   [[0,.5],[.25,.15],[.22,.38],[.22,.62],[.25,.85],[.55,.12],[.5,.38],[.5,.62],[.55,.88],[.85,.36],[.85,.64]],
  '4-2-3-1': [[0,.5],[.25,.15],[.22,.38],[.22,.62],[.25,.85],[.44,.38],[.44,.62],[.7,.15],[.7,.5],[.7,.85],[.92,.5]],
  '3-5-2':   [[0,.5],[.22,.25],[.2,.5],[.22,.75],[.55,.08],[.48,.32],[.42,.5],[.48,.68],[.55,.92],[.85,.38],[.85,.62]],
  '5-3-2':   [[0,.5],[.32,.08],[.22,.3],[.2,.5],[.22,.7],[.32,.92],[.55,.25],[.5,.5],[.55,.75],[.85,.38],[.85,.62]],
  '4-1-4-1': [[0,.5],[.25,.15],[.22,.38],[.22,.62],[.25,.85],[.4,.5],[.6,.12],[.58,.38],[.58,.62],[.6,.88],[.9,.5]],
};
const NUMS = {
  '4-3-3':   [1,3,4,5,2,8,6,10,11,9,7],
  '4-4-2':   [1,3,4,5,2,11,8,6,7,10,9],
  '4-2-3-1': [1,3,4,5,2,6,8,11,10,7,9],
  '3-5-2':   [1,4,5,6,3,8,14,10,2,9,11],
  '5-3-2':   [1,3,4,5,6,2,8,14,10,9,11],
  '4-1-4-1': [1,3,4,5,2,6,11,8,10,7,9],
};
const r1 = v => Math.round(v * 10) / 10;
const clone = o => JSON.parse(JSON.stringify(o));
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
function formPos(f, side) {
  return FORMS[f].map(([fx, fy]) => {
    let x = 3.5 + fx * 47, y = 4 + fy * 60;
    if (side === 'a') { x = W - x; y = H - y; }
    return [r1(x), r1(y)];
  });
}
const roster = (form, old = []) => NUMS[form].map((n, i) => ({ num: String(n), name: old[i]?.name || '' }));
function normalize(t) {
  t.home = FORMS[t.home] ? t.home : '4-3-3';
  t.away = FORMS[t.away] ? t.away : '4-4-2';
  t.kits = t.kits || { h: '#e2553a', a: '#a9d2ee' };
  t.hp = t.hp || roster(t.home);
  t.ap = t.ap || roster(t.away);
  t.frames.forEach(f => { f.arrows = f.arrows || []; f.zones = f.zones || []; f.note = f.note || ''; });
  return t;
}
function blankTactic(name) {
  return normalize({ name: name || t('newTactic'), home: '4-3-3', away: '4-4-2',
    frames: [{ h: formPos('4-3-3', 'h'), a: formPos('4-4-2', 'a'), ball: [52.5, 34], arrows: [], zones: [], note: '' }] });
}

/* Sample: a right-side overlap, 4-3-3 against a 4-4-2. */
function sampleTactic() {
  const tac = blankTactic(t('sampleName'));
  t('sampleRoles').split(',').forEach((n, i) => tac.hp[i].name = n);
  const f0 = tac.frames[0];
  f0.h = f0.h.map((p, i) => i === 0 ? [10, 34] : [r1(p[0] + 18), p[1]]);
  f0.a = f0.a.map((p, i) => i === 0 ? p : [r1(p[0] - 4), p[1]]);
  f0.ball = [44.2, 34.8];
  f0.note = t('sample0');
  f0.arrows = [{ x1: 44.5, y1: 36, x2: 51, y2: 45.5, t: 'pass' }];

  const f1 = clone(f0);
  f1.h[7] = [52, 47]; f1.h[4] = [42, 58]; f1.h[10] = [66, 60]; f1.ball = [53.6, 47.4];
  f1.a = f1.a.map((p, i) => i === 0 ? p : [p[0], r1(p[1] + 2)]);
  f1.note = t('sample1');
  f1.arrows = [{ x1: 54, y1: 48.5, x2: 70.5, y2: 56, t: 'pass' }, { x1: 43.5, y1: 59.5, x2: 58, y2: 62, t: 'run' }];

  const f2 = clone(f1);
  f2.h[10] = [72, 56]; f2.ball = [73.6, 56.4]; f2.h[4] = [60, 62]; f2.h[9] = [80, 34]; f2.h[8] = [76, 18]; f2.h[7] = [60, 46];
  f2.a = f2.a.map((p, i) => i === 0 ? p : [p[0], r1(p[1] + 3)]);
  f2.a[1] = [77, 57];
  f2.note = t('sample2');
  f2.arrows = [{ x1: 74, y1: 55, x2: 80, y2: 49.5, t: 'run' }, { x1: 61.5, y1: 63, x2: 86, y2: 63, t: 'run' }];
  f2.zones = [{ x: 82, y: 56.5, w: 16, h: 10 }];

  const f3 = clone(f2);
  f3.h[10] = [80, 48]; f3.h[4] = [88, 62]; f3.ball = [87.2, 60.6]; f3.h[9] = [88, 36]; f3.h[8] = [86, 22]; f3.h[7] = [72, 44];
  f3.a[1] = [80, 51]; f3.a = f3.a.map((p, i) => (i >= 1 && i <= 4) ? [r1(p[0] + 3), p[1]] : p);
  f3.note = t('sample3');
  f3.arrows = [{ x1: 88.5, y1: 59.5, x2: 94, y2: 38.5, t: 'pass' }, { x1: 89.5, y1: 36, x2: 94.5, y2: 36, t: 'run' }];
  f3.zones = [];

  const f4 = clone(f3);
  f4.ball = [95, 37.2]; f4.h[9] = [95, 36]; f4.h[8] = [92, 26]; f4.h[10] = [86, 45];
  f4.note = t('sample4');
  f4.arrows = [];

  tac.frames = [f0, f1, f2, f3, f4];
  return tac;
}

/* ---------- storage (per-browser convenience only) ---------- */
const LIB_KEY = 'touchline.library', DRAFT_KEY = 'touchline.draft', PREF_KEY = 'touchline.prefs';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const lib = () => store.get(LIB_KEY) || {};
const prefs = Object.assign({ pitch: 'grass', broadcast: true, names: true }, store.get(PREF_KEY) || {});
prefs.layers = Object.assign({}, prefs.layers);

/* ---------- state ---------- */
const draft = store.get(DRAFT_KEY);
let T, cur;
try { T = normalize(draft.T); cur = Math.min(draft.cur || 0, T.frames.length - 1); }
catch { T = sampleTactic(); cur = 0; }
let tool = 'move';
let playing = null;
let drag = null, drawing = null, selected = null;
let undoStack = [], redoStack = [];

const $ = id => document.getElementById(id);
const svg = $('pitch'), board = $('board'), NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

/* ---------- history ---------- */
const snap = () => JSON.stringify({ T, cur });
function commit(before) {
  if (before === snap()) return;
  undoStack.push(before); if (undoStack.length > 120) undoStack.shift();
  redoStack = []; updateUndo();
}
function mutate(fn) { const b = snap(); fn(); commit(b); }
function restore(s) { const o = JSON.parse(s); T = normalize(o.T); cur = o.cur; selected = null; buildTokens(); render(); }
function undo() { if (!undoStack.length) return; stopPlayback(); redoStack.push(snap()); restore(undoStack.pop()); updateUndo(); }
function redo() { if (!redoStack.length) return; stopPlayback(); undoStack.push(snap()); restore(redoStack.pop()); updateUndo(); }
function updateUndo() { $('undoBtn').disabled = !undoStack.length; $('redoBtn').disabled = !redoStack.length; }

/* ---------- kits ---------- */
function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#10202a' : '#ffffff';
}
function applyKits() {
  const s = svg.style;
  s.setProperty('--kit-h', T.kits.h); s.setProperty('--kit-h-ink', inkFor(T.kits.h));
  s.setProperty('--kit-a', T.kits.a); s.setProperty('--kit-a-ink', inkFor(T.kits.a));
  $('homeKit').value = T.kits.h; $('awayKit').value = T.kits.a;
}

/* turf stripes */
for (let i = 0; i < 10; i++) el('rect', { x: -3 + i * 11.1, y: -3, width: 11.1, height: 74, class: i % 2 ? 'stripe-b' : 'stripe-a' }, $('turf'));

/* ---------- tokens: built once, positions updated per frame ---------- */
const tokens = {};
let ballBody, ballShadow;
function buildTokens() {
  const g = $('tokens'); g.innerHTML = '';
  const mk = (key, side, gk, p) => {
    const t = el('g', { class: 'tok', 'data-k': key }, g);
    el('circle', { r: 2.3, class: 'hit', fill: 'transparent' }, t); // grows on touch screens (CSS)
    el('circle', { r: 2.45, fill: 'rgba(0,0,0,.3)', cx: .4, cy: .55 }, t);
    el('circle', { r: 2.4, class: 'carry-ring' }, t);
    el('circle', { r: 3.1, class: 'ring sel-ring' }, t);
    const fill = gk ? (side === 'h' ? '#f2c94c' : '#4cc38a') : `var(--kit-${side})`;
    const ink = gk ? '#1a1a10' : `var(--kit-${side}-ink)`;
    el('circle', { r: 2.3, style: `fill:${fill}`, stroke: 'rgba(0,0,0,.35)', 'stroke-width': .2 }, t);
    el('circle', { r: 1.75, fill: 'none', stroke: 'rgba(255,255,255,.22)', 'stroke-width': .15 }, t);
    const tx = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', style: `fill:${ink}`,
      'font-size': 2.3, 'font-family': 'Barlow Condensed, Arial Narrow, sans-serif', 'font-weight': 600, y: .1 }, t);
    tx.textContent = p.num;
    if (p.name && $('showNames').checked) {
      const nm = el('text', { class: 'pname', 'text-anchor': 'middle', y: 4.4 }, t);
      nm.textContent = p.name;
    }
    if (selected === key) t.classList.add('sel');
    tokens[key] = t;
  };
  T.ap.forEach((p, i) => mk('a' + i, 'a', i === 0, p));
  T.hp.forEach((p, i) => mk('h' + i, 'h', i === 0, p));
  const b = el('g', { class: 'tok', 'data-k': 'ball' }, g);
  el('circle', { r: 1.2, class: 'hit hit-ball', fill: 'transparent' }, b);
  ballShadow = el('ellipse', { rx: 1.1, ry: .75, cx: .35, cy: .55, fill: 'rgba(0,0,0,.4)' }, b);
  ballBody = el('g', {}, b);
  el('circle', { r: 1.15, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': .2 }, ballBody);
  el('path', { d: 'M0,-.5 L.48,-.15 L.3,.4 L-.3,.4 L-.48,-.15 Z', fill: '#1a1a1a' }, ballBody);
  tokens.ball = b;
}
function placeTokens(f, lift = 0) {
  const show = $('showAway').checked;
  f.h.forEach((p, i) => tokens['h' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`));
  f.a.forEach((p, i) => {
    tokens['a' + i].setAttribute('transform', `translate(${p[0]} ${p[1]})`);
    tokens['a' + i].style.display = show ? '' : 'none';
  });
  tokens.ball.setAttribute('transform', `translate(${f.ball[0]} ${f.ball[1]})`);
  ballBody.setAttribute('transform', `translate(0 ${-lift}) scale(${1 + lift * .12})`);
  ballShadow.setAttribute('transform', `scale(${1 - lift * .08})`);
  ballShadow.setAttribute('opacity', 1 - lift * .12);
  // ball carrier: nearest player touching the ball
  let best = null, bd = 3.4;
  if (lift < .4) for (const side of show ? ['h', 'a'] : ['h']) f[side].forEach((p, i) => {
    const d = dist(p, f.ball); if (d < bd) { bd = d; best = side + i; }
  });
  for (const k in tokens) if (k !== 'ball') tokens[k].classList.toggle('carrier', k === best);
}
function drawGhost() {
  const g = $('ghost'); g.innerHTML = '';
  if (!$('showGhost').checked || playing || cur === 0) return;
  const prev = T.frames[cur - 1], now = T.frames[cur];
  const sides = ['h', ...($('showAway').checked ? ['a'] : [])];
  for (const side of sides) prev[side].forEach((p, i) => {
    const q = now[side][i];
    if (dist(p, q) < .6) return;
    const col = `var(--kit-${side})`;
    el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], style: `stroke:${col}`, 'stroke-width': .3, 'stroke-dasharray': '.6 .8', opacity: .75 }, g);
    el('circle', { cx: p[0], cy: p[1], r: 2.1, style: `fill:${col}`, opacity: .28 }, g);
  });
  const pb = prev.ball, nb = now.ball;
  if (dist(pb, nb) > .6) {
    el('line', { x1: pb[0], y1: pb[1], x2: nb[0], y2: nb[1], stroke: '#ffffff', 'stroke-width': .25, 'stroke-dasharray': '.4 .6', opacity: .6 }, g);
    el('circle', { cx: pb[0], cy: pb[1], r: 1, fill: '#ffffff', opacity: .3 }, g);
  }
}
function arrowEl(a, g, enter) {
  const pass = a.t === 'pass';
  return el('line', { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, style: `stroke:${pass ? 'var(--accent)' : 'var(--mark)'}`,
    'stroke-width': .45, 'stroke-dasharray': pass ? 'none' : '1.2 .9', 'stroke-linecap': 'round',
    'marker-end': `url(#${pass ? 'headPass' : 'headRun'})`, class: enter ? 'enter' : '' }, g);
}
function zoneEl(z, g, enter) {
  return el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 1.2, class: 'zone' + (enter ? ' enter' : '') }, g);
}
function drawMarks(f, enter = false, opacity = 1) {
  const ga = $('arrows'), gz = $('zones');
  ga.innerHTML = ''; gz.innerHTML = '';
  ga.setAttribute('opacity', opacity); gz.setAttribute('opacity', opacity);
  f.arrows.forEach(a => arrowEl(a, ga, enter));
  f.zones.forEach(z => zoneEl(z, gz, enter));
}

/* ---------- UI render ---------- */
function render() {
  const f = T.frames[cur];
  applyKits();
  placeTokens(f);
  drawGhost();
  drawMarks(f);
  drawBoardLayers();
  $('trails').innerHTML = '';
  $('tacticName').value = T.name;
  $('homeForm').value = T.home; $('awayForm').value = T.away;
  $('note').value = f.note || '';
  $('counter').textContent = t('stepCount', { n: cur + 1, total: T.frames.length });
  updateFsNav();
  $('progressBar').style.width = T.frames.length > 1 ? `${cur / (T.frames.length - 1) * 100}%` : '0%';
  $('delStep').disabled = T.frames.length < 2;
  const s = $('steps'); s.innerHTML = '';
  T.frames.forEach((fr, i) => {
    const b = document.createElement('button');
    b.className = 'step' + (i === cur ? ' active' : '') + (fr.note ? ' has-note' : '');
    b.textContent = i + 1;
    b.title = fr.note || t('stepN', { n: i + 1 });
    b.onclick = () => { stopPlayback(); cur = i; render(); };
    s.appendChild(b);
  });
  $('caption').hidden = true;
  renderInspector();
  saveDraft();
}
function renderLibrary(selectName) {
  const sel = $('library'), L = lib();
  sel.innerHTML = '';
  const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
  add('', t('openPh'));
  add('__sample', t('example', { name: t('sampleName') }));
  Object.keys(L).sort().forEach(n => add(n, n));
  sel.value = selectName && L[selectName] ? selectName : '';
}
function saveDraft() { store.set(DRAFT_KEY, { T, cur }); }
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- player inspector ---------- */
function select(key) {
  if (selected && tokens[selected]) tokens[selected].classList.remove('sel');
  selected = key && key !== 'ball' ? key : null;
  if (selected) tokens[selected].classList.add('sel');
  renderInspector();
  drawBoardLayers();
}
function renderInspector() {
  const box = $('inspector');
  if (!selected) { box.hidden = true; return; }
  const p = (selected[0] === 'h' ? T.hp : T.ap)[+selected.slice(1)];
  $('pTeam').textContent = t(selected[0] === 'h' ? 'homePlayer' : 'awayPlayer');
  if (document.activeElement !== $('pNum')) $('pNum').value = p.num;
  if (document.activeElement !== $('pName')) $('pName').value = p.name;
  box.hidden = false;
}
let editBefore = null;
for (const id of ['pNum', 'pName']) {
  $(id).addEventListener('focus', () => { editBefore = snap(); });
  $(id).addEventListener('input', e => {
    if (!selected) return;
    const p = (selected[0] === 'h' ? T.hp : T.ap)[+selected.slice(1)];
    p[id === 'pNum' ? 'num' : 'name'] = e.target.value.trim();
    buildTokens(); placeTokens(T.frames[cur]); saveDraft();
  });
  $(id).addEventListener('change', () => { if (editBefore) commit(editBefore); editBefore = null; });
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.target.blur(); select(null); } });
}
$('pDone').onclick = () => select(null);

/* ---------- pointer: drag + draw ---------- */
function pt(e) {
  let q;
  if (board.classList.contains('fs-rot')) {
    // the board is turned 90° by CSS (iPhone full screen held upright): map the touch back by hand,
    // since browsers disagree on whether getScreenCTM includes CSS transforms on HTML ancestors
    const r = svg.getBoundingClientRect(), lw = r.height, lh = r.width;
    const lx = e.clientY - r.top, ly = r.right - e.clientX;
    const s = Math.min(lw / 111, lh / 74);
    q = { x: -3 + (lx - (lw - 111 * s) / 2) / s, y: -3 + (ly - (lh - 74 * s) / 2) / s };
  } else {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    q = p.matrixTransform(svg.getScreenCTM().inverse());
  }
  return [r1(Math.max(-2, Math.min(W + 2, q.x))), r1(Math.max(-2, Math.min(H + 2, q.y)))];
}
svg.addEventListener('pointerdown', e => {
  if (playing) { if (playing.paused) toast(t('pressStop')); return; }
  if (tool === 'move') {
    const t = e.target.closest('.tok');
    if (!t) { select(null); return; }
    drag = { k: t.dataset.k, before: snap(), start: pt(e), moved: false };
    t.parentNode.appendChild(t); // bring to front
  } else {
    const [x, y] = pt(e);
    if (tool === 'zone') {
      drawing = { kind: 'zone', x0: x, y0: y, z: { x, y, w: 0, h: 0 } };
      drawing.node = zoneEl(drawing.z, $('zones'));
    } else {
      drawing = { kind: 'arrow', a: { x1: x, y1: y, x2: x, y2: y, t: tool } };
      drawing.node = arrowEl(drawing.a, $('arrows'));
    }
  }
  e.preventDefault();
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', e => {
  if (drag) {
    const p = pt(e), f = T.frames[cur];
    if (!drag.moved && dist(p, drag.start) < .8) return;
    drag.moved = true;
    if (drag.k === 'ball') f.ball = p; else f[drag.k[0]][+drag.k.slice(1)] = p;
    placeTokens(f); drawGhost(); drawBoardLayers();
  } else if (drawing) {
    const [x, y] = pt(e);
    if (drawing.kind === 'zone') {
      const z = drawing.z;
      z.x = Math.min(x, drawing.x0); z.y = Math.min(y, drawing.y0);
      z.w = r1(Math.abs(x - drawing.x0)); z.h = r1(Math.abs(y - drawing.y0));
      for (const k of ['x', 'y']) drawing.node.setAttribute(k, z[k]);
      drawing.node.setAttribute('width', z.w); drawing.node.setAttribute('height', z.h);
    } else {
      drawing.a.x2 = x; drawing.a.y2 = y;
      drawing.node.setAttribute('x2', x); drawing.node.setAttribute('y2', y);
    }
  }
});
const endPointer = () => {
  if (drag) {
    if (drag.moved) { commit(drag.before); saveDraft(); select(drag.k); }
    else select(drag.k === selected ? null : drag.k);
    drag = null;
  }
  if (drawing) {
    const d = drawing; drawing = null;
    mutate(() => {
      if (d.kind === 'zone') { if (d.z.w > 2 && d.z.h > 2) T.frames[cur].zones.push(d.z); }
      else if (Math.hypot(d.a.x2 - d.a.x1, d.a.y2 - d.a.y1) > 2) T.frames[cur].arrows.push(d.a);
    });
    render();
  }
};
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);

/* ---------- tools ---------- */
function setTool(t) {
  tool = t;
  for (const [id, v] of [['toolMove', 'move'], ['toolRun', 'run'], ['toolPass', 'pass'], ['toolZone', 'zone']])
    $(id).setAttribute('aria-pressed', t === v);
  svg.setAttribute('class', t === 'move' ? 'tool-move' : 'tool-draw');
  if (t !== 'move') select(null);
}
$('toolMove').onclick = () => setTool('move');
$('toolRun').onclick = () => setTool('run');
$('toolPass').onclick = () => setTool('pass');
$('toolZone').onclick = () => setTool('zone');
$('clearDraw').onclick = () => { mutate(() => { T.frames[cur].arrows = []; T.frames[cur].zones = []; }); render(); };
$('undoBtn').onclick = undo;
$('redoBtn').onclick = redo;

/* formations + kits */
for (const id of ['homeForm', 'awayForm']) {
  Object.keys(FORMS).forEach(f => { const o = document.createElement('option'); o.value = o.textContent = f; $(id).appendChild(o); });
}
$('homeForm').onchange = e => {
  stopPlayback();
  mutate(() => { T.home = e.target.value; T.frames[cur].h = formPos(T.home, 'h'); T.hp = roster(T.home, T.hp); });
  buildTokens(); render(); toast(t('homeSet', { f: T.home, n: cur + 1 }));
};
$('awayForm').onchange = e => {
  stopPlayback();
  mutate(() => { T.away = e.target.value; T.frames[cur].a = formPos(T.away, 'a'); T.ap = roster(T.away, T.ap); });
  buildTokens(); render(); toast(t('awaySet', { f: T.away, n: cur + 1 }));
};
for (const [id, side] of [['homeKit', 'h'], ['awayKit', 'a']]) {
  let before = null;
  $(id).addEventListener('focus', () => { before = snap(); });
  $(id).addEventListener('input', e => { T.kits[side] = e.target.value; applyKits(); });
  $(id).addEventListener('change', e => { T.kits[side] = e.target.value; applyKits(); if (before) commit(before); before = snap(); saveDraft(); });
}

/* view options */
function savePrefs() { store.set(PREF_KEY, prefs); }

/* analysis layers on your own tactic; the trail follows the selected player */
function drawBoardLayers() {
  if (playing) { $('layers').innerHTML = ''; return; }
  const shapes = { h: { label: T.home, slots: formationSlots(T.home) }, a: { label: T.away, slots: formationSlots(T.away) } };
  drawLayers($('layers'), T.frames, cur, prefs.layers, selected, shapes);
}
for (const b of document.querySelectorAll('#boardLayers [data-layer]')) {
  b.setAttribute('aria-pressed', !!prefs.layers[b.dataset.layer]);
  b.onclick = () => {
    const k = b.dataset.layer;
    prefs.layers[k] = !prefs.layers[k]; savePrefs();
    b.setAttribute('aria-pressed', prefs.layers[k]);
    if (k === 'trail' && prefs.layers.trail && !selected) toast(t('lyTrailHint'));
    drawBoardLayers();
  };
}
$('pitchTheme').value = prefs.pitch; board.dataset.pitch = prefs.pitch;
$('pitchTheme').onchange = e => { prefs.pitch = board.dataset.pitch = e.target.value; savePrefs(); };
$('broadcast').checked = prefs.broadcast;
$('broadcast').onchange = e => { prefs.broadcast = e.target.checked; savePrefs(); if (playing) board.classList.toggle('broadcast', prefs.broadcast); };
$('showNames').checked = prefs.names;
$('showNames').onchange = e => { prefs.names = e.target.checked; savePrefs(); buildTokens(); placeTokens(T.frames[cur]); };
$('showAway').onchange = () => { placeTokens(T.frames[cur]); drawGhost(); };
$('showGhost').onchange = drawGhost;
/* full screen: the real API where it exists (and lock to landscape on phones that allow it);
   iPhone Safari has no element full screen, so fall back to a fixed overlay that fills the viewport */
const portrait = matchMedia('(orientation: portrait)');
function syncFsRot() { board.classList.toggle('fs-rot', board.classList.contains('pseudo-fs') && portrait.matches); }
portrait.addEventListener?.('change', syncFsRot);
function setPseudoFs(on) {
  board.classList.toggle('pseudo-fs', on);
  document.documentElement.classList.toggle('fs-lock', on);
  syncFsRot(); // held upright: turn the pitch sideways so it fills the screen like a landscape view
  setFsUI(on);
}

/* In full screen the pitch sits between two rails: tools on the left, playback and steps on the right,
   everything else behind the ⚙ menu. The real controls are moved in (not copied), so their handlers and
   pressed/disabled states keep working, and put back where they came from on exit. */
const fsMoved = [];
function portal(node, target) {
  const ph = document.createComment('fs');
  node.before(ph); target.appendChild(node); fsMoved.push([node, ph]);
}
function setFsUI(on) {
  if (on === board.classList.contains('fs')) return;
  board.classList.toggle('fs', on);
  if (on) {
    for (const id of ['toolMove', 'toolRun', 'toolPass', 'toolZone', 'clearDraw']) portal($(id), $('fsTools'));
    portal($('undoBtn'), $('fsUndo')); portal($('redoBtn'), $('fsUndo'));
    portal($('playBtn'), $('fsPlay')); portal($('stopBtn'), $('fsPlay'));
    portal($('addStep'), $('fsAdd'));
    const groups = document.querySelectorAll('#editorView > .toolbar > .group');
    for (const g of [groups[1], groups[2], $('boardLayers')]) portal(g, $('fsMenuGroups'));
    for (const n of [$('speed'), $('loop').closest('label'), $('broadcast').closest('label')]) portal(n, $('fsPlayOpts'));
    portal($('note'), $('fsStepOpts')); portal($('delStep'), $('fsStepOpts'));
    portal($('inspector'), board); portal($('toast'), board); // so they show inside the full-screen element
  } else {
    while (fsMoved.length) { const [n, ph] = fsMoved.pop(); ph.replaceWith(n); }
    setFsMenu(false);
  }
  updateFsNav();
}
function setFsMenu(open) { $('fsMenu').hidden = !open; $('fsMenuBtn').setAttribute('aria-expanded', open); }
function updateFsNav(i = cur) {
  $('fsCount').textContent = `${i + 1}/${T.frames.length}`;
  $('fsPrev').disabled = i === 0; $('fsNext').disabled = i === T.frames.length - 1;
}
$('fsPrev').onclick = () => { if (cur > 0) { stopPlayback(); cur--; render(); } };
$('fsNext').onclick = () => { if (cur < T.frames.length - 1) { stopPlayback(); cur++; render(); } };
$('fsMenuBtn').onclick = () => setFsMenu($('fsMenu').hidden);
$('fsMenuClose').onclick = () => setFsMenu(false);
$('fsExit').onclick = () => $('fsBtn').click();
$('fsBtn').onclick = () => {
  if (board.classList.contains('pseudo-fs')) { setPseudoFs(false); return; }
  if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
  const p = board.requestFullscreen?.();
  if (!p) { setPseudoFs(true); return; }
  p.then(() => { if (matchMedia('(pointer: coarse)').matches) screen.orientation?.lock?.('landscape').catch(() => {}); })
   .catch(() => setPseudoFs(true));
};
document.addEventListener('fullscreenchange', () => {
  setFsUI(document.fullscreenElement === board);
  if (!document.fullscreenElement) screen.orientation?.unlock?.();
});

/* steps */
$('addStep').onclick = () => {
  stopPlayback();
  mutate(() => { const f = clone(T.frames[cur]); f.arrows = []; f.zones = []; f.note = ''; T.frames.splice(cur + 1, 0, f); cur++; });
  render(); toast(t('stepAdded', { n: cur + 1 }));
};
$('delStep').onclick = () => {
  if (T.frames.length < 2) return;
  stopPlayback(); mutate(() => { T.frames.splice(cur, 1); cur = Math.max(0, cur - 1); }); render();
};
let noteBefore = null;
$('note').addEventListener('focus', () => { noteBefore = snap(); });
$('note').oninput = e => { T.frames[cur].note = e.target.value; saveDraft(); };
$('note').addEventListener('change', () => { if (noteBefore) commit(noteBefore); noteBefore = null; render(); });
let nameBefore = null;
$('tacticName').addEventListener('focus', () => { nameBefore = snap(); });
$('tacticName').oninput = e => { T.name = e.target.value; saveDraft(); };
$('tacticName').addEventListener('change', () => { if (nameBefore) commit(nameBefore); nameBefore = null; });

/* ---------- playback ---------- */
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function mix(A, B, t) {
  return { h: A.h.map((p, i) => lerp(p, B.h[i], t)), a: A.a.map((p, i) => lerp(p, B.a[i], t)), ball: lerp(A.ball, B.ball, t) };
}
function drawTrails(A, M) {
  const g = $('trails'); g.innerHTML = ''; g.style.opacity = 1;
  const sides = ['h', ...($('showAway').checked ? ['a'] : [])];
  for (const side of sides) A[side].forEach((p, i) => {
    if (dist(p, M[side][i]) < .8) return;
    el('line', { x1: p[0], y1: p[1], x2: M[side][i][0], y2: M[side][i][1], style: `stroke:var(--kit-${side})`,
      'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .22 }, g);
  });
  if (dist(A.ball, M.ball) > .8)
    el('line', { x1: A.ball[0], y1: A.ball[1], x2: M.ball[0], y2: M.ball[1], stroke: '#ffffff', 'stroke-width': .5, 'stroke-linecap': 'round', opacity: .5 }, g);
}
function showCaption(i) {
  const c = $('caption'), note = T.frames[i].note;
  c.hidden = true;
  if (!note) return;
  c.innerHTML = '';
  const b = document.createElement('b'); b.textContent = t('stepCap', { n: i + 1 });
  c.append(b, note);
  void c.offsetWidth; c.hidden = false;
}
function markPlaying(i, frac = 0) {
  [...$('steps').children].forEach((b, j) => b.classList.toggle('active', j === i));
  $('counter').textContent = t('stepCount', { n: i + 1, total: T.frames.length });
  updateFsNav(i);
  $('progressBar').style.width = `${(i + frac) / (T.frames.length - 1) * 100}%`;
}
function showStep(i) { placeTokens(T.frames[i]); drawMarks(T.frames[i], true); showCaption(i); markPlaying(i); }
/* playback state: null when editing; otherwise { seg, phase, ms, last, raf, paused } */
const MOVE = 1400, HOLD = 650, END_HOLD = 1600;
function setPlayUI() {
  const btn = $('playBtn');
  const k = !playing ? 'play' : playing.paused ? 'resume' : 'pause';
  btn.textContent = t(k); btn.title = t(k + 'Title');
  $('stopBtn').hidden = !playing;
}
function tick(now) {
  const P = playing;
  if (!P || P.paused) return;
  const F = T.frames, last = F.length - 1;
  const speed = +$('speed').value;
  if (P.last === null) P.last = now;
  P.ms += (now - P.last) * speed; P.last = now;
  if (P.phase === 'hold') {
    if (P.ms >= (P.seg >= last ? END_HOLD : HOLD)) {
      if (P.seg >= last) {
        if ($('loop').checked) { P.seg = 0; P.ms = 0; showStep(0); }
        else { stopPlayback(); return; }   // stays on the last step
      } else { P.phase = 'move'; P.ms = 0; }
    }
  } else {
    const t = Math.min(1, P.ms / MOVE), e = ease(t);
    const A = F[P.seg], B = F[P.seg + 1], M = mix(A, B, e);
    const d = dist(A.ball, B.ball);
    const lift = d > 18 ? Math.sin(Math.PI * e) * Math.min(4, d / 8) : 0; // long passes travel in the air
    placeTokens(M, lift);
    drawTrails(A, M);
    $('arrows').setAttribute('opacity', Math.max(0, 1 - t * 1.6));
    $('zones').setAttribute('opacity', Math.max(0, 1 - t * 1.6));
    $('progressBar').style.width = `${(P.seg + e) / last * 100}%`;
    P.t = t;
    if (t >= 1) {
      P.seg++; P.phase = 'hold'; P.ms = 0; P.t = 0;
      $('trails').style.opacity = 0;
      showStep(P.seg);
    }
  }
  P.raf = requestAnimationFrame(tick);
}
function play() {
  if (T.frames.length < 2) { toast(t('needTwoSteps')); return; }
  setTool('move'); select(null);
  $('ghost').innerHTML = '';
  $('layers').innerHTML = '';
  board.classList.toggle('broadcast', $('broadcast').checked);
  const from = cur < T.frames.length - 1 ? cur : 0;   // start from the step you are on
  playing = { seg: from, phase: 'hold', ms: 0, t: 0, last: null, raf: 0, paused: false };
  showStep(from);
  setPlayUI();
  playing.raf = requestAnimationFrame(tick);
}
function pause() {
  if (!playing || playing.paused) return;
  cancelAnimationFrame(playing.raf);
  playing.paused = true;
  setPlayUI();
  toast(t('paused'));
}
function resume() {
  if (!playing || !playing.paused) return;
  playing.paused = false; playing.last = null;
  setPlayUI();
  playing.raf = requestAnimationFrame(tick);
}
/* Leave playback and edit the step the move had reached (never jumps back to step 1). */
function stopPlayback() {
  if (!playing) return;
  cancelAnimationFrame(playing.raf);
  const P = playing; playing = null;
  cur = Math.min(T.frames.length - 1, P.seg + (P.phase === 'move' && P.t >= .5 ? 1 : 0));
  board.classList.remove('broadcast');
  setPlayUI();
  render();
}
function togglePlay() { if (!playing) play(); else if (playing.paused) resume(); else pause(); }
$('playBtn').onclick = togglePlay;
$('stopBtn').onclick = stopPlayback;

/* ---------- library ---------- */
$('saveBtn').onclick = () => {
  const name = (T.name || '').trim() || t('untitled');
  T.name = name;
  const L = lib(); L[name] = clone(T);
  if (store.set(LIB_KEY, L)) { renderLibrary(name); toast(t('saved', { name })); }
  else toast(t('saveBlocked'));
};
function openTactic(t, msg) {
  stopPlayback();
  mutate(() => { T = normalize(t); cur = 0; });
  selected = null; buildTokens(); render(); toast(msg);
}
$('library').onchange = e => {
  const v = e.target.value; if (!v) return;
  const tac = v === '__sample' ? sampleTactic() : clone(lib()[v]);
  openTactic(tac, t('opened', { name: tac.name }));
};
$('newBtn').onclick = () => { openTactic(blankTactic(t('newTactic')), t('newTactic')); renderLibrary(); $('tacticName').select(); };
function onDelete() {
  const name = $('library').value, L = lib();
  if (!name || !L[name]) { toast(t('pickSaved')); return; }
  const wrap = $('delWrap');
  wrap.innerHTML = '<span class="confirm"><span id="delQ"></span><button id="yesDel"></button><button id="noDel"></button></span>';
  $('delQ').textContent = t('deleteQ', { name });
  $('yesDel').textContent = t('delete'); $('noDel').textContent = t('keep');
  const back = () => { wrap.innerHTML = '<button id="delBtn" data-i18n="delete"></button>'; $('delBtn').textContent = t('delete'); $('delBtn').onclick = onDelete; };
  $('yesDel').onclick = () => { delete L[name]; store.set(LIB_KEY, L); renderLibrary(); back(); toast(t('deleted', { name })); };
  $('noDel').onclick = back;
}
$('delBtn').onclick = onDelete;

/* ---------- share codes ---------- */
const encode = t => 'TL1.' + btoa(unescape(encodeURIComponent(JSON.stringify(t))));
function decode(s) {
  s = s.trim().replace(/\s+/g, '');
  if (!s.startsWith('TL1.')) throw new Error('prefix');
  const t = JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))));
  if (!Array.isArray(t.frames) || !t.frames.length || t.frames.some(f => f.h?.length !== 11 || f.a?.length !== 11 || !f.ball)) throw new Error('shape');
  return t;
}
$('shareBtn').onclick = () => {
  const p = $('sharePanel');
  p.hidden = !p.hidden;
  if (!p.hidden) $('shareCode').value = encode(T);
};
$('closeShare').onclick = () => { $('sharePanel').hidden = true; };
$('copyCode').onclick = () => {
  const ta = $('shareCode'); ta.value = encode(T);
  const fallback = () => { ta.focus(); ta.select(); toast(t('codeSelected')); };
  try { navigator.clipboard.writeText(ta.value).then(() => toast(t('codeCopied')), fallback); } catch { fallback(); }
};
$('loadCode').onclick = () => {
  try {
    const tac = decode($('importCode').value);
    openTactic(tac, t('opened', { name: tac.name || t('sharedTactic') }));
    $('importCode').value = ''; $('sharePanel').hidden = true;
  } catch { toast(t('badCode')); }
};

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if (mode !== 'board') return;
  const typing = e.target.matches('input, select, textarea');
  if ((e.ctrlKey || e.metaKey) && !typing) {
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    return;
  }
  if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight' && cur < T.frames.length - 1) { stopPlayback(); cur++; render(); }
  else if (e.key === 'ArrowLeft' && cur > 0) { stopPlayback(); cur--; render(); }
  else if (e.key === 'Escape') { if (!$('fsMenu').hidden) setFsMenu(false); else if (board.classList.contains('pseudo-fs')) setPseudoFs(false); else if (playing) stopPlayback(); else select(null); }
  else if (k === 'n') $('addStep').click();
  else if (k === 'm') setTool('move');
  else if (k === 'r') setTool('run');
  else if (k === 'p') setTool('pass');
  else if (k === 'z') setTool('zone');
  else if (k === 'f') $('fsBtn').click();
});
