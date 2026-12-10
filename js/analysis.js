/* Touchline — analysed moves
   Each move lives in js/analysis/ and adds itself with ANALYSES.push(...). After editing, run: node tools/check-lessons.js
   A move uses the same step format as a guide lesson (see js/lessons.js): start positions for all 22 players,
   then steps with ball, h / a moves, arrows, zones and a note. On top of that:
     phases   [{ from: step index, name }] — the timeline is split into these (build-up, midfield, ...)
     units    per step: { def, mid, att, opp } — one sentence each on what that part of the team is doing
     roles    { h: { index: text }, a: { index: text } } — each player's job over the whole move, shown in "Player focus"
     intro    what the move shows
   All texts are { en, tr }. In analyses every player should move realistically each step, not only the ones in focus. */
const ANALYSES = [];
/* positions written as full lists: F([[x, y] × 11]) turns a list into the { index: [x, y] } form a step uses */
const F = list => Object.fromEntries(list.map((p, i) => [i, p]));
