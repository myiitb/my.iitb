/**
 * Prototype V3 — PI Leave & Attendance (manager side).
 * Two pages share this module (body[data-pi-att-page]):
 *   "team"  → drona/attendance/pi/        team grid · warnings · leave requests · monthly submission
 *   "staff" → drona/attendance/pi-staff/  one person: active requests · summary · balances · history
 * Spec: md files/pi-leave-attendance-spec.md. Reads/writes the same store the staff page uses
 * (State.attendanceDayStatus / decideLeaveRequest / classifyAttendanceDay / submitMonthToAdmin).
 * No modals — inline reveal only.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  /* ---- Named constants (thresholds are placeholders until product sets real values) ---- */
  const CONST = {
    WARN_FUNDS_MONTHS: 3,       // salary funds cover fewer than N months
    WARN_PROJECT_END_DAYS: 60,  // project ends within N days
    WARN_TERM_END_DAYS: 90,     // staff term ends within N days
    CLUSTER_MIN: 3,             // N+ people from one role group away on the same day
    ROW_LIMIT: 7,               // staff rows shown before "Show all"
    // Where rupee figures (salary, funds) show by default for the PI. Elsewhere warnings are
    // text-only. 'comparison' = future project-staff comparison page (not built).
    FUND_FIGURES_IN: ['monthly', 'comparison'],
    DEFAULT_PI_CODE: 'A4J7O2'
  };
  const PHASE_KEY = 'myiitb_v3_piAttPhase';   // prototype-only demo control (per viewer)
  const SCROLL_KEY = 'myiitb_v3_piAttScroll'; // restore team page scroll on Back
  const MIN_YM = { y: 2026, m: 7 };
  const MAX_YM = { y: 2026, m: 10 };
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WD1 = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const PAID = ['Casual Leave', 'Earned Leave'];
  const AWAY_TYPES = (t) => t !== 'WFH'; // WFH people are working — not "away" for coverage

  const State = () => MyIITB.State;
  const SMOOTH = () => (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const esc = (s) => MyIITB.UI.escapeHtml(s == null ? '' : String(s));

  /* ---------- Dates ---------- */
  function parseKey(k) { const a = String(k).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); }
  function fmtKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ymKey(ym) { return ym.y + '-' + String(ym.m + 1).padStart(2, '0'); }
  function fmtDay(k) { const d = parseKey(k); return WD3[d.getDay()] + ' ' + d.getDate() + ' ' + MON3[d.getMonth()]; }
  function fmtDate(k) { const d = parseKey(k); return d.getDate() + ' ' + MON3[d.getMonth()] + ' ' + d.getFullYear(); }
  function fmtRange(from, to) {
    if (!to || to === from) return fmtDay(from);
    const a = parseKey(from), b = parseKey(to);
    if (a.getMonth() === b.getMonth()) return WD3[a.getDay()] + ' ' + a.getDate() + ' – ' + fmtDay(to);
    return fmtDay(from) + ' – ' + fmtDay(to);
  }
  function daysFromTo(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
  /** "01 Apr 2026 – 30 Sep 2026" / "30 Sept 2026" → ['2026-04-01', '2026-09-30'] */
  function humanDates(str) {
    const out = [];
    const re = /(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})/g;
    let m;
    while ((m = re.exec(String(str || '')))) {
      const mi = MON3.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      if (mi !== -1) out.push(fmtKey(new Date(+m[3], mi, +m[1])));
    }
    return out;
  }
  function rupees(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function firstName(name) { return String(name || '').split(' ')[0]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

  /* ---------- Data ---------- */
  function piCode() {
    const s = State().getSession() || {};
    return s.role === 'pi' && s.code ? s.code : CONST.DEFAULT_PI_CODE;
  }
  function team() {
    return (State().list('staff') || []).filter((x) => x.kind === 'member' && x.piCode === piCode());
  }
  function projectsByCode() {
    const map = {};
    (State().list('projects') || []).forEach((p) => { map[p.code] = p; });
    return map;
  }
  function shortTitle(p) { return p ? String(p.title || '').split(/\s+[—-]\s+/)[0] : ''; }
  function shortCode(code) { return String(code || '').replace(/^DR[PC]\//, '').replace(/\/\d{4}$/, ''); }
  function termEnd(staff) { const d = humanDates(staff.tenureRange); return d[1] || d[0] || null; }
  function termStart(staff) { const d = humanDates(staff.tenureRange); return d.length > 1 ? d[0] : null; }
  function today() { return State().attendanceTodayKey(); }

  /** Warnings, text-only unless `figures` (monthly section). */
  function warnings(members, figures) {
    const projects = projectsByCode();
    const t = today();
    const out = [];
    const codes = Array.from(new Set(members.map((m) => m.projectCode)));
    codes.forEach((code) => {
      const p = projects[code];
      if (!p) return;
      if (p.salaryHeadRemaining != null && p.salaryCommittedPerMonth) {
        const months = p.salaryHeadRemaining / p.salaryCommittedPerMonth;
        if (months < CONST.WARN_FUNDS_MONTHS) {
          out.push({ kind: 'funds', projectCode: code, text: shortTitle(p) + (figures
            ? ' — ' + rupees(p.salaryHeadRemaining) + ' salary funds left, covers about ' + months.toFixed(1) + ' months'
            : ' — salary funds cover under ' + CONST.WARN_FUNDS_MONTHS + ' months') });
        }
      }
      const end = humanDates(p.endDate)[0];
      if (end && daysFromTo(t, end) >= 0 && daysFromTo(t, end) <= CONST.WARN_PROJECT_END_DAYS) {
        out.push({ kind: 'project', projectCode: code, text: shortTitle(p) + ' ends ' + fmtDate(end) });
      }
    });
    members.forEach((s) => {
      const end = termEnd(s);
      if (end && daysFromTo(t, end) >= 0 && daysFromTo(t, end) <= CONST.WARN_TERM_END_DAYS) {
        out.push({ kind: 'term', staffId: s.id, projectCode: null, text: s.name + "'s term ends " + fmtDate(end) });
      }
    });
    return out;
  }
  function warningsFor(staff, list) {
    return list.filter((w) => w.staffId === staff.id || (w.projectCode && w.projectCode === staff.projectCode));
  }

  /* ---------- Day status (shared rules) ---------- */
  function status(staff, key) { return State().attendanceDayStatus(staff, key, today()); }
  function category(st) {
    switch (st) {
      case 'complete': case 'short': case 'explained': case 'request-ok': return 'present';
      case 'leave': case 'lop': return 'leave';
      case 'leave-pending': case 'explained-pending': return 'pending';
      case 'missing': return 'missing';
      case 'weekend': case 'holiday': return 'off';
      case 'no-record': return 'today';
      default: return 'none';
    }
  }
  function rowFor(staff, key) { return (staff.attendance || []).find((a) => a.date === key) || null; }
  function punchMeta(row) {
    if (!row || (!row.punchIn && !row.punchOut)) return '';
    return (row.punchIn || '—') + ' → ' + (row.punchOut || '—') + ' · ' + (row.locationIn || row.locationOut || 'terminal');
  }
  function dayLabel(staff, key, st) {
    const row = rowFor(staff, key);
    const req = State().leaveRequestFor(staff, key);
    switch (st) {
      case 'complete': case 'short': return 'Present';
      case 'explained': return row.absentReason;
      case 'explained-pending': return row.absentReason + ' · waiting for your review';
      case 'leave': case 'request-ok': return req ? req.type : 'Leave';
      case 'leave-pending': return (req ? req.type : 'Request') + ' · pending';
      case 'lop': return 'Loss of pay (LOP)';
      case 'missing': return 'No punch';
      case 'holiday': return State().holidayName(key);
      case 'weekend': return 'Weekend';
      case 'no-record': return row && row.punchIn ? 'In today' : 'Not in yet';
      default: return 'Nothing planned';
    }
  }

  /* ---------- Requests ---------- */
  function autoLabel(req) {
    const n = daysFromTo(today(), State().autoApproveDate(req));
    if (n <= 0) return 'Auto-approves today';
    if (n === 1) return 'Auto-approves tomorrow';
    return 'Auto-approves in ' + n + ' days';
  }
  /** Future-dated pending requests (any day today or later) — PI approves / rejects these.
   * A request that started in the past but runs into the future counts as future (spec Q3). */
  function pendingFuture(members) {
    const t = today();
    const out = [];
    members.forEach((s) => (s.leaveRequests || []).forEach((r) => {
      if (r.status === 'pending' && (r.to || r.from) >= t) out.push({ staff: s, req: r });
    }));
    return out.sort((a, b) => String(a.req.requestedAt).localeCompare(String(b.req.requestedAt)));
  }
  function balanceAfterText(staff, req) {
    if (PAID.indexOf(req.type) === -1) return '';
    const b = State().leaveBalance(staff);
    return req.type === 'Casual Leave' ? 'CL ' + b.casualRemaining + ' left' : 'EL ' + b.earnedRemaining + ' left';
  }

  /** "3 Project Research Assistants away on Tue 1 Sep" — needs one pending request among them. */
  function clusterNotices(members) {
    const t = today();
    const byDay = {}; // key -> designation -> {ids:Set, pending:bool}
    members.forEach((s) => (s.leaveRequests || []).forEach((r) => {
      if ((r.status !== 'pending' && r.status !== 'approved') || !AWAY_TYPES(r.type)) return;
      State().requestDayKeys(r).forEach((k) => {
        if (k < t) return;
        const g = ((byDay[k] = byDay[k] || {})[s.designation] = byDay[k][s.designation] || { ids: new Set(), pending: false });
        g.ids.add(s.id);
        if (r.status === 'pending') g.pending = true;
      });
    }));
    const hits = [];
    Object.keys(byDay).sort().forEach((k) => Object.keys(byDay[k]).forEach((des) => {
      const g = byDay[k][des];
      if (g.ids.size >= CONST.CLUSTER_MIN && g.pending) hits.push({ key: k, des, n: g.ids.size, ids: Array.from(g.ids) });
    }));
    // Merge consecutive days with the same role group + count.
    const merged = [];
    hits.forEach((h) => {
      const last = merged[merged.length - 1];
      if (last && last.des === h.des && last.n === h.n && daysFromTo(last.to, h.key) === 1) last.to = h.key;
      else merged.push({ des: h.des, n: h.n, from: h.key, to: h.key, ids: h.ids });
    });
    return merged;
  }

  /* ---------- Shared request row (team page section 3 + staff page "Active") ---------- */
  const ui = { rejectOpen: null, remarkOpen: null, drafts: {}, resolved: {}, selected: null, live: '' };

  function requestRowHtml(staff, req, opts) {
    const o = opts || {};
    const res = ui.resolved[req.id];
    const days = State().requestDayCount(req);
    const who = o.showName
      ? `<a class="pa-name-link" href="${staffHref(staff)}">${esc(staff.name)}</a> <span class="pa-meta">· ${esc(staff.designation)} ·</span> <span class="pa-tag" title="${esc(staff.projectTitle)}">${esc(shortCode(staff.projectCode))}</span>`
      : '';
    const warn = (o.warnings || []).length ? `<span class="pa-warn-mark" title="${esc(o.warnings.map((w) => w.text).join(' · '))}" aria-label="Warning: ${esc(o.warnings.map((w) => w.text).join('. '))}">!</span>` : '';
    if (res) {
      const what = res.decision === 'approved' ? 'Approved' : 'Rejected';
      const extra = res.decision === 'rejected' && PAID.indexOf(req.type) !== -1 ? ' · ' + plural(days, 'day') + ' returned to ' + firstName(staff.name) : '';
      return `<li class="pa-req is-resolved" data-req-id="${req.id}">
        <div class="pa-req-line">${who ? who + ' · ' : ''}<span>${esc(req.type)} · ${esc(fmtRange(req.from, req.to))}</span></div>
        <div class="pa-req-done"><span class="pa-done-badge ${res.decision}">${what}</span><span class="pa-meta">${esc(extra)}</span>
          <button type="button" class="att-link-btn" data-undo-req="${req.id}" data-staff-id="${staff.id}">Undo</button></div>
      </li>`;
    }
    const rejecting = ui.rejectOpen === req.id;
    const remarking = ui.remarkOpen === req.id;
    const draft = ui.drafts[req.id] || '';
    const sel = ui.selected === req.id;
    return `<li class="pa-req${sel ? ' is-selected' : ''}" data-req-id="${req.id}" data-staff-id="${staff.id}">
      <button type="button" class="pa-req-select" data-select-req="${req.id}" aria-pressed="${sel}" aria-label="Show ${esc(staff.name)}'s ${esc(req.type)} on the team grid"></button>
      <div class="pa-req-line">${warn}${who ? who + ' <span class="pa-meta">·</span> ' : ''}<strong>${esc(req.type)}</strong> <span class="pa-meta">·</span> ${esc(fmtRange(req.from, req.to))} <span class="pa-meta">· ${plural(days, 'day')}</span></div>
      <div class="pa-req-sub">
        ${req.reason ? `<span class="pa-reason">“${esc(req.reason)}”</span>` : '<span class="pa-meta">No reason given</span>'}
        <span class="pa-auto">${esc(autoLabel(req))}</span>
        ${balanceAfterText(staff, req) ? `<span class="pa-meta">${esc(balanceAfterText(staff, req))} after this</span>` : ''}
      </div>
      ${rejecting ? `
      <div class="pa-inline" role="group" aria-label="Reject request">
        <label class="pa-inline-label" for="rej-${req.id}">Reason for rejection <span class="pa-meta">(${esc(firstName(staff.name))} will see this)</span></label>
        <textarea class="field-textarea" rows="2" id="rej-${req.id}" data-reject-text="${req.id}" placeholder="e.g. Needed on site for the install that week">${esc(draft)}</textarea>
        <p class="pa-hint" id="rej-hint-${req.id}">${draft.trim() ? '' : 'Add a reason to reject.'}</p>
        <div class="pa-actions">
          <button type="button" class="btn-primary btn-danger" data-confirm-reject="${req.id}"${draft.trim() ? '' : ' disabled'} aria-describedby="rej-hint-${req.id}">Reject request</button>
          <button type="button" class="att-link-btn" data-cancel-reject="${req.id}">Cancel</button>
        </div>
      </div>` : `
      ${remarking ? `
      <div class="pa-inline">
        <label class="pa-inline-label" for="rem-${req.id}">Remark <span class="pa-meta">(optional, ${esc(firstName(staff.name))} will see this)</span></label>
        <input class="field-input" type="text" id="rem-${req.id}" data-approve-text="${req.id}" value="${esc(draft)}">
      </div>` : ''}
      <div class="pa-actions">
        <button type="button" class="btn-accept" data-approve="${req.id}" aria-label="Approve ${esc(staff.name)}'s ${esc(req.type)}, ${esc(fmtRange(req.from, req.to))}">Approve leave</button>
        <button type="button" class="btn-reject" data-reject="${req.id}" aria-label="Reject ${esc(staff.name)}'s ${esc(req.type)}, ${esc(fmtRange(req.from, req.to))}">Reject</button>
        ${remarking ? '' : `<button type="button" class="att-link-btn" data-remark="${req.id}">Add remark</button>`}
      </div>`}
    </li>`;
  }

  /** Request-row events shared by both pages. Returns true if handled. */
  function handleRequestClick(e, rerender) {
    const t = e.target.closest('button');
    if (!t) return false;
    const S = State();
    const findOwner = (id) => team().find((s) => (s.leaveRequests || []).some((r) => r.id === id));
    if (t.dataset.approve) {
      const id = t.dataset.approve, staff = findOwner(id);
      const remark = ui.remarkOpen === id ? (ui.drafts[id] || '') : '';
      S.decideLeaveRequest(staff.id, id, 'approved', remark);
      ui.resolved[id] = { decision: 'approved' }; ui.remarkOpen = null; delete ui.drafts[id];
      ui.live = 'Approved ' + staff.name + "'s request.";
      rerender({ focus: `[data-undo-req="${id}"]` });
      return true;
    }
    if (t.dataset.reject) { ui.rejectOpen = t.dataset.reject; ui.remarkOpen = null; rerender({ focus: `#rej-${t.dataset.reject}` }); return true; }
    if (t.dataset.cancelReject) { ui.rejectOpen = null; rerender({ focus: `[data-reject="${t.dataset.cancelReject}"]` }); return true; }
    if (t.dataset.remark) { ui.remarkOpen = t.dataset.remark; rerender({ focus: `#rem-${t.dataset.remark}` }); return true; }
    if (t.dataset.confirmReject) {
      const id = t.dataset.confirmReject, staff = findOwner(id);
      const why = (ui.drafts[id] || '').trim();
      if (!why) return true;
      const req = staff.leaveRequests.find((r) => r.id === id);
      S.decideLeaveRequest(staff.id, id, 'rejected', why);
      ui.resolved[id] = { decision: 'rejected' }; ui.rejectOpen = null; delete ui.drafts[id];
      ui.live = 'Rejected ' + staff.name + "'s request." + (PAID.indexOf(req.type) !== -1 ? ' ' + plural(S.requestDayCount(req), 'day') + ' returned to their balance.' : '');
      rerender({ focus: `[data-undo-req="${id}"]` });
      return true;
    }
    if (t.dataset.undoReq) {
      const id = t.dataset.undoReq;
      S.undoLeaveDecision(t.dataset.staffId, id);
      delete ui.resolved[id];
      ui.live = 'Request is pending again.';
      rerender({ focus: `[data-approve="${id}"]` });
      return true;
    }
    return false;
  }
  function handleRequestInput(e) {
    const el = e.target;
    const id = el.dataset.rejectText || el.dataset.approveText;
    if (!id) return;
    ui.drafts[id] = el.value;
    if (el.dataset.rejectText) {
      const btn = document.querySelector(`[data-confirm-reject="${id}"]`);
      const hint = document.getElementById('rej-hint-' + id);
      if (btn) btn.disabled = !el.value.trim();
      if (hint) hint.textContent = el.value.trim() ? '' : 'Add a reason to reject.';
    }
  }

  function staffHref(staff) { return MyIITB.ROOT + 'drona/attendance/pi-staff/?id=' + encodeURIComponent(staff.id) + '&ym=' + ymKey(teamUi.viewYM); }

  /* =====================================================================================
   * TEAM PAGE
   * ===================================================================================== */
  const teamUi = {
    viewYM: { y: 2026, m: 7 }, project: 'all', showAll: false,
    corrSel: new Set(), corrRemark: '', lastBulk: null, corrLive: '', autoRan: null
  };

  function readPhase() {
    try { return localStorage.getItem(PHASE_KEY) || 'pi'; } catch (e) { return 'pi'; }
  }
  function writePhase(p) { try { localStorage.setItem(PHASE_KEY, p); } catch (e) { /* demo only */ } }

  function groupOrder(members) {
    const groups = {};
    members.forEach((s) => { (groups[s.designation] = groups[s.designation] || []).push(s); });
    const names = Object.keys(groups).sort();
    names.forEach((n) => groups[n].sort((a, b) => a.name.localeCompare(b.name)));
    return names.map((n) => ({ name: n, staff: groups[n] }));
  }

  function phaseToolHtml(phase) {
    const btn = (v, label) => `<button type="button" class="pa-phase-btn${phase === v ? ' active' : ''}" data-phase="${v}" aria-pressed="${phase === v}">${label}</button>`;
    return `<div class="pa-proto" role="group" aria-label="Prototype tool: submission phase">
      <span class="pa-proto-tag">Prototype tool</span>
      <span class="pa-meta">Submission phase</span>
      ${btn('normal', 'Normal')}${btn('staff', 'Staff window (Mon–Tue)')}${btn('pi', 'PI window (Wed–Thu)')}
      ${phase === 'pi' ? '<button type="button" class="att-link-btn" data-simulate-thu>Simulate end of Thursday</button>' : ''}
    </div>`;
  }

  function gridHtml(members, warns, waitingCount, monthlyOpen) {
    const ym = teamUi.viewYM;
    const t = today();
    const numDays = new Date(ym.y, ym.m + 1, 0).getDate();
    const keys = [];
    for (let d = 1; d <= numDays; d++) keys.push(fmtKey(new Date(ym.y, ym.m, d)));
    const projects = projectsByCode();
    const codes = Array.from(new Set(members.map((m) => m.projectCode)));
    const shown = teamUi.project === 'all' ? members : members.filter((m) => m.projectCode === teamUi.project);
    const groups = groupOrder(shown);
    const ordered = [].concat.apply([], groups.map((g) => g.staff));
    const visibleIds = new Set((teamUi.showAll ? ordered : ordered.slice(0, CONST.ROW_LIMIT)).map((s) => s.id));
    const inToday = members.filter((s) => { const r = rowFor(s, t); return r && r.punchIn; }).length;

    const selReq = ui.selected ? pendingFuture(members).find((x) => x.req.id === ui.selected) : null;
    const selKeys = selReq ? new Set(State().requestDayKeys(selReq.req).concat([selReq.req.from, selReq.req.to || selReq.req.from])) : null;

    const head = keys.map((k) => {
      const d = parseKey(k);
      const off = !State().isWorkingDay(k);
      return `<th scope="col" class="pg-dh${k === t ? ' is-today' : ''}${off ? ' is-off' : ''}" title="${esc(fmtDay(k) + (State().holidayName(k) ? ' · ' + State().holidayName(k) : ''))}">
        <span class="pg-wd" aria-hidden="true">${WD1[d.getDay()]}</span><span class="pg-dn">${d.getDate()}</span></th>`;
    }).join('');

    let r = 0;
    const body = groups.map((g) => {
      const rows = g.staff.filter((s) => visibleIds.has(s.id));
      if (!rows.length) return '';
      return `<tr class="pg-group"><th scope="rowgroup" colspan="${keys.length + 1}">${esc(g.name)} <span class="pa-meta">${g.staff.length}</span></th></tr>` +
        rows.map((s) => {
          const w = warningsFor(s, warns);
          const isSelRow = selReq && selReq.staff.id === s.id;
          const cells = keys.map((k, c) => {
            const st = status(s, k);
            const cat = category(st);
            const label = dayLabel(s, k, st);
            const meta = punchMeta(rowFor(s, k));
            const full = s.name + ' · ' + fmtDay(k) + ' · ' + label + (meta ? ' · ' + meta : '');
            const sel = isSelRow && selKeys.has(k);
            return `<td role="gridcell" tabindex="-1" class="pg-cell c-${cat} s-${st}${k === t ? ' is-today' : ''}${sel ? ' is-sel' : ''}${cat === 'pending' ? ' is-actionable' : ''}"
              data-r="${r}" data-c="${c}" data-staff-id="${s.id}" data-key="${k}" title="${esc(full)}" aria-label="${esc(full)}"><span class="pg-sq" aria-hidden="true">${st === 'lop' ? 'LOP' : ''}</span></td>`;
          }).join('');
          r++;
          return `<tr class="pg-row${isSelRow ? ' is-sel-row' : ''}" data-staff-row="${s.id}">
            <th scope="row" class="pg-name">
              <span class="pg-name-inner">
                ${w.length ? `<span class="pa-warn-mark" title="${esc(w.map((x) => x.text).join(' · '))}" aria-label="Warning: ${esc(w.map((x) => x.text).join('. '))}">!</span>` : '<span class="pa-warn-gap"></span>'}
                <a class="pa-name-link" href="${staffHref(s)}">${esc(s.name)}</a>
                <span class="pa-tag" title="${esc(s.projectCode + ' · ' + s.projectTitle)}">${esc(shortCode(s.projectCode))}</span>
              </span>
            </th>${cells}</tr>`;
        }).join('');
    }).join('');

    const more = ordered.length > CONST.ROW_LIMIT
      ? `<button type="button" class="att-link-btn pg-more" data-show-all aria-expanded="${teamUi.showAll}">${teamUi.showAll ? 'Show fewer' : 'Show all ' + ordered.length + ' staff'}</button>` : '';

    const waitingBits = [];
    if (waitingCount) waitingBits.push(`<a href="#paRequests" class="pa-jump">${plural(waitingCount, 'request')} waiting on you</a>`);
    if (monthlyOpen) waitingBits.push(`<a href="#paMonthly" class="pa-jump">${esc(MONTH_NAMES[parseKey(today()).getMonth()])} review open</a>`);

    return `<section class="wizard-body-card pa-section" aria-labelledby="paTeamH">
      <div class="toolbar pa-grid-bar">
        <div class="att-month-nav">
          <button type="button" class="att-month-btn" data-month-step="-1" aria-label="Previous month"${ym.y * 12 + ym.m <= MIN_YM.y * 12 + MIN_YM.m ? ' disabled' : ''}>‹</button>
          <h2 class="section-heading" id="paTeamH" style="margin-bottom:0;"><svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>Team · ${esc(MONTH_NAMES[ym.m])} ${ym.y}</h2>
          <button type="button" class="att-month-btn" data-month-step="1" aria-label="Next month"${ym.y * 12 + ym.m >= MAX_YM.y * 12 + MAX_YM.m ? ' disabled' : ''}>›</button>
        </div>
        <label class="pa-filter"><span class="pa-meta">Project</span>
          <select class="field-input" data-project-filter>
            <option value="all">All projects (${members.length} staff)</option>
            ${codes.map((c) => `<option value="${esc(c)}"${teamUi.project === c ? ' selected' : ''}>${esc(shortCode(c))} · ${esc(shortTitle(projects[c]))}</option>`).join('')}
          </select>
        </label>
      </div>
      <p class="pa-grid-sub"><span><strong>${inToday} of ${members.length}</strong> in today (${esc(fmtDay(t))})</span>${waitingBits.length ? ' · ' + waitingBits.join(' · ') : ''}</p>
      <div class="pg-scroll">
        <table class="pg-table" role="grid" aria-label="Team attendance, ${esc(MONTH_NAMES[ym.m])} ${ym.y}. Use arrow keys to move between days.">
          <thead><tr><th scope="col" class="pg-name-h">Staff</th>${head}</tr></thead>
          <tbody>${body || `<tr><td colspan="${keys.length + 1}" class="pa-meta" style="padding:var(--space-4);">No staff on this project.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="pg-foot">
        <ul class="pg-legend" aria-label="Legend">
          <li><span class="pg-key c-present"></span>Accounted for</li>
          <li><span class="pg-key c-leave"></span>Leave / LOP</li>
          <li><span class="pg-key c-missing"></span>No punch</li>
          <li><span class="pg-key c-pending"></span>Pending</li>
          <li><span class="pg-key c-off"></span>Weekend / holiday</li>
          <li><span class="pg-key c-today"></span>Today</li>
        </ul>
        ${more}
      </div>
    </section>`;
  }

  function warningsStripHtml(warns) {
    const by = (k) => warns.filter((w) => w.kind === k).map((w) => w.text);
    const lines = [
      ['Salary funds low', by('funds')],
      ['Project ending', by('project')],
      ['Term ending', by('term')]
    ].filter((l) => l[1].length);
    return `<section class="pa-warnings" role="note" aria-label="Warnings">
      <p class="pa-warn-head"><span class="pa-warn-mark" aria-hidden="true">!</span>${plural(warns.length, 'warning')} to keep in mind before you approve</p>
      <ul>${lines.map((l) => `<li><strong>${esc(l[0])}:</strong> ${esc(l[1].join(' · '))}</li>`).join('')}</ul>
    </section>`;
  }

  function requestsHtml(members, warns) {
    const list = pendingFuture(members);
    const resolvedHere = Object.keys(ui.resolved).map((id) => {
      for (const s of members) { const r = (s.leaveRequests || []).find((x) => x.id === id); if (r) return { staff: s, req: r }; }
      return null;
    }).filter(Boolean);
    if (!list.length && !resolvedHere.length) return '';
    const all = list.concat(resolvedHere.filter((x) => !list.some((y) => y.req.id === x.req.id)));
    const clusters = clusterNotices(members);
    return `<section class="wizard-body-card pa-section" id="paRequests" aria-labelledby="paReqH">
      <h2 class="section-heading" id="paReqH" style="margin-bottom:var(--space-1);"><svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>Leave requests
        <span class="pa-count">${list.length ? list.length + ' pending · oldest first' : 'All caught up'}</span></h2>
      ${clusters.map((c) => `<p class="pa-cluster" role="note"><span class="pa-warn-mark" aria-hidden="true">!</span>${c.n} ${esc(c.des)}s away together on ${esc(fmtRange(c.from, c.to))}</p>`).join('')}
      ${list.length ? '<p class="pa-meta pa-tip">Select a request to see its dates on the team grid.</p>' : '<p class="pa-meta">No requests waiting. New ones show up here.</p>'}
      <ul class="pa-req-list">${all.map((x) => requestRowHtml(x.staff, x.req, { showName: true, warnings: warningsFor(x.staff, warns) })).join('')}</ul>
    </section>`;
  }

  /* ---------- Monthly submission ---------- */
  function reviewMonthKey() { return today().slice(0, 7); }
  /** Past working days in the review month that need (or got) a PI decision. */
  function correctionsFor(staff) {
    const mk = reviewMonthKey();
    const t = today();
    const a = parseKey(mk + '-01');
    const out = [];
    for (let d = new Date(a); d.getMonth() === a.getMonth(); d.setDate(d.getDate() + 1)) {
      const k = fmtKey(d);
      if (k >= t) break;
      const dec = State().dayDecisionFor(staff, k);
      const st = status(staff, k);
      if (dec || st === 'missing' || st === 'explained-pending') {
        const row = rowFor(staff, k);
        out.push({ key: k, st, dec, note: dec && dec.as === 'working' && dec.prevRow ? dec.prevRow.remarks || dec.prevRow.absentReason : (row && (row.remarks || row.absentReason)) || '' , rawReason: row && row.absentReason });
      }
    }
    return out;
  }
  function availableBalance(staff, releasingKeys) {
    const b = State().leaveBalance(staff);
    let cl = b.casualRemaining, el = b.earnedRemaining;
    (releasingKeys || []).forEach((k) => {
      const dec = State().dayDecisionFor(staff, k);
      if (dec && dec.as === 'leave') { if (dec.leaveType === 'Earned Leave') el++; else cl++; }
    });
    return { cl, el };
  }
  /** CL first, then EL, then LOP for whatever doesn't fit (placeholder rule). */
  function allocateLeave(staff, keys) {
    const bal = availableBalance(staff, keys);
    return keys.slice().sort().map((k) => {
      if (bal.cl >= 1) { bal.cl--; return { key: k, as: 'leave', leaveType: 'Casual Leave' }; }
      if (bal.el >= 1) { bal.el--; return { key: k, as: 'leave', leaveType: 'Earned Leave' }; }
      return { key: k, as: 'lop' };
    });
  }
  function selectedByStaff(members) {
    const map = {};
    teamUi.corrSel.forEach((v) => { const [id, k] = v.split('|'); (map[id] = map[id] || []).push(k); });
    return Object.keys(map).map((id) => ({ staff: members.find((m) => m.id === id), keys: map[id] })).filter((x) => x.staff);
  }
  function decisionLabel(dec) {
    if (!dec) return '';
    const by = dec.auto ? 'auto, flagged to admin' : 'by ' + dec.decidedBy;
    if (dec.as === 'working') return 'Counted as working · ' + by;
    if (dec.as === 'leave') return 'Counted as ' + (dec.leaveType === 'Earned Leave' ? 'EL' : 'CL') + ' · ' + by;
    return 'LOP · ' + by + ' · admin calculates';
  }

  function monthlyHtml(members, phase) {
    if (phase === 'normal') return '';
    const mk = reviewMonthKey();
    const monthName = MONTH_NAMES[parseKey(mk + '-01').getMonth()];
    const S = State();
    const subState = (s) => {
      const st = S.monthSubmissionState(s, mk);
      return st === 'not-yet' && phase === 'pi' ? 'staff-auto' : st;
    };
    const inCount = members.filter((s) => subState(s) !== 'not-yet').length;
    const allIn = inCount === members.length;
    const canAct = phase === 'pi' || allIn;
    const sentCount = members.filter((s) => /^admin/.test(subState(s))).length;
    const groups = groupOrder(members);
    const ordered = [].concat.apply([], groups.map((g) => g.staff));
    const corr = {};
    ordered.forEach((s) => { corr[s.id] = correctionsFor(s); });
    const open = ordered.filter((s) => !/^admin/.test(subState(s)));
    const undecided = open.reduce((n, s) => n + corr[s.id].filter((c) => !c.dec).length, 0);
    const totalCorr = open.reduce((n, s) => n + corr[s.id].length, 0);
    const withCorr = open.filter((s) => corr[s.id].length);
    const lopTotal = ordered.reduce((n, s) => n + corr[s.id].filter((c) => c.dec && c.dec.as === 'lop').length, 0);

    const banner = phase === 'staff'
      ? `<strong>${esc(monthName)} submission</strong> · staff submitting · <strong>${inCount} of ${members.length}</strong> in · window closes end of Tue${allIn ? ' · everyone is in, you can review now' : ''}`
      : `<strong>${esc(monthName)} submission</strong> · ready for your review · auto-submits to admin at the end of Thu`;

    // All sent → success state (the "end" of this flow).
    if (sentCount === members.length) {
      const autoN = members.filter((s) => S.monthSubmissionState(s, mk) === 'admin-auto').length;
      const byYou = members.length - autoN;
      return `<section class="wizard-body-card pa-section" id="paMonthly" aria-labelledby="paMonH">
        <h2 class="section-heading" id="paMonH" style="margin-bottom:var(--space-1);"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>${esc(monthName)} submission</h2>
        <div class="pa-success" role="status">
          <p><strong>${esc(monthName)} sent to admin.</strong> ${autoN ? (byYou ? byYou + ' by you, ' + autoN + ' automatically at the end of Thursday' : 'All ' + autoN + ' sent automatically at the end of Thursday') : 'All ' + byYou + ' sent by you'}.</p>
          <p>${lopTotal ? plural(lopTotal, 'LOP day') + ' flagged for admin to calculate.' : 'No LOP days.'}</p>
          <p class="pa-meta">Salary runs on Friday. Staff see your decisions and remarks on their attendance page.</p>
        </div>
        ${teamUi.corrLive ? `<p class="pa-live-inline">${esc(teamUi.corrLive)}</p>` : ''}
      </section>`;
    }

    const projects = projectsByCode();
    const fundRows = Array.from(new Set(members.map((m) => m.projectCode))).map((c) => {
      const p = projects[c];
      if (!p || p.salaryHeadRemaining == null) return '';
      const months = p.salaryHeadRemaining / p.salaryCommittedPerMonth;
      const low = months < CONST.WARN_FUNDS_MONTHS;
      return `<li class="${low ? 'is-low' : ''}"><span class="pa-tag">${esc(shortCode(c))}</span> ${esc(shortTitle(p))}
        <span class="pa-meta">· ${rupees(p.salaryHeadRemaining)} salary funds left · ${rupees(p.salaryCommittedPerMonth)} / month committed ·</span>
        <strong>${months.toFixed(1)} months</strong>${low ? ' <span class="pa-warn-mark" aria-label="Low">!</span>' : ''}</li>`;
    }).join('');

    // Bulk bar
    const sel = selectedByStaff(members);
    const nSel = teamUi.corrSel.size;
    let lopAllowed = 0, leaveDays = 0, leaveLop = 0;
    const lopNames = [];
    sel.forEach((x) => {
      allocateLeave(x.staff, x.keys).forEach((a) => {
        if (a.as === 'lop') { leaveLop++; lopAllowed++; if (lopNames.indexOf(firstName(x.staff.name)) === -1) lopNames.push(firstName(x.staff.name)); } else leaveDays++;
      });
    });
    const preview = nSel
      ? `Count as leave → ${plural(leaveDays, 'leave day')}${leaveLop ? ', ' + leaveLop + ' LOP (' + lopNames.join(', ') + ' ' + (lopNames.length === 1 ? 'has' : 'have') + ' no leave left)' : ''}.`
      : 'Select days to decide them together.';
    const allSelectable = [];
    open.forEach((s) => corr[s.id].forEach((c) => allSelectable.push(s.id + '|' + c.key)));
    const allChecked = allSelectable.length && allSelectable.every((v) => teamUi.corrSel.has(v));
    const dis = (cond) => (cond ? '' : ' disabled');

    const groupHtml = groups.map((g) => {
      const people = g.staff.filter((s) => corr[s.id].length || /^admin/.test(subState(s)));
      return people.map((s) => {
        const items = corr[s.id];
        const sent = /^admin/.test(subState(s));
        const b = S.leaveBalance(s);
        const left = corr[s.id].filter((c) => !c.dec).length;
        const lop = items.filter((c) => c.dec && c.dec.as === 'lop').length;
        const stLabel = { 'not-yet': 'Not submitted yet', staff: 'Submitted by staff', 'staff-auto': 'Auto-submitted end of Tue', admin: 'Sent to admin', 'admin-auto': 'Auto-sent to admin' }[subState(s)];
        const m = (s.monthlyAttendance || []).find((x) => x.month === mk);
        return `<li class="pa-person${sent ? ' is-sent' : ''}">
          <div class="pa-person-head">
            <a class="pa-name-link" href="${staffHref(s)}">${esc(s.name)}</a>
            <span class="pa-chip">${esc(stLabel)}${m && m.submittedOn && subState(s) === 'staff' ? ' · ' + esc(fmtDay(m.submittedOn)) : ''}</span>
            <span class="pa-meta pa-person-bal">CL ${b.casualRemaining} · EL ${b.earnedRemaining} left</span>
          </div>
          <p class="pa-meta pa-person-money">Salary ${esc(s.salary || '—')}${lop ? ` · <strong>LOP ${plural(lop, 'day')}</strong> (admin calculates)` : ''}</p>
          <ul class="pa-days">${items.map((c) => {
            const v = s.id + '|' + c.key;
            const cat = c.dec ? (c.dec.as === 'working' ? 'present' : 'leave') : category(c.st);
            const note = c.dec ? decisionLabel(c.dec)
              : c.st === 'missing' ? 'No punch, no explanation'
                : (c.rawReason || 'Explained') + (c.note && c.note !== c.rawReason ? ' — “' + c.note + '”' : '');
            return `<li class="pa-day${c.dec ? ' is-decided' : ''}" data-corr-key="${v}">
              <label class="pa-day-label">
                <input type="checkbox" data-corr="${v}"${teamUi.corrSel.has(v) ? ' checked' : ''}${sent || !canAct ? ' disabled' : ''}>
                <span class="pg-key c-${cat}" aria-hidden="true"></span>
                <span class="pa-day-date">${esc(fmtDay(c.key))}</span>
                <span class="pa-day-note">${esc(note)}</span>
              </label>
            </li>`;
          }).join('')}</ul>
          ${!sent && canAct ? `<button type="button" class="att-link-btn" data-submit-one="${s.id}"${dis(!left)} ${left ? `title="${plural(left, 'day')} still need a decision"` : ''}>Submit ${esc(firstName(s.name))}'s ${esc(monthName)}</button>${left ? ` <span class="pa-meta">${plural(left, 'day')} left to decide</span>` : ''}` : ''}
        </li>`;
      }).join('');
    }).join('');
    const clean = open.filter((s) => !corr[s.id].length).map((s) => s.name);

    return `<section class="wizard-body-card pa-section" id="paMonthly" aria-labelledby="paMonH">
      <details class="pa-acc" open>
        <summary><h2 class="section-heading" id="paMonH" style="margin:0;"><svg class="icon" aria-hidden="true"><use href="#icon-calendar"></use></svg>${esc(monthName)} submission</h2>
          <span class="pa-count">${totalCorr ? plural(totalCorr, 'correction') + ' from ' + plural(withCorr.length, 'person', 'people') : 'No corrections'}</span></summary>
        <p class="pa-banner">${banner}</p>
        ${fundRows ? `<div class="pa-funds"><p class="pa-subhead">Salary funds</p><ul>${fundRows}</ul></div>` : ''}
        ${!canAct ? `<p class="pa-meta">You can look through the days now. Decisions open on Wednesday, or as soon as everyone has submitted.</p>` : ''}
        <p class="pa-meta pa-rule">Past days with no punch or an explanation waiting need your call. At the end of Thursday, anything still undecided counts as leave (CL first, then EL) and becomes LOP only when no leave is left — those days are flagged to admin.</p>
        ${canAct && allSelectable.length ? `
        <div class="pa-bulk" role="group" aria-label="Decide selected days">
          <label class="att-check"><input type="checkbox" data-corr-all${allChecked ? ' checked' : ''}> Select all (${allSelectable.length})</label>
          <button type="button" class="btn-outline" data-bulk="working"${dis(nSel)}>Count as working${nSel ? ' (' + nSel + ')' : ''}</button>
          <button type="button" class="btn-outline" data-bulk="leave"${dis(nSel)}>Count as leave${nSel ? ' (' + nSel + ')' : ''}</button>
          <button type="button" class="btn-outline" data-bulk="lop"${dis(lopAllowed)} title="Only for days the person has no leave left for">Count as LOP${nSel ? ' (' + lopAllowed + ' of ' + nSel + ')' : ''}</button>
          <p class="pa-meta pa-bulk-preview" aria-live="polite">${esc(preview)}</p>
          <label class="pa-inline-label" for="paCorrRemark">Remark <span class="pa-meta">(optional, staff will see this)</span></label>
          <input class="field-input" type="text" id="paCorrRemark" data-corr-remark value="${esc(teamUi.corrRemark)}" placeholder="e.g. Confirmed with the site team">
        </div>` : ''}
        <p class="pa-live-inline" aria-live="polite">${esc(teamUi.corrLive)}${teamUi.lastBulk ? ' <button type="button" class="att-link-btn" data-bulk-undo>Undo</button>' : ''}</p>
        <ul class="pa-people">${groupHtml}</ul>
        ${clean.length ? `<p class="pa-meta pa-clean">No corrections: ${esc(clean.join(', '))}</p>` : ''}
        ${canAct ? `<div class="pa-submit">
          <button type="button" class="btn-primary" data-submit-all${dis(!undecided)}>Submit ${esc(monthName)} to admin</button>
          <span class="pa-meta" id="paSubmitHint">${undecided ? plural(undecided, 'day') + ' still need a decision' : 'Everything is decided. ' + plural(open.length, 'person', 'people') + ' will be sent.'}</span>
        </div>` : ''}
      </details>
    </section>`;
  }

  function applyBulk(kind, members) {
    const S = State();
    const sel = selectedByStaff(members);
    const remark = teamUi.corrRemark.trim();
    const undo = [];
    let n = 0, lopN = 0;
    sel.forEach((x) => {
      const plan = kind === 'leave' ? allocateLeave(x.staff, x.keys)
        : kind === 'lop' ? allocateLeave(x.staff, x.keys).filter((a) => a.as === 'lop')
          : x.keys.map((k) => ({ key: k, as: 'working' }));
      plan.forEach((a) => {
        const prev = S.dayDecisionFor(S.findById('staff', x.staff.id), a.key);
        undo.push({ staffId: x.staff.id, key: a.key, as: prev ? prev.as : null, leaveType: prev ? prev.leaveType : null });
        S.classifyAttendanceDay(x.staff.id, a.key, a.as, { leaveType: a.leaveType, remark });
        n++; if (a.as === 'lop') lopN++;
      });
    });
    teamUi.corrSel.clear();
    teamUi.lastBulk = undo;
    const what = kind === 'working' ? 'counted as working' : kind === 'lop' ? 'marked LOP' : 'counted as leave' + (lopN ? ' (' + lopN + ' as LOP — no leave left)' : '');
    teamUi.corrLive = plural(n, 'day') + ' ' + what + '.';
  }

  /** End of Thursday: the system decides what the PI didn't, then sends to admin. */
  function simulateThursday(members) {
    const S = State();
    const mk = reviewMonthKey();
    let auto = 0, lop = 0;
    members.forEach((s) => {
      if (/^admin/.test(S.monthSubmissionState(s, mk))) return;
      const keys = correctionsFor(s).filter((c) => !c.dec).map((c) => c.key);
      const flags = [];
      allocateLeave(s, keys).forEach((a) => {
        S.classifyAttendanceDay(s.id, a.key, a.as, { leaveType: a.leaveType, auto: true });
        flags.push(a.key + ':' + (a.as === 'lop' ? 'lop' : a.leaveType));
        auto++; if (a.as === 'lop') lop++;
      });
      S.submitMonthToAdmin(s.id, mk, { auto: true, flags });
    });
    teamUi.corrSel.clear(); teamUi.lastBulk = null;
    teamUi.corrLive = auto ? plural(auto, 'undecided day') + ' decided automatically (' + lop + ' LOP) and flagged to admin.' : 'Sent automatically — nothing was left undecided.';
  }

  function renderTeam(root, opts) {
    const members = team();
    const phase = readPhase();
    const warns = warnings(members, false);
    const pend = pendingFuture(members);
    const monthly = monthlyHtml(members, phase);
    const mk = reviewMonthKey();
    const monthlyOpen = phase !== 'normal' && members.some((s) => !/^admin/.test(State().monthSubmissionState(s, mk)));
    const showWarn = warns.length && (pend.length || monthlyOpen);
    const oldScroll = root.querySelector('.pg-scroll');
    const keepLeft = oldScroll && opts && opts.keepScroll !== false ? oldScroll.scrollLeft : null;
    root.innerHTML =
      phaseToolHtml(phase) +
      gridHtml(members, warns, pend.length, monthlyOpen) +
      (showWarn ? warningsStripHtml(warns) : '') +
      requestsHtml(members, warns) +
      monthly +
      `<p class="pa-sr-live" aria-live="polite" id="paLive">${esc(ui.live)}</p>`;
    ui.live = '';
    const sc = root.querySelector('.pg-scroll');
    const todayHead = root.querySelector('.pg-dh.is-today');
    // Keep the grid's horizontal position across re-renders; on first paint / month change bring today into view.
    if (sc && keepLeft != null && !(opts && opts.monthChanged)) sc.scrollLeft = keepLeft;
    else if (sc && todayHead) sc.scrollLeft = Math.max(0, todayHead.offsetLeft - sc.clientWidth + todayHead.offsetWidth * 4);
    initGridFocus(root);
    if (opts && opts.focus) { const el = root.querySelector(opts.focus); if (el) el.focus(); }
  }

  /* Roving tabindex across the grid: one cell in the tab order, arrows move. */
  let gridFocus = null; // first visit: start on today's column (first row)
  function initGridFocus(root) {
    const cells = root.querySelectorAll('.pg-cell');
    if (!cells.length) return;
    let target = gridFocus && root.querySelector(`.pg-cell[data-r="${gridFocus.r}"][data-c="${gridFocus.c}"]`);
    if (!target) {
      target = root.querySelector('.pg-cell.is-today') || cells[0];
      gridFocus = { r: +target.dataset.r, c: +target.dataset.c };
    }
    target.tabIndex = 0;
  }
  function moveGridFocus(root, dr, dc, abs) {
    const cur = root.querySelector('.pg-cell[tabindex="0"]');
    let r = gridFocus.r, c = gridFocus.c;
    if (abs) { c = abs === 'home' ? 0 : root.querySelectorAll(`.pg-cell[data-r="${r}"]`).length - 1; } else { r += dr; c += dc; }
    const next = root.querySelector(`.pg-cell[data-r="${r}"][data-c="${c}"]`);
    if (!next) return;
    if (cur) cur.tabIndex = -1;
    next.tabIndex = 0; next.focus();
    gridFocus = { r, c };
  }

  function activateCell(cell, root, rerender) {
    const staff = team().find((s) => s.id === cell.dataset.staffId);
    const key = cell.dataset.key;
    if (!staff) return;
    const st = status(staff, key);
    if (st === 'leave-pending') {
      const req = State().leaveRequestFor(staff, key);
      if (req && (req.to || req.from) >= today()) {
        ui.selected = req.id;
        rerender();
        const li = root.querySelector(`.pa-req[data-req-id="${req.id}"]`);
        if (li) { li.scrollIntoView({ behavior: SMOOTH(), block: 'center' }); const b = li.querySelector('[data-approve]'); if (b) b.focus({ preventScroll: true }); }
        return;
      }
    }
    if (st === 'missing' || st === 'explained-pending' || State().dayDecisionFor(staff, key)) {
      const li = root.querySelector(`[data-corr-key="${staff.id}|${key}"]`);
      if (li) {
        li.scrollIntoView({ behavior: SMOOTH(), block: 'center' });
        li.classList.add('is-flash');
        setTimeout(() => li.classList.remove('is-flash'), 1600);
        const cb = li.querySelector('input'); if (cb && !cb.disabled) cb.focus({ preventScroll: true });
      }
    }
  }

  function selectRequest(id, root, rerender) {
    const members = team();
    const hit = pendingFuture(members).find((x) => x.req.id === id);
    ui.selected = ui.selected === id ? null : id;
    if (hit && ui.selected) {
      const fromM = parseKey(hit.req.from);
      teamUi.viewYM = { y: fromM.getFullYear(), m: fromM.getMonth() };
      if (teamUi.project !== 'all' && teamUi.project !== hit.staff.projectCode) teamUi.project = 'all';
      const ordered = [].concat.apply([], groupOrder(members).map((g) => g.staff));
      if (ordered.findIndex((s) => s.id === hit.staff.id) >= CONST.ROW_LIMIT) teamUi.showAll = true;
    }
    rerender({ focus: `[data-select-req="${id}"]`, monthChanged: true });
    const row = root.querySelector(`[data-staff-row="${hit && hit.staff.id}"]`);
    if (row && ui.selected) {
      const r = row.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight) row.scrollIntoView({ behavior: SMOOTH(), block: 'center' });
    }
  }

  function bootTeam(root) {
    const params = new URLSearchParams(location.search);
    const ym = params.get('ym');
    if (ym && /^\d{4}-\d{2}$/.test(ym)) teamUi.viewYM = { y: +ym.slice(0, 4), m: +ym.slice(5, 7) - 1 };
    else { const t = parseKey(today()); teamUi.viewYM = { y: t.getFullYear(), m: t.getMonth() }; }
    const rerender = (o) => renderTeam(root, Object.assign({ keepScroll: true }, o || {}));
    rerender();
    try {
      const y = sessionStorage.getItem(SCROLL_KEY);
      if (y) { window.scrollTo(0, +y); sessionStorage.removeItem(SCROLL_KEY); }
      else if (location.hash) { const el = root.querySelector(location.hash); if (el) el.scrollIntoView({ block: 'start' }); }
    } catch (e) { /* ignore */ }

    root.addEventListener('click', (e) => {
      if (handleRequestClick(e, rerender)) return;
      const link = e.target.closest('a.pa-name-link');
      if (link) { try { sessionStorage.setItem(SCROLL_KEY, String(window.scrollY)); } catch (err) { /* ignore */ } return; }
      const cell = e.target.closest('.pg-cell');
      if (cell) {
        const prev = root.querySelector('.pg-cell[tabindex="0"]'); if (prev) prev.tabIndex = -1;
        cell.tabIndex = 0; gridFocus = { r: +cell.dataset.r, c: +cell.dataset.c };
        activateCell(cell, root, rerender);
        return;
      }
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.monthStep) {
        const i = teamUi.viewYM.y * 12 + teamUi.viewYM.m + Number(b.dataset.monthStep);
        teamUi.viewYM = { y: Math.floor(i / 12), m: i % 12 };
        rerender({ focus: `[data-month-step="${b.dataset.monthStep}"]`, monthChanged: true });
      } else if (b.hasAttribute('data-show-all')) {
        teamUi.showAll = !teamUi.showAll; rerender({ focus: '[data-show-all]' });
      } else if (b.dataset.selectReq) {
        selectRequest(b.dataset.selectReq, root, rerender);
      } else if (b.dataset.phase) {
        writePhase(b.dataset.phase); teamUi.corrSel.clear(); teamUi.lastBulk = null; teamUi.corrLive = '';
        rerender({ focus: `[data-phase="${b.dataset.phase}"]` });
      } else if (b.hasAttribute('data-simulate-thu')) {
        simulateThursday(team()); ui.live = teamUi.corrLive; rerender({ focus: '#paMonH' });
      } else if (b.dataset.bulk) {
        applyBulk(b.dataset.bulk, team()); ui.live = teamUi.corrLive; rerender({ focus: '[data-bulk-undo]' });
      } else if (b.hasAttribute('data-bulk-undo')) {
        (teamUi.lastBulk || []).forEach((u) => State().classifyAttendanceDay(u.staffId, u.key, u.as, { leaveType: u.leaveType }));
        teamUi.lastBulk = null; teamUi.corrLive = 'Undone.'; ui.live = 'Undone.';
        rerender({ focus: '[data-corr-all]' });
      } else if (b.dataset.submitOne) {
        const s = team().find((x) => x.id === b.dataset.submitOne);
        State().submitMonthToAdmin(s.id, reviewMonthKey());
        teamUi.lastBulk = null;
        teamUi.corrLive = firstName(s.name) + "'s " + MONTH_NAMES[parseKey(today()).getMonth()] + ' sent to admin.';
        ui.live = teamUi.corrLive; rerender({ focus: '#paMonH' });
      } else if (b.hasAttribute('data-submit-all')) {
        const mk = reviewMonthKey();
        team().forEach((s) => { if (!/^admin/.test(State().monthSubmissionState(s, mk))) State().submitMonthToAdmin(s.id, mk); });
        teamUi.lastBulk = null; teamUi.corrLive = '';
        ui.live = MONTH_NAMES[parseKey(today()).getMonth()] + ' sent to admin.'; rerender({ focus: '#paMonH' });
      }
    });
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.matches('[data-project-filter]')) { teamUi.project = el.value; teamUi.showAll = false; rerender({ focus: '[data-project-filter]' }); }
      else if (el.dataset.corr) { if (el.checked) teamUi.corrSel.add(el.dataset.corr); else teamUi.corrSel.delete(el.dataset.corr); teamUi.lastBulk = null; teamUi.corrLive = ''; rerender({ focus: `[data-corr="${el.dataset.corr}"]` }); }
      else if (el.hasAttribute('data-corr-all')) {
        const mk = reviewMonthKey();
        team().forEach((s) => {
          if (/^admin/.test(State().monthSubmissionState(s, mk))) return;
          correctionsFor(s).forEach((c) => { const v = s.id + '|' + c.key; if (el.checked) teamUi.corrSel.add(v); else teamUi.corrSel.delete(v); });
        });
        rerender({ focus: '[data-corr-all]' });
      }
    });
    root.addEventListener('input', (e) => {
      handleRequestInput(e);
      if (e.target.hasAttribute('data-corr-remark')) teamUi.corrRemark = e.target.value;
    });
    root.addEventListener('keydown', (e) => {
      const cell = e.target.closest && e.target.closest('.pg-cell');
      if (!cell) return;
      const k = e.key;
      if (k === 'ArrowRight') { e.preventDefault(); moveGridFocus(root, 0, 1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); moveGridFocus(root, 0, -1); }
      else if (k === 'ArrowDown') { e.preventDefault(); moveGridFocus(root, 1, 0); }
      else if (k === 'ArrowUp') { e.preventDefault(); moveGridFocus(root, -1, 0); }
      else if (k === 'Home') { e.preventDefault(); moveGridFocus(root, 0, 0, 'home'); }
      else if (k === 'End') { e.preventDefault(); moveGridFocus(root, 0, 0, 'end'); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); activateCell(cell, root, rerender); }
    });
    if (MyIITB.StoreObserver) MyIITB.StoreObserver.subscribe(() => rerender());
  }

  /* =====================================================================================
   * STAFF DETAILS PAGE
   * ===================================================================================== */
  const staffUi = { period: 'month', type: 'all', year: '2026' };

  function summaryFor(staff, period) {
    const t = today();
    const start = period === 'month' ? t.slice(0, 8) + '01' : period === 'year' ? t.slice(0, 4) + '-01-01' : (termStart(staff) || '2026-01-01');
    const from = period === 'joining' || !termStart(staff) || termStart(staff) < start ? start : termStart(staff);
    const c = { working: 0, present: 0, wfh: 0, field: 0, cl: 0, el: 0, lop: 0, unexplained: 0, pending: 0 };
    for (let d = parseKey(from); fmtKey(d) < t; d.setDate(d.getDate() + 1)) {
      const k = fmtKey(d);
      if (!State().isWorkingDay(k)) continue;
      c.working++;
      const st = status(staff, k);
      const req = State().leaveRequestFor(staff, k);
      const row = rowFor(staff, k);
      if (st === 'lop') c.lop++;
      else if (st === 'leave') { if (req && req.type === 'Earned Leave') c.el++; else c.cl++; }
      else if (st === 'request-ok') { if (req && req.type === 'WFH') c.wfh++; else c.field++; }
      else if (st === 'explained') { if (row.absentReason === 'Work From Home') c.wfh++; else if (/Field|Official/.test(row.absentReason)) c.field++; else c.present++; }
      else if (st === 'complete' || st === 'short') c.present++;
      else if (st === 'missing') c.unexplained++;
      else if (st === 'explained-pending' || st === 'leave-pending') c.pending++;
    }
    return c;
  }

  function historyItems(staff) {
    const items = [];
    const reqs = staff.leaveRequests || [];
    reqs.forEach((r) => {
      if (r.source === 'pi-classification') return; // shown via the decision log below
      const short = r.type === 'Casual Leave' ? 'CL' : r.type === 'Earned Leave' ? 'EL' : r.type;
      let statusText = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Withdrawn' }[r.status] || r.status;
      let detail = '';
      if (r.status === 'approved') detail = r.autoApproved ? 'auto (no PI action in 3 days)' : r.type === 'Casual Leave' && /Auto/.test(r.decidedBy || '') ? 'auto (CL)' : 'by ' + (r.decidedBy || 'PI');
      if (r.status === 'rejected') detail = 'by ' + (r.decidedBy || 'PI') + (r.remarks ? ' · “' + r.remarks + '”' : '');
      if (r.status === 'approved' && r.remarks) detail += ' · “' + r.remarks + '”';
      if (r.status === 'withdrawn') detail = r.withdrawReason ? '“' + r.withdrawReason + '”' : '';
      if (r.status === 'pending') detail = autoLabel(r);
      if (r.resubmittedFrom) {
        const orig = reqs.find((x) => x.id === r.resubmittedFrom);
        detail += (detail ? ' · ' : '') + 'resubmitted after rejection' + (orig ? ' of ' + fmtRange(orig.from, orig.to) : '');
      }
      items.push({ sort: r.from, year: r.from.slice(0, 4), type: short, kind: r.type, dates: fmtRange(r.from, r.to), status: statusText, cls: r.status, detail, reason: r.reason });
    });
    (staff.dayDecisions || []).forEach((d) => {
      const what = d.as === 'working' ? 'Counted as working' : d.as === 'leave' ? 'Counted as ' + (d.leaveType === 'Earned Leave' ? 'EL' : 'CL') : d.as === 'lop' ? 'LOP (admin calculates)' : 'Decision cleared';
      items.push({ sort: d.date, year: d.date.slice(0, 4), type: 'Review', kind: 'Monthly review', dates: fmtDay(d.date), status: what, cls: d.as === 'lop' ? 'lop' : 'review',
        detail: (d.auto ? 'auto, flagged to admin' : 'by ' + d.decidedBy + ' on ' + fmtDay(d.decidedAt)) + (d.remark ? ' · “' + d.remark + '”' : '') });
    });
    return items.sort((a, b) => b.sort.localeCompare(a.sort));
  }

  function renderStaff(root, staff, opts) {
    const S = State();
    const warns = warningsFor(staff, warnings(team(), false));
    const pending = (staff.leaveRequests || []).filter((r) => r.status === 'pending' || ui.resolved[r.id]);
    const sum = summaryFor(staff, staffUi.period);
    const b = S.leaveBalance(staff);
    const all = historyItems(staff);
    const types = Array.from(new Set(all.map((h) => h.kind)));
    const years = Array.from(new Set(all.map((h) => h.year))).sort().reverse();
    const shown = all.filter((h) => (staffUi.type === 'all' || h.kind === staffUi.type) && (staffUi.year === 'all' || h.year === staffUi.year));
    const end = termEnd(staff);
    const periodBtn = (v, l) => `<button type="button" class="hub-filter${staffUi.period === v ? ' active' : ''}" data-period="${v}" aria-pressed="${staffUi.period === v}">${l}</button>`;
    const line = (label, value, extra) => `<div class="pa-sum-row"><dt>${label}</dt><dd><strong>${value}</strong>${extra ? ' <span class="pa-meta">' + extra + '</span>' : ''}</dd></div>`;

    root.innerHTML = `
      <section class="wizard-body-card pa-section pa-staff-head" aria-labelledby="paStaffH">
        <h1 class="pa-staff-name" id="paStaffH">${esc(staff.name)}</h1>
        <p class="pa-staff-meta">${esc(staff.designation)} · ${esc(staff.projectTitle)} <span class="pa-tag">${esc(staff.projectCode)}</span> · Employee code ${esc(staff.empCode)}</p>
        <p class="pa-staff-meta">${end ? 'Term ends ' + esc(fmtDate(end)) : ''}${staff.department ? ' · ' + esc(staff.department) : ''}</p>
        ${warns.length ? `<ul class="pa-staff-warns">${warns.map((w) => `<li><span class="pa-warn-mark" aria-hidden="true">!</span>${esc(w.text)}</li>`).join('')}</ul>` : ''}
      </section>

      <section class="wizard-body-card pa-section" aria-labelledby="paActiveH">
        <h2 class="section-heading" id="paActiveH" style="margin-bottom:var(--space-1);"><svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>Active requests
          <span class="pa-count">${pending.filter((r) => r.status === 'pending').length || 'None'}</span></h2>
        ${pending.length ? `<ul class="pa-req-list">${pending.map((r) => requestRowHtml(staff, r, { showName: false })).join('')}</ul>` : `<p class="pa-meta">Nothing waiting on you from ${esc(firstName(staff.name))}.</p>`}
      </section>

      <div class="pa-two">
        <section class="wizard-body-card pa-section" aria-labelledby="paSumH">
          <div class="toolbar"><h2 class="section-heading" id="paSumH" style="margin:0;">Summary</h2>
            <div class="hub-filters">${periodBtn('month', 'This month')}${periodBtn('year', 'This year')}${periodBtn('joining', 'Since joining')}</div></div>
          <dl class="pa-sum">
            ${line('Working days', sum.working, 'up to yesterday')}
            ${line('Present', sum.present, 'WFH ' + sum.wfh + ' · Workshop / field ' + sum.field)}
            ${line('Leave', sum.cl + sum.el, '(CL ' + sum.cl + ' · EL ' + sum.el + ')')}
            ${line('LOP', sum.lop, 'admin calculates the salary impact')}
            ${line('Pending', sum.pending, 'waiting for a decision')}
            ${line('Unexplained', sum.unexplained, sum.unexplained ? 'no punch, nothing explained' : '')}
          </dl>
        </section>
        <section class="wizard-body-card pa-section" aria-labelledby="paBalH">
          <h2 class="section-heading" id="paBalH">Balances (2026)</h2>
          <table class="pa-bal-table">
            <thead><tr><th scope="col">Type</th><th scope="col">Used</th><th scope="col">Pending</th><th scope="col">Left</th><th scope="col">Of</th></tr></thead>
            <tbody>
              <tr><th scope="row">Casual Leave</th><td>${b.casualUsed - b.casualPending}</td><td>${b.casualPending}</td><td><strong>${b.casualRemaining}</strong></td><td>${b.casualTotal}</td></tr>
              <tr><th scope="row">Earned Leave</th><td>${b.earnedUsed - b.earnedPending}</td><td>${b.earnedPending}</td><td><strong>${b.earnedRemaining}</strong></td><td>${b.earnedTotal}</td></tr>
            </tbody>
          </table>
          <p class="pa-meta">Leave comes off the balance when it's applied for, and goes back if it's rejected or withdrawn.</p>
        </section>
      </div>

      <section class="wizard-body-card pa-section" aria-labelledby="paHistH">
        <div class="toolbar"><h2 class="section-heading" id="paHistH" style="margin:0;">History <span class="pa-count">newest first</span></h2>
          <div class="pa-hist-filters">
            <label><span class="sr-only">Type</span><select class="field-input" data-hist-type><option value="all">All types</option>${types.map((t) => `<option${staffUi.type === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
            <label><span class="sr-only">Year</span><select class="field-input" data-hist-year><option value="all">All years</option>${years.map((y) => `<option${staffUi.year === y ? ' selected' : ''}>${esc(y)}</option>`).join('')}</select></label>
          </div></div>
        ${shown.length ? `<table class="pa-hist">
          <thead><tr><th scope="col">Type</th><th scope="col">Dates</th><th scope="col">Status</th><th scope="col">Details</th></tr></thead>
          <tbody>${shown.map((h) => `<tr class="h-${h.cls}"><td><span class="pa-tag">${esc(h.type)}</span></td><td>${esc(h.dates)}</td><td><span class="pa-hist-status ${h.cls}">${esc(h.status)}</span></td>
            <td>${h.reason ? '<span class="pa-reason">“' + esc(h.reason) + '”</span> ' : ''}<span class="pa-meta">${esc(h.detail)}</span></td></tr>`).join('')}</tbody>
        </table>` : '<p class="pa-meta">Nothing matches these filters.</p>'}
      </section>
      <p class="pa-sr-live" aria-live="polite">${esc(ui.live)}</p>`;
    ui.live = '';
    if (opts && opts.focus) { const el = root.querySelector(opts.focus); if (el) el.focus(); }
  }

  function bootStaff(root) {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const ym = params.get('ym') || today().slice(0, 7);
    teamUi.viewYM = { y: +ym.slice(0, 4), m: +ym.slice(5, 7) - 1 };
    const back = document.getElementById('paBackLink');
    if (back) back.href = MyIITB.ROOT + 'drona/attendance/pi/?ym=' + ym;
    const get = () => team().find((s) => s.id === id) || team()[0];
    const first = get();
    if (!first) { root.innerHTML = '<p class="list-sub">No staff record found.</p>'; return; }
    document.title = first.name + ' — Team Attendance — MyIITB V3';
    const rerender = (o) => renderStaff(root, get(), o);
    // Reject from a landing card (2026-11-18): open that request's reason box straight away.
    const rejectId = params.get('reject');
    if (rejectId) ui.rejectOpen = rejectId;
    rerender(rejectId ? { focus: `#rej-${rejectId}` } : undefined);
    if (rejectId) { const box = document.getElementById('rej-' + rejectId); if (box) box.scrollIntoView({ block: 'center' }); }
    root.addEventListener('click', (e) => {
      if (handleRequestClick(e, rerender)) return;
      const b = e.target.closest('button');
      if (b && b.dataset.period) { staffUi.period = b.dataset.period; rerender({ focus: `[data-period="${b.dataset.period}"]` }); }
    });
    root.addEventListener('input', handleRequestInput);
    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-hist-type]')) { staffUi.type = e.target.value; rerender({ focus: '[data-hist-type]' }); }
      if (e.target.matches('[data-hist-year]')) { staffUi.year = e.target.value; rerender({ focus: '[data-hist-year]' }); }
    });
    if (MyIITB.StoreObserver) MyIITB.StoreObserver.subscribe(() => rerender());
  }

  /* ---------- Boot ---------- */
  async function boot() {
    const S = State();
    const state = await MyIITB.MockData.boot();
    const session = S.getSession() || {};
    if (session.role !== 'pi') S.enterRole('pi', state);
    if (MyIITB.Chrome && MyIITB.Chrome.applyHeader) MyIITB.Chrome.applyHeader();
    const sess = S.getSession() || {};
    const avatar = document.getElementById('paAvatar');
    if (avatar) avatar.textContent = (sess.name || 'P').charAt(0);
    const backBtn = document.getElementById('paBackBtn');
    if (backBtn) backBtn.addEventListener('click', () => {
      const link = document.getElementById('paBackLink');
      location.href = link ? link.href : (sess.home || MyIITB.ROOT + 'home/pi/');
    });
    S.autoApproveDueLeave();
    const root = document.getElementById('paRoot');
    if (!team().length) { root.innerHTML = '<p class="list-sub">No project staff report to you.</p>'; return; }
    if (document.body.dataset.piAttPage === 'staff') bootStaff(root); else bootTeam(root);
  }

  MyIITB.PiAttendance = { boot, CONST };
  boot().catch((err) => {
    const root = document.getElementById('paRoot');
    if (root) root.innerHTML = `<p style="padding:var(--space-5);">Failed to load. Serve Prototype V3 over HTTP. ${err.message}</p>`;
    console.error(err);
  });
})(window);
