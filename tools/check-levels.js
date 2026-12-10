/* Checks that every challenge level can still be won in par with its stored solution.
   Run from the project folder after changing js/engine.js or js/levels.js:
     node tools/check-levels.js
   A failure means the par or the stored solution (used by "Show solution") is now wrong for that level. */
const CE = require('../js/engine.js');
const { LEVELS, SOLUTIONS } = require('../js/levels.js');

let failed = 0;
for (const L of LEVELS) {
  const plans = SOLUTIONS[L.id];
  let S = CE.start(L), result = 'unfinished', turns = 0;
  for (const plan of plans || []) {
    const res = CE.resolve(L, S, plan);
    turns++;
    result = CE.judge(L, res);
    if (result !== 'play') break;
    S = res.next;
  }
  const ok = result === 'won' && turns === L.par;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} level ${String(L.id).padStart(2)}  ${L.title.padEnd(26)} ${result} in ${turns} (par ${L.par})`);
}
console.log(failed ? `\n${failed} level(s) need attention.` : `\nAll ${LEVELS.length} levels win in par.`);
process.exit(failed ? 1 : 0);
