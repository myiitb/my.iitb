/**
 * Prototype V3 — hiringStages.js (2026-11-10)
 * Hiring phase 2: Scrutiny → Selection → Report and sign-off. Extends MyIITB.Hiring (load after
 * hiringEngine.js). Specs: "MyIITB Hiring Flow – Current Specs" + "MyIITB Hiring – Updated PI
 * Pages Spec" (both updated 2026-11-10 with the product answers below).
 *
 *   Regular: deadline sweep → Scrutiny (system flags · PI shortlists; delegate prepares, PI approves)
 *            → Shortlist with Admin (evidence check on shortlisted only) → Selection
 *   Adhoc:   request submit → Selection (hiringEngine.startAdhocSelection)
 *   Both:    Selection (committee · skill test · interviews · outcomes) → Awaiting sign-off
 *            → Report with Admin. Verification / approval / offers are the next phase.
 *
 * Decided 2026-11-10: same five-slot committee for Regular and Adhoc (HoD chair · PI · same-unit
 * expert · related-unit expert · external expert for CSIR/BRNS only); members confirmed offline
 * may come only on the last day to sign (attendance grid records it); absent members / quorum not
 * modelled; hard-line eligibility only (flagged = not shortlisted).
 *
 * Record fields on hiringRequests[]: scrutiny {decisions{appId:{pi,reason,note,admin,adminNote}},
 * sentToPi, …} · selection {slots[], testDate, noTest, interviewDates[], candidates[]} ·
 * report {attendance, signoffs, compliance, irccRef, …}.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});
  const H = MyIITB.Hiring;
  function S() { return MyIITB.State; }

  /* ---------- shared bits ---------- */
  function nowStamp() { return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function actor() { const s = S().getSession() || {}; return { name: s.name || s.label || 'Someone', role: s.role || '' }; }
  function clone(o) { return JSON.parse(JSON.stringify(o || {})); }
  function save(req, line) { return H.save(req, line); }
  function remind(req, extra) { S().addReminder(Object.assign({ hiringId: req.id }, extra)); }
  function addWorkingDays(key, n) {
    let k = key; let left = n;
    while (left > 0) { k = H.addDays(k, 1); const d = new Date(k + 'T00:00:00').getDay(); if (d !== 0 && d !== 6) left--; }
    return k;
  }
  function financialYear(key) {
    const [y, m] = key.split('-').map(Number);
    const start = m >= 4 ? y : y - 1;
    return start + '-' + String((start + 1) % 100).padStart(2, '0');
  }

  const NOT_SHORTLISTED_REASONS = ['Did not meet requirements', 'Better-matched candidates were shortlisted', 'Other'];
  const NOT_SELECTED_REASONS = ['A better-matched candidate was selected', 'Did not meet requirements', 'Other'];

  /* ---------- applicants + eligibility flags ---------- */
  function postingFor(req, postId) {
    const ids = (req.ad && req.ad.postingIds) || [];
    return ids.map((id) => S().findById('staff', id)).find((p) => p && p.hiringPostId === postId) || null;
  }
  function applicantsFor(req, postId) {
    const p = postingFor(req, postId);
    if (!p) return [];
    return (S().list('applications') || []).filter((a) => a.postingId === p.id);
  }
  function allApplicants(req) {
    return (req.posts || []).filter((p) => !p.withdrawn).reduce((all, p) => all.concat(applicantsFor(req, p.id).map((a) => ({ app: a, post: p }))), []);
  }

  /** Legacy free-text qualification → one of H.DEGREES. */
  function degreeOf(app) {
    if (app.degree) return app.degree;
    const q = String(app.qualification || '').toLowerCase();
    if (/ph\.?d/.test(q)) return 'PhD';
    if (/m\.?tech|m\.?e\b|m\.?sc|m\.?des|master/.test(q)) return "Master's";
    if (/b\.?tech|b\.?e\b|b\.?sc|b\.?des|bachelor/.test(q)) return "Bachelor's";
    if (/diploma/.test(q)) return 'Diploma';
    return '';
  }

  /** One flag per criterion the PI set on the post. ok:false = below the hard line. */
  function eligibilityFlags(app, post) {
    const e = post.eligibility || {};
    const out = [];
    const deg = degreeOf(app);
    if (e.degree) {
      const need = H.DEGREES.indexOf(e.degree);
      const has = H.DEGREES.indexOf(deg);
      out.push({ key: 'degree', value: deg || 'Not declared', ok: has !== -1 && has >= need, need: e.degree + ' or higher' });
    } else out.push({ key: 'degree', value: deg || '—', ok: true, need: '' });
    const disc = (e.disciplines || []).filter(Boolean);
    const anyDisc = !disc.length || disc.indexOf('Any discipline') !== -1;
    const aDisc = app.discipline || '';
    out.push({ key: 'discipline', value: aDisc || 'Not declared', ok: anyDisc || disc.indexOf(aDisc) !== -1, need: anyDisc ? '' : disc.join(' / ') });
    const needY = e.experience === '' || e.experience == null ? null : Number(e.experience);
    const hasY = app.years === '' || app.years == null ? null : Number(app.years);
    out.push({ key: 'experience', value: hasY == null ? 'Not declared' : hasY + ' yr' + (hasY === 1 ? '' : 's'), ok: needY == null || (hasY != null && hasY >= needY), need: needY == null ? '' : needY + '+ yrs' });
    return out;
  }
  function isEligible(app, post) { return eligibilityFlags(app, post).every((f) => f.ok); }

  /** Other posts in the same ad this person (by email) also applied for. */
  function alsoApplied(req, app, post) {
    const email = String(app.email || '').toLowerCase();
    if (!email) return [];
    return (req.posts || []).filter((p) => p.id !== post.id && !p.withdrawn &&
      applicantsFor(req, p.id).some((a) => String(a.email || '').toLowerCase() === email))
      .map((p) => H.postLabel(req, p.id));
  }

  function decisionOf(req, appId) { return ((req.scrutiny && req.scrutiny.decisions) || {})[appId] || {}; }

  /** PI's decision, with flagged applicants fixed at Not shortlisted (hard line). */
  function piDecision(req, app, post) {
    if (!isEligible(app, post)) return { pi: 'reject', reason: 'Did not meet requirements', auto: true };
    return decisionOf(req, app.id);
  }

  function scrutinyCounts(req) {
    const rows = allApplicants(req);
    const c = { total: rows.length, eligible: 0, flagged: 0, shortlisted: 0, rejected: 0, undecided: 0, verified: 0, mismatch: 0 };
    rows.forEach(({ app, post }) => {
      const el = isEligible(app, post);
      if (el) c.eligible++; else c.flagged++;
      const d = piDecision(req, app, post);
      if (d.pi === 'shortlist') c.shortlisted++;
      else if (d.pi === 'reject') c.rejected++;
      else c.undecided++;
      const ad = decisionOf(req, app.id).admin;
      if (ad === 'verified') c.verified++;
      if (ad === 'mismatch') c.mismatch++;
    });
    return c;
  }

  /* ---------- scrutiny actions ---------- */
  function setDecision(req, appId, patch) {
    const sc = Object.assign({ decisions: {} }, clone(req.scrutiny));
    sc.decisions[appId] = Object.assign({}, sc.decisions[appId], patch);
    return save(Object.assign({}, req, { scrutiny: sc }));
  }
  function setDecisions(req, appIds, patch) {
    const sc = Object.assign({ decisions: {} }, clone(req.scrutiny));
    appIds.forEach((id) => { sc.decisions[id] = Object.assign({}, sc.decisions[id], patch); });
    return save(Object.assign({}, req, { scrutiny: sc }));
  }

  /** Blocking problems before the shortlist can go on. */
  function scrutinyProblems(req) {
    const c = scrutinyCounts(req);
    const out = [];
    if (c.undecided) out.push(c.undecided + ' eligible applicant' + (c.undecided === 1 ? ' has' : 's have') + ' no decision yet.');
    if (!c.shortlisted) out.push('Shortlist at least one applicant.');
    allApplicants(req).forEach(({ app, post }) => {
      const d = piDecision(req, app, post);
      if (d.pi === 'reject' && d.reason === 'Other' && !String(d.note || '').trim()) out.push('Type the reason for ' + app.applicantName + '.');
    });
    return out;
  }

  function sendScrutinyToPi(req) {
    const a = actor();
    const r = save(Object.assign({}, req, { scrutiny: Object.assign({}, req.scrutiny, { sentToPi: true, sentBy: a.name, sentAt: nowStamp(), returnComment: null }) }), 'Shortlist sent to PI for approval');
    remind(r, { forRole: 'pi', forPiCode: r.piCode, title: 'Shortlist to approve', desc: scrutinyCounts(r).shortlisted + ' shortlisted · ' + r.projectCode + ' · from ' + a.name, kind: 'hiring-scrutiny', action: 'review' });
    return r;
  }

  function returnScrutiny(req, text) {
    const a = actor();
    const r = save(Object.assign({}, req, { scrutiny: Object.assign({}, req.scrutiny, { sentToPi: false, returnComment: { by: a.name, text, at: nowStamp() } }) }), 'Shortlist returned by PI');
    remind(r, { forRole: 'staff', title: 'Shortlist returned', desc: text, kind: 'hiring-returned', action: 'review' });
    return r;
  }

  /** PI submits the shortlist → Admin checks documents of shortlisted applicants only. */
  function submitShortlist(req) {
    const decisions = clone((req.scrutiny && req.scrutiny.decisions) || {});
    // Freeze the auto decisions on flagged applicants so Admin and audit see them.
    allApplicants(req).forEach(({ app, post }) => {
      if (!isEligible(app, post)) decisions[app.id] = Object.assign({}, decisions[app.id], { pi: 'reject', reason: 'Did not meet requirements', auto: true });
    });
    const c = scrutinyCounts(req);
    const r = save(Object.assign({}, req, {
      status: 'Shortlist with Admin', statusLabel: 'Shortlist with Admin', pendingWith: 'admin',
      scrutiny: Object.assign({}, req.scrutiny, { decisions, sentToPi: false, submittedAt: nowStamp(), approvedBy: actor().name })
    }), 'Shortlist submitted to Admin (' + c.shortlisted + ' shortlisted)');
    remind(r, { forRole: 'admin', title: 'Check documents of shortlisted applicants', desc: c.shortlisted + ' shortlisted · ' + r.projectCode + ' · ' + r.pi, kind: 'hiring-shortlist', action: 'review' });
    updateApplicationStatuses(r, (app, d) => d.pi === 'shortlist' ? 'Shortlisted' : 'Not shortlisted');
    return r;
  }

  function verificationProblems(req) {
    const out = [];
    let verified = 0; let pending = 0;
    allApplicants(req).forEach(({ app }) => {
      const d = decisionOf(req, app.id);
      if (d.pi !== 'shortlist') return;
      if (d.admin === 'verified') verified++;
      else if (d.admin === 'mismatch') { if (!String(d.adminNote || '').trim()) out.push('Say what doesn\'t match for ' + app.applicantName + '.'); }
      else pending++;
    });
    if (pending) out.push(pending + ' shortlisted applicant' + (pending === 1 ? ' is' : 's are') + ' not checked yet.');
    if (!verified) out.push('At least one applicant must pass the document check to open Selection.');
    return out;
  }

  /** Admin finishes the evidence check → Selection opens with the verified applicants. */
  function finishVerification(req) {
    const candidates = [];
    allApplicants(req).forEach(({ app, post }) => {
      const d = decisionOf(req, app.id);
      if (d.pi === 'shortlist' && d.admin === 'verified') {
        candidates.push(newCandidate({ postId: post.id, name: app.applicantName, appId: app.id, source: 'applicant', cv: app.cvFile, grade: post.grade }));
      }
    });
    const r = save(Object.assign({}, req, {
      status: 'Selection', statusLabel: 'Selection', pendingWith: 'pi',
      scrutiny: Object.assign({}, req.scrutiny, { verifiedAt: nowStamp(), verifiedBy: actor().name }),
      selection: Object.assign(blankSelection(req), req.selection || {}, { candidates })
    }), 'Admin checked documents — ' + candidates.length + ' going to Selection');
    remind(r, { forRole: 'pi', forPiCode: r.piCode, title: 'Set up the selection committee', desc: candidates.length + ' candidate' + (candidates.length === 1 ? '' : 's') + ' cleared · ' + r.projectCode, kind: 'hiring-selection', action: 'review' });
    updateApplicationStatuses(r, (app, d) => d.pi === 'shortlist' && d.admin === 'mismatch' ? 'Not shortlisted' : null);
    return r;
  }

  /** Mirror outcomes onto applications[] (the candidate portal reads them). null = leave as is. */
  function updateApplicationStatuses(req, fn) {
    allApplicants(req).forEach(({ app }) => {
      const label = fn(app, decisionOf(req, app.id));
      if (!label || app.statusLabel === label) return;
      S().upsert('applications', Object.assign({}, app, { status: label, statusLabel: label, history: (app.history || []).concat([label + ' — ' + nowStamp()]) }));
      if (!app.sample) S().addReminder({ forRole: 'candidate', staffId: app.postingId, title: label === 'Shortlisted' ? 'You\'ve been shortlisted' : 'Application update', desc: app.designation + ' · ' + label, kind: 'application-update', action: 'view' });
    });
  }

  /* ---------- offline round trip (shared pattern: MyIITB.Offline in uiComponents.js) ---------- */
  const OFF = () => MyIITB.Offline;
  function cvFileName(app) { return (app.id || 'APP').toUpperCase().replace(/[^A-Z0-9-]/g, '') + '_' + String(app.applicantName || 'Applicant').replace(/\s+/g, '_') + '.pdf'; }

  function scrutinySheet(req) {
    const head = ['Application ID', 'Name', 'Email', 'Post', 'Degree', 'Discipline', 'Experience (years)', 'Flags', 'CV file', 'Decision', 'Reason'];
    const rows = allApplicants(req).map(({ app, post }) => {
      const flags = eligibilityFlags(app, post).filter((f) => !f.ok).map((f) => f.key + ' below ' + f.need).join('; ');
      const d = piDecision(req, app, post);
      return [app.id, app.applicantName, app.email, H.postLabel(req, post.id), degreeOf(app), app.discipline || '', app.years == null ? '' : app.years, flags,
        cvFileName(app), d.pi === 'shortlist' ? 'Shortlist' : d.pi === 'reject' ? 'Not shortlisted' : '', d.reason || ''];
    });
    return OFF().buildCsv({ note: 'Personal data — for recruitment use only. Fill Decision with "Shortlist" or "Not shortlisted".', head, rows });
  }

  /** File name stem for this hire's downloads (ad number, else request number). */
  function packName(req) { return 'Scrutiny_' + String((req.ad && req.ad.number) || req.reqNo || req.id).replace(/[^\w-]+/g, '_'); }

  /** The ZIP: every applicant's CV (placeholder PDFs — files aren't stored in the prototype) + the decision sheet. */
  function scrutinyPack(req) {
    const stem = packName(req);
    const cvs = allApplicants(req).map(({ app, post }) => ({
      name: 'CVs/' + (app.cvFile || cvFileName(app)),
      data: OFF().placeholderPdf([app.applicantName || 'Applicant', 'Application ' + (app.id || '') + ' · ' + H.postLabel(req, post.id),
        'Placeholder CV — the prototype does not store uploaded files.'])
    }));
    return { name: stem + '.zip', files: cvs.concat([{ name: stem + '.csv', data: scrutinySheet(req) }]) };
  }

  /** Reads an uploaded sheet → a plan (not applied yet) the PI confirms. */
  function planSheet(req, text) {
    const sheet = OFF().readSheet(text, ['Application ID', 'Decision']);
    const rows = sheet.records.map((o) => [o['application id'], o.decision, o.reason]);
    const iId = 0; const iDec = 1; const iRea = 2;
    const plan = { changes: [], unknown: 0, unchanged: 0, locked: 0, bad: 0, ok: sheet.ok };
    if (!plan.ok) return plan;
    const byId = {};
    allApplicants(req).forEach((x) => { byId[x.app.id] = x; });
    rows.forEach((r) => {
      const x = byId[(r[iId] || '').trim()];
      if (!x) { plan.unknown++; return; }
      const raw = (r[iDec] || '').trim().toLowerCase();
      const pi = !raw ? '' : /^short/.test(raw) ? 'shortlist' : /^not|^reject/.test(raw) ? 'reject' : null;
      if (pi === null) { plan.bad++; return; }
      if (!isEligible(x.app, x.post)) { plan.locked++; return; }
      const cur = decisionOf(req, x.app.id);
      const reason = pi === 'reject' ? ((r[iRea] || '').trim() || 'Did not meet requirements') : '';
      if ((cur.pi || '') === pi && (cur.reason || '') === reason) { plan.unchanged++; return; }
      const known = NOT_SHORTLISTED_REASONS.indexOf(reason) !== -1;
      plan.changes.push({ appId: x.app.id, name: x.app.applicantName, pi, reason: pi === 'reject' ? (known ? reason : 'Other') : '', note: pi === 'reject' && !known ? reason : '' });
    });
    const dl = req.scrutiny && req.scrutiny.downloadedCount;
    plan.newSince = dl != null && allApplicants(req).length > dl ? allApplicants(req).length - dl : 0;
    return plan;
  }

  function applySheet(req, plan) {
    const sc = Object.assign({ decisions: {} }, clone(req.scrutiny));
    plan.changes.forEach((c) => { sc.decisions[c.appId] = Object.assign({}, sc.decisions[c.appId], { pi: c.pi, reason: c.reason, note: c.note }); });
    return save(Object.assign({}, req, { scrutiny: sc }), 'Decisions uploaded from sheet (' + plan.changes.length + ' changed)');
  }

  function markDownloaded(req) {
    return save(Object.assign({}, req, { scrutiny: Object.assign({}, req.scrutiny, { downloadedAt: nowStamp(), downloadedCount: allApplicants(req).length }) }));
  }

  /* ---------- prototype: sample applicants ---------- */
  const SAMPLE_NAMES = ['Priya Nair', 'Rohan Kulkarni', 'Ananya Iyer', 'Siddharth Rao', 'Meghna Desai', 'Arjun Menon', 'Kavya Shetty', 'Nikhil Joshi', 'Tanvi Patil', 'Aditya Bhat', 'Sneha Pillai', 'Varun Gokhale'];
  function sampleApplicants(req) {
    let n = 0; let nameAt = (S().list('applications') || []).filter((a) => a.sample).length % SAMPLE_NAMES.length;
    const live = (req.posts || []).filter((p) => !p.withdrawn);
    const made = [];
    live.forEach((post, pi) => {
      const posting = postingFor(req, post.id);
      if (!posting) return;
      const e = post.eligibility || {};
      const need = Math.max(0, H.DEGREES.indexOf(e.degree || "Bachelor's"));
      const disc = (e.disciplines || []).filter((d) => d && d !== 'Any discipline');
      const okDisc = disc[0] || 'Industrial Design';
      const years = Number(e.experience) || 0;
      // 6 per post: 4 eligible, then one under the degree line and one under the experience line.
      const shapes = [
        { deg: need, disc: okDisc, yrs: years + 1 }, { deg: Math.min(need + 1, 3), disc: disc[1] || okDisc, yrs: years + 2 },
        { deg: need, disc: okDisc, yrs: years }, { deg: need, disc: disc.length ? okDisc : 'Computer Science', yrs: years + 3 },
        { deg: Math.max(need - 1, 0), disc: okDisc, yrs: years + 1 }, { deg: need, disc: okDisc, yrs: Math.max(years - 1, 0), under: years > 0 }
      ];
      shapes.forEach((sh, i) => {
        const name = SAMPLE_NAMES[(nameAt++) % SAMPLE_NAMES.length];
        const app = {
          id: 'app-s' + Date.now().toString(36).slice(-4) + (n++),
          sample: true, postingId: posting.id, postingCode: posting.empCode, designation: posting.designation,
          projectTitle: posting.projectTitle, projectCode: posting.projectCode, pi: posting.pi, piCode: posting.piCode,
          status: 'Submitted', statusLabel: 'Submitted', applicantName: name,
          email: name.toLowerCase().replace(/\s+/g, '.') + '@example.com', phone: '98' + String(20000000 + Math.floor(Math.random() * 7e7)),
          degree: H.DEGREES[sh.deg], discipline: sh.disc, years: sh.under ? years - 1 : sh.yrs,
          qualification: H.DEGREES[sh.deg] + ' in ' + sh.disc,
          experience: (sh.yrs ? sh.yrs + ' years' : 'Fresher') + ' — ' + ['sensor prototyping', 'UX research', 'embedded firmware', 'data analysis', 'field studies', 'web development'][i],
          cvFile: '', submittedAt: nowStamp(), history: ['Application submitted (sample)']
        };
        app.cvFile = cvFileName(app);
        S().upsert('applications', app);
        made.push(app);
      });
      // Someone who applied to two posts gets tagged on both.
      if (pi === 1) {
        const first = made[0];
        const twin = Object.assign({}, first, { id: first.id + 'b', postingId: posting.id, postingCode: posting.empCode, designation: posting.designation });
        S().upsert('applications', twin);
        made.push(twin);
      }
    });
    let r = S().findById('hiringRequests', req.id);
    if (r.status === 'Closed' || r.status === 'Advertised') {
      r = save(Object.assign({}, r, { status: 'Scrutiny', statusLabel: 'Scrutiny', pendingWith: 'pi', scrutiny: Object.assign({ decisions: {} }, r.scrutiny, { openedAt: H.todayKey() }) }), 'Scrutiny opened');
    } else {
      r = save(r, 'Prototype tool: ' + made.length + ' sample applicants added');
    }
    return r;
  }

  /* ---------- prototype skips (2026-11-10, user: click-through Advertisement → Scrutiny → Selection) ---------- */
  /** Advertised → Scrutiny: deadline to yesterday; if nobody applied, add sample applicants. */
  function protoToScrutiny(req) {
    let r = H.simulateDeadlinePassed(req);
    if (r.status === 'Closed') r = sampleApplicants(r);
    return r;
  }
  /** Shortlist with Admin → Selection: Admin's document check passes every shortlisted applicant. */
  function protoSkipAdminCheck(req) {
    const ids = allApplicants(req).filter(({ app }) => decisionOf(req, app.id).pi === 'shortlist').map(({ app }) => app.id);
    const r = setDecisions(req, ids, { admin: 'verified', adminNote: 'Prototype tool: document check skipped' });
    return finishVerification(r);
  }

  /* ---------- selection committee ---------- */
  function hodFor(req) {
    const castHod = S().findRole('hod');
    if (castHod && (!req.dept || castHod.dept === req.dept)) return { name: castHod.name, dept: castHod.dept };
    const dir = (MyIITB.FACULTY_DIRECTORY || []).find((f) => f.dept === req.dept && (f.extraRoles || []).some((r) => /head/i.test(r)));
    return dir ? { name: dir.name, dept: dir.dept, code: dir.code } : { name: 'Head, ' + (req.dept || 'Department'), dept: req.dept };
  }

  function needsExternal(req) {
    const p = S().findById('projects', req.projectId);
    return H.needsPriorApproval(p);
  }
  function isBrns(req) {
    const p = S().findById('projects', req.projectId) || {};
    return /\bBRNS\b/i.test((p.agency || '') + ' ' + (p.clientName || ''));
  }

  function blankSelection(req) {
    const hod = hodFor(req);
    const slots = [
      { key: 'chair', label: 'Chairman', who: 'Head of the Department', auto: true, people: [{ name: hod.name, dept: hod.dept, code: hod.code || '', status: 'auto' }] },
      { key: 'pi', label: 'Member', who: 'PI', auto: true, people: [{ name: req.pi, dept: req.dept, code: req.piCode, status: 'auto' }] },
      { key: 'same', label: 'Member', who: 'Expert from the same academic unit', required: true, people: [] },
      { key: 'related', label: 'Member', who: 'Expert from a related academic unit', required: true, people: [] }
    ];
    if (needsExternal(req)) slots.push({ key: 'external', label: 'Member', who: 'External expert from outside IITB', required: true, external: true, brns: isBrns(req), people: [] });
    return { slots, testDate: '', noTest: req.type === 'adhoc', interviewDates: [], candidates: req.type === 'adhoc' ? adhocCandidates(req) : [] };
  }

  function adhocCandidates(req) {
    const out = [];
    // Only as many as the post's count — the request form keeps extra rows when the count is lowered.
    (req.posts || []).forEach((p) => (p.candidates || []).slice(0, Number(p.count) || 1).forEach((c, i) => {
      if (c.name) out.push(newCandidate({ postId: p.id, name: c.name, cv: c.cv, source: 'adhoc', grade: p.grade, key: p.id + '-' + i }));
    }));
    return out;
  }

  function newCandidate(o) {
    return {
      id: 'cand-' + (o.appId || o.key || Math.random().toString(36).slice(2, 8)), postId: o.postId, name: o.name, appId: o.appId || null,
      source: o.source, cv: o.cv || '', test: '', testRemark: '', outcome: '', reason: '', reasonNote: '', remarks: '',
      recGrade: o.grade || '', recSalary: '', academicConfirmed: false
    };
  }

  /** Selection block, building it on first open (older records / Adhoc). */
  function selectionOf(req) {
    if (req.selection && req.selection.slots) {
      const sel = clone(req.selection);
      if (req.type === 'adhoc' && !(sel.candidates || []).length) sel.candidates = adhocCandidates(req);
      return sel;
    }
    return Object.assign(blankSelection(req), req.selection || {});
  }

  function slotStatus(slot) {
    if (slot.auto) return { key: 'filled', label: 'Filled' };
    const ppl = slot.people || [];
    if (ppl.some((p) => p.status === 'acknowledged' || p.status === 'accepted')) return { key: 'filled', label: 'Filled (acknowledged)' };
    if (ppl.some((p) => p.status === 'confirmed')) return { key: 'filled', label: 'Filled (confirmed offline)' };
    if (ppl.some((p) => p.status === 'nominated')) return { key: 'filled', label: 'Filled (no response yet)' };
    if (ppl.some((p) => p.status === 'invited')) return { key: 'waiting', label: 'Waiting on invites' };
    return { key: 'open', label: 'Open' };
  }
  function slotMember(slot) {
    const ppl = slot.people || [];
    return ppl.find((p) => ['auto', 'acknowledged', 'accepted', 'confirmed', 'nominated'].indexOf(p.status) !== -1) || null;
  }
  function members(sel) {
    return (sel.slots || []).map((s) => ({ slot: s, person: slotMember(s) })).filter((m) => m.person);
  }
  function committeeComplete(sel) { return (sel.slots || []).every((s) => slotStatus(s).key === 'filled'); }

  function saveSelection(req, sel, line) { return save(Object.assign({}, req, { selection: sel }), line); }

  function fillSlot(req, slotKey, method, people) {
    const sel = selectionOf(req);
    const slot = sel.slots.find((s) => s.key === slotKey);
    if (!slot || slot.auto) return req;
    const status = method === 'nominate' ? 'nominated' : method === 'invite' ? 'invited' : 'confirmed';
    slot.method = method;
    slot.people = people.map((p) => Object.assign({}, p, { status }));
    const r = saveSelection(req, sel, (method === 'nominate' ? 'Nominated ' : method === 'invite' ? 'Invited ' : 'Confirmed offline: ') + people.map((p) => p.name).join(', ') + ' (' + slot.who + ')');
    return r;
  }

  /** A member's reply (prototype: the PI clicks on their behalf). */
  function memberReply(req, slotKey, idx, reply) {
    const sel = selectionOf(req);
    const slot = sel.slots.find((s) => s.key === slotKey);
    if (!slot || !slot.people[idx]) return req;
    const p = slot.people[idx];
    let line;
    if (reply === 'acknowledge') { p.status = 'acknowledged'; line = p.name + ' acknowledged'; }
    else if (reply === 'decline') {
      p.status = 'declined'; line = p.name + ' declined — slot reopened';
      remind(req, { forRole: 'pi', forPiCode: req.piCode, title: 'Committee member declined', desc: p.name + ' · ' + slot.who + ' — pick someone else', kind: 'hiring-committee', action: 'review' });
      slot.people = [];
    } else if (reply === 'accept') {
      slot.people.forEach((x, i) => { x.status = i === idx ? 'accepted' : (x.status === 'invited' ? 'closed' : x.status); });
      line = p.name + ' accepted (' + slot.who + '); other invitations closed';
    }
    return saveSelection(req, sel, line);
  }

  function clearSlot(req, slotKey) {
    const sel = selectionOf(req);
    const slot = sel.slots.find((s) => s.key === slotKey);
    if (slot && !slot.auto) { slot.people = []; slot.method = ''; }
    return saveSelection(req, sel, 'Committee slot cleared (' + (slot ? slot.who : '') + ')');
  }

  /** Candidates who reach the interview (passed the test, or no test). */
  function interviewees(sel) {
    return (sel.candidates || []).filter((c) => sel.noTest || c.test === 'pass');
  }

  function selectionProblems(req) {
    const sel = selectionOf(req);
    const out = [];
    (sel.slots || []).forEach((s) => { if (slotStatus(s).key !== 'filled') out.push('Fill the committee slot: ' + s.who + '.'); });
    if (!sel.noTest && !sel.testDate) out.push('Set the skill test date, or mark that there is no skill test.');
    if (!(sel.interviewDates || []).filter(Boolean).length) out.push('Set at least one interview date.');
    if (!sel.noTest) (sel.candidates || []).forEach((c) => { if (!c.test) out.push('Record the skill test result for ' + c.name + '.'); });
    interviewees(sel).forEach((c) => {
      if (!c.outcome) out.push('Record the outcome for ' + c.name + '.');
      if (c.outcome === 'not-selected' && (!c.reason || (c.reason === 'Other' && !String(c.reasonNote || '').trim()))) out.push('Give the reason ' + c.name + ' was not selected.');
      if (c.outcome === 'selected' && (!c.recGrade || !Number(c.recSalary))) out.push('Set the recommended designation and salary for ' + c.name + '.');
    });
    (req.posts || []).filter((p) => !p.withdrawn).forEach((p) => {
      const n = (sel.candidates || []).filter((c) => c.postId === p.id && c.outcome === 'selected').length;
      if (n > (Number(p.count) || 1)) out.push(H.postLabel(req, p.id) + ' has ' + (Number(p.count) || 1) + ' position' + ((Number(p.count) || 1) === 1 ? '' : 's') + ' but ' + n + ' are selected.');
    });
    return out;
  }

  /** Salary sanity: outside the designation's range (placeholder figures) → a warning, not a block. */
  function salaryWarning(c, allowances) {
    if (!c.recGrade || !Number(c.recSalary)) return '';
    const m = H.monthlyRange(c.recGrade, allowances);
    const v = Number(c.recSalary);
    if (v < m.min || v > m.max) return 'Outside the ' + H.inrRange(m) + ' range for this designation (placeholder figures) — the committee can still recommend it.';
    return '';
  }

  /* ---------- report + sign-off ---------- */
  function generateReport(req) {
    const sel = selectionOf(req);
    const att = {};
    const signoffs = {};
    members(sel).forEach(({ slot }) => {
      att[slot.key] = {};
      (sel.interviewDates || []).filter(Boolean).forEach((d) => { att[slot.key][d] = true; });
      signoffs[slot.key] = { status: 'pending' };
    });
    const r = save(Object.assign({}, req, {
      status: 'Awaiting sign-off', statusLabel: 'Awaiting sign-off', pendingWith: 'pi',
      report: Object.assign({ compliance: {} }, req.report, { generatedAt: nowStamp(), attendance: att, signoffs: Object.assign(signoffs, (req.report && req.report.signoffs) || {}) })
    }), 'Selection report generated — waiting for committee sign-off');
    return r;
  }

  function reportOf(req) { return Object.assign({ attendance: {}, signoffs: {}, compliance: {} }, clone(req.report)); }

  function setAttendance(req, slotKey, date, present) {
    const rep = reportOf(req);
    rep.attendance[slotKey] = Object.assign({}, rep.attendance[slotKey], { [date]: !!present });
    return save(Object.assign({}, req, { report: rep }));
  }

  function signOff(req, slotKey, how, remark) {
    const rep = reportOf(req);
    const sel = selectionOf(req);
    const m = members(sel).find((x) => x.slot.key === slotKey);
    rep.signoffs[slotKey] = Object.assign({}, rep.signoffs[slotKey], { status: how, remark: remark || '', at: nowStamp() });
    const label = how === 'panel' ? 'approved on the panel screen' : how === 'device' ? 'approved on own device' : 'objected';
    return save(Object.assign({}, req, { report: rep }), (m ? m.person.name : 'A member') + ' ' + label + (remark ? ' — ' + remark : ''));
  }

  function respondToObjection(req, slotKey, text) {
    const rep = reportOf(req);
    rep.signoffs[slotKey] = Object.assign({}, rep.signoffs[slotKey], { response: text, respondedAt: nowStamp() });
    return save(Object.assign({}, req, { report: rep }), 'PI responded to an objection');
  }

  function setCompliance(req, patch) {
    const rep = reportOf(req);
    rep.compliance = Object.assign({}, rep.compliance, patch);
    return save(Object.assign({}, req, { report: rep }));
  }

  function confirmAcademic(req, candId) {
    const sel = selectionOf(req);
    const c = (sel.candidates || []).find((x) => x.id === candId);
    if (c) c.academicConfirmed = true;
    return saveSelection(req, sel, (c ? c.name : 'Candidate') + ' confirmed they aren\'t registered in any academic programme');
  }

  /** Adhoc compliance checklist rows: {key, label, ok, detail}. Funds come from the request's budget check. */
  function complianceRows(req) {
    const sel = selectionOf(req);
    const rep = reportOf(req);
    const ev = H.evaluate(req);
    const b = ev.budget || {};
    const neg = !!(b.salaryNegative || b.overallNegative);
    const selected = (sel.candidates || []).filter((c) => c.outcome === 'selected');
    const rows = [
      { key: 'funds', label: 'Salary head and overall project balance cover the salary to the end of tenure', ok: !neg || !!String(rep.compliance.fundsRemark || '').trim(), auto: true,
        detail: neg ? 'Balance after these posts: salary head ' + H.inr(b.afterRequest) + ', overall ' + H.inr(b.overallAfter) + '. Add remarks on the funds position.' : 'Covered — salary head ' + H.inr(b.afterRequest) + ' and overall ' + H.inr(b.overallAfter) + ' left after these posts.', needsRemark: neg },
      { key: 'academic', label: 'Candidate confirmed they aren\'t registered in any academic programme, at IIT Bombay or elsewhere', ok: selected.length > 0 && selected.every((c) => c.academicConfirmed), people: selected },
      { key: 'special', label: 'Special approval for the designation or salary attached, if any', ok: rep.compliance.special === 'not-needed' || (rep.compliance.special === 'attached' && !!rep.compliance.specialFile) }
    ];
    const p = ev.project;
    if (H.needsPriorApproval(p)) rows.push({ key: 'prior', label: 'CSIR / BRNS prior approval attached', ok: !!req.priorApproval, detail: req.priorApproval ? 'Attached with the request: ' + req.priorApproval : 'Missing — attach it on the hiring request.' });
    return rows;
  }

  function reportProblems(req) {
    const sel = selectionOf(req);
    const rep = reportOf(req);
    const out = [];
    members(sel).forEach(({ slot, person }) => {
      const s = (rep.signoffs[slot.key] || {}).status || 'pending';
      if (s === 'pending') out.push(person.name + ' hasn\'t signed off yet.');
    });
    if (req.type === 'adhoc') complianceRows(req).forEach((c) => { if (!c.ok) out.push('Compliance: ' + c.label + '.'); });
    return out;
  }

  function hasObjection(req) {
    const rep = reportOf(req);
    return Object.keys(rep.signoffs).some((k) => rep.signoffs[k].status === 'objected');
  }

  /** Report → Admin. Adhoc gets the IRCC reference number; interviewees hear "results expected by". */
  function submitReport(req) {
    const today = H.todayKey();
    const expected = addWorkingDays(today, 7);
    let irccRef = (req.report && req.report.irccRef) || '';
    if (req.type === 'adhoc' && !irccRef) {
      const n = (S().list('hiringRequests') || []).filter((r) => r.report && r.report.irccRef).length + 1;
      irccRef = 'DRD/AO/Selc.Rep/' + String(n).padStart(3, '0') + '/' + financialYear(today);
    }
    const objection = hasObjection(req);
    const rep = Object.assign(reportOf(req), { submittedAt: nowStamp(), submittedBy: actor().name, irccRef, expectedOfferDate: expected, objection });
    const r = save(Object.assign({}, req, { status: 'Report with Admin', statusLabel: 'Report with Admin', pendingWith: 'admin', report: rep }),
      'Selection report submitted to Admin' + (irccRef ? ' — ' + irccRef : '') + (objection ? ' (objection raised)' : ''));
    remind(r, { forRole: 'admin', title: 'Selection report to verify' + (objection ? ' — objection raised' : ''), desc: (irccRef || r.reqNo || '') + ' · ' + r.projectCode + ' · ' + r.pi, kind: 'hiring-report', action: 'review' });
    // "Interview complete; results expected by [date]" for every interviewee who applied through the portal.
    const sel = selectionOf(r);
    interviewees(sel).forEach((c) => {
      if (!c.appId) return;
      const app = S().findById('applications', c.appId);
      if (!app) return;
      S().upsert('applications', Object.assign({}, app, { status: 'In assessment', statusLabel: 'Interview complete', history: (app.history || []).concat(['Interview complete — results expected by ' + H.fmtKey(expected)]) }));
      if (!app.sample) S().addReminder({ forRole: 'candidate', staffId: app.postingId, title: 'Interview complete', desc: 'Results expected by ' + H.fmtKey(expected), kind: 'application-update', action: 'view' });
    });
    return r;
  }

  /** Delegated staff can prepare everything; the PI submits. */
  function askPiToSubmit(req) {
    const r = save(Object.assign({}, req, { report: Object.assign(reportOf(req), { askedPiAt: nowStamp() }) }), 'Asked the PI to submit the report');
    remind(r, { forRole: 'pi', forPiCode: r.piCode, title: 'Submit the selection report', desc: r.projectCode + ' · prepared by ' + actor().name, kind: 'hiring-report', action: 'review' });
    return r;
  }

  Object.assign(H, {
    NOT_SHORTLISTED_REASONS, NOT_SELECTED_REASONS,
    postingFor, applicantsFor, allApplicants, degreeOf, eligibilityFlags, isEligible, alsoApplied,
    decisionOf, piDecision, scrutinyCounts, setDecision, setDecisions, scrutinyProblems,
    sendScrutinyToPi, returnScrutiny, submitShortlist, verificationProblems, finishVerification,
    scrutinySheet, scrutinyPack, packName, planSheet, applySheet, markDownloaded, cvFileName, sampleApplicants, protoToScrutiny, protoSkipAdminCheck,
    selectionOf, slotStatus, slotMember, members, committeeComplete, fillSlot, memberReply, clearSlot,
    saveSelection, interviewees, selectionProblems, salaryWarning, needsExternal,
    generateReport, reportOf, setAttendance, signOff, respondToObjection, setCompliance, confirmAcademic,
    complianceRows, reportProblems, hasObjection, submitReport, askPiToSubmit, addWorkingDays
  });
})(window);
