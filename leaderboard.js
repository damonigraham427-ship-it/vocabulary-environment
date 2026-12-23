// Leaderboard (environment and section sites): the exams ON THIS SITE
// that have been taken, sorted by times taken. The site's own exams
// are the quiz links on its own pages. Counts come from the shared
// "exam-takes" localStorage counters. Each exam name is a retake
// link; Back returns to this page (back=leaderboard). The main exams
// site's Leaderboard is the one that covers the whole bank.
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
      if (a.closest('#leaderboard-list')) return;
      var url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch (err) { return; }
      var chapter = url.searchParams.get('chapter');
      if (chapter === null || exams[chapter]) return;
      var title = a.textContent.replace(/\s+/g, ' ').trim();
      if (!title) return;
      url.searchParams.set('back', 'leaderboard');
      exams[chapter] = { chapter: chapter, title: title, href: url.toString() };
    });
    return Object.keys(exams).map(function (k) { return exams[k]; });
  }

  function renderLeaderboard() {
    var list = document.getElementById('leaderboard-list');
    var status = document.getElementById('leaderboard-status');
    if (!list) return;
    var takes = readTakes();
    var rows = siteExams().filter(function (exam) {
      return parseInt(takes[exam.chapter], 10) > 0;
    }).map(function (exam) {
      return { title: exam.title, href: exam.href, count: parseInt(takes[exam.chapter], 10) };
    });
    rows.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.title.localeCompare(b.title);
    });
    list.innerHTML = '';
    rows.forEach(function (row) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = row.href;
      a.textContent = row.title;
      var count = document.createElement('span');
      count.textContent = ' \u2014 Taken ' + row.count + (row.count === 1 ? ' time' : ' times');
      li.appendChild(a);
      li.appendChild(count);
      list.appendChild(li);
    });
    if (status) {
      status.textContent = rows.length ? rows.length + ' test' + (rows.length === 1 ? '' : 's') + ' taken on this site.' : 'No tests taken on this site yet.';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderLeaderboard();
    window.addEventListener('pageshow', renderLeaderboard);
    document.addEventListener('click', function (event) {
      var tab = event.target && event.target.closest ? event.target.closest('[data-page="leaderboard"]') : null;
      if (tab) renderLeaderboard();
    });
  });

  window.SiteLeaderboard = { renderLeaderboard: renderLeaderboard };
})();
