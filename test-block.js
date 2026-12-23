// Test Block move system, adapted from the exams site's test-block.js.
// Three blocks instead of one. Every expandable tab (details.emt-step)
// gets buttons to send it to TB 1, 2 or 3; tabs on a Test Block
// page get "Send back", returning them to their exact original spot.
// Moves persist in localStorage under the existing key
// "exams-test-block-v1", so the owner's current list is preserved:
// entries without a block (from the exams site) map to TB 1.
// Tab ids are deterministic (title slug + home page + position on that
// page), so a saved entry still matches its tab after a reload.
// Content pages are empty shells for now, so the system scans on load
// and observes for tabs added later.
(function () {
  'use strict';
  var STORAGE_KEY = 'exams-test-block-v1';
  var BLOCKS = [1, 2, 3];

  function loadState() {
    try {
      var state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(state) ? state : [];
    } catch (err) { return []; }
  }
  function saveState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) {}
  }
  function normalize(entry) {
    if (!entry || typeof entry !== 'object') return null;
    var block = entry.block === 'done' ? 'done' : parseInt(entry.block, 10);
    if (block !== 'done' && BLOCKS.indexOf(block) === -1) block = 1;
    return { id: String(entry.id || ''), title: String(entry.title || ''), html: String(entry.html || ''), page: String(entry.page || ''), index: parseInt(entry.index, 10) || 0, block: block };
  }
  function slug(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'tab';
  }
  function tabId(tab) {
    if (!tab.dataset.testBlockId) {
      var page = homePageOf(tab);
      var siblings = tabsOnPage(page);
      var index = siblings.indexOf(tab);
      tab.dataset.testBlockId = slug(tabTitle(tab)) + '--' + (page || 'unknown') + '-' + (index < 0 ? 0 : index);
    }
    return tab.dataset.testBlockId;
  }
  function tabTitle(tab) {
    var summary = tab.querySelector('summary');
    if (!summary) return tab.textContent.trim();
    var clone = summary.cloneNode(true);
    var controls = clone.querySelector('.test-block-controls');
    if (controls) controls.remove();
    return clone.textContent.trim();
  }
  function homePageOf(tab) {
    var page = tab.closest('.pamphlet-page');
    return page ? page.dataset.page : '';
  }
  function tabsOnPage(pageId) {
    var page = document.querySelector('.pamphlet-page[data-page="' + pageId + '"]');
    if (!page) return [];
    return Array.prototype.slice.call(page.querySelectorAll('details.emt-step'));
  }
  function blockList(block) {
    return document.querySelector('.test-block-list[data-test-block="' + block + '"]');
  }
  function isOnTestBlock(tab) {
    return !!tab.closest('.test-block-list');
  }
  function isOnDone(tab) {
    var list = tab.closest('.test-block-list');
    return !!list && list.dataset.testBlock === 'done';
  }

  function ensureControls(tab) {
    var summary = tab.querySelector('summary');
    if (!summary) return;
    var mode = isOnDone(tab) ? 'done' : (isOnTestBlock(tab) ? 'block' : 'home');
    var controls = summary.querySelector('.test-block-controls');
    if (controls && controls.dataset.mode === mode) return;
    if (!controls) {
      controls = document.createElement('div');
      controls.className = 'test-block-controls';
      summary.appendChild(controls);
    }
    controls.dataset.mode = mode;
    controls.innerHTML = '';
    function addBackButton() {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'send-back-btn';
      back.textContent = 'Send back';
      back.addEventListener('click', function (event) { event.preventDefault(); event.stopPropagation(); sendBack(tab); });
      controls.appendChild(back);
    }
    function addBlockButtons() {
      BLOCKS.forEach(function (block) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'TB ' + block;
        btn.addEventListener('click', function (event) { event.preventDefault(); event.stopPropagation(); moveToTestBlock(tab, block); });
        controls.appendChild(btn);
      });
    }
    function addDoneButton() {
      var doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'done-btn';
      doneBtn.textContent = 'Done';
      doneBtn.addEventListener('click', function (event) { event.preventDefault(); event.stopPropagation(); moveToDone(tab); });
      controls.appendChild(doneBtn);
    }
    if (mode === 'block') { addBackButton(); addDoneButton(); }
    else if (mode === 'done') { addBlockButtons(); addBackButton(); }
    else { addBlockButtons(); addDoneButton(); }
    controls.addEventListener('click', function (event) { event.stopPropagation(); });
  }

  function homeSpot(tab, state, id) {
    var existing = null;
    state.forEach(function (e) { if (e.id === id) existing = e; });
    if (isOnTestBlock(tab) && existing) return { page: existing.page, index: existing.index };
    var homePage = homePageOf(tab);
    var siblings = tabsOnPage(homePage);
    var index = siblings.indexOf(tab);
    return { page: homePage, index: index < 0 ? 0 : index };
  }

  function moveToTestBlock(tab, block) {
    var state = loadState().map(normalize).filter(Boolean);
    var id = tabId(tab);
    var spot = homeSpot(tab, state, id);
    state = state.filter(function (e) { return e.id !== id; });
    state.push({ id: id, title: tabTitle(tab), html: tab.outerHTML, page: spot.page, index: spot.index, block: block });
    saveState(state);
    var list = blockList(block);
    if (list) { list.appendChild(tab); ensureControls(tab); }
    if (window.SkillsPamphlet) window.SkillsPamphlet.showPage('test-block-' + block);
  }

  function moveToDone(tab) {
    var state = loadState().map(normalize).filter(Boolean);
    var id = tabId(tab);
    var spot = homeSpot(tab, state, id);
    state = state.filter(function (e) { return e.id !== id; });
    state.push({ id: id, title: tabTitle(tab), html: tab.outerHTML, page: spot.page, index: spot.index, block: 'done' });
    saveState(state);
    var list = blockList('done');
    if (list) { list.appendChild(tab); ensureControls(tab); }
    if (window.SkillsPamphlet) window.SkillsPamphlet.showPage('done');
  }

  function sendBack(tab) {
    var state = loadState().map(normalize).filter(Boolean);
    var id = tabId(tab);
    var entry = null;
    state = state.filter(function (e) { if (e.id === id) { entry = e; return false; } return true; });
    saveState(state);
    if (!entry) return;
    var page = document.querySelector('.pamphlet-page[data-page="' + entry.page + '"]');
    var container = page ? (page.querySelector('.environment') || page) : null;
    if (container) {
      var siblings = tabsOnPage(entry.page);
      var before = siblings[entry.index] || null;
      if (before) container.insertBefore(tab, before); else container.appendChild(tab);
    }
    ensureControls(tab);
    if (window.SkillsPamphlet && entry.page) window.SkillsPamphlet.showPage(entry.page);
  }

  function restoreTestBlocks() {
    var state = loadState().map(normalize).filter(Boolean);
    state.forEach(function (entry) {
      var tab = document.querySelector('details.emt-step[data-test-block-id="' + entry.id + '"]');
      if (!tab) return;
      var list = blockList(entry.block);
      if (list && !tab.closest('.test-block-list')) list.appendChild(tab);
      ensureControls(tab);
    });
  }

  function scan() {
    document.querySelectorAll('details.emt-step').forEach(function (tab) {
      tabId(tab);
      ensureControls(tab);
    });
    restoreTestBlocks();
  }

  document.addEventListener('DOMContentLoaded', function () {
    scan();
    if (window.MutationObserver) {
      var timer = null;
      var observer = new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () { timer = null; scan(); }, 100);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });

  window.TestBlock = { moveToTestBlock: moveToTestBlock, moveToDone: moveToDone, sendBack: sendBack, loadState: loadState, STORAGE_KEY: STORAGE_KEY };
})();
