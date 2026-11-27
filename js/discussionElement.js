/**
 * Discussion element — STANDALONE REVIEW PROTOTYPE (2026-11-24). Not wired into any Drona page.
 *
 * Copies the budget app's discussion (Budget requests scenarios, July 2026, slides 10–13 / 17–21 / 30–32):
 * one short paragraph per post — name, designation, date and time, then the text — in small type, at the
 * bottom of the record; under it, only for whoever has the next move, one comment box with the host app's
 * buttons under it. The text in the box becomes the post when a button is clicked.
 * Long posts show 2 lines, then "… more" (Instagram style; no "less").
 *
 * Shared element: an app attaches a discussion to an object key ("project:DRP/402/2026",
 * "mou:MOU/2026/042#v3" — one MOU version) and posts / reads through it.
 *
 *   MyIITB.Discussion.list(key)                       → posts [{ name, designation, role, at, text, kind }]
 *   MyIITB.Discussion.post(key, { name, designation, role, text, kind })
 *   MyIITB.Discussion.render(el, key, {
 *     composer: null | { placeholder, actions: [{ id, label, style: 'primary' | 'secondary', needsText, defaultText }] },
 *     onAction(actionId, text)                        // host app decides what the move does; the element posts first
 *   })
 *
 * Storage: localStorage key "myiitb_v3_discussion_proto" only — never myiitb_v3_state.
 */
(function (global) {
  'use strict';
  const KEY = 'myiitb_v3_discussion_proto';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* private window: memory only */ }
  }
  let mem = load();
  if (!mem.threads) mem.threads = {};

  function list(key) { return (mem.threads[key] || []).slice(); }
  function post(key, p) {
    const entry = {
      name: p.name, designation: p.designation, role: p.role || '',
      at: p.at || new Date().toISOString(), text: String(p.text || '').trim(), kind: p.kind || 'comment'
    };
    (mem.threads[key] = mem.threads[key] || []).push(entry);
    save(mem);
    return entry;
  }
  function getExtra(name) { return mem[name]; }
  function setExtra(name, v) { mem[name] = v; save(mem); }
  function reset() { mem = { threads: {} }; save(mem); }

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** "24 Nov 2026, 10:42 am" — the MOU Versions format. */
  function fmt(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + h + ':' + m + ' ' + ap;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  /** Links in a post open in a new tab (the budget app asks for links for longer text). */
  function linkify(s) {
    return esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  function postHtml(p) {
    return '<li class="disc-post">' +
      '<p class="disc-text">' +
        '<span class="disc-who">' + esc(p.name) + '</span> ' +
        '<span class="disc-meta">(' + esc(p.designation) + ' · ' + esc(fmt(p.at)) + ')</span> ' +
        linkify(p.text) +
      '</p>' +
      '<button type="button" class="disc-more" hidden>… more</button>' +
    '</li>';
  }

  /** Show "… more" only on posts that run past 2 lines. Re-checked on resize. */
  function clampCheck(root) {
    root.querySelectorAll('.disc-post').forEach((li) => {
      const p = li.querySelector('.disc-text');
      const more = li.querySelector('.disc-more');
      if (li.classList.contains('is-open')) { more.hidden = true; return; }
      more.hidden = !(p.scrollHeight > p.clientHeight + 1);
    });
  }

  function render(el, key, opts) {
    opts = opts || {};
    const posts = list(key);
    const c = opts.composer;
    let html = '';
    if (posts.length) html += '<ol class="disc-posts">' + posts.map(postHtml).join('') + '</ol>';
    if (c) {
      html += '<div class="disc-composer">' +
        '<textarea class="field-textarea disc-input" rows="1" aria-label="Comment" placeholder="' + esc(c.placeholder || 'Comment') + '"></textarea>' +
        '<div class="disc-actions">' +
          c.actions.map((a) =>
            '<button type="button" class="' + (a.style === 'primary' ? 'btn-accept' : 'btn-clarify') + ' disc-btn" data-act="' + esc(a.id) + '"' +
            (a.needsText ? ' data-needs-text disabled' : '') + '>' + esc(a.label) + '</button>').join('') +
        '</div>' +
      '</div>';
    }
    // Nothing to show, nothing rendered (rule 9): no posts and no move → the element is empty.
    el.innerHTML = html;
    el.hidden = !html;

    el.querySelectorAll('.disc-more').forEach((b) => b.addEventListener('click', () => {
      b.closest('.disc-post').classList.add('is-open'); b.hidden = true;
    }));
    requestAnimationFrame(() => clampCheck(el));

    const input = el.querySelector('.disc-input');
    if (input) {
      const sync = () => {
        const has = !!input.value.trim();
        el.querySelectorAll('[data-needs-text]').forEach((b) => { b.disabled = !has; });
        if (!('fieldSizing' in input.style)) { input.style.height = 'auto'; input.style.height = input.scrollHeight + 2 + 'px'; }
      };
      input.addEventListener('input', sync);
      el.querySelectorAll('.disc-btn').forEach((b) => b.addEventListener('click', () => {
        const a = c.actions.find((x) => x.id === b.dataset.act);
        const text = input.value.trim() || a.defaultText || '';
        if (a.needsText && !input.value.trim()) return;
        if (opts.onAction) opts.onAction(a.id, text);
      }));
    }
  }

  let resizeT = null;
  global.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => document.querySelectorAll('[data-discussion]').forEach(clampCheck), 120);
  });

  global.MyIITB = global.MyIITB || {};
  global.MyIITB.Discussion = { list, post, render, reset, formatAt: fmt, getExtra, setExtra, STORAGE_KEY: KEY };
})(window);
