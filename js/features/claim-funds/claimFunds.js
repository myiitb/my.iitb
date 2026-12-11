/* Claim funds (2026-11-19, user — spec md files/specs/claim-funds.md).
 * Replaces Drona's "List of Unidentified amounts" + "Claim for Unidentified amounts" pages with one table:
 * Claim opens a line under the row (project · supporting documents · details · Cancel / Claim) instead of
 * a second page. A claim goes to the project's dealing staff, who credits it to the project and quotes the
 * SAP document number (State.creditClaim; the prototype runs that step from "Skip to credited ›").
 * Filters are Drona's: currency · only PFMS schemes (+ scheme no.) · amount from–to · fund date from–to,
 * and one search over sender, narration, Ref. No., PFMS transaction ID and UTR. */
(function (global) {
  'use strict';
  const MyIITB = global.MyIITB;
  const S = () => MyIITB.State;
  const UI = () => MyIITB.UI;
  const esc = (s) => MyIITB.UI.escapeHtml(s == null ? '' : String(s));

  const DOC_NAMES = ['Sanction letter.pdf', 'Letter from the agency.pdf', 'Transfer details.pdf'];
  const MAX_DOCS = 3;

  const ui = {
    mode: 'open',          // open = Unclaimed · mine = Claimed by me
    openId: null,          // credit whose claim line is open
    draft: { project: '', docs: [], note: '' },
    notice: '',
    preselect: ''
  };

  /* ---------- helpers ---------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(iso, withYear) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '—';
    return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + (withYear === false ? '' : ' ' + m[1]);
  }
  function fmtAmount(c) {
    const n = Number(c.amount) || 0;
    if ((c.currency || 'INR') === 'INR') return '₹' + n.toLocaleString('en-IN');
    return c.currency + ' ' + n.toLocaleString('en-US');
  }
  function parseNum(v) {
    const n = Number(String(v || '').replace(/[^0-9.]/g, ''));
    return String(v || '').trim() === '' || !Number.isFinite(n) ? null : n;
  }
  const val = (id) => (document.getElementById(id) || {}).value || '';

  function session() { return S().getSession() || {}; }
  function credits() { return S().list('unidentifiedCredits') || []; }

  /** The PI's projects a credit can be claimed for: their own, not closed or rejected. */
  function myProjects() {
    const code = session().code;
    return (S().list('projects') || []).filter((p) => p.piCode === code && !/closed|reject|complete/i.test(p.status || ''));
  }
  function projectLabel(p) { return (p.code || p.id) + ' — ' + (p.title || ''); }

  /* ---------- filtering ---------- */
  function filters() {
    const cur = (document.querySelector('input[name="cfCurrency"]:checked') || {}).value || 'all';
    return {
      q: val('cfSearch').trim().toLowerCase(),
      cur,
      pfms: !!(document.getElementById('cfPfms') || {}).checked,
      scheme: val('cfScheme').trim(),
      amtFrom: parseNum(val('cfAmtFrom')),
      amtTo: parseNum(val('cfAmtTo')),
      dFrom: val('cfDateFrom'),
      dTo: val('cfDateTo')
    };
  }
  function anyFilter(f) {
    return f.cur !== 'all' || f.pfms || f.amtFrom != null || f.amtTo != null || f.dFrom || f.dTo;
  }
  function rows() {
    const f = filters();
    const me = session().code;
    return credits()
      .filter((c) => ui.mode === 'mine' ? c.claimedBy && c.claimedBy === me : !c.claimedBy)
      .filter((c) => {
        if (f.q) {
          const hay = [c.sender, c.narration, c.refNo, c.pfmsTxnId, c.utr, c.account].join(' ').toLowerCase();
          if (hay.indexOf(f.q) === -1) return false;
        }
        const inr = (c.currency || 'INR') === 'INR';
        if (f.cur === 'inr' && !inr) return false;
        if (f.cur === 'foreign' && inr) return false;
        if (f.pfms && !c.pfmsTxnId) return false;
        if (f.pfms && f.scheme && String(c.pfmsScheme) !== f.scheme) return false;
        if (f.amtFrom != null && Number(c.amount) < f.amtFrom) return false;
        if (f.amtTo != null && Number(c.amount) > f.amtTo) return false;
        if (f.dFrom && c.dated < f.dFrom) return false;
        if (f.dTo && c.dated > f.dTo) return false;
        return true;
      })
      .sort((a, b) => (b.dated || '').localeCompare(a.dated || '') || String(b.refNo).localeCompare(String(a.refNo)));
  }

  /* ---------- cells (rule 14: reference above · main value · meta below) ---------- */
  function receivedCell(c) {
    const entered = c.enteredOn && c.enteredOn !== c.dated ? 'Entered ' + fmtDate(c.enteredOn, false) : '';
    // Re-assigned (2026-12-09, user — chips are never cut): the chip is its own line under the date, not the end of a
    // one-line meta that ends in "…"; the entered date moves to its hover.
    const tip = [entered, 'Claimed earlier and put back on the list'].filter(Boolean).join(' · ');
    return '<p class="cell-meta cell-ref">Ref. ' + esc(c.refNo) + '</p>' +
      '<p class="cell-primary" data-sort="' + esc(c.dated) + '">' + esc(fmtDate(c.dated)) + '</p>' +
      (c.reassigned ? UI().chipHtml('draft', 'Re-assigned', 'cf-chip', ' title="' + esc(tip) + '"')
        : entered ? '<p class="cell-meta">' + esc(entered) + '</p>' : '');
  }
  function fromCell(c) {
    const ref = c.pfmsTxnId ? 'PFMS ' + c.pfmsTxnId : (c.utr || '');
    return (ref ? '<p class="cell-meta cell-ref" title="' + esc(ref) + '">' + esc(ref) + '</p>' : '') +
      '<p class="cell-primary">' + esc(c.sender || '—') + '</p>' +
      '<p class="cell-meta cell-sub" title="' + esc(c.narration) + '">' + esc(c.narration) + '</p>';
  }
  function accountCell(c) {
    const parts = String(c.account || '').split(' · ');
    const meta = parts.slice(1).filter((p) => !/^ZBSA \d+$/.test(p) || !c.pfmsScheme);
    if (c.pfmsScheme) meta.unshift('PFMS scheme ' + c.pfmsScheme);
    return '<p class="cell-primary">' + esc(parts[0] || '—') + '</p>' +
      (meta.length ? '<p class="cell-meta cell-sub" title="' + esc(meta.join(' · ')) + '">' + esc(meta.join(' · ')) + '</p>' : '');
  }
  function amountCell(c) {
    return '<p class="cell-mono" data-sort="' + esc(c.amount) + '">' + esc(fmtAmount(c)) + '</p>';
  }
  function lastCell(c) {
    if (ui.mode === 'open') {
      const open = ui.openId === c.id;
      return '<button type="button" class="btn-accept btn-table-review" data-claim="' + esc(c.id) + '"' + (open ? ' disabled' : '') + '>' + UI().verbHtml('Claim') + '</button>';
    }
    const p = S().findById('projects', c.claimedFor) || {};
    const cl = c.claim || {};
    const chip = cl.status === 'credited'
      ? UI().chipHtml('active', 'Credited')
      : UI().chipHtml('pending', 'With dealing staff', '', ' title="' + esc(cl.dealingStaff ? cl.dealingStaff + ' credits it to the project' : 'The dealing staff credits it to the project') + '"');
    const lines = ['For ' + (p.code || c.claimedFor || '—')];
    if (cl.status === 'credited' && cl.docNo) lines.push('Doc no. ' + cl.docNo);
    return chip + lines.map((t) => '<p class="cell-meta">' + esc(t) + '</p>').join('') +
      (cl.status === 'sent' ? '<p class="cell-meta"><button type="button" class="link-btn proto-skip" data-skip-credit="' + esc(c.id) + '" title="Prototype: does the dealing staff\'s step">Skip to credited ›</button></p>' : '');
  }

  /* ---------- claim line (Drona's "Claim for Unidentified amounts", inline) ---------- */
  function claimRowHtml(c) {
    const projects = myProjects();
    const d = ui.draft;
    const opts = '<option value="">Select a project</option>' + projects.map((p) =>
      '<option value="' + esc(p.id || p.code) + '"' + ((p.id || p.code) === d.project ? ' selected' : '') + '>' + esc(projectLabel(p)) + '</option>').join('');
    const docs = d.docs.map((name, i) =>
      '<span class="cf-doc"><svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>' + esc(name) +
      '<button type="button" class="inventor-remove" data-doc-remove="' + i + '" aria-label="Remove ' + esc(name) + '">×</button></span>').join('');
    const canAddDoc = d.docs.length < MAX_DOCS;
    const ready = d.project && d.docs.length;
    return '<tr class="cf-claim-row"><td colspan="6"><div class="cf-claim">' +
      '<div class="cf-claim-field"><label for="cfProject">Claim ' + esc(fmtAmount(c)) + ' for*</label>' +
        '<select class="field-input" id="cfProject">' + opts + '</select>' +
        (projects.length ? '' : '<p class="hint">You have no projects to claim for.</p>') + '</div>' +
      '<div class="cf-claim-field"><span class="cf-field-label">Supporting documents*</span>' +
        '<p class="hint">Sanction letter for a government grant, a letter from the agency for a private one, or the transfer details the agency sent. Up to 3.</p>' +
        (docs ? '<div class="cf-docs">' + docs + '</div>' : '') +
        (canAddDoc ? '<div class="file-upload-control cf-drop" data-doc-add><span class="file-name">' + (d.docs.length ? 'Add another document' : 'Drop a document here, or upload') + '</span>' +
          '<button class="file-upload-btn" type="button">Upload</button></div>' : '') +
      '</div>' +
      '<div class="cf-claim-field"><label for="cfNote">Details</label>' +
        '<textarea class="field-input" id="cfNote" rows="2" placeholder="Anything that shows this money is for your project">' + esc(d.note) + '</textarea></div>' +
      '<div class="cf-claim-actions"><button type="button" class="btn-outline" data-claim-cancel>Cancel</button>' +
        '<button type="button" class="btn-primary" data-claim-send' + (ready ? '' : ' disabled') + ' title="' + (ready ? '' : 'Pick a project and add a document') + '">Claim</button></div>' +
      '</div></td></tr>';
  }

  /* ---------- render ---------- */
  function render() {
    const tbody = document.getElementById('cfTbody');
    if (!tbody) return;
    const list = rows();
    document.querySelectorAll('#cfModes .hub-filter').forEach((b) => b.classList.toggle('active', b.dataset.mode === ui.mode));
    const head = document.getElementById('cfLastHead');
    if (head) head.textContent = ui.mode === 'mine' ? 'Status' : '';
    const clear = document.getElementById('cfClear');
    if (clear) clear.hidden = !anyFilter(filters());
    const scheme = document.getElementById('cfScheme');
    if (scheme) scheme.disabled = !(document.getElementById('cfPfms') || {}).checked;
    let notice = document.getElementById('cfNotice');
    if (ui.notice) {
      if (!notice) {
        notice = document.createElement('p');
        notice.id = 'cfNotice';
        notice.className = 'cf-notice';
        document.querySelector('.cf-filters').after(notice);
      }
      notice.textContent = ui.notice;
    } else if (notice) notice.remove();
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="cf-empty">' + esc(ui.mode === 'mine'
        ? 'You haven’t claimed any amounts yet.'
        : (credits().some((c) => !c.claimedBy) ? 'No amounts match these filters.' : 'Every amount has been claimed.')) + '</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((c, i) =>
      '<tr class="data-row' + (ui.openId === c.id ? ' is-open' : '') + '" data-credit="' + esc(c.id) + '">' +
        '<td class="col-fit"><p class="cell-text" data-sort="' + (i + 1) + '">' + (i + 1) + '</p></td>' +
        '<td class="col-fit">' + receivedCell(c) + '</td>' +
        '<td class="cf-from">' + fromCell(c) + '</td>' +
        '<td class="cf-account">' + accountCell(c) + '</td>' +
        '<td class="num col-fit">' + amountCell(c) + '</td>' +
        '<td class="col-fit cf-last">' + lastCell(c) + '</td>' +
      '</tr>' + (ui.openId === c.id && ui.mode === 'open' ? claimRowHtml(c) : '')
    ).join('');
  }

  function openClaim(id) {
    ui.openId = id;
    ui.notice = '';
    const pre = ui.preselect && myProjects().some((p) => (p.id || p.code) === ui.preselect) ? ui.preselect : '';
    ui.draft = { project: pre || (myProjects().length === 1 ? (myProjects()[0].id || myProjects()[0].code) : ''), docs: [], note: '' };
    render();
    const sel = document.getElementById('cfProject');
    if (sel) sel.focus();
  }

  function bind() {
    const root = document.querySelector('.hub-panel');
    root.addEventListener('click', (e) => {
      const t = e.target;
      const mode = t.closest('#cfModes .hub-filter');
      if (mode) { ui.mode = mode.dataset.mode; ui.openId = null; render(); return; }
      const claim = t.closest('[data-claim]');
      if (claim) { openClaim(claim.getAttribute('data-claim')); return; }
      if (t.closest('[data-claim-cancel]')) { ui.openId = null; render(); return; }
      if (t.closest('[data-doc-add]')) {
        if (ui.draft.docs.length < MAX_DOCS) ui.draft.docs.push(DOC_NAMES[ui.draft.docs.length] || 'Document.pdf'); // prototype: a dummy file, no picker
        render(); return;
      }
      const rm = t.closest('[data-doc-remove]');
      if (rm) { ui.draft.docs.splice(Number(rm.getAttribute('data-doc-remove')), 1); render(); return; }
      if (t.closest('[data-claim-send]')) {
        const c = credits().find((x) => x.id === ui.openId);
        const p = S().findById('projects', ui.draft.project);
        if (!c || !p || !ui.draft.docs.length) return;
        S().claimCredit(c.id, ui.draft.project, ui.draft.docs.slice(), ui.draft.note.trim());
        ui.notice = fmtAmount(c) + ' claimed for ' + (p.code || 'the project') + '. The project is now Active.';
        ui.openId = null;
        render(); return;
      }
      const skip = t.closest('[data-skip-credit]');
      if (skip) { S().creditClaim(skip.getAttribute('data-skip-credit')); render(); return; }
      if (t.closest('#cfClear')) {
        ['cfAmtFrom', 'cfAmtTo', 'cfDateFrom', 'cfDateTo', 'cfScheme'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
        const pf = document.getElementById('cfPfms'); if (pf) pf.checked = false;
        const all = document.querySelector('input[name="cfCurrency"][value="all"]'); if (all) all.checked = true;
        render();
      }
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'cfNote') { ui.draft.note = e.target.value; return; }
      if (e.target.closest('.toolbar, .cf-filters')) render();
    });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'cfProject') { ui.draft.project = e.target.value; render(); return; }
      if (e.target.closest('.cf-filters')) render();
    });
    if (MyIITB.StoreObserver) MyIITB.StoreObserver.subscribe(() => { if (!ui.openId) render(); });
  }

  /* ---------- boot ---------- */
  async function boot() {
    const state = await MyIITB.MockData.boot();
    const sess = S().getSession() || {};
    if (sess.role !== 'pi' && sess.role !== 'copi') S().enterRole('pi', state);
    if (MyIITB.Chrome && MyIITB.Chrome.applyHeader) MyIITB.Chrome.applyHeader();
    const me = session();
    const avatar = document.getElementById('cfAvatar');
    if (avatar) avatar.textContent = (me.name || 'P').charAt(0);
    ui.preselect = UI().qs('project') || '';
    if (UI().qs('view') === 'mine') ui.mode = 'mine';
    const back = document.getElementById('cfBackBtn');
    if (back) back.addEventListener('click', () => {
      if (ui.preselect) { location.href = MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(ui.preselect); return; }
      location.href = MyIITB.ROOT + 'drona/?view=projects';
    });
    bind();
    render();
  }

  boot().catch((err) => {
    const tbody = document.getElementById('cfTbody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6">Failed to load. Serve Prototype V3 over HTTP. ' + esc(err.message) + '</td></tr>';
    console.error(err);
  });
})(window);
