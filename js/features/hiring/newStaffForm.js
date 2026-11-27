/**
 * Hire New Staff — V2 wizard parity (Regular ad publish / Adhoc schedule→report→join).
 * Persists into shared staff[] via State.
 */
(function (window) {
  'use strict';

  const DESIGNATIONS = [
    { grade: 'A3', title: 'Project Research Assistant' },
    { grade: 'A2', title: 'Project Associate' },
    { grade: 'A1', title: 'Senior Project Associate' },
    { grade: 'O3', title: 'Junior Research Fellow' },
    { grade: 'O2', title: 'Senior Research Fellow' },
    { grade: 'O1', title: 'Research Associate' }
  ];
  // Real IITB faculty directory (916 people, all departments) — see js/facultyDirectorySeed.js.
  const FACULTY_LIST = (window.MyIITB && window.MyIITB.FACULTY_DIRECTORY) || [];
  const GRADE_PAY = { A3: 35400, A2: 41300, A1: 47500, O3: 54200, O2: 61000, O1: 68500 };

  let hiringType = 'regular';
  let earlyCommitteeSet = false;
  let scheduleCandidates = [];
  let scheduledCandidates = [];
  let selectedCandidateName = null;
  let selectedCandidateCv = null;
  let approvalState = [];
  let adPreviewSeen = false;
  let piName = 'Anirudha Joshi';
  let piCode = 'A4J7O2';
  let piDept = 'Industrial Design Centre';
  let projects = [];

  function $(id) { return document.getElementById(id); }
  function fmtCurrency(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

  function revealStage(id) {
    const sec = $(id + 'Section');
    if (!sec) return;
    sec.hidden = false;
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function populateFacultySelect(select, deptOnly) {
    if (!select) return;
    select.innerHTML = '<option value="">-- Select faculty --</option>';
    FACULTY_LIST.filter((f) => deptOnly ? f.dept === piDept : f.dept !== piDept)
      .forEach((f) => {
        const opt = document.createElement('option');
        opt.value = f.name;
        opt.textContent = f.name + ' — ' + f.dept;
        select.appendChild(opt);
      });
  }

  function getDurationInfo() {
    if (hiringType === 'adhoc') {
      return { mode: 'days', value: 89, label: '89 Days', monthsEquivalent: 89 / 30 };
    }
    const sel = $('posDuration');
    return {
      mode: 'months',
      value: +sel.value,
      label: sel.selectedOptions[0] ? sel.selectedOptions[0].text : sel.value + ' months',
      monthsEquivalent: +sel.value
    };
  }

  function computeCompensation(grade) {
    const base = GRADE_PAY[grade] || 0;
    const da = Math.round(base * 0.10);
    const hra = Math.round(base * 0.16);
    return { base, da, hra, total: base + da + hra };
  }

  function currentProject() {
    const State = MyIITB.State;
    return State.findById('projects', $('posProject').value) || null;
  }

  function parseBalance(project) {
    if (!project) return 0;
    const raw = project.balance || project.allotted || '0';
    if (typeof raw === 'number') return raw;
    const n = Number(String(raw).replace(/[^\d.]/g, ''));
    return isNaN(n) ? 500000 : n;
  }

  function getPositionSnapshot() {
    const grade = $('posDesignation').value || 'A3';
    const designationTitle = (DESIGNATIONS.find((d) => d.grade === grade) || {}).title || 'Project Staff';
    const duration = getDurationInfo();
    const project = currentProject() || { code: '—', title: '—', balance: 0 };
    return {
      project,
      durationMode: duration.mode,
      durationValue: duration.value,
      durationLabel: duration.label,
      guidelines: $('posGuidelines').value,
      noOfPosts: $('posNoOfPosts').value,
      designation: designationTitle,
      grade,
      comp: computeCompensation(grade),
      qual: $('posQual').value.trim(),
      jobDescription: $('posJobDescription').value.trim(),
      remarks: $('posRemarks').value.trim()
    };
  }

  function renderProjectInfo() {
    const wrap = $('projectInfoPanel');
    const project = currentProject();
    if (!project) {
      wrap.innerHTML = '<div class="budget-line empty">Select a project to see hiring context.</div>';
      return;
    }
    const agency = project.agency || project.clientType || '—';
    const guide = ($('posGuidelines') && $('posGuidelines').value) || 'IRCC Guidelines';
    wrap.innerHTML =
      '<p class="info-panel-heading">Guideline details — ' + MyIITB.UI.escapeHtml(guide) + '</p>' +
      '<p class="info-panel-line"><strong>Funding / agency:</strong> ' + MyIITB.UI.escapeHtml(agency) + '</p>' +
      '<p class="info-panel-line"><strong>Available balance:</strong> ' + MyIITB.UI.escapeHtml(String(project.balance || '—')) + '</p>' +
      '<ul class="rules-list">' +
      '<li>Hiring under ' + MyIITB.UI.escapeHtml(guide) + ' for this project</li>' +
      '<li>Adhoc tenure capped at 89 days per IRCC norms</li>' +
      '<li>Regular ads go live on Publish — Admin does not approve the ad</li>' +
      '</ul>';
  }

  function renderBudget() {
    const wrap = $('budgetEstimate');
    const grade = $('posDesignation').value;
    const project = currentProject();
    if (!grade || !project) {
      wrap.innerHTML = '<div class="budget-line empty">Select a project and designation to see a budget estimate.</div>';
      return;
    }
    const posts = Math.max(1, +$('posNoOfPosts').value || 1);
    const duration = getDurationInfo();
    const comp = computeCompensation(grade);
    const totalCost = Math.round(comp.total * posts * duration.monthsEquivalent);
    const balance = parseBalance(project);
    const projected = balance - totalCost;
    const durationSpan = duration.mode === 'days'
      ? duration.value + ' day(s)'
      : duration.value + ' month(s)';
    wrap.innerHTML =
      '<div class="budget-line"><span class="lbl">Unallotted Budget</span><span class="amt">' + fmtCurrency(balance) + '</span></div>' +
      '<div class="budget-line muted"><span class="lbl">Base Pay (Grade ' + grade + ')</span><span class="amt">' + fmtCurrency(comp.base) + ' /month</span></div>' +
      '<div class="budget-line muted"><span class="lbl">DA (10%, placeholder)</span><span class="amt">' + fmtCurrency(comp.da) + ' /month</span></div>' +
      '<div class="budget-line muted"><span class="lbl">HRA / OCA (16%, placeholder)</span><span class="amt">' + fmtCurrency(comp.hra) + ' /month</span></div>' +
      '<div class="budget-line total"><span class="lbl">Total / month / post</span><span class="amt">' + fmtCurrency(comp.total) + '</span></div>' +
      '<div class="budget-line muted"><span class="lbl">× ' + posts + ' × ' + durationSpan + '</span><span class="amt">' + fmtCurrency(totalCost) + '</span></div>' +
      '<div class="budget-line total"><span class="lbl">Projected balance</span><span class="amt"' +
      (projected < 0 ? ' style="color:var(--error,#d65a4a);"' : '') + '>' + fmtCurrency(projected) + '</span></div>' +
      '<p class="hint" style="margin-top:var(--space-2);">Placeholder compensation formula — same as V2.</p>';
  }

  function candidateBlockHTML(index) {
    return '<div class="reveal-panel candidate-block" data-candidate-idx="' + index + '">' +
      '<div class="form-row" style="margin-bottom:0;">' +
      '<div class="form-field" style="margin-bottom:0;"><label>Candidate ' + (index + 1) + ' Name*</label>' +
      '<input class="field-input adhoc-cand-name" type="text" placeholder="Candidate name"></div>' +
      '<div class="form-field" style="margin-bottom:0;"><label>CV / Resume*</label>' +
      '<div class="file-upload-control"><span class="file-name cand-file-name">No file chosen</span>' +
      '<button class="file-upload-btn" type="button" data-upload-trigger>Upload</button></div></div></div></div>';
  }

  function updateAddCandidateVisibility() {
    const posts = Math.max(1, +$('posNoOfPosts').value || 1);
    const count = document.querySelectorAll('.candidate-block').length;
    $('addCandidateBtn').hidden = !(hiringType === 'adhoc' && posts > 1 && count < posts);
  }

  function ensureAdhocCandidates() {
    const list = $('adhocCandidatesList');
    if (!list.querySelector('.candidate-block')) {
      list.insertAdjacentHTML('beforeend', candidateBlockHTML(0));
    }
    updateAddCandidateVisibility();
  }

  function resetAdPreview() {
    adPreviewSeen = false;
    if ($('adPreviewPanel')) $('adPreviewPanel').hidden = true;
    if ($('viewAdFooter')) $('viewAdFooter').hidden = false;
    if ($('topActionBtn')) $('topActionBtn').style.display = '';
  }

  function showAdPreview() {
    generateAdText();
    adPreviewSeen = true;
    $('adPreviewPanel').hidden = false;
    $('viewAdFooter').hidden = true;
    $('adPreviewPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncHiringTypeUI() {
    const isAdhoc = hiringType === 'adhoc';
    $('regularOnlyFields').hidden = isAdhoc;
    $('adhocOnlyFields').hidden = !isAdhoc;
    $('posDuration').hidden = isAdhoc;
    $('posDurationAdhoc').hidden = !isAdhoc;
    $('posDurationAdhocHint').hidden = !isAdhoc;
    resetAdPreview();
    if (isAdhoc) $('adPreviewPanel').hidden = true;
    $('topActionBtn').textContent = isAdhoc ? 'Save and Next' : 'Save and View Ad';
    if (isAdhoc) ensureAdhocCandidates();
    renderBudget();
    updateAddCandidateVisibility();
  }

  function generateAdText() {
    const p = getPositionSnapshot();
    const lastDate = new Date();
    lastDate.setDate(lastDate.getDate() + 14);
    const lastDateStr = lastDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    $('adText').textContent =
      'Applications are invited for the position of ' + p.designation + ' (' + p.grade + ') under the project "' +
      (p.project.title || '') + '" (' + (p.project.code || '') + '), Indian Institute of Technology Bombay.\n\n' +
      'Guidelines: ' + p.guidelines + '\n' +
      'No. of Posts: ' + p.noOfPosts + '\n' +
      'Duration of Appointment: ' + p.durationLabel + '\n' +
      'Consolidated Salary: ' + fmtCurrency(p.comp.total) + ' / month (as per IRCC norms)\n\n' +
      'Job Description:\n' + (p.jobDescription || '(to be filled in)') + '\n\n' +
      'Qualification & Experience:\n' + (p.qual || '(to be filled in)') + '\n\n' +
      'Interested candidates may apply on or before ' + lastDateStr + '.';
  }

  function clearFieldInvalid() {
    document.querySelectorAll('.field-invalid').forEach((el) => el.classList.remove('field-invalid'));
  }

  function showFormErrors(missing) {
    const banner = $('hireFormErrors');
    if (!banner) return;
    if (!missing.length) {
      banner.hidden = true;
      banner.innerHTML = '';
      clearFieldInvalid();
      return;
    }
    banner.hidden = false;
    banner.innerHTML = '<strong>Please fill the mandatory fields below</strong><ul>' +
      missing.map((m) => '<li>' + (m.label || m) + '</li>').join('') + '</ul>';
    clearFieldInvalid();
    missing.forEach((m) => {
      if (m.el) m.el.classList.add('field-invalid');
    });
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const first = missing.find((m) => m.el);
    if (first && first.el) {
      if (first.el.focus) {
        try { first.el.focus(); } catch (e) { /* ignore */ }
      } else if (first.el.querySelector) {
        const focusable = first.el.querySelector('button, input, select, textarea');
        if (focusable) focusable.focus();
      }
    }
  }

  function validatePosition() {
    if (MyIITB.skipFormMandates()) {
      showFormErrors([]);
      return true;
    }
    const missing = [];
    if (!$('posProject').value) missing.push({ label: 'Project', el: $('posProject') });
    if (!$('posJobDescription').value.trim()) {
      missing.push({ label: 'Job Description', el: $('posJobDescription') });
    }
    if (!$('posQual').value.trim()) {
      missing.push({ label: 'Qualification & Experience', el: $('posQual') });
    }
    if (!$('posDesignation').value) missing.push({ label: 'Designation', el: $('posDesignation') });
    if (hiringType === 'adhoc') {
      const nameEls = [...document.querySelectorAll('.adhoc-cand-name')];
      const filled = nameEls.filter((el) => el.value.trim());
      if (!filled.length) {
        missing.push({ label: 'At least one candidate name', el: nameEls[0] || $('adhocOnlyFields') });
      }
      const cvBlocks = [...document.querySelectorAll('.candidate-block')];
      const cvOk = cvBlocks.some((block) => {
        const fileEl = block.querySelector('.cand-file-name');
        return fileEl && fileEl.classList.contains('has-file');
      });
      if (!cvOk) {
        const upload = document.querySelector('[data-upload-trigger]');
        missing.push({ label: 'Candidate CV', el: upload || $('adhocOnlyFields') });
      }
    }
    showFormErrors(missing);
    return !missing.length;
  }

  function buildScheduleCandidates() {
    if (hiringType === 'adhoc') {
      const blocks = [...document.querySelectorAll('.candidate-block')];
      scheduleCandidates = blocks.map((block) => {
        const name = (block.querySelector('.adhoc-cand-name') || {}).value;
        const fileEl = block.querySelector('.cand-file-name');
        const cv = fileEl && fileEl.classList.contains('has-file') ? fileEl.textContent.trim() : null;
        return {
          name: (name || '').trim() || 'Candidate (name pending)',
          meta: 'Adhoc appointment candidate',
          cv
        };
      }).filter((c) => c.name);
      if (!scheduleCandidates.length) {
        scheduleCandidates = [{ name: 'Candidate (name pending)', meta: 'Adhoc appointment candidate', cv: null }];
      }
    } else {
      scheduleCandidates = [{ name: '(Regular path — use Publish Ad)', meta: '' }];
    }
    scheduledCandidates = scheduleCandidates.map((c) => Object.assign({}, c, { time: null }));
    const dateInput = $('schedDate');
    if (!dateInput.value) {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      dateInput.value = d.toISOString().slice(0, 10);
    }
    renderScheduleList();
  }

  function renderScheduleList() {
    const wrap = $('scheduleList');
    wrap.innerHTML = '';
    scheduledCandidates.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'candidate-row';
      row.innerHTML =
        '<div><p class="c-name">' + MyIITB.UI.escapeHtml(c.name) + '</p>' +
        '<p class="c-meta">' + MyIITB.UI.escapeHtml(c.meta || '') + '</p></div>' +
        (c.time ? '<span class="time-badge">' + MyIITB.UI.escapeHtml(c.time) + '</span>' : '');
      wrap.appendChild(row);
    });
  }

  function getCommitteeNames() {
    let deptSelect;
    let instSelect;
    if (hiringType === 'adhoc') {
      deptSelect = $('adhocDeptFaculty');
      instSelect = $('adhocInstFaculty');
    } else if (earlyCommitteeSet) {
      deptSelect = $('earlyDeptFaculty');
      instSelect = $('earlyInstFaculty');
    } else {
      deptSelect = $('regDeptFaculty');
      instSelect = $('regInstFaculty');
    }
    return {
      dept: (deptSelect && deptSelect.value) || 'Departmental Faculty',
      inst: (instSelect && instSelect.value) || 'Institute-level Faculty'
    };
  }

  function renderReportCandidates() {
    const isAdhoc = hiringType === 'adhoc';
    $('reportHeading').textContent = isAdhoc ? 'Selection Committee & Report' : 'Committee Report';
    $('reportSub').textContent = isAdhoc
      ? 'Form the committee, pick the candidate, submit, then each member accepts.'
      : 'PI selects the candidate to hire; the rest of the committee concurs.';
    $('reportAdhocCommittee').hidden = !isAdhoc;
    const wrap = $('reportCandidateList');
    wrap.innerHTML = '';
    $('committeeAgreeRow').hidden = true;
    $('committeeAgreeRow').innerHTML = '';
    $('committeeApprovalBox').hidden = true;
    $('reportRemarks').disabled = false;
    $('reportSubmitBtn').hidden = false;
    $('reportNextBtn').hidden = true;
    scheduledCandidates.forEach((c, i) => {
      const label = document.createElement('label');
      label.className = 'candidate-row candidate-pick';
      label.innerHTML =
        '<div><p class="c-name">' + MyIITB.UI.escapeHtml(c.name) + '</p>' +
        '<p class="c-meta">' + MyIITB.UI.escapeHtml(c.time ? 'Interview at ' + c.time : (c.meta || '')) + '</p></div>' +
        '<input type="radio" name="reportPick" value="' + i + '"' + (i === 0 ? ' checked' : '') + '>';
      wrap.appendChild(label);
    });
  }

  function renderApprovalList() {
    const wrap = $('committeeApprovalList');
    wrap.innerHTML = '';
    approvalState.forEach((m, i) => {
      const row = document.createElement('div');
      row.className = 'approval-row' + (m.approved ? ' approved' : '');
      row.innerHTML =
        '<div><p class="ar-name">' + MyIITB.UI.escapeHtml(m.name) + '</p>' +
        '<p class="ar-role">' + MyIITB.UI.escapeHtml(m.role) + '</p></div>' +
        (m.approved
          ? '<span class="status-badge granted"><span class="dot"></span>Approved</span>'
          : '<button class="btn-accept" type="button" data-idx="' + i + '">Accept</button>');
      wrap.appendChild(row);
    });
  }

  function finalizeReportAndAdvance() {
    $('joiningLetterNotice').textContent = 'Joining letter sent to ' + selectedCandidateName + '.';
    const scheduleDate = $('schedDate').value;
    const jd = scheduleDate ? new Date(scheduleDate) : new Date();
    jd.setDate(jd.getDate() + 14);
    $('joinDate').value = jd.toISOString().slice(0, 10);
    revealStage('joining');
  }

  function collectAdhocCvs() {
    const map = {};
    document.querySelectorAll('.candidate-block').forEach((block) => {
      const name = ((block.querySelector('.adhoc-cand-name') || {}).value || '').trim();
      const fileEl = block.querySelector('.cand-file-name');
      if (name && fileEl && fileEl.classList.contains('has-file')) {
        map[name] = fileEl.textContent.trim();
      }
    });
    return map;
  }

  function upsertPosting(payload) {
    MyIITB.State.upsert('staff', payload);
    if (payload.pendingWith === 'admin' && MyIITB.State.notifyPostingSubmitted) {
      MyIITB.State.notifyPostingSubmitted(payload);
    }
    location.href = MyIITB.ROOT + 'drona/?view=team';
  }

  function buildBasePosting(status, pendingWith, extra) {
    const p = getPositionSnapshot();
    const id = 'staff-' + Date.now();
    const isAdhoc = hiringType === 'adhoc';
    const code = isAdhoc
      ? 'POS/ADH/' + String(Date.now()).slice(-6)
      : 'POS/' + p.grade + '/' + String(Date.now()).slice(-6);
    return Object.assign({
      id,
      kind: 'posting',
      empCode: code,
      name: isAdhoc && selectedCandidateName
        ? ('Adhoc — ' + selectedCandidateName + ' (pending verification)')
        : (p.designation + (status === 'Draft' ? ' (draft)' : ' (open posting)')),
      designation: p.designation,
      grade: p.grade,
      department: piDept,
      project: p.project.title,
      projectCode: p.project.code || '',
      projectTitle: p.project.title || '',
      pi: piName,
      piCode,
      hiringType: isAdhoc ? 'Adhoc' : 'Regular',
      guidelines: p.guidelines,
      posts: Number(p.noOfPosts) || 1,
      duration: p.durationLabel,
      jobDescription: p.jobDescription,
      qualification: p.qual,
      remarks: p.remarks || '',
      adText: hiringType === 'regular' ? ($('adText').textContent || null) : null,
      status,
      statusLabel: status,
      pendingWith,
      submittedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    }, extra || {});
  }

  function wire() {
    const State = MyIITB.State;
    const session = State.getSession() || {};
    const cast = (State.getState().cast && State.getState().cast.pi) || {};
    piName = session.name || cast.name || piName;
    piCode = session.code || cast.code || piCode;
    piDept = session.dept || cast.dept || piDept;
    $('staffGuideLine').innerHTML = '<strong>' + MyIITB.UI.escapeHtml('(' + piCode + ') ' + piName + ' (' + piDept + ')') + '</strong>';
    document.querySelectorAll('[data-pi-name]').forEach((el) => { el.textContent = piName; });

    // Only the logged-in faculty's own projects (PI, or accepted Co-PI) — not the whole store.
    const mine = (State.list('projects') || []).filter((p) =>
      piCode && (p.piCode === piCode ||
        (p.coPiInvites || []).some((c) => c.code === piCode && c.status === 'accepted'))
    );
    projects = mine.filter((p) =>
      p.status === 'active' || p.status === 'claim-funds' || /active/i.test(p.statusLabel || '')
    );
    if (!projects.length) projects = mine;
    $('posProject').innerHTML = projects.length
      ? projects.map((p) => '<option value="' + MyIITB.UI.escapeHtml(p.id || p.code) + '">' +
        MyIITB.UI.escapeHtml((p.code || '') + ' — ' + (p.title || '')) + '</option>').join('')
      : '<option value="">No projects</option>';

    const des = $('posDesignation');
    des.innerHTML = DESIGNATIONS.map((d) =>
      '<option value="' + d.grade + '">' + d.title + ' — ' + d.grade + '</option>'
    ).join('');

    populateFacultySelect($('earlyDeptFaculty'), true);
    populateFacultySelect($('earlyInstFaculty'), false);
    populateFacultySelect($('regDeptFaculty'), true);
    populateFacultySelect($('regInstFaculty'), false);
    populateFacultySelect($('adhocDeptFaculty'), true);
    populateFacultySelect($('adhocInstFaculty'), false);

    $('posProject').addEventListener('change', () => {
      const p = currentProject();
      if (p && /DST/i.test(p.agency || '')) $('posGuidelines').value = 'DST Guidelines';
      else $('posGuidelines').value = 'IRCC Guidelines';
      renderProjectInfo();
      renderBudget();
    });
    $('posGuidelines').addEventListener('change', renderProjectInfo);
    des.addEventListener('change', renderBudget);
    $('posNoOfPosts').addEventListener('input', () => { renderBudget(); updateAddCandidateVisibility(); });
    $('posDuration').addEventListener('change', renderBudget);
    renderProjectInfo();
    renderBudget();

    $('hiringTypeToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      $('hiringTypeToggle').querySelectorAll('.toggle-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      hiringType = btn.dataset.val;
      syncHiringTypeUI();
    });

    $('earlyCommitteeToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      $('earlyCommitteeToggle').querySelectorAll('.toggle-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      $('earlyCommitteePanel').hidden = btn.dataset.val !== 'yes';
    });

    $('addCandidateBtn').addEventListener('click', () => {
      const idx = document.querySelectorAll('.candidate-block').length;
      $('adhocCandidatesList').insertAdjacentHTML('beforeend', candidateBlockHTML(idx));
      updateAddCandidateVisibility();
    });

    $('adhocCandidatesList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-upload-trigger]');
      if (!btn) return;
      const block = btn.closest('.candidate-block');
      const name = ((block.querySelector('.adhoc-cand-name') || {}).value || 'Candidate').trim() || 'Candidate';
      const el = block.querySelector('.cand-file-name');
      el.textContent = 'CV_' + name.replace(/\s+/g, '_') + '.pdf';
      el.classList.add('has-file');
    });

    $('topActionBtn').addEventListener('click', () => {
      if (!validatePosition()) return;
      if (hiringType === 'regular') {
        earlyCommitteeSet = document.querySelector('#earlyCommitteeToggle .toggle-btn.active').dataset.val === 'yes';
        showAdPreview();
      } else {
        buildScheduleCandidates();
        revealStage('schedule');
        if ($('viewAdFooter')) $('viewAdFooter').hidden = true;
      }
    });

    $('regenAdBtn').addEventListener('click', generateAdText);
    if ($('editAfterAdBtn')) {
      $('editAfterAdBtn').addEventListener('click', () => {
        resetAdPreview();
        $('posJobDescription').scrollIntoView({ behavior: 'smooth', block: 'start' });
        try { $('posJobDescription').focus(); } catch (e) { /* ignore */ }
      });
    }

    $('publishAdBtn').addEventListener('click', () => {
      if (!validatePosition()) return;
      if (!adPreviewSeen || $('adPreviewPanel').hidden) {
        showFormErrors([{ label: 'Review the advertisement preview before publishing', el: $('topActionBtn') }]);
        showAdPreview();
        return;
      }
      generateAdText();
      showFormErrors([]);
      const posting = buildBasePosting('Advertised', null, {
        history: ['Published as Regular — advertisement live'],
        adText: $('adText').textContent || null,
        earlyCommittee: earlyCommitteeSet,
        committee: earlyCommitteeSet ? [
          { role: 'PI', name: piName },
          { role: 'Head of Department', name: 'Venkatesh Rajamanickam' },
          { role: 'Departmental Faculty', name: $('earlyDeptFaculty').value || '—' },
          { role: 'Institute-level Faculty', name: $('earlyInstFaculty').value || '—' }
        ] : null
      });
      MyIITB.State.upsert('staff', posting);
      if (MyIITB.State.notifyPostingSubmitted) {
        MyIITB.State.notifyPostingSubmitted(posting);
      }
      location.href = MyIITB.ROOT + 'drona/?view=team';
    });

    $('saveDraftBtn').addEventListener('click', () => {
      if (!MyIITB.skipFormMandates() && !$('posDesignation').value && !$('posJobDescription').value.trim()) {
        showFormErrors([
          { label: 'Job Description or Designation (for draft)', el: $('posJobDescription') }
        ]);
        return;
      }
      showFormErrors([]);
      const posting = buildBasePosting('Draft', null, {
        history: ['Saved as draft']
      });
      MyIITB.State.upsert('staff', posting);
      location.href = MyIITB.ROOT + 'drona/?view=team';
    });

    $('genSlotsBtn').addEventListener('click', () => {
      const parts = ($('schedStartTime').value || '10:00').split(':').map(Number);
      const h = parts[0] || 10;
      const m = parts[1] || 0;
      const duration = +$('schedSlotDuration').value;
      scheduledCandidates = scheduledCandidates.map((c, i) => {
        const totalMin = h * 60 + m + i * duration;
        const hh = Math.floor(totalMin / 60) % 24;
        const mm = totalMin % 60;
        const ampm = hh >= 12 ? 'PM' : 'AM';
        const hh12 = ((hh + 11) % 12) + 1;
        return Object.assign({}, c, {
          time: hh12 + ':' + String(mm).padStart(2, '0') + ' ' + ampm
        });
      });
      renderScheduleList();
    });

    $('scheduleNextBtn').addEventListener('click', () => {
      if (hiringType === 'regular' && !earlyCommitteeSet) {
        revealStage('committee');
      } else {
        renderReportCandidates();
        revealStage('report');
      }
    });

    $('committeeNextBtn').addEventListener('click', () => {
      renderReportCandidates();
      revealStage('report');
    });

    $('committeeApprovalList').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-idx]');
      if (!btn) return;
      approvalState[+btn.dataset.idx].approved = true;
      renderApprovalList();
      if (approvalState.every((m) => m.approved)) finalizeReportAndAdvance();
    });

    $('reportSubmitBtn').addEventListener('click', () => {
      const picked = document.querySelector('input[name="reportPick"]:checked');
      if (!picked) return;
      const idx = +picked.value;
      selectedCandidateName = scheduledCandidates[idx].name;
      selectedCandidateCv = scheduledCandidates[idx].cv || collectAdhocCvs()[selectedCandidateName] || null;
      const names = getCommitteeNames();
      if (hiringType === 'adhoc') {
        const committeeMissing = [];
        if (!$('adhocDeptFaculty').value) {
          committeeMissing.push({ label: 'Departmental Faculty', el: $('adhocDeptFaculty') });
        }
        if (!$('adhocInstFaculty').value) {
          committeeMissing.push({ label: 'Institute-level Faculty', el: $('adhocInstFaculty') });
        }
        if (committeeMissing.length && !MyIITB.skipFormMandates()) {
          showFormErrors(committeeMissing);
          return;
        }
      }
      showFormErrors([]);

      if (hiringType === 'adhoc') {
        approvalState = [
          { role: 'Head of Department', name: 'Venkatesh Rajamanickam', approved: false },
          { role: 'Departmental Faculty', name: names.dept, approved: false },
          { role: 'Institute-level Faculty', name: names.inst, approved: false }
        ];
        renderApprovalList();
        $('committeeApprovalBox').hidden = false;
        document.querySelectorAll('input[name="reportPick"]').forEach((r) => { r.disabled = true; });
        $('reportRemarks').disabled = true;
        $('reportSubmitBtn').hidden = true;
        return;
      }

      const check = '✓ ';
      $('committeeAgreeRow').innerHTML =
        '<div class="agree-item">' + check + 'Venkatesh Rajamanickam <span class="ai-role">— Head, Agreed</span></div>' +
        '<div class="agree-item">' + check + MyIITB.UI.escapeHtml(names.dept) + ' <span class="ai-role">— Departmental Faculty, Agreed</span></div>' +
        '<div class="agree-item">' + check + MyIITB.UI.escapeHtml(names.inst) + ' <span class="ai-role">— Institute-level Faculty, Agreed</span></div>';
      $('committeeAgreeRow').hidden = false;
      $('reportSubmitBtn').hidden = true;
      $('reportNextBtn').hidden = false;
    });

    $('reportNextBtn').addEventListener('click', finalizeReportAndAdvance);

    $('confirmJoinBtn').addEventListener('click', () => {
      const p = getPositionSnapshot();
      const joinDateVal = $('joinDate').value || (MyIITB.skipFormMandates()
        ? new Date().toISOString().slice(0, 10)
        : '');
      if (!joinDateVal) {
        showFormErrors([{ label: 'Date of Joining', el: $('joinDate') }]);
        return;
      }
      showFormErrors([]);
      const tenureStart = new Date(joinDateVal);
      const tenureEnd = new Date(tenureStart);
      if (p.durationMode === 'days') tenureEnd.setDate(tenureEnd.getDate() + p.durationValue);
      else tenureEnd.setMonth(tenureEnd.getMonth() + p.durationValue);
      const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const names = getCommitteeNames();
      const reportText = ($('reportRemarks').value || '').trim() ||
        ('Committee recommends ' + selectedCandidateName + ' for Adhoc appointment (' + p.durationLabel + ').');

      const posting = buildBasePosting('Awaiting Verification', 'admin', {
        candidateName: selectedCandidateName,
        cvFile: selectedCandidateCv || ('CV_' + String(selectedCandidateName || 'Candidate').replace(/\s+/g, '_') + '.pdf'),
        committee: [
          { role: 'PI', name: piName },
          { role: 'Head of Department', name: 'Venkatesh Rajamanickam' },
          { role: 'Departmental Faculty', name: names.dept },
          { role: 'Institute-level Faculty', name: names.inst }
        ],
        committeeReport: reportText,
        committeeReportFile: 'Committee_Report_' + String(selectedCandidateName || 'Candidate').replace(/\s+/g, '_') + '.pdf',
        interviewDate: $('schedDate').value || null,
        joinDate: joinDateVal,
        tenureRange: fmtDate(tenureStart) + ' – ' + fmtDate(tenureEnd),
        history: [
          'Adhoc candidates scheduled',
          'Committee report submitted — members accepted',
          'Joining confirmed — awaiting Admin verification'
        ]
      });
      upsertPosting(posting);
    });

    syncHiringTypeUI();
  }

  MyIITB.NewStaff = { boot: bootStaff };

  function bootStaff() {
    return MyIITB.MockData.boot().then(() => {
      MyIITB.Chrome.applyHeader();
      MyIITB.Chrome.bindHubNav('team');
      wire();
    });
  }

  if (document.querySelector('.hire-wizard') || document.getElementById('posSection')) {
    bootStaff().catch((err) => {
      const banner = document.getElementById('hireFormErrors');
      if (banner) {
        banner.hidden = false;
        banner.innerHTML = '<strong>Could not load form</strong><ul><li>' +
          MyIITB.UI.escapeHtml(err.message || String(err)) + '</li></ul>';
      }
    });
  }
})(window);
