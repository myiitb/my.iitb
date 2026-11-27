/**
 * List filter bar (2026-11-23, user — "like the Claim funds filter"): one block of filters under a list's toolbar,
 * each a label followed by its options, in the Claim funds look (`.cf-filters` / `.cf-filter`). Filters combine
 * (every group must match; inside a group any ticked option matches). Nothing is saved: the bar resets on reload,
 * like sorting.
 *
 * Group kinds:
 *   checks  — options [{value, label, disabled?, title?}]; test(row, Set of ticked values)
 *   radios  — options [{value, label}] with '' = Any (shown first); test(row, value)
 *   select  — options [{value, label}] or [{group, options:[…]}]; first option "All"; test(row, value)
 *   range   — number from – to; value(row) → number
 *   dates   — date from – to; value(row) → Date or null
 * Any group may carry `disabled: true` + `title` (e.g. Invoice, not tracked yet) — shown greyed, never applied.
 *
 * MyIITB.ListFilters.mount(el, groups, onChange) → { test(row), activeCount(), clear() }
 */
(function () {
  window.MyIITB = window.MyIITB || {};
  const esc = (v) => (MyIITB.UI && MyIITB.UI.escapeHtml ? MyIITB.UI.escapeHtml(v) : String(v == null ? '' : v));

  function parseNum(v) {
    const n = Number(String(v || '').replace(/[^\d.]/g, ''));
    return String(v || '').trim() && isFinite(n) ? n : null;
  }

  function groupHtml(g) {
    const off = g.disabled ? ' is-off' : '';
    const tip = g.title ? ` title="${esc(g.title)}"` : '';
    const dis = g.disabled ? ' disabled' : '';
    const label = `<span class="cf-filter-label">${esc(g.label)}</span>`;
    if (g.kind === 'checks') {
      return `<div class="cf-filter${off}" role="group" aria-label="${esc(g.label)}" data-group="${g.key}"${tip}>${label}` +
        g.options.map((o) => `<label${o.title ? ` title="${esc(o.title)}"` : ''}><input type="checkbox" value="${esc(o.value)}"${dis || (o.disabled ? ' disabled' : '')}> ${esc(o.label)}</label>`).join('') +
        '</div>';
    }
    if (g.kind === 'radios') {
      const opts = [{ value: '', label: 'Any' }].concat(g.options);
      return `<div class="cf-filter${off}" role="radiogroup" aria-label="${esc(g.label)}" data-group="${g.key}"${tip}>${label}` +
        opts.map((o, i) => `<label><input type="radio" name="lf-${g.key}" value="${esc(o.value)}"${i === 0 ? ' checked' : ''}${dis}> ${esc(o.label)}</label>`).join('') +
        '</div>';
    }
    if (g.kind === 'select') {
      const opt = (o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`;
      const body = g.options.map((o) => (o.group
        ? `<optgroup label="${esc(o.group)}">${o.options.map(opt).join('')}</optgroup>` : opt(o))).join('');
      return `<div class="cf-filter${off}" data-group="${g.key}"${tip}>${label}` +
        `<select class="field-select cf-select" aria-label="${esc(g.label)}"${dis}><option value="">${esc(g.all || 'All')}</option>${body}</select></div>`;
    }
    if (g.kind === 'range') {
      return `<div class="cf-filter${off}" data-group="${g.key}"${tip}>${label}` +
        `<input class="field-input cf-num" type="text" inputmode="numeric" placeholder="From" aria-label="${esc(g.label)} from" data-end="from"${dis}>` +
        `<span>–</span><input class="field-input cf-num" type="text" inputmode="numeric" placeholder="To" aria-label="${esc(g.label)} to" data-end="to"${dis}></div>`;
    }
    if (g.kind === 'dates') {
      return `<div class="cf-filter${off}" data-group="${g.key}"${tip}>${label}` +
        `<input class="field-input cf-date" type="date" aria-label="${esc(g.label)} from" data-end="from"${dis}>` +
        `<span>–</span><input class="field-input cf-date" type="date" aria-label="${esc(g.label)} to" data-end="to"${dis}></div>`;
    }
    return '';
  }

  function mount(el, groups, onChange) {
    if (!el) return { test: () => true, activeCount: () => 0, clear() {} };
    el.classList.add('cf-filters', 'list-filters');
    el.innerHTML = groups.map(groupHtml).join('') +
      '<button type="button" class="link-btn" data-lf-clear hidden>Clear filters</button>';

    // Current value of each group, read from the controls.
    function read(g) {
      const box = el.querySelector(`[data-group="${g.key}"]`);
      if (!box || g.disabled) return null;
      if (g.kind === 'checks') {
        const set = new Set(Array.from(box.querySelectorAll('input:checked')).map((i) => i.value));
        return set.size ? set : null;
      }
      if (g.kind === 'radios') return (box.querySelector('input:checked') || {}).value || null;
      if (g.kind === 'select') return box.querySelector('select').value || null;
      const from = box.querySelector('[data-end="from"]').value;
      const to = box.querySelector('[data-end="to"]').value;
      if (g.kind === 'range') {
        const f = parseNum(from), t = parseNum(to);
        return f == null && t == null ? null : { from: f, to: t };
      }
      if (!from && !to) return null;
      return { from: from ? new Date(from + 'T00:00:00') : null, to: to ? new Date(to + 'T23:59:59') : null };
    }

    function active() {
      return groups.map((g) => ({ g, v: read(g) })).filter((x) => x.v != null);
    }

    function test(row) {
      return active().every(({ g, v }) => {
        if (g.kind === 'range') {
          const n = g.value(row);
          if (n == null) return false;
          return (v.from == null || n >= v.from) && (v.to == null || n <= v.to);
        }
        if (g.kind === 'dates') {
          const d = g.value(row);
          if (!d) return false;
          return (!v.from || d >= v.from) && (!v.to || d <= v.to);
        }
        return g.test(row, v);
      });
    }

    function sync() {
      const n = active().length;
      const clear = el.querySelector('[data-lf-clear]');
      if (clear) clear.hidden = !n;
      if (onChange) onChange(n);
    }

    el.addEventListener('change', sync);
    el.addEventListener('input', (e) => { if (e.target.matches('.cf-num')) sync(); });
    el.querySelector('[data-lf-clear]').addEventListener('click', () => api.clear());

    const api = {
      test,
      activeCount: () => active().length,
      clear() {
        el.querySelectorAll('input[type="checkbox"]').forEach((i) => { i.checked = false; });
        el.querySelectorAll('input[type="radio"]').forEach((i) => { i.checked = i.value === ''; });
        el.querySelectorAll('select').forEach((s) => { s.value = ''; });
        el.querySelectorAll('.cf-num, .cf-date').forEach((i) => { i.value = ''; });
        sync();
      }
    };
    return api;
  }

  /* Shared helpers for the Dean's lists. */
  const CENTRE_RE = /centre|center|school|climate studies|educational technology|systems and control|industrial engineering and operations/i;
  /** Department / centre options as two option groups, from the faculty directory plus any unit on the rows. */
  function unitOptions(extra) {
    const all = new Set((MyIITB.FACULTY_DIRECTORY || []).map((p) => p.dept).concat(extra || []).filter(Boolean));
    all.delete('Office of Dean R&D');
    const list = Array.from(all).sort();
    const toOpt = (d) => ({ value: d, label: d });
    return [
      { group: 'Departments', options: list.filter((d) => !CENTRE_RE.test(d)).map(toOpt) },
      { group: 'Centres and schools', options: list.filter((d) => CENTRE_RE.test(d)).map(toOpt) }
    ];
  }
  /** "₹48,00,000" → 4800000 */
  function amount(v) { return parseNum(v); }
  function date(v) {
    if (!v) return null;
    const d = new Date(String(v).replace(/Sept/, 'Sep'));
    return isNaN(d) ? null : d;
  }

  MyIITB.ListFilters = { mount, unitOptions, amount, date, CENTRE_RE };
})();
