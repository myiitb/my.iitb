/**
 * Prototype V3 — hiringEngine.js (2026-11-10)
 * Hiring requests: "MyIITB Hiring – Updated PI Pages Spec" phase 1.
 *   Hiring request (Regular / Adhoc) → [delegate: PI approves] → Admin → Regular: Admin
 *   prepares + publishes the advertisement → Advertised → Closed at the deadline.
 * Record lives in hiringRequests[]; publishing also writes one staff[] posting per post so the
 * existing candidate portal (careers/advertisement/ / careers/apply/ / applications[]) keeps working.
 *
 * PLACEHOLDERS (open question in the spec): salary ranges per designation and allowance rates.
 * Every screen that shows them says "placeholder".
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  // Placeholder salary ranges (₹ / month, before allowances). Not real IRCC figures.
  const DESIGNATIONS = [
    { grade: 'A3', title: 'Project Research Assistant', min: 25000, max: 31000 },
    { grade: 'A2', title: 'Project Associate', min: 31000, max: 37000 },
    { grade: 'A1', title: 'Senior Project Associate', min: 42000, max: 54000 },
    { grade: 'O3', title: 'Junior Research Fellow', min: 37000, max: 42000 },
    { grade: 'O2', title: 'Senior Research Fellow', min: 42000, max: 47000 },
    { grade: 'O1', title: 'Research Associate', min: 58000, max: 67000 },
    { grade: 'AA', title: 'Administrative Assistant (IRCC support)', min: 25000, max: 30000, regularOnly: true }
  ];
  // Placeholder allowance rates (fraction of base). Labelled plainly — no guideline names.
  const ALLOWANCES = {
    hra: { label: 'House rent allowance (HRA)', pct: 0.16 },
    da: { label: 'Dearness allowance (DA)', pct: 0.10 }
  };
  const REGULAR_DURATIONS = [
    { months: 6, label: '6 months' },
    { months: 12, label: '1 year' },
    { months: 36, label: '3 years' }
  ];
  const ADHOC_DAYS = 89;
  const MIN_APPLICATION_DAYS = 7;
  const DEFAULT_APPLICATION_DAYS = 14;
  const MAX_COUNT = 10;
  const DEGREES = ['Diploma', "Bachelor's", "Master's", 'PhD'];
  const DISCIPLINES = [
    'Any discipline', 'Computer Science', 'Electrical Engineering', 'Electronics', 'Mechanical Engineering',
    'Civil Engineering', 'Chemical Engineering', 'Industrial Design', 'Product Design', 'Interaction Design',
    'Physics', 'Chemistry', 'Mathematics', 'Statistics', 'Biotechnology', 'Environmental Science',
    'Architecture', 'Humanities & Social Sciences', 'Management', 'Commerce'
  ];
  const TESTS = ['None', 'GATE', 'NET'];
  const OPTIONAL_DOCS = [
    'Degree certificates', 'Marksheets', 'Experience letters', 'Category certificate', 'No-objection certificate'
  ];
  const DEFAULT_CONTACT = 'recruitment.ircc@iitb.ac.in';
  const PRIOR_APPROVAL_AGENCIES = /\b(CSIR|BRNS)\b/i;

  const OPEN_STATUSES = ['Awaiting PI approval', 'Submitted', 'With Admin'];

  function S() { return MyIITB.State; }

  /* ---------- small helpers ---------- */
  function inr(n) {
    const v = Math.round(Number(n) || 0);
    return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN');
  }
  function inrRange(r) { return r.min === r.max ? inr(r.max) : inr(r.min) + '–' + inr(r.max); }
  function parseInr(v) {
    if (typeof v === 'number') return v;
    const n = Number(String(v || '').replace(/[^\d.]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  function todayKey() { return S().hiringTodayKey(); }
  function keyToDate(k) { const a = String(k).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); }
  function dateToKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(k, n) { const d = keyToDate(k); d.setDate(d.getDate() + n); return dateToKey(d); }
  function addMonths(k, n) { const d = keyToDate(k); d.setMonth(d.getMonth() + n); return dateToKey(d); }
  function fmtKey(k) {
    if (!k) return '—';
    return keyToDate(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function daysBetween(a, b) { return Math.round((keyToDate(b) - keyToDate(a)) / 86400000); }
  /** "15 Aug 2029" / "30 Sept 2026" / "2029-08-15" → key, or null. */
  function parseLooseDate(s) {
    if (!s) return null;
    const str = String(s).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const d = new Date(str.replace(/\bSept\b/i, 'Sep'));
    return isNaN(d) ? null : dateToKey(d);
  }
  function nowStamp() {
    return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function actor() {
    const s = S().getSession() || {};
    return { name: s.name || s.label || 'Someone', role: s.role || '' };
  }

  function designation(grade) { return DESIGNATIONS.find((d) => d.grade === grade) || null; }
  function gradeForTitle(title) {
    const t = String(title || '').toLowerCase();
    const d = DESIGNATIONS.find((x) => x.title.toLowerCase() === t);
    return d ? d.grade : null;
  }

  /* ---------- project context ---------- */
  function projectEndKey(project) { return parseLooseDate(project && project.endDate); }

  function projectAllowances(project) {
    const list = (project && project.hiringAllowances) || ['hra', 'da'];
    return list.filter((k) => ALLOWANCES[k]);
  }

  function normsLabel(project) {
    const n = (project && project.hiringNorms) || '2024';
    const agency = (project && project.agency) || '';
    return 'IRCC ' + n + ' norms' + (agency ? ' · ' + agency + ' project' : '');
  }

  function needsPriorApproval(project) {
    return PRIOR_APPROVAL_AGENCIES.test((project && (project.agency + ' ' + (project.clientName || ''))) || '');
  }

  /** Durations in months for a type; Adhoc → 89 days. */
  function postMonths(post, type) {
    if (type === 'adhoc') return ADHOC_DAYS / 30;
    return Number(post.months) || 12;
  }
  function durationLabel(post, type) {
    if (type === 'adhoc') return ADHOC_DAYS + ' days';
    const d = REGULAR_DURATIONS.find((x) => x.months === Number(post.months));
    return d ? d.label : (post.months + ' months');
  }

  /** Per-month range for a designation including the selected allowances. */
  function monthlyRange(grade, allowanceKeys) {
    const d = designation(grade);
    if (!d) return { min: 0, max: 0 };
    const pct = (allowanceKeys || []).reduce((sum, k) => sum + ((ALLOWANCES[k] && ALLOWANCES[k].pct) || 0), 0);
    return { min: Math.round(d.min * (1 + pct)), max: Math.round(d.max * (1 + pct)) };
  }

  function postCost(post, type, allowanceKeys) {
    const m = monthlyRange(post.grade, allowanceKeys);
    const k = (Number(post.count) || 1) * postMonths(post, type);
    return { min: Math.round(m.min * k), max: Math.round(m.max * k), monthly: m };
  }

  /** Whether a duration (months) or Adhoc 89 days fits before the project end date. */
  function durationFits(project, months, type) {
    const end = projectEndKey(project);
    if (!end) return true;
    const finish = type === 'adhoc' ? addDays(todayKey(), ADHOC_DAYS) : addMonths(todayKey(), months);
    return finish <= end;
  }

  /** "No posting allowed" — project ended, or ends inside the shortest duration for this type. */
  function projectBlock(project, type) {
    if (!project) return null;
    const gate = hiringGate(project);
    if (gate) return gate;
    const end = projectEndKey(project);
    if (!end) return null;
    if (end < todayKey()) {
      return 'This project ended on ' + fmtKey(end) + '. No new posts can be requested on it.';
    }
    const shortest = type === 'adhoc' ? ADHOC_DAYS + ' days' : '6 months';
    if (!durationFits(project, 6, type)) {
      return 'This project ends on ' + fmtKey(end) + ', within the shortest ' +
        (type === 'adhoc' ? 'Adhoc tenure' : 'tenure') + ' (' + shortest + '). No new posts can be requested on it.';
    }
    return null;
  }

  function mouSigned(project) {
    const m = linkedMou(project);
    return !!(m && /active/i.test(m.status || ''));
  }

  /** The MOU that governs this project: the code named in project.mouStatus, else one linked by projectCode. */
  function linkedMou(project) {
    if (!project) return null;
    const mous = S().list('mous') || [];
    const code = (String(project.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0];
    return (code && mous.find((m) => m.code === code)) ||
      mous.find((m) => m.projectCode === project.code && /active/i.test(m.status || '')) ||
      mous.find((m) => m.projectCode === project.code) || null;
  }

  /** Posts the MOU's project-staff clause allows: [{grade, title, allowed}] or null. */
  function hiringClause(project) {
    const m = linkedMou(project);
    return m && Array.isArray(m.staffPositions) && m.staffPositions.length ? m.staffPositions : null;
  }

  /**
   * Hiring rule (2026-11-10): no hiring unless the project's MOU is signed (Active), carries a
   * project-staff clause, and the salary head has money left. Returns a reason, or null if allowed.
   */
  function hiringGate(project) {
    if (!project) return null;
    const m = linkedMou(project);
    if (!m) return 'This project has no MOU, so it has no clause allowing project staff. Hiring needs a signed MOU with a staff clause.';
    if (!/active/i.test(m.status || '')) return 'MOU ' + m.code + ' isn\'t signed yet (' + (m.statusLabel || m.status) + '). Hiring opens once it is Active.';
    if (!hiringClause(project)) return 'MOU ' + m.code + ' has no project-staff clause, so no posts can be hired on this project.';
    if (salaryHeadOf(project) <= 0) return 'The salary head has no money left. Request additional budget from ' + (project.agency || 'the agency') + ' first.';
    return null;
  }

  function salaryHeadOf(project) {
    return project.salaryHeadRemaining != null
      ? Number(project.salaryHeadRemaining)
      : parseInr(((project.budgetLines || []).find((l) => /salary/i.test(l.label || '')) || {}).amount);
  }

  function isOpen(r) { return OPEN_STATUSES.indexOf(r.status) !== -1; }

  /** Filled / already-advertised-or-requested counts and committed money for a project. */
  function projectCommitments(project, excludeId) {
    const code = project.code;
    const allow = projectAllowances(project);
    const today = todayKey();
    const filled = {};
    let currentStaff = 0;
    (S().list('staff') || []).forEach((s) => {
      if (s.kind !== 'member' || s.projectCode !== code || !/active|leave/i.test(s.status || '')) return;
      const g = gradeForTitle(s.designation);
      if (g) filled[g] = (filled[g] || 0) + 1;
      const end = parseLooseDate(String(s.tenureRange || '').split(/\s[–-]\s/)[1]);
      if (end && end > today) {
        const months = daysBetween(today, end) / 30.44;
        currentStaff += parseInr(s.salary) * months;
      }
    });
    const advertised = {};
    let advertisedCost = 0;
    // Live postings not owned by a hiring request (seed / older wizard).
    (S().list('staff') || []).forEach((s) => {
      if (s.kind !== 'posting' || s.projectCode !== code || s.hiringRequestId) return;
      if (!/advertised/i.test(s.status || '')) return;
      const g = s.grade || gradeForTitle(s.designation);
      const n = Number(s.posts) || 1;
      if (g) advertised[g] = (advertised[g] || 0) + n;
      const months = Number(String(s.duration || '12').replace(/[^\d]/g, '')) || 12;
      const years = /year/i.test(s.duration || '') ? months * 12 : months;
      advertisedCost += monthlyRange(g, allow).max * n * years;
    });
    // Other hiring requests on this project that are open or live.
    (S().list('hiringRequests') || []).forEach((r) => {
      if (r.id === excludeId || r.projectCode !== code) return;
      // Closed = applications shut but nobody selected yet, so its posts still count.
      if (!isOpen(r) && ['Advertised', 'Closed', 'Scrutiny', 'Shortlist with Admin', 'Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(r.status) === -1) return;
      const allowR = r.allowances || allow;
      (r.posts || []).forEach((p) => {
        if (p.withdrawn) return;
        advertised[p.grade] = (advertised[p.grade] || 0) + (Number(p.count) || 1);
        advertisedCost += postCost(p, r.type, allowR).max;
      });
    });
    return { filled, advertised, currentStaff: Math.round(currentStaff), advertisedCost: Math.round(advertisedCost) };
  }

  /**
   * Everything the request page needs to paint warnings and the budget summary.
   * Budget checks use the TOP of each range (worst case).
   */
  function evaluate(req) {
    const project = S().findById('projects', req.projectId);
    const out = { project, block: null, rows: {}, mouBlocked: false, mouUnsigned: false, budget: null };
    if (!project) return out;
    out.block = projectBlock(project, req.type);
    out.mouUnsigned = !mouSigned(project);
    const limits = hiringClause(project);
    const c = projectCommitments(project, req.id);
    const allow = req.allowances || projectAllowances(project);

    // Count this request's posts per grade, in row order, so the warning lands on the row that tips it.
    const used = {};
    (req.posts || []).forEach((p) => {
      const issues = [];
      const d = designation(p.grade);
      if (!d) {
        out.rows[p.id] = issues;
        return;
      }
      if (req.type === 'adhoc' && d.regularOnly) {
        issues.push({ level: 'block', text: d.title + ' is not offered for Adhoc appointments.' });
      }
      if (limits) {
        const lim = limits.find((l) => l.grade === p.grade);
        if (!lim) {
          issues.push({ level: 'block', text: 'The MOU\'s staff clause does not include ' + d.title + ' posts.' });
        } else {
          const filled = c.filled[p.grade] || 0;
          const adv = c.advertised[p.grade] || 0;
          const before = used[p.grade] || 0;
          const remaining = lim.allowed - filled - adv - before;
          const want = Number(p.count) || 1;
          if (want > remaining) {
            const parts = [];
            if (filled) parts.push(filled + ' filled');
            if (adv) parts.push(adv + ' already advertised or requested');
            if (before) parts.push(before + ' in the rows above');
            const over = want - Math.max(remaining, 0);
            // Phase 4 (2026-11-12): over the MOU limit warns, never blocks — Proceed anyway with a reason.
            issues.push({
              level: 'warn', kind: 'mou',
              text: 'MOU allows ' + lim.allowed + ' ' + d.title + (lim.allowed === 1 ? '' : 's') +
                (parts.length ? '; ' + parts.join(', ') : '') + ', so ' +
                (remaining > 0 ? 'only ' + remaining + ' more ' + (remaining === 1 ? 'is' : 'are') + ' possible.' : 'no more are possible.'),
              hold: 'IRCC will send the offer letter only after the MOU allows ' + (over === 1 ? 'another ' + d.title : over + ' more ' + d.title + 's') + '.'
            });
          }
        }
      }
      if (req.type !== 'adhoc' && !durationFits(project, Number(p.months) || 12, 'regular')) {
        issues.push({ level: 'block', text: 'A ' + durationLabel(p, 'regular') + ' tenure runs past the project end date (' + fmtKey(projectEndKey(project)) + ').' });
      }
      used[p.grade] = (used[p.grade] || 0) + (Number(p.count) || 1);
      out.rows[p.id] = issues;
      if (issues.some((i) => i.level === 'block')) out.mouBlocked = true;
    });

    // Budget
    const req0 = { min: 0, max: 0, monthlyTop: 0 };
    (req.posts || []).forEach((p) => {
      if (!designation(p.grade) || p.withdrawn) return;
      const cost = postCost(p, req.type, allow);
      req0.min += cost.min;
      req0.max += cost.max;
      req0.monthlyTop += cost.monthly.max * (Number(p.count) || 1);
    });
    const salaryHead = salaryHeadOf(project);
    const overall = parseInr(project.balance);
    const afterCurrent = salaryHead - c.currentStaff;
    const afterAdvertised = afterCurrent - c.advertisedCost;
    const afterRequest = afterAdvertised - req0.max;
    const overallAfter = overall - c.currentStaff - c.advertisedCost - req0.max;
    const worst = Math.min(afterRequest, overallAfter);
    const warn = req0.max > 0 && worst < 0;
    let monthsShort = 0;
    if (warn && req0.monthlyTop > 0) {
      const longest = Math.max.apply(null, (req.posts || []).map((p) => postMonths(p, req.type)));
      monthsShort = Math.min(Math.ceil(-worst / req0.monthlyTop), Math.ceil(longest));
    }
    out.budget = {
      salaryHead, currentStaff: c.currentStaff, advertisedCost: c.advertisedCost,
      request: req0, afterCurrent, afterAdvertised, afterRequest, overall, overallAfter,
      warn, monthsShort,
      salaryNegative: afterRequest < 0, overallNegative: overallAfter < 0,
      // Sanctioned salary line (for the "of ₹X sanctioned" note) and the money still needed.
      salarySanctioned: parseInr(((project.budgetLines || []).find((l) => /salary/i.test(l.label || '')) || {}).amount) || null,
      shortfall: warn ? Math.ceil(-worst / 1000) * 1000 : 0
    };
    // Every shortfall in one list (Phase 4): MOU rows + budget. Each says what is held until it clears.
    out.shortfalls = [];
    (req.posts || []).forEach((p) => (out.rows[p.id] || []).forEach((i) => {
      if (i.level === 'warn') out.shortfalls.push({ kind: i.kind || 'mou', text: i.text, hold: i.hold });
    }));
    if (warn) {
      const which = out.budget.salaryNegative && out.budget.overallNegative ? 'the salary head and the overall project balance'
        : out.budget.salaryNegative ? 'the salary head' : 'the overall project balance';
      out.shortfalls.push({
        kind: 'budget',
        text: 'These posts take ' + which + ' below zero; funds fall about ' + monthsShort + ' month' + (monthsShort === 1 ? '' : 's') + ' short of the tenures.',
        hold: 'IRCC will send the offer letter only after ' + (out.budget.salaryNegative ? 'the salary head' : 'the project balance') + ' covers these posts.'
      });
    }
    out.warn = out.shortfalls.length > 0;
    return out;
  }

  /** Reason the PI gave for proceeding (older records called it budgetReason). */
  function proceedReason(req) { return String((req && (req.proceedReason || req.budgetReason)) || ''); }

  /**
   * Offer hold (Phase 4 pattern "warn, don't block"): a request submitted with a shortfall carries the warning
   * on its status and on every later hiring window until the shortfall clears. Live from the engine; the
   * snapshot on the record (req.shortfall) is what landings and the hub read, since they don't load the engine.
   */
  function offerHold(req) {
    if (!req || req.status === 'Draft' || req.status === 'Withdrawn') return null;
    const ev = evaluate(req);
    if (!ev.project || !ev.shortfalls.length) return null;
    return { items: ev.shortfalls, reason: proceedReason(req) };
  }
  function shortfallSnapshot(req) {
    const ev = evaluate(req);
    if (!ev.shortfalls || !ev.shortfalls.length) return null;
    return { items: ev.shortfalls.map((s) => ({ kind: s.kind, text: s.text, hold: s.hold })), reason: proceedReason(req), at: todayKey() };
  }
  /** Re-checks the snapshot from a page that loads the engine; clears it once funds / the MOU allow the posts. */
  function syncShortfall(req) {
    if (!req || !req.shortfall || req.shortfall.cleared) return req;
    if (offerHold(req)) return req;
    return save(Object.assign({}, req, { shortfall: Object.assign({}, req.shortfall, { cleared: todayKey() }) }), 'Shortfall cleared — the offer letter is no longer held');
  }
  /** The status-line warning (UI rule 13) for any hiring window. */
  function holdLineHtml(req) {
    const h = offerHold(req);
    return h && MyIITB.UI && MyIITB.UI.shortfallHtml ? MyIITB.UI.shortfallHtml(h) : '';
  }

  /** Status (with days pending when it waits on someone) and the offer hold, under a hiring window's title. */
  function statusLineHtml(req) {
    const UI = MyIITB.UI;
    const wait = S().waitingInfo ? S().waitingInfo('hiring', req) : null;
    const badge = wait ? UI.waitingBadge(wait, { inline: true }) : UI.statusBadge(badgeKey(req), req.statusLabel || req.status);
    return '<div class="hire-status-line">' + badge + holdLineHtml(req) + '</div>';
  }

  /** Owner deletes their own draft until it has been submitted (UI rule 5). */
  function canDeleteDraft(req) { return !!req && req.status === 'Draft' && !req.submittedAt; }
  function deleteDraft(req) {
    if (!canDeleteDraft(req)) return false;
    S().remove('hiringRequests', req.id);
    return true;
  }

  /* ---------- additional budget (2026-11-10) ----------
   * Shown when the budget summary goes below zero. Drafts an email to the funding agency / client
   * contact (IRCC dealing staff in Cc) and can drop a follow-up Reminder on the PI's Today. Nothing
   * is sent from the prototype — the email opens in the user's own mail app. */
  function budgetTopUpDraft(req, ev) {
    const p = (ev && ev.project) || S().findById('projects', req.projectId) || {};
    const b = (ev && ev.budget) || {};
    const contact = String(p.contactPerson || '').split(',')[0].trim();
    const posts = (req.posts || []).filter((x) => designation(x.grade) && !x.withdrawn).map((x) =>
      '  • ' + designation(x.grade).title + ' × ' + (x.count || 1) + ', ' + durationLabel(x, req.type) + ' — up to ' + inr(postCost(x, req.type, req.allowances).max));
    const which = b.salaryNegative && b.overallNegative ? 'the salary head and the overall project balance'
      : b.salaryNegative ? 'the salary head' : 'the overall project balance';
    const body = [
      'Dear ' + (contact || 'Sir / Madam') + ',',
      '',
      'Sub: Request for additional funds — ' + (p.code || req.projectCode) + ', "' + (p.title || req.projectTitle) + '"',
      '',
      'We plan to appoint the following project staff under this project:',
      posts.join('\n'),
      '',
      'With the staff already in place and posts already advertised, this takes ' + which + ' below zero.',
      'Salary head available today: ' + inr(b.salaryHead) + (b.salarySanctioned ? ' (of ' + inr(b.salarySanctioned) + ' sanctioned)' : '') + '.',
      'Overall project balance today: ' + inr(b.overall) + '.',
      'At the top of the salary ranges, funds fall short by about ' + inr(b.shortfall) + ' — roughly ' + (b.monthsShort || 1) + ' month' + (b.monthsShort === 1 ? '' : 's') + ' before these tenures end.',
      '',
      'We request an additional ' + inr(b.shortfall) + ' under the Salary head (or re-appropriation from other heads) so these appointments can run their full term.',
      '',
      'Regards,',
      req.pi || '',
      (req.dept ? req.dept + ', ' : '') + 'IIT Bombay'
    ].join('\n');
    return {
      to: p.contactEmail || '',
      cc: p.dealingStaffEmail || '',
      subject: 'Request for additional funds — ' + (p.code || req.projectCode) + ' (project staff)',
      body,
      agency: p.agency || 'the funding agency'
    };
  }

  /** Records the top-up ask on the request and puts a follow-up Reminder on the PI's Today. */
  function requestBudgetTopUp(req, ev) {
    const a = actor();
    const d = budgetTopUpDraft(req, ev);
    const amount = (ev && ev.budget && ev.budget.shortfall) || 0;
    const r = save(Object.assign({}, req, { budgetTopUp: { amount, at: nowStamp(), by: a.name, agency: d.agency } }),
      'Reminder set to request ' + inr(amount) + ' more from ' + d.agency);
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'pi', forPiCode: r.piCode,
      title: 'Request additional budget from ' + d.agency,
      desc: (r.projectCode || '') + ' · about ' + inr(amount) + ' short for the posts in this hiring request',
      kind: 'hiring-budget', action: 'view'
    }));
    return r;
  }

  /* ---------- eligibility + ad text ---------- */
  function eligibilitySummary(post) {
    const e = post.eligibility || {};
    const parts = [];
    if (e.degree) {
      const disc = (e.disciplines || []).filter(Boolean);
      const discText = !disc.length ? '' : (disc.indexOf('Any discipline') !== -1 ? ' in any discipline'
        : ' in ' + (disc.length > 1 ? disc.slice(0, -1).join(', ') + ' or ' + disc[disc.length - 1] : disc[0]));
      parts.push(e.degree + discText);
    }
    if (e.marks !== '' && e.marks != null) parts.push('at least ' + Number(e.marks) + '% marks');
    if (e.experience !== '' && e.experience != null) {
      const y = Number(e.experience);
      parts.push(y === 0 ? 'freshers welcome' : y + ' year' + (y === 1 ? '' : 's') + ' experience' + (e.experienceNote ? ' in ' + e.experienceNote : ''));
    }
    if (e.maxAge !== '' && e.maxAge != null) parts.push('age up to ' + Number(e.maxAge) + ' years');
    return parts.length ? parts.join(', ') + '.' : '';
  }
  /** Phase 4: essential eligibility is structured; older records only had the free-text Requirements box. */
  function hasStructuredEligibility(post) {
    const e = (post && post.eligibility) || {};
    return !!(e.degree || (e.disciplines || []).length || (e.marks !== '' && e.marks != null) ||
      (e.experience !== '' && e.experience != null) || (e.maxAge !== '' && e.maxAge != null));
  }

  /* Requirements (2026-11-10, user): the PI types one free-text Requirements box per post; in the real system an
     AI step turns it into the advertisement's qualification lines. The prototype stands in for that with a small
     reader that pulls out the screening hard line — lowest degree named, disciplines, years — so Scrutiny's
     eligibility flags keep working. Shown back under the box so the PI can see what screening will check. */
  const DISCIPLINE_ALIASES = {
    'any discipline': 'Any discipline', 'any branch': 'Any discipline', 'any stream': 'Any discipline',
    // Only unambiguous short forms — "it", "computer", "design" are ordinary words in a requirements line.
    'cse': 'Computer Science', 'cs': 'Computer Science',
    'ece': 'Electronics', 'eee': 'Electrical Engineering', 'electrical': 'Electrical Engineering',
    'mechanical': 'Mechanical Engineering', 'civil': 'Civil Engineering', 'chemical': 'Chemical Engineering',
    'maths': 'Mathematics', 'biotech': 'Biotechnology', 'environmental science': 'Environmental Science'
  };
  function readRequirements(text) {
    const t = ' ' + String(text || '').toLowerCase() + ' ';
    const found = [];
    if (/ph\.?\s?d|doctora/.test(t)) found.push('PhD');
    // "B.E" / "M.E" need the dot, so the words "be" / "me" don't count; "postgraduate" isn't "graduate".
    if (/master|m\.?\s?tech|\bm\.\s?e\b|m\.?\s?sc\b|m\.?\s?des\b|\bmba\b|post\s?-?grad|\bpg\b/.test(t)) found.push("Master's");
    if (/bachelor|b\.?\s?tech|\bb\.\s?e\b|b\.?\s?sc\b|b\.?\s?des\b|b\.?\s?com\b|\bbca\b|(?<!post\s?-?)\bgraduate/.test(t)) found.push("Bachelor's");
    if (/diploma/.test(t)) found.push('Diploma');
    // Minimum = the lowest degree named ("B.Tech or M.Tech" → Bachelor's).
    const degree = found.length ? DEGREES[Math.min.apply(null, found.map((d) => DEGREES.indexOf(d)))] : '';
    const disciplines = [];
    DISCIPLINES.forEach((d) => { if (d !== 'Any discipline' && t.indexOf(d.toLowerCase()) !== -1) disciplines.push(d); });
    Object.keys(DISCIPLINE_ALIASES).forEach((k) => {
      const d = DISCIPLINE_ALIASES[k];
      if (new RegExp('[^a-z]' + k.replace(/ /g, '\\s+') + '[^a-z]').test(t) && disciplines.indexOf(d) === -1) {
        disciplines.push(d);
      }
    });
    const any = disciplines.indexOf('Any discipline') !== -1;
    const yrs = t.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/);
    const experience = yrs ? String(Number(yrs[1])) : (/fresher/.test(t) ? '0' : '');
    return { degree, disciplines: any ? ['Any discipline'] : disciplines, experience, experienceNote: '' };
  }
  /** Re-derive a post's screening line from its Requirements text. */
  function applyRequirements(post) {
    post.eligibility = readRequirements(post.requirements);
    return post;
  }

  /** General job description (request) + this post's role details. Older records kept the JD on each post. */
  function postJobText(req, p) {
    const parts = [req.jobDescription || p.jobDescription || '', p.roleDetails || ''].map((x) => String(x).trim()).filter(Boolean);
    return parts.join('\n\n');
  }

  /** Role details are asked only when the request has more than one designation. */
  function multiDesignation(req) {
    return new Set((req.posts || []).map((p) => p.grade).filter(Boolean)).size > 1;
  }

  function generateAdText(req, adNumber) {
    const project = S().findById('projects', req.projectId) || {};
    const lines = [
      'INDIAN INSTITUTE OF TECHNOLOGY BOMBAY',
      'Industrial Research & Consultancy Centre',
      '',
      'Advertisement No. ' + (adNumber || '(assigned on publishing)'),
      '',
      'Applications are invited for the following temporary project position(s) under the project "' +
        (req.projectTitle || project.title || '') + '" (' + (req.projectCode || '') + '), Principal Investigator: ' + (req.pi || '') + '.',
      ''
    ];
    if (project.brief) {
      lines.push('About the project:', project.brief, '');
    }
    if (req.jobDescription) lines.push('Job description:', req.jobDescription, '');
    const allow = req.allowances || [];
    (req.posts || []).filter((p) => !p.withdrawn).forEach((p, i) => {
      const d = designation(p.grade) || { title: 'Position' };
      const m = monthlyRange(p.grade, allow);
      lines.push('Post ' + (i + 1) + (p.jobRef ? ' (Job ref. ' + p.jobRef + ')' : '') + ': ' + d.title + ' — ' +
        (Number(p.count) || 1) + ' position' + ((Number(p.count) || 1) === 1 ? '' : 's') + ', ' + durationLabel(p, req.type));
      if (p.roleDetails) lines.push('Role details: ' + p.roleDetails);
      else if (!req.jobDescription && p.jobDescription) lines.push('Job profile: ' + p.jobDescription); // pre-2026-11-10 records
      if (hasStructuredEligibility(p) || !p.requirements) {
        const ess = eligibilitySummary(p);
        if (ess) lines.push('Essential qualifications: ' + ess);
        if (p.skills) lines.push('Skills needed: ' + p.skills);
        if (p.desirable) lines.push('Desirable qualifications: ' + p.desirable);
      } else {
        lines.push('Requirements: ' + p.requirements); // pre-Phase-4 records: one free-text box
      }
      lines.push('Consolidated salary: ' + inrRange(m) + ' per month, depending on qualifications and experience.');
      lines.push('');
    });
    const s = req.settings || {};
    lines.push('Last date for applications: ' + fmtKey(s.deadline));
    lines.push('Documents to upload: CV' + ((s.docs || []).length ? ', ' + s.docs.join(', ') : '') + '.');
    lines.push('');
    lines.push('General information:');
    lines.push('• The posts are temporary and co-terminus with the project.');
    lines.push('• The selection committee may offer a lower or higher designation or salary depending on qualifications and experience.');
    lines.push('• Only shortlisted candidates will be called for the test / interview.');
    lines.push('');
    lines.push('Queries: ' + (s.contact || DEFAULT_CONTACT));
    return lines.join('\n');
  }

  /* ---------- record shape ---------- */
  function nextNumber(prefix, collection, field) {
    const year = new Date().getFullYear();
    const n = (S().list(collection) || []).filter((r) => String(r[field] || '').indexOf(prefix + year + '/') === 0).length + 1;
    return prefix + year + '/' + String(n).padStart(3, '0');
  }

  function newPost(type) {
    return {
      id: 'post-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      grade: '', months: 12, count: 1,
      roleDetails: '', requirements: '', skills: '', desirable: '',
      eligibility: { degree: '', disciplines: [], marks: '', experience: '', experienceNote: '', maxAge: '' },
      candidates: type === 'adhoc' ? [{ name: '', cv: '' }] : []
    };
  }

  function blankRequest(project, opts) {
    const s = S().getSession() || {};
    const o = opts || {};
    const role = S().findRole(s.role) || {};
    const delegateOf = role.delegateOf || null;
    const id = 'hire-' + Date.now();
    return {
      id,
      reqNo: '',
      type: o.type || 'regular',
      projectId: project ? (project.id || project.code) : '',
      projectCode: project ? project.code : '',
      projectTitle: project ? project.title : '',
      projectLocked: !!o.locked,
      jobDescription: '', // general, for every post (2026-11-10); posts carry roleDetails
      piCode: delegateOf ? delegateOf.code : (project ? project.piCode : s.code),
      pi: delegateOf ? delegateOf.name : (project ? project.pi : s.name),
      dept: (project && project.dept) || s.dept || '',
      allowances: project ? projectAllowances(project) : [],
      posts: [newPost(o.type || 'regular')],
      settings: { deadline: addDays(todayKey(), DEFAULT_APPLICATION_DAYS), docs: [], contact: DEFAULT_CONTACT },
      priorApproval: '',
      proceedReason: '',
      status: 'Draft',
      statusLabel: 'Draft',
      pendingWith: null,
      createdBy: { name: s.name || '', role: s.role || '', code: s.code || '' },
      createdAt: nowStamp(),
      history: [],
      commentLog: []
    };
  }

  function save(req, historyLine) {
    const r = Object.assign({}, req, { updatedAt: new Date().toISOString() });
    // Status trail (Phase 4): when each status began — days pending and the advertisement window's trail read it.
    const prev = S().findById('hiringRequests', r.id);
    const label = r.statusLabel === 'Returned' ? 'Returned' : r.status;
    const trail = (prev && prev.statusTrail) || r.statusTrail || [];
    const last = trail[trail.length - 1];
    r.statusTrail = last && last.status === label ? trail : trail.concat([{ status: label, at: todayKey() }]);
    if (historyLine) r.history = (r.history || []).concat([historyLine + ' — ' + actor().name + ', ' + nowStamp()]);
    S().upsert('hiringRequests', r);
    return S().findById('hiringRequests', r.id);
  }

  function reminderBase(req) {
    return { hiringId: req.id, staffId: undefined };
  }

  function postsSummary(req) {
    const live = (req.posts || []).filter((p) => !p.withdrawn && designation(p.grade));
    const n = live.reduce((s, p) => s + (Number(p.count) || 1), 0);
    const titles = live.map((p) => designation(p.grade).title);
    const uniq = titles.filter((t, i) => titles.indexOf(t) === i);
    return n + ' position' + (n === 1 ? '' : 's') + (uniq.length ? ' · ' + uniq.join(', ') : '');
  }

  /* ---------- actions ---------- */
  function sendToPi(req) {
    const r = save(Object.assign({}, req, {
      status: 'Awaiting PI approval', statusLabel: 'Awaiting PI approval', pendingWith: 'pi',
      reqNo: req.reqNo || nextNumber('HR/', 'hiringRequests', 'reqNo'), returnComment: null, shortfall: shortfallSnapshot(req)
    }), 'Sent to PI for approval');
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'pi', forPiCode: r.piCode, title: 'Hiring request to approve',
      desc: postsSummary(r) + ' · ' + r.projectCode + ' · from ' + actor().name, kind: 'hiring-delegate', action: 'review'
    }));
    return r;
  }

  function submitToAdmin(req, lineOverride) {
    if (req.type === 'adhoc') return startAdhocSelection(req, lineOverride);
    // A pinned return comment is already in commentLog (returnWithComment) — just unpin it.
    const r = save(Object.assign({}, req, {
      status: 'Submitted', statusLabel: 'Submitted', pendingWith: 'admin',
      reqNo: req.reqNo || nextNumber('HR/', 'hiringRequests', 'reqNo'),
      submittedAt: nowStamp(), returnComment: null, commentLog: req.commentLog || [], shortfall: shortfallSnapshot(req)
    }), (lineOverride || 'Submitted to Admin') + (proceedReason(req) && shortfallSnapshot(req) ? ' — proceeded anyway: ' + proceedReason(req) : ''));
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'admin', title: r.type === 'adhoc' ? 'Adhoc hiring request (89 days)' : 'Hiring request — prepare advertisement',
      desc: postsSummary(r) + ' · ' + r.projectCode + ' · from ' + r.pi + (r.shortfall ? ' · proceeded with a shortfall' : ''), kind: 'hiring-submitted', action: 'review'
    }));
    return r;
  }

  /** Adhoc (89 days): no advertisement or scrutiny — the request opens the Selection window. */
  function startAdhocSelection(req, lineOverride) {
    const r = save(Object.assign({}, req, {
      status: 'Selection', statusLabel: 'Selection', pendingWith: 'pi',
      reqNo: req.reqNo || nextNumber('HR/', 'hiringRequests', 'reqNo'),
      submittedAt: nowStamp(), returnComment: null, commentLog: req.commentLog || [], shortfall: shortfallSnapshot(req)
    }), (lineOverride || 'Submitted') + ' — Selection window open (Adhoc)');
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'pi', forPiCode: r.piCode, title: 'Set up the selection committee',
      desc: postsSummary(r) + ' · ' + r.projectCode + ' · Adhoc (89 days)', kind: 'hiring-selection', action: 'review'
    }));
    return r;
  }

  function approveAndSubmit(req, remarks) {
    let log = req.commentLog || [];
    if (remarks && String(remarks).trim()) log = log.concat([{ by: actor().name, role: actor().role, text: String(remarks).trim(), at: nowStamp() }]);
    const r = submitToAdmin(Object.assign({}, req, { commentLog: log, approvedBy: actor().name }), 'Approved by PI and submitted to Admin');
    if (r.createdBy && r.createdBy.role === 'staff') {
      S().addReminder(Object.assign(reminderBase(r), {
        forRole: 'staff', title: 'PI approved your hiring request', desc: postsSummary(r) + ' · now with Admin', kind: 'hiring-approved', action: 'view'
      }));
    }
    return r;
  }

  /** PI returns a delegate's draft, or Admin returns a submitted request. Comment pinned on top. */
  function returnWithComment(req, text) {
    const a = actor();
    const comment = { by: a.name, role: a.role, text: String(text || '').trim(), at: nowStamp() };
    const r = save(Object.assign({}, req, {
      status: 'Draft', statusLabel: 'Returned', pendingWith: null, returnComment: comment,
      commentLog: (req.commentLog || []).concat([comment])
    }), 'Returned by ' + (a.role === 'admin' ? 'Admin' : 'PI'));
    if (a.role === 'admin') {
      S().addReminder(Object.assign(reminderBase(r), {
        forRole: 'pi', forPiCode: r.piCode, title: 'Admin returned your hiring request', desc: comment.text, kind: 'hiring-returned', action: 'review'
      }));
    }
    if (r.createdBy && r.createdBy.role === 'staff') {
      S().addReminder(Object.assign(reminderBase(r), {
        forRole: 'staff', title: 'Hiring request returned', desc: comment.text, kind: 'hiring-returned', action: 'review'
      }));
    }
    return r;
  }

  function adminSaveAd(req, text) {
    return save(Object.assign({}, req, {
      status: 'With Admin', statusLabel: 'With Admin', pendingWith: 'admin',
      ad: Object.assign({}, req.ad, { draftText: text })
    }), req.status === 'With Admin' ? null : 'Admin started preparing the advertisement');
  }

  function publish(req, text) {
    const adNumber = nextNumber('IITB/IRCC/ADV/', 'hiringRequests', 'adNumberField');
    const posts = (req.posts || []).map((p, i) => Object.assign({}, p, { jobRef: adNumber + '/P' + (i + 1) }));
    const withRefs = Object.assign({}, req, { posts });
    const finalText = text && String(text).trim() ? String(text) : generateAdText(withRefs, adNumber);
    const adText = finalText.replace('(assigned on publishing)', adNumber);
    const postingIds = [];
    posts.forEach((p) => {
      const d = designation(p.grade) || { title: 'Position' };
      const pid = 'posting-' + req.id + '-' + p.id;
      postingIds.push(pid);
      S().upsert('staff', {
        id: pid,
        kind: 'posting',
        hiringRequestId: req.id,
        hiringPostId: p.id,
        empCode: p.jobRef,
        name: d.title + ' (open posting)',
        designation: d.title,
        grade: p.grade,
        department: req.dept,
        project: req.projectTitle,
        projectCode: req.projectCode,
        projectTitle: req.projectTitle,
        pi: req.pi,
        piCode: req.piCode,
        hiringType: 'Regular',
        posts: Number(p.count) || 1,
        duration: durationLabel(p, 'regular'),
        jobDescription: postJobText(req, p),
        qualification: hasStructuredEligibility(p) || !p.requirements
          ? (eligibilitySummary(p) + (p.desirable ? ' Desirable: ' + p.desirable : '')).trim()
          : p.requirements,
        adText,
        adNumber,
        closesAt: fmtKey(req.settings && req.settings.deadline),
        status: 'Advertised',
        statusLabel: 'Advertised',
        pendingWith: null,
        submittedAt: nowStamp(),
        history: ['Published by Admin — ' + adNumber]
      });
    });
    const r = save(Object.assign({}, withRefs, {
      status: 'Advertised', statusLabel: 'Advertised', pendingWith: null,
      adNumberField: adNumber,
      ad: Object.assign({}, req.ad, { number: adNumber, text: adText, draftText: null, publishedAt: nowStamp(), postingIds, changeRequests: (req.ad && req.ad.changeRequests) || [] })
    }), 'Advertisement ' + adNumber + ' published');
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'pi', forPiCode: r.piCode, title: 'Advertisement published', desc: adNumber + ' · ' + postsSummary(r) + ' · closes ' + fmtKey(r.settings.deadline), kind: 'hiring-published', action: 'view'
    }));
    const posting = S().findById('staff', postingIds[0]);
    if (posting && S().postingMatchesDesiredField(posting, S().getCandidateProfile().desiredField)) {
      S().addReminder({ forRole: 'candidate', staffId: posting.id, title: 'New posting in your field', desc: posting.designation + ' · ' + posting.projectTitle, kind: 'ad-published', action: 'view' });
    }
    return r;
  }

  function requestChange(req, change) {
    const a = actor();
    const cr = Object.assign({ id: 'chg-' + Date.now(), status: 'open', by: a.name, at: nowStamp() }, change);
    const ad = Object.assign({}, req.ad, { changeRequests: ((req.ad && req.ad.changeRequests) || []).concat([cr]) });
    const label = cr.kind === 'extend' ? 'extend the deadline to ' + fmtKey(cr.newDeadline)
      : cr.kind === 'withdraw' ? 'withdraw ' + postLabel(req, cr.postId) : 'correct the wording';
    const r = save(Object.assign({}, req, { ad }), 'PI asked Admin to ' + label);
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'admin', title: 'Advertisement change requested', desc: (r.ad.number || '') + ' · ' + label, kind: 'hiring-change', action: 'review'
    }));
    return r;
  }

  function postLabel(req, postId) {
    const i = (req.posts || []).findIndex((p) => p.id === postId);
    if (i < 0) return 'a post';
    const d = designation(req.posts[i].grade);
    return 'Post ' + (i + 1) + (d ? ' (' + d.title + ')' : '');
  }

  /** Admin applies or declines a PI change request. Wording: Admin passes the corrected text. */
  function decideChange(req, changeId, decision, opts) {
    const o = opts || {};
    const changes = ((req.ad && req.ad.changeRequests) || []).map((c) => Object.assign({}, c));
    const cr = changes.find((c) => c.id === changeId);
    if (!cr || cr.status !== 'open') return req;
    cr.status = decision === 'apply' ? 'applied' : 'declined';
    cr.decidedAt = nowStamp();
    cr.decisionNote = o.note || '';
    let next = Object.assign({}, req, { ad: Object.assign({}, req.ad, { changeRequests: changes }) });
    let line = '';
    if (decision === 'apply') {
      if (cr.kind === 'extend') {
        next.settings = Object.assign({}, next.settings, { deadline: cr.newDeadline });
        if (next.status === 'Closed') { next.status = 'Advertised'; next.statusLabel = 'Advertised'; }
        (next.ad.postingIds || []).forEach((pid) => {
          const p = S().findById('staff', pid);
          if (p && !/withdrawn/i.test(p.status || '')) S().upsert('staff', Object.assign({}, p, { closesAt: fmtKey(cr.newDeadline), status: 'Advertised', statusLabel: 'Advertised' }));
        });
        line = 'Deadline extended to ' + fmtKey(cr.newDeadline);
      } else if (cr.kind === 'withdraw') {
        next.posts = (next.posts || []).map((p) => p.id === cr.postId ? Object.assign({}, p, { withdrawn: true, withdrawReason: cr.reason }) : p);
        const pid = (next.ad.postingIds || []).find((id) => { const p = S().findById('staff', id); return p && p.hiringPostId === cr.postId; });
        if (pid) { const p = S().findById('staff', pid); S().upsert('staff', Object.assign({}, p, { status: 'Withdrawn', statusLabel: 'Withdrawn' })); }
        if (next.posts.every((p) => p.withdrawn)) { next.status = 'Withdrawn'; next.statusLabel = 'Withdrawn'; }
        line = postLabel(req, cr.postId) + ' withdrawn';
      } else {
        line = 'Advertisement wording corrected';
      }
      if (o.text) {
        next.ad.text = o.text;
        (next.ad.postingIds || []).forEach((pid) => {
          const p = S().findById('staff', pid);
          if (p) S().upsert('staff', Object.assign({}, p, { adText: o.text }));
        });
      }
    } else {
      line = 'Admin declined a change request';
    }
    const r = save(next, line);
    S().addReminder(Object.assign(reminderBase(r), {
      forRole: 'pi', forPiCode: r.piCode, title: decision === 'apply' ? 'Advertisement change applied' : 'Advertisement change declined',
      desc: line + (o.note ? ' · ' + o.note : ''), kind: 'hiring-change-decided', action: 'view'
    }));
    return r;
  }

  /** Prototype tool — move the deadline to yesterday so the sweep closes it. */
  function simulateDeadlinePassed(req) {
    const r = save(Object.assign({}, req, { settings: Object.assign({}, req.settings, { deadline: addDays(todayKey(), -1) }) }), 'Prototype tool: deadline moved to yesterday');
    S().sweepHiringDeadlines();
    return S().findById('hiringRequests', r.id);
  }

  function applicationsByPost(req) {
    const apps = S().list('applications') || [];
    const out = {};
    (req.ad && req.ad.postingIds || []).forEach((pid) => {
      const p = S().findById('staff', pid);
      if (p) out[p.hiringPostId] = apps.filter((a) => a.postingId === pid).length;
    });
    return out;
  }

  /** The stage windows for the strip at the top of each hiring page. */
  function windowsFor(req) {
    const st = req ? req.status : 'Draft';
    const id = req ? encodeURIComponent(req.id) : '';
    const submitted = ['Submitted', 'With Admin', 'Advertised', 'Closed', 'Withdrawn'].indexOf(st) !== -1;
    if (!req || req.type === 'adhoc') {
      return [
        { key: 'request', label: 'Hiring request', href: req ? MyIITB.ROOT + 'drona/hiring/request/?id=' + id : null, state: submitted ? 'done' : 'current' },
        { key: 'selection', label: 'Selection', state: 'locked', note: submitted ? 'Next phase — not built yet' : 'Opens after the request is submitted' },
        { key: 'report', label: 'Report, compliance and sign-off', state: 'locked', note: 'Opens after selection' }
      ];
    }
    const live = st === 'Advertised' || st === 'Closed' || st === 'Withdrawn';
    return [
      { key: 'request', label: 'Hiring request', href: MyIITB.ROOT + 'drona/hiring/request/?id=' + id, state: submitted ? 'done' : 'current' },
      { key: 'ad', label: 'Advertisement', href: submitted ? MyIITB.ROOT + 'drona/hiring/advertisement/?id=' + id : null, state: !submitted ? 'locked' : (st === 'Closed' ? 'done' : 'current'), note: submitted ? '' : 'Opens after the request is submitted' },
      { key: 'scrutiny', label: 'Scrutiny', state: 'locked', note: st === 'Closed' ? 'Next phase — not built yet' : 'Opens at the deadline' },
      { key: 'selection', label: 'Selection', state: 'locked', note: 'Opens after scrutiny' },
      { key: 'report', label: 'Report and sign-off', state: 'locked', note: 'Opens after selection' }
    ].map((w) => (live && w.key === 'request') ? Object.assign(w, { state: 'done' }) : w);
  }

  /** Which window a dashboard row should open for this viewer. */
  function windowHref(req) { return S().hiringWindowHref(req); }

  /** Delegation: is the current session allowed to draft for this PI? */
  function sessionDelegateOf() {
    const s = S().getSession() || {};
    const role = S().findRole(s.role) || {};
    return role.delegateOf || null;
  }

  /** Status-badge colour key for UI.statusBadge (label stays the hiring status). */
  function badgeKey(r) {
    if (!r) return 'draft';
    if (r.status === 'Advertised') return 'active';
    if (r.statusLabel === 'Returned') return 'clarification';
    if (['Awaiting PI approval', 'Submitted', 'With Admin', 'Scrutiny', 'Shortlist with Admin', 'Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(r.status) !== -1) return 'pending';
    return 'draft';
  }

  MyIITB.Hiring = {
    DESIGNATIONS, ALLOWANCES, REGULAR_DURATIONS, ADHOC_DAYS, MIN_APPLICATION_DAYS, DEFAULT_APPLICATION_DAYS,
    MAX_COUNT, DEGREES, DISCIPLINES, TESTS, OPTIONAL_DOCS, DEFAULT_CONTACT,
    inr, inrRange, fmtKey, addDays, todayKey, daysBetween,
    designation, projectAllowances, normsLabel, needsPriorApproval, projectEndKey, projectBlock, mouSigned,
    linkedMou, hiringClause, hiringGate,
    durationFits, durationLabel, monthlyRange, postCost, evaluate, eligibilitySummary, generateAdText,
    newPost, blankRequest, save, postsSummary, proceedReason, offerHold, shortfallSnapshot, syncShortfall, holdLineHtml,
    canDeleteDraft, deleteDraft, hasStructuredEligibility, statusLineHtml, postLabel, postJobText, multiDesignation, readRequirements, applyRequirements,
    sendToPi, submitToAdmin, approveAndSubmit, returnWithComment, adminSaveAd, publish,
    requestChange, decideChange, simulateDeadlinePassed, applicationsByPost,
    windowsFor, windowHref, sessionDelegateOf, isOpen, badgeKey,
    budgetTopUpDraft, requestBudgetTopUp
  };
})(window);
