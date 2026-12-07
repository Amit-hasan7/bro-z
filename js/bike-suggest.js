// ===== Bike search box (profile page): suggestions + auto-fill =====
// Needs js/bike-catalog.js. Fills the bike model, year and engine fields, and shows
// the specs that will appear in the carousel's information bar.
(() => {
  'use strict';

  const Bikes = window.HMBikes;
  const $ = id => document.getElementById(id);

  const input = $('bikeSearchInput');
  const list = $('bikeSuggest');
  const card = $('bikeAutoCard');
  const modelInput = $('profileBikeModelInput');
  const yearInput = $('profileBikeYearInput');
  const engineInput = $('profileBikeEngineInput');

  if (!Bikes || !input || !list || !card || !modelInput || !yearInput || !engineInput) return;

  let results = [];
  let active = -1;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function openList(open) {
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (!open) input.removeAttribute('aria-activedescendant');
  }

  function setActive(i) {
    active = i;
    Array.from(list.children).forEach((li, n) => {
      const on = n === i;
      li.classList.toggle('is-active', on);
      li.setAttribute('aria-selected', String(on));
      if (on) {
        input.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function render() {
    const q = input.value.trim();
    if (!q) { results = []; list.innerHTML = ''; openList(false); return; }

    results = Bikes.search(q, 8);
    if (!results.length) {
      list.innerHTML = '<li class="bikeSuggestEmpty" role="presentation">No match. Type your bike details manually below.</li>';
      active = -1;
      openList(true);
      return;
    }

    list.innerHTML = results.map((b, i) =>
      '<li class="bikeSuggestItem" role="option" id="bikeOpt' + i + '" data-i="' + i + '" aria-selected="false">' +
        '<b>' + esc(b.name) + '</b>' +
        '<span>' + esc(b.cc) + ' · ' + esc(Bikes.yearRange(b)) + '</span>' +
      '</li>'
    ).join('');
    openList(true);
    setActive(0);
  }

  function fire(el) { el.dispatchEvent(new Event('input', { bubbles: true })); }

  function choose(b) {
    if (!b) return;
    modelInput.value = b.name;
    yearInput.value = Bikes.defaultYear(b);
    engineInput.value = b.engine;
    [modelInput, yearInput, engineInput].forEach(fire);
    input.value = '';
    results = [];
    list.innerHTML = '';
    openList(false);
    refresh();
  }

  // Card under the search box: shows which specs the carousel will display.
  function refresh() {
    const b = Bikes.find(modelInput.value);
    if (!b) {
      const typed = modelInput.value.trim();
      card.hidden = !typed;
      card.innerHTML = typed
        ? '<p class="bikeAutoTitle">Not in the catalog</p><p class="bikeAutoText">Only the details you enter will show on your slide.</p>'
        : '';
      return;
    }

    const rows = [
      ['Engine', b.cc],
      ['Power', b.power],
      ['Torque', b.torque],
      ['Top speed', b.top],
      ['Mileage', b.mileage],
      ['Weight', b.weight],
      ['Fuel tank', b.tank],
      ['Gearbox', b.gearbox]
    ];
    card.hidden = false;
    card.innerHTML =
      '<p class="bikeAutoTitle">✓ ' + esc(b.name) + ' · ' + esc(Bikes.yearRange(b)) + '</p>' +
      '<p class="bikeAutoText">These specs will show in the information bar on your slide. Year defaults to the newest model year. Change it if yours is older.</p>' +
      '<dl class="bikeAutoGrid">' +
      rows.map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') +
      '</dl>';
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim()) render(); });

  input.addEventListener('keydown', e => {
    const isOpen = !list.hidden && results.length > 0;
    if (e.key === 'ArrowDown') {
      if (!isOpen) { render(); return; }
      e.preventDefault();
      setActive((active + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      if (!isOpen) return;
      e.preventDefault();
      setActive((active - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      // Enter must never submit the profile form
      e.preventDefault();
      if (isOpen && active >= 0) choose(results[active]);
    } else if (e.key === 'Escape') {
      if (!list.hidden) { e.preventDefault(); openList(false); }
    }
  });

  // mousedown (not click) so the input's blur does not close the list first
  list.addEventListener('mousedown', e => {
    const li = e.target.closest('.bikeSuggestItem');
    if (!li) return;
    e.preventDefault();
    choose(results[Number(li.dataset.i)]);
  });

  input.addEventListener('blur', () => { setTimeout(() => openList(false), 120); });

  // Manual typing in the model field also updates the card (and un-matches when edited)
  modelInput.addEventListener('input', refresh);

  window.HMBikeSuggest = { refresh };
  refresh();
})();
