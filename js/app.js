/* Touchline — app
   Switching between Board / Guide / Challenges, switching language, and first paint. Loaded last. */

let mode = 'board';
const VIEWS = { board: 'editorView', guide: 'guideView', analysis: 'analysisView', challenge: 'challengeView' };
function setMode(m) {
  if (m === mode || !VIEWS[m]) return;
  fsExit();
  if (mode === 'board') { stopPlayback(); select(null); }
  else if (mode === 'challenge') cancelC();
  else if (mode === 'guide') stopLesson();
  else if (mode === 'analysis') stopA();
  mode = m;
  document.querySelector('.app').dataset.mode = m;
  for (const k in VIEWS) $(VIEWS[k]).hidden = k !== m;
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m);
  prefs.mode = m; savePrefs();
  if (m === 'challenge') { cboard.dataset.pitch = prefs.pitch; if (C) renderC(); else showLevels(); }
  else if (m === 'guide') openGuide();
  else if (m === 'analysis') openAnalysis();
  else render();
}
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);

/* ---------- language switch ---------- */
function setLang(l) {
  if (l === lang || !STR[l]) return;
  lang = l; prefs.lang = l; savePrefs();
  applyStatic();
  renderLibrary($('library').value);
  setPlayUI();
  if (selected) renderInspector();
  if (playing) markPlaying(playing.seg); else render();
  if (mode === 'challenge') relangC();
  if (mode === 'guide') relangG();
  if (mode === 'analysis') relangA();
}
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => setLang(b.dataset.lang);

/* ---------- first paint ---------- */
buildTokens();
renderLibrary();
updateUndo();
applyStatic();
setPlayUI();
render();
if (prefs.mode && prefs.mode !== 'board') setMode(prefs.mode);
