/**
 * Prototype V3 — dashboardRenderer.js
 * List / table rendering for hub pages.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function mouCodeFromProject(p) {
    if (!p) return '';
    const raw = String(p.mouStatus || '').trim();
    const fromStatus = (raw.match(/MOU\/[\w./-]+/i) || [])[0];
    if (fromStatus) return fromStatus;
    return '';
  }

  function findLinkedMou(p) {
    const code = mouCodeFromProject(p);
    if (!code) return null;
    return MyIITB.State.findById('mous', code) ||
      (MyIITB.State.list('mous') || []).find((m) => m.code === code) ||
      null;
  }

  function shortMouLabel(p) {
    if (!p) return 'MOU — —';
    if (!p.mouRequired) return 'MOU not required';
    const raw = String(p.mouStatus || '').trim();
    if (!raw || /not required/i.test(raw)) return 'MOU required';
    if (/active/i.test(raw)) {
      const code = mouCodeFromProject(p);
      return code ? 'MOU ' + code + ' · Active' : 'MOU Active';
    }
    if (/in progress/i.test(raw)) {
      const code = mouCodeFromProject(p);
      return code ? 'MOU ' + code + ' · In progress' : 'MOU in progress';
    }
    if (/draft|separately|not yet|pending|answer pending|required/i.test(raw)) return 'MOU required';
    return raw.length > 42 ? 'MOU — ' + raw.slice(0, 40) + '…' : 'MOU — ' + raw;
  }

  function mouLineHtml(p, UI) {
    const label = shortMouLabel(p);
    const mou = findLinkedMou(p);
    if (!mou) {
      return `<p class="cell-meta">${UI.escapeHtml(label)}</p>`;
    }
    const id = UI.escapeHtml(mou.id || mou.code);
    return `<p class="cell-meta"><a class="mou-inline-link" href="${MyIITB.ROOT}drona/mous/?type=mou" data-open-mou="${id}">${UI.escapeHtml(label)}</a></p>`;
  }

  function projectAudience(session) {
    const role = (session && session.role) || 'pi';
    if (role === 'hod') return 'hod';
    if (role === 'dean') return 'dean';
    if (role === 'copi') return 'copi';
    return 'pi';
  }

  /** Role-specific projects table headers (mutates thead row if present). */
  function applyProjectsTableHeaders(table, audience) {
    if (!table) return;
    const theadRow = table.querySelector('thead tr');
    if (!theadRow) return;
    /* Columns size to their content: the first render with rows sets the widths, which then stay put (UI-18;
       the 8-block grid was dropped for the Projects list, 2026-12-16, user). */
    // IRCC staff (MOU team, IPR, Admin, Accounts …) share the Head's columns (2026-11-23, user).
    if (audience === 'hod' || audience === 'ircc') {
      // IRCC adds a thin Sr.No, like the MOU team's list (2026-11-23, user).
      theadRow.innerHTML = (audience === 'ircc' ? '<th class="col-no" data-nosort>Sr.No</th>' : '') + `
        <th class="col-primary">Project</th>
        <th>PI</th>
        <th>Funding agency</th>
        <th class="num">Funds</th>
        <th>Project staff</th>
        <th class="center col-status">Status</th>
        <th>Dealing staff</th>`;
    } else if (audience === 'dean') {
      // Dean (2026-11-24, user): Project · PI · Client · MOU · Invoice · Status · Dealing staff.
      theadRow.innerHTML = `
        <th>Project</th>
        <th>PI</th>
        <th>Client</th>
        <th>MOU</th>
        <th>Invoice</th>
        <th class="center col-status">Status</th>
        <th>Dealing staff</th>`;
    } else {
      theadRow.innerHTML = `
        <th class="col-primary">Project</th>
        <th>Funding agency</th>
        <th class="num">Funds</th>
        <th>Project staff</th>
        <th class="center col-status">Status</th>
        <th>Dealing staff</th>`;
    }
  }

  function agencyTypeMeta(p) {
    const bits = [p.clientType, p.nationality].filter(Boolean);
    // Avoid "Indian Industry · Indian" doubling
    if (bits.length === 2 && String(bits[0]).toLowerCase().indexOf(String(bits[1]).toLowerCase()) !== -1) {
      return bits[0];
    }
    return bits.join(' · ') || '';
  }

  /** Linked-MOU line under the project title (table meta rule, 2026-11-12): a link to the MOU record
   * only — "MOU/2026/045 — <party>". No state mixed in (that belongs to the MOU), never an action.
   * No MOU linked: "MOU required" as a plain state line; MOU not needed → no line at all. */
  function projectMouMetaHtml(p, UI) {
    const mou = findLinkedMou(p);
    if (mou) {
      const id = UI.escapeHtml(mou.id || mou.code);
      // Code only (2026-11-23, user): no MOU name / party on the projects list; the party shows on hover.
      const party = mou.party || mou.partyName || mou.title || '';
      const text = mou.code || mou.id;
      return `<p class="cell-meta cell-sub"><a class="mou-inline-link" href="${MyIITB.ROOT}drona/mous/?type=mou" data-open-mou="${id}" title="${UI.escapeHtml(party ? text + ' — ' + party : text)}">${UI.escapeHtml(text)}</a></p>`;
    }
    return p.mouRequired ? '<p class="cell-meta cell-sub">MOU required</p>' : '';
  }

  function projectCellHtml(p, UI, mouPlacement, opts) {
    // Table meta rule (2026-11-12): reference line above (code · type, fixed at creation, clipped);
    // title = the object, a link that opens it; below = linked records first, then state, then
    // warnings — one fact per line, clipped. Dean has an MOU column, so no MOU line there.
    // Dean (2026-11-12): the department the project runs in is fixed at creation, so it joins the reference line.
    // Short department name on the line (IDC, BSBE…), full name on hover.
    const dept = opts && opts.showDept && p.dept ? p.dept : '';
    const short = (s) => (UI.deptShort ? UI.deptShort(s) : s);
    const ref = [p.code, p.typeLabel, dept ? short(dept) : ''].filter(Boolean).join(' · ');
    const refTitle = [p.code, p.typeLabel, dept].filter(Boolean).join(' · ');
    // Project type (Sponsored / Consultancy …) in teal, like the paper type in Figma cell 967:1282 (2026-11-23, user).
    const refHtml = [p.code ? UI.escapeHtml(p.code) : '', p.typeLabel ? '<span class="cell-tag">' + UI.escapeHtml(p.typeLabel) + '</span>' : '',
      dept ? UI.escapeHtml(short(dept)) : ''].filter(Boolean).join(' · ');
    const below = [
      // PI line (2026-11-17): only on rows that aren't the viewer's own project (invites, co-PI projects).
      opts && opts.piLine ? `<p class="cell-meta cell-sub" title="PI · ${UI.escapeHtml(p.pi || '')}">PI · ${UI.escapeHtml(p.pi || '—')}</p>` : '',
      mouPlacement === 'below' ? projectMouMetaHtml(p, UI) : '',
      // "Must end by" meta removed (AJ review, 2026-11-20 — the required-end-date flag is gone).
    ].filter(Boolean).slice(0, 3).join('');
    return `
      <td class="col-primary">
        ${ref ? `<p class="cell-meta cell-ref" title="${UI.escapeHtml(refTitle)}">${refHtml}</p>` : ''}
        <p class="cell-primary"><a class="project-name-link" href="${MyIITB.ROOT}drona/projects/" data-id="${UI.escapeHtml(p.id || p.code)}" title="${UI.escapeHtml(p.title || '')}">${UI.escapeHtml(p.title || 'Untitled')}</a></p>
        ${below}
      </td>`;
  }

  /** The PI's own department (not the project's): cast roles first, then the real faculty directory. */
  function piDeptFor(p) {
    const S = MyIITB.State;
    const roles = (S && S.roleDefs && S.roleDefs()) || [];
    const r = roles.find((x) => (p.piCode && x.code === p.piCode) || (p.pi && x.name === p.pi));
    if (r && r.dept) return r.dept;
    const dir = MyIITB.FACULTY_DIRECTORY || [];
    const f = dir.find((x) => (p.piCode && x.code === p.piCode) || (p.pi && x.name === p.pi));
    return (f && f.dept) || '';
  }

  /** Dean PI cell (table meta rule, 2026-11-12): the PI is a person record shown in this table, so it keeps
   * its reference line — employee code · the PI's own department — above the name; contact lines below
   * (rule 10). Always shown, even when it matches the project's department (user's call). */
  function piCellHtml(p, UI) {
    const dept = piDeptFor(p);
    const ref = [p.piCode, dept && UI.deptShort ? UI.deptShort(dept) : dept].filter(Boolean).join(' · ');
    const refTitle = [p.piCode, dept].filter(Boolean).join(' · ');
    return `<td class="person-cell">
      ${ref ? `<p class="cell-meta cell-ref" title="${UI.escapeHtml(refTitle)}">${UI.escapeHtml(ref)}</p>` : ''}
      ${UI.personContactHtml(p.pi, { code: p.piCode })}
    </td>`;
  }

  function agencyCellHtml(p, UI) {
    const typeMeta = agencyTypeMeta(p);
    return `<td>
      <p class="cell-primary">${UI.escapeHtml(p.agency || '—')}</p>
      ${typeMeta ? `<p class="cell-meta">${UI.escapeHtml(typeMeta)}</p>` : ''}
    </td>`;
  }

  /** Dean Client column (2026-11-24, user): the client (else the funding agency), client type under it;
   *  "and N more" when the project has extra clients. */
  // Short client names for the Dean's 1-block Client column (2026-11-24, user); the full name is the hover text.
  const CLIENT_SHORT = {
    'department of science & technology': 'DST', 'department of science and technology': 'DST',
    'department of biotechnology': 'DBT', 'anusandhan national research foundation': 'ANRF',
    'council of scientific & industrial research': 'CSIR', 'council of scientific and industrial research': 'CSIR',
    'board of research in nuclear sciences': 'BRNS', 'ministry of electronics & it': 'MeitY',
    'ministry of electronics and information technology': 'MeitY',
    'mumbai metropolitan region development authority': 'MMRDA', 'larsen & toubro': 'L&T',
    'mahindra & mahindra': 'M&M', 'reliance industries ltd': 'RIL', 'tata steel ltd': 'Tata Steel'
  };
  function clientShortName(full, agency) {
    const key = String(full || '').trim().toLowerCase();
    if (CLIENT_SHORT[key]) return CLIENT_SHORT[key];
    // The agency is often already the short form (DST, ANRF …).
    if (agency && full && agency.length < full.length) return agency;
    // Otherwise drop the company suffix: "Indus Valley Textiles Ltd" → "Indus Valley Textiles".
    return String(full || agency || '—').replace(/\s+(Pvt\.?\s+)?(Ltd\.?|Limited)$/i, '');
  }
  function clientCellHtml(p, UI) {
    const full = p.clientName || p.agency || '—';
    const name = clientShortName(p.clientName, p.agency);
    const more = Array.isArray(p.clients) ? p.clients.filter((c) => c && (c.name || c.clientName)).length : 0;
    const meta = [agencyTypeMeta(p), more ? 'and ' + more + ' more' : ''].filter(Boolean).join(' · ');
    return `<td>
      <p class="cell-primary" title="${UI.escapeHtml(full)}">${UI.escapeHtml(name)}</p>
      ${meta ? `<p class="cell-meta">${UI.escapeHtml(meta)}</p>` : ''}
    </td>`;
  }

  /** Dean Invoice column (2026-11-24, user). Invoicing isn't decided yet: active seed projects carry a fictional
   *  `projects[].invoice` {no, amount, part, sentOn, paidOn | notSent}. Main = invoice number (amount on hover);
   *  meta = "Paid 22 Oct 2026", or "Sent 10 Nov · 14 days" — yellow, red past the invoice standard (21 days). */
  function invoiceCellHtml(p, UI) {
    const inv = p.invoice;
    if (!inv) return '<td><p class="cell-primary">—</p></td>';
    if (inv.notSent) return '<td><p class="cell-primary">—</p><p class="cell-meta cell-meta-warn">Not sent yet</p></td>';
    const State = MyIITB.State;
    const hover = [inv.amount, inv.part].filter(Boolean).join(' · ');
    let meta = '';
    let cls = '';
    if (inv.paidOn) {
      meta = 'Paid ' + inv.paidOn;
    } else {
      const d = State.daysSince ? State.daysSince(inv.sentOn) : null;
      const limit = (State.serviceStandards ? State.serviceStandards().invoiceDays : 21) || 21;
      meta = 'Sent ' + String(inv.sentOn || '').replace(/\s+\d{4}$/, '') + (d != null ? ' · ' + d + (d === 1 ? ' day' : ' days') : '');
      cls = d != null && d > limit ? ' cell-meta-error' : ''; // grey within the standard (UI-14)
    }
    return `<td>
      <p class="cell-primary num" style="font-weight:400" title="${UI.escapeHtml(hover)}">${UI.escapeHtml(inv.no || '—')}</p>
      <p class="cell-meta${cls}" title="${UI.escapeHtml(hover)}">${UI.escapeHtml(meta)}</p>
    </td>`;
  }

  /** Dean MOU column: linked MOU code (opens it) with its status as meta; else required / not required. */
  function mouCellHtml(p, UI) {
    const mou = findLinkedMou(p);
    if (mou) {
      // Table meta rule (2026-11-12): code · category above; the MOU's name is the main value and opens it;
      // below = its state, then (still waiting) the days as a warning — yellow, red past the MOU standard.
      // No MOU name in the Dean's table (2026-11-24, user): the code is the main value and opens the MOU; the name
      // and category are its hover text.
      const id = UI.escapeHtml(mou.id || mou.code);
      const hover = [mou.title, mou.category].filter(Boolean).join(' · ');
      const state = mou.statusLabel || mou.status || '';
      const wait = MyIITB.State.waitingInfo && MyIITB.State.waitingInfo('mous', mou);
      return `<td class="mou-cell">
        <p class="cell-primary"><a class="mou-inline-link mou-name-link" href="${MyIITB.ROOT}drona/mous/?type=mou" data-open-mou="${id}" title="${UI.escapeHtml(hover)}">${UI.escapeHtml(mou.code || mou.id)}</a></p>
        ${state ? `<p class="cell-meta cell-sub">${UI.escapeHtml(state)}</p>` : ''}
        ${wait ? `<p class="cell-meta cell-sub ${wait.late ? 'cell-meta-error' : ''}" title="Service standard: ${wait.limit} days">${UI.escapeHtml(wait.meta || wait.days + ' days')}</p>` : ''}
      </td>`;
    }
    const label = !p.mouRequired ? 'Not required' : 'Required';
    const meta = p.mouRequired ? 'No MOU linked yet' : '';
    return `<td>
      <p class="cell-primary">${UI.escapeHtml(label)}</p>
      ${meta ? `<p class="cell-meta">${UI.escapeHtml(meta)}</p>` : ''}
    </td>`;
  }

  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function parseDayMonYear(s) {
    const m = String(s || '').match(/(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})/);
    if (!m) return null;
    const mi = MONTHS.indexOf(m[2].toLowerCase());
    return mi === -1 ? null : new Date(Number(m[3]), mi, Number(m[1]));
  }
  function fmtDayMonYear(d) {
    return MONTHS[d.getMonth()].replace(/^./, (c) => c.toUpperCase()) + ' ' + d.getFullYear();
  }

  /** "Oct 2026 – Oct 2029": start = end date minus duration (no start date is stored). */
  function projectDatesText(p) {
    const end = parseDayMonYear(p && p.endDate);
    if (!end) return '';
    const dm = String(p.duration || '').match(/(\d+)\s*(year|month)/i);
    if (!dm) return 'Ends ' + fmtDayMonYear(end);
    const start = new Date(end);
    start.setMonth(start.getMonth() - Number(dm[1]) * (/year/i.test(dm[2]) ? 12 : 1));
    return fmtDayMonYear(start) + ' – ' + fmtDayMonYear(end);
  }

  // Sanctioned but not claimed yet (status claim-funds): nothing is available yet, so no balance —
  // an "Awaiting funds" chip instead, for every role (2026-11-10).
  function balanceCellHtml(p, UI) {
    // No funds before they are claimed (2026-11-17, user): until the project is Active (Dean approved and
    // the PI claimed funds) there is no money to show — a dash, like Dealing staff before approval.
    if (!/active|closed|completed|terminat/i.test(p.status || '') || /inactive/i.test(p.status || '')) {
      return `<td class="num funds-cell"><p class="cell-primary">—</p><p class="cell-meta funds-later">No active funds</p></td>`;
    }
    // Both amounts in the mono figure font at one size so commas line up; "of" stays in the text font.
    return `<td class="num funds-cell">
      <p class="cell-primary">${UI.escapeHtml(p.balance || p.total || '—')}</p>
      <p class="cell-meta"><span class="cell-of">of</span> ${UI.escapeHtml(p.allotted || p.total || '—')}</p>
    </td>`;
  }

  /** Staff column: active staff members on the project (staff[] kind 'member'). */
  // PI (2026-11-11): names one per line, up to the row's three lines (2 names + "and N more" past 3).
  // Others (Head) keep the count.
  // Project staff (2026-11-23, user): names for every role, not a count — 2 + 'and N more' past 3.
  function staffCellHtml(p, UI, showNames) {
    const people = ((MyIITB.State.list && MyIITB.State.list('staff')) || [])
      .filter((x) => x.kind === 'member' && x.projectCode === p.code && !/left|relieved|terminat/i.test(x.status || ''));
    if (!showNames) return `<td class="center"><p class="cell-primary">${people.length || '—'}</p></td>`;
    if (!people.length) return '<td class="staff-names"><p class="cell-primary">—</p></td>';
    const shown = people.length > 3 ? people.slice(0, 2) : people;
    return '<td class="staff-names">' +
      shown.map((x) => `<p class="cell-primary">${UI.escapeHtml(x.name || '—')}</p>`).join('') +
      (people.length > 3 ? `<p class="cell-meta">and ${people.length - 2} more</p>` : '') +
      '</td>';
  }

  /** Dealing staff: name, then phone (people call first), then mail for when they are away (2026-11-11). */
  function dealingCellHtml(p, UI) {
    const live = p.status === 'active' || p.status === 'claim-funds';
    const name = p.dealingStaff && p.dealingStaff !== '—' ? p.dealingStaff : '';
    if (!live || !name) {
      return `<td><p class="cell-primary">—</p><p class="cell-meta">${live ? '' : 'Not assigned'}</p></td>`;
    }
    return `<td>${UI.personContactHtml(name, { role: 'accounts-dealing', email: p.dealingStaffEmail })}</td>`;
  }

  /** Empty projects list (PI / Co-PI) — same starter notifications as the landing applet (2026-11-11). */
  function emptyProjectsHtml(UI, session) {
    const State = MyIITB.State;
    const role = State.findRole ? State.findRole(session.castId || session.role) : null;
    const seed = role && role.seedGrant;
    const row = (title, sub, href, label, quiet, tag) => `
      <div class="list-row">
        <div class="list-text">
          <p class="list-title">${UI.escapeHtml(title)}${tag ? ` <span class="ph-tag">${UI.escapeHtml(tag)}</span>` : ''}</p>
          <p class="list-sub">${UI.escapeHtml(sub)}</p>
        </div>
        <a class="btn-pill${quiet ? ' is-quiet' : ''}" href="${href}">${UI.verbHtml(label)}</a>
      </div>`;
    return '<div class="projects-empty">' +
      (seed ? row('Your seed grant is valid till ' + seed.validTill, 'It can be started any time before then' + (seed.amount ? ' · ' + seed.amount + ' setup budget' : ''),
        MyIITB.ROOT + 'drona/projects/?type=seed#edit', 'Start', false, seed.placeholder ? 'Placeholder' : '') : '') +
      row(seed ? 'Start your first project' : 'Start a new project', 'Sponsored, consultancy or internal · it saves as a draft as you go', MyIITB.ROOT + 'drona/projects/#edit', 'Start') +
      row('How a project gets approved', 'From the form to the Head, the Dean and funds', MyIITB.ROOT + 'drona/projects/tutorial/', 'View', true) +
      '</div>';
  }

  /** Seed grant row (2026-11-23, user): new faculty whose cast entry carries a seed grant see "Initiate seed grant" as
   *  the first row of their projects list — client IRCC, deadline one year from joining, months left under the chip.
   *  Gone once they have a Seed Grant project or draft of their own. */
  function seedGrantRowHtml(UI, session) {
    const State = MyIITB.State;
    const role = State.findRole ? State.findRole(session.castId || session.role) : null;
    const seed = role && role.seedGrant;
    if (!seed || !session.code) return '';
    const mine = (x) => x.piCode === session.code && /seed grant/i.test(x.typeLabel || '');
    if ((State.list('projects') || []).some(mine) || (State.list('projectDrafts') || []).some(mine)) return '';
    const deadline = seed.deadline || seed.validTill || '';
    const end = parseDayMonYear(deadline);
    const todayKey = (State.attendanceTodayKey && State.attendanceTodayKey()) || new Date().toISOString().slice(0, 10);
    const months = end ? Math.max(0, Math.round((end - new Date(todayKey + 'T00:00:00')) / (30.44 * 864e5))) : null;
    const left = months == null ? '' : months === 0 ? 'Ends this month' : months + (months === 1 ? ' month' : ' months') + ' left';
    const tip = 'Deadline ' + deadline + ' · one year from joining' + (seed.joinedOn ? ' (' + seed.joinedOn + ')' : '');
    // One line under the chip (2026-12-09, user), like an active project's end line (LIST-8): "Deadline Aug 2027"
    // while more than 6 months are left, then "5 months left" (red in the last 2); the full date on hover.
    const endDate = end ? end.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '';
    const line = months != null && months <= END_COUNTDOWN_MONTHS ? left : (endDate ? 'Deadline ' + endDate : '');
    return `<tr class="data-row row-odd seed-grant-row no-activity">
        <td class="col-primary">
          <p class="cell-meta cell-ref"><span class="cell-tag">Seed Grant</span></p>
          <p class="cell-primary"><a class="project-name-link" href="${MyIITB.ROOT}drona/projects/?type=seed#edit">Initiate seed grant</a></p>
        </td>
        <td><p class="cell-primary">IRCC</p></td>
        <td class="num funds-cell"><p class="cell-primary">—</p><p class="cell-meta funds-later">No active funds</p></td>
        <td class="staff-names"><p class="cell-primary">—</p></td>
        <td class="center col-status">
          ${UI.chipHtml('pending', 'Initiate', '', '', true)}
          ${line ? `<p class="status-date${months != null && months <= END_WARNING_MONTHS ? ' is-warning' : ''}" title="${UI.escapeHtml(tip)}">${UI.escapeHtml(line)}</p>` : ''}
        </td>
        <td><p class="cell-primary">—</p></td>
      </tr>`;
  }

  function needsApproverReview(p, audience) {
    if (audience === 'hod') return p.status === 'pending' || p.pendingWith === 'hod';
    if (audience === 'dean') return p.status === 'awaiting-dean' || p.pendingWith === 'dean';
    return false;
  }

  function parseMoney(v) {
    if (v == null || v === '' || v === '—') return 0;
    const n = Number(String(v).replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  function formatInrShort(n) {
    if (!n) return '₹0';
    if (n >= 10000000) return '₹' + (n / 10000000).toFixed(1).replace(/\.0$/, '') + ' Cr';
    if (n >= 100000) return '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + ' L';
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }

  /* Totals per currency (PRJ-46, 2026-12-10, user): never converted — "₹2.4 Cr · $45K". */
  function addTo(map, p, amt) { const c = (p && p.currency) || 'INR'; map[c] = (map[c] || 0) + amt; }
  function formatMoneyBy(map) {
    const keys = Object.keys(map || {}).filter((k) => map[k] > 0).sort((a, b) => (a === 'INR' ? -1 : b === 'INR' ? 1 : a.localeCompare(b)));
    if (!keys.length) return '₹0';
    return keys.map((k) => {
      if (k === 'INR') return formatInrShort(map[k]);
      try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: k, notation: 'compact', maximumFractionDigits: 1 }).format(map[k]); }
      catch (e) { return k + ' ' + Math.round(map[k]).toLocaleString('en-US'); }
    }).join(' · ');
  }

  function isRunningProject(p) {
    return p && (p.status === 'active' || p.status === 'claim-funds');
  }

  function projectTypeKind(p) {
    const t = String((p && p.typeLabel) || '');
    if (/consult/i.test(t)) return 'consultancy';
    if (/sponsored/i.test(t)) return 'sponsored';
    return 'other';
  }

  function projectOverviewStats(projects) {
    const list = projects || [];
    const running = list.filter(isRunningProject);
    const waiting = list.filter((p) => p.status === 'pending' || p.status === 'awaiting-dean' || p.status === 'clarification');
    let allotted = 0;
    let sponsoredAmt = 0;
    let consultancyAmt = 0;
    let sponsoredN = 0;
    let consultancyN = 0;
    const allottedBy = {}, sponsoredBy = {}, consultancyBy = {};
    running.forEach((p) => {
      const amt = parseMoney(p.allotted || p.total);
      allotted += amt; addTo(allottedBy, p, amt);
      const kind = projectTypeKind(p);
      if (kind === 'sponsored') { sponsoredAmt += amt; sponsoredN += 1; addTo(sponsoredBy, p, amt); }
      else if (kind === 'consultancy') { consultancyAmt += amt; consultancyN += 1; addTo(consultancyBy, p, amt); }
    });
    return {
      total: list.length,
      running: running.length,
      waiting: waiting.length,
      allotted,
      sponsoredN,
      consultancyN,
      sponsoredAmt,
      consultancyAmt,
      allottedBy,
      sponsoredBy,
      consultancyBy
    };
  }

  function headProjectBucket(p) {
    if (needsApproverReview(p, 'hod')) return 0;
    const st = p.status || '';
    // In process before active (AJ review 2026-11-20: a project the Head just accepted mustn't drop to the bottom;
    // matches the page line 'needs attention, then in process, then active, then closed').
    if (st === 'awaiting-dean' || st === 'dean-accepted' || st === 'clarification' || st === 'claim-funds' || st === 'returned-to-hod' || p.pendingWith === 'dean' || p.pendingWith === 'pi') return 1;
    if (st === 'active') return 2;
    return 3;
  }

  function sortProjectsForHead(projects) {
    return (projects || []).slice().sort((a, b) => headProjectBucket(a) - headProjectBucket(b));
  }

  function filterProjectsForApprover(projects, audience, mode) {
    const list = (projects || []).slice();
    if (mode === 'waiting') {
      return list.filter((p) => needsApproverReview(p, audience));
    }
    if (mode === 'running') {
      return list.filter(isRunningProject);
    }
    return list.sort((a, b) => {
      const aw = needsApproverReview(a, audience) ? 0 : isRunningProject(a) ? 1 : 2;
      const bw = needsApproverReview(b, audience) ? 0 : isRunningProject(b) ? 1 : 2;
      return aw - bw;
    });
  }

  function defaultApproverListMode(projects, audience) {
    if (audience === 'hod') return 'all';
    const waiting = (projects || []).filter((p) => needsApproverReview(p, audience));
    return waiting.length ? 'waiting' : 'running';
  }

  /* Every role can open every hub section (same left nav for all, AJ review 2026-11-20); the first is where the role
     lands — MOUs for the MOU team and Lawyers, Human resources for Admin, Projects for everyone else. */
  function hubNavForRole(role) {
    const first = (role === 'mou' || role === 'legal') ? 'mous' : role === 'admin' ? 'team' : 'projects';
    return [first].concat(['projects', 'team', 'mous'].filter((v) => v !== first));
  }

  function defaultHubView(role) {
    return hubNavForRole(role)[0] || 'projects';
  }

  function isDeskRole(role) {
    return role === 'mou' || role === 'ipr' || role === 'legal' || role === 'admin' ||
      role === 'accounts-ircc' || role === 'accounts-dealing';
  }

  function deskPipelineStats(kind, rows, role) {
    const list = rows || [];
    const queue = (MyIITB.State.pendingApprovals(role) || {});
    let waitingIds = {};
    (queue[kind] || []).forEach((r) => {
      waitingIds[r.id || r.code || r.empCode] = true;
    });
    function isWaiting(r) {
      if (kind === 'mous' && role === 'mou') {
        return r.pendingWith === 'mou' || r.pendingWith === 'client';
      }
      if (kind === 'ipr' && role === 'ipr') {
        return r.pendingWith === 'iprt';
      }
      if (kind === 'ipr' && role === 'legal') {
        return r.pendingWith === 'legal';
      }
      if (kind === 'mous' && role === 'legal') {
        return r.pendingWith === 'legal';
      }
      if (kind === 'staff' && role === 'admin') {
        return r.kind !== 'member' && r.pendingWith === 'admin';
      }
      if (kind === 'projects' && (role === 'accounts-ircc' || role === 'accounts-dealing')) {
        return r.status === 'claim-funds';
      }
      return !!(waitingIds[r.id || r.code || r.empCode]);
    }
    function isActive(r) {
      if (kind === 'projects') return r.status === 'active';
      if (kind === 'mous') return /active/i.test(r.status || '');
      if (kind === 'ipr') return /granted/i.test(r.status || '');
      if (kind === 'staff') {
        return r.kind === 'member' || /active|joined/i.test(r.status || '');
      }
      return false;
    }
    function isClosed(r) {
      return /reject|dormant|closed|withdraw/i.test(r.status || '');
    }
    const waiting = list.filter(isWaiting);
    const active = list.filter(isActive);
    const inProcess = list.filter((r) => !isWaiting(r) && !isActive(r) && !isClosed(r));
    return {
      active: active.length,
      waiting: waiting.length,
      inProcess: inProcess.length,
      total: list.length
    };
  }

  function renderDeskOverview(container, stats, labels) {
    const UI = MyIITB.UI;
    if (!container) return;
    const s = stats || {};
    const L = labels || {};
    container.innerHTML = `
      <article class="hub-stat">
        <p class="hub-stat-label">${UI.escapeHtml(L.active || 'Active')}</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.active || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(L.activeSub || 'Live / granted')}</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">${UI.escapeHtml(L.waiting || 'Waiting on you')}</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.waiting || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(L.waitingSub || 'In your queue today')}</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">${UI.escapeHtml(L.inProcess || 'In pipeline')}</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.inProcess || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(L.inProcessSub || 'Pushed onward · waiting elsewhere')}</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">${UI.escapeHtml(L.total || 'Institutional total')}</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.total || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(L.totalSub || 'All records in this desk')}</p>
      </article>`;
  }

  function deskOverviewLabels(role) {
    if (role === 'mou') {
      return {
        active: 'Active', activeSub: 'Signed / in force',
        waiting: 'Waiting on MOU Team', waitingSub: 'Intake, client, or signatures',
        inProcess: 'In pipeline', inProcessSub: 'With Legal, Dean, Client, or PI',
        total: 'All agreements', totalSub: 'Institute MOU desk'
      };
    }
    if (role === 'ipr') {
      return {
        active: 'Granted', activeSub: 'Live IP',
        waiting: 'Waiting on IPR Team', waitingSub: 'Your desk',
        inProcess: 'In pipeline', inProcessSub: 'With Dean, Lawyers, filing office, or examiner',
        total: 'All filings', totalSub: 'Institute IPR desk'
      };
    }
    if (role === 'legal') {
      return {
        active: 'Cleared / Active', activeSub: 'Signed off by Lawyers',
        waiting: 'Waiting on Lawyers', waitingSub: 'Your desk',
        inProcess: 'In pipeline', inProcessSub: 'With IPR Team, Dean, MOU Team, or PI',
        total: 'All records', totalSub: 'This queue only — see IPR hub for filings, here for MOUs'
      };
    }
    if (role === 'admin') {
      return {
        active: 'Active members', activeSub: 'Joined / on roll',
        waiting: 'Waiting on Admin', waitingSub: 'Verification and joining packs',
        inProcess: 'In pipeline', inProcessSub: 'Advertised, committee, or PI',
        total: 'All staff records', totalSub: 'Institute HR desk'
      };
    }
    return {
      active: 'Active', activeSub: 'Running projects',
      waiting: 'Claim funds', waitingSub: 'Dean approved · PI still to claim',
      inProcess: 'In pipeline', inProcessSub: 'Waiting for Head or Dean',
      total: 'All projects', totalSub: 'Institute project ledger'
    };
  }

  function renderProjectOverview(container, stats, opts) {
    const UI = MyIITB.UI;
    if (!container) return;
    const s = stats || {};
    const scope = (opts && opts.scope) || 'Portfolio';
    const waitingLabel = (opts && opts.waitingLabel) || 'waiting';
    container.innerHTML = `
      <article class="hub-stat">
        <p class="hub-stat-label">Running</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.running || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(String(s.waiting || 0))} ${waitingLabel} · ${UI.escapeHtml(String(s.total || 0))} total</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">${UI.escapeHtml(scope)} funds allotted</p>
        <p class="hub-stat-value">${UI.escapeHtml(s.allottedBy ? formatMoneyBy(s.allottedBy) : formatInrShort(s.allotted || 0))}</p>
        <p class="hub-stat-sub">On running projects (incl. claim funds)</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">Sponsored</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.sponsoredN || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(s.sponsoredBy ? formatMoneyBy(s.sponsoredBy) : formatInrShort(s.sponsoredAmt || 0))} allotted</p>
      </article>
      <article class="hub-stat">
        <p class="hub-stat-label">Consultancy</p>
        <p class="hub-stat-value">${UI.escapeHtml(String(s.consultancyN || 0))}</p>
        <p class="hub-stat-sub">${UI.escapeHtml(s.consultancyBy ? formatMoneyBy(s.consultancyBy) : formatInrShort(s.consultancyAmt || 0))} allotted</p>
      </article>`;
  }

  function needsCoPiReview(p, session) {
    if (!session || (session.role !== 'copi' && session.role !== 'pi') || !session.code) return false;
    const inv = MyIITB.State.coPiInviteFor(p, session.code);
    return !!(inv && inv.status === 'invited');
  }

  function shortNote(note) {
    return note ? String(note).replace(/^Tentative end:\s*/i, 'Ends ') : note;
  }

  /* Line under an Active project's status (2026-11-11) — ONE of end date or time left, from endDate:
     > 6 months left → "Ends Oct 2029" · 3–6 months → "5 months left" · ≤ 2 months → red countdown
     ("2 months left" / "Ends this month"), the same point the Today "ends in N months" reminder starts. */
  const END_COUNTDOWN_MONTHS = 6;
  const END_WARNING_MONTHS = 2;
  function endNote(p) {
    if (p.status !== 'active') return null;
    const end = new Date(String(p.endDate || '').replace('Sept', 'Sep'));
    if (isNaN(end)) return null;
    const todayKey = (MyIITB.State.attendanceTodayKey && MyIITB.State.attendanceTodayKey()) || new Date().toISOString().slice(0, 10);
    const months = Math.max(0, Math.round((end - new Date(todayKey + 'T00:00:00')) / (30.44 * 864e5)));
    if (months > END_COUNTDOWN_MONTHS) {
      return { text: 'Ends ' + end.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }), warn: false };
    }
    const text = months === 0 ? 'Ends this month' : months + (months === 1 ? ' month' : ' months') + ' left';
    return { text, warn: months <= END_WARNING_MONTHS };
  }

  /** Rule 13: the MOU warning lives in the Status cell of a project that is still waiting. One line under the chip
   *  (2026-12-09, user): only at the last step — with the Dean — and only while there is no active MOU; it then takes
   *  the line and the days go to its hover. The Dean's list has its own MOU column, so not there. */
  function mouWarnText(p, opts) {
    const State = MyIITB.State;
    if (opts && opts.dean) return '';
    if (p.status !== 'awaiting-dean' || !State.waitingInfo('projects', p) || !State.projectWaitsOnMou(p)) return '';
    return 'Active MOU needed';
  }

  /** Answers to a clarification, as hover text for the line under the chip (list tables show one line only). */
  function answeredText(p) {
    const c = p && p.clarify;
    if (!c) return '';
    if (Array.isArray(c.asked)) return c.asked.filter((a) => a.answer).map((a) => a.name + ' answered: “' + a.answer + '”').join(' · ');
    return c.answer ? (c.answeredBy === 'hod' ? 'Head' : 'PI') + ' answered: “' + c.answer + '”' : '';
  }

  function inviteCellHtml(p, UI, session) {
    const inv = MyIITB.State.coPiInviteFor(p, session.code) || {};
    const q = inv.question;
    const line = q ? (q.answer ? (p.pi || 'The PI') + ' replied' : 'Question sent ' + (q.at || '')) : '';
    // "Waiting with you" (2026-11-24, user — AJ review B3, was "Invite received"). One line under it (2026-12-09,
    // user): "2 days with you"; the initiated count and the question's state on its hover.
    const w = MyIITB.State.waitingInfo('projects', p);
    const chip = w ? UI.waitingBadge(Object.assign({}, w, { label: 'Waiting with you', mine: true }), { list: true, hover: line })
      : UI.chipHtml('pending', 'Waiting with you', '', '', true) + (line ? `<p class="status-date">${UI.escapeHtml(line)}</p>` : '');
    return `<td class="center col-status">
        ${chip}
      </td>`;
  }

  function statusCellHtml(p, UI, opts) {
    p = Object.assign({}, p, { statusNote: shortNote(p.statusNote) });
    const wait = MyIITB.State.waitingInfo && MyIITB.State.waitingInfo('projects', p);
    const showMouGate = opts && opts.mouGate;
    const review = opts && opts.review;
    const claim = opts && opts.claim;
    const id = UI.escapeHtml(p.id || p.code || '');
    // Dean: the line under the status is the project's start – end dates (falls back to the note).
    const note = opts && opts.dean ? (projectDatesText(p) || p.statusNote) : p.statusNote;
    // Out for clarification (Drona 4.2, 2026-11-22): the chip says who asked; one line under it (2026-12-09, user) —
    // the days with whoever must answer; the question on its hover.
    const clar = UI.clarifyChipHtml ? UI.clarifyChipHtml(p) : '';
    if (clar) return `<td class="center col-status">${clar}</td>`;
    // Waiting: one line under the chip (2026-12-09, user) — "3 days with Head"; the initiated count and any answers
    // on its hover; at the Dean's step with no active MOU the line is the MOU warning instead.
    const waitHtml = wait ? UI.waitingBadge(wait, { list: true, warn: mouWarnText(p, opts), hover: answeredText(p) }) : '';
    if (review) {
      return `<td class="center col-status">
        ${wait ? waitHtml : UI.chipHtml('pending', 'For your review') + (note ? `<p class="status-date">${UI.escapeHtml(note)}</p>` : '')}
      </td>`;
    }
    if (wait) {
      return `<td class="center col-status">
        ${waitHtml}
      </td>`;
    }
    if (claim) {
      return `<td class="center col-status">
        ${UI.chipHtml('pending', 'Claim funds')}
        ${p.statusNote ? `<p class="status-date">${UI.escapeHtml(p.statusNote)}</p>` : '<p class="status-date">Dean approved</p>'}
      </td>`;
    }
    // Dean: a sanctioned project the PI hasn't claimed yet is Active in Status; the Available
    // column shows an "Awaiting funds" chip (balanceCellHtml).
    if (opts && opts.dean && p.status === 'claim-funds') {
      return `<td class="center col-status">
        ${UI.statusBadge('active', 'Active')}
        ${note ? `<p class="status-date">${UI.escapeHtml(note)}</p>` : ''}
      </td>`;
    }
    const statusLabel = p.statusLabel || p.status;
    const roleLabel = p.pendingWith ? UI.pendingWithLabel(p.pendingWith) : '';
    const isApprovalHandoff = roleLabel && String(statusLabel).toLowerCase().includes(roleLabel.toLowerCase());
    // One line under the chip (2026-12-09, user): "With Head for approval" repeated the chip, so it is gone.
    if (isApprovalHandoff) {
      return `<td class="center col-status">
        ${UI.chipHtml('pending', 'With ' + roleLabel)}
        ${showMouGate ? mouLineHtml(p, UI) : ''}
      </td>`;
    }
    // One line under the chip (2026-12-09, user): the end date or note; else who has it; else the MOU line.
    return `<td class="center col-status">
      ${UI.statusBadge(p.status, statusLabel)}
      ${(() => {
        const e = !(opts && opts.dean) ? endNote(p) : null;
        if (e) return `<p class="status-date${e.warn ? ' is-warning' : ''}">${UI.escapeHtml(e.text)}</p>`;
        if (note) return `<p class="status-date">${UI.escapeHtml(note)}</p>`;
        return UI.withBadge(p.pendingWith, statusLabel) || (showMouGate ? mouLineHtml(p, UI) : '');
      })()}
    </td>`;
  }

  function bindOpenProject(root, p, State) {
    if (!root) return;
    root.querySelectorAll('a[data-open-project], a.project-name-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        State.setViewRecord('project', p);
        location.href = MyIITB.ROOT + 'drona/projects/';
      });
    });
    root.querySelectorAll('a[data-open-mou]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = link.getAttribute('data-open-mou');
        const mou = State.findById('mous', id);
        if (mou) State.setViewRecord('mou', mou);
        location.href = MyIITB.ROOT + 'drona/mous/?type=mou';
      });
    });
    root.querySelectorAll('[data-claim-funds]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Claim funds page (2026-11-19, user): the button opens it with this project picked.
        location.href = MyIITB.ROOT + 'drona/claim-funds/?project=' + encodeURIComponent(btn.getAttribute('data-claim-funds') || p.id || p.code);
      });
    });
  }

  /** Dashboard Activity Log widget (Project). A row element under the data
   * columns, not a column of its own — see md files/rules/lists.md LIST-22 (Activity Log, switched off). Chain-position based
   * visibility while a decision is open; once resolved (activityResolvedByRole
   * set by decideProject), the last line shows once per viewer then clears via
   * State.markActivitySeen. Reused directly from project.commentLog[] rather
   * than a parallel field. */
  const PROJECT_ACTIVITY_CHAIN = ['pi', 'hod', 'dean'];
  const PROJECT_ACTIVITY_LABEL = { pi: 'PI', hod: 'HoD', dean: 'Dean' };
  const ACTIVITY_ICON = '<svg class="activity-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  function projectActivityChainIdx(role) {
    return PROJECT_ACTIVITY_CHAIN.indexOf(role);
  }

  function projectActivityWrap(bodyHtml, isLive) {
    const icon = isLive ? ACTIVITY_ICON.replace('class="activity-icon"', 'class="activity-icon is-live"') : ACTIVITY_ICON;
    return `<div class="activity-wrap">${icon}<div class="activity-body">${bodyHtml}</div></div>`;
  }

  function projectActivityThreadHtml(thread, UI, p) {
    return '<div class="activity-thread">' + thread.map((t) => {
      // Faculty logins (2026-11-17): label by who they are on THIS project, not which login wrote it.
      const faculty = t.role === 'pi' || t.role === 'copi';
      const label = faculty && p ? (t.by === p.pi ? 'PI' : 'Co-PI') : PROJECT_ACTIVITY_LABEL[t.role] || UI.escapeHtml(t.role || '');
      return `<div class="activity-line"><span class="activity-role">${UI.escapeHtml(label)}:</span> <span class="activity-date">(${UI.escapeHtml(t.at || '')})</span> ${UI.escapeHtml(t.text || '')}</div>`;
    }).join('') + '</div>';
  }

  function projectActivityHtml(p, UI, session) {
    const thread = Array.isArray(p.commentLog) ? p.commentLog : [];
    if (!thread.length) return '';
    const viewerRole = (session && session.role) || '';
    const viewerIdx = projectActivityChainIdx(viewerRole === 'copi' ? 'pi' : viewerRole); // both faculty logins
    if (viewerIdx === -1) return '';

    if (p.activityResolvedByRole) {
      const actorIdx = projectActivityChainIdx(p.activityResolvedByRole);
      if (actorIdx === -1 || viewerIdx >= actorIdx) return '';
      const seenBy = p.activitySeenBy || {};
      if (seenBy[viewerRole]) return '';
      MyIITB.State.markActivitySeen('projects', p.id || p.code, viewerRole);
      const last = thread[thread.length - 1];
      const cls = p.status === 'rejected' ? 'is-rejected' : 'is-accepted';
      const label = PROJECT_ACTIVITY_LABEL[p.activityResolvedByRole] || p.activityResolvedByRole;
      return projectActivityWrap(
        `<div class="activity-final ${cls}"><span class="activity-role">${UI.escapeHtml(label)}:</span> <span class="activity-date">(${UI.escapeHtml(last.at || '')})</span> ${UI.escapeHtml(last.text || '')}</div>`,
        false
      );
    }

    if (!p.pendingWith) return '';
    const holderIdx = projectActivityChainIdx(p.pendingWith);
    if (holderIdx === -1 || viewerIdx > holderIdx) return '';
    return projectActivityWrap(projectActivityThreadHtml(thread, UI, p), true);
  }

  /** The signed-in PI's own New Project drafts (projectDrafts[], 2026-11-11). */
  function draftsFor(session) {
    const State = MyIITB.State;
    if (!session || !session.code || !State.list) return [];
    return (State.list('projectDrafts') || []).filter((d) => d.piCode === session.code);
  }

  function draftSavedText(d) {
    const at = d.savedAt ? new Date(d.savedAt) : null;
    if (!at || isNaN(at)) return 'Draft';
    return 'Saved ' + at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' +
      at.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  /** Rows alternate from white (UI-16): 1st, 3rd … row-odd; seed grant and draft rows count too. */
  function nextStripe(tbody) {
    return tbody.querySelectorAll('tr.data-row').length % 2 === 0 ? 'row-odd' : 'row-even';
  }

  /** Draft rows sit above the projects: title links back into the form; Delete draft confirms inline. */
  function renderDraftRows(tbody, drafts, colCount) {
    const UI = MyIITB.UI;
    drafts.forEach((d) => {
      const href = MyIITB.ROOT + 'drona/projects/?draft=' + encodeURIComponent(d.id) + '#edit';
      const tr = document.createElement('tr');
      tr.className = 'data-row draft-row ' + nextStripe(tbody);
      tr.innerHTML = `<td>
          <p class="cell-meta">${UI.escapeHtml(d.typeLabel || 'Project')} · draft</p>
          <p class="cell-primary"><a class="project-name-link" href="${UI.escapeHtml(href)}">${UI.escapeHtml(d.title || 'Untitled project')}</a></p>
        </td>
        <td colspan="${colCount - 3}"><p class="cell-meta">Not submitted · only you can see it</p></td>
        <td class="center col-status">
          <div class="draft-actions">
            ${UI.statusBadge('draft', 'Draft')}
            <p class="status-date">${UI.escapeHtml(draftSavedText(d))}</p>
            <button type="button" class="status-skip draft-delete" data-delete-draft>Delete draft</button>
          </div>
        </td>
        <td></td>`; // Status sits under Status; Dealing staff stays empty (2026-11-17)
      // Delete draft deletes straight away — no confirm step (user, 2026-11-20).
      tr.querySelector('[data-delete-draft]').addEventListener('click', () => {
        MyIITB.State.remove('projectDrafts', d.id);
        tr.remove();
      });
      tbody.appendChild(tr);
    });
  }

  /* Finished records always last (LIST-31, user 16 Dec): withdrawn, closed, rejected, abandoned, expired or terminated
     rows move to the bottom of every list; everything else keeps the order it came in (stable). */
  const ENDED = /withdrawn|closed|complete|rejected|abandon|expired|terminat|cancel/i;
  function isEndedRecord(r) {
    return !!r && !r.draftHref && (ENDED.test(String(r.status || '')) || ENDED.test(String(r.statusLabel || '')));
  }
  function endedLast(rows) {
    const list = rows || [];
    return list.filter((r) => !isEndedRecord(r)).concat(list.filter(isEndedRecord));
  }

  function renderProjectsTable(tbody, projects, opts) {
    projects = endedLast(projects);
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    if (!tbody) return;
    const session = (State && State.getSession && State.getSession()) || {};
    const audience = (opts && opts.audience) || projectAudience(session);
    const table = tbody.closest('table');
    // IRCC roles keep the PI's behaviour but need to see whose project it is: a PI column (2026-11-23, user).
    const ircc = audience === 'pi' && !!session.role && ['pi', 'copi'].indexOf(session.role) === -1;
    applyProjectsTableHeaders(table, ircc ? 'ircc' : audience);
    // Projects list rules (Phase 2): narrow name column, no bold in rows — scoped by this class.
    if (table) table.classList.add('projects-table');

    tbody.innerHTML = '';
    const colCount = (table && table.querySelectorAll('thead th').length) || 6;
    const drafts = audience === 'pi' && !(opts && opts.hideDrafts) ? draftsFor(session) : [];
    if (!projects.length && !drafts.length) {
      const empty = (opts && opts.emptyMsg) || 'No projects yet — add seed data or create a project.';
      const starter = (audience === 'pi' || audience === 'copi') && !(opts && opts.filtered);
      tbody.innerHTML = `<tr><td colspan="${colCount}">${starter ? emptyProjectsHtml(UI, session) : UI.emptyState(empty)}</td></tr>`;
      return;
    }
    // Seed grant first (2026-11-23, user) — the PI / Co-PI's own list only, not the IRCC teams' view.
    if ((audience === 'pi' || audience === 'copi') && !ircc && !(opts && opts.filtered)) {
      tbody.insertAdjacentHTML('beforeend', seedGrantRowHtml(UI, session));
    }
    renderDraftRows(tbody, drafts, colCount);
    projects.forEach((p, i) => {
      const tr = document.createElement('tr');
      const stripe = nextStripe(tbody);
      tr.className = 'data-row ' + stripe;
      const coPiInvite = needsCoPiReview(p, session);
      const review = needsApproverReview(p, audience) || coPiInvite;
      const claim = audience === 'pi' && p.status === 'claim-funds';
      // PI / HoD / Co-PI: MOU under project title. Dean: MOU gets its own column.
      const projectCell = projectCellHtml(p, UI, audience === 'dean' ? 'none' : 'below', {
        showDept: audience === 'dean',
        piLine: !ircc && (audience === 'pi' || audience === 'copi') && p.piCode !== session.code
      });
      const agencyCell = agencyCellHtml(p, UI);
      const balCell = balanceCellHtml(p, UI);
      // Invite received (2026-11-17): the invitee sees the invite, not the project's approval stage.
      const statusCell = coPiInvite ? inviteCellHtml(p, UI, session) : statusCellHtml(p, UI, {
        mouGate: false,
        dean: audience === 'dean',
        review,
        reviewLabel: 'Review', // entry points say Review — the approval itself is on the project page (2026-11-18, user)
        claim
      });

      if (audience === 'hod' || ircc) {
        tr.innerHTML = (ircc ? '<td class="col-no">' + (i + 1) + '</td>' : '') + projectCell +
          `<td>${UI.personContactHtml(p.pi, { code: p.piCode })}</td>` +
          agencyCell + balCell + staffCellHtml(p, UI, true) + statusCell + dealingCellHtml(p, UI);
      } else if (audience === 'dean') {
        // Dean (2026-11-10): Project · PI (code above, department below) · MOU · Agency · Available · Status (dates under).
        tr.innerHTML = projectCell +
          piCellHtml(p, UI) + clientCellHtml(p, UI) +
          mouCellHtml(p, UI) + invoiceCellHtml(p, UI) + statusCell + dealingCellHtml(p, UI);
      } else {
        tr.innerHTML = projectCell + agencyCell + balCell + staffCellHtml(p, UI, true) + statusCell + dealingCellHtml(p, UI);
      }

      bindOpenProject(tr, p, State);
      tbody.appendChild(tr);

      // No discussion rows in the projects table (2026-11-23, user) — the thread lives in the project page's Log.
      const activityHtml = '';
      // Nothing to show → no activity row at all (2026-11-11: empty elements aren't rendered).
      if (!activityHtml) {
        tr.classList.add('no-activity');
        return;
      }
      const activityTr = document.createElement('tr');
      activityTr.className = 'activity-row ' + stripe;
      const dataColCount = Math.max(tr.children.length - 1, 1);
      activityTr.innerHTML = `<td></td><td class="activity-cell${activityHtml ? ' has-content' : ''}" colspan="${dataColCount}">${activityHtml}</td>`;
      tbody.appendChild(activityTr);
    });
  }

  function renderSimpleTable(tbody, rows, columns, emptyMsg, onOpen) {
    const UI = MyIITB.UI;
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="${columns.length}">${UI.emptyState(emptyMsg)}</td></tr>`;
      return;
    }
    rows.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = columns.map((col) => {
        if (col.html) return `<td${col.cls ? ' class="' + col.cls + '"' : ''}>${col.html(row)}</td>`;
        if (col.type === 'status') {
          const badge = col.badge ? col.badge(row) : '';
          const skip = row.statusAction
            ? `<a class="status-skip" href="${UI.escapeHtml(row.statusAction.href)}">${UI.escapeHtml(row.statusAction.label)} ›</a>` : '';
          const after = col.after ? col.after(row) : '';
          // Status cells share one look in every list (UI-17): centred, chip over the column edges when wider.
          if (badge) return `<td class="center col-status">${badge}${skip}${after}</td>`;
          const sMeta = col.meta ? col.meta(row) : '';
          return `<td class="center col-status">${UI.statusBadge(row[col.key], row.statusLabel || row[col.key])}${skip}${sMeta ? `<p class="cell-meta">${UI.escapeHtml(sMeta)}</p>` : ''}</td>`;
        }
        if (col.type === 'link') {
          const lMeta = col.meta ? col.meta(row) : (row[col.metaKey] || '');
          // Rule 8 (Phase 5): every list's name column carries the 17.5rem cap and the two-line clamp.
          return `<td class="col-primary"><p class="cell-meta">${UI.escapeHtml(lMeta)}</p><p class="cell-primary"><a class="project-name-link" href="#" data-rec-id="${UI.escapeHtml(row.id || row.code || '')}" title="${UI.escapeHtml(row[col.key] || '')}">${UI.escapeHtml(row[col.key] || '—')}</a></p></td>`;
        }
        if (col.meta) {
          const m = col.meta(row);
          const metaP = m ? `<p class="cell-meta">${UI.escapeHtml(m)}</p>` : '';
          const mainP = `<p class="cell-primary">${UI.escapeHtml(row[col.key] != null && row[col.key] !== '' ? row[col.key] : '—')}</p>`;
          return `<td>${col.metaTop ? metaP + mainP : mainP + metaP}</td>`;
        }
        return `<td>${UI.escapeHtml(row[col.key] != null && row[col.key] !== '' ? row[col.key] : '—')}</td>`;
      }).join('');
      const link = tr.querySelector('a');
      if (link && onOpen) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          onOpen(row);
        });
      }
      tbody.appendChild(tr);
    });
  }

  /** When a signed MOU runs out: "Until Oct 2029" as given, else signing date + duration in years. */
  function mouValidTill(m) {
    if (!m || !m.signingDate) return '';
    const term = MyIITB.State.mouTermFromProjects && MyIITB.State.mouTermFromProjects(m);
    if (term) return term.endLabel;
    const until = /until\s+(.+)/i.exec(String(m.validity || m.duration || ''));
    if (until) return until[1];
    const yrs = /(\d+)\s*year/i.exec(String(m.duration || m.validity || ''));
    const d = new Date(m.signingDate);
    if (!yrs || isNaN(d)) return '';
    d.setFullYear(d.getFullYear() + Number(yrs[1]));
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function renderMousTable(tbody, rows, opts) {
    rows = endedLast(rows);
    renderSimpleTable(
      tbody,
      rows,
      [
        { type: 'link', key: 'title', meta: (m) => [m.code || m.id, m.mouType].filter(Boolean).join(' · ') },
        // PI column (name, employee code as meta) for desks that see everyone's MOUs (2026-11-10).
        ...(opts && opts.showPi ? [{ key: 'pi', html: (m) => MyIITB.UI.personContactHtml(m.pi, { code: m.piCode }) }] : []),
        { key: 'party', meta: (m) => m.partyType || '' },
        // Dealing person (2026-11-18, user): name · email for every role outside the MOU team (they get a row colour).
        { html: mouMemberCellHtml },
        // Order (2026-11-10): MOU details · PI · Initiated · Signed on · Status. (MOU team uses renderMouDeskTable since 2026-11-18.)
        { key: 'submittedAt' },
        { key: 'signingDate' },
        { type: 'status', key: 'status', badge: (m) => MyIITB.UI.statusDaysHtml(MyIITB.State.waitingInfo('mous', m)),
          meta: (m) => (mouValidTill(m) ? 'Valid till ' + mouValidTill(m) : '') }
      ],
      (opts && opts.emptyMsg) || 'No MOUs in the store — create one or Reset from seed.',
      (row) => {
        if (row.draftHref) { location.href = row.draftHref; return; } // owner's draft (rule 5)
        MyIITB.State.setViewRecord('mou', row);
        location.href = MyIITB.ROOT + 'drona/mous/?type=mou';
      }
    );
  }

  /* ---------- MOU team's MOU list (2026-11-18, user) ----------
     MOU (type chip above, code = main link, name below) · Client (name, contact email) · PI (name, email) ·
     Last updated (date, what changed · how long ago) · Status (chip; open = days + since, active = signed + valid
     till, ended = by whom + when). Assigned to (AJ review 2026-11-20): the MOU team member's name · email in its own
     column, plus an "Assigned to me" filter (drona/); the colour shade on a No. column is gone, and so is No. Archived previous table: dev/mou-table-archive-2026-11-18/. Other roles keep renderMousTable. */
  const MOU_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function mouDate(v) {
    const d = v instanceof Date ? v : new Date(String(v || '').replace('Sept', 'Sep'));
    if (isNaN(d)) return String(v || '');
    return d.getDate() + ' ' + MOU_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function mouAgo(days) {
    if (days == null) return '';
    if (days === 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 60) return days + ' days ago';
    if (days < 730) return Math.round(days / 30) + ' months ago';
    return Math.round(days / 365) + ' years ago';
  }
  const MOU_ROLE_WORD = { pi: 'PI', mou: 'MOU team', client: 'client', legal: 'Lawyers', dean: 'Dean', copi: 'co-PI' };
  /** Last change on an MOU: newest of its versions, hand-offs (statusTrail) and comments, never after today. */
  function mouLastUpdate(m) {
    const S = MyIITB.State;
    const today = new Date(S.attendanceTodayKey() + 'T00:00:00');
    const ev = [];
    const push = (when, text, rank) => {
      const raw = new Date(String(when || '').replace('Sept', 'Sep'));
      if (isNaN(raw)) return;
      const d = new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
      if (d > today) return; // seed carries a few dates after the prototype's today
      ev.push({ d, days: Math.round((today - d) / 864e5), text, rank });
    };
    (S.mouVersions ? S.mouVersions(m) : (m.versions || [])).forEach((v) => {
      const kind = v.kind === 'signed' ? ' (final MOU)' : v.kind === 'dean-signed' ? ' (signed by Dean R&D)' : v.kind === 'final' ? ' (to sign)' : '';
      const who = v.byRole === 'client' ? 'from client' : 'by ' + (MOU_ROLE_WORD[v.byRole] || v.by || '—');
      push(v.at, 'Version ' + v.n + kind + ' ' + who, 3);
    });
    (m.statusTrail || []).forEach((t) => push(t.when, t.note || ('Moved to ' + t.at), 2));
    (m.commentLog || []).forEach((c) => push(c.at, 'Comment by ' + (MOU_ROLE_WORD[c.role] || c.by || '—'), 1));
    if (!ev.length && m.submittedAt) push(m.submittedAt, 'Submitted', 0);
    // Newest first; on the same day a version beats a hand-off, which beats a comment.
    ev.sort((a, b) => (b.d - a.d) || (b.rank - a.rank));
    return ev[0] || null;
  }
  /** Assigned MOU team member: name, email under it (like the PI cell). Every role, MOU team included. */
  function mouMemberCellHtml(m) {
    const UI = MyIITB.UI;
    const mem = (m && m.mouMember) || {};
    // Unassigned (2026-11-23, user): Manisha still has to give it to someone.
    if (m && m.isDraft) return '<p class="cell-primary">—</p>';
    if (!mem.name) {
      // The MOU team sees "Not assigned" as the row's status chip instead (LIST-15, user 15 Dec): a dash here.
      const mine = ((MyIITB.State.getSession() || {}).role) === 'mou';
      return mine ? '<p class="cell-primary">—</p>' : '<p class="cell-primary">Not assigned</p>';
    }
    // First + last name only (2026-11-23, user: 'Manisha Pulate', not 'Manisha Pankaj Pulate'); full name on hover.
    const p = String(mem.name).trim().split(/\s+/);
    const short = p.length > 2 ? p[0] + ' ' + p[p.length - 1] : mem.name;
    // Phone under the name too (2026-11-23, user — AJ: "where it is stuck, with you", with a number to call):
    // extension then mobile, like the other contact cells.
    const c = MyIITB.State.contactFor ? MyIITB.State.contactFor({ name: mem.name }) : {};
    const ph = [mem.ext || String(c.landline || '').slice(-4), c.mobile].filter(Boolean).join(' · ');
    return `<p class="cell-primary" title="${UI.escapeHtml(mem.name)}">${UI.escapeHtml(short)}</p>` +
      (mem.email ? `<p class="cell-meta">${UI.escapeHtml(mem.email)}</p>` : '') +
      (ph ? `<p class="cell-meta mono">${UI.escapeHtml(ph)}</p>` : '');
  }
  function placeholderEmail(name) {
    const parts = String(name || '').toLowerCase().replace(/[^a-z\s]/g, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    return (parts.length > 1 ? parts[0] + '.' + parts[parts.length - 1] : parts[0]) + '@iitb.ac.in';
  }
  function renderMouDeskTable(tbody, rows, opts) {
    rows = endedLast(rows);
    const UI = MyIITB.UI;
    const S = MyIITB.State;
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="7">${UI.emptyState((opts && opts.emptyMsg) || 'No MOUs yet.')}</td></tr>`;
      return;
    }
    rows.forEach((m, i) => {
      const tr = document.createElement('tr');
      // Assigned to (AJ review 2026-11-20): the MOU team member's name in its own column — no colour per member.
      // MOU (2026-11-23, user — Figma cell 967:1282): code (main, black, opens it) · agreement type as a teal tag on the
      // meta line. No name on the MOU team's view (hover on the code still shows it).
      const typeFull = m.mouType || '';
      const name = m.title || 'Untitled';
      const codeLabel = m.isDraft ? 'Draft' : (m.code || m.id || '—');
      // C6 (user R4-11, LIST-15): the type is a reference line above the code, like the Projects list (LIST-5).
      const mouCell = `<td class="col-primary mou-desk-cell">
          ${typeFull ? `<p class="cell-meta cell-ref" title="${UI.escapeHtml(typeFull)}">${UI.escapeHtml(typeFull)}</p>` : ''}
          <p class="cell-primary"><a class="mou-code-link" href="#" data-rec-id="${UI.escapeHtml(m.id || m.code || '')}" title="${UI.escapeHtml(name)}">${UI.escapeHtml(codeLabel)}</a></p>
        </td>`;
      // Client: name · the client contact's email (contact's name on hover). Contact = the MOU's, else the linked project's.
      const lp = m.projectCode ? S.findById('projects', m.projectCode) : null;
      const clean = (v) => (v && v !== '—' ? v : '');
      const cMail = clean(m.email) || clean(lp && lp.contactEmail);
      const cName = clean(m.contactName) || clean(lp && lp.contactPerson);
      const clientCell = `<td class="mou-desk-text">
          <p class="cell-primary" title="${UI.escapeHtml(m.party || '')}">${UI.escapeHtml(m.party || '—')}</p>
          ${cMail ? `<p class="cell-meta"${cName ? ` title="${UI.escapeHtml(cName)}"` : ''}>${UI.escapeHtml(cMail)}</p>` : ''}
        </td>`;
      // Submitted by (2026-11-22, user — was PI): name · email. Older records have no submitter, so the PI stands in.
      const sub = m.submittedBy && m.submittedBy.name ? m.submittedBy : null;
      const subName = sub ? sub.name : m.pi;
      const subMail = sub ? (sub.email || placeholderEmail(sub.name)) : (m.piEmail || placeholderEmail(m.pi));
      const piCell = `<td class="mou-desk-text">
          <p class="cell-primary" title="${UI.escapeHtml(subName || '')}">${UI.escapeHtml(subName || '—')}</p>
          ${subMail && subName ? `<p class="cell-meta" title="${UI.escapeHtml(subMail)}">${UI.escapeHtml(subMail)}</p>` : ''}
        </td>`;
      // Last updated: date of the last change; under it what changed and how long ago.
      const last = m.isDraft ? null : mouLastUpdate(m);
      // Submitted on as a meta line under it (2026-11-22, user — Drona's "Submitted On").
      const subOn = m.isDraft ? '' : (m.firstSubmittedAt || m.submittedAt || '');
      // Just the date, no "Submitted" word, in mono like the date above it (2026-11-22, user).
      const subLine = subOn ? `<p class="cell-meta mou-date" title="Submitted">${UI.escapeHtml(mouDate(subOn))}</p>` : '';
      const lastCell = last
        // Date + Submitted line only — no "Version 3 (final) by … · N days ago" line (2026-11-22, user).
        ? `<td class="mou-desk-text"><p class="cell-primary mou-date" title="${UI.escapeHtml(last.text)}">${UI.escapeHtml(mouDate(last.d))}</p>${subLine}</td>`
        : `<td class="mou-desk-text"><p class="cell-primary">—</p>${subLine}</td>`;
      // Status: chip; open = days + since; active = signed + valid till; ended = by whom + when.
      let statusInner;
      const wait = !m.isDraft && S.waitingInfo('mous', m);
      if (m.isDraft) {
        statusInner = UI.statusBadge('Draft', m.statusLabel || 'Not submitted');
      } else if (wait) {
        // Chip + "Open for N days" only — no "Since <date>" line (2026-11-22, user). With the team and nobody on it yet:
        // the chip is "Not assigned" until someone picks it up, then the usual status (LIST-15, user 15 Dec).
        const unassigned = m.pendingWith === 'mou' && !(m.mouMember && m.mouMember.name);
        statusInner = UI.statusDaysHtml(unassigned ? Object.assign({}, wait, { label: 'Not assigned', mine: true }) : wait);
      } else if (/^active/i.test(m.status || '')) {
        const till = mouValidTill(m);
        // Signed date + valid till moved to the Signed on column (2026-11-23, user).
        statusInner = UI.statusBadge(m.status, m.statusLabel || m.status);
      } else {
        // Ended (Abandoned / Withdrawn / Rejected …): who did it and when, if recorded.
        statusInner = UI.statusBadge(m.status, m.statusLabel || m.status) +
          (m.abandonNote ? `<p class="cell-meta" title="${UI.escapeHtml(m.abandonNote)}">${UI.escapeHtml(m.abandonNote)}</p>` : '') +
          (m.endedBy ? `<p class="cell-meta">By ${UI.escapeHtml(m.endedBy)}</p>` : '') +
          (m.endedAt ? `<p class="cell-meta">${UI.escapeHtml(mouDate(m.endedAt))}</p>` : '');
      }
      // Signed on (2026-11-23, user): the signing date; Active adds Valid till, Partially signed says only the Dean has signed.
      const stage = !m.isDraft && S.mouStage ? S.mouStage(m) : '';
      const signedOn = m.signingDate && !/not yet/i.test(m.signingDate) && (/^active/i.test(m.status || '') || stage === 'signed') ? m.signingDate : '';
      const validTill = /^active/i.test(m.status || '') ? mouValidTill(m) : '';
      const signedCell = signedOn
        ? `<td class="mou-desk-text"><p class="cell-primary mou-date">${UI.escapeHtml(mouDate(signedOn))}</p>` +
          (validTill ? `<p class="cell-meta mou-date" title="Valid till">${UI.escapeHtml(validTill)}</p>` : (stage === 'signed' ? '<p class="cell-meta">' + ((m.signedBy || {}).client && !(m.signedBy || {}).dean ? 'Client only' : 'Dean R&amp;D only') + '</p>' : '')) + '</td>'
        : '<td class="mou-desk-text"><p class="cell-primary">—</p></td>';
      tr.innerHTML = `<td class="col-no">${i + 1}</td>${mouCell}${clientCell}${piCell}${lastCell}${signedCell}<td class="center col-status">${statusInner}</td><td class="mou-desk-text">${mouMemberCellHtml(m)}</td>`;
      const link = tr.querySelector('a.mou-code-link');
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (m.draftHref) { location.href = m.draftHref; return; } // owner's draft (rule 5)
        S.setViewRecord('mou', m);
        location.href = MyIITB.ROOT + 'drona/mous/?type=mou';
      });
      tbody.appendChild(tr);
    });
  }

  function needsMouApproverReview(m, role) {
    if (role === 'dean') return m.pendingWith === 'dean';
    return false;
  }

  function isActiveMou(m) {
    return /active/i.test((m && m.status) || '');
  }

  function filterMousForApprover(mous, role, mode) {
    const list = (mous || []).slice();
    if (mode === 'waiting') {
      return list.filter((m) => needsMouApproverReview(m, role));
    }
    if (mode === 'running') {
      return list.filter(isActiveMou);
    }
    return list.sort((a, b) => {
      const aw = needsMouApproverReview(a, role) ? 0 : isActiveMou(a) ? 1 : 2;
      const bw = needsMouApproverReview(b, role) ? 0 : isActiveMou(b) ? 1 : 2;
      return aw - bw;
    });
  }

  function defaultMouListMode(mous, role) {
    const waiting = (mous || []).filter((m) => needsMouApproverReview(m, role));
    return waiting.length ? 'waiting' : 'running';
  }

  function renderIprTable(tbody, rows) {
    rows = endedLast(rows);
    renderSimpleTable(
      tbody,
      rows,
      [
        { type: 'link', key: 'title', metaKey: 'idfCode' },
        { key: 'type' },
        // Phase 5: applicant carries landline + mobile (rule 10); waiting statuses show days (rule 11).
        { html: (r) => MyIITB.UI.personContactHtml(r.applicant || r.pi || '—', { code: r.piCode }) },
        { type: 'status', key: 'status', badge: (r) => MyIITB.UI.waitingBadge(MyIITB.State.waitingInfo('ipr', r)) }
      ],
      'No IPR filings yet — paste dummies into initial_state.json → ipr[].',
      (row) => {
        if (row.draftHref) { location.href = row.draftHref; return; } // owner's draft (rule 5)
        MyIITB.State.setViewRecord('ipr', row);
        location.href = MyIITB.ROOT + 'drona/mous/?type=ipr';
      }
    );
  }

  /* Human Resources table (2026-11-12, user — one review round on headings and space):
     Staff member (code · name · designation) · Project · Contact · Appointment ends · Monthly salary ·
     Attendance (this month) · Status. Designation sits under the name instead of a column of its own; the project
     name clamps to two lines. Hiring requests and postings share the table and leave the staff-only cells blank. */
  /* ---------- Human resources sections (2026-11-12, user): Staff · Hiring, rule 14 cells ---------- */

  /** "9 Sept 2026" / "2026-11-18" → "9 Sep 2026" (rule 14: dates as words, never 11/11/2025). */
  function hrDate(s) {
    const d = new Date(String(s || '').replace('Sept', 'Sep') + (/^\d{4}-\d{2}-\d{2}$/.test(s) ? 'T00:00:00' : ''));
    if (isNaN(d)) return String(s || '');
    // Month names by hand: en-GB writes September as "Sept".
    const m = MONTHS[d.getMonth()];
    // Two-digit day ("09 Jun 2027") so stacked dates line up in the mono font (user, 2026-11-12).
    return String(d.getDate()).padStart(2, '0') + ' ' + m.charAt(0).toUpperCase() + m.slice(1) + ' ' + d.getFullYear();
  }
  const hrRupees = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

  /** Project cell shared by both sections: code · type above, the project's name (opens it). */
  function hrProjectCell(code, title) {
    const UI = MyIITB.UI;
    const p = ((MyIITB.State.list && MyIITB.State.list('projects')) || []).find((x) => x.code === code);
    const ref = [code, p && p.typeLabel].filter(Boolean).join(' · ');
    const name = title || (p && p.title) || code || '—';
    return (ref ? '<p class="cell-meta cell-ref" title="' + UI.escapeHtml(ref) + '">' + UI.escapeHtml(ref) + '</p>' : '') +
      '<p class="cell-primary">' + (p
        ? '<a class="project-name-link hr-project-link" href="' + MyIITB.ROOT + 'drona/projects/" data-open-project-code="' + UI.escapeHtml(code) + '" title="' + UI.escapeHtml(name) + '">' + UI.escapeHtml(name) + '</a>'
        : UI.escapeHtml(name)) + '</p>';
  }

  /** Project links inside HR rows open the project, not the row's own record. */
  function bindHrProjectLinks(tbody) {
    tbody.querySelectorAll('[data-open-project-code]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const p = MyIITB.State.list('projects').find((x) => x.code === a.dataset.openProjectCode);
        if (p) { MyIITB.State.setViewRecord('project', p); location.href = MyIITB.ROOT + 'drona/projects/'; }
      });
    });
  }

  /** Tenure: start and end in mono, stacked; countdown in the last 6 months, red in the last 2. */
  function tenureCell(row) {
    const UI = MyIITB.UI;
    const parts = String(row.tenureRange || '').split(/\s*[–-]\s*/);
    if (parts.length < 2) return '<p class="cell-text">—</p>';
    const end = new Date(parts[1].replace('Sept', 'Sep'));
    const months = isNaN(end) ? 99 : Math.max(0, Math.round((end - new Date(MyIITB.State.attendanceTodayKey() + 'T00:00:00')) / (30.44 * 864e5)));
    const left = months > END_COUNTDOWN_MONTHS ? '' : (months === 0 ? 'Ends this month' : months + (months === 1 ? ' month' : ' months') + ' left');
    return '<p class="cell-mono">' + UI.escapeHtml(hrDate(parts[0])) + ' –</p>' +
      '<p class="cell-mono">' + UI.escapeHtml(hrDate(parts[1])) + '</p>' +
      (left ? '<p class="cell-meta' + (months <= END_WARNING_MONTHS ? ' cell-meta-error' : '') + '">' + left + '</p>' : '');
  }

  /** Under the status chip: leave now or in the next two weeks — taken ("On leave") or asked for. WFH isn't away. */
  function leaveLine(row) {
    const today = MyIITB.State.attendanceTodayKey();
    const horizon = new Date(today + 'T00:00:00'); horizon.setDate(horizon.getDate() + 14);
    const hKey = horizon.toISOString().slice(0, 10);
    const hits = (row.leaveRequests || []).filter((l) =>
      /approved|pending/i.test(l.status || '') && !/wfh/i.test(l.type || '') && (l.to || l.from) >= today && l.from <= hKey)
      .sort((a, b) => a.from < b.from ? -1 : 1);
    const l = hits[0];
    if (!l) return '';
    const d = (k) => new Date(k + 'T00:00:00');
    const day = (k) => d(k).getDate();
    const mon = (k) => { const m = MONTHS[d(k).getMonth()]; return m.charAt(0).toUpperCase() + m.slice(1); };
    const to = l.to || l.from;
    const span = l.from === to ? day(l.from) + ' ' + mon(l.from)
      : (mon(l.from) === mon(to) ? day(l.from) + '–' + day(to) + ' ' + mon(to) : day(l.from) + ' ' + mon(l.from) + ' – ' + day(to) + ' ' + mon(to));
    const text = /pending/i.test(l.status) ? 'Leave asked ' + span
      : (l.from <= today ? (to === today ? 'On leave today' : 'On leave till ' + day(to) + ' ' + mon(to)) : 'On leave ' + span);
    return '<p class="cell-meta">' + MyIITB.UI.escapeHtml(text) + '</p>';
  }

  /** Staff section: Staff member (designation · grade · code above, name) · Contact (mobile, email) · Project ·
   *  Tenure · Monthly salary · Status (chip, leave under it). */
  function renderStaffTable(tbody, rows) {
    const UI = MyIITB.UI;
    renderSimpleTable(
      tbody,
      rows,
      [
        { cls: 'col-person', html: (r) => {
          // Emp ID above (fixed at joining); designation · grade below (can change with a contract change) — user, 2026-11-12.
          const role = [r.designation, r.grade].filter(Boolean).join(' · ');
          return (r.empCode ? '<p class="cell-meta cell-ref">' + UI.escapeHtml(r.empCode) + '</p>' : '') +
            '<p class="cell-primary"><a class="project-name-link" href="' + MyIITB.ROOT + 'drona/staff/">' + UI.escapeHtml(r.name || '—') + '</a></p>' +
            (role ? '<p class="cell-meta cell-sub" title="' + UI.escapeHtml(role) + '">' + UI.escapeHtml(role) + '</p>' : '');
        } },
        { cls: 'col-fit', html: (r) => {
          const c = MyIITB.State.contactFor({ name: r.name });
          return (c ? '<p class="cell-text" title="Placeholder number">' + UI.escapeHtml(c.mobile) + '</p>' : '') +
            (r.email ? '<p class="cell-text"><a class="cell-mail" href="mailto:' + UI.escapeHtml(r.email) + '">' + UI.escapeHtml(r.email) + '</a></p>' : '');
        } },
        { cls: 'col-project', html: (r) => hrProjectCell(r.projectCode, r.projectTitle || r.project) },
        { cls: 'col-fit', html: (r) => tenureCell(r) },
        { cls: 'num col-fit', html: (r) => '<p class="cell-mono">' + UI.escapeHtml(String(r.salary || '—').replace(/\s*\/\s*month/i, '')) + '</p>' },
        { type: 'status', key: 'status', badge: (r) => UI.statusBadge(r.status, r.statusLabel || r.status), after: leaveLine }
      ],
      'No staff on your projects yet — hire from the Hiring section.',
      (row) => { MyIITB.State.setViewRecord('staff', row); location.href = MyIITB.ROOT + 'drona/staff/'; }
    );
    bindHrProjectLinks(tbody);
  }

  /** Hiring-stage chip: the stage in plain words; waiting statuses keep their days (rule 11). */
  function hiringChip(r) {
    const UI = MyIITB.UI;
    if (r.waitInfo) return UI.waitingBadge(r.waitInfo, hiringLineOpts(r));
    if (r.waitBadge) return r.waitBadge;
    const wait = r.kind !== 'hiring' ? UI.waitingBadge(MyIITB.State.waitingInfo('staff', r)) : '';
    if (wait) return wait;
    const st = r.kind === 'hiring' ? (r.rawStatus || '') : String(r.status || '');
    const label = st === 'Selection' ? (r.interview ? 'Interview scheduled' : 'Selection committee') : String(r.statusLabel || st).split(' · ')[0];
    const cls = st === 'Advertised' ? 'active' : st === 'Draft' || st === 'Closed' ? 'draft' : 'pending';
    return UI.chipHtml(cls, label);
  }
  /** One line under the hiring chip (UI-14, 2026-12-09, user): a shortfall hold takes it — "Offer letter on hold" in
   *  the hold's yellow (the ?shortfall=meta look on one line), the hold sentences on hover — then the interview date at
   *  selection, else the waiting days; "12 applied · closes 12 Dec" while advertised. The rest goes on its hover. */
  const HOLD_LINE = 'Offer letter on hold';
  function hiringLineOpts(r) {
    const holds = r.holds || [];
    const interview = r.rawStatus === 'Selection' && r.interview ? 'Interview ' + hrDate(r.interview) : '';
    if (holds.length) return { line: HOLD_LINE, lineCls: 'cell-meta-warn', hover: holds.concat(interview ? [interview] : []).join(' ') };
    return interview ? { line: interview } : {};
  }
  function hiringStatusMeta(r) {
    const UI = MyIITB.UI;
    if (r.waitInfo) return '';                  // the waiting chip carries the line (hiringLineOpts)
    if (r.waitBadge) return r.holdHtml || '';   // rows built the older way (dev pages)
    const parts = [];
    if (r.rawStatus === 'Advertised') {
      if (r.applied) parts.push(r.applied + ' applied');
      if (r.deadline) parts.push((parts.length ? 'closes ' : 'Closes ') + hrDate(r.deadline).replace(/ \d{4}$/, ''));
    }
    if (r.rawStatus === 'Selection' && r.interview) parts.push(hrDate(r.interview));
    const holds = r.holds || [];
    if (holds.length) {
      return '<p class="cell-meta cell-meta-warn" title="' + UI.escapeHtml(holds.concat(parts.length ? [parts.join(' · ')] : []).join(' ')) +
        '">' + HOLD_LINE + '</p>';
    }
    if (r.holdHtml) return r.holdHtml;
    return parts.length ? '<p class="cell-meta">' + UI.escapeHtml(parts.join(' · ')) + '</p>' : '';
  }

  /** Hiring section: Hiring (request no · type above, the posts) · Project · Tenure · Monthly salary (range) · Status. */
  function renderHiringTable(tbody, rows) {
    const UI = MyIITB.UI;
    const H = MyIITB.Hiring;
    // Older postings (staff[] kind posting) carry a grade but no pay: the grade's placeholder range stands in.
    rows = rows.map((r) => {
      if (r.payMax || !r.grade || !H || !H.monthlyRange) return r;
      const m = H.monthlyRange(r.grade, []);
      return Object.assign({}, r, { payMin: m.min, payMax: m.max, duration: String(r.duration || '').replace(/Days/, 'days') });
    });
    renderSimpleTable(
      tbody,
      rows,
      [
        { cls: 'col-person', html: (r) => {
          const ref = r.refLine || [r.empCode, r.hiringType].filter(Boolean).join(' · ');
          const main = r.postsLabel || r.designation || r.name || '—';
          return (ref ? '<p class="cell-meta cell-ref" title="' + UI.escapeHtml(ref) + '">' + UI.escapeHtml(ref) + '</p>' : '') +
            '<p class="cell-primary"><a class="project-name-link" href="#" title="' + UI.escapeHtml(main) + '">' + UI.escapeHtml(main) + '</a></p>';
        } },
        { cls: 'col-project', html: (r) => hrProjectCell(r.projectCode, r.projectTitle || r.project) },
        { cls: 'col-fit', html: (r) => '<p class="cell-text">' + UI.escapeHtml(r.tenureText || r.duration || '—') + '</p>' },
        // A range breaks after the dash when the column is narrow ("₹39,060–" / "46,620"; a dash leading the second
        // line read as a minus). The dash hangs into the cell padding so both numbers right-align and each fits 60 px
        // at 1024 — numbers stay whole (amounts never clip, UI-20).
        { cls: 'num col-fit', html: (r) => (r.payMax && r.payMin && r.payMin !== r.payMax)
          ? '<p class="cell-mono cell-range"><span>' + UI.escapeHtml(hrRupees(r.payMin)) + '<span class="cell-range-dash">–</span></span><wbr><span>' +
            UI.escapeHtml(hrRupees(r.payMax).slice(1)) + '</span></p>'
          : '<p class="cell-mono">' + UI.escapeHtml(r.payMax ? hrRupees(r.payMax)
            : String(r.salary || '—').replace(/\s*\/\s*month/i, '')) + '</p>' },
        { type: 'status', key: 'status', badge: hiringChip, after: hiringStatusMeta }
      ],
      'No hiring requests yet — Hire new starts one.',
      (row) => {
        if (row.hiringHref) { location.href = row.hiringHref; return; }
        MyIITB.State.setViewRecord('staff', row);
        location.href = MyIITB.ROOT + 'drona/staff/';
      }
    );
    bindHrProjectLinks(tbody);
  }

  /** Appointment end date; in the last 6 months a countdown under it, red in the last 2 (same points as projects). */
  function appointmentEndCell(row) {
    const UI = MyIITB.UI;
    const range = String(row.tenureRange || '');
    const end = new Date(range.split(/\s*[–-]\s*/).pop().replace('Sept', 'Sep'));
    if (!range || isNaN(end)) return '<p class="cell-text">—</p>';
    const todayKey = MyIITB.State.attendanceTodayKey();
    const months = Math.max(0, Math.round((end - new Date(todayKey + 'T00:00:00')) / (30.44 * 864e5)));
    const left = months > END_COUNTDOWN_MONTHS ? '' :
      (months === 0 ? 'Ends this month' : months + (months === 1 ? ' month' : ' months') + ' left');
    return '<p class="cell-text">' + UI.escapeHtml(end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) + '</p>' +
      (left ? '<p class="cell-meta' + (months <= END_WARNING_MONTHS ? ' cell-meta-error' : '') + '">' + left + '</p>' : '');
  }

  /** This month so far: days present of working days, then the leave balance. */
  function attendanceCell(row) {
    const State = MyIITB.State;
    const today = State.attendanceTodayKey();
    let present = 0, working = 0;
    for (let d = 1; ; d++) {
      const key = today.slice(0, 8) + String(d).padStart(2, '0');
      if (key > today) break;
      if (!State.isWorkingDay(key) || State.holidayName(key)) continue;
      working++;
      const st = State.attendanceDayStatus(row, key, today);
      if (['complete', 'short', 'explained', 'request-ok', 'leave'].indexOf(st) !== -1) present++;
    }
    const lb = row.leaveBalance;
    const leaveLeft = lb ? (lb.casualTotal - lb.casualUsed) + (lb.earnedTotal - lb.earnedUsed) : null;
    return '<p class="cell-text">' + present + ' of ' + working + ' days</p>' +
      (leaveLeft != null ? '<p class="cell-meta">Leave balance ' + leaveLeft + ' days</p>' : '');
  }

  /** Heading for the attendance column: this month's name ("Attendance · Nov"). */
  function attendanceHeading() {
    const k = MyIITB.State.attendanceTodayKey();
    return 'Attendance · ' + new Date(k + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
  }

  /** Owner's form drafts as list rows (rule 5): code line "Draft", status "Not submitted", opens the form. */
  function draftRows(collection, hash) {
    if (!MyIITB.FormDraft) return [];
    return MyIITB.FormDraft.mine(collection).map((d) => ({
      id: d.id, title: d.title || 'Untitled draft', idfCode: 'Draft', code: 'Draft', type: '—', applicant: '', party: '—',
      status: 'Draft', statusLabel: 'Not submitted', isDraft: true,
      draftHref: MyIITB.ROOT + 'drona/mous/?draft=' + encodeURIComponent(d.id) + '#' + hash
    }));
  }

  function renderApprovalCards(container, bundle) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    if (!container) return;
    const session = State.getSession() || {};
    const items = [];
    (bundle.projects || []).forEach((p) => {
      const waiting =
        p.status === 'awaiting-dean' ? 'Waiting for Dean' :
        p.status === 'pending' ? 'Waiting for Head' :
        (p.statusLabel || p.status || '');
      items.push({
        kind: 'project',
        title: 'New Project — ' + (p.title || 'Untitled'),
        desc: (p.typeLabel || 'Project') + ' · ' + (p.total || '—') + ' · ' + waiting,
        record: p,
        href: MyIITB.ROOT + 'drona/projects/'
      });
    });
    (bundle.mous || []).forEach((m) => {
      items.push({
        kind: 'mou',
        title: 'MOU — ' + (m.title || m.code),
        desc: (m.status || '') + (m.pendingWith ? ' · pending with ' + m.pendingWith : ''),
        record: m,
        href: MyIITB.ROOT + 'drona/mous/?type=mou'
      });
    });
    (bundle.ipr || []).forEach((i) => {
      items.push({
        kind: 'ipr',
        title: 'IPR — ' + (i.title || i.idfCode),
        desc: (i.type || 'Filing') + ' · ' + (i.status || ''),
        record: i,
        href: MyIITB.ROOT + 'drona/mous/?type=ipr'
      });
    });
    (bundle.staff || []).forEach((s) => {
      items.push({
        kind: 'staff',
        title: 'Hiring — ' + (s.designation || s.name || 'Posting'),
        desc: (s.project || '') + (s.status ? ' · ' + s.status : ''),
        record: s,
        href: MyIITB.ROOT + 'drona/staff/'
      });
    });

    if (!items.length) {
      const role = session.role || 'this role';
      const hint = (role === 'pi' || role === 'copi')
        ? 'PI updates show under Reminder on Today — not in Action centre.'
        : 'Nothing waiting for ' + (session.label || role) + ' right now.';
      container.innerHTML = UI.emptyState(hint);
      return;
    }

    container.innerHTML = items.map((item, idx) => `
      <div class="todo-item" data-idx="${idx}">
        <p class="todo-title">${UI.escapeHtml(item.title)}</p>
        <p class="todo-desc">${UI.escapeHtml(item.desc)}</p>
        <div class="todo-actions">
          <a class="btn-accept" href="${item.href}" data-kind="${item.kind}" data-idx="${idx}">${UI.verbHtml(({ project: 'Review', mou: 'Check', ipr: 'Check', staff: 'Confirm' })[item.kind] || 'View')}</a>
        </div>
      </div>`).join('');

    container.querySelectorAll('a[data-kind]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const item = items[Number(a.getAttribute('data-idx'))];
        if (!item) return;
        State.setViewRecord(item.kind === 'project' ? 'project' : item.kind, item.record);
        location.href = item.href;
      });
    });
  }

  MyIITB.Dashboard = {
    renderProjectsTable,
    applyProjectsTableHeaders,
    projectAudience,
    needsApproverReview,
    projectOverviewStats,
    filterProjectsForApprover,
    defaultApproverListMode,
    sortProjectsForHead,
    piDeptFor,
    renderProjectOverview,
    renderDeskOverview,
    deskPipelineStats,
    deskOverviewLabels,
    hubNavForRole,
    defaultHubView,
    isDeskRole,
    renderMousTable,
    renderMouDeskTable,
    needsMouApproverReview,
    isActiveMou,
    filterMousForApprover,
    defaultMouListMode,
    renderIprTable,
    renderStaffTable,
    renderHiringTable,
    draftRows,
    staffAttendanceHeading: attendanceHeading,
    renderApprovalCards
  };
})(window);
