/**
 * Prototype V3 — hireRequest.js (2026-11-10)
 * Hiring request window: drona/hiring/request/. Spec: "MyIITB Hiring – Updated PI Pages Spec".
 * One column, no side panel, no collapsing sections. Order:
 *   1 Project + hiring type · 2 Posts table (invoice style) · 3 Per-post details ·
 *   4 Application settings (Regular) · 5 Budget summary · 6 Submit
 * Modes: edit (Draft, PI / Co-PI / delegate) · view · approve (PI on a delegate's request) · admin.
 * Engine (costs, MOU limits, budget, actions): js/hiringEngine.js.
 */
(function (global) {
  'use strict';
  const MyIITB = global.MyIITB;
  const H = MyIITB.Hiring;
  const State = MyIITB.State;
  const UI = MyIITB.UI;
  const esc = (s) => UI.escapeHtml(s == null ? '' : String(s));

  let req = null;          // working copy
  let persisted = false;   // saved at least once
  let touched = false;     // a field was filled — the draft band shows its buttons (2026-11-23)
  let mode = 'edit';
  let showErrors = false;
  let saveTimer = null;
  let savedAt = '';
  let entry = 'hr';
  let topUpOpen = false;   // "Request additional budget" panel revealed inline        // 'project' | 'hr' — breadcrumb + back

  function $(id) { return document.getElementById(id); }
  function session() { return State.getSession() || {}; }
  function role() { return session().role || ''; }

  /* ---------- who may do what ---------- */
  function myProjects() {
    const s = session();
    const del = H.sessionDelegateOf();
    const all = State.list('projects') || [];
    const mine = all.filter((p) => {
      if (del) return p.piCode === del.code;
      if (s.role === 'pi' || s.role === 'copi') return p.piCode === s.code || (p.coPiInvites || []).some((c) => c.code === s.code && c.status === 'accepted');
      return false;
    });
    return mine.filter((p) => p.status === 'active' || p.status === 'claim-funds');
  }
  function canDraft() {
    return role() === 'pi' || role() === 'copi' || !!H.sessionDelegateOf();
  }
  function canDraftFor(r) {
    if (!r) return canDraft();
    const s = session();
    const del = H.sessionDelegateOf();
    if (del) return del.code === r.piCode;
    if (s.role === 'pi' || s.role === 'copi') {
      if (r.piCode === s.code) return true;
      const p = State.findById('projects', r.projectId);
      return !!(p && (p.coPiInvites || []).some((c) => c.code === s.code && c.status === 'accepted'));
    }
    return false;
  }
  function isDelegate() { return !!H.sessionDelegateOf(); }
  function canApprove(r) {
    return r && r.status === 'Awaiting PI approval' && (role() === 'pi' || role() === 'copi') && canDraftFor(r);
  }

  /* ---------- save ---------- */
  function scheduleSave() {
    if (mode !== 'edit') return;
    if (!touched) { touched = true; paintSaveBar(); }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 600);
  }
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    if (mode !== 'edit' || !req) return;
    const first = !persisted;
    req = H.save(req, first ? 'Draft started' : null);
    persisted = true;
    savedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    if (first) {
      const url = new URL(location.href);
      url.searchParams.set('id', req.id);
      url.searchParams.delete('project');
      history.replaceState(null, '', url.toString());
    }
    if (first) paintSaveBar(); // Delete draft appears once there is a draft to delete
  }

  /* ---------- small renderers ---------- */
  function field(label, inner, opts) {
    const o = opts || {};
    return `<div class="form-field"${o.attrs || ''}>
      <label${o.for ? ' for="' + o.for + '"' : ''}>${esc(label)}${o.req ? '<span class="req-mark">*</span>' : ''}</label>
      ${inner}
      ${o.hint ? '<span class="hint">' + o.hint + '</span>' : ''}
    </div>`;
  }
  function qa(label, value) {
    const empty = value == null || value === '';
    return `<div class="detail-field view-field-full"><p class="d-label">${esc(label)}</p><p class="d-value${empty ? ' is-empty' : ''}">${esc(empty ? '—' : value)}</p></div>`;
  }
  function options(list, selected) {
    return list.map((o) => {
      const v = typeof o === 'object' ? o.value : o;
      const t = typeof o === 'object' ? o.label : o;
      const dis = typeof o === 'object' && o.disabled ? ' disabled' : '';
      return `<option value="${esc(v)}"${String(v) === String(selected) ? ' selected' : ''}${dis}>${esc(t)}</option>`;
    }).join('');
  }
  function project() { return req ? State.findById('projects', req.projectId) : null; }

  /* ---------- sections ---------- */
  function crumbsHtml() {
    const p = project();
    const s = session();
    const home = s.home || MyIITB.ROOT + 'home/pi/';
    const faculty = `<a href="${esc(home)}">${isDelegate() ? 'Staff' : 'Faculty'}</a>`;
    if (entry === 'project' && p) {
      return `<nav class="hire-crumbs" aria-label="Breadcrumb">${faculty}<span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=projects">Projects</a><span class="sep">›</span><a href="#" data-open-project>${esc(p.title)}</a><span class="sep">›</span>Hire new staff</nav>`;
    }
    return `<nav class="hire-crumbs" aria-label="Breadcrumb">${faculty}<span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=team">Human Resources</a><span class="sep">›</span>Hire new staff</nav>`;
  }

  /** Status, days pending and any offer hold sit together under the title (UI rules 11, 13). */
  function headHtml() {
    const no = req.reqNo ? `<span class="detail-code-pill">${esc(req.reqNo)}</span>` : '';
    const wait = persisted ? State.waitingInfo('hiring', req) : null;
    const badge = !persisted ? '' : wait ? UI.waitingBadge(wait, { inline: true }) : UI.statusBadge(H.badgeKey(req), req.statusLabel || req.status);
    const hold = persisted ? H.holdLineHtml(req) : '';
    // "Hire new staff" is the band heading now (2026-11-24, user); the request number stays here.
    return `${no ? `<div class="hire-head">${no}</div>` : ''}
      ${badge || hold ? `<div class="hire-status-line">${badge}${hold}</div>` : ''}`;
  }

  /* Sticky Save at the top right + autosave + Delete draft (UI rule 5). Lives in the page shell (#hrSaveBar). */
  function paintSaveBar() {
    const bar = $('hrSaveBar');
    if (!bar) return;
    // The band names the action on the left, always (2026-11-24, user); the draft buttons come once a field is filled.
    const title = '<h1 class="form-band-title">Hire new staff</h1>';
    bar.hidden = false;
    if (mode !== 'edit' || (!persisted && !touched)) { bar.innerHTML = title; return; }
    const canDel = persisted ? H.canDeleteDraft(req) : true;
    // Delete draft deletes at once — no confirm step (user, 2026-11-20).
    bar.innerHTML = title + `<div class="form-savebar-inner">
          ${canDel ? '<button class="btn-outline" type="button" data-bar="delete">Delete draft</button>' : ''}
          <button class="btn-primary" type="button" data-bar="save">${persisted && !canDel ? 'Save' : 'Save draft'}</button></div>`;
  }

  function noticesHtml(ev) {
    let html = '';
    if (req.returnComment && req.status === 'Draft') {
      const c = req.returnComment;
      html += `<div class="notice-line warn"><span class="nl-text">Returned by ${esc(c.by)}${c.role === 'admin' ? ' (Admin)' : ' (PI)'} · ${esc(c.at)}: ${esc(c.text)}</span></div>`;
    }
    if (req.status === 'Awaiting PI approval') {
      html += `<div class="notice-line"><span class="nl-text">${canApprove(req)
        ? esc((req.createdBy && req.createdBy.name) || 'Your delegate') + ' prepared this request. Approve and submit it to Admin, or return it with a comment.'
        : 'Sent to ' + esc(req.pi) + ' for approval.'}</span></div>`;
    }
    if (req.status === 'Submitted' || req.status === 'With Admin') {
      html += `<div class="notice-line"><span class="nl-text">${req.type === 'adhoc'
        ? 'Submitted to Admin on ' + esc(req.submittedAt || '') + '. Adhoc requests now open the Selection window on submit — resubmit this one to open it.'
        : (req.status === 'With Admin' ? 'Admin is preparing the advertisement.' : 'Submitted to Admin on ' + esc(req.submittedAt || '') + '. Admin prepares and publishes the advertisement.')}</span></div>`;
      if (role() !== 'admin') html += adminContactHtml();
    }
    if (['Advertised', 'Closed', 'Withdrawn'].indexOf(req.status) !== -1) {
      html += `<div class="notice-line"><span class="nl-text">Advertisement ${esc((req.ad && req.ad.number) || '')} is ${esc(req.status.toLowerCase())}.</span><span class="nl-action"><a href="${MyIITB.ROOT}drona/hiring/advertisement/?id=${encodeURIComponent(req.id)}">Open advertisement</a></span></div>`;
    }
    // Phase 2 stages: point at the window the request is in now.
    const stage = { 'Scrutiny': 'Scrutiny is open', 'Shortlist with Admin': 'The shortlist is with Admin for document checks',
      'Selection': 'The Selection window is open', 'Awaiting sign-off': 'The selection report is waiting for sign-off',
      'Report with Admin': 'The selection report is with Admin for verification' }[req.status];
    if (stage) {
      html += `<div class="notice-line"><span class="nl-text">${esc(stage)}.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open</a></span></div>`;
    }
    return html;
  }

  /** Rule 10: the people on this request carry landline + mobile (placeholders). */
  function adminContactHtml() {
    const a = State.findRole && State.findRole('admin');
    const name = (a && a.name) || 'Admin Desk';
    return `<div class="hire-people"><div class="hire-person"><p class="d-label">Admin dealing staff</p>${UI.personContactHtml(name, { role: 'admin' })}</div></div>`;
  }
  function piContactHtml() {
    return `<div class="hire-person"><p class="d-label">PI</p>${UI.personContactHtml(req.pi, { code: req.piCode })}</div>`;
  }

  function projectCardHtml(ev) {
    const p = ev.project;
    const editable = mode === 'edit';
    let projectField;
    if (editable && !req.projectLocked) {
      const list = myProjects();
      projectField = field('Project', `<select class="field-select" id="hrProject" data-act="project" data-errkey="project">
        <option value="">Select a project</option>${options(list.map((x) => {
          const why = H.projectBlock(x, req.type);
          return { value: x.id || x.code, label: x.code + ' — ' + x.title + (why ? ' (' + shortReason(x) + ')' : ''), disabled: !!why && (x.id || x.code) !== req.projectId };
        }), req.projectId)}</select>`,
        { req: true, for: 'hrProject', hint: (isDelegate() ? 'Projects of ' + esc(H.sessionDelegateOf().name) + ' — you are drafting on their behalf. ' : '') + 'Only projects with a signed MOU that has a project-staff clause, salary budget left and enough time to run can be picked.' });
    } else {
      projectField = editable
        ? field('Project', `<input class="field-input" type="text" value="${esc(p ? p.code + ' — ' + p.title : '—')}" disabled>`, { hint: 'Locked — opened from the project.' })
        : qa('Project', p ? p.code + ' — ' + p.title : req.projectCode);
    }
    const typeField = editable
      ? field('Hiring type', `<div class="toggle-group" id="hrType">
          <button class="toggle-btn${req.type === 'regular' ? ' active' : ''}" type="button" data-type="regular">Regular</button>
          <button class="toggle-btn${req.type === 'adhoc' ? ' active' : ''}" type="button" data-type="adhoc">Adhoc (89 days)</button>
        </div>`, { req: true, hint: req.type === 'adhoc' ? 'No advertisement — you name the candidate for each position.' : 'Admin prepares and publishes the advertisement from this request.' })
      : qa('Hiring type', req.type === 'adhoc' ? 'Adhoc (89 days)' : 'Regular');
    const norms = p ? `<p class="readonly-line">Norms: <strong>${esc(H.normsLabel(p))}</strong> · applied from the project${p.endDate ? ' · project ends <strong>' + esc(p.endDate) + '</strong>' : ''}</p>` : '';
    const mou = p ? H.linkedMou(p) : null;
    const clause = p ? H.hiringClause(p) : null;
    const clauseLine = mou && clause
      ? `<p class="readonly-line">MOU <strong>${esc(mou.code)}</strong> (${esc(mou.statusLabel || mou.status)}) · staff clause allows <strong>${esc(clause.map((c) => c.allowed + ' × ' + (c.title || c.grade)).join(', '))}</strong></p>`
      : '';
    const block = ev.block ? `<div class="form-errors" style="margin:0 0 var(--space-3);"><strong>No posting allowed</strong>${esc(ev.block)}</div>` : '';
    const people = editable || !req.pi ? '' : `<div class="hire-people">${piContactHtml()}</div>`;
    return `<div class="hire-block">
      <div class="hire-two-grid">${projectField}${typeField}</div>
      ${norms}${clauseLine}${block}${people}
    </div>`;
  }

  /** Short tag for a disabled project option. */
  function shortReason(p) {
    const m = H.linkedMou(p);
    if (!m) return 'no MOU';
    if (!/active/i.test(m.status || '')) return 'MOU not signed';
    if (!H.hiringClause(p)) return 'no staff clause in MOU';
    const why = H.hiringGate(p);
    if (why) return 'no salary budget';
    return 'ends too soon';
  }

  function designationOptions(p, post) {
    const limits = p && H.hiringClause(p);
    const list = H.DESIGNATIONS.filter((d) => {
      if (req.type === 'adhoc' && d.regularOnly && d.grade !== post.grade) return false;
      if (limits && !limits.some((l) => l.grade === d.grade) && d.grade !== post.grade) return false;
      return true;
    });
    return '<option value="">Select post</option>' + options(list.map((d) => ({ value: d.grade, label: d.title + ' (' + d.grade + ')' })), post.grade);
  }

  /** General job description — one for every post (2026-11-10, user). Regular only; Adhoc names candidates instead. */
  function jdBlockHtml(ev) {
    if (req.type === 'adhoc') return '';
    const editable = mode === 'edit' && !ev.block;
    const multi = H.multiDesignation(req);
    const inner = editable
      ? field('Job description', `<textarea class="field-textarea" rows="4" data-root="jobDescription" data-errkey="jd" placeholder="What the project needs and what the people hired will do — appears in the advertisement">${esc(req.jobDescription)}</textarea>`,
        { req: true, hint: multi ? 'Common to every post. Add what differs per designation under each post below.' : '' })
      : qa('Job description', req.jobDescription || ((req.posts || [])[0] || {}).jobDescription);
    return `<div class="hire-block">${inner}</div>`;
  }

  /** One row per post; its qualifications sit in a line right under it. A dashed row at the end adds the next post (FSA pattern). */
  function postsCardHtml(ev) {
    const p = ev.project;
    const editable = mode === 'edit' && !ev.block;
    const allow = req.allowances || [];
    const cols = editable ? 6 : 5;
    const multi = H.multiDesignation(req);
    const rows = (req.posts || []).map((post, idx) => {
      const d = H.designation(post.grade);
      const m = d ? H.monthlyRange(post.grade, allow) : null;
      const cost = d ? H.postCost(post, req.type, allow) : null;
      const issues = (ev.rows[post.id] || []);
      const durationCell = req.type === 'adhoc'
        ? (editable ? `<select class="field-select" disabled><option>89 days (fixed)</option></select>` : '89 days')
        : (editable
          ? `<select class="field-select" data-post="${esc(post.id)}" data-k="months">${options(H.REGULAR_DURATIONS.map((x) => ({
              value: x.months,
              label: x.label + (p && !H.durationFits(p, x.months, 'regular') ? ' — past project end' : ''),
              disabled: p && !H.durationFits(p, x.months, 'regular') && Number(post.months) !== x.months
            })), post.months)}</select>`
          : esc(H.durationLabel(post, req.type)));
      const countCell = editable
        ? `<select class="field-select" data-post="${esc(post.id)}" data-k="count">${options(Array.from({ length: H.MAX_COUNT }, (_, i) => i + 1), post.count)}</select>`
        : esc(post.count);
      const postCell = editable
        ? `<select class="field-select" data-post="${esc(post.id)}" data-k="grade" data-errkey="grade-${esc(post.id)}" aria-label="Post ${idx + 1} designation">${designationOptions(p, post)}</select>`
        : esc(d ? d.title + ' (' + d.grade + ')' : '—') + (post.withdrawn ? ' · withdrawn' : '');
      const remove = editable && req.posts.length > 1
        ? `<button class="hire-row-remove" type="button" data-remove-post="${esc(post.id)}" aria-label="Remove post ${idx + 1}">Remove</button>` : '';
      // Warnings sit in a line right under the row that causes them: red = can't be requested, yellow = held (Proceed anyway).
      const blockers = issues.filter((i) => i.level === 'block');
      const holds = issues.filter((i) => i.level !== 'block');
      const warn = (blockers.length ? `<tr class="hire-row-warn"><td colspan="${cols}">${blockers.map((i) => esc(i.text)).join('<br>')}</td></tr>` : '') +
        (holds.length ? `<tr class="hire-row-warn is-hold"><td colspan="${cols}">${holds.map((i) => esc(i.text) + ' ' + esc(i.hold || '')).join('<br>')}</td></tr>` : '');
      return `<tr class="hire-row has-details${issues.length ? ' has-warn' : ''}">
        <td class="hire-col-post">${postCell}</td>
        <td class="hire-col-duration">${durationCell}</td>
        <td class="hire-col-count">${countCell}</td>
        <td class="num">${m ? esc(H.inrRange(m)) : '—'}</td>
        <td class="num">${cost ? esc(H.inrRange(cost)) : '—'}</td>
        ${editable ? `<td class="hire-col-remove">${remove}</td>` : ''}
      </tr>${warn}<tr class="hire-row-details"><td colspan="${cols}">${postDetailHtml(post, idx, editable, multi)}</td></tr>`;
    }).join('');
    const blank = editable
      ? `<tr class="hire-blank-row"><td class="hire-col-post"><select class="field-select" data-add-grade aria-label="Add another post">${designationOptions(p, { grade: '' }).replace('>Select post<', '>Add another post…<')}</select></td><td colspan="${cols - 1}" class="hire-blank-hint">Pick a designation to add the next post.</td></tr>`
      : '';
    const tot = ev.budget ? ev.budget.request : { min: 0, max: 0 };
    const allowances = p ? H.projectAllowances(p) : [];
    const allowHtml = allowances.length ? `<div class="hire-allowances"><span class="hire-allow-title">Allowances</span>${allowances.map((k) => {
      const a = H.ALLOWANCES[k];
      const on = allow.indexOf(k) !== -1;
      return editable
        ? `<label><input type="checkbox" data-allow="${k}"${on ? ' checked' : ''}> ${esc(a.label)} · ${Math.round(a.pct * 100)}%</label>`
        : `<span>${esc(a.label)}: ${on ? 'included' : 'not included'}</span>`;
    }).join('')}<span class="hire-placeholder">Salary ranges and allowance rates are placeholders.</span></div>` : '';
    return `<div class="hire-block">
      <h3 class="hire-block-title">Posts</h3>
      <div class="table-card"><table class="data-table hire-posts">
        <thead><tr><th>Post / designation</th><th>Duration</th><th>Count</th><th class="num">Per month</th><th class="num">Total</th>${editable ? '<th></th>' : ''}</tr></thead>
        <tbody>${rows}${blank}</tbody>
        <tfoot><tr><td colspan="4">Total for this request</td><td class="num">${tot.max ? esc(H.inrRange(tot)) : '—'}</td>${editable ? '<td></td>' : ''}</tr></tfoot>
      </table></div>
      ${allowHtml ? `<div class="hire-table-foot"><span></span>${allowHtml}</div>` : ''}
    </div>`;
  }

  /** The line under a post's row: qualifications (Regular) or named candidates (Adhoc). */
  function postDetailHtml(post, idx, editable, multi) {
    const pid = esc(post.id);
    if (req.type === 'adhoc') {
      const n = Number(post.count) || 1;
      const cands = (post.candidates || []).slice(0, n);
      while (cands.length < n) cands.push({ name: '', cv: '' });
      const rows = cands.map((c, i) => editable
        ? `<div class="hire-candidate-row">
            ${field('Candidate ' + (i + 1) + ' name', `<input class="field-input" type="text" value="${esc(c.name)}" data-post="${pid}" data-cand="${i}" data-ck="name" data-errkey="cand-${pid}-${i}">`, { req: true })}
            ${field('CV', `<div class="file-upload-control" data-errkey="cv-${pid}-${i}"><span class="file-name${c.cv ? ' has-file' : ''}">${esc(c.cv || 'No file chosen')}</span><button class="file-upload-btn" type="button" data-cv-upload data-post="${pid}" data-cand="${i}">Upload</button></div>`, { req: true })}
          </div>`
        : `<div class="hire-two-grid">${qa('Candidate ' + (i + 1), c.name)}${qa('CV', c.cv)}</div>`).join('');
      return rows + (editable && idx === req.posts.length - 1 ? `<p class="hint" style="margin:0;">Each candidate gets an invite link to create a portal account, where they confirm they aren't registered in any academic programme.</p>` : '');
    }
    // Phase 4 (2026-11-12): essential eligibility as structured fields — the hard line Scrutiny checks —
    // then desirable qualifications as free text. Pre-Phase-4 records keep their Requirements text, shown read-only.
    const e = post.eligibility || {};
    const legacy = !H.hasStructuredEligibility(post) && post.requirements;
    if (!editable) {
      return `<div class="hire-elig-view">
          ${qa('Essential eligibility', H.eligibilitySummary(post) || (legacy ? post.requirements : ''))}
          ${qa('Desirable qualifications', post.desirable)}
          ${post.roleDetails ? qa('Role details', post.roleDetails) : ''}
        </div>`;
    }
    const discs = (e.disciplines || []).map((d) => `<span class="chip">${esc(d)}<button type="button" class="chip-x" data-disc-remove="${esc(d)}" data-post="${pid}" aria-label="Remove ${esc(d)}">×</button></span>`).join('');
    const num = (k, label, ph, min, max, hint) => field(label, `<input class="field-input" type="number" min="${min}" max="${max}" step="1" inputmode="numeric" value="${esc(e[k])}" data-post="${pid}" data-e="${k}" placeholder="${ph}">`, { hint });
    return `<p class="hire-sub-title">Essential eligibility — post ${idx + 1}</p>
      ${legacy ? `<p class="hint" style="margin:0 0 var(--space-2);">Earlier text: ${esc(post.requirements)}</p>` : ''}
      <div class="hire-elig-grid">
        ${field('Minimum degree', `<select class="field-select" data-post="${pid}" data-e="degree" data-errkey="deg-${pid}"><option value="">Select</option>${options(H.DEGREES, e.degree)}</select>`, { req: true })}
        ${field('Disciplines', `<div class="chip-input">${discs}<input class="field-input" type="text" list="hrDisciplines" data-disc-input data-post="${pid}" placeholder="${discs ? 'Add another' : 'Type and press Enter, or Any discipline'}"></div>`)}
        ${num('marks', 'Minimum marks (%)', 'e.g. 60', 0, 100, '')}
        ${num('experience', 'Minimum experience (years)', '0 = freshers', 0, 40, '')}
        ${num('maxAge', 'Maximum age (years)', 'No limit', 18, 70, '')}
      </div>
      ${field('Desirable qualifications', `<textarea class="field-textarea hire-req-box" rows="2" data-post="${pid}" data-k="desirable" aria-label="Desirable qualifications for post ${idx + 1}" placeholder="Skills or experience that help but aren't required — e.g. Python, field deployment">${esc(post.desirable)}</textarea>`)}
      ${multi ? field('Role details', `<textarea class="field-textarea hire-req-box" rows="2" data-post="${pid}" data-k="roleDetails" aria-label="Role details for post ${idx + 1}" placeholder="What this post does beyond the job description above">${esc(post.roleDetails)}</textarea>`) : ''}`;
  }

  /** What screening will check, read from the Requirements text. */
  function readbackText(post) {
    const s = H.eligibilitySummary(post);
    return s ? 'Screening checks: ' + s : '';
  }

  /** Adhoc on CSIR/BRNS only: the agency's prior approval. */
  function detailsCardHtml(ev) {
    if (req.type !== 'adhoc' || !(ev.project && H.needsPriorApproval(ev.project))) return '';
    const editable = mode === 'edit' && !ev.block;
    const prior = editable
      ? field('Prior approval from ' + (ev.project.agency || 'the funding agency'), `<div class="file-upload-control" data-errkey="prior"><span class="file-name${req.priorApproval ? ' has-file' : ''}">${esc(req.priorApproval || 'No file chosen')}</span><button class="file-upload-btn" type="button" data-prior-upload>Upload</button></div>`,
        { req: true, hint: 'CSIR and BRNS projects need the agency\'s prior approval before an Adhoc request can be submitted.' })
      : qa('Prior approval from ' + (ev.project.agency || 'the funding agency'), req.priorApproval);
    return `<div class="hire-block">${prior}</div>`;
  }

  function settingsCardHtml(ev) {
    if (req.type === 'adhoc') return '';
    const st = req.settings || {};
    const editable = mode === 'edit' && !ev.block;
    const minKey = H.addDays(H.todayKey(), H.MIN_APPLICATION_DAYS);
    // Phase 4: the PI sets deadline, documents and contact once per request (one ad = one deadline).
    const docs = st.docs || [];
    if (!editable) {
      return `<div class="hire-block"><h3 class="hire-block-title">Applications</h3><div class="hire-two-grid">
        ${qa('Application deadline', H.fmtKey(st.deadline))}${qa('Contact for queries', st.contact)}</div>
        ${qa('Documents candidates upload', ['CV'].concat(docs).join(', '))}</div>`;
    }
    return `<div class="hire-block"><h3 class="hire-block-title">Applications</h3>
      <div class="hire-two-grid">
        ${field('Application deadline', `<input class="field-input" type="date" min="${minKey}" value="${esc(st.deadline)}" data-s="deadline" data-errkey="deadline">`, { req: true, hint: 'At least ' + H.MIN_APPLICATION_DAYS + ' days from today; defaults to ' + H.DEFAULT_APPLICATION_DAYS + '.' })}
        ${field('Contact for queries', `<input class="field-input" type="text" value="${esc(st.contact)}" data-s="contact" data-errkey="contact">`, { req: true, hint: 'Printed in the advertisement.' })}
      </div>
      ${field('Documents candidates upload', `<div class="hire-doc-list"><label><input type="checkbox" checked disabled> CV</label>${H.OPTIONAL_DOCS.map((d) =>
        `<label><input type="checkbox" data-doc="${esc(d)}"${docs.indexOf(d) !== -1 ? ' checked' : ''}> ${esc(d)}</label>`).join('')}</div>`)}
    </div>`;
  }

  function budgetCardHtml(ev) {
    const b = ev.budget;
    if (!b) return '';
    const reqRange = b.request.max ? H.inrRange(b.request) : '—';
    const table = UI.costTableHtml([
      { label: 'Salary head available', spend: '', balance: b.salaryHead, note: b.salarySanctioned ? 'of ' + H.inr(b.salarySanctioned) + ' sanctioned' : '' },
      { label: 'Current staff, remaining tenure', spend: b.currentStaff, balance: b.afterCurrent },
      { label: 'Posts already advertised or requested', spend: b.advertisedCost, balance: b.afterAdvertised },
      { label: 'This request', spend: reqRange, spendNote: b.request.min !== b.request.max ? 'balance uses the top of the range' : '', balance: b.afterRequest, emphasis: true },
      { label: 'Overall project balance', spend: '', balance: b.overallAfter, note: 'of ' + H.inr(b.overall) + ' today, after all of the above', emphasis: true }
    ]);
    const editable = mode === 'edit' || canApprove(req);
    const short = (ev.shortfalls || []).find((s) => s.kind === 'budget');
    const warn = short
      ? `<p class="hire-budget-warn">${esc(short.text)} ${esc(short.hold)}</p>` + (editable ? topUpHtml(ev) : '')
      : '';
    return `<div class="hire-block"><h3 class="hire-block-title">Budget</h3>
      <p class="hire-block-sub">Worst case: the top of each salary range, to the end of each tenure.</p>
      ${table}${warn}
    </div>`;
  }

  /** Warn, don't block (Phase 4): any shortfall → Proceed anyway with a required reason that goes to Admin. */
  function proceedHtml(ev) {
    if (!ev.warn) return '';
    const editable = mode === 'edit' || canApprove(req);
    const holds = UI.shortfallHtml({ items: ev.shortfalls });
    return `<div class="hire-block hire-proceed"><h3 class="hire-block-title">Shortfall</h3>
      ${holds}
      ${editable
        ? field('Reason for proceeding', `<textarea class="field-textarea" rows="3" data-root="proceedReason" data-errkey="reason" placeholder="e.g. MOU amendment for a third Project Associate is with the MOU team; next installment expected in March">${esc(H.proceedReason(req))}</textarea>`, { req: true, hint: 'Goes to Admin with the request and stays on the hire until the shortfall clears.' })
        : qa('Reason for proceeding', H.proceedReason(req))}
    </div>`;
  }

  /** Below-zero budget → ask the agency for more. Inline reveal (no modal): drafted email + Reminder. */
  function topUpHtml(ev) {
    const done = req.budgetTopUp;
    const status = done
      ? '<span class="hire-actions-note">Reminder added ' + esc(done.at) + ' · ' + esc(H.inr(done.amount)) + ' from ' + esc(done.agency) + '</span>'
      : '<span class="hire-actions-note">About ' + esc(H.inr(ev.budget.shortfall)) + ' short.</span>';
    const toggle = '<div class="hire-actions">' + status + '<button class="btn-outline" type="button" data-action="topup-toggle" aria-expanded="' + topUpOpen + '">' +
      (topUpOpen ? 'Hide draft' : 'Request additional budget') + '</button></div>';
    if (!topUpOpen) return toggle;
    const d = H.budgetTopUpDraft(req, ev);
    const base = 'mailto:' + encodeURIComponent(d.to) + '?' + (d.cc ? 'cc=' + encodeURIComponent(d.cc) + '&' : '') + 'subject=' + encodeURIComponent(d.subject);
    const mailto = base + '&body=' + encodeURIComponent(d.body);
    return toggle + `<div class="hire-topup" id="hrTopUp">
      <p class="hire-sub-title">Draft email to ${esc(d.agency)}</p>
      <p class="readonly-line">To <strong>${esc(d.to || '—')}</strong>${d.cc ? ' · Cc (IRCC dealing staff) <strong>' + esc(d.cc) + '</strong>' : ''}</p>
      <p class="readonly-line">Subject <strong>${esc(d.subject)}</strong></p>
      <div class="form-field"><label for="hrTopUpBody">Message</label><textarea class="field-textarea hire-ad-editor" id="hrTopUpBody" rows="14">${esc(d.body)}</textarea>
        <span class="hint">Edit before sending. Nothing is sent from MyIITB — it opens in your mail app.</span></div>
      <div class="hire-actions">
        <button class="btn-outline" type="button" data-action="topup-copy">Copy email</button>
        <a class="btn-outline" id="hrTopUpMail" href="${esc(mailto)}" data-mailto-base="${esc(base)}">Open in email app</a>
        <button class="btn-primary" type="button" data-action="topup-remind">${isDelegate() ? 'Remind the PI' : 'Remind me on Today'}</button>
      </div>
    </div>`;
  }

  function actionsHtml(ev) {
    if (mode === 'edit') {
      const blocked = !!ev.block || ev.mouBlocked;
      const label = isDelegate() ? 'Send to PI for approval' : (ev.warn ? 'Proceed anyway' : 'Submit request');
      return `<div class="form-errors" id="hrErrors" hidden></div>
        <div class="hire-actions">
          <span class="hire-actions-note">${ev.block ? '' : blocked ? 'A post marked in red is not allowed on this project.' : (isDelegate() ? esc(req.pi) + ' approves before it goes to Admin.' : (req.type === 'adhoc' ? 'The Selection window opens next.' : 'Admin prepares the advertisement next.'))}</span>
          <button class="btn-primary" type="button" data-action="${isDelegate() ? 'send' : 'submit'}"${blocked ? ' disabled' : ''}>${esc(label)}</button>
        </div>`;
    }
    if (canApprove(req)) {
      const blocked = !!ev.block || ev.mouBlocked;
      return `<section class="detail-card action-card"><h2>Decision</h2>
        <div class="form-field"><label for="hrRemarks">Remarks</label><textarea class="field-textarea" id="hrRemarks" rows="3" placeholder="Required to return it"></textarea></div>
        <div class="form-errors" id="hrErrors" hidden></div>
        <div class="todo-actions">
          <button class="btn-clarify" type="button" data-action="return">Return with comment</button>
          <button class="btn-accept" type="button" data-action="approve"${blocked ? ' disabled' : ''}>Approve and submit</button>
        </div></section>`;
    }
    if (role() === 'admin' && (req.status === 'Submitted' || req.status === 'With Admin')) {
      return `<section class="detail-card action-card"><h2>Admin</h2>
        <p class="list-sub" style="margin:0 0 var(--space-3);">${req.type === 'adhoc'
          ? 'Adhoc requests open Selection directly on submit — this older one reached you first. Return it if a designation or document doesn\'t match the norms.'
          : 'Prepare and publish the advertisement from this request, or return it to the PI.'}</p>
        <div class="form-field"><label for="hrRemarks">Comment for the PI</label><textarea class="field-textarea" id="hrRemarks" rows="3" placeholder="Required to return it — e.g. O2 isn't allowed under this project's norms"></textarea></div>
        <div class="form-errors" id="hrErrors" hidden></div>
        <div class="todo-actions">
          <button class="btn-clarify" type="button" data-action="admin-return">Return to PI</button>
          ${req.type === 'adhoc' ? '' : `<a class="btn-accept" href="${MyIITB.ROOT}drona/hiring/advertisement/?id=${encodeURIComponent(req.id)}">Prepare advertisement</a>`}
        </div></section>`;
    }
    return '';
  }

  /* ---------- paint ---------- */
  /** The whole request sits in one card; parts are blocks with small headings, split by thin rules (2026-11-10, user). */
  function oneCard(inner) { return '<section class="wizard-body-card hire-one-card">' + inner + '</section>'; }

  function render() {
    const root = $('hireRoot');
    const scrollEl = document.querySelector('.app-main');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    const ev = H.evaluate(req);
    if (!req.projectId || !ev.project) {
      root.innerHTML = crumbsHtml() + headHtml() + noticesHtml(null) + oneCard(projectCardHtml({ project: null, rows: {} })) +
        (mode === 'edit' && !myProjects().length ? `<div class="notice-line warn"><span class="nl-text">You have no active projects to hire on.</span></div>` : '') +
        `<datalist id="hrDisciplines">${H.DISCIPLINES.map((d) => `<option value="${esc(d)}">`).join('')}</datalist>`;
    } else {
      const blockedBody = ev.block && mode === 'edit';
      root.innerHTML = crumbsHtml() + headHtml() + noticesHtml(ev) +
        oneCard(projectCardHtml(ev) + (blockedBody ? '' : jdBlockHtml(ev) + postsCardHtml(ev) + detailsCardHtml(ev) + settingsCardHtml(ev) + budgetCardHtml(ev) + proceedHtml(ev))) +
        actionsHtml(ev) +
        `<datalist id="hrDisciplines">${H.DISCIPLINES.map((d) => `<option value="${esc(d)}">`).join('')}</datalist>`;
    }
    paintSaveBar();
    if (UI.applyFormMandateChrome) UI.applyFormMandateChrome(root);
    if (showErrors) validate(true);
    if (scrollEl) scrollEl.scrollTop = keep;
  }

  /* ---------- validation ---------- */
  function validate(silent) {
    const ev = H.evaluate(req);
    const skip = MyIITB.skipFormMandates && MyIITB.skipFormMandates();
    const errs = [];
    const need = (cond, label, key) => { if (!cond) errs.push({ label, key }); };
    // Business rules — always enforced.
    if (ev.block) errs.push({ label: ev.block });
    if (ev.mouBlocked) errs.push({ label: 'A post is not allowed on this project — see the red line under it.' });
    if (req.type !== 'adhoc' && req.settings && req.settings.deadline &&
        req.settings.deadline < H.addDays(H.todayKey(), H.MIN_APPLICATION_DAYS)) {
      errs.push({ label: 'The deadline must be at least ' + H.MIN_APPLICATION_DAYS + ' days from today.', key: 'deadline' });
    }
    if (ev.warn) need(H.proceedReason(req).trim(), 'Reason for proceeding with a shortfall', 'reason');
    if (req.type === 'adhoc' && ev.project && H.needsPriorApproval(ev.project)) need(req.priorApproval, 'Prior approval from ' + ev.project.agency, 'prior');
    // Required fields — follow the walkthrough mandates switch.
    if (!skip) {
      need(req.projectId, 'Project', 'project');
      if (req.type !== 'adhoc') need(String(req.jobDescription || '').trim(), 'Job description', 'jd');
      (req.posts || []).forEach((p, i) => {
        const n = 'Post ' + (i + 1) + ': ';
        need(p.grade, n + 'designation', 'grade-' + p.id);
        if (req.type === 'adhoc') {
          const count = Number(p.count) || 1;
          for (let c = 0; c < count; c++) {
            const cand = (p.candidates || [])[c] || {};
            need(String(cand.name || '').trim(), n + 'candidate ' + (c + 1) + ' name', 'cand-' + p.id + '-' + c);
            need(cand.cv, n + 'candidate ' + (c + 1) + ' CV', 'cv-' + p.id + '-' + c);
          }
        } else {
          need((p.eligibility || {}).degree, n + 'minimum degree', 'deg-' + p.id);
        }
      });
      if (req.type !== 'adhoc') {
        need(req.settings && req.settings.deadline, 'Application deadline', 'deadline');
        need(String((req.settings && req.settings.contact) || '').trim(), 'Contact for queries', 'contact');
      }
    }
    if (!silent || showErrors) paintErrors(errs);
    return errs;
  }

  function paintErrors(errs) {
    document.querySelectorAll('.field-invalid').forEach((el) => el.classList.remove('field-invalid'));
    const banner = $('hrErrors');
    errs.forEach((e) => {
      if (!e.key) return;
      const el = document.querySelector('[data-errkey="' + e.key + '"]');
      if (el) el.classList.add('field-invalid');
    });
    if (!banner) return;
    banner.hidden = !errs.length;
    banner.innerHTML = errs.length ? '<strong>Before you submit</strong><ul>' + errs.map((e) => '<li>' + esc(e.label) + '</li>').join('') + '</ul>' : '';
  }

  function focusFirstError(errs) {
    const first = errs.find((e) => e.key && document.querySelector('[data-errkey="' + e.key + '"]'));
    const el = first ? document.querySelector('[data-errkey="' + first.key + '"]') : $('hrErrors');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (el.focus) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- model updates ---------- */
  function post(id) { return (req.posts || []).find((p) => p.id === id); }

  function setType(type) {
    if (req.type === type) return;
    req.type = type;
    (req.posts || []).forEach((p) => {
      if (type === 'adhoc' && !Array.isArray(p.candidates)) p.candidates = [];
    });
    render();
    scheduleSave();
  }

  function setProject(id) {
    const p = State.findById('projects', id);
    req.projectId = p ? (p.id || p.code) : '';
    req.projectCode = p ? p.code : '';
    req.projectTitle = p ? p.title : '';
    req.dept = p ? (p.dept || req.dept) : req.dept;
    if (p && !H.sessionDelegateOf()) { req.piCode = p.piCode; req.pi = p.pi; }
    if (p) {
      req.allowances = H.projectAllowances(p);
      req.coPiCodes = (p.coPiInvites || []).filter((c) => c.status === 'accepted').map((c) => c.code);
    }
    render();
    scheduleSave();
  }

  function bind() {
    const root = $('hireRoot');
    root.addEventListener('click', (e) => {
      const t = e.target;
      const typeBtn = t.closest('[data-type]');
      if (typeBtn && mode === 'edit') { setType(typeBtn.dataset.type); return; }
      if (t.closest('[data-add-post]')) {
        req.posts.push(H.newPost(req.type));
        render(); scheduleSave(); return;
      }
      const rm = t.closest('[data-remove-post]');
      if (rm) {
        req.posts = req.posts.filter((p) => p.id !== rm.dataset.removePost);
        render(); scheduleSave(); return;
      }
      const discRm = t.closest('[data-disc-remove]');
      if (discRm) {
        const p = post(discRm.dataset.post);
        p.eligibility.disciplines = (p.eligibility.disciplines || []).filter((d) => d !== discRm.dataset.discRemove);
        render(); scheduleSave(); return;
      }
      const cvBtn = t.closest('[data-cv-upload]');
      if (cvBtn) {
        const p = post(cvBtn.dataset.post);
        const i = +cvBtn.dataset.cand;
        p.candidates = p.candidates || [];
        p.candidates[i] = p.candidates[i] || { name: '', cv: '' };
        const nm = (p.candidates[i].name || 'Candidate_' + (i + 1)).trim().replace(/\s+/g, '_');
        p.candidates[i].cv = 'CV_' + nm + '.pdf';
        render(); scheduleSave(); return;
      }
      if (t.closest('[data-prior-upload]')) {
        const p = project();
        req.priorApproval = (p && p.agency ? p.agency : 'Agency') + '_prior_approval.pdf';
        render(); scheduleSave(); return;
      }
      const openProj = t.closest('[data-open-project]');
      if (openProj) {
        e.preventDefault();
        const p = project();
        if (p) { State.setViewRecord('project', p); location.href = MyIITB.ROOT + 'drona/projects/'; }
        return;
      }
      const act = t.closest('[data-action]');
      if (act && !act.disabled) handleAction(act.dataset.action);
    });

    root.addEventListener('change', (e) => {
      const t = e.target;
      if (mode !== 'edit') return;
      if (t.dataset.act === 'project') { setProject(t.value); return; }
      if (t.hasAttribute('data-add-grade')) {
        if (!t.value) return;
        const np = H.newPost(req.type);
        np.grade = t.value;
        req.posts.push(np);
        render(); scheduleSave();
        const sel = document.querySelector('[data-k="grade"][data-post="' + np.id + '"]');
        if (sel) sel.focus();
        return;
      }
      if (t.dataset.post && t.dataset.k && t.tagName === 'SELECT') {
        const p = post(t.dataset.post);
        p[t.dataset.k] = t.dataset.k === 'grade' ? t.value : Number(t.value);
        render(); scheduleSave(); return;
      }
      if (t.dataset.post && t.dataset.e && t.tagName === 'SELECT') {
        post(t.dataset.post).eligibility[t.dataset.e] = t.value;
        refreshReadback(t.dataset.post); scheduleSave(); return;
      }
      if (t.dataset.allow) {
        const set = new Set(req.allowances || []);
        if (t.checked) set.add(t.dataset.allow); else set.delete(t.dataset.allow);
        req.allowances = H.projectAllowances(project()).filter((k) => set.has(k));
        render(); scheduleSave(); return;
      }
      if (t.dataset.doc) {
        const docs = new Set(req.settings.docs || []);
        if (t.checked) docs.add(t.dataset.doc); else docs.delete(t.dataset.doc);
        req.settings.docs = H.OPTIONAL_DOCS.filter((d) => docs.has(d));
        scheduleSave(); return;
      }
      if (t.dataset.s === 'deadline') {
        req.settings.deadline = t.value;
        if (showErrors) validate(true);
        scheduleSave(); return;
      }
      if (t.hasAttribute('data-disc-input')) { addDiscipline(t); return; }
    });

    root.addEventListener('input', (e) => {
      const t = e.target;
      if (mode !== 'edit' && !(t.dataset.root === 'proceedReason' && canApprove(req)) && t.id !== 'hrTopUpBody') return;
      if (t.dataset.post && t.dataset.k === 'requirements') {
        const p = post(t.dataset.post);
        p.requirements = t.value;
        H.applyRequirements(p);
        refreshReadback(t.dataset.post); scheduleSave(); return;
      }
      if (t.dataset.post && t.dataset.k && t.tagName === 'TEXTAREA') { post(t.dataset.post)[t.dataset.k] = t.value; scheduleSave(); return; }
      if (t.dataset.post && t.dataset.e && t.tagName === 'INPUT') {
        post(t.dataset.post).eligibility[t.dataset.e] = t.value === '' ? '' : String(Math.max(0, Number(t.value)));
        refreshReadback(t.dataset.post); scheduleSave(); return;
      }
      if (t.dataset.post && t.dataset.cand != null && t.dataset.ck) {
        const p = post(t.dataset.post);
        const i = +t.dataset.cand;
        p.candidates = p.candidates || [];
        p.candidates[i] = p.candidates[i] || { name: '', cv: '' };
        p.candidates[i][t.dataset.ck] = t.value;
        scheduleSave(); return;
      }
      if (t.dataset.s && t.dataset.s !== 'deadline') { req.settings[t.dataset.s] = t.value; scheduleSave(); return; }
      if (t.dataset.root === 'jobDescription') { req.jobDescription = t.value; scheduleSave(); return; }
      if (t.dataset.root === 'proceedReason') { req.proceedReason = t.value; if (mode === 'edit') scheduleSave(); return; }
      if (t.id === 'hrTopUpBody') { const a = $('hrTopUpMail'); if (a) a.href = a.dataset.mailtoBase + '&body=' + encodeURIComponent(t.value); return; }
    });

    root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.hasAttribute('data-disc-input')) { e.preventDefault(); addDiscipline(e.target); }
    });
  }

  function bindSaveBar() {
    const bar = $('hrSaveBar');
    if (!bar) return;
    // Leaving the page (Back, closing the tab) saves what is pending — autosave is silent (UI rule 5).
    window.addEventListener('pagehide', () => { if (saveTimer) { saveNow(); } });
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bar]');
      if (!b) return;
      const a = b.dataset.bar;
      if (a === 'save') { saveNow(); return; }
      if (a === 'delete') {
        clearTimeout(saveTimer); saveTimer = null;
        if (persisted) H.deleteDraft(req);
        location.href = backTarget();
      }
    });
  }

  function addDiscipline(input) {
    const val = String(input.value || '').trim();
    if (!val) return;
    const match = H.DISCIPLINES.find((d) => d.toLowerCase() === val.toLowerCase()) || val;
    const p = post(input.dataset.post);
    let list = p.eligibility.disciplines || [];
    if (match === 'Any discipline') list = ['Any discipline'];
    else if (list.indexOf(match) === -1) list = list.filter((d) => d !== 'Any discipline').concat([match]);
    p.eligibility.disciplines = list;
    render();
    const again = document.querySelector('[data-disc-input][data-post="' + p.id + '"]');
    if (again) again.focus();
    scheduleSave();
  }

  function refreshReadback(postId) {
    const el = document.querySelector('[data-readback="' + postId + '"]');
    if (!el) return;
    const s = readbackText(post(postId));
    el.textContent = s;
    el.hidden = !s;
  }

  function handleAction(action) {
    const remarksEl = $('hrRemarks');
    const remarks = remarksEl ? remarksEl.value.trim() : '';
    if (action === 'save') { saveNow(); return; }
    if (action === 'topup-toggle') {
      topUpOpen = !topUpOpen;
      render();
      const el = $('hrTopUp');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (action === 'topup-copy') {
      const d = H.budgetTopUpDraft(req, H.evaluate(req));
      const text = 'To: ' + d.to + (d.cc ? '\nCc: ' + d.cc : '') + '\nSubject: ' + d.subject + '\n\n' + ($('hrTopUpBody') ? $('hrTopUpBody').value : d.body);
      const btn = document.querySelector('[data-action="topup-copy"]');
      const done = () => { if (btn) { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy email'; }, 1600); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else done();
      return;
    }
    if (action === 'topup-remind') {
      if (mode === 'edit') saveNow();
      req = H.requestBudgetTopUp(req, H.evaluate(req));
      persisted = true;
      topUpOpen = false;
      render();
      return;
    }
    if (action === 'submit' || action === 'send') {
      showErrors = true;
      const errs = validate(false);
      if (errs.length) { focusFirstError(errs); return; }
      saveNow();
      const done = action === 'send' ? H.sendToPi(req) : H.submitToAdmin(req);
      location.href = done.type === 'adhoc' || action === 'send'
        ? MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(done.id)
        : MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(done.id);
      return;
    }
    if (action === 'approve') {
      const errs = validate(false).filter((e) => !e.key || e.key === 'reason');
      if (errs.length) { paintErrors(errs); focusFirstError(errs); return; }
      const done = H.approveAndSubmit(req, remarks);
      location.href = MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(done.id);
      return;
    }
    if (action === 'return' || action === 'admin-return') {
      if (!remarks) {
        paintErrors([{ label: 'Add a comment so they know what to change.' }]);
        if (remarksEl) { remarksEl.classList.add('field-invalid'); remarksEl.focus(); }
        return;
      }
      H.returnWithComment(req, remarks);
      location.href = action === 'admin-return' ? (session().home || MyIITB.ROOT + 'home/admin/') : MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(req.id);
    }
  }

  /* ---------- boot ---------- */
  function resolveMode() {
    if (!persisted) return canDraft() ? 'edit' : 'view';
    if (req.status === 'Draft' && canDraftFor(req)) return 'edit';
    return 'view';
  }

  function backTarget() {
    const p = project();
    if (entry === 'project' && p) { State.setViewRecord('project', p); return MyIITB.ROOT + 'drona/projects/'; }
    return MyIITB.ROOT + 'drona/?view=team';
  }

  function boot() {
    return MyIITB.MockData.boot().then(() => {
      MyIITB.Chrome.applyHeader();
      if (MyIITB.Chrome.bindHubNav) MyIITB.Chrome.bindHubNav('team');
      if (MyIITB.Chrome.bindRoleSwitcher) MyIITB.Chrome.bindRoleSwitcher();
      const id = UI.qs('id');
      const projectId = UI.qs('project');
      entry = UI.qs('from') === 'project' ? 'project' : 'hr';
      if (id) {
        const rec = State.findById('hiringRequests', id);
        if (!rec) { $('hireRoot').innerHTML = UI.emptyState('No hiring request found.'); return; }
        req = JSON.parse(JSON.stringify(rec));
        persisted = true;
        // Pre-2026-11-10 records kept a job description on each post: lift the first to the request,
        // keep any that differ as that post's role details.
        if (req.jobDescription == null) {
          const first = (req.posts || []).find((x) => x.jobDescription);
          req.jobDescription = first ? first.jobDescription : '';
          (req.posts || []).forEach((x) => { if (x.jobDescription && x.jobDescription !== req.jobDescription && !x.roleDetails) x.roleDetails = x.jobDescription; });
        }
        // Pre-"Requirements" records: fold the structured fields into the one text box (eligibility stays as saved).
        (req.posts || []).forEach((x) => {
          if (x.requirements != null) return;
          const bits = [H.eligibilitySummary(x), x.skills ? 'Skills: ' + x.skills + '.' : '', x.desirable ? 'Desirable: ' + x.desirable + '.' : ''].filter(Boolean);
          x.requirements = bits.join(' ');
        });
        if (req.proceedReason == null && req.budgetReason) req.proceedReason = req.budgetReason;
        (req.posts || []).forEach((x) => { x.eligibility = Object.assign({ degree: '', disciplines: [], marks: '', experience: '', experienceNote: '', maxAge: '' }, x.eligibility); });
        if (req.projectLocked && UI.qs('from') !== 'hr') entry = 'project';
        const synced = H.syncShortfall(req);
        if (synced && synced !== req) req = JSON.parse(JSON.stringify(synced));
      } else {
        if (!canDraft()) {
          $('hireRoot').innerHTML = UI.emptyState('Only a PI, Co-PI or their delegated staff can start a hiring request.');
          return;
        }
        const p = projectId ? State.findById('projects', projectId) : null;
        const mine = myProjects();
        const list = mine.filter((x) => !H.projectBlock(x, 'regular'));
        // Opened from a project: lock it even if it's not eligible — the page then explains why.
        const locked = !!(p && mine.some((x) => (x.id || x.code) === (p.id || p.code)));
        req = H.blankRequest(locked ? p : (list.length === 1 ? list[0] : null), { locked });
        if (UI.qs('type') === 'adhoc') req.type = 'adhoc';
      }
      mode = resolveMode();
      $('hireBackBtn').addEventListener('click', () => { location.href = backTarget(); });
      bind();
      bindSaveBar();
      render();
      if (MyIITB.StoreObserver) {
        MyIITB.StoreObserver.subscribe(() => {
          if (!persisted) return;
          const fresh = State.findById('hiringRequests', req.id);
          if (!fresh) return;
          // Don't clobber typing: only repaint when someone else moved it on.
          if (mode === 'edit' && fresh.status === req.status) return;
          req = JSON.parse(JSON.stringify(fresh));
          mode = resolveMode();
          render();
        });
      }
    });
  }

  boot().catch((err) => {
    const root = $('hireRoot');
    if (root) root.innerHTML = UI.emptyState('Hiring request failed to load: ' + (err && err.message ? err.message : err));
    console.error(err);
  });
})(window);
