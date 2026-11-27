/**
 * Prototype V3 — newMouForm.js
 * New MOU in three boxes (2026-11-23, user sketch + AJ review 20 Nov + MOU team talk 20 Nov):
 *   1 Type of MOU — project link · Type (Create / Review an agreement) · co-PIs · Drona's Purpose and Category
 *     ("Any Other" opens a box beside it) · scope · duration / end date / outlay (editable, can wait) · more projects?
 *   2 Party — name, type, the project contact as a card (top right), the MOU contact ("Same as project contact"),
 *     other parties.
 *   3 Documents — Review an agreement: the client's draft (required, becomes Version 1) + comment;
 *     supporting documents either way.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function boot() {
    return MyIITB.MockData.boot().then((state) => {
  MyIITB.Chrome.applyHeader();
  MyIITB.Chrome.bindHubNav('mous');
  const UI = MyIITB.UI;
  const State = MyIITB.State;
  const esc = UI.escapeHtml;
  const $ = (id) => document.getElementById(id);
  const session = State.getSession() || {};
  const castPi = (state.cast && state.cast.pi) || {};
  const piCode = session.code || castPi.code || '';
  const piName = session.name || castPi.name || 'PI';
  const piDept = session.dept || castPi.dept || '';
  const guide = piCode
    ? '(' + piCode + ') ' + piName + (piDept ? ' · ' + piDept : '')
    : piName;

  /* ---------- Box 1: term ---------- */
  function fillSelect(el, count, unit, selected) {
    el.innerHTML = '';
    for (let i = 0; i <= count; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = unit === 'Year'
        ? (i === 1 ? '1 Year' : i + ' Years')
        : unit === 'Month'
          ? (i === 1 ? '1 Month' : i + ' Months')
          : (i === 1 ? '1 Day' : i + ' Days');
      if (i === selected) opt.selected = true;
      el.appendChild(opt);
    }
  }
  fillSelect($('fDurationYears'), 10, 'Year', 1);
  fillSelect($('fDurationMonths'), 11, 'Month', 0);
  fillSelect($('fDurationDays'), 30, 'Day', 0);

  function endDateFromDuration() {
    const years = Number($('fDurationYears').value) || 0;
    const months = Number($('fDurationMonths').value) || 0;
    const days = Number($('fDurationDays').value) || 0;
    const end = new Date();
    end.setFullYear(end.getFullYear() + years);
    end.setMonth(end.getMonth() + months);
    end.setDate(end.getDate() + days);
    $('fMouEndDate').value = end.toISOString().slice(0, 10);
  }
  function durationFromEndDate() {
    const end = new Date($('fMouEndDate').value);
    if (isNaN(end)) return;
    const today = new Date();
    let years = end.getFullYear() - today.getFullYear();
    let months = end.getMonth() - today.getMonth();
    let days = end.getDate() - today.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }
    if (months < 0) { years -= 1; months += 12; }
    $('fDurationYears').value = String(Math.max(0, Math.min(years, 10)));
    $('fDurationMonths').value = String(Math.max(0, months));
    $('fDurationDays').value = String(Math.max(0, Math.min(days, 30)));
  }
  ['fDurationYears', 'fDurationMonths', 'fDurationDays'].forEach((id) => $(id).addEventListener('change', endDateFromDuration));
  $('fMouEndDate').addEventListener('change', durationFromEndDate);
  endDateFromDuration();

  // MOU term = the linked project's term (2026-11-16), editable (2026-11-18): a hand change sets termByHand.
  let termByHand = false;
  let termFromDoc = false;
  ['fDurationYears', 'fDurationMonths', 'fDurationDays', 'fMouEndDate'].forEach((id) =>
    $(id).addEventListener('change', (e) => { if (e.isTrusted) termByHand = true; }));
  function applyTermFromProject(project) {
    const hint = $('mouTermHint');
    const term = project && State.mouTermFromProjects({ linkedProjects: [project.code] });
    termByHand = false;
    if (!term) { hint.textContent = 'You can leave these for later.'; return; }
    const dy = /(\d+)\s*year/i.exec(term.duration || '');
    const dm = /(\d+)\s*month/i.exec(term.duration || '');
    if (dy || dm) {
      $('fDurationYears').value = String(Math.min(10, dy ? Number(dy[1]) : 0));
      $('fDurationMonths').value = String(dm ? Number(dm[1]) : 0);
      $('fDurationDays').value = '0';
    } else durationFromEndDate();
    $('fMouEndDate').value = term.endISO;
    hint.textContent = 'From ' + term.projectCode + ' — change them if the MOU differs.';
  }
  function durationLabel() {
    const y = Number($('fDurationYears').value) || 0;
    const m = Number($('fDurationMonths').value) || 0;
    const d = Number($('fDurationDays').value) || 0;
    const parts = [];
    if (y) parts.push(y + (y === 1 ? ' Year' : ' Years'));
    if (m) parts.push(m + (m === 1 ? ' Month' : ' Months'));
    if (d) parts.push(d + (d === 1 ? ' Day' : ' Days'));
    return parts.join(' ') || '—';
  }

  /* ---------- Box 1: Type, Purpose, Category ---------- */
  const modeOf = () => (document.querySelector('input[name="mouMode"]:checked') || {}).value || 'create';
  function syncMode() {
    // Review an agreement = the client sent a draft → upload it (Version 1). Create = the MOU team drafts it.
    // D5 (2026-11-24): the draft upload is always at the bottom; only its * follows Review.
    $('mouDraftReq').hidden = modeOf() !== 'review';
  }
  document.querySelectorAll('input[name="mouMode"]').forEach((r) => r.addEventListener('change', syncMode));

  // Kind of MOU (2026-11-23, user; AJ review 20 Nov): Standard · Master · Specific. Specific sits under an existing
  // master MOU, picked here. Masters = MOUs marked master, or older ones whose agreement type says master / general MOU.
  const kindOf = () => (document.querySelector('input[name="mouKind"]:checked') || {}).value || 'standalone'; // D2 (2026-11-24): was 'standard'
  const masterMous = (State.list('mous') || []).filter((m) => !/reject|abandon|withdrawn/i.test(m.status || '') &&
    (m.mouKind === 'master' || /master|general mou/i.test([m.mouType, m.mouCategory].join(' '))));
  $('mouMasterSelect').innerHTML = '<option value="">Select</option>' + masterMous.map((m) => {
    // Each option = code — party · agreement type · status / valid till, so the PI can tell masters apart.
    const till = State.mouTermFromProjects ? (State.mouTermFromProjects(m) || {}).endDate : '';
    const end = till || m.endDate || m.validTill || '';
    const tail = /active/i.test(m.status || '') && end ? 'valid till ' + (UI.formatDate ? UI.formatDate(end) : end) : (m.status || '');
    const label = [(m.code || m.id) + ' — ' + (m.party || m.title || ''), m.mouType || '', tail].filter(Boolean).join(' · ');
    return `<option value="${esc(m.id || m.code)}">${esc(label)}</option>`;
  }).join('');
  $('mouMasterHint').textContent = masterMous.length ? '' : 'No master MOU found yet.';
  // Standard T&C (IRCC demo, 2026-11-23, user): a standard agreement goes out on IITB's standard terms, so the PI must
  // tick that they will share them with the party. Master / specific agreements carry their own terms — no tick.
  // Only Create + Standard (2026-11-23, user): a client-shared draft (Review) comes on the client's terms, so no tick.
  const needsStdTerms = () => kindOf() === 'standalone' && modeOf() === 'create';
  function syncKind() { $('mouMasterField').hidden = kindOf() !== 'specific'; $('mouStdTermsRow').hidden = !needsStdTerms(); }
  document.querySelectorAll('input[name="mouKind"], input[name="mouMode"]').forEach((r) => r.addEventListener('change', syncKind));
  syncKind();
  [['mouPurposeSel', 'mouPurposeOtherField'], ['mouCategorySel', 'mouCategoryOtherField']].forEach(([sel, wrap]) => {
    const el = $(sel);
    const sync = () => { $(wrap).hidden = el.value !== 'Any Other'; };
    el.addEventListener('change', sync);
    sync();
  });
  const pickedOr = (sel, other) => ($(sel).value === 'Any Other' ? ($(other).value.trim() || 'Any Other') : $(sel).value);

  /* ---------- Box 1: co-PIs (faculty directory search, like New Project) ---------- */
  const FACULTY = MyIITB.FACULTY_DIRECTORY || [];
  const coPis = []; // names
  function renderCoPis() {
    $('mouCoPiChips').innerHTML = coPis.map((n, i) =>
      `<span class="chip">${esc(n)}<button type="button" data-remove-copi="${i}" aria-label="Remove ${esc(n)}">&times;</button></span>`).join('');
    $('mouCoPiChips').querySelectorAll('[data-remove-copi]').forEach((b) => b.addEventListener('click', () => {
      coPis.splice(Number(b.dataset.removeCopi), 1);
      renderCoPis();
    }));
  }
  (function wireCoPiSearch() {
    const input = $('mouCoPiSearch');
    const results = $('mouCoPiResults');
    const paint = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { results.style.display = 'none'; return; }
      const items = FACULTY.filter((f) => coPis.indexOf(f.name) === -1 && f.name !== piName)
        .filter((f) => [f.name, f.code, f.dept, f.designation].concat(f.topics || []).join(' ').toLowerCase().indexOf(q) !== -1)
        .slice(0, 20);
      results.innerHTML = items.length
        ? items.map((f, i) => `<div class="typeahead-item" data-i="${i}"><div class="ti-name">${esc(f.name)} <span class="ti-code">(${esc(f.code)})</span></div><div class="ti-meta">${esc([f.dept, f.designation].filter(Boolean).join(' · '))}</div></div>`).join('')
        : '<div class="typeahead-empty">No matching faculty found</div>';
      results.style.display = 'block';
      results.querySelectorAll('.typeahead-item[data-i]').forEach((row) => row.addEventListener('click', () => {
        coPis.push(items[Number(row.dataset.i)].name);
        input.value = '';
        results.style.display = 'none';
        renderCoPis();
        input.focus();
      }));
    };
    input.addEventListener('input', paint);
    input.addEventListener('focus', paint);
    document.addEventListener('click', (e) => { if (!e.target.closest('#mouCoPisField')) results.style.display = 'none'; });
  })();

  /* ---------- Box 2: party and contacts ---------- */
  const setPartyType = (v) => { const el = $('mouPartyTypeSel'); el.value = Array.from(el.options).some((o) => o.value === v) ? v : ''; };
  const getPartyType = () => $('mouPartyTypeSel').value;
  let projectContact = null; // { name, designation, email, phone } from the linked project
  function syncContact() {
    // With a project, its contact is a read-only card and the MOU contact defaults to it; untick to name someone else.
    const card = $('mouProjectContactCard');
    const hasProj = !!(projectContact && projectContact.name);
    card.hidden = !hasProj;
    $('mouContactSameWrap').hidden = !hasProj;
    if (hasProj) {
      card.innerHTML = `<p class="mou-contact-ref">Project contact</p><p class="mou-contact-name">${esc(projectContact.name)}</p>` +
        [projectContact.designation, projectContact.email].filter(Boolean).map((t) => `<p class="mou-contact-meta">${esc(t)}</p>`).join('') +
        (projectContact.phone ? `<p class="mou-contact-meta mono">${esc(projectContact.phone)}</p>` : '');
    }
    $('mouContactFields').hidden = hasProj && $('mouContactSame').checked;
  }
  $('mouContactSame').addEventListener('change', syncContact);

  const otherParties = [];
  function renderOtherPartyChips() {
    $('mouOtherPartyChips').innerHTML = otherParties.map((name, i) =>
      `<span class="chip">${esc(name)}<button type="button" data-remove-party="${i}" aria-label="Remove">&times;</button></span>`).join('');
    $('mouOtherPartyChips').querySelectorAll('[data-remove-party]').forEach((btn) => btn.addEventListener('click', () => {
      otherParties.splice(Number(btn.getAttribute('data-remove-party')), 1);
      renderOtherPartyChips();
    }));
  }
  const addParty = () => {
    const name = $('mouOtherPartyInput').value.trim();
    if (!name) return;
    otherParties.push(name);
    $('mouOtherPartyInput').value = '';
    renderOtherPartyChips();
  };
  $('mouAddOtherPartyBtn').addEventListener('click', addParty);
  $('mouOtherPartyInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addParty(); } });

  /* ---------- Project link: fills boxes 1 and 2 ---------- */
  const projectSelect = $('mouProjectSelect');
  function myProjects() {
    if (session.role === 'mou') return (State.list('projects') || []).filter((p) => p.mouRequired && !/closed|rejected/i.test(p.status || ''));
    return (State.list('projects') || []).filter((p) => piCode && p.piCode === piCode);
  }
  projectSelect.innerHTML = '<option value="">No project</option>' + myProjects().map((p) =>
    `<option value="${esc(p.id || p.code)}">${esc((p.code || '') + ' — ' + (p.title || 'Untitled'))}</option>`).join('');
  function projectFinancialTotal(project) {
    if (!project) return '';
    const totalLine = (project.budgetLines || []).find((l) => /^(final\s+)?total$/i.test(String(l.label || '').trim()));
    return (totalLine && totalLine.amount) || project.finalTotal || '';
  }
  function applyFromProject(project) {
    applyTermFromProject(project);
    if (!project) {
      projectContact = null;
      $('mouPartyName').value = '';
      setPartyType('');
      $('mouFinancialOutlay').value = '';
      syncContact();
      return;
    }
    $('mouPartyName').value = project.clientName || project.agency || '';
    setPartyType(project.clientType || (/gov/i.test(String(project.agency || '')) ? 'Government' : 'Indian Company'));
    projectContact = { name: project.contactPerson || '', designation: project.contactDesignation || '', email: project.contactEmail || '', phone: project.contactPhone || '' };
    $('mouContactSame').checked = true;
    syncContact();
    (project.clients || []).forEach((c) => { if (c && c.name && otherParties.indexOf(c.name) === -1) otherParties.push(c.name); });
    renderOtherPartyChips();
    (project.coPiInvites || []).filter((i) => i.status !== 'rejected').forEach((i) => { if (i.name && coPis.indexOf(i.name) === -1) coPis.push(i.name); });
    renderCoPis();
    // Purpose from the project's type; a project-linked agreement is usually Project Specific (editable).
    const consult = /consult/i.test(project.typeLabel || project.type || '');
    $('mouPurposeSel').value = consult ? 'Consultancy Project' : 'Sponsored Project';
    if (!$('mouCategorySel').value) $('mouCategorySel').value = 'Project Specific Agreement';
    // Kind follows the project's agreement type (2026-11-23, user): Specific / Master carry over, else Standard.
    const kind = /specific/i.test(project.agreementType || '') ? 'specific' : /master/i.test(project.agreementType || '') ? 'master' : 'standalone';
    const kr = document.querySelector('input[name="mouKind"][value="' + kind + '"]'); if (kr) { kr.checked = true; syncKind(); }
    ['mouPurposeSel', 'mouCategorySel'].forEach((id) => $(id).dispatchEvent(new Event('change')));
    if (!$('mouPurpose').value.trim() && project.brief) $('mouPurpose').value = String(project.brief).split(/(?<=\.)\s/)[0];
    $('mouFinancialOutlay').value = projectFinancialTotal(project);
  }
  // Opened from a project's Start MOU button: that project comes pre-picked (2026-11-10).
  const fromProject = new URLSearchParams(location.search).get('project');
  if (fromProject) {
    const fp = State.findById('projects', fromProject);
    if (fp && Array.from(projectSelect.options).some((o) => o.value === (fp.id || fp.code))) projectSelect.value = fp.id || fp.code;
  }
  function onProjectChange() {
    const project = projectSelect.value ? State.findById('projects', projectSelect.value) : null;
    applyFromProject(project);
    $('noProjectNotice').hidden = !!project;
  }
  projectSelect.addEventListener('change', onProjectChange);
  onProjectChange();
  syncMode();

  /* ---------- Box 3: documents ---------- */
  let mouUploadedFile = '';
  const supportDocs = [];
  function wireUpload(zone, take) {
    zone.addEventListener('click', () => take(''));
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('is-over');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      take(f ? f.name : '');
    });
  }
  // Prototype: the Upload button takes a dummy file (no picker); a dropped file keeps its name.
  wireUpload($('mouFileDrop'), (name) => {
    const party = ($('mouPartyName').value || '').trim();
    mouUploadedFile = name || ('MOU_' + (party ? party.replace(/\W+/g, '_').slice(0, 28) : 'draft') + '_v1.docx');
    $('mouFileName').textContent = mouUploadedFile;
    $('mouFileName').classList.add('has-file');
    fillFromDocument();
  });
  function renderSupport() {
    $('mouSupportChips').innerHTML = supportDocs.map((n, i) =>
      `<span class="chip">${esc(n)}<button type="button" data-remove-doc="${i}" aria-label="Remove ${esc(n)}">&times;</button></span>`).join('');
    $('mouSupportChips').querySelectorAll('[data-remove-doc]').forEach((b) => b.addEventListener('click', () => {
      supportDocs.splice(Number(b.dataset.removeDoc), 1);
      renderSupport();
    }));
  }
  wireUpload($('mouSupportDrop'), (name) => {
    supportDocs.push(name || ('Supporting_document_' + (supportDocs.length + 1) + '.pdf'));
    renderSupport();
  });

  /* What the client's draft "says" (prototype: FICTIONAL sample values — no real reading). Fills only empty fields. */
  const DOC_SAMPLE = {
    purpose: 'Research Collaboration with Company', category: 'General Research Agreement',
    party: 'Nexa Bioworks Pvt Ltd', partyType: 'Indian Company',
    contact: 'Ritika Sen', email: 'ritika.sen@nexabioworks.example', phone: '+91 98200 XXXXX',
    scope: 'Joint research on low-cost biosensors for water-quality testing, with shared lab access and co-supervised student projects.',
    years: 3, outlay: '18,00,000'
  };
  function fillFromDocument() {
    const filled = [];
    const linked = !!projectSelect.value;
    const setIf = (id, value, label) => {
      const el = $(id);
      if (!el || String(el.value || '').trim()) return;
      el.value = value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      filled.push(label);
    };
    setIf('mouPurposeSel', DOC_SAMPLE.purpose, 'Purpose');
    setIf('mouCategorySel', DOC_SAMPLE.category, 'Category');
    setIf('mouPartyName', DOC_SAMPLE.party, 'Party name');
    if (!getPartyType()) { setPartyType(DOC_SAMPLE.partyType); filled.push('Party type'); }
    if (!linked) {
      setIf('mouContactName', DOC_SAMPLE.contact, 'MOU contact');
      setIf('mouContactEmail', DOC_SAMPLE.email, 'Email');
      setIf('mouContactPhone', DOC_SAMPLE.phone, 'Phone');
    }
    setIf('mouPurpose', DOC_SAMPLE.scope, 'Scope');
    if (!linked && !termByHand && !termFromDoc) {
      $('fDurationYears').value = String(DOC_SAMPLE.years);
      $('fDurationMonths').value = '0';
      $('fDurationDays').value = '0';
      endDateFromDuration();
      termFromDoc = true;
      filled.push('Duration');
    }
    setIf('mouFinancialOutlay', DOC_SAMPLE.outlay, 'Total financial outlay');
    $('mouFileHint').textContent = filled.length
      ? 'Filled from the draft: ' + filled.join(', ') + '. Check them. It becomes Version 1 on the MOU page.'
      : 'This becomes Version 1 on the MOU page.';
  }

  /* ---------- Save ---------- */
  function buildMouRecord(asDraft) {
    const project = projectSelect.value ? State.findById('projects', projectSelect.value) : null;
    const partyName = $('mouPartyName').value.trim();
    const scope = $('mouPurpose').value.trim();
    const purpose = $('mouPurposeSel').value;
    const category = $('mouCategorySel').value;
    const purposeLabel = pickedOr('mouPurposeSel', 'mouPurposeOther');
    const categoryLabel = pickedOr('mouCategorySel', 'mouCategoryOther');
    const mode = modeOf();
    const id = 'mou-' + Date.now();
    const endDate = $('fMouEndDate').value || '';
    const same = !!(project && projectContact && projectContact.name && $('mouContactSame').checked);
    const own = { name: $('mouContactName').value.trim(), designation: $('mouContactDesig').value.trim(),
      email: $('mouContactEmail').value.trim(), phone: $('mouContactPhone').value.trim() };
    const contact = same ? projectContact : own;
    const mou = {
      id,
      code: 'MOU/NEW/' + String(Date.now()).slice(-4),
      // Name = what the MOU is about (linked project, else its scope).
      title: (project && project.title) || (scope ? scope.split(/[.\n]/)[0].slice(0, 80) : '') || partyName || categoryLabel || 'MOU',
      agreementMode: mode,
      mouKind: kindOf(),
      stdTermsAgreed: needsStdTerms() ? $('mouStdTerms').checked : undefined,
      masterMouId: kindOf() === 'specific' ? $('mouMasterSelect').value : '',
      masterMouCode: kindOf() === 'specific' && $('mouMasterSelect').value
        ? (((State.findById('mous', $('mouMasterSelect').value)) || {}).code || '') : '',
      mouPurpose: purpose, mouPurposeOther: purpose === 'Any Other' ? $('mouPurposeOther').value.trim() : '',
      mouCategory: category, mouCategoryOther: category === 'Any Other' ? $('mouCategoryOther').value.trim() : '',
      // Older fields the lists read: mouType = the agreement (Drona Category), category = Drona Purpose.
      mouType: categoryLabel || 'MOU',
      category: purposeLabel || '—',
      purpose: scope,
      party: partyName || 'New Party',
      partyType: getPartyType() || '—',
      contactName: (contact && contact.name) || '—',
      email: (contact && contact.email) || '—',
      phone: (contact && contact.phone) || '—',
      mouContactSame: same,
      mouContact: same ? null : own,
      hasExistingProject: project ? 'yes' : 'no',
      openToMoreProjects: (document.querySelector('input[name="mouOpenMoreNew"]:checked') || {}).value === 'yes',
      projectCode: project ? project.code : '',
      projectTitle: project ? project.title : '',
      project: project ? '(' + project.code + ') ' + project.title : 'Not linked to a project',
      otherParties: otherParties.slice(),
      coPis: coPis.slice(),
      financialOutlay: $('mouFinancialOutlay').value.trim() || '—',
      guide,
      piCode: session.role === 'mou' && project ? project.piCode : piCode,
      pi: session.role === 'mou' && project ? project.pi : piName,
      duration: durationLabel(),
      endDate,
      validity: durationLabel() + (endDate ? ' · ends ' + endDate : ''),
      termByHand: !!(project && termByHand),
      signingDate: '',
      value: '—',
      supportingDocs: supportDocs.slice(),
      attachments: mouUploadedFile ? [mouUploadedFile] : [],
      versions: mouFirstVersion(mode),
      trackChanges: [],
      remarks: '', // no automatic remark: it went stale as the MOU moved on; the status chip says where it is (2026-11-27, user)
      mouMember: null, // Manisha assigns it (2026-11-23, user)
      status: asDraft ? 'Initiated' : State.MOU_STATUS.team,
      statusLabel: asDraft ? 'Initiated' : State.MOU_STATUS.team,
      pendingWith: asDraft ? null : 'mou',
      submittedBy: { name: session.name || piName || '', role: session.role || '', email: (session.email || '') },
      submittedAt: new Date((State.attendanceTodayKey ? State.attendanceTodayKey() : new Date().toISOString().slice(0, 10)) + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      history: asDraft ? ['Saved as draft'] : [(session.role === 'mou' ? 'Started by the MOU team' : 'Submitted to the MOU Team') +
        (mode === 'review' ? ' — the client’s draft to review' : ' — the MOU team drafts it')]
    };
    if (project) mou.linkedProjects = [project.code];
    return { mou, project };
  }
  function mouFirstVersion(mode) {
    if (!mouUploadedFile) return [];
    const review = mode === 'review';
    const note = ($('mouDraftComment').value || '').trim();
    const now = new Date();
    const day = new Date((State.attendanceTodayKey ? State.attendanceTodayKey() : now.toISOString().slice(0, 10)) + 'T12:00:00');
    const at = day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
      now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    const party = $('mouPartyName').value.trim();
    return [{ n: 1, by: review ? (party || 'Client') : (session.name || piName), byRole: review ? 'client' : (session.role || 'pi'),
      uploadedBy: session.name || piName, uploadedRole: session.role || 'pi', at, file: mouUploadedFile,
      comment: note || (review ? 'Draft for review' : 'First draft'), kind: 'draft',
      withKey: 'mou', withName: (((State.findRole && State.findRole('mou')) || {}).defaultMember || {}).name || 'MOU team', withRole: 'mou' }];
  }

  // Rule 5: sticky Save + autosave + owner Delete draft; drafts stay out of mous[] until submitted.
  const mouFormEl = $('mouForm');
  const draft = MyIITB.FormDraft.attach({
    form: mouFormEl, mount: mouFormEl.closest('main') || mouFormEl.parentNode, collection: 'mouDrafts', kind: 'mou', heading: 'New MOU',
    title: () => $('mouPurpose').value.trim().split(/[.\n]/)[0].slice(0, 80) || $('mouPartyName').value.trim(),
    afterDelete: MyIITB.ROOT + 'drona/?view=mous'
  });

  mouFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const missing = [];
    // The client's draft is what "Review an agreement" means — always required.
    if (modeOf() === 'review' && !mouUploadedFile) missing.push('Upload draft');
    // A specific MOU only makes sense under its master.
    // Master link is optional (2026-11-23, user): a project's specific agreement may have no master on record.
    if (needsStdTerms() && !$('mouStdTerms').checked) missing.push('Agree to share the IITB standard terms and conditions');
    if (!MyIITB.skipFormMandates()) {
      if (!$('mouPurposeSel').value) missing.push('Purpose');
      if ($('mouPurposeSel').value === 'Any Other' && !$('mouPurposeOther').value.trim()) missing.push('Purpose — please specify');
      if (!$('mouCategorySel').value) missing.push('Category');
      if ($('mouCategorySel').value === 'Any Other' && !$('mouCategoryOther').value.trim()) missing.push('Category — please specify');
      if (!$('mouPurpose').value.trim()) missing.push('Scope of the agreement');
      if (!$('mouPartyName').value.trim()) missing.push('Party name');
      if (!getPartyType()) missing.push('Party type');
    }
    if (missing.length) {
      alert('Required:\n• ' + missing.join('\n• '));
      return;
    }
    const built = buildMouRecord(false);
    draft.clear();
    State.upsert('mous', built.mou);
    if (built.mou.projectCode && State.syncProjectMouStatus) State.syncProjectMouStatus(built.mou, 'in-progress');
    if (State.notifyMouSubmitted && session.role !== 'mou') State.notifyMouSubmitted(built.mou);
    location.href = MyIITB.ROOT + 'drona/mous/?type=mou&id=' + encodeURIComponent(built.mou.id);
  });
});
  }

  MyIITB.NewMou = { boot: boot };
  if (document.querySelector('#mouForm')) {
    boot().catch(function (err) {
      console.error(err);
      alert('NewMou failed: ' + (err && err.message ? err.message : err));
    });
  }
})(window);
