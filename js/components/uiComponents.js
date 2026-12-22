/**
 * Prototype V3 — uiComponents.js
 * Small DOM helpers shared by hubs and detail pages.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  /* Shortfall look — option to compare (2026-11-12, user): ?shortfall=meta shows the hold as yellow meta text
     (no box); ?shortfall=box goes back to the tinted box. Remembered in this browser until switched. */
  try {
    const q = new URLSearchParams(global.location.search).get('shortfall');
    if (q === 'meta' || q === 'box') global.localStorage.setItem('myiitb_v3_shortfallLook', q);
    if (global.localStorage.getItem('myiitb_v3_shortfallLook') === 'meta') global.document.documentElement.classList.add('shortfall-meta');
  } catch (e) { /* storage blocked: default box */ }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Standardized status-badge colors (2026-09-10): active=green, waiting/clarification/claim=
   * yellow, rejected=red, draft/dormant/abandoned=grey. `reject` is checked FIRST since several
   * rejected labels also contain a "dean"/"lawyer" role name that would otherwise match the
   * yellow bucket (e.g. "Rejected by Dean"). Substring matching throughout (not exact-equals) so
   * this works whether the caller passes a raw status key (Project: "pending", "returned-to-hod")
   * or a full label (MOU/IPR/Staff: "Pending Dean Approval", "Under scrutiny") — see md files/rules/ui.md UI-11
   * "Status badge colors" for the full audit this was built from. */
  function statusBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('reject') || s.includes('withdrawn')) return 'rejected';
    if (s.includes('active') || s.includes('granted') || s === 'cleared by legal') return 'active';
    // Status colours (2026-11-22, user): green = good to go (approved, active, completed / closed), red = negative,
    // yellow = your move, blue = with someone else.
    if (s.includes('approved') || s.includes('completed') || s.includes('closed')) return 'active';
    if (s.includes('declined') || s.includes('awaiting-copi')) return 'pending';
    if (s.includes('claim')) return 'pending';
    if (
      s.includes('pending') || s.includes('waiting') || s.includes('clarification') ||
      s.includes('returned-to-hod') || s.includes('scrutiny') || s.includes('review') ||
      s.includes('dean') || s.includes('lawyer') || s.includes('signed')
    ) return 'pending';
    if (s.startsWith('with ') || s.includes('ready for')) return 'pending';
    if (s.includes('draft') || s.includes('dormant') || s.includes('initiated')) return 'draft';
    return 'draft';
  }

  /* ESTEM chips (2026-11-18, user): a waiting status is yellow when it is the viewer's move and blue when it is
     with someone else. "Whose move" is read from the words of the status against this tab's role — a first pass. */
  const MY_MOVE = {
    // "Co-PI" is not the PI's move (2026-11-22): waiting for co-PIs is blue for the PI; a co-PI's decline is theirs.
    pi: [/(^|[^-])\bpi\b/, /clarification/, /claim/, /returned to pi/, /co-pi declined/],
    copi: [/co-?pi/, /invite/],
    hod: [/\bhead\b/, /\bhod\b/, /returned-to-hod/],
    dean: [/\bdean\b/],
    mou: [/mou team/],
    legal: [/lawyer/],
    ipr: [/ipr team/],
    admin: [/\badmin\b/]
  };
  function isMyMove(status) {
    const S = global.MyIITB && global.MyIITB.State;
    const role = S && S.getSession && (S.getSession() || {}).role;
    const pats = MY_MOVE[role];
    if (!pats) return true; // no role (sign-in page, document viewer) → keep yellow
    const s = String(status || '').toLowerCase();
    // Always yellow (AJ review, 2026-11-20, user): "Awaiting signatures", and chips that name the viewer's move.
    if (/awaiting signature|partially signed|for your review|invite received/.test(s)) return true;
    return pats.some((re) => re.test(s));
  }
  // Abhikalpa's status chip (UI-11, user 22 Dec): one icon per tone, the words always in the text colour.
  // icon-alert-circle is a triangle despite its name.
  const CHIP_ICON = { active: 'icon-status-check', pending: 'icon-alert-circle', info: 'icon-info', draft: 'icon-clock',
    closed: 'icon-clock', rejected: 'icon-close' };
  /** The chip itself: 136 px at most, one line; a longer label ends in "…" and slides to its end on hover or focus. */
  function chipMarkup(cls, text, extra, attrs) {
    const c = cls === 'granted' ? 'active' : CHIP_ICON[cls] ? cls : 'draft';
    return `<span class="status-badge ${c}${extra ? ' ' + extra : ''}"${attrs || ''}><svg class="chip-icon" aria-hidden="true"><use href="#${CHIP_ICON[c]}"></use></svg><span class="chip-label">${escapeHtml(text)}</span></span>`;
  }
  // Abhikalpa's slide: measured when the pointer or focus arrives; 40 px a second, never quicker than 0.6 s.
  function measureChip(chip) {
    const label = chip.querySelector('.chip-label');
    if (!label || (label.hasAttribute('data-cut') && getComputedStyle(label).whiteSpace === 'normal')) return;
    const range = document.createRange();
    range.selectNodeContents(label);
    const words = Math.max(range.getBoundingClientRect().width, label.scrollWidth);
    const over = Math.ceil(words - label.clientWidth);
    if (over > 1) {
      label.style.width = Math.ceil(words) + 'px';
      label.style.setProperty('--chip-slide', '-' + (over + 4) + 'px');
      label.style.setProperty('--chip-slide-time', Math.max(0.6, (over + 4) / 40).toFixed(2) + 's');
      label.dataset.cut = '';
    } else if (label.hasAttribute('data-cut')) {
      delete label.dataset.cut;
      label.removeAttribute('style');
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('mouseover', (e) => {
      const chip = e.target.closest && e.target.closest('.status-badge');
      if (chip && !chip.contains(e.relatedTarget)) measureChip(chip);
    });
    document.addEventListener('focusin', (e) => {
      const row = e.target.closest && e.target.closest('tr, li');
      if (row) row.querySelectorAll('.status-badge').forEach(measureChip);
    });
  }
  /** One chip, any colour class (active · pending · info · draft · closed · rejected · granted). A yellow chip that
   *  isn't the viewer's move turns blue. extra = more classes, attrs = raw attributes (title=…). */
  function chipHtml(cls, text, extra, attrs, mine) {
    let c = cls === 'granted' ? 'active' : cls;
    // mine = the caller already knows it is the viewer's move (stays yellow whatever the words say).
    // Four colours only (2026-11-23, user — no grey chips yet): yellow your move · blue with someone else · green · red.
    if (c === 'pending' && !mine && !isMyMove(text)) c = 'info';
    // Rule (2026-11-24, user — AJ review A3): when the next move is the viewer's, a "Waiting with …" / "With …" chip
    // says "Waiting with you", whatever the role (Dean, Head, PI, MOU team …).
    if (c === 'pending' && /^(waiting )?with /i.test(String(text || '')) && !/ for clarification/i.test(String(text))) text = 'Waiting with you';
    return chipMarkup(c, text, extra, attrs);
  }
  function statusBadge(status, label) {
    const text = label || status || 'Unavailable';
    const cls = statusBadgeClass(status);
    if (cls === 'pending' && isMyMove(text + ' ' + (status || ''))) return chipHtml('pending', text);
    return cls === 'pending' ? chipMarkup('info', text) : chipHtml(cls, text);
  }

  const PENDING_WITH_LABELS = {
    hod: 'Head', dean: 'Dean', pi: 'PI', copi: 'Co-PI',
    mou: 'MOU Team', legal: 'Lawyers', client: 'Client', iprt: 'IPR Team', office: 'IPR Office', admin: 'Admin'
  };

  function pendingWithLabel(pendingWith) {
    return PENDING_WITH_LABELS[pendingWith] || pendingWith || '';
  }

  /** Standalone "With <Role>" badge — who currently holds the record, independent of the
   * process-stage status badge (which describes what happened, not who's next). Skipped when
   * the status label already names the same role (e.g. "Waiting for Dean's approval") so the
   * row never shows two tags saying the same thing. Never shown for PI — the status label
   * (e.g. "Clarification requested by Head") already implies it's back with the PI. */
  function withBadge(pendingWith, statusLabel) {
    if (!pendingWith || pendingWith === 'pi') return '';
    const label = pendingWithLabel(pendingWith);
    if (statusLabel && String(statusLabel).toLowerCase().includes(String(label).toLowerCase())) return '';
    return `<span class="with-badge">With ${escapeHtml(label)}</span>`;
  }

  /** Rule 11 (2026-11-16): the chip names the status ("With client"); the running day count sits under it as
   *  meta — yellow within the service standard, red past it. inline: same, on one line (status lines). */
  /** Title (and actions) inside a table card's top edge, in place of a heading above it (2026-11-16, user). */
  function tableCardHeadHtml(title, actionsHtml, note) {
    return '<div class="table-card-head"><div class="table-card-title"><span>' + escapeHtml(title) + '</span>' +
      (note ? '<span class="table-card-note">' + escapeHtml(note) + '</span>' : '') + '</div>' +
      (actionsHtml ? '<div class="table-card-actions">' + actionsHtml + '</div>' : '') + '</div>';
  }

  /** Rule 19 (2026-11-17, user): a document name is a link that opens the document for viewing in a new
   *  tab; download happens there. Linked by document id (names repeat across versions), never by name. */
  function docLinkHtml(name, docId) {
    return '<a class="doc-link" href="' + MyIITB.ROOT + 'drona/document/?doc=' + encodeURIComponent(docId) + '" target="_blank" rel="noopener" title="' +
      escapeHtml(name) + '">' + escapeHtml(name) + '</a>';
  }

  /** Drona 4.2 (2026-11-22, user): a project out for clarification shows it in the chip — who asked, yellow
   *  for whoever has to answer, blue ("With PI / Head for clarification") for everyone else — then the days
   *  and the question itself on one clipped line (full text on hover). No discussion thread. */
  function clarifyChipHtml(p, opts) {
    if (!p || (p.status !== 'clarification' && p.status !== 'returned-to-hod')) return '';
    const S = global.MyIITB && global.MyIITB.State;
    const session = (S && S.getSession && S.getSession()) || {};
    const atPi = p.status === 'clarification';
    const c = p.clarify || {};
    let mine;
    let text;
    if (Array.isArray(c.asked)) {
      // Ask whom (2026-11-22): yellow for each person still asked; blue "With PI and co-PI for clarification" for the rest.
      mine = !!(S.clarifyEntryFor && S.clarifyEntryFor(p, session));
      const open = c.asked.filter((a) => !a.answer).map((a) => a.kind);
      const words = [['pi', 'PI'], ['copi', 'co-PI'], ['hod', 'Head']].filter(([k]) => open.indexOf(k) !== -1).map(([, w]) => w);
      text = mine ? (c.from === 'dean' ? (c.fromWord || 'Dean') : 'Head') + ' asked for clarification'
        : 'With ' + (words.join(' and ') || 'others') + ' for clarification';
    } else {
      mine = atPi ? (session.role === 'pi' && (!p.piCode || p.piCode === session.code)) : session.role === 'hod';
      text = mine ? (atPi ? 'Head asked for clarification' : 'Dean asked for clarification')
        : (atPi ? 'With PI for clarification' : 'With Head for clarification');
    }
    const chip = chipHtml(mine ? 'pending' : 'info', text, '', '', true);
    if (opts && opts.inline) return chip;
    // One line under the chip in list tables (2026-12-09, user): the days with whoever must answer ("3 days with
    // you"); the initiated count and the question are its hover.
    const info = S && S.waitingInfo ? S.waitingInfo('projects', p) : null;
    if (!info) return chip;
    const dw = (n) => n + (n === 1 ? ' day' : ' days');
    const asked = Array.isArray(c.asked) ? [['pi', 'PI'], ['copi', 'co-PI'], ['hod', 'Head']]
      .filter(([k]) => c.asked.some((a) => !a.answer && a.kind === k)).map(([, w]) => w).join(' and ') : '';
    const who = mine ? 'you' : (asked || (atPi ? 'PI' : 'Head'));
    const tip = ['Initiated ' + dw(info.initDays || info.days) + ' ago', c.question ? '“' + c.question + '”' : '',
      'Service standard: ' + info.limit + ' days'].filter(Boolean).join(' · ');
    return chip + '<p class="cell-meta wait-meta' + (info.late ? ' cell-meta-error' : '') + '" title="' +
      escapeHtml(tip) + '">' + escapeHtml(dw(info.withDays || info.days) + ' with ' + who) + '</p>';
  }
  /** The answer that came back, as one clipped line under the chip ("PI answered: …"). */
  function clarifyAnswerHtml(p) {
    const c = p && p.clarify;
    if (!c) return '';
    if (Array.isArray(c.asked)) {
      return c.asked.filter((a) => a.answer).map((a) => '<p class="cell-meta clar-line" title="' + escapeHtml(a.answer) + '">' +
        escapeHtml(a.name) + ' answered: “' + escapeHtml(a.answer) + '”</p>').join('');
    }
    if (!c.answer) return '';
    const who = c.answeredBy === 'hod' ? 'Head' : 'PI';
    return '<p class="cell-meta clar-line" title="' + escapeHtml(c.answer) + '">' + who + ' answered: “' + escapeHtml(c.answer) + '”</p>';
  }

  function statusDaysHtml(info, opts) {
    if (!info) return '';
    const o = opts || {};
    // Anything with a day count is waiting on someone: yellow when it is the viewer's move, blue otherwise.
    // info.signers (Awaiting signatures): who still signs, on hover (2026-11-22, user).
    const chip = chipHtml('pending', info.label, '', info.signers ? ' title="' + escapeHtml(info.signers) + '"' : '', info.mine);
    // Days are grey within the service standard, red past it (UI-14, user 15 Dec — was yellow).
    const cls = info.late ? 'cell-meta-error' : '';
    const dw = (n) => n + (n === 1 ? ' day' : ' days');
    const std = 'Service standard: ' + info.limit + ' days';
    // List tables (2026-12-09, user): one line under the chip, the rest on its hover. Projects: the days with whoever
    // has it now ("3 days with Head"), the initiated count on hover; o.warn (e.g. "Active MOU needed") takes the line
    // instead and the days move to its hover; o.hover adds to the hover. Waiting for MOU: "Approved 3 days ago".
    if (o.list && info.withDays != null) {
      const who = info.mine || isMyMove(info.label) ? 'you' : (info.at || 'them');
      const step = info.approvedBy ? 'Approved ' + dw(info.withDays) + ' ago' : dw(info.withDays) + ' with ' + who;
      const tip = (info.approvedBy ? ['By ' + info.approvedBy] : [])
        .concat(o.warn ? [step] : [], ['Initiated ' + dw(info.initDays) + ' ago'], o.hover ? [o.hover] : [], [std]).join(' · ');
      return o.warn
        ? chip + '<p class="status-date status-warn" title="' + escapeHtml(tip) + '">' + escapeHtml(o.warn) + '</p>'
        : chip + '<p class="cell-meta wait-meta ' + cls + '" title="' + escapeHtml(tip) + '">' + escapeHtml(step) + '</p>';
    }
    // Projects (2026-11-24, user — AJ review B5): two counts, "Initiated 8 days ago" and "3 days with you / with Head".
    if (!info.meta && info.withDays != null) {
      const who = info.mine || isMyMove(info.label) ? 'you' : (info.at || 'them');
      const a = 'Initiated ' + dw(info.initDays) + ' ago';
      const b = dw(info.withDays) + ' with ' + who;
      const tip = ' title="' + std + '"';
      return o.inline
        ? chip + ' <span class="wait-meta ' + cls + '"' + tip + '>' + escapeHtml(a + ' · ' + b) + '</span>'
        : chip + '<p class="cell-meta wait-meta ' + cls + '"' + tip + '>' + escapeHtml(a) + '</p><p class="cell-meta wait-meta ' + cls + '"' + tip + '>' + escapeHtml(b) + '</p>';
    }
    // List tables (UI-14): o.line — the next step (an interview date) or a hold ("Offer letter on hold", with o.lineCls
    // 'cell-meta-warn') — takes the one line under the chip; the days move to its hover, with o.hover.
    if (!o.inline && o.line) {
      const tip = escapeHtml([info.meta || dw(info.days)].concat(o.hover ? [o.hover] : [], [std]).join(' · '));
      return chip + '<p class="cell-meta' + (o.lineCls ? ' ' + o.lineCls : '') + '" title="' + tip + '">' + escapeHtml(o.line) + '</p>';
    }
    const meta = escapeHtml(info.meta || (info.days + ' days'));
    return o.inline
      ? chip + ' <span class="wait-meta ' + cls + '" title="Service standard: ' + info.limit + ' days">' + meta + '</span>'
      : chip + '<p class="cell-meta wait-meta ' + cls + '" title="Service standard: ' + info.limit + ' days">' + meta + '</p>';
  }
  /* Department short names (rule 14, 2026-11-12): reference lines in tables use the common campus
   * abbreviation; the full name shows on hover. Unknown names pass through unchanged. */
  const DEPT_SHORT = {
    'Aerospace Engineering': 'AE',
    'Biosciences and Bioengineering': 'BSBE',
    'Centre for Technology Alternatives for Rural Areas': 'CTARA',
    'Centre of Studies in Resources Engineering': 'CSRE',
    'Chemical Engineering': 'ChE',
    'Chemistry': 'Chem',
    'Civil Engineering': 'CE',
    'Climate Studies': 'Climate Studies',
    'Computer Science and Engineering': 'CSE',
    'Desai Sethi School of Entrepreneurship': 'DSSE',
    'Earth Sciences': 'ES',
    'Economics': 'Econ',
    'Educational Technology': 'ET',
    'Electrical Engineering': 'EE',
    'Energy Science and Engineering': 'ESE',
    'Environmental Science and Engineering': 'ESED',
    'Humanities and Social Sciences': 'HSS',
    'Industrial Design Centre': 'IDC',
    'Industrial Engineering and Operations Research': 'IEOR',
    'Mathematics': 'Maths',
    'Mechanical Engineering': 'ME',
    'Metallurgical Engineering and Materials Science': 'MEMS',
    'Physics': 'Physics',
    'Shailesh J. Mehta School of Management': 'SJMSOM',
    'Systems and Control Engineering': 'SysCon'
  };
  function deptShort(name) {
    const n = String(name || '').trim();
    return DEPT_SHORT[n] || n;
  }

  /** Waiting chip (2026-11-22, user): the chip is only the status ("Waiting with Head"), coloured by whose move it is —
   *  yellow yours, blue someone else's. The days are a meta line under it, yellow within the standard, red past it
   *  (never a red chip for lateness). inline: the days sit beside the chip (status lines on detail / hiring pages). */
  /** Approval chain as contact cards (A4 + B1, AJ review, 2026-11-24, user). rows = arrays of people
   *  {ref, name, lines: [string | {t, mono}], state: 'done' | 'current' | 'next', title}. The person it is waiting with
   *  has a yellow outline (no size change, rule 12); people who have already approved / accepted get a small green ✓
   *  on their role line. One row per array (e.g. the approvers, then the MOU people, then dealing staff).
   *  Projects use it first; MOU, hiring and ESTEM can pass their own rows later. */
  /** Contact cards in rows (Parties on the MOU page). Since E1 (user R1-11) they are only the contacts: who it is
   *  with shows in the chain at the top, not as an outline here. */
  function partyCardsHtml(rows) {
    const card = (p) => '<div class="mou-person">' +
        '<p class="mou-person-ref">' + escapeHtml(p.ref || '') + '</p>' +
        '<p class="mou-person-name">' + escapeHtml(p.name || '—') + '</p>' +
        (p.lines || []).filter((l) => l && (l.t || typeof l === 'string'))
          .map((l) => '<p class="mou-person-meta' + (l.mono ? ' mono' : '') + '">' + escapeHtml(l.t || l) + '</p>').join('') +
        '</div>';
    return (rows || []).filter((r) => r && r.length)
      .map((r) => '<div class="mou-people chain-row">' + r.map(card).join('') + '</div>').join('');
  }

  /** Approval strip (spec approval-strip.md, 2026-12-03, user — from the ESTEM approval strip). Three tiles, each
   *  stage = { label: 'Previous' | 'Current' | 'Next' | 'Final approval', state: 'done' | 'current' | 'todo' | 'ended',
   *  mine, role, name, contact: {landline, mobile}, email, sub, endedText,
   *  groups: [{ title: 'To accept' | 'To approve', people: [{ role, name, contact, email, done, mine, sub }] }], summary }.
   *  A stage with groups is a multi-person stage: summary on the tile + "Show people", the box opens in place. */
  function stripContactHtml(c, email) {
    c = c || {};
    const last4 = c.landline ? landlineExt(c.landline) : '';
    const tip = [c.landline ? 'Landline ' + c.landline : '', c.mobile ? 'Mobile ' + c.mobile : '', email || ''].filter(Boolean).join(' · ');
    return last4 ? '<span class="strip-phone" title="' + escapeHtml(tip) + '">' + escapeHtml(last4) + '</span>' : '';
  }
  function stripInitial(name) { const n = String(name || '').trim(); return n ? n.charAt(0).toUpperCase() : '?'; }
  function stripTick() {
    return '<span class="strip-tick"><svg aria-hidden="true"><use href="#icon-check"></use></svg></span>';
  }
  function stripPersonHtml(p, cls) {
    p = p || {};
    return '<div class="' + cls + (p.done ? ' is-done' : '') + (p.mine ? ' is-mine' : '') + '">' +
      '<span class="strip-dot">' + escapeHtml(stripInitial(p.name)) + (p.done ? stripTick() : '') + '</span>' +
      '<span class="strip-meta"><span>' + escapeHtml(p.role || '') + '</span>' + stripContactHtml(p.contact, p.email) + '</span>' +
      '<span class="strip-name">' + escapeHtml(p.name || '—') + '</span>' +
      (p.sub ? '<span class="strip-sub">' + escapeHtml(p.sub) + '</span>' : '') +
      '</div>';
  }
  function apContact(c, email) {
    c = c || {};
    const last4 = c.landline ? landlineExt(c.landline) : '';
    const tip = [c.landline ? 'Landline ' + c.landline : '', c.mobile ? 'Mobile ' + c.mobile : '', email || ''].filter(Boolean).join(' · ');
    return last4 ? ' · <span class="ap-phone" title="' + escapeHtml(tip) + '">' + escapeHtml(last4) + '</span>' : '';
  }
  /** Form stepper (PRJ-2, DS: Abhikalpa Stepper.tsx, user 11 and 22 Dec): 48 px circles — done filled with a tick,
   *  current a 2 px ring with its number bold, upcoming a 1 px grey ring; the name under its circle (beside it down the
   *  page, no "Step N" shown); the line takes the accent once passed. Across from a 640 px container. Our one addition:
   *  'off' = not needed for this project, greyed, never clickable. The approval chain uses the same marks.
   *  steps: [{ go, label, state: 'done'|'current'|'upcoming'|'off', can }] — can = clickable. */
  function formStepperHtml(steps) {
    const cur = steps.findIndex((s) => s.state === 'current');
    const words = { done: 'Completed', current: 'Current step', upcoming: 'Not started', off: 'Not needed for this project' };
    return '<ol class="fsx-list">' + steps.map((s, i) => {
      const circle = s.state === 'done' ? '<svg aria-hidden="true"><use href="#icon-check"></use></svg>' : String(i + 1);
      const inner = '<span class="fsx-circle" aria-hidden="true">' + circle + '</span><span class="fsx-words">' +
        '<span class="sr-only">Step ' + (i + 1) + ', </span><span class="fsx-name">' + escapeHtml(s.label) + '</span>' +
        '<span class="sr-only">, ' + words[s.state] + '</span></span>';
      const line = i < steps.length - 1 ? '<span class="fsx-line' + (i < cur ? ' is-passed' : '') + '" aria-hidden="true"></span>' : '';
      const target = s.can && s.state !== 'off' && s.state !== 'current'
        ? '<button type="button" class="fsx-target" data-go="' + s.go + '">' + inner + '</button>'
        : '<div class="fsx-target"' + (s.state === 'off' ? ' title="Not needed for this project"' : '') + '>' + inner + '</div>';
      return '<li class="fsx-step is-' + s.state + '"' + (s.state === 'current' ? ' aria-current="step"' : '') + '>' + line + target + '</li>';
    }).join('') + '</ol>';
  }
  /** Approval chain (UI-42, DS: Abhikalpa ApprovalChain.tsx, user 22 Dec). Each stage is a bar and a pill (its mark and its
   *  name), with who acts there, where it stands and when in words under it. Nothing on hover or behind a click.
   *  Done = solid bar, filled tick · current = dashed bar, 2 px ring · to come = 1 px grey · returned (amber, back arrow) ·
   *  rejected (red, cross) · onHold (grey, pause) · stopped (grey, square: withdrawn or abandoned, the last stage).
   *  Several people at a stage split its bar. Across when each stage has its width, else down the page; under a 640 px
   *  window two or more approved stages fold behind a button.
   *  o = { label, chains: [{ title, stages: [stage] }] } — one chain each for the project, its agreement and its ethics.
   *  stage = { label, state, people: [person], needs, status, when, note }   status replaces the state's own word
   *  person = { name, role, state, status, contact, email }   contact: the extension; at the stage where the record
   *  stands, also the mobile and the email. */
  const APC = {
    done: { tone: 'accent', word: 'Done', sign: 'icon-check' }, current: { tone: 'accent', word: 'Now' },
    returned: { tone: 'warning', word: 'Sent back', sign: 'icon-undo' }, rejected: { tone: 'error', word: 'Rejected', sign: 'icon-close' },
    onHold: { tone: 'neutral', word: 'On hold', sign: 'pause' }, stopped: { tone: 'neutral', word: 'Stopped', sign: 'square' },
    toCome: { tone: 'grey', word: 'To come' }
  };
  const APC_STANDS = /^(current|returned|rejected|onHold|stopped)$/;
  let apcSeq = 0;
  /** Across needs 128 px a stage (more when a split bar does) and 8 px between: one container rule per width. */
  function apcAcross(least) {
    const id = 'apc-across-' + least;
    if (typeof document === 'undefined' || document.getElementById(id)) return;
    const c = '.apc-list[data-least="' + least + '"]';
    const el = document.createElement('style');
    el.id = id;
    el.textContent = '@container apc (min-width: ' + least + 'px) {' +
      c + ' { flex-direction: row; }' +
      c + ' > .apc-stage { flex: 1 1 0; flex-direction: column; padding-bottom: 0; }' +
      c + ' .apc-bar { flex-direction: row; width: auto; height: 2px; }' +
      c + ' .apc-piece { min-width: 24px; min-height: 0; width: auto; height: var(--apc-weight); --apc-angle: 90deg; } }';
    document.head.appendChild(el);
  }
  function approvalChainHtml(o) {
    const mark = (state, cls) => {
      const s = APC[state].sign;
      return '<span class="apc-mark' + cls + '" aria-hidden="true">' + (!s ? '' : s === 'pause' || s === 'square'
        ? '<i class="apc-' + s + '"></i>' : '<svg><use href="#' + s + '"></use></svg>') + '</span>';
    };
    const look = (state) => 'data-state="' + state + '" data-tone="' + APC[state].tone + '"';
    const line = (cls, t) => (t ? '<span class="' + cls + '">' + escapeHtml(t) + '</span>' : '');
    const who = (p) => line('apc-who', p.name + (p.role ? ', ' + p.role : ''));
    const contact = (p, full) => {
      const c = p.contact || {};
      return (c.landline ? line('apc-line num', landlineExt(c.landline)) : '') +
        (full && c.mobile ? line('apc-line num', c.mobile) : '') + (full ? line('apc-line', p.email) : '');
    };
    const chains = ((o && o.chains) || []).filter((c) => c && (c.stages || []).length);
    if (!chains.length) return '';
    return '<div class="apc-wrap">' + chains.map((c) => {
      const stages = c.stages.map((s) => Object.assign({}, s, { state: APC[s.state] ? s.state : 'toCome', people: (s.people || []).filter((p) => p && p.name) }));
      const stands = stages.findIndex((s) => APC_STANDS.test(s.state));
      const firstOpen = stages.findIndex((s) => s.state !== 'done');
      const upTo = stands >= 0 ? stands : firstOpen >= 0 ? firstOpen : stages.length - 1;
      const foldable = stages.slice(0, upTo).filter((s) => s.state === 'done').length;
      const fold = foldable >= 2;
      const need = Math.max.apply(null, [128].concat(stages.map((s) => (s.people.length > 1 ? s.people.length * 28 - 4 : 0))));
      const least = need * stages.length + 8 * (stages.length - 1);
      const across = stages.length >= 2 && stages.length <= 12;
      if (across) apcAcross(least);
      const id = 'apcList' + (++apcSeq);
      const items = stages.map((s, i) => {
        const several = s.people.length > 1;
        const stateOf = (p) => (APC[p.state] ? p.state : s.state);
        const full = (st) => APC_STANDS.test(st);
        return '<li class="apc-stage' + (fold && i < upTo && s.state === 'done' ? ' is-foldable' : '') + '" ' + look(s.state) + (i === stands ? ' aria-current="step"' : '') + '>' +
          '<span class="apc-bar" aria-hidden="true">' + (several ? s.people.map(stateOf) : [s.state]).map((st) => '<span class="apc-piece" ' + look(st) + '></span>').join('') + '</span>' +
          '<span class="apc-body"><span class="apc-pill">' + mark(s.state, '') + '<span class="apc-name">' + escapeHtml(s.label || '') + '</span></span>' +
          '<span class="apc-lines">' + (s.people.length === 1 ? who(s.people[0]) : '') + (several ? line('apc-line', s.needs) : '') +
          line(i === stands ? 'apc-now' : 'apc-line', (s.status || APC[s.state].word) + (s.when ? ', ' + s.when : '')) +
          line('apc-line', s.note) + (s.people.length === 1 ? contact(s.people[0], full(s.state)) : '') +
          (several ? '<span class="apc-people" role="list">' + s.people.map((p) => {
            const st = stateOf(p);
            return '<span class="apc-person" role="listitem" ' + look(st) + '>' + mark(st, ' is-person') + '<span class="apc-person-lines">' + who(p) +
              line('apc-line', p.status || APC[st].word) + contact(p, full(st)) + '</span></span>';
          }).join('') + '</span>' : '') +
          '</span></span></li>';
      }).join('');
      return '<div class="apc-chain" data-chain="' + escapeHtml(c.title || '') + '">' + (c.title ? '<h3 class="apc-title">' + escapeHtml(c.title) + '</h3>' : '') +
        (fold ? '<button type="button" class="apc-fold" aria-expanded="false" aria-controls="' + id + '" data-count="' + foldable + '">Show ' + foldable + ' approved stages</button>' : '') +
        '<ol class="apc-list" id="' + id + '"' + (across ? ' data-least="' + least + '"' : '') + ' aria-label="' + escapeHtml((o.label || 'Approval chain') + (c.title ? ': ' + c.title : '')) + '">' + items + '</ol></div>';
    }).join('') + '</div>';
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.apc-fold') : null;
      if (!btn) return;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Hide approved stages' : 'Show ' + btn.dataset.count + ' approved stages';
    });
    // A stage name too long for its pill shows whole on hover; one that fits has no tooltip.
    document.addEventListener('mouseover', (e) => {
      const pill = e.target.closest && e.target.closest('.apc-pill');
      const name = pill && pill.querySelector('.apc-name');
      if (name) pill.title = name.scrollWidth - name.clientWidth > 1 ? name.textContent : '';
    });
  }
  // UI-61: list pages pin their column headings right under the sticky .hub-top block, so each panel needs that
  // block's height (it changes when chips, filters or the standards line show or hide).
  if (typeof document !== 'undefined' && typeof ResizeObserver !== 'undefined') {
    const watchHubTops = () => document.querySelectorAll('.hub-panel > .hub-top').forEach((top) => {
      if (top.dataset.watched) return;
      top.dataset.watched = '1';
      new ResizeObserver(() => top.parentElement.style.setProperty('--hub-top', top.offsetHeight + 'px')).observe(top);
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchHubTops); else watchHubTops();
  }
  /** Thin people tiles (People on an active project): no stage label, no connectors. */
  function peopleTilesHtml(people) {
    const list = (people || []).filter((p) => p && p.name);
    if (!list.length) return '';
    return '<div class="people-tiles">' + list.map((p) => stripPersonHtml(p, 'people-tile')).join('') + '</div>';
  }

  /** One record header (A7, AJ review, 2026-11-24, user): every record page (Project · MOU · IPR · Staff) opens its
   *  details with the same block — what it is · code on the reference line, the title, the person it belongs to, and
   *  the status chip with its days (moved here from the line under the page header, which now names the action only).
   *  o = {ref, code, title, person, status (html)}. */
  function recordHeadHtml(o) {
    o = o || {};
    const ref = [o.code, o.ref] // code first, then the type (2026-11-24, user)
     .filter(Boolean).map(escapeHtml).join(" · ");
    return '<div class="record-head">' +
      '<div class="record-head-text">' +
      (ref ? '<p class="record-head-ref">' + ref + '</p>' : '') +
      '<h2 class="record-head-title">' + escapeHtml(o.title || "Untitled") + '</h2>' +
      (o.person ? '<p class="record-head-person">' + escapeHtml(o.person) + '</p>' : '') +
      '</div>' +
      (o.status ? '<div class="record-head-status">' + o.status + '</div>' : '') +
      '</div>';
  }

  function waitingBadge(info, opts) {
    if (!info) return '';
    return statusDaysHtml(info, opts);
  }

  /** Rule 10 (2026-11-18, user): a landline shows only its last 4 digits — the campus extension most people dial.
   *  The full number stays in the tooltip. */
  function landlineExt(landline) {
    const digits = String(landline || '').replace(/\D/g, '');
    return digits.length > 4 ? digits.slice(-4) : String(landline || '');
  }

  /** Two contact lines, one after the other: extension, then mobile (rule 10, 2026-11-18). */
  function contactLinesHtml(c, cls) {
    if (!c) return '';
    const k = cls || 'cell-meta';
    return (c.landline ? `<p class="${k} contact-line" title="Landline ${escapeHtml(c.landline)} (placeholder)">${escapeHtml(landlineExt(c.landline))}</p>` : '') +
      (c.mobile ? `<p class="${k} contact-line" title="Mobile (placeholder)">${escapeHtml(c.mobile)}</p>` : '');
  }

  /** Rule 10: a person's name with their extension and mobile under it (placeholder numbers). */
  function personContactHtml(name, opts) {
    const o = opts || {};
    if (!name || name === '—') return '<p class="cell-primary">—</p>';
    const S = global.MyIITB && global.MyIITB.State;
    const c = S && S.contactFor ? S.contactFor({ name, code: o.code, role: o.role, landline: o.landline }) : null;
    const tag = o.nameTag || 'p';
    return `<${tag} class="${o.nameClass || 'cell-primary'}">${escapeHtml(name)}</${tag}>` +
      (o.meta ? `<p class="cell-meta">${escapeHtml(o.meta)}</p>` : '') +
      contactLinesHtml(c) +
      (o.email ? `<p class="cell-meta">${escapeHtml(o.email)}</p>` : '');
  }

  /* ---------- Patterns pending approval (Phase 4, 2026-11-12) — built for hiring, reusable elsewhere ---------- */

  /** Warn, don't block: what is held until a shortfall clears (rule 13 — sits under the status).
   *  h = { items: [{ text, hold }], reason }. Shows each hold once; the reason the owner gave follows. */
  function shortfallHtml(h, opts) {
    if (!h || !(h.items || []).length) return '';
    const o = opts || {};
    const holds = [];
    h.items.forEach((i) => { const t = i.hold || i.text; if (t && holds.indexOf(t) === -1) holds.push(t); });
    return `<div class="shortfall-line" role="note">${holds.map((t) => `<p class="shortfall-hold">${escapeHtml(t)}</p>`).join('')}` +
      (o.details ? h.items.map((i) => `<p class="shortfall-detail">${escapeHtml(i.text)}</p>`).join('') : '') +
      (h.reason ? `<p class="shortfall-reason">Reason given for proceeding: ${escapeHtml(h.reason)}</p>` : '') + '</div>';
  }

  /** One window per stage: the record's statuses in order, each with the day it began and how long it took.
   *  steps = [{ status, at (YYYY-MM-DD) }]; the last is the current one. todayKey closes the open step. */
  function statusTrailHtml(steps, todayKey) {
    if (!steps || !steps.length) return '';
    const d = (k) => new Date(String(k) + 'T00:00:00');
    const fmt = (k) => d(k).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const items = steps.map((s, i) => {
      const end = i < steps.length - 1 ? steps[i + 1].at : todayKey;
      const days = end ? Math.max(0, Math.round((d(end) - d(s.at)) / 864e5)) : null;
      const cur = i === steps.length - 1;
      return `<li class="status-trail-step${cur ? ' is-current' : ''}"><span class="st-name">${escapeHtml(s.status)}</span>` +
        `<span class="st-meta">${escapeHtml(fmt(s.at))}${days != null ? ' · ' + days + (days === 1 ? ' day' : ' days') + (cur ? ' so far' : '') : ''}</span></li>`;
    }).join('');
    return `<ol class="status-trail" aria-label="Status so far">${items}</ol>`;
  }

  /** Currency (PRJ-17b, 2026-12-07): a project's currency code → its symbol; no code = INR. */
  const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
  function currencySymbol(code) {
    return CURRENCY_SYMBOLS[code || 'INR'] || ((code || '') + ' ');
  }
  /** An amount with its currency's symbol and grouping: ₹1,00,000 · $100,000. */
  function money(n, code) {
    const c = code || 'INR';
    return currencySymbol(c) + Math.round(Number(n) || 0).toLocaleString(c === 'INR' ? 'en-IN' : 'en-US');
  }

  /** Invoice-style cost table: label · Expenditure · Balance, right-aligned under the cost columns (rule 4).
   *  rows = [{ label, spend, balance, note, emphasis }] — spend / balance are numbers or '' ; negative balances turn red. */
  function costTableHtml(rows, opts) {
    const o = opts || {};
    const inr = (n) => (n === '' || n == null) ? '—' : (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
    const body = (rows || []).map((r) => `<tr${r.emphasis ? ' class="is-request"' : ''}><td>${escapeHtml(r.label)}</td>` +
      `<td class="num">${typeof r.spend === 'string' && r.spend && isNaN(r.spend) ? escapeHtml(r.spend) : inr(r.spend)}${r.spendNote ? '<span class="hire-total-note">' + escapeHtml(r.spendNote) + '</span>' : ''}</td>` +
      `<td class="num${r.balance < 0 ? ' is-negative' : ''}">${inr(r.balance)}${r.note ? '<span class="hire-total-note">' + escapeHtml(r.note) + '</span>' : ''}</td></tr>`).join('');
    return `<div class="hire-budget"><table class="hire-totals cost-table"><thead><tr><th></th><th>${escapeHtml(o.spendHead || 'Expenditure')}</th><th>${escapeHtml(o.balanceHead || 'Balance')}</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function emptyState(message) {
    return `<div class="stub-notice">${escapeHtml(message)}</div>`;
  }

  /**
   * Shown on approver Decision panels (project / MOU / IPR / staff hiring).
   * Not used for candidate flows.
   */
  // opts.resultLine (project pages, UI rule 2 — 2026-11-11): one sentence stating the result of
  // inaction. Other apps keep the original two-part notice until their rules phase.
  /** An ethics row's small line (PRJ-12, sprint D3, user 15 Dec): what a ticked statement asks of the PI — the
   *  committee's clearance with its template linked, or the safety agreement. One copy for the form and the View. */
  function ethicsNoteHtml(o) {
    if (!o) return '';
    if (!o.board) return escapeHtml(o.pledge || '');
    return 'Requires ' + escapeHtml(o.board) + ' clearance — I will obtain and upload the approval using the <a href="' + escapeHtml(o.url || '#') +
      '" target="_blank" rel="noopener" title="' + escapeHtml(o.board + ' — ' + (o.boardName || '')) + '">' + escapeHtml(o.board) + ' template</a>.';
  }
  function autoApproveNotice(entityLabel, opts) {
    const label = entityLabel || 'This item';
    if (opts && opts.resultLine) {
      return `<div class="auto-approve-notice" role="note">${escapeHtml(label)} will be approved automatically in 3 days.</div>`;
    }
    return `<div class="auto-approve-notice" role="note">
      <strong>Auto-approval in 3 days.</strong>
      ${escapeHtml(label)} will be auto-approved if no action is taken within 3 days.
    </div>`;
  }

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  /** Walkthrough mode: skip required fields. Restore: MyIITB.setFormMandates(true) then reload. */
  var FORM_MANDATES_KEY = 'myiitb_v3_form_mandates';

  function skipFormMandates() {
    try {
      var q = new URLSearchParams(location.search).get('mandates');
      if (q === 'on' || q === '1') return false;
      if (q === 'off' || q === '0') return true;
      var stored = localStorage.getItem(FORM_MANDATES_KEY);
      if (stored === 'on' || stored === '1') return false;
      if (stored === 'off' || stored === '0') return true;
    } catch (e) { /* ignore */ }
    return true;
  }

  function wrapReqMarks(root) {
    var scope = root || document;
    scope.querySelectorAll('label, .form-prompt-required').forEach(function (el) {
      if (el.querySelector('.req-mark')) return;
      var html = el.innerHTML;
      if (html.indexOf('*') === -1) return;
      el.innerHTML = html.replace(/\s*\*(?=\s*<\/|\s*$)/, '<span class="req-mark" aria-hidden="true">*</span>');
    });
  }

  function applyFormMandateChrome(root) {
    wrapReqMarks(root);
    var skip = skipFormMandates();
    if (document.body) document.body.classList.toggle('skip-form-mandates', skip);
    var scope = root || document;
    scope.querySelectorAll('[required]').forEach(function (el) {
      el.setAttribute('data-was-required', '1');
      if (skip) el.removeAttribute('required');
    });
    if (!skip) {
      scope.querySelectorAll('[data-was-required="1"]').forEach(function (el) {
        el.setAttribute('required', '');
      });
    }
    scope.querySelectorAll('form').forEach(function (form) {
      if (skip) form.setAttribute('novalidate', '');
    });
  }

  function setFormMandates(enabled) {
    try {
      localStorage.setItem(FORM_MANDATES_KEY, enabled ? 'on' : 'off');
    } catch (e) { /* ignore */ }
    applyFormMandateChrome();
  }

  // Real, working download (not a stub) — this is a plain local page, not a sandboxed
  // Artifact, so a Blob + <a download> genuinely saves a file in the visitor's browser.
  // Content mirrors the boilerplate clauses newMouForm.js already drafts into a fresh MOU,
  // so the blank template and a submitted draft read the same way.
  function downloadIitbMouTemplate() {
    const lines = [
      'INDUSTRIAL RESEARCH AND CONSULTANCY CENTRE',
      'INDIAN INSTITUTE OF TECHNOLOGY BOMBAY',
      '',
      'MEMORANDUM OF UNDERSTANDING — TEMPLATE',
      '',
      'Between Indian Institute of Technology Bombay and [Party Name].',
      '',
      'Category: [Category]',
      'Purpose: [Purpose of agreement]',
      '',
      '1. Scope. The parties agree to collaborate as described herein.',
      '2. Term. [Duration] from the Signing Date recorded on execution.',
      '3. Confidentiality. Each party shall protect confidential information shared under this agreement.',
      '4. Intellectual Property. [IP ownership / joint-filing terms, per IITB IP Policy 2012 where IITB is a party.]',
      '5. Financial terms. [Total financial outlay, payment schedule, if any.]',
      '6. Governing law. This agreement shall be governed by the laws of India.',
      '',
      'Fill in the bracketed sections, then upload the completed draft on the New MOU form.',
      'Using this template as-is (unedited) counts as "IITB template" on that form — only tick',
      'the non-IITB checkbox if the other party is supplying their own paper instead.'
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IITB_MOU_Template.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  MyIITB.skipFormMandates = skipFormMandates;
  MyIITB.setFormMandates = setFormMandates;

  /* ---------- Offline round trip (pattern pending approval, Phase 4 §5 row 7 — 2026-11-12) ----------
     Download the files to review plus a decision sheet, fill the sheet anywhere, upload it back, see a summary,
     confirm. Built for hiring Scrutiny; nothing in here knows about hiring, so any bulk review can reuse it:
       Offline.buildCsv / parseCsv / readSheet   — the sheet
       Offline.placeholderPdf / zip / download    — the files (store-only ZIP, placeholder PDFs in the prototype)
       UI.offlineRoundTripHtml(opts)              — the card: downloads · upload · summary · Apply / Cancel */
  function csvCell(v) { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

  /** note (a "#" line on top, skipped on upload) · head [] · rows [[]] → CSV text. */
  function buildCsv(o) {
    const lines = (o.note ? ['# ' + o.note] : []).concat([o.head].concat(o.rows || []).map((r) => r.map(csvCell).join(',')));
    return lines.join('\n');
  }

  /** CSV text → rows (arrays); drops empty rows and "#" note lines. */
  function parseCsv(text) {
    const rows = []; let row = []; let cell = ''; let q = false;
    text = String(text || '').replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
      if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()) && !/^#/.test(r[0] || ''));
  }

  /** Uploaded text → { ok, missing[], records: [{ <lower-case heading>: value }] }. `required` = headings that must be there. */
  function readSheet(text, required) {
    const rows = parseCsv(text);
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const missing = (required || []).filter((h) => head.indexOf(h.toLowerCase()) === -1);
    const records = rows.map((r) => { const o = {}; head.forEach((h, i) => { o[h] = (r[i] || '').trim(); }); return o; });
    return { ok: !missing.length, missing, records };
  }

  /** A one-page PDF with a few lines of text — stands in for a stored file (CVs aren't stored in the prototype). */
  function placeholderPdf(lines) {
    const esc = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m).replace(/[^\x20-\x7E]/g, '?');
    const text = (lines || []).map((l, i) => 'BT /F1 ' + (i ? 11 : 16) + ' Tf 56 ' + (780 - i * 22) + ' Td (' + esc(l) + ') Tj ET').join('\n');
    const objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length ' + text.length + ' >>\nstream\n' + text + '\nendstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    ];
    let out = '%PDF-1.4\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    return out;
  }

  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) { crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /** [{ name, data: string }] → ZIP Blob (stored, no compression — enough for a prototype download). */
  function zip(files) {
    const enc = new TextEncoder(); const parts = []; const central = []; let offset = 0;
    const u16 = (n) => [n & 255, (n >>> 8) & 255];
    const u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name); const data = enc.encode(f.data); const crc = crc32(data);
      const common = [].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      const local = new Uint8Array([].concat(u32(0x04034b50), common));
      parts.push(local, name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += local.length + name.length + data.length;
    });
    const cdSize = central.reduce((n, p) => n + p.length, 0);
    const end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  }

  function downloadFile(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /** The round-trip card. opts: title, sub, downloads [{action, label}], uploadAction, uploadLabel, inputId, accept,
   *  lastDownload (meta line), plan (null until a file is read): { error, newSinceText, readback, changes, applyAction, cancelAction }. */
  function offlineRoundTripHtml(o) {
    const p = o.plan;
    let planHtml = '';
    if (p) {
      if (p.error) planHtml = '<div class="notice-line warn"><span class="nl-text">' + escapeHtml(p.error) + '</span></div>';
      else {
        const n = p.changes || 0;
        planHtml = (p.newSinceText ? '<div class="notice-line warn"><span class="nl-text">' + escapeHtml(p.newSinceText) + '</span></div>' : '') +
          '<div class="hire-readback">' + escapeHtml(p.readback) + '</div>' +
          '<div class="todo-actions"><button class="btn-outline" type="button" data-action="' + (p.cancelAction || 'plan-cancel') + '">Cancel</button>' +
          '<button class="btn-primary" type="button" data-action="' + (p.applyAction || 'plan-apply') + '"' + (n ? '' : ' disabled') + '>Apply ' + n + ' change' + (n === 1 ? '' : 's') + '</button></div>';
      }
    }
    return '<section class="wizard-body-card offline-trip"><h2 class="hire-card-title">' + escapeHtml(o.title || 'Work offline') + '</h2>' +
      (o.sub ? '<p class="hire-card-sub">' + escapeHtml(o.sub) + '</p>' : '') +
      '<div class="todo-actions hire-offline-actions">' +
      (o.downloads || []).map((d) => '<button class="btn-outline" type="button" data-action="' + d.action + '">' + escapeHtml(d.label) + '</button>').join('') +
      '<button class="btn-outline" type="button" data-action="' + (o.uploadAction || 'upload') + '">' + escapeHtml(o.uploadLabel || 'Upload filled sheet') + '</button>' +
      '<input type="file" id="' + o.inputId + '" accept="' + (o.accept || '.csv,text/csv') + '" hidden></div>' +
      (o.lastDownload ? '<p class="cell-meta">' + escapeHtml(o.lastDownload) + '</p>' : '') +
      planHtml + '</section>';
  }

  MyIITB.Offline = { buildCsv: buildCsv, parseCsv: parseCsv, readSheet: readSheet, placeholderPdf: placeholderPdf, zip: zip, download: downloadFile, crc32: crc32 };


  /* ---------- Toast (UI-37, user 18 Dec) ----------
     Abhikalpa's toast (KineticToaster + KineticNotification placement "toast"): one at a time, a new one in place of
     the last, 288 px, at the top end of the content just under the header, success tint + 3 px leading edge + menu
     shadow, a Dismiss button. Announced once through a polite live region. Closes itself after `ms` (2 s for
     "Draft saved"); the timer waits while the pointer or focus is on it. */
  const toast = { el: null, timer: null, left: 0, paused: false };
  function toastEl() {
    if (toast.el) return toast.el;
    const el = document.createElement('div');
    el.className = 'app-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.hidden = true;
    el.innerHTML = '<svg class="app-toast-icon" aria-hidden="true"><use href="#icon-check-circle"></use></svg>' +
      '<p class="app-toast-msg"></p>' +
      '<button class="app-toast-close" type="button" aria-label="Dismiss"><svg aria-hidden="true"><use href="#icon-close"></use></svg></button>';
    el.querySelector('.app-toast-close').addEventListener('click', hideToast);
    const pause = () => { toast.paused = true; clearTimeout(toast.timer); };
    const resume = () => { toast.paused = false; armToast(); };
    el.addEventListener('pointerenter', pause); el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause); el.addEventListener('focusout', resume);
    document.body.appendChild(el);
    toast.el = el;
    return el;
  }
  function armToast() {
    clearTimeout(toast.timer);
    if (!toast.paused && toast.left > 0) toast.timer = setTimeout(hideToast, toast.left);
  }
  function hideToast() {
    clearTimeout(toast.timer);
    if (!toast.el || toast.el.hidden) return;
    toast.el.classList.remove('is-in');
    setTimeout(() => { if (!toast.el.classList.contains('is-in')) toast.el.hidden = true; }, 200);
  }
  function showToast(message, opts) {
    const o = opts || {};
    const el = toastEl();
    // Line it up with the end of the content area, as Abhikalpa holds it in the window.
    const main = document.querySelector('.app-main');
    const box = main ? main.getBoundingClientRect() : null;
    el.style.right = box ? (document.documentElement.clientWidth - box.right) + 'px' : '0px';
    const msg = el.querySelector('.app-toast-msg');
    const same = !el.hidden && msg.textContent === message;
    if (!same) msg.textContent = message; // the same toast again only restarts its timer — announced once
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-in'));
    toast.left = o.ms || 2000;
    armToast();
  }
  MyIITB.Toast = { show: showToast, hide: hideToast };

  /* ---------- Hold to delete (UI-36, user 18 Dec) ----------
     Delete runs only after a 3 s press-and-hold (mouse, touch, or Enter / Space held). A red fill sweeps across the
     button while held; letting go early cancels it. A short click says "Hold to delete" on the button for a moment. */
  function holdToDelete(btn, onDone, ms) {
    const dur = ms || 3000;
    btn.classList.add('btn-hold-delete');
    btn.style.setProperty('--hold-ms', dur + 'ms');
    btn.title = 'Hold for 3 seconds to delete';
    btn.setAttribute('aria-description', 'Hold for 3 seconds to delete the draft');
    const label = btn.textContent;
    btn.innerHTML = '<span class="hold-fill" aria-hidden="true"></span><span class="hold-label"></span>';
    const text = btn.querySelector('.hold-label');
    text.textContent = label;
    let timer = null, started = 0, hintTimer = null;
    function start(e) {
      if (timer || btn.disabled) return;
      if (e && e.type === 'pointerdown') { if (e.button !== 0) return; btn.setPointerCapture && btn.setPointerCapture(e.pointerId); }
      started = Date.now();
      clearTimeout(hintTimer); text.textContent = label;
      btn.classList.add('is-holding');
      timer = setTimeout(() => { timer = null; btn.classList.remove('is-holding'); btn.classList.add('is-done'); onDone(); }, dur);
    }
    function stop() {
      if (!timer) return;
      clearTimeout(timer); timer = null;
      btn.classList.remove('is-holding');
      if (Date.now() - started < 600) { // a click, not a hold: say how
        text.textContent = 'Hold to delete';
        clearTimeout(hintTimer); hintTimer = setTimeout(() => { text.textContent = label; }, 1500);
      }
    }
    btn.addEventListener('pointerdown', start);
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(e); } });
    btn.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') stop(); });
    btn.addEventListener('click', (e) => e.preventDefault()); // a click alone never deletes
    btn.addEventListener('contextmenu', (e) => { if (timer) e.preventDefault(); }); // long-press on touch
  }
  MyIITB.holdToDelete = holdToDelete;

  /* ---------- Form drafts (UI rule 5 — Phase 5, 2026-11-12) ----------
     Autosave + owner Delete, for any big form that has no save bar of its own (New IPR, New MOU). Drafts live in
     their own collection (iprDrafts / mouDrafts), never in the records list, so no queue sees them; the owner finds
     them at the top of their list. Each autosave shows a toast for 2 s: the first says where the draft lives, later ones "Draft saved successfully." (UI-37, user 18 Dec).
     The draft is a snapshot of the form's named controls; reopening restores them. */
  function formDraftAttach(o) {
    const S = MyIITB.State;
    const form = o.form;
    const session = (S.getSession && S.getSession()) || {};
    const params = new URLSearchParams(global.location.search);
    let draftId = params.get('draft') || '';
    let savedAt = '';
    let timer = null;

    // The form's title strip (not sticky, no buttons) and Delete in the footer: Back · Delete · Submit (UI-36, user 18 Dec).
    const bar = document.createElement('div');
    bar.className = 'form-savebar is-static';
    o.mount.insertBefore(bar, o.mount.firstChild);
    if (o.heading) bar.innerHTML = '<h1 class="form-band-title">' + escapeHtml(o.heading) + '</h1>';
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn-outline'; del.textContent = 'Delete'; del.hidden = true;
    if (o.deleteBefore && o.deleteBefore.parentNode) o.deleteBefore.parentNode.insertBefore(del, o.deleteBefore);

    function controls() {
      return Array.prototype.filter.call(form.elements, (el) => (el.id || el.name) && el.type !== 'file' && el.type !== 'submit' && el.type !== 'button');
    }
    function snapshot() {
      const v = {};
      controls().forEach((el) => {
        if (el.type === 'radio') { if (el.checked) v['radio:' + el.name] = el.value; return; }
        if (el.type === 'checkbox') { v[el.id || el.name] = !!el.checked; return; }
        v[el.id || el.name] = el.value;
      });
      return v;
    }
    function restore(v) {
      controls().forEach((el) => {
        if (el.type === 'radio') {
          if (v['radio:' + el.name] === el.value) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); }
          return;
        }
        const k = el.id || el.name;
        if (!(k in v)) return;
        if (el.type === 'checkbox') el.checked = !!v[k]; else el.value = v[k];
        el.dispatchEvent(new Event(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', { bubbles: true }));
      });
    }
    function stampNow() {
      return new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    }
    function save(quiet) {
      const firstSave = !draftId; // the first save says where the draft lives; later ones just confirm (UI-37, user 18 Dec)
      if (!draftId) draftId = o.kind + '-draft-' + Date.now();
      timer = null;
      savedAt = stampNow();
      S.upsert(o.collection, { id: draftId, kind: o.kind, owner: session.code || '', ownerRole: session.role || '',
        title: (o.title && o.title()) || '', savedAt: new Date().toISOString(), values: snapshot() });
      if (!params.get('draft')) {
        const u = new URL(global.location.href); u.searchParams.set('draft', draftId);
        global.history.replaceState(null, '', u);
      }
      paint();
      if (!quiet) showToast(firstSave ? 'Draft saved. ' + (o.savedIn || 'You can come back to it from your list.') : 'Draft saved successfully.');
    }
    // Delete shows once a field is filled (or a draft reopens); a 3 s hold deletes it — no confirm step.
    let touched = false;
    function paint() { del.hidden = !(draftId || touched); }
    holdToDelete(del, () => { // 3 s hold, no confirm (UI-36, user 18 Dec)
      clearTimeout(timer); timer = null; hideToast();
      if (draftId) S.remove(o.collection, draftId);
      global.location.href = o.afterDelete;
    });
    let restoring = false;
    const later = () => {
      if (restoring) return; // reopening a draft is not an edit
      if (!touched) { touched = true; paint(); }
      clearTimeout(timer); timer = setTimeout(() => save(), 800);
    };
    form.addEventListener('input', later);
    form.addEventListener('change', later);
    // Leaving the page (Back, closing the tab) saves what is pending, without a toast.
    global.addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); timer = null; save(true); } });

    if (draftId) {
      const d = S.findById(o.collection, draftId);
      if (d && d.values) { restoring = true; restore(d.values); restoring = false; savedAt = d.savedAt ? new Date(d.savedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; }
      else draftId = '';
    }
    paint();
    return { clear: () => { clearTimeout(timer); timer = null; if (draftId) S.remove(o.collection, draftId); } };
  }

  /** The signed-in person's drafts in a collection, newest first — for the top of their list. */
  function myFormDrafts(collection) {
    const S = MyIITB.State;
    const me = ((S.getSession && S.getSession()) || {}).code || '';
    return (S.list(collection) || []).filter((d) => d.owner === me).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  }

  MyIITB.FormDraft = { attach: formDraftAttach, mine: myFormDrafts };

  /* Text boxes grow as you type (2026-11-20, user). CSS field-sizing does it where supported; elsewhere this fits each
     textarea to its text on typing, on focus and once the page has loaded (the CSS min-height keeps 3 lines). */
  if (global.CSS && !(CSS.supports && CSS.supports('field-sizing', 'content')) && global.document) {
    const fit = (t) => { if (!t || t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; };
    document.addEventListener('input', (e) => fit(e.target), true);
    document.addEventListener('focusin', (e) => fit(e.target), true);
    global.addEventListener('load', () => document.querySelectorAll('textarea').forEach(fit));
  }

  /* Fixed column widths (2026-11-20, user): a list table (<table data-sortable>) takes its column widths from its
     first render with rows, then keeps them — a cell that changes (Delete draft confirm, sorting, a filter) no longer
     resizes the columns. Widths are stored as % so the table still fits a resized window. Tables already laid out
     fixed in CSS (e.g. the MOU team's list) are left alone. A new column set (another role's view) measures again. */
  if (global.document && global.MutationObserver) {
    const freeze = (table) => {
      const head = table.tHead && table.tHead.rows[0];
      if (!head || !table.offsetWidth) return;
      const ths = Array.from(head.cells);
      // A new set of headings (another role's columns) measures again (C7: no 8-block widths, user R4-12, UI-18).
      const key = ths.length + ':' + ths.map((th) => th.textContent.trim()).join('|') + ':' + (table.dataset.view || '');
      if (table.dataset.colsFrozen === key) return;
      if (table.dataset.colsFrozen == null && getComputedStyle(table).tableLayout === 'fixed') return;
      const body = table.tBodies[0];
      if (!body || !Array.from(body.rows).some((r) => !r.hidden && r.offsetParent && r.cells.length > 1)) return;
      const old = table.querySelector(':scope > colgroup[data-frozen]');
      if (old) { old.remove(); table.style.tableLayout = ''; }
      const spans = ths.map((th) => th.colSpan || 1);
      // Widths = the first render with rows (content-sized), kept as % from then on.
      const widths = ths.map((th) => th.getBoundingClientRect().width);
      const total = widths.reduce((s, w) => s + w, 0) || 1;
      const cg = document.createElement('colgroup');
      cg.setAttribute('data-frozen', '');
      widths.forEach((w, i) => {
        const col = document.createElement('col');
        if (spans[i] > 1) col.span = spans[i];
        col.style.width = (w / total * 100).toFixed(3) + '%';
        cg.appendChild(col);
      });
      table.insertBefore(cg, table.firstChild);
      table.style.tableLayout = 'fixed';
      table.dataset.colsFrozen = key;
    };
    let queued = false;
    const sweep = () => { queued = false; document.querySelectorAll('table[data-sortable]').forEach(freeze); };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
    new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    global.addEventListener('load', queue);
  }

  /* One-line meta (2026-11-18, user): a table line cut off with "…" shows its full text on hover — ahead of any hover
     text the line already carries (2026-12-09, UI-14): "2 days with Co-PI · Initiated 9 days ago · Service standard …". */
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('.data-table td .cell-meta, .data-table td .cell-sub, .data-table td .cell-ref, .data-table td .status-date');
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    const tip = el.getAttribute('title');
    if (!tip) el.setAttribute('title', text);
    else if (tip.indexOf(text) !== 0) el.setAttribute('title', text + ' · ' + tip);
  });

  /* Applet buttons = one verb (UI-RULES rule 20). The row title already names the object, so the button carries
     only the move. No icon on text buttons (2026-11-20, user). */
  function verbHtml(label) {
    return escapeHtml(label);
  }

  MyIITB.UI = {
    verbHtml: verbHtml,
    escapeHtml: escapeHtml,
    docLinkHtml: docLinkHtml,
    statusBadge: statusBadge,
    statusBadgeClass: statusBadgeClass,
    chipHtml: chipHtml,
    partyCardsHtml: partyCardsHtml,
    formStepperHtml: formStepperHtml,
    peopleTilesHtml: peopleTilesHtml,
    recordHeadHtml: recordHeadHtml,
    withBadge: withBadge,
    pendingWithLabel: pendingWithLabel,
    emptyState: emptyState,
    autoApproveNotice: autoApproveNotice,
    ethicsNoteHtml: ethicsNoteHtml,
    waitingBadge: waitingBadge,
    statusDaysHtml: statusDaysHtml,
    clarifyChipHtml: clarifyChipHtml,
    clarifyAnswerHtml: clarifyAnswerHtml,
    tableCardHeadHtml: tableCardHeadHtml,
    deptShort: deptShort,
    departmentNames: () => Object.keys(DEPT_SHORT),   // every department, A–Z (PRJ-1)
    personContactHtml: personContactHtml,
    landlineExt: landlineExt,
    contactLinesHtml: contactLinesHtml,
    shortfallHtml: shortfallHtml,
    statusTrailHtml: statusTrailHtml,
    costTableHtml: costTableHtml,
    currencySymbol: currencySymbol,
    approvalChainHtml: approvalChainHtml,
    money: money,
    offlineRoundTripHtml: offlineRoundTripHtml,
    qs: qs,
    applyFormMandateChrome: applyFormMandateChrome,
    downloadIitbMouTemplate: downloadIitbMouTemplate
  };

  function bootMandateChrome() {
    applyFormMandateChrome();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootMandateChrome);
  } else {
    bootMandateChrome();
  }
})(window);
