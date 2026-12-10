/* Checks every guide lesson and every analysed move for mistakes that are easy to make by hand:
   missing English/Turkish text, bad quiz answers, broken phases, players outside the pitch or on top of each other,
   pass arrows that don't start at the ball, and short passes drawn straight through an opponent.
   Run from the project folder:  node tools/check-lessons.js
   Exit code 1 if anything needs fixing. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/(?:lessons|analysis)(?:\/[^"]*)?\.js)"><\/script>/g)].map(m => m[1]);
const ctx = vm.createContext({});
for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const LESSONS = vm.runInContext('typeof LESSONS === "undefined" ? [] : LESSONS', ctx);
const CHAPTERS = vm.runInContext('typeof GUIDE_CHAPTERS === "undefined" ? 0 : GUIDE_CHAPTERS', ctx);
const ANALYSES = vm.runInContext('typeof ANALYSES === "undefined" ? [] : ANALYSES', ctx);

const CLOSE = 4.6;        // two player tokens touch below this distance (metres)
const LANE = 2.2;         // an opponent this close to a short pass would cut it out
const SHORT_PASS = 25;    // longer passes are assumed to travel in the air
const problems = [];
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const segDist = (p, a, b) => {
  const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] ** 2 + ab[1] ** 2;
  const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / L2)) : 0;
  return [d(p, [a[0] + ab[0] * t, a[1] + ab[1] * t]), t];
};

/* the step-by-step part shared by lessons and analyses */
function checkSteps(L, bad, both) {
  if (!L.start || L.start.h.length !== 11 || L.start.a.length !== 11) { bad('start needs 11 + 11 players'); return; }
  const allow = new Set(L.allowClose || []);
  const h = L.start.h.map(p => p.slice()), a = L.start.a.map(p => p.slice());
  L.steps.forEach((s, si) => {
    const tag = `step ${si + 1}`;
    both(s.note, `${tag} note`);
    for (const [side, arr] of [['h', s.h], ['a', s.a]]) for (const k in arr || {}) {
      if (!(k >= 0 && k <= 10)) bad(`${tag}: player ${side}${k} does not exist`);
      (side === 'h' ? h : a)[k] = arr[k];
    }
    const all = h.map((p, i) => ['h' + i, p]).concat(a.map((p, i) => ['a' + i, p]));
    for (const [k, p] of all) if (p[0] < -1 || p[0] > 106 || p[1] < -1 || p[1] > 69) bad(`${tag}: ${k} is off the pitch at ${p}`);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [ki, pi] = all[i], [kj, pj] = all[j];
      if (allow.has(ki) && allow.has(kj)) continue;
      const dd = d(pi, pj);
      if (dd < CLOSE) bad(`${tag}: ${ki} ${pi} and ${kj} ${pj} overlap (${dd.toFixed(1)} m)`);
    }
    if (!/^[ha]([0-9]|10)$/.test(s.ball || '')) { bad(`${tag}: ball must be on a player like h3`); return; }
    const own = s.ball[0], carrier = (own === 'h' ? h : a)[+s.ball.slice(1)], opp = own === 'h' ? a : h;
    for (const k of s.focus || []) if (!/^[ha]([0-9]|10)$/.test(k)) bad(`${tag}: focus ${k} is not a player`);
    for (const ar of s.arrows || []) {
      const [x1, y1, x2, y2, kind] = ar;
      if (!['pass', 'run', 'lob'].includes(kind)) bad(`${tag}: arrow kind ${kind}`);
      if (kind !== 'pass') continue;
      const from = [x1, y1], to = [x2, y2];
      if (d(from, carrier) > 3.5) bad(`${tag}: pass arrow starts ${d(from, carrier).toFixed(1)} m from the ball carrier ${s.ball}`);
      if (d(from, to) > SHORT_PASS) continue;
      opp.forEach((p, i) => {
        const [dist, t] = segDist(p, from, to);
        if (dist < LANE && t > .12 && t < .92) bad(`${tag}: short pass runs through ${own === 'h' ? 'a' : 'h'}${i} ${p} (${dist.toFixed(1)} m from the line)`);
      });
    }
  });
}

const ids = new Set();
for (const L of LESSONS) {
  const bad = msg => problems.push(`lesson ${L.id} (${L.title && L.title.en}): ${msg}`);
  const both = (o, what) => { if (!o || !o.en || !o.tr) bad(`${what} needs both en and tr`); };
  if (ids.has(L.id)) bad('duplicate id'); ids.add(L.id);
  if (!(L.ch >= 0 && L.ch < CHAPTERS)) bad(`chapter ${L.ch} out of range`);
  for (const k of ['title', 'idea', 'coach', 'mistake', 'drill']) both(L[k], k);
  if (L.who) both(L.who, 'who');
  if (!L.points || !L.points.en || !L.points.tr || L.points.en.length !== L.points.tr.length || !L.points.en.length) bad('points need the same number of en and tr lines');
  if (!L.quiz || L.quiz.length < 2) bad('needs at least 2 quiz questions');
  (L.quiz || []).forEach((q, i) => {
    both(q.q, `quiz ${i + 1} question`); both(q.why, `quiz ${i + 1} explanation`);
    if (!q.options || q.options.length < 3) bad(`quiz ${i + 1} needs 3 options`);
    (q.options || []).forEach((o, j) => both(o, `quiz ${i + 1} option ${j + 1}`));
    if (!(q.answer >= 0 && q.answer < (q.options || []).length)) bad(`quiz ${i + 1} answer index is wrong`);
    if (q.step != null && !(q.step >= 0 && q.step < L.steps.length)) bad(`quiz ${i + 1} points at a missing step`);
  });
  checkSteps(L, bad, both);
}

const aids = new Set();
for (const S of ANALYSES) {
  const bad = msg => problems.push(`analysis ${S.id} (${S.title && S.title.en}): ${msg}`);
  const both = (o, what) => { if (!o || !o.en || !o.tr) bad(`${what} needs both en and tr`); };
  if (aids.has(S.id)) bad('duplicate id'); aids.add(S.id);
  both(S.title, 'title'); both(S.intro, 'intro');
  if (!S.phases || !S.phases.length || S.phases[0].from !== 0) bad('phases must start at step 0');
  if (!S.steps[0].shape || !S.steps[0].shape.h || !S.steps[0].shape.a) bad('step 1 must set the shape of both teams');
  (S.phases || []).forEach((p, i) => {
    both(p.name, `phase ${i + 1} name`);
    if (i && !(p.from > S.phases[i - 1].from && p.from < S.steps.length)) bad(`phase ${i + 1} starts at a bad step`);
  });
  for (const side of ['h', 'a']) for (const k in (S.roles || {})[side] || {}) {
    if (!(k >= 0 && k <= 10)) bad(`role for ${side}${k}: no such player`);
    both(S.roles[side][k], `role ${side}${k}`);
  }
  for (let i = 0; i <= 10; i++) if (!((S.roles || {}).h || {})[i]) bad(`player h${i} has no role text`);
  S.steps.forEach((s, si) => {
    const u = s.units || {};
    if (!Object.keys(u).length) bad(`step ${si + 1} has no unit notes`);
    for (const k in u) { if (!['def', 'mid', 'att', 'opp'].includes(k)) bad(`step ${si + 1}: unknown unit ${k}`); both(u[k], `step ${si + 1} ${k} note`); }
    for (const [side, label] of Object.entries(s.shape || {})) {
      const n = String(label).split('-').map(Number);
      if (!['h', 'a'].includes(side) || n.some(x => !(x > 0)) || n.reduce((p, q) => p + q, 0) !== 10) bad(`step ${si + 1}: shape ${side} '${label}' must be numbers adding up to 10`);
    }
  });
  checkSteps(S, bad, both);
}

const perCh = Array.from({ length: CHAPTERS }, (_, c) => LESSONS.filter(l => l.ch === c).length);
console.log(`${LESSONS.length} lessons (per chapter: ${perCh.join(', ')}; ${LESSONS.reduce((n, l) => n + (l.quiz || []).length, 0)} quiz questions); ${ANALYSES.length} analysed moves (${ANALYSES.reduce((n, s) => n + s.steps.length, 0)} steps)`);
if (problems.length) { console.log(problems.join('\n')); console.log(`\n${problems.length} problem(s).`); process.exit(1); }
console.log('All lessons and analyses look fine.');
