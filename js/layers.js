/* Touchline — analysis layers drawn over a sequence of frames: team shape, pass network,
   compactness, numbers around the ball and one player's trail. Used by the board and the Analysis view.
   A frame is { h: 11 × [x, y], a: 11 × [x, y], ball: [x, y] }; index 0 of each team is the goalkeeper. */

const LAYER_KEYS = ['shape', 'passes', 'compact', 'numbers', 'trail'];

/* the player touching the ball, e.g. 'h3', or null when the ball is loose or in the air */
function carrierOf(f) {
  let best = null, bd = 3.4;
  for (const side of ['h', 'a']) f[side].forEach((p, i) => { const d = dist(p, f.ball); if (d < bd) { bd = d; best = side + i; } });
  return best;
}
/* Team shape. A shape is { label, counts } or { label, slots }.
   counts ('2-3-5'): the outfield players sorted from their own goal forwards and split 2 / 3 / 5. Analysed moves use this,
   with each step saying which shape the team is in. slots: fixed groups of formation slots. The board uses this, so the
   lines show how the formation's own units bend and stretch. */
const shapeCounts = label => label.split('-').map(Number);
const formationSlots = form => { let k = 1; return shapeCounts(form).map(n => Array.from({ length: n }, () => k++)); };
function shapeGroups(team, side, spec) {
  if (spec.slots) return spec.slots.map(g => g.map(i => team[i]));
  const out = team.slice(1).sort((p, q) => side === 'h' ? p[0] - q[0] : q[0] - p[0]);
  let k = 0;
  return spec.counts.map(n => out.slice(k, k += n));
}

function drawLayers(g, frames, cur, on, follow, shapes) {
  g.innerHTML = '';
  const f = frames[cur];
  if (!f) return;
  if (on.compact) for (const side of ['h', 'a']) {
    const pts = f[side].slice(1), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 1.5, class: 'ly-box', style: `stroke:var(--kit-${side});fill:var(--kit-${side})` }, g);
    el('text', { x: (x0 + x1) / 2, y: side === 'h' ? Math.max(1.2, y0 - 1) : Math.min(67.6, y1 + 2.2), 'text-anchor': 'middle', class: 'ly-t' }, g)
      .textContent = t('lyBox', { d: Math.round(x1 - x0), w: Math.round(y1 - y0) });
  }
  if (on.shape && shapes) for (const side of ['h', 'a']) {
    const spec = shapes[side];
    if (!spec) continue;
    for (const L of shapeGroups(f[side], side, spec)) if (L.length > 1) {
      const s = L.slice().sort((p, q) => p[1] - q[1]);
      el('polyline', { points: s.map(p => p.join(',')).join(' '), class: 'ly-shape', style: `stroke:var(--kit-${side})` }, g);
    }
    const mx = f[side].slice(1).reduce((s, p) => s + p[0], 0) / 10;
    el('text', { x: mx, y: side === 'h' ? -.8 : 70.3, 'text-anchor': 'middle', class: 'ly-t ly-form', style: `fill:var(--kit-${side})` }, g)
      .textContent = spec.label;
  }
  if (on.passes) {
    let n = 0;
    for (let i = 1; i <= cur; i++) {
      const A = frames[i - 1], B = frames[i], c0 = carrierOf(A), c1 = carrierOf(B);
      if (!c0 || !c1 || c0[0] !== c1[0]) continue;
      if (c0 !== c1) {
        n++;
        el('line', { x1: A.ball[0], y1: A.ball[1], x2: B.ball[0], y2: B.ball[1], class: 'ly-pass' }, g);
        const m = [(A.ball[0] + B.ball[0]) / 2, (A.ball[1] + B.ball[1]) / 2];
        el('circle', { cx: m[0], cy: m[1], r: 1.05, class: 'ly-pass-n' }, g);
        el('text', { x: m[0], y: m[1] + .45, 'text-anchor': 'middle', class: 'ly-pass-t' }, g).textContent = n;
      } else if (dist(A.ball, B.ball) > 2) {
        el('line', { x1: A.ball[0], y1: A.ball[1], x2: B.ball[0], y2: B.ball[1], class: 'ly-carry' }, g);
      }
    }
  }
  if (on.numbers) {
    const b = f.ball, R = 15;
    const count = side => f[side].filter(p => dist(p, b) <= R).length;
    el('circle', { cx: b[0], cy: b[1], r: R, class: 'ly-num' }, g);
    el('text', { x: Math.max(8, Math.min(97, b[0])), y: Math.max(1.4, b[1] - R - .8), 'text-anchor': 'middle', class: 'ly-t' }, g)
      .textContent = t('lyNum', { h: count('h'), a: count('a') });
  }
  if (on.trail && follow) {
    const side = follow[0], i = +follow.slice(1);
    const path = frames.map(fr => fr[side][i]);
    const pts = arr => arr.map(p => p.join(',')).join(' ');
    if (cur > 0) el('polyline', { points: pts(path.slice(0, cur + 1)), class: 'ly-trail' }, g);
    if (cur < path.length - 1) el('polyline', { points: pts(path.slice(cur)), class: 'ly-trail ly-trail-f' }, g);
    path.forEach((p, j) => el('circle', { cx: p[0], cy: p[1], r: j === cur ? 0 : .55, class: 'ly-dot' + (j > cur ? ' ly-dot-f' : '') }, g));
  }
}
