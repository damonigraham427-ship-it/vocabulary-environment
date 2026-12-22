// Taken-counter rendering, adapted from the exams site's exam-takes.js.
// Reads the shared "exam-takes" localStorage counters (keyed by chapter
// index), shared with the exams site on the same github.io origin, and
// renders "Taken X time(s)" after quiz links. This site's content pages
// are empty shells for now, so the renderer scans the whole document on
// load and whenever content is added (MutationObserver), so it attaches
// to tabs when content is present.
(function () {
  'use strict';
  var TAKES_KEY = 'exam-takes';

  function readExamTakes() {
    try { return JSON.parse(localStorage.getItem(TAKES_KEY) || '{}') || {}; }
    catch (err) { return {}; }
  }

  function getExamTakes() {
    var raw = readExamTakes();
    var out = {};
    Object.keys(raw).forEach(function (k) {
      var n = parseInt(raw[k], 10);
      if (!isNaN(n) && n > 0) out[k] = n;
    });
    return out;
  }

  function chapterFromLink(link) {
    if (link.dataset && link.dataset.chapter) return link.dataset.chapter;
    var href = link.getAttribute('href') || '';
    var m = href.match(/[?&]chapter=(\d+)/);
    return m ? m[1] : null;
  }

  function renderExamTakes() {
    var takes = getExamTakes();
    document.querySelectorAll('a[href*="discord-chapter-quiz.html"]').forEach(function (link) {
      var chapter = chapterFromLink(link);
      if (chapter === null) return;
      var count = takes[String(chapter)] || 0;
      var existing = link.parentElement && link.parentElement.querySelector(':scope > .taken[data-chapter="' + chapter + '"]');
      if (count <= 0) { if (existing) existing.remove(); return; }
      if (!existing) {
        existing = document.createElement('span');
        existing.className = 'taken';
        existing.dataset.chapter = chapter;
        link.insertAdjacentElement('afterend', existing);
      }
      existing.textContent = 'Taken ' + count + (count === 1 ? ' time' : ' times');
    });
  }

  var renderTimer = null;
  function scheduleRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(function () { renderTimer = null; renderExamTakes(); }, 250);
  }
  document.addEventListener('DOMContentLoaded', function () {
    renderExamTakes();
    if (window.MutationObserver) {
      var observer = new MutationObserver(scheduleRender);
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });

  window.ExamTakes = { readExamTakes: readExamTakes, getExamTakes: getExamTakes, renderExamTakes: renderExamTakes };
})();
