/**
 * Prototype V3 — candidate advertisement detail
 * (Faculty-recruitment portal layout, project-staff content — no publications.)
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function param(k) {
    try { return new URLSearchParams(location.search).get(k) || ''; } catch (e) { return ''; }
  }
  function postingIdFromUrl() { return param('id'); }

  /* Live view (2026-11-10, user): the page reads the hiring request behind a posting every time it renders, so
     what Admin types / corrects / extends shows here — and re-renders when another tab changes the store.
     ?req=<hiringRequestId>&preview=1 shows Admin's unpublished draft the same way. */
  function liveSource() {
    const S = MyIITB.State;
    const H = MyIITB.Hiring;
    const preview = param('preview') === '1' && !!param('req');
    if (preview) {
      const req = S.findById('hiringRequests', param('req'));
      if (!req) return { preview, posting: null, req: null };
      const posts = (req.posts || []).filter((p) => !p.withdrawn);
      const titles = posts.map((p) => { const d = H && H.designation(p.grade); return d ? d.title : p.grade; });
      const st = req.settings || {};
      return {
        preview, req,
        posting: {
          id: '', kind: 'posting', status: 'Advertised', preview: true,
          designation: titles.join(' · ') || 'Position',
          projectTitle: req.projectTitle, department: req.dept, hiringType: 'Regular',
          empCode: (req.ad && req.ad.number) || 'on publishing',
          duration: posts[0] && H ? H.durationLabel(posts[0], 'regular') : '',
          grade: posts.length === 1 ? posts[0].grade : '',
          closesAt: H ? H.fmtKey(st.deadline) : st.deadline,
          adText: (req.ad && req.ad.draftText) || (H ? H.generateAdText(req, '(assigned on publishing)') : '')
        }
      };
    }
    const posting = S.findById('staff', postingIdFromUrl());
    const req = posting && posting.hiringRequestId ? S.findById('hiringRequests', posting.hiringRequestId) : null;
    if (posting && req) {
      const st = req.settings || {};
      return { preview, req, posting: Object.assign({}, posting, {
        adText: (req.ad && req.ad.text) || posting.adText,
        closesAt: st.deadline && H ? H.fmtKey(st.deadline) : posting.closesAt
      }) };
    }
    return { preview, req: null, posting };
  }

  function closeHint(posting) {
    // Prototype: ~15 days after submit if no explicit close date
    if (posting.closesAt) return posting.closesAt;
    return 'See advertisement text for last date';
  }

  function render(posting, existingApp, src) {
    const UI = MyIITB.UI;
    const root = document.getElementById('adViewRoot');
    if (!root) return;
    src = src || {};
    const settings = (src.req && src.req.settings) || {};

    if (!posting || posting.kind !== 'posting' || !/advertised/i.test(posting.status || '')) {
      root.innerHTML = '<p class="list-sub">This advertisement is not available.</p>';
      return;
    }

    const title = posting.designation || posting.name || 'Position';
    const project = posting.projectTitle || posting.project || 'Project';
    const code = posting.empCode || posting.id || '—';
    const applied = !!existingApp;
    const adBody = posting.adText ||
      [
        title,
        '',
        'Project: ' + project,
        'PI: ' + (posting.pi || '—'),
        'Duration: ' + (posting.duration || '—'),
        '',
        'Job Description:',
        posting.jobDescription || '—',
        '',
        'Qualifications:',
        posting.qualification || '—'
      ].join('\n');

    const applyHref = MyIITB.ROOT + 'careers/apply/?id=' + encodeURIComponent(posting.id || code);
    const cta = posting.preview
      ? '<button class="btn-outline" type="button" disabled title="Opens once published">Apply</button>'
      : applied
      ? `<a class="btn-outline" href="${applyHref}">View application</a>`
      : `<a class="btn-primary" href="${applyHref}">Apply</a>`;

    root.innerHTML = `
      <div class="cand-portal-inner">
        ${posting.preview ? '<div class="notice-line warn"><span class="nl-text">Preview — not published. Candidates see this once Admin publishes; it follows the draft as Admin types.</span></div>' : ''}
        <div class="cand-subnav">
          <a class="cand-subnav-link active" href="${MyIITB.ROOT}home/candidate/" data-goto-landing-tab="Advertisement">Advertisement</a>
          <a class="cand-subnav-link" href="${MyIITB.ROOT}home/candidate/" data-goto-landing-tab="My Applications">My applications</a>
        </div>

        <section class="cand-hero-card">
          <div class="cand-hero-header">
            <img class="cand-hero-emblem" src="${MyIITB.State.toRootPath('assets/logos/iit-bombay-logo.svg')}" alt="" width="64" height="64">
            <div class="cand-hero-copy">
              <span class="cand-hero-eyebrow">IIT Bombay · Project staff recruitment</span>
              <h1 class="cand-hero-title">${UI.escapeHtml(title)}</h1>
              <p class="cand-hero-sub">${UI.escapeHtml(project)}</p>
            </div>
          </div>
          <div class="cand-hero-meta">
            <span>No. <strong>${UI.escapeHtml(code)}</strong></span>
            <span class="cand-hero-meta-div" aria-hidden="true"></span>
            <span>Type <strong>${UI.escapeHtml(posting.hiringType || 'Regular')}</strong></span>
            <span class="cand-hero-meta-div" aria-hidden="true"></span>
            <span>Dept <strong>${UI.escapeHtml(posting.department || '—')}</strong></span>
            <span class="cand-hero-meta-div" aria-hidden="true"></span>
            <span>Closes <strong>${UI.escapeHtml(closeHint(posting))}</strong></span>
          </div>
        </section>

        <section class="cand-section">
          <h2 class="cand-section-title">Open position</h2>
          <p class="cand-section-desc">Review the advertisement, then start your application.</p>
          <div class="cand-position-card${applied ? ' is-applied' : ''}">
            <div class="cand-position-icon" aria-hidden="true">
              <svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-briefcase"></use></svg>
            </div>
            <div class="cand-position-copy">
              <p class="cand-position-title">${UI.escapeHtml(title)}</p>
              <p class="cand-position-meta">${applied
                ? 'Application submitted' + (existingApp.submittedAt ? ' · ' + UI.escapeHtml(existingApp.submittedAt) : '')
                : UI.escapeHtml((posting.duration || '') + (posting.grade ? ' · Grade ' + posting.grade : '') + ' · Open')}</p>
            </div>
            ${cta}
          </div>
        </section>

        <section class="cand-section">
          <h2 class="cand-section-title">Advertisement text</h2>
          <div class="ad-readonly">${UI.escapeHtml(adBody)}</div>
        </section>

        <section class="cand-section">
          <h2 class="cand-section-title">Documents</h2>
          <p class="cand-section-desc">Project staff applications — no publication list required.</p>
          <div class="cand-doc-grid">
            <div class="cand-doc-card">
              <p class="cand-doc-heading">Required</p>
              <ul class="cand-doc-list">
                <li>Updated CV / Resume (PDF or Word)</li>
                ${(settings.docs || []).map((d) => '<li>' + UI.escapeHtml(d) + '</li>').join('')}
                <li>Contact details matching your Candidate profile</li>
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

        <section class="cand-section">
          <h2 class="cand-section-title">Application guidelines</h2>
          <div class="cand-guidelines-card">
            <p class="cand-guidelines-window">Apply online before the closing date mentioned in the advertisement.</p>
            <div class="cand-guidelines-body">
              <p>Incomplete applications may not be considered. Hardcopy or email applications are not accepted.</p>
              <p>Shortlisting follows the advertised criteria. You will be notified if selected for scrutiny / interview.</p>
              <p>Keep your Candidate profile up to date — it pre-fills the application form.</p>
            </div>
          </div>
        </section>

        <div class="cand-portal-footer">
          ${settings.contact ? 'Queries: ' + UI.escapeHtml(settings.contact) + ' · ' : 'IRCC / Admin: project staff hiring · '}use My Applications to track status
        </div>
      </div>`;

    document.title = title + ' — Advertisement';
  }

  async function boot() {
    const state = await MyIITB.MockData.boot();
    const role = MyIITB.State.findRole('candidate', state);
    if (role) MyIITB.State.enterRole('candidate', state);
    if (MyIITB.Chrome && MyIITB.Chrome.applyHeader) MyIITB.Chrome.applyHeader();

    const avatar = document.getElementById('adViewAvatar');
    if (avatar && role) {
      avatar.textContent = MyIITB.Chrome.initial(role.name || role.label);
    }

    const paint = () => {
      const src = liveSource();
      const posting = src.posting;
      const existing = posting && posting.id ? MyIITB.State.applicationForPosting(posting.id) : null;
      render(posting, existing, src);
    };
    paint();
    if (MyIITB.StoreObserver) MyIITB.StoreObserver.subscribe(paint);
  }

  boot().catch((err) => {
    const root = document.getElementById('adViewRoot');
    if (root) {
      root.innerHTML = '<p style="padding:var(--space-5);">Failed: ' +
        (MyIITB.UI ? MyIITB.UI.escapeHtml(err.message) : err.message) + '</p>';
    }
  });
})(window);
