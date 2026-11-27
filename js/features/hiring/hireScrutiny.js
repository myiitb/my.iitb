/**
 * Prototype V3 — hireScrutiny.js (2026-11-10)
 * Scrutiny window: drona/hiring/scrutiny/?id=<hiringRequest id>. Regular hiring only.
 *   Scrutiny: one row per applicant, a column per eligibility criterion (system flags below the
 *     hard line), PI decision column (flagged = Not shortlisted, fixed), CV preview inline, filters,
 *     bulk shortlist / not shortlisted, offline sheet download + upload with a confirm summary.
 *     Delegated staff prepare it and send to the PI; the PI approves and submits to Admin.
 *   Shortlist with Admin: Admin column — documents match / mismatch, on shortlisted rows only;
 *     Admin finishes → Selection opens.
 * Engine: js/hiringEngine.js + js/hiringStages.js.
 */
(function (global) {
  'use strict';
  const MyIITB = global.MyIITB;
  const H = MyIITB.Hiring;
  const State = MyIITB.State;
  const UI = MyIITB.UI;
  const esc = (s) => UI.escapeHtml(s == null ? '' : String(s));

  let req = null;
  let postFilter = '';      // post id, '' = first post, 'all'
  let filter = 'all';       // all · eligible · flagged · undecided
  let picked = new Set();   // bulk-selected application ids
  let openCv = '';          // application id shown in the CV pane
  let plan = null;          // uploaded sheet, waiting for confirmation
  let flash = '';

  function $(id) { return document.getElementById(id); }
  function session() { return State.getSession() || {}; }
  function role() { return session().role || ''; }
  function isAdmin() { return role() === 'admin'; }
  function delegate() { const d = H.sessionDelegateOf(); return d && d.code === req.piCode ? d : null; }
  function isPi() {
    const s = session();
    return ((s.role === 'pi' || s.role === 'copi') && (req.piCode === s.code || (req.coPiCodes || []).indexOf(s.code) !== -1));
  }
  function sentToPi() { return !!(req.scrutiny && req.scrutiny.sentToPi); }
  function canDecide() { return req.status === 'Scrutiny' && (isPi() || (delegate() && !sentToPi())); }
  function adminMode() { return req.status === 'Shortlist with Admin' && isAdmin(); }
  function livePosts() { return (req.posts || []).filter((p) => !p.withdrawn); }
  function currentPost() {
    if (postFilter === 'all') return null;
    return livePosts().find((p) => p.id === postFilter) || livePosts()[0] || null;
  }

  function crumbsHtml() {
    const home = session().home || MyIITB.ROOT + 'home/pi/';
    const top = isAdmin() ? 'Admin' : (delegate() ? 'Staff' : 'Faculty');
    return `<nav class="hire-crumbs" aria-label="Breadcrumb"><a href="${esc(home)}">${top}</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=team">Human Resources</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Hire new staff</a><span class="sep">›</span>Scrutiny</nav>`;
  }

  function headHtml() {
    const no = req.ad && req.ad.number ? `<span class="detail-code-pill">${esc(req.ad.number)}</span>` : '';
    return `<div class="hire-head"><h1>Scrutiny ${no}</h1>
      <div class="hire-head-actions"><a class="btn-outline" href="${MyIITB.ROOT}drona/hiring/advertisement/?id=${encodeURIComponent(req.id)}">View advertisement</a></div></div>` + H.statusLineHtml(req);
  }

  function noticesHtml() {
    const sc = req.scrutiny || {};
    let html = '';
    if (sc.returnComment && delegate() && !sentToPi()) {
      html += `<div class="notice-line warn"><span class="nl-text">Returned by ${esc(sc.returnComment.by)} · ${esc(sc.returnComment.at)}: ${esc(sc.returnComment.text)}</span></div>`;
    }
    if (req.status === 'Scrutiny' && sentToPi()) {
      html += `<div class="notice-line"><span class="nl-text">${isPi()
        ? esc(sc.sentBy || 'Your delegate') + ' prepared this shortlist. Check it, then approve and submit it to Admin, or return it with a comment.'
        : 'Sent to ' + esc(req.pi) + ' for approval on ' + esc(sc.sentAt || '') + '.'}</span></div>`;
    }
    if (req.status === 'Shortlist with Admin' && !isAdmin()) {
      html += `<div class="notice-line"><span class="nl-text">Shortlist submitted on ${esc(sc.submittedAt || '')}. Admin is checking the documents of shortlisted applicants; Selection opens when they're done.</span></div>`;
    }
    if (adminMode()) {
      html += `<div class="notice-line"><span class="nl-text">Check the documents of each shortlisted applicant against what they declared: degree equivalence, experience letters and dates, category and age-relaxation claims, and a no-objection certificate if they're in government service.</span></div>`;
    }
    if (['Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(req.status) !== -1) {
      html += `<div class="notice-line"><span class="nl-text">Scrutiny is finished.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open ${req.status === 'Selection' ? 'the selection committee' : 'the report'}</a></span></div>`;
    }
    return html;
  }

  function summaryHtml() {
    const c = H.scrutinyCounts(req);
    const opened = req.scrutiny && req.scrutiny.openedAt;
    return `<p class="hire-ad-meta">
      <span>Closed <strong>${esc(H.fmtKey(req.settings && req.settings.deadline))}</strong></span>
      ${opened ? `<span>Scrutiny opened <strong>${esc(H.fmtKey(opened))}</strong></span>` : ''}
      <span>Applications <strong>${c.total}</strong></span>
      <span>Eligible <strong>${c.eligible}</strong></span>
      <span>Flagged <strong>${c.flagged}</strong></span>
      <span>Shortlisted <strong>${c.shortlisted}</strong></span>
      ${req.status === 'Scrutiny' ? `<span>Undecided <strong>${c.undecided}</strong></span>` : `<span>Documents match <strong>${c.verified}</strong></span>`}
    </p>`;
  }

  function rowsInView() {
    const post = currentPost();
    return H.allApplicants(req).filter((x) => {
      if (post && x.post.id !== post.id) return false;
      const el = H.isEligible(x.app, x.post);
      const d = H.piDecision(req, x.app, x.post);
      if (filter === 'eligible') return el;
      if (filter === 'flagged') return !el;
      if (filter === 'undecided') return el && !d.pi;
      if (filter === 'shortlisted') return d.pi === 'shortlist';
      return true;
    });
  }

  function flagCell(f) {
    return `<td class="hire-flag${f.ok ? '' : ' bad'}">${esc(f.value)}${f.ok ? '' : `<span class="hire-flag-note">Needs ${esc(f.need)}</span>`}</td>`;
  }

  function piCell(app, post) {
    const d = H.piDecision(req, app, post);
    if (d.auto) return `<td><span class="hire-decision no">Not shortlisted</span><span class="hire-flag-note">Below the minimum — fixed</span></td>`;
    if (!canDecide()) {
      if (!d.pi) return '<td>—</td>';
      return `<td><span class="hire-decision ${d.pi === 'shortlist' ? 'yes' : 'no'}">${d.pi === 'shortlist' ? 'Shortlisted' : 'Not shortlisted'}</span>${d.pi === 'reject' ? `<span class="hire-flag-note">${esc(d.reason === 'Other' ? d.note : d.reason)}</span>` : ''}</td>`;
    }
    const sel = `<select class="field-select" data-pi="${esc(app.id)}" aria-label="Decision for ${esc(app.applicantName)}">
      <option value=""${!d.pi ? ' selected' : ''}>Decide…</option><option value="shortlist"${d.pi === 'shortlist' ? ' selected' : ''}>Shortlist</option><option value="reject"${d.pi === 'reject' ? ' selected' : ''}>Not shortlisted</option></select>`;
    const reason = d.pi !== 'reject' ? '' : `<select class="field-select" data-reason="${esc(app.id)}" aria-label="Reason">
      ${H.NOT_SHORTLISTED_REASONS.map((r) => `<option${(d.reason || H.NOT_SHORTLISTED_REASONS[0]) === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>
      ${d.reason === 'Other' ? `<input class="field-input" type="text" data-note="${esc(app.id)}" value="${esc(d.note || '')}" placeholder="Reason" aria-label="Reason">` : ''}`;
    return `<td class="hire-decide">${sel}${reason}</td>`;
  }

  function adminCell(app) {
    const d = H.decisionOf(req, app.id);
    if (d.pi !== 'shortlist') return '<td class="hire-muted">—</td>';
    if (adminMode()) {
      return `<td class="hire-decide"><select class="field-select" data-admin="${esc(app.id)}" aria-label="Document check for ${esc(app.applicantName)}">
        <option value=""${!d.admin ? ' selected' : ''}>Check…</option><option value="verified"${d.admin === 'verified' ? ' selected' : ''}>Documents match</option><option value="mismatch"${d.admin === 'mismatch' ? ' selected' : ''}>Mismatch</option></select>
        ${d.admin === 'mismatch' ? `<input class="field-input" type="text" data-admin-note="${esc(app.id)}" value="${esc(d.adminNote || '')}" placeholder="What doesn't match" aria-label="What doesn't match">` : ''}</td>`;
    }
    if (!d.admin) return `<td class="hire-muted">${req.status === 'Scrutiny' ? '—' : 'Waiting'}</td>`;
    return `<td><span class="hire-decision ${d.admin === 'verified' ? 'yes' : 'no'}">${d.admin === 'verified' ? 'Documents match' : 'Mismatch'}</span>${d.adminNote ? `<span class="hire-flag-note">${esc(d.adminNote)}</span>` : ''}</td>`;
  }

  function tableHtml() {
    const rows = rowsInView();
    const showPost = postFilter === 'all' && livePosts().length > 1;
    const bulk = canDecide();
    const eligibleIds = rows.filter((x) => H.isEligible(x.app, x.post)).map((x) => x.app.id);
    const allPicked = eligibleIds.length && eligibleIds.every((id) => picked.has(id));
    const body = rows.map(({ app, post }) => {
      const flags = H.eligibilityFlags(app, post);
      const el = flags.every((f) => f.ok);
      const also = H.alsoApplied(req, app, post);
      return `<tr class="${openCv === app.id ? 'hire-row-open' : ''}">
        ${bulk ? `<td class="hire-col-check">${el ? `<input type="checkbox" data-pick="${esc(app.id)}"${picked.has(app.id) ? ' checked' : ''} aria-label="Select ${esc(app.applicantName)}">` : ''}</td>` : ''}
        <td><button class="hire-link-btn" type="button" data-cv="${esc(app.id)}">${esc(app.applicantName)}</button>
          <span class="hire-flag-note">${esc(app.id)}${also.length ? ' · also applied for ' + esc(also.join(', ')) : ''}</span></td>
        ${showPost ? `<td>${esc(H.postLabel(req, post.id).replace(/ \(.*\)$/, ''))}</td>` : ''}
        ${flags.map(flagCell).join('')}
        ${piCell(app, post)}
        ${adminCell(app)}
      </tr>${openCv === app.id ? cvPaneRow(app, post, (bulk ? 1 : 0) + (showPost ? 1 : 0) + 6) : ''}`;
    }).join('');
    const empty = !rows.length ? `<tr><td colspan="${(bulk ? 1 : 0) + (showPost ? 1 : 0) + 6}" class="hire-muted">No applicants match this filter.</td></tr>` : '';
    return `<div class="table-card"><table class="data-table hire-scrutiny-table"><thead><tr>
      ${bulk ? `<th class="hire-col-check"><input type="checkbox" data-pick-all${allPicked ? ' checked' : ''} aria-label="Select all eligible"></th>` : ''}
      <th>Applicant</th>${showPost ? '<th>Post</th>' : ''}<th>Degree</th><th>Discipline</th><th>Experience</th><th>PI decision</th><th>Admin check</th>
    </tr></thead><tbody>${body}${empty}</tbody></table></div>`;
  }

  function cvPaneRow(app, post, cols) {
    return `<tr class="hire-cv-row"><td colspan="${cols}"><div class="hire-cv-pane">
      <div class="hire-cv-head"><strong>${esc(app.applicantName)}</strong><span class="hire-flag-note">${esc(H.postLabel(req, post.id))} · applied ${esc(app.submittedAt || '')}</span>
        <button class="btn-outline" type="button" data-cv="">Close</button></div>
      <div class="hire-two-grid">
        <div class="hire-kv"><span>Email</span><strong>${esc(app.email || '—')}</strong></div>
        <div class="hire-kv"><span>Phone</span><strong>${esc(app.phone || '—')}</strong></div>
        <div class="hire-kv"><span>Qualification</span><strong>${esc([H.degreeOf(app), app.discipline].filter(Boolean).join(' in ') || app.qualification || '—')}</strong></div>
        <div class="hire-kv"><span>Experience</span><strong>${esc(app.experience || '—')}</strong></div>
      </div>
      <div class="hire-cv-file"><svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>${esc(app.cvFile || H.cvFileName(app))}<span class="hire-flag-note">CV preview — prototype, the file itself isn't stored</strong></div>
    </div></td></tr>`;
  }

  function controlsHtml() {
    const posts = livePosts();
    const cur = currentPost();
    const postToggle = posts.length > 1 ? `<div class="toggle-group" role="group" aria-label="Post">${posts.map((p) =>
      `<button class="toggle-btn${cur && cur.id === p.id ? ' active' : ''}" type="button" data-post="${esc(p.id)}">${esc(H.postLabel(req, p.id))}</button>`).join('')}
      <button class="toggle-btn${postFilter === 'all' ? ' active' : ''}" type="button" data-post="all">All posts</button></div>` : '';
    const filters = [['all', 'All'], ['eligible', 'Eligible'], ['flagged', 'Flagged'], [req.status === 'Scrutiny' ? 'undecided' : 'shortlisted', req.status === 'Scrutiny' ? 'Undecided' : 'Shortlisted']];
    const f = `<div class="toggle-group" role="group" aria-label="Filter">${filters.map((x) => `<button class="toggle-btn${filter === x[0] ? ' active' : ''}" type="button" data-filter="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    const bulk = canDecide() && picked.size ? `<div class="hire-bulk"><span>${picked.size} selected</span>
      <button class="btn-outline" type="button" data-bulk="reject">Not shortlisted</button><button class="btn-primary" type="button" data-bulk="shortlist">Shortlist</button></div>` : '';
    return `<div class="hire-scrutiny-controls">${postToggle}${f}${bulk}</div>`;
  }

  function offlineHtml() {
    if (!canDecide()) return '';
    // Shared pattern (Offline round trip): files + sheet out, sheet back in, summary, confirm.
    let p = null;
    if (plan && !plan.ok) p = { error: 'The sheet can only be read with its "Application ID" and "Decision" columns.' };
    else if (plan) {
      const sl = plan.changes.filter((c) => c.pi === 'shortlist').length;
      const rj = plan.changes.filter((c) => c.pi === 'reject').length;
      const extra = [plan.unchanged ? plan.unchanged + ' unchanged' : '', plan.locked ? plan.locked + ' flagged (kept as not shortlisted)' : '', plan.unknown ? plan.unknown + ' not recognised' : '', plan.bad ? plan.bad + ' with an unreadable decision' : ''].filter(Boolean).join(' · ');
      p = {
        newSinceText: plan.newSince ? plan.newSince + (plan.newSince === 1 ? ' application' : ' applications') + ' arrived after the download and ' + (plan.newSince === 1 ? 'is' : 'are') + ' not in this sheet; ' + (plan.newSince === 1 ? 'it stays' : 'they stay') + ' undecided until marked in the table above.' : '',
        readback: 'From the sheet: ' + sl + ' to shortlist, ' + rj + ' not shortlisted' + (extra ? ' · ' + extra : '') + '.',
        changes: plan.changes.length
      };
    }
    const sc = req.scrutiny || {};
    return UI.offlineRoundTripHtml({
      title: 'Work offline',
      sub: 'Download every CV with a decision sheet (empty Decision and Reason columns), fill the sheet anywhere, then upload it back. The files contain personal data and are for recruitment use only.',
      downloads: [{ action: 'download-pack', label: 'Download CVs and sheet (ZIP)' }, { action: 'download', label: 'Sheet only (CSV)' }],
      inputId: 'scrSheet',
      lastDownload: sc.downloadedAt ? 'Last downloaded ' + sc.downloadedAt + ' · ' + (sc.downloadedCount || 0) + ' applications' : '',
      plan: p
    });
  }

  function actionsHtml() {
    if (canDecide()) {
      if (isPi() && sentToPi()) {
        return `<section class="detail-card action-card"><h2>Decision</h2>
          <div class="form-field"><label for="scrRemarks">Remarks</label><textarea class="field-textarea" id="scrRemarks" rows="3" placeholder="Required to return it"></textarea></div>
          <div class="form-errors" id="scrErrors" hidden></div>
          <div class="todo-actions"><button class="btn-clarify" type="button" data-action="return">Return with comment</button><button class="btn-accept" type="button" data-action="submit">Approve and submit to Admin</button></div></section>`;
      }
      return `<div class="form-errors" id="scrErrors" hidden></div><div class="hire-actions"><span class="hire-actions-note">${esc(flash || 'Decisions save as you make them.')}</span>
        <button class="btn-primary" type="button" data-action="${delegate() ? 'send' : 'submit'}">${delegate() ? 'Send to PI for approval' : 'Submit shortlist to Admin'}</button></div>`;
    }
    if (adminMode()) {
      return `<div class="form-errors" id="scrErrors" hidden></div><div class="hire-actions"><span class="hire-actions-note">Only shortlisted applicants need a check.</span>
        <button class="btn-primary" type="button" data-action="verify">Done — open Selection</button></div>`;
    }
    return '';
  }

  function protoHtml() {
    if (req.status === 'Shortlist with Admin') {
      return `<div class="hire-proto-tool"><span>Prototype tool — skip Admin's document check and open the selection committee.</span><button class="btn-outline" type="button" data-action="skip-admin">Skip to selection committee</button></div>`;
    }
    if (!(canDecide() || (req.status === 'Closed' && (isPi() || delegate())))) return '';
    return `<div class="hire-proto-tool"><span>Prototype tool — add six sample applicants per post (four eligible, two below the line).</span><button class="btn-outline" type="button" data-action="sample">Add sample applicants</button></div>`;
  }

  function render() {
    const root = $('hireRoot');
    const scrollEl = document.querySelector('.app-main');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    if (req.type === 'adhoc') {
      root.innerHTML = crumbsHtml() + headHtml() + `<div class="notice-line"><span class="nl-text">Adhoc hiring has no scrutiny — it goes straight to Selection.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open</a></span></div>`;
      return;
    }
    const open = ['Closed', 'Scrutiny', 'Shortlist with Admin', 'Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(req.status) !== -1;
    if (!open) {
      root.innerHTML = crumbsHtml() + headHtml() + `<div class="notice-line"><span class="nl-text">Scrutiny opens when the advertisement's deadline passes.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open the current window</a></span></div>`;
      return;
    }
    const none = !H.allApplicants(req).length;
    root.innerHTML = crumbsHtml() + headHtml() + noticesHtml() +
      (none ? `<div class="notice-line warn"><span class="nl-text">No one applied before the deadline. Ask Admin to extend it from the advertisement window.</span></div>`
        : `<section class="wizard-body-card"><h2 class="hire-card-title">Applicants</h2>
          <p class="hire-card-sub">The system flags anyone below the minimum you set for the post. Flagged applicants can't be shortlisted (hard line only, for now).</p>
          ${summaryHtml()}${controlsHtml()}${tableHtml()}</section>${offlineHtml()}`) +
      actionsHtml() + protoHtml();
    if (scrollEl) scrollEl.scrollTop = keep;
  }

  function errors(msgs) {
    const el = $('scrErrors');
    if (!el) return;
    el.hidden = !msgs.length;
    el.innerHTML = msgs.length ? '<strong>Before you continue</strong><ul>' + msgs.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '';
    if (msgs.length) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function refresh() { req = State.findById('hiringRequests', req.id); render(); }

  function download(withCvs) {
    if (withCvs) {
      const pack = H.scrutinyPack(req);
      MyIITB.Offline.download(pack.name, MyIITB.Offline.zip(pack.files));
    } else {
      MyIITB.Offline.download(H.packName(req) + '.csv', H.scrutinySheet(req), 'text/csv');
    }
    H.markDownloaded(req);
    flash = withCvs ? 'CVs and sheet downloaded.' : 'Sheet downloaded.';
    refresh();
  }

  function handle(action) {
    if (action === 'sample') { H.sampleApplicants(req); flash = 'Sample applicants added.'; refresh(); return; }
    if (action === 'download') { download(false); return; }
    if (action === 'download-pack') { download(true); return; }
    if (action === 'upload') { $('scrSheet').click(); return; }
    if (action === 'plan-cancel') { plan = null; render(); return; }
    if (action === 'plan-apply') { H.applySheet(req, plan); flash = plan.changes.length + ' decision' + (plan.changes.length === 1 ? '' : 's') + ' applied from the sheet.'; plan = null; refresh(); return; }
    if (action === 'submit' || action === 'send') {
      const msgs = H.scrutinyProblems(req);
      if (msgs.length) { errors(msgs); return; }
      if (action === 'send') { H.sendScrutinyToPi(req); location.href = session().home || MyIITB.ROOT + 'home/staff/'; return; }
      H.submitShortlist(req); picked.clear(); refresh(); return;
    }
    if (action === 'return') {
      const t = ($('scrRemarks').value || '').trim();
      if (!t) { errors(['Add a comment so your delegate knows what to change.']); $('scrRemarks').focus(); return; }
      H.returnScrutiny(req, t); refresh(); return;
    }
    if (action === 'skip-admin') { H.protoSkipAdminCheck(req); location.href = MyIITB.ROOT + 'drona/hiring/selection/?id=' + encodeURIComponent(req.id); return; }
    if (action === 'verify') {
      const msgs = H.verificationProblems(req);
      if (msgs.length) { errors(msgs); return; }
      H.finishVerification(req);
      location.href = session().home || MyIITB.ROOT + 'home/admin/';
    }
  }

  function bind() {
    const root = $('hireRoot');
    root.addEventListener('click', (e) => {
      const t = e.target;
      const post = t.closest('[data-post]');
      if (post) { postFilter = post.dataset.post; picked.clear(); render(); return; }
      const f = t.closest('[data-filter]');
      if (f) { filter = f.dataset.filter; render(); return; }
      const cv = t.closest('[data-cv]');
      if (cv) { openCv = openCv === cv.dataset.cv ? '' : cv.dataset.cv; render(); return; }
      const bulk = t.closest('[data-bulk]');
      if (bulk) {
        const v = bulk.dataset.bulk;
        H.setDecisions(req, Array.from(picked), v === 'shortlist' ? { pi: 'shortlist', reason: '', note: '' } : { pi: 'reject', reason: H.NOT_SHORTLISTED_REASONS[0] });
        flash = picked.size + ' marked ' + (v === 'shortlist' ? 'shortlisted' : 'not shortlisted') + '.';
        picked.clear(); refresh(); return;
      }
      const act = t.closest('[data-action]');
      if (act && !act.disabled) handle(act.dataset.action);
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.pick) { if (t.checked) picked.add(t.dataset.pick); else picked.delete(t.dataset.pick); render(); return; }
      if (t.hasAttribute('data-pick-all')) {
        rowsInView().filter((x) => H.isEligible(x.app, x.post)).forEach((x) => { if (t.checked) picked.add(x.app.id); else picked.delete(x.app.id); });
        render(); return;
      }
      if (t.dataset.pi) { H.setDecision(req, t.dataset.pi, { pi: t.value, reason: t.value === 'reject' ? H.NOT_SHORTLISTED_REASONS[0] : '', note: '' }); refresh(); return; }
      if (t.dataset.reason) { H.setDecision(req, t.dataset.reason, { reason: t.value }); refresh(); return; }
      if (t.dataset.note) { H.setDecision(req, t.dataset.note, { note: t.value }); req = State.findById('hiringRequests', req.id); return; }
      if (t.dataset.admin) { H.setDecision(req, t.dataset.admin, { admin: t.value }); refresh(); return; }
      if (t.dataset.adminNote) { H.setDecision(req, t.dataset.adminNote, { adminNote: t.value }); req = State.findById('hiringRequests', req.id); return; }
      if (t.id === 'scrSheet' && t.files && t.files[0]) {
        const reader = new FileReader();
        reader.onload = () => { plan = H.planSheet(req, String(reader.result || '')); render(); };
        reader.readAsText(t.files[0]);
      }
    });
  }

  function boot() {
    return MyIITB.MockData.boot().then(() => {
      MyIITB.Chrome.applyHeader();
      if (MyIITB.Chrome.bindHubNav) MyIITB.Chrome.bindHubNav('team');
      if (MyIITB.Chrome.bindRoleSwitcher) MyIITB.Chrome.bindRoleSwitcher();
      const id = UI.qs('id');
      req = id ? State.findById('hiringRequests', id) : null;
      $('hireBackBtn').addEventListener('click', () => {
        location.href = isAdmin() ? (session().home || MyIITB.ROOT + 'home/admin/') : MyIITB.ROOT + 'drona/?view=team';
      });
      if (!req) { $('hireRoot').innerHTML = UI.emptyState('No hiring request found.'); return; }
      // Prototype skip from the HR table's status tag (?skip=1): Advertised → Scrutiny, Shortlist with Admin → Selection.
      if (UI.qs('skip')) {
        history.replaceState(null, '', MyIITB.ROOT + 'drona/hiring/scrutiny/?id=' + encodeURIComponent(req.id));
        if (req.status === 'Advertised') req = H.protoToScrutiny(req);
        else if (req.status === 'Shortlist with Admin') { H.protoSkipAdminCheck(req); location.replace(MyIITB.ROOT + 'drona/hiring/selection/?id=' + encodeURIComponent(req.id)); return; }
      }
      bind();
      render();
      if (MyIITB.StoreObserver) {
        MyIITB.StoreObserver.subscribe(() => {
          const fresh = State.findById('hiringRequests', req.id);
          if (!fresh) return;
          const typing = document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && $('hireRoot').contains(document.activeElement);
          if (typing && fresh.status === req.status) return;
          req = fresh;
          render();
        });
      }
    });
  }

  boot().catch((err) => {
    const root = $('hireRoot');
    if (root) root.innerHTML = UI.emptyState('Scrutiny failed to load: ' + (err && err.message ? err.message : err));
    console.error(err);
  });
})(window);
