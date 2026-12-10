/* Touchline — full-screen pitches
   Every pitch (board, guide, analysis, challenges) can go full screen. The pitch then sits between two rails,
   and the view's own controls are moved into the rails, a slide-out panel and a note strip over the pitch.
   They are moved, not copied, so their handlers and pressed/disabled states keep working, and they go back
   where they came from on exit.
   Desktop and Android use the real Fullscreen API (phones also lock to landscape). iPhone Safari has no element
   full screen, so the board becomes a fixed overlay instead, turned 90° when the phone is held upright. */

const FS = { cur: null, moved: [] };
const fsPortrait = matchMedia('(orientation: portrait)');

/* slots: { slotClass: [id | element | () => element, ...] }. A slot is the element with that class inside the
   board; the key 'board' means the board itself. Each board's markup holds .fsBtn, .fsRail, .fsMenu etc. */
function fsSetup(board, slots) {
  const S = { board, slots };
  const q = c => board.querySelector('.' + c);
  q('fsBtn').addEventListener('click', () => FS.cur === S ? fsExit() : fsEnter(S));
  q('fsExit').addEventListener('click', fsExit);
  q('fsMenuBtn').addEventListener('click', () => fsMenu(q('fsMenu').hidden));
  q('fsMenuClose').addEventListener('click', () => fsMenu(false));
  return S;
}
function fsMenu(open) {
  const S = FS.cur;
  if (!S) return;
  S.board.querySelector('.fsMenu').hidden = !open;
  S.board.querySelector('.fsMenuBtn').setAttribute('aria-expanded', open);
}
function fsEnter(S) {
  fsExit();
  FS.cur = S;
  const { board } = S;
  const move = (node, target) => {
    if (!node) return;
    const ph = document.createComment('fs');
    node.before(ph); target.appendChild(node); FS.moved.push([node, ph]);
  };
  for (const cls in S.slots) {
    const slot = cls === 'board' ? board : board.querySelector('.' + cls);
    for (const it of S.slots[cls]) move(typeof it === 'string' ? document.getElementById(it) : typeof it === 'function' ? it() : it, slot);
  }
  move(document.getElementById('toast'), board); // so messages show inside the full-screen element
  board.classList.add('fs');
  const p = board.requestFullscreen?.();
  if (!p) { fsPseudo(true); return; }
  p.then(() => { if (matchMedia('(pointer: coarse)').matches) screen.orientation?.lock?.('landscape').catch(() => {}); })
   .catch(() => { if (FS.cur === S) fsPseudo(true); });
}
function fsPseudo(on) {
  FS.cur.board.classList.toggle('pseudo-fs', on);
  document.documentElement.classList.toggle('fs-lock', on);
  fsSyncRot();
}
function fsSyncRot() {
  const b = FS.cur?.board;
  if (b) b.classList.toggle('fs-rot', b.classList.contains('pseudo-fs') && fsPortrait.matches);
}
function fsExit() {
  const S = FS.cur;
  if (!S) return;
  fsMenu(false);
  FS.cur = null;
  while (FS.moved.length) { const [n, ph] = FS.moved.pop(); ph.replaceWith(n); }
  S.board.classList.remove('fs', 'pseudo-fs', 'fs-rot');
  document.documentElement.classList.remove('fs-lock');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  try { screen.orientation?.unlock?.(); } catch {}
}
fsPortrait.addEventListener?.('change', fsSyncRot);
document.addEventListener('fullscreenchange', () => {
  // the browser left full screen on its own (Esc, back gesture): tidy up
  if (!document.fullscreenElement && FS.cur && !FS.cur.board.classList.contains('pseudo-fs')) fsExit();
});
// Esc closes the panel, then full screen, before any view's own Esc handling (e.g. "back to the list")
window.addEventListener('keydown', e => {
  if (!FS.cur || e.key !== 'Escape') return;
  e.stopPropagation(); e.preventDefault();
  if (!FS.cur.board.querySelector('.fsMenu').hidden) fsMenu(false); else fsExit();
}, true);

/* screen point -> pitch coordinates. When the board is turned 90° by CSS (iPhone held upright) the mapping is
   done by hand, since browsers disagree on whether getScreenCTM includes CSS transforms on HTML ancestors. */
function fsPoint(svg, e) {
  if (svg.closest('.fs-rot')) {
    const vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), lw = r.height, lh = r.width;
    const lx = e.clientY - r.top, ly = r.right - e.clientX;
    const s = Math.min(lw / vb.width, lh / vb.height);
    return { x: vb.x + (lx - (lw - vb.width * s) / 2) / s, y: vb.y + (ly - (lh - vb.height * s) / 2) / s };
  }
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
