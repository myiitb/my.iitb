/**
 * Prototype V3 — Staff Attendance & Leave (Cluster A, staff self-service)
 * Punch in/out, calendar, apply leave, and the monthly submission flow
 * (review prior month's punches/absences -> submit for PI approval),
 * ported from Prototype V2's "Prj Staff - My Attendance.html".
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  let monthViewMode = 'calendar'; // 'calendar' | 'table' — persists across re-renders
  let viewYM = null;              // { y, m } month being viewed — defaults to "today"'s month
  let activeFilter = null;        // count-chip filter: 'present' | 'leave' | 'pending' | 'missing' | 'holiday'
  // Demo span: Aug → Nov 2026 (month index 7..10).
  const MIN_YM = { y: 2026, m: 7 };
  const MAX_YM = { y: 2026, m: 10 };
  const LEAVE_TYPES = ['Casual Leave', 'Earned Leave'];

  function ymIndex(ym) { return ym.y * 12 + ym.m; }

  function parseDateKey(key) {
    const bits = String(key).split('-').map(Number);
    return new Date(bits[0], bits[1] - 1, bits[2]);
  }

  function fmtKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** The live (pending/approved) request that actually counts this day — working days only,
   * except Earned Leave's sandwiched weekends/holidays (State.requestDayKeys). Rejected or
   * withdrawn requests don't paint the day; it keeps its real attendance status. */
  function requestFor(staff, key) {
    const State = MyIITB.State;
    return (staff.leaveRequests || []).find((r) =>
      (r.status === 'pending' || r.status === 'approved') &&
      key >= r.from && key <= (r.to || r.from) &&
      State.requestDayKeys(r).indexOf(key) !== -1) || null;
  }

  /** Four colours: green = accounted for, blue = leave, red = no info, yellow = applied/pending.
   * An approved non-leave request (WFH / Workshop / Other) is "accounted for" → green. */
  function dateRangeStatus(staff, dateKey) {
    const r = requestFor(staff, dateKey);
    if (!r) return null;
    if (r.status === 'pending') return 'leave-pending';
    return LEAVE_TYPES.indexOf(r.type) !== -1 ? 'leave' : 'request-ok';
  }

  function holidayName(key) {
    return MyIITB.State.holidayName(key);
  }

  /** Which count chip a day status belongs to (null = not counted). */
  function categoryOf(status) {
    switch (status) {
      case 'complete': case 'short': case 'explained': case 'request-ok': return 'present';
      case 'leave': case 'lop': return 'leave';
      case 'leave-pending': case 'explained-pending': return 'pending';
      case 'missing': return 'missing';
      case 'holiday': return 'holiday';
      default: return null;
    }
  }

  const CATEGORY_LABELS = { present: 'Present', leave: 'Leave', pending: 'Pending', missing: 'No punch', holiday: 'Holiday' };

  function isShortDay(hoursStr) {
    const m = /(\d+)h\s*(\d+)?/.exec(hoursStr || '');
    if (!m) return false;
    const mins = parseInt(m[1], 10) * 60 + parseInt(m[2] || '0', 10);
    return mins < 8 * 60; // under 8 hours counts as a shortfall
  }

  /** 'no-record' now means one thing only: today, still in progress, nothing conclusive yet
   * (no row, or punched in but the day isn't over). Every other day gets a real color:
   * 'complete' (both punches, 8h+) and 'short' (1 punch, or 2 punches under 8h) both mean
   * "punched in" — green; 'weekend'/'upcoming' are their own neutral tones; a past day with
   * genuinely nothing on file is 'missing' — same as an explicit empty row, since from the
   * staff's side both mean "you haven't applied anything for this day." */
  function dayStatus(staff, dateObj, todayObj) {
    // Shared with the PI page — one rule set in State.attendanceDayStatus (adds 'lop').
    return MyIITB.State.attendanceDayStatus(staff, fmtKey(dateObj), fmtKey(todayObj));
  }

  function daySubtext(status, staff, key, row) {
    switch (status) {
      case 'complete': return '';
      case 'short': return (row.punchIn && row.punchOut) ? (row.hours || '') : '1 punch';
      case 'missing': return 'No punch';
      case 'lop': return 'LOP';
      case 'weekend': return '';
      case 'holiday': return holidayName(key) || '';
      case 'leave':
      case 'request-ok':
      case 'leave-pending': {
        // No "· Approved"/"· Applied" suffix — the background colour already says that.
        const req = requestFor(staff, key);
        return req ? req.type : '';
      }
      case 'explained':
      case 'explained-pending':
        return (row && row.absentReason) || '';
      default: return '';
    }
  }

  const ABSENT_REASONS = [
    'Work From Home',
    'On-site / Field Work',
    'Official Duty / Travel',
    'Forgot to Punch In / Out',
    'Biometric Malfunction'
  ];

  function reasonFormHtml(key, currentReason, currentRemark, UI) {
    const options = ['<option value="">Select a reason</option>']
      .concat(ABSENT_REASONS.map((r) => `<option value="${UI.escapeHtml(r)}"${r === currentReason ? ' selected' : ''}>${UI.escapeHtml(r)}</option>`));
    return `
      <div class="form-field" style="margin:0 0 var(--space-1);">
        <label style="font-size: var(--text-body2);">Reason</label>
        <select class="field-select" data-cal-reason="${key}">${options.join('')}</select>
      </div>
      <div class="form-field" style="margin:0 0 var(--space-2);">
        <label style="font-size: var(--text-body2);">Remark (optional)</label>
        <input class="field-input" type="text" data-cal-remark="${key}" value="${UI.escapeHtml(currentRemark)}" placeholder="Add detail">
      </div>
      <button class="btn-tag" type="button" data-cal-save="${key}">Save</button>`;
  }

  // Big date numeral anchored on one side of the tooltip; everything status-specific sits
  // beside it (punch details + hours, or a reason, or a leave note).
  function dateBlockHtml(key) {
    const d = parseDateKey(key);
    return `<div class="cal-tooltip-date"><span class="ctd-num">${d.getDate()}</span><span class="ctd-dow">${WEEKDAY_LABELS[d.getDay()]}</span></div>`;
  }

  /** 3x3 layout, spelled out as a 9-cell block:
   *    1 2 3        1,4 = date (spans both rows, left column)
   *    4 5 6        2,3 = punch in (top-right, spans both right columns)
   *    7 8 9        5,6 = punch out (bottom-right, spans both right columns)
   *                 7,8,9 = total hours (full width, left-aligned, under everything) */
  function punchTooltipHtml(key, row, UI) {
    const d = parseDateKey(key);
    return `<div class="cal-tooltip-grid">
      <div class="ctg-date"><span class="ctd-num">${d.getDate()}</span><span class="ctd-dow">${WEEKDAY_LABELS[d.getDay()]}</span></div>
      <div class="ctg-in">${row.punchIn ? timeLocCellHtml(row.punchIn + ' ' + (row.locationIn || ''), UI) : '<p class="cell-primary">Not recorded</p>'}</div>
      <div class="ctg-out">${row.punchOut ? timeLocCellHtml(row.punchOut + ' ' + (row.locationOut || ''), UI) : '<p class="cell-primary">Not recorded</p>'}</div>
      <div class="ctg-details"><span class="cell-meta">Total hours</span> <strong>${UI.escapeHtml(row.hours || '—')}</strong></div>
    </div>`;
  }

  function calTooltipHtml(staff, key, status, UI) {
    if (status === 'complete' || status === 'short') {
      const row = (staff.attendance || []).find((a) => a.date === key);
      return punchTooltipHtml(key, row, UI);
    }
    let content;
    if (status === 'leave' || status === 'leave-pending' || status === 'request-ok') {
      // No "Leave requested (pending)"/"On leave" heading — the background wash (yellow/green)
      // already says that; this is just the type + reason, same as a real punch row's content.
      const req = requestFor(staff, key);
      content = req ? `<p class="cell-primary">${UI.escapeHtml(req.type)}</p>${req.reason ? `<p class="cell-meta" style="margin:2px 0 0;">${UI.escapeHtml(req.reason)}</p>` : ''}` : '';
    } else {
      const row = (staff.attendance || []).find((a) => a.date === key);
      if (status === 'no-record') {
        content = '<p class="cell-meta">Today isn\'t over yet.</p>';
      } else {
        const currentReason = row ? row.absentReason || '' : '';
        const currentRemark = row ? row.remarks || '' : '';
        if (status === 'explained' || status === 'explained-pending') {
          // Already on record (accepted or just applied) — read-only, like a punch row: reason
          // as the primary line, remark as metadata underneath, not a live edit form.
          content = `<p class="cell-primary">${UI.escapeHtml(currentReason)}</p>${currentRemark ? `<p class="cell-meta" style="margin:2px 0 0;">${UI.escapeHtml(currentRemark)}</p>` : ''}`;
        } else {
          // 'missing' — genuinely unexplained, needs action
          content = reasonFormHtml(key, currentReason, currentRemark, UI);
        }
      }
    }
    return `<div class="cal-tooltip-body">${dateBlockHtml(key)}<div class="cal-tooltip-content">${content}</div></div>`;
  }

  function renderCalendar(container, staff, year, monthIdx, todayKey, onSaveReason) {
    const UI = MyIITB.UI;
    const todayObj = parseDateKey(todayKey);
    const first = new Date(year, monthIdx, 1);
    const numDays = new Date(year, monthIdx + 1, 0).getDate();
    let html = WEEKDAY_LABELS.map((l) => `<div class="cal-weekday">${l}</div>`).join('');
    const leadingCount = first.getDay();
    const prevMonthDays = new Date(year, monthIdx, 0).getDate();
    for (let i = 0; i < leadingCount; i++) {
      html += `<div class="cal-day other-month"><span class="dn other-month">${prevMonthDays - leadingCount + 1 + i}</span></div>`;
    }
    for (let d = 1; d <= numDays; d++) {
      const dateObj = new Date(year, monthIdx, d);
      const key = fmtKey(dateObj);
      const status = dayStatus(staff, dateObj, todayObj);
      const row = (staff.attendance || []).find((a) => a.date === key);
      const isToday = key === todayKey;
      const hasTip = status !== 'weekend' && status !== 'upcoming' && status !== 'holiday';
      const subtext = daySubtext(status, staff, key, row);
      // 'missing' carries the live reason-select form — needs real width so the dropdown text
      // doesn't get cut off, unlike every other tooltip which stays cell-proportional.
      const tipClass = status === 'missing' ? 'cal-tooltip cal-tooltip-wide' : 'cal-tooltip';
      const cat = categoryOf(status);
      const faded = activeFilter && cat !== activeFilter;
      // Weekends/holidays can't start or end a selection (they're only counted inside an EL
      // range, by the sandwich rule); submitted months are read-only.
      const selectable = status !== 'weekend' && status !== 'holiday' && !MyIITB.State.isAttendanceLocked(staff, key);
      html += `<div class="cal-day ${status}${isToday ? ' today' : ''}${hasTip ? ' has-tip' : ''}${faded ? ' faded' : ''}${selectable ? ' selectable' : ''}${selClass(key)}" data-key="${key}" title="${key} — ${status.replace('-', ' ')}">
        <span class="dn">${d}</span>
        <span class="dsub ${status}">${UI.escapeHtml(subtext)}</span>
        ${hasTip ? `<div class="${tipClass}">${calTooltipHtml(staff, key, status, UI)}</div>` : ''}
      </div>`;
    }
    const trailingCount = (7 - ((leadingCount + numDays) % 7)) % 7;
    for (let i = 1; i <= trailingCount; i++) {
      html += `<div class="cal-day other-month"><span class="dn other-month">${i}</span></div>`;
    }
    container.innerHTML = html;

    container.querySelectorAll('[data-cal-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-cal-save');
        const select = container.querySelector(`[data-cal-reason="${key}"]`);
        const input = container.querySelector(`[data-cal-remark="${key}"]`);
        if (!select.value) {
          select.style.borderColor = 'var(--danger, #c0392b)';
          return;
        }
        if (onSaveReason) onSaveReason(key, select.value, input.value);
      });
    });
  }

  /** Same table shape as the biometric-log reference — Date | Sign-in | Sign-out | Details | Action.
   * Weekends are skipped silently (no row); a working day with no punch shows as an
   * attention row asking for a reason, same as the reference. */
  function timeLocCellHtml(value, UI) {
    const m = /^(\d{1,2}:\d{2}\s?[AP]M)\s*(.*)$/i.exec(value || '');
    if (!m) return '—';
    const loc = m[2].trim();
    return `<p class="cell-primary">${UI.escapeHtml(m[1])}</p>${loc ? `<p class="cell-meta">${UI.escapeHtml(loc)}</p>` : ''}`;
  }

  function statusLabel(status, staff, key, row) {
    switch (status) {
      case 'complete': case 'short': return 'Present';
      case 'explained': case 'explained-pending': return (row && row.absentReason) || 'Explained';
      case 'leave': case 'request-ok': case 'leave-pending': {
        const req = requestFor(staff, key);
        return req ? req.type : '';
      }
      case 'missing': return 'No punch';
      case 'lop': return 'Loss of pay (LOP)';
      case 'holiday': return holidayName(key) || 'Holiday';
      case 'weekend': return 'Weekend';
      case 'upcoming': return 'Upcoming';
      case 'no-record': return 'Today';
      default: return '';
    }
  }

  /** Date | Status (+ punch times/terminal as metadata) | Notes | Action. Weekends are skipped
   * unless a request counts them (Earned Leave sandwich) — holidays always show. A past working
   * day with nothing on file is red and takes a reason inline, same as the calendar. */
  function monthTableHtml(staff, year, monthIdx, todayObj, UI) {
    const numDays = new Date(year, monthIdx + 1, 0).getDate();
    const rows = [];
    for (let d = 1; d <= numDays; d++) {
      const dateObj = new Date(year, monthIdx, d);
      const dow = dateObj.getDay();
      const key = fmtKey(dateObj);
      const status = dayStatus(staff, dateObj, todayObj);
      if (status === 'weekend') continue;
      const cat = categoryOf(status);
      if (activeFilter && cat !== activeFilter) continue;
      const row = (staff.attendance || []).find((a) => a.date === key);
      const req = requestFor(staff, key);
      const dateLabel = `<p class="cell-primary">${dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</p><p class="cell-meta">${WEEKDAY_LABELS[dow]}</p>`;
      const punchMeta = row && (row.punchIn || row.punchOut)
        ? `${row.punchIn || '—'} → ${row.punchOut || '—'}${row.locationIn || row.locationOut ? ' · ' + (row.locationIn || row.locationOut) : ''}`
        : '';
      const pendingTag = (status === 'leave-pending' || status === 'explained-pending') ? ' <span class="cell-meta">(pending)</span>' : '';
      const statusCell = `<p class="cell-primary"><span class="att-dot ${cat || 'none'}"></span>${UI.escapeHtml(statusLabel(status, staff, key, row))}${pendingTag}</p>${punchMeta ? `<p class="cell-meta">${UI.escapeHtml(punchMeta)}</p>` : ''}`;
      const muted = status === 'upcoming' || status === 'holiday';
      if (status === 'missing') {
        // Inline, editable right in the row — types straight to WFH/leave/anything, no popup.
        rows.push(`<tr class="attention-row"><td>${dateLabel}</td><td>${statusCell}</td>
          <td><input class="field-input" type="text" style="width:100%; min-width:0;" data-explain-input="${key}" placeholder="Reason"></td>
          <td><button class="row-action-btn" type="button" data-explain-save="${key}" aria-label="Save reason"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></button></td>
        </tr>`);
        continue;
      }
      const notes = (req && req.reason) || (row && row.remarks) || '';
      rows.push(`<tr${muted ? ' class="muted-row"' : ''}><td>${dateLabel}</td><td>${statusCell}</td><td>${notes ? `<p class="cell-meta" style="margin:0;">${UI.escapeHtml(notes)}</p>` : ''}</td><td></td></tr>`);
    }
    if (!rows.length) return '<p class="list-sub" style="margin:0;">No days match this filter.</p>';
    return `<div class="table-card"><table class="data-table att-table">
      <thead><tr><th>Date</th><th>Status</th><th>Notes</th><th>Action</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table></div>`;
  }

  /* ---- Apply panel state (module-level so it survives re-renders + store refreshes) ---- */
  const RANGE_MIN = '2026-09-01';
  const RANGE_MAX = '2026-11-30';
  let sel = { from: null, to: null };
  let draft = freshDraft();
  let withdrawOpenId = null;

  function freshDraft() {
    return { applyType: 'leave', leaveType: 'Casual Leave', otherType: '', reason: '', halfDay: false, moreOpen: false, attachmentName: '' };
  }

  function selTo() { return sel.to || sel.from; }

  function selClass(key) {
    if (!sel.from) return '';
    const to = selTo();
    if (key < sel.from || key > to) return '';
    return ' sel' + (key === sel.from ? ' sel-start' : '') + (key === to ? ' sel-end' : '');
  }

  /** Two clicks make a range: first click = one day; a later day extends it; an earlier day
   * moves the start; clicking the lone selected day again clears it. Shift-click extends. */
  function pickDay(key, extend) {
    if (!sel.from) { sel = { from: key, to: key }; return; }
    const single = selTo() === sel.from;
    if (single || extend) {
      if (single && key === sel.from && !extend) { sel = { from: null, to: null }; return; }
      if (key < sel.from) sel = { from: key, to: selTo() };
      else sel = { from: sel.from, to: key };
      return;
    }
    sel = { from: key, to: key };
  }

  function draftType() {
    if (draft.applyType === 'leave') return draft.leaveType;
    if (draft.applyType === 'wfh') return 'WFH';
    if (draft.applyType === 'workshop') return 'Workshop';
    return draft.otherType.trim() || 'Other';
  }

  function fmtShort(key) {
    return parseDateKey(key).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  function daysLabel(n) {
    if (n === 0.5) return '½ day';
    return n === 1 ? '1 day' : n + ' days';
  }

  /** Everything the info block + submit button need: day count, balance after, warnings. */
  function evalDraft(staff, todayKey) {
    if (!sel.from) return null;
    const State = MyIITB.State;
    const type = draftType();
    const isLeave = draft.applyType === 'leave';
    const base = { type, from: sel.from, to: selTo() };
    const keys = State.requestDayKeys(base);
    const halfDay = isLeave && draft.halfDay && keys.length === 1;
    const req = Object.assign({ halfDay }, base);
    const days = State.requestDayCount(req);
    const workingCount = keys.filter(State.isWorkingDay).length;
    const errors = [];
    const notes = [];

    if (!keys.length) errors.push('No working days in this selection.');
    if (keys.some((k) => State.isAttendanceLocked(staff, k))) {
      errors.push('Includes a month you have already submitted — those days are read-only.');
    }
    // Overlap: any live request, or a day already recorded as Work From Home.
    const clash = (staff.leaveRequests || []).find((r) =>
      (r.status === 'pending' || r.status === 'approved') &&
      State.requestDayKeys(r).some((k) => keys.indexOf(k) !== -1));
    if (clash) {
      const day = State.requestDayKeys(clash).find((k) => keys.indexOf(k) !== -1);
      errors.push(`Overlaps your ${clash.type}${clash.status === 'pending' ? ' (pending)' : ''} on ${fmtShort(day)}.`);
    } else {
      const wfhDay = keys.find((k) => {
        const row = (staff.attendance || []).find((a) => a.date === k);
        return row && row.absentReason === 'Work From Home';
      });
      if (wfhDay) errors.push(`Overlaps your Work From Home on ${fmtShort(wfhDay)}.`);
    }

    let balanceKey = null;
    let remaining = null;
    if (isLeave) {
      const bal = State.leaveBalance(staff);
      balanceKey = type === 'Casual Leave' ? 'casual' : 'earned';
      remaining = balanceKey === 'casual' ? bal.casualRemaining : bal.earnedRemaining;
      if (days > remaining) errors.push(`Not enough ${type} — only ${remaining} left.`);
    }
    if (type === 'Earned Leave' && keys.length > workingCount) {
      const extra = keys.length - workingCount;
      notes.push(`Includes ${extra} weekend/holiday ${extra === 1 ? 'day' : 'days'} (sandwich rule).`);
    }
    if (sel.from < todayKey) notes.push('Includes past days — applied retroactively.');
    notes.push(type === 'Casual Leave' ? 'Approved straight away — no PI approval needed.' : 'Goes to your PI for approval.');

    return { type, req, keys, days, errors, notes, balanceKey, remaining, after: remaining != null ? remaining - days : null };
  }

  function submitLabel(ev) {
    if (!ev) return 'Pick dates to apply';
    if (ev.type === 'Casual Leave') return `Apply Casual Leave (${daysLabel(ev.days)})`;
    return `Submit ${ev.type} (${daysLabel(ev.days)})`;
  }

  function balancesHtml(staff, ev) {
    const bal = MyIITB.State.leaveBalance(staff);
    const tile = (key, label, remaining, total, pendingDays) => {
      const active = ev && ev.balanceKey === key;
      const after = active ? `<span class="att-bal-after${ev.after < 0 ? ' neg' : ''}">→ ${ev.after}</span>` : '';
      return `<div class="att-bal${active ? ' is-active' : ''}">
        <div class="att-bal-top"><strong class="att-bal-num">${remaining}</strong><span class="att-bal-of">/ ${total}</span>${after}</div>
        <div class="att-bal-label">${label} left${pendingDays ? ` <span class="att-bal-pending">${pendingDays} pending</span>` : ''}</div>
      </div>`;
    };
    return tile('casual', 'Casual Leave', bal.casualRemaining, bal.casualTotal, bal.casualPending) +
      tile('earned', 'Earned Leave', bal.earnedRemaining, bal.earnedTotal, bal.earnedPending);
  }

  function infoHtml(ev, UI) {
    if (!ev) return '<p class="att-info-line muted">Pick a day on the calendar, or set From / To below.</p>';
    const range = ev.req.from === ev.req.to ? fmtShort(ev.req.from) : `${fmtShort(ev.req.from)} – ${fmtShort(ev.req.to)}`;
    const balance = ev.balanceKey ? ` · ${ev.balanceKey === 'casual' ? 'CL' : 'EL'} ${ev.remaining} → ${ev.after}` : '';
    return `<p class="att-info-head">${UI.escapeHtml(range)} · <strong>${daysLabel(ev.days)}</strong>${UI.escapeHtml(balance)}</p>
      ${ev.errors.map((e) => `<p class="att-info-line err">⚠ ${UI.escapeHtml(e)}</p>`).join('')}
      ${ev.notes.map((n) => `<p class="att-info-line">${UI.escapeHtml(n)}</p>`).join('')}`;
  }

  /** Request history — every request with what happened to it, newest first. Pending ones
   * can be withdrawn (= deleted) with a reason, inline. */
  function leaveListHtml(staff, UI) {
    const list = (staff.leaveRequests || []).slice().reverse();
    if (!list.length) return '<p class="list-sub" style="margin:0;">No requests yet.</p>';
    const fmt = (k) => parseDateKey(k).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const fmtDm = (k) => (k ? parseDateKey(k).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '');
    return list.map((r) => {
      const dateStr = r.from === r.to ? fmt(r.from) : (fmt(r.from) + ' – ' + fmt(r.to));
      const n = MyIITB.State.requestDayCount(r);
      const map = {
        approved: ['active', 'Approved'], rejected: ['rejected', 'Rejected'],
        withdrawn: ['draft', 'Withdrawn'], pending: ['pending', 'Pending']
      };
      const b = map[r.status] || map.pending;
      const steps = [`Applied ${fmtDm(r.requestedAt)}`];
      if (r.status === 'approved') steps.push(r.decidedBy && /^Auto/.test(r.decidedBy) ? r.decidedBy : `Approved ${fmtDm(r.decidedAt)}${r.decidedBy ? ' by ' + r.decidedBy : ''}`);
      if (r.status === 'rejected') steps.push(`Rejected ${fmtDm(r.decidedAt)}${r.decidedBy ? ' by ' + r.decidedBy : ''}`);
      if (r.status === 'withdrawn') steps.push(`Withdrawn ${fmtDm(r.withdrawnAt)}`);
      const open = withdrawOpenId === r.id;
      return `<div class="leave-req-row${r.status === 'withdrawn' ? ' is-withdrawn' : ''}">
        <div class="lr-main">
          <p class="lr-name">${UI.escapeHtml(r.type)} — ${UI.escapeHtml(dateStr)} <span class="lr-days">· ${daysLabel(n)}${r.halfDay ? ' (half day)' : ''}</span></p>
          ${r.reason ? `<p class="lr-meta">${UI.escapeHtml(r.reason)}</p>` : ''}
          <p class="lr-history">${UI.escapeHtml(steps.join(' → '))}</p>
          ${r.remarks ? `<p class="lr-history">PI: ${UI.escapeHtml(r.remarks)}</p>` : ''}
          ${r.withdrawReason ? `<p class="lr-history">Reason: ${UI.escapeHtml(r.withdrawReason)}</p>` : ''}
          ${r.attachmentName ? `<p class="lr-history">Attachment: ${UI.escapeHtml(r.attachmentName)}</p>` : ''}
          ${open ? `<div class="lr-withdraw">
            <textarea class="field-textarea" rows="2" data-withdraw-reason="${r.id}" placeholder="Why are you withdrawing this request?"></textarea>
            <div class="lr-withdraw-actions">
              <button class="btn-outline" type="button" data-withdraw-cancel="${r.id}">Keep request</button>
              <button class="btn-primary btn-danger" type="button" data-withdraw-confirm="${r.id}">Withdraw request</button>
            </div>
          </div>` : ''}
        </div>
        <div class="lr-side">
          ${UI.statusBadge(b[0], b[1])}
          ${r.status === 'pending' && !open ? `<button class="lr-withdraw-btn" type="button" data-withdraw-open="${r.id}">Withdraw</button>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  /** Today — read-only: today's terminal punches + status, and what's coming up (holidays +
   * own leave/WFH requests in the next 30 days). No web punching — terminals only. */
  function todayHtml(staff, todayKey, UI) {
    const State = MyIITB.State;
    const row = (staff.attendance || []).find((a) => a.date === todayKey);
    const todayReq = requestFor(staff, todayKey);
    let status;
    if (State.holidayName(todayKey)) status = 'Holiday — ' + State.holidayName(todayKey);
    else if (todayReq) status = todayReq.type + (todayReq.status === 'pending' ? ' (pending)' : '');
    else if (row && row.punchIn && row.punchOut) status = 'Day complete';
    else if (row && row.punchIn) status = 'Punched in';
    else status = 'No punch yet today';
    const punch = row && (row.punchIn || row.punchOut)
      ? `${row.punchIn || '—'} → ${row.punchOut || '—'}${row.locationIn ? ' · ' + row.locationIn : ''}`
      : 'Punches from the biometric terminal show here.';

    const end = fmtKey(new Date(parseDateKey(todayKey).getTime() + 30 * 86400000));
    const items = [];
    let d = new Date(parseDateKey(todayKey).getTime() + 86400000);
    while (fmtKey(d) <= end && items.length < 6) {
      const k = fmtKey(d);
      const h = State.holidayName(k);
      if (h) items.push({ key: k, label: h, kind: 'holiday' });
      d = new Date(d.getTime() + 86400000);
    }
    (staff.leaveRequests || []).forEach((r) => {
      if ((r.status === 'pending' || r.status === 'approved') && (r.to || r.from) > todayKey && r.from <= end) {
        const k = r.from > todayKey ? r.from : fmtKey(new Date(parseDateKey(todayKey).getTime() + 86400000));
        items.push({ key: k, label: r.type + (r.status === 'pending' ? ' · pending' : ''), kind: r.status === 'pending' ? 'pending' : (LEAVE_TYPES.indexOf(r.type) !== -1 ? 'leave' : 'present') });
      }
    });
    items.sort((a, b) => (a.key < b.key ? -1 : 1));
    const upcoming = items.slice(0, 3).map((it) =>
      `<li><span class="att-dot ${it.kind}"></span><span class="att-today-date">${UI.escapeHtml(fmtShort(it.key))}</span> ${UI.escapeHtml(it.label)}</li>`).join('');

    return `<div class="wizard-body-card att-today">
      <div class="att-today-row">
        <div>
          <p class="att-today-label">Today · ${UI.escapeHtml(fmtShort(todayKey))}</p>
          <p class="att-today-status">${UI.escapeHtml(status)}</p>
          <p class="cell-meta" style="margin:0;">${UI.escapeHtml(punch)}</p>
        </div>
        <div class="att-today-upcoming">
          <p class="att-today-label">Coming up</p>
          ${upcoming ? `<ul>${upcoming}</ul>` : '<p class="cell-meta" style="margin:0;">Nothing in the next 30 days.</p>'}
        </div>
      </div>
    </div>`;
  }

  function applyPanelHtml(UI) {
    const radio = (v, label) => `<label class="radio-option"><input type="radio" name="applyType" value="${v}"${draft.applyType === v ? ' checked' : ''}> <span>${label}</span></label>`;
    return `
      <div class="wizard-body-card att-apply">
        <div class="att-apply-head">
          <h2 class="section-heading" style="margin-bottom:0;"><svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>Apply</h2>
          <button class="att-link-btn" type="button" id="clearSelBtn"${sel.from ? '' : ' hidden'}>Clear selection</button>
        </div>
        <p class="list-sub" style="margin:var(--space-1) 0 var(--space-3);">Pick days on the calendar or set the dates here — the two stay in sync.</p>
        <div class="form-row">
          <div class="form-field">
            <label for="leaveFrom">From*</label>
            <input class="field-input" type="date" id="leaveFrom" min="${RANGE_MIN}" max="${RANGE_MAX}" value="${sel.from || ''}">
          </div>
          <div class="form-field">
            <label for="leaveTo">To*</label>
            <input class="field-input" type="date" id="leaveTo" min="${RANGE_MIN}" max="${RANGE_MAX}" value="${selTo() || ''}">
          </div>
        </div>
        <div class="att-info is-empty" id="attHint"${sel.from ? ' hidden' : ''}><p class="att-info-line muted">Pick a day on the calendar, or set From / To — the rest of the form opens then.</p></div>
        <!-- Everything below opens once a date is picked; typed values live in 'draft', so
             folding it away (Clear selection) never loses them. -->
        <div class="att-apply-details" id="applyDetails"${sel.from ? '' : ' hidden'}>
        <div class="form-field">
          <label>Apply for*</label>
          <div class="radio-group" id="applyTypeRadios">
            ${radio('leave', 'Leave')}${radio('wfh', 'WFH')}${radio('workshop', 'Workshop')}${radio('other', 'Other')}
          </div>
        </div>
        <div class="form-field" id="leaveTypeField"${draft.applyType === 'leave' ? '' : ' hidden'}>
          <label for="leaveType">Leave Type*</label>
          <select class="field-select" id="leaveType">
            <option value="Casual Leave"${draft.leaveType === 'Casual Leave' ? ' selected' : ''}>Casual Leave</option>
            <option value="Earned Leave"${draft.leaveType === 'Earned Leave' ? ' selected' : ''}>Earned Leave</option>
          </select>
          <button class="att-link-btn att-more-toggle" type="button" id="moreOptsBtn" aria-expanded="${draft.moreOpen}">${draft.moreOpen ? '▾' : '▸'} More options (half day, attachment)</button>
          <div class="att-more-opts" id="moreOpts"${draft.moreOpen ? '' : ' hidden'}>
            <label class="att-check"><input type="checkbox" id="halfDayChk"${draft.halfDay ? ' checked' : ''}> <span>Half day <span class="cell-meta" id="halfDayHint">(single day only)</span></span></label>
            <div class="form-field" style="margin:var(--space-2) 0 0;">
              <label for="leaveAttach" style="font-size:var(--text-body2);">Attachment (optional)</label>
              <input class="field-input" type="file" id="leaveAttach">
              ${draft.attachmentName ? `<p class="cell-meta" style="margin:var(--space-1) 0 0;">Attached: ${UI.escapeHtml(draft.attachmentName)}</p>` : ''}
            </div>
          </div>
        </div>
        <div class="form-field" id="otherTypeField"${draft.applyType === 'other' ? '' : ' hidden'}>
          <label for="otherType">Specify*</label>
          <input class="field-input" type="text" id="otherType" placeholder="e.g. Medical appointment" value="${UI.escapeHtml(draft.otherType)}">
        </div>
        <div class="form-field">
          <label for="leaveReason">Remark*</label>
          <textarea class="field-textarea" id="leaveReason" rows="2" placeholder="Brief detail">${UI.escapeHtml(draft.reason)}</textarea>
        </div>
        <div class="att-info" id="attInfo" aria-live="polite"></div>
        <button class="btn-primary att-submit" type="button" id="submitLeaveBtn" disabled>Pick dates to apply</button>
        </div>
      </div>
      <div class="wizard-body-card">
        <h3 class="att-subhead">My Requests</h3>
        <div id="leaveRequestsList">__LIST__</div>
      </div>`;
  }

  function render(root, leaveRoot, staff, todayKey) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const todayObj = parseDateKey(todayKey);
    if (!viewYM) viewYM = { y: todayObj.getFullYear(), m: todayObj.getMonth() };
    const atMin = ymIndex(viewYM) <= ymIndex(MIN_YM);
    const atMax = ymIndex(viewYM) >= ymIndex(MAX_YM);
    const rerender = (fresh) => render(root, leaveRoot, fresh || State.findById('staff', staff.id) || staff, todayKey);

    // Period counts for the month on screen — every day, so future applied leave counts too.
    const counts = { present: 0, leave: 0, pending: 0, missing: 0, holiday: 0 };
    const numDays = new Date(viewYM.y, viewYM.m + 1, 0).getDate();
    for (let d = 1; d <= numDays; d++) {
      const cat = categoryOf(dayStatus(staff, new Date(viewYM.y, viewYM.m, d), todayObj));
      if (cat) counts[cat]++;
    }
    const chipsHtml = Object.keys(counts).map((cat) => `
      <button type="button" class="att-count-chip${activeFilter === cat ? ' active' : ''}" data-count-filter="${cat}" aria-pressed="${activeFilter === cat}">
        <span class="att-dot ${cat}"></span>${CATEGORY_LABELS[cat]} <strong>${counts[cat]}</strong>
      </button>`).join('');
    const monthLocked = State.isAttendanceLocked(staff, fmtKey(new Date(viewYM.y, viewYM.m, 1)));

    root.innerHTML = `
      <div class="wizard-body-card">
        <div class="toolbar" style="margin-bottom:var(--space-1);">
          <div class="att-month-nav">
            <button type="button" class="att-month-btn" data-month-step="-1" aria-label="Previous month"${atMin ? ' disabled' : ''}>‹</button>
            <h2 class="section-heading" style="margin-bottom:0;"><svg class="icon" aria-hidden="true"><use href="#icon-calendar"></use></svg>${UI.escapeHtml(MONTH_NAMES[viewYM.m])} ${viewYM.y}</h2>
            <button type="button" class="att-month-btn" data-month-step="1" aria-label="Next month"${atMax ? ' disabled' : ''}>›</button>
            ${monthLocked ? '<span class="att-locked">🔒 Submitted · read-only</span>' : ''}
          </div>
          <div class="hub-filters">
            <button type="button" class="hub-filter${monthViewMode === 'calendar' ? ' active' : ''}" data-view-mode="calendar">Overview</button>
            <button type="button" class="hub-filter${monthViewMode === 'table' ? ' active' : ''}" data-view-mode="table">Table</button>
          </div>
        </div>
        <div class="att-count-chips">${chipsHtml}</div>
        ${monthViewMode === 'calendar' ? `
        <div class="month-calendar" id="monthCalendar"></div>` : monthTableHtml(staff, viewYM.y, viewYM.m, todayObj, UI)}
      </div>`;

    leaveRoot.innerHTML = `<div class="att-balances" id="attBalances" aria-label="My leave balance" aria-live="polite"></div>` +
      todayHtml(staff, todayKey, UI) +
      applyPanelHtml(UI).replace('__LIST__', leaveListHtml(staff, UI));

    const cal = document.getElementById('monthCalendar');
    if (cal) {
      renderCalendar(cal, staff, viewYM.y, viewYM.m, todayKey, (dateKey, reason, remark) => {
        State.setAbsentReason(staff.id, dateKey, reason, remark);
        rerender();
      });
    }

    /* ---- live refresh of everything that depends on selection + draft (no full re-render,
     * so typing never loses focus) ---- */
    const fromEl = document.getElementById('leaveFrom');
    const toEl = document.getElementById('leaveTo');
    const submitBtn = document.getElementById('submitLeaveBtn');
    const refresh = () => {
      const ev = evalDraft(staff, todayKey);
      document.getElementById('attBalances').innerHTML = balancesHtml(staff, ev);
      const info = document.getElementById('attInfo');
      info.innerHTML = infoHtml(ev, UI);
      info.classList.toggle('has-error', !!(ev && ev.errors.length));
      info.classList.toggle('is-empty', !ev);
      submitBtn.textContent = submitLabel(ev);
      submitBtn.disabled = !ev || ev.errors.length > 0;
      fromEl.value = sel.from || '';
      toEl.value = selTo() || '';
      document.getElementById('clearSelBtn').hidden = !sel.from;
      document.getElementById('applyDetails').hidden = !sel.from;
      document.getElementById('attHint').hidden = !!sel.from;
      const single = !!ev && ev.keys.length === 1;
      const halfChk = document.getElementById('halfDayChk');
      halfChk.disabled = !single;
      document.getElementById('halfDayHint').hidden = single;
      if (cal) {
        cal.querySelectorAll('.cal-day[data-key]').forEach((cell) => {
          const cls = selClass(cell.getAttribute('data-key'));
          cell.classList.toggle('sel', cls.indexOf(' sel') === 0);
          cell.classList.toggle('sel-start', cls.indexOf('sel-start') !== -1);
          cell.classList.toggle('sel-end', cls.indexOf('sel-end') !== -1);
        });
      }
    };
    // When the selection starts in another month, bring the calendar to it.
    const followSelection = () => {
      if (!sel.from) return false;
      const d = parseDateKey(sel.from);
      if (d.getFullYear() === viewYM.y && d.getMonth() === viewYM.m) return false;
      viewYM = { y: d.getFullYear(), m: d.getMonth() };
      activeFilter = null;
      rerender(staff);
      return true;
    };

    if (cal) {
      cal.addEventListener('click', (e) => {
        if (e.target.closest('.cal-tooltip')) return; // the reason form lives in the tooltip
        const cell = e.target.closest('.cal-day.selectable');
        if (!cell) return;
        pickDay(cell.getAttribute('data-key'), e.shiftKey);
        refresh();
      });
    }
    const clampKey = (v) => (v < RANGE_MIN ? RANGE_MIN : v > RANGE_MAX ? RANGE_MAX : v);
    fromEl.addEventListener('change', () => {
      const v = fromEl.value ? clampKey(fromEl.value) : '';
      if (!v) sel = { from: null, to: null };
      else sel = { from: v, to: selTo() && selTo() >= v ? selTo() : v };
      if (!followSelection()) refresh();
    });
    toEl.addEventListener('change', () => {
      const v = toEl.value ? clampKey(toEl.value) : '';
      if (!v) { sel = { from: sel.from, to: sel.from }; }
      else if (!sel.from || v < sel.from) sel = { from: v, to: v }; // To before From → one day
      else sel = { from: sel.from, to: v };
      if (!followSelection()) refresh();
    });
    document.getElementById('clearSelBtn').addEventListener('click', () => {
      sel = { from: null, to: null };
      refresh();
    });
    document.querySelectorAll('input[name="applyType"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        draft.applyType = radio.value;
        document.getElementById('leaveTypeField').hidden = radio.value !== 'leave';
        document.getElementById('otherTypeField').hidden = radio.value !== 'other';
        refresh();
      });
    });
    document.getElementById('leaveType').addEventListener('change', (e) => { draft.leaveType = e.target.value; refresh(); });
    document.getElementById('otherType').addEventListener('input', (e) => { draft.otherType = e.target.value; refresh(); });
    document.getElementById('leaveReason').addEventListener('input', (e) => { draft.reason = e.target.value; e.target.style.borderColor = ''; });
    document.getElementById('moreOptsBtn').addEventListener('click', (e) => {
      draft.moreOpen = !draft.moreOpen;
      document.getElementById('moreOpts').hidden = !draft.moreOpen;
      e.currentTarget.setAttribute('aria-expanded', String(draft.moreOpen));
      e.currentTarget.textContent = (draft.moreOpen ? '▾' : '▸') + ' More options (half day, attachment)';
    });
    document.getElementById('halfDayChk').addEventListener('change', (e) => { draft.halfDay = e.target.checked; refresh(); });
    document.getElementById('leaveAttach').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      draft.attachmentName = f ? f.name : '';
    });
    submitBtn.addEventListener('click', () => {
      const ev = evalDraft(staff, todayKey);
      if (!ev || ev.errors.length) return;
      if (draft.applyType === 'other' && !draft.otherType.trim()) {
        document.getElementById('otherType').style.borderColor = 'var(--danger, #c0392b)';
        return;
      }
      if (!draft.reason.trim()) {
        document.getElementById('leaveReason').style.borderColor = 'var(--danger, #c0392b)';
        return;
      }
      State.submitLeaveRequest(staff.id, {
        from: ev.req.from, to: ev.req.to, type: ev.type, reason: draft.reason.trim(),
        halfDay: ev.req.halfDay, attachmentName: draft.attachmentName || null
      });
      sel = { from: null, to: null };
      draft = freshDraft();
      rerender();
    });

    // Withdraw (= delete a pending request) — reason box opens inline under the request.
    leaveRoot.querySelectorAll('[data-withdraw-open]').forEach((btn) => {
      btn.addEventListener('click', () => { withdrawOpenId = btn.getAttribute('data-withdraw-open'); rerender(staff); });
    });
    leaveRoot.querySelectorAll('[data-withdraw-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => { withdrawOpenId = null; rerender(staff); });
    });
    leaveRoot.querySelectorAll('[data-withdraw-confirm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-withdraw-confirm');
        const box = leaveRoot.querySelector(`[data-withdraw-reason="${id}"]`);
        if (!box.value.trim()) { box.style.borderColor = 'var(--danger, #c0392b)'; box.focus(); return; }
        State.withdrawLeaveRequest(staff.id, id, box.value);
        withdrawOpenId = null;
        rerender();
      });
    });

    root.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        monthViewMode = btn.getAttribute('data-view-mode');
        rerender(staff);
      });
    });
    root.querySelectorAll('[data-month-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = ymIndex(viewYM) + Number(btn.getAttribute('data-month-step'));
        if (idx < ymIndex(MIN_YM) || idx > ymIndex(MAX_YM)) return;
        viewYM = { y: Math.floor(idx / 12), m: idx % 12 };
        activeFilter = null; // a filter is about the period on screen — reset with the period
        rerender(staff);
      });
    });
    root.querySelectorAll('[data-count-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-count-filter');
        activeFilter = activeFilter === cat ? null : cat;
        rerender(staff);
      });
    });
    const saveExplainRow = (key) => {
      const input = root.querySelector(`[data-explain-input="${key}"]`);
      const reason = input.value.trim();
      if (!reason) {
        input.style.borderColor = 'var(--danger, #c0392b)';
        return;
      }
      State.setAbsentReason(staff.id, key, reason);
      rerender();
    };
    root.querySelectorAll('[data-explain-save]').forEach((btn) => {
      btn.addEventListener('click', () => saveExplainRow(btn.getAttribute('data-explain-save')));
    });
    root.querySelectorAll('[data-explain-input]').forEach((input) => {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveExplainRow(input.getAttribute('data-explain-input'));
      });
    });

    refresh();
  }

  async function boot() {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const state = await MyIITB.MockData.boot();
    const role = State.findRole('staff', state);
    if (role) State.enterRole('staff', state);
    if (MyIITB.Chrome && MyIITB.Chrome.applyHeader) MyIITB.Chrome.applyHeader();

    const session = State.getSession() || {};
    const avatar = document.getElementById('attAvatar');
    if (avatar) avatar.textContent = UI.escapeHtml((session.name || session.label || 'S').charAt(0));

    const backBtn = document.getElementById('attBackBtn');
    if (backBtn) backBtn.addEventListener('click', () => { location.href = session.home || MyIITB.ROOT + 'home/staff/'; });

    // No PI action within 3 days → approved (same sweep the PI page runs).
    if (State.autoApproveDueLeave) State.autoApproveDueLeave();
    const members = State.list('staff') || [];
    const staff = members.find((s) => s.kind === 'member' && s.empCode === session.code) ||
      members.find((s) => s.kind === 'member');
    const root = document.getElementById('attRoot');
    const leaveRoot = document.getElementById('attLeavePanel');
    if (!staff) {
      root.innerHTML = UI.emptyState('No staff record found for this session.');
      return;
    }
    render(root, leaveRoot, staff, State.attendanceTodayKey());

    if (MyIITB.StoreObserver) {
      MyIITB.StoreObserver.subscribe((next) => {
        const fresh = (next.staff || []).find((s) => s.id === staff.id);
        if (fresh) render(root, leaveRoot, fresh, State.attendanceTodayKey());
      });
    }
  }

  MyIITB.AttendanceForm = { boot };
  boot().catch((err) => {
    const root = document.getElementById('attRoot');
    if (root) root.innerHTML = `<p style="padding:var(--space-5);">Failed to load attendance. Serve Prototype V3 over HTTP. ${err.message}</p>`;
  });
})(window);
