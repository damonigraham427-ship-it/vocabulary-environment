// In-Person Skills Environment pamphlet.
// Adapted from the exams site's pamphlet.js: bubble pages, a scrollable
// page-selection bar, per-tab reorder controls, device-saved order
// (localStorage), and a Reset order control. Page ids here are names,
// not numbers, because this pamphlet's pages are Page 7, Page 8, Page 9,
// TB 1-3 and Leaderboard.
(function () {
  'use strict';
  var ORDER_KEY = 'vocabulary-environment-page-order';
  var DEFAULT_ORDER = ['environment','test-block-1','test-block-2','test-block-3','leaderboard','zero-attempts','done'];
  var TITLES = {
    'environment': 'Vocabulary',
    'test-block-1': 'TB 1',
    'test-block-2': 'TB 2',
    'test-block-3': 'TB 3',
    'leaderboard': 'Leaderboard',
    'zero-attempts': '0 Attempts',
    'done': 'Done'
  };

  function readOrder() {
    try {
      var saved = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) {
        var clean = saved.filter(function (id) { return DEFAULT_ORDER.indexOf(id) !== -1; });
        DEFAULT_ORDER.forEach(function (id) { if (clean.indexOf(id) === -1) clean.push(id); });
        return clean;
      }
    } catch (err) {}
    return DEFAULT_ORDER.slice();
  }

  function saveOrder(order) {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (err) {}
  }

  function tabs() { return Array.prototype.slice.call(document.querySelectorAll('.page-tab')); }
  function pages() { return Array.prototype.slice.call(document.querySelectorAll('.pamphlet-page')); }

  function applyOrder(order) {
    var bar = document.getElementById('page-bar');
    if (!bar) return;
    order.forEach(function (id) {
      var tab = bar.querySelector('.page-tab[data-page="' + id + '"]');
      if (tab) bar.appendChild(tab);
    });
  }

  function showPage(pageId, opts) {
    opts = opts || {};
    if (DEFAULT_ORDER.indexOf(pageId) === -1) pageId = DEFAULT_ORDER[0];
    pages().forEach(function (page) {
      page.classList.toggle('active', page.dataset.page === pageId);
    });
    tabs().forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.dataset.page === pageId ? 'true' : 'false');
    });
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('page', pageId);
      history.replaceState(null, '', url.toString());
    } catch (err) {}
    if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    document.dispatchEvent(new CustomEvent('skills:page-shown', { detail: { page: pageId } }));
    return pageId;
  }

  function movePage(pageId, dir) {
    var order = readOrder();
    var i = order.indexOf(pageId);
    var j = i + dir;
    if (i === -1 || j < 0 || j >= order.length) return;
    var moved = order.splice(i, 1)[0];
    order.splice(j, 0, moved);
    saveOrder(order);
    applyOrder(order);
  }

  function showInner(container, partId) {
    var innerTabs = container.querySelectorAll('.inner-page-tab');
    var innerPages = container.querySelectorAll('.inner-page');
    innerTabs.forEach(function (t) { t.classList.toggle('active', t.dataset.innerPage === partId); });
    innerPages.forEach(function (p) { p.classList.toggle('active', p.dataset.innerPage === partId); });
    document.dispatchEvent(new CustomEvent('skills:inner-page-shown', { detail: { container: container.dataset.inner, part: partId } }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyOrder(readOrder());
    tabs().forEach(function (tab) {
      tab.addEventListener('click', function (event) {
        if (event.target.closest('.move-btn')) return;
        showPage(tab.dataset.page);
      });
      tab.querySelectorAll('.move-btn').forEach(function (btn) {
        var move = function (event) {
          event.preventDefault();
          event.stopPropagation();
          movePage(tab.dataset.page, parseInt(btn.dataset.move, 10) || 0);
        };
        btn.addEventListener('click', move);
        btn.addEventListener('keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') move(event);
        });
      });
    });
    var reset = document.querySelector('.reset-order');
    if (reset) {
      reset.addEventListener('click', function () {
        try { localStorage.removeItem(ORDER_KEY); } catch (err) {}
        applyOrder(DEFAULT_ORDER.slice());
      });
    }
    document.querySelectorAll('.inner-pamphlet').forEach(function (container) {
      container.querySelectorAll('.inner-page-tab').forEach(function (tab) {
        tab.addEventListener('click', function () { showInner(container, tab.dataset.innerPage); });
      });
    });
    var initial = 'environment';
    try {
      var requested = new URLSearchParams(window.location.search).get('page');
      if (requested && DEFAULT_ORDER.indexOf(requested) !== -1) initial = requested;
    } catch (err) {}
    showPage(initial, { scroll: false });
  });

  window.SkillsPamphlet = { showPage: showPage, movePage: movePage, readOrder: readOrder, DEFAULT_ORDER: DEFAULT_ORDER, TITLES: TITLES };
})();
