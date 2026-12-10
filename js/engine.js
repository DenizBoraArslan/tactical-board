/* Challenge engine: pure rules, no DOM. We always attack the goal at x = 105.
   A turn = up to 2 off-ball runs + one ball action (pass, dribble, shoot or hold),
   then every opponent answers by fixed rules, so the same move always gives the same result. */
const CE = (() => {
  const R = { RUN: 8, DRIB: 5, DEF: 5, TACKLE: 1.5, GK_MOVE: 3, GK_REACH: 4, PASS_MAX: 35, LOFT: 22, SHOT_MAX: 25, MAX_RUNS: 2 };
  R.REACH = R.DEF + R.TACKLE;
  const GOAL = [105, 34];
  const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = v => Math.round(v * 10) / 10;
  const P = p => [rnd(p[0]), rnd(p[1])];
  const unit = (from, to) => { const d = d2(from, to) || 1; return [(to[0] - from[0]) / d, (to[1] - from[1]) / d]; };
  const toward = (p, q, max) => { const d = d2(p, q); return d <= max ? q.slice() : [p[0] + (q[0] - p[0]) * max / d, p[1] + (q[1] - p[1]) * max / d]; };
  const pitch = p => [clampN(p[0], .5, 104.5), clampN(p[1], .5, 67.5)];
  const segDist = (p, a, b) => {
    const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1];
    const t = L2 ? clampN(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / L2, 0, 1) : 0;
    return [d2(p, [a[0] + ab[0] * t, a[1] + ab[1] * t]), t, [a[0] + ab[0] * t, a[1] + ab[1] * t]];
  };
  const inBox = p => p[0] >= 88.5 && p[1] >= 13.84 && p[1] <= 54.16;
  const isGK = (L, i) => !!L.gk && i === 0;
  const reachOf = (L, i, at) => isGK(L, i) ? (inBox(at) ? R.GK_REACH : 0) : R.REACH;
  /* offside: beyond the second-last opponent (a keeper on the line is assumed if the level has none) */
  function offsideLine(L, opp) {
    const xs = opp.map(p => p[0]); if (!L.gk) xs.push(104.5);
    xs.sort((a, b) => b - a);
    return Math.max(52.5, xs[1]);
  }
  const start = L => ({ me: L.me.map(p => [p[0], p[1]]), opp: L.opp.map(p => [p[0], p[1]]), c: L.carrier || 0, turn: 0 });
  const runEnd = (S, k, to) => P(pitch(toward(S.me[k], to, R.RUN)));
  const dribEnd = (S, to) => P(pitch(toward(S.me[S.c], to, R.DRIB)));
  const passLen = (S, me1, r) => d2(S.me[S.c], me1[r]);
  const shotDist = S => d2(S.me[S.c], GOAL);
  const name = (L, side, i) => (side === 'me' ? L.me : L.opp)[i][2];

  /* where the ball goes on a shot: the corner furthest from the keeper first */
  function shotAims(L, opp) {
    const ys = [31, 34, 37];
    if (L.gk) ys.sort((a, b) => Math.abs(b - opp[0][1]) - Math.abs(a - opp[0][1]));
    return ys.map(y => [105.6, y]);
  }

  /* messages are { k: key, v: values } so the page can word them in any language;
     p/r = our shirt number, o = { n: their shirt number, gk } */
  const M = (k, v = {}) => ({ k, v });
  function resolve(L, S, plan) {
    const me0 = S.me, opp0 = S.opp, c0 = S.c, b0 = me0[c0];
    const me1 = me0.map(p => p.slice());
    const runs = plan.runs || {};
    for (const k in runs) if (+k !== c0) me1[k] = runEnd(S, +k, runs[k]);
    const act = plan.act || { type: 'hold' };
    const res = { log: [], status: 'ok', reason: null, mid: null, end: null, next: null, lift: 0, goal: false };
    let opp1 = opp0.map(p => p.slice()), ball1 = me1[c0], c1 = c0;
    const lose = (reason, ballAt, oppIdx, ownerAt) => {
      res.status = 'lost'; res.reason = reason; ball1 = P(ballAt);
      if (oppIdx != null) opp1[oppIdx] = P(ownerAt || ballAt);
    };
    const nm = i => name(L, 'me', i), on = i => ({ n: name(L, 'opp', i), gk: isGK(L, i) });

    if (act.type === 'pass') {
      const r = act.to, tgt = me1[r], len = d2(b0, tgt);
      const lofted = len > R.LOFT;
      res.lift = lofted ? Math.min(4, len / 8) : 0;
      const line = offsideLine(L, opp0);
      if (len > R.PASS_MAX + .01) lose(M('passLong', { max: R.PASS_MAX }), tgt);
      else if (me0[r][0] > line + .01 && me0[r][0] > b0[0]) {
        lose(M('offside', { r: nm(r) }), tgt);
        res.offside = r;
      } else {
        const lane = 1.4 + len * .02;
        let hit = null;
        opp0.forEach((p, i) => {
          const [d, t, at] = segDist(p, b0, tgt);
          const ok = lofted ? (t >= .75 && d < lane + .6) : d < lane;
          if (ok && (!hit || t < hit.t)) hit = { i, t, at };
        });
        if (hit) lose(lofted ? M('loftWon', { o: on(hit.i), r: nm(r) }) : M('intercepted', { o: on(hit.i) }), hit.at, hit.i);
        else { ball1 = tgt; c1 = r; res.log.push(M((lofted ? 'loft' : 'pass') + (runs[r] ? 'Run' : ''), { p: nm(c0), r: nm(r) })); }
      }
    } else if (act.type === 'dribble') {
      const tgt = dribEnd(S, act.to);
      me1[c0] = tgt; ball1 = tgt;
      let hit = null;
      opp0.forEach((p, i) => {
        const [d, t, at] = segDist(p, b0, tgt);
        if (d < R.TACKLE && (!hit || t < hit.t)) hit = { i, t, at };
      });
      if (hit) { me1[c0] = P(hit.at); lose(M('dribTackled', { o: on(hit.i), p: nm(c0) }), hit.at, hit.i); }
      else res.log.push(M('dribble', { p: nm(c0), m: Math.round(d2(b0, tgt)) }));
    } else if (act.type === 'shoot') {
      const sd = d2(b0, GOAL);
      if (sd > R.SHOT_MAX + .01) lose(M('shotFar', { d: Math.round(sd), max: R.SHOT_MAX }), [105.6, 34]);
      else {
        let first = null;
        for (const aim of shotAims(L, opp0)) {
          let hit = null;
          opp0.forEach((p, i) => {
            const [d, t, at] = segDist(p, b0, aim);
            const reach = isGK(L, i) ? .8 + sd * .08 : 1;
            if (d < reach && (!hit || t < hit.t)) hit = { i, t, at };
          });
          if (!hit) { ball1 = aim; res.goal = true; res.status = 'goal'; res.log.push(M('goal', { p: nm(c0) })); break; }
          if (!first) first = hit;
        }
        if (!res.goal) lose(M(isGK(L, first.i) ? 'saved' : 'blocked', { o: on(first.i) }), first.at, first.i);
      }
    }
    res.mid = { me: me1, opp: opp1, ball: P(ball1), c: c1 };
    if (res.status !== 'ok') { res.end = res.mid; res.next = { me: me1, opp: opp1, c: c1, turn: S.turn + 1, ball: res.mid.ball }; return res; }

    /* their answer: anyone who can reach the ball carrier wins it, otherwise press, mark, hold */
    const car = me1[c1];
    let tk = -1, best = Infinity;
    opp0.forEach((p, i) => { const r = reachOf(L, i, car), d = d2(p, car); if (r && d <= r && d < best) { best = d; tk = i; } });
    const opp2 = opp0.map(p => p.slice());
    let ball2 = car;
    if (tk >= 0) {
      opp2[tk] = P(toward(car, opp0[tk], 3.2)); ball2 = P(toward(car, opp0[tk], 1.8));
      res.status = 'lost';
      res.reason = M('tackled', { o: on(tk), p: nm(c1) });
    } else {
      const used = new Set();
      if (L.gk) {
        used.add(0);
        const tg = toward(GOAL, car, Math.min(5, d2(car, GOAL) * .15));
        opp2[0] = P(toward(opp0[0], [Math.min(104.5, tg[0]), tg[1]], R.GK_MOVE));
      }
      const outfield = opp0.map((p, i) => i).filter(i => !isGK(L, i));
      if (outfield.length) {
        const pr = outfield.reduce((a, b) => d2(opp0[b], car) < d2(opp0[a], car) ? b : a);
        used.add(pr);
        const u = unit(car, GOAL);
        opp2[pr] = P(toward(opp0[pr], [car[0] + u[0] * 2, car[1] + u[1] * 2], R.DEF));
        res.log.push(M('presses', { o: on(pr) }));
      }
      const threats = me1.map((p, i) => i).filter(i => i !== c1).sort((a, b) => me1[b][0] - me1[a][0]);
      for (const a of threats) {
        const free = outfield.filter(i => !used.has(i) && d2(opp0[i], me1[a]) < 18);
        if (!free.length) continue;
        const m = free.reduce((x, y) => d2(opp0[y], me1[a]) < d2(opp0[x], me1[a]) ? y : x);
        used.add(m);
        const ug = unit(me1[a], GOAL), lc = [(car[0] - me1[a][0]) * .2, (car[1] - me1[a][1]) * .2];
        const ll = Math.hypot(lc[0], lc[1]); if (ll > 3) { lc[0] *= 3 / ll; lc[1] *= 3 / ll; }
        opp2[m] = P(toward(opp0[m], [me1[a][0] + ug[0] * 1.5 + lc[0], me1[a][1] + ug[1] * 1.5 + lc[1]], R.DEF));
      }
      for (const i of outfield) if (!used.has(i)) {
        const p = opp0[i]; opp2[i] = P([p[0], p[1] + clampN((car[1] - p[1]) * .25, -2, 2)]);
      }
    }
    res.end = { me: me1, opp: opp2, ball: P(ball2), c: c1 };
    res.next = { me: me1, opp: opp2, c: c1, turn: S.turn + 1, ball: res.end.ball };
    return res;
  }

  /* objective check after a turn that kept the ball (or scored) */
  function judge(L, res) {
    const g = L.goal;
    if (res.status === 'lost') return 'lost';
    if (g.type === 'goal') return res.goal ? 'won' : (res.next.turn >= L.max ? 'out' : 'play');
    if (res.goal) return 'won';
    const car = res.next.me[res.next.c];
    if (g.type === 'reach') {
      const [x1, y1, x2, y2] = g.zone;
      if (car[0] >= x1 && car[0] <= x2 && car[1] >= y1 && car[1] <= y2) return 'won';
    }
    if (g.type === 'keep' && res.next.turn >= g.turns) return 'won';
    return res.next.turn >= L.max ? 'out' : 'play';
  }
  const stars = (L, turns) => turns <= L.par ? 3 : turns <= L.par + 1 ? 2 : 1;
  return { R, GOAL, start, resolve, judge, stars, offsideLine, runEnd, dribEnd, passLen, shotDist, inBox, isGK, reachOf, d2 };
})();

if (typeof module !== 'undefined') module.exports = CE;
