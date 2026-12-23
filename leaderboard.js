// Leaderboard: ranked top 50 tests by the shared "exam-takes"
// counters. Each exam name is a retake link: it opens the quiz with
// back=leaderboard and this site's host, so Back returns here.
// localStorage counters (keyed by chapter index), shared with the exams
// site on the same github.io origin. Only tests taken at least once are
// shown. The list refreshes every time the Leaderboard page is shown.
//
// How titles are obtained: LIVE FETCH from the exams site's quiz bank.
// leaderboard.js fetches
//   https://damonigraham427-ship-it.github.io/exams/discord-chapter-quiz.html
// (same origin as this site), parses its <script id="question-bank">
// JSON, and builds chapter-index -> title from each entry's "title"
// field. A small built-in lookup (CHAPTER_TITLES below) is only a
// fallback when that fetch fails; the content step can fill it in.
(function () {
  'use strict';
  var TAKES_KEY = 'exam-takes';
  var QUIZ_BANK_URL = 'https://damonigraham427-ship-it.github.io/exams/discord-chapter-quiz.html';
  var CHAPTER_TITLES = {
    '4': 'Chapter 4 - Communication and Documentation',
    '11': 'Chapter 11 - Airway Management'
  };
  var titleCache = null;
  var titlePromise = null;

  function siteHost() {
    var links = document.querySelectorAll('a[href*="discord-chapter-quiz.html"]');
    for (var i = 0; i < links.length; i++) {
      var m = /[?&]host=([a-z-]+)/.exec(links[i].getAttribute('href') || '');
      if (m) return m[1];
    }
    return '';
  }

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
        titleCache = Object.assign({}, CHAPTER_TITLES);
        return titleCache;
      });
    return titlePromise;
  }

  function titleFor(chapter, titles) {
    if (titles && titles[String(chapter)]) return titles[String(chapter)];
    if (CHAPTER_TITLES[String(chapter)]) return CHAPTER_TITLES[String(chapter)];
    return 'Chapter ' + chapter;
  }

  function renderLeaderboard() {
    var list = document.getElementById('leaderboard-list');
    var status = document.getElementById('leaderboard-status');
    if (!list) return;
    var takes = readTakes();
    var rows = Object.keys(takes).map(function (chapter) {
      return { chapter: chapter, count: parseInt(takes[chapter], 10) || 0 };
    }).filter(function (row) { return row.count > 0; });
    fetchTitles().then(function (titles) {
      rows.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return titleFor(a.chapter, titles).localeCompare(titleFor(b.chapter, titles));
      });
      var top = rows.slice(0, 50);
      list.innerHTML = '';
      if (!top.length) {
        if (status) status.textContent = 'No tests taken yet. Take a practice exam and it will appear here.';
        return;
      }
      top.forEach(function (row) {
        var li = document.createElement('li');
        var name = document.createElement('a');
        name.href = QUIZ_BANK_URL + '?chapter=' + row.chapter + '&view=quiz&v=tier-notes&back=leaderboard' + (siteHost() ? '&host=' + siteHost() : '');
        name.textContent = titleFor(row.chapter, titles);
        var count = document.createElement('span');
        count.className = 'leaderboard-count';
        count.textContent = ' \u2014 Taken ' + row.count + (row.count === 1 ? ' time' : ' times');
        li.appendChild(name);
        li.appendChild(count);
        list.appendChild(li);
      });
      if (status) status.textContent = 'Top ' + top.length + ' test' + (top.length === 1 ? '' : 's') + ' by times taken. Titles from the exams quiz bank.';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderLeaderboard();
    document.addEventListener('skills:page-shown', function (event) {
      if (event && event.detail && event.detail.page === 'leaderboard') renderLeaderboard();
    });
  });

  window.Leaderboard = { renderLeaderboard: renderLeaderboard, fetchTitles: fetchTitles };
})();
