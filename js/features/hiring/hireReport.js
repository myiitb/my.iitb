/**
 * Prototype V3 — hireReport.js (2026-11-10)
 * Report and sign-off window: drona/hiring/report/?id=<hiringRequest id>.
 *   Awaiting sign-off: the running report (outcome per candidate, recommended designation and
 *     salary, remarks), attendance per member per interview day (no day ticked = signing only),
 *     Adhoc compliance checklist + biodata, per-member sign-off (panel screen · own device ·
 *     objection with remark; an objection doesn't block — PI may respond), then Submit to Admin.
 *     Delegated staff prepare it and ask the PI to submit.
 *   Report with Admin: read-only. Adhoc shows the IRCC reference (DRD/AO/Selc.Rep/no./FY) and an
 *     expected offer date 7 working days on. Verification, approval and offers: next phase.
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
  let objecting = '';   // slot key with the objection form open
  let flash = '';

  function $(id) { return document.getElementById(id); }
  function session() { return State.getSession() || {}; }
  function isAdmin() { return (session().role || '') === 'admin'; }
  function delegate() { const d = H.sessionDelegateOf(); return d && d.code === req.piCode ? d : null; }
  function isPi() {
    const s = session();
    return ((s.role === 'pi' || s.role === 'copi') && (req.piCode === s.code || (req.coPiCodes || []).indexOf(s.code) !== -1));
  }
  function canEdit() { return req.status === 'Awaiting sign-off' && (isPi() || !!delegate()); }
  const OUTCOME = { selected: 'Selected', waitlisted: 'Waitlisted', 'not-selected': 'Not selected' };

  function crumbsHtml() {
    const home = session().home || MyIITB.ROOT + 'home/pi/';
    const top = isAdmin() ? 'Admin' : (delegate() ? 'Staff' : 'Faculty');
    return `<nav class="hire-crumbs" aria-label="Breadcrumb"><a href="${esc(home)}">${top}</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=team">Human Resources</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Hire new staff</a><span class="sep">›</span>Report</nav>`;
  }

  function headHtml(rep) {
    const ref = rep.irccRef || req.reqNo;
    const title = 'Report';
    return `<div class="hire-head"><h1>${title} ${ref ? `<span class="detail-code-pill">${esc(ref)}</span>` : ''}</h1>
      <div class="hire-head-actions"><a class="btn-outline" href="${MyIITB.ROOT}drona/hiring/selection/?id=${encodeURIComponent(req.id)}">View selection</a><button class="btn-outline" type="button" data-action="print">Download</button></div></div>` + H.statusLineHtml(req);
  }

  function noticesHtml(rep) {
    let html = '';
    if (req.status === 'Report with Admin') {
      html += `<div class="notice-line"><span class="nl-text">Submitted to Admin on ${esc(rep.submittedAt || '')}${req.type === 'adhoc'
        ? '. Expected offer date: ' + esc(H.fmtKey(rep.expectedOfferDate)) + ' — 7 working days from receipt, IRCC\'s target for the offer letter, forms and instructions.'
        : '. Interviewees were told results are expected by ' + esc(H.fmtKey(rep.expectedOfferDate)) + '.'} Verification, approval and offers come next.</span></div>`;
    }
    if (H.hasObjection(req)) {
      html += `<div class="notice-line warn"><span class="nl-text">Objection raised — it doesn't block the report. It goes to Admin flagged, with the dissent note${req.status === 'Awaiting sign-off' ? ' and your response' : ''}, for the hiring authority to decide.</span></div>`;
    }
    if (canEdit() && delegate() && rep.askedPiAt) {
      html += `<div class="notice-line"><span class="nl-text">You asked ${esc(req.pi)} to submit this on ${esc(rep.askedPiAt)}.</span></div>`;
    }
    return html;
  }

  function summaryHtml(s) {
    const dates = (s.interviewDates || []).filter(Boolean).map(H.fmtKey).join(', ');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Selection</h2>
      <p class="hire-ad-meta"><span>Project <strong>${esc(req.projectCode)} — ${esc(req.projectTitle)}</strong></span><span>PI <strong>${esc(req.pi)}</strong></span>
        <span>Type <strong>${req.type === 'adhoc' ? 'Adhoc (89 days)' : 'Regular'}</strong></span>
        ${req.type !== 'adhoc' ? `<span>Skill test <strong>${s.noTest ? 'None' : esc(H.fmtKey(s.testDate))}</strong></span>` : ''}
        <span>Interview${(s.interviewDates || []).filter(Boolean).length > 1 ? 's' : ''} <strong>${esc(dates || '—')}</strong></span></p>
      ${outcomeTableHtml(s)}</section>`;
  }

  function outcomeTableHtml(s) {
    const showTest = req.type !== 'adhoc' && !s.noTest;
    const rows = (req.posts || []).filter((p) => !p.withdrawn).map((p) => {
      const cands = (s.candidates || []).filter((c) => c.postId === p.id);
      const head = `<tr class="hire-group-row"><td colspan="${showTest ? 5 : 4}">${esc(H.postLabel(req, p.id))} · ${esc(p.count)} position${Number(p.count) === 1 ? '' : 's'}</td></tr>`;
      return head + cands.map((c) => {
        const out = showTest && c.test === 'fail' ? 'Not interviewed' : (OUTCOME[c.outcome] || '—');
        const rec = c.outcome === 'selected' ? `${esc((H.designation(c.recGrade) || {}).title || '—')}<span class="hire-flag-note">${esc(H.inr(c.recSalary))} / month</span>` : '—';
        const why = c.outcome === 'not-selected' ? `<span class="hire-flag-note">${esc(c.reason === 'Other' ? c.reasonNote : c.reason)}</span>` : '';
        return `<tr><td><strong>${esc(c.name)}</strong></td>${showTest ? `<td>${esc(c.test === 'pass' ? 'Pass' : c.test === 'fail' ? 'Fail' : '—')}</td>` : ''}
          <td><span class="hire-decision ${c.outcome === 'selected' ? 'yes' : c.outcome === 'not-selected' || c.test === 'fail' ? 'no' : ''}">${esc(out)}</span>${why}</td><td>${rec}</td><td>${esc(c.remarks || '—')}</td></tr>`;
      }).join('');
    }).join('');
    return `<div class="table-card"><table class="data-table"><thead><tr><th>Candidate</th>${showTest ? '<th>Skill test</th>' : ''}<th>Outcome</th><th>Recommended</th><th>Committee remarks</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function attendanceHtml(s, rep) {
    const dates = (s.interviewDates || []).filter(Boolean);
    const ed = canEdit();
    const rows = H.members(s).map(({ slot, person }) => {
      const a = rep.attendance[slot.key] || {};
      const any = dates.some((d) => a[d]);
      return `<tr><td><strong>${esc(person.name)}</strong><span class="hire-flag-note">${esc(slot.key === 'chair' ? 'Chairman' : slot.who)}</span></td>
        ${dates.map((d) => `<td class="center">${ed ? `<input type="checkbox" data-att="${slot.key}" data-date="${esc(d)}"${a[d] ? ' checked' : ''} aria-label="${esc(person.name)} present on ${esc(H.fmtKey(d))}">` : (a[d] ? 'Present' : '—')}</td>`).join('')}
        <td>${any ? 'Interviewed' : '<strong>Signing only</strong>'}</td></tr>`;
    }).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Attendance</h2>
      <p class="hire-card-sub">Tick who sat on each interview day. A member with no day ticked came only to sign — the report says so, so their signature reads as approving the committee's outcome, not as having interviewed.</p>
      <div class="table-card"><table class="data-table"><thead><tr><th>Member</th>${dates.map((d) => `<th class="center">${esc(H.fmtKey(d))}</th>`).join('')}<th>Role in the report</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  function complianceHtml(s, rep) {
    if (req.type !== 'adhoc') return '';
    const ed = canEdit();
    const items = H.complianceRows(req).map((c) => {
      let body = c.detail ? `<span class="hire-flag-note">${esc(c.detail)}</span>` : '';
      if (c.key === 'funds' && c.needsRemark) {
        body += ed ? `<textarea class="field-textarea" rows="2" data-comp="fundsRemark" aria-label="Remarks on the funds position" placeholder="Remarks on the funds position (required)">${esc(rep.compliance.fundsRemark || '')}</textarea>` : `<span class="hire-flag-note">Remarks: ${esc(rep.compliance.fundsRemark || '—')}</span>`;
      }
      if (c.key === 'academic') {
        body += (c.people || []).map((p) => `<span class="hire-flag-note">${esc(p.name)}: ${p.academicConfirmed ? 'confirmed through their portal account' : 'not confirmed yet'}${ed && !p.academicConfirmed ? ` · <button class="hire-link-btn" type="button" data-academic="${esc(p.id)}">Prototype: candidate confirms</button>` : ''}</span>`).join('') || '<span class="hire-flag-note">No one is selected.</span>';
      }
      if (c.key === 'special') {
        body += ed ? `<div class="hire-check-list"><label><input type="radio" name="special" value="not-needed" data-comp="special"${rep.compliance.special === 'not-needed' ? ' checked' : ''}> Not needed</label>
            <label><input type="radio" name="special" value="attached" data-comp="special"${rep.compliance.special === 'attached' ? ' checked' : ''}> Attached</label></div>
            ${rep.compliance.special === 'attached' ? `<div class="file-upload-control"><span class="file-name${rep.compliance.specialFile ? ' has-file' : ''}">${esc(rep.compliance.specialFile || 'No file chosen')}</span><button class="file-upload-btn" type="button" data-action="special-upload">Upload</button><input type="file" id="specialFile" hidden></div>` : ''}`
          : `<span class="hire-flag-note">${esc(rep.compliance.special === 'attached' ? 'Attached: ' + (rep.compliance.specialFile || '') : rep.compliance.special === 'not-needed' ? 'Not needed' : '—')}</span>`;
      }
      return `<li class="hire-comp${c.ok ? ' ok' : ''}"><span class="hire-comp-mark" aria-hidden="true">${c.ok ? '✓' : '•'}</span><div><strong>${esc(c.label)}</strong>${c.auto ? ' <span class="hire-flag-note">Checked automatically</span>' : ''}${body}</div></li>`;
    }).join('');
    const bio = (s.candidates || []).filter((c) => c.outcome === 'selected').map((c) => `<span class="hire-flag-note">${esc(c.name)}: ${esc(c.cv || 'CV from their portal profile')}</span>`).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Compliance</h2>
      <p class="hire-card-sub">IRCC's checklist for 89-day appointments — replaces the printed report sent by dispatch.</p>
      <ul class="hire-comp-list">${items}<li class="hire-comp ok"><span class="hire-comp-mark" aria-hidden="true">✓</span><div><strong>Biodata</strong> <span class="hire-flag-note">Updated CV attached from the candidate's portal profile</span>${bio}</div></li></ul></section>`;
  }

  function signoffHtml(s, rep) {
    const ed = canEdit();
    const rows = H.members(s).map(({ slot, person }) => {
      const so = rep.signoffs[slot.key] || { status: 'pending' };
      const label = { pending: 'Pending', panel: 'Approved on panel', device: 'Approved on own device', objected: 'Objected' }[so.status] || 'Pending';
      let act = '';
      if (ed && so.status === 'pending' && objecting !== slot.key) {
        act = `<div class="todo-actions"><button class="btn-outline" type="button" data-sign="panel" data-slot="${slot.key}">Approve on panel</button><button class="btn-outline" type="button" data-sign="device" data-slot="${slot.key}">Approve on own device</button><button class="btn-clarify" type="button" data-object="${slot.key}">Object</button></div>`;
      }
      if (ed && objecting === slot.key) {
        act = `<div class="hire-change-form"><div class="form-field"><label for="obj-${slot.key}">Objection</label><textarea class="field-textarea" rows="2" id="obj-${slot.key}" placeholder="Required — recorded as a dissent note"></textarea></div>
          <div class="todo-actions"><button class="btn-outline" type="button" data-object="">Cancel</button><button class="btn-clarify" type="button" data-sign="objected" data-slot="${slot.key}">Record objection</button></div></div>`;
      }
      let obj = '';
      if (so.status === 'objected') {
        obj = `<div class="hire-objection"><span>“${esc(so.remark)}”</span>${so.response ? `<span class="hire-flag-note">PI's response: ${esc(so.response)}</span>` : ''}
          ${ed && isPi() && !so.response ? `<div class="form-field"><label for="resp-${slot.key}">Your response (optional)</label><textarea class="field-textarea" rows="2" id="resp-${slot.key}"></textarea></div><div class="todo-actions"><button class="btn-outline" type="button" data-respond="${slot.key}">Add response</button></div>` : ''}</div>`;
      }
      return `<div class="hire-slot"><div class="hire-slot-head"><div><strong>${esc(person.name)}</strong> <span class="hire-flag-note">${esc(slot.key === 'chair' ? 'Chairman' : slot.who)}${so.at ? ' · ' + esc(so.at) : ''}</span></div>
        <span class="hire-slot-status ${so.status === 'pending' ? 'open' : so.status === 'objected' ? 'waiting' : 'filled'}">${esc(label)}</span></div>${obj}${act ? `<div class="hire-slot-act">${act}</div>` : ''}</div>`;
    }).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Sign-off</h2>
      <p class="hire-card-sub">Every member signs on the interview day — in person on the shared panel screen (QR or OTP on their phone) or on their own device. Approval belongs to the member; the device is just the channel.${ed ? ' Prototype: click on each member\'s behalf.' : ''}</p>
      ${rows}</section>`;
  }

  function actionsHtml() {
    if (!canEdit()) return '';
    const label = delegate() && !isPi() ? 'Ask the PI to submit' : 'Submit report to Admin';
    return `<div class="form-errors" id="repErrors" hidden></div><div class="hire-actions"><span class="hire-actions-note">${esc(flash || (req.type === 'adhoc' ? 'The IRCC reference number is generated when you submit.' : 'Goes to Admin for verification.'))}</span>
      <button class="btn-primary" type="button" data-action="${delegate() && !isPi() ? 'ask-pi' : 'submit'}">${label}</button></div>`;
  }

  function render() {
    const root = $('hireRoot');
    const scrollEl = document.querySelector('.app-main');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    if (['Awaiting sign-off', 'Report with Admin'].indexOf(req.status) === -1) {
      root.innerHTML = crumbsHtml() + headHtml(H.reportOf(req)) + `<div class="notice-line"><span class="nl-text">The report is generated from the Selection window.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open the current window</a></span></div>`;
      return;
    }
    const s = H.selectionOf(req);
    const rep = H.reportOf(req);
    root.innerHTML = crumbsHtml() + headHtml(rep) + noticesHtml(rep) + summaryHtml(s) + attendanceHtml(s, rep) + complianceHtml(s, rep) + signoffHtml(s, rep) + actionsHtml();
    if (scrollEl) scrollEl.scrollTop = keep;
  }

  function errors(msgs) {
    const el = $('repErrors');
    if (!el) return;
    el.hidden = !msgs.length;
    el.innerHTML = msgs.length ? '<strong>Before you submit</strong><ul>' + msgs.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '';
    if (msgs.length) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handle(action) {
    if (action === 'print') { window.print(); return; }
    if (action === 'special-upload') { $('specialFile').click(); return; }
    if (action === 'submit') {
      const msgs = H.reportProblems(req);
      if (msgs.length) { errors(msgs); return; }
      req = H.submitReport(req); render(); return;
    }
    if (action === 'ask-pi') { req = H.askPiToSubmit(req); flash = 'The PI has a reminder to submit it.'; render(); }
  }

  function bind() {
    const root = $('hireRoot');
    root.addEventListener('click', (e) => {
      const t = e.target;
      const sign = t.closest('[data-sign]');
      if (sign) {
        const how = sign.dataset.sign;
        let remark = '';
        if (how === 'objected') {
          remark = ($('obj-' + sign.dataset.slot).value || '').trim();
          if (!remark) { $('obj-' + sign.dataset.slot).classList.add('field-invalid'); $('obj-' + sign.dataset.slot).focus(); return; }
          objecting = '';
        }
        req = H.signOff(req, sign.dataset.slot, how, remark); render(); return;
      }
      const ob = t.closest('[data-object]');
      if (ob) { objecting = ob.dataset.object; render(); return; }
      const rsp = t.closest('[data-respond]');
      if (rsp) { const v = ($('resp-' + rsp.dataset.respond).value || '').trim(); if (v) { req = H.respondToObjection(req, rsp.dataset.respond, v); render(); } return; }
      const ac = t.closest('[data-academic]');
      if (ac) { req = H.confirmAcademic(req, ac.dataset.academic); render(); return; }
      const act = t.closest('[data-action]');
      if (act && !act.disabled) handle(act.dataset.action);
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.att) { req = H.setAttendance(req, t.dataset.att, t.dataset.date, t.checked); render(); return; }
      if (t.dataset.comp === 'special') { req = H.setCompliance(req, { special: t.value }); render(); return; }
      if (t.dataset.comp === 'fundsRemark') { req = H.setCompliance(req, { fundsRemark: t.value }); render(); return; }
      if (t.id === 'specialFile' && t.files && t.files[0]) { req = H.setCompliance(req, { specialFile: t.files[0].name }); render(); }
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
    if (root) root.innerHTML = UI.emptyState('Report failed to load: ' + (err && err.message ? err.message : err));
    console.error(err);
  });
})(window);
