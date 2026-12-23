// 0 Attempts (environment and section sites): the exams ON THIS SITE
// that have never been attempted. The site's own exams are the quiz
// links on its own pages; titles and links come from those links.
// Attempt counts come from the shared "exam-takes" localStorage
// counters. Each exam name links to its quiz; Back returns to this
// page (back=zero-attempts). The main exams site's 0 Attempts page
// is the one that covers the whole bank.
(function () {
  'use strict';
  var TAKES_KEY = 'exam-takes';

  function readTakes() {
    try { return JSON.parse(localStorage.getItem(TAKES_KEY) || '{}') || {}; }
    catch (err) { return {}; }
  }

  function siteExams() {
    var exams = {};
    document.querySelectorAll('a[href*="discord-chapter-quiz.html"]').forEach(function (a) {
      if (a.closest('#zero-attempts-list')) return;
      var url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch (err) { return; }
      var chapter = url.searchParams.get('chapter');
      if (chapter === null || exams[chapter]) return;
      var title = a.textContent.replace(/\s+/g, ' ').trim();
      if (!title) return;
      url.searchParams.set('back', 'zero-attempts');
      exams[chapter] = { chapter: chapter, title: title, href: url.toString() };
    });
    return Object.keys(exams).map(function (k) { return exams[k]; });
  }

  function renderZeroAttempts() {
    var list = document.getElementById('zero-attempts-list');
    var status = document.getElementById('zero-attempts-status');
    if (!list) return;
    var takes = readTakes();
    var rows = siteExams().filter(function (exam) {
      return !(parseInt(takes[exam.chapter], 10) > 0);
    });
    rows.sort(function (a, b) { return a.title.localeCompare(b.title); });
    list.innerHTML = '';
    rows.forEach(function (row) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = row.href;
      a.textContent = row.title;
      li.appendChild(a);
      list.appendChild(li);
    });
    if (status) {
      if (!siteExams().length) status.textContent = 'No exams on this site.';
      else if (!rows.length) status.textContent = 'Every exam on this site has been attempted.';
      else status.textContent = rows.length + ' exam' + (rows.length === 1 ? '' : 's') + ' on this site never attempted.';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderZeroAttempts();
    window.addEventListener('pageshow', renderZeroAttempts);
    document.addEventListener('click', function (event) {
      var tab = event.target && event.target.closest ? event.target.closest('[data-page="zero-attempts"]') : null;
      if (tab) renderZeroAttempts();
    });
  });

  window.ZeroAttempts = { renderZeroAttempts: renderZeroAttempts };
})();
