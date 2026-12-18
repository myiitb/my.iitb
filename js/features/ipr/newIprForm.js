/**
 * Prototype V3 — newIprForm.js
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function boot() {
    return MyIITB.MockData.boot().then(() => {
  MyIITB.Chrome.applyHeader();
  MyIITB.Chrome.bindHubNav('ipr-only');
  const State = MyIITB.State;
  const session = State.getSession() || {};
  const cast = (State.getState().cast && State.getState().cast.pi) || {};
  const piName = session.name || cast.name || 'Anirudha Joshi';
  const piCode = session.code || cast.code || 'A4J7O2';
  const piDept = session.dept || cast.dept || 'Industrial Design Centre';
  const guide = '(' + piCode + ') ' + piName + ' — ' + piDept;

  const PREFIX = { Patent: 'PAT', Trademark: 'TM', Copyright: 'CR', Design: 'DSN', 'Know-how': 'KH' };

  function getIprType() {
    const checked = document.querySelector('input[name="iprType"]:checked');
    return checked ? checked.value : 'Patent';
  }

  // Type-conditional sections — only Patent/Trademark/Design/Copyright add anything
  // beyond the common fields; Know-how stays on the common set alone (see KT doc).
  function applyTypeSections(type) {
    const showPatent = type === 'Patent';
    const showMark = type === 'Trademark' || type === 'Design';
    const showTrademark = type === 'Trademark';
    const showCopyright = type === 'Copyright';
    document.getElementById('iprPatentSection').style.display = showPatent ? '' : 'none';
    document.getElementById('iprMarkSection').style.display = showMark ? '' : 'none';
    document.getElementById('iprTrademarkSection').style.display = showTrademark ? '' : 'none';
    document.getElementById('iprCopyrightSection').style.display = showCopyright ? '' : 'none';
  }
  document.querySelectorAll('input[name="iprType"]').forEach((r) => {
    r.addEventListener('change', () => applyTypeSections(getIprType()));
  });
  applyTypeSections(getIprType());

  function wireToggle(id, onChange) {
    const el = document.getElementById(id);
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      el.querySelectorAll('.toggle-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (onChange) onChange(btn.dataset.val);
    });
  }

  let workRegisteredElsewhere = 'no';
  wireToggle('iprRegisteredToggle', (val) => { workRegisteredElsewhere = val; });

  function inventorRowHtml(name, code, desig, dept) {
    return `<div class="inventor-row">
      <div class="form-field"><label>Name</label><input class="field-input inv-name" type="text" placeholder="Inventor name" value="${MyIITB.UI.escapeHtml(name || '')}"></div>
      <div class="form-field"><label>Emp / Roll No.</label><input class="field-input inv-code" type="text" placeholder="Code" value="${MyIITB.UI.escapeHtml(code || '')}"></div>
      <div class="form-field"><label>Designation</label><input class="field-input inv-desig" type="text" placeholder="Designation" value="${MyIITB.UI.escapeHtml(desig || '')}"></div>
      <div class="form-field"><label>Department</label><input class="field-input inv-dept" type="text" placeholder="Department" value="${MyIITB.UI.escapeHtml(dept || '')}"></div>
      <button class="inventor-remove" type="button" aria-label="Remove inventor" onclick="this.closest('.inventor-row').remove()">×</button>
    </div>`;
  }
  function addInventorRow(name, code, desig, dept) {
    document.getElementById('inventorRows').insertAdjacentHTML('beforeend', inventorRowHtml(name, code, desig, dept));
  }
  document.getElementById('addInventorBtn').addEventListener('click', () => addInventorRow());
  addInventorRow(piName, piCode, 'Professor', piDept);

  function wireStubUpload(btnId, fileNameId, nameBuilder) {
    document.getElementById(btnId).addEventListener('click', () => {
      const el = document.getElementById(fileNameId);
      el.textContent = nameBuilder();
      el.classList.add('has-file');
    });
  }
  wireStubUpload('uploadIprBtn', 'iprFileName', () => {
    const title = document.getElementById('iprTitle').value.trim() || 'Disclosure';
    const type = getIprType();
    return 'Disclosure_' + type.replace(/\s+/g, '_') + '_' + title.replace(/\s+/g, '_').slice(0, 28) + '.docx';
  });
  wireStubUpload('uploadIprMarkBtn', 'iprMarkFileName', () => {
    const title = document.getElementById('iprTitle').value.trim() || 'Mark';
    return 'Mark_' + title.replace(/\s+/g, '_').slice(0, 28) + '.jpg';
  });
  wireStubUpload('uploadIprEvidenceBtn', 'iprEvidenceFileName', () => {
    const title = document.getElementById('iprTitle').value.trim() || 'Trademark';
    return 'EvidenceOfUse_' + title.replace(/\s+/g, '_').slice(0, 28) + '.pdf';
  });

  function collectInventors() {
    return [...document.querySelectorAll('.inventor-row')].map((row) => ({
      name: row.querySelector('.inv-name').value.trim(),
      code: row.querySelector('.inv-code').value.trim(),
      desig: row.querySelector('.inv-desig').value.trim(),
      dept: row.querySelector('.inv-dept').value.trim()
    })).filter((inv) => inv.name);
  }

  function getCategory() {
    const checked = document.querySelector('input[name="iprCategory"]:checked');
    return checked ? checked.value : '';
  }

  // Three TRL scales per the institute's IPR intake form — terminology differs by field,
  // not just a generic 1-9 ladder. Energy/environment, manufacturing/chemicals and Others
  // share the Science & Engineering scale; Electronics/ICT uses the Software scale;
  // Healthcare uses the Medical scale.
  const TRL_SCALES = {
    'Healthcare': [
      'TRL 1 — Basic research/Concept/Protocols development',
      'TRL 2 — Basic research/Concept/Protocols development',
      'TRL 3 — Pre-clinical research; Proof of Concept',
      'TRL 4 — Hypothesis testing; Demonstration in lab/animal model',
      'TRL 5 — Late Preclinical research; GLP; Animal studies',
      'TRL 6 — Phase-I clinical trials/Safety aspects demonstration',
      'TRL 7 — Phase-II clinical trials; Final product design validation; Final Prototype testing',
      'TRL 8 — Phase-III clinical trials; Regulatory approvals',
      'TRL 9 — Post marketing studies/surveys'
    ],
    'Electronics and ICT': [
      'TRL 1 — Basic idea generation',
      'TRL 2 — Concept development',
      'TRL 3 — Testing and evaluation of basic concept for the final objective',
      'TRL 4 — Basic formulation confirmation; stage of realistic representation of end use',
      'TRL 5 — Achievement of functionality and all major elements of end use; GUI development',
      'TRL 6 — Programming validation as per relevant standards (ISO…)',
      'TRL 7 — Installation in end user’s environment and evaluation',
      'TRL 8 — Integration with operational hardware and software systems; all functionality testing and finalisation for end use; user manual, training, bug fixing',
      'TRL 9 — Actual system ready for commercial deployment'
    ],
    '__default': [
      'TRL 1 — Basic idea generation',
      'TRL 2 — Concept development',
      'TRL 3 — Proof of Concept (Experimental/Simulation or otherwise)',
      'TRL 4 — Demonstration and/or validation in lab environment',
      'TRL 5 — Early Prototype development and/or validation in relevant environment',
      'TRL 6 — Prototype demonstration and/or pilot scale system validation in relevant environment',
      'TRL 7 — Pilot or full scale system demonstration in operational environment',
      'TRL 8 — Actual system/process qualification through test and demonstration',
      'TRL 9 — Proof of System/Process ready for deployment'
    ]
  };

  function populateTrlOptions(category) {
    const trlField = document.getElementById('iprTrlField');
    if (!category) {
      trlField.style.display = 'none';
      return;
    }
    const scale = TRL_SCALES[category] || TRL_SCALES.__default;
    const trlSelect = document.getElementById('iprTrl');
    const placeholder = '<option value="">Select TRL Level</option>';
    trlSelect.innerHTML = placeholder + scale.map((label) => `<option>${MyIITB.UI.escapeHtml(label)}</option>`).join('');
    trlField.style.display = '';
  }
  document.querySelectorAll('input[name="iprCategory"]').forEach((r) => {
    r.addEventListener('change', () => populateTrlOptions(getCategory()));
  });
  populateTrlOptions(getCategory());

  function defaultDraftBody(type, title, description) {
    return [
      { text: String(type || 'IP').toUpperCase() + ' DISCLOSURE — DRAFT', mark: null },
      { text: 'Title: ' + (title || '[Title]'), mark: null },
      { text: description || '[Description]', mark: null },
      { text: 'Inventorship and ownership vest with IIT Bombay per institute IP policy.', mark: 'ins', by: 'IPR Team', note: 'Suggested clause' }
    ];
  }

  function buildRecord(asDraft) {
    const title = document.getElementById('iprTitle').value.trim() || 'Disclosure';
    const type = getIprType();
    const description = document.getElementById('iprDescription').value.trim();
    const inventors = collectInventors();
    const applicant = (inventors[0] && inventors[0].name) || piName;
    const fileName = document.getElementById('iprFileName').textContent.trim();
    const doc = (fileName && fileName !== 'No file chosen') ? fileName : ('Disclosure_' + (PREFIX[type] || 'PAT') + '.docx');
    const id = 'ipr-' + Date.now();
    // IDF code is the internal Drona-era identifier, assigned at disclosure/submission.
    // filingCode is separate and stays blank until the IPR Team marks it filed with the
    // patent/trademark/etc. office (State.decideIpr's 'markFiled' action sets it then).
    const idfCode = 'IDF/' + (PREFIX[type] || 'PAT') + '/2026/' + String(Math.floor(Math.random() * 900) + 100);

    const markFile = document.getElementById('iprMarkFileName').textContent.trim();
    const evidenceFile = document.getElementById('iprEvidenceFileName').textContent.trim();

    return {
      id,
      idfCode,
      filingCode: '',
      title: title || 'Untitled Filing',
      type,
      category: type === 'Patent' ? (getCategory() || '—') : '—',
      trl: type === 'Patent' ? document.getElementById('iprTrl').value : '—',
      markImage: (type === 'Trademark' || type === 'Design') && markFile !== 'No file chosen' ? markFile : '',
      firstUseDate: type === 'Trademark' ? document.getElementById('iprFirstUseDate').value : '',
      evidenceOfUse: type === 'Trademark' && evidenceFile !== 'No file chosen' ? evidenceFile : '',
      copyrightWork: type === 'Copyright' ? {
        origTitle: document.getElementById('iprOrigTitle').value.trim(),
        origLanguage: document.getElementById('iprOrigLanguage').value.trim(),
        origParticulars: document.getElementById('iprOrigParticulars').value.trim(),
        firstPubName: document.getElementById('iprFirstPubName').value.trim(),
        firstPubCountry: document.getElementById('iprFirstPubCountry').value.trim(),
        firstPubAddress: document.getElementById('iprFirstPubAddress').value.trim(),
        firstPubDate: document.getElementById('iprFirstPubDate').value,
        registeredElsewhere: workRegisteredElsewhere
      } : null,
      applicant,
      pi: piName,
      piCode,
      guide,
      funding: document.getElementById('iprFunding').value.trim() || '—',
      inventors: inventors.length ? inventors : [{ name: piName, code: piCode, desig: 'Professor', dept: piDept }],
      description: description || '',
      attachments: [doc],
      draftBody: defaultDraftBody(type, title, description),
      prior: document.getElementById('iprPrior').value.trim() || 'None known to the inventors.',
      licensing: document.getElementById('iprLicensing').value.trim() || '—',
      licensee: document.getElementById('iprLicensee').value.trim() || '—',
      publication: document.getElementById('iprPublication').value,
      certified: asDraft ? false : !!document.getElementById('chkCertifyIpr').checked,
      remarks: '', // no automatic remark (stale once the record moves on; 2026-11-27, user)
      status: asDraft ? 'Draft' : 'Under IPR Review',
      statusLabel: asDraft ? 'Draft' : 'Under IPR Review',
      pendingWith: asDraft ? null : 'iprt',
      submittedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      history: asDraft ? ['Saved as draft'] : ['Submitted to the IPR Team']
    };
  }

  // Rule 5 (Phase 5): sticky Save + autosave + owner Delete draft; drafts stay out of ipr[] until submitted.
  const iprFormEl = document.getElementById('iprForm');
  const draft = MyIITB.FormDraft.attach({
    form: iprFormEl, mount: iprFormEl.closest('main') || iprFormEl.parentNode, collection: 'iprDrafts', kind: 'ipr', heading: 'New IPR',
    title: () => document.getElementById('iprTitle').value.trim(), afterDelete: MyIITB.ROOT + 'drona/ipr/', deleteBefore: document.getElementById('iprSubmitBtn'), savedIn: 'You’ll find it in IPR.'
  });

  document.getElementById('iprForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const missing = [];
    if (!MyIITB.skipFormMandates()) {
      if (!document.getElementById('iprTitle').value.trim()) missing.push('Title of Invention');
      if (!document.getElementById('iprDescription').value.trim()) missing.push('Description');
      if (!document.getElementById('chkCertifyIpr').checked) missing.push('Certification checkbox');
    }
    if (missing.length) {
      alert('Required:\n• ' + missing.join('\n• '));
      return;
    }
    const record = buildRecord(false);
    draft.clear();
    State.upsert('ipr', record);
    if (State.notifyIprSubmitted) State.notifyIprSubmitted(record);
    location.href = MyIITB.ROOT + 'drona/ipr/';
  });
});
  }

  MyIITB.NewIpr = { boot: boot };
  if (document.querySelector('#iprForm')) {
    boot().catch(function (err) {
      console.error(err);
      alert('NewIpr failed: ' + (err && err.message ? err.message : err));
    });
  }
})(window);
