/**
 * Prototype V3 — slim candidate application
 * (Faculty-portal apply shell; no publications / referees / SOP.)
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function postingIdFromUrl() {
    try {
      return new URLSearchParams(location.search).get('id') || '';
    } catch (e) {
      return '';
    }
  }

  function showSubmitted(root, UI, title, msg) {
    root.innerHTML = `
      <div class="cand-subnav">
        <a class="cand-subnav-link" href="${MyIITB.ROOT}home/candidate/">Advertisement</a>
        <a class="cand-subnav-link active" href="${MyIITB.ROOT}home/candidate/">My applications</a>
      </div>
      <section class="wizard-body-card" style="text-align:center;">
        <h1 class="cand-hero-title" style="margin-bottom:var(--space-2);">Application submitted</h1>
        <p class="list-sub" style="margin:0 0 var(--space-4);">${UI.escapeHtml(msg || ('Submitted for ' + title + '.'))}</p>
        <p class="list-sub" style="margin:0 0 var(--space-4);">No publication list or research statements are required for project staff.</p>
        <a class="btn-outline" href="${MyIITB.ROOT}home/candidate/">Back to portal</a>
      </section>`;
  }

  async function boot() {
    const UI = MyIITB.UI;
    const state = await MyIITB.MockData.boot();
    const role = MyIITB.State.findRole('candidate', state);
    if (role) MyIITB.State.enterRole('candidate', state);
    if (MyIITB.Chrome && MyIITB.Chrome.applyHeader) MyIITB.Chrome.applyHeader();

    const avatar = document.getElementById('applyAvatar');
    if (avatar && role) {
      avatar.textContent = MyIITB.Chrome.initial(role.name || role.label);
    }

    const id = postingIdFromUrl();
    const back = document.getElementById('applyBackBtn');
    if (back) {
      back.addEventListener('click', (e) => {
        e.preventDefault();
        location.href = id
          ? MyIITB.ROOT + 'careers/advertisement/?id=' + encodeURIComponent(id)
          : (MyIITB.State.homeUrl() || MyIITB.ROOT + 'home/candidate/');
      });
    }

    const root = document.getElementById('applyRoot');
    const posting = id ? MyIITB.State.findById('staff', id) : null;
    if (!posting || posting.kind !== 'posting' || !/advertised/i.test(posting.status || '')) {
      root.innerHTML = '<p class="list-sub">This advertisement is not available.</p>';
      return;
    }

    const title = posting.designation || posting.name || 'Position';
    const project = posting.projectTitle || posting.project || 'Project';
    const existing = MyIITB.State.applicationForPosting(posting.id || id);
    if (existing) {
      showSubmitted(
        root,
        UI,
        title,
        'You already applied' +
          (existing.submittedAt ? ' on ' + existing.submittedAt : '') +
          '. Status: ' + (existing.statusLabel || existing.status || 'Submitted') + '.'
      );
      return;
    }

    const profile = MyIITB.State.getCandidateProfile();
    // Structured so Scrutiny can flag applicants against the post's minimum (2026-11-10).
    const Hg = MyIITB.Hiring || {};
    const degrees = Hg.DEGREES || ['Diploma', "Bachelor's", "Master's", 'PhD'];
    const disciplines = (Hg.DISCIPLINES || []).filter((d) => d !== 'Any discipline');
    const degreeOpts = '<option value="">Choose…</option>' + degrees.map((q) =>
      `<option${profile.degree === q ? ' selected' : ''}>${UI.escapeHtml(q)}</option>`).join('');
    const discOpts = '<option value="">Choose…</option>' + disciplines.map((q) =>
      `<option${profile.discipline === q ? ' selected' : ''}>${UI.escapeHtml(q)}</option>`).join('') +
      `<option${profile.discipline === 'Other' ? ' selected' : ''}>Other</option>`;

    root.innerHTML = `
      <div class="cand-subnav">
        <a class="cand-subnav-link" href="${MyIITB.ROOT}careers/advertisement/?id=${encodeURIComponent(posting.id || id)}">Advertisement</a>
        <a class="cand-subnav-link active" href="#">Application</a>
      </div>

      <section class="cand-hero-card">
        <div class="cand-hero-header">
          <img class="cand-hero-emblem" src="${MyIITB.State.toRootPath('assets/logos/iit-bombay-logo.svg')}" alt="" width="64" height="64">
          <div class="cand-hero-copy">
            <span class="cand-hero-eyebrow">Applying for</span>
            <h1 class="cand-hero-title">${UI.escapeHtml(title)}</h1>
            <p class="cand-hero-sub">${UI.escapeHtml(project)} · ${UI.escapeHtml(posting.empCode || '')}</p>
          </div>
        </div>
      </section>

      <div class="form-errors" id="applyFormErrors" hidden></div>

      <section class="cand-section">
        <h2 class="cand-section-title">Documents needed</h2>
        <p class="cand-section-desc">Get these ready before you submit. Publications are not required for project staff.</p>
        <div class="cand-doc-grid">
          <div class="cand-doc-card">
            <p class="cand-doc-heading">Required</p>
            <ul class="cand-doc-list">
              <li>Updated CV / Resume (PDF or Word)</li>
              <li>Contact details (name, email, phone)</li>
            </ul>
          </div>
          <div class="cand-doc-card cand-doc-card--soft">
            <p class="cand-doc-heading">Good to have</p>
            <ul class="cand-doc-list">
              <li>Degree / diploma certificates</li>
              <li>Category certificate, if applicable</li>
              <li>Experience letters (if claiming experience)</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="wizard-body-card">
        <h2 class="section-heading" style="margin-top:0;">Your details</h2>
        <p class="list-sub" style="margin:calc(var(--space-1) * -1) 0 var(--space-4);">Pre-filled from Candidate profile. CV only — no publications.</p>

        <div class="form-row">
          <div class="form-field">
            <label for="appName">Full name*</label>
            <input class="field-input" id="appName" type="text" value="${UI.escapeHtml(profile.fullName || '')}" placeholder="As on ID proof">
          </div>
          <div class="form-field">
            <label for="appEmail">Email*</label>
            <input class="field-input" id="appEmail" type="email" value="${UI.escapeHtml(profile.email || '')}" placeholder="you@example.com">
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label for="appPhone">Phone</label>
            <input class="field-input" id="appPhone" type="tel" value="${UI.escapeHtml(profile.phone || '')}" placeholder="10-digit mobile">
          </div>
          <div class="form-field">
            <label for="appDegree">Highest degree*</label>
            <select class="field-select" id="appDegree">${degreeOpts}</select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label for="appDiscipline">Discipline*</label>
            <select class="field-select" id="appDiscipline">${discOpts}</select>
          </div>
          <div class="form-field">
            <label for="appYears">Years of relevant experience*</label>
            <input class="field-input" id="appYears" type="number" min="0" max="50" step="1" value="${UI.escapeHtml(profile.years == null ? '' : profile.years)}" placeholder="0 if you're a fresher">
          </div>
        </div>
        <div class="form-field">
          <label for="appExperience">Relevant experience</label>
          <textarea class="field-textarea" id="appExperience" placeholder="Brief work or research experience">${UI.escapeHtml(profile.experience || '')}</textarea>
        </div>
        <div class="form-field">
          <label>CV / Resume*</label>
          <div class="file-upload-control">
            <span class="file-name${profile.cvFile ? ' has-file' : ''}" id="cvFileName">${UI.escapeHtml(profile.cvFile || 'No file chosen')}</span>
            <button class="file-upload-btn" type="button" id="uploadCvBtn">Upload</button>
            <input type="file" id="cvFileInput" style="display:none;" accept=".pdf,.doc,.docx">
          </div>
          <span class="hint">PDF or Word — stub upload. Publications and research statements are not collected.</span>
        </div>

        <div class="declare-row">
          <input type="checkbox" id="chkCertifyApp">
          <label for="chkCertifyApp">I hereby certify that the information provided in this application is true and accurate to the best of my knowledge.</label>
        </div>

        <div class="wizard-footer">
          <a class="btn-outline" href="${MyIITB.ROOT}careers/advertisement/?id=${encodeURIComponent(posting.id || id)}">Back to advertisement</a>
          <button class="btn-primary" type="button" id="submitAppBtn">Submit application</button>
        </div>
      </section>`;

    if (MyIITB.UI.applyFormMandateChrome) MyIITB.UI.applyFormMandateChrome(root);
    document.title = 'Apply — ' + title;

    let cvFile = profile.cvFile || null;
    const cvInput = document.getElementById('cvFileInput');
    document.getElementById('uploadCvBtn').addEventListener('click', () => cvInput.click());
    cvInput.addEventListener('change', () => {
      if (cvInput.files && cvInput.files[0]) {
        cvFile = cvInput.files[0].name;
        const el = document.getElementById('cvFileName');
        el.textContent = cvFile;
        el.classList.add('has-file');
      }
    });

    function showErrors(items) {
      const box = document.getElementById('applyFormErrors');
      if (!items || !items.length) {
        box.hidden = true;
        box.innerHTML = '';
        return;
      }
      box.hidden = false;
      box.innerHTML = items.map((m) => '<div>' + UI.escapeHtml(m) + '</div>').join('');
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    document.getElementById('submitAppBtn').addEventListener('click', () => {
      const fullName = (document.getElementById('appName').value || '').trim();
      const email = (document.getElementById('appEmail').value || '').trim();
      const missing = [];
      if (!MyIITB.skipFormMandates()) {
        if (!fullName) missing.push('Full name is required');
        if (!email) missing.push('Email is required');
        if (!cvFile) missing.push('CV / Resume is required');
        if (!document.getElementById('appDegree').value) missing.push('Highest degree is required');
        if (!document.getElementById('appDiscipline').value) missing.push('Discipline is required');
        if (document.getElementById('appYears').value === '') missing.push('Years of experience is required');
        if (!document.getElementById('chkCertifyApp').checked) {
          missing.push('The application goes in once the declaration is certified');
        }
      }
      if (missing.length) {
        showErrors(missing);
        return;
      }
      showErrors([]);

      const degree = document.getElementById('appDegree').value || '';
      const discipline = document.getElementById('appDiscipline').value || '';
      const yearsRaw = document.getElementById('appYears').value;
      const years = yearsRaw === '' ? null : Number(yearsRaw);
      const qualification = [degree, discipline].filter(Boolean).join(' in ');
      MyIITB.State.saveCandidateProfile({
        degree, discipline, years,
        fullName: fullName || profile.fullName || 'Candidate',
        email: email || profile.email || 'candidate@example.com',
        phone: (document.getElementById('appPhone').value || '').trim(),
        qualification,
        experience: (document.getElementById('appExperience').value || '').trim(),
        cvFile: cvFile || profile.cvFile || 'CV.pdf'
      });

      const app = MyIITB.State.submitApplication(posting.id || id, {
        fullName: fullName || profile.fullName || 'Candidate',
        email: email || profile.email || 'candidate@example.com',
        phone: (document.getElementById('appPhone').value || '').trim(),
        qualification, degree, discipline, years,
        experience: (document.getElementById('appExperience').value || '').trim(),
        cvFile: cvFile || profile.cvFile || 'CV.pdf'
      });
      if (!app) {
        showErrors(['Could not submit — advertisement may no longer be open.']);
        return;
      }
      showSubmitted(
        root,
        UI,
        title,
        'Submitted for ' + title + '. Track it under My Applications.'
      );
    });
  }

  boot().catch((err) => {
    const root = document.getElementById('applyRoot');
    if (root) {
      root.innerHTML = '<p style="padding:var(--space-5);">Apply failed: ' +
        (MyIITB.UI ? MyIITB.UI.escapeHtml(err.message) : err.message) + '</p>';
    }
  });
})(window);
