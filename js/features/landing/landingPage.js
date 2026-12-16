/**
 * Prototype V3 — landingPage.js
 * Role landing matching V2 PI Dashboard: top tabs + white tab halo,
 * Today / Faculty (etc.) grids. Tab set comes from cast.roles[].landingTabs.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  const ICONS = {
    calendar: '<svg class="icon" aria-hidden="true"><use href="#icon-calendar"></use></svg>',
    clock: '<svg class="icon" aria-hidden="true"><use href="#icon-clock"></use></svg>',
    list: '<svg class="icon" aria-hidden="true"><use href="#icon-list"></use></svg>',
    flask: '<svg class="icon" aria-hidden="true"><use href="#icon-flask"></use></svg>',
    people: '<svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>',
    balance: '<svg class="icon" aria-hidden="true"><use href="#icon-balance"></use></svg>',
    empty: '<svg class="icon" aria-hidden="true"><use href="#icon-empty"></use></svg>',
    // App icons match the left nav (2026-11-13, user): Projects briefcase, MOUs file-text, HR people;
    // an app with no icon in our sprite (IPR, Ethics, Internships) shows a plain square.
    briefcase: '<svg class="icon" aria-hidden="true"><use href="#icon-briefcase"></use></svg>',
    fileText: '<svg class="icon" aria-hidden="true"><use href="#icon-file-text"></use></svg>',
    missing: '<span class="icon icon-missing" aria-hidden="true" title="No icon yet"></span>'
  };

  let activeTab = 'Today';
  let currentRole = null;
  let currentRoleId = null;

  function firstName(role) {
    if (role.welcomeName) return role.welcomeName;
    const n = String(role.name || role.label || '').trim();
    return n.split(/\s+/)[0] || role.label;
  }

  function tabsFor(role) {
    return (role.landingTabs && role.landingTabs.length)
      ? role.landingTabs
      : ['Today', 'Campus', 'Employee', 'Faculty'];
  }

  function projectStats() {
    const session = MyIITB.State.getSession() || {};
    const projects = MyIITB.State.list('projects');
    const active = projects.filter((p) => p.status === 'active' || p.status === 'claim-funds');
    const sponsored = active.filter((p) => /sponsored/i.test(p.typeLabel || '')).length;
    const consultancy = active.filter((p) => /consult/i.test(p.typeLabel || '')).length;
    const mous = MyIITB.State.list('mous');
    const ipr = MyIITB.State.list('ipr');
    const staff = MyIITB.State.list('staff');
    const queue = MyIITB.State.pendingApprovals(session.role);
    const queueCount =
      (queue.projects || []).length +
      (queue.mous || []).length +
      (queue.ipr || []).length +
      (queue.staff || []).length;
    const reminders = MyIITB.State.remindersFor(session.role || 'pi', session.code);
    const coPiInvites = (session.role === 'copi' || session.role === 'pi')
      ? MyIITB.State.pendingCoPiInvites(session.code)
      : [];

    const dept = session.dept || '';
    const deptProjects = dept
      ? projects.filter((p) => (p.dept || '') === dept)
      : projects.slice();
    const allProjects = projects.slice();

    function parseMoney(v) {
      if (v == null || v === '' || v === '—') return 0;
      const n = Number(String(v).replace(/[^0-9.]/g, ''));
      return isNaN(n) ? 0 : n;
    }

    function portfolioMeta(list) {
      const running = list.filter((p) => p.status === 'active' || p.status === 'claim-funds');
      const pending = list.filter((p) =>
        p.status === 'pending' || p.status === 'awaiting-dean' || p.status === 'clarification'
      );
      const closed = list.filter((p) => p.status === 'rejected' || p.status === 'draft');
      const waitingHead = list.filter((p) => p.status === 'pending').length;
      const waitingDean = list.filter((p) => p.status === 'awaiting-dean').length;
      const pis = {};
      let allotted = 0;
      let balance = 0;
      list.forEach((p) => {
        const key = p.piCode || p.pi || '';
        if (key) pis[key] = true;
        allotted += parseMoney(p.allotted || p.total);
        if (p.status !== 'claim-funds') balance += parseMoney(p.balance); // unclaimed = nothing available yet
      });
      return {
        total: list.length,
        running: running.length,
        pending: pending.length,
        closed: closed.length,
        waitingHead,
        waitingDean,
        piCount: Object.keys(pis).length,
        sponsored: running.filter((p) => /sponsored/i.test(p.typeLabel || '')).length,
        consultancy: running.filter((p) => /consult/i.test(p.typeLabel || '')).length,
        allotted,
        balance
      };
    }

    function mouMeta(list) {
      const running = list.filter((m) => /active/i.test(m.status || ''));
      const pending = list.filter((m) => /waiting|received|signed by one/i.test(m.status || ''));
      const closed = list.filter((m) => /rejected|dormant/i.test(m.status || ''));
      return {
        total: list.length,
        running: running.length,
        pending: pending.length,
        closed: closed.length
      };
    }

    return {
      activeCount: active.length,
      sponsored,
      consultancy,
      mouCount: mous.length,
      iprCount: ipr.length,
      staffPending: staff.filter((s) =>
        s.kind !== 'member' && s.pendingWith === 'admin'
      ).length,
      openAds: MyIITB.State.advertisedPostings
        ? MyIITB.State.advertisedPostings()
        : staff.filter((s) =>
          s.kind === 'posting' &&
          /regular/i.test(s.hiringType || '') &&
          /advertised/i.test(s.status || '')
        ),
      myApplications: MyIITB.State.applicationsForCandidate
        ? MyIITB.State.applicationsForCandidate()
        : MyIITB.State.list('applications'),
      candidateProfile: MyIITB.State.getCandidateProfile
        ? MyIITB.State.getCandidateProfile()
        : {},
      queue,
      queueCount,
      reminders,
      coPiInvites,
      coPiInviteCount: coPiInvites.length,
      dept: session.dept || '',
      deptPortfolio: portfolioMeta(deptProjects),
      institutePortfolio: portfolioMeta(allProjects),
      mouPortfolio: mouMeta(mous),
      iprPending: ipr.filter((i) => /dean|pending|review/i.test(i.status || '')).length
    };
  }

  function formatInrShort(n) {
    if (!n) return '';
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(1).replace(/\.0$/, '') + ' Cr';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }

  /** Mirror dashboardRenderer.defaultHubView — landings do not load dashboardRenderer.js. */
  function defaultHubViewForRole(role) {
    if (role === 'mou') return 'mous';
    if (role === 'admin') return 'team';
    if (role === 'accounts-ircc' || role === 'accounts-dealing') return 'projects';
    return 'projects';
  }

  /** Desk card: metric + View + optional New requests (same href; New vanishes when count is 0). */
  function deskCardHtml(opts) {
    const UI = MyIITB.UI;
    const href = opts.href || '#';
    const newCount = Number(opts.newCount) || 0;
    const newRow = newCount > 0
      ? listRow(
          (opts.newLabel || 'New requests') + ' · ' + newCount,
          opts.newSub || 'Same list — items waiting on you',
          opts.newHref || href, null,
          opts.newAction ? { actionLabel: opts.newAction } : {}
        )
      : '';
    return `
      <section class="card std-card desk-card">
        <div class="card-header">${cardIcon(opts.icon || ICONS.flask)}<div class="card-title">${UI.escapeHtml(opts.title)}</div></div>
        <div class="card-body">
          <div class="desk-metric">
            <p class="desk-metric-value">${UI.escapeHtml(String(opts.metric || '0'))}</p>
            <p class="desk-metric-sub">${UI.escapeHtml(opts.metricSub || '')}</p>
          </div>
          ${listRow(opts.viewLabel || 'View', opts.viewSub || 'Open full list', href, null, opts.viewAction ? { actionLabel: opts.viewAction } : {})}
          ${newRow}
        </div>
      </section>`;
  }

  function positionTabHalo() {
    const tabsNav = document.getElementById('roleTabs');
    const tabHalo = document.getElementById('tabHalo');
    if (!tabsNav || !tabHalo) return;
    const activeEl = tabsNav.querySelector('.tab.active');
    if (!activeEl) {
      tabHalo.style.opacity = '0';
      return;
    }
    const navRect = tabsNav.getBoundingClientRect();
    const tabRect = activeEl.getBoundingClientRect();
    // Halo overhangs the tab by --space-2 (8 draft px) each side; read in px so it
    // tracks the fluid root.
    const pad = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5;
    tabHalo.style.left = (tabRect.left - navRect.left - pad) + 'px';
    tabHalo.style.width = (tabRect.width + pad * 2) + 'px';
    tabHalo.style.opacity = '1';
  }

  function activateTab(name) {
    activeTab = name;
    const tabsNav = document.getElementById('roleTabs');
    if (tabsNav) {
      tabsNav.querySelectorAll('.tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.tab === name);
      });
    }
    const title = document.getElementById('pageTitle');
    if (title && currentRole) {
      title.textContent = name === 'Today'
        ? `Welcome ${firstName(currentRole)}!`
        : name;
    }
    document.querySelectorAll('.landing-grid').forEach((grid) => {
      grid.hidden = grid.dataset.tab !== name;
    });
    const empty = document.getElementById('emptyState');
    const hasGrid = !!document.querySelector('.landing-grid[data-tab="' + name.replace(/"/g, '') + '"]');
    if (empty) {
      empty.hidden = hasGrid;
      const text = document.getElementById('emptyStateText');
      if (text) text.textContent = `${name} hasn't been designed for this role yet.`;
    }
    requestAnimationFrame(positionTabHalo);
  }

  function cardIcon(svg) {
    return `<div class="card-icon">${svg}</div>`;
  }

  /* One leave request waiting (2026-11-18, user — Figma "Desktop 16"): Approve and Reject right on the card.
     Approve decides here; Reject opens the staff page with the reason box open (a reason is required).
     Two or more requests → one View button instead. */
  function leaveDecideHtml(d) {
    const UI = MyIITB.UI;
    const rejectHref = MyIITB.ROOT + 'drona/attendance/pi-staff/?id=' + encodeURIComponent(d.staffId) + '&reject=' + encodeURIComponent(d.reqId);
    // Figma "Desktop 16" To Do: Reject (grey outline, ×) first, then the filled button (✓) — same width.
    return `<div class="card-decide">
      <a class="btn-reject" href="${UI.escapeHtml(rejectHref)}">Reject</a>
      <button type="button" class="btn-accept" data-leave-approve="${UI.escapeHtml(d.reqId)}" data-staff-id="${UI.escapeHtml(d.staffId)}">Approve</button>
    </div>`;
  }
  if (!window.__leaveDecideBound) {
    window.__leaveDecideBound = true;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-leave-approve]');
      if (!b) return;
      e.preventDefault();
      const S = MyIITB.State;
      if (S && S.decideLeaveRequest) S.decideLeaveRequest(b.dataset.staffId, b.dataset.leaveApprove, 'approved', '');
      if (currentRole) render(currentRole);
    });
  }

  /* Applet buttons = one verb + an icon (2026-11-18, user) — map lives in UI.verbHtml (uiComponents.js). */
  const verbHtml = (label) => MyIITB.UI.verbHtml(label);

  function listRow(title, sub, href, gotoTab, options) {
    const UI = MyIITB.UI;
    const opts = options || {};
    const tabAttr = gotoTab
      ? ` data-goto-tab="${UI.escapeHtml(gotoTab)}"`
      : '';
    // openProject / openKind+openId: open that exact record (bound in bindLanding like Reminder buttons).
    const openAttr = opts.openProject
      ? ` data-open-project="${UI.escapeHtml(opts.openProject)}"`
      : opts.openKind ? ` data-open-kind="${UI.escapeHtml(opts.openKind)}" data-open-id="${UI.escapeHtml(opts.openId || '')}"` : '';
    const readAttr = (opts.readId ? ` data-read-id="${UI.escapeHtml(opts.readId)}"` : '')
      + (opts.newTab ? ' target="_blank" rel="noopener"' : '');   // an outside site (Pragati) opens in a new tab
    // Reminder / update (2026-11-20, user — Drona Desktop 16 "Reminders and Updates"): a short row, no button,
    // the whole row opens the record, and a status pill on the right says where it stands.
    if (opts.reminder) {
      // pillTone 'warn' = always yellow (chipHtml turns yellow blue when it isn't the viewer's move).
      const pill = !opts.pill ? ''
        : opts.pillTone === 'warn' ? '<span class="status-badge pending reminder-pill"><svg class="chip-icon chip-icon-warn" aria-hidden="true"><use href="#icon-alert-circle"></use></svg>' + UI.escapeHtml(opts.pill) + '</span>'
        : UI.chipHtml(opts.pillTone || 'info', opts.pill, 'reminder-pill');
      return `
      <a class="list-row reminder-row${opts.warn ? ' is-warn' : ''}" href="${UI.escapeHtml(href || '#')}"${tabAttr}${openAttr}${readAttr}>
        <div class="list-text">
          <p class="list-title">${UI.escapeHtml(title)}</p>
          ${sub ? `<p class="list-sub">${UI.escapeHtml(sub)}</p>` : ''}
        </div>
        ${pill}
      </a>`;
    }
    const action = opts.noAction
      ? ''
      : opts.leaveDecide ? leaveDecideHtml(opts.leaveDecide)
      // No yellow action buttons (2026-11-20, user): a warning sits in the card text, the button stays default teal.
      : `<a class="btn-pill${opts.quiet ? ' is-quiet' : ''}" href="${UI.escapeHtml(href || '#')}"${tabAttr}${openAttr}${readAttr}>${verbHtml(opts.actionLabel || 'View')}</a>`;
    // Drona to-do card (2026-11-20, user): opts.todoCard = text stacked (title · detail · date) and buttons under it.
    // Every row with a button is a card (2026-11-20, user: "match all cards") — To Do, Reminder, applets, desks.
    const card = opts.todoCard !== false && !opts.noAction;
    let subText = card && opts.detail != null ? opts.detail : sub;
    let dateText = opts.date;
    // No date given: the parts of the sub that are dates or day counts ("9 Dec 2026", "20 days", "by end of Thu")
    // move to the date line; the rest stays as the detail.
    if (card && dateText == null && sub) {
      const parts = String(sub).split(' · ');
      const isDate = (s) => /\b\d{1,2}[ –-]?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\b\d+ (days?|weeks?|months?)\b|\bby end of\b|\b(today|tomorrow|yesterday)\b/i.test(s);
      const d = parts.filter(isDate);
      if (d.length && d.length < parts.length) { subText = parts.filter((s) => !isDate(s)).join(' · '); dateText = d.join(' · '); }
    }
    return `
      <div class="list-row${card ? ' todo-card' : ''}">
        <div class="list-text">
          <p class="list-title">${UI.escapeHtml(title)}${opts.tag ? ` <span class="ph-tag">${UI.escapeHtml(opts.tag)}</span>` : ''}</p>
          ${subText || !card ? `<p class="list-sub${card && opts.quote ? ' is-quote' : ''}"${card && subText ? ` title="${UI.escapeHtml(subText)}"` : ''}>${UI.escapeHtml(subText)}</p>` : ''}
          ${card && dateText ? `<p class="list-date">${UI.escapeHtml(dateText)}</p>` : ''}
        </div>
        ${action}
      </div>`;
  }

  /** Which hiring window a reminder / To Do opens (mirrors MyIITB.Hiring.windowHref; landings
   * don't load hiringEngine.js). Admin and live ads → Advertisement window; else the request. */
  function hiringHref(id) {
    const r = MyIITB.State.findById('hiringRequests', id);
    if (!r) return MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(id);
    return MyIITB.State.hiringWindowHref(r, currentRoleId);
  }

  /* ---------- Today feed (2026-11-10, user) ----------
   * To Do  = your move (Review · Start · Request funds · Accept …) — clarifications sent back, approvals, decisions.
   * Reminder = reminders + updates together, ordered by how soon it matters (days left), then updates on
   *   your own records, then reports on others. Updates drop off once opened (markReminderRead).
   * Items come from the apps in the role's other tabs (Faculty cards, Employee FAR, approver queues,
   * store reminders) — each app builds its items once; its tab card and Today read the same list.
   * Entry rows (Hire new staff, Open hub) are never Today items. Under 5 → one row each; 5+ → chunk by type. */
  // FAR window — placeholder dates until the real calendar exists.
  // 1–10 Dec (user 16 Dec): outside the prototype's date, so the FAR and promotion To Dos stay off screen (sprint A6).
  const FAR_WINDOW = { opens: '2026-12-01', autoSubmits: '2026-12-10' };
  function protoToday() { return MyIITB.State.attendanceTodayKey ? MyIITB.State.attendanceTodayKey() : new Date().toISOString().slice(0, 10); }
  function inWindow(opens, closes) { const t = protoToday(); return t >= opens && t <= closes; }
  function farDateLabel(k) {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const a = String(k).split('-').map(Number);
    return a[2] + ' ' + M[a[1] - 1] + ' ' + a[0];
  }
  // Month in full, for the Apply sentence only (NAV-27, user 10 Dec).
  function longDateLabel(k) {
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const a = String(k).split('-').map(Number);
    return a[2] + ' ' + M[a[1] - 1] + ' ' + a[0];
  }
  function dayDiff(from, to) { return Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 864e5); }
  /** FAR reminder cadence: first 3 days of the window, then quiet, then the last 7 days (daily to the end). */
  function farItem() {
    if (['pi', 'copi', 'hod', 'dean'].indexOf(currentRoleId) === -1) return null;
    const today = MyIITB.State.attendanceTodayKey ? MyIITB.State.attendanceTodayKey() : new Date().toISOString().slice(0, 10);
    const sinceOpen = dayDiff(FAR_WINDOW.opens, today);
    const toClose = dayDiff(today, FAR_WINDOW.autoSubmits);
    if (sinceOpen < 0 || toClose < 0) return null;
    if (!(sinceOpen <= 2 || toClose <= 7)) return null;
    // To Do, not a reminder (user, 2026-11-16) — same rank as other To Do items, sorted by days left.
    return { bucket: 'todo', type: 'far', rank: 0, due: toClose, verb: 'Start',
      title: toClose <= 7 ? 'Self assessment auto-submits in ' + toClose + ' day' + (toClose === 1 ? '' : 's') : 'Faculty Self Assessment window is open',
      sub: 'Auto-submits on ' + farDateLabel(FAR_WINDOW.autoSubmits), href: MyIITB.ROOT + 'faculty-portal/?view=reports', opts: {} };
  }

  // Apply for promotion (NAV-27; AJ 7 Dec "should come in your to-do list", user 10 Dec "it has to be visible"):
  // a To Do for the whole window; Apply opens the Pragati portal in a new tab, as the Profile button does (LIST-27).
  // The application itself is made on Pragati, so the portal can't see it submitted (AJ review 10 Dec). Always
  // active, no date window (user, 10 Dec).
  // Who sees it (user, 10 Dec): the PI (Anirudha Joshi, a Professor) applies for a chair professorship; the Co-PI
  // (new faculty) for a promotion; the Head and the Dean see neither.
  const PROMOTION_WINDOW = { opens: '2026-12-01', closes: '2026-12-10' };   // shown only inside it (user 16 Dec)
  const PRAGATI_URL = 'https://pragati.iitb.ac.in/b/mlauth/';   // Pragati sign-in (user, 10 Dec)
  function promotionRow() {
    if (['pi', 'copi'].indexOf(currentRoleId) === -1) return null;
    if (!inWindow(PROMOTION_WINDOW.opens, PROMOTION_WINDOW.closes)) return null;
    // Same sentence as the Profile line (LIST-27, user 10 Dec); the button just says Apply.
    const what = currentRoleId === 'pi' ? 'Chair Professorship' : 'Promotion';
    return { title: 'You can apply for ' + what + ' till ' + longDateLabel(PROMOTION_WINDOW.closes), verb: 'Apply', sub: '',
      href: PRAGATI_URL };
  }
  function promotionItem() {
    const r = promotionRow();
    if (!r) return null;
    const today = MyIITB.State.attendanceTodayKey ? MyIITB.State.attendanceTodayKey() : new Date().toISOString().slice(0, 10);
    return { bucket: 'todo', type: 'promotion', rank: 0, due: dayDiff(today, PROMOTION_WINDOW.closes), verb: r.verb,
      title: r.title, sub: r.sub, href: r.href, opts: { newTab: true } };
  }

  /** Where a stored reminder opens (same routing the old Reminder card used). */
  function reminderTarget(r) {
    if (r.hiringId) return { href: hiringHref(r.hiringId), opts: {} };
    if (r.mouId) return { href: MyIITB.ROOT + 'drona/mous/?type=mou&id=' + encodeURIComponent(r.mouId), opts: { openKind: 'mou', openId: r.mouId } };
    if (r.projectId) return { href: MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(r.projectId), opts: { openProject: r.projectId } };
    if (r.staffId) return currentRoleId === 'candidate'
      ? { href: MyIITB.ROOT + 'careers/advertisement/?id=' + encodeURIComponent(r.staffId), opts: {} }
      : { href: MyIITB.ROOT + 'drona/staff/?id=' + encodeURIComponent(r.staffId), opts: { openKind: 'staff', openId: r.staffId } };
    if (r.iprId) return { href: MyIITB.ROOT + 'drona/mous/?type=ipr&id=' + encodeURIComponent(r.iprId), opts: { openKind: 'ipr', openId: r.iprId } };
    return { href: '#', opts: {} };
  }

  function todayFeed(stats) {
    const q = stats.queue || {};
    const items = [];
    const plural = (k, one) => k + ' ' + (k === 1 ? one : one + 's');
    const queued = {};
    const mark = (id) => { if (id) queued[id] = true; };
    const autoNote = currentRoleId === 'hod' ? ' · auto-approved in 3 days' : '';
    // Approver queues → To Do.
    (q.projects || []).forEach((p) => {
      mark(p.id); mark(p.code);
      const myCode = (MyIITB.State.getSession() || {}).code;
      const inv = MyIITB.State.coPiInviteFor(p, myCode);
      const invite = !!(inv && inv.status === 'invited');
      // Clarification round trip (Drona 4.2, 2026-11-22): the To Do names who asked / answered and quotes it.
      const c = p.clarify || {};
      const answeredBy = Array.isArray(c.asked) ? c.asked.filter((a) => a.answer) : [];
      const clarTitle = p.status === 'clarification' ? (c.from === 'dean' ? (c.fromWord || 'Dean') + ' R&D' : 'Head') + ' asked for clarification — ' + p.title
        : p.status === 'returned-to-hod' ? 'Dean asked for clarification — ' + p.title
        : answeredBy.length ? (answeredBy.length === 1 ? answeredBy[0].name + ' answered' : 'Answers to') + ' your question — ' + p.title
        : c.answer ? (c.answeredBy === 'hod' ? 'Head' : 'PI') + ' answered your question — ' + p.title : '';
      // B3 / B5 (2026-11-24, user): body = who said what, one line; date line = both day counts.
      const asker = c.from === 'dean' ? (c.fromWord || 'Dean') + ' R&D' : 'Head';
      const clarSub = p.status === 'clarification' || p.status === 'returned-to-hod' ? asker + ' asked: ' + (c.question || '')
        : answeredBy.length ? answeredBy.map((a) => a.name + ' replied: ' + a.answer).join(' · ')
        : c.answer ? (c.answeredBy === 'hod' ? 'Head' : (p.pi || 'PI')) + ' replied: ' + c.answer : '';
      // Sprint 15 Dec A2–A4 (user R3-3/4, R3-9–11, R3-15): "Co-PI invite received" / "<title> awaiting approval",
      // "<Type> project by Prof <PI>", date line "Received on <date> (<n> days ago)" (+ the Head's auto-approval).
      const days = MyIITB.State.projectDaysLine(p) + (clarTitle || invite ? '' : autoNote);
      const byLine = (p.typeLabel || 'Project').replace(/ project$/i, '') + ' project by Prof ' + String(p.pi || '').replace(/^Prof\.? /, '');
      items.push({ bucket: 'todo', type: invite ? 'invite' : clarTitle ? 'q-clarify' : 'q-project', rank: 0,
        verb: invite ? 'View' : p.status === 'clarification' ? 'Reply' : 'Review', groupVerb: invite ? 'View' : 'Review', name: p.title,
        title: invite ? 'Co-PI invite received' : clarTitle || p.title + ' awaiting approval',
        sub: invite ? inviteSub(p, inv) : clarSub || byLine,
        href: MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(p.id || p.code), opts: { openProject: p.id || p.code, date: days || undefined },
        groupTitle: (k) => invite ? plural(k, 'co-PI invite') + ' received' : clarTitle ? plural(k, 'clarification') + ' on projects' : plural(k, 'new project') + ' awaiting approval', groupHref: MyIITB.ROOT + 'drona/?view=projects' });
    });
    // Projects held at Dean until their MOU is signed (2026-11-10) — the MOU that holds one up goes first.
    const State = MyIITB.State;
    const short = (t) => { const s = String(t || ''); const i = s.lastIndexOf(' — '); return i > 0 ? s.slice(i + 3) : s; };
    // Accepted, waiting for the MOU (Drona 5.2, 2026-11-22): approved on their own once the signed MOU is uploaded.
    const heldProjects = (State.list('projects') || []).filter((p) => p.status === 'dean-accepted');
    const heldBy = (m) => heldProjects.find((p) => String(p.mouStatus || '').indexOf(m.code || '@') !== -1 ||
      (m.projectCode && (m.projectCode === p.code || m.projectCode === p.id)));
    // MOU rows name the move (2026-11-16): the MOU team uploads the copies and marks the signatures.
    const mouStageOf = (m) => (State.mouStage ? State.mouStage(m) : '');
    const mouVerb = (m) => {
      const st = mouStageOf(m);
      if (st === 'dean') return 'View'; // signing is marked in the MOU's version row (2026-11-23)
      if (st === 'signed') return currentRoleId === 'mou' ? 'Upload' : 'View';
      if (st === 'pi') return 'Reply';
      if (st === 'team' && currentRoleId === 'mou') return m.mouMember && m.mouMember.name ? 'Check' : 'Assign';
      return 'View';
    };
    const mouTitlePrefix = (m) => {
      const st = mouStageOf(m);
      if (st === 'signed' && currentRoleId === 'mou') return 'Upload the final MOU — ';
      if (currentRoleId === 'mou' && !(m.mouMember && m.mouMember.name)) return 'To assign — ';
      return 'MOU — ';
    };
    (q.mous || []).forEach((m) => {
      // The Dean has no move on an MOU (MOU-22, user 9 Dec): he signs the paper copy, so no "To sign" To Do.
      if (currentRoleId === 'dean') return;
      // A Draft is the PI's "Submit the MOU" To Do, below (MOU-1, user 10 Dec).
      if (State.mouIsDraft && State.mouIsDraft(m)) return;
      mark(m.id);
      const held = heldBy(m);
      items.push(held
        ? { bucket: 'todo', type: 'q-mou-held', warn: true, rank: 0, due: -1, name: short(m.title || m.code),
          verb: 'View', groupVerb: 'View',
          verb: mouVerb(m), groupVerb: 'View',
          title: mouTitlePrefix(m) + short(m.title || m.code) + ' · a project is waiting for it',
          sub: [m.pi, (State.waitingInfo('mous', m) || {}).text].filter(Boolean).join(' · ') + (mouStageOf(m) === 'signed' ? ' · the project is approved once the signed copy is uploaded' : ' · the project is approved once this is signed'),
          href: MyIITB.ROOT + 'drona/mous/?type=mou&id=' + encodeURIComponent(m.id || m.code), opts: { openKind: 'mou', openId: m.id || m.code },
          groupTitle: (k) => plural(k, 'MOU') + ' holding up projects', groupHref: MyIITB.ROOT + 'drona/?view=mous' }
        : { bucket: 'todo', type: 'q-mou', rank: 0, name: m.title,
          verb: mouVerb(m),
          groupVerb: 'View',
          title: mouTitlePrefix(m) + (m.title || m.code),
          sub: [m.pi, (State.waitingInfo && State.waitingInfo('mous', m) || {}).text || m.statusLabel || m.status].filter(Boolean).join(' · '),
          href: MyIITB.ROOT + 'drona/mous/?type=mou&id=' + encodeURIComponent(m.id || m.code),
          opts: { openKind: 'mou', openId: m.id || m.code }, groupTitle: (k) => plural(k, 'MOU') + ' to review', groupHref: MyIITB.ROOT + 'drona/?view=mous' });
    });
    if (currentRoleId === 'dean') {
      heldProjects.forEach((p) => {
        mark(p.id); mark(p.code);
        const w = State.waitingInfo('projects', p);
        items.push({ bucket: 'reminder', type: 'held-project', warn: !!(w && w.late), rank: 1, due: 0, name: p.title,
          pill: 'Waiting for MOU' + (w ? ' · ' + w.days + ' days' : ''), pillTone: w && w.late ? 'rejected' : 'info',
          title: p.title,
          sub: 'Accepted · approved once the signed MOU is uploaded' + (w && w.late ? ' · over the ' + w.limit + '-day standard' : ''),
          href: MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(p.id || p.code), opts: { openProject: p.id || p.code },
          groupTitle: (k) => plural(k, 'project') + ' waiting for MOU completion', groupHref: MyIITB.ROOT + 'drona/?view=projects' });
      });
    }
    (q.ipr || []).forEach((i) => { mark(i.id); items.push({ bucket: 'todo', type: 'q-ipr', rank: 0, verb: currentRoleId === 'dean' ? 'Approve' : currentRoleId === 'legal' ? 'Clear' : 'Check', name: i.title,
      title: 'IPR — ' + (i.title || i.idfCode), sub: i.status || '', href: MyIITB.ROOT + 'drona/mous/?type=ipr&id=' + encodeURIComponent(i.id || i.idfCode),
      opts: { openKind: 'ipr', openId: i.id || i.idfCode }, groupTitle: (k) => plural(k, 'IPR disclosure') + ' waiting for you', groupHref: MyIITB.ROOT + 'drona/ipr/' }); });
    (q.staff || []).forEach((s) => { mark(s.id); items.push({ bucket: 'todo', type: 'q-staff', rank: 0, verb: 'Confirm', name: s.designation || s.name,
      title: 'Hiring — ' + (s.designation || s.name || 'Posting'), sub: s.status || '', href: MyIITB.ROOT + 'drona/staff/?id=' + encodeURIComponent(s.id || s.empCode || ''),
      opts: { openKind: 'staff', openId: s.id || s.empCode || '' }, groupTitle: (k) => plural(k, 'staff record') + ' waiting for you', groupHref: MyIITB.ROOT + 'drona/?view=team' }); });
    (q.hiring || []).forEach((h) => {
      mark(h.id);
      const what = (h.posts || []).length + ' post' + ((h.posts || []).length === 1 ? '' : 's') + ' · ' + (h.type === 'adhoc' ? 'Adhoc' : 'Regular');
      const returned = h.statusLabel === 'Returned';
      const stage = {
        'Scrutiny': h.scrutiny && h.scrutiny.sentToPi && currentRoleId !== 'staff' ? (h.scrutiny.sentBy || 'Your delegate') + ' prepared the shortlist · approve and submit' : 'Shortlist applicants',
        'Shortlist with Admin': 'Check documents of shortlisted applicants',
        'Selection': 'Committee, test and interview dates, outcomes',
        'Awaiting sign-off': 'Committee sign-off, then submit the report',
        'Report with Admin': 'Verify the selection report' + (h.report && h.report.objection ? ' — objection raised' : '')
      }[h.status];
      const desc = returned ? 'Admin asked for a clarification · ' + what
        : stage ? stage + ' · ' + what
        : currentRoleId === 'admin'
        ? (h.type === 'adhoc' ? 'Adhoc request to check' : 'Prepare and publish the advertisement') + ' · ' + what
        : ((h.createdBy && h.createdBy.name ? h.createdBy.name + ' prepared this · ' : '') + 'Approve and submit · ' + what);
      // Phase 4: days pending on the status (rule 11); Admin also sees who sent it and any shortfall with its reason.
      const held = h.shortfall && !h.shortfall.cleared;
      const sub = (currentRoleId === 'admin' ? (h.pi ? h.pi + ' · ' : '') : '') + desc + waitNote('hiring', h) +
        (held ? ' · Shortfall: ' + ((h.shortfall.items || [])[0] || {}).hold + (h.shortfall.reason ? ' Reason: ' + h.shortfall.reason : '') : '');
      // Rule 3: the button names the move, not "Review".
      const openChange = ((h.ad && h.ad.changeRequests) || []).some((c) => c.status === 'open');
      const verb = returned ? 'Edit'
        : h.status === 'Awaiting PI approval' ? 'Approve'
        : (h.status === 'Submitted' || h.status === 'With Admin') ? (h.type === 'adhoc' ? 'Check' : 'Prepare')
        : h.status === 'Scrutiny' ? 'Shortlist'
        : h.status === 'Shortlist with Admin' ? 'Check'
        : h.status === 'Selection' ? 'Schedule'
        : h.status === 'Awaiting sign-off' ? 'Sign'
        : h.status === 'Report with Admin' ? 'Verify'
        : openChange ? 'Apply' : 'View';
      items.push({ bucket: 'todo', type: 'q-hiring', rank: 0, verb, name: h.projectCode, warn: held,
        title: (returned ? 'Admin returned hiring — ' : 'Hiring — ') + (h.projectCode || '') + ' ' + (h.projectTitle || ''), sub,
        href: hiringHref(h.id), opts: {}, groupTitle: (k) => plural(k, 'hiring request') + ' waiting on you', groupHref: MyIITB.ROOT + 'drona/?view=team' });
    });
    // Faculty-tab apps (PI / Co-PI): Projects and MOUs + Human Resources attendance.
    if (currentRoleId === 'pi' || currentRoleId === 'copi') {
      researchRows(currentRoleId === 'copi', true)
        .filter((it) => it.type !== 'update' && it.type !== 'update-other') // stored updates come once, below
        // A record already in the approver queue above (e.g. a Co-PI invite, a project the Head sent back)
        // shows once — skip the Faculty-tab row for it (2026-11-17).
        .filter((it) => !(it.opts && (queued[it.opts.openProject] || queued[it.opts.openId])))
        .forEach((it) => items.push(it));
      teamAttendanceRows(true).forEach((it) => items.push(Object.assign({ groupTitle: (k) => plural(k, 'attendance item') }, it)));
    }
    const far = farItem();
    if (far) items.push(far);
    const promo = promotionItem();
    if (promo) items.push(promo);
    // Stored reminders → updates (or To Do when they ask for a review nothing else covers).
    const reportOnly = /claimed|disburs|terminat|relieved|resigned/i;
    (stats.reminders || []).filter((r) => !r.read).forEach((r) => {
      const target = reminderTarget(r);
      const covered = [r.projectId, r.mouId, r.iprId, r.staffId, r.hiringId].some((id) => id && queued[id]);
      if (covered) return;
      const other = reportOnly.test((r.title || '') + ' ' + (r.desc || ''));
      items.push({ bucket: 'update', type: 'note', rank: other ? 2 : 1, verb: null, name: r.title, pill: 'Update', pillTone: 'active',
        title: r.title || 'Update', sub: r.desc || '', href: target.href, opts: Object.assign({ readId: r.id }, target.opts),
        groupTitle: (k) => plural(k, 'update'), at: r.createdAt || '' });
    });
    if (currentRoleId !== 'pi' && currentRoleId !== 'copi') items.forEach(toListLink);
    return items;
  }

  // E2 (2026-11-24, user — AJ): for everyone who isn't the PI / co-PI, a queue To Do opens their list table with
  // that row highlighted (drona/ ?focus=), not the record. Their own projects (Faculty card items) still open
  // the record. IPR goes to its list; hiring keeps its task pages.
  function toListLink(it) {
    const PROJ = { 'q-project': 'waiting', 'q-clarify': 'waiting', 'held-project': 'all' };
    const MOU = { 'q-mou': 1, 'q-mou-held': 1 };
    const id = it.opts && (it.opts.openProject || it.opts.openId);
    let href = '';
    if (PROJ[it.type]) href = MyIITB.ROOT + 'drona/?view=projects' + (currentRoleId === 'dean' ? '&filter=' + PROJ[it.type] : '');
    else if (MOU[it.type]) href = MyIITB.ROOT + 'drona/?view=mous' + (currentRoleId === 'dean' ? '&filter=all' : '');
    else if (it.type === 'q-ipr') href = MyIITB.ROOT + 'drona/ipr/';
    else if (it.type === 'q-staff') href = MyIITB.ROOT + 'drona/?view=team&sub=staff';
    else return;
    it.href = href + (id && href.indexOf('drona') === 0 ? '&focus=' + encodeURIComponent(id) : '');
    it.groupHref = href;
    it.opts = Object.assign({}, it.opts, { openProject: undefined, openKind: undefined, openId: undefined });
  }

  /** Under 5 → one row each; 5+ → same-type items become one row with names under it. */
  function chunkItems(list) {
    if (list.length < 5) return list.slice();
    const names = (arr) => { const shown = arr.filter(Boolean).slice(0, 3); const rest = arr.length - shown.length; return shown.join(', ') + (rest > 0 ? ' and ' + rest + ' more' : ''); };
    const order = [];
    const by = {};
    list.forEach((it) => { if (!by[it.type]) { by[it.type] = []; order.push(it.type); } by[it.type].push(it); });
    return order.map((t) => {
      const g = by[t];
      if (g.length === 1 || !g[0].groupTitle) return g.length === 1 ? g[0] : g;
      return Object.assign({}, g[0], { pill: g.every((x) => x.pill === g[0].pill) ? g[0].pill : '', title: g[0].groupTitle(g.length), verb: g[0].groupVerb || g[0].verb, sub: names(g.map((x) => x.name)), href: g[0].groupHref || g[0].href,
        opts: {}, warn: g.some((x) => x.warn), due: Math.min.apply(null, g.map((x) => (x.due == null ? 9999 : x.due))) });
    }).reduce((a, x) => a.concat(x), []);
  }

  function todayCardsHtml(stats) {
    const UI = MyIITB.UI;
    const items = todayFeed(stats);
    const todo = chunkItems(items.filter((i) => i.bucket === 'todo'))
      .sort((a, b) => (a.rank - b.rank) || ((a.due == null ? 9999 : a.due) - (b.due == null ? 9999 : b.due)));
    // Reminder order: how soon it matters (days left), then updates on my things, then reports on others.
    // Low on funds first (NAV-15, user 14 Dec).
    const key = (i) => (i.type === 'lowfund' ? -1 : i.due != null ? i.due : (i.rank <= 1 ? 500 : 900));
    const rem = chunkItems(items.filter((i) => i.bucket !== 'todo')).sort((a, b) => key(a) - key(b) || String(b.at || '').localeCompare(String(a.at || '')));
    // Same card as every applet row (rule 23, 2026-11-20, user): title 16 · detail 12 · date 10 · buttons right, under.
    const todoHtml = todo.length ? todo.map((i) => listRow(i.title, i.sub || '', i.href, null,
        Object.assign({}, i.opts, { actionLabel: i.verb || 'View', quiet: !!i.quiet, warn: i.warn }))).join('')
      : '<div class="todo-item"><p class="todo-title">You\'re all caught up</p><p class="todo-desc">Nothing waiting on you.</p></div>';
    const remHtml = rem.length
      ? rem.map((i) => listRow(i.title, i.sub || '', i.href, null, Object.assign({}, i.opts, { reminder: true, pill: i.pill, pillTone: i.pillTone, warn: i.warn }))).join('')
      : '<p class="list-sub" style="margin:0;">No updates yet.</p>';
    return { todoHtml, remHtml };
  }

  function todayGridHtml(stats) {
    // To Do + Reminder come from todayFeed() (2026-11-10); the old per-card builders were removed.
    if (currentRoleId === 'candidate') {
      return candidateTodayGridHtml(stats);
    }
    const feed = todayCardsHtml(stats);

    return `
      <div class="landing-grid" data-tab="Today">
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.calendar)}<div class="card-title">Calendar</div></div>
          <div class="card-body">
            <div class="schedule-box">
              <div class="schedule-row">
                <div class="schedule-time">09:00am</div>
                <div class="schedule-content">
                  <div class="event">
                    <p class="event-title">Design Research Class (DE 302)</p>
                    <p class="event-meta">Bldrs 3 · 9:30am – 12:30pm</p>
                  </div>
                </div>
              </div>
              <div class="schedule-row">
                <div class="schedule-time">12:00pm</div>
                <div class="schedule-content"></div>
              </div>
            </div>
          </div>
        </section>
        <section class="card std-card card-reminder">
          <div class="card-header">${cardIcon(ICONS.clock)}<div class="card-title">Updates</div></div>
          <div class="card-body">${feed.remHtml}</div>
        </section>
        <section class="card card-tall">
          <div class="card-header">${cardIcon(ICONS.list)}<div class="card-title">To Do</div></div>
          <div class="card-body">${feed.todoHtml}</div>
        </section>
      </div>`;
  }

  /** Card title that opens the card's hub (2026-11-10: the default way into a hub from the Faculty tab). */
  function hubTitle(label, href, plain) {
    return plain
      ? '<div class="card-title">' + label + '</div>'
      : '<a class="card-title card-title-link" href="' + href + '">' + label + '<span class="card-title-chev" aria-hidden="true">›</span></a>';
  }

  function facultyGridHtml(stats) {
    const UI = MyIITB.UI;
    const isCoPi = currentRoleId === 'copi';
    const isApprover = currentRoleId === 'hod' || currentRoleId === 'dean';
    const me = (MyIITB.State.getSession() || {}).code || '';
    const plural = (k, one) => k + ' ' + (k === 1 ? one : one + 's');
    // Scoped to the signed-in person (2026-11-10 fix — these counted the whole store).
    const myIpr = (MyIITB.State.list('ipr') || []).filter((i) => i.piCode === me);
    const myStaffPending = (MyIITB.State.list('staff') || []).filter((x) => x.kind !== 'member' && x.pendingWith === 'admin' && x.piCode === me).length;
    // Head / Dean get their own faculty Projects and MOUs applet too (2026-11-11) — same rows as a PI.
    const rnc = researchRows(isCoPi);
    // Applet pattern rolled out (2026-11-12, user): Human resources and IPR get the Projects and MOUs header —
    // icon · title · Open ›, active counts under the title, then the rows. The old "Open hub" rows are gone.
    const myStaff = (MyIITB.State.list('staff') || []).filter((x) => x.kind === 'member' && x.piCode === me && /active/i.test(x.status || ''));
    const myHiring = (MyIITB.State.list('hiringRequests') || []).filter((r) => r.piCode === me && ['Draft', 'Withdrawn', 'Closed'].indexOf(r.status) === -1);
    const hrMeta = [myStaff.length && plural(myStaff.length, 'staff member'), myHiring.length && plural(myHiring.length, 'hiring request') + ' in process', myStaffPending && plural(myStaffPending, 'posting') + ' pending'].filter(Boolean).join(' · ');
    // Action rows are To Do cards (Drona layout, 2026-11-20, user) — as in every applet.
    const hrRows = isApprover ? '' : listRow('Hire new staff', 'Regular (advertised) or Adhoc (89 days) on one of your projects', MyIITB.ROOT + 'drona/hiring/request/', null, { actionLabel: 'Start', todoCard: true }) + teamAttendanceRows(false, true);
    const iprOpen = myIpr.filter((i) => !/granted|active|reject/i.test(i.status || ''));
    const iprGranted = myIpr.filter((i) => /granted/i.test(i.status || '')).length;
    const iprMeta = [iprOpen.length && plural(iprOpen.length, 'filing') + ' in process', iprGranted && iprGranted + ' granted'].filter(Boolean).join(' · ');
    const iprRows = isApprover ? '' : iprOpen.slice(0, 4).map((i) => listRow(i.title || i.idfCode || 'IP application', i.type || '', MyIITB.ROOT + 'drona/mous/?type=ipr&id=' + encodeURIComponent(i.id || ''), null, { reminder: true, pill: i.statusLabel || i.status, pillTone: 'info' })).join('');
    return `
      <div class="landing-grid" data-tab="Faculty" hidden>
        <section class="card std-card projects-applet">
          ${projectsAppletHeader(rnc.meta)}
          <div class="card-body">
            ${rnc.html}
          </div>
        </section>
        ${/* One applet — Drona (2026-11-24, user): Projects and MOUs, Human resources, IPR, Ethics and Internships are all
             Drona now, so their separate cards are gone. HR / IPR To Dos still reach Today. */ ''}
        ${facultyPortalAppletHtml()}
      </div>`;
  }

  /**
   * PI's Projects and MOUs card on the Faculty tab (2026-11-10, user).
   * Same dos and don'ts as the HR card (teamAttendanceRows), plus:
   *   - two kinds of row: ACTION (your move — filled button: Review / Start) and REMINDER (just so you know —
   *     quiet "View" button). Term ending = reminder; low balance with lots of time left = action.
   *   - priority: actions → reminders about my own records (decisions, term ends) → things that only
   *     report on others (with Head / Lawyers, funds claimed, someone left).
   *   - fewer than 5 notifications → one row each; 5 or more → same-type ones chunk into one row
   *     ("3 projects low on funds" + names), so the card shows a handful of rows, not a list.
   *   - only the signed-in PI's own records; names/dates/money in the sub line (3 names, then "and N more").
   *   - the last row is the way into the hub (the card title links there too).
   */
  /** Sub line of an "Invite received" row (2026-11-17): what to do, or where the question stands. */
  function inviteSub(p, inv) {
    const q = inv && inv.question;
    const pi = p.pi || 'The PI';
    if (q && q.answer) return pi + ' replied: ' + q.answer;
    if (q) return 'Waiting for ' + pi + ' to reply to your question';
    return pi + ' has invited you to be co-PI on ' + p.title;
  }

  function researchRows(asCoPi, itemsOnly) {
    const State = MyIITB.State;
    const session = State.getSession() || {};
    const code = session.code || 'A4J7O2';
    const mine = (list) => (State.list(list) || []).filter((x) => x.piCode === code);
    // Co-PI (2026-11-10): the projects they accepted + those projects' MOUs. Moves that are the PI's
    // (reply to Head, claim / request funds) show to them as reminders; invites are their own action.
    // Co-PI login (2026-11-11): their own projects as PI as well as the ones they accepted as Co-PI.
    // Both faculty logins (2026-11-17): own projects + projects accepted as co-PI, whichever login.
    const projects = (State.list('projects') || []).filter((p) => p.piCode === code || (p.coPiInvites || []).some((i) => i.code === code && i.status === 'accepted'));
    // A Draft MOU is the PI's alone until submitted (MOU-1, LIST-16): co-PIs on the project don't see it.
    const mous = (State.list('mous') || []).filter((m) => (m.piCode === code || projects.some((p) => p.code === m.projectCode)) &&
      !(State.mouIsDraft && State.mouIsDraft(m) && m.piCode !== code));
    void mine;
    // A PI-only move shows to a co-PI as a reminder — unless the record is their own.
    const PI_PILL = { submitmou: 'Draft MOU', asked: 'With PI', claim: 'Sanctioned', needmou: 'MOU needed', lowfund: 'Low on funds' };
    const piMove = (o, rec) => !(rec && rec.piCode === code) ? Object.assign(o, { rank: 1, verb: null, pill: PI_PILL[o.type] || 'With PI' }) : o;
    const today = State.attendanceTodayKey ? State.attendanceTodayKey() : new Date().toISOString().slice(0, 10);
    const short = (t) => { const s = String(t || ''); const i = s.lastIndexOf(' — '); return i > 0 ? s.slice(i + 3) : s; };
    const names = (list, max) => {
      const shown = list.slice(0, max);
      const rest = list.length - shown.length;
      if (rest > 0) return shown.join(', ') + ' and ' + rest + ' more';
      return shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : (shown[0] || '');
    };
    const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
    const money = (v) => { const n = Number(String(v || '').replace(/[^\d.]/g, '')); return isNaN(n) ? 0 : n; };
    const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
    const monthsLeft = (end) => {
      const d = new Date(String(end || '').replace('Sept', 'Sep'));
      if (isNaN(d)) return null;
      return Math.max(0, Math.round((d - new Date(today + 'T00:00:00')) / (30.44 * 864e5)));
    };
    const WITH = { copi: 'co-PIs', hod: 'Head', dean: 'Dean', mou: 'MOU Team', legal: 'Lawyers', client: 'the client', office: 'R&D office' };
    const withWhom = (r) => WITH[r.pendingWith] || String(r.statusLabel || r.status || '').replace(/^Waiting (at|for) /i, '').replace(/'s approval$/i, '');
    const openP = (p) => ({ href: MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(p.id), opts: { openProject: p.id } });
    // Date line of a project To Do (sprint 15 Dec A3): "Received on <date> (<n> days ago)".
    const daysOpts = (p) => Object.assign({ openProject: p.id }, State.projectDaysLine ? { date: State.projectDaysLine(p) || undefined } : {});
    const openM = (m) => ({ href: MyIITB.ROOT + 'drona/mous/?type=mou&id=' + encodeURIComponent(m.id), opts: { openKind: 'mou', openId: m.id } });

    // Every notification: { type, rank (0 action · 1 my reminder · 2 others), action label | null, one-row text, group text }.
    const items = [];
    const add = (o) => items.push(o);

    // ---- Actions (your move)
    {
      (State.pendingCoPiInvites ? State.pendingCoPiInvites(code) : []).forEach((p) => add({ type: 'invite', rank: 0, verb: 'View', name: p.title,
        title: 'Co-PI invite received', sub: inviteSub(p, State.coPiInviteFor(p, code)), ...openP(p), opts: daysOpts(p) }));
      // An invited co-PI asked a question before deciding (2026-11-17) — the PI's move. Sprint 15 Dec A1 (R1-1):
      // "<name> has asked a question", then 'On <record>: "<their words>"' (up to 2 lines, NAV-16).
      projects.filter((p) => p.piCode === code).forEach((p) => (State.openCoPiQuestions ? State.openCoPiQuestions(p) : []).forEach((i) => add({
        type: 'copiq', rank: 0, verb: 'Reply', name: p.title,
        title: (i.name || 'An invited co-PI') + ' has asked a question', sub: 'On ' + p.title + ': “' + ((i.question && i.question.text) || '') + '”',
        ...openP(p), opts: { openProject: p.id, quote: true } })));
    }
    // A co-PI declined (2026-11-22, user — Drona 2.1): the PI goes on without them.
    projects.filter((p) => p.status === 'copi-declined' && p.piCode === code).forEach((p) => {
      const gone = (p.coPiInvites || []).filter((i) => i.status === 'rejected' && !i.dropped).map((i) => i.name);
      add({ type: 'copideclined', rank: 0, verb: 'View', name: p.title,
        title: (gone.join(', ') || 'A co-PI') + ' declined to be co-PI on ' + p.title, sub: 'The project goes on without them once you continue', ...openP(p) });
    });
    // Claim funds also sits with the PI, but it has its own To Do (2026-11-23) — only clarifications here.
    projects.filter((p) => p.pendingWith === 'pi' && p.status !== 'copi-declined' && !/claim/i.test(p.status || '')).forEach((p) => add(piMove({ type: 'asked', rank: 0, verb: 'Reply', name: p.title,
      title: 'Head asked ' + ((p.piCode !== code) ? 'the PI ' : '') + 'for clarification — ' + p.title, sub: (p.piCode !== code) ? (p.pi || 'The PI') + ' replies with the clarification' : (p.clarify && p.clarify.question ? 'Head asked: ' + p.clarify.question : 'Reply with your clarification to move it forward'), ...openP(p), opts: daysOpts(p) }, p)));
    // Submit the MOU (MOU-1, PRJ-10, user 10 Dec): the Draft the project form started, until the PI submits it.
    mous.filter((m) => State.mouIsDraft && State.mouIsDraft(m)).forEach((m) => add(piMove({ type: 'submitmou', rank: 0, verb: 'Submit', name: short(m.title),
      title: 'Submit the MOU — ' + short(m.title),
      sub: State.mouDraftReady && State.mouDraftReady(m) ? 'The client’s draft is in · submit it to the MOU team' : 'Upload the client’s draft, then submit it to the MOU team',
      ...openM(m) }, m)));
    mous.filter((m) => m.pendingWith === 'pi' && !(State.mouIsDraft && State.mouIsDraft(m))).forEach((m) => add(piMove({ type: 'asked', rank: 0, verb: 'Reply', name: short(m.title),
      title: 'MOU Team asked ' + ((m.piCode !== code) ? 'the PI ' : '') + 'about ' + short(m.title), sub: (m.piCode !== code) ? 'The PI replies with the clarification' : 'Reply with your clarification to move it forward', ...openM(m) }, m)));
    projects.filter((p) => p.status === 'claim-funds').forEach((p) => add(piMove({ type: 'claim', rank: 0, verb: p.piCode === code ? 'Claim' : 'Start', name: p.title,
      title: (p.piCode !== code) ? p.title + ' is sanctioned' : 'Claim funds for ' + p.title, sub: 'Dean sanctioned ' + (p.allotted || p.total || '') + ((p.piCode !== code) ? ' · the PI claims funds next' : ' · claim to make it active'), ...(p.piCode === code ? { href: MyIITB.ROOT + 'drona/claim-funds/?project=' + encodeURIComponent(p.id) } : openP(p)) }, p))); // Claim funds page (2026-11-19)
    // MOU needed, none under way (2026-11-18, user): a To Do from the moment the project is submitted, until an
    // MOU is started or linked. Also comes back when the linked MOU ends (rejected / abandoned / withdrawn).
    projects.filter((p) => p.status !== 'draft').forEach((p) => {
      const need = State.projectMouToStart ? State.projectMouToStart(p) : '';
      if (!need) return;
      add(piMove({ type: 'needmou', rank: 0, verb: 'Start', name: p.title,
        title: need === 'none' ? 'MOU needed for ' + p.title : 'MOU ' + need + ' for ' + p.title,
        sub: need === 'none'
          ? 'The Dean approves the project only after its MOU is signed · start one or link an existing MOU'
          : 'Please take action · start a new MOU or link another one',
        ...openP(p) }, p));
    });
    const running = projects.filter((p) => p.status === 'active');
    running.forEach((p) => {
      const m = monthsLeft(p.endDate);
      const bal = money(p.balance);
      const all = money(p.allotted || p.total);
      // Low funds with time still to run: under 15% left and 3+ months to go → ask for more or re-plan.
      if (all && bal / all < 0.15 && m != null && m >= 3) {
        // A reminder, not a To Do (2026-11-20, user) — yellow "Low on funds" pill, no Request button.
        add({ type: 'lowfund', rank: 1, verb: null, name: p.title, pill: 'Low on funds', pillTone: 'warn',
          title: p.title, sub: (p.balance || '₹0') + ' left' /* amount only (2026-11-10, user) */, ...openP(p) });
      }
    });

    // ---- Reminders about my own records
    running.forEach((p) => {
      const m = monthsLeft(p.endDate);
      if (m != null && m <= 2) {
        add({ type: 'ending', rank: 1, due: m * 30, name: p.title, pill: m ? 'Ends in ' + plural(m, 'month') : 'Ends this month', pillTone: 'info',
          title: p.title, sub: p.endDate + ' · ' + (p.balance || '₹0') + ' left', ...openP(p) });
      }
    });
    const reportOnly = /claimed|disburs|terminat|relieved|resigned/i;
    const updates = (State.remindersFor(asCoPi ? 'copi' : 'pi', code) || []).filter((r) => !r.read && (r.projectId || r.mouId) &&
      [].concat(projects.map((p) => p.id), mous.map((m) => m.id)).indexOf(r.projectId || r.mouId) !== -1);
    updates.forEach((r) => {
      const rec = r.projectId ? State.findById('projects', r.projectId) : State.findById('mous', r.mouId);
      const label = rec ? (r.projectId ? rec.title : short(rec.title)) : '';
      add({ type: reportOnly.test(r.title + ' ' + (r.desc || '')) ? 'update-other' : 'update', rank: reportOnly.test(r.title + ' ' + (r.desc || '')) ? 2 : 1,
        name: label, pill: 'Update', pillTone: 'active', title: r.title + (label ? ' — ' + label : ''), sub: r.desc || '', ...(r.projectId ? openP(rec || { id: r.projectId }) : openM(rec || { id: r.mouId })) });
    });

    // ---- Reminders that only report on others
    projects.filter((p) => (p.pendingWith && p.pendingWith !== 'pi') || p.status === 'dean-accepted').forEach((p) => {
      const held = p.status === 'dean-accepted' &&
        !(State.projectMouToStart && State.projectMouToStart(p)); // no MOU yet → the To Do above says it
      const mouCode = (String(p.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0];
      add(held
        ? { type: 'waitMou', rank: 1, due: 0, name: p.title, pill: 'Waiting for MOU',
          title: p.title,
          sub: ((p.deanAccepted && p.deanAccepted.by) || 'Dean R&D') + ' accepted it · approved and active once ' + (mouCode || 'the MOU') + ' is signed', ...openP(p) }
        : { type: 'waitP', rank: 2, name: p.title + ' with ' + withWhom(p), pill: 'With ' + withWhom(p),
          title: p.title, sub: 'Submitted ' + (p.submittedAt || '—') + ' · will be auto-approved 3 days after it reaches them', ...openP(p) });
    });
    mous.filter((m) => m.pendingWith && m.pendingWith !== 'pi').forEach((m) => add({ type: 'waitM', rank: 2, name: short(m.title) + ' with ' + withWhom(m), pill: 'With ' + withWhom(m),
      title: short(m.title) + ' MOU', sub: m.party || m.title, ...openM(m) }));

    // Chunk titles for 2+ of a type.
    const GROUP = {
      invite: (n) => plural(n, 'co-PI invite') + ' received',
      copiq: (n) => plural(n, 'question') + ' from invited co-PIs',
      copideclined: (n) => plural(n, 'project') + ' where a co-PI declined',
      asked: (n) => plural(n, 'question') + (asCoPi ? ' waiting for the PI' : ' waiting for your reply'),
      claim: (n) => plural(n, 'project') + ' ready to claim funds',
      needmou: (n) => plural(n, 'project') + ' need an MOU',
      submitmou: (n) => plural(n, 'MOU') + ' to submit to the MOU team',
      lowfund: (n) => plural(n, 'project') + ' low on funds',
      ending: (n) => plural(n, 'project') + ' end within 2 months',
      update: (n) => plural(n, 'update') + ' on your projects and MOUs',
      'update-other': (n) => plural(n, 'other update'),
      waitP: (n) => plural(n, 'project') + ' waiting for approval',
      waitMou: (n) => plural(n, 'project') + ' waiting for their MOU',
      waitM: (n) => plural(n, 'MOU') + ' in progress'
    };
    if (itemsOnly) {
      // Today feed: To Do = your move; reminder = time-based; update = something changed.
      return items.map((it) => Object.assign({}, it, {
        bucket: it.rank === 0 && it.verb ? 'todo' : it.type === 'ending' ? 'reminder' : 'update',
        groupTitle: GROUP[it.type],
        groupHref: MyIITB.ROOT + 'drona/?view=' + (/M$/.test(it.type) ? 'mous' : 'projects')
      }));
    }
    let rows = [];
    if (items.length < 5) {
      rows = items.slice();
    } else {
      const order = [];
      const by = {};
      items.forEach((it) => { if (!by[it.type]) { by[it.type] = []; order.push(it.type); } by[it.type].push(it); });
      rows = order.map((t) => {
        const g = by[t];
        if (g.length === 1) return g[0];
        return { type: t, rank: g[0].rank, verb: g[0].verb, pill: g.every((x) => x.pill === g[0].pill) ? g[0].pill : '', pillTone: g[0].pillTone, title: GROUP[t](g.length), sub: names(g.map((x) => x.name), 3),
          href: MyIITB.ROOT + 'drona/?view=' + (/M$|^update/.test(t) && g.every((x) => /mou/.test(x.href)) ? 'mous' : 'projects'), opts: {}, warn: g.some((x) => x.warn) };
      });
    }
    // ---- Nothing running (Phase 2, 2026-11-11): starter notifications, each its own row.
    //   New faculty (no projects ever): seed grant (if the cast gives one — placeholder) · start your first project · tutorial.
    //   Long-serving with only closed projects / none: start a new project · tutorial · their closed projects.
    const closedRe = /closed|completed|terminated/i;
    const live = projects.filter((p) => !closedRe.test(p.status || ''));
    if (!live.length) {
      const roleDef = State.findRole ? State.findRole(currentRoleId) : null;
      const seed = roleDef && roleDef.seedGrant;
      if (seed && !projects.length) {
        rows.push({ rank: 0.5, verb: 'Start', title: 'Your seed grant is valid till ' + seed.validTill,
          sub: 'It can be started any time before then' + (seed.amount ? ' · ' + seed.amount + ' setup budget' : ''),
          href: MyIITB.ROOT + 'drona/projects/?type=seed#edit', opts: { tag: seed.placeholder ? 'Placeholder' : '' } });
      }
      // "first" only for new faculty (the cast gives them a seed grant); long-serving faculty get "a new project".
      rows.push({ rank: 0.5, verb: 'Start', title: seed && !projects.length ? 'Start your first project' : 'Start a new project',
        sub: 'Sponsored, consultancy or internal · it saves as a draft as you go', href: MyIITB.ROOT + 'drona/projects/#edit', opts: {} });
      rows.push({ rank: 1.5, verb: 'View', quietVerb: true, reminder: true, pill: 'Guide', pillTone: 'closed', title: 'How a project gets approved',
        sub: 'From the form to the Head, the Dean and funds', href: MyIITB.ROOT + 'drona/projects/tutorial/', opts: {} });
      projects.filter((p) => closedRe.test(p.status || '')).forEach((p) => rows.push({ rank: 2, pill: 'Closed', pillTone: 'closed', title: p.title,
        sub: [p.typeLabel, p.agency, p.endDate ? 'closed ' + p.endDate : 'closed'].filter(Boolean).join(' · '), ...openP(p) }));
    }
    // To Dos first, always (2026-11-24, user): a row that is your move never sits under a reminder or update,
    // whatever its rank; rank only orders rows inside each group.
    // Low on funds sits above the To Dos (NAV-15, user 14 Dec); the rest stays under them.
    const isTodo = (r) => !!r.verb && !r.reminder;
    const tier = (r) => (r.type === 'lowfund' ? 0 : isTodo(r) ? 1 : 2);
    rows.sort((a, b) => (tier(a) - tier(b)) || (a.rank - b.rank));
    let html = rows.map((r) => listRow(r.title, r.sub, r.href, null,
      Object.assign({}, r.opts, { warn: r.warn, todoCard: true }, r.verb && !r.reminder ? { actionLabel: r.verb, quiet: !!r.quietVerb } : { reminder: true, pill: r.pill, pillTone: r.pillTone }))).join('');
    // Projects running, nothing to show: say so where the notifications would be.
    if (!rows.length) html = '<p class="applet-empty">Nothing needs your attention right now.</p>';

    // ---- Header counts (2026-11-11): active only; a part with zero is left out; none → no line.
    const activeM = mous.filter((m) => /active/i.test(m.status || '')).length;
    const meta = [running.length && plural(running.length, 'active project'), activeM && plural(activeM, 'active MOU')].filter(Boolean).join(' · ');
    return { html, meta };
  }

  /** Projects and MOUs applet header (Phase 2, 2026-11-11 — "header B"): icon · title · Open › on one
   *  centred line; active counts tight underneath, starting under the title. */
  function projectsAppletHeader(meta) {
    return '<div class="card-header applet-head">' +
      '<div class="applet-head-line">' + cardIcon(ICONS.briefcase) + '<div class="card-title">DRONA</div>' +
      '<a class="applet-open-link" href="' + MyIITB.ROOT + 'drona/?view=projects">Open ›</a></div>' +
      (meta ? '<p class="applet-head-meta">' + MyIITB.UI.escapeHtml(meta) + '</p>' : '') +
      '</div>';
  }

  /**
   * PI entry points into Team Attendance (drona/attendance/pi/) on the Faculty tab's
   * Human Resources card. Only for a PI with at least one project staff member.
   * Grouping rule — don't split one thing into many rows, don't hide small details:
   *   leave requests, grouped by PERSON:
   *     1 person  → "Jake V Abraham has 2 leave requests pending" → their Staff Details page
   *     2 people  → "Rohan Shah and Jake V Abraham have requested leave" → requests section
   *     3+ people → "5 pending leave requests" + names in the sub line → requests section
   *   monthly review → one row with the correction count + how many staff have submitted
   *   today        → one row "6 of 9 staff in today" + who isn't in yet (names, up to 3)
   */
  function teamAttendanceRows(itemsOnly, cardStyle) {
    const State = MyIITB.State;
    if (!State.attendanceTodayKey || !State.attendanceDayStatus) return itemsOnly ? [] : '';
    const session = State.getSession() || {};
    const code = session.code || 'A4J7O2';
    if (State.autoApproveDueLeave) State.autoApproveDueLeave();
    const team = (State.list('staff') || []).filter((s) => s.kind === 'member' && s.piCode === code);
    if (!team.length) return itemsOnly ? [] : '';
    const today = State.attendanceTodayKey();
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const day = (k) => { const a = k.split('-').map(Number); return a[2] + ' ' + MON[a[1] - 1]; };
    const range = (r) => {
      if (!r.to || r.to === r.from) return day(r.from);
      return r.from.slice(0, 7) === r.to.slice(0, 7) ? +r.from.slice(8) + '–' + day(r.to) : day(r.from) + ' – ' + day(r.to);
    };
    const first = (n) => String(n).split(' ')[0];
    const names = (list, max) => {
      const shown = list.slice(0, max);
      const rest = list.length - shown.length;
      if (rest > 0) return shown.join(', ') + ' and ' + rest + ' more';
      return shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : (shown[0] || '');
    };
    const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
    const PAID = ['Casual Leave', 'Earned Leave'];

    // 1. Leave requests — future-dated pending, grouped by person (oldest request first).
    const byPerson = [];
    team.forEach((s) => {
      const reqs = (s.leaveRequests || []).filter((r) => r.status === 'pending' && (r.to || r.from) >= today)
        .sort((x, y) => String(x.requestedAt).localeCompare(String(y.requestedAt)));
      if (reqs.length) byPerson.push({ s, reqs, oldest: reqs[0].requestedAt });
    });
    byPerson.sort((x, y) => String(x.oldest).localeCompare(String(y.oldest)));
    const total = byPerson.reduce((n, p) => n + p.reqs.length, 0);
    const allLeave = byPerson.every((p) => p.reqs.every((r) => PAID.indexOf(r.type) !== -1));
    const noun = allLeave ? 'leave request' : 'request';
    let html = '';
    const out = [];
    // Each row also becomes a Today item: leave + monthly review = To Do, "staff in today" = reminder.
    const push = (title, sub, href, g, opts) => {
      const o = opts || {};
      const type = /#paMonthly/.test(href) ? 'att-month' : (/paRequests|attendance-pi-staff/.test(href) ? 'att-leave' : 'att-today');
      out.push({ title, sub, href, opts: o, type, verb: o.quiet ? null : (o.actionLabel || 'View'),
        bucket: type === 'att-today' ? 'reminder' : 'todo', rank: type === 'att-today' ? 1 : 0, due: type === 'att-today' ? 0 : null, name: title });
      // To Do card (Drona): o.card = {detail, date} splits the sub into a detail line and a date line.
      html += listRow(title, sub, href, g, cardStyle && o.card ? Object.assign({}, o, { todoCard: true }, o.card) : o);
    };
    if (byPerson.length === 1) {
      const p = byPerson[0];
      const card = { detail: p.reqs.map((r) => r.type).filter((t, i, a) => a.indexOf(t) === i).join(', '), date: p.reqs.map(range).join(' · ') };
      push(
        p.reqs.length === 1 ? p.s.name + ' has requested ' + (allLeave ? 'leave' : p.reqs[0].type) : p.s.name + ' has ' + plural(p.reqs.length, noun) + ' pending',
        p.reqs.map((r) => r.type + ' · ' + range(r)).join(' · '),
        MyIITB.ROOT + 'drona/attendance/pi-staff/?id=' + encodeURIComponent(p.s.id), null,
        p.reqs.length === 1 ? { actionLabel: 'Approve', leaveDecide: { staffId: p.s.id, reqId: p.reqs[0].id }, card } : { actionLabel: 'View', card });
    } else if (byPerson.length === 2) {
      push(
        byPerson[0].s.name + ' and ' + byPerson[1].s.name + ' have requested ' + (allLeave ? 'leave' : 'time off'),
        byPerson.map((p) => first(p.s.name) + ': ' + p.reqs.map((r) => r.type + ' · ' + range(r)).join(', ')).join(' · '),
        MyIITB.ROOT + 'drona/attendance/pi/#paRequests', null, { actionLabel: 'View',
          card: { detail: byPerson.map((p) => first(p.s.name) + ': ' + p.reqs.map((r) => r.type).join(', ')).join(' · '),
            date: byPerson.map((p) => p.reqs.map(range).join(', ')).join(' · ') } });
    } else if (byPerson.length > 2) {
      push(
        total + ' pending ' + noun + 's',
        'From ' + names(byPerson.map((p) => first(p.s.name) + (p.reqs.length > 1 ? ' (' + p.reqs.length + ')' : '')), 4) + ' · oldest first',
        MyIITB.ROOT + 'drona/attendance/pi/#paRequests', null, { actionLabel: 'View',
          card: { detail: 'From ' + names(byPerson.map((p) => first(p.s.name) + (p.reqs.length > 1 ? ' (' + p.reqs.length + ')' : '')), 4), date: 'Oldest asked ' + day(String(byPerson[0].oldest).slice(0, 10)) } });
    }

    // 2. Monthly review — same phase switch the Team page uses (prototype tool, default PI window).
    let phase = 'pi';
    try { phase = localStorage.getItem('myiitb_v3_piAttPhase') || 'pi'; } catch (e) { /* default */ }
    const mk = today.slice(0, 7);
    const monthName = MONTH[+mk.slice(5) - 1];
    const unsent = team.filter((s) => !((s.monthlyAttendance || []).find((m) => m.month === mk && m.adminStatus)));
    if (phase !== 'normal' && unsent.length) {
      let corrections = 0;
      const withCorr = [];
      unsent.forEach((s) => {
        let n = 0;
        for (let d = 1; d <= 31; d++) {
          const k = mk + '-' + String(d).padStart(2, '0');
          if (k >= today) break;
          const st = State.attendanceDayStatus(s, k, today);
          if ((st === 'missing' || st === 'explained-pending') && !State.dayDecisionFor(s, k)) n++;
        }
        if (n) { corrections += n; withCorr.push(first(s.name)); }
      });
      const submitted = team.filter((s) => (s.monthlyAttendance || []).some((m) => m.month === mk)).length;
      const title = phase === 'staff'
        ? monthName + ' attendance: ' + submitted + ' of ' + team.length + ' staff submitted'
        : monthName + ' attendance: ' + (corrections ? plural(corrections, 'day') + ' to decide' : 'ready to send to admin');
      const sub = phase === 'staff'
        ? 'Staff window closes end of Tue · your review opens Wed'
        : (corrections ? names(withCorr, 3) + ' · ' : '') + 'Send to admin by end of Thu';
      push(title, sub, MyIITB.ROOT + 'drona/attendance/pi/#paMonthly', null, { actionLabel: 'Check',
        card: phase === 'staff'
          ? { detail: 'Staff window closes end of Tue · your review opens Wed', date: '' }
          : { detail: corrections ? 'Days to decide for ' + names(withCorr, 3) : 'Every day is settled', date: 'Send to admin by end of Thu' } });
    }

    // "N of M staff in today" row removed (2026-11-20, user — pointless on the landing; the Attendance page has it).
    return itemsOnly ? out : html;
  }

  /** " · Waiting with Head · 20 days" for a sub line (rule 11), or nothing. */
  function waitNote(kind, rec) {
    const w = MyIITB.State.waitingInfo && MyIITB.State.waitingInfo(kind, rec);
    return w ? ' · ' + w.text : '';
  }

  /** Phase 3 applet (header B, same as the Faculty tab's Projects and MOUs): icon · title · Open ›, an
   *  active-only count line, then the items that are this role's move (filled) or worth knowing (quiet). */
  function appletCardHtml(opts) {
    const UI = MyIITB.UI;
    const list = chunkItems(opts.items || []);
    const todo = list.filter((i) => i.bucket === 'todo').sort((a, b) => (a.due == null ? 9999 : a.due) - (b.due == null ? 9999 : b.due));
    const rest = list.filter((i) => i.bucket !== 'todo');
    const rows = todo.map((i) => listRow(i.title, i.sub || '', i.href, null, Object.assign({}, i.opts, { actionLabel: i.verb || 'View', warn: i.warn, todoCard: true })))
      .concat(rest.map((i) => listRow(i.title, i.sub || '', i.href, null, Object.assign({}, i.opts, { reminder: true, pill: i.pill, pillTone: i.pillTone, warn: i.warn }))))
      .join('');
    const body = (opts.preRows || '') + rows;
    return `
      <section class="card std-card projects-applet${opts.cls ? ' ' + opts.cls : ''}">
        <div class="card-header applet-head">
          <div class="applet-head-line">${cardIcon(opts.icon || ICONS.briefcase)}<div class="card-title">${UI.escapeHtml(opts.title)}</div>
          ${opts.href ? '<a class="applet-open-link" href="' + UI.escapeHtml(opts.href) + '"' + (opts.newTab ? ' target="_blank" rel="noopener"' : '') + '>Open ›</a>' : ''}</div>
          ${opts.meta ? '<p class="applet-head-meta">' + UI.escapeHtml(opts.meta) + '</p>' : ''}
        </div>
        <div class="card-body">
          ${body || '<p class="applet-empty">' + UI.escapeHtml(opts.emptyText || 'Nothing needs your attention right now.') + '</p>'}
        </div>
      </section>`;
  }

  /** An app with no pages yet (Ethics, Internships — UI rule 6): same header line, greyed, "Coming soon" for Open. */
  function soonAppletHtml(title, icon) {
    return `
      <section class="card std-card projects-applet applet-soon" aria-disabled="true">
        <div class="card-header applet-head">
          <div class="applet-head-line">${cardIcon(icon || ICONS.missing)}<div class="card-title">${MyIITB.UI.escapeHtml(title)}</div>
          <span class="applet-open-link is-soon">Coming soon</span></div>
        </div>
        <div class="card-body"></div>
      </section>`;
  }
  const plural2 = (k, one) => k + ' ' + (k === 1 ? one : one + 's');

  function headGridHtml(stats) {
    // Phase 3 (2026-11-11): the applet pattern — Open › to the department's list; rows = the Head's queue.
    const p = stats.deptPortfolio || {};
    const items = todayFeed(stats).filter((i) => i.type === 'q-project');
    const meta = [p.running && plural2(p.running, 'active project'), items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ');
    return `
      <div class="landing-grid" data-tab="Head" hidden>
        ${appletCardHtml({ title: 'DRONA', href: MyIITB.ROOT + 'drona/?view=projects', meta, items,
          // Empty (2026-11-18, AJ item 33): a cleared queue is a success; the Head also oversees the department's
          // running projects, so a light nudge there — no button, Open › already leads to the list.
          emptyText: 'You’re all caught up. No department projects are waiting for you — a good moment to see how the running ones are doing.' })}
      </div>`;
  }

  function deanGridHtml(stats) {
    // Phase 3: one applet — projects to approve, MOUs to sign, asks to step in, projects held on an MOU.
    const p = stats.institutePortfolio || {};
    const m = stats.mouPortfolio || {};
    const items = todayFeed(stats).filter((i) => ['q-project', 'q-mou', 'q-mou-held', 'held-project'].indexOf(i.type) !== -1);
    const meta = [p.running && plural2(p.running, 'active project'), m.running && plural2(m.running, 'active MOU')].filter(Boolean).join(' · ');
    return `
      <div class="landing-grid" data-tab="Dean" hidden>
        ${/* The Dean lands on Projects (AJ G10, 2026-11-24, user — was the dashboard); Dashboard stays in the Dean's left nav. */ ""}${appletCardHtml({ title: 'DRONA', href: MyIITB.ROOT + 'drona/?view=projects', meta, items })}
      </div>`;
  }

  /* IRCC tab (2026-12-11, user): one tab, "IRCC", for every IRCC staff role. Inside it the role's own app
   * applet(s) first, then a Drona applet that only says Drona's other parts come here (no rows yet). */
  function mouAppletHtml(stats) {
    const m = stats.mouPortfolio || {};
    const items = todayFeed(stats).filter((i) => i.type === 'q-mou' || i.type === 'q-mou-held');
    const meta = [m.running && plural2(m.running, 'active MOU'), items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ');
    return appletCardHtml({ title: 'MOUs and agreements', icon: ICONS.fileText, href: MyIITB.ROOT + 'drona/?view=mous', meta, items });
  }

  /** Phase 4 (2026-11-12): Admin's hiring queue — submitted requests, change requests, shortlists and reports,
   *  each with the PI, project, days pending and any shortfall with the PI's reason. */
  function adminAppletHtml(stats) {
    const items = todayFeed(stats).filter((i) => i.type === 'q-hiring');
    const live = (MyIITB.State.list('hiringRequests') || []).filter((r) => r.status === 'Advertised').length;
    const meta = [live && plural2(live, 'live advertisement'), items.length && items.length + ' waiting with Admin'].filter(Boolean).join(' · ');
    return appletCardHtml({ title: 'Admin', icon: ICONS.people, href: MyIITB.ROOT + 'drona/?view=team', meta, items });
  }

  function iprAppletHtml(stats) {
    // Applet pattern (2026-11-12, user): same header as every other applet; rows = filings waiting on this role.
    const items = todayFeed(stats).filter((i) => i.type === 'q-ipr');
    const meta = [stats.iprPending && plural2(stats.iprPending, 'filing') + ' in process', items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ');
    return appletCardHtml({ title: 'IPR', icon: ICONS.missing, href: MyIITB.ROOT + 'drona/ipr/', meta, items });
  }

  function accountsAppletHtml(stats, roleId) {
    const dash = MyIITB.Dashboard;
    const view = dash && dash.defaultHubView ? dash.defaultHubView(roleId) : defaultHubViewForRole(roleId);
    const items = todayFeed(stats).filter((i) => i.bucket === 'todo');
    const activeP = (MyIITB.State.list('projects') || []).filter((p) => /active/i.test(p.status || '')).length;
    const meta = [activeP && plural2(activeP, 'active project'), items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ');
    return appletCardHtml({ title: 'Accounts', icon: ICONS.missing, href: MyIITB.ROOT + 'drona/?view=' + view, meta, items });
  }

  /** Drona on the IRCC tab: header and Open › only — nothing new for staff yet; Drona's other parts come here later. */
  function dronaPlaceholderAppletHtml() {
    return `
      <section class="card std-card projects-applet">
        <div class="card-header applet-head">
          <div class="applet-head-line">${cardIcon(ICONS.briefcase)}<div class="card-title">DRONA</div>
          <a class="applet-open-link" href="${MyIITB.UI.escapeHtml(MyIITB.ROOT + 'drona/?view=projects')}">Open ›</a></div>
        </div>
        <div class="card-body"></div>
      </section>`;
  }

  function irccGridHtml(stats, roleId) {
    const own = {
      mou: () => mouAppletHtml(stats),
      ipr: () => iprAppletHtml(stats),
      legal: () => mouAppletHtml(stats) + iprAppletHtml(stats),
      admin: () => adminAppletHtml(stats),
      'accounts-ircc': () => accountsAppletHtml(stats, roleId),
      'accounts-dealing': () => accountsAppletHtml(stats, roleId)
    }[roleId];
    return `
      <div class="landing-grid" data-tab="IRCC" hidden>
        ${own ? own() : ''}
        ${dronaPlaceholderAppletHtml()}
      </div>`;
  }

  function roleWorkspaceHtml(tabName, stats) {
    const session = MyIITB.State.getSession() || {};
    const dash = MyIITB.Dashboard;
    let href;
    if (session.role === 'ipr') {
      href = MyIITB.ROOT + 'drona/ipr/';
    } else {
      const view = dash && dash.defaultHubView
        ? dash.defaultHubView(session.role)
        : defaultHubViewForRole(session.role);
      href = MyIITB.ROOT + 'drona/?view=' + view;
    }
    // Applet pattern (2026-11-12, user) replaces the "Desk / Role home" workspace card.
    const isMous = tabName === 'MOUs and agreements';
    if (isMous) href = MyIITB.ROOT + 'drona/?view=mous';
    const all = todayFeed(stats);
    const items = isMous ? all.filter((i) => i.type === 'q-mou' || i.type === 'q-mou-held') : all.filter((i) => i.bucket === 'todo');
    const activeP = (MyIITB.State.list('projects') || []).filter((p) => /active/i.test(p.status || '')).length;
    const m = stats.mouPortfolio || {};
    const meta = isMous
      ? [m.running && plural2(m.running, 'active MOU'), items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ')
      : [activeP && plural2(activeP, 'active project'), items.length && items.length + ' waiting for you'].filter(Boolean).join(' · ');
    return `
      <div class="landing-grid" data-tab="${MyIITB.UI.escapeHtml(tabName)}" hidden>
        ${appletCardHtml({ title: 'DRONA', href, meta, items })}
      </div>`;
  }

  /** Staff delegated by a PI for hiring (cast.roles[].delegateOf): draft requests, PI approves. */
  function delegateHiringGridHtml(del) {
    const UI = MyIITB.UI;
    const mine = (MyIITB.State.list('hiringRequests') || []).filter((r) => r.piCode === del.code &&
      ['Withdrawn'].indexOf(r.status) === -1);
    const rows = mine.slice(-4).reverse().map((r) => listRow(
      (r.projectCode || '') + ' · ' + (r.posts || []).length + ' post' + ((r.posts || []).length === 1 ? '' : 's'),
      r.type === 'adhoc' ? 'Adhoc' : 'Regular',
      hiringHref(r.id), null, { reminder: true, pill: r.statusLabel || r.status, pillTone: 'info' }
    )).join('');
    return `
      <div class="landing-grid" data-tab="Staff" hidden>
        ${appletCardHtml({ title: 'DRONA', href: MyIITB.ROOT + 'drona/?view=team',
          meta: ['Hiring for ' + del.name, mine.length && plural2(mine.length, 'hiring request')].filter(Boolean).join(' · '),
          preRows: listRow('Hire new staff', 'You draft it · ' + del.name + ' approves and submits', MyIITB.ROOT + 'drona/hiring/request/', null, { actionLabel: 'Start', todoCard: true }) + rows })}
      </div>`;
  }

  /** Tab exists (kept for nav parity) but has no institutional-desk content for this role. */
  function emptyWorkspaceHtml(tabName) {
    return `
      <div class="landing-grid" data-tab="${MyIITB.UI.escapeHtml(tabName)}" hidden>
        <section class="card std-card empty"><span>Coming soon</span></section>
        <section class="card std-card empty"><span>Coming soon</span></section>
        <section class="card std-card empty"><span>Coming soon</span></section>
      </div>`;
  }

  /** Student tab (2026-12-11, user; spec student-landing.md): own profile only, read-only, View Q&A style (UI-45). */
  function studentGridHtml(role) {
    const UI = MyIITB.UI;
    const p = role.studentProfile || {};
    const field = (label, value) => `
          <div class="detail-field"><p class="d-label">${UI.escapeHtml(label)}</p><p class="d-value${value ? '' : ' is-empty'}">${UI.escapeHtml(value || '—')}</p></div>`;
    return `
      <div class="landing-grid" data-tab="Student" hidden>
        <section class="card card-tall">
          <div class="card-header">${cardIcon(ICONS.people)}<div class="card-title">Profile</div></div>
          <div class="card-body">
            <div class="view-qa project-qa">${[
              ['Name', role.name], ['Roll no.', p.rollNo], ['Programme', p.programme], ['Department', p.department],
              ['Guide', p.guide], ['Joined', p.joined], ['Hostel', p.hostel], ['Email', p.email], ['Phone', p.phone]
            ].map(([l, v]) => field(l, v)).join('')}
            </div>
          </div>
        </section>
      </div>`;
  }

  /** Faculty portal applet — on the Faculty tab, beside DRONA (NAV-11, user 14 Dec; was on the Employee tab). */
  function facultyPortalAppletHtml() {
    const promo = promotionRow();
    return appletCardHtml({ title: 'Faculty portal', icon: ICONS.missing, href: MyIITB.ROOT + 'faculty-portal/?view=profile',
      // Promotion first while it is open and not submitted (NAV-27); FAR opens Previous year reports (LIST-23).
      preRows: (promo ? listRow(promo.title, promo.sub, promo.href, null, { actionLabel: promo.verb, todoCard: true, newTab: true }) : '') +
        (inWindow(FAR_WINDOW.opens, FAR_WINDOW.autoSubmits) ? listRow('Faculty Self Assessment window is open', 'Auto-submits on ' + farDateLabel(FAR_WINDOW.autoSubmits), MyIITB.ROOT + 'faculty-portal/?view=reports', null, { actionLabel: 'Start', todoCard: true }) : '') +
        listRow('New course added', 'DE 804 · Qualitative Design Research Methods', MyIITB.ROOT + 'faculty-portal/?view=teaching', null, { reminder: true, pill: 'Update', pillTone: 'active' }) +
        listRow('Student mentees identified', 'Faculty Advising', MyIITB.ROOT + 'faculty-portal/?view=services#to-the-institute', null, { reminder: true, pill: 'Update', pillTone: 'active' }) });
  }

  function employeeGridHtml(role) {
    // My attendance applet removed (user, 2026-11-16); Faculty portal moved to the Faculty tab (NAV-11, user 14 Dec).
    // ESTEM (Travel, Advance and Reimbursements) first for the PI — its demo applicant is AJ (NAV-29, user 16 Dec).
    const estem = role && role.id === 'pi' ? estemAppletHtml() : '<section class="card std-card empty"><span>Coming soon</span></section>';
    return `
      <div class="landing-grid" data-tab="Employee" hidden>
        ${estem}
        <section class="card std-card empty"><span>Coming soon</span></section>
      </div>`;
  }

  /** ESTEM applet (NAV-29): Tejaswini's Travel, Advance and Reimbursements pages. Local server / file: our estem/ copy;
   *  the public site has no estem/, so it opens ESTEM's own Vercel site in a new tab (user 16 Dec). */
  function estemAppletHtml() {
    const local = location.protocol === 'file:' || /^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname);
    const base = local ? MyIITB.ROOT + 'estem/' : 'https://estem-three.vercel.app/';
    const o = { actionLabel: 'Start', todoCard: true, newTab: !local };
    return appletCardHtml({ title: 'Travel, Advance and Reimbursements', icon: ICONS.missing, href: base + 'estem.html', newTab: !local,
      meta: 'Advances, reimbursements and settlements in one list',
      preRows: listRow('Advance', 'Request and track travel and non-travel advances', base + 'request-new-v3.html?type=advance', null, o) +
        listRow('Reimbursement', 'Claim and track reimbursements', base + 'request-new-v3.html?type=reimbursement', null, o) +
        listRow('Settlement', 'Settle a paid advance against your actual expenses', base + 'request-new-v3.html?type=settlement', null, o) });
  }

  function candidateRemindersHtml(stats) {
    const UI = MyIITB.UI;
    const profile = stats.candidateProfile || {};
    const desired = profile.desiredField || '';
    const matchFn = MyIITB.State.postingMatchesDesiredField;

    const filtered = (stats.reminders || []).filter((r) => {
      if (r.kind === 'application-selected' || r.kind === 'application-shortlisted') return true;
      if (r.kind === 'ad-published' && r.staffId) {
        const posting = MyIITB.State.findById('staff', r.staffId);
        if (!posting) return true;
        if (!desired) return true;
        return matchFn ? matchFn(posting, desired) : true;
      }
      return false;
    });

    return filtered.slice(0, 6).map((r) => {
      let btn = '';
      if (r.staffId) {
        btn = `<a class="btn-pill" href="${MyIITB.ROOT}careers/advertisement/?id=${encodeURIComponent(r.staffId)}">${verbHtml('View')}</a>`;
      }
      return `
      <div class="list-row">
        <div class="list-text">
          <p class="list-title">${UI.escapeHtml(r.title || 'Update')}</p>
          <p class="list-sub">${UI.escapeHtml(r.desc || '')}</p>
        </div>
        ${btn}
      </div>`;
    }).join('') || '<p class="list-sub" style="margin:0;">No updates — set a desired field on your profile to hear about matching posts, or wait for selection updates.</p>';
  }

  function candidateTodayGridHtml(stats) {
    const UI = MyIITB.UI;
    const apps = stats.myApplications || [];
    const reminders = candidateRemindersHtml(stats);

    const calRows = apps.length
      ? apps.slice(0, 5).map((a) => `
          <div class="schedule-row">
            <div class="schedule-time">${UI.escapeHtml(a.submittedAt || '—')}</div>
            <div class="schedule-content">
              <div class="event">
                <p class="event-title">${UI.escapeHtml(a.designation || 'Application')}</p>
                <p class="event-meta">${UI.escapeHtml(
                  (a.projectTitle || '') + ' · ' + (a.statusLabel || a.status || 'Submitted')
                )}</p>
              </div>
            </div>
          </div>`).join('')
      : `
          <div class="schedule-row">
            <div class="schedule-time">—</div>
            <div class="schedule-content">
              <div class="event">
                <p class="event-title">No applications yet</p>
                <p class="event-meta">Applied positions appear here</p>
              </div>
            </div>
          </div>`;

    const timeline = apps.length
      ? apps.map((a) => `
          <div class="cand-timeline-item">
            <div class="cand-timeline-dot" aria-hidden="true"></div>
            <div class="cand-timeline-body">
              <p class="cand-timeline-title">${UI.escapeHtml(a.designation || 'Position')}
                <span class="cand-badge">${UI.escapeHtml(a.statusLabel || a.status || 'Submitted')}</span>
              </p>
              <p class="cand-timeline-meta">${UI.escapeHtml(
                (a.projectTitle || '') +
                (a.submittedAt ? ' · Applied ' + a.submittedAt : '') +
                (a.postingCode ? ' · ' + a.postingCode : '')
              )}</p>
              <a class="btn-pill" style="margin-top:var(--space-2);" href="${MyIITB.ROOT}careers/advertisement/?id=${encodeURIComponent(a.postingId || '')}">${verbHtml('View')}</a>
            </div>
          </div>`).join('')
      : '<p class="list-sub" style="margin:0;">Positions you apply to show up here as a timeline.</p>';

    return `
      <div class="landing-grid" data-tab="Today">
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.calendar)}<div class="card-title">Calendar</div></div>
          <div class="card-body">
            <div class="schedule-box">${calRows}</div>
          </div>
        </section>
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.clock)}<div class="card-title">Updates</div></div>
          <div class="card-body">${reminders}</div>
        </section>
        <section class="card card-tall">
          <div class="card-header">${cardIcon(ICONS.list)}<div class="card-title">Application timeline</div></div>
          <div class="card-body">
            <div class="cand-timeline">${timeline}</div>
          </div>
        </section>
      </div>`;
  }

  function candidateDashboardGridHtml(stats) {
    const UI = MyIITB.UI;
    const p = stats.candidateProfile || {};
    const ads = stats.openAds || [];
    const apps = stats.myApplications || [];
    const applied = {};
    apps.forEach((a) => { if (a.postingId) applied[a.postingId] = true; });

    const profileComplete = !!(String(p.fullName || '').trim() && String(p.email || '').trim());
    const profileRows =
      listRow(
        p.fullName || 'Your name',
        (p.email || 'Add email below') +
          (p.desiredField ? ' · Field: ' + p.desiredField : ' · Set desired field below') +
          (p.cvFile ? ' · CV on file' : ''),
        null,
        null,
        { noAction: true }
      ) +
      listRow(
        profileComplete ? 'Profile ready for applications' : 'Complete the fields below',
        'Details pre-fill Apply · desired field filters Today Reminder',
        null,
        null,
        { noAction: true }
      );

    const quals = ['B.Tech / B.E.', 'M.Tech / M.E.', 'M.Sc', 'M.Des', 'Ph.D', 'Other'];
    const qualOpts = quals.map((q) =>
      `<option value="${UI.escapeHtml(q)}"${p.qualification === q ? ' selected' : ''}>${UI.escapeHtml(q)}</option>`
    ).join('');

    const adRows = ads.length
      ? ads.map((ad) => {
        const id = ad.id || ad.empCode || '';
        const done = !!applied[id];
        return listRow(
          ad.designation || ad.name || 'Position',
          (ad.projectTitle || ad.project || 'Project') +
            ' · ' + (ad.department || '') +
            (done ? ' · Applied' : ' · Open'),
          MyIITB.ROOT + 'careers/advertisement/?id=' + encodeURIComponent(id),
          null,
          { actionLabel: done ? 'View' : 'Open' }
        );
      }).join('')
      : '<p class="list-sub" style="margin:0;">No live advertisements yet.</p>';

    const appRows = apps.length
      ? apps.map((a) => listRow(
        a.designation || 'Application',
        (a.projectTitle || '') + (a.submittedAt ? ' · ' + a.submittedAt : ''),
        MyIITB.ROOT + 'careers/advertisement/?id=' + encodeURIComponent(a.postingId || ''), null,
        { reminder: true, pill: a.statusLabel || a.status || 'Submitted', pillTone: 'info' }
      )).join('')
      : '<p class="list-sub" style="margin:0;">No applied posts yet — open Advertisements to apply.</p>';

    return `
      <div class="landing-grid" data-tab="Candidate" hidden>
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.people)}<div class="card-title">Profile</div></div>
          <div class="card-body">
            ${profileRows}
            <div id="candidateProfileForm" class="cand-profile-reveal">
              <div class="form-errors" id="candidateProfileErrors" hidden></div>
              <div class="form-row">
                <div class="form-field">
                  <label for="candFullName">Full name*</label>
                  <input class="field-input" id="candFullName" type="text" value="${UI.escapeHtml(p.fullName || '')}" placeholder="As on ID proof">
                </div>
                <div class="form-field">
                  <label for="candEmail">Email*</label>
                  <input class="field-input" id="candEmail" type="email" value="${UI.escapeHtml(p.email || '')}" placeholder="you@example.com">
                </div>
              </div>
              <div class="form-row">
                <div class="form-field">
                  <label for="candPhone">Phone</label>
                  <input class="field-input" id="candPhone" type="tel" value="${UI.escapeHtml(p.phone || '')}" placeholder="10-digit mobile">
                </div>
                <div class="form-field">
                  <label for="candQualification">Highest qualification</label>
                  <select class="field-select" id="candQualification">${qualOpts}</select>
                </div>
              </div>
              <div class="form-field">
                <label for="candDesiredField">Desired field / role keywords</label>
                <input class="field-input" id="candDesiredField" type="text" value="${UI.escapeHtml(p.desiredField || '')}" placeholder="e.g. Research Assistant, Design">
              </div>
              <div class="form-field">
                <label for="candExperience">Relevant experience</label>
                <textarea class="field-textarea" id="candExperience" placeholder="Brief work or research experience">${UI.escapeHtml(p.experience || '')}</textarea>
              </div>
              <div class="form-field">
                <label>CV / Resume</label>
                <div class="file-upload-control">
                  <span class="file-name${p.cvFile ? ' has-file' : ''}" id="candCvName">${UI.escapeHtml(p.cvFile || 'No file chosen')}</span>
                  <button class="file-upload-btn" type="button" id="candCvBtn">Upload</button>
                  <input type="file" id="candCvInput" style="display:none;" accept=".pdf,.doc,.docx">
                </div>
              </div>
              <div class="wizard-footer" style="margin-top:var(--space-2);">
                <button class="btn-primary" type="button" id="saveCandidateProfileBtn">Save profile</button>
              </div>
            </div>
          </div>
        </section>
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.list)}<div class="card-title">Advertisements</div></div>
          <div class="card-body">${adRows}</div>
        </section>
        <section class="card std-card">
          <div class="card-header">${cardIcon(ICONS.flask)}<div class="card-title">Applied posts</div></div>
          <div class="card-body">${appRows}</div>
        </section>
        <section class="card std-card empty"><span>Coming soon</span></section>
        <section class="card std-card empty"><span>Coming soon</span></section>
        <section class="card std-card empty"><span>Coming soon</span></section>
      </div>`;
  }

  function bindCandidateProfileHandlers(root) {
    const cvBtn = root.querySelector('#candCvBtn');
    const cvInput = root.querySelector('#candCvInput');
    const cvName = root.querySelector('#candCvName');
    let pendingCv = null;
    if (cvBtn && cvInput) {
      cvBtn.addEventListener('click', () => cvInput.click());
      cvInput.addEventListener('change', () => {
        if (cvInput.files && cvInput.files[0]) {
          pendingCv = cvInput.files[0].name;
          if (cvName) {
            cvName.textContent = pendingCv;
            cvName.classList.add('has-file');
          }
        }
      });
    }
    const saveBtn = root.querySelector('#saveCandidateProfileBtn');
    if (!saveBtn) return;
    saveBtn.addEventListener('click', () => {
      const err = root.querySelector('#candidateProfileErrors');
      const name = (root.querySelector('#candFullName') || {}).value || '';
      const email = (root.querySelector('#candEmail') || {}).value || '';
      const missing = [];
      if (!MyIITB.skipFormMandates()) {
        if (!String(name).trim()) missing.push('Full name');
        if (!String(email).trim()) missing.push('Email');
      }
      if (missing.length) {
        if (err) {
          err.hidden = false;
          err.innerHTML = missing.map((m) => `<div>${MyIITB.UI.escapeHtml(m)} is required</div>`).join('');
        }
        return;
      }
      if (err) err.hidden = true;
      const prev = MyIITB.State.getCandidateProfile();
      MyIITB.State.saveCandidateProfile({
        fullName: String(name).trim() || prev.fullName || 'Candidate',
        email: String(email).trim() || prev.email || 'candidate@example.com',
        phone: String((root.querySelector('#candPhone') || {}).value || '').trim(),
        qualification: (root.querySelector('#candQualification') || {}).value || '',
        desiredField: String((root.querySelector('#candDesiredField') || {}).value || '').trim(),
        experience: String((root.querySelector('#candExperience') || {}).value || '').trim(),
        cvFile: pendingCv || prev.cvFile || null
      });
    });
  }

  function render(role) {
    const UI = MyIITB.UI;
    const root = document.getElementById('landingRoot');
    if (!root) return;
    currentRole = role;
    currentRoleId = role.actsAs || role.id || null; // Associate Dean R&D mirrors the Dean (2026-11-22)
    document.body.classList.add('landing-shell');
    document.body.classList.toggle('role-candidate', role.id === 'candidate');
    document.title = `${role.label} — MyIITB V3`;

    const tabNames = tabsFor(role);
    const stats = projectStats();
    const defaultTab = role.landingDefaultTab || 'Today';
    if (!tabNames.includes(activeTab)) activeTab = defaultTab;

    const tabButtons = tabNames.map((t) =>
      `<button class="tab${t === activeTab ? ' active' : ''}" type="button" data-tab="${UI.escapeHtml(t)}">${UI.escapeHtml(t)}</button>`
    ).join('');

    let grids = todayGridHtml(stats);
    if (tabNames.includes('Faculty')) grids += facultyGridHtml(stats);
    if (tabNames.includes('Employee')) grids += employeeGridHtml(role);
    if (tabNames.includes('Candidate') && role.id === 'candidate') {
      grids += candidateDashboardGridHtml(stats);
    }
    tabNames.forEach((t) => {
      if (['Today', 'Faculty', 'Employee', 'Campus', 'Candidate'].includes(t)) return;
      if (t === 'Head') {
        grids += headGridHtml(stats);
        return;
      }
      if (t === 'Dean') {
        grids += deanGridHtml(stats);
        return;
      }
      if (t === 'IRCC') {
        grids += irccGridHtml(stats, role.id);
        return;
      }
      if (t === 'Student') {
        grids += studentGridHtml(role);
        return;
      }
      if (t === 'Staff' && role.id === 'staff') {
        // Project staff work on one project, not an institutional portfolio — no Desk/Role-home
        // workspace card here (that's the generic multi-project desk pattern other roles use).
        grids += role.delegateOf ? delegateHiringGridHtml(role.delegateOf) : emptyWorkspaceHtml(t);
        return;
      }
      grids += roleWorkspaceHtml(t, stats);
    });

    root.innerHTML = `
<header class="topbar">
  <a class="brand" href="${MyIITB.State.toRootPath('./')}" id="brandHome" aria-label="Role launcher">
    <img class="brand-logo" src="${MyIITB.State.toRootPath('assets/logos/iit-bombay-logo.svg')}" alt="IIT Bombay">
    <span class="portal-title"><strong>MY IITB</strong><span>Indian Institute of Technology Bombay</span></span>
  </a>
  <nav class="tabs" id="roleTabs" aria-label="Landing sections">
    <span class="tab-halo" id="tabHalo"></span>
    ${tabButtons}
  </nav>
  <div class="topbar-actions">
    <div class="avatar" title="${UI.escapeHtml(role.name || role.label)}">${UI.escapeHtml(MyIITB.Chrome.initial(role.name || role.label))}</div>
  </div>
</header>

<div class="page-header">
  <h1 id="pageTitle">Welcome ${UI.escapeHtml(firstName(role))}!</h1>
  <div class="search">
    <svg class="icon" aria-hidden="true"><use href="#icon-search"></use></svg>
    <input type="search" id="landingSearch" placeholder="Search" aria-label="Search landing">
  </div>
</div>

<main class="dashboard" id="dashboard">
  ${grids}
  <div class="empty-state" id="emptyState" hidden>
    ${ICONS.empty}
    <strong>Nothing here yet</strong>
    <p id="emptyStateText">This section hasn't been designed for this role yet.</p>
  </div>
</main>`;

    if (MyIITB.UI.applyFormMandateChrome) MyIITB.UI.applyFormMandateChrome(root);

    root.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    });
    root.querySelectorAll('[data-goto-tab]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        activateTab(a.getAttribute('data-goto-tab'));
      });
    });
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-read-id]');
      if (a && MyIITB.State.markReminderRead) MyIITB.State.markReminderRead(a.getAttribute('data-read-id'));
    }, true);
    root.querySelectorAll('[data-open-project]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const id = a.getAttribute('data-open-project');
        const rec = MyIITB.State.findById('projects', id);
        if (rec) MyIITB.State.setViewRecord('project', rec);
        location.href = MyIITB.ROOT + 'drona/projects/';
      });
    });
    root.querySelectorAll('[data-open-kind]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const kind = a.getAttribute('data-open-kind');
        const id = a.getAttribute('data-open-id');
        const collection = kind === 'mou' ? 'mous' : kind === 'ipr' ? 'ipr' : 'staff';
        const rec = MyIITB.State.findById(collection, id);
        if (rec) MyIITB.State.setViewRecord(kind, rec);
        location.href = a.getAttribute('href') || MyIITB.ROOT + 'drona/';
      });
    });

    if (role.id === 'candidate') bindCandidateProfileHandlers(root);

    if (MyIITB.Chrome && MyIITB.Chrome.bindRoleSwitcher) {
      MyIITB.Chrome.bindRoleSwitcher(root);
    }

    window.addEventListener('resize', positionTabHalo);
    activateTab(activeTab);
  }

  async function boot() {
    const roleId = global.__ROLE__;
    if (!roleId) throw new Error('landingPage.js needs window.__ROLE__');
    const state = await MyIITB.MockData.boot();
    const role = MyIITB.State.findRole(roleId, state);
    if (!role) {
      document.body.innerHTML = MyIITB.UI.emptyState('Unknown role: ' + roleId + '. Check cast.roles in initial_state.json.');
      return;
    }
    MyIITB.State.enterRole(roleId, state);
    activeTab = role.landingDefaultTab || 'Today';
    render(role);
    if (MyIITB.StoreObserver) {
      MyIITB.StoreObserver.subscribe(() => render(role));
    }
  }

  MyIITB.Landing = { boot, render, activateTab, positionTabHalo };
  boot().catch((err) => {
    document.body.innerHTML = `<p style="padding:var(--space-5);">Landing failed: ${MyIITB.UI ? MyIITB.UI.escapeHtml(err.message) : err.message}</p>`;
  });
})(window);
