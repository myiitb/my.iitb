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
      ohBasis: 'Overheads are calculated on all heads. 70% goes to IRCC, 15% goes to the PIs and 15% goes to departments.',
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
      ohBasis: 'Overheads are calculated on staff and operational expenses. With 30% of the fees, they go to IRCC, the departments and the institute.',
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
    scpp: 'SCPP',
    other: 'Other'
  };

  // Real IITB faculty directory (916 people, all departments) — see js/facultyDirectorySeed.js.
  const FACULTY_LIST = (global.MyIITB && global.MyIITB.FACULTY_DIRECTORY) || [];

  /* "In which department will this project run?" (PRJ-1, AJ review 10 Dec): every department, the PI's own first, then
     the rest A–Z. Office of Dean R&D comes first for Internal projects only. */
  function populateDepartmentSelect() {
    const sel = document.getElementById('fDepartment');
    if (!sel) return;
    const own = sessionCtx.dept || 'Industrial Design Centre';
    const options = [own].concat(MyIITB.UI.departmentNames().filter((d) => d !== own));
    if (currentType === 'internal') options.unshift('Office of Dean R&D');
    const keep = sel.value;
    const key = options.join('|');
    if (sel.dataset.key !== key) {
      sel.dataset.key = key;
      sel.innerHTML = options.map((d) => '<option value="' + MyIITB.UI.escapeHtml(d) + '">' + MyIITB.UI.escapeHtml(d) + '</option>').join('');
    }
    if (keep && options.indexOf(keep) !== -1) sel.value = keep;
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
  let ethicsBoards = {}; // { irb: { status: 'none' | 'review' | 'received', doc } } — the ticked board options (PRJ-13)
  let ethicsSafety = false; // Chemicals or radiation ticked
  let ethicsSafetyAck = false;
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
  let ddfParentPct = null; // parent department's share of the DDF part, %: empty until the PI types it (PRJ-20, 10 Dec)
  let piDays = ''; // consultancy: the PI's expected involvement, days (PRJ-47)
  let financeSyncing = false;
  let institutionCount = 0;

  function institutionBlockHtml(n) {
    return `<div class="client-details-form additional-institution" data-inst="${n}">
      <div class="institution-header">
        <span>Additional client</span>
        <button class="inventor-remove" type="button" aria-label="Remove client" data-remove-party="client">×</button>
      </div>
      <div class="form-field typeahead-wrap">
        <label for="fInstName${n}">Client name*</label>
        <div class="typeahead-anchor">
          <input class="field-input" type="text" id="fInstName${n}" placeholder="Search clients on file, or type a new name" autocomplete="off">
          <div class="typeahead-results" id="fInstResults${n}" style="display:none;"></div>
        </div>
      </div>
      <div class="form-field">
        <label>Client type*</label>
        <div class="radio-group" id="fInstKindGroup${n}">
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
      <div class="form-field">
        <label for="fInstEmail${n}">Client email <span class="opt-mark">(optional)</span></label>
        <input class="field-input" type="email" id="fInstEmail${n}" placeholder="Office email, e.g. for invoices">
      </div>
      <div class="contact-boxes" data-owner="${n}">
        ${contactBoxHtml(n, 0)}
      </div>
      <button class="vd-add add-contact-btn" type="button" data-owner="${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="12" fill="currentColor"/><path d="M11 13H5V11H11V5H13V11H19V13H13V19H11V13Z" fill="#fff"/></svg>Add contact</button>
    </div>`;
  }

  /* ---------- Contact boxes (PRJ-7, 2026-12-08, user): each client holds a list of contact people, one sub-box each,
     + Add contact under them. The first box keeps the old ids (fContact* / fInstContact*<n>) so stored drafts still
     read; added boxes get fCt_<owner>_<k>_<field>. owner = 'main' or the additional client's number. */
  const CONTACT_FIELDS = [['name', 'Name', 'Enter contact name', 'text'], ['designation', 'Designation', 'Enter designation', 'text'],
    ['phone', 'Phone', 'Enter contact number', 'text'], ['email', 'Email', 'Enter email', 'email']];
  function contactFieldId(owner, k, f) {
    if (Number(k) === 0) {
      const cap = f.charAt(0).toUpperCase() + f.slice(1);
      return String(owner) === 'main' ? 'fContact' + cap : String(owner) === 'legal' ? 'fLegal' + cap : 'fInstContact' + cap + owner;
    }
    return 'fCt_' + owner + '_' + k + '_' + f;
  }
  function contactBoxHtml(owner, k) {
    const fld = (x) => '<div class="form-field"><label for="' + contactFieldId(owner, k, x[0]) + '">' + x[1] + ' <span class="opt-mark">(optional)</span></label>' +
      '<input class="field-input" type="' + x[3] + '" id="' + contactFieldId(owner, k, x[0]) + '" data-f="' + x[0] + '" placeholder="' + x[2] + '"></div>';
    return '<div class="contact-box" data-k="' + k + '">' +
      '<div class="contact-box-head"><p class="contact-box-title">' + ({ main: 'Project contact', legal: 'Legal contact' }[owner] || 'Contact person') + (k ? ' ' + (Number(k) + 1) : '') + '</p>' +
      (k ? '<button class="copi-remove contact-remove" type="button" aria-label="Remove contact" title="Remove"><svg class="icon" aria-hidden="true"><use href="#icon-trash"></use></svg></button>' : '') + '</div>' +
      '<div class="form-row">' + fld(CONTACT_FIELDS[0]) + fld(CONTACT_FIELDS[1]) + '</div>' +
      '<div class="form-row">' + fld(CONTACT_FIELDS[2]) + fld(CONTACT_FIELDS[3]) + '</div></div>';
  }
  function contactBoxesFor(owner) {
    return document.querySelector('.contact-boxes[data-owner="' + owner + '"]');
  }
  function addContactBox(owner, k) {
    const wrap = contactBoxesFor(owner);
    if (!wrap) return;
    if (k == null) k = Math.max(0, ...Array.from(wrap.querySelectorAll('.contact-box')).map((b) => Number(b.dataset.k) || 0)) + 1;
    wrap.insertAdjacentHTML('beforeend', contactBoxHtml(owner, k));
  }
  function readContacts(owner) {
    const wrap = contactBoxesFor(owner);
    if (!wrap) return [];
    return Array.from(wrap.querySelectorAll('.contact-box')).map((b) => {
      const o = {};
      b.querySelectorAll('[data-f]').forEach((el) => { o[el.dataset.f] = (el.value || '').trim(); });
      return o;
    }).filter((c) => c.name || c.designation || c.phone || c.email);
  }
  /** Legal contacts (PRJ-7, MOU-8): the project contact when "same" is ticked, else the legal boxes. */
  function syncLegalSame() {
    const same = document.getElementById('fLegalSame');
    document.getElementById('legalContactBlock').hidden = !same || same.checked;
  }
  function readLegalContacts() {
    if (document.getElementById('fLegalSame').checked) return readContacts('main').slice(0, 1).map((c) => Object.assign({}, c, { sameAsProject: true }));
    return readContacts('legal').map((c) => Object.assign({}, c, { sameAsProject: false }));
  }
  function wireContactBoxes() {
    document.getElementById('fLegalSame').addEventListener('change', syncLegalSame);
    document.getElementById('newProjectRoot').addEventListener('click', (e) => {
      const add = e.target.closest('.add-contact-btn');
      if (add) { addContactBox(add.dataset.owner); return; }
      const rm = e.target.closest('.contact-remove');
      if (rm) { rm.closest('.contact-box').remove(); scheduleAutosave(); }
    });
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

  /* ---------- Industry request (PRJ-48, user 11 and 15 Dec): seeded industryRequests[] forwarded to this PI; one list,
     no default — "none" = not linked, else a request code ---------- */
  function industryRequests() {
    return (MyIITB.State.list('industryRequests') || []).filter((r) => r.status === 'open' && (!sessionCtx.code || r.forwardedTo === sessionCtx.code));
  }
  function wireIndustry() {
    const sel = document.getElementById('fIndustryReq');
    const esc = MyIITB.UI.escapeHtml;
    sel.insertAdjacentHTML('beforeend', industryRequests().map((r) => '<option value="' + esc(r.code) + '">' + esc(r.code + ' · ' + r.title + ' · ' + r.client) + '</option>').join(''));
    sel.addEventListener('change', () => {
      const r = industryRequests().find((x) => x.code === sel.value);
      const c = r && (MyIITB.CLIENT_DIRECTORY || []).find((x) => x.name === r.client);
      if (!c) return;
      document.getElementById('fClientName').value = c.name;
      fillClient(clientIds(), c);
      scheduleAutosave();
    });
  }
  /** Sponsored and Consultancy, once picked; Internal has no client. */
  function asksIndustry() { return !isSeedLike() && !!document.querySelector('input[name="fType"]:checked'); }
  function industryMissing() {
    if (!asksIndustry() || projectMandatesOff()) return [];
    if (!document.getElementById('fIndustryReq').value) return [{ label: 'Linked to an industry request?', el: document.getElementById('fIndustryReq') }];
    return [];
  }

  function clientMatches(q, partnersToo) {
    const UI = MyIITB.UI;
    return (MyIITB.CLIENT_DIRECTORY || [])
      .filter((c) => partnersToo || c.kind !== 'Academic') // institutes are for the research partner search (PRJ-50)
      .filter((c) => (c.name + ' ' + c.kind).toLowerCase().indexOf(q) !== -1)
      .sort((a, b) => (a.name.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.name.toLowerCase().indexOf(q) === 0 ? 0 : 1))
      .slice(0, 12)
      .map((c) => ({ label: UI.escapeHtml(c.name), meta: c.kind, value: c.name, client: c }));
  }

  function wireClientLookup(n) {
    const ids = clientIds(n);
    wireTypeahead(ids.name, n == null ? 'clientResults' : 'fInstResults' + n, (q) => clientMatches(q), (item) => {
      if (item.client) fillClient(ids, item.client);
      setTimeout(renderParties, 0); // the picked name lands in the box after this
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
        contactEmail: val(ids.contactEmail),
        email: val('fInstEmail' + b.dataset.inst),
        contacts: readContacts(b.dataset.inst)
      };
    }).filter((c) => c.name);
  }

  /* ---------- Who pays, who receives (PRJ-49, PRJ-50; user 22 Dec) ----------
     The % per client and per research partner are typed on the Client step; the Budget works out the amounts. A key is
     'main' or the added client's number; 'iitb' or the partner's number. The Final total stays what the clients pay
     IIT Bombay; with partner money, the heads, overheads and GST are IIT Bombay's part of it. */
  let clientShares = { main: 100 };
  let partnerShares = { iitb: 100 };
  let partnerCount = 0;
  let typedTotal = null; // the Final total as typed, until a head or the overheads change it
  let partyKey = null; // the shares and GST rate the budget was last worked out with

  const answer = (name) => checkedValue(name);
  const blockKeys = (sel) => [...document.querySelectorAll(sel)].map((b) => b.dataset.inst || b.dataset.partner);
  const sumOf = (list) => list.reduce((s, x) => s + x, 0);
  function clientRows() {
    return ['main'].concat(blockKeys('#additionalInstitutions .additional-institution')).map((key, i) => {
      const ids = clientIds(key === 'main' ? null : key);
      return { key, name: (document.getElementById(ids.name).value || '').trim() || 'Client ' + (i + 1), type: checkedValue(ids.kind), share: Number(clientShares[key]) || 0 };
    });
  }
  function payingClients() {
    const all = clientRows();
    if (all.length < 2 || answer('fClientsAll') !== 'no') return all;
    return all.filter((c) => { const t = document.querySelector('#clientPaysGroup input[value="' + c.key + '"]'); return t && t.checked; });
  }
  function hasPartners() { return currentType === 'sponsored' && answer('fSolePartner') === 'no'; }
  function partnerMoneyOn() { return hasPartners() && answer('fPartnerFunds') === 'yes'; }
  function partnerRows() {
    return blockKeys('#researchPartners .research-partner').map((key, i) => {
      const val = (f) => ((document.getElementById('fPartner' + f + key) || {}).value || '').trim();
      return { key, given: val('Name'), name: val('Name') || 'Research partner ' + (i + 1), type: val('Type'), country: val('Country'), address: val('Address'), email: val('Email'), share: Number(partnerShares[key]) || 0 };
    });
  }
  function receivingRows() {
    return [{ key: 'iitb', name: 'IIT Bombay', type: 'Academic', share: Number(partnerShares.iitb) || 0 }].concat(partnerRows());
  }
  const sharesOk = (rows) => sumOf(rows.map((r) => r.share)) === 100 && rows.every((r) => r.share > 0);

  /** GST follows each paying client's type: none on a Government client's share. */
  function gstRate() {
    const pay = payingClients();
    if (pay.length < 2) return (pay[0] ? pay[0].type === 'Government' : isGovtClient()) ? 0 : 0.18;
    const all = sumOf(pay.map((c) => c.share));
    const taxed = sumOf(pay.filter((c) => c.type !== 'Government').map((c) => c.share));
    return all && taxed !== all ? 0.18 * (taxed / all) : pay.every((c) => c.type === 'Government') ? 0 : 0.18;
  }
  function iitbPct() {
    if (!partnerMoneyOn()) return 100;
    const rows = receivingRows();
    return sharesOk(rows) ? rows[0].share : 100;
  }
  /** IIT Bombay's part of a Final total: what the heads, overheads and GST add up to. */
  function iitbPart(total) { return Math.round(total * iitbPct() / 100); }
  function finalTotal() {
    const pct = iitbPct();
    if (pct === 100) return stackSum();
    return typedTotal != null ? typedTotal : Math.round(stackSum() * 100 / pct);
  }
  /** Whole-rupee parts of a total, by weight; the last rupees go to the first rows. */
  function splitWhole(total, weights) {
    const all = sumOf(weights);
    const out = weights.map((w) => (all ? Math.floor(total * w / all) : 0));
    for (let left = total - sumOf(out), i = 0; all && left > 0; i = (i + 1) % out.length) if (weights[i]) { out[i] += 1; left -= 1; }
    return out;
  }
  /** Rows with their amount; null while the shares don't add up. */
  function receivesNow() {
    if (!partnerMoneyOn()) return null;
    const rows = receivingRows();
    if (!sharesOk(rows)) return rows.map((r) => Object.assign(r, { amount: null }));
    const parts = splitWhole(finalTotal() - stackSum(), rows.slice(1).map((r) => r.share));
    return rows.map((r, i) => Object.assign(r, { amount: i ? parts[i - 1] : stackSum() }));
  }
  function paysNow() {
    const rows = payingClients();
    if (clientRows().length < 2 || !rows.length) return null;
    if (rows.length === 1) return [Object.assign(rows[0], { share: 100, amount: finalTotal() })];
    if (!sharesOk(rows)) return rows.map((r) => Object.assign(r, { amount: null }));
    const mixed = mixedGst();
    const parts = splitWhole(finalTotal(), rows.map((r) => r.share * (mixed && r.type !== 'Government' ? 1.18 : 1)));
    return rows.map((r, i) => Object.assign(r, { amount: parts[i] }));
  }
  function mixedGst() { const g = gstRate(); return g > 0 && g < 0.18; }

  function renderPartyMoney() {
    const esc = MyIITB.UI.escapeHtml;
    const paint = (id, title, rows, note) => {
      const box = document.getElementById(id);
      if (!box) return;
      box.hidden = !rows;
      box.innerHTML = !rows ? '' : '<p class="oh-shares-title">' + title + '</p>' + (note ? '<p class="hint party-money-note">' + note + '</p>' : '') + rows.map((r) =>
        '<div class="budget-row party-money-row"><span class="b-label">' + esc(r.name) + ' · ' + r.share + '%</span><span class="b-value b-plain">' + (r.amount == null ? '—' : formatInr(r.amount)) + '</span></div>').join('');
    };
    paint('whoReceives', 'Who receives', receivesNow());
    const pays = paysNow();
    paint('whoPays', 'Who pays', pays && pays.length > 1 ? pays : null, mixedGst() ? 'Shares are before GST' : '');
  }

  function shareTableHtml(title, head, rows) {
    const esc = MyIITB.UI.escapeHtml;
    return '<div class="form-field copi-question"><label>' + title + '</label></div><div class="table-card"><table class="data-table copi-share-table">' +
      '<colgroup><col><col><col class="copi-col-share"></colgroup><thead><tr><th>' + head + '</th><th>Type</th><th class="num copi-share-col">Share</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td><div class="copi-name">' + esc(r.name) + '</div></td><td>' + esc(r.type || '—') + '</td><td class="num copi-share-col"><span class="copi-share-input">' +
        '<input class="field-input" type="number" min="0" max="100" step="1" inputmode="numeric" data-party-share="' + r.key + '" value="' + r.share + '" aria-label="Share of ' + esc(r.name) + '">%</span></td></tr>').join('') +
      '<tr class="copi-total-row"><td colspan="2"><div class="copi-name">Total</div></td><td class="num copi-share-col"><span class="copi-share-fixed" data-total-share></span>' +
      '<div class="cell-meta copi-share-gap" data-share-gap role="status" hidden></div></td></tr></tbody></table></div>';
  }
  function paintPartyTotals() {
    [['clientShareTable', payingClients, 'Client shares'], ['partnerShareTable', receivingRows, 'Research partner shares']].forEach(([id, get, key]) => {
      const box = document.getElementById(id);
      const cell = box.querySelector('[data-total-share]');
      if (box.hidden || !cell) return;
      const rows = get(), total = sumOf(rows.map((r) => r.share)), gap = box.querySelector('[data-share-gap]');
      cell.textContent = total + '%';
      gap.hidden = sharesOk(rows);
      gap.textContent = total < 100 ? (100 - total) + '% to allocate' : total > 100 ? (total - 100) + '% over' : sharesOk(rows) ? '' : 'Each needs a share';
      box.querySelector('.table-card').classList.toggle('is-share-off', !!openErrors && openErrors.keys.includes(key) && !sharesOk(rows));
    });
  }
  /** Redraws what follows from the clients, the partners and the two answers. */
  function renderParties() {
    const esc = MyIITB.UI.escapeHtml;
    const all = clientRows();
    const several = all.length > 1 && !isSeedLike();
    document.getElementById('clientSharesBox').hidden = !several;
    if (all.length < 2) { // back to one client: the next one starts afresh
      clientShares = { main: 100 };
      document.querySelector('input[name="fClientsAll"][value="yes"]').checked = true;
      document.getElementById('clientPaysGroup').innerHTML = '';
    }
    document.getElementById('clientPaysField').hidden = !several || answer('fClientsAll') !== 'no';
    const ticks = document.getElementById('clientPaysGroup');
    const tickKey = JSON.stringify(all.map((c) => [c.key, c.name]));
    if (several && (ticks.dataset.key !== tickKey || !ticks.innerHTML)) {
      const on = [...ticks.querySelectorAll('input:checked')].map((t) => t.value);
      ticks.dataset.key = tickKey;
      ticks.innerHTML = all.map((c) => '<label class="radio-option"><input type="checkbox" value="' + c.key + '"' + (on.includes(c.key) ? ' checked' : '') + '> <span>' + esc(c.name) + '</span></label>').join('');
    }
    const table = (id, on, title, head, get, store) => {
      const box = document.getElementById(id);
      box.hidden = !on;
      if (!on) { box.innerHTML = ''; return; }
      if (!sumOf(get().map((r) => r.share))) store[get()[0].key] = 100; // the first row starts at 100% (AJ 17 Dec)
      box.innerHTML = shareTableHtml(title, head, get());
    };
    table('clientShareTable', several && payingClients().length > 1, 'Share each client pays', 'Client', payingClients, clientShares);

    document.getElementById('partnersCard').hidden = currentType !== 'sponsored';
    document.getElementById('partnersBody').hidden = !hasPartners();
    if (hasPartners() && !partnerRows().length) addPartnerBlock();
    const money = partnerMoneyOn();
    document.getElementById('partnerFundsHint').textContent = money ? 'IIT Bombay passes on each partner’s share.'
      : 'Each partner is paid directly. The budget covers only IIT Bombay’s part.';
    const blocks = [...document.querySelectorAll('#researchPartners .research-partner')];
    blocks.forEach((b, i) => {
      b.querySelector('.institution-header span').textContent = 'Research partner' + (blocks.length > 1 ? ' ' + (i + 1) : '');
      b.querySelector('[data-remove-party]').hidden = blocks.length < 2; // the last one goes by answering Yes
      b.querySelector('.partner-more').hidden = !money;
    });
    table('partnerShareTable', money, 'Share each research partner receives', 'Research partner', receivingRows, partnerShares);
    paintPartyTotals();
  }

  const PARTNER_TYPES = ['Academic', 'Government', 'Indian Company', 'Multi National Company', 'Any Other']; // New MOU's party types
  function partnerBlockHtml(n) {
    const opts = (first, list) => '<option value="">' + first + '</option>' + list.map((x) => '<option>' + x + '</option>').join('');
    return `<div class="client-details-form additional-institution research-partner" data-partner="${n}">
      <div class="institution-header"><span></span>
        <button class="inventor-remove" type="button" aria-label="Remove research partner" data-remove-party="partner">×</button></div>
      <div class="form-field typeahead-wrap">
        <label for="fPartnerName${n}">Research partner name*</label>
        <div class="typeahead-anchor">
          <input class="field-input" type="text" id="fPartnerName${n}" placeholder="Search, or type a new name" autocomplete="off">
          <div class="typeahead-results" id="fPartnerResults${n}" style="display:none;"></div>
        </div>
      </div>
      <div class="partner-more" hidden>
        <div class="form-row">
          <div class="form-field"><label for="fPartnerType${n}">Type*</label><select class="field-select" id="fPartnerType${n}">${opts('Select type', PARTNER_TYPES)}</select></div>
          <div class="form-field"><label for="fPartnerCountry${n}">Country*</label><select class="field-select" id="fPartnerCountry${n}">${opts('Select country', MyIITB.COUNTRIES)}</select></div>
        </div>
        <div class="form-field"><label for="fPartnerAddress${n}">Address*</label><input class="field-input" type="text" id="fPartnerAddress${n}" placeholder="Enter address" autocomplete="off"></div>
        <div class="form-field"><label for="fPartnerEmail${n}">Email*</label><input class="field-input" type="email" id="fPartnerEmail${n}" placeholder="Enter email"></div>
      </div>
    </div>`;
  }
  function addPartnerBlock(n) {
    if (n == null) n = partnerCount += 1;
    document.getElementById('researchPartners').insertAdjacentHTML('beforeend', partnerBlockHtml(n));
    wireTypeahead('fPartnerName' + n, 'fPartnerResults' + n, (q) => clientMatches(q, true), (item) => {
      const c = item.client;
      if (c) {
        const set = (f, v) => { document.getElementById('fPartner' + f + n).value = v || ''; };
        set('Type', PARTNER_TYPES.includes(c.kind) ? c.kind : '');
        set('Country', c.country || (/^(Indian|Government)/.test(c.kind) ? 'India' : ''));
        set('Address', c.address);
        set('Email', c.contactEmail);
      }
      setTimeout(renderParties, 0);
    }, 'Not on file — the name you type is used as a new partner', { keepValue: true });
  }
  function wireParties() {
    const root = document.getElementById('newProjectRoot');
    const areas = '#clientSection, #additionalInstitutions, #clientSharesBox, #partnersCard';
    ['input', 'change'].forEach((ev) => root.addEventListener(ev, (e) => {
      const inp = e.target.closest('[data-party-share]');
      if (inp) {
        const v = Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
        if (inp.value !== '' && Number(inp.value) !== v) inp.value = v;
        (inp.closest('#clientShareTable') ? clientShares : partnerShares)[inp.dataset.partyShare] = v;
        paintPartyTotals();
      } else if (e.target.closest(areas)) renderParties();
    }));
    root.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-party]');
      if (!rm) return;
      const block = rm.closest('.additional-institution');
      delete (rm.dataset.removeParty === 'client' ? clientShares : partnerShares)[block.dataset.inst || block.dataset.partner];
      block.remove();
      syncAmat();
      renderParties();
    });
    document.getElementById('addPartnerBtn').addEventListener('click', () => { addPartnerBlock(); renderParties(); });
  }
  function partiesMissing() {
    const missing = [];
    const byId = (id) => document.getElementById(id);
    const shareError = (label, box) => missing.push({ label: label + ' (they must add up to 100%, and each needs a share)', el: document.querySelector('#' + box + ' input'), also: [...document.querySelectorAll('#' + box + ' input')] });
    const all = clientRows();
    all.slice(1).forEach((c, i) => {
      if (!byId('fInstName' + c.key).value.trim()) missing.push({ label: 'Client ' + (i + 2) + ' name', el: byId('fInstName' + c.key) });
      if (!c.type) missing.push({ label: 'Client ' + (i + 2) + ' type', el: byId('fInstKindGroup' + c.key) });
    });
    const pay = payingClients();
    if (!pay.length) missing.push({ label: 'Which clients are paying?', el: byId('clientPaysGroup') });
    else if (pay.length > 1 && !sharesOk(pay)) shareError('Client shares', 'clientShareTable');
    if (!hasPartners()) return missing;
    const partners = partnerRows();
    partners.forEach((p, i) => {
      const who = 'Research partner' + (partners.length > 1 ? ' ' + (i + 1) : '');
      if (!p.given) missing.push({ label: who + ' name', el: byId('fPartnerName' + p.key) });
      if (partnerMoneyOn()) ['Type', 'Country', 'Address', 'Email'].forEach((f) => {
        if (!p[f.toLowerCase()]) missing.push({ label: who + ' ' + f.toLowerCase(), el: byId('fPartner' + f + p.key) });
      });
    });
    if (partnerMoneyOn() && !sharesOk(receivingRows())) shareError('Research partner shares', 'partnerShareTable');
    return missing;
  }
  /** On opening the Budget: new shares or client types change the GST and the total. A typed Final total is kept when
      only IIT Bombay's share of it moved; otherwise the heads stay and the total follows. */
  function partiesToBudget() {
    const pct = iitbPct(), rate = gstRate();
    const before = (partyKey || '100|' + (isGovtClient() ? 0 : 0.18)).split('|').map(Number);
    partyKey = pct + '|' + rate;
    if (before[0] === pct && before[1] === rate) return;
    if (typedTotal && before[0] !== pct) { setFinalTotal(typedTotal); return; }
    typedTotal = null;
    if (financeTrickled) freezeOhGstFromFormula();
    syncFinanceFields();
  }
  /** What is saved on the project: the shares with their amounts, for View and the approvers. */
  function partiesForSave() {
    if (isSeedLike()) return {};
    const amt = (r) => (r && r.amount != null ? money(r.amount) : '');
    const pays = paysNow();
    const gets = receivesNow();
    const rowOf = (rows, key) => (rows || []).find((r) => r.key === key);
    return {
      clientShares: !pays ? null : clientRows().map((c) => {
        const r = rowOf(pays, c.key);
        return { name: c.name, type: c.type, share: r ? r.share : 0, amount: amt(r) };
      }),
      sharesBeforeGst: mixedGst(),
      solePartner: currentType !== 'sponsored' ? '' : hasPartners() ? 'No' : 'Yes',
      partnerFunds: partnerMoneyOn(),
      partners: !hasPartners() ? [] : partnerRows().map((p) => Object.assign({ name: p.name },
        partnerMoneyOn() ? { type: p.type, country: p.country, address: p.address, email: p.email, share: p.share, amount: amt(rowOf(gets, p.key)) } : {})),
      iitbShare: gets ? { share: gets[0].share, amount: amt(gets[0]) } : null
    };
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
  // RDF table (PRJ-4, 2026-12-08, user): every row editable, the PI's too. Until the PI types, even split (PI takes
  // the rounding); after, the PI's typed value (piShareHand) stands and the total may be off 100 — red, blocks submit.
  let piShareHand = null;
  function coPiShareSum() {
    return selectedCoPis.reduce((s, f) => s + (Number(f.share) || 0), 0);
  }
  function piShare() {
    if (sharesByHand && piShareHand != null && selectedCoPis.length) return piShareHand;
    return Math.max(0, 100 - coPiShareSum());
  }
  function shareTotal() { return piShare() + coPiShareSum(); }
  // How far a share is from the even split, for the grey +/− beside it (form only, never on View / Approve).
  function shareDelta(v) {
    const n = selectedCoPis.length + 1;
    if (n < 2) return '';
    const d = Math.round((Number(v) || 0) - 100 / n);
    return d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '';
  }
  function projectDept() { return (document.getElementById('fDepartment') || {}).value || sessionCtx.dept || ''; }
  function rdfPeople() {
    const pi = { name: sessionCtx.name || 'PI', code: sessionCtx.code || '', role: 'PI', dept: projectDept(), share: 100 };
    if (!hasCoPi() || !selectedCoPis.length) return [pi];
    pi.share = piShare();
    return [pi].concat(selectedCoPis.map((f) => ({ name: f.name, code: f.code || '', role: 'Co-PI', dept: f.dept || '', share: Number(f.share) || 0 })));
  }
  // Until the PI types a share, everyone gets an even split (the PI's row takes what is left over).
  function evenShares() {
    if (sharesByHand || !selectedCoPis.length) { if (!selectedCoPis.length) piShareHand = null; return; }
    piShareHand = null;
    const each = Math.floor(100 / (selectedCoPis.length + 1));
    selectedCoPis.forEach((f) => { f.share = each; });
  }

  function ohShareList(oh) {
    return MyIITB.State.sponsoredOhShares(oh, rdfPeople(), sessionCtx.dept, ddfParentPct);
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
    // Consultancy: only the big portions — DDF, IRCC, Institute. The overheads row above stays what the client pays;
    // the note says why these add up to more (the institute's 30% of the fees is in here too). Its DDF splits as on
    // Sponsored (PRJ-20, 10 Dec): the parent department's % first, the rest by RDF share.
    // Sponsored (2026-11-19, user): 70% IRCC, 15% RDFs, 15% DDFs by RDF share.
    // Parent department row (PRJ-20): its own row with a % box, empty until the PI types it; the other DDF rows split the rest.
    const rows = currentShareRows();
    const amountText = (r) => (r.parent && r.parentEmpty ? '—' : formatInr(r.amount));
    wrap.innerHTML = (currentType === 'consultancy' ? '<p class="oh-shares-title">Includes the institute’s 30% share of the fees</p>' : '') + rows.map((r) =>
        '<div class="budget-row oh-share-row' + (r.parent ? ' oh-parent-row' : '') + '"' + (r.title ? ' title="' + UI.escapeHtml(r.title) + '"' : '') + '><span class="b-label">' + UI.escapeHtml(ddfLabel(r.label)) +
        (r.parent ? ' <span class="oh-parent-pct">· ' + (r.parentPct == null ? '—' : r.parentPct) + '% of DDF</span>' : '') + '</span>' +
        '<span class="b-value b-plain">' + amountText(r) + '</span></div>'
      ).join('');
  }
  /** DDF shares table (PRJ-20, user 11 Dec), step 1 under the co-PI table: the parent department with its % box (empty,
      required), each RDF department with its worked-out % (State.ddfSplit), Total 100%. Redrawn with the co-PI table;
      while the % box has focus only the figures change. */
  function renderDdfTable() {
    const box = document.getElementById('ddfTable');
    if (!box) return;
    const show = coPiTableOn() && parentDdfShown();
    box.hidden = !show;
    if (!show) { box.innerHTML = ''; box.dataset.key = ''; return; }
    const esc = MyIITB.UI.escapeHtml;
    const rows = MyIITB.State.ddfSplit(100, rdfPeople(), sessionCtx.dept, ddfParentPct);
    const pct = (r) => (r.parent && r.parentEmpty ? '—' : (Math.round(r.frac * 1000) / 10) + '%');
    const key = rows.map((r) => r.dept + (r.parent ? '*' : '')).join('|');
    if (box.dataset.key === key) {
      box.querySelectorAll('[data-ddf-pct]').forEach((el) => { const r = rows[Number(el.dataset.ddfPct)]; if (r) el.textContent = pct(r); });
      return;
    }
    box.dataset.key = key;
    box.innerHTML = '<div class="form-field copi-question"><label for="ddfParentPct">DDF shares</label></div><div class="table-card">' +
      '<table class="data-table copi-share-table"><thead><tr><th>Department</th><th class="num">Share of the DDF</th></tr></thead><tbody>' +
      rows.map((r, i) => r.parent
        ? '<tr><td>' + esc(r.dept) + '<div class="cell-meta">Parent department</div></td><td class="num"><span class="copi-share-input">' +
          '<input class="field-input" type="text" inputmode="numeric" id="ddfParentPct" value="' + (ddfParentPct == null ? '' : ddfParentPct) +
          '" placeholder="—" aria-label="Your department’s share of the DDF, %">%</span></td></tr>'
        : '<tr><td>' + esc(r.dept) + '</td><td class="num"><span class="copi-share-fixed" data-ddf-pct="' + i + '">' + pct(r) + '</span></td></tr>').join('') +
      '<tr class="copi-total-row"><td><div class="copi-name">Total</div></td><td class="num"><span class="copi-share-fixed">100%</span></td></tr></tbody></table></div>';
    const pin = document.getElementById('ddfParentPct');
    pin.addEventListener('input', () => {
      pin.value = pin.value.replace(/\D/g, '').slice(0, 3);
      ddfParentPct = pin.value === '' ? null : Math.min(100, Number(pin.value));
      pin.classList.remove('field-invalid');
      renderOhShares();
      paintShareTotals(document.getElementById('coPiChips'));
      renderDdfTable();
    });
    pin.addEventListener('blur', () => { pin.value = ddfParentPct == null ? '' : String(ddfParentPct); });
  }
  /** The share rows under Overheads for the type on the form (Sponsored: ohShareList; Consultancy: the summary). */
  function currentShareRows() {
    if (currentType === 'consultancy') {
      return MyIITB.State.consultancyShares(feesTotal(), frozenOh, projectDeptsForDdf(),
        { people: rdfPeople(), piDept: sessionCtx.dept, parentPct: ddfParentPct }).summary;
    }
    return ohShareList(frozenOh);
  }
  /** The parent department row shows (PRJ-20): Sponsored or Consultancy run outside the PI's own department. */
  function parentDdfShown() {
    const own = sessionCtx.dept || '';
    return (currentType === 'sponsored' || currentType === 'consultancy') && !!own && !/dean r&d/i.test(own) && own !== projectDept();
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

  /** 'standard' (Yes, IITB's terms) · 'separate' (No, a separate agreement) · '' (not answered: no default, PRJ-9). */
  function getAgreementType() {
    const el = document.querySelector('input[name="fAgreementType"]:checked');
    return el ? el.value : '';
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
      return '<option value="">No agreements to link yet</option>';
    }
    return '<option value="">Select an agreement</option>' + mous.map((m) => {
      const label = (m.code || m.id || 'MOU') + ' — ' + (m.party || m.title || 'Agreement') + ' · ' + (m.statusLabel || m.status || '');
      return `<option value="${UI.escapeHtml(m.id || m.code)}">${UI.escapeHtml(label)}</option>`;
    }).join('');
  }

  /* Linked MOU's contact (PRJ-10, 2026-12-10, user): read-only, read live from the MOU; nothing the PI typed changes. */
  function renderMouLinkContact() {
    const box = document.getElementById('mouLinkContact');
    const sel = document.getElementById('fMouLink');
    if (!box) return;
    const State = MyIITB.State;
    const UI = MyIITB.UI;
    const mou = sel && sel.value ? State.findById('mous', sel.value) : null;
    if (!mou) { box.innerHTML = ''; return; }
    const from = UI.escapeHtml(mou.code || mou.id || 'the MOU');
    const rows = State.mouContactsOf ? State.mouContactsOf(mou) : [];
    if (!rows.length) { box.innerHTML = '<p class="hint mou-link-contact-none">No contact on the MOU yet · from ' + from + '</p>'; return; }
    const v = (x) => UI.escapeHtml(x || '—');
    box.innerHTML = rows.map((c, i) => `<div class="contact-box view-contact-box mou-link-contact">
        <p class="contact-box-title">MOU contact${rows.length > 1 ? ' ' + (i + 1) : ''} <span class="hint">· from ${from}</span></p>
        <div class="view-qa-row"><div class="detail-field"><p class="d-label">Name</p><p class="d-value">${v(c.name)}</p></div><div class="detail-field"><p class="d-label">Designation</p><p class="d-value">${v(c.designation)}</p></div></div>
        <div class="view-qa-row"><div class="detail-field"><p class="d-label">Email</p><p class="d-value">${v(c.email)}</p></div><div class="detail-field"><p class="d-label">Phone</p><p class="d-value num">${v(c.phone)}</p></div></div>
      </div>`).join('');
  }

  /* Agreement needed (PRJ-10, user 15 Dec): "Link to an agreement" (only when the PI has one to link), then "or start a
     new one" — always on view. A picked link greys the new part out; mouHasActive follows: 'yes' linked, 'no' new. */
  function renderMouContext() {
    const ctx = document.getElementById('mouContext');
    const block = document.getElementById('mouBlock');
    block.style.display = 'block';
    if (!document.getElementById('fMouLink') && linkableMouList().length) {
      ctx.innerHTML = `<div class="form-field is-half mou-link-field">
        <label for="fMouLink">Link to an agreement</label>
        <select class="field-select" id="fMouLink">${activeMouOptionsHtml()}</select>
        <span class="hint">Pick one if this project falls under an agreement already signed or in process.</span>
      </div>
      <div id="mouLinkContact" class="mou-link-contact-wrap"></div>
      <p class="mou-or">or start a new one</p>`;
      document.getElementById('fMouLink').addEventListener('change', () => { syncMouLink(); scheduleAutosave(); });
    }
    syncMouLink();
  }
  function syncMouLink() {
    const sel = document.getElementById('fMouLink');
    mouHasActive = sel && sel.value ? 'yes' : 'no';
    const box = document.getElementById('mouNewBox');
    const linked = mouHasActive === 'yes';
    box.classList.toggle('is-off', linked);
    box.inert = linked;
    renderMouLinkContact();
    if (!linked) syncMouStart();
    renderStepper();
  }

  function isSeedLike() {
    return currentType === 'internal';
  }

  /* Ethics and Safety (PRJ-12, PRJ-13; AJ review 10 Dec, user 11 Dec). Each row is one tickable statement: AJ's
     sentence with its examples in the same line, in grey; under it a meta line: "I will get <board> clearance and upload
     it. <board> template" (linked to the committee's page) for a committee, the safety agreement for chemicals (user
     15 Dec). The status select sits in a fixed right column, so ticking shows it without moving the text. A ticked
     committee row shows a status select on its right: "Clearance not initiated" or one of the PI's own
     In process / Active clearances for that committee (State.linkableClearances) — In process → In process, Active →
     Received with its document. Chemicals is one statement that carries the safety agreement. "None of these" and the
     rows grey each other out. No final tick and no
     Apply here: each statement already promises the clearance, and clearances start in the Ethics app (user 14 Dec). */
  function ethicsOpts() { return (MyIITB.State.ethicsOptions || []); }
  function ethicsLinkable(o) { return o.board ? MyIITB.State.linkableClearances(sessionCtx.code, o.key) : []; }
  function renderEthicsRows() {
    const host = document.getElementById('ethicsChecks');
    if (!host || host.dataset.drawn) return;
    const esc = MyIITB.UI.escapeHtml;
    const st = MyIITB.State.ethicsStatusLabel || {};
    const when = (c) => c.status === 'active' ? 'Active' + (c.validTill ? ' till ' + new Date(c.validTill).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '') : 'In process';
    host.innerHTML = ethicsOpts().map((o) => `<div class="ethics-row" data-key="${o.key}">
        <div class="ethics-left">
          <div class="ethics-main">
            <label class="radio-option"><input type="checkbox" name="fEthics" value="${o.key}"> <span>${esc(o.sentence || o.name)}</span></label>
          </div>
          <p class="hint ethics-promise">${MyIITB.UI.ethicsNoteHtml(o)}</p>
        </div>
        ${o.board ? `<div class="ethics-side" hidden>
          <select class="field-select ethics-status" aria-label="${esc(o.board)} clearance status"><option value="">${esc(st.none)}</option>${ethicsLinkable(o).map((c) =>
            '<option value="' + esc(c.code) + '">' + esc(c.code + ' · ' + when(c) + ' · ' + c.title) + '</option>').join('')}</select>
        </div>` : ''}
      </div>`).join('') + `<div class="ethics-row" data-key="none">
        <div class="ethics-left"><div class="ethics-main"><label class="radio-option"><input type="checkbox" name="fEthics" value="none"> <span>${esc(MyIITB.State.ethicsNoneSentence || 'None of these')}</span></label></div></div>
      </div>`;
    host.dataset.drawn = '1';
    host.querySelectorAll('input[name="fEthics"]').forEach((b) => b.addEventListener('change', () => { renderEthicsContext(); scheduleAutosave(); }));
    host.querySelectorAll('.ethics-status').forEach((sel) => sel.addEventListener('change', () => {
      const k = sel.closest('.ethics-row').dataset.key;
      const o = ethicsOpts().find((x) => x.key === k) || {};
      const c = ethicsLinkable(o).find((x) => x.code === sel.value);
      ethicsBoards[k] = !c ? { status: 'none', doc: '', ref: '' }
        : { status: c.status === 'active' ? 'received' : 'review', doc: c.status === 'active' ? (c.doc || '') : '', ref: c.code };
      syncEthicsStatus();
      scheduleAutosave();
    }));
  }

  function renderEthicsContext() {
    renderEthicsRows();
    const boxes = Array.from(document.querySelectorAll('input[name="fEthics"]'));
    if (!boxes.length) return;
    const none = boxes.find((b) => b.value === 'none');
    const picked = boxes.filter((b) => b.value !== 'none' && b.checked).map((b) => b.value);
    const any = picked.length > 0;
    if (any) none.checked = false;
    // Both ways (user 11 Dec): a ticked row greys out None; None greys out every row.
    // The whole row greys, examples and meta line too (user 15 Dec).
    // The small line shows only once its row is ticked; its space stays, so nothing moves (sprint D3, user 15 Dec).
    boxes.forEach((b) => b.closest('.ethics-row').classList.toggle('is-ticked', b.checked));
    const grey = (b, off) => { b.disabled = off; b.closest('.radio-option').classList.toggle('is-soon', off); b.closest('.ethics-row').classList.toggle('is-off', off); };
    grey(none, any);
    boxes.forEach((b) => { if (b !== none) grey(b, none.checked); });
    const next = {};
    picked.forEach((k) => { if (k !== 'chem') next[k] = ethicsBoards[k] || { status: 'none', doc: '', ref: '' }; });
    ethicsBoards = next;
    ethicsSafety = picked.indexOf('chem') !== -1;
    ethicsSafetyAck = ethicsSafety; // the chemicals statement is the agreement
    ethicsNeededChoice = any ? 'yes' : none.checked ? 'no' : '';
    ethicsProposalType = ethicsOpts().filter((o) => picked.indexOf(o.key) !== -1).map((o) => o.board || o.name).join(' · ');
    ethicsHasExisting = '';
    syncEthicsStatus();
  }

  function syncEthicsStatus() {
    const keys = Object.keys(ethicsBoards);
    const sts = keys.map((k) => ethicsBoards[k].status || 'none');
    // Overall, for older readers (ethicsClearanceInfo): received only when all are; review when any is in process.
    ethicsStatus = !keys.length ? 'none' : sts.every((s) => s === 'received') ? 'received' : sts.some((s) => s !== 'none') ? 'review' : 'none';
    ethicsDoc = (keys.map((k) => ethicsBoards[k].doc).filter(Boolean)[0]) || '';
    const esc = MyIITB.UI.escapeHtml;
    const st = MyIITB.State.ethicsStatusLabel || {};
    document.querySelectorAll('#ethicsChecks .ethics-row').forEach((row) => {
      const side = row.querySelector('.ethics-side');
      if (!side) return;
      const b = ethicsBoards[row.dataset.key];
      side.hidden = !b;
      const promise = row.querySelector('.ethics-promise');
      if (!b) { if (promise.dataset.base != null) promise.innerHTML = promise.dataset.base; return; }
      const sel = side.querySelector('.ethics-status');
      // A draft from before 11 Dec may hold a status with no linked clearance: keep it as an option.
      if (b.status !== 'none' && !b.ref && !sel.querySelector('option[value="old"]')) sel.insertAdjacentHTML('beforeend', '<option value="old">' + esc(st[b.status] || b.status) + '</option>');
      const want = b.ref || (b.status !== 'none' ? 'old' : '');
      if (sel.value !== want) sel.value = want;
      // A received clearance's document takes the meta line's place (user 15 Dec): same height, so nothing jumps.
      if (promise.dataset.base == null) promise.dataset.base = promise.innerHTML;
      const o = ethicsOpts().find((x) => x.key === row.dataset.key) || {};
      promise.innerHTML = b.status === 'received' && b.doc
        ? esc(o.board || '') + ' clearance received · ' + MyIITB.UI.docLinkHtml(b.doc, 'ethics.' + row.dataset.key)
        : promise.dataset.base;
    });
  }

  function updateAgreementState() {
    // Standard terms: no MOU and no Agreement step. A separate agreement: the Agreement step asks about the MOU.
    const needsAgreement = getAgreementType() === 'separate';
    renderStepper();
    if (!needsAgreement) {
      mouHasActive = '';
      document.getElementById('mouBlock').style.display = 'none';
      return;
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
    const standardRadio = document.querySelector('input[name="fAgreementType"][value="standard"]');
    if (seedLike) {
      if (standardRadio && !standardRadio.checked) { standardRadio.checked = true; standardRadio.dataset.auto = '1'; }
      updateAgreementState();
    } else if (standardRadio && standardRadio.dataset.auto) {
      // Internal answered it for the PI; back on Sponsored / Consultancy the question is theirs again (no default).
      standardRadio.checked = false;
      delete standardRadio.dataset.auto;
      updateAgreementState();
    }
    syncAmat(); // the Applied Materials check survives a type change
  }

  function isSeedGrantSubType() {
    return currentType === 'internal' && (document.getElementById('fInternalType') || {}).value === 'seed_grant';
  }

  /** Can this type run in a department the PI picks? Not on Seed Grant (fixed to Office of Dean R&D). */
  function deptChoosable() { return !isSeedGrantSubType(); }

  function applyDepartmentDefault() {
    const sel = document.getElementById('fDepartment');
    if (!sel) return;
    populateDepartmentSelect();
    if (currentType !== 'internal') {
      sel.disabled = false;
      sel.value = sessionCtx.dept || 'Industrial Design Centre';
      lockFormField(sel, false);
      return;
    }
    sel.value = 'Office of Dean R&D';
    sel.disabled = !deptChoosable();
    lockFormField(sel, sel.disabled);
  }

  function applyCoPiVisibility() {
    const section = document.getElementById('coPiSection');
    if (!section) return;
    const hide = !coPiTableOn();
    section.style.display = hide ? 'none' : '';
    // PRJ-1 (user 14 Dec): no co-PIs and no choice of department = nothing to ask, so the whole card goes.
    section.closest('.section-card').style.display = hide && !deptChoosable() ? 'none' : '';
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

  // SCPP's rule line under the Internal category (BRD note, user 17 Dec).
  function syncInternalTypeHint() {
    const hint = document.getElementById('internalTypeHint');
    if (hint) hint.hidden = !(currentType === 'internal' && (document.getElementById('fInternalType') || {}).value === 'scpp');
    syncFacilitiesMark();
  }

  // Applied Materials (AMAT) is a check on the client, not a question (BRD note, user 17 Dec): with AMAT as a client,
  // standard terms are greyed out and the hint says an agreement and a project-specific two-way NDA are needed.
  function clientIsAmat() {
    return [...document.querySelectorAll('#fClientName, [id^="fInstName"]')]
      .some((el) => /applied\s+materials|\bamat\b/i.test(el.value || ''));
  }
  function syncAmat() {
    const amat = !isSeedLike() && clientIsAmat();
    const yes = document.querySelector('input[name="fAgreementType"][value="standard"]');
    const hint = document.getElementById('amatHint');
    if (hint) hint.hidden = !amat;
    if (!yes || isSeedLike()) return;
    yes.disabled = amat;
    yes.closest('.radio-option').classList.toggle('is-soon', amat);
    if (amat && yes.checked) { yes.checked = false; updateAgreementState(); }
  }

  function applyTypeUi() {
    // Changing type keeps an entered Final total (2026-11-11, user): it trickles into the new
    // type's heads instead of being wiped, so no "figures were reset" notice is needed.
    const keptTotal = isSeedLike() ? 0 : finalTotal();
    currentType = (document.querySelector('input[name="fType"]:checked') || {}).value || 'sponsored';
    const seedLike = isSeedLike();
    document.getElementById('fInternalType').hidden = currentType !== 'internal'; // inline reveal under the types (UI-60)
    document.getElementById('industryRow').hidden = !asksIndustry(); // only the types it applies to (PRJ-48, user 22 Dec)
    syncInternalTypeHint();
    applyClientLockState(seedLike);
    renderParties(); // research partners on Sponsored only (PRJ-50)
    applyAgreementLockState(seedLike);
    applyDepartmentDefault();
    renderApprovalChain();
    renderStepper(); // Internal greys out Client and Agreement
    // Final approver as meta under Type, once a type is picked (2026-11-19, user).
    const approverNote = document.getElementById('typeApprover');
    if (approverNote) approverNote.classList.toggle('is-empty', !document.querySelector('input[name="fType"]:checked'));
    applyCoPiVisibility();
    budgetRowData = JSON.parse(JSON.stringify(TYPE_CONFIG[seedLike ? 'sponsored' : currentType].baseHeads));
    resetFinanceState();
    document.getElementById('fDurationYears').value = seedLike ? '5' : '1';
    document.getElementById('fDurationMonths').value = '0';
    document.getElementById('fDurationDays').value = '0';
    endDateFromDuration();

    // Funds open in the same card as soon as a type is picked (2026-11-17, user).
    if (document.querySelector('input[name="fType"]:checked') && !isFinancialOpen()) revealFinancialSection();
    if (isFinancialOpen()) renderFinancialStep();
    if (keptTotal > 0 && !seedLike) {
      if (!isFinancialOpen()) renderBudgetRows();
      setFinalTotal(keptTotal);
      partyKey = iitbPct() + '|' + gstRate();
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
     left), then one row per co-PI with a share box and a remove ×. Rule 14 cells: name, code under (no designation, PRJ-4). */
  function shareWarning() {
    const total = shareTotal();
    if (selectedCoPis.length && total === 100 && !(piShare() > 0)) return 'The PI has no share.';
    if (selectedCoPis.some((f) => !(Number(f.share) > 0))) return 'A co-PI with 0% gets no share of the overheads.';
    return '';
  }
  /* Two layouts to compare (2026-11-19, user, for the deck): 'note' = the split explained in a line under the
     table; 'total' = a Total row at the end of the table carrying that line as its meta (and the warning).
     The on-page toggle was removed (user, 2026-11-19): the note is the default; ?shares=total shows the Total row. */
  const shareLayoutParam = (new URLSearchParams(location.search).get('shares') || '').toLowerCase();
  const shareLayout = 'total'; // Total row always (PRJ-4, 2026-12-08); ?shares= is kept only so old links still load
  /** The share column turns red only once Next or Submit has listed the shares, until they add up (PRJ-4, user 22 Dec). */
  function syncShareRed() {
    const card = document.querySelector('#coPiChips .table-card');
    if (card) card.classList.toggle('is-share-off', !!openErrors && openErrors.keys.includes('RDF shares') && selectedCoPis.length > 0 && shareTotal() !== 100);
  }
  function paintShareTotals(box) {
    renderDdfTable();
    const piCell = box.querySelector('[data-pi-share]');
    if (piCell) piCell.textContent = piShare() + '%';
    const piInput = box.querySelector('input[data-share="pi"]');
    if (piInput && document.activeElement !== piInput) piInput.value = piShare();
    box.querySelectorAll('[data-delta]').forEach((el) => {
      const k = el.dataset.delta;
      el.textContent = shareDelta(k === 'pi' ? piShare() : (selectedCoPis[Number(k)] || {}).share);
    });
    const off = selectedCoPis.length > 0 && shareTotal() !== 100;
    syncShareRed();
    const text = shareWarning();
    const warn = box.querySelector('.copi-share-warn');
    if (warn) { warn.textContent = text; warn.hidden = !text; }
    const totalCell = box.querySelector('[data-total-share]');
    if (totalCell) totalCell.textContent = shareTotal() + '%';
    // Not 100: what is left (or over) under the total, grey while filling (PRJ-4, user 22 Dec).
    const gap = box.querySelector('[data-share-gap]');
    if (gap) {
      gap.hidden = !off;
      gap.textContent = !off ? '' : shareTotal() < 100 ? (100 - shareTotal()) + '% to allocate' : (shareTotal() - 100) + '% over';
    }
    const totalMeta = box.querySelector('.copi-total-meta');
    if (totalMeta) {
      totalMeta.textContent = text; // only a problem shows here, no note on how the shares are used (user 22 Dec)
      totalMeta.hidden = !text;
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
    if (!show) { box.innerHTML = ''; syncMetadataSidebar(); renderOhShares(); renderDdfTable(); return; }
    const withCoPis = selectedCoPis.length > 0;
    if (withCoPis) noCoPiDeclared = false;
    const esc = UI.escapeHtml;
    const personCell = (name, code, sub) => `<div class="copi-name">${esc(name)}</div>` +
      `<div class="cell-meta">${esc([code, sub].filter(Boolean).join(' · '))}</div>`;
    // Consultancy days (PRJ-47, 10 Dec, user): expected involvement in days per person, never hours. Under the box:
    // "N available · M days awaiting approval" (State.consultancyDays); red "More than available" when over — no block.
    const days = currentType === 'consultancy';
    const daysCell = (key, val, person) => {
      if (!days) return '';
      return `<td class="num copi-days-cell"><span class="copi-days-input"><input class="field-input" type="number" min="0" step="0.5" inputmode="decimal" ` +
        `data-days="${key}" value="${esc(val == null ? '' : String(val))}" placeholder="0" aria-label="Days on this project for ${esc(person.name)}"></span>` +
        `<div class="cell-meta copi-days-meta" data-days-meta="${key}" data-code="${esc(person.code || '')}" data-name="${esc(person.name || '')}"></div></td>`;
    };
    const piRow = `<tr class="copi-pi-row"><td>${personCell(sessionCtx.name || 'You', 'PI', '')}</td>` +
      `<td>${esc(projectDept())}<div class="cell-meta">Project department</div></td>` +
      `<td class="num copi-share-col">${withCoPis ? shareInput('pi', piShare(), 'your RDF share') : `<span class="copi-share-fixed" data-pi-share>${piShare()}%</span>`}</td>` +
      daysCell('pi', piDays, { name: sessionCtx.name || 'You', code: sessionCtx.code }) + `<td></td></tr>`;
    // Declaration sits just outside the table, under it (2026-11-23, user — was part of the PI row). Needed only while
    // there is no co-PI; adding one unticks and greys it.
    const declareHtml = `<div class="copi-declare"><label class="radio-option${withCoPis ? ' is-soon' : ''}">` +
      `<input type="checkbox" id="fNoCoPiDeclare"${noCoPiDeclared ? ' checked' : ''}${withCoPis ? ' disabled' : ''}> ` +
      `<span>${esc(NO_COPI_DECLARATION)}</span></label></div>`;
    // Share box + the grey +/− from the even split beside it (PRJ-4, 2026-12-08, user; form only).
    function shareInput(key, val, label) {
      return `<span class="copi-share-delta" data-delta="${key}"></span><span class="copi-share-input"><input class="field-input" type="number" min="0" max="100" step="1" inputmode="numeric" ` +
        `data-share="${key}" value="${Number(val) || 0}" aria-label="${esc(label)}">%</span>`;
    }
    const rows = selectedCoPis.map((f, i) => `<tr><td>${personCell(f.name, f.code || '—', '')}</td>` +
      `<td>${esc(f.dept || '—')}</td>` +
      `<td class="num copi-share-col">${shareInput(i, f.share, 'RDF share of ' + f.name)}</td>` + daysCell(i, f.days, f) +
      `<td class="center"><button type="button" class="copi-remove" data-i="${i}" aria-label="Remove ${esc(f.name)}" title="Remove"><svg class="icon" aria-hidden="true"><use href="#icon-trash"></use></svg></button></td></tr>`).join('');
    const totalLayout = shareLayout === 'total';
    const totalRow = totalLayout && withCoPis ? `<tr class="copi-total-row"><td colspan="2"><div class="copi-name">Total</div><div class="cell-meta copi-total-meta"></div></td>` +
      `<td class="num copi-share-col"><span class="copi-share-fixed" data-total-share>100%</span><div class="cell-meta copi-share-gap" data-share-gap role="status" hidden></div></td>${days ? '<td></td>' : ''}<td></td></tr>` : '';
    // The title is a form question above the table, like the department question (2026-11-22, user).
    box.innerHTML = `<div class="form-field copi-question"><label for="coPiSearch">Co-PIs and RDF shares</label></div><div class="table-card">` +
      `<table class="data-table copi-share-table"><colgroup><col class="copi-col-name"><col class="copi-col-dept"><col class="copi-col-share">${days ? '<col class="copi-col-days">' : ''}<col class="copi-col-remove"></colgroup><thead><tr><th>Name</th><th>Department</th><th class="num copi-share-col">RDF share</th>${days ? '<th class="num">Days</th>' : ''}<th aria-label="Remove"></th></tr></thead>` +
      `<tbody>${piRow}${rows}<tr class="copi-add-row"><td colspan="2" data-copi-search></td><td class="copi-share-col"></td>${days ? '<td></td>' : ''}<td></td></tr>${totalRow}</tbody></table></div>` + declareHtml +
      (totalLayout ? '' : `<p class="notice-line warn copi-share-warn" hidden></p>`); // no overheads hint under the table (2026-11-22, user)
    box.querySelectorAll('input[data-share]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (!sharesByHand) piShareHand = piShare(); // the PI's row keeps its even-split value until typed
        sharesByHand = true;
        const v = Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
        if (inp.dataset.share === 'pi') piShareHand = v;
        else selectedCoPis[Number(inp.dataset.share)].share = v;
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
    box.querySelectorAll('input[data-days]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const v = inp.value === '' ? '' : Math.max(0, Math.round(Number(inp.value) * 2) / 2);
        if (inp.dataset.days === 'pi') piDays = v;
        else selectedCoPis[Number(inp.dataset.days)].days = v;
        paintDaysMeta(box);
        scheduleAutosave();
      });
    });
    paintDaysMeta(box);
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
    renderApprovalChain(); // co-PIs change the middle tile of the approval strip
  }

  /** "31 available · 12 days awaiting approval" under each Days box; red "More than available" when the entry is over. */
  function paintDaysMeta(box) {
    if (!box) return;
    box.querySelectorAll('[data-days-meta]').forEach((el) => {
      const k = el.dataset.daysMeta;
      const d = MyIITB.State.consultancyDays ? MyIITB.State.consultancyDays({ code: el.dataset.code, name: el.dataset.name }) : null;
      if (!d) { el.textContent = ''; return; }
      const fmt = (n) => String(Math.round(n * 10) / 10);
      const entry = Number(k === 'pi' ? piDays : (selectedCoPis[Number(k)] || {}).days) || 0;
      const over = entry > d.available;
      el.innerHTML = MyIITB.UI.escapeHtml(fmt(d.available) + ' available' + (d.awaiting > 0 ? ' · ' + fmt(d.awaiting) + (d.awaiting === 1 ? ' day' : ' days') + ' awaiting approval' : '')) +
        (over ? '<span class="copi-days-over">More than available</span>' : '');
      el.classList.toggle('is-over', over);
    });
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

  /** Currency (PRJ-17b, 2026-12-07): the budget's currency; seed / internal projects are always INR. */
  function currencyCode() {
    if (isSeedLike()) return 'INR';
    return (document.getElementById('fCurrency') || {}).value || 'INR';
  }

  /** Amounts in the form: Indian grouping (1,00,000) for INR, else 100,000. */
  function formatInr(n) {
    return Math.round(Number(n) || 0).toLocaleString(currencyCode() === 'INR' ? 'en-IN' : 'en-US');
  }

  /** A saved amount with its symbol, e.g. "₹1,00,000" or "$100,000". */
  function money(n) {
    return MyIITB.UI.currencySymbol(currencyCode()) + formatInr(n);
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
    typedTotal = null;
    const countEl = document.getElementById('fInstallmentCount');
    if (countEl) countEl.value = '1';
    syncInstallmentWord();
  }

  function computeStandardTotals(rows, ohPct) {
    const list = rows || budgetRowData;
    const pct = ohPct != null ? ohPct : ohPctValue();
    const headTotal = list.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const ohBase = list.filter((r) => r.ohEligible).reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const overhead = Math.round(ohBase * (pct / 100));
    const npc = headTotal + overhead;
    const rate = gstRate();
    const isGovt = rate === 0;
    const gst = Math.round(npc * rate);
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
    const total = finalTotal();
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
    if (installmentAmounts.length !== n) equalizeInstallments(finalTotal());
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
      equalizeInstallments(finalTotal());
      renderInstallmentRows();
    }
  }

  function setInputIfAway(id, value, focused) {
    const el = document.getElementById(id);
    if (!el || focused === el) return;
    if (el.tagName === 'INPUT') el.value = value;
    else el.textContent = value;
  }

  function gstLabelNow() { return mixedGst() ? 'GST 18%, except on Government shares' : 'GST 18%'; }
  function syncSummaryChrome() {
    const cfg = TYPE_CONFIG[currentType] || TYPE_CONFIG.sponsored;
    const ohLabel = document.getElementById('ohLabelText');
    if (ohLabel) ohLabel.textContent = cfg.ohLabel || 'Overheads';
    const ohAt = document.getElementById('ohAtText');
    if (ohAt) ohAt.textContent = cfg.ohAt || ' @ ';
    // Consultancy (2026-11-19, user): overheads are fixed — no rate box, just "Total overheads".
    const rateWrap = document.getElementById('ohRateWrap');
    if (rateWrap) rateWrap.hidden = !!cfg.fixedOh;
    // Funds layout (2026-11-19, user): one line under Overheads: what they are charged on and where they go (user 17 Dec).
    const onNote = document.getElementById('ohOnNote');
    if (onNote) { onNote.textContent = cfg.ohBasis || ''; onNote.hidden = !cfg.ohBasis; }
    const gstLabel = document.getElementById('gstLabelText');
    const govt = isGovtClient();
    // Upload examples (PRJ-14, user 17 Dec): a Government client or Sponsored a sanction letter, other Consultancy a party letter.
    const more = document.getElementById('projSupportMore');
    if (more) more.textContent = isSeedLike() ? '(optional)'
      : '— ' + (currentType === 'consultancy' && !govt ? 'party letter' : 'sanction letter') + ', scope of work, or an email screenshot';
    if (gstLabel) gstLabel.textContent = gstLabelNow();
    const gstRow = document.getElementById('gstRow');
    if (gstRow) gstRow.style.display = gstRate() === 0 ? 'none' : '';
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
      const sum = finalTotal();
      setInputIfAway('fFinalTotal', sum ? formatInr(sum) : '', focused);
    }
    syncSummaryChrome();
    maybeResplitInstallments();
    renderPartyMoney();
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
    equalizeInstallments(finalTotal());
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
      equalizeInstallments(finalTotal());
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
    if (newAmount !== Number(row.amount)) typedTotal = null;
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
    typedTotal = null;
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
    typedTotal = null;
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

  /** The Final total as the PI wants it: IIT Bombay's part goes into the heads, the partners' part is the rest (PRJ-50). */
  function setFinalTotal(total) {
    typedTotal = total || null;
    if (!lastEditedKey) trickleFromFinal(iitbPart(total));
    else flexLastEdited(iitbPart(total));
    if (typedTotal && stackSum() !== iitbPart(total)) { typedTotal = null; syncFinanceFields('final'); } // the head couldn't give enough
  }
  function onFinalTotalInput() {
    if (financeSyncing) return;
    setFinalTotal(parseInr((document.getElementById('fFinalTotal') || {}).value));
  }

  function finalizeFinalTotal() {
    const el = document.getElementById('fFinalTotal');
    if (!el) return;
    setFinalTotal(parseInr(el.value));
    el.value = finalTotal() ? formatInr(finalTotal()) : '';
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
    typedTotal = null;
    freezeOhGstFromFormula();
    financeTrickled = true;
    if (!installmentsCustom) {
      equalizeInstallments(finalTotal());
      renderInstallmentRows();
    }
    syncFinanceFields();
  }

  function applyGovtGstRule() {
    if (gstRate() === 0) frozenGst = 0;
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
    // Currency (PRJ-17b): amounts stay the same numbers; only the grouping (and, on save, the symbol) changes.
    const cur = document.getElementById('fCurrency');
    if (cur && !cur.dataset.wired) {
      cur.dataset.wired = '1';
      cur.addEventListener('change', () => { syncFinanceFields(); renderInstallmentRows(); });
    }
    const instCount = document.getElementById('fInstallmentCount');
    if (instCount && !instCount.dataset.wired) {
      instCount.dataset.wired = '1';
      instCount.addEventListener('input', () => {
        installmentCount = Math.max(1, Math.floor(Number(instCount.value) || 1));
        syncInstallmentWord();
        installmentsCustom = false;
        equalizeInstallments(finalTotal());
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
        '<select class="field-select" data-sub-select data-row-index="' + rowIndex + '" data-sub-index="' + si + '">' +
          subHeadOptionsHtml(row, sh.label) +
        '</select>' +
        '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(sh.amount) + '" data-sub-amount data-row-index="' + rowIndex + '" data-sub-index="' + si + '">' +
        '<span class="budget-head-col" aria-hidden="true"></span>' +
      '</div>'
    ).join('');
  }

  // Equipment / Non-Equipment / Salary Component render as rows with a thin line between them inside one shared
  // band (same table-list language as the Seed Grant Base/Extended blocks), not as three separate
  // cards — each row can still expand in place to show its own nested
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
    // Heads that open have an arrow; the others keep its space, so every name starts on one line (PRJ-17, user 22 Dec).
    const anyOpens = budgetRowData.some((row) => row.expandable);
    band.classList.toggle('has-toggles', anyOpens);
    budgetRowData.forEach((row, i) => {
      const wrap = document.createElement('div');
      if (row.expandable) {
        wrap.className = 'budget-head-block' + (row.expanded ? ' is-expanded' : '');
        wrap.innerHTML =
          '<div class="budget-row budget-band-head">' +
            '<span class="b-label">' +
              '<button type="button" class="budget-band-toggle" data-toggle-index="' + i + '" aria-label="' + (row.expanded ? 'Collapse' : 'Expand') + ' ' + row.label + '" aria-expanded="' + !!row.expanded + '"><svg class="icon" aria-hidden="true"><use href="#icon-chevron-down"></use></svg></button>' +
              row.label +
            '</span>' +
            '<input class="field-input b-amount" type="text" inputmode="numeric" autocomplete="off" value="' + formatInr(row.amount) + '" data-head-amount data-row-index="' + i + '">' +
          '</div>' +
          (row.meta && !row.expanded ? '<div class="budget-row-meta">' + row.meta + '</div>' : '') +
          (row.expanded ? '<div class="budget-subheads">' + subHeadRowsHtml(row, i) + '</div>' : '');
        band.appendChild(wrap);
      } else if (band) {
        wrap.className = 'budget-head-block';
        wrap.innerHTML = '<div class="budget-row budget-band-head"><span class="b-label">' + (anyOpens ? '<span class="budget-band-space" aria-hidden="true"></span>' : '') + row.label + '</span>' +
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

  // What the open error box lists, so it can shrink as fields are filled (UI-69).
  let openErrors = null; // { bannerId, heading, keys }
  const errorKey = (m) => m.label.split(' (')[0];
  function focusErrorField(el) {
    if (!el) return;
    const box = 'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea, button';
    const target = el.matches(box) ? el : el.querySelector(box);
    if (target) target.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  /** The error box: each line goes to its field, and every field it is about turns red (`el`, and `also` for the others). */
  function paintFormErrors(banner, missing, heading) {
    banner.hidden = !missing.length;
    banner.innerHTML = '';
    clearFieldInvalid();
    if (!missing.length) return;
    banner.innerHTML = '<strong>' + (heading || 'This project can\'t be submitted until these fields are filled:') + '</strong><ul>' +
      missing.map((m, i) => '<li>' + (m.el ? '<button type="button" class="form-error-link" data-error="' + i + '">' + m.label + '</button>' : m.label) + '</li>').join('') + '</ul>';
    banner.querySelectorAll('[data-error]').forEach((b) => b.addEventListener('click', () => focusErrorField(missing[Number(b.dataset.error)].el)));
    missing.forEach((m) => [m.el].concat(m.also || []).forEach((el) => { if (el) el.classList.add('field-invalid'); }));
  }
  function showFormErrors(bannerId, missing, heading) {
    const banner = document.getElementById(bannerId);
    if (!banner) return;
    paintFormErrors(banner, missing, heading);
    openErrors = missing.length ? { bannerId, heading, keys: missing.map(errorKey) } : null;
    syncShareRed();
    paintPartyTotals();
    if (!missing.length) return;
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const first = missing.find((m) => m.el);
    if (first) {
      const target = first.el.matches('input, select, textarea, button') ? first.el : first.el.querySelector('button, input, select, textarea');
      if (target) target.focus();
    }
  }
  /** A filled field leaves the box and loses its red at once; nothing new is added until Next or Submit is pressed again. */
  function refreshFormErrors() {
    const banner = openErrors && document.getElementById(openErrors.bannerId);
    if (!banner || banner.hidden) { openErrors = null; return; }
    const left = collectStep1Missing().concat(collectStep2Missing()).filter((m) => openErrors.keys.includes(errorKey(m)));
    openErrors.keys = left.map(errorKey);
    paintFormErrors(banner, left, openErrors.heading);
    if (!left.length) openErrors = null;
    syncShareRed();
    paintPartyTotals();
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
      missing.push({ label: 'Type', el: document.querySelector('.type-field .radio-group') });
    }
    const scopeEl = document.getElementById('fBrief');
    if (scopeEl && !scopeEl.value.trim()) missing.push({ label: 'Project scope', el: scopeEl });
    const deptEl = document.getElementById('fDepartment');
    if (deptEl && !deptEl.value) missing.push({ label: 'Department', el: deptEl });

    if (!isSeedLike()) {
      industryMissing().forEach((m) => missing.push(m));
      const clientEl = document.getElementById('fClientName');
      if (!clientEl.value.trim()) missing.push({ label: 'Client Name', el: clientEl });
      if (!getClientKind()) {
        missing.push({ label: 'Client type', el: document.getElementById('clientTypeGroup') });
      }

      partiesMissing().forEach((m) => missing.push(m));

      if (!getAgreementType()) {
        missing.push({ label: "Does this project follow IITB's standard terms and conditions?", el: document.getElementById('agreementRadioGroup') });
      }
      // An agreement needs nothing more (PRJ-10, user 15 Dec): a link, or a new one with an optional draft.
    }

    if (coPiTableOn() && !hasCoPi() && !noCoPiDeclared) {
      missing.push({ label: 'Add a co-PI, or tick the declaration under your name', el: document.getElementById('coPiSearch'), also: [document.getElementById('fNoCoPiDeclare')] });
    } else if (hasCoPi() && (shareTotal() !== 100 || !(piShare() > 0))) {
      missing.push({ label: 'RDF shares (they must add up to 100%, with some for the PI)', el: document.querySelector('#coPiChips input[data-share]'), also: [...document.querySelectorAll('#coPiChips input[data-share]')] });
    }

    if (parentDdfShown() && ddfParentPct == null) {
      missing.push({ label: 'Enter your department’s share of the DDF', el: document.getElementById('ddfParentPct') || document.getElementById('ddfTable') });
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
      missing.push({ label: 'Project Duration (at least one of years / months / days)', el: document.getElementById('fDurationYears'), also: [document.getElementById('fDurationMonths'), document.getElementById('fDurationDays')] });
    }
    if (false) { // no end date on the form (PRJ-8, 2026-12-10)
    }
    if (!ethicsNeededChoice) {
      missing.push({ label: 'Ethics and biosafety declaration', el: document.getElementById('ethicsChecks') });
    }

    Object.keys(ethicsBoards).forEach((k) => {
      const o = ethicsOpts().find((x) => x.key === k) || {};
      if (ethicsBoards[k].status === 'received' && !ethicsBoards[k].doc) {
        missing.push({ label: (o.board || 'Ethics') + ' clearance document', el: document.querySelector('#ethicsChecks .ethics-row[data-key="' + k + '"]') });
      }
    });

    // IITB facilities needed: required on every type but SCPP (Drona's check; user 18 Dec).
    if (facilitiesRequired() && !facilitiesText()) {
      missing.push({ label: 'IITB facilities needed (write "None" if none)', el: document.getElementById('fFacilities') });
    }

    if (!isSeedLike()) clientFormatMissing().forEach((m) => missing.push(m));


    return missing.concat(mouStartMissing());
  }

  function collectStep2Missing() {
    if (projectMandatesOff()) return [];
    const missing = [];
    if (isSeedLike()) {
      const grand = seedBase.reduce((s, r) => s + r.amount, 0) + seedExt.reduce((s, r) => s + r.amount, 0);
      if (grand <= 0) {
        missing.push({ label: 'Seed grant budget (at least one amount)', el: document.getElementById('seedBaseRows') });
      }
      // Seed Grant norms (Drona, user 18 Dec): everything but Equipment at most ₹7 lakh.
      const cat = internalCategory();
      if (cat === 'seed_grant') {
        const nonEqp = seedBase.concat(seedExt).filter((r) => !/equip/i.test(r.label)).reduce((s, r) => s + (Number(r.amount) || 0), 0);
        if (nonEqp > SEED_NON_EQP_CAP) {
          missing.push({ label: 'Seed Grant: everything except Equipment can be at most ₹7,00,000 (now ₹' + formatInr(nonEqp) + ')', el: document.getElementById('seedBaseRows') });
        }
      }
      // SCPP: one project of up to ₹10 lakh (BRD, user 17 Dec; enforced 18 Dec).
      if (cat === 'scpp' && grand > SCPP_CAP) {
        missing.push({ label: 'SCPP: the budget can be at most ₹10,00,000 (now ₹' + formatInr(grand) + ')', el: document.getElementById('seedBaseRows') });
      }
    } else {
      if (stackSum() <= 0) {
        missing.push({ label: 'Final total', el: document.getElementById('fFinalTotal') });
      }
      // Overheads below 20% need the agency's rule as a document (Drona; user 18 Dec: the upload we have is enough).
      if (!(TYPE_CONFIG[currentType] || {}).fixedOh && ohPctValue() < 20 && !supportDocs.length) {
        missing.push({ label: 'Overheads below 20%: upload the agency\u2019s overhead rule in Additional documents', el: document.getElementById('projSupportDrop') });
      }
    }
    return missing;
  }

  const SEED_NON_EQP_CAP = 700000;
  const SCPP_CAP = 1000000;
  const TAN_RE = /^[A-Z]{4}\d{5}[A-Z]$/i;
  const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function internalCategory() {
    return currentType === 'internal' ? ((document.getElementById('fInternalType') || {}).value || '') : '';
  }
  function facilitiesRequired() {
    return internalCategory() !== 'scpp';
  }
  function syncFacilitiesMark() {
    const mark = document.getElementById('facilitiesReqMark');
    if (mark) mark.hidden = !facilitiesRequired();
  }

  /** GSTIN / TAN stay optional (user 18 Dec) but must be in the right shape when typed; emails likewise.
      Government clients have no GSTIN / TAN, so theirs are skipped. */
  function clientFormatMissing() {
    const missing = [];
    const blocks = [null];
    for (let n = 1; n <= institutionCount; n++) if (document.getElementById(clientIds(n).name)) blocks.push(n);
    blocks.forEach((n) => {
      const ids = clientIds(n);
      const kind = (document.querySelector('input[name="' + ids.kind + '"]:checked') || {}).value;
      const who = n == null ? 'Client' : 'Client ' + (n + 1);
      if (kind === 'Government') return;
      const tan = document.getElementById(ids.tan);
      if (tan && tan.value.trim() && !TAN_RE.test(tan.value.trim())) {
        missing.push({ label: who + ' TAN: 10 characters, like ABCD12345E', el: tan });
      }
      const gst = document.getElementById(ids.gstin);
      if (gst && gst.value.trim() && !GSTIN_RE.test(gst.value.trim())) {
        missing.push({ label: who + ' GSTIN: 15 characters, like 27ABCDE1234F1Z5', el: gst });
      }
    });
    const root = document.getElementById('newProjectRoot') || document;
    root.querySelectorAll('input[type="email"]').forEach((el) => {
      const v = el.value.trim();
      if (!v || EMAIL_RE.test(v)) return;
      const lab = el.closest('.form-field') && el.closest('.form-field').querySelector('label');
      const name = lab ? lab.textContent.replace(/\(optional\)/i, '').trim() : 'Email';
      missing.push({ label: name + ': not a valid email address', el });
    });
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

  /* ---------- The new agreement, Agreement step (PRJ-10, PRJ-33; user 11 Dec) ----------
     A separate agreement and "Is there already an MOU?" No → always on view: the notice, the IITB templates, an optional
     draft (which client, with several) and a comment. On project submit the MOU is created as the PI's **Draft** (not
     submitted, not in the MOU team's queue, no clock) and the PI gets the To Do "Submit the MOU". The MOU team marks the
     IITB template (MOU-20). Parties and contact come from the clients above, scope · duration · outlay from the project. */
  let msFileName = '';
  // Drafted by on "upload now" (MOU-9, PRJ-10, user 9 Dec): the first draft is always a client's; with several clients
  // the PI picks which one sent it.
  let msDraftedBy = '';
  const msClients = () => [(document.getElementById('fClientName') || {}).value].concat(readAdditionalClients().map((c) => c.name)).map((n) => String(n || '').trim()).filter(Boolean);
  function renderMsDrafted() {
    const field = document.getElementById('msDraftedField'), box = document.getElementById('msDraftedGroup');
    if (!field || !box) return;
    const cs = msClients();
    if (cs.indexOf(msDraftedBy) < 0) msDraftedBy = '';
    field.hidden = cs.length < 2 || !msFileName;
    const key = JSON.stringify([cs, msDraftedBy]);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = cs.map((n, i) => '<label class="radio-option"><input type="radio" name="msDraftedPick" value="' + i + '"' +
      (n === msDraftedBy ? ' checked' : '') + '> <span>' + MyIITB.UI.escapeHtml(n) + '</span></label>').join('');
  }
  /** A separate agreement is always an Agreement (Master / Specific dropped, user 11 Dec). */
  function mouDocType() { return 'agreement'; }
  function syncMouStart() {
    renderMsDrafted();
    // The IITB templates (PRJ-10): the project type's own list (D2, user R1-9).
    const list = document.getElementById('msTemplateList');
    const S = MyIITB.State;
    if (list && S && S.projectMouTemplates) {
      const first = currentType || 'sponsored';
      if (list.dataset.first !== first || !list.innerHTML) {
        list.dataset.first = first;
        list.innerHTML = S.projectMouTemplates(first).map((t) => '<a class="doc-link" href="../document/?doc=' + MyIITB.UI.escapeHtml(t.id) +
          '" target="_blank" rel="noopener">' + MyIITB.UI.escapeHtml(t.name) + '</a>').join('');
      }
    }
  }
  /** The IITB template that fits the document type and the project type. */
  function mouStepTemplate() {
    return mouDocType() === 'mou' ? 'General MOU template'
      : currentType === 'consultancy' ? 'Consultancy template' : 'Project Specific Agreement template';
  }
  function wireMouStart() {
    const card = document.getElementById('mouNewBox');
    if (!card) return;
    card.addEventListener('change', (e) => {
      const r = e.target.closest && e.target.closest('input[name="msDraftedPick"]');
      if (r) { msDraftedBy = msClients()[Number(r.value)] || ''; document.getElementById('msDraftedGroup').classList.remove('field-invalid'); scheduleAutosave(); }
      syncMouStart();
    });
    // Clients added or renamed above change the Drafted by choices.
    document.getElementById('newProjectRoot').addEventListener('change', (e) => {
      if (!card.hidden && e.target.closest && e.target.closest('#clientSection, #additionalInstitutions')) renderMsDrafted();
    });
    document.getElementById('msFileBtn').addEventListener('click', () => document.getElementById('msFile').click());
    document.getElementById('msFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      msFileName = f ? f.name : '';
      document.getElementById('msFileName').textContent = msFileName || 'Upload the draft';
      renderMsDrafted();
      scheduleAutosave();
    });
  }
  function mouStartMissing() {
    if (!needsNewMou() || projectMandatesOff()) return [];
    const missing = [];
    if (msFileName && msClients().length > 1 && !msDraftedBy) missing.push({ label: 'Drafted by — which client sent the draft', el: document.getElementById('msDraftedGroup') });
    return missing;
  }
  /** After the project is saved: the MOU as the PI's Draft, linked to it (same record shape as New MOU). */
  function createMouFromStep(project) {
    if (!needsNewMou() || !project) return null;
    const State = MyIITB.State;
    const val = (id) => ((document.getElementById(id) || {}).value || '').trim();
    const docType = mouDocType();
    // Legal contact(s) from the Client step (MOU-8, PRJ-7); the address from the client directory (blank for a new client).
    const legal = readLegalContacts();
    const same = !legal.length || legal[0].sameAsProject;
    const contact = legal[0] || { name: val('fContactName'), designation: val('fContactDesignation'), email: val('fContactEmail'), phone: val('fContactPhone') };
    const dir = (MyIITB.CLIENT_DIRECTORY || []).find((c) => c.name === val('fClientName'));
    const yr = new Date().getFullYear();
    const lastNo = (State.list('mous') || []).reduce((m, x) => {
      const k = String(x.code || '').split('/');
      return k[0] === 'MOU' && k[1] === String(yr) && /^\d+$/.test(k[2] || '') ? Math.max(m, +k[2]) : m;
    }, 0);
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const at = today + ', ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    const review = !!msFileName; // a draft uploaded; else the PI makes it from a template
    const comment = val('msComment');
    const cat = docType === 'mou' ? 'General MOU' : currentType === 'consultancy' ? 'Consultancy agreement' : 'Project specific agreement';
    // The research partners are parties too (PRJ-50); one that is also a client counts once.
    const others = readAdditionalClients();
    const known = [val('fClientName')].concat(others.map((o) => o.name));
    if (hasPartners()) partnerRows().filter((p) => !known.includes(p.name)).forEach((p) => {
      const inst = (MyIITB.CLIENT_DIRECTORY || []).find((c) => c.name === p.name) || {};
      others.push({ name: p.name, kind: p.type || inst.kind || '', contactName: '', contactEmail: p.email, contactPhone: '', address: p.address || inst.address || '', country: p.country || inst.country || '' });
    });
    // Either way the MOU is the PI's Draft (PRJ-10, MOU-12, 10 Dec): Version 1 is the client's draft, or "Draft
    // initiated" while the PI makes it with the client from a template. The PI submits it from the MOU page.
    const holder = State.MOU_STATUS && State.MOU_STATUS.draft ? State.MOU_STATUS.draft : 'Draft';
    const v1 = review
      ? { n: 1, by: msDraftedBy || project.clientName || 'Client', byRole: 'client', uploadedBy: project.pi, uploadedRole: 'pi', at, file: msFileName,
          template: '', noTemplate: false, iitbTemplate: '', comment, kind: 'draft',
          withKey: 'pi', withName: project.pi, withRole: 'pi' }
      : { n: 1, kind: 'initiated', file: '', template: '', by: project.pi, byRole: 'pi', uploadedBy: project.pi, uploadedRole: 'pi', at,
          withKey: 'pi', withName: project.pi, withRole: 'pi', comment };
    const outlay = money(finalTotal());
    const mou = {
      id: 'mou-' + Date.now(),
      code: 'MOU/' + yr + '/' + String(lastNo + 1).padStart(3, '0'),
      codePending: true,
      title: project.title,
      docType,
      // Scope · duration · outlay come from the project (MOU-3, MOU-7, 10 Dec): shown, not asked.
      purpose: val('fBrief'),
      durationText: project.duration || '',
      mouPurpose: currentType === 'consultancy' ? 'Consultancy Project' : 'Sponsored Project',
      category: cat, mouCategory: cat, mouType: cat,
      agreementMode: review ? 'review' : 'create',
      party: project.clientName || 'New Party',
      partyType: project.clientType || '—',
      partyAddress: (dir && dir.address) || '',
      partyCountry: project.nationality === 'Indian' ? 'India' : '',
      contactName: contact.name || '—', email: contact.email || '—', phone: contact.phone || '—',
      mouContactSame: same, mouContact: same ? null : contact,
      // The legal contact, as New MOU saves it (MOU-8, PRJ-10, 10 Dec): the MOU page's Legal contact card reads this.
      legalContacts: legal,
      hasExistingProject: 'yes',
      openToMoreProjects: false,
      projectCode: project.code, projectTitle: project.title,
      project: '(' + project.code + ') ' + project.title,
      linkedProjects: [project.code],
      otherParties: others.map((o) => o.name),
      otherPartyDetails: others.map((o) => ({ name: o.name, type: o.kind, contactName: o.contactName, contactEmail: o.contactEmail, contactPhone: o.contactPhone, ...(o.address || o.country ? { address: o.address, country: o.country } : {}) })),
      coPis: hasCoPi() ? selectedCoPis.map((f) => f.name) : [],
      outlay, financialOutlay: outlay,
      piCode: project.piCode, pi: project.pi,
      duration: project.duration || '', validity: project.duration || '—', endDate: '',
      iitbTemplate: '', // the MOU team marks it (MOU-20)
      signingDate: '', value: '—', supportingDocs: [],
      attachments: review && msFileName ? [msFileName] : [],
      versions: [v1],
      trackChanges: [], remarks: '',
      mouMember: null,
      status: holder, statusLabel: holder,
      pendingWith: 'pi',
      submittedBy: { name: project.pi, role: 'pi', email: '' },
      createdAt: today,
      fromProjectForm: true,
      history: [review ? 'Draft started with project ' + project.code + ' — the draft is in; submit it to the MOU team'
        : 'Draft started with project ' + project.code + ' — get the client’s draft, then submit it to the MOU team']
    };
    State.upsert('mous', mou);
    // Not submitted yet: the project's MOU line says so, and no "MOU needed" To Do (the "Submit the MOU" one instead).
    const saved = State.findById('projects', project.id || project.code);
    if (saved) State.upsert('projects', Object.assign({}, saved, { mouStatus: 'Not submitted (' + mou.code + ')' }));
    return mou;
  }

  /* ---------- Step form (PRJ-2, 2026-12-08, user) ----------
     One page, one step at a time. Each section carries data-step; the root's .is-stepped class hides every step but
     the current one. Five steps, always shown (AJ review 10 Dec, user 11 Dec); one the project doesn't need is greyed
     out and skipped. General rule (user 14 Dec): a step is greyed out when the project type doesn't need it; today Client
     and Agreement on Internal (no client). The standard-terms question opens the Agreement step. Next checks the current
     step's * fields only; Submit checks all and jumps to the first step with a gap. Drafts saved before (no stepsV)
     had Budget as step 4. */
  const STEP_LABELS = { 1: 'Project details', 2: 'Client', 3: 'Agreement', 4: 'Ethics and Safety', 5: 'Budget' };
  const STEPS_V = 2;
  let currentStep = 1;
  let maxStepSeen = 1;
  /** A new MOU starts with the project: a separate agreement and no MOU to link. */
  function needsNewMou() {
    return !isSeedLike() && getAgreementType() === 'separate' && mouHasActive === 'no';
  }
  function stepOff(n) {
    return isSeedLike() && (n === 2 || n === 3);
  }
  function stepList() { return [1, 2, 3, 4, 5].filter((n) => !stepOff(n)); }
  function stepOf(el) {
    const host = el && el.closest ? el.closest('[data-step]') : null;
    return host ? Number(host.dataset.step) : 0;
  }
  function renderStepper() {
    const ol = document.getElementById('projStepper');
    if (!ol) return;
    ol.innerHTML = MyIITB.UI.formStepperHtml([1, 2, 3, 4, 5].map((n) => ({
      go: n, label: STEP_LABELS[n], can: n <= maxStepSeen,
      state: stepOff(n) ? 'off' : n === currentStep ? 'current' : n < currentStep ? 'done' : 'upcoming'
    })));
  }
  function showStep(n, opts) {
    const list = stepList();
    if (list.indexOf(n) === -1) n = list.find((x) => x > n) || 5;
    currentStep = n;
    maxStepSeen = Math.max(maxStepSeen, n);
    const root = document.getElementById('newProjectRoot');
    root.classList.add('is-stepped');
    root.querySelectorAll('[data-step]').forEach((el) => el.classList.toggle('is-step-on', Number(el.dataset.step) === n));
    if (n === 5) { revealFinancialSection(); if (!isSeedLike()) partiesToBudget(); }
    const nav = document.getElementById('stepNav');
    if (nav) nav.hidden = n === 5;
    document.getElementById('stepBackBtn').hidden = n === list[0]; // Back from the second step on (UI-65, user 22 Dec)
    const errs = document.getElementById('stepErrors');
    if (errs && !(opts && opts.keepErrors)) { errs.hidden = true; errs.innerHTML = ''; }
    renderStepper();
    if (!(opts && opts.noScroll)) {
      const top = document.getElementById('projStepper');
      if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (!restoring) scheduleAutosave();
  }
  function stepMissing(n) {
    return collectStep1Missing().filter((m) => !m.el || stepOf(m.el) === n || (n === 1 && stepOf(m.el) === 0));
  }
  function nextStep() {
    const missing = stepMissing(currentStep);
    if (missing.length) {
      showFormErrors('stepErrors', missing, 'Fill these before going on:');
      return;
    }
    const list = stepList();
    showStep(list[list.indexOf(currentStep) + 1] || 5);
  }
  function prevStep() {
    const list = stepList();
    const i = list.indexOf(currentStep);
    if (i > 0) showStep(list[i - 1]);
  }
  function wireSteps() {
    document.getElementById('stepNextBtn').addEventListener('click', nextStep);
    document.getElementById('stepBackBtn').addEventListener('click', prevStep);
    const sb = document.getElementById('submitBackBtn');
    if (sb) sb.addEventListener('click', prevStep);
    document.getElementById('projStepper').addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b && !b.disabled) showStep(Number(b.dataset.go));
    });
  }

  /** Who approves (PRJ-3, UI-42; user 7–22 Dec): at the end of the form, above Submit. Project: You (PI) → co-PIs → Heads
   *  (the PI's Head and the chosen department's when different; Office of Dean R&D adds none) → Dean R&D (Associate Dean
   *  R&D for Consultancy). Agreement (a new one is needed), before the Dean: You → client → MOU team. Ethics: You → one
   *  stage per committee. Only people in the approval chain show, so no Accounts (user 14 Dec). */
  function renderApprovalChain() {
    const el = document.getElementById('approvalChain');
    if (!el) return;
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    const short = (d) => (d && UI.deptShort ? UI.deptShort(d) : d || '');
    const own = sessionCtx.dept || '';
    const pick = (document.getElementById('fDepartment') || {}).value || '';
    const depts = [own, pick].filter((d, i, arr) => d && !/dean r&d/i.test(d) && arr.indexOf(d) === i);
    const hod = (State.findRole && State.findRole('hod')) || {};
    const heads = depts.map((d) => ({ name: hod.name && hod.dept === d ? hod.name : 'Head of ' + short(d), role: hod.name && hod.dept === d ? short(d) : '' }));
    const coPis = hasCoPi() ? selectedCoPis.map((f) => ({ name: f.name, role: short(f.dept) })) : [];
    const typeNow = (document.querySelector('input[name="fType"]:checked') || {}).value || currentType || '';
    const deanId = /consult/i.test(typeNow) ? 'adean' : 'dean';
    const dean = (State.findRole && State.findRole(deanId)) || {};
    const stages = [{ label: 'PI', state: 'current', people: [{ name: 'You', role: short(own) }], note: 'Submits it' }];
    if (coPis.length) stages.push({ label: coPis.length > 1 ? 'Co-PIs' : 'Co-PI', people: coPis, needs: 'All of them accept' });
    if (heads.length) stages.push({ label: heads.length > 1 ? 'Heads' : 'Head', people: heads, needs: 'All of them approve' });
    const deanLabel = deanId === 'adean' ? 'Associate Dean R&D' : 'Dean R&D';
    stages.push({ label: deanLabel, people: [{ name: dean.name || deanLabel }] });
    const seedLike = isSeedLike();
    const needsMou = !seedLike && getAgreementType() === 'separate' && mouHasActive === 'no';
    const needsEthics = Object.keys(ethicsBoards).length > 0; // a board option ticked; Chemicals or radiation needs no committee
    const you = { name: 'You' };
    el.innerHTML = UI.approvalChainHtml({ label: 'Who approves this project', chains: [
      { title: 'Project', stages },
      needsMou ? { title: 'Agreement, before the Dean', stages: [
        { label: 'PI', state: 'current', people: [you], note: 'Drafts and submits' },
        { label: 'Client', people: [{ name: (document.getElementById('fClientName').value || '').trim() }], note: 'Agrees the terms' },
        { label: 'MOU team', note: 'Reviews it' }] } : null,
      needsEthics ? { title: 'Ethics', stages: [{ label: 'PI', state: 'current', people: [you], note: 'Applies for clearance' }]
        .concat(ethicsOpts().filter((o) => ethicsBoards[o.key]).map((o) => ({ label: o.board, note: 'Clears it' }))) } : null
    ] });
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
    const earlier = missing.map((m) => stepOf(m.el) || 1).filter((n) => n < 5);
    if (earlier.length) {
      const n = Math.min(...earlier);
      showStep(n, { keepErrors: true });
      showFormErrors('stepErrors', missing.filter((m) => (stepOf(m.el) || 1) === n), 'Fill these before you submit:');
      return;
    }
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
      : (money(finalTotal()));

    const agreementMap = { standard: 'Standard Terms & Conditions', separate: 'Separate agreement' };
    const agreementKey = getAgreementType();
    const mouVisible = !isSeedLike() && agreementKey === 'separate';
    const mouRequired = mouVisible;
    const prefix = isSeedLike() ? 'DRS' : currentType === 'consultancy' ? 'DRC' : 'DRP';
    // A saved draft keeps its id when submitted, so a link to it opens the submitted project.
    const id = draftId || ('proj-' + Date.now());
    const code = prefix + '/NEW/' + String(Date.now()).slice(-4);

    const budgetLines = isSeedLike()
      ? [
          ...seedBase.map((r) => ({ label: 'Base — ' + r.label, amount: money(r.amount) })),
          ...seedExt.map((r) => ({ label: 'Extended — ' + r.label, amount: money(r.amount) })),
          { label: 'Total (no overheads / GST)', amount: document.getElementById('seedGrandTotal').textContent }
        ]
      : budgetRowData.reduce((acc, r) => {
          const filled = (r.subHeads || []).filter((sh) => sh.label);
          if (filled.length) {
            filled.forEach((sh) => {
              acc.push({ label: r.label + ' — ' + sh.label, amount: money(sh.amount) });
            });
            acc.push({ label: r.label + ' (subtotal)', amount: money(r.amount) });
          } else {
            acc.push({ label: r.label, amount: money(r.amount), note: r.meta || '' });
          }
          return acc;
        }, []);
    if (!isSeedLike()) {
      budgetLines.push({
        label: 'Overheads @ ' + ohPctValue() + '%',
        amount: money(frozenOh),
        note: [
          // The share rows are shown under Overheads in View now (sponsored and consultancy), so no share text here.
          gstRate() === 0 ? 'GST not applicable — Government client.' : ''
        ].filter(Boolean).join(' · ')
      });
      if (gstRate() > 0) {
        budgetLines.push({ label: gstLabelNow(), amount: money(frozenGst) });
      }
      budgetLines.push({ label: 'Final total', amount: money(finalTotal()) });
      if (installmentCount > 1) {
        installmentAmounts.forEach((amt, i) => {
          budgetLines.push({ label: 'Installment ' + (i + 1), amount: money(amt) });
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
      // One item per option ticked (PRJ-12, 2026-12-10): "People (IRB); Chemicals or radiation".
      ethicsLabel = ethicsOpts().filter((o) => ethicsBoards[o.key] || (o.key === 'chem' && ethicsSafety))
        .map((o) => o.name + (o.board ? ' (' + o.board + ')' : '')).join('; ');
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
    // Co-PIs first, then the Heads, then the Dean (PRJ-3, PRJ-23, 10 Dec, user).
    const firstStage = coPiPicks.length ? 'awaiting-copi' : 'pending';
    const stageLabels = (state.statuses && state.statuses.projects) || {};
    const consult = currentType === 'consultancy';

    State.upsert('projects', {
      id,
      code,
      title,
      typeLabel,
      status: firstStage,
      statusLabel: stageLabels[firstStage] || (coPiPicks.length ? 'Waiting for co-PIs' : "Waiting for Head's approval"),
      statusNote: coPiPicks.length ? 'With the co-PIs' : 'Submitted just now · with the Heads',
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
      clientEmail: isSeedLike() ? '' : (document.getElementById('fClientEmail').value.trim() || ''),
      contacts: isSeedLike() ? [] : readContacts('main'),
      legalContacts: isSeedLike() ? [] : readLegalContacts(),
      industryRequest: !isSeedLike() && document.getElementById('fIndustryReq').value !== 'none' ? document.getElementById('fIndustryReq').value : '',
      agreementType: isSeedLike() ? 'Standard Terms & Conditions' : (agreementMap[agreementKey] || '—'),
      stdTermsAgreed: !isSeedLike() && agreementKey === 'standard' ? true : undefined, // the Yes itself says it (PRJ-9)
      mouRequired,
      mouStatus,
      duration: durationLabel(),
      endDate: document.getElementById('fProjectEndDate').value || '—',
      facilities: facilitiesText() ? [facilitiesText()] : [],
      facilitiesText: facilitiesText(),
      supportingDocs: supportDocs.slice(),
      clients: readAdditionalClients(),
      ...partiesForSave(), // PRJ-49, PRJ-50
      hasCoPi: coPiPicks.length ? 'Yes' : 'No',
      // IRCC 'If no co-PI specified' declaration (2026-11-22): saved only when there is no co-PI.
      noCoPiDeclaration: coPiPicks.length || isSeedGrantSubType() ? null : noCoPiDeclared,
      ohPct: isSeedLike() ? null : ohPctValue(),
      ohReason: ohRateChanged() ? document.getElementById('fOhReason').value.trim() : '',
      ohShares: isSeedLike() || currentType === 'consultancy' ? null : ohShareList(frozenOh), // consultancy: View works it out (State.consultancyShares)
      ddfDepts: consult ? projectDeptsForDdf() : null,
      piDays: consult && piDays !== '' ? Number(piDays) : null, // PRJ-47
      instituteResources: readInstituteResources(),
      ethics: ethicsLabel,
      ethicsProposalType: ethicsNeededChoice === 'yes' ? ethicsProposalType : '',
      ethicsClearance: ethicsNeededChoice === 'yes' ? ethicsStatus : '',
      ethicsClearanceDoc: ethicsNeededChoice === 'yes' && ethicsStatus === 'received' ? ethicsDoc : '',
      ethicsClearances: ethicsOpts().filter((o) => ethicsBoards[o.key]).map((o) => ({ key: o.key, status: ethicsBoards[o.key].status || 'none',
        doc: ethicsBoards[o.key].status === 'received' ? (ethicsBoards[o.key].doc || '') : '', ref: ethicsBoards[o.key].ref || '' })), // PRJ-13
      ethicsSafety: ethicsNeededChoice === 'yes' && ethicsSafety,
      ethicsSafetyAck: ethicsNeededChoice === 'yes' && ethicsSafety ? ethicsSafetyAck : null,
      brief: document.getElementById('fBrief').value.trim() || '—',
      coPis: coPiPicks.map((f) => f.name + (f.dept ? ' — ' + f.dept : '')),
      coPiInvites: coPiPicks.map((f) => ({
        code: (MyIITB.State.loginCodeFor ? MyIITB.State.loginCodeFor(f.code, f.name) : f.code) || '',
        name: f.name,
        dept: f.dept || '',
        share: Number(f.share) || 0,
        days: consult && f.days !== '' && f.days != null ? Number(f.days) : null, // PRJ-47
        status: 'invited'
      })),
      // RDF shares (2026-11-19, user): who gets what share of the PIs' and departments' halves of the overheads.
      piDept: sessionCtx.dept || '', // parent department for the DDF split (PRJ-20)
      ddfParentPct: parentDdfShown() ? ddfParentPct : null, // its share of the DDF part, % (PRJ-20)
      rdfShares: (currentType === 'sponsored' || consult) && !isSeedLike() ? rdfPeople().map((p) => ({ name: p.name, code: p.code, role: p.role, dept: p.dept, share: p.share })) : null,
      coi: coiVal === 'yes' ? 'Yes' : 'No',
      coiReason: coiVal === 'yes' ? (document.getElementById('fCoiReason').value || '').trim() : '',
      currency: currencyCode(), // PRJ-17b; older projects have none = INR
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
    if (created) createMouFromStep(created); // the MOU as the PI's Draft, linked (PRJ-10)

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
    out.institutions = blockKeys('#additionalInstitutions .additional-institution').map(Number);
    out.partners = blockKeys('#researchPartners .research-partner').map(Number);
    out.clientPays = [...document.querySelectorAll('#clientPaysGroup input:checked')].map((t) => t.value);
    out.contactBoxes = Array.from(root.querySelectorAll('.contact-boxes .contact-box')).map((b) => ({ owner: b.closest('.contact-boxes').dataset.owner, k: Number(b.dataset.k) || 0 }))
      .filter((x) => x.k > 0);
    return out;
  }

  function draftSnapshot() {
    return {
      fields: formFieldsSnapshot(),
      vars: {
        currentType, budgetRowData, mouHasActive, ethicsNeededChoice, ethicsHasExisting, ethicsProposalType, ethicsStatus, ethicsDoc, ethicsBoards, ethicsSafety, ethicsSafetyAck,
        selectedCoPis, sharesByHand, piShareHand, msFileName, msDraftedBy, noCoPiDeclared, piDays, supportDocs, seedBase, seedExt, lastEditedKey, frozenOh, frozenGst,
        financeTrickled, installmentCount, installmentAmounts, installmentsCustom, institutionCount, clientShares, partnerShares, partnerCount, typedTotal, partyKey, currentStep, maxStepSeen, stepsV: STEPS_V, ddfParentPct,
        financialOpen: isFinancialOpen()
      }
    };
  }

  function savedTimeLabel() {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function saveDraft(quiet) {
    if (submitted || restoring) return;
    const State = MyIITB.State;
    const firstSave = !draftId; // the first save says where the draft lives; later ones just confirm (UI-37, user 18 Dec)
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
    if (!quiet && MyIITB.Toast) MyIITB.Toast.show(firstSave ? 'Draft saved. You’ll find it in Projects.' : 'Draft saved successfully.');
  }

  function scheduleAutosave() {
    if (submitted || restoring) return;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => { autosaveTimer = null; saveDraft(); }, 800);
  }

  function deleteDraft() {
    clearTimeout(autosaveTimer);
    if (draftId) MyIITB.State.remove('projectDrafts', draftId);
    draftId = null;
    submitted = true; // stop autosave from recreating it on the way out
    if (MyIITB.Toast) MyIITB.Toast.hide();
    location.href = MyIITB.ROOT + 'drona/?view=projects';
  }

  function wireDraftBar() {
    const root = document.getElementById('newProjectRoot');
    // Autosave on any edit — `change` covers selects / radios / leaving a text field, `input`
    // covers typing (debounced). Clicks on chip / add-row buttons change JS state too.
    root.addEventListener('change', scheduleAutosave);
    root.addEventListener('input', scheduleAutosave);
    root.addEventListener('click', (e) => {
      if (e.target.closest('#projectSaveBar')) return; // Delete is not an edit
      if (e.target.closest('button, .typeahead-results, .chip')) scheduleAutosave();
    });
    // Delete: a 3 s hold deletes, no confirm step (UI-36, user 18 Dec).
    document.querySelectorAll('.js-delete-draft').forEach((b) => MyIITB.holdToDelete(b, deleteDraft));
    window.addEventListener('pagehide', () => {
      if (autosaveTimer && !submitted) { clearTimeout(autosaveTimer); saveDraft(true); }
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
    (f.contactBoxes || []).forEach((x) => addContactBox(x.owner, x.k));
    institutionCount = v.institutionCount || institutionCount;
    (f.partners || []).forEach((n) => addPartnerBlock(n));
    partnerCount = v.partnerCount || partnerCount;
    // 3. Plain fields and radio groups (financial inputs are re-derived below).
    ['fAgreementType', 'fClientKind', 'fCoi', 'fClientsAll', 'fSolePartner', 'fPartnerFunds'].forEach(setRadio);
    // Master / Specific drafts (before 11 Dec) reopen as No — a separate agreement.
    if (/^(master|specific)$/.test(f.radios.fAgreementType || '')) document.querySelector('input[name="fAgreementType"][value="separate"]').checked = true;
    (f.institutions || []).forEach((n) => setRadio('fInstKind' + n));
    Object.keys(f.values).forEach(setVal);
    clientShares = Object.assign({}, v.clientShares || { main: 100 });
    partnerShares = Object.assign({}, v.partnerShares || { iitb: 100 });
    renderParties();
    document.querySelectorAll('#clientPaysGroup input').forEach((t) => { t.checked = (f.clientPays || []).includes(t.value); });
    renderParties();
    syncLegalSame();
    // Drafts from before 15 Dec answered Yes / No first: No reopens as "Not linked".
    if (!document.getElementById('fIndustryReq').value && (f.radios || {}).fIndustry === 'no') document.getElementById('fIndustryReq').value = 'none';
    updateClientTaxFields();
    syncInstTaxRows();
    applyDepartmentDefault();
    setVal('fDepartment');
    // 4. JS-held answers and chips.
    selectedCoPis = v.selectedCoPis || [];
    sharesByHand = !!v.sharesByHand;
    piShareHand = v.piShareHand == null ? null : Number(v.piShareHand);
    msFileName = v.msFileName || '';
    msDraftedBy = v.msDraftedBy || '';
    if (msFileName) document.getElementById('msFileName').textContent = msFileName;
    piDays = v.piDays == null ? '' : v.piDays;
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
    // Drafts from before 15 Dec answered Yes / No: the link (if any) comes back; anything else reopens as a new agreement.
    if (getAgreementType() === 'separate') { renderMouContext(); setVal('fMouLink'); syncMouLink(); }
    syncAmat();
    const coiYes = toggleActiveVal('coiToggle') === 'yes';
    document.getElementById('coiReasonField').hidden = !coiYes;
    // Ethics by committee (PRJ-13, 2026-12-10): tick what the draft had (older A / B drafts reopen unanswered).
    renderEthicsRows();
    ethicsBoards = (v.ethicsBoards && typeof v.ethicsBoards === 'object') ? JSON.parse(JSON.stringify(v.ethicsBoards)) : {};
    ethicsSafety = !!v.ethicsSafety;
    document.querySelectorAll('input[name="fEthics"]').forEach((b) => {
      b.checked = b.value === 'none' ? v.ethicsNeededChoice === 'no' : b.value === 'chem' ? ethicsSafety : !!ethicsBoards[b.value];
    });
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
    typedTotal = v.typedTotal || null;
    partyKey = v.partyKey || null;
    installmentCount = Number(v.installmentCount) || 1;
    installmentAmounts = Array.isArray(v.installmentAmounts) ? v.installmentAmounts : [];
    installmentsCustom = !!v.installmentsCustom;
    ddfParentPct = v.ddfParentPct == null || v.ddfParentPct === '' ? null : Number(v.ddfParentPct) || 0;
    { const t = document.getElementById('ddfTable'); if (t) t.dataset.key = ''; renderDdfTable(); } // redraw with the restored %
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
        syncInternalTypeHint();
      });
      // Applied Materials check (BRD note, user 17 Dec): re-run as client names are typed or picked.
      ['input', 'change'].forEach((ev) => document.getElementById('newProjectRoot').addEventListener(ev, (e) => {
        if (/^(fClientName|fInstName\d+)$/.test(e.target.id || '')) syncAmat();
      }));
      document.getElementById('fDepartment').addEventListener('change', renderCoPiChips);
      document.getElementById('fDepartment').addEventListener('change', renderApprovalChain);
      // Threads follow the agreement, MOU and ethics answers too (PRJ-3, 2026-12-07).
      document.getElementById('newProjectRoot').addEventListener('change', renderApprovalChain);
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


      ['fDurationYears', 'fDurationMonths', 'fDurationDays'].forEach((id) => {
        document.getElementById(id).addEventListener('change', endDateFromDuration);
      });

      endDateFromDuration();

      // Remark appears (and is required) only on Yes (UI rule 1).
      wireYesNo('coiToggle', (v) => { document.getElementById('coiReasonField').hidden = v !== 'yes'; });
      ethicsNeededChoice = 'no';
      renderEthicsRows(); // draws the options and wires their changes
      renderEthicsContext();
      syncMetadataSidebar();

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
          // The PI can't be their own co-PI (Drona; user 18 Dec).
          // The directory entry maps to the login by first + last name (PRJ-35), so match it the same way.
          .filter((f) => f.code !== sessionCtx.code && MyIITB.State.loginCodeFor(f.code, f.name) !== sessionCtx.code)
          .filter((f) => {
            const haystack = [f.name, f.code, f.dept, f.designation, ...(f.topics || [])].join(' ').toLowerCase();
            return haystack.indexOf(q) !== -1;
          })
          .sort((a, b) => (a.dept === dept ? 0 : 1) - (b.dept === dept ? 0 : 1))
          .slice(0, 25)
          .map((f) => {
            const matchedTopic = q && (f.topics || []).find((t) => t.toLowerCase().indexOf(q) !== -1);
            const metaParts = [f.dept]; // name and department only, no designation (PRJ-4, user 15 Dec)
            if (matchedTopic) metaParts.push(matchedTopic);
            return {
              label: f.name, // D4 (user R2-1, PRJ-4): name and department; a code still finds them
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

      wireContactBoxes();
      wireParties();
      wireIndustry();
      wireSteps();
      // The error box and the red marks follow what is filled; after the field's own handlers have run.
      ['input', 'change', 'click'].forEach((ev) => document.getElementById('newProjectRoot').addEventListener(ev, (e) => {
        if (openErrors && !e.target.closest('.form-errors, .wizard-footer, .button-row')) setTimeout(refreshFormErrors, 0);
      }));
      wireMouStart();
      document.getElementById('addInstitutionBtn').addEventListener('click', () => {
        institutionCount += 1;
        addClientBlock(institutionCount);
        renderParties();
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
      const sv = draft && draft.form && draft.form.vars;
      const oldSteps = (n) => (sv && !sv.stepsV && n >= 3 ? 5 : n); // Budget was step 4 before 12 Dec
      maxStepSeen = oldSteps((sv && sv.maxStepSeen) || 1);
      restoring = true; // opening a step is not an edit
      showStep(oldSteps((sv && sv.currentStep) || 1), { noScroll: true });
      restoring = false;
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
