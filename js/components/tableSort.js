/* Header-click sorting (2026-11-18, user — ESTEM "My requests" pattern).
 *
 * Opt-in: <table class="data-table" data-sortable>. Every heading with text becomes a button
 * (label + sort icon). Click: ascending; click again: descending, and so on (user, 2026-11-18 — no
 * third "back to default" click). The list's own order comes back only when the page is opened
 * again (the sort lives on the table element, not in storage). The sorted heading turns teal;
 * the arrow flips for descending.
 *
 * - Sorts on a cell's main value: [data-sort] if a cell sets one, else .cell-primary (rule 14
 *   cells), else the cell's text. Amounts and dates sort as numbers / dates; a blank or "—"
 *   counts as the lowest value (first going up, last going down).
 * - Rows that belong to the row above (activity row, CV row, post details) move with it.
 * - Draft rows and full-width rows (colspan, empty state) stay on top, unsorted.
 * - Renderers replace the tbody on every store change; the table keeps its sort in data
 *   attributes and re-applies it when its rows change (MutationObserver).
 * - Headings that hold a control (MOU Status filter select) are left alone.
 * The toolbar's Sort button stays a placeholder (user, 2026-11-18). */
(function () {
  'use strict';
  const FOLLOWER_CLASSES = ['activity-row', 'hire-cv-row', 'hire-row-details', 'cf-claim-row'];
  const PINNED_CLASSES = ['draft-row'];
  const observers = new WeakMap();

  const isFollower = (tr) => FOLLOWER_CLASSES.some((c) => tr.classList.contains(c));

  function headCells(table) {
    const row = table.tHead && table.tHead.rows[0];
    return row ? Array.from(row.cells) : [];
  }

  function canSort(th) {
    return !th.hasAttribute('data-nosort') && !th.querySelector('select, input, button:not(.th-sort)') &&
      th.textContent.trim() !== '';
  }

  function decorate(table) {
    headCells(table).forEach((th, i) => {
      if (th.querySelector('.th-sort') || !canSort(th)) return;
      const label = th.innerHTML;
      th.innerHTML = `<button type="button" class="th-sort" data-col="${i}">${label}` +
        '<svg class="icon th-sort-icon" aria-hidden="true"><use href="#icon-sort"></use></svg></button>';
    });
    paintHeadings(table);
  }

  function paintHeadings(table) {
    const col = table.dataset.sortCol;
    const dir = table.dataset.sortDir;
    headCells(table).forEach((th, i) => {
      const btn = th.querySelector('.th-sort');
      if (!btn) return;
      const on = col !== undefined && String(i) === col && dir;
      if (on) {
        btn.dataset.dir = dir;
        th.setAttribute('aria-sort', dir === 'desc' ? 'descending' : 'ascending');
      } else {
        delete btn.dataset.dir;
        th.removeAttribute('aria-sort');
      }
    });
  }

  /* Sort value of one cell: { kind: 'num' | 'date' | 'text' | 'blank', v } */
  function cellValue(td) {
    if (!td) return { kind: 'blank' };
    let raw = td.dataset.sort;
    if (raw == null) {
      const main = td.querySelector('.cell-primary');
      raw = (main || td).textContent;
    }
    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text || text === '—' || text === '-') return { kind: 'blank' };
    const num = text.replace(/[₹,\s]/g, '');
    if (/^-?\d+(\.\d+)?$/.test(num)) return { kind: 'num', v: parseFloat(num) };
    // Dates ("9 Sep 2026", "Ends Oct 2029", tenure "9 Sep 2026 – 8 Sep 2027"): the first date in the cell.
    const d = text.match(/\b(\d{1,2} )?[A-Za-z]{3,9} (19|20)\d{2}\b/);
    if (d && text.length <= 40) {
      const t = Date.parse(d[1] ? d[0] : '1 ' + d[0]);
      if (!isNaN(t)) return { kind: 'date', v: t };
    }
    return { kind: 'text', v: text.toLowerCase() };
  }

  function compare(a, b) {
    if (a.kind === 'blank' || b.kind === 'blank') return 0; // blanks are placed last separately
    if (a.kind === b.kind && a.kind !== 'text') return a.v - b.v;
    if (a.kind !== 'text' && b.kind !== 'text') return a.v - b.v;
    return String(a.v).localeCompare(String(b.v), undefined, { numeric: true });
  }

  function apply(table) {
    const tbody = table.tBodies[0];
    if (!tbody) return;
    const width = headCells(table).length;
    const pinned = [];
    const groups = [];
    Array.from(tbody.rows).forEach((tr) => {
      if (isFollower(tr) && groups.length) { groups[groups.length - 1].rows.push(tr); return; }
      const full = tr.cells.length < width && Array.from(tr.cells).some((c) => c.colSpan > 1);
      if (PINNED_CLASSES.some((c) => tr.classList.contains(c)) || full || tr.cells.length === 1) {
        pinned.push(tr);
        return;
      }
      groups.push({ lead: tr, rows: [tr] });
    });
    // The list's own order: stamp rows the renderer just drew (they arrive in that order).
    let next = groups.reduce((m, g) => Math.max(m, Number(g.lead.dataset.sortOrig || -1)), -1) + 1;
    groups.forEach((g) => { if (g.lead.dataset.sortOrig === undefined) g.lead.dataset.sortOrig = String(next++); });

    const col = table.dataset.sortCol;
    const dir = table.dataset.sortDir;
    if (col !== undefined && dir) {
      const idx = Number(col);
      const sign = dir === 'desc' ? -1 : 1;
      groups.forEach((g) => { g.val = cellValue(g.lead.cells[idx]); });
      groups.sort((a, b) => {
        // A blank counts as the lowest value (a draft, not yet signed): first going up, last going down.
        const ab = a.val.kind === 'blank';
        const bb = b.val.kind === 'blank';
        if (ab !== bb) return sign * (ab ? -1 : 1);
        const c = compare(a.val, b.val);
        return c !== 0 ? sign * c : Number(a.lead.dataset.sortOrig) - Number(b.lead.dataset.sortOrig);
      });
    } else {
      groups.sort((a, b) => Number(a.lead.dataset.sortOrig) - Number(b.lead.dataset.sortOrig));
    }

    const frag = document.createDocumentFragment();
    pinned.forEach((tr) => frag.appendChild(tr));
    groups.forEach((g, i) => {
      // Projects table stripes by class (a project + its activity row share one stripe).
      const stripe = (pinned.length + i) % 2 === 0 ? 'row-odd' : 'row-even'; // white first (UI-16)
      g.rows.forEach((tr) => {
        if (tr.classList.contains('row-even') || tr.classList.contains('row-odd')) {
          tr.classList.remove('row-even', 'row-odd');
          tr.classList.add(stripe);
        }
        frag.appendChild(tr);
      });
    });
    tbody.appendChild(frag);
  }

  /* Run fn without our own DOM changes waking the observer again. */
  function quietly(table, fn) {
    const obs = observers.get(table);
    if (obs) obs.disconnect();
    try { fn(); } finally { if (obs) watch(table, obs); }
  }

  function watch(table, obs) {
    obs.observe(table, { childList: true, subtree: true });
  }

  function refresh(table) {
    quietly(table, () => { decorate(table); apply(table); });
  }

  function init(table) {
    if (observers.has(table)) return;
    const obs = new MutationObserver((records) => {
      // Only row / heading changes matter, not edits inside a cell.
      const relevant = records.some((r) => r.target === table || r.target.nodeName === 'TBODY' ||
        r.target.nodeName === 'THEAD' || r.target.nodeName === 'TR' || r.target.nodeName === 'TH');
      if (relevant) refresh(table);
    });
    observers.set(table, obs);
    refresh(table);
  }

  function initAll(root) {
    (root || document).querySelectorAll('table[data-sortable]').forEach(init);
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('table[data-sortable] .th-sort');
    if (!btn) return;
    e.preventDefault();
    const table = btn.closest('table');
    const col = btn.dataset.col;
    const same = table.dataset.sortCol === col;
    table.dataset.sortCol = col;
    table.dataset.sortDir = same && table.dataset.sortDir === 'asc' ? 'desc' : 'asc';
    refresh(table);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll());
  else initAll();

  window.MyIITB = window.MyIITB || {};
  window.MyIITB.TableSort = { init, initAll, refresh };
})();
