// 0 Attempts: every exam in the shared quiz bank that has never been
// attempted (no entry in the shared "exam-takes" localStorage counters).
// Titles come from a LIVE FETCH of the exams site's quiz bank, the same
// source leaderboard.js uses. Each exam name links to its quiz; the
// quiz Back button returns to this page (back=zero-attempts).
(function () {
  'use strict';
  var TAKES_KEY = 'exam-takes';
  var QUIZ_BANK_URL = 'https://damonigraham427-ship-it.github.io/exams/discord-chapter-quiz.html';
  var QUIZ_URL = 'https://damonigraham427-ship-it.github.io/exams/discord-chapter-quiz.html';
  var HOST = 'vocabulary';
  var titleCache = null;
  var titlePromise = null;

  function readTakes() {
    try { return JSON.parse(localStorage.getItem(TAKES_KEY) || '{}') || {}; }
    catch (err) { return {}; }
  }

  function fetchTitles() {
    if (titleCache) return Promise.resolve(titleCache);
    if (titlePromise) return titlePromise;
    titlePromise = fetch(QUIZ_BANK_URL, { credentials: 'same-origin' })
      .then(function (res) { if (!res.ok) throw new Error('Quiz bank fetch failed: ' + res.status); return res.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var bank = doc.getElementById('question-bank');
        if (!bank) throw new Error('Quiz bank script not found');
        var data = JSON.parse(bank.textContent);
        var titles = {};
        (Array.isArray(data) ? data : []).forEach(function (entry, i) {
          if (entry && entry.title) titles[String(i)] = entry.title;
        });
        titleCache = titles;
        return titles;
      })
      .catch(function (err) {
        titleCache = {};
        return titleCache;
      });
    return titlePromise;
  }

  function quizUrl(chapter) {
    return QUIZ_URL + '?chapter=' + chapter + '&view=quiz&v=tier-notes&back=zero-attempts&host=' + HOST;
  }

  function renderZeroAttempts() {
    var list = document.getElementById('zero-attempts-list');
    var status = document.getElementById('zero-attempts-status');
    if (!list) return;
    var takes = readTakes();
    fetchTitles().then(function (titles) {
      var rows = Object.keys(titles).filter(function (chapter) {
        return !(parseInt(takes[chapter], 10) > 0);
      }).map(function (chapter) {
        return { chapter: chapter, title: titles[chapter] };
      });
      rows.sort(function (a, b) { return a.title.localeCompare(b.title); });
      list.innerHTML = '';
      if (!rows.length) {
        if (status) status.textContent = 'Every exam has been attempted.';
        return;
      }
      rows.forEach(function (row) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = quizUrl(row.chapter);
        a.textContent = row.title;
        li.appendChild(a);
        list.appendChild(li);
      });
      if (status) status.textContent = rows.length + ' exam' + (rows.length === 1 ? '' : 's') + ' never attempted.';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderZeroAttempts();
    document.addEventListener('skills:page-shown', function (event) {
      if (event && event.detail && event.detail.page === 'zero-attempts') renderZeroAttempts();
    });
  });

  window.ZeroAttempts = { renderZeroAttempts: renderZeroAttempts };
})();
