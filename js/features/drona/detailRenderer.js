/**
 * Prototype V3 — detailRenderer.js
 * Entity detail rendering for project / compliance / staff pages.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function isEmptyAnswer(value) {
    return value == null || value === '' || value === '—';
  }

  function field(label, value) {
    const UI = MyIITB.UI;
    const empty = isEmptyAnswer(value);
    const text = empty ? '—' : value;
    return `<div class="detail-field"><p class="d-label">${UI.escapeHtml(label)}</p><p class="d-value${empty ? ' is-empty' : ''}">${UI.escapeHtml(text)}</p></div>`;
  }

  function fieldHtml(label, html) {
    const UI = MyIITB.UI;
    const empty = !html || html === '—';
    return `<div class="detail-field"><p class="d-label">${UI.escapeHtml(label)}</p><p class="d-value${empty ? ' is-empty' : ''}">${html || '—'}</p></div>`;
  }

  /** Rule 10 (Phase 5): a person on the record carries landline + mobile (placeholders) under the name. */
  function personField(label, name, code, meta) {
    const UI = MyIITB.UI;
    if (!name) return field(label, '');
    return '<div class="detail-field"><p class="d-label">' + UI.escapeHtml(label) + '</p>' +
      UI.personContactHtml(name, { code, meta: [code, meta].filter(Boolean).join(' · '), nameClass: 'd-value' }) + '</div>';
  }

  /** Rule 4 (Phase 5): an amount answer in the monospace font. */
  function amountField(label, value) {
    const UI = MyIITB.UI;
    const empty = isEmptyAnswer(value);
    return '<div class="detail-field"><p class="d-label">' + UI.escapeHtml(label) + '</p><p class="d-value num' + (empty ? ' is-empty' : '') + '">' + UI.escapeHtml(empty ? '—' : value) + '</p></div>';
  }

  /** Ethics / biosafety clearance status (2026-11-24, user — Drona stories 1.8 / 14.2). null when the PI declared
   *  the project involves none of it. Older A / B records without a status read as "not yet". */
  function ethicsClearanceInfo(p) {
    const needed = p.ethicsProposalType ||
      (p.ethics && !/^(not required|not answered|no|—|-)$/i.test(String(p.ethics).trim()) && /human|biolog|chemical|radiation|solvent|drug/i.test(p.ethics));
    if (!needed) return null;
    const st = p.ethicsClearance || 'none';
    const text = st === 'received' ? 'Project has ethics / biosafety clearance.'
      : st === 'review' ? 'The ethics / biosafety committee is reviewing the project.'
      : 'Project does not have ethics / biosafety clearance yet.';
    return { status: st, text, doc: st === 'received' ? (p.ethicsClearanceDoc || 'Ethics_clearance.pdf') : '' };
  }

  function fieldSpan(label, value) {
    const UI = MyIITB.UI;
    const empty = isEmptyAnswer(value);
    const text = empty ? '—' : value;
    return `<div class="detail-field span-2"><p class="d-label">${UI.escapeHtml(label)}</p><p class="d-value${empty ? ' is-empty' : ''}">${UI.escapeHtml(text)}</p></div>`;
  }

  /**
   * Shared cross-role log — every participant's remark, in order, visible to whoever views
   * the record next regardless of role. Unlike Activity (short auto-generated status lines),
   * this keeps each person's actual words. Position on the page (top vs bottom) is still TBD;
   * bottom for now.
   */
  function commentLogHtml(record) {
    const UI = MyIITB.UI;
    const log = Array.isArray(record.commentLog) ? record.commentLog : [];
    if (!log.length) return '';
    const rows = log.map((c) => `
      <div class="comment-row">
        <p class="comment-meta"><strong>${UI.escapeHtml(c.by || 'Unknown')}</strong>${c.role ? ' · ' + UI.escapeHtml(c.role) : ''} — ${UI.escapeHtml(c.at || '')}</p>
        <p class="comment-text">${UI.escapeHtml(c.text || '')}</p>
      </div>`).join('');
    return `
      <div class="mou-activity comment-log">
        <p class="form-prompt-required">Log &amp; comments</p>
        ${rows}
      </div>`;
  }

  /** Full-width stack field — matches Edit form single-column rows (not 3-col grid). */
  function fieldFull(label, value) {
    const UI = MyIITB.UI;
    const empty = isEmptyAnswer(value);
    const text = empty ? '—' : value;
    return `<div class="detail-field view-field-full"><p class="d-label">${UI.escapeHtml(label)}</p><p class="d-value${empty ? ' is-empty' : ''}">${UI.escapeHtml(text)}</p></div>`;
  }

  function clientDetailsViewHtml(project, opts) {
    const isSeedLike = opts.isSeedLike;
    const isGovt = opts.isGovt;
    const contactName = opts.contactName;
    const contactDesig = opts.contactDesig;
    if (isSeedLike) {
      return `<div class="view-qa-stack client-details-view project-qa">
        ${fieldFull('Client Name', project.clientName || 'IRCC')}
        ${fieldFull('Client type', project.clientType || 'Internal')}
      </div>`;
    }
    const others = (Array.isArray(project.clients) ? project.clients : []).filter((c) => c && c.name);
    const othersHtml = others.map((c) => `
      <p class="d-label view-subhead">Additional client</p>
      ${fieldFull('Client name', c.name)}
      ${fieldFull('Client type', c.kind || '—')}
      ${/government/i.test(c.kind || '') ? '' : `<div class="view-qa-row">${field('Client GSTIN', c.gstin || '—')}${field('Client TAN No', c.tan || '—')}</div>`}
      <div class="view-qa-row">
        ${field('Contact person Name', c.contactName || '—')}
        ${field('Contact person Designation', c.contactDesignation || '—')}
      </div>
      <div class="view-qa-row">
        ${field('Contact No', c.contactPhone || '—')}
        ${field('Email Id', c.contactEmail || '—')}
      </div>`).join('');
    return `<div class="view-qa-stack client-details-view project-qa">
      ${fieldFull('Client name', project.clientName)}
      ${fieldFull('Client type', project.clientType || project.clientOrg || '—')}
      ${isGovt ? '' : fieldFull('Client GSTIN', project.clientGstin || '—')}
      ${isGovt ? '' : fieldFull('Client TAN No', project.clientTan || '—')}
      <div class="view-qa-row">
        ${field('Contact person Name', contactName)}
        ${field('Contact person Designation', contactDesig)}
      </div>
      <div class="view-qa-row">
        ${field('Contact No', project.contactPhone || '—')}
        ${field('Email Id', project.contactEmail || '—')}
      </div>
      ${othersHtml}
    </div>`;
  }

  // View = the final answer only (2026-11-24, user): no options hint and no Head / Dean review block — those help the PI
  // fill the form, the approvers only need what was asked for.
  function facilitiesViewHtml(project) {
    const list = facilityNames(project);
    const answer = project.facilitiesText || (list.length ? list.join(', ') : 'None');
    return '<div class="view-qa-stack project-qa">' + fieldFull('Specific IITB facilities needed', answer) + '</div>';
  }

  function projectFinancialViewHtml(project, session) {
    const UI = MyIITB.UI;
    const isGovt = /government/i.test(project.clientType || '');
    const lines = (project.budgetLines || []).filter((l) => {
      if (isGovt && /gst/i.test(l.label || '')) return false;
      return true;
    });
    let pastHeads = false;
    const sponsored = /sponsored/i.test(project.typeLabel || '');
    const consult = /consult/i.test(project.typeLabel || '');
    // Sponsored: 70% IRCC, 30% shared equally by the departments involved (2026-11-19, user — no longer provisional).
    // Consultancy: "Total overheads" (overheads + 30% institute share on fees) that opens to where it goes (CPRN §15).
    // Funds layout (2026-11-19, user): heads · one line on where the overheads go · charges (overheads, GST) · a
    // closed "Where the overheads go" box at the foot of the charges — same as the New Project form.
    // AJ review (2026-11-20, user): always open, no +/− toggle, right under Overheads (above GST).
    const breakdownBox = (inner) => `<div class="oh-breakdown is-open view-oh-breakdown"><div class="oh-shares view-oh-shares">${inner}</div></div>`;
    const shareRow = (label, amount, title) => `<div class="budget-row view-budget-row oh-share-row"${title ? ` title="${UI.escapeHtml(title)}"` : ''}><span class="b-label">${UI.escapeHtml(label)}</span><span class="d-value">${formatInr(amount)}</span></div>`;
    const ohShareRows = (oh) => {
      if (!oh) return '';
      // Department share = that department's DDF (2026-11-19, user).
      return breakdownBox(provisionalOhShares(project, oh).map((r) =>
        shareRow((r.label === 'IRCC' || /^[DR]DF/.test(r.label) ? r.label : 'DDF · ' + r.label), r.amount)).join(''));
    };
    const ohBasis = sponsored ? 'Overheads are added on all four heads. 70% goes to IRCC; the other 30% is split between the PIs and their departments by RDF share.'
      : consult ? 'Overheads are added on staff and operational expenses. With 30% of the fees, they go to IRCC, the departments and the institute.' : '';
    let breakdownHtml = '';
    // Ledger (2026-11-17, user): saved as 'Head — Sub' lines then 'Head (subtotal)'. Show the head first with
    // its total in the right column, and its sub-heads under it with their amounts one column in.
    const ledger = [];
    for (let k = 0; k < lines.length; k++) {
      const m = String(lines[k].label || '').match(/^(.+?) — (.+)$/);
      if (m) {
        let j = k; const subs = [];
        while (j < lines.length && String(lines[j].label || '').indexOf(m[1] + ' — ') === 0) { subs.push(lines[j]); j++; }
        const tot = lines[j] && String(lines[j].label || '') === m[1] + ' (subtotal)' ? lines[j] : null;
        if (tot) {
          ledger.push({ label: m[1], amount: tot.amount });
          subs.forEach((s) => ledger.push({ label: s.label.slice(m[1].length + 3), amount: s.amount, sub: true }));
          k = j; continue;
        }
      }
      ledger.push(lines[k]);
    }
    const rows = ledger.map((l) => {
      if (l.sub) {
        return `<div class="budget-row view-budget-row view-sub-row"><span class="b-label">${UI.escapeHtml(l.label)}</span><span class="d-value">${UI.escapeHtml(l.amount || '—')}</span></div>`;
      }
      // Sponsored (2026-11-17, user): the share rows under Overheads already show the split — drop the
      // repeated "Provisional share — …" text from the note, keep anything else (GST not applicable).
      let noteText = (sponsored || consult) && /^overhead/i.test(l.label || '')
        ? String(l.note || '').replace(/^Provisional share — .*?(?= · GST not applicable|$)/, '').replace(/^ · /, '')
        : l.note;
      // Overheads changed from 20% (2026-11-18, user): the PI's reason sits under the row.
      if (/^overhead/i.test(l.label || '') && project.ohReason) {
        noteText = ['Changed from 20%: ' + project.ohReason, noteText].filter(Boolean).join(' · ');
      }
      const note = noteText
        ? `<span class="budget-cprn-note" title="${UI.escapeHtml(noteText)}">${UI.escapeHtml(noteText)}</span>`
        : '';
      const isGrand = /final total|^total$/i.test(l.label || '');
      if (/^installment \d+$/i.test(l.label || '')) { // ledger: parts of the Final total, inner column
        return `<div class="budget-row view-budget-row view-inst-row"><span class="b-label">${UI.escapeHtml(l.label)}</span><span class="d-value">${UI.escapeHtml(l.amount || '—')}</span></div>`;
      }
      let divider = '';
      if (/^overhead/i.test(l.label || '') && !pastHeads) {
        pastHeads = true;
        divider = '<hr class="budget-divider">' + (ohBasis ? `<p class="oh-basis">${UI.escapeHtml(ohBasis)}</p>` : '');
      }
      // The breakdown closes the charges block — right after GST, else (no GST) just before any total line.
      const isTotalLine = isGrand || /total/i.test(l.label || '') && pastHeads && !/^overhead/i.test(l.label || '');
      const lead = isTotalLine && breakdownHtml ? breakdownHtml : '';
      if (isTotalLine) breakdownHtml = '';
      if (/^gst/i.test(l.label || '') && breakdownHtml) {
        const tail = breakdownHtml; breakdownHtml = '';
        return `${divider}<div class="budget-row view-budget-row"><span class="b-label">${UI.escapeHtml(l.label || '—')}${note ? ' ' + note : ''}</span><span class="d-value">${UI.escapeHtml(l.amount || '—')}</span></div>${tail}`;
      }
      // Consultancy (2026-11-19, user): the row is what the client pays — overheads fixed at 20%, with what they
      // are charged on as meta. The breakdown (DDF · IRCC · Institute) also carries the 30% institute share on fees.
      if (consult && /^overhead/i.test(l.label || '')) {
        const c = MyIITB.State.consultancyShares(budgetLineAmount(project, /^fees( \(subtotal\))?$/i), parseInrAmount(l.amount), project.ddfDepts || project.ddfDept || project.dept);
        const onNote = `<span class="budget-cprn-note">20% of project staff and operational expenses</span>`;
        const box = breakdownBox('<p class="oh-shares-title">Includes the institute’s 30% share of the fees</p>' +
          c.summary.map((r) => shareRow(r.label, r.amount, r.title)).join(''));
        return `${divider}<div class="budget-row view-budget-row"><span class="b-label">Overheads 20% ${onNote}${note ? ' ' + note : ''}</span><span class="d-value">${UI.escapeHtml(l.amount || '—')}</span></div>${box}`;
      }
      const shares = sponsored && /^overhead/i.test(l.label || '') ? ohShareRows(parseInrAmount(l.amount)) : '';
      return `${lead}${divider}<div class="budget-row view-budget-row${isGrand ? ' grand-total' : ''}">
        <span class="b-label">${UI.escapeHtml(l.label || '—')}${note ? ' ' + note : ''}</span>
        <span class="d-value">${UI.escapeHtml(l.amount || '—')}</span>
      </div>${shares}`;
    }).join('') + breakdownHtml;
    const approver = session.role === 'hod' || session.role === 'dean';
    // Consultancy's breakdown now sits under Overheads (CPRN §15), so the old estimate callout is only for seed / internal.
    const shares = approver && !sponsored && !consult
      ? fundSharesHtml(project, session.role).replace(/<h3>([\s\S]*?)<\/h3>/, '<p class="oh-shares-title">$1</p>')
      : '';
    return `<div class="budget-rows view-budget-parity view-qa project-qa">
      ${rows || '<p class="list-sub" style="margin:0;">No budget lines</p>'}
      ${shares ? '<div class="view-shares-inline">' + shares + '</div>' : ''}
    </div>`;
  }

  const FACILITY_REVIEW = [
    { key: 'space', label: 'Additional space', match: /space/i, store: 'additionalSpace' },
    { key: 'computing', label: 'Computing resources', match: /comput/i, store: 'computingResources' },
    { key: 'equipment', label: 'Equipment / instrumentation', match: /equip|instrument/i, store: 'equipmentFacilities' },
    { key: 'staff', label: 'Technical staff', match: /staff|manpower/i, store: 'technicalStaff' }
  ];

  function parseInrAmount(v) {
    if (v == null || v === '' || v === '—') return 0;
    const n = Number(String(v).replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }

  function formatInr(n) {
    return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  }

  function coPiRoster(project) {
    const invites = Array.isArray(project.coPiInvites) ? project.coPiInvites : [];
    if (invites.length) {
      return {
        accepted: invites.filter((i) => i.status === 'accepted').map((i) =>
          i.name + (i.dept ? ' — ' + i.dept : '')
        ),
        pending: invites.filter((i) => i.status === 'invited').map((i) =>
          i.name + (i.code ? ' (' + i.code + ')' : '')
        )
      };
    }
    return {
      accepted: (project.coPis || []).slice(),
      pending: []
    };
  }

  /** Faculty directory lookup for Partner Information's designation column — honest: returns
      null (renders as "—") rather than guessing when a code isn't a real directory entry. */
  function facultyByCode(code) {
    const dir = MyIITB.FACULTY_DIRECTORY || [];
    return dir.find((f) => f.code === code) || null;
  }

  const PARTNER_PHONE_PLACEHOLDER = '+91 11111 XXXXX';

  function partnerRowHtml(role, name, code, designation, dept, email /* , landline, nameSub */) {
    const nameSub = arguments[7];
    const UI = MyIITB.UI;
    return `<tr>
      <td class="role-cell">${UI.escapeHtml(role)}</td>
      <td>
        ${code ? `<p class="cell-meta cell-ref person-ref">${UI.escapeHtml(code)}</p>` : ''}
        <p class="name-cell" style="margin:0;">${UI.escapeHtml(name || '—')}</p>
        ${nameSub ? `<p class="sub-cell">${UI.escapeHtml(nameSub)}</p>` : ''}
      </td>
      <td>
        <p class="name-cell" style="margin:0;">${UI.escapeHtml(designation || '—')}</p>
        ${dept ? `<p class="sub-cell">${UI.escapeHtml(dept)}</p>` : ''}
      </td>
      <td class="sub-cell phone-cell">${(() => {
        const c = MyIITB.State.contactFor({ name, code, landline: arguments[6] });
        return '<p class="sub-cell" style="margin:0;" title="Landline ' + UI.escapeHtml(c.landline) + ' (placeholder)">' + UI.escapeHtml(UI.landlineExt(c.landline)) + '</p><p class="sub-cell" style="margin:0;">' + UI.escapeHtml(c.mobile) + '</p>';
      })()}</td>
      <td class="sub-cell">${UI.escapeHtml(email || '—')}</td>
    </tr>`;
  }

  /** Project members (2026-11-23, user — IRCC demo "partner functions", same contact cards as the MOU People blocks):
   *  PI · co-PIs (with their invite answer) · Head of the project's department · dealing staff + supervisor once assigned. */
  function projectPeopleBlocksHtml(project, coPis, dealing) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const esc = UI.escapeHtml;
    const phone = (person) => {
      const c = State.contactFor ? State.contactFor(person) : {};
      return [String(c.landline || '').slice(-4), c.mobile].filter(Boolean).join(' · ');
    };
    // Approval chain (A4 + B1, AJ review, 2026-11-24, user): the cards follow the approval order — PI → co-PI(s) →
    // Head → Dean R&D — and the person it is waiting with has a yellow outline; anyone who has already approved /
    // accepted gets a green ✓. After the Dean approves: no MOU under way → back with the PI (they start the MOU);
    // an MOU under way → its people show as a row below and the highlight follows the MOU. Dealing staff + supervisor
    // come as their own row once assigned (no "Not assigned yet" card before that). Dean only — no Associate Dean card.
    const st = String(project.status || '');
    const c = project.clarify || {};
    const openAsk = st === 'clarification' && Array.isArray(c.asked) ? c.asked.filter((a) => !a.answer) : null;
    const asked = (kind, code) => !!(openAsk && openAsk.some((a) => a.kind === kind && (!code || !a.code || a.code === code)));
    const headDone = /^(awaiting-dean|dean-accepted|claim-funds|active|closed|complete)/.test(st) || (st === 'clarification' && c.from === 'dean');
    const deanDone = /^(dean-accepted|claim-funds|active|closed|complete)/.test(st);
    const ended = /rejected|withdrawn/.test(st);
    // The project's MOU, when one is under way (same lookup as State.projectMouToStart).
    let mou = null;
    if (st === 'dean-accepted') {
      const code = (String(project.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0];
      mou = (code && State.findById ? State.findById('mous', code) : null) ||
        (State.list('mous') || []).find((m) => (m.projectCode && (m.projectCode === project.code || m.projectCode === project.id)) ||
          (m.linkedProjects || []).indexOf(project.code) !== -1) || null;
      if (mou && /rejected|abandon|withdrawn|dormant|closed/i.test(mou.status || '')) mou = null;
    }
    const mouWith = mou ? String(mou.pendingWith || 'mou') : '';
    const piCurrent = !ended && ((st === 'clarification' && (openAsk ? asked('pi') : true)) || st === 'copi-declined' ||
      st === 'claim-funds' || (st === 'dean-accepted' && (!mou || mouWith === 'pi')));
    const chain = [];
    chain.push({ ref: 'PI' + (project.dept ? ' · ' + project.dept : ''), name: project.pi, state: piCurrent ? 'current' : 'done',
      lines: [project.piCode ? project.piCode + '@iitb.ac.in' : '', { t: phone({ name: project.pi, code: project.piCode }), mono: true }] });
    (coPis || []).forEach((cp) => {
      const ref = cp.status === 'invited' ? 'Co-PI · invite pending' : cp.status === 'rejected' ? 'Co-PI · declined'
        : cp.status === 'accepted' && cp.inCoPiStage ? 'Co-PI · accepted' : 'Co-PI';
      const cur = !ended && ((cp.status === 'invited' && st === 'awaiting-copi') || asked('copi', cp.code) || (mouWith === 'copi'));
      chain.push({ ref: ref + (cp.dept ? ' · ' + cp.dept : ''), name: cp.name, state: cur ? 'current' : cp.status === 'accepted' ? 'done' : 'next',
        lines: [cp.code ? cp.code + '@iitb.ac.in' : '', { t: phone({ name: cp.name, code: cp.code }), mono: true }] });
    });
    const hod = (State.findRole && State.findRole('hod')) || {};
    // Only the one Head login exists (IDC); other departments' Heads aren't in the cast yet — their card names the role.
    const hodHere = hod.name && (!project.dept || !hod.dept || hod.dept === project.dept);
    const headCur = !ended && (st === 'pending' || st === 'returned-to-hod' || asked('hod'));
    chain.push({ ref: 'Head · ' + ((hodHere && hod.dept) || project.dept || 'Department'), name: hodHere ? hod.name : 'Head of department',
      state: headCur ? 'current' : headDone ? 'done' : 'next',
      lines: hodHere ? [(hod.email || (hod.code ? hod.code + '@iitb.ac.in' : '')), { t: phone({ role: 'hod', name: hod.name }), mono: true }] : [] });
    const dean = (State.findRole && State.findRole('dean')) || {};
    const deanCur = !ended && (st === 'awaiting-dean' || (mou && mouWith === 'dean'));
    chain.push({ ref: 'Dean R&D · IRCC', name: dean.name || 'Dean R&D', state: deanCur ? 'current' : deanDone ? 'done' : 'next',
      lines: [(dean.email || (dean.code ? dean.code + '@iitb.ac.in' : '')), { t: phone({ role: 'dean', name: dean.name }), mono: true }] });
    const rows = [chain];
    if (mou) {
      // MOU people (2026-11-24, user): shown once the Dean has approved and an MOU is under way; the highlight follows the MOU.
      const mem = mou.mouMember || {};
      const lp = project;
      const real = (v) => { const s = String(v || '').trim(); return s && s !== '—' ? s : ''; };
      const cName = real(String(mou.contactName || '').split(',')[0]) || real(String(lp.contactPerson || '').split(',')[0]);
      rows.push([
        { ref: 'MOU team · ' + (mou.code || 'MOU'), name: mem.name || 'Not assigned yet', state: mouWith === 'mou' ? 'current' : 'next',
          lines: mem.name ? [mem.email || '', { t: phone({ name: mem.name }), mono: true }] : ['Manisha Pulate assigns it'] },
        // No contact person on file → the card names the party itself.
        { ref: cName ? 'Client contact' + (mou.party ? ' · ' + mou.party : '') : 'Client' + (mou.partyType ? ' · ' + mou.partyType : ''),
          name: cName || mou.party || 'Client', state: mouWith === 'client' ? 'current' : 'next',
          lines: [real(mou.email) || real(lp.contactEmail), { t: real(mou.phone) || real(lp.contactPhone), mono: true }] }
      ]);
    }
    if (dealing && dealing.name) {
      const sup = (State.getState().cast || {}).dealingStaffSupervisor;
      rows.push([
        { ref: 'Dealing staff · IRCC', name: dealing.name, lines: [dealing.email || '', { t: dealing.phone || phone({ name: dealing.name }), mono: true }] },
        sup && sup.name ? { ref: 'Supervisor · IRCC', name: sup.name, lines: [sup.email || '', { t: phone({ name: sup.name }), mono: true }] } : null
      ].filter(Boolean));
    }
    return `<h2 class="mou-block-title">People</h2>${UI.approvalChainHtml(rows)}`;
  }

  /** Partner Information — PI / Co-PI(s) / Dealing staff, as a table, not sidebar metadata.
      dealingStaffName/-Email may be omitted (MOU/IPR without a linked project). */
  function partnerInformationHtml(opts) {
    const rows = [];
    const piFaculty = facultyByCode(opts.piCode);
    rows.push(partnerRowHtml('PI', opts.piName, opts.piCode,
      piFaculty ? piFaculty.designation : null, opts.piDept,
      opts.piCode ? opts.piCode + '@iitb.ac.in' : null));

    (opts.coPis || []).forEach((cp) => {
      const cpFaculty = facultyByCode(cp.code);
      // Co-PI rows only when a Co-PI was picked (2026-11-10); an unanswered invite says so.
      // Each co-PI's own answer shows (2026-11-22, Drona 2.1): invite pending · accepted · declined.
      rows.push(partnerRowHtml(cp.status === 'invited' ? 'Co-PI (invite pending)' : cp.status === 'rejected' ? 'Co-PI (declined)' : cp.status === 'accepted' && cp.inCoPiStage ? 'Co-PI (accepted)' : 'Co-PI', cp.name, cp.code,
        cpFaculty ? cpFaculty.designation : null, cp.dept,
        cp.code ? cp.code + '@iitb.ac.in' : null));
    });

    (opts.extraPeople || []).forEach((x) => rows.push(partnerRowHtml(x.role, x.name, null, x.type, null, x.email || null, x.phone || undefined, x.sub)));

    if (opts.noDealingStaff) {
      // MOU page (2026-11-16, user): people = PI, client contact person, MOU team member — no dealing staff.
    } else if (opts.dealingStaffName) {
      rows.push(partnerRowHtml('Dealing staff', opts.dealingStaffName, null, 'IRCC staff', null, opts.dealingStaffEmail, opts.dealingStaffPhone));
      const sup = (MyIITB.State.getState().cast || {}).dealingStaffSupervisor;
      if (sup) rows.push(partnerRowHtml('', sup.name, null, 'Supervisor', null, sup.email));
    } else {
      rows.push(`<tr><td class="role-cell">Dealing staff</td><td class="sub-cell" colspan="4"><i>${MyIITB.UI.escapeHtml(opts.unavailableNote || 'Not available')}</i></td></tr>`);
    }

    return `<div class="table-card">
      ${opts.title ? MyIITB.UI.tableCardHeadHtml(opts.title) : ''}
      <table class="data-table meta-table">
        <thead><tr><th>Role</th><th>Identity</th><th>Type / Department</th><th>Phone</th><th>Email</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>`;
  }

  /** Staff profile card — candidate-portal style (photo + summary rows), not a table: this
      record's identity is a person, so it reads like the Candidate profile card, not Partner
      Information. Only for an actual hired member — a posting has no person to profile yet. */
  function staffProfileHtml(record) {
    const UI = MyIITB.UI;
    const initials = String(record.name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    return `<div class="cand-profile-row">
      <div class="cand-photo">${UI.escapeHtml(initials || '?')}</div>
      <div class="cand-fields">
        <div class="list-row">
          <div>
            <p class="list-title">${UI.escapeHtml(record.name || 'Staff')}</p>
            <p class="list-sub">${UI.escapeHtml([record.designation, record.department].filter(Boolean).join(' · '))}</p>
          </div>
          ${UI.statusBadge ? UI.statusBadge(record.status, record.statusLabel || record.status) : ''}
        </div>
        <div class="list-row">
          <div>
            <p class="list-title">Employee code</p>
            <p class="list-sub">${record.empCode ? `<span class="code-pill">${UI.escapeHtml(record.empCode)}</span>` : '—'}</p>
          </div>
        </div>
        <div class="list-row">
          <div>
            <p class="list-title">Contact</p>
            <p class="list-sub">${UI.escapeHtml(record.email || '—')}${record.tenureRange ? ' · Tenure: ' + UI.escapeHtml(record.tenureRange) : ''}</p>
            ${(() => { const c = MyIITB.State.contactFor && MyIITB.State.contactFor({ name: record.name }); return c ? UI.contactLinesHtml(c, 'list-sub') : ''; })()}
          </div>
        </div>
        <div class="sig-strip">
          <p class="list-sub" style="margin:0;">Signature on file</p>
          <div class="sig-box">Not captured</div>
        </div>
      </div>
    </div>`;
  }

  /** Log — commentLog[] as a table (When / Who / Comment). Position (top while active/in
      back-and-forth, bottom once the record is resolved) is decided by the caller via `atTop`. */
  function logTableHtml(commentLog) {
    const UI = MyIITB.UI;
    const log = Array.isArray(commentLog) ? commentLog : [];
    if (!log.length) return '';
    const rows = log.slice().reverse().map((c) => {
      const meta = [c.role, c.at].filter(Boolean).map((s) => UI.escapeHtml(s)).join(' · ');
      return `<tr>
      <td>
        <p class="name-cell" style="margin:0;">${UI.escapeHtml(c.by || 'Unknown')}</p>
        ${meta ? `<p class="sub-cell">${meta}</p>` : ''}
      </td>
      <td class="sub-cell">${UI.escapeHtml(c.text || '')}</td>
    </tr>`;
    }).join('');
    // "Log" is a question label above the table, not the table's first line (2026-11-23, user).
    return `<p class="clar-block-label">Log</p><div class="table-card">
        <table class="data-table meta-table">
          <thead><tr><th>Commentor</th><th>Comment</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  /** Project discussion thread (2026-11-24, user — the budget app's discussion, A5): one short paragraph per post —
   *  name (designation · date and time) text — oldest first, 2 lines then "… more". The first post is the
   *  submission; events and comments follow from commentLog. */
  function projectThreadHtml(project) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const p = project || {};
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const when = (c) => {
      const d = c.ts ? new Date(c.ts) : null;
      if (!d || isNaN(d)) return c.at || '';
      let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
      const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12;
      return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() + ', ' + h + ':' + m + ' ' + ap;
    };
    const first = (n) => String(n || '').trim().split(/\s+/)[0].toLowerCase();
    const isCoPi = (c) => (p.coPiInvites || []).some((i) => (c.code && (i.code === c.code || (State.loginCodeFor && State.loginCodeFor(i.code, i.name) === c.code))) ||
      (!c.code && first(i.name) && first(i.name) === first(c.by)));
    const desig = (c) => {
      if ((c.code && c.code === p.piCode) || (!c.code && first(c.by) === first(p.pi))) return 'PI';
      if (isCoPi(c)) return 'Co-PI';
      if (c.role === 'hod') return 'Head';
      if (c.role === 'dean') return c.castId === 'adean' ? 'Associate Dean R&D' : 'Dean R&D';
      return { pi: 'PI', copi: 'Co-PI', mou: 'MOU team', accounts: 'Accounts' }[c.role] || c.role || '';
    };
    const posts = [];
    const log0 = Array.isArray(p.commentLog) ? p.commentLog : [];
    // Older seed logs already say "Submitting …" / "Approved …" in words — don't add a second post for the same event.
    const saidSubmit = log0.some((c) => /submit/i.test(c.text || '') && (c.role === 'pi' || c.code === p.piCode));
    const saidHeadOk = log0.some((c) => c.role === 'hod' && /^approv/i.test(c.text || ''));
    if (!saidSubmit && p.status && p.status !== 'draft' && (p.firstSubmittedAt || p.submittedAt)) {
      posts.push({ by: p.pi || 'PI', code: p.piCode, role: 'pi', at: p.firstSubmittedAt || p.submittedAt, text: 'Submitted the project' });
    }
    const log = Array.isArray(p.commentLog) ? p.commentLog : [];
    // Older records (seed) carry no event posts: their co-PI answers and the Head's approval are read from the record.
    (p.coPiInvites || []).filter((i) => i.decidedAt && (i.status === 'accepted' || i.status === 'rejected') &&
      !log.some((c) => (c.kind === 'accept' || c.kind === 'decline') && first(c.by) === first(i.name))).forEach((i) => {
      posts.push({ by: i.name, code: i.code, role: 'copi', at: i.decidedAt, text: (i.status === 'accepted' ? 'Accepted the co-PI invite' : 'Declined the co-PI invite') + (i.decisionRemarks ? ': ' + i.decisionRemarks : '') });
    });
    if ((/^(awaiting-dean|dean-accepted|claim-funds|active)$/.test(p.status || '') || (p.clarify && p.clarify.from === 'dean')) && !saidHeadOk && !log.some((c) => c.role === 'hod' && c.kind === 'approve')) {
      const hod = State.findRole ? State.findRole('hod') : null;
      const sameDept = hod && hod.dept && String(p.dept || p.department || '').toLowerCase() === String(hod.dept).toLowerCase();
      posts.push({ by: sameDept ? hod.name : 'Head, ' + (p.dept || p.department || 'department'), role: 'hod', at: p.status === 'awaiting-dean' ? (p.withSince || '') : '', text: 'Approved' });
    }
    log.forEach((c) => posts.push(c));
    if (!posts.length) return '';
    return '<ol class="disc-posts">' + posts.map((c) => {
      // Budget app order: Name (designation · date, time) text. A date-first order (date in mono, then Name (Role),
      // then the text) was tried 24 Nov and reverted — it is a suggestion for approval (2026-11-24, user).
      const meta = [desig(c), when(c)].filter(Boolean).join(' · ');
      return '<li class="disc-post"><p class="disc-text"><span class="disc-who">' + UI.escapeHtml(c.by || 'Someone') + '</span> ' +
        (meta ? '<span class="disc-meta">(' + UI.escapeHtml(meta) + ')</span> ' : '') + UI.escapeHtml(c.text || '') + '</p>' +
        '<button type="button" class="disc-more" hidden>… more</button></li>';
    }).join('') + '</ol>';
  }

  /** "… more" only on posts that run past 2 lines; opening one shows it in full (no "less"). */
  function bindDiscussionMore(root) {
    const check = () => root.querySelectorAll('.disc-post').forEach((li) => {
      const t = li.querySelector('.disc-text');
      const more = li.querySelector('.disc-more');
      if (!t || !more) return;
      more.hidden = li.classList.contains('is-open') || !(t.scrollHeight > t.clientHeight + 1);
    });
    root.querySelectorAll('.disc-more').forEach((b) => b.addEventListener('click', () => {
      b.closest('.disc-post').classList.add('is-open'); b.hidden = true;
    }));
    requestAnimationFrame(check);
    if (!root._discResize) { root._discResize = true; window.addEventListener('resize', check); }
  }

  function budgetLineAmount(project, test) {
    const line = (project.budgetLines || []).find((l) => test.test(l.label || ''));
    return line ? parseInrAmount(line.amount) : 0;
  }

  function computeProjectShares(project) {
    const overhead = budgetLineAmount(project, /overhead/i);
    const fees = budgetLineAmount(project, /^fees( \(subtotal\))?$/i); // Fees split into CF / CPTS / LF (2026-11-19)
    const gst = budgetLineAmount(project, /gst/i);
    const equipment = budgetLineAmount(project, /^equipment$/i);
    const ops = budgetLineAmount(project, /non-equipment|operational|consumable/i);
    const isConsult = /consult/i.test(project.typeLabel || '');
    const isSeed = /seed|internal|grant/i.test(project.typeLabel || '');
    const typeA = isConsult && facilityNames(project).length > 0;
    const typeABase = typeA ? (equipment + ops) : 0;
    const typeASurcharge = Math.round(typeABase * 0.05);
    // Sponsored (2026-11-10): overheads split 50-50 — departmental funds (DDF) and institute funds.
    // Consultancy keeps the older DDF 20% / IDF 30% / central rest estimate.
    const isSponsored = !isConsult && !isSeed;
    const ddfFromOh = Math.round(overhead * (isSponsored ? 0.50 : 0.20));
    const idfFromOh = isSponsored ? overhead - ddfFromOh : Math.round(overhead * 0.30);
    const centralOh = isSponsored ? 0 : Math.max(0, overhead - ddfFromOh - idfFromOh);
    const instOnFees = isConsult ? Math.round(fees * 0.30) : 0;
    const ddfFromInstShare = isConsult ? Math.round(instOnFees * 0.20) : 0;
    const instFeesKept = instOnFees - ddfFromInstShare;
    return {
      isConsult,
      isSeed,
      isSponsored,
      typeA,
      gst,
      ddfFromOh,
      idfFromOh,
      centralOh,
      ddfFromInstShare,
      instFeesKept,
      typeASurcharge,
      departmental: ddfFromOh + ddfFromInstShare,
      institutional: idfFromOh + centralOh + instFeesKept + typeASurcharge
    };
  }

  /** Sponsored overhead share (2026-11-19, user): 70% IRCC; 15% to the PIs' RDFs and 15% to the departments' DDFs,
   *  both by the RDF shares set when the co-PIs were picked (State.sponsoredOhShares). New projects carry
   *  ohShares from the form; older ones are worked out from rdfShares, or from the PI and co-PIs at even shares. */
  function provisionalOhShares(project, totalOh) {
    if (Array.isArray(project.ohShares) && project.ohShares.length && project.ohShares.some((r) => r.kind)) return project.ohShares;
    let people = Array.isArray(project.rdfShares) && project.rdfShares.length ? project.rdfShares : null;
    if (!people) {
      const coPis = (project.coPiInvites || []).filter((i) => i.status !== 'rejected');
      const anyShare = coPis.some((c) => Number(c.share) > 0);
      const each = Math.floor(100 / (coPis.length + 1));
      const list = coPis.map((c) => ({ name: c.name, role: 'Co-PI', dept: c.dept, share: anyShare ? Number(c.share) || 0 : each }));
      const used = list.reduce((sum, c) => sum + c.share, 0);
      people = [{ name: project.pi || 'PI', role: 'PI', dept: project.dept, share: Math.max(0, 100 - used) }].concat(list);
    }
    return MyIITB.State.sponsoredOhShares(totalOh, people, project.piDept || '');
  }

  function provisionalSharesCallout(project, role, s, note) {
    const UI = MyIITB.UI;
    const shares = provisionalOhShares(project, (s.ddfFromOh || 0) + (s.idfFromOh || 0));
    const mine = role === 'dean' ? shares.filter((r) => r.label === 'IRCC') : shares.filter((r) => r.label !== 'IRCC' && r.kind !== 'person');
    const total = mine.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    return `<div class="fund-callout">
      <h3>${role === 'dean' ? 'Estimated institutional share' : 'Estimated departmental share'} <span class="ph-tag">Provisional</span></h3>
      <div class="fund-row fund-total"><span class="fr-label">${role === 'dean' ? 'IRCC total' : 'Departments total'}</span><span class="fr-value">${formatInr(total)}</span></div>
      ${shares.map((r) => `<div class="fund-row"><span class="fr-label">${UI.escapeHtml(r.label)} · ${UI.escapeHtml(r.pct)} of overheads</span><span class="fr-value">${formatInr(r.amount)}</span></div>`).join('')}
      <p class="fr-meta">Overheads split 70% IRCC; the other 30% half to the PIs' RDFs and half to the departments' DDFs, by the RDF shares on the project.</p>
      ${s.gst ? `<p class="fr-meta">GST ${formatInr(s.gst)} is deducted as tax and is not counted in this share.</p>` : ''}
      ${note}
    </div>`;
  }

  function fundSharesHtml(project, role) {
    const UI = MyIITB.UI;
    const dept = project.dept || 'the department';
    const s = computeProjectShares(project);
    const note = '<p class="fr-meta" style="margin-top:var(--space-2);">Prototype estimate from IRCC-style rules — not a live accounts calculation. GST is tax, not a share. RDF 15% on leftover balances applies only at closure.</p>';

    if (s.isSeed) {
      return `<div class="fund-callout">
        <h3>${role === 'dean' ? 'Estimated institutional share' : 'Estimated departmental share'}</h3>
        <div class="fund-row fund-total"><span class="fr-label">Share on this proposal</span><span class="fr-value">${formatInr(0)}</span></div>
        <p class="fr-meta">Seed Grant / Internal — no overheads, no DDF / IDF, no consultancy fee split.</p>
        ${note}
      </div>`;
    }

    if (s.isSponsored) return provisionalSharesCallout(project, role, s, note);

    if (role === 'dean') {
      const typeARow = s.isConsult
        ? `<div class="fund-row"><span class="fr-label">Type ${s.typeA ? 'A' : 'B'} · equipment / ops surcharge (5%)</span><span class="fr-value">${formatInr(s.typeASurcharge)}</span></div>
           <p class="fr-meta">${s.typeA
             ? 'Type A (uses institute labs / equipment). 5% of equipment + operational lines.'
             : 'Type B (advisory / cognitive) — no 5% lab surcharge on this estimate.'}</p>`
        : '';
      const feesRow = s.isConsult
        ? `<div class="fund-row"><span class="fr-label">Institute share on CF / LF (30%, after DDF slice)</span><span class="fr-value">${formatInr(s.instFeesKept)}</span></div>
           <p class="fr-meta">30% of Fees, less ~20% of that share credited onward to DDF.</p>`
        : '';
      return `<div class="fund-callout">
        <h3>Estimated institutional share</h3>
        <div class="fund-row fund-total"><span class="fr-label">Institute total</span><span class="fr-value">${formatInr(s.institutional)}</span></div>
        ${s.isSponsored
          ? `<div class="fund-row"><span class="fr-label">Institute funds (50% of overheads)</span><span class="fr-value">${formatInr(s.idfFromOh)}</span></div>
        <p class="fr-meta">Sponsored overheads are 20% of the heads, split 50-50 between institute and departmental funds.</p>`
          : `<div class="fund-row"><span class="fr-label">IDF (30% of overheads)</span><span class="fr-value">${formatInr(s.idfFromOh)}</span></div>
        <p class="fr-meta">Credited as Institute Development Fund from IRCC overheads.</p>
        <div class="fund-row"><span class="fr-label">Central IRCC retain (rest of overheads)</span><span class="fr-value">${formatInr(s.centralOh)}</span></div>
        <p class="fr-meta">Overheads after DDF and IDF — central infrastructure and administration.</p>`}
        ${feesRow}
        ${typeARow}
        ${s.gst ? `<p class="fr-meta">GST ${formatInr(s.gst)} is deducted as tax and is not counted in this share.</p>` : ''}
        ${note}
      </div>`;
    }

    const feesDdf = s.isConsult
      ? `<div class="fund-row"><span class="fr-label">DDF from institute fee share</span><span class="fr-value">${formatInr(s.ddfFromInstShare)}</span></div>
         <p class="fr-meta">~20% of the 30% institute share on CF / LF, credited to ${UI.escapeHtml(dept)}.</p>`
      : '';
    const ohRow = s.isConsult
      ? `<div class="fund-row"><span class="fr-label">DDF from overheads (20%)</span><span class="fr-value">${formatInr(s.ddfFromOh)}</span></div>
         <p class="fr-meta">20% of overheads credited to the department for local running costs and lab load.</p>`
      : `<div class="fund-row"><span class="fr-label">Departmental funds (50% of overheads)</span><span class="fr-value">${formatInr(s.ddfFromOh)}</span></div>
         <p class="fr-meta">Sponsored overheads are 20% of the heads, split 50-50 between departmental and institute funds.</p>`;
    return `<div class="fund-callout">
      <h3>Estimated departmental share</h3>
      <div class="fund-row fund-total"><span class="fr-label">Department total (${UI.escapeHtml(dept)})</span><span class="fr-value">${formatInr(s.departmental)}</span></div>
      ${ohRow}
      ${feesDdf}
      ${note}
    </div>`;
  }

  function facilityNames(project) {
    const names = (project.facilities || []).filter(Boolean).slice();
    const res = project.instituteResources || {};
    FACILITY_REVIEW.forEach((opt) => {
      const v = res[opt.store];
      if (v && v !== 'nil' && v !== '—' && names.indexOf(v) === -1) {
        names.push(v === 'needed' ? opt.label : v);
      }
    });
    return names;
  }

  function facilityReviewHtml(project, role) {
    const UI = MyIITB.UI;
    const names = facilityNames(project);
    const hint = role === 'dean'
      ? 'Dean reviews institute-level use of space, computing, equipment, and technical staff.'
      : 'Head reviews departmental use of space, computing, equipment, and technical staff.';
    const requestedOpts = FACILITY_REVIEW
      .map((opt) => ({ opt, hit: names.find((n) => opt.match.test(n) || String(n).toLowerCase() === opt.label.toLowerCase()) }))
      .filter((x) => x.hit);
    const rows = requestedOpts.length
      ? requestedOpts.map(({ opt, hit }) => `<div class="facility-review-row">
            <div>
              <p class="facility-review-label">${UI.escapeHtml(opt.label)}</p>
              <p class="facility-review-meta">${UI.escapeHtml(hit)}</p>
            </div>
            <span class="chip">Requested</span>
          </div>`).join('')
      : `<p class="d-value is-empty" style="margin:0;">No ${role === 'dean' ? 'institute' : 'departmental'} facilities requested — nothing to review here.</p>`;
    return `<div class="facility-review">
      <p class="facility-review-hint">${UI.escapeHtml(hint)}</p>
      ${rows}
    </div>`;
  }

  /* One record header (A7, AJ review, 2026-11-24, user): the status chip + days moved from the line under the page
     header into the block at the top of the details; that line now only names the action. */
  function recordStatusHtml(kind, rec, label) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const wait = State.waitingInfo && State.waitingInfo(kind, rec);
    if (wait) return kind === 'mous' ? UI.statusDaysHtml(wait) : UI.waitingBadge(wait);
    return UI.statusBadge(rec.status, label || rec.statusLabel || rec.status || '');
  }
  function mountRecordHead(root, html) {
    const sec = root.querySelector('#sec-details');
    if (!sec) return;
    const old = sec.querySelector(':scope > .record-head');
    if (old) old.remove();
    sec.insertAdjacentHTML('afterbegin', html);
  }
  function hideStatusLine(el) { if (el) { el.innerHTML = ''; el.hidden = true; } }

  function renderProjectDetail(root, project) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    if (!root || !project) return;
    const name = root.querySelector('[data-bind="title"]');
    const statusLine = root.querySelector('[data-bind="statusLine"]');
    // The line under the header names the action, never the record (2026-11-24, user): "Approve project proposal"
    // (Head and Dean say Approve, co-PIs Accept — 2026-11-24, user, AJ review)
    // for the Head / Dean deciding, "Accept project invite" for an invited co-PI, else "Project details".
    if (name) {
      const s0 = State.getSession() || {};
      const inv = (s0.role === 'copi' || s0.role === 'pi') && State.coPiInviteFor ? State.coPiInviteFor(project, s0.code) : null;
      const deciding = (s0.role === 'hod' && project.status === 'pending') || (s0.role === 'dean' && project.status === 'awaiting-dean');
      name.textContent = deciding ? 'Approve project proposal'
        : (inv && inv.status === 'invited') ? 'Accept project invite' : 'Project details';
    }
    const deanAwaitingFunds = (State.getSession() || {}).role === 'dean' && project.status === 'claim-funds';
    if (statusLine) {
      const wait = State.waitingInfo && State.waitingInfo('projects', project);
      const role0 = (State.getSession() || {}).role;
      void wait; void role0;
      hideStatusLine(statusLine); // A7: the chip lives in the record header now
    }

    // Project details > Hire new staff (2026-11-10) — PI, accepted Co-PI or the PI's hiring
    // delegate, on a running project. Opens drona/hiring/request/ with the project locked.
    (function hireButton() {
      const heading = root.querySelector('.main-heading');
      if (!heading) return;
      const old = heading.querySelector('.hire-from-project');
      if (old) old.remove();
      const ses = (State && State.getSession && State.getSession()) || {};
      const castRole = (State.findRole && State.findRole(ses.role)) || {};
      const del = castRole.delegateOf;
      const mine = (ses.role === 'pi' && project.piCode === ses.code) ||
        ((ses.role === 'copi' || ses.role === 'pi') && (project.coPiInvites || []).some((c) => c.code === ses.code && c.status === 'accepted')) ||
        (del && del.code === project.piCode);
      if (!mine || (project.status !== 'active' && project.status !== 'claim-funds')) return;
      // No hiring without a signed MOU that carries a project-staff clause (2026-11-10).
      const mouCode = (String(project.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0];
      const mou = mouCode ? State.findById('mous', mouCode) : null;
      if (!mou || !/active/i.test(mou.status || '') || !(mou.staffPositions || []).length) return;
      heading.insertAdjacentHTML('beforeend', '<a class="btn-primary hire-from-project" href="' + MyIITB.ROOT + 'drona/hiring/request/?project=' +
        encodeURIComponent(project.id || project.code) + '&from=project">Hire new staff</a>');
    })();

    const actionsSec = root.querySelector('#sec-actions');
    const actionsMount = root.querySelector('[data-bind="actions"]');
    const session = (State && State.getSession && State.getSession()) || {};
    // Accept before the MOU (Drona 5.2, 2026-11-22, user): the Dean / Associate Dean decide whatever the MOU's state;
    // once accepted, the project waits for the MOU and they can still ask (askOnly).
    const askOnly = session.role === 'dean' && project.status === 'dean-accepted';
    const canDecide =
      (session.role === 'hod' && project.status === 'pending') ||
      (session.role === 'dean' && project.status === 'awaiting-dean') || askOnly;
    const mouUnsigned = session.role === 'dean' && project.status === 'awaiting-dean' && State.projectWaitsOnMou(project);
    const deanWaitsOnMou = false;
    const canReRouteHod = session.role === 'hod' && project.status === 'returned-to-hod';
    const canForwardHead = session.role === 'pi' && project.status === 'clarification' && project.pendingWith === 'pi' &&
      !(project.clarify && project.clarify.asked); // older one-rung records only; asks with "asked" use clarEntry below
    const canClaim = session.role === 'pi' && project.status === 'claim-funds';
    const myInvite = (session.role === 'copi' || session.role === 'pi')
      ? State.coPiInviteFor(project, session.code)
      : null;
    const canCoPiDecide = !!(myInvite && myInvite.status === 'invited');
    const openCoPiQs = project.piCode && project.piCode === session.code && State.openCoPiQuestions ? State.openCoPiQuestions(project) : [];
    // A co-PI declined (2026-11-22, user — Drona 2.1): back with the PI, who goes on without them.
    const declinedCoPis = project.status === 'copi-declined' && project.piCode === session.code
      ? (project.coPiInvites || []).filter((i) => i.status === 'rejected' && !i.dropped) : [];
    // Drona 4.2 (2026-11-22, user — no discussion app): the open question and the answer show as notices
    // at the top of the Decision box.
    const clar = project.clarify || null;
    const q = (t) => '“' + UI.escapeHtml(t) + '”';
    const roleWord = { pi: 'PI', copi: 'Co-PI', hod: 'Head' };
    const askedBy = clar && clar.from === 'dean' ? (clar.fromWord || 'Dean') + ' R&D' : 'Head';
    const answered = clar && Array.isArray(clar.asked) ? clar.asked.filter((a) => a.answer) : [];
    // The question and answers show in the Log above — no yellow quote in the Decision box (2026-11-23, user).
    const clarAnswerNotice = false && answered.length
      ? '<div class="info-notice clar-notice"><p class="clar-q"><strong>' + askedBy + ' asked:</strong> ' + q(clar.question || '') + '</p>' +
        answered.map((a) => '<p class="clar-a"><strong>' + UI.escapeHtml(a.name) + ' · ' + (roleWord[a.kind] || '') + ' answered:</strong> ' + q(a.answer) + '</p>').join('') + '</div>'
      : clar && clar.answer
      ? '<div class="info-notice clar-notice"><p class="clar-q"><strong>' + (clar.from === 'dean' ? (clar.fromWord || 'Dean') : 'Head') + ' asked:</strong> ' + q(clar.question || '') + '</p>' +
        '<p class="clar-a"><strong>' + (clar.answeredBy === 'hod' ? 'Head' : 'PI') + ' answered:</strong> ' + q(clar.answer) + '</p></div>'
      : '';
    // Asked to clarify (ask whom, 2026-11-22): whoever is ticked answers here — the PI, a co-PI or the Head.
    const clarEntry = State.clarifyEntryFor ? State.clarifyEntryFor(project, session) : null;
    // Discussion (2026-11-24, user): the question and answer live in one thread at the end of the project, like the
    // budget app's discussion — events (submitted, accepted, approved, asked, replied, withdrawn) and comments in one
    // list. Under it one text box; what the person clicks decides what the text becomes: a comment (anyone on the
    // project, any time), the remark on Approve / Reject, the question on Request clarification (nobody ticked =
    // open to everyone, the first answer sends it back), the answer on Reply, the reason on Withdraw.
    if (actionsSec && actionsMount) {
      const navActions = root.querySelector('[data-nav-actions]');
      const pid = project.id || project.code;
      // After a Dean decision, back to the Dean's queue (AJ B10): "For your review", the decided project gone from it.
      // The Head's list has no filter chips (one sorted table), so the Head just goes back to it.
      const toList = () => { location.href = MyIITB.ROOT + 'drona/?view=projects' + (session.role === 'dean' ? '&filter=waiting' : ''); };
      const notices = [];
      const topNotices = []; // above the thread
      let preButtons = ''; // html just above the buttons (B9: the Dean's MOU warning + tick)
      const moves = []; // { id, label, style: 'primary' | 'secondary' | 'reject', needsText, run(text, picked) | href }
      let askList = [];
      let placeholder = 'Comment';

      if (clarEntry) {
        placeholder = 'Your answer';
        const others = clar.asked.filter((a) => a !== clarEntry && !a.answer).map((a) => a.name);
        notices.push('<p class="disc-note">' + askedBy + ' asked ' + (clar.open ? 'everyone on the project' : 'you' + (others.length ? ' and ' + UI.escapeHtml(others.join(', ')) : '')) +
          ' for clarification. ' + (clar.open ? 'The first answer goes back to the ' + askedBy + '.' : others.length ? 'It goes back to the ' + askedBy + ' once everyone asked has answered.' : 'Your answer goes back to the ' + askedBy + '.') + '</p>');
        moves.push({ id: 'answer', label: 'Reply', style: 'primary', needsText: true, run: (t) => { State.answerClarification(pid, t); toList(); } });
      } else if (canDecide) {
        askList = State.clarifyCandidates ? State.clarifyCandidates(project, session.role) : [];
        const acc = project.deanAccepted || {};
        // B9 (AJ review, 2026-11-24, user): the MOU warning sits just above the buttons, with an unticked
        // "Approve without waiting for the MOU". Unticked: Approve in principle (→ waits for the MOU); ticked: Approve
        // (→ Claim funds at once). One of the two is live at a time.
        // Active wording (2026-11-24, user): the warning says what the Dean is doing and what follows; it changes with the tick.
        if (mouUnsigned) preButtons = '<p class="notice-line warn disc-mou-warn" data-nomou-off>You are approving this project in principle. It becomes active once the signed MOU is uploaded.</p>' +
          '<p class="notice-line warn disc-mou-warn" data-nomou-on hidden>You are approving this project without the MOU. The PI can claim funds right away.</p>' +
          '<label class="radio-option disc-nomou"><input type="checkbox" id="approveNoMou"> <span>Approve without waiting for the MOU</span></label>';
        // Ethics (2026-11-24, user): the Head and Dean get information, not a warning — where the clearance stands.
        // It never holds the approval.
        const ethicsInfo = ethicsClearanceInfo(project);
        if (ethicsInfo && !askOnly) preButtons = '<p class="notice-line disc-ethics-info">' + UI.escapeHtml(ethicsInfo.text) + '</p>' + preButtons;
        if (askOnly) notices.push('<div class="info-notice"><p>' + UI.escapeHtml((acc.name ? acc.name + ' · ' : '') + (acc.by || 'Dean R&D')) + ' approved this project' +
          (acc.at ? ' on ' + UI.escapeHtml(acc.at) : '') + '. It is active once the signed MOU is uploaded.</p></div>');
        // The auto-approval notice comes before the discussion (2026-11-24, user).
        else if (UI.autoApproveNotice) topNotices.push(UI.autoApproveNotice('This project', { resultLine: true }));
        placeholder = 'Remark or question';
        moves.push({ id: 'ask', label: 'Request clarification', style: 'secondary', needsText: true, run: (t, picked) => { State.requestClarification(pid, picked, t); toList(); } });
        if (!askOnly) {
          moves.push({ id: 'reject', label: 'Reject', style: 'secondary', needsText: true, decide: true, run: (t) => { State.decideProject(pid, 'reject', t); toList(); } });
          if (mouUnsigned) {
            moves.push({ id: 'approvePrinciple', label: 'Approve in principle', style: 'primary', decide: true, noTick: true, run: (t) => { State.decideProject(pid, 'approve', t); toList(); } });
            moves.push({ id: 'approve', label: 'Approve', style: 'primary', decide: true, needsTick: true, run: (t) => { State.decideProject(pid, 'approveNoMou', t); toList(); } });
          } else {
            moves.push({ id: 'approve', label: 'Approve', style: 'primary', decide: true, run: (t) => { State.decideProject(pid, 'approve', t); toList(); } });
          }
        }
      } else if (canReRouteHod) {
        placeholder = 'Your answer, or your question for the PI';
        moves.push({ id: 'sendBackToPi', label: 'Send back to PI', style: 'secondary', needsText: true, run: (t) => { State.decideProject(pid, 'sendBackToPi', t); toList(); } });
        moves.push({ id: 'forwardToDean', label: 'Forward to Dean', style: 'primary', needsText: true, run: (t) => { State.decideProject(pid, 'forwardToDean', t); toList(); } });
      } else if (canForwardHead) {
        placeholder = 'Your answer';
        moves.push({ id: 'forwardToHead', label: 'Reply', style: 'primary', needsText: true, run: (t) => { State.decideProject(pid, 'forwardToHead', t); toList(); } });
      } else if (declinedCoPis.length) {
        const names = declinedCoPis.map((i) => i.name).join(', ');
        const waitingOn = (project.coPiInvites || []).some((i) => i.status === 'invited');
        notices.push('<p class="disc-note">The project goes on without ' + UI.escapeHtml(names) + ', and their RDF share comes back to you. It then goes to the ' +
          (waitingOn ? 'co-PIs who haven’t answered yet' : 'Head') + '.</p>');
        moves.push({ id: 'continue', label: 'Continue', style: 'primary', run: () => { State.continueWithoutDeclined(pid); location.reload(); } });
      } else if (canCoPiDecide) {
        const qq = myInvite.question;
        placeholder = qq && !qq.answer ? 'Remark' : 'Remark, or question for ' + (project.pi || 'the PI');
        if (qq && !qq.answer) notices.push('<p class="disc-note">Waiting for ' + UI.escapeHtml(project.pi || 'the PI') + ' to reply to your question.</p>');
        if (!(qq && !qq.answer)) moves.push({ id: 'ask', label: 'Request clarification', style: 'secondary', needsText: true, run: (t) => { State.askCoPiQuestion(pid, t); location.reload(); } });
        moves.push({ id: 'decline', label: 'Reject', style: 'secondary', run: (t) => { State.decideCoPiInvite(pid, 'reject', t); location.href = (State.getSession() || {}).home || MyIITB.ROOT + 'home/copi/'; } });
        moves.push({ id: 'accept', label: 'Accept', style: 'primary', run: (t) => { State.decideCoPiInvite(pid, 'approve', t); location.href = (State.getSession() || {}).home || MyIITB.ROOT + 'home/copi/'; } });
      } else if (openCoPiQs.length) {
        placeholder = 'Your reply';
        notices.push('<p class="disc-note">' + UI.escapeHtml(openCoPiQs.map((i) => i.name || 'An invited co-PI').join(', ')) + ' asked you before accepting the invite. Your reply goes to ' + (openCoPiQs.length > 1 ? 'them' : 'them') + '.</p>');
        moves.push({ id: 'copiReply', label: 'Reply', style: 'primary', needsText: true, run: (t) => { openCoPiQs.forEach((i) => State.answerCoPiQuestion(pid, i.code, t)); location.reload(); } });
      } else if (canClaim) {
        notices.push('<p class="disc-note">The Dean has approved this project. Find the amount the agency sent and claim it; the project turns Active once it is credited.</p>');
        moves.push({ id: 'claim', label: 'Claim funds', style: 'primary', href: MyIITB.ROOT + 'drona/claim-funds/?project=' + encodeURIComponent(pid) });
      }
      // Withdraw (Drona 8.2): a button with the PI's other moves; the text in the box is the reason.
      if (State.canWithdrawProject && State.canWithdrawProject(project, session)) {
        moves.unshift({ id: 'withdraw', label: 'Withdraw', style: 'secondary', needsText: true, run: (t) => { State.withdrawProject(pid, t); toList(); } });
      }
      // Comment (2026-11-24, user): only for people on the project who don't have the move — whoever has it speaks
      // through their move (the text rides on Approve / Reject / Request clarification / Reply). Withdraw doesn't count
      // as a move: the PI waiting on others still comments. An invited co-PI's move is accept / reject / ask.
      const onProject = session.role === 'hod' || session.role === 'dean' || project.piCode === session.code ||
        (project.coPiInvites || []).some((i) => !i.dropped && i.status === 'accepted' && (i.code === session.code || (State.loginCodeFor && State.loginCodeFor(i.code, i.name) === session.code)));
      const hasMove = moves.some((m) => m.id !== 'withdraw');
      if (onProject && !hasMove && project.status !== 'draft') {
        if (moves.some((m) => m.id === 'withdraw')) placeholder = 'Comment, or why you are withdrawing';
        moves.unshift({ id: 'comment', label: 'Comment', style: 'secondary', needsText: true, run: (t) => { State.commentOnProject(pid, t); location.reload(); } });
      }

      const thread = projectThreadHtml(project);
      const hasBox = moves.length > 0;
      // No text box when no button on show takes text (the PI's lone Continue, Claim funds) — 2026-11-24, user.
      const wantsText = moves.some((m) => m.needsText || ['approve', 'approvePrinciple', 'reject', 'accept', 'decline'].indexOf(m.id) !== -1);
      actionsSec.hidden = !thread && !hasBox && !notices.length && !topNotices.length;
      if (navActions) { navActions.hidden = actionsSec.hidden; navActions.textContent = 'Discussion'; }
      const actionsH2 = actionsSec.querySelector('h2');
      if (actionsH2) { actionsH2.textContent = 'Discussion'; actionsH2.classList.add('sr-only'); }
      const btnCls = (m) => m.style === 'primary' ? 'btn-accept' : 'btn-clarify';
      const askOptions = askList.map((a, i) => '<label class="radio-option"><input type="checkbox" value="' + i + '"> <span>' +
        UI.escapeHtml(a.name) + ' · ' + a.role + '</span></label>').join('');
      actionsMount.innerHTML = topNotices.join('') + thread + notices.join('') + (hasBox ? `
        <div class="disc-composer">
          ${wantsText ? '<textarea id="decision-remarks" class="field-textarea disc-input" rows="3" aria-label="' + UI.escapeHtml(placeholder) + '" placeholder="' + UI.escapeHtml(placeholder) + '"></textarea>' : ''}
          ${/* No "Request clarification from" list (2026-11-24, user): a question goes to everyone on the project and the first answer sends it back. */ ''}
          ${preButtons}
          <div class="todo-actions decision-actions disc-actions">
            ${moves.map((m) => m.href
              ? '<a class="' + btnCls(m) + ' disc-btn" href="' + UI.escapeHtml(m.href) + '">' + UI.escapeHtml(m.label) + '</a>'
              : '<button type="button" class="' + btnCls(m) + ' disc-btn" data-act="' + m.id + '"' + (m.needsText ? ' disabled' : '') + '>' + UI.escapeHtml(m.label) + '</button>').join('')}
          </div>
        </div>` : '');
      bindDiscussionMore(actionsMount);
      const box = actionsMount.querySelector('#decision-remarks');
      if (hasBox) {
        const noMouBox = actionsMount.querySelector('#approveNoMou');
        const ticked = () => [...actionsMount.querySelectorAll('.clar-ask input:checked')].map((cb) => askList[Number(cb.value)]);
        const sync = () => {
          const has = !!(box && box.value.trim());
          const any = ticked().length > 0;
          moves.forEach((m) => {
            const b = actionsMount.querySelector('[data-act="' + m.id + '"]');
            if (!b) return;
            // Ticking someone makes it a question: Approve / Reject step aside.
            const tick = !!(noMouBox && noMouBox.checked);
            b.disabled = (m.needsText && !has) || (m.decide && any) || (any && m.id === 'comment') || (m.needsTick && !tick) || (m.noTick && tick);
          });
        };
        if (box) box.addEventListener('input', sync);
        if (noMouBox) noMouBox.addEventListener('change', () => {
          const on = actionsMount.querySelector('[data-nomou-on]'), off = actionsMount.querySelector('[data-nomou-off]');
          if (on) on.hidden = !noMouBox.checked;
          if (off) off.hidden = noMouBox.checked;
          sync();
        });
        sync();
        actionsMount.querySelectorAll('.clar-ask input').forEach((cb) => cb.addEventListener('change', sync));
        moves.forEach((m) => {
          const b = actionsMount.querySelector('button[data-act="' + m.id + '"]');
          if (b) b.addEventListener('click', () => {
            const t = box ? box.value.trim() : '';
            if (m.needsText && !t) { if (box) box.focus(); return; }
            m.run(t, ticked());
          });
        });
      }
    }

    // View / Approve — same questions as new-project Edit; answers as plain Q&A text (no radio widgets).
    const overview = root.querySelector('[data-bind="overview"]');
    if (overview) {
      const role = session.role || '';
      const approverView = role === 'hod' || role === 'dean';
      const isSeedLike = /seed|internal|grant/i.test(project.typeLabel || '');
      const isGovt = /government/i.test(project.clientType || '');

      const contactParts = String(project.contactPerson || '').split(',').map((s) => s.trim()).filter(Boolean);
      const contactName = contactParts[0] || '—';
      const contactDesig = contactParts.slice(1).join(', ') || '—';

      // "Is there already an MOU for this project?" = is an MOU linked to it (2026-11-24 fix — it used to show
      // mouRequired, so a PI who answered No read "Yes"). A project that needs no MOU reads "Not required".
      const linkedMouRec = ((State.getState() || {}).mous || []).find((m) =>
        (m.linkedProjects || []).indexOf(project.code) !== -1 || (m.projectCode && m.projectCode === project.code));
      const mouRequiredAns = linkedMouRec ? 'Yes — ' + (linkedMouRec.code || linkedMouRec.id)
        : project.mouRequired === false ? 'No — not required' : 'No';
      const mouRaw = String(project.mouStatus || '');
      const mouCode = (mouRaw.match(/MOU\/[\w./-]+/i) || [])[0] || '';
      const linkedMou = mouCode ? State.findById('mous', mouCode) : null;
      const mouStatusText = project.mouRequired
        ? (project.mouStatus || 'Required')
        : (project.mouStatus || 'Not required');
      const mouStatusHtml = linkedMou
        ? `<a class="mou-inline-link" href="${MyIITB.ROOT}drona/mous/?type=mou" data-open-linked-mou="${UI.escapeHtml(linkedMou.id || linkedMou.code)}">${UI.escapeHtml(mouStatusText)}</a>`
        : UI.escapeHtml(mouStatusText);

      // Initiate / Link MOU (2026-11-10): the PI's way to get the MOU a project needs, right under MOU status.
      // Shown when the project needs an MOU and none is active or in progress (none linked, or it was rejected).
      const mouSes = (State.getSession && State.getSession()) || {};
      const mouDel = ((State.findRole && State.findRole(mouSes.role)) || {}).delegateOf;
      const ownsProject = (mouSes.role === 'pi' && project.piCode === mouSes.code) || (mouDel && mouDel.code === project.piCode);
      const mouOpenOrDone = linkedMou && !/rejected/i.test(linkedMou.status || '');
      const showMouActions = !isSeedLike && ownsProject && project.mouRequired && !mouOpenOrDone &&
        !/^yes|active mou on file/i.test(mouRaw) && !/rejected|closed/i.test(project.status || '');
      const linkableMous = showMouActions ? State.linkableMous(project) : [];
      const pid = UI.escapeHtml(project.id || project.code);
      const mouActionsHtml = showMouActions ? `
        <div class="mou-actions" data-mou-actions>
          <a class="btn-primary" href="${MyIITB.ROOT}drona/mous/?project=${encodeURIComponent(project.id || project.code)}#edit-mou">Start a new MOU</a>
          ${linkableMous.length ? `<button type="button" class="btn-outline" data-mou-link-toggle>Link MOU</button>
          <div class="mou-link-row" data-mou-link-row hidden>
            <select class="field-select" data-mou-link-select>
              ${linkableMous.map((m) => `<option value="${UI.escapeHtml(m.id || m.code)}">${UI.escapeHtml((m.code || m.id) + ' — ' + (m.party || m.title || '') + ' · ' + (m.statusLabel || m.status || '') + (m.openToMoreProjects ? ' · open to more projects' : ''))}</option>`).join('')}
            </select>
            <button type="button" class="btn-primary" data-mou-link-save="${pid}">Link</button>
          </div>` : '<span class="hint">No MOU to link yet — start a new one.</span>'}
        </div>` : '';

      // Ethics (2026-11-20): the boxes the PI ticked, or the "none of the above" declaration. Older records keep their text.
      const ethicsAns = /^not required$/i.test(String(project.ethics || '').trim())
        ? 'I declare that the project does not involve any of the above'
        : (project.ethics || '—');
      // Clearance status line under the boxes the PI ticked (2026-11-24, user): what stands, the document once received,
      // the PI's declaration while it is still to come.
      const ethicsInfo = ethicsClearanceInfo(project);
      const ethicsType = !ethicsInfo ? '' : '<div class="detail-field span-2"><p class="d-label">Clearance status</p><p class="d-value">' +
        UI.escapeHtml(ethicsInfo.text) + '</p>' +
        (ethicsInfo.doc ? '<p class="d-value">' + UI.docLinkHtml(ethicsInfo.doc, 'ethics.clearance') + '</p>' : '') +
        (project.ethicsDeclared ? '<p class="d-value">I declare that I will obtain the ethics / biosafety clearance and upload it before the project starts.</p>' : '') +
        '</div>';

      const coiAns = project.coi || '—';
      const coiRemark = (/^yes$/i.test(String(project.coi || '')) || (project.coiReason && String(project.coiReason).trim()))
        ? fieldSpan('Conflict of interest — Remark', project.coiReason || '—')
        : '';

      const clientDetailsBlock = clientDetailsViewHtml(project, {
        isSeedLike,
        isGovt,
        contactName,
        contactDesig
      });

      const agreementBlock = isSeedLike
        ? `
          ${fieldSpan('Agreement Type', project.agreementType || 'Standard Terms & Conditions')}
          ${field('Is there already an MOU for this project?', 'No — not required for Seed / Internal')}`
        : `
          ${/standard/i.test(project.agreementType || '') /* B13: link the terms wherever they come up */
            ? fieldHtml('Agreement Type', UI.escapeHtml(project.agreementType) + ' · ' + UI.docLinkHtml("Read IITB's standard terms", 'iitb.std-terms'))
            : fieldSpan('Agreement Type', project.agreementType)}
          ${field('Is there already an MOU for this project?', mouRequiredAns)}
          ${fieldHtml('MOU status', mouStatusHtml)}
          ${mouActionsHtml}`;

      const roster = coPiRoster(project);
      const coPiTeamBlock = `
            ${fieldSpan('Co-PI invite(s)', roster.pending.length ? roster.pending.join('; ') : 'None')}
            ${roster.accepted.length ? fieldSpan('Co-PI (accepted)', roster.accepted.join('; ')) : ''}`;

      // Facilities / Ethics: hide the card entirely in plain View when unused, but keep it
      // visible (answer shown, e.g. "None") when there's an actual Decision to make — an
      // approver should never have a question silently disappear on them.
      const facilitiesUnused = facilityNames(project).length === 0;
      const facilitiesCardHtml = (facilitiesUnused && !canDecide) ? '' : `
        <div class="card-section">
          ${facilitiesViewHtml(project, approverView, role)}
        </div>`;

      const ethicsNotRequired = /^not required$/i.test(String(project.ethics || '').trim());
      const ethicsCardHtml = (ethicsNotRequired && !canDecide) ? '' : `
        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('Institute ethics / biosafety clearance', ethicsAns)}
            ${ethicsType}
          </div>
        </div>`;

      const listedCoPis = (Array.isArray(project.coPiInvites) ? project.coPiInvites : [])
        .filter((i) => i.status !== 'rejected' || (!i.dropped && project.status === 'copi-declined'))
        .map((i) => Object.assign({}, i, { inCoPiStage: /^(awaiting-copi|copi-declined)$/.test(project.status || '') }));
      // Dealing staff is assigned once the Dean sanctions it — before that it reads Not assigned yet (2026-11-10).
      const pastApproval = /claim-funds|active|closed|complete/i.test(project.status || '');
      const hasDealingStaff = pastApproval && project.dealingStaff && project.dealingStaff !== '—';
      // Members list (2026-11-23, user): the MOU page's contact cards replace the Partner information table.
      const partnerInfoHtml = projectPeopleBlocksHtml(project, listedCoPis, hasDealingStaff
        ? { name: project.dealingStaff, email: project.dealingStaffEmail, phone: project.dealingStaffPhone } : null);
      const logHtml = logTableHtml(project.commentLog);
      const isResolved = /active|rejected/i.test(project.status || '');

      // One merged card — Partner Information, Project Info, Client Details, Team, Agreement,
      // COI, Duration, Facilities, Ethics all live here as sub-sections (spacing separates them,
      // no divider line, no heading repeat on the plain Q&A groups since each row's own label
      // already says what it is). Financial stays its own separate card (#sec-financial).
      // Title and code open the details (2026-11-24, user): the line under the header names the action only.
      overview.innerHTML = `
        ${UI.recordHeadHtml({ ref: project.typeLabel || 'Project', code: project.code, title: project.title || 'Untitled project',
          person: project.pi ? 'PI · ' + project.pi + (project.dept ? ' · ' + project.dept : '') : '',
          status: recordStatusHtml('projects', project, (session.role === 'dean' && project.status === 'claim-funds') ? 'Active · awaiting funds' : '') +
            (project.status === 'dean-accepted' ? '<span class="status-warn">Approved and active once the signed MOU is uploaded</span>' : '') })}
        <div class="card-section">
          ${partnerInfoHtml}
        </div>

        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('Project scope', project.brief)}
            ${field('Submitted', project.submittedAt || '—')}
          </div>
        </div>

        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('In which department will this project run?', project.dept)}
            ${(() => {
              // No Yes/No question since 2026-11-22: with no co-PI, View shows the PI's IRCC declaration instead.
              const anyCoPi = (project.coPiInvites || []).some((i) => !i.dropped && i.status !== 'rejected') || (project.coPis || []).length;
              if (isSeedLike || anyCoPi) return '';
              return (project.noCoPiDeclaration
                ? fieldSpan('Declaration', 'I declare that if I have to be away from the Institute for more than two months, I will make appropriate arrangements to run the project on schedule and inform IRCC in writing.')
                : '');
            })()}
            ${coPiTeamBlock}
          </div>
        </div>

        <div class="card-section">
          ${clientDetailsBlock}
        </div>

        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${agreementBlock}
          </div>
        </div>

        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Will there be a conflict of interest?', coiAns)}
            ${coiRemark}
          </div>
        </div>

        <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Project duration', project.duration)}
            ${field('End date (tentative)', project.endDate)}
          </div>
        </div>

        ${facilitiesCardHtml}

        ${ethicsCardHtml}`;

      // The Log moved into the discussion at the end of the page (2026-11-24, user).
      const logSec = root.querySelector('#sec-log');
      if (logSec) { logSec.hidden = true; logSec.innerHTML = ''; }
      void logHtml; void isResolved;

      const linkToggle = overview.querySelector('[data-mou-link-toggle]');
      if (linkToggle) {
        linkToggle.addEventListener('click', () => {
          const row = overview.querySelector('[data-mou-link-row]');
          if (row) row.hidden = !row.hidden;
        });
      }
      const linkSave = overview.querySelector('[data-mou-link-save]');
      if (linkSave) {
        linkSave.addEventListener('click', () => {
          const sel = overview.querySelector('[data-mou-link-select]');
          const mou = sel && State.findById('mous', sel.value);
          if (!mou) return;
          State.linkMouToProject(project.id || project.code, mou.id || mou.code);
          location.reload();
        });
      }

      overview.querySelectorAll('[data-open-linked-mou]').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const id = link.getAttribute('data-open-linked-mou');
          const mou = State.findById('mous', id);
          if (mou) State.setViewRecord('mou', mou);
          location.href = MyIITB.ROOT + 'drona/mous/?type=mou';
        });
      });
    }

    // Legacy client bind (removed from HTML) — no-op if absent
    const client = root.querySelector('[data-bind="client"]');
    if (client) client.innerHTML = '';

    const financial = root.querySelector('[data-bind="financial"]');
    if (financial) {
      financial.innerHTML = projectFinancialViewHtml(project, session);
    }
  }

  /* ---------- MOU object (Phase 3, 2026-11-11) ---------- */
  function mouLinkedProjectHtml(mou) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const codes = State.mouProjectCodes(mou);
    const projects = codes.map((c) => State.findById('projects', c)).filter(Boolean);
    if (!projects.length) return '';
    return '<div class="card-section mou-project">' +
      projects.map((p) => {
        const total = ((p.budgetLines || []).find((l) => /^(final\s+)?total$/i.test(String(l.label || '').trim())) || {}).amount || p.total || '';
        return `<div class="mou-project-row">
          <div class="detail-grid view-qa project-qa">
            ${field('Project', (p.code ? p.code + ' · ' : '') + (p.title || ''))}
            ${fieldSpan('Project scope', p.brief || '—')}
            ${total ? fieldHtml('Final total', '<span class="amount">' + UI.escapeHtml(total) + '</span>') : ''}
          </div>
          <a class="btn-outline" href="${MyIITB.ROOT}drona/projects/?id=${encodeURIComponent(p.id || p.code)}" data-open-linked-project="${UI.escapeHtml(p.id || p.code)}">View project details</a>
        </div>`;
      }).join('') + '</div>';
  }

  /* Compact MOU View (2026-11-23, user): the New MOU form's data in a few short lines — label over value, four to a
     line, one line each with "…" — so Versions sits high on the page. Rarely read items sit under More details. */
  function mouLinkedProjects(mou) {
    const State = MyIITB.State;
    return State.mouProjectCodes(mou).map((c) => State.findById('projects', c)).filter(Boolean);
  }
  function mouCompactDetailsHtml(mou, session) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const esc = UI.escapeHtml;
    const item = (label, val, cls, html) => `<div class="${cls || ''}"><dt>${esc(label)}</dt><dd${html ? '' : ' title="' + esc(val || '') + '"'}>${html ? val : esc(val || '—')}</dd></div>`;
    const projects = mouLinkedProjects(mou);
    const projHtml = projects.length
      ? projects.map((p) => `<a class="project-name-link" href="${MyIITB.ROOT}drona/projects/?id=${encodeURIComponent(p.id || p.code)}" data-open-linked-project="${esc(p.id || p.code)}">${esc(p.code || p.id)}</a> · ${esc(p.title || '')}`).join('; ')
      : 'Not linked to a project';
    const coPis = State.mouStakeholders(mou).filter((p) => p.role === 'copi').map((p) => p.name);
    const term = State.mouTermFromProjects && State.mouTermFromProjects(mou);
    const total = (p) => ((p.budgetLines || []).find((l) => /^(final\s+)?total$/i.test(String(l.label || '').trim())) || {}).amount || p.finalTotal || p.total || '';
    const outlay = mou.financialOutlay || (projects[0] ? total(projects[0]) : '');
    const modeOnly = mou.agreementMode === 'review' ? 'Review an agreement' : mou.agreementMode === 'create' ? 'Create an agreement' : '';
    // Kind of MOU (2026-11-23): Standard / Master / Specific — a specific one names its master.
    const kind = mou.mouKind === 'master' ? 'Master' : mou.mouKind === 'specific'
      ? 'Specific' + (mou.masterMouCode ? ' — under ' + mou.masterMouCode : '') : (mou.mouKind === 'standalone' || mou.mouKind === 'standard') ? 'Standalone' : ''; // D2: old 'standard' reads as Standalone
    const mode = [modeOnly, kind].filter(Boolean).join(' · ') || '—';
    const purpose = mou.mouPurpose === 'Any Other' ? (mou.mouPurposeOther || 'Any Other') : (mou.mouPurpose || mou.category || '—');
    const category = mou.mouCategory === 'Any Other' ? (mou.mouCategoryOther || 'Any Other') : (mou.mouCategory || mou.mouType || '—');
    const yes = !!mou.openToMoreProjects;
    const moreHtml = session.role === 'mou'
      ? `<span class="radio-group mou-dl-radios"><label class="radio-option"><input type="radio" name="mouOpenMore" value="yes"${yes ? ' checked' : ''}> <span>Yes</span></label><label class="radio-option"><input type="radio" name="mouOpenMore" value="no"${yes ? '' : ' checked'}> <span>No</span></label></span>`
      : (yes ? 'Yes' : 'No');
    const signed = mou.signingDate && !/not yet/i.test(mou.signingDate) && State.mouStage(mou) !== 'dean' ? mou.signingDate : 'Not signed yet';
    const staff = (mou.staffPositions || []).map((c) => c.allowed + ' × ' + (c.title || c.grade) + ' (' + c.grade + ')').join(', ');
    const docs = (mou.supportingDocs || []).filter(Boolean);
    return `<div class="card-section mou-details">
      <h2 class="mou-block-title">Details</h2>
      <dl class="mou-dl">
        ${/* Code and title open Details (2026-11-24, user): the line under the header names the action only. */ ''}
        ${item('Type', mode)}
        ${item('Purpose', purpose)}
        ${item('Category', category, 'span2')}
        ${item('Scope of the agreement', mou.purpose || '—', 'full')}
        ${item('Project', projHtml, 'span2', true)}
        ${item('Co-PIs', coPis.length ? coPis.join(', ') : '—', 'span2')}
        ${item('Duration', (term && term.duration) || mou.duration || mou.validity || '—')}
        ${item('End date', (term && term.endLabel) || mou.endDate || '—', 'mono')}
        ${item('Total financial outlay', outlay || '—', 'mono')}
        ${item('More projects can link', moreHtml, '', true)}
      </dl>
      <button type="button" class="mou-more-btn" data-mou-more aria-expanded="false">More details</button>
      <dl class="mou-dl mou-more" data-mou-more-panel hidden>
        ${item('Submitted', mou.submittedAt || '—', 'mono')}
        ${item('Signing date', signed, 'mono')}
        ${item('Project staff clause', staff || '—', 'span2')}
        ${item('Supporting documents', docs.length ? docs.map((d, i) => UI.docLinkHtml(d, 'mou.' + (mou.id || mou.code) + '.doc' + (i + 1))).join(', ') : '—', 'full', true)}
      </dl>
    </div>`;
  }
  /* People as compact blocks, not a table (AJ review 20 Nov): no Email / Phone labels; landline as its last 4 digits.
     Since 2026-11-24 (E3) the blocks are the approval chain, like the project page (UI.approvalChainHtml). */
  function mouPeopleBlocksHtml(mou) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const esc = UI.escapeHtml;
    const r = (id) => (State.findRole && State.findRole(id)) || {};
    const clean = (v) => (v && v !== '—' ? v : '');
    const lp = mouLinkedProjects(mou)[0] || {};
    const phone = (person, given) => {
      if (given) return given;
      const c = State.contactFor ? State.contactFor(person) : {};
      return [String(c.landline || '').slice(-4), c.mobile].filter(Boolean).join(' · ');
    };
    // E3 (AJ review, 2026-11-24, user — "same" as the project page): the people cards are the approval chain. IITB side
    // in order — PI → co-PI(s) → MOU team → Dean R&D (signer) — then the party side on the row below. Whoever the MOU is
    // with has the yellow outline; a signature gets the green ✓. Nobody is highlighted once it is Active or closed.
    const st = String(mou.status || '');
    const open = !/active|rejected|abandon|withdrawn|closed|dormant/i.test(st);
    const pw = open ? String(mou.pendingWith || 'mou') : '';
    const signed = mou.signedBy || {};
    const isActive = /active/i.test(st);
    const cur = (k) => (pw === k ? 'current' : '');
    const others = (mou.otherParties || []).filter(Boolean);
    const projName = clean(lp.contactPerson) || clean(mou.contactName);
    const projMail = clean(lp.contactEmail) || clean(mou.email);
    const projPhone = clean(lp.contactPhone) || clean(mou.phone);
    const own = mou.mouContact && mou.mouContactSame === false && mou.mouContact.name ? mou.mouContact : null;
    const dept = lp.dept || ((/·\s*(.+)$/.exec(mou.guide || '') || [])[1]) || '';
    const iitb = [];
    iitb.push({ ref: 'PI' + (dept ? ' · ' + dept : ''), name: mou.pi, state: cur('pi'),
      lines: [mou.piEmail || (mou.piCode ? mou.piCode + '@iitb.ac.in' : ''), { t: phone({ name: mou.pi, code: mou.piCode }), mono: true }] });
    State.mouStakeholders(mou).filter((p) => p.role === 'copi').forEach((p) => iitb.push({ ref: 'Co-PI', name: p.name, state: cur('copi'),
      lines: [p.code ? p.code + '@iitb.ac.in' : '', { t: phone({ name: p.name, code: p.code }), mono: true }] }));
    const mem = mou.mouMember || {};
    iitb.push(mem.name
      ? { ref: 'MOU team', name: mem.name, state: cur('mou'), lines: [mem.email, { t: mem.ext ? mem.ext + ' · ' + phone({ name: mem.name }).split(' · ').pop() : phone({ name: mem.name }), mono: true }] }
      : { ref: 'MOU team', name: 'Not assigned yet', state: cur('mou'), lines: ['Manisha Pulate assigns it'] });
    const dean = r('dean');
    iitb.push({ ref: 'Signer · IRCC', name: dean.name || 'Dean R&D', state: cur('dean') || (signed.dean || isActive ? 'done' : ''),
      lines: ['Dean R&D', (dean.email || (dean.code ? dean.code + '@iitb.ac.in' : '')), { t: phone({ role: 'dean', name: dean.name }), mono: true }] });
    const party = [];
    const clientState = cur('client') || (signed.client || isActive ? 'done' : '');
    party.push({ ref: 'Party' + (mou.partyType ? ' · ' + mou.partyType : ''), name: mou.party, state: clientState,
      title: others.length ? others.join(', ') : '', lines: [others.length ? '+ ' + others.length + ' more ' + (others.length === 1 ? 'party' : 'parties') : ''] });
    party.push({ ref: own ? 'Project contact' : 'Client contact', name: projName || '—', lines: [projMail, { t: projPhone, mono: true }] });
    if (own) party.push({ ref: 'MOU contact', name: own.name, lines: [own.designation, own.email, { t: own.phone, mono: true }] });
    // Assign (2026-11-23, user): the MOU team (Manisha) gives an open MOU to herself or a staff member.
    const session = State.getSession() || {};
    let assign = '';
    if (session.role === 'mou' && State.mouIsOpen && State.mouIsOpen(mou)) {
      const staff = State.mouTeamStaff ? State.mouTeamStaff() : [];
      assign = `<div class="mou-assign"><label for="mouAssignSel">Assign to</label>
        <select class="field-select" id="mouAssignSel">${mem.name ? '' : '<option value="">Select</option>'}${staff.map((s, i) =>
          '<option value="' + i + '"' + (s.name === mem.name ? ' selected' : '') + '>' + esc(s.name) + (s.designation ? ' · ' + esc(s.designation) : '') + '</option>').join('')}</select>
        <button type="button" class="btn-primary" id="mouAssignBtn" data-id="${esc(mou.id || mou.code)}" disabled>Assign</button></div>`;
    }
    return `<div class="card-section mou-people-sec"><h2 class="mou-block-title">People</h2>${UI.approvalChainHtml([iitb, party])}${assign}</div>`;
  }

  function mouVersionsHtml(mou, session) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const esc = UI.escapeHtml;
    const versions = State.mouVersions(mou);
    const kindTag = (k) => k === 'final' ? ' <span class="version-tag">Version to sign</span>'
      : k === 'dean-signed' ? ' <span class="version-tag">Signed by Dean R&amp;D</span>'
      : k === 'client-signed' ? ' <span class="version-tag">Signed by the client</span>'
      : k === 'signed' ? ' <span class="version-tag is-signed">Final MOU</span>' : '';
    /* Versions in the discussion layout (A5 / E4, AJ review, 2026-11-24): two columns. File = the file link, "Version N"
       under it, then "Drafted by X · Sent to Y" (and the signing tag); Comment = the text, then who uploaded it (designation)
       and the date and time — the time is stamped at upload, not typed. */
    const desig = (role, byRole) => ({ pi: 'PI', copi: 'Co-PI', mou: 'MOU team', dean: 'Dean R&D', client: 'Client', hod: 'Head' })[role || byRole] || '';
    const rows = versions.slice().reverse().map((v) => {
      const up = v.uploadedBy || v.by || '';
      const upRole = desig(v.uploadedRole, v.uploadedBy ? '' : v.byRole);
      const meta = [v.by ? 'Drafted by ' + v.by : '', v.withName && v.kind !== 'signed' ? 'Sent to ' + v.withName : ''].filter(Boolean).join(' · ');
      return `<tr class="${v.kind && v.kind !== 'draft' ? 'is-key' : ''}">
        <td class="version-file-cell"><p class="cell-meta cell-ref">Version ${v.n}</p>
          <p class="cell-primary">${v.file ? UI.docLinkHtml(v.file, 'mou.' + (mou.id || mou.code) + '.' + v.n) : '—'}${kindTag(v.kind)}</p>
          ${meta ? '<p class="cell-meta" title="' + esc(meta) + '">' + esc(meta) + '</p>' : ''}</td>
        <td class="version-comment-cell">${(() => {
          // Same format as the discussion thread (2026-11-24, user): Name (role · date, time) comment — 2 lines + "more".
          const vMeta = [upRole && upRole !== up ? upRole : '', v.at || ''].filter(Boolean).join(' · ');
          return '<div class="disc-post"><p class="disc-text"><span class="disc-who">' + esc(up || 'Someone') + '</span> ' +
            (vMeta ? '<span class="disc-meta">(' + esc(vMeta) + ')</span> ' : '') + esc(v.comment || '') + '</p>' +
            '<button type="button" class="disc-more" hidden>… more</button></div>';
        })()}</td>
      </tr>`;
    }).join('');
    const canAdd = State.canAddMouVersion(mou, session.role);
    const stage = State.mouStage(mou);
    /* New version (2026-11-23, user; AJ review 20 Nov): the first row is a normal upload control, not a drop zone across
       the table. A file opens the rest under it — "Drafted by" and "The document is with" as one line of radios each
       (a dropdown once the list is long), "Signed by Dean R&D" when it is with the Dean, "Final MOU" (→ Active),
       and a comment (the time is stamped on save, A5 2026-11-24). Anyone in the MOU process can add a version; "Drafted by" defaults to your side. */
    const people = State.mouStakeholders(mou);
    const allPeople = people;
    const short = (p) => p.role === 'pi' ? 'PI' : p.role === 'mou' ? 'MOU team' : p.role === 'dean' ? 'Dean R&D' : p.name;
    const me = String(session.name || '').toLowerCase();
    const mine = (people.find((p) => p.role === 'copi' && session.role === 'copi' && String(p.name).toLowerCase() === me) ||
      people.find((p) => p.role === (session.role === 'copi' ? 'pi' : session.role)) || people[0] || {}).key;
    const lineHtml = (name, label, chosen) => {
      const id = 'version' + name;
      // Dean R&D never drafts a version (2026-11-23, user) — only "The document is with" offers the Dean.
      const people = name === 'Drafted' ? allPeople.filter((p) => p.role !== 'dean') : allPeople;
      if (people.length > 6) {
        return `<div class="version-line"><label class="version-line-label" for="${id}">${label}</label>
          <select class="field-select" id="${id}" name="${id}">${people.map((p) => `<option value="${esc(p.key)}"${p.key === chosen ? ' selected' : ''}${name === 'With' && p.key === mine ? ' disabled' : ''}>${esc(p.label === p.name || p.role === 'dean' ? p.name : p.label + ' · ' + p.name)}</option>`).join('')}</select></div>`;
      }
      return `<div class="version-line" role="radiogroup" aria-label="${label}"><span class="version-line-label">${label}</span>
        <div class="radio-group">${people.map((p) => {
          // Send to: you can't send it to yourself — your own option is greyed out (2026-11-24, user).
          const self = name === 'With' && p.key === mine;
          return `<label class="radio-option${self ? ' is-soon' : ''}" title="${esc(p.label + ' · ' + p.name)}"><input type="radio" name="${id}" value="${esc(p.key)}"${p.key === chosen && !self ? ' checked' : ''}${self ? ' disabled' : ''}> <span>${esc(short(p))}</span></label>`;
        }).join('')}</div></div>`;
    };
    // MOU team uploads go to the PI by default (2026-11-23, user): the PI reviews and sends it to the client — it goes
    // back and forth by email. Everyone else's upload comes back to the MOU team.
    const withDefault = mine === 'mou' ? ((people.find((p) => p.role === 'pi') || {}).key || 'pi') : 'mou';
    const addRows = canAdd ? `
        <tr class="version-upload-row" data-version-drop>
          <td><p class="cell-meta cell-ref">Version ${versions.length + 1}</p>
            <div class="file-upload-control version-upload" data-version-dropzone>
              <span class="file-name" data-version-file>${stage === 'signed' ? 'Upload the copy signed by all parties' : 'Upload the new version'}</span>
              <button class="file-upload-btn" type="button" data-version-pick><svg aria-hidden="true"><use href="#icon-upload"></use></svg>Upload</button>
            </div>
          </td>
          <td class="version-comment-input">${/* Inline edit (2026-11-24, user): the file and its comment sit on one line, like the rows
               below (File · Comment); the radios and the rest open under it. */ ''}<p class="cell-meta cell-ref">Comment</p><textarea class="field-textarea" id="versionComment" rows="1" aria-label="Comment" placeholder="What changed in this version"></textarea></td>
        </tr>
        <tr class="version-form-row" data-version-form hidden>
          <td colspan="2">
            <div class="version-add" data-version-people="${esc(JSON.stringify(people.map((p) => ({ key: p.key, role: p.role }))))}">
              ${lineHtml('Drafted', 'Drafted by', mine === 'dean' ? 'mou' : mine)}
              <div data-version-with-wrap>${lineHtml('With', 'Send to', withDefault)}</div>
              ${/* E7 (AJ review, 2026-11-24): only the MOU team (and the Dean) mark the final agreed version; it ends the
                   MOU team's clock. The PI never gets it. */ ''}
              ${(session.role === 'mou' || session.role === 'dean') && stage !== 'dean' && stage !== 'signed' ? '<label class="radio-option version-check" data-version-agreed><input type="checkbox" id="versionAgreed"> <span>Final agreed version — ready for signatures</span></label>' : ''}
              ${/* E8 (AJ review, 2026-11-24): signing is one radio group, shown once the final version is agreed — either
                   side can sign first; nothing appears out of nowhere. */ ''}
              <div class="version-line" role="radiogroup" aria-label="Signatures" data-version-signs${stage === 'dean' || stage === 'signed' ? '' : ' hidden'}><span class="version-line-label">Signatures</span>
                <div class="radio-group version-sign-group">
                  <label class="radio-option"><input type="radio" name="versionSign" value="" checked> <span>Not signed yet</span></label>
                  ${(mou.signedBy || {}).dean ? '' : '<label class="radio-option"><input type="radio" name="versionSign" value="dean"> <span>Signed by Dean R&amp;D on behalf of IIT Bombay</span></label>'}
                  ${(mou.signedBy || {}).client ? '' : '<label class="radio-option"><input type="radio" name="versionSign" value="client"> <span>Signed by the other parties</span></label>'}
                  <label class="radio-option"><input type="radio" name="versionSign" value="all"> <span>Signed by all parties</span></label>
                </div>
              </div>
              ${stage === 'signed' ? '<p class="list-sub version-note">' + ((mou.signedBy || {}).client && !(mou.signedBy || {}).dean ? 'The client signed' : 'Dean R&amp;D signed') + ' on ' + esc(mou.signingDate || '—') + '. When the other side signs, or this copy is signed by all parties, the MOU becomes Active.</p>' : ''}
              <div class="todo-actions">
                <button type="button" class="btn-outline" data-version-cancel>Cancel</button>
                <button type="button" class="btn-accept" data-version-save>Done</button>
              </div>
            </div>
          </td>
        </tr>` : '';
    return `<div class="card-section mou-versions">
      <div class="table-card">
        ${UI.tableCardHeadHtml('Versions', '', '')}
        ${versions.length || canAdd ? `<table class="data-table versions-table">
        <thead><tr><th>File</th><th>Comment</th></tr></thead>
        <tbody>${addRows}${rows}</tbody></table>` : '<p class="list-sub table-card-empty">No version uploaded yet.</p>'}
      </div>
    </div>`;
  }

  /* Ask the Dean to step in — wording is a first pass for review (user, 2026-11-11). */
  function mouDeanHelpHtml(mou, session) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const help = mou.deanHelp;
    const own = (session.role === 'pi' || session.role === 'copi') && mou.piCode === session.code;
    if (help && help.status === 'open') {
      if (session.role === 'dean') {
        return `<div class="card-section dean-help" data-dean-help>
          <h3>You were asked to step in</h3>
          <p class="dean-help-ask">${UI.escapeHtml(help.askedBy)} · ${UI.escapeHtml(help.askedAt)}: ${UI.escapeHtml(help.note)}</p>
          <div class="form-field">
            <label for="deanHelpNote">Your decision or note</label>
            <textarea class="field-textarea" id="deanHelpNote" rows="3" placeholder="e.g. Go with 15% overheads for this agreement"></textarea>
          </div>
          <div class="todo-actions">
            <button type="button" class="btn-clarify" data-dean-help-act="meeting">Ask for a meeting with the client</button>
            <button type="button" class="btn-accept" data-dean-help-act="settled">Settle it</button>
          </div>
        </div>`;
      }
      if (own || session.role === 'mou') {
        return `<div class="card-section"><div class="info-notice">${UI.escapeHtml(help.askedBy)} asked the Dean to step in on ${UI.escapeHtml(help.askedAt)}: ${UI.escapeHtml(help.note)}</div></div>`;
      }
      return '';
    }
    const answered = help && help.status !== 'open'
      ? `<div class="info-notice">${help.status === 'settled' ? 'The Dean settled it' : 'The Dean asked for a meeting with the client'} on ${UI.escapeHtml(help.answeredAt || '')}${help.answer ? ': ' + UI.escapeHtml(help.answer) : '.'}</div>`
      : '';
    if (own && State.mouIsOpen(mou)) {
      const w = State.waitingInfo('mous', mou);
      return `<div class="card-section dean-help" data-dean-ask>
        ${answered}
        <h3>Ask the Dean to step in</h3>
        <p class="list-sub" style="margin:0 0 var(--space-2);">${w ? 'This MOU has been in process for ' + w.days + ' days (now: ' + UI.escapeHtml(w.label) + '). ' : ''}The Dean gets this in their To Do and either settles the point or asks for a meeting with the client.</p>
        <div class="form-field">
          <label for="deanAskNote">What is holding this MOU up?</label>
          <textarea class="field-textarea" id="deanAskNote" rows="3" placeholder="e.g. The client wants 15% overheads; IITB terms say 20%"></textarea>
        </div>
        <div class="todo-actions"><button type="button" class="btn-accept" data-dean-ask-send disabled>Ask the Dean to step in</button></div>
      </div>`;
    }
    return answered ? '<div class="card-section">' + answered + '</div>' : '';
  }

  /* MOU team only: can more projects link to this MOU? (rule 1 radios, default No) */
  function mouOpenToMoreHtml(mou, session) {
    const UI = MyIITB.UI;
    if (session.role !== 'mou') {
      // Asked in the New MOU form since 2026-11-18, so View always shows the answer (Edit/View parity).
      return '<div class="card-section"><div class="detail-grid view-qa project-qa">' +
        field('Can more projects link to this MOU?', mou.openToMoreProjects ? 'Yes' : 'No') + '</div></div>';
    }
    const yes = !!mou.openToMoreProjects;
    return `<div class="card-section">
      <div class="form-field coi-question-row">
        <label>Can more projects link to this MOU?</label>
        <div class="radio-group">
          <label class="radio-option"><input type="radio" name="mouOpenMore" value="yes"${yes ? ' checked' : ''}> <span>Yes</span></label>
          <label class="radio-option"><input type="radio" name="mouOpenMore" value="no"${yes ? '' : ' checked'}> <span>No</span></label>
        </div>
      </div>
      <p class="list-sub" style="margin:0;">${yes ? 'PIs can link their projects to this MOU.' : 'No more projects can link to this MOU.'}</p>
    </div>`;
  }

  function bindMouSections(root, mou) {
    const State = MyIITB.State;
    const id = mou.id || mou.code;
    const drop = root.querySelector('[data-version-drop]');
    if (drop) {
      const form = root.querySelector('[data-version-form]');
      const zone = drop.querySelector('[data-version-dropzone]');
      const fileEl = drop.querySelector('[data-version-file]');
      const fileIdle = fileEl.textContent;
      const box = form.querySelector('[data-version-people]');
      const people = JSON.parse(box.dataset.versionPeople || '[]');
      const comment = root.querySelector('#versionComment');
      const agreedBox = form.querySelector('#versionAgreed');
      const withWrap = form.querySelector('[data-version-with-wrap]');
      // A line is radios (short list) or a select (long list) — read either the same way.
      const val = (name) => {
        const sel = form.querySelector('select[name="' + name + '"]');
        if (sel) return sel.value;
        const r = form.querySelector('input[name="' + name + '"]:checked');
        return r ? r.value : '';
      };
      const setVal = (name, v) => {
        const sel = form.querySelector('select[name="' + name + '"]');
        if (sel) { sel.value = v; return; }
        const r = form.querySelector('input[name="' + name + '"][value="' + v + '"]');
        if (r) r.checked = true;
      };
      const roleOf = (key) => (people.find((p) => p.key === key) || {}).role;
      const firstClient = (people.find((p) => p.role === 'client') || {}).key || 'mou';
      const initial = { drafted: val('versionDrafted'), with: val('versionWith') };
      // "The document is with" follows "Drafted by" until touched: the MOU team drafted it → the client; anyone else → the MOU team.
      let withTouched = false;
      const sync = () => {
        // MOU team drafted → the PI (2026-11-23, user); anyone else → the MOU team.
        const piKey = (people.find((p) => p.role === 'pi') || {}).key || firstClient;
        const selfEl = form.querySelector('[name="versionWith"]:disabled, select[name="versionWith"] option:disabled');
        const mine = selfEl ? selfEl.value : '';
        let target = roleOf(val('versionDrafted')) === 'mou' ? piKey : 'mou';
        if (target === mine) target = mine === piKey ? 'mou' : piKey; // never yourself
        if (!withTouched) setVal('versionWith', target);
        const agreed = !!(agreedBox && agreedBox.checked);
        // "Send to" stays visible whatever is ticked (AJ E6, 2026-11-24); the final agreed version points it at the Dean.
        withWrap.hidden = false;
        if (agreed && !withTouched) setVal('versionWith', (people.find((p) => p.role === 'dean') || {}).key || 'dean');
        if (agreedBox) agreedBox.checked = agreed;
      };
      form.addEventListener('change', (e) => {
        if (e.target && e.target.name === 'versionWith') withTouched = true;
        sync();
      });
      let file = '';
      const take = (name) => {
        const n = State.mouVersions(mou).length + 1;
        file = name || (String(mou.code || 'MOU').replace(/\W+/g, '_') + '_v' + n + (State.mouStage(mou) === 'signed' ? '_signed.pdf' : '.docx'));
        fileEl.textContent = file;
        fileEl.classList.add('has-file');
        form.hidden = false;
        sync();
        comment.focus();
      };
      // Prototype: the Upload button (or the box) takes a dummy file — no file picker.
      zone.addEventListener('click', () => take(''));
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('is-over');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        take(f ? f.name : '');
      });
      form.querySelector('[data-version-cancel]').addEventListener('click', () => {
        file = '';
        fileEl.textContent = fileIdle;
        fileEl.classList.remove('has-file');
        comment.value = '';
        const notSigned = form.querySelector('input[name="versionSign"][value=""]');
        if (notSigned) notSigned.checked = true;
        if (agreedBox) agreedBox.checked = false;
        withTouched = false;
        setVal('versionDrafted', initial.drafted);
        setVal('versionWith', initial.with);
        form.hidden = true;
      });
      form.querySelector('[data-version-save]').addEventListener('click', () => {
        // Stamped at the moment of saving (prototype date + clock time) — no date field (A5, 2026-11-24).
        const dt = new Date(State.attendanceTodayKey() + 'T' + new Date().toTimeString().slice(0, 5));
        const at = dt && !isNaN(dt) ? dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
          dt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }) : '';
        State.addMouVersion(id, { file, comment: comment.value.trim(), at,
          drafted: val('versionDrafted'), holder: val('versionWith'),
          deanSigned: val('versionSign') === 'dean', clientSigned: val('versionSign') === 'client',
          agreed: !!(agreedBox && agreedBox.checked), final: val('versionSign') === 'all' });
        location.reload();
      });
    }
    const moreBtn = root.querySelector('[data-mou-more]');
    const morePanel = root.querySelector('[data-mou-more-panel]');
    if (moreBtn && morePanel) moreBtn.addEventListener('click', () => {
      morePanel.hidden = !morePanel.hidden;
      moreBtn.textContent = morePanel.hidden ? 'More details' : 'Fewer details';
      moreBtn.setAttribute('aria-expanded', String(!morePanel.hidden));
    });
    const ask = root.querySelector('[data-dean-ask]');
    if (ask) {
      const note = ask.querySelector('#deanAskNote');
      const send = ask.querySelector('[data-dean-ask-send]');
      note.addEventListener('input', () => { send.disabled = !note.value.trim(); });
      send.addEventListener('click', () => { State.askDeanToStepIn(id, note.value); location.reload(); });
    }
    const help = root.querySelector('[data-dean-help]');
    if (help) {
      help.querySelectorAll('[data-dean-help-act]').forEach((btn) => btn.addEventListener('click', () => {
        const note = help.querySelector('#deanHelpNote');
        if (btn.dataset.deanHelpAct === 'settled' && !note.value.trim()) { note.focus(); return; }
        State.answerDeanHelp(id, btn.dataset.deanHelpAct, note.value);
        location.reload();
      }));
    }
    root.querySelectorAll('input[name="mouOpenMore"]').forEach((r) => r.addEventListener('change', () => {
      State.setMouOpenToMore(id, r.value === 'yes' && r.checked);
      location.reload();
    }));
  }

  function renderGenericDetail(root, record, kind) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    if (!root || !record) return;
    const titleEl = root.querySelector('[data-bind="title"]');
    const badge = root.querySelector('[data-bind="typeBadge"]');
    const status = root.querySelector('[data-bind="status"]');
    const pendingLine = root.querySelector('[data-bind="pendingLine"]');
    const body = root.querySelector('[data-bind="body"]');
    const actionsSec = root.querySelector('#sec-actions');
    const actionsMount = root.querySelector('[data-bind="actions"]');
    const navActions = root.querySelector('[data-nav-actions]');

    if (kind === 'mou') {
      const session = (State && State.getSession && State.getSession()) || {};
      const projectDisplay = record.project ||
        (record.projectCode
          ? '(' + record.projectCode + ') ' + (record.projectTitle || '')
          : '');
      const pendingLabel = State.pendingWithLabel
        ? State.pendingWithLabel(record.pendingWith)
        : (record.pendingWith || '—');
      const draftSec = root.querySelector('#sec-draft');
      const draftMount = root.querySelector('[data-bind="draft"]');
      const navDraft = root.querySelector('[data-nav-draft]');
      const detailsNav = root.querySelector('[data-nav-details]');

      if (titleEl) {
        titleEl.textContent = 'MOU details'; // action line, not the record name (2026-11-24, user)
      }
      const mouStatusLine = root.querySelector('[data-bind="statusLine"]');
      if (mouStatusLine) {
        const mouWait = State.waitingInfo && State.waitingInfo('mous', record);
        void mouWait;
        hideStatusLine(mouStatusLine);
      }

      mountRecordHead(root, UI.recordHeadHtml({ ref: 'MOU' + (record.mouType && !/^mous?$/i.test(record.mouType) ? ' · ' + record.mouType : ''), code: record.code,
        title: record.title || record.party || 'MOU', person: [record.pi ? 'PI · ' + record.pi : '', record.party ? 'Party · ' + record.party : ''].filter(Boolean).join(' · '),
        status: recordStatusHtml('mous', record) }));
      const mouIsResolved = /active|rejected|dormant/i.test(record.status || '');
      const mouLogHtml = logTableHtml(record.commentLog);
      const mouLogSec = root.querySelector('#sec-log');
      if (mouLogSec) {
        // No Log section on the MOU page (user, 2026-11-16): Versions and the discussion carry the history.
        mouLogSec.hidden = true;
        mouLogSec.innerHTML = '';
      }

      // View / Approve — same questions as new-mou Edit (General Info); answers as plain Q&A text.
      if (body) {
        const detailsH2 = root.querySelector('[data-bind="detailsHeading"]');
        if (detailsH2) detailsH2.textContent = 'General Info';
        const detailsNavLabel = root.querySelector('[data-nav-details]');
        if (detailsNavLabel) detailsNavLabel.textContent = 'General Info';

        const attachments = (record.attachments || []).filter(Boolean).join(', ');
        const hasProjectAns = record.hasExistingProject === 'yes' || record.hasExistingProject === true
          ? 'Yes'
          : record.hasExistingProject === 'no' || record.hasExistingProject === false
            ? 'No'
            : (record.projectCode ? 'Yes' : 'No');
        const projectHtml = (() => {
          if (hasProjectAns !== 'Yes') {
            return UI.escapeHtml('Not linked to a project');
          }
          const proj = record.projectCode
            ? State.findById('projects', record.projectCode)
            : null;
          const label = projectDisplay && projectDisplay !== '—'
            ? projectDisplay
            : (proj ? ('(' + (proj.code || '') + ') ' + (proj.title || '')) : '—');
          if (!proj) return UI.escapeHtml(label || '—');
          const pid = UI.escapeHtml(proj.id || proj.code);
          return `<a class="project-name-link" href="${MyIITB.ROOT}drona/projects/" data-open-linked-project="${pid}">${UI.escapeHtml(label)}</a>`;
        })();
        const remarksText = record.decisionRemarks || record.remarks;
        const remarksBlock = (remarksText && String(remarksText).trim())
          ? fieldSpan('Remarks', remarksText)
          : '';

        const otherPartiesList = Array.isArray(record.otherParties) ? record.otherParties.filter(Boolean) : [];

        const linkedProject = record.projectCode ? State.findById('projects', record.projectCode) : null;
        const guideDeptMatch = /·\s*(.+)$/.exec(record.guide || '');
        const mouAcceptedCoPis = linkedProject && Array.isArray(linkedProject.coPiInvites)
          ? linkedProject.coPiInvites.filter((i) => i.status === 'accepted')
          : [];
        const mouPartnerInfoHtml = partnerInformationHtml({
          piName: record.pi,
          piCode: record.piCode,
          piDept: (linkedProject && linkedProject.dept) || (guideDeptMatch && guideDeptMatch[1]) || '',
          coPis: [],
          noDealingStaff: true,
          title: 'People',
          // People on the MOU page (2026-11-16, user): PI, the client's contact person, the MOU team member.
          extraPeople: (() => {
            const r = (id) => (State.findRole && State.findRole(id)) || {};
            const clean = (v) => (v && v !== '—' ? v : '');
            // Client contact: the MOU's own, else the linked project's contact person.
            const lp = linkedProject || {};
            // MOU team member: the one handling this MOU, else the team's default member.
            const mem = record.mouMember || r('mou').defaultMember || {};
            return [
              { role: 'Client', name: clean(record.contactName) || clean(lp.contactPerson) || '—', type: clean(record.party) || 'Client',
                email: clean(record.email) || clean(lp.contactEmail), phone: clean(record.phone) || clean(lp.contactPhone) },
              { role: 'MOU team', name: mem.name || 'MOU team', type: mem.designation ? mem.designation + ' · IRCC' : 'MOU team · IRCC',
                email: mem.email || '', phone: mem.ext ? '022 2576 ' + mem.ext : '' },
              // The Dean's part on an MOU is signing it; other Deans can sign too, so the role is Signer (2026-11-17, user).
              { role: 'Signer', name: r('dean').name || 'Dean R&D', sub: 'Dean R&D', type: 'IRCC', email: r('dean').email || '', phone: r('dean').landline || '' }
            ];
          })()
        });
        const mouTopLogHtml = !mouIsResolved && mouLogHtml ? `<div class="card-section">${mouLogHtml}</div>` : '';

        // Compact View (2026-11-23, user): Details and People in a few short lines, then Versions; the long
        // one-question-per-line list and the People table are gone.
        body.innerHTML = mouCompactDetailsHtml(record, session) + mouPeopleBlocksHtml(record) +
          mouVersionsHtml(record, session) + mouDeanHelpHtml(record, session) +
          (remarksBlock ? '<div class="card-section"><div class="detail-grid view-qa project-qa">' + remarksBlock + '</div></div>' : '');
        bindDiscussionMore(body);
        const assignSel = body.querySelector('#mouAssignSel');
        const assignBtn = body.querySelector('#mouAssignBtn');
        if (assignSel && assignBtn) {
          const cur = (record.mouMember || {}).name || '';
          const staff = State.mouTeamStaff();
          assignSel.addEventListener('change', () => { const s = staff[Number(assignSel.value)]; assignBtn.disabled = !s || s.name === cur; });
          assignBtn.addEventListener('click', () => {
            const s = staff[Number(assignSel.value)];
            if (!s) return;
            State.assignMou(assignBtn.getAttribute('data-id'), s);
            location.reload();
          });
        }
      }

      // Word-like draft — hero of the page. Hidden for now (per product ask); still populated
      // so un-hiding it later is a one-line revert, not a rebuild.
      const paragraphs = Array.isArray(record.draftBody) ? record.draftBody : [];
      const hasDraft = paragraphs.length || (record.attachments || []).length;
      if (draftSec && draftMount) {
        if (navDraft) {
          navDraft.hidden = false;
          navDraft.classList.add('active');
        }
        if (detailsNav) detailsNav.classList.remove('active');
        const docName = (record.attachments && record.attachments[0]) || 'Draft_MOU.docx';
        const canReviewMarks = session.role === 'mou' || session.role === 'ipr' || session.role === 'dean' || session.role === 'pi';
        draftMount.innerHTML = hasDraft
          ? `<div class="word-draft">
              <p class="wd-meta">Microsoft Word · Track Changes on · ${UI.escapeHtml(docName)} · share with the client</p>
              ${paragraphs.map((p, idx) => {
                const mark = p.mark;
                const cls = mark === 'ins' ? 'tc-ins' : mark === 'del' ? 'tc-del' : '';
                const by = p.by ? `<span class="tc-by">${UI.escapeHtml(p.by)}${p.note ? ' · ' + UI.escapeHtml(p.note) : ''}</span>` : '';
                const review = (mark && canReviewMarks)
                  ? `<div class="tc-actions">
                      <button type="button" class="btn-accept" data-tc-accept="${idx}">Accept change</button>
                      <button type="button" class="btn-reject" data-tc-reject="${idx}">Reject change</button>
                    </div>`
                  : '';
                return `<div data-tc-row="${idx}"><p class="${cls}">${UI.escapeHtml(p.text || '')}${by}</p>${review}</div>`;
              }).join('') || '<p class="list-sub">Draft file attached — body text will appear when seeded or edited.</p>'}
            </div>`
          : `<div class="word-draft"><p class="list-sub" style="margin:0;">No draft yet — attach one from New MOU (Upload stub).</p></div>`;
        draftMount.querySelectorAll('[data-tc-accept]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-tc-accept'));
            const bodyArr = (record.draftBody || []).slice();
            if (!bodyArr[i]) return;
            if (bodyArr[i].mark === 'del') bodyArr.splice(i, 1);
            else bodyArr[i] = Object.assign({}, bodyArr[i], { mark: null, by: null, note: null });
            State.upsert('mous', Object.assign({}, record, { draftBody: bodyArr }));
            location.reload();
          });
        });
        draftMount.querySelectorAll('[data-tc-reject]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-tc-reject'));
            const bodyArr = (record.draftBody || []).slice();
            if (!bodyArr[i]) return;
            if (bodyArr[i].mark === 'ins') bodyArr.splice(i, 1);
            else bodyArr[i] = Object.assign({}, bodyArr[i], { mark: null, by: null, note: null });
            State.upsert('mous', Object.assign({}, record, { draftBody: bodyArr }));
            location.reload();
          });
        });
      }

      const actions = State.mouActionsFor ? State.mouActionsFor(record, session.role) : [];
      if (actionsSec && actionsMount) {
        if (actions.length) {
          actionsSec.hidden = false;
          if (navActions) {
            navActions.hidden = false;
            navActions.textContent = 'Decision';
          }
          const mid = UI.escapeHtml(record.id || record.code);
          const buttons = actions.map((a) => {
            const cls = a.tone === 'reject' ? 'btn-reject'
              : a.tone === 'clarify' ? 'btn-clarify'
              : 'btn-accept';
            return `<button type="button" class="${cls}" data-mou-act="${UI.escapeHtml(a.action)}" data-id="${mid}" data-remarks-required="${a.remarksRequired ? '1' : '0'}">${UI.escapeHtml(a.label)}</button>`;
          }).join('');
          const showAuto = false; // MOUs move by who has them and a paper signature — no auto-approval (2026-11-16)
          actionsMount.innerHTML = `
            ${showAuto && UI.autoApproveNotice ? UI.autoApproveNotice('This MOU') : ''}
            ${session.role === 'dean' && actions.some((a) => a.action === 'deanSign') ? '<p class="list-sub" style="margin:0 0 var(--space-3);">The version marked "Version to sign" is the one to sign. It is signed on paper; the MOU team uploads the copy signed by all parties.</p>' : ''}
            <div class="form-field">
              <label for="decision-remarks">Remarks</label>
              <textarea id="decision-remarks" class="field-textarea" rows="3" placeholder="${session.role === 'mou' ? 'Needed to mark it abandoned or reject it.' : 'Needed to return it or reply.'}"></textarea>
            </div>
            <div class="todo-actions" style="margin-top:var(--space-4);">
              ${buttons}
            </div>`;
          const remarksEl = actionsMount.querySelector('#decision-remarks');
          actionsMount.querySelectorAll('[data-mou-act]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const act = btn.getAttribute('data-mou-act');
              const remarks = remarksEl ? remarksEl.value : '';
              const needRemarks = btn.getAttribute('data-remarks-required') === '1';
              if (needRemarks && !String(remarks).trim()) {
                if (remarksEl) {
                  remarksEl.focus();
                  remarksEl.style.borderColor = 'var(--danger, #c0392b)';
                }
                return;
              }
              State.decideMou(btn.getAttribute('data-id'), act, remarks);
              if (act === 'deanSign') { location.reload(); return; } // stay on the MOU: it now reads Partially signed
              location.href = session.role === 'dean'
                ? ((State.getSession() || {}).home || MyIITB.ROOT + 'home/dean/')
                : MyIITB.ROOT + 'drona/?view=mous';
            });
          });
        } else {
          actionsSec.hidden = true;
          if (navActions) navActions.hidden = true;
          actionsMount.innerHTML = '';
        }
      }

      root.querySelectorAll('[data-open-linked-project]').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const id = link.getAttribute('data-open-linked-project');
          const proj = State.findById('projects', id);
          if (proj) State.setViewRecord('project', proj);
          location.href = MyIITB.ROOT + 'drona/projects/?id=' + encodeURIComponent(id);
        });
      });
      bindMouSections(root, record);
      return;
    }

    if (kind === 'ipr') {
      const session = (State && State.getSession && State.getSession()) || {};
      const pendingLabel = State.pendingWithLabel
        ? State.pendingWithLabel(record.pendingWith)
        : (record.pendingWith || '—');
      const draftSec = root.querySelector('#sec-draft');
      const draftMount = root.querySelector('[data-bind="draft"]');
      const navDraft = root.querySelector('[data-nav-draft]');
      const detailsNav = root.querySelector('[data-nav-details]');
      const draftHeading = draftSec && draftSec.querySelector('h2');

      if (titleEl) {
        titleEl.textContent = 'IPR details'; // action line, not the record name (2026-11-24, user)
      }
      const iprStatusLine = root.querySelector('[data-bind="statusLine"]');
      if (iprStatusLine) {
        // Phase 5 (rule 11): a waiting filing shows where it waits and for how many days.
        const iprWait = State.waitingInfo && State.waitingInfo('ipr', record);
        void iprWait;
        hideStatusLine(iprStatusLine);
      }

      mountRecordHead(root, UI.recordHeadHtml({ ref: 'IPR' + (record.type ? ' · ' + record.type : ''), code: record.filingCode || record.idfCode || record.id,
        title: record.title || 'Untitled disclosure', person: record.pi ? 'PI · ' + record.pi : (record.applicant ? 'Applicant · ' + record.applicant : ''),
        status: recordStatusHtml('ipr', record) }));
      const iprIsResolved = /granted|rejected/i.test(record.status || '');
      const iprLogHtml = logTableHtml(record.commentLog);
      const iprLogSec = root.querySelector('#sec-log');
      if (iprLogSec) {
        iprLogSec.hidden = !(iprIsResolved && iprLogHtml);
        iprLogSec.innerHTML = (iprIsResolved && iprLogHtml) ? iprLogHtml : '';
      }

      const inventors = Array.isArray(record.inventors) ? record.inventors : [];
      // View / Approve — same sections/labels as new-ipr Edit; answers as plain Q&A text.
      if (body) {
        const detailsH2 = root.querySelector('[data-bind="detailsHeading"]');
        if (detailsH2) detailsH2.textContent = 'Filing Info';
        if (detailsNav) detailsNav.textContent = 'Filing Info';

        // Inventors — for filing: every inventor with a mailing address, since patent/copyright
        // filings legally require it (matches the real IRCC form's per-inventor Phone + Address
        // fields — Reference Material/IPR Files/Intellectual Property.html).
        const inventorsTableHtml = inventors.length ? `<div class="table-card">
          ${UI.tableCardHeadHtml('Inventors — for filing')}
          <table class="data-table meta-table">
            <thead><tr><th>Role</th><th>Identity &amp; address</th><th>Type / Department</th><th>Phone</th><th>Email</th></tr></thead>
            <tbody>${inventors.map((inv, i) => `<tr>
              <td class="role-cell">${UI.escapeHtml(inventors.length > 1 ? 'Inventor ' + (i + 1) : 'Inventor')}</td>
              <td>
                <p class="name-cell" style="margin:0;">${UI.escapeHtml(inv.name || '—')}</p>
                ${inv.code ? `<p class="sub-cell"><span class="code-pill">${UI.escapeHtml(inv.code)}</span></p>` : ''}
                ${inv.address ? `<p class="sub-cell" style="margin-top:var(--space-1);">${UI.escapeHtml(inv.address)}</p>` : ''}
              </td>
              <td>
                <p class="name-cell" style="margin:0;">${UI.escapeHtml(inv.desig || '—')}</p>
                ${inv.dept ? `<p class="sub-cell">${UI.escapeHtml(inv.dept)}</p>` : ''}
              </td>
              <td class="sub-cell">${UI.escapeHtml(inv.phone || PARTNER_PHONE_PLACEHOLDER)}</td>
              <td class="sub-cell">${UI.escapeHtml(inv.email || '—')}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>` : `<div class="table-card">${UI.tableCardHeadHtml('Inventors — for filing')}<p class="list-sub table-card-empty">No inventors on file.</p></div>`;

        const iprPartnerInfoHtml = partnerInformationHtml({
          title: 'Partner information',
          piName: record.pi,
          piCode: record.piCode,
          piDept: (/·\s*(.+)$/.exec(record.guide || '') || [])[1] || '',
          coPis: [],
          dealingStaffName: null,
          unavailableNote: 'No linked project — not available yet (IPR has no project-link field)'
        });
        const iprTopLogHtml = !iprIsResolved && iprLogHtml ? `<div class="card-section">${iprLogHtml}</div>` : '';

        const attachments = (record.attachments || []).filter(Boolean).join(', ');
        const certifiedAns = record.certified === true || record.certified === 'yes'
          ? 'Yes — certified at submission'
          : (record.certified === false || record.certified === 'no'
            ? 'No'
            : '—');
        const remarksText = record.decisionRemarks || record.remarks;
        const remarksBlock = (remarksText && String(remarksText).trim())
          ? fieldSpan('Remarks', remarksText)
          : '';

        const type = record.type || 'Patent';
        const cw = record.copyrightWork || {};

        const patentSection = type === 'Patent' ? `
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Invention Category', record.category)}
            ${field('Technology Readiness Level', record.trl)}
          </div>
          </div>` : '';

        const markSection = (type === 'Trademark' || type === 'Design') ? `
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('Mark Image', record.markImage || '—')}
          </div>
          </div>` : '';

        const trademarkSection = type === 'Trademark' ? `
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Date of First Use', record.firstUseDate)}
            ${field('Evidence of Use', record.evidenceOfUse)}
          </div>
          </div>` : '';

        const copyrightSection = type === 'Copyright' ? `
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Title of Original Work', cw.origTitle)}
            ${field('Language of Original Work', cw.origLanguage)}
            ${fieldSpan('Particulars of Original Work', cw.origParticulars)}
            ${field('Name of First Publisher', cw.firstPubName)}
            ${field('Country of First Publication', cw.firstPubCountry)}
            ${field('Address of First Publisher', cw.firstPubAddress)}
            ${field('Date of First Publication', cw.firstPubDate)}
            ${field('Registered elsewhere?', cw.registeredElsewhere === 'yes' ? 'Yes' : 'No')}
          </div>
          </div>` : '';

        body.innerHTML = `
          <div class="card-section">
            ${iprPartnerInfoHtml}
          </div>
          ${iprTopLogHtml}
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('IP Type', record.type)}
            ${fieldSpan('Description', record.description)}
          </div>
          </div>
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${field('Source of Funding', record.funding)}
          </div>
          </div>
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('Related IP filed earlier', record.prior)}
            ${fieldSpan('Has this been published or is publication planned?', record.publication)}
            ${field('Industries / companies interested in licensing', record.licensing)}
            ${field('Potential licensee(s)', record.licensee)}
            ${fieldSpan('Supporting Document', attachments || '—')}
          </div>
          </div>
          ${patentSection}
          ${markSection}
          ${trademarkSection}
          ${copyrightSection}
          ${inventorsTableHtml ? '<div class="card-section">' + inventorsTableHtml + '</div>' : ''}
          <div class="card-section">
          <div class="detail-grid view-qa project-qa">
            ${fieldSpan('Certification', certifiedAns)}
            ${field('IDF Code', record.idfCode)}
            ${record.filingCode ? field('Filing / Application No.', record.filingCode) : ''}
            ${field('Submitted', record.submittedAt)}
            ${remarksBlock}
          </div>
          </div>`;
      }

      // Hidden for now (per product ask); still populated so un-hiding it later is a
      // one-line revert, not a rebuild.
      const paragraphs = Array.isArray(record.draftBody) ? record.draftBody : [];
      const hasDraft = paragraphs.length || (record.attachments || []).length || record.description;
      if (draftSec && draftMount) {
        if (draftHeading) draftHeading.textContent = 'Disclosure — Track changes';
        if (navDraft) {
          navDraft.hidden = false;
          navDraft.textContent = 'Disclosure';
          navDraft.classList.add('active');
        }
        if (detailsNav) detailsNav.classList.remove('active');
        const docName = (record.attachments && record.attachments[0]) || 'Disclosure.docx';
        const canReviewMarks = session.role === 'ipr' || session.role === 'dean' || session.role === 'pi';
        draftMount.innerHTML = hasDraft
          ? `<div class="word-draft">
              <p class="wd-meta">Disclosure pack · Track Changes on · ${UI.escapeHtml(docName)} · IPR Team ↔ Lawyers</p>
              ${paragraphs.length
                ? paragraphs.map((p, idx) => {
                    const mark = p.mark;
                    const cls = mark === 'ins' ? 'tc-ins' : mark === 'del' ? 'tc-del' : '';
                    const by = p.by ? `<span class="tc-by">${UI.escapeHtml(p.by)}${p.note ? ' · ' + UI.escapeHtml(p.note) : ''}</span>` : '';
                    const review = (mark && canReviewMarks)
                      ? `<div class="tc-actions">
                          <button type="button" class="btn-accept" data-tc-accept="${idx}">Accept change</button>
                          <button type="button" class="btn-reject" data-tc-reject="${idx}">Reject change</button>
                        </div>`
                      : '';
                    return `<div data-tc-row="${idx}"><p class="${cls}">${UI.escapeHtml(p.text || '')}${by}</p>${review}</div>`;
                  }).join('')
                : `<p>${UI.escapeHtml(record.description || 'No disclosure body yet.')}</p>`}
            </div>`
          : `<div class="word-draft"><p class="list-sub" style="margin:0;">No disclosure yet — attach one from New IPR.</p></div>`;
        draftMount.querySelectorAll('[data-tc-accept]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-tc-accept'));
            const bodyArr = (record.draftBody || []).slice();
            if (!bodyArr[i]) return;
            if (bodyArr[i].mark === 'del') bodyArr.splice(i, 1);
            else bodyArr[i] = Object.assign({}, bodyArr[i], { mark: null, by: null, note: null });
            State.upsert('ipr', Object.assign({}, record, { draftBody: bodyArr }));
            location.reload();
          });
        });
        draftMount.querySelectorAll('[data-tc-reject]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-tc-reject'));
            const bodyArr = (record.draftBody || []).slice();
            if (!bodyArr[i]) return;
            if (bodyArr[i].mark === 'ins') bodyArr.splice(i, 1);
            else bodyArr[i] = Object.assign({}, bodyArr[i], { mark: null, by: null, note: null });
            State.upsert('ipr', Object.assign({}, record, { draftBody: bodyArr }));
            location.reload();
          });
        });
      }

      const actions = State.iprActionsFor ? State.iprActionsFor(record, session.role) : [];
      if (actionsSec && actionsMount) {
        if (actions.length) {
          actionsSec.hidden = false;
          if (navActions) {
            navActions.hidden = false;
            navActions.textContent = 'Decision';
          }
          const iid = UI.escapeHtml(record.id || record.idfCode);
          const hasMarkFiled = actions.some((a) => a.action === 'markFiled');
          const buttons = actions.map((a) => {
            const cls = a.tone === 'reject' ? 'btn-reject'
              : a.tone === 'clarify' ? 'btn-clarify'
              : 'btn-accept';
            return `<button type="button" class="${cls}" data-ipr-act="${UI.escapeHtml(a.action)}" data-id="${iid}" data-remarks-required="${a.remarksRequired ? '1' : '0'}">${UI.escapeHtml(a.label)}</button>`;
          }).join('');
          const showAuto = ['dean', 'ipr'].indexOf(session.role) !== -1;
          actionsMount.innerHTML = `
            ${showAuto && UI.autoApproveNotice ? UI.autoApproveNotice('This IPR filing') : ''}
            <p class="list-sub" style="margin:0 0 var(--space-3);">Actions for ${UI.escapeHtml(session.label || session.role || 'this role')}. After Dean approval, IPR Team forwards to <strong>Lawyers</strong>.</p>
            ${hasMarkFiled ? `
            <div class="form-field">
              <label for="decision-filing-code">Filing / Application No. <span class="hint">(from the attorney — required to mark filed)</span></label>
              <input id="decision-filing-code" class="field-input" type="text" placeholder="e.g. TM-2026-012345">
            </div>` : ''}
            <div class="form-field">
              <label for="decision-remarks">Remarks</label>
              <textarea id="decision-remarks" class="field-textarea" rows="3" placeholder="Add a note (required for clarify / reject)"></textarea>
            </div>
            <div class="todo-actions" style="margin-top:var(--space-4);">
              ${buttons}
            </div>`;
          const remarksEl = actionsMount.querySelector('#decision-remarks');
          const filingCodeEl = actionsMount.querySelector('#decision-filing-code');
          actionsMount.querySelectorAll('[data-ipr-act]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const remarks = remarksEl ? remarksEl.value : '';
              const needRemarks = btn.getAttribute('data-remarks-required') === '1';
              if (needRemarks && !String(remarks).trim()) {
                if (remarksEl) {
                  remarksEl.focus();
                  remarksEl.style.borderColor = 'var(--danger, #c0392b)';
                }
                return;
              }
              const isMarkFiled = btn.getAttribute('data-ipr-act') === 'markFiled';
              if (isMarkFiled && filingCodeEl && !filingCodeEl.value.trim()) {
                filingCodeEl.focus();
                filingCodeEl.style.borderColor = 'var(--danger, #c0392b)';
                return;
              }
              State.decideIpr(btn.getAttribute('data-id'), btn.getAttribute('data-ipr-act'), remarks, filingCodeEl ? filingCodeEl.value : '');
              location.href = session.role === 'dean'
                ? ((State.getSession() || {}).home || MyIITB.ROOT + 'home/dean/')
                : MyIITB.ROOT + 'drona/ipr/';
            });
          });
        } else {
          actionsSec.hidden = true;
          if (navActions) navActions.hidden = true;
          actionsMount.innerHTML = '';
        }
      }
      return;
    }

    if (kind === 'staff') {
      const session = (State && State.getSession && State.getSession()) || {};
      const pendingLabel = State.pendingWithLabel
        ? State.pendingWithLabel(record.pendingWith)
        : (record.pendingWith || '—');
      const isPosting = record.kind === 'posting';
      const isAdhoc = /adhoc/i.test(record.hiringType || '');
      const history = Array.isArray(record.history) ? record.history.slice() : [];
      const recent = history.slice().reverse().slice(0, 8);
      if (titleEl) titleEl.textContent = 'Staff details'; // action line, not the record name (2026-11-24, user)
      const staffStatusLine = root.querySelector('[data-bind="statusLine"]');
      if (staffStatusLine) {
        const typeText = isPosting
          ? ((record.hiringType || 'Posting') + (record.grade ? ' · ' + record.grade : ''))
          : (record.hiringType || record.grade || 'Staff');
        void typeText;
        hideStatusLine(staffStatusLine);
      }

      mountRecordHead(root, UI.recordHeadHtml({ ref: (isPosting ? (record.hiringType || 'Posting') : (record.designation || 'Staff')) + (record.grade ? ' · ' + record.grade : ''),
        code: record.empCode || record.code || '', title: record.name || record.title || record.designation || 'Staff',
        person: [record.pi ? 'PI · ' + record.pi : '', record.projectCode || record.project ? 'Project · ' + (record.projectCode || record.project) : ''].filter(Boolean).join(' · '),
        status: recordStatusHtml('staff', record) }));
      const staffIsResolved = /active|joined|rejected/i.test(record.status || '');
      const staffLogHtml = logTableHtml(record.commentLog);
      const staffLogSec = root.querySelector('#sec-log');
      if (staffLogSec) {
        staffLogSec.hidden = !(staffIsResolved && staffLogHtml);
        staffLogSec.innerHTML = (staffIsResolved && staffLogHtml) ? staffLogHtml : '';
      }

      if (body) {
        const committee = Array.isArray(record.committee) ? record.committee : [];
        const committeeFields = committee.length
          ? committee.map((c) => field(c.role || 'Member', c.name || '—')).join('')
          : fieldSpan('Selection Committee', '—');
        const earlyCommitteeAns = record.earlyCommittee === true || record.earlyCommittee === 'yes'
          ? 'Yes'
          : record.earlyCommittee === false || record.earlyCommittee === 'no'
            ? 'No'
            : (committee.length && !isAdhoc ? 'Yes' : (isPosting && !isAdhoc ? 'No' : '—'));
        const remarksText = record.decisionRemarks || record.remarks;
        const remarksBlock = (remarksText && String(remarksText).trim())
          ? fieldSpan('Remarks', remarksText)
          : '';
        const projectLabel = record.project || record.projectTitle || '—';
        const projectCodeBit = record.projectCode
          ? (projectLabel !== '—' ? (projectLabel + ' (' + record.projectCode + ')') : record.projectCode)
          : projectLabel;

        const staffTopLogHtml = !staffIsResolved && staffLogHtml ? `<div class="card-section">${staffLogHtml}</div>` : '';

        if (isPosting) {
          // View / Approve — same sections/labels as new-staff Hire Edit (posting path).
          // No profile card here — a posting has no hired person yet to profile.
          body.innerHTML = `
            ${staffTopLogHtml}
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${personField('Faculty (Guide)', record.pi, record.piCode, record.department)}
              ${fieldSpan('Project', projectCodeBit)}
              ${field('Hiring Type', record.hiringType)}
              ${field('Guidelines', record.guidelines)}
            </div>
            </div>
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${fieldSpan('Job Description', record.jobDescription)}
              ${fieldSpan('Qualification & Experience', record.qualification)}
            </div>
            </div>
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${field('Designation', record.designation)}
              ${field('Grade', record.grade)}
              ${field('No. of Posts', record.posts)}
              ${field('Duration of Appointment', record.duration || record.tenureRange || record.tenure)}
              ${field('Posting code', record.empCode)}
            </div>
            </div>
            ${!isAdhoc ? `
              <div class="card-section">
              <div class="detail-grid view-qa project-qa">
                ${field('Select Selection Committee members now?', earlyCommitteeAns)}
                ${committee.length ? committeeFields : ''}
              </div>
              </div>` : ''}
            ${isAdhoc ? `
              <div class="card-section">
              <div class="detail-grid view-qa project-qa">
                ${field('Selected candidate', record.candidateName)}
                ${field('CV', record.cvFile)}
                ${field('Interview Date', record.interviewDate)}
                ${field('Date of Joining', record.joinDate)}
                ${fieldSpan('Tenure', record.tenureRange || record.duration || '—')}
              </div>
              </div>
              <div class="card-section">
              <div class="detail-grid view-qa project-qa">
                ${committeeFields}
              </div>
              </div>
              <div class="card-section">
              <div class="detail-grid view-qa project-qa">
                ${fieldSpan('Report', record.committeeReport)}
                ${field('Report file', record.committeeReportFile)}
              </div>
              </div>` : ''}
            ${!isAdhoc && record.adText ? `
              <div class="card-section">
                <h3>Advertisement</h3>
                <div class="detail-resources" style="margin-top:var(--space-1);">
                  <div class="ad-readonly">${UI.escapeHtml(record.adText)}</div>
                </div>
              </div>` : ''}
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${field('Submitted', record.submittedAt)}
              ${remarksBlock}
            </div>
            </div>
            ${recent.length ? `
              <div class="card-section mou-activity">
                <p class="form-prompt-required">Activity</p>
                <ul>${recent.map((h) => `<li>${UI.escapeHtml(h)}</li>`).join('')}</ul>
              </div>` : ''}`;
        } else {
          // Active member profile — employment surface (personal vs PI employment edit rights later).
          body.innerHTML = `
            <div class="card-section">
              <h3>Profile</h3>
              ${staffProfileHtml(record)}
            </div>
            ${staffTopLogHtml}
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${field('Employee code', record.empCode)}
              ${fieldSpan('Name', record.name)}
              ${field('Hiring Type', record.hiringType)}
              ${field('Designation', record.designation)}
              ${field('Grade', record.grade)}
              ${field('Department', record.department)}
              ${fieldSpan('Project', projectCodeBit)}
              ${personField('PI', record.pi, record.piCode)}
              ${field('Guidelines', record.guidelines)}
              ${fieldSpan('Duration / tenure', record.tenureRange || record.duration || record.tenure)}
              ${fieldSpan('Job Description', record.jobDescription)}
              ${fieldSpan('Qualification & Experience', record.qualification)}
            </div>
            </div>
            <div class="card-section">
            <div class="detail-grid view-qa project-qa">
              ${field('Email', record.email)}
              ${amountField('Salary', record.salary)}
              ${field('Submitted / joined', record.submittedAt || (recent[0] || '—'))}
              ${remarksBlock}
            </div>
            <p class="list-sub" style="margin:var(--space-3) 0 0;">Edit rights (staff personal vs PI employment fields) come later — View shows both surfaces read-only for now.</p>
            </div>
            ${recent.length ? `
              <div class="card-section mou-activity">
                <p class="form-prompt-required">Activity</p>
                <ul>${recent.map((h) => `<li>${UI.escapeHtml(h)}</li>`).join('')}</ul>
              </div>` : ''}`;
        }
      }

      const actions = State.staffActionsFor ? State.staffActionsFor(record, session.role) : [];
      if (actionsSec && actionsMount) {
        if (actions.length) {
          actionsSec.hidden = false;
          if (navActions) {
            navActions.hidden = false;
            navActions.textContent = 'Decision';
          }
          const sid = UI.escapeHtml(record.id || record.empCode);
          const buttons = actions.map((a) => {
            const cls = a.tone === 'reject' ? 'btn-reject'
              : a.tone === 'clarify' ? 'btn-clarify'
              : 'btn-accept';
            return `<button type="button" class="${cls}" data-staff-act="${UI.escapeHtml(a.action)}" data-id="${sid}" data-remarks-required="${a.remarksRequired ? '1' : '0'}">${UI.escapeHtml(a.label)}</button>`;
          }).join('');
          const showAuto = session.role === 'admin';
          actionsMount.innerHTML = `
            ${showAuto && UI.autoApproveNotice ? UI.autoApproveNotice('This hire') : ''}
            <p class="list-sub" style="margin:0 0 var(--space-3);">Adhoc — verify committee pack, CV and joining date. Regular ads go live without Admin approval.</p>
            <div class="form-field">
              <label for="decision-remarks">Remarks</label>
              <textarea id="decision-remarks" class="field-textarea" rows="3" placeholder="Add a note (required for clarify / reject)"></textarea>
            </div>
            <div class="todo-actions" style="margin-top:var(--space-4);">
              ${buttons}
            </div>`;
          const remarksEl = actionsMount.querySelector('#decision-remarks');
          actionsMount.querySelectorAll('[data-staff-act]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const remarks = remarksEl ? remarksEl.value : '';
              if (btn.getAttribute('data-remarks-required') === '1' && !String(remarks).trim()) {
                if (remarksEl) {
                  remarksEl.focus();
                  remarksEl.style.borderColor = 'var(--danger, #c0392b)';
                }
                return;
              }
              State.decideStaff(btn.getAttribute('data-id'), btn.getAttribute('data-staff-act'), remarks);
              location.href = session.role === 'admin'
                ? ((State.getSession() || {}).home || MyIITB.ROOT + 'home/admin/')
                : MyIITB.ROOT + 'drona/?view=team';
            });
          });
        } else {
          actionsSec.hidden = true;
          if (navActions) navActions.hidden = true;
          actionsMount.innerHTML = '';
        }
      }
    }
  }

  MyIITB.Detail = {
    renderProjectDetail,
    renderProject: renderProjectDetail,
    renderGenericDetail,
    field
  };
})(window);
