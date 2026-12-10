/* Touchline — guide lessons
   The lessons themselves live in js/lessons/, one file per chapter; each file adds its lessons with LESSONS.push(...).
   After editing a lesson, run: node tools/check-lessons.js

   A lesson is a short tactic plus teaching text. Every text is { en, tr }.
     id, ch            unique number; chapter index (0-based, see GUIDE_CHAPTERS and the gch* strings in i18n.js)
     level             challenge level to practise in afterwards, or null
     home, away        formations, used for shirt numbers. Home 4-3-3 order: 1,3,4,5,2,8,6,10,11,9,7;
                       home 4-4-2: 1,3,4,5,2,11,8,6,7,10,9; away formations are mirrored (they attack towards x = 0).
     title, idea, coach, points {en: [], tr: []}, mistake, drill, who (optional)
     start             { h: 11 × [x, y], a: 11 × [x, y] } in metres; we always attack towards x = 105, y = 0 is our left touchline
     steps             each: ball ('h3' = home player 3 has it), h / a (players that move: { index: [x, y] }),
                       arrows [[x1, y1, x2, y2, 'pass' | 'run' | 'lob']] for what happens next ('lob' = in the air),
                       zones [[x, y, w, h]], focus (players to highlight), note
     quiz              2+ questions: { step (optional: show that moment with the answer hidden), q, options [3], answer (index), why }
     allowClose        optional player keys allowed to stand closer than usual (a defensive wall) */
const LESSONS = [];
const GUIDE_CHAPTERS = 7;
