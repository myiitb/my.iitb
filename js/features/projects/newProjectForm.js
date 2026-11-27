/**
 * Prototype V3 — newProjectForm.js
 * Port of V2 PI New Project wizard: type-dependent Financial step + State.upsert.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  const EQUIPMENT_HEADS = ['Lab Equipment', 'Scientific Instruments', 'Computing Hardware', 'Installation & Commissioning', 'Other Equipment'];
  const NON_EQUIPMENT_HEADS = ['Consumables', 'Maintenance', 'Contingency', 'Books', 'Travel', 'Other Heads'];
  const SALARY_HEADS = ['Base salary', 'OCA', 'HRA', 'Other salary components'];
  const NON_EQUIPMENT_META = 'Includes: Consumables, Maintenance, Contingency, Books, Travel, Other Heads';
  const SALARY_META = 'Includes: Base salary, OCA, HRA, and other salary components';
  const SPONSORED_CONSULTANCY_META = 'Includes: external consultants and professional services';
  // Consultancy fees (2026-11-19, user — IRCC slides 43–46): CF, CPTS and LF are separate lines under Fees; each carries the
  // 30% institute share at disbursement (LF is paid out differently: 100% at the end).
  const CONSULTANCY_FEE_HEADS = ['Consultant Fee (CF)', 'Charges for Personnel in Technical Services (CPTS)', 'Licensing Fee (LF)'];
  const CONSULTANCY_FEES_META = 'Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) and 30% institutional share';
  const CONSULTANCY_STAFF_META = 'Includes: Project Staff Salaries (PSS) + HRA / OCA';
  const CONSULTANCY_OPS_META = 'Includes: External Services (ES < 40% of total) + Operational Expenses (OE)';
  const TYPE_CONFIG = {
    sponsored: {
      baseHeads: [
        // Phase 2 (2026-11-11): four heads, OH on all four. "All other heads" was Non-Equipment.
        { label: 'Equipment', amount: 0, ohEligible: true, expandable: true, options: EQUIPMENT_HEADS, subHeads: [], expanded: false, lastEditedSub: null },
        { label: 'Salary', amount: 0, ohEligible: true, meta: SALARY_META, expandable: true, options: SALARY_HEADS, subHeads: [], expanded: false, lastEditedSub: null },
        { label: 'Consultancy', amount: 0, ohEligible: true, meta: SPONSORED_CONSULTANCY_META },
        { label: 'All other heads', amount: 0, ohEligible: true, meta: NON_EQUIPMENT_META, expandable: true, options: NON_EQUIPMENT_HEADS, subHeads: [], expanded: false, lastEditedSub: null }
      ],
      order: 'overhead-after-total',
      ohLabel: 'Overheads',
      ohBasis: 'Overheads are added on all four heads. 70% goes to IRCC; the other 30% is split between the PIs and their departments by RDF share.',
      showAwayDeclaration: true
    },
    consultancy: {
      // Consolidated IRCC CPRN (items 1–6) into 3 asks; OH on PSS / ES / OE only.
      baseHeads: [
        { label: 'Fees', amount: 0, ohEligible: false, meta: CONSULTANCY_FEES_META, expandable: true, fixedSubs: true, options: CONSULTANCY_FEE_HEADS, subHeads: [], expanded: false, lastEditedSub: null },
        { label: 'Project staff & allowances', amount: 0, ohEligible: true, meta: CONSULTANCY_STAFF_META },
        { label: 'Operational & external services', amount: 0, ohEligible: true, meta: CONSULTANCY_OPS_META }
      ],
      order: 'overhead-after-total',
      // Funds layout (2026-11-19, user): the charges block shows only what the client pays — overheads fixed at
      // 20%, with what they are charged on as meta. The 30% institute share on fees shows in the breakdown.
      ohLabel: 'Overheads 20%',
      ohOn: '20% of project staff and operational expenses',
      ohBasis: 'Overheads are added on staff and operational expenses. With 30% of the fees, they go to IRCC, the departments and the institute.',
      fixedOh: true, // rate fixed at 20%, no rate box or reason (2026-11-19, user)
      showAwayDeclaration: false
    }
  };

  const INTERNAL_TYPE_LABELS = {
    seed_grant: 'Seed Grant',
    other_grants: 'Other Grants',
    internship: 'Internship',
    rnd_grant: 'R&D Grant',
    healthcare: 'Health Care Initiative',
    student_project: 'Student Project',
    other: 'Other'
  };

  // Real IITB faculty directory (916 people, all departments) — see js/facultyDirectorySeed.js.
  const FACULTY_LIST = (global.MyIITB && global.MyIITB.FACULTY_DIRECTORY) || [];

  function populateDepartmentSelect() {
    const sel = document.getElementById('fDepartment');
    if (!sel) return;
    const depts = Array.from(new Set(FACULTY_LIST.map((f) => f.dept).filter(Boolean))).sort();
    const options = ['Office of Dean R&D'].concat(depts);
    sel.innerHTML = options.map((d) => '<option value="' + MyIITB.UI.escapeHtml(d) + '">' + MyIITB.UI.escapeHtml(d) + '</option>').join('');
  }

  const FACILITY_OPTIONS = [
    { key: 'space', label: 'Additional space', store: 'additionalSpace' },
    { key: 'computing', label: 'Computing resources', store: 'computingResources' },
    { key: 'equipment', label: 'Equipment / instrumentation', store: 'equipmentFacilities' },
    { key: 'staff', label: 'Technical staff', store: 'technicalStaff' }
  ];

  const SEED_CEILING = 1000000;

  let currentType = 'sponsored';
  let budgetRowData = JSON.parse(JSON.stringify(TYPE_CONFIG.sponsored.baseHeads));
  let mouHasActive = '';
  let ethicsNeededChoice = '';
  let ethicsHasExisting = '';
  let ethicsProposalType = '';
  // Clearance status (2026-11-24, user — Drona stories 1.8 / 14.2): none | review | received; received needs the document,
  // the other two need the declaration.
  let ethicsStatus = 'none';
  let ethicsDoc = '';
  let ethicsDeclared = false;
  let selectedCoPis = [];
  let seedBase = [
    { label: 'Laptop', remarks: '', amount: 200000 },
    { label: 'Printer', remarks: '', amount: 35000 },
    { label: 'Equipment', remarks: '', amount: 500000 }
  ];
  let seedExt = [
    { label: 'Manpower', remarks: '', amount: 200000 },
    { label: 'Consumables', remarks: '', amount: 35000 }
  ];
  let sessionCtx = {};
  let lastEditedKey = null;
  let frozenOh = 0;
  let frozenGst = 0;
  let financeTrickled = false;
  let installmentCount = 1;
  let installmentAmounts = [];
  let installmentsCustom = false;
  let financeSyncing = false;
  let institutionCount = 0;

  function institutionBlockHtml(n) {
    return `<div class="client-details-form additional-institution" data-inst="${n}">
      <div class="institution-header">
        <span>Additional client</span>
        <button class="inventor-remove" type="button" aria-label="Remove client" onclick="this.closest('.additional-institution').remove()">×</button>
      </div>
      <div class="form-field typeahead-wrap">
        <label for="fInstName${n}">Client name</label>
        <div class="typeahead-anchor">
          <input class="field-input" type="text" id="fInstName${n}" placeholder="Search clients on file, or type a new name" autocomplete="off">
          <div class="typeahead-results" id="fInstResults${n}" style="display:none;"></div>
        </div>
      </div>
      <div class="form-field">
        <label>Client type</label>
        <div class="radio-group">
          <label class="radio-option"><input type="radio" name="fInstKind${n}" value="Indian Company"> <span>Indian Company</span></label>
          <label class="radio-option"><input type="radio" name="fInstKind${n}" value="Multi National Company"> <span>Multi National Company</span></label>
          <label class="radio-option"><input type="radio" name="fInstKind${n}" value="Indian Individual"> <span>Indian Individual</span></label>
          <label class="radio-option"><input type="radio" name="fInstKind${n}" value="Foreign Individual"> <span>Foreign Individual</span></label>
          <label class="radio-option"><input type="radio" name="fInstKind${n}" value="Government"> <span>Government</span></label>
        </div>
      </div>
      <div class="form-row inst-tax-row">
        <div class="form-field">
          <label for="fInstGstin${n}">Client GSTIN <span class="opt-mark">(optional)</span></label>
          <input class="field-input" id="fInstGstin${n}" placeholder="Enter GSTIN">
        </div>
        <div class="form-field">
          <label for="fInstTan${n}">Client TAN No <span class="opt-mark">(optional)</span></label>
          <input class="field-input" id="fInstTan${n}" placeholder="Enter TAN">
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label for="fInstContactName${n}">Contact person Name <span class="opt-mark">(optional)</span></label>
          <input class="field-input" id="fInstContactName${n}" placeholder="Enter contact name">
        </div>
        <div class="form-field">
          <label for="fInstContactDesignation${n}">Contact person Designation <span class="opt-mark">(optional)</span></label>
          <input class="field-input" id="fInstContactDesignation${n}" placeholder="Enter designation">
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label for="fInstContactPhone${n}">Contact No <span class="opt-mark">(optional)</span></label>
          <input class="field-input" id="fInstContactPhone${n}" placeholder="Enter contact number">
        </div>
        <div class="form-field">
          <label for="fInstContactEmail${n}">Email Id <span class="opt-mark">(optional)</span></label>
          <input class="field-input" type="email" id="fInstContactEmail${n}" placeholder="Enter email">
        </div>
      </div>
    </div>`;
  }

  /* ---------- Client lookup (Phase 2 · 3.2) — fictional directory in js/clientDirectorySeed.js ---------- */
  function clientIds(n) {
    if (n == null) {
      return { name: 'fClientName', kind: 'fClientKind', gstin: 'fClientGstin', tan: 'fClientTan', contactName: 'fContactName',
        contactDesignation: 'fContactDesignation', contactPhone: 'fContactPhone', contactEmail: 'fContactEmail' };
    }
    return { name: 'fInstName' + n, kind: 'fInstKind' + n, gstin: 'fInstGstin' + n, tan: 'fInstTan' + n, contactName: 'fInstContactName' + n,
      contactDesignation: 'fInstContactDesignation' + n, contactPhone: 'fInstContactPhone' + n, contactEmail: 'fInstContactEmail' + n };
  }

  function fillClient(ids, c) {
    ['gstin', 'tan', 'contactName', 'contactDesignation', 'contactPhone', 'contactEmail'].forEach((k) => {
      const el = document.getElementById(ids[k]);
      if (el) el.value = c[k] || '';
    });
    const r = document.querySelector('input[name="' + ids.kind + '"][value="' + c.kind + '"]');
    if (r) {
      r.checked = true;
      r.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function clientMatches(q) {
    const UI = MyIITB.UI;
    return (MyIITB.CLIENT_DIRECTORY || [])
      .filter((c) => (c.name + ' ' + c.kind).toLowerCase().indexOf(q) !== -1)
      .sort((a, b) => (a.name.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.name.toLowerCase().indexOf(q) === 0 ? 0 : 1))
      .slice(0, 12)
      .map((c) => ({ label: UI.escapeHtml(c.name), meta: c.kind, value: c.name, client: c }));
  }

  function wireClientLookup(n) {
    const ids = clientIds(n);
    wireTypeahead(ids.name, n == null ? 'clientResults' : 'fInstResults' + n, clientMatches, (item) => {
      if (item.client) fillClient(ids, item.client);
    }, 'Not on file — the name you type is used as a new client', { keepValue: true });
  }

  // Additional clients hide GSTIN / TAN for Government, like the main client.
  function syncInstTaxRows() {
    document.querySelectorAll('#additionalInstitutions .additional-institution').forEach((b) => {
      const kind = b.querySelector('input[type="radio"]:checked');
      const row = b.querySelector('.inst-tax-row');
      if (row) row.style.display = kind && kind.value === 'Government' ? 'none' : '';
    });
  }

  function addClientBlock(n) {
    document.getElementById('additionalInstitutions').insertAdjacentHTML('beforeend', institutionBlockHtml(n));
    wireClientLookup(n);
  }

  function readAdditionalClients() {
    return Array.from(document.querySelectorAll('#additionalInstitutions .additional-institution')).map((b) => {
      const ids = clientIds(b.dataset.inst);
      const val = (id) => ((document.getElementById(id) || {}).value || '').trim();
      const kind = b.querySelector('input[type="radio"]:checked');
      return {
        name: val(ids.name),
        kind: kind ? kind.value : '',
        gstin: val(ids.gstin),
        tan: val(ids.tan),
        contactName: val(ids.contactName),
        contactDesignation: val(ids.contactDesignation),
        contactPhone: val(ids.contactPhone),
        contactEmail: val(ids.contactEmail)
      };
    }).filter((c) => c.name);
  }

  /* ---------- Co-PIs (2026-11-22, user): no Yes/No question; the share table is always shown (not for seed grants).
     A project has co-PIs once one is added. With none, the PI's "I will make arrangements" declaration must be ticked. */
  function coPiTableOn() { return !isSeedGrantSubType(); }
  function hasCoPi() {
    return coPiTableOn() && selectedCoPis.length > 0;
  }
  let noCoPiDeclared = false; // IRCC "If no co-PI specified" declaration — unticked by default (2026-11-22, user): the PI ticks it
  const NO_COPI_DECLARATION = 'I declare that if I have to be away from the Institute for more than two months, I will make appropriate arrangements to run the project on schedule and inform IRCC in writing.';

  function applyCoPiAnswer() {
    // The search lives in the share table's last row now (2026-11-19, user) — its old field stays hidden.
    const field = document.getElementById('coPiSearchField');
    if (field) field.hidden = true;
    renderCoPiChips();
  }

  /* ---------- RDF shares + overhead split (2026-11-19, user) ----------
     The PI sets each co-PI's RDF share when picking them; the PI keeps the rest. Sponsored overheads:
     70% IRCC, 15% to the PIs' RDFs and 15% to the departments' DDFs, both by those shares (State.sponsoredOhShares). */
  let sharesByHand = false;
  function coPiShareSum() {
    return selectedCoPis.reduce((s, f) => s + (Number(f.share) || 0), 0);
  }
  function piShare() { return Math.max(0, 100 - coPiShareSum()); }
  function projectDept() { return (document.getElementById('fDepartment') || {}).value || sessionCtx.dept || ''; }
  function rdfPeople() {
    const pi = { name: sessionCtx.name || 'PI', code: sessionCtx.code || '', role: 'PI', dept: projectDept(), share: 100 };
    if (!hasCoPi() || !selectedCoPis.length) return [pi];
    pi.share = piShare();
    return [pi].concat(selectedCoPis.map((f) => ({ name: f.name, code: f.code || '', role: 'Co-PI', dept: f.dept || '', share: Number(f.share) || 0 })));
  }
  // Until the PI types a share, everyone gets an even split (the PI's row takes what is left over).
  function evenShares() {
    if (sharesByHand || !selectedCoPis.length) return;
    const each = Math.floor(100 / (selectedCoPis.length + 1));
    selectedCoPis.forEach((f) => { f.share = each; });
  }

  function ohShareList(oh) {
    return MyIITB.State.sponsoredOhShares(oh, rdfPeople(), sessionCtx.dept);
  }

  let ohBreakdownOpen = false;
  function renderOhShares() {
    const wrap = document.getElementById('ohShares');
    if (!wrap) return;
    const show = currentType === 'sponsored' || currentType === 'consultancy';
    // Funds layout (2026-11-20, user — AJ review): the breakdown sits under Overheads, above GST, always open.
    const box = document.getElementById('ohBreakdown');
    if (box) box.hidden = !show;
    if (!show) return;
    const UI = MyIITB.UI;
    if (currentType === 'consultancy') {
      // Consultancy: only the big portions — DDF, IRCC, Institute. The overheads row above stays what the client
      // pays; the note says why these add up to more (the institute's 30% of the fees is in here too).
      const c = MyIITB.State.consultancyShares(feesTotal(), frozenOh, projectDeptsForDdf());
      wrap.innerHTML = '<p class="oh-shares-title">Includes the institute’s 30% share of the fees</p>' + c.summary.map((r) =>
        '<div class="budget-row oh-share-row" title="' + UI.escapeHtml(r.title) + '"><span class="b-label">' + UI.escapeHtml(r.label) + '</span>' +
        '<span class="b-value b-plain">' + formatInr(r.amount) + '</span></div>'
      ).join('');
      return;
    }
    // Sponsored (2026-11-19, user): 70% IRCC, 30% shared equally by the departments involved — no longer provisional.
    wrap.innerHTML = ohShareList(frozenOh).map((r) =>
        '<div class="budget-row oh-share-row"><span class="b-label">' + UI.escapeHtml(ddfLabel(r.label)) + '</span>' +
        '<span class="b-value b-plain">' + formatInr(r.amount) + '</span></div>'
      ).join('');
  }

  function feesTotal() {
    const row = budgetRowData.find((r) => r.label === 'Fees');
    return row ? Number(row.amount) || 0 : 0;
  }
  // Consultancy DDF (2026-11-19, user): the PI's department and the project's department, split equally when they
  // differ. The Office of Dean R&D isn't a department with a DDF, so it adds nothing.
  function projectDeptsForDdf() {
    const out = [];
    const add = (d) => { if (d && !/dean r&d/i.test(d) && out.indexOf(d) === -1) out.push(d); };
    add(sessionCtx.dept);
    add((document.getElementById('fDepartment') || {}).value);
    return out;
  }
  // Department share = that department's Department Development Fund (2026-11-19, user).
  function ddfLabel(label) {
    return label === 'IRCC' || /^[DR]DF/.test(label) ? label : 'DDF · ' + label;
  }

  function fillSelect(el, count, unit, selected) {
    el.innerHTML = '';
    for (let i = 0; i <= count; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      const label = unit === 'Hr' ? (i === 1 ? '1 Hr' : i + ' Hrs')
        : unit === 'Year' ? (i === 1 ? '1 Year' : i + ' Years')
        : unit === 'Month' ? (i === 1 ? '1 Month' : i + ' Months')
        : unit === 'Week' ? (i === 1 ? '1 Week' : i + ' Weeks')
        : (i === 1 ? '1 Day' : i + ' Days');
      opt.textContent = label;
      if (i === selected) opt.selected = true;
      el.appendChild(opt);
    }
  }

  function checkedValue(name) {
    const el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function getClientKind() {
    return checkedValue('fClientKind');
  }

  function clientOrgMeta() {
    const kind = getClientKind();
    const foreign = /foreign|multi national/i.test(kind);
    return {
      clientType: kind || '—',
      nationality: !kind ? 'Indian' : (foreign ? 'Foreign' : 'Indian'),
      label: kind || '—'
    };
  }

  function isGovtClient() {
    return getClientKind() === 'Government';
  }

  function updateClientTaxFields() {
    const row = document.getElementById('clientTaxRow');
    const hide = isGovtClient();
    if (row) row.style.display = hide ? 'none' : '';
    const govtNote = document.getElementById('govtGstNote');
    if (govtNote) govtNote.hidden = !hide;
    if (hide) {
      const gst = document.getElementById('fClientGstin');
      const tan = document.getElementById('fClientTan');
      if (gst) gst.value = '';
      if (tan) tan.value = '';
    }
  }

  function getAgreementType() {
    const el = document.querySelector('input[name="fAgreementType"]:checked');
    return el ? el.value : 'standard';
  }

  /* No start date field (user, 2026-11-20). Approval takes about a month (AJ review), so the duration and the
     tentative end date count from today + 1 month. */
  function startDate() {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d;
  }

  function endDateFromDuration() {
    const years = Number(document.getElementById('fDurationYears').value) || 0;
    const months = Number(document.getElementById('fDurationMonths').value) || 0;
    const days = Number(document.getElementById('fDurationDays').value) || 0;
    const end = startDate();
    end.setFullYear(end.getFullYear() + years);
    end.setMonth(end.getMonth() + months);
    end.setDate(end.getDate() + days);
    document.getElementById('fProjectEndDate').value = end.toISOString().slice(0, 10);
  }

  function durationFromEndDate() {
    const end = new Date(document.getElementById('fProjectEndDate').value);
    if (isNaN(end)) return;
    const today = startDate();
    let years = end.getFullYear() - today.getFullYear();
    let months = end.getMonth() - today.getMonth();
    let days = end.getDate() - today.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }
    if (months < 0) { years -= 1; months += 12; }
    document.getElementById('fDurationYears').value = String(Math.max(0, Math.min(years, 10)));
    document.getElementById('fDurationMonths').value = String(Math.max(0, months));
    document.getElementById('fDurationDays').value = String(Math.max(0, Math.min(days, 30)));
  }

  // Yes/No questions are radio pairs with No checked by default (UI rule 1, 2026-11-11) — the
  // group keeps its old id (#coiToggle etc.) so validation can still point at it.
  function wireYesNo(id, onChange) {
    const el = document.getElementById(id);
    el.addEventListener('change', (e) => {
      const r = e.target.closest('input[type="radio"]');
      if (r && r.checked && onChange) onChange(r.value);
    });
  }

  function setYesNo(id, val) {
    const r = document.querySelector('#' + id + ' input[value="' + (val === 'yes' ? 'yes' : 'no') + '"]');
    if (r) r.checked = true;
  }

  /** MOUs a new project can link to (2026-11-18, user): MOUs still in process count, not only Active ones —
   *  the PI's own MOUs with no project yet (or Active), plus MOUs open to more projects. The Dean still sees
   *  the project only once its MOU is signed (State.projectWaitsOnMou). */
  function linkableMouList() {
    const State = MyIITB.State;
    const piCode = ((State.getSession && State.getSession()) || {}).code;
    return (State.list('mous') || []).filter((m) => {
      if (/rejected|dormant|closed|abandon|withdrawn/i.test(m.status || '')) return false;
      const own = m.piCode === piCode;
      const free = !m.projectCode && !(m.linkedProjects || []).length;
      return (own && (free || /^active/i.test(m.status || ''))) || m.openToMoreProjects;
    });
  }

  function activeMouOptionsHtml() {
    const UI = MyIITB.UI;
    const mous = linkableMouList();
    if (!mous.length) {
      return '<option value="">No MOUs to link yet</option>';
    }
    return '<option value="">Select an MOU</option>' + mous.map((m) => {
      const label = (m.code || m.id || 'MOU') + ' — ' + (m.party || m.title || 'Agreement') + ' · ' + (m.statusLabel || m.status || '');
      return `<option value="${UI.escapeHtml(m.id || m.code)}">${UI.escapeHtml(label)}</option>`;
    }).join('');
  }

  function renderMouContext() {
    const ctx = document.getElementById('mouContext');
    const block = document.getElementById('mouBlock');
    if (!mouHasActive) {
      block.style.display = 'none';
      ctx.innerHTML = '';
      return;
    }
    block.style.display = 'block';
    if (mouHasActive === 'yes') {
      ctx.innerHTML = `<div class="form-field" style="margin-bottom:0;">
        <label for="fMouLink">Link to an MOU</label>
        <select class="field-select" id="fMouLink">${activeMouOptionsHtml()}</select>
      </div>`;
    } else {
      ctx.innerHTML = `<div class="info-notice" style="margin:0;">Project approval is subject to MOU approval.</div>`;
    }
  }

  function isSeedLike() {
    return currentType === 'internal';
  }

  /* Ethics checkboxes (AJ review 2026-11-20): A and B can both be ticked; "none of the above" (C) is the default and
     is unticked + greyed out while A or B is ticked. A or B ticked = clearance needed (ethicsProposalType "A", "B" or
     "A + B"); the declaration line under the boxes says submitting starts it. */
  function renderEthicsContext() {
    const boxes = Array.from(document.querySelectorAll('input[name="fEthics"]'));
    if (!boxes.length) return;
    const none = boxes.find((b) => b.value === 'C');
    const picked = boxes.filter((b) => b.value !== 'C' && b.checked).map((b) => b.value);
    const any = picked.length > 0;
    // No default tick (AJ B12, 2026-11-24): the PI picks A / B or the declaration; A or B still clears the declaration.
    if (any) none.checked = false;
    none.disabled = any;
    none.closest('.radio-option').classList.toggle('is-soon', any);
    ethicsNeededChoice = any ? 'yes' : none.checked ? 'no' : '';
    ethicsProposalType = picked.join(' + ');
    ethicsHasExisting = '';
    const meta = document.getElementById('ethicsMeta');
    if (meta) meta.hidden = !any;
    syncEthicsStatus();
  }

  function syncEthicsStatus() {
    const picked = document.querySelector('input[name="fEthicsStatus"]:checked');
    ethicsStatus = picked ? picked.value : 'none';
    const received = ethicsStatus === 'received';
    const docField = document.getElementById('ethicsDocField');
    if (docField) docField.hidden = !received;
    const declRow = document.getElementById('ethicsDeclRow');
    if (declRow) declRow.hidden = received;
    const decl = document.getElementById('fEthicsDecl');
    if (decl) ethicsDeclared = decl.checked;
    // Warning follows the status (2026-11-24, user — active, like the MOU one): apply → upload; under review → upload; received → none.
    const warn = document.getElementById('ethicsWarn');
    if (warn) {
      warn.hidden = received;
      warn.textContent = ethicsStatus === 'review'
        ? 'Your clearance is under review. Upload it here once you receive it.'
        : 'This project needs ethics / biosafety clearance. Apply for it, and upload it here once you receive it.';
    }
    const apply = document.getElementById('ethicsApplyBtn');
    if (apply) apply.hidden = ethicsStatus !== 'none';
    const name = document.getElementById('ethicsDocName');
    if (name) { name.textContent = ethicsDoc || 'Upload the clearance'; name.classList.toggle('has-file', !!ethicsDoc); }
  }

  function wireEthicsStatus() {
    document.querySelectorAll('input[name="fEthicsStatus"]').forEach((r) => r.addEventListener('change', syncEthicsStatus));
    const decl = document.getElementById('fEthicsDecl');
    if (decl) decl.addEventListener('change', syncEthicsStatus);
    const zone = document.getElementById('ethicsDocDrop');
    if (!zone) return;
    // Prototype: clicking takes a dummy file (no picker); a dropped file keeps its name.
    zone.addEventListener('click', () => { ethicsDoc = 'Ethics_clearance.pdf'; syncEthicsStatus(); });
    zone.addEventListener('dragover', (e) => e.preventDefault());
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      ethicsDoc = f ? f.name : 'Ethics_clearance.pdf';
      syncEthicsStatus();
    });
  }

  function updateAgreementState() {
    // Standard TnC: no MOU. Master / Specific: ask about MOU.
    const showMouQuestion = getAgreementType() !== 'standard';
    document.getElementById('mouQuestionField').style.display = showMouQuestion ? '' : 'none';
    const stdRow = document.getElementById('projStdTermsRow');
    if (stdRow) stdRow.hidden = showMouQuestion; // Standard T&C tick: Standard only (2026-11-23, user)
    if (!showMouQuestion) {
      mouHasActive = '';
      setYesNo('mouToggle', 'no');
      document.getElementById('mouBlock').style.display = 'none';
      document.getElementById('mouContext').innerHTML = '';
      return;
    }
    if (!mouHasActive) {
      mouHasActive = 'no';
      setYesNo('mouToggle', 'no');
    }
    renderMouContext();
  }

  function setRadioGroupDisabled(name, disabled) {
    document.querySelectorAll('input[name="' + name + '"]').forEach((r) => {
      r.disabled = disabled;
      const label = r.closest('.radio-option');
      if (label) label.classList.toggle('is-locked', disabled);
    });
  }

  function lockFormField(el, locked) {
    const wrap = el && el.closest('.form-field');
    if (wrap) wrap.classList.toggle('is-locked-field', locked);
  }

  function applyClientLockState(seedLike) {
    const nameEl = document.getElementById('fClientName');
    const contactBlock = document.getElementById('clientContactBlock');
    setRadioGroupDisabled('fClientKind', seedLike);
    lockFormField(nameEl, seedLike);
    lockFormField(document.getElementById('clientTypeGroup'), seedLike);
    nameEl.disabled = seedLike;
    if (seedLike) {
      nameEl.value = 'Industrial Research and Consultancy Centre';
      const govtRadio = document.querySelector('input[name="fClientKind"][value="Government"]');
      if (govtRadio) govtRadio.checked = true;
      if (contactBlock) contactBlock.style.display = 'none';
    } else {
      // Only clear the IRCC prefill left by Internal; Sponsored ↔ Consultancy keeps what the PI
      // entered (2026-11-11 — type change keeps entered data, like the Final total).
      if (nameEl.value === 'Industrial Research and Consultancy Centre') {
        nameEl.value = '';
        document.querySelectorAll('input[name="fClientKind"]').forEach((r) => { r.checked = false; });
      }
      if (contactBlock) contactBlock.style.display = '';
    }
    updateClientTaxFields();
  }

  function applyAgreementLockState(seedLike) {
    setRadioGroupDisabled('fAgreementType', seedLike);
    lockFormField(document.getElementById('agreementRadioGroup'), seedLike);
    if (seedLike) {
      const standardRadio = document.querySelector('input[name="fAgreementType"][value="standard"]');
      if (standardRadio) standardRadio.checked = true;
      updateAgreementState();
    }
  }

  function isSeedGrantSubType() {
    return currentType === 'internal' && (document.getElementById('fInternalType') || {}).value === 'seed_grant';
  }

  function applyDepartmentDefault() {
    const sel = document.getElementById('fDepartment');
    if (!sel) return;
    if (currentType !== 'internal') {
      sel.disabled = false;
      sel.value = sessionCtx.dept || 'Industrial Design Centre';
      lockFormField(sel, false);
      return;
    }
    sel.value = 'Office of Dean R&D';
    sel.disabled = isSeedGrantSubType();
    lockFormField(sel, sel.disabled);
  }

  function applyCoPiVisibility() {
    const section = document.getElementById('coPiSection');
    if (!section) return;
    const hide = isSeedGrantSubType();
    section.style.display = hide ? 'none' : '';
    if (hide) {
      if (selectedCoPis.length) {
        selectedCoPis = [];
        renderCoPiChips();
      }
      const search = document.getElementById('coPiSearch');
      if (search) search.value = '';
    }
    applyCoPiAnswer();
  }

  function applyTypeUi() {
    // Changing type keeps an entered Final total (2026-11-11, user): it trickles into the new
    // type's heads instead of being wiped, so no "figures were reset" notice is needed.
    const keptTotal = isSeedLike() ? 0 : stackSum();
    currentType = (document.querySelector('input[name="fType"]:checked') || {}).value || 'sponsored';
    const seedLike = isSeedLike();
    document.getElementById('fInternalType').style.visibility = currentType === 'internal' ? 'visible' : 'hidden';
    applyClientLockState(seedLike);
    applyAgreementLockState(seedLike);
    applyDepartmentDefault();
    renderApprovalChain();
    // Final approver as meta under Type, once a type is picked (2026-11-19, user).
    const approverNote = document.getElementById('typeApprover');
    if (approverNote) approverNote.classList.toggle('is-empty', !document.querySelector('input[name="fType"]:checked'));
    applyCoPiVisibility();
    document.getElementById('hoursField').style.display = currentType === 'consultancy' ? 'flex' : 'none';
    document.getElementById('durationHint').textContent = currentType === 'consultancy'
      ? "You've logged 6 hrs on consultancy work this month." : '';
    budgetRowData = JSON.parse(JSON.stringify(TYPE_CONFIG[seedLike ? 'sponsored' : currentType].baseHeads));
    resetFinanceState();
    document.getElementById('fDurationYears').value = seedLike ? '5' : '1';
    document.getElementById('fDurationMonths').value = '0';
    document.getElementById('fDurationDays').value = '0';
    document.getElementById('fDurationHours').value = '0';
    endDateFromDuration();

    // Funds open in the same card as soon as a type is picked (2026-11-17, user).
    if (document.querySelector('input[name="fType"]:checked') && !isFinancialOpen()) revealFinancialSection();
    if (isFinancialOpen()) renderFinancialStep();
    if (keptTotal > 0 && !seedLike) {
      if (!isFinancialOpen()) renderBudgetRows();
      trickleFromFinal(keptTotal);
      if (isFinancialOpen()) renderFinancialStep();
    }
  }

  function facilityMatchesOption(name, opt) {
    const n = String(name || '').toLowerCase();
    if (opt.key === 'space') return /space/.test(n);
    if (opt.key === 'computing') return /comput/.test(n);
    if (opt.key === 'equipment') return /equip|instrument/.test(n);
    if (opt.key === 'staff') return /staff|manpower/.test(n);
    return false;
  }

  function readInstituteResources() {
    if (currentType !== 'sponsored' && currentType !== 'consultancy') return null;
    const out = {
      additionalSpace: 'nil',
      computingResources: 'nil',
      equipmentFacilities: 'nil',
      technicalStaff: 'nil'
    };
    const text = facilitiesText();
    FACILITY_OPTIONS.forEach((opt) => { if (text && facilityMatchesOption(text, opt)) out[opt.store] = 'needed'; });
    return out;
  }

  /* Supporting documents (2026-11-23, user): files at the end of the form — prototype keeps names only. */
  let supportDocs = [];
  function renderSupportDocs() {
    const row = document.getElementById('projSupportChips');
    if (!row) return;
    const esc = MyIITB.UI.escapeHtml;
    row.innerHTML = supportDocs.map((n, i) =>
      '<span class="chip">' + esc(n) + '<button type="button" data-remove-doc="' + i + '" aria-label="Remove ' + esc(n) + '">&times;</button></span>').join('');
    row.querySelectorAll('[data-remove-doc]').forEach((b) => b.addEventListener('click', () => {
      supportDocs.splice(Number(b.dataset.removeDoc), 1);
      renderSupportDocs();
    }));
  }
  function wireSupportDocs() {
    const zone = document.getElementById('projSupportDrop');
    if (!zone || zone.dataset.wired) return;
    zone.dataset.wired = '1';
    // Prototype: clicking takes a dummy file (no picker); a dropped file keeps its name.
    const take = (name) => { supportDocs.push(name || ('Additional_document_' + (supportDocs.length + 1) + '.pdf')); renderSupportDocs(); };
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

  function facilitiesText() {
    return ((document.getElementById('fFacilities') || {}).value || '').trim();
  }

  function syncMetadataSidebar() {
    const sbCoPis = document.getElementById('sbCoPis');
    if (sbCoPis) {
      // KT: pending invites live in the form chip row only — sidebar shows accepted Co-PIs after accept.
      sbCoPis.textContent = 'None yet';
    }
  }

  /* Co-PIs and their RDF shares (2026-11-19, user) — a table, not chips: the PI's row first (share = what is
     left), then one row per co-PI with a share box and a remove ×. Rule 14 cells: name, code · designation under. */
  function shareWarning() {
    const sum = coPiShareSum();
    if (sum >= 100) return 'The co-PIs’ shares add up to ' + sum + '%, which leaves the PI none.';
    if (selectedCoPis.some((f) => !(Number(f.share) > 0))) return 'A co-PI with 0% gets no share of the overheads.';
    return '';
  }
  /* Two layouts to compare (2026-11-19, user, for the deck): 'note' = the split explained in a line under the
     table; 'total' = a Total row at the end of the table carrying that line as its meta (and the warning).
     The on-page toggle was removed (user, 2026-11-19): the note is the default; ?shares=total shows the Total row. */
  const SHARE_NOTE = 'Of the overheads, 15% goes to the PIs and 15% to their departments, by these shares. The PI’s share counts for the project’s department; each co-PI’s for their own.';
  const shareLayoutParam = (new URLSearchParams(location.search).get('shares') || '').toLowerCase();
  const shareLayout = shareLayoutParam === 'total' ? 'total' : 'note';
  function paintShareTotals(box) {
    const piCell = box.querySelector('[data-pi-share]');
    if (piCell) piCell.textContent = piShare() + '%';
    const text = shareWarning();
    const warn = box.querySelector('.copi-share-warn');
    if (warn) { warn.textContent = text; warn.hidden = !text; }
    const totalCell = box.querySelector('[data-total-share]');
    if (totalCell) totalCell.textContent = (piShare() + coPiShareSum()) + '%';
    const totalMeta = box.querySelector('.copi-total-meta');
    if (totalMeta) {
      totalMeta.textContent = text || SHARE_NOTE;
      totalMeta.classList.toggle('cell-meta-warn', !!text);
    }
  }
  function renderCoPiChips() {
    const box = document.getElementById('coPiChips');
    if (!box) return;
    const UI = MyIITB.UI;
    // Search inline (2026-11-19, user): the table shows as soon as the answer is Yes; its last row is the co-PI search.
    const anchor = document.querySelector('#coPiSearchField .typeahead-anchor, #coPiChips .typeahead-anchor');
    const hadFocus = anchor && anchor.contains(document.activeElement);
    const field = document.getElementById('coPiSearchField');
    if (anchor && field) field.appendChild(anchor); // park it before the table is redrawn
    const show = coPiTableOn();
    box.hidden = !show;
    if (!show) { box.innerHTML = ''; syncMetadataSidebar(); renderOhShares(); return; }
    const withCoPis = selectedCoPis.length > 0;
    if (withCoPis) noCoPiDeclared = false;
    const esc = UI.escapeHtml;
    const personCell = (name, code, sub) => `<div class="copi-name">${esc(name)}</div>` +
      `<div class="cell-meta">${esc([code, sub].filter(Boolean).join(' · '))}</div>`;
    const piRow = `<tr class="copi-pi-row"><td>${personCell(sessionCtx.name || 'You', 'PI', '')}</td>` +
      `<td>${esc(projectDept())}<div class="cell-meta">Project department</div></td>` +
      `<td class="num"><span class="copi-share-fixed" data-pi-share>${piShare()}%</span></td><td></td></tr>`;
    // Declaration sits just outside the table, under it (2026-11-23, user — was part of the PI row). Needed only while
    // there is no co-PI; adding one unticks and greys it.
    const declareHtml = `<div class="copi-declare"><label class="radio-option${withCoPis ? ' is-soon' : ''}">` +
      `<input type="checkbox" id="fNoCoPiDeclare"${noCoPiDeclared ? ' checked' : ''}${withCoPis ? ' disabled' : ''}> ` +
      `<span>${esc(NO_COPI_DECLARATION)}</span></label></div>`;
    const rows = selectedCoPis.map((f, i) => `<tr><td>${personCell(f.name, f.code || '—', f.designation || '')}</td>` +
      `<td>${esc(f.dept || '—')}</td>` +
      `<td class="num"><span class="copi-share-input"><input class="field-input" type="number" min="0" max="100" step="1" inputmode="numeric" ` +
      `data-share="${i}" value="${Number(f.share) || 0}" aria-label="RDF share of ${esc(f.name)}">%</span></td>` +
      `<td class="center"><button type="button" class="copi-remove" data-i="${i}" aria-label="Remove ${esc(f.name)}" title="Remove"><svg class="icon" aria-hidden="true"><use href="#icon-trash"></use></svg></button></td></tr>`).join('');
    const totalLayout = shareLayout === 'total';
    const totalRow = totalLayout ? `<tr class="copi-total-row"><td colspan="2"><div class="copi-name">Total</div><div class="cell-meta copi-total-meta"></div></td>` +
      `<td class="num"><span class="copi-share-fixed" data-total-share>100%</span></td><td></td></tr>` : '';
    // The title is a form question above the table, like the department question (2026-11-22, user).
    box.innerHTML = `<div class="form-field copi-question"><label for="coPiSearch">Co-PIs and RDF shares</label></div><div class="table-card">` +
      `<table class="data-table copi-share-table"><colgroup><col class="copi-col-name"><col class="copi-col-dept"><col class="copi-col-share"><col class="copi-col-remove"></colgroup><thead><tr><th>Name</th><th>Department</th><th class="num">RDF share</th><th aria-label="Remove"></th></tr></thead>` +
      `<tbody>${piRow}${rows}<tr class="copi-add-row"><td colspan="4" data-copi-search></td></tr>${totalRow}</tbody></table></div>` + declareHtml +
      (totalLayout ? '' : `<p class="notice-line warn copi-share-warn" hidden></p>`); // no overheads hint under the table (2026-11-22, user)
    box.querySelectorAll('input[data-share]').forEach((inp) => {
      inp.addEventListener('input', () => {
        sharesByHand = true;
        const v = Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
        selectedCoPis[Number(inp.dataset.share)].share = v;
        paintShareTotals(box);
        renderOhShares();
        scheduleAutosave();
      });
    });
    box.querySelectorAll('button[data-i]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCoPis.splice(Number(btn.dataset.i), 1);
        if (!selectedCoPis.length) { sharesByHand = false; noCoPiDeclared = false; } // back to the default (unticked)
        evenShares();
        renderCoPiChips();
      });
    });
    const declare = box.querySelector('#fNoCoPiDeclare');
    if (declare) declare.addEventListener('change', () => { noCoPiDeclared = declare.checked; scheduleAutosave(); });
    const slot = box.querySelector('[data-copi-search]');
    if (slot && anchor) {
      slot.appendChild(anchor);
      if (hadFocus) { const q = document.getElementById('coPiSearch'); if (q) q.focus(); }
    }
    paintShareTotals(box);
    syncMetadataSidebar();
    renderOhShares();
  }

  function wireTypeahead(inputId, resultsId, getItems, onPick, emptyMsg, opts) {
    const input = document.getElementById(inputId);
    const results = document.getElementById(resultsId);
    const openOnEmpty = opts && opts.openOnEmpty;
    const keepValue = opts && opts.keepValue;

    function paint(qRaw) {
      const q = (qRaw || '').trim().toLowerCase();
      if (!q && !openOnEmpty) {
        results.style.display = 'none';
        return;
      }
      const items = getItems(q);
      if (!items.length) {
        results.innerHTML = '<div class="typeahead-empty">' + (emptyMsg || 'No matches') + '</div>';
        results.style.display = 'block';
        return;
      }
      results.innerHTML = items.map((it, i) =>
        `<div class="typeahead-item" data-i="${i}"><div class="ti-name">${it.label}</div>${it.meta ? `<div class="ti-meta">${it.meta}</div>` : ''}</div>`
      ).join('');
      results.style.display = 'block';
      results.querySelectorAll('.typeahead-item[data-i]').forEach((row) => {
        row.addEventListener('click', () => {
          const it = items[Number(row.dataset.i)];
          onPick(it);
          input.value = keepValue ? (it.value || input.value) : '';
          results.style.display = 'none';
          if (openOnEmpty) paint('');
        });
      });
    }

    input.addEventListener('input', () => paint(input.value));
    input.addEventListener('focus', () => paint(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = input.value.trim();
        if (keepValue) { results.style.display = 'none'; return; } // free text is already the value
        if (!q) return;
        onPick({ label: q, free: true });
        input.value = '';
        results.style.display = 'none';
      }
    });
    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !results.contains(e.target)) results.style.display = 'none';
    });
  }

  function parseInr(value) {
    if (value == null || value === '') return 0;
    const n = Number(String(value).replace(/[^0-9]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }

  function formatInr(n) {
    return Math.round(Number(n) || 0).toLocaleString('en-IN');
  }

  function gstRate() {
    return isGovtClient() ? 0 : 0.18;
  }

  function ohPctValue() {
    if ((TYPE_CONFIG[currentType] || {}).fixedOh) return 20;
    const el = document.getElementById('ohPctInput');
    const n = Number(el && el.value);
    return Number.isFinite(n) && n >= 0 ? n : 20;
  }

  function headsSum() {
    return budgetRowData.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  }

  function subHeadsSum(row) {
    return (row.subHeads || []).reduce((s, sh) => s + (Number(sh.amount) || 0), 0);
  }

  function hasSubHeads(row) {
    return !!(row && row.expandable && (row.subHeads || []).length);
  }

  // Used wherever a head's amount is set as a whole (Final Total trickle, etc.) rather than via
  // an individual sub-head edit: dumps the delta into the last sub-head row so head.amount stays
  // the sum of its parts — same "last touched absorbs the difference" rule, one level down.
  function setHeadAmountReflectingSubs(row, newAmt) {
    const amt = Math.max(0, Math.round(newAmt) || 0);
    if (!hasSubHeads(row)) {
      row.amount = amt;
      return;
    }
    const subs = row.subHeads;
    const otherSum = subs.slice(0, -1).reduce((s, sh) => s + (Number(sh.amount) || 0), 0);
    subs[subs.length - 1].amount = Math.max(0, amt - otherSum);
    row.amount = subHeadsSum(row);
  }

  // Direct edit of a head's own total while it has sub-heads: flexes the last-edited sub-head
  // (or the last row, if none has been individually touched yet) by the delta — mirrors
  // flexLastEdited() one level down.
  function flexLastEditedSub(row, target) {
    if (!hasSubHeads(row)) {
      row.amount = Math.max(0, Math.round(target) || 0);
      return;
    }
    const subs = row.subHeads;
    const current = subHeadsSum(row);
    const delta = target - current;
    const idx = (row.lastEditedSub != null && subs[row.lastEditedSub]) ? row.lastEditedSub : subs.length - 1;
    subs[idx].amount = Math.max(0, (Number(subs[idx].amount) || 0) + delta);
    row.amount = subHeadsSum(row);
  }

  function stackSum() {
    return headsSum() + frozenOh + frozenGst;
  }

  function resetFinanceState() {
    lastEditedKey = null;
    frozenOh = 0;
    frozenGst = 0;
    financeTrickled = false;
    installmentCount = 1;
    installmentAmounts = [];
    installmentsCustom = false;
    const countEl = document.getElementById('fInstallmentCount');
    if (countEl) countEl.value = '1';
  }

  function computeStandardTotals(rows, ohPct) {
    const list = rows || budgetRowData;
    const pct = ohPct != null ? ohPct : ohPctValue();
    const headTotal = list.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const ohBase = list.filter((r) => r.ohEligible).reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const overhead = Math.round(ohBase * (pct / 100));
    const npc = headTotal + overhead;
    const isGovt = isGovtClient();
    const gst = isGovt ? 0 : Math.round(npc * 0.18);
    const grand = npc + gst;
    return { headTotal, ohBase, overhead, npc, gst, grand, ohPct: pct, isGovt };
  }

  function equalizeInstallments(total) {
    const n = Math.max(1, installmentCount);
    const t = Math.max(0, Math.round(Number(total) || 0));
    if (n === 1) {
      installmentAmounts = [];
      return;
    }
    const each = Math.floor(t / n);
    const rem = t - each * n;
    installmentAmounts = [];
    for (let i = 0; i < n; i++) {
      installmentAmounts.push(each + (i === n - 1 ? rem : 0));
    }
  }

  // Evenly spreads `amountToAdd` (can be negative) across `amounts[indices]`, flooring each at ₹0
  // and rolling any shortfall from a floored entry into the next pass across the remaining rows.
  function distributeEvenly(indices, amounts, amountToAdd) {
    let room = indices.slice();
    let remaining = amountToAdd;
    let guard = 0;
    while (room.length && Math.abs(remaining) > 0.5 && guard++ < 20) {
      const share = remaining / room.length;
      const next = [];
      let applied = 0;
      room.forEach((i) => {
        const cur = Number(amounts[i]) || 0;
        const proposed = cur + share;
        if (proposed < 0) {
          applied += -cur;
          amounts[i] = 0;
        } else {
          amounts[i] = proposed;
          applied += share;
          next.push(i);
        }
      });
      remaining -= applied;
      room = next;
    }
  }

  // Installments always sum to Final Total. Editing one caps it at Final Total and spreads the
  // delta evenly across the other rows (floored at ₹0) — not last-edited-first like the budget
  // heads, since there's no OH/GST asymmetry here to justify prioritizing one row over another.
  function redistributeInstallmentEdit(index, rawNewAmount) {
    const n = installmentAmounts.length;
    if (!n) return;
    const total = stackSum();
    const newAmount = Math.max(0, Math.min(Math.round(rawNewAmount), total));
    const old = Number(installmentAmounts[index]) || 0;
    const delta = newAmount - old;
    installmentAmounts[index] = newAmount;

    const others = [];
    for (let i = 0; i < n; i++) if (i !== index) others.push(i);
    distributeEvenly(others, installmentAmounts, -delta);
  }

  function paintInstallmentRows(focusedEl) {
    const wrap = document.getElementById('installmentRows');
    if (!wrap) return;
    installmentAmounts.forEach((amt, i) => {
      const inp = wrap.querySelector('input[data-inst-index="' + i + '"]');
      if (inp && inp !== focusedEl) inp.value = formatInr(amt);
    });
  }

  function renderInstallmentRows() {
    const wrap = document.getElementById('installmentRows');
    if (!wrap) return;
    const n = Math.max(1, installmentCount);
    const instHint = document.querySelector('#financialSection .installment-hint');
    if (instHint) instHint.hidden = n <= 1;
    if (n <= 1) {
      wrap.innerHTML = '';
      return;
    }
    if (installmentAmounts.length !== n) equalizeInstallments(stackSum());
    wrap.innerHTML = installmentAmounts.map((amt, i) =>
      '<div class="budget-row">' +
        '<span class="b-label">Installment ' + (i + 1) + '</span>' +
        '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(amt) + '" data-inst-index="' + i + '">' +
      '</div>'
    ).join('');
    wrap.querySelectorAll('input[data-inst-index]').forEach((inp) => {
      inp.addEventListener('input', () => {
        installmentsCustom = true;
        redistributeInstallmentEdit(Number(inp.dataset.instIndex), parseInr(inp.value));
        paintInstallmentRows(inp);
      });
      inp.addEventListener('blur', () => {
        const i = Number(inp.dataset.instIndex);
        redistributeInstallmentEdit(i, parseInr(inp.value));
        paintInstallmentRows(null);
      });
    });
  }

  function maybeResplitInstallments() {
    if (installmentCount > 1 && !installmentsCustom) {
      equalizeInstallments(stackSum());
      renderInstallmentRows();
    }
  }

  function setInputIfAway(id, value, focused) {
    const el = document.getElementById(id);
    if (!el || focused === el) return;
    if (el.tagName === 'INPUT') el.value = value;
    else el.textContent = value;
  }

  function syncSummaryChrome() {
    const cfg = TYPE_CONFIG[currentType] || TYPE_CONFIG.sponsored;
    const ohLabel = document.getElementById('ohLabelText');
    if (ohLabel) ohLabel.textContent = cfg.ohLabel || 'Overheads';
    const ohAt = document.getElementById('ohAtText');
    if (ohAt) ohAt.textContent = cfg.ohAt || ' @ ';
    // Consultancy (2026-11-19, user): overheads are fixed — no rate box, just "Total overheads".
    const rateWrap = document.getElementById('ohRateWrap');
    if (rateWrap) rateWrap.hidden = !!cfg.fixedOh;
    // Funds layout (2026-11-19, user): what the overheads are charged on (consultancy) and one line on where they go.
    const onNote = document.getElementById('ohOnNote');
    if (onNote) { onNote.textContent = cfg.ohOn || ''; onNote.hidden = !cfg.ohOn; }
    const basis = document.getElementById('ohBasisLine');
    if (basis) basis.textContent = cfg.ohBasis || '';
    const gstLabel = document.getElementById('gstLabelText');
    const govt = isGovtClient();
    if (gstLabel) gstLabel.textContent = 'GST 18%';
    const gstRow = document.getElementById('gstRow');
    if (gstRow) gstRow.style.display = govt ? 'none' : '';
    const govtNote = document.getElementById('govtGstNote');
    if (govtNote) govtNote.hidden = !govt;
    const note = document.getElementById('consultancyNote');
    if (note) note.hidden = currentType !== 'consultancy';
  }

  function syncFinanceFields(except) {
    financeSyncing = true;
    const focused = document.activeElement;
    budgetRowData.forEach((row, i) => {
      if (except !== 'head-' + i) {
        const inp = document.querySelector('#budgetRows input[data-head-amount][data-row-index="' + i + '"]');
        if (inp && inp !== focused) inp.value = formatInr(row.amount);
      }
      (row.subHeads || []).forEach((sh, si) => {
        if (except === 'sub-' + i + '-' + si) return;
        const sInp = document.querySelector('#budgetRows input[data-sub-amount][data-row-index="' + i + '"][data-sub-index="' + si + '"]');
        if (sInp && sInp !== focused) sInp.value = formatInr(sh.amount);
      });
    });
    setInputIfAway('fOhAmount', formatInr(frozenOh), focused);
    // Provisional 70 / 30 overhead share (Phase 2, 2026-11-11) — replaces the 50-50 note.
    renderOhShares();
    setInputIfAway('fGstAmount', formatInr(frozenGst), focused);
    if (except !== 'final') {
      const sum = stackSum();
      setInputIfAway('fFinalTotal', sum ? formatInr(sum) : '', focused);
    }
    syncSummaryChrome();
    maybeResplitInstallments();
    financeSyncing = false;
  }

  function freezeOhGstFromFormula() {
    const t = computeStandardTotals(budgetRowData, ohPctValue());
    frozenOh = t.overhead;
    frozenGst = t.gst;
  }

  function trickleFromFinal(target) {
    if (target <= 0 || !budgetRowData.length) {
      budgetRowData.forEach((row) => { row.amount = 0; });
      frozenOh = 0;
      frozenGst = 0;
      financeTrickled = false;
      syncFinanceFields();
      return;
    }
    const r = ohPctValue() / 100;
    const g = gstRate();
    const n = budgetRowData.length;
    const k = budgetRowData.filter((h) => h.ohEligible).length;
    const factor = (1 + g) * (1 + (r * k) / n);
    const base = Math.max(0, Math.round(target / factor));
    const each = Math.floor(base / n);
    const rem = base - each * n;
    budgetRowData.forEach((row, i) => {
      setHeadAmountReflectingSubs(row, each + (i === n - 1 ? rem : 0));
    });

    let guard = 0;
    while (guard++ < 80) {
      const { grand } = computeStandardTotals(budgetRowData, ohPctValue());
      const diff = target - grand;
      if (diff === 0) break;
      const step = Math.round(diff / factor) || (diff > 0 ? 1 : -1);
      const last = budgetRowData[n - 1];
      setHeadAmountReflectingSubs(last, Math.max(0, last.amount + step));
    }
    freezeOhGstFromFormula();
    // OH and GST round to whole rupees, so a ₹1 step on a head can move the total by ₹1–2 and the
    // loop above can land a rupee off. Put any leftover on the last head so heads + OH + GST = target.
    const residual = target - stackSum();
    if (residual) {
      const last = budgetRowData[n - 1];
      setHeadAmountReflectingSubs(last, Math.max(0, last.amount + residual));
    }
    financeTrickled = true;
    lastEditedKey = null;
    installmentsCustom = false;
    equalizeInstallments(target);
    renderInstallmentRows();
    syncFinanceFields();
  }

  function flexLastEdited(target) {
    const key = lastEditedKey;
    if (!key || key.indexOf('head-') !== 0) {
      trickleFromFinal(target);
      return;
    }
    const current = stackSum();
    const delta = target - current;
    const i = Number(key.slice(5));
    const row = budgetRowData[i];
    if (row) {
      // The head's change also moves OH (if eligible) and GST, so it takes delta ÷ that markup.
      const r = row.ohEligible ? ohPctValue() / 100 : 0;
      const step = Math.round(delta / ((1 + r) * (1 + gstRate())));
      setHeadAmountReflectingSubs(row, Math.max(0, (Number(row.amount) || 0) + step));
    }
    freezeOhGstFromFormula();
    // Rounding leftover lands on the same head so the stack equals the typed total exactly.
    const residual = target - stackSum();
    if (row && residual) setHeadAmountReflectingSubs(row, Math.max(0, (Number(row.amount) || 0) + residual));
    financeTrickled = true;
    if (!installmentsCustom) {
      equalizeInstallments(stackSum());
      renderInstallmentRows();
    }
    syncFinanceFields('final');
  }

  // Head edit: the edited head just takes the new value — Final Total is not conserved by
  // draining the other two heads, it simply recomputes as the new sum (+ OH + GST) below.
  // Editing Final Total directly is the separate case that flexes a head — see flexLastEdited().
  // When the head has sub-heads, editing its total directly flexes the last-edited sub-head by
  // the delta instead of overwriting — same rule, one level down (flexLastEditedSub()).
  function redistributeHeadEdit(index, newAmount) {
    const row = budgetRowData[index];
    if (hasSubHeads(row)) flexLastEditedSub(row, newAmount);
    else row.amount = newAmount;
    financeTrickled = true;
    freezeOhGstFromFormula();
  }

  function onHeadAmountInput(editedIndex, rawValue) {
    if (financeSyncing) return;
    redistributeHeadEdit(editedIndex, Math.max(0, parseInr(rawValue)));
    lastEditedKey = 'head-' + editedIndex;
    syncFinanceFields('head-' + editedIndex);
  }

  function finalizeHeadAmountField(editedIndex, inp) {
    redistributeHeadEdit(editedIndex, Math.max(0, parseInr(inp.value)));
    inp.value = formatInr(budgetRowData[editedIndex].amount);
    lastEditedKey = 'head-' + editedIndex;
    syncFinanceFields();
  }

  function toggleBudgetBand(rowIndex) {
    const row = budgetRowData[rowIndex];
    if (!row || !row.expandable) return;
    row.expanded = !row.expanded;
    if (row.expanded && row.fixedSubs) {
      // Consultancy Fees (2026-11-19, user): CF, CPTS and LF are always all listed — no picking from a dropdown.
      const have = row.subHeads || [];
      row.subHeads = row.options.map((o) => have.find((sh) => sh.label === o) || { label: o, amount: 0 });
    } else if (row.expanded && !(row.subHeads || []).length) {
      row.subHeads = [{ label: '', amount: 0 }];
    }
    renderBudgetRows();
  }

  // Selecting a sub-head label in the last row auto-appends a fresh blank row underneath it,
  // so the wizard never makes the user click a separate "add row" control.
  function onSubHeadSelect(rowIndex, subIndex, value) {
    const row = budgetRowData[rowIndex];
    if (!row || !row.subHeads[subIndex]) return;
    row.subHeads[subIndex].label = value;
    if (value && subIndex === row.subHeads.length - 1) {
      row.subHeads.push({ label: '', amount: 0 });
    }
    renderBudgetRows();
  }

  function removeSubHead(rowIndex, subIndex) {
    const row = budgetRowData[rowIndex];
    if (!row || row.subHeads.length <= 1) return;
    row.subHeads.splice(subIndex, 1);
    if (row.lastEditedSub === subIndex) row.lastEditedSub = null;
    row.amount = subHeadsSum(row);
    financeTrickled = true;
    freezeOhGstFromFormula();
    renderBudgetRows();
  }

  function onSubHeadAmountInput(rowIndex, subIndex, rawValue) {
    if (financeSyncing) return;
    const row = budgetRowData[rowIndex];
    if (!row || !row.subHeads[subIndex]) return;
    row.subHeads[subIndex].amount = Math.max(0, parseInr(rawValue));
    row.lastEditedSub = subIndex;
    row.amount = subHeadsSum(row);
    lastEditedKey = 'head-' + rowIndex;
    financeTrickled = true;
    freezeOhGstFromFormula();
    syncFinanceFields('sub-' + rowIndex + '-' + subIndex);
  }

  function finalizeSubHeadAmountField(rowIndex, subIndex, inp) {
    const row = budgetRowData[rowIndex];
    if (!row || !row.subHeads[subIndex]) return;
    row.subHeads[subIndex].amount = Math.max(0, parseInr(inp.value));
    inp.value = formatInr(row.subHeads[subIndex].amount);
    row.lastEditedSub = subIndex;
    row.amount = subHeadsSum(row);
    lastEditedKey = 'head-' + rowIndex;
    financeTrickled = true;
    freezeOhGstFromFormula();
    syncFinanceFields();
  }

  function onFinalTotalInput() {
    if (financeSyncing) return;
    const target = parseInr((document.getElementById('fFinalTotal') || {}).value);
    if (!lastEditedKey) trickleFromFinal(target);
    else flexLastEdited(target);
  }

  function finalizeFinalTotal() {
    const el = document.getElementById('fFinalTotal');
    if (!el) return;
    const target = parseInr(el.value);
    if (!lastEditedKey) trickleFromFinal(target);
    else flexLastEdited(target);
    el.value = stackSum() ? formatInr(stackSum()) : '';
  }

  /** Reason box under the overheads row — only when the rate is not the default 20% (2026-11-18, user). */
  function ohRateChanged() {
    return !isSeedLike() && ohPctValue() !== 20;
  }
  function syncOhReason() {
    const f = document.getElementById('ohReasonField');
    if (f) f.hidden = !ohRateChanged();
  }

  function onOhPctInput() {
    syncOhReason();
    if (financeSyncing) return;
    freezeOhGstFromFormula();
    financeTrickled = true;
    if (!installmentsCustom) {
      equalizeInstallments(stackSum());
      renderInstallmentRows();
    }
    syncFinanceFields();
  }

  function applyGovtGstRule() {
    if (isGovtClient()) frozenGst = 0;
    else if (financeTrickled) {
      const t = computeStandardTotals(budgetRowData, ohPctValue());
      frozenGst = t.gst;
    }
    syncFinanceFields();
  }

  function syncInstallmentWord() {
    const w = document.getElementById('installmentWord');
    if (w) w.textContent = installmentCount > 1 ? 'installments' : 'installment';
  }

  function wireFinanceSummary() {
    const finalEl = document.getElementById('fFinalTotal');
    if (finalEl && !finalEl.dataset.wired) {
      finalEl.dataset.wired = '1';
      finalEl.addEventListener('input', onFinalTotalInput);
      finalEl.addEventListener('blur', finalizeFinalTotal);
    }
    const ohPct = document.getElementById('ohPctInput');
    if (ohPct && !ohPct.dataset.wired) {
      ohPct.dataset.wired = '1';
      ohPct.addEventListener('input', onOhPctInput);
    }
    const ohToggle = document.getElementById('ohToggle');
    if (ohToggle && !ohToggle.dataset.wired) {
      ohToggle.dataset.wired = '1';
      ohToggle.addEventListener('click', () => { ohBreakdownOpen = !ohBreakdownOpen; renderOhShares(); });
    }
    const instCount = document.getElementById('fInstallmentCount');
    if (instCount && !instCount.dataset.wired) {
      instCount.dataset.wired = '1';
      instCount.addEventListener('input', () => {
        installmentCount = Math.max(1, Math.floor(Number(instCount.value) || 1));
        syncInstallmentWord();
        installmentsCustom = false;
        equalizeInstallments(stackSum());
        renderInstallmentRows();
      });
    }
  }

  function subHeadOptionsHtml(row, selectedLabel) {
    const UI = MyIITB.UI;
    const used = new Set((row.subHeads || []).map((sh) => sh.label).filter(Boolean));
    const opts = (row.options || []).filter((o) => o === selectedLabel || !used.has(o));
    return '<option value="">Select head…</option>' +
      opts.map((o) => '<option value="' + UI.escapeHtml(o) + '"' + (o === selectedLabel ? ' selected' : '') + '>' + UI.escapeHtml(o) + '</option>').join('');
  }

  function subHeadRowsHtml(row, rowIndex) {
    const UI = MyIITB.UI;
    if (row.fixedSubs) {
      // Fixed sub-heads (consultancy Fees): the name as plain text, no × and no dropdown.
      return (row.subHeads || []).map((sh, si) =>
        '<div class="budget-subhead-row">' +
          '<span aria-hidden="true"></span>' +
          '<span class="budget-subhead-name">' + UI.escapeHtml(sh.label) + '</span>' +
          '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(sh.amount) + '" data-sub-amount data-row-index="' + rowIndex + '" data-sub-index="' + si + '" aria-label="' + UI.escapeHtml(sh.label) + '">' +
          '<span class="budget-head-col" aria-hidden="true"></span>' +
        '</div>'
      ).join('');
    }
    return (row.subHeads || []).map((sh, si) =>
      // Ledger columns (2026-11-17, user): × · sub-head · sub-head amount (inner column) · the head's column left empty.
      '<div class="budget-subhead-row">' +
        '<button type="button" class="inventor-remove" data-sub-remove data-row-index="' + rowIndex + '" data-sub-index="' + si + '" aria-label="Remove"' + (row.subHeads.length <= 1 ? ' disabled' : '') + '>×</button>' +
        '<select class="field-input" data-sub-select data-row-index="' + rowIndex + '" data-sub-index="' + si + '">' +
          subHeadOptionsHtml(row, sh.label) +
        '</select>' +
        '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(sh.amount) + '" data-sub-amount data-row-index="' + rowIndex + '" data-sub-index="' + si + '">' +
        '<span class="budget-head-col" aria-hidden="true"></span>' +
      '</div>'
    ).join('');
  }

  // Equipment / Non-Equipment / Salary Component render as zebra-striped rows inside one shared
  // band (same table-list language as the Seed Grant Base/Extended blocks), not as three separate
  // cards — each row can still expand in place to show its own nested, independently-striped
  // sub-head rows.
  function renderBudgetRows() {
    const container = document.getElementById('budgetRows');
    container.innerHTML = '';
    // Box 1 of 3 (Phase 2): every type's heads sit in one band.
    const band = document.createElement('div');
    if (band) {
      band.className = 'budget-band';
      container.appendChild(band);
    }
    budgetRowData.forEach((row, i) => {
      const wrap = document.createElement('div');
      if (row.expandable) {
        wrap.className = 'budget-head-block' + (row.expanded ? ' is-expanded' : '');
        wrap.innerHTML =
          '<div class="budget-row budget-band-head">' +
            '<span class="b-label">' +
              '<button type="button" class="budget-band-toggle" data-toggle-index="' + i + '" aria-label="' + (row.expanded ? 'Collapse' : 'Expand') + ' ' + row.label + '">' + (row.expanded ? '−' : '+') + '</button>' +
              row.label +
            '</span>' +
            '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(row.amount) + '" data-head-amount data-row-index="' + i + '">' +
          '</div>' +
          (row.meta && !row.expanded ? '<div class="budget-row-meta">' + row.meta + '</div>' : '') +
          (row.expanded ? '<div class="budget-subheads">' + subHeadRowsHtml(row, i) + '</div>' : '');
        band.appendChild(wrap);
      } else if (band) {
        wrap.className = 'budget-head-block';
        wrap.innerHTML = '<div class="budget-row budget-band-head"><span class="b-label">' + row.label + '</span>' +
          '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(row.amount) + '" data-head-amount data-row-index="' + i + '"></div>' +
          (row.meta ? '<div class="budget-row-meta">' + row.meta + '</div>' : '');
        band.appendChild(wrap);
      } else {
        wrap.className = 'budget-row';
        wrap.innerHTML = '<span class="b-label">' + row.label + '</span>' +
          '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(row.amount) + '" data-head-amount data-row-index="' + i + '">';
        container.appendChild(wrap);
        if (row.meta) {
          const meta = document.createElement('div');
          meta.className = 'budget-row-meta';
          meta.textContent = row.meta;
          container.appendChild(meta);
        }
      }
    });
    container.querySelectorAll('input[data-head-amount]').forEach((inp) => {
      const idx = Number(inp.dataset.rowIndex);
      inp.addEventListener('input', () => onHeadAmountInput(idx, inp.value));
      inp.addEventListener('blur', () => finalizeHeadAmountField(idx, inp));
    });
    container.querySelectorAll('button[data-toggle-index]').forEach((btn) => {
      btn.addEventListener('click', () => toggleBudgetBand(Number(btn.dataset.toggleIndex)));
    });
    container.querySelectorAll('select[data-sub-select]').forEach((sel) => {
      sel.addEventListener('change', () => onSubHeadSelect(Number(sel.dataset.rowIndex), Number(sel.dataset.subIndex), sel.value));
    });
    container.querySelectorAll('input[data-sub-amount]').forEach((inp) => {
      inp.addEventListener('input', () => onSubHeadAmountInput(Number(inp.dataset.rowIndex), Number(inp.dataset.subIndex), inp.value));
      inp.addEventListener('blur', () => finalizeSubHeadAmountField(Number(inp.dataset.rowIndex), Number(inp.dataset.subIndex), inp));
    });
    container.querySelectorAll('button[data-sub-remove]').forEach((btn) => {
      btn.addEventListener('click', () => removeSubHead(Number(btn.dataset.rowIndex), Number(btn.dataset.subIndex)));
    });
    wireFinanceSummary();
    syncFinanceFields();
    renderInstallmentRows();
  }

  function renderSeedRows(containerId, data) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    data.forEach((row, i) => {
      const div = document.createElement('div');
      div.className = 'seed-row';
      div.innerHTML = `<span class="b-label">${row.label}</span>` +
        `<input class="field-input" type="text" placeholder="Remarks" value="${row.remarks}" data-remarks-index="${i}">` +
        `<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="${formatInr(row.amount)}" data-amount-index="${i}">`;
      container.appendChild(div);
    });
    container.querySelectorAll('input[data-amount-index]').forEach((inp) => {
      inp.addEventListener('input', () => {
        data[Number(inp.dataset.amountIndex)].amount = parseInr(inp.value);
        recalcSeed();
      });
      inp.addEventListener('blur', () => {
        const i = Number(inp.dataset.amountIndex);
        data[i].amount = parseInr(inp.value);
        inp.value = formatInr(data[i].amount);
        recalcSeed();
      });
    });
    container.querySelectorAll('input[data-remarks-index]').forEach((inp) => {
      inp.addEventListener('input', () => { data[Number(inp.dataset.remarksIndex)].remarks = inp.value; });
    });
  }

  function recalcSeed() {
    const baseTotal = seedBase.reduce((s, r) => s + r.amount, 0);
    const extTotal = seedExt.reduce((s, r) => s + r.amount, 0);
    const baseBalance = SEED_CEILING - baseTotal;
    const extBalance = baseBalance - extTotal;
    document.getElementById('seedBaseTotal').textContent = '₹' +baseTotal.toLocaleString('en-IN');
    document.getElementById('seedBaseBalance').textContent = '₹' +Math.max(baseBalance, 0).toLocaleString('en-IN');
    document.getElementById('seedExtTotal').textContent = '₹' +extTotal.toLocaleString('en-IN');
    document.getElementById('seedExtBalance').textContent = '₹' +Math.max(extBalance, 0).toLocaleString('en-IN');
    document.getElementById('seedGrandTotal').textContent = '₹' +(baseTotal + extTotal).toLocaleString('en-IN');
  }

  function renderFinancialStep() {
    const isSeed = isSeedLike();
    document.getElementById('financialStandard').style.display = isSeed ? 'none' : 'block';
    document.getElementById('financialSeed').style.display = isSeed ? 'block' : 'none';
    const hint = document.getElementById('financialHeadsHint');
    if (hint && !isSeed) {
      // Budget heading above (2026-11-17, user); the installment rule sits under its own field.
      hint.textContent = 'Totals add up as you type. Change the Final total and the head you last edited adjusts to match.';
    }
    if (!isSeed) {
      if (!budgetRowData.length) budgetRowData = JSON.parse(JSON.stringify(TYPE_CONFIG[currentType].baseHeads));
      renderBudgetRows();
    } else {
      renderSeedRows('seedBaseRows', seedBase);
      renderSeedRows('seedExtRows', seedExt);
      recalcSeed();
    }
  }

  function clearFieldInvalid() {
    document.querySelectorAll('.field-invalid').forEach((el) => el.classList.remove('field-invalid'));
  }

  function showFormErrors(bannerId, missing) {
    const banner = document.getElementById(bannerId);
    if (!banner) return;
    if (!missing.length) {
      banner.hidden = true;
      banner.innerHTML = '';
      return;
    }
    banner.hidden = false;
    banner.innerHTML = '<strong>This project can\'t be submitted until these fields are filled:</strong><ul>' +
      missing.map((m) => '<li>' + m.label + '</li>').join('') + '</ul>';
    clearFieldInvalid();
    missing.forEach((m) => {
      if (m.el) m.el.classList.add('field-invalid');
    });
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const first = missing.find((m) => m.el);
    if (first && first.el.focus) {
      try { first.el.focus(); } catch (e) { /* ignore */ }
    } else if (first && first.el && first.el.querySelector) {
      const focusable = first.el.querySelector('button, input, select, textarea');
      if (focusable) focusable.focus();
    }
  }

  function toggleActiveVal(id) {
    const r = document.querySelector('#' + id + ' input[type="radio"]:checked');
    return r ? r.value : '';
  }

  // New Project enforces its * fields (2026-11-10) — the first form switched on. Other forms still follow
  // the global walkthrough flag. Skip for a demo with ?mandates=off on the address.
  function projectMandatesOff() {
    return new URLSearchParams(location.search).get('mandates') === 'off';
  }

  function collectStep1Missing() {
    if (projectMandatesOff()) return [];
    const missing = [];
    const titleEl = document.getElementById('fTitle');
    if (!titleEl.value.trim()) missing.push({ label: 'Title', el: titleEl });
    // Every * field is checked, nothing else (2026-11-10). Type has no default, so the PI picks it.
    if (!document.querySelector('input[name="fType"]:checked')) {
      missing.push({ label: 'Type', el: document.querySelector('input[name="fType"]') });
    }
    const scopeEl = document.getElementById('fBrief');
    if (scopeEl && !scopeEl.value.trim()) missing.push({ label: 'Project scope', el: scopeEl });
    const deptEl = document.getElementById('fDepartment');
    if (deptEl && !deptEl.value) missing.push({ label: 'Department', el: deptEl });

    if (!isSeedLike()) {
      const clientEl = document.getElementById('fClientName');
      if (!clientEl.value.trim()) missing.push({ label: 'Client Name', el: clientEl });
      if (!getClientKind()) {
        missing.push({ label: 'Client type', el: document.getElementById('clientTypeGroup') });
      }

      // Yes/No questions always have an answer now (No by default); only the follow-up that a
      // Yes opens is required (UI rule 1).
      if (getAgreementType() !== 'standard' && mouHasActive === 'yes') {
        const link = document.getElementById('fMouLink');
        if (!link || !link.value) missing.push({ label: 'Link to an MOU', el: link || document.getElementById('mouBlock') });
      }
    }

    if (coPiTableOn() && !hasCoPi() && !noCoPiDeclared) {
      missing.push({ label: 'Add a co-PI, or tick the declaration under your name', el: document.getElementById('fNoCoPiDeclare') || document.getElementById('coPiSearch') });
    } else if (hasCoPi() && coPiShareSum() >= 100) {
      missing.push({ label: 'RDF shares (the co-PIs’ shares must leave the PI some)', el: document.querySelector('#coPiChips input[data-share]') });
    }

    if (ohRateChanged() && !document.getElementById('fOhReason').value.trim()) {
      missing.push({ label: 'Reason for changing the overheads', el: document.getElementById('fOhReason') });
    }

    if (toggleActiveVal('coiToggle') === 'yes' && !document.getElementById('fCoiReason').value.trim()) {
      missing.push({ label: 'Conflict of interest — remark', el: document.getElementById('fCoiReason') });
    }

    const years = Number(document.getElementById('fDurationYears').value) || 0;
    const months = Number(document.getElementById('fDurationMonths').value) || 0;
    const days = Number(document.getElementById('fDurationDays').value) || 0;
    if (years + months + days <= 0) {
      missing.push({ label: 'Project Duration (at least one of years / months / days)', el: document.getElementById('fDurationYears') });
    }
    if (!document.getElementById('fProjectEndDate').value) {
      missing.push({ label: 'Project End Date', el: document.getElementById('fProjectEndDate') });
    }
    if (!ethicsNeededChoice) {
      missing.push({ label: 'Institute ethics / biosafety clearance', el: document.getElementById('ethicsChecks') });
    }

    if (ethicsNeededChoice === 'yes' && ethicsStatus === 'received' && !ethicsDoc) {
      missing.push({ label: 'Ethics / biosafety clearance document', el: document.getElementById('ethicsDocDrop') });
    }
    if (ethicsNeededChoice === 'yes' && ethicsStatus !== 'received' && !ethicsDeclared) {
      missing.push({ label: 'Ethics / biosafety clearance declaration', el: document.getElementById('ethicsDeclRow') });
    }
    if (ethicsNeededChoice === 'yes' && !ethicsProposalType) {
      missing.push({ label: 'Ethics Proposal Type (A / B / C)', el: document.getElementById('ethicsProposalRadios') || document.getElementById('ethicsDetailPanel') });
    }

    return missing;
  }

  function collectStep2Missing() {
    if (projectMandatesOff()) return [];
    const missing = [];
    if (isSeedLike()) {
      const grand = seedBase.reduce((s, r) => s + r.amount, 0) + seedExt.reduce((s, r) => s + r.amount, 0);
      if (grand <= 0) {
        missing.push({ label: 'Seed grant budget (at least one amount)', el: document.getElementById('seedBaseRows') });
      }
    } else {
      if (stackSum() <= 0) {
        missing.push({ label: 'Final total', el: document.getElementById('fFinalTotal') });
      }
    }
    return missing;
  }

  function financialCardEl() {
    return document.getElementById('sec-financial') || document.getElementById('financialSection');
  }

  function isFinancialOpen() {
    const el = financialCardEl();
    return !!(el && el.style.display !== 'none');
  }

  function setEditNav(section) {
    const info = document.getElementById('navProjectInfo');
    const fin = document.getElementById('navFinancial');
    if (info) info.classList.toggle('active', section === 'info');
    if (fin) fin.classList.toggle('active', section === 'financial');
  }

  function syncSidebarTitle() {
    const titleEl = document.getElementById('sidebarTitle');
    const input = document.getElementById('fTitle');
    if (!titleEl || !input) return;
    const t = (input.value || '').trim();
    titleEl.textContent = t || 'Untitled project';
  }

  /** Show the funds part without checking step 1 (checks run at Submit). */
  function revealFinancialSection() {
    const card = financialCardEl();
    if (card) card.style.display = 'block';
    renderFinancialStep();
    if (!isSeedLike()) {
      renderInstallmentRows();
      syncFinanceFields();
    }
  }

  /** Who approves (2026-11-17, user): the PI's Head, the chosen department's Head when it is a
   *  different one, then the Dean R&D. Office of Dean R&D adds nothing. Active voice, no instruction. */
  function renderApprovalChain() {
    const el = document.getElementById('approvalChain');
    if (!el) return;
    const own = sessionCtx.dept || '';
    const pick = (document.getElementById('fDepartment') || {}).value || '';
    const other = pick && pick !== own && !/dean r&d/i.test(pick);
    // Wording (2026-11-19, user): only the Heads, "review and approve" — the Dean R&D isn't named here.
    el.textContent = other
      ? 'The Heads of ' + own + ' and ' + pick + ' will review and approve this project.'
      : 'The Head of ' + own + ' will review and approve this project.';
  }

  function openFinancialSection() {
    currentType = (document.querySelector('input[name="fType"]:checked') || {}).value || currentType;
    const missing = collectStep1Missing();
    showFormErrors('step1Errors', missing);
    if (missing.length) {
      setEditNav('info');
      const overview = document.getElementById('sec-overview') || document.getElementById('step1Card');
      if (overview) overview.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    document.getElementById('step1Errors').hidden = true;
    const toStep2 = document.getElementById('toStep2Btn');
    if (toStep2) toStep2.hidden = true;
    const card = financialCardEl();
    if (card) card.style.display = 'block';
    renderFinancialStep();
    setEditNav('financial');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function durationLabel() {
    const years = Number(document.getElementById('fDurationYears').value) || 0;
    const months = Number(document.getElementById('fDurationMonths').value) || 0;
    const days = Number(document.getElementById('fDurationDays').value) || 0;
    const parts = [];
    if (years) parts.push(years + (years === 1 ? ' Year' : ' Years'));
    if (months) parts.push(months + (months === 1 ? ' Month' : ' Months'));
    if (days) parts.push(days + (days === 1 ? ' Day' : ' Days'));
    return parts.length ? parts.join(' ') : '—';
  }

  function submitProject() {
    // One card now (2026-11-17): Submit checks the project details and the funds together.
    const missing = collectStep1Missing().concat(collectStep2Missing());
    document.getElementById('step1Errors').hidden = true;
    showFormErrors('step2Errors', missing);
    if (missing.length) return;

    const State = MyIITB.State;
    const state = State.getState();
    const title = document.getElementById('fTitle').value.trim() || 'Untitled Project';
    const typeLabel = currentType === 'internal'
      ? INTERNAL_TYPE_LABELS[document.getElementById('fInternalType').value]
      : ({ sponsored: 'Sponsored', consultancy: 'Consultancy' })[currentType];

    const total = isSeedLike()
      ? document.getElementById('seedGrandTotal').textContent
      : ('₹' +formatInr(stackSum()));

    const agreementMap = {
      standard: 'Standard Terms & Conditions',
      master: 'Master Agreement',
      specific: 'Specific Agreement'
    };
    const agreementKey = getAgreementType();
    const mouVisible = document.getElementById('agreementSection').style.display !== 'none'
      && getAgreementType() !== 'standard';
    const mouRequired = mouVisible;
    const prefix = isSeedLike() ? 'DRS' : currentType === 'consultancy' ? 'DRC' : 'DRP';
    // A saved draft keeps its id when submitted, so a link to it opens the submitted project.
    const id = draftId || ('proj-' + Date.now());
    const code = prefix + '/NEW/' + String(Date.now()).slice(-4);

    const budgetLines = isSeedLike()
      ? [
          ...seedBase.map((r) => ({ label: 'Base — ' + r.label, amount: '₹' +formatInr(r.amount) })),
          ...seedExt.map((r) => ({ label: 'Extended — ' + r.label, amount: '₹' +formatInr(r.amount) })),
          { label: 'Total (no overheads / GST)', amount: document.getElementById('seedGrandTotal').textContent }
        ]
      : budgetRowData.reduce((acc, r) => {
          const filled = (r.subHeads || []).filter((sh) => sh.label);
          if (filled.length) {
            filled.forEach((sh) => {
              acc.push({ label: r.label + ' — ' + sh.label, amount: '₹' + formatInr(sh.amount) });
            });
            acc.push({ label: r.label + ' (subtotal)', amount: '₹' + formatInr(r.amount) });
          } else {
            acc.push({ label: r.label, amount: '₹' + formatInr(r.amount), note: r.meta || '' });
          }
          return acc;
        }, []);
    if (!isSeedLike()) {
      budgetLines.push({
        label: 'Overheads @ ' + ohPctValue() + '%',
        amount: '₹' +formatInr(frozenOh),
        note: [
          // The share rows are shown under Overheads in View now (sponsored and consultancy), so no share text here.
          isGovtClient() ? 'GST not applicable — Government client.' : ''
        ].filter(Boolean).join(' · ')
      });
      if (!isGovtClient()) {
        budgetLines.push({ label: 'GST 18%', amount: '₹' +formatInr(frozenGst) });
      }
      budgetLines.push({ label: 'Final total', amount: '₹' +formatInr(stackSum()) });
      if (installmentCount > 1) {
        installmentAmounts.forEach((amt, i) => {
          budgetLines.push({ label: 'Installment ' + (i + 1), amount: '₹' +formatInr(amt) });
        });
      }
    }

    const ethicsProposalLabels = {
      A: 'Involves human participation and/or clinical, biological samples and/or radio-chemicals, radiation',
      B: 'Involves solvents, chemicals, drug intermediates and/or drugs'
    };
    const coiVal = toggleActiveVal('coiToggle');
    const mouLink = document.getElementById('fMouLink');
    const ethicsLink = document.getElementById('fEthicsLink');
    let ethicsLabel = 'Not answered';
    if (ethicsNeededChoice === 'no') ethicsLabel = 'Not Required';
    else if (ethicsNeededChoice === 'yes') {
      // One line per box ticked; the clearance is started on submit.
      ethicsLabel = ethicsProposalType.split(' + ').map((k) => ethicsProposalLabels[k] || k).join('; ');
    }

    let mouStatus = 'Not required';
    if (mouRequired) {
      if (mouHasActive === 'yes') {
        const mouOpt = mouLink && mouLink.selectedOptions && mouLink.selectedOptions[0];
        const mouLabel = mouOpt ? mouOpt.textContent.trim() : (mouLink && mouLink.value) || '';
        const linked = MyIITB.State.findById('mous', mouLink && mouLink.value);
        mouStatus = linked
          ? ((/^active/i.test(linked.status || '') ? 'Yes — Active (' : 'In progress (') + (linked.code || linked.id) + ')')
          : ('MOU on file' + (mouLabel ? ' (' + mouLabel + ')' : ''));
      } else if (mouHasActive === 'no') {
        mouStatus = 'Required — not signed yet';
      } else {
        mouStatus = 'Required — answer pending';
      }
    }

    const org = clientOrgMeta();
    const coPiPicks = hasCoPi() ? selectedCoPis : [];
    // Co-PIs accept before the Head sees it (2026-11-22, user — Drona story 2.1).
    const firstStage = coPiPicks.length ? 'awaiting-copi' : 'pending';
    const stageLabels = (state.statuses && state.statuses.projects) || {};

    State.upsert('projects', {
      id,
      code,
      title,
      typeLabel,
      status: firstStage,
      statusLabel: stageLabels[firstStage] || (coPiPicks.length ? 'Waiting for Co-PI approval' : "Waiting for Head's approval"),
      statusNote: coPiPicks.length ? 'Submitted just now · waiting for co-PIs to accept' : 'Submitted just now · awaiting Head',
      pi: sessionCtx.name || 'Anirudha Joshi',
      piCode: sessionCtx.code || 'A4J7O2',
      dept: document.getElementById('fDepartment').value || sessionCtx.dept || 'Industrial Design Centre',
      agency: isSeedLike() ? 'IRCC' : (document.getElementById('fClientName').value.trim() || '—'),
      clientName: document.getElementById('fClientName').value.trim() || (isSeedLike() ? 'IRCC' : '—'),
      clientType: isSeedLike() ? 'Internal' : org.clientType,
      clientOrg: isSeedLike() ? 'IRCC (Internal)' : org.label,
      clientGstin: document.getElementById('fClientGstin').value.trim() || '',
      clientTan: document.getElementById('fClientTan').value.trim() || '',
      nationality: isSeedLike() ? 'Indian' : org.nationality,
      contactPerson: [
        document.getElementById('fContactName').value.trim(),
        document.getElementById('fContactDesignation').value.trim()
      ].filter(Boolean).join(', ') || '—',
      contactPhone: document.getElementById('fContactPhone').value.trim() || '',
      contactEmail: document.getElementById('fContactEmail').value.trim() || '',
      agreementType: isSeedLike() ? 'Standard Terms & Conditions' : (agreementMap[agreementKey] || '—'),
      stdTermsAgreed: !isSeedLike() && agreementKey === 'standard' ? !!(document.getElementById('fStdTerms') || {}).checked : undefined,
      mouRequired,
      mouStatus,
      duration: durationLabel(),
      endDate: document.getElementById('fProjectEndDate').value || '—',
      facilities: facilitiesText() ? [facilitiesText()] : [],
      facilitiesText: facilitiesText(),
      supportingDocs: supportDocs.slice(),
      clients: readAdditionalClients(),
      hasCoPi: coPiPicks.length ? 'Yes' : 'No',
      // IRCC 'If no co-PI specified' declaration (2026-11-22): saved only when there is no co-PI.
      noCoPiDeclaration: coPiPicks.length || isSeedGrantSubType() ? null : noCoPiDeclared,
      ohPct: isSeedLike() ? null : ohPctValue(),
      ohReason: ohRateChanged() ? document.getElementById('fOhReason').value.trim() : '',
      ohShares: isSeedLike() || currentType === 'consultancy' ? null : ohShareList(frozenOh), // consultancy: View works it out (State.consultancyShares)
      ddfDepts: currentType === 'consultancy' ? projectDeptsForDdf() : null,
      instituteResources: readInstituteResources(),
      ethics: ethicsLabel,
      ethicsProposalType: ethicsNeededChoice === 'yes' ? ethicsProposalType : '',
      ethicsClearance: ethicsNeededChoice === 'yes' ? ethicsStatus : '',
      ethicsClearanceDoc: ethicsNeededChoice === 'yes' && ethicsStatus === 'received' ? ethicsDoc : '',
      ethicsDeclared: ethicsNeededChoice === 'yes' && ethicsStatus !== 'received' ? ethicsDeclared : null,
      brief: document.getElementById('fBrief').value.trim() || '—',
      coPis: coPiPicks.map((f) => f.name + (f.dept ? ' — ' + f.dept : '')),
      coPiInvites: coPiPicks.map((f) => ({
        code: (MyIITB.State.loginCodeFor ? MyIITB.State.loginCodeFor(f.code, f.name) : f.code) || '',
        name: f.name,
        dept: f.dept || '',
        share: Number(f.share) || 0,
        status: 'invited'
      })),
      // RDF shares (2026-11-19, user): who gets what share of the PIs' and departments' halves of the overheads.
      rdfShares: currentType === 'sponsored' && !isSeedLike() ? rdfPeople().map((p) => ({ name: p.name, code: p.code, role: p.role, dept: p.dept, share: p.share })) : null,
      coi: coiVal === 'yes' ? 'Yes' : 'No',
      coiReason: coiVal === 'yes' ? (document.getElementById('fCoiReason').value || '').trim() : '',
      total,
      balance: total,
      allotted: total,
      budgetLines,
      dealingStaff: '—',
      staff: '—',
      pendingWith: coPiPicks.length ? 'copi' : 'hod',
      paymentMode: installmentCount > 1 ? (installmentCount + ' installments') : 'Single Payment',
      installments: installmentCount > 1 ? installmentAmounts.slice() : null,
      submittedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      viewers: ['PI', 'HoD']
    });

    // Linked MOU (2026-11-18): record the link on the MOU too (linkedProjects, term) — in process or Active.
    const linkedMouId = mouRequired && mouHasActive === 'yes' && mouLink ? mouLink.value : '';
    if (linkedMouId && State.findById('mous', linkedMouId)) State.linkMouToProject(id, linkedMouId);

    const created = State.findById('projects', id);
    if (created) State.notifyCoPiInvites(created);

    // Submitted — the draft is gone and can no longer be deleted by its owner.
    clearTimeout(autosaveTimer);
    if (draftId) State.remove('projectDrafts', draftId);
    draftId = null;
    submitted = true;

    location.href = MyIITB.ROOT + 'drona/?view=projects';
  }

  /* ---------- Drafts: Save button + autosave + owner delete (UI rule 5, 2026-11-11) ----------
     Drafts live in their own `projectDrafts[]` collection — never in projects[] — so they never
     reach Head / Dean queues, landing counts or Today. The form is stored as a snapshot of its
     fields plus the JS state behind the dynamic parts (chips, budget heads, installments), and
     restored on `drona/projects/?draft=<id>#edit`. */
  let draftId = null;
  let draftCreatedAt = '';
  let autosaveTimer = null;
  let submitted = false;
  let restoring = false;

  function formFieldsSnapshot() {
    const root = document.getElementById('newProjectRoot');
    const out = { values: {}, radios: {} };
    root.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type === 'radio') {
        if (el.checked && el.name) out.radios[el.name] = el.value;
        return;
      }
      if (el.type === 'checkbox') {
        if (el.id) out.values[el.id] = el.checked;
        return;
      }
      if (el.id) out.values[el.id] = el.value;
    });
    out.institutions = Array.from(root.querySelectorAll('.additional-institution')).map((b) => Number(b.dataset.inst));
    return out;
  }

  function draftSnapshot() {
    return {
      fields: formFieldsSnapshot(),
      vars: {
        currentType, budgetRowData, mouHasActive, ethicsNeededChoice, ethicsHasExisting, ethicsProposalType, ethicsStatus, ethicsDoc, ethicsDeclared,
        selectedCoPis, sharesByHand, noCoPiDeclared, supportDocs, seedBase, seedExt, lastEditedKey, frozenOh, frozenGst,
        financeTrickled, installmentCount, installmentAmounts, installmentsCustom, institutionCount,
        financialOpen: isFinancialOpen()
      }
    };
  }

  function savedTimeLabel() {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function saveDraft(manual) {
    if (submitted || restoring) return;
    const State = MyIITB.State;
    if (!draftId) {
      draftId = 'draft-' + Date.now();
      draftCreatedAt = new Date().toISOString();
      try {
        const url = new URL(location.href);
        url.searchParams.set('draft', draftId);
        history.replaceState(null, '', url.toString());
      } catch (e) { /* ignore */ }
    }
    const typeLabel = currentType === 'internal'
      ? INTERNAL_TYPE_LABELS[(document.getElementById('fInternalType') || {}).value] || 'Internal'
      : ({ sponsored: 'Sponsored', consultancy: 'Consultancy' })[currentType] || '';
    State.upsert('projectDrafts', {
      id: draftId,
      title: (document.getElementById('fTitle').value || '').trim(),
      typeLabel,
      piCode: sessionCtx.code || '',
      pi: sessionCtx.name || '',
      createdAt: draftCreatedAt,
      savedAt: new Date().toISOString(),
      savedLabel: savedTimeLabel(),
      form: draftSnapshot()
    });
    showDraftBand();
  }

  /** Draft band (2026-11-23, user): Delete draft + Save draft appear together once a field is filled. */
  function showDraftBand() {
    const band = document.getElementById('draftBarIdle');
    if (band) band.hidden = false;
  }

  function scheduleAutosave() {
    if (submitted || restoring) return;
    showDraftBand();
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => { autosaveTimer = null; saveDraft(false); }, 800);
  }

  function deleteDraft() {
    clearTimeout(autosaveTimer);
    if (draftId) MyIITB.State.remove('projectDrafts', draftId);
    draftId = null;
    submitted = true; // stop autosave from recreating it on the way out
    location.href = MyIITB.ROOT + 'drona/?view=projects';
  }

  function wireDraftBar() {
    const root = document.getElementById('newProjectRoot');
    // Autosave on any edit — `change` covers selects / radios / leaving a text field, `input`
    // covers typing (debounced). Clicks on chip / add-row buttons change JS state too.
    root.addEventListener('change', scheduleAutosave);
    root.addEventListener('input', scheduleAutosave);
    root.addEventListener('click', (e) => {
      if (e.target.closest('#projectSaveBar')) return; // Save / Delete draft are not edits
      if (e.target.closest('button, .typeahead-results, .chip')) scheduleAutosave();
    });
    document.getElementById('saveDraftBtn').addEventListener('click', () => {
      clearTimeout(autosaveTimer);
      saveDraft(true);
    });
    // Delete draft deletes at once — no confirm step (user, 2026-11-20).
    document.getElementById('deleteDraftBtn').addEventListener('click', deleteDraft);
    window.addEventListener('pagehide', () => {
      if (autosaveTimer && !submitted) { clearTimeout(autosaveTimer); saveDraft(false); }
    });
  }

  function restoreDraft(draft) {
    const snap = draft && draft.form;
    if (!snap) return;
    restoring = true;
    const f = snap.fields || { values: {}, radios: {} };
    const v = snap.vars || {};
    const setVal = (id) => {
      const el = document.getElementById(id);
      if (!el || !(id in f.values)) return;
      if (el.type === 'checkbox') el.checked = !!f.values[id];
      else el.value = f.values[id];
    };
    const setRadio = (name) => {
      if (!(name in f.radios)) return;
      const r = document.querySelector('input[name="' + name + '"][value="' + f.radios[name] + '"]');
      if (r) r.checked = true;
    };

    // 1. Type first — applyTypeUi resets duration / heads, which the snapshot then overwrites.
    setRadio('fType');
    setVal('fInternalType');
    applyTypeUi();
    // 2. Re-create additional institution blocks under their original numbers.
    (f.institutions || []).forEach((n) => addClientBlock(n));
    institutionCount = v.institutionCount || institutionCount;
    // 3. Plain fields and radio groups (financial inputs are re-derived below).
    ['fAgreementType', 'fClientKind', 'fCoi'].forEach(setRadio);
    (f.institutions || []).forEach((n) => setRadio('fInstKind' + n));
    Object.keys(f.values).forEach(setVal);
    updateClientTaxFields();
    syncInstTaxRows();
    applyDepartmentDefault();
    setVal('fDepartment');
    // 4. JS-held answers and chips.
    selectedCoPis = v.selectedCoPis || [];
    sharesByHand = !!v.sharesByHand;
    noCoPiDeclared = v.noCoPiDeclared === true; // older drafts: the default (unticked)
    renderCoPiChips();
    applyCoPiAnswer();
    supportDocs = Array.isArray(v.supportDocs) ? v.supportDocs.slice() : [];
    renderSupportDocs();
    // Drafts from before the facilities text box kept picks as chips.
    const facEl = document.getElementById('fFacilities');
    if (facEl && !facEl.value && Array.isArray(v.selectedFacilities)) facEl.value = v.selectedFacilities.join(', ');
    mouHasActive = v.mouHasActive || '';
    updateAgreementState();
    if (mouHasActive) { setYesNo('mouToggle', mouHasActive); renderMouContext(); setVal('fMouLink'); }
    const coiYes = toggleActiveVal('coiToggle') === 'yes';
    document.getElementById('coiReasonField').hidden = !coiYes;
    // Ethics checkboxes (2026-11-20): tick what the draft had, then let renderEthicsContext settle "none of the above".
    const ethicsPicked = v.ethicsNeededChoice === 'yes' ? String(v.ethicsProposalType || '').split(' + ') : [];
    document.querySelectorAll('input[name="fEthics"]').forEach((b) => { b.checked = b.value === 'C' ? v.ethicsNeededChoice === 'no' : ethicsPicked.indexOf(b.value) !== -1; });
    ethicsDoc = v.ethicsDoc || '';
    document.querySelectorAll('input[name="fEthicsStatus"]').forEach((r) => { r.checked = r.value === (v.ethicsStatus || 'none'); });
    const declBox = document.getElementById('fEthicsDecl');
    if (declBox) declBox.checked = !!v.ethicsDeclared;
    renderEthicsContext();
    syncSidebarTitle();
    // 5. Financial state, then open the step if it was open.
    if (Array.isArray(v.budgetRowData) && v.budgetRowData.length) budgetRowData = v.budgetRowData;
    if (Array.isArray(v.seedBase)) seedBase = v.seedBase;
    if (Array.isArray(v.seedExt)) seedExt = v.seedExt;
    lastEditedKey = v.lastEditedKey || null;
    frozenOh = Number(v.frozenOh) || 0;
    frozenGst = Number(v.frozenGst) || 0;
    financeTrickled = !!v.financeTrickled;
    installmentCount = Number(v.installmentCount) || 1;
    installmentAmounts = Array.isArray(v.installmentAmounts) ? v.installmentAmounts : [];
    installmentsCustom = !!v.installmentsCustom;
    setVal('ohPctInput');
    setVal('fOhReason');
    syncOhReason();
    setVal('fInstallmentCount');
    syncInstallmentWord();
    if (v.financialOpen) {
      const toStep2 = document.getElementById('toStep2Btn');
      if (toStep2) toStep2.hidden = true;
      const card = financialCardEl();
      if (card) card.style.display = 'block';
      renderFinancialStep();
      if (!isSeedLike()) {
        renderInstallmentRows();
        syncFinanceFields();
      }
      setEditNav('financial');
    }
    draftId = draft.id;
    draftCreatedAt = draft.createdAt || '';
    showDraftBand();
    restoring = false;
  }

  function boot() {
    return MyIITB.MockData.boot().then((state) => {
      MyIITB.Chrome.applyHeader();
      const session = MyIITB.State.getSession() || {};
      const cast = (state.cast && state.cast.pi) || {};
      sessionCtx = {
        name: session.name || cast.name || 'Anirudha Joshi',
        code: session.code || cast.code || 'A4J7O2',
        dept: session.dept || cast.dept || 'Industrial Design Centre'
      };
      const sbPi = document.getElementById('sbPiName');
      const sbDept = document.getElementById('sbPiDept');
      if (sbPi) {
        sbPi.textContent = sessionCtx.name + (sessionCtx.code ? ' (' + sessionCtx.code + ')' : '');
      }
      if (sbDept) sbDept.textContent = sessionCtx.dept;
      populateDepartmentSelect();
      document.getElementById('fInternalType').addEventListener('change', () => {
        applyDepartmentDefault();
        applyCoPiVisibility();
      });
      document.getElementById('fDepartment').addEventListener('change', renderCoPiChips);
      document.getElementById('fDepartment').addEventListener('change', renderApprovalChain);
      applyCoPiAnswer(); // the co-PI table is always on (2026-11-22) — draw it once at load
      wireClientLookup(null);
      document.getElementById('additionalInstitutions').addEventListener('change', (e) => {
        if (e.target.matches('input[type="radio"]')) syncInstTaxRows();
      });
      syncSidebarTitle();
      const titleInput = document.getElementById('fTitle');
      if (titleInput) titleInput.addEventListener('input', syncSidebarTitle);

      fillSelect(document.getElementById('fDurationYears'), 10, 'Year', 1);
      fillSelect(document.getElementById('fDurationMonths'), 11, 'Month', 0);
      fillSelect(document.getElementById('fDurationDays'), 30, 'Day', 0);
      fillSelect(document.getElementById('fDurationHours'), 23, 'Hr', 0);

      ['fDurationYears', 'fDurationMonths', 'fDurationDays'].forEach((id) => {
        document.getElementById(id).addEventListener('change', endDateFromDuration);
      });
      document.getElementById('fProjectEndDate').addEventListener('change', durationFromEndDate);
      endDateFromDuration();

      // Remark appears (and is required) only on Yes (UI rule 1).
      wireYesNo('coiToggle', (v) => { document.getElementById('coiReasonField').hidden = v !== 'yes'; });
      ethicsNeededChoice = 'no';
      document.querySelectorAll('input[name="fEthics"]').forEach((b) => b.addEventListener('change', renderEthicsContext));
      wireEthicsStatus();
      renderEthicsContext();
      syncMetadataSidebar();
      wireYesNo('mouToggle', (val) => {
        mouHasActive = val;
        renderMouContext();
      });

      document.querySelectorAll('input[name="fAgreementType"]').forEach((r) => {
        r.addEventListener('change', updateAgreementState);
      });
      updateAgreementState();

      document.querySelectorAll('input[name="fType"]').forEach((r) => {
        r.addEventListener('change', applyTypeUi);
      });
      document.querySelectorAll('input[name="fClientKind"]').forEach((r) => {
        r.addEventListener('change', () => {
          updateClientTaxFields();
          if (document.getElementById('financialStandard') &&
              document.getElementById('financialStandard').style.display !== 'none') {
            applyGovtGstRule();
          }
        });
      });
      updateClientTaxFields();

      const dept = sessionCtx.dept;
      wireTypeahead('coPiSearch', 'coPiResults', (q) => {
        return FACULTY_LIST
          .filter((f) => !selectedCoPis.some((s) => s.code === f.code))
          .filter((f) => {
            const haystack = [f.name, f.code, f.dept, f.designation, ...(f.topics || [])].join(' ').toLowerCase();
            return haystack.indexOf(q) !== -1;
          })
          .sort((a, b) => (a.dept === dept ? 0 : 1) - (b.dept === dept ? 0 : 1))
          .slice(0, 25)
          .map((f) => {
            const matchedTopic = q && (f.topics || []).find((t) => t.toLowerCase().indexOf(q) !== -1);
            const metaParts = [f.dept, f.designation];
            if (matchedTopic) metaParts.push(matchedTopic);
            return {
              label: f.name + ' <span class="ti-code">(' + f.code + ')</span>',
              meta: metaParts.filter(Boolean).join(' · '),
              faculty: f
            };
          });
      }, (item) => {
        if (item.faculty) selectedCoPis.push(Object.assign({}, item.faculty, { share: 0 }));
        evenShares();
        renderCoPiChips();
        const q = document.getElementById('coPiSearch');
        if (q) { q.value = ''; q.focus(); }
      }, 'No matching faculty found');

      document.getElementById('toStep2Btn').addEventListener('click', openFinancialSection);
      document.getElementById('submitProjectBtn').addEventListener('click', submitProject);
      wireSupportDocs();

      const navInfo = document.getElementById('navProjectInfo');
      const navFin = document.getElementById('navFinancial');
      if (navInfo) {
        navInfo.addEventListener('click', (e) => {
          e.preventDefault();
          setEditNav('info');
          const overview = document.getElementById('sec-overview');
          if (overview) overview.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      if (navFin) {
        navFin.addEventListener('click', (e) => {
          e.preventDefault();
          if (isFinancialOpen()) {
            setEditNav('financial');
            const card = financialCardEl();
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            openFinancialSection();
          }
        });
      }
      document.getElementById('addBaseItemBtn').addEventListener('click', () => {
        seedBase.push({ label: 'New item', remarks: '', amount: 0 });
        renderSeedRows('seedBaseRows', seedBase);
        recalcSeed();
      });
      document.getElementById('addExtItemBtn').addEventListener('click', () => {
        seedExt.push({ label: 'New item', remarks: '', amount: 0 });
        renderSeedRows('seedExtRows', seedExt);
        recalcSeed();
      });

      document.getElementById('addInstitutionBtn').addEventListener('click', () => {
        institutionCount += 1;
        addClientBlock(institutionCount);
      });

      // ?type=seed (Projects and MOUs applet → seed grant Start): open as Internal · Seed Grant.
      if (new URLSearchParams(location.search).get('type') === 'seed') {
        const internalRadio = document.querySelector('input[name="fType"][value="internal"]');
        const internalSel = document.getElementById('fInternalType');
        if (internalRadio) internalRadio.checked = true;
        if (internalSel) internalSel.value = 'seed_grant';
      }
      applyTypeUi();

      // Reopen the owner's own draft (?draft=<id>); anyone else's id opens a blank form.
      const wantDraft = new URLSearchParams(location.search).get('draft');
      const draft = wantDraft ? MyIITB.State.findById('projectDrafts', wantDraft) : null;
      if (draft && (!draft.piCode || draft.piCode === sessionCtx.code)) restoreDraft(draft);
      if (document.querySelector('input[name="fType"]:checked') && !isFinancialOpen()) revealFinancialSection();
      renderApprovalChain();
      wireDraftBar();
    });
  }

  MyIITB.NewProject = { boot: boot };

  if (document.getElementById('newProjectRoot')) {
    boot().catch((err) => {
      const root = document.getElementById('newProjectRoot');
      const msg = '<p style="padding:var(--space-5);">New Project failed: ' + (err && err.message ? err.message : err) + '</p>';
      if (root) root.outerHTML = msg;
      else document.body.insertAdjacentHTML('beforeend', msg);
    });
  }
})(window);
