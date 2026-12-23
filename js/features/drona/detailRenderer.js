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
  /* One line per ticked option (PRJ-13, 2026-12-10): committee · status · document; the acknowledgement line. */
  function ethicsLinesHtml(p) {
    const State = MyIITB.State;
    const UI = MyIITB.UI;
    const opts = State.ethicsOptions || [];
    const st = State.ethicsStatusLabel || {};
    const list = Array.isArray(p.ethicsClearances) ? p.ethicsClearances : [];
    const rows = list.map((c) => {
      const o = opts.find((x) => x.key === c.key) || { name: c.key, board: c.key.toUpperCase() };
      return '<p class="d-value">' + UI.escapeHtml(o.board + ' — ' + o.boardName + ' · ' + (st[c.status] || c.status) + (c.ref ? ' · ' + c.ref : '')) +
        (c.status === 'received' && c.doc ? ' · ' + UI.docLinkHtml(c.doc, 'ethics.' + c.key) : '') + '</p>';
    });
    // The form's wording (PRJ-13, user 11 Dec): the chemicals statement carries the agreement. No final tick (user 14 Dec).
    const chem = opts.find((x) => x.key === 'chem') || {};
    if (p.ethicsSafety) rows.push('<p class="d-value">' + UI.escapeHtml([chem.sentence || 'Chemicals or radiation', chem.pledge].filter(Boolean).join(' ')) + '</p>');
    return rows.join('');
  }
  /* Ethics View (PRJ-13, sprint F1, user 15 Dec — from standalone/project-view-example.html): the form's rows, ticked
     statements only, a static tick (no widgets in View, UI-32), the small line while a clearance is still to come, and on
     the right where it stands. Nothing ticked: AJ's declaration. */
  function ethicsViewHtml(p) {
    const State = MyIITB.State;
    const UI = MyIITB.UI;
    const esc = UI.escapeHtml;
    const opts = State.ethicsOptions || [];
    const list = Array.isArray(p.ethicsClearances) ? p.ethicsClearances : [];
    const tick = '<span class="ethics-tick" aria-hidden="true"><svg><use href="#icon-check"></use></svg></span>';
    const row = (sentence, note, side) => '<div class="ethics-row"><div class="ethics-left"><p class="ethics-view-line">' + tick +
      '<span>' + esc(sentence) + '</span></p>' + (note ? '<p class="hint ethics-promise">' + note + '</p>' : '') + '</div>' +
      (side ? '<div class="ethics-side"><p class="ethics-view-status">' + side + '</p></div>' : '') + '</div>';
    const rows = opts.filter((o) => o.key === 'chem' ? !!p.ethicsSafety : list.some((c) => c.key === o.key)).map((o) => {
      if (!o.board) return row(o.sentence, UI.ethicsNoteHtml(o), '');
      const c = list.find((x) => x.key === o.key) || {};
      const side = c.status === 'received' ? 'Received' + (c.ref ? ' · ' + esc(c.ref) : '') + (c.doc ? ' · ' + UI.docLinkHtml(c.doc, 'ethics.' + o.key) : '')
        : c.status === 'review' ? 'In process' + (c.ref ? ' · ' + esc(c.ref) : '')
        : '<span class="ethics-view-none">Clearance not initiated</span>';
      return row(o.sentence, c.status === 'received' ? '' : UI.ethicsNoteHtml(o), side);
    });
    if (!rows.length) rows.push(row(State.ethicsNoneSentence || 'None of these', '', ''));
    return '<div class="ethics-list ethics-view">' + rows.join('') + '</div>';
  }
  /* Short summary for the Head / Dean info line (PRJ-13): "IRB received · IBSC in process". */
  function ethicsSummary(p) {
    const opts = MyIITB.State.ethicsOptions || [];
    const st = MyIITB.State.ethicsStatusLabel || {};
    return (Array.isArray(p.ethicsClearances) ? p.ethicsClearances : []).map((c) => {
      const o = opts.find((x) => x.key === c.key) || { board: c.key.toUpperCase() };
      return o.board + ' ' + String(st[c.status] || c.status).toLowerCase();
    }).join(' · ');
  }

  function ethicsClearanceInfo(p) {
    const needed = p.ethicsProposalType ||
      (p.ethics && !/^(not required|not answered|no|—|-)$/i.test(String(p.ethics).trim()) && /human|biolog|chemical|radiation|solvent|drug/i.test(p.ethics));
    if (!needed) return null;
    const st = p.ethicsClearance || 'none';
    if (Array.isArray(p.ethicsClearances) && p.ethicsClearances.length) {
      return { status: st, text: 'Ethics / biosafety clearance: ' + ethicsSummary(p) + '.', doc: '' };
    }
    if (p.ethicsSafety && !(p.ethicsClearances || []).length) return null; // acknowledgement only — nothing to clear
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

  /* Linked MOU's contact on View / Approve (PRJ-10, 2026-12-10, user): only for an existing MOU the PI linked;
   * read live from the MOU, never copied into the project. */
  function linkedMouContactHtml(project) {
    const State = MyIITB.State;
    const UI = MyIITB.UI;
    const mou = project && project.linkedMouId ? State.findById('mous', project.linkedMouId) : null;
    if (!mou || !State.mouContactsOf) return '';
    const from = UI.escapeHtml(mou.code || mou.id);
    const rows = State.mouContactsOf(mou);
    if (!rows.length) return '<div class="view-field-full mou-link-contact-wrap"><p class="hint">No contact on the MOU yet · from ' + from + '</p></div>';
    return '<div class="view-field-full mou-link-contact-wrap">' + rows.map((c, i) => `<div class="contact-box view-contact-box mou-link-contact">
        <p class="contact-box-title">MOU contact${rows.length > 1 ? ' ' + (i + 1) : ''} <span class="hint">· from ${from}</span></p>
        <div class="view-qa-row">${field('Name', c.name || '—')}${field('Designation', c.designation || '—')}</div>
        <div class="view-qa-row">${field('Email', c.email || '—')}${field('Phone', c.phone || '—')}</div>
      </div>`).join('') + '</div>';
  }

  /** Legal contact (PRJ-7, MOU-8, user 11 Dec): "Same as project contact", or its own box(es). Older records have none. */
  function legalViewHtml(list) {
    if (!Array.isArray(list) || !list.length) return '';
    if (list[0].sameAsProject) return fieldFull('Legal contact', 'Same as project contact');
    return list.map((c, i) => `<div class="contact-box view-contact-box">
        <p class="contact-box-title">Legal contact${list.length > 1 ? ' ' + (i + 1) : ''}</p>
        <div class="view-qa-row">${field('Name', c.name || '—')}${field('Designation', c.designation || '—')}</div>
        <div class="view-qa-row">${field('Phone', c.phone || '—')}${field('Email', c.email || '—')}</div>
      </div>`).join('');
  }
  /** Industry request (PRJ-48): the code and title from the seeded industryRequests[]; '' when not linked. */
  function industryRequestText(project) {
    if (!project.industryRequest) return '';
    const ir = (MyIITB.State.list('industryRequests') || []).find((r) => r.code === project.industryRequest) || {};
    return project.industryRequest + (ir.title ? ' · ' + ir.title : '');
  }
  /** Share table on View (PRJ-49, PRJ-50): the form's table with the final answers. */
  function partyShareTableHtml(title, head, rows) {
    const esc = MyIITB.UI.escapeHtml;
    return `<div class="copi-shares party-share-view"><p class="d-label">${title}</p><div class="table-card"><table class="data-table copi-share-table">
      <colgroup><col><col><col class="copi-col-share"></colgroup><thead><tr><th>${head}</th><th>Type</th><th class="num copi-share-col">Share</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><div class="copi-name">${esc(r.name)}</div></td><td>${esc(r.type || '—')}</td><td class="num copi-share-col"><span class="copi-share-fixed">${r.share ? r.share + '%' : 'Not paying'}</span></td></tr>`).join('')}
      </tbody></table></div></div>`;
  }
  /** Research partners card (PRJ-50): Sponsored projects that answered it; older ones have no card. */
  function researchPartnersViewHtml(project) {
    if (!project.solePartner) return '';
    const list = project.partners || [];
    const qa = (inner) => `<div class="view-qa-stack client-details-view project-qa">${inner}</div>`;
    if (!list.length) return qa(fieldFull('Is IIT Bombay the only research partner?', 'Yes'));
    return qa(fieldFull('Is IIT Bombay the only research partner?', 'No') +
      fieldFull('Will IIT Bombay receive the money for all research partners?', project.partnerFunds ? 'Yes' : 'No, each partner is paid directly') +
      (!project.partnerFunds ? fieldFull(list.length > 1 ? 'Research partners' : 'Research partner', list.map((p) => p.name).join('; '))
        : list.map((p, i) => `
      <p class="d-label view-subhead">Research partner${list.length > 1 ? ' ' + (i + 1) : ''}</p>
      ${fieldFull('Name', p.name)}
      <div class="view-qa-row">${field('Type', p.type || '—')}${field('Country', p.country || '—')}</div>
      <div class="view-qa-row">${field('Address', p.address || '—')}${field('Email', p.email || '—')}</div>`).join('') +
        partyShareTableHtml('Share each research partner receives', 'Research partner',
          [{ name: 'IIT Bombay', type: 'Academic', share: (project.iitbShare || {}).share }].concat(list))));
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
    // Contacts (PRJ-7, 2026-12-08, user): every contact person in its own sub-box; older records hold one contact.
    const contactsOf = (list, legacy, title) => {
      const rows = Array.isArray(list) && list.length ? list : [legacy];
      return rows.map((c, i) => `<div class="contact-box view-contact-box">
        <p class="contact-box-title">${title || 'Contact person'}${rows.length > 1 ? ' ' + (i + 1) : ''}</p>
        <div class="view-qa-row">${field('Name', c.name || '—')}${field('Designation', c.designation || '—')}</div>
        <div class="view-qa-row">${field('Phone', c.phone || '—')}${field('Email', c.email || '—')}</div>
      </div>`).join('');
    };
    const others = (Array.isArray(project.clients) ? project.clients : []).filter((c) => c && c.name);
    const othersHtml = others.map((c) => `
      <p class="d-label view-subhead">Additional client</p>
      ${fieldFull('Client name', c.name)}
      ${fieldFull('Client type', c.kind || '—')}
      ${/government/i.test(c.kind || '') ? '' : `<div class="view-qa-row">${field('Client GSTIN', c.gstin || '—')}${field('Client TAN No', c.tan || '—')}</div>`}
      ${c.email ? fieldFull('Client email', c.email) : ''}
      ${contactsOf(c.contacts, { name: c.contactName, designation: c.contactDesignation, phone: c.contactPhone, email: c.contactEmail })}`).join('');
    return `<div class="view-qa-stack client-details-view project-qa">
      ${fieldFull('Client name', project.clientName)}
      ${fieldFull('Client type', project.clientType || project.clientOrg || '—')}
      ${isGovt ? '' : fieldFull('Client GSTIN', project.clientGstin || '—')}
      ${isGovt ? '' : fieldFull('Client TAN No', project.clientTan || '—')}
      ${project.clientEmail ? fieldFull('Client email', project.clientEmail) : ''}
      ${legalViewHtml(project.legalContacts)}
      ${contactsOf(project.contacts, { name: contactName === '—' ? '' : contactName, designation: contactDesig === '—' ? '' : contactDesig, phone: project.contactPhone, email: project.contactEmail }, 'Project contact')}
      ${othersHtml}
      ${(project.clientShares || []).length ? partyShareTableHtml('Share each client pays', 'Client', project.clientShares) : ''}
    </div>`;
  }

  // View = the final answer only (2026-11-24, user): no options hint and no Head / Dean review block — those help the PI
  // fill the form, the approvers only need what was asked for.
  function facilitiesViewHtml(project) {
    const list = facilityNames(project);
    const answer = project.facilitiesText || (list.length ? list.join(', ') : 'None');
    return '<div class="view-qa-stack project-qa">' + fieldFull('IITB facilities needed', answer) + '</div>';
  }

  function projectFinancialViewHtml(project, session) {
    const UI = MyIITB.UI;
    viewCurrency = project.currency || 'INR';
    // With several clients the saved GST line already follows who pays (PRJ-49).
    const isGovt = /government/i.test(project.clientType || '') && !(project.clientShares || []).length;
    const partyRows = (title, list, note) => `<div class="party-money-view"><p class="oh-shares-title">${title}</p>${note ? `<p class="hint party-money-note">${note}</p>` : ''}` + list.map((r) =>
      `<div class="budget-row view-budget-row party-money-row"><span class="b-label">${UI.escapeHtml(r.name)} · ${r.share}%</span><span class="d-value">${UI.escapeHtml(r.amount || '—')}</span></div>`).join('') + '</div>';
    const paying = (project.clientShares || []).filter((c) => c.share);
    const receivesHtml = project.partnerFunds && project.iitbShare ? partyRows('Who receives', [Object.assign({ name: 'IIT Bombay' }, project.iitbShare)].concat(project.partners || [])) : '';
    const paysHtml = paying.length > 1 ? partyRows('Who pays', paying, project.sharesBeforeGst ? 'Shares are before GST' : '') : '';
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
        shareRow((r.label === 'IRCC' || /^[DR]DF/.test(r.label) ? r.label : 'DDF · ' + r.label) + (r.parent && r.parentPct != null ? ' · ' + r.parentPct + '% of DDF' : ''), r.amount)).join(''));
    };
    const ohBasis = sponsored ? 'Overheads are calculated on all heads. 70% goes to IRCC, 15% goes to the PIs and 15% goes to departments.'
      : consult ? 'Overheads are calculated on staff and operational expenses. With 30% of the fees, they go to IRCC, the departments and the institute.' : '';
    const basisNote = ohBasis ? `<span class="oh-on-note">${UI.escapeHtml(ohBasis)}</span>` : ''; // under Overheads, as on the form (user 17 Dec)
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
        divider = '<hr class="budget-divider">';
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
        // DDF by RDF share with the parent department first, when the project saved its shares (PRJ-20, 10 Dec).
        const c = MyIITB.State.consultancyShares(budgetLineAmount(project, /^fees( \(subtotal\))?$/i), parseInrAmount(l.amount), project.ddfDepts || project.ddfDept || project.dept,
          Array.isArray(project.rdfShares) && project.rdfShares.length ? { people: project.rdfShares, piDept: project.piDept || '', parentPct: project.ddfParentPct } : null);
        const box = breakdownBox('<p class="oh-shares-title">Includes the institute’s 30% share of the fees</p>' +
          c.summary.map((r) => shareRow(r.label + (r.parent && r.parentPct != null ? ' · ' + r.parentPct + '% of DDF' : ''), r.amount, r.title)).join(''));
        return `${divider}<div class="budget-row view-budget-row"><span class="b-label">Overheads 20%${basisNote}${note ? ' ' + note : ''}</span><span class="d-value">${UI.escapeHtml(l.amount || '—')}</span></div>${box}`;
      }
      const shares = sponsored && /^overhead/i.test(l.label || '') ? ohShareRows(parseInrAmount(l.amount)) : '';
      return `${lead}${isGrand ? receivesHtml : ''}${divider}<div class="budget-row view-budget-row${isGrand ? ' grand-total' : ''}">
        <span class="b-label">${UI.escapeHtml(l.label || '—')}${/^overhead/i.test(l.label || '') ? basisNote : ''}${note ? ' ' + note : ''}</span>
        <span class="d-value">${UI.escapeHtml(l.amount || '—')}</span>
      </div>${shares}${isGrand ? paysHtml : ''}`;
    }).join('') + breakdownHtml;
    const approver = session.role === 'hod' || session.role === 'dean';
    // Consultancy's breakdown now sits under Overheads (CPRN §15), so the old estimate callout is only for seed / internal.
    const shares = approver && !sponsored && !consult
      ? fundSharesHtml(project, session.role).replace(/<h3>([\s\S]*?)<\/h3>/, '<p class="oh-shares-title">$1</p>')
      : '';
    // Currency (PRJ-46, 2026-12-08, user): no Currency line in View — the symbol on the amounts says it.
    return `<div class="budget-rows view-budget-parity view-qa project-qa">
      ${rows ||'<p class="list-sub" style="margin:0;">No budget lines</p>'}
      ${shares ? '<div class="view-shares-inline">' + shares + '</div>' : ''}
    </div>${projectDocsHtml(project)}`;
  }
  /* Additional documents (PRJ-14, 2026-12-09, user): one line at the end of the Budget card, as on the form; none = nothing. */
  function projectDocsHtml(project) {
    const UI = MyIITB.UI;
    const docs = (project.supportingDocs || []).filter(Boolean);
    return docs.length ? '<p class="cell-meta project-docs">Additional documents · ' +
      docs.map((d, i) => UI.docLinkHtml(d, 'project.' + (project.id || project.code) + '.doc' + (i + 1))).join(', ') + '</p>' : '';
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

  // Currency (PRJ-46, 2026-12-07): computed amounts in View use the project's currency (set per render; none = INR).
  let viewCurrency = 'INR';
  function formatInr(n) {
    return MyIITB.UI.money(n, viewCurrency);
  }

  function coPiRoster(project) {
    const invites = Array.isArray(project.coPiInvites) ? project.coPiInvites : [];
    if (invites.length) {
      return {
        accepted: invites.filter((i) => i.status === 'accepted').map((i) =>
          i.name + (i.dept ? ' — ' + i.dept : '')
        ),
        pending: invites.filter((i) => i.status === 'invited').map((i) =>
          i.name + ((i.dept || (facultyByCode(i.code) || {}).dept) ? ' — ' + (i.dept || facultyByCode(i.code).dept) : '') // D4: like the accepted line, no code (user R2-1)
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

  /** People (PRJ-3, PRJ-40, UI-42; burst 7, user 11 and 14 Dec). While the project is in approval: the approval chain
   *  (UI.approvalChainHtml), one chain each with only people in it — Project: PI → co-PIs → Head(s) → Dean / Associate
   *  Dean; Agreement (a separate agreement, before the Dean): PI → Client → MOU team; Ethics: PI → one stage per
   *  committee. Accounts and Claim funds are the project's own steps after approval, not in the chain. From Claim funds on: thin people tiles (PI, co-PIs, Head(s), the Dean's office, agreement people,
   *  dealing staff). */
  function projectPeopleBlocksHtml(project, coPis, dealing) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const session = (State.getSession && State.getSession()) || {};
    const st = String(project.status || '');
    const c = project.clarify || {};
    const log = Array.isArray(project.commentLog) ? project.commentLog : [];
    const short = (d) => (d && UI.deptShort ? UI.deptShort(d) : d || '');
    const contact = (person) => (State.contactFor ? State.contactFor(person) : {});
    const mail = (code) => (code ? code + '@iitb.ac.in' : '');
    const real = (v) => { const t = String(v || '').trim(); return t && t !== '—' ? t : ''; };
    const ended = /rejected|withdrawn/.test(st);
    const active = /^(claim-funds|active|closed|complete)/.test(st); // from Claim funds on: tiles, not the chain

    // Consultancy days (PRJ-47, 10 Dec, user): "· N days" next to each person.
    const daysTag = (d) => (/consult/i.test(project.typeLabel || '') && Number(d) > 0 ? ' · ' + Number(d) + (Number(d) === 1 ? ' day' : ' days') : '');
    // PI
    const pi = { role: 'PI' + (project.dept ? ' · ' + short(project.dept) : '') + daysTag(project.piDays), name: project.pi || 'PI', code: project.piCode,
      contact: contact({ name: project.pi, code: project.piCode }), email: mail(project.piCode),
      mine: !!(session.code && session.code === project.piCode) };
    // Co-PIs — they accept the invite (PRJ-23)
    const coPiPeople = (coPis || []).map((cp) => ({ role: 'Co-PI' + (cp.dept ? ' · ' + short(cp.dept) : '') + daysTag(cp.days), name: cp.name,
      contact: contact({ name: cp.name, code: cp.code }), email: mail(cp.code), done: cp.status === 'accepted',
      sub: cp.status === 'rejected' ? 'Declined' : '',
      mine: !!(session.code && (session.code === cp.code || (State.loginCodeFor && State.loginCodeFor(cp.code, cp.name) === session.code))) }));
    // Heads — the PI's department and the project's department when it differs (PRJ-3); only the IDC Head is a login.
    const dir = (MyIITB.FACULTY_DIRECTORY || []).find((f) => f.code === project.piCode);
    const piDept = project.piDept || (dir && dir.dept) || project.dept || '';
    const depts = [piDept, project.dept].filter((d, i, arr) => d && !/dean r&d/i.test(d) && arr.indexOf(d) === i);
    const hod = (State.findRole && State.findRole('hod')) || {};
    // One Head login's approval shows every Head as approved (PRJ-3, 10 Dec, user): "2 of 2 approved".
    const headDone = /^(awaiting-dean|dean-accepted|claim-funds|active|closed|complete)/.test(st) || (st === 'clarification' && c.from === 'dean') ||
      log.some((x) => x.role === 'hod' && x.kind === 'approve');
    const heads = (depts.length ? depts : ['']).map((d) => {
      const here = hod.name && (!d || hod.dept === d);
      return { role: 'Head' + (d ? ' · ' + short(d) : ''), name: here ? hod.name : 'Head of ' + (d || 'department'),
        contact: here ? contact({ role: 'hod', name: hod.name }) : {}, email: here ? (hod.email || mail(hod.code)) : '',
        done: headDone, mine: session.role === 'hod' && !!here };
    });
    // Dean's office — Dean R&D looks after Sponsored (and Internal / Seed Grant), the Associate Dean after Consultancy;
    // whoever actually acted is shown once one of them does (user, 2026-12-03).
    const owner = /consult/i.test(String(project.type || project.typeLabel || '')) ? 'adean' : 'dean';
    const deanPost = log.slice().reverse().find((x) => x.role === 'dean' && /^(approve|accept|reject)/i.test(String(x.kind || '')));
    const actor = deanPost ? (deanPost.castId === 'adean' ? 'adean' : 'dean')
      : (project.deanAccepted ? (/associate/i.test(project.deanAccepted.by || '') ? 'adean' : 'dean') : '');
    const who = (State.findRole && State.findRole(actor || owner)) || {};
    const deanP = { role: (actor || owner) === 'adean' ? 'Associate Dean RnD' : 'Dean RnD', name: who.name || 'Dean R&D',
      contact: contact({ role: actor || owner, name: who.name }), email: who.email || mail(who.code), mine: session.role === 'dean' };
    // The project's MOU, when one is under way (same lookup as State.projectMouToStart).
    const mouCode = (String(project.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0];
    let mou = (mouCode && State.findById ? State.findById('mous', mouCode) : null) ||
      (State.list('mous') || []).find((m) => (m.projectCode && (m.projectCode === project.code || m.projectCode === project.id)) ||
        (m.linkedProjects || []).indexOf(project.code) !== -1) || null;
    if (mou && /rejected|abandon|withdrawn|dormant|closed/i.test(mou.status || '')) mou = null;
    const mouDone = mou ? /active/i.test(mou.status || '') : false;
    const needsMou = !!project.mouRequired && !/^not required/i.test(String(project.mouStatus || ''));
    const mem = (mou && mou.mouMember) || {};
    const clientName = mou ? (real(String(mou.contactName || '').split(',')[0]) || real(String(project.contactPerson || '').split(',')[0]) || mou.party || 'Client') : '';
    const clientContact = mou ? { landline: real(mou.phone) || real(project.contactPhone) } : {};
    const clientMail = mou ? (real(mou.email) || real(project.contactEmail)) : '';
    const dealName = (dealing && dealing.name) || real(project.dealingStaff);

    if (active) {
      // From Claim funds on (spec §3): thin tiles, no stage labels.
      const sup = (State.getState().cast || {}).dealingStaffSupervisor;
      const people = [pi].concat(coPiPeople.filter((x) => x.done), heads.filter((h) => !/^Head of /.test(h.name)), [deanP]);
      if (mou && mem.name) people.push({ role: 'MOU team · ' + (mou.code || ''), name: mem.name, contact: contact({ name: mem.name }), email: mem.email || '' });
      if (mou && clientName) people.push({ role: 'Client', name: clientName, contact: clientContact, email: clientMail });
      if (dealName) people.push({ role: 'Dealing staff · Accounts', name: dealName, contact: contact({ name: dealName }), email: (dealing && dealing.email) || '' });
      if (dealName && sup && sup.name) people.push({ role: 'Supervisor · Accounts', name: sup.name, contact: contact({ name: sup.name }), email: sup.email || '' });
      return '<h2 class="mou-block-title">People</h2>' + UI.peopleTilesHtml(people.map((x) => Object.assign({}, x, { done: false, mine: false, sub: '' })));
    }

    // Project line: where it is now.
    const keys = ['pi'].concat(coPiPeople.length ? ['copi'] : [], ['head', 'dean']);
    const idx = (k) => keys.indexOf(k);
    const asker = st === 'clarification' ? (c.from === 'dean' ? 'dean' : 'head') : '';
    let cur;
    if (/^(awaiting-copi|copi-declined)$/.test(st)) cur = idx('copi');
    else if (/^(pending|returned-to-hod)$/.test(st)) cur = idx('head');
    else if (asker) cur = idx(asker);
    else if (st === 'awaiting-dean') cur = idx('dean');
    else if (st === 'dean-accepted') cur = keys.length; // the Dean has approved; the agreement may still be open
    else if (st === 'rejected') {
      const rej = log.slice().reverse().find((x) => x.kind === 'reject');
      cur = idx(rej && rej.role === 'hod' ? 'head' : 'dean');
    } else if (st === 'withdrawn') {
      cur = (deanPost || project.deanAccepted) ? idx('dean') : headDone ? idx('dean') : idx('head');
    } else cur = idx('head');
    if (cur < 0) cur = idx('head');
    const declined = st === 'copi-declined';
    const stateAt = (i) => (i < cur ? 'done' : i > cur ? 'toCome' : st === 'withdrawn' ? 'stopped' : ended || declined ? 'rejected' : asker ? 'returned' : 'current');
    // Dates from the discussion log and the record; "Head · IDC" reads as the stage's name and the person's department.
    const logAt = (role, kind) => { const x = log.slice().reverse().find((y) => y.role === role && y.kind === kind); return x ? x.at : ''; };
    const since = project.withSince || project.submittedAt || '';
    const person = (p, more) => Object.assign({ name: p.name, role: String(p.role || '').replace(/^(PI|Co-PI|Head|Associate Dean RnD|Dean RnD)( · )?/, ''), contact: p.contact, email: p.email }, more);
    const day = (v) => (/^\d{4}-\d\d-\d\d/.test(String(v || '')) ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : v || '');
    const stage = (label, state, people, doneWord, doneAt) => ({ label, state, people,
      status: state === 'done' ? doneWord : state === 'stopped' ? 'Withdrawn' : '',
      when: state === 'done' ? day(doneAt) : /^(current|returned)$/.test(state) && since ? 'since ' + day(since) : '',
      note: state === 'returned' ? 'Waiting for the PI’s answer' : '' });
    const stages = [stage('PI', 'done', [person(pi)], 'Submitted', project.submittedAt)];
    if (coPiPeople.length) {
      const sst = stateAt(idx('copi'));
      const one = coPiPeople.length === 1;
      stages.push(Object.assign(stage(one ? 'Co-PI' : 'Co-PIs', sst, coPiPeople.map((p) => person(p, p.done ? { state: 'done', status: 'Accepted' }
        : p.sub === 'Declined' ? { state: 'rejected', status: 'Declined' } : { state: declined ? 'current' : sst })), 'Accepted', ''),
        { needs: 'All of them accept' }, declined ? { status: 'Declined', note: 'Waiting for the PI' } : {}));
    }
    stages.push(Object.assign(stage(heads.length > 1 ? 'Heads' : 'Head', stateAt(idx('head')), heads.map((h) => person(h, Object.assign(/^Head of /.test(h.name) ? { role: '' } : {}, headDone ? { status: 'Approved' } : {}))), 'Approved', logAt('hod', 'approve')),
      { needs: 'All of them approve' }));
    stages.push(stage((actor || owner) === 'adean' ? 'Associate Dean R&D' : 'Dean R&D', stateAt(idx('dean')), [person(deanP)], 'Approved',
      (project.deanAccepted && project.deanAccepted.at) || logAt('dean', 'approve')));
    const chains = [{ title: 'Project', stages: ended ? stages.slice(0, cur + 1) : stages }]; // after a rejection nothing more is coming

    // Agreement: PI → Client → MOU team. Sent back to the PI, the MOU team's stage says so (PRJ-40).
    if (!ended && needsMou) {
      const w = mou ? String(mou.pendingWith || '') : 'pi';
      const withTeam = mou && !mouDone && /^(mou|dean)$/.test(w);
      const seen = !!(mou && mou.submittedAt && !/^draft/i.test(mou.status || ''));
      const sides = mouDone ? ['done', 'done', 'done'] : withTeam ? ['done', 'done', 'current']
        : w === 'client' ? ['done', 'current', 'toCome'] : seen ? ['done', 'done', 'returned'] : ['current', mou ? 'current' : 'toCome', 'toCome'];
      const mSince = mou && mou.withSince ? 'since ' + mou.withSince : '';
      const side = (label, i, people, doneWord, note) => ({ label, state: sides[i], people,
        status: sides[i] === 'done' ? (mouDone ? 'Signed' : doneWord) : sides[i] === 'returned' ? 'Sent back to the PI' : '',
        when: sides[i] === 'done' ? (mouDone && mou.signingDate ? mou.signingDate : '') : sides[i] === 'toCome' ? '' : mSince,
        note: sides[i] === 'toCome' || !mou ? note : '' });
      const team = mem.name ? { name: mem.name, contact: contact({ name: mem.name }), email: mem.email || '' }
        : { name: 'Manisha Pulate', role: 'assigning a team member', contact: contact({ role: 'mou', name: 'Manisha Pulate' }) };
      const party = (mou && mou.party) || project.clientName || 'Client';
      const clientIs = clientName && clientName !== party ? { name: clientName, role: party } : { name: party };
      chains.push({ title: 'Agreement, before the Dean', stages: [
        side('PI', 0, [{ name: pi.name, contact: pi.contact, email: pi.email }], 'Submitted', 'Starts the agreement'),
        side('Client', 1, [Object.assign({ contact: clientContact, email: clientMail }, clientIs)], 'Done', 'Agrees the terms'),
        side('MOU team', 2, [team], 'Reviewed', 'Reviews it')] });
    }

    // Ethics: PI → one stage per committee (PRJ-13). The PI is done once every committee is applied for.
    const opts = State.ethicsOptions || [];
    const boards = (Array.isArray(project.ethicsClearances) ? project.ethicsClearances : []).filter((x) => (opts.find((o) => o.key === x.key) || {}).board);
    if (!ended && boards.length) {
      const boardOf = (x) => opts.find((o) => o.key === x.key);
      const notStarted = boards.filter((x) => (x.status || 'none') === 'none').map((x) => boardOf(x).board);
      chains.push({ title: 'Ethics', stages: [{ label: 'PI', state: notStarted.length ? 'current' : 'done', status: notStarted.length ? '' : 'Applied',
        people: [{ name: pi.name, contact: pi.contact, email: pi.email }], note: notStarted.length ? 'Not applied for yet: ' + notStarted.join(', ') : '' }]
        .concat(boards.map((x) => ({ label: boardOf(x).board, people: boardOf(x).boardName ? [{ name: boardOf(x).boardName }] : [],
          state: x.status === 'received' ? 'done' : x.status === 'review' ? 'current' : 'toCome',
          status: x.status === 'received' ? 'Cleared' : x.status === 'review' ? 'In process' : '', note: x.ref || '' }))) });
    }
    return '<h2 class="mou-block-title">People</h2>' + UI.approvalChainHtml({ label: 'Approval chain', chains });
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
      return day(d) + ', ' + h + ':' + m + ' ' + ap;
    };
    // Two-digit day: 08 Nov 2026 (2026-12-03, user). Date-only values (seed "at") get the same form, no time.
    const day = (d) => String(d.getDate()).padStart(2, '0') + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
    const whenOf = (c) => {
      if (c.ts) return when(c);
      const raw = String(c.at || '').trim();
      const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (iso) return day(new Date(+iso[1], +iso[2] - 1, +iso[3]));
      return raw.replace(/^(\d)(?=\s)/, '0$1');
    };
    const first = (n) => String(n || '').trim().split(/\s+/)[0].toLowerCase();
    const isCoPi = (c) => (p.coPiInvites || []).some((i) => (c.code && (i.code === c.code || (State.loginCodeFor && State.loginCodeFor(i.code, i.name) === c.code))) ||
      (!c.code && first(i.name) && first(i.name) === first(c.by)));
    const desig = (c) => {
      if ((c.code && c.code === p.piCode) || (!c.code && first(c.by) === first(p.pi))) return 'PI';
      if (isCoPi(c)) return 'Co-PI';
      if (c.role === 'hod') return 'Head';
      if (c.role === 'dean') return c.castId === 'adean' ? 'Associate Dean RnD' : 'Dean RnD';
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
    // Who, in bold (UI-44, 2026-12-03, user): PI / co-PI post as themselves — "Anirudha Joshi (PI)"; office holders
    // lead with the office — "Head IDC (Venkatesh Rajamanickam)", "Dean RnD (Shrikrishna V. Kulkarni)", "Head Aero"
    // when no name is on record.
    const whoOf = (c) => {
      const d = desig(c);
      const by = String(c.by || '').trim();
      if (d === 'PI' || d === 'Co-PI') return (by || d) + ' (' + d + ')';
      if (c.role === 'hod') {
        const hod = State.findRole ? State.findRole('hod') : null;
        const dept = p.dept || p.department || (hod && hod.dept) || '';
        const named = by && !/^head\b/i.test(by) ? by : '';
        return 'Head' + (dept ? ' ' + (UI.deptShort ? UI.deptShort(dept) : dept) : '') + (named ? ' (' + named + ')' : '');
      }
      if (!d) return by || 'Someone';
      if (!by || by.toLowerCase() === d.toLowerCase()) return d;
      return d + ' (' + by + ')';
    };
    return '<ol class="disc-posts">' + posts.map((c) => {
      // Date first, then who, then the text: 08 Nov 2026, 3:40 pm · Head IDC (Venkatesh Rajamanickam) · Approved.
      return '<li class="disc-post"><p class="disc-text">' + (whenOf(c) ? '<span class="disc-when">' + UI.escapeHtml(whenOf(c)) + '</span> ' : '') +
        '<span class="disc-who">' + UI.escapeHtml(whoOf(c)) + '</span> ' + UI.escapeHtml(c.text || '') + '</p>' +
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
    return MyIITB.State.sponsoredOhShares(totalOh, people, project.piDept || '', project.ddfParentPct);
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
    viewCurrency = project.currency || 'INR';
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
    const oldCard = sec.querySelector(':scope > .section-card > .record-head');
    if (oldCard) oldCard.parentElement.remove();
    sec.insertAdjacentHTML('afterbegin', html);
  }
  /** Section card (UI-50 / UI-51, 2026-12-04): a white card with its heading; empty inner -> no card. */
  function sectionCardHtml(title, inner) {
    if (!inner || !String(inner).trim()) return '';
    return '<div class="card-section section-card">' + (title ? '<h2 class="section-heading">' + MyIITB.UI.escapeHtml(title) + '</h2>' : '') + inner + '</div>';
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
        // "Approve without waiting for the MOU". Unticked: Approve in principle; ticked: Approve. Since 10 Dec (user, PRJ-29)
        // the tick is only recorded: both lead to "Waiting for MOU" and the project moves on once the MOU is Active.
        // Active wording (2026-11-24, user): the warning says what the Dean is doing and what follows; it changes with the tick.
        // F3 (user R4-1, 16 Dec wording): one line, the same with or without the tick.
        if (mouUnsigned) preButtons = '<p class="notice-line warn disc-mou-warn">The project becomes active once the MOU is signed.</p>' +
          '<label class="radio-option disc-nomou"><input type="checkbox" id="approveNoMou"> <span>Approve without waiting for the MOU</span></label>';
        // No ethics line above the buttons (sprint F3, user 15–16 Dec): ethics is not the Head's or the Dean's to act on;
        // where each clearance stands shows in the chain's Ethics row and the Ethics section.
        if (askOnly) notices.push('<div class="info-notice"><p>' + UI.escapeHtml((acc.name ? acc.name + ' · ' : '') + (acc.by || 'Dean R&D')) + ' approved this project' +
          (acc.at ? ' on ' + UI.escapeHtml(acc.at) : '') + '. It is active once the signed MOU is uploaded.</p></div>');
        // The auto-approval notice comes before the discussion (2026-11-24, user).
        else if (UI.autoApproveNotice) topNotices.push(UI.autoApproveNotice('This project', { resultLine: true }));
        placeholder = 'Remark or question';
        moves.push({ id: 'ask', label: 'Clarify', style: 'secondary', needsText: true, run: (t, picked) => { State.requestClarification(pid, picked, t); toList(); } });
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
        if (!(qq && !qq.answer)) moves.push({ id: 'ask', label: 'Clarify', style: 'secondary', needsText: true, run: (t) => { State.askCoPiQuestion(pid, t); location.reload(); } });
        moves.push({ id: 'decline', label: 'Reject', style: 'secondary', run: (t) => { State.decideCoPiInvite(pid, 'reject', t); location.href = (State.getSession() || {}).home || MyIITB.ROOT + 'home/copi/'; } });
        moves.push({ id: 'accept', label: 'Accept', style: 'primary', run: (t) => { State.decideCoPiInvite(pid, 'approve', t); location.href = MyIITB.ROOT + 'drona/?view=projects&focus=' + encodeURIComponent(pid); } }); // C4: the list, this row highlighted (PRJ-36, user R3-7)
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
            // Approve and Approve in principle: only the one the tick allows shows, so three buttons at most (UI-65).
            if (m.needsTick || m.noTick) b.hidden = m.needsTick ? !tick : tick;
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
        ? (Array.isArray(project.ethicsClearances) ? 'None of these' : 'I declare that the project does not involve any of the above')
        : (project.ethics || '—');
      // Clearance status line under the boxes the PI ticked (2026-11-24, user): what stands, the document once received,
      // the PI's declaration while it is still to come.
      const ethicsInfo = ethicsClearanceInfo(project);
      const ethicsType = Array.isArray(project.ethicsClearances) || project.ethicsSafety
        ? (ethicsLinesHtml(project) ? '<div class="detail-field span-2"><p class="d-label">Clearance status</p>' + ethicsLinesHtml(project) + '</div>' : '')
        : !ethicsInfo ? '' : '<div class="detail-field span-2"><p class="d-label">Clearance status</p><p class="d-value">' +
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

      // The standard-terms question opens the Agreement card, as on the form (PRJ-9, user 11 and 14 Dec).
      // Old records keep their Master / Specific label after the No.
      const stdTerms = isSeedLike || /standard/i.test(project.agreementType || '');
      const termsQaHtml = fieldHtml("Does this project follow IITB's standard terms and conditions?", stdTerms
        ? (isSeedLike ? 'Yes, this project follows ' : 'Yes, I agree to share ') + UI.docLinkHtml("IITB's standard terms and conditions", 'iitb.std-terms') /* B13 */ +
          (isSeedLike ? '.' : ' with the client.')
        : 'No, my project follows an agreement.' + (/^(master|specific)/i.test(project.agreementType || '') ? ' (' + UI.escapeHtml(project.agreementType) + ')' : ''));
      // Kept whenever an MOU is linked, even on standard terms (old seed records such as DRP/045 have one).
      const agreementBlock = (stdTerms && !project.mouRequired) ? '' : `
          ${field('Do you have an agreement signed or in process for the project?', mouRequiredAns)}
          ${fieldHtml('MOU status', mouStatusHtml)}
          ${linkedMouContactHtml(project)}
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
      const ethicsNewModel = Array.isArray(project.ethicsClearances) || !!project.ethicsSafety;
      const ethicsCardHtml = (ethicsNotRequired && !canDecide) ? '' : ethicsNewModel ? `
        <div class="card-section">
          <p class="d-label">Ethics and biosafety declaration</p>
          ${ethicsViewHtml(project)}
        </div>` : `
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
      // Section cards (UI-50, 2026-12-04): the same cards and headings as the New Project form - head + People, Project
      // details, Department and co-PIs, Client, Agreement (a separate agreement only), Ethics and Safety (user 11 Dec);
      // Budget stays #sec-financial. One page, no tabs.
      const qa = (inner) => '<div class="card-section"><div class="detail-grid view-qa project-qa">' + inner + '</div></div>';
      const anyCoPiNow = (project.coPiInvites || []).some((i) => !i.dropped && i.status !== 'rejected') || (project.coPis || []).length;
      // No Yes/No question since 2026-11-22: with no co-PI, View shows the PI's IRCC declaration instead.
      const declarationHtml = (isSeedLike || anyCoPiNow || !project.noCoPiDeclaration) ? ''
        : fieldSpan('Declaration', 'I declare that if I have to be away from the Institute for more than two months, I will make appropriate arrangements to run the project on schedule and inform IRCC in writing.');
      const headHtml = UI.recordHeadHtml({ ref: project.typeLabel || 'Project', code: project.code, title: project.title || 'Untitled project',
        person: project.pi ? 'PI · ' + project.pi + (project.dept ? ' · ' + project.dept : '') : '',
        status: recordStatusHtml('projects', project, (session.role === 'dean' && project.status === 'claim-funds') ? 'Active · awaiting funds' : '') +
          (project.status === 'dean-accepted' ? '<span class="status-warn">Approved and active once the signed MOU is uploaded</span>' : '') });
      overview.innerHTML =
        sectionCardHtml('', headHtml + '<div class="card-section">' + partnerInfoHtml + '</div>') +
        sectionCardHtml('Project details', qa(fieldSpan('Project scope', project.brief) + field('Submitted', project.submittedAt || '—')) +
          qa(field('Project duration', project.duration) + (/^(active|closed|complete)/.test(String(project.status || '')) ? field('End date', project.endDate) : '')) +
          (industryRequestText(project) ? qa(fieldSpan('Industry request', industryRequestText(project))) : '')) +
        sectionCardHtml('Department and co-PIs', qa(fieldSpan('In which department will this project run?', project.dept) + declarationHtml + coPiTeamBlock)) +
        (String(clientDetailsBlock || '').trim() ? sectionCardHtml(isSeedLike ? 'Client' : 'Clients', '<div class="card-section">' + clientDetailsBlock + '</div>') : '') +
        (researchPartnersViewHtml(project) ? sectionCardHtml('Research partners', '<div class="card-section">' + researchPartnersViewHtml(project) + '</div>') : '') +
        sectionCardHtml('Agreement', qa(termsQaHtml + agreementBlock)) +
        sectionCardHtml('Ethics and Safety', qa(field('Will there be a conflict of interest?', coiAns) + coiRemark) + ethicsCardHtml + facilitiesCardHtml);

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
  /* MOU page body (user, 2026-12-02 — MOU-15): Scope straight under the head (no Details title, no More details);
     what can still change sits in Terms after Versions. Purpose is in the head beside the tag. */
  const mouItem = (esc, label, val, cls, html) => '<div class="' + (cls || '') + '"><dt>' + esc(label) + '</dt><dd' + (html ? '' : ' title="' + esc(val || '') + '"') + '>' + (html ? val : esc(val || '—')) + '</dd></div>';
  /* Agreement details: only the Type of older records (Standard / Master / Specific). Scope moved into Terms
     (MOU-15, AJ 3 Dec, user 9 Dec), so newer records have no Agreement details card. */
  function mouScopeHtml(mou) {
    const esc = MyIITB.UI.escapeHtml;
    const modeOnly = mou.agreementMode === 'review' ? 'Review an agreement' : mou.agreementMode === 'create' ? 'Create an agreement' : '';
    // Kind of MOU on older records (2026-11-23): Standard / Master / Specific.
    const kind = mou.mouKind === 'master' ? 'Master' : mou.mouKind === 'specific' ? 'Specific'
      : (mou.mouKind === 'standalone' || mou.mouKind === 'standard') ? 'Standalone' : ''; // D2: old 'standard' reads as Standalone
    const type = mou.mouKind ? [modeOnly, kind].filter(Boolean).join(' · ') : '';
    return type ? '<div class="card-section mou-scope"><dl class="mou-dl">' + mouItem(esc, 'Type', type) + '</dl></div>' : '';
  }
  /* Dates on the Terms card: stored as labels ("9 Dec 2026"); older records may hold an ISO end date. */
  const MOU_DATE_OPTS = { day: 'numeric', month: 'short', year: 'numeric' };
  function mouDateIso(v) {
    const t = String(v || '').trim();
    if (!t || /not yet|—/i.test(t)) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const d = new Date(t.replace(/Sept/, 'Sep'));
    if (isNaN(d)) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function mouDateLabel(v) {
    const iso = mouDateIso(v);
    return iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-IN', MOU_DATE_OPTS) : String(v || '').trim();
  }
  /** What the Terms card shows (MOU-15): once the MOU team saved terms, their values; before that, older records read
   *  as they always did (term from the linked projects, the project's total). */
  function mouTermValues(mou) {
    const State = MyIITB.State;
    const D = MyIITB.MouDuration;
    const real = (v) => { const t = String(v == null ? '' : v).trim(); return t && t !== '—' && !/^not yet/i.test(t) ? t : ''; };
    const saved = !!mou.termsUpdatedAt;
    const projects = mouLinkedProjects(mou);
    const term = !saved && !mou.docType && State.mouTermFromProjects ? State.mouTermFromProjects(mou) : null;
    const parts = mou.durationParts || (mou.durationText && D ? D.read(mou.durationText) : null);
    const durText = saved || mou.docType ? real(mou.durationText) || real(mou.duration)
      : real(term && term.duration) || real(mou.duration) || real(mou.validity);
    const total = (p) => State.projectFinalTotal(p);
    const outlay = saved || mou.docType ? real(mou.outlay) || real(mou.financialOutlay)
      : real(mou.financialOutlay) || real(projects[0] ? total(projects[0]) : '');
    return {
      scope: real(mou.purpose),
      durText,
      duration: (saved || mou.docType) && parts && D ? D.words(parts) : durText,
      outlay: outlay.replace(/^₹\s*/, ''),
      signingDate: real(mou.signingDate),
      effectiveDate: real(mou.effectiveDate),
      endDate: saved || mou.docType ? real(mou.endDate) : real(term && term.endLabel) || real(mou.endDate),
      conf: real(mou.confidentialitySurvival)
    };
  }
  /* Terms (MOU-15, AJ 3 Dec, user 9 Dec): what is not fixed until signing. The MOU team fills it — any item can stay
     empty until then — with inputs and Save terms on every open status and on Active (not Abandoned or Rejected);
     everyone else reads it, "—" when empty. More projects can link stays the MOU team's radios. */
  function mouTermsHtml(mou, session) {
    const State = MyIITB.State;
    const esc = MyIITB.UI.escapeHtml;
    const t = mouTermValues(mou);
    const st = String(mou.status || '');
    const yes = !!mou.openToMoreProjects;
    const moreRadios = '<span class="radio-group mou-dl-radios"><label class="radio-option"><input type="radio" name="mouOpenMore" value="yes"' + (yes ? ' checked' : '') + '> <span>Yes</span></label><label class="radio-option"><input type="radio" name="mouOpenMore" value="no"' + (yes ? '' : ' checked') + '> <span>No</span></label></span>';
    const signed = /^active/i.test(st) || State.mouStage(mou) === 'signed';
    const staff = (mou.staffPositions || []).map((c) => c.allowed + ' × ' + (c.title || c.grade) + ' (' + c.grade + ')').join(', ');
    const editable = session.role === 'mou' && !/abandon|reject|withdrawn|dormant|closed/i.test(st);
    // Layout (MOU-15, user 10 Dec), one line each: Scope · Effective date + Signing date · Duration + Valid until ·
    // (Total financial outlay) · Confidentiality survival · More projects can link · Project staff clause (only if any).
    // A grey hint under each date.
    const hint = (key) => MOU_TERM_HINT[key] ? '<p class="hint mou-term-hint">' + esc(MOU_TERM_HINT[key]) + '</p>' : '';
    if (editable) {
      const v = (x) => esc(x || '');
      const field = (id, label, input, extra) => '<div class="form-field"><label for="' + id + '">' + esc(label) + '</label>' + input + (extra || '') + '</div>';
      const date = (id, val) => '<input class="field-input" type="date" id="' + id + '" value="' + v(mouDateIso(val)) + '">';
      return '<div class="card-section mou-terms mou-terms-edit" data-mou-terms="' + esc(mou.id || mou.code) + '"><h2 class="mou-block-title">Terms</h2>' +
        field('mouTermScope', 'Scope of agreement', '<input class="field-input" type="text" id="mouTermScope" value="' + v(t.scope) + '" placeholder="What the agreement covers: objectives, deliverables or the collaboration" autocomplete="off">') +
        '<div class="form-row form-row-3">' +
          field('mouTermEffective', 'Effective date', date('mouTermEffective', t.effectiveDate), hint('effective')) +
          field('mouTermSigning', 'Signing date', date('mouTermSigning', t.signingDate), hint('signing')) +
        '</div><div class="form-row form-row-3">' +
          field('mouTermDuration', 'Duration', '<input class="field-input" type="text" id="mouTermDuration" value="' + v(t.durText) + '" placeholder="e.g. 5 years, 6 months or 20 days" autocomplete="off">',
            '<span class="hint" id="mouTermDurRead" hidden></span>' + hint('duration')) +
          field('mouTermEnd', 'Valid until', date('mouTermEnd', t.endDate), hint('end')) +
        '</div><div class="form-row form-row-3">' +
          field('mouTermOutlay', 'Total financial outlay (INR)', '<input class="field-input amount-input" type="text" inputmode="numeric" id="mouTermOutlay" value="' + v(t.outlay) + '" placeholder="e.g. 25,00,000">') +
        '</div><div class="form-row form-row-3">' +
          field('mouTermConf', 'Confidentiality survival', '<input class="field-input" type="text" id="mouTermConf" value="' + v(t.conf) + '" placeholder="e.g. 3 years after expiry">', hint('conf')) +
        '</div><div class="form-row">' +
          '<div class="form-field"><label>More projects can link</label>' + moreRadios + '</div>' +
        '</div>' + (staff ? '<div class="form-row"><div class="form-field"><label>Project staff clause</label><p class="ro-value">' + esc(staff) + '</p></div></div>' : '') +
        '<div class="todo-actions mou-terms-actions"><button type="button" class="btn-accept" data-mou-terms-save>Save terms</button></div></div>';
    }
    const outlay = t.outlay ? '₹' + t.outlay : '';
    const item = (label, val, cls, key) => '<div class="' + (cls || '') + '"><dt>' + esc(label) + '</dt><dd title="' + esc(val || '') + '">' + esc(val || '—') + '</dd>' + hint(key) + '</div>';
    return '<div class="card-section mou-terms"><h2 class="mou-block-title">Terms</h2>' +
      '<dl class="mou-dl">' + mouItem(esc, 'Scope of agreement', t.scope || '—', 'full') + '</dl>' +
      '<dl class="mou-dl mou-dl-3">' +
        item('Effective date', mouDateLabel(t.effectiveDate) || '—', t.effectiveDate ? 'mono' : '', 'effective') +
        item('Signing date', mouDateLabel(t.signingDate) || '—', t.signingDate ? 'mono' : '', 'signing') +
      '</dl><dl class="mou-dl mou-dl-3">' +
        item('Duration', t.duration || '—', '', 'duration') +
        item('Valid until', mouDateLabel(t.endDate) || '—', t.endDate ? 'mono' : '', 'end') +
      '</dl><dl class="mou-dl mou-dl-3">' + item('Total financial outlay', outlay || '—', outlay ? 'mono' : '') +
      '</dl><dl class="mou-dl mou-dl-3">' + item('Confidentiality survival', t.conf || '—', '', 'conf') +
      '</dl><dl class="mou-dl mou-dl-3">' + item('More projects can link', yes ? 'Yes' : 'No') + '</dl>' +
      (staff ? '<dl class="mou-dl">' + mouItem(esc, 'Project staff clause', staff, 'span3') + '</dl>' : '') +
      (signed ? '' : '<p class="hint dates-note">The MOU team fills in the dates and confirms the figures at signing.</p>') + '</div>';
  }
  /* What each date in Terms means (MOU-15, user 10 Dec). */
  const MOU_TERM_HINT = {
    signing: 'Day the last party signs.',
    duration: 'How long the agreement runs, from the effective date.',
    end: 'Effective date + duration; the last day the agreement is in force.',
    effective: 'Day the terms start to apply; often the signing date, but the agreement can name another.',
    conf: 'How long confidentiality still binds after the agreement ends.'
  };
  /* Additional documents: a line under Versions, only if there are any. */
  function mouDocsHtml(mou) {
    const UI = MyIITB.UI;
    const docs = (mou.supportingDocs || []).filter(Boolean);
    return docs.length ? '<div class="card-section mou-docs"><p class="cell-meta">Additional documents · ' +
      docs.map((d, i) => UI.docLinkHtml(d, 'mou.' + (mou.id || mou.code) + '.doc' + (i + 1))).join(', ') + '</p></div>' : '';
  }
  /* MOU page head, every MOU record (user, 2026-12-02 — mou-flow.md MOU-15): the master agreement as the reference line
     ("Under / Amends <code> · party", only when there is one); the agreement's own code as the title (grey while
     provisional) with the kind tag after it; the linked project (code · title) as the meta line. PI and party are
     not repeated here — the Parties block shows them. */
  const MOU_DOC_LABEL = { mou: 'MOU', nda: 'NDA', agreement: 'Agreement', amendment: 'Amendment' };
  function mouHeadHtml(mou, statusHtml) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const esc = UI.escapeHtml;
    const pending = !!mou.codePending || !mou.code || /^MOU\/NEW\//.test(mou.code);
    const tag = mou.mouCategory === 'Any Other' ? (mou.mouCategoryOther || 'Any Other')
      : (mou.mouCategory || (mou.mouType && !/^mous?$/i.test(mou.mouType) ? mou.mouType : '') || MOU_DOC_LABEL[mou.docType] || 'MOU');
    const purposeRaw = mou.mouPurpose === 'Any Other' ? (mou.mouPurposeOther || 'Any Other') : (mou.mouPurpose || mou.category || '');
    const purpose = purposeRaw && purposeRaw !== '—' && purposeRaw !== tag ? purposeRaw : '';
    const parentCode = mou.parentCode || mou.linkedMouCode || (mou.mouKind === 'specific' ? mou.masterMouCode : '') || '';
    const parent = parentCode ? (State.findById('mous', mou.linkedMouId || parentCode) ||
      (State.list('mous') || []).find((m) => m.code === parentCode) || null) : null;
    const parLine = parentCode ? `<p class="record-head-ref mou-head-parent">${mou.docType === 'amendment' ? 'Amends' : 'Under'} ` +
      (parent ? `<a class="project-name-link mono" href="${MyIITB.ROOT}drona/mous/?type=mou&id=${encodeURIComponent(parent.id || parent.code)}">${esc(parentCode)}</a>` : `<span class="mono">${esc(parentCode)}</span>`) +
      (parent && parent.party ? ' · ' + esc(parent.party) : '') + '</p>' : '';
    const projects = mouLinkedProjects(mou);
    const proj = projects[0] || (mou.projectCode ? { code: mou.projectCode, title: mou.projectTitle || '' } : null);
    const projLine = proj ? '<p class="record-head-sub">' +
      (proj.id ? `<a class="project-name-link mono" href="${MyIITB.ROOT}drona/projects/?id=${encodeURIComponent(proj.id)}" data-open-linked-project="${esc(proj.id)}">${esc(proj.code || proj.id)}</a>` : `<span class="mono">${esc(proj.code)}</span>`) +
      (proj.title ? ' · ' + esc(proj.title) : '') + (projects.length > 1 ? ` · + ${projects.length - 1} more` : '') + '</p>' : '';
    const code = pending ? `<span class="mono code-pending" title="Provisional — the MOU team confirms the code">${esc(mou.code || '')}</span>` : `<span class="mono">${esc(mou.code || '')}</span>`;
    return '<div class="record-head mou-doc-head"><div class="record-head-text">' + parLine +
      `<h2 class="record-head-title mou-head-code">${code} <span class="type-chip mou-tag">${esc(tag)}</span>${purpose ? `<span class="mou-head-purpose">${esc(purpose)}</span>` : ''}</h2>` + projLine +
      '</div>' + (statusHtml ? '<div class="record-head-status">' + statusHtml + '</div>' : '') + '</div>';
  }

  /* People as compact blocks, not a table (AJ review 20 Nov): no Email / Phone labels; landline as its last 4 digits.
     Contact cards only since E1 (user R1-11): the chain is its own card at the top (mouChainHtml). */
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
    // A separate MOU contact only beside a project contact; with no project the typed contact is the client contact (2026-12-01).
    const own = lp.code && mou.mouContact && mou.mouContactSame === false && mou.mouContact.name ? mou.mouContact : null;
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
    // Address and country since 2026-12-01 (MOU-8); older records have neither.
    const where = (a, c) => [String(a || '').replace(/\s*\n\s*/g, ', '), c || ''].filter(Boolean).join(' · ');
    party.push({ ref: 'Party' + (mou.partyType ? ' · ' + mou.partyType : ''), name: mou.party, state: clientState,
      title: others.length ? others.join(', ') : '', lines: [where(mou.partyAddress, mou.partyCountry), others.length && !(mou.otherPartyDetails || []).length ? '+ ' + others.length + ' more ' + (others.length === 1 ? 'party' : 'parties') : ''] });
    // Legal contacts (MOU-8, AJ 3 Dec, user 9 Dec): one card each on records from the new form; older records keep
    // "Client contact" (and "Project contact" + "MOU contact" when the MOU named its own).
    const legal = Array.isArray(mou.legalContacts) ? mou.legalContacts.filter((c) => c && c.name) : [];
    if (legal.length) {
      legal.forEach((c) => party.push({ ref: 'Legal contact', name: c.name, lines: [clean(c.designation), clean(c.email), { t: clean(c.phone), mono: true }] }));
    } else {
      party.push({ ref: own ? 'Project contact' : 'Client contact', name: projName || '—', lines: [projMail, { t: projPhone, mono: true }] });
      if (own) party.push({ ref: 'MOU contact', name: own.name, lines: [own.designation, own.email, { t: own.phone, mono: true }] });
    }
    // Party 2+ with type and contact (New MOU since 2026-12-01, MOU-8): one card each; older records keep the '+ N more' line.
    const details = Array.isArray(mou.otherPartyDetails) ? mou.otherPartyDetails.filter((o) => o && o.name) : [];
    details.forEach((o, i) => party.push({ ref: 'Party ' + (i + 2) + (o.type ? ' · ' + o.type : ''), name: o.name, state: clientState,
      lines: [where(o.address, o.country), o.contactName ? o.contactName + (o.contactDesignation ? ', ' + o.contactDesignation : '') : '', o.contactEmail, { t: o.contactPhone, mono: true }] }));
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
    // Parties as an accordion (user, 2026-12-02): closed by default, names on one line, so Versions shows on the first
    // screen. Open when the MOU team still has to assign it (the Assign control is inside).
    const names = [...iitb, ...party].map((p) => p && p.name).filter((n) => n && n !== '—');
    return `<details class="card-section mou-people-sec mou-parties-acc"${assign && !mem.name ? ' open' : ''}>
      <summary><h2 class="mou-block-title">Parties</h2><span class="mou-parties-sum">${esc(names.join(' · '))}</span>
        <svg class="mou-acc-chev" aria-hidden="true"><use href="#icon-chevron-down"></use></svg></summary>
      ${UI.partyCardsHtml([iitb, party])}${assign}</details>`;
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
    const isTeam = session.role === 'mou';
    const rows = versions.slice().reverse().map((v) => {
      const up = v.uploadedBy || v.by || '';
      const upRole = desig(v.uploadedRole, v.uploadedBy ? '' : v.byRole);
      // "No, use an IITB template" on the project form (MOU-18, PRJ-10, user 9 Dec): Version 1 is "Draft initiated", no
      // file — the PI holds it until he uploads the draft. Older records: sent to the client on a template.
      const initiated = v.kind === 'initiated';
      // Sent to the MOU team (MOU-18, 10 Dec): the person's name only when it went to the member the MOU is assigned to;
      // otherwise "MOU team" (older rows stored the default member while still unassigned).
      const member = (mou.mouMember && mou.mouMember.name) || '';
      const sentTo = v.withRole === 'mou' && v.withName !== member ? 'MOU team' : v.withName;
      const meta = initiated ? ['Initiated by ' + (v.by || '—'), v.withRole === 'pi' ? 'Draft to upload' : sentTo ? 'Sent to ' + sentTo : ''].filter(Boolean).join(' · ')
        : [v.by ? 'Drafted by ' + v.by : '', sentTo && v.kind !== 'signed' ? 'Sent to ' + sentTo : ''].filter(Boolean).join(' · ');
      // IITB template (MOU-20, user 11 Dec): the MOU team ticks "This document is not on the IITB template" on the latest
      // version; everyone else sees "Not on the IITB template" when ticked, nothing otherwise. Older records: their 'no'.
      const notTpl = v.iitbTemplate === 'no' || (mou.docType && v.n === 1 && !v.iitbTemplate && mou.iitbTemplate === 'no');
      const tplTick = isTeam && !initiated && v.n === versions.length && ['signed', 'dean-signed', 'client-signed'].indexOf(v.kind) === -1;
      const iitbLine = initiated || tplTick || !notTpl ? '' : 'Not on the IITB template';
      return `<tr class="${v.kind && v.kind !== 'draft' && !initiated ? 'is-key' : ''}">
        <td class="version-file-cell"><p class="cell-meta cell-ref">Version ${v.n}</p>
          <p class="cell-primary">${initiated ? 'Draft initiated' : v.file ? UI.docLinkHtml(v.file, 'mou.' + (mou.id || mou.code) + '.' + v.n)
            : v.template ? UI.docLinkHtml(v.template + ' · IITB', 'iitb.std-terms') /* IITB template picked on New MOU (MOU-9) */
            : v.licensingTemplate ? '<span class="cell-meta">Licensing team\'s template (to come)</span>'
            : v.noTemplate ? '<span class="cell-meta">No template picked</span>' : '—'}${kindTag(v.kind)}</p>
          ${meta ? '<p class="cell-meta" title="' + esc(meta) + '">' + esc(meta) + '</p>' : ''}
          ${iitbLine ? '<p class="cell-meta">' + esc(iitbLine) + '</p>' : ''}
          ${tplTick ? '<label class="radio-option version-tpl-tick"><input type="checkbox" data-version-tpl-tick="' + v.n + '"' + (notTpl ? ' checked' : '') + '> <span>This document is not on the IITB template</span></label>' : ''}</td>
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
    const shortName = (p) => p.role === 'pi' ? 'PI' : p.role === 'mou' ? 'MOU team' : p.role === 'dean' ? 'Dean R&D' : p.name;
    const me = String(session.name || '').toLowerCase();
    const mine = (people.find((p) => p.role === 'copi' && session.role === 'copi' && String(p.name).toLowerCase() === me) ||
      people.find((p) => p.role === (session.role === 'copi' ? 'pi' : session.role)) || people[0] || {}).key;
    // The first draft after "Draft initiated" (PRJ-10, user 9 Dec) is the party's, never the PI's: Drafted by starts at the client.
    const firstDraft = versions.length === 1 && versions[0].kind === 'initiated';
    const draftedDefault = firstDraft ? ((people.find((p) => p.role === 'client') || {}).key || mine) : mine;
    const lineHtml = (name, label, chosen) => {
      const id = 'version' + name;
      // Drafted by is the PI's only: the clients and "You" — never co-PIs or Dean R&D (MOU-20, user 15 Dec).
      const people = allPeople.filter((p) => p.role === 'client' || (p.role === 'pi' && p.key === mine));
      const short = (p) => !isTeam && p.key === mine ? 'You' : shortName(p);
      if (people.length > 6) {
        return `<div class="version-line"><label class="version-line-label" for="${id}">${label}</label>
          <select class="field-select" id="${id}" name="${id}">${people.map((p) => `<option value="${esc(p.key)}"${p.key === chosen ? ' selected' : ''}>${esc(p.label === p.name || p.role === 'dean' ? p.name : p.label + ' · ' + p.name)}</option>`).join('')}</select></div>`;
      }
      return `<div class="version-line" role="radiogroup" aria-label="${label}"><span class="version-line-label">${label}</span>
        <div class="radio-group">${people.map((p) => `<label class="radio-option" title="${esc(p.label + ' · ' + p.name)}"><input type="radio" name="${id}" value="${esc(p.key)}"${p.key === chosen ? ' checked' : ''}> <span>${esc(short(p))}</span></label>`).join('')}</div></div>`;
    };
    // Upload row (MOU-20, AJ 3 Dec, user 9–10 Dec): no Send to. An MOU team upload goes to the PI, unless the final
    // agreed version is ticked or a signature is marked; a PI / delegate upload goes to the MOU team (a Draft stays).
    // Only the MOU team ticks the final agreed version and marks signatures: the Dean signs on paper, the MOU team
    // uploads the copy he signed ("Signed by Dean R&D") and then the client's ("Signed by all parties").
    const addRows = canAdd ? `
        <tr class="version-upload-row" data-version-drop>
          <td><p class="cell-meta cell-ref">Version ${versions.length + 1}</p>
            <div class="file-upload-control version-upload" data-version-dropzone>
              <span class="file-name" data-version-file>${stage === 'signed' ? 'Upload the copy signed by all parties' : 'Upload the new version'}</span>
              <button class="file-upload-btn" type="button" data-version-pick><svg aria-hidden="true"><use href="#icon-upload"></use></svg>Upload</button>
            </div>
          </td>
          <td class="version-comment-input">${/* Inline edit (2026-11-24, user): the file and its comment sit on one line, like the rows
               below (File · Comment); the radios and the rest open under it. */ ''}<p class="cell-meta cell-ref">Comment</p><textarea class="field-textarea" id="versionComment" rows="3" aria-label="Comment" placeholder="What changed in this version"></textarea></td>
        </tr>
        <tr class="version-form-row" data-version-form hidden>
          <td colspan="2">
            <div class="version-add" data-version-people="${esc(JSON.stringify(people.map((p) => ({ key: p.key, role: p.role }))))}">
              ${/* The MOU team gets no Drafted by: its uploads are always drafted by the MOU team (MOU-20, user 15 Dec). */
                isTeam ? '<input type="radio" name="versionDrafted" value="mou" checked hidden>' : lineHtml('Drafted', 'Drafted by', draftedDefault)}
              ${/* The MOU team marks its own upload (MOU-20, user 11 Dec); not on signed copies. */ ''}
              ${isTeam && stage !== 'dean' && stage !== 'signed' ? '<label class="radio-option version-check"><input type="checkbox" id="versionNotTpl"> <span>This document is not on the IITB template</span></label>' : ''}

              ${isTeam && stage !== 'dean' && stage !== 'signed' ? '<label class="radio-option version-check" data-version-agreed><input type="checkbox" id="versionAgreed"> <span>Final agreed version — ready for signatures</span></label>' : ''}
              ${/* E8 (AJ review, 2026-11-24): signing is one radio group, shown once the final version is agreed — either
                   side can sign first; nothing appears out of nowhere. */ ''}
              ${isTeam && (stage === 'dean' || stage === 'signed') ? `<div class="version-line" role="radiogroup" aria-label="Signatures" data-version-signs><span class="version-line-label">Signatures</span>
                <div class="radio-group version-sign-group">
                  <label class="radio-option"><input type="radio" name="versionSign" value="" checked> <span>Not signed yet</span></label>
                  ${(mou.signedBy || {}).dean ? '' : '<label class="radio-option"><input type="radio" name="versionSign" value="dean"> <span>Signed by Dean R&amp;D on behalf of IIT Bombay</span></label>'}
                  ${(mou.signedBy || {}).client ? '' : '<label class="radio-option"><input type="radio" name="versionSign" value="client"> <span>Signed by the other parties</span></label>'}
                  <label class="radio-option"><input type="radio" name="versionSign" value="all"> <span>Signed by all parties</span></label>
                </div>
              </div>` : ''}
              ${isTeam && stage === 'signed' ? '<p class="list-sub version-note">' + ((mou.signedBy || {}).client && !(mou.signedBy || {}).dean ? 'The client signed' : 'Dean R&amp;D signed') + ' on ' + esc(mou.signingDate || '—') + '. When the other side signs, or this copy is signed by all parties, the MOU becomes Active.</p>' : ''}
              <div class="todo-actions">
                <button type="button" class="btn-outline" data-version-cancel>Cancel</button>
                <button type="button" class="btn-accept" data-version-save>Upload</button>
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
      const comment = root.querySelector('#versionComment');
      const agreedBox = form.querySelector('#versionAgreed');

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
      const initial = { drafted: val('versionDrafted') };
      const sync = () => {}; // no Send to (MOU-20, user 10 Dec): the engine decides who has it next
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
        const notTplBox = form.querySelector('#versionNotTpl');
        if (notTplBox) notTplBox.checked = false;
        setVal('versionDrafted', initial.drafted);
        form.hidden = true;
      });
      form.querySelector('[data-version-save]').addEventListener('click', () => {
        // Stamped at the moment of saving (prototype date + clock time) — no date field (A5, 2026-11-24).
        const dt = new Date(State.attendanceTodayKey() + 'T' + new Date().toTimeString().slice(0, 5));
        const at = dt && !isNaN(dt) ? dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
          dt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }) : '';
        State.addMouVersion(id, { file, comment: comment.value.trim(), at,
          drafted: val('versionDrafted'), iitbTemplate: (form.querySelector('#versionNotTpl') || {}).checked ? 'no' : '',
          deanSigned: val('versionSign') === 'dean', clientSigned: val('versionSign') === 'client',
          agreed: !!(agreedBox && agreedBox.checked), final: val('versionSign') === 'all' });
        location.reload();
      });
    }
    // The MOU team's IITB-template tick on the latest version (MOU-20): saved at once, no reload.
    root.querySelectorAll('[data-version-tpl-tick]').forEach((b) => b.addEventListener('change', () => {
      State.setMouVersionTemplate(id, Number(b.dataset.versionTplTick), b.checked ? 'no' : 'yes');
    }));
    // Saved at once, without a reload, so terms typed on the Terms card are not lost.
    root.querySelectorAll('input[name="mouOpenMore"]').forEach((r) => r.addEventListener('change', () => {
      State.setMouOpenToMore(id, r.value === 'yes' && r.checked);
    }));
    // Terms (MOU-15, user 9 Dec): the MOU team saves scope, duration, outlay, dates and confidentiality survival.
    const terms = root.querySelector('[data-mou-terms]');
    if (terms) {
      const D = MyIITB.MouDuration;
      const $t = (sel) => terms.querySelector(sel);
      const durEl = $t('#mouTermDuration');
      const readEl = $t('#mouTermDurRead');
      const syncDur = () => {
        const r = D ? D.read(durEl.value) : '';
        durEl.classList.toggle('field-invalid', r === null);
        const text = r === null ? 'Enter a number with years, months or days, e.g. 3 years.'
          : r && D.words(r) !== durEl.value.trim().toLowerCase() ? '= ' + D.words(r) : '';
        readEl.textContent = text;
        readEl.hidden = !text;
      };
      durEl.addEventListener('input', syncDur);
      syncDur();
      // Indian digit grouping as you type (as New MOU did): 2500000 → 25,00,000.
      const inr = (digits) => {
        digits = String(digits).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        if (digits.length <= 3) return digits;
        return digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + digits.slice(-3);
      };
      const outlayEl = $t('#mouTermOutlay');
      outlayEl.addEventListener('input', () => { outlayEl.value = inr(outlayEl.value); });
      if (/^[\d,\s]+$/.test(outlayEl.value)) outlayEl.value = inr(outlayEl.value);
      const label = (sel) => { const v = $t(sel).value; return v ? mouDateLabel(v) : ''; };
      // Valid until = effective date + duration − 1 day (MOU-15, user 10 Dec), filled while it is empty or still the
      // last worked-out value; the MOU team can overwrite it.
      const effEl = $t('#mouTermEffective');
      const endEl = $t('#mouTermEnd');
      let autoEnd = '';
      const fillEnd = () => {
        const r = D && durEl.value.trim() ? D.read(durEl.value) : null;
        if (!effEl.value || !r) return;
        const d = new Date(effEl.value + 'T12:00:00');
        d.setFullYear(d.getFullYear() + r.y);
        d.setMonth(d.getMonth() + r.m);
        d.setDate(d.getDate() + r.d - 1);
        const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (!endEl.value || endEl.value === autoEnd) { endEl.value = iso; autoEnd = iso; }
      };
      effEl.addEventListener('change', fillEnd);
      durEl.addEventListener('input', fillEnd);
      fillEnd();
      $t('[data-mou-terms-save]').addEventListener('click', () => {
        const text = durEl.value.trim();
        const parts = text && D ? D.read(text) : null;
        State.saveMouTerms(id, {
          scope: $t('#mouTermScope').value,
          durationText: text, durationParts: parts || null, duration: parts ? D.words(parts) : text,
          outlay: outlayEl.value,
          signingDate: label('#mouTermSigning'),
          effectiveDate: label('#mouTermEffective'),
          endDate: label('#mouTermEnd'),
          confidentialitySurvival: $t('#mouTermConf').value
        });
        location.reload();
      });
    }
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

      // One head for every MOU record (2026-12-02, MOU-15): master · code + kind tag · project.
      mountRecordHead(root, mouHeadHtml(record, recordStatusHtml('mous', record)));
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
        // Section cards (UI-50, 2026-12-04): Agreement details · Parties · Documents, as on the New MOU form; Terms after
        // Versions (MOU-15). The head is its own card. Dean help and remarks follow in their own cards.
        // The linked project's approval chain (MOU-16, user 15 Dec): the same strip as the project page, so co-PI /
        // Head / Dean approvals show here too.
        // E1: the chain first, under the header (the Project approval card folds into it).
        body.innerHTML = sectionCardHtml('', mouChainHtml(record)) +
          sectionCardHtml('Agreement details', mouScopeHtml(record)) +
          sectionCardHtml('', mouPeopleBlocksHtml(record)) +
          sectionCardHtml('Documents', mouVersionsHtml(record, session) + mouDocsHtml(record)) +
          sectionCardHtml('', mouTermsHtml(record, session)) +
          sectionCardHtml('', remarksBlock ? '<div class="card-section"><div class="detail-grid view-qa project-qa">' + remarksBlock + '</div></div>' : '');
        (function toCards() {
          const sec = root.querySelector('#sec-details');
          if (!sec) return;
          sec.classList.add('form-card', 'form-cards');
          body.classList.add('cards-pass');
          const head = sec.querySelector(':scope > .record-head');
          if (head && !head.parentElement.classList.contains('section-card')) {
            const card = document.createElement('div');
            card.className = 'card-section section-card';
            head.replaceWith(card);
            card.appendChild(head);
          }
        })();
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
            return `<button type="button" class="${cls}" data-mou-act="${UI.escapeHtml(a.action)}" data-id="${mid}" data-remarks-required="${a.remarksRequired ? '1' : '0'}"${a.disabled ? ' disabled' : ''}>${UI.escapeHtml(a.label)}</button>`;
          }).join('');
          // Submit the Draft (MOU-1, user 10 Dec): an optional note to the MOU team; the button waits for the client's draft.
          const submitting = actions.some((a) => a.action === 'submitDraft');
          const hints = actions.filter((a) => a.hint).map((a) => '<p class="list-sub">' + UI.escapeHtml(a.hint) + '</p>').join('');
          const showAuto = false; // MOUs move by who has them and a paper signature — no auto-approval (2026-11-16)
          actionsMount.innerHTML = `
            ${showAuto && UI.autoApproveNotice ? UI.autoApproveNotice('This MOU') : ''}
            <div class="form-field">
              <label for="decision-remarks">${submitting ? 'Note to the MOU team (optional)' : 'Remarks'}</label>
              <textarea id="decision-remarks" class="field-textarea" rows="3" placeholder="${submitting ? 'Anything the MOU team should know' : session.role === 'mou' ? 'Needed to mark it abandoned or reject it.' : 'Needed to return it or reply.'}"></textarea>
            </div>
            ${hints}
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
              if (act === 'submitDraft') { location.reload(); return; }
              // The Dean has no MOU actions (MOU-22, user 9 Dec): he signs on paper; the MOU team uploads the copies.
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

  /** E1 (user R1-11, UI-42, MOU-16): the MOU page's chain, at the top. While its project is still in approval, the
      project's chain (Project, then its Agreement); otherwise the agreement's own row, as on New MOU: PI → co-PIs →
      MOU team → Dean R&D (signs) → the party (signs). */
  function mouChainHtml(mou) {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const lp = mouLinkedProjects(mou)[0];
    if (lp && lp.code && !/^(dean-accepted|claim-funds|active|closed|complete|rejected|withdrawn)/.test(String(lp.status || ''))) {
      return projectChainHtml(lp);
    }
    const st = String(mou.status || '');
    const ended = /rejected|abandon|withdrawn/i.test(st);
    const done = /active|closed|dormant|expired/i.test(st) && !ended;
    const pw = String(mou.pendingWith || 'mou');
    const mem = mou.mouMember || {};
    const dean = (State.findRole && State.findRole('dean')) || {};
    const coPis = (State.mouStakeholders ? State.mouStakeholders(mou) : []).filter((x) => x.role === 'copi');
    const signed = mou.signedBy || {};
    const sentBack = !ended && !done && /^(pi|copi|client)$/.test(pw) && !signed.dean && !!mou.submittedAt && !/^draft/i.test(st);
    const stages = [{ key: 'pi', label: 'PI', people: [{ name: mou.pi || 'PI' }], word: 'Submitted' }];
    if (coPis.length) stages.push({ key: 'copi', label: coPis.length > 1 ? 'Co-PIs' : 'Co-PI', people: coPis.map((c) => ({ name: c.name })) });
    stages.push({ key: 'mou', label: 'MOU team', people: mem.name ? [{ name: mem.name }] : [], word: 'Reviewed' });
    stages.push({ key: 'dean', label: 'Dean R&D', people: [{ name: dean.name || 'Dean R&D' }], word: 'Signed', note: 'Signs' });
    stages.push({ key: 'client', label: 'Party', people: [{ name: mou.party || 'The party' }], word: 'Signed', note: 'Signs' });
    const at = (k) => stages.findIndex((x) => x.key === k);
    let cur = done ? stages.length : sentBack || pw === 'legal' ? at('mou') : at(pw) >= 0 ? at(pw) : at('mou');
    if (!done && signed.dean && pw !== 'client') cur = at('client');
    const here = /abandon|withdrawn/i.test(st) ? 'stopped' : ended ? 'rejected' : sentBack ? 'returned' : 'current';
    const list = stages.map((x, i) => {
      const state = i < cur || (x.key === 'client' && signed.client && !ended) ? 'done' : i === cur ? here : 'toCome';
      return { label: x.label, people: x.people, state,
        status: state === 'done' ? x.word : state === 'stopped' ? (/abandon/i.test(st) ? 'Abandoned' : 'Withdrawn') : state === 'returned' ? (pw === 'client' ? 'With the client' : 'Sent back to the PI') : '',
        when: /^(current|returned)$/.test(state) && mou.withSince ? 'since ' + mou.withSince : '', note: state === 'toCome' ? x.note : '' };
    });
    return UI.approvalChainHtml({ label: 'Who approves and signs this agreement',
      chains: [{ title: mou.mouType || 'Agreement', stages: ended ? list.slice(0, cur + 1) : list }] });
  }

  /** The project's approval strip alone, for other forms (New MOU linked to a project, PRJ-10 / MOU-6, 2026-12-08). */
  function projectChainHtml(project) {
    const coPis = (Array.isArray(project.coPiInvites) ? project.coPiInvites : [])
      .filter((i) => i.status !== 'rejected' || (!i.dropped && project.status === 'copi-declined'));
    return projectPeopleBlocksHtml(project, coPis, null).replace(/^<h2[^>]*>People<\/h2>/, '');
  }
  MyIITB.Detail = {
    projectChainHtml,
    renderProjectDetail,
    renderProject: renderProjectDetail,
    renderGenericDetail,
    field
  };
})(window);
