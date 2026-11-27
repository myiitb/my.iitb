/**
 * Prototype V3 — hireSelection.js (2026-11-10)
 * Selection window: drona/hiring/selection/?id=<hiringRequest id>. Regular (after scrutiny) and
 * Adhoc (straight after the request).
 *   Committee — five slots, same for both types: HoD chair + PI (auto), same-unit expert,
 *     related-unit expert, external expert (CSIR / BRNS only). Fill a slot by nominating one person,
 *     inviting several (first to accept fills it) or marking it confirmed offline. Member replies are
 *     prototype buttons the PI clicks on their behalf.
 *   Dates — skill test (Regular, optional) and one or more interview dates.
 *   Skill test results → only passes go to interview. Interviews (once every slot is filled):
 *     committee remarks, outcome, recommended designation + salary, reason when not selected.
 *   Generate report → Awaiting sign-off (drona/hiring/report/).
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
  let slotEdit = null;   // { key, method } while filling a slot
  let flash = '';

  function $(id) { return document.getElementById(id); }
  function session() { return State.getSession() || {}; }
  function isAdmin() { return (session().role || '') === 'admin'; }
  function delegate() { const d = H.sessionDelegateOf(); return d && d.code === req.piCode ? d : null; }
  function isPi() {
    const s = session();
    return ((s.role === 'pi' || s.role === 'copi') && (req.piCode === s.code || (req.coPiCodes || []).indexOf(s.code) !== -1));
  }
  function canEdit() { return req.status === 'Selection' && (isPi() || !!delegate()); }
  function sel() { return H.selectionOf(req); }
  function persist(next, line) { req = H.saveSelection(req, next, line); }

  /* ---------- faculty picker ---------- */
  const DIR = MyIITB.FACULTY_DIRECTORY || [];
  // The directory spells names in full ("Anirudha Nanasaheb Joshi"); match on first + last word.
  function isPiName(n) {
    const w = String(req.pi || '').toLowerCase().split(/\s+/).filter(Boolean);
    const t = String(n || '').toLowerCase();
    return w.length > 1 && t.indexOf(w[0]) === 0 && t.endsWith(w[w.length - 1]);
  }
  function dirLabel(f) { return f.name + ' — ' + f.dept; }
  function datalistHtml(id, sameDept) {
    const list = DIR.filter((f) => sameDept == null ? true : (sameDept ? f.dept === req.dept : f.dept !== req.dept))
      .filter((f) => !isPiName(f.name));
    return `<datalist id="${id}">${list.map((f) => `<option value="${esc(dirLabel(f))}">`).join('')}</datalist>`;
  }
  function personFromInput(v, extra) {
    const t = String(v || '').trim();
    if (!t) return null;
    const f = DIR.find((x) => dirLabel(x) === t || x.name === t);
    return Object.assign(f ? { name: f.name, dept: f.dept, code: f.code } : { name: t.replace(/\s+—\s+.*$/, ''), dept: (t.match(/—\s+(.*)$/) || [])[1] || '' }, extra || {});
  }

  function crumbsHtml() {
    const home = session().home || MyIITB.ROOT + 'home/pi/';
    const top = isAdmin() ? 'Admin' : (delegate() ? 'Staff' : 'Faculty');
    return `<nav class="hire-crumbs" aria-label="Breadcrumb"><a href="${esc(home)}">${top}</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=team">Human Resources</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Hire new staff</a><span class="sep">›</span>Selection committee</nav>`;
  }

  function headHtml() {
    const no = req.reqNo ? `<span class="detail-code-pill">${esc(req.reqNo)}</span>` : '';
    const other = req.type === 'adhoc' ? '' : `<a class="btn-outline" href="${MyIITB.ROOT}drona/hiring/scrutiny/?id=${encodeURIComponent(req.id)}">View scrutiny</a>`;
    return `<div class="hire-head"><h1>Selection committee ${no}</h1><div class="hire-head-actions">${other}</div></div>` + H.statusLineHtml(req);
  }

  function summaryHtml(s) {
    const per = (req.posts || []).filter((p) => !p.withdrawn).map((p) => {
      const n = (s.candidates || []).filter((c) => c.postId === p.id).length;
      return `<span>${esc(H.postLabel(req, p.id))} <strong>${n} candidate${n === 1 ? '' : 's'} · ${esc(p.count)} position${Number(p.count) === 1 ? '' : 's'}</strong></span>`;
    }).join('');
    return `<p class="hire-ad-meta"><span>Project <strong>${esc(req.projectCode)}</strong></span><span>Type <strong>${req.type === 'adhoc' ? 'Adhoc (89 days)' : 'Regular'}</strong></span>${per}</p>`;
  }

  /* ---------- committee ---------- */
  function peopleHtml(slot) {
    const st = H.slotStatus(slot);
    const ppl = (slot.people || []).filter((p) => p.status !== 'declined');
    const who = ppl.map((p, i) => {
      const tag = { auto: '', nominated: 'no response yet', acknowledged: 'acknowledged', invited: 'invited', accepted: 'accepted', closed: 'invitation closed', confirmed: 'confirmed offline' }[p.status] || '';
      let proto = '';
      if (canEdit() && p.status === 'nominated') proto = `<span class="hire-member-proto">As ${esc(p.name.split(' ')[0])}: <button class="hire-link-btn" type="button" data-reply="acknowledge" data-slot="${slot.key}" data-idx="${i}">Acknowledge</button> · <button class="hire-link-btn" type="button" data-reply="decline" data-slot="${slot.key}" data-idx="${i}">Decline</button></span>`;
      if (canEdit() && p.status === 'invited') proto = `<span class="hire-member-proto"><button class="hire-link-btn" type="button" data-reply="accept" data-slot="${slot.key}" data-idx="${i}">${esc(p.name.split(' ')[0])} accepts</button></span>`;
      return `<div class="hire-member${p.status === 'closed' ? ' hire-muted' : ''}"><strong>${esc(p.name)}</strong><span class="hire-flag-note">${esc([p.org || p.dept, tag].filter(Boolean).join(' · '))}</span>${proto}</div>`;
    }).join('');
    return { st, who };
  }

  function slotFormHtml(slot) {
    const m = slotEdit.method;
    const listId = slot.key === 'same' ? 'dlSame' : slot.key === 'related' ? 'dlRelated' : 'dlAll';
    const ext = !!slot.external;
    const one = (i, ph) => ext
      ? `<div class="hire-inline-grid"><div class="form-field"><label for="sp${i}n">Name</label><input class="field-input" id="sp${i}n" type="text"></div>
          <div class="form-field"><label for="sp${i}o">Organisation</label><input class="field-input" id="sp${i}o" type="text"></div>
          <div class="form-field"><label for="sp${i}e">Email</label><input class="field-input" id="sp${i}e" type="email" placeholder="Gets guest access by email OTP"></div></div>`
      : `<div class="form-field"><label for="sp${i}n">${ph}</label><input class="field-input" id="sp${i}n" type="text" list="${listId}" placeholder="Search the faculty directory"></div>`;
    let fields = '';
    if (m === 'invite') fields = [0, 1, 2].map((i) => one(i, 'Invite ' + (i + 1) + (i === 2 ? ' (optional)' : ''))).join('');
    else fields = one(0, m === 'offline' ? 'Agreed by phone or in person' : 'Nominee');
    const hint = m === 'nominate' ? 'Nominating counts as confirmation — they\'re on the committee straight away and can acknowledge or decline.'
      : m === 'invite' ? 'Invite two or three people; the first to accept fills the slot and the other invitations close.'
      : 'Use this when you agreed it offline. They may come only on the last interview day to sign — record that in the report\'s attendance.';
    return `<div class="hire-change-form"><div class="toggle-group" role="group" aria-label="How to fill">${[['nominate', 'Nominate one'], ['invite', 'Invite several'], ['offline', 'Confirmed offline']].map((x) =>
      `<button class="toggle-btn${m === x[0] ? ' active' : ''}" type="button" data-method="${x[0]}">${x[1]}</button>`).join('')}</div>
      <p class="hint">${esc(hint)}</p>${fields}
      <div class="form-errors" id="slotErrors" hidden></div>
      <div class="todo-actions"><button class="btn-outline" type="button" data-action="slot-cancel">Cancel</button><button class="btn-primary" type="button" data-action="slot-save">${m === 'invite' ? 'Send invitations' : m === 'nominate' ? 'Nominate' : 'Mark confirmed'}</button></div></div>`;
  }

  function committeeHtml(s) {
    const rows = s.slots.map((slot) => {
      const { st, who } = peopleHtml(slot);
      const editing = slotEdit && slotEdit.key === slot.key;
      let act = '';
      if (canEdit() && !slot.auto && !editing) {
        act = st.key === 'open' ? `<button class="btn-outline" type="button" data-fill="${slot.key}">Fill slot</button>`
          : `<button class="hire-link-btn" type="button" data-clear="${slot.key}">Change</button>`;
      }
      const note = slot.external ? `<span class="hire-flag-note">Required for CSIR and BRNS projects${slot.brns ? ' — ask BRNS to nominate the expert' : ''}.</span>` : '';
      return `<div class="hire-slot">
        <div class="hire-slot-head"><div><strong>${esc(slot.label)}</strong> · ${esc(slot.who)}${slot.auto ? ' <span class="hire-flag-note">Filled automatically</span>' : ''}${note}</div>
          <span class="hire-slot-status ${st.key}">${esc(st.label)}</span></div>
        ${who ? `<div class="hire-slot-people">${who}</div>` : ''}${act ? `<div class="hire-slot-act">${act}</div>` : ''}
        ${editing ? slotFormHtml(slot) : ''}
      </div>`;
    }).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Committee members</h2>
      <p class="hire-card-sub">The same five slots for Regular and Adhoc. Interviews can be recorded once every slot is filled.</p>
      ${rows}${datalistHtml('dlSame', true)}${datalistHtml('dlRelated', false)}${datalistHtml('dlAll', null)}</section>`;
  }

  /* ---------- dates ---------- */
  function datesHtml(s) {
    const ed = canEdit();
    const dates = (s.interviewDates || []).length ? s.interviewDates : [''];
    const test = req.type === 'adhoc' ? '' : `<div class="form-field"><label for="selTest">Skill test date</label>
      ${ed ? `<input class="field-input" type="date" id="selTest" value="${esc(s.testDate || '')}"${s.noTest ? ' disabled' : ''}>
        <label class="hire-check-inline"><input type="checkbox" id="selNoTest" aria-label="No skill test"${s.noTest ? ' checked' : ''}> No skill test — everyone shortlisted is interviewed</label>`
        : `<div class="readonly-line">${s.noTest ? 'No skill test' : esc(H.fmtKey(s.testDate))}</div>`}
      <span class="hint">Any day, including an interview day. Run by you or project staff — committee members aren't needed.</span></div>`;
    const iv = dates.map((d, i) => ed
      ? `<div class="hire-date-row"><input class="field-input" type="date" data-iv="${i}" value="${esc(d)}" aria-label="Interview date ${i + 1}">${dates.length > 1 ? `<button class="hire-link-btn" type="button" data-iv-remove="${i}">Remove</button>` : ''}</div>`
      : `<div class="readonly-line">${esc(H.fmtKey(d))}</div>`).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Dates</h2>
      <p class="hire-card-sub">Held in the department or centre.</p>
      <div class="hire-two-grid">${test}<div class="form-field"><label>Interview date${dates.length > 1 ? 's' : ''}</label>${iv}
        ${ed ? '<button class="hire-link-btn" type="button" data-action="iv-add">Add another interview day</button>' : ''}</div></div></section>`;
  }

  /* ---------- skill test ---------- */
  function testHtml(s) {
    if (req.type === 'adhoc' || s.noTest) return '';
    const ed = canEdit();
    const rows = (s.candidates || []).map((c) => `<tr><td><strong>${esc(c.name)}</strong><span class="hire-flag-note">${esc(H.postLabel(req, c.postId))}</span></td>
      <td>${ed ? `<select class="field-select" data-test="${esc(c.id)}" aria-label="Result for ${esc(c.name)}"><option value="">Result…</option><option value="pass"${c.test === 'pass' ? ' selected' : ''}>Pass</option><option value="fail"${c.test === 'fail' ? ' selected' : ''}>Fail</option></select>`
        : esc(c.test === 'pass' ? 'Pass' : c.test === 'fail' ? 'Fail' : '—')}</td>
      <td>${ed ? `<input class="field-input" type="text" data-test-remark="${esc(c.id)}" value="${esc(c.testRemark || '')}" placeholder="Optional remark" aria-label="Remark for ${esc(c.name)}">` : esc(c.testRemark || '—')}</td></tr>`).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Skill test results</h2>
      <p class="hire-card-sub">Only candidates who pass go to the interview.</p>
      <div class="table-card"><table class="data-table"><thead><tr><th>Candidate</th><th>Result</th><th>Remark</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="hire-muted">No candidates.</td></tr>'}</tbody></table></div></section>`;
  }

  /* ---------- interviews ---------- */
  function interviewHtml(s) {
    const ready = H.committeeComplete(s);
    const people = H.interviewees(s);
    const ed = canEdit() && ready;
    const allow = req.allowances || H.projectAllowances(H.evaluate(req).project);
    const blocks = people.map((c) => {
      const outcome = ed ? `<select class="field-select" data-outcome="${esc(c.id)}" aria-label="Outcome for ${esc(c.name)}">
          <option value="">Outcome…</option>${[['selected', 'Selected'], ['waitlisted', 'Waitlisted'], ['not-selected', 'Not selected']].map((o) => `<option value="${o[0]}"${c.outcome === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`
        : `<div class="readonly-line">${esc({ selected: 'Selected', waitlisted: 'Waitlisted', 'not-selected': 'Not selected' }[c.outcome] || '—')}</div>`;
      let extra = '';
      if (c.outcome === 'selected') {
        const warn = H.salaryWarning(c, allow);
        extra = `<div class="hire-two-grid">
          <div class="form-field"><label for="rg-${esc(c.id)}">Recommended designation</label>${ed ? `<select class="field-select" id="rg-${esc(c.id)}" data-rec-grade="${esc(c.id)}">${H.DESIGNATIONS.filter((d) => req.type !== 'adhoc' || !d.regularOnly).map((d) => `<option value="${d.grade}"${c.recGrade === d.grade ? ' selected' : ''}>${esc(d.title + ' (' + d.grade + ')')}</option>`).join('')}</select>` : `<div class="readonly-line">${esc((H.designation(c.recGrade) || {}).title || '—')}</div>`}</div>
          <div class="form-field"><label for="rs-${esc(c.id)}">Recommended salary (₹ / month)</label>${ed ? `<input class="field-input" type="number" min="0" step="500" id="rs-${esc(c.id)}" data-rec-salary="${esc(c.id)}" value="${esc(c.recSalary || '')}" placeholder="${esc(H.inrRange(H.monthlyRange(c.recGrade, allow)))}">` : `<div class="readonly-line">${esc(c.recSalary ? H.inr(c.recSalary) : '—')}</div>`}
            <span class="hint">${esc(warn || 'The committee may offer a lower or higher designation or salary. Range ' + H.inrRange(H.monthlyRange(c.recGrade, allow)) + ' (placeholder).')}</span></div></div>`;
      } else if (c.outcome === 'not-selected') {
        extra = `<div class="hire-two-grid"><div class="form-field"><label for="rr-${esc(c.id)}">Reason</label>${ed ? `<select class="field-select" id="rr-${esc(c.id)}" data-reason="${esc(c.id)}"><option value="">Choose…</option>${H.NOT_SELECTED_REASONS.map((r) => `<option${c.reason === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>` : `<div class="readonly-line">${esc(c.reason || '—')}</div>`}
          <span class="hint">Worded kindly in the message the candidate gets.</span></div>
          ${c.reason === 'Other' ? `<div class="form-field"><label for="rn-${esc(c.id)}">Reason in your words</label>${ed ? `<input class="field-input" type="text" id="rn-${esc(c.id)}" data-reason-note="${esc(c.id)}" value="${esc(c.reasonNote || '')}">` : `<div class="readonly-line">${esc(c.reasonNote)}</div>`}</div>` : ''}</div>`;
      } else if (c.outcome === 'waitlisted') {
        extra = '<p class="hint">Waitlisted candidates aren\'t ranked. If someone selected declines, you pick the replacement from the waitlist.</p>';
      }
      return `<div class="hire-post-block"><div class="hire-post-title"><strong>${esc(c.name)}</strong><span class="hire-flag-note">${esc(H.postLabel(req, c.postId))}${c.cv ? ' · CV ' + esc(c.cv) : ''}</span></div>
        <div class="hire-two-grid"><div class="form-field"><label for="cr-${esc(c.id)}">Committee remarks</label>${ed ? `<textarea class="field-textarea" rows="2" id="cr-${esc(c.id)}" data-remarks="${esc(c.id)}" placeholder="Remarks, not scores">${esc(c.remarks || '')}</textarea>` : `<div class="readonly-line">${esc(c.remarks || '—')}</div>`}</div>
          <div class="form-field"><label for="oc-${esc(c.id)}">Outcome</label>${outcome}</div></div>${extra}</div>`;
    }).join('');
    const failed = (s.candidates || []).filter((c) => !s.noTest && c.test === 'fail');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Interviews and outcome</h2>
      <p class="hire-card-sub">One running list across all interview days. Members give remarks per candidate, not scores.</p>
      ${!ready ? '<div class="notice-line warn"><span class="nl-text">Fill every committee slot before recording interview results.</span></div>' : ''}
      ${blocks || `<p class="hint">${s.noTest || req.type === 'adhoc' ? 'No candidates.' : 'Candidates appear here once they pass the skill test.'}</p>`}
      ${failed.length ? `<p class="hint">Not interviewed (failed the skill test): ${esc(failed.map((c) => c.name).join(', '))}.</p>` : ''}</section>`;
  }

  function actionsHtml() {
    if (!canEdit()) {
      if (req.status === 'Awaiting sign-off' || req.status === 'Report with Admin') {
        return `<div class="notice-line"><span class="nl-text">The selection report has been generated.</span><span class="nl-action"><a href="${MyIITB.ROOT}drona/hiring/report/?id=${encodeURIComponent(req.id)}">Open the report</a></span></div>`;
      }
      return '';
    }
    return `<div class="form-errors" id="selErrors" hidden></div><div class="hire-actions"><span class="hire-actions-note">${esc(flash || 'Changes save as you make them.')}</span>
      <button class="btn-primary" type="button" data-action="generate">Generate report</button></div>`;
  }

  function render() {
    const root = $('hireRoot');
    const scrollEl = document.querySelector('.app-main');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    const open = ['Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(req.status) !== -1;
    if (!open) {
      root.innerHTML = crumbsHtml() + headHtml() + `<div class="notice-line"><span class="nl-text">${req.type === 'adhoc' ? 'Selection opens once the request is submitted.' : 'Selection opens after scrutiny and Admin\'s document check.'}</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open the current window</a></span></div>`;
      return;
    }
    const s = sel();
    root.innerHTML = crumbsHtml() + headHtml() + `<section class="wizard-body-card"><h2 class="hire-card-title">Candidates</h2>${summaryHtml(s)}
      <p class="hint" style="margin:0;">${req.type === 'adhoc' ? 'Named in the Adhoc request — each gets an invite link to create a portal account.' : 'Shortlisted in scrutiny and cleared by Admin\'s document check.'}</p></section>` +
      committeeHtml(s) + datesHtml(s) + testHtml(s) + interviewHtml(s) + actionsHtml();
    if (scrollEl) scrollEl.scrollTop = keep;
  }

  function errors(id, msgs) {
    const el = $(id);
    if (!el) return;
    el.hidden = !msgs.length;
    el.innerHTML = msgs.length ? '<strong>Before you continue</strong><ul>' + msgs.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '';
    if (msgs.length) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function updateCandidate(id, patch, rerender) {
    const s = sel();
    const c = (s.candidates || []).find((x) => x.id === id);
    if (!c) return;
    Object.assign(c, patch);
    persist(s);
    if (rerender) render();
  }

  function saveSlot() {
    const s = sel();
    const slot = s.slots.find((x) => x.key === slotEdit.key);
    const n = slotEdit.method === 'invite' ? 3 : 1;
    const people = [];
    for (let i = 0; i < n; i++) {
      const name = $('sp' + i + 'n') ? $('sp' + i + 'n').value : '';
      const p = slot.external
        ? (String(name).trim() ? { name: String(name).trim(), org: ($('sp' + i + 'o') || {}).value || '', email: ($('sp' + i + 'e') || {}).value || '' } : null)
        : personFromInput(name);
      if (p) people.push(p);
    }
    const msgs = [];
    if (slotEdit.method === 'invite' && people.length < 2) msgs.push('Invite at least two people, or nominate one instead.');
    if (slotEdit.method !== 'invite' && !people.length) msgs.push('Pick a person.');
    const taken = H.members(s).map((m) => m.person.name);
    people.forEach((p) => { if (taken.indexOf(p.name) !== -1) msgs.push(p.name + ' is already on the committee.'); });
    if (msgs.length) { errors('slotErrors', msgs); return; }
    req = H.fillSlot(req, slotEdit.key, slotEdit.method, people);
    slotEdit = null;
    render();
  }

  function handle(action) {
    if (action === 'slot-cancel') { slotEdit = null; render(); return; }
    if (action === 'slot-save') { saveSlot(); return; }
    if (action === 'iv-add') { const s = sel(); s.interviewDates = (s.interviewDates && s.interviewDates.length ? s.interviewDates : ['']).concat(['']); persist(s); render(); return; }
    if (action === 'generate') {
      const msgs = H.selectionProblems(req);
      if (msgs.length) { errors('selErrors', msgs); return; }
      H.generateReport(req);
      location.href = MyIITB.ROOT + 'drona/hiring/report/?id=' + encodeURIComponent(req.id);
    }
  }

  function bind() {
    const root = $('hireRoot');
    root.addEventListener('click', (e) => {
      const t = e.target;
      const fill = t.closest('[data-fill]');
      if (fill) { slotEdit = { key: fill.dataset.fill, method: 'nominate' }; render(); return; }
      const m = t.closest('[data-method]');
      if (m) { slotEdit.method = m.dataset.method; render(); return; }
      const clr = t.closest('[data-clear]');
      if (clr) { req = H.clearSlot(req, clr.dataset.clear); slotEdit = { key: clr.dataset.clear, method: 'nominate' }; render(); return; }
      const rep = t.closest('[data-reply]');
      if (rep) { req = H.memberReply(req, rep.dataset.slot, Number(rep.dataset.idx), rep.dataset.reply); render(); return; }
      const rm = t.closest('[data-iv-remove]');
      if (rm) { const s = sel(); s.interviewDates.splice(Number(rm.dataset.ivRemove), 1); persist(s); render(); return; }
      const act = t.closest('[data-action]');
      if (act && !act.disabled) handle(act.dataset.action);
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      const s = sel();
      if (t.id === 'selTest') { s.testDate = t.value; persist(s); return; }
      if (t.id === 'selNoTest') { s.noTest = t.checked; persist(s, t.checked ? 'No skill test for this hiring' : null); render(); return; }
      if (t.dataset.iv != null) { const d = (s.interviewDates && s.interviewDates.length ? s.interviewDates : ['']); d[Number(t.dataset.iv)] = t.value; s.interviewDates = d; persist(s); return; }
      if (t.dataset.test) { updateCandidate(t.dataset.test, { test: t.value }, true); return; }
      if (t.dataset.testRemark) { updateCandidate(t.dataset.testRemark, { testRemark: t.value }); return; }
      if (t.dataset.outcome) { updateCandidate(t.dataset.outcome, { outcome: t.value }, true); return; }
      if (t.dataset.recGrade) { updateCandidate(t.dataset.recGrade, { recGrade: t.value }, true); return; }
      if (t.dataset.recSalary) { updateCandidate(t.dataset.recSalary, { recSalary: t.value }, true); return; }
      if (t.dataset.reason) { updateCandidate(t.dataset.reason, { reason: t.value }, true); return; }
      if (t.dataset.reasonNote) { updateCandidate(t.dataset.reasonNote, { reasonNote: t.value }); return; }
      if (t.dataset.remarks) { updateCandidate(t.dataset.remarks, { remarks: t.value }); }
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
      // First open: store the built committee so later saves keep it.
      if (req.status === 'Selection' && !(req.selection && req.selection.slots)) req = H.saveSelection(req, H.selectionOf(req));
      bind();
      render();
      if (MyIITB.StoreObserver) {
        MyIITB.StoreObserver.subscribe(() => {
          const fresh = State.findById('hiringRequests', req.id);
          if (!fresh) return;
          const typing = document.activeElement && /TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName) && $('hireRoot').contains(document.activeElement);
          if (typing && fresh.status === req.status) return;
          req = fresh;
          render();
        });
      }
    });
  }

  boot().catch((err) => {
    const root = $('hireRoot');
    if (root) root.innerHTML = UI.emptyState('Selection failed to load: ' + (err && err.message ? err.message : err));
    console.error(err);
  });
})(window);
