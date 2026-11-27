/**
 * Prototype V3 — hireAdvertisement.js (2026-11-10; Phase 4 2026-11-12: status line with days + offer hold, status trail, contacts, the ad as candidates see it)
 * Advertisement window: drona/hiring/advertisement/?id=<hiringRequest id>. Regular hiring only.
 *   Before publishing (Submitted / With Admin): Admin edits the generated ad text, saves a draft,
 *     returns the request to the PI with a comment, or publishes. Everyone else sees a waiting note.
 *   Live (Advertised / Closed / Withdrawn): ad number, deadline, per-post table with job refs and
 *     application counts; PI asks Admin for a change (extend · wording · withdraw a post, each with
 *     a reason) inline; Admin applies or declines. No PI editing of the ad itself.
 * Engine: js/hiringEngine.js.
 */
(function (global) {
  'use strict';
  const MyIITB = global.MyIITB;
  const H = MyIITB.Hiring;
  const State = MyIITB.State;
  const UI = MyIITB.UI;
  const esc = (s) => UI.escapeHtml(s == null ? '' : String(s));

  let req = null;
  let changeKind = '';     // open inline change form: '' | 'extend' | 'wording' | 'withdraw'
  let adminDraft = null;   // Admin's working ad text (pre-publish)
  let wordingDraft = {};   // changeId -> corrected text Admin is editing
  let flash = '';

  function $(id) { return document.getElementById(id); }
  function session() { return State.getSession() || {}; }
  function role() { return session().role || ''; }
  function isAdmin() { return role() === 'admin'; }
  function isOwner() {
    const s = session();
    if (s.role === 'pi' || s.role === 'copi') return req.piCode === s.code || (req.coPiCodes || []).indexOf(s.code) !== -1;
    const del = H.sessionDelegateOf();
    return !!(del && del.code === req.piCode);
  }
  // Live = published; phase-2 stages keep the ad readable here.
  function isLive() { return ['Advertised', 'Closed', 'Withdrawn', 'Scrutiny', 'Shortlist with Admin', 'Selection', 'Awaiting sign-off', 'Report with Admin'].indexOf(req.status) !== -1; }
  function openChanges() { return ((req.ad && req.ad.changeRequests) || []).filter((c) => c.status === 'open'); }

  function crumbsHtml() {
    const home = session().home || MyIITB.ROOT + 'home/pi/';
    const top = isAdmin() ? 'Admin' : (H.sessionDelegateOf() ? 'Staff' : 'Faculty');
    return `<nav class="hire-crumbs" aria-label="Breadcrumb"><a href="${esc(home)}">${top}</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/?view=team">Human Resources</a><span class="sep">›</span><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Hire new staff</a><span class="sep">›</span>Advertisement</nav>`;
  }

  /** Status with days pending + offer hold (rules 11, 13), then the trail Draft → Submitted → With Admin → Advertised → Closed. */
  function statusHtml() {
    const wait = State.waitingInfo('hiring', req);
    const badge = wait ? UI.waitingBadge(wait, { inline: true }) : UI.statusBadge(H.badgeKey(req), req.statusLabel || req.status);
    return `<div class="hire-status-line">${badge}${H.holdLineHtml(req)}</div>` + UI.statusTrailHtml(req.statusTrail || [], H.todayKey());
  }

  function headHtml() {
    const no = req.ad && req.ad.number ? `<span class="detail-code-pill">${esc(req.ad.number)}</span>` : '';
    return `<div class="hire-head"><h1>Advertisement ${no}</h1>
      <div class="hire-head-actions">${isLive() ? `<button class="btn-outline" type="button" data-action="copy">Copy link</button><button class="btn-outline" type="button" data-action="print">Download</button>` : ''}</div></div>` + statusHtml();
  }

  /** Rule 10: the PI (for Admin) or Admin dealing staff (for the PI), with placeholder numbers. */
  function peopleHtml() {
    const a = State.findRole && State.findRole('admin');
    const pi = `<div class="hire-person"><p class="d-label">PI</p>${UI.personContactHtml(req.pi, { code: req.piCode })}</div>`;
    const admin = `<div class="hire-person"><p class="d-label">Admin dealing staff</p>${UI.personContactHtml((a && a.name) || 'Admin Desk', { role: 'admin' })}</div>`;
    return `<div class="hire-people">${isAdmin() ? pi : admin}</div>`;
  }


  function summaryCardHtml() {
    const rows = (req.posts || []).map((p, i) => {
      const d = H.designation(p.grade);
      return `<tr><td>Post ${i + 1}</td><td>${esc(d ? d.title + ' (' + d.grade + ')' : '—')}</td><td>${esc(H.durationLabel(p, req.type))}</td><td>${esc(p.count)}</td></tr>`;
    }).join('');
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Request</h2>
      <p class="hire-ad-meta"><span>Project <strong>${esc(req.projectCode)} — ${esc(req.projectTitle)}</strong></span><span>PI <strong>${esc(req.pi)}</strong></span><span>Request <strong>${esc(req.reqNo || '—')}</strong></span><span>Deadline asked <strong>${esc(H.fmtKey(req.settings && req.settings.deadline))}</strong></span></p>
      <div class="table-card"><table class="data-table"><thead><tr><th></th><th>Post / designation</th><th>Duration</th><th>Count</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${peopleHtml()}
      <p class="hint" style="margin:var(--space-3) 0 0;"><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Open the full request</a> for job descriptions, eligibility and the budget summary.</p>
    </section>`;
  }

  /* ---------- before publishing ---------- */
  function prepareHtml() {
    if (!isAdmin()) {
      return summaryCardHtml() + `<div class="notice-line"><span class="nl-text">${req.status === 'With Admin' ? 'Admin is preparing the advertisement.' : 'Waiting for Admin to prepare the advertisement.'} You'll get a reminder when it's published.</span></div>`;
    }
    if (adminDraft == null) adminDraft = (req.ad && req.ad.draftText) || H.generateAdText(req, '(assigned on publishing)');
    const minKey = H.addDays(H.todayKey(), H.MIN_APPLICATION_DAYS);
    const late = req.settings && req.settings.deadline && req.settings.deadline < minKey;
    return summaryCardHtml() + `<section class="wizard-body-card"><h2 class="hire-card-title">Advertisement text</h2>
      <p class="hire-card-sub">Generated from the request in the IRCC format. Edit freely — the PI can't edit it. The ad number is assigned when you publish.</p>
      ${late ? `<div class="notice-line warn"><span class="nl-text">The deadline is less than ${H.MIN_APPLICATION_DAYS} days away. It moves to ${esc(H.fmtKey(minKey))} on publishing.</span></div>` : ''}
      <textarea class="field-textarea hire-ad-editor" id="adText" aria-label="Advertisement text">${esc(adminDraft)}</textarea>
      <div class="hire-actions">
        <span class="hire-actions-note">${flash ? esc(flash) : (req.ad && req.ad.draftText ? 'Draft saved.' : '')}</span>
        <a class="btn-outline" href="${MyIITB.ROOT}careers/advertisement/?req=${encodeURIComponent(req.id)}&preview=1" target="_blank" rel="noopener">Preview on candidate portal</a>
        <button class="btn-outline" type="button" data-action="regenerate">Regenerate from request</button>
        <button class="btn-outline" type="button" data-action="save-ad">Save draft ad</button>
        <button class="btn-primary" type="button" data-action="publish">Publish</button>
      </div>
    </section>
    <section class="detail-card action-card"><h2>Return to PI</h2>
      <div class="form-field"><label for="adReturn">Comment for the PI</label><textarea class="field-textarea" id="adReturn" rows="3" placeholder="Required — e.g. O2 isn't allowed under this project's norms"></textarea></div>
      <div class="form-errors" id="adErrors" hidden></div>
      <div class="todo-actions"><button class="btn-clarify" type="button" data-action="return">Return to PI</button></div>
    </section>`;
  }

  /* ---------- live ---------- */
  function liveHtml() {
    const deadline = req.settings && req.settings.deadline;
    const left = deadline ? H.daysBetween(H.todayKey(), deadline) : null;
    const counts = H.applicationsByPost(req);
    const closed = req.status !== 'Advertised';
    const meta = `<p class="hire-ad-meta">
      <span>Published <strong>${esc((req.ad && req.ad.publishedAt) || '—')}</strong></span>
      <span>Deadline <strong>${esc(H.fmtKey(deadline))}</strong></span>
      <span>${closed ? '<strong>' + esc(req.status) + '</strong>' : (left === 0 ? '<strong>Closes today</strong>' : '<strong>' + left + ' day' + (left === 1 ? '' : 's') + ' left</strong>')}</span>
      <span>Queries <strong>${esc([req.settings.contact, req.settings.piEmail].filter(Boolean).join(' · '))}</strong></span></p>` + peopleHtml();
    const total = Object.keys(counts).reduce((n, k) => n + counts[k], 0);
    const rows = (req.posts || []).map((p) => {
      const d = H.designation(p.grade);
      return `<tr><td>${esc(p.jobRef || '—')}</td><td>${esc(d ? d.title : '—')}${p.withdrawn ? ' · <strong>withdrawn</strong>' : ''}</td><td>${esc(H.durationLabel(p, 'regular'))}</td><td>${esc(p.count)}</td><td class="num">${counts[p.id] || 0}</td></tr>`;
    }).join('');
    let banner = '';
    if (req.status === 'Closed') {
      banner = `<div class="notice-line warn"><span class="nl-text">Applications closed on ${esc(H.fmtKey(deadline))} with no applications. Ask Admin to extend the deadline to re-open it.</span>${isOwner() ? '<span class="nl-action"><button type="button" data-action="sample">Prototype: add sample applicants</button></span>' : ''}</div>`;
    } else if (['Advertised', 'Withdrawn'].indexOf(req.status) === -1) {
      banner = `<div class="notice-line"><span class="nl-text">Applications closed on ${esc(H.fmtKey(deadline))} with ${total} application${total === 1 ? '' : 's'}. Now: ${esc(req.statusLabel || req.status)}.</span><span class="nl-action"><a href="${esc(State.hiringWindowHref(req))}">Open</a></span></div>`;
    } else if (req.status === 'Withdrawn') {
      banner = `<div class="notice-line warn"><span class="nl-text">Every post in this advertisement was withdrawn.</span></div>`;
    }
    const postingId = req.ad && req.ad.postingIds && req.ad.postingIds[0];
    return banner + `<section class="wizard-body-card"><h2 class="hire-card-title">Live advertisement</h2>${meta}
      <div class="table-card"><table class="data-table"><thead><tr><th>Job ref</th><th>Post</th><th>Duration</th><th>Positions</th><th class="num">Applications</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="hint" style="margin:var(--space-3) 0 0;">Counts only until the deadline — applicant details open in Scrutiny.${postingId ? ` Candidates see it on the <a href="${MyIITB.ROOT}careers/advertisement/?id=${encodeURIComponent(postingId)}" target="_blank" rel="noopener">candidate portal</a>.` : ''}</p>
    </section>
    <section class="wizard-body-card"><h2 class="hire-card-title">As candidates see it</h2>
      <div class="ad-sheet"><div class="ad-sheet-head"><span>Advertisement No. <strong>${esc((req.ad && req.ad.number) || '—')}</strong></span><span>Last date to apply <strong>${esc(H.fmtKey(deadline))}</strong></span></div>
      <div class="ad-readonly">${esc(req.ad && req.ad.text)}</div></div></section>
    ${req.status === 'Advertised' || req.status === 'Closed' ? changesHtml() : ''}
    ${req.status === 'Advertised' && (isOwner() || isAdmin()) ? `<div class="hire-proto-tool"><span>Prototype tool — skip ahead to the deadline.</span><button class="btn-outline" type="button" data-action="simulate">Simulate deadline passed</button></div>` : ''}`;
  }

  function changeLabel(c) {
    if (c.kind === 'extend') return 'Extend the deadline to ' + H.fmtKey(c.newDeadline);
    if (c.kind === 'withdraw') return 'Withdraw ' + H.postLabel(req, c.postId);
    return 'Correct the wording';
  }

  function changesHtml() {
    const all = (req.ad && req.ad.changeRequests) || [];
    const list = all.slice().reverse().map((c) => {
      const open = c.status === 'open';
      const adminCtl = open && isAdmin()
        ? `<div class="hire-change-form">
            ${c.kind === 'wording' ? `<div class="form-field"><label for="wd-${esc(c.id)}">Corrected advertisement text</label><textarea class="field-textarea hire-ad-editor" id="wd-${esc(c.id)}" data-wording="${esc(c.id)}">${esc(wordingDraft[c.id] != null ? wordingDraft[c.id] : req.ad.text)}</textarea></div>` : ''}
            <div class="form-field"><label for="note-${esc(c.id)}">Note for the PI (optional)</label><input class="field-input" type="text" id="note-${esc(c.id)}"></div>
            <div class="todo-actions"><button class="btn-clarify" type="button" data-decide="decline" data-change="${esc(c.id)}">Decline</button><button class="btn-accept" type="button" data-decide="apply" data-change="${esc(c.id)}">Apply change</button></div>
          </div>` : '';
      return `<li><strong>${esc(changeLabel(c))}</strong> — ${esc(c.reason || c.text || '')}${c.kind === 'wording' && c.text && c.reason ? ' · “' + esc(c.text) + '”' : ''}
        <span class="hc-meta">${esc(c.by)} · ${esc(c.at)} · ${open ? 'waiting for Admin' : esc(c.status) + (c.decisionNote ? ' — ' + esc(c.decisionNote) : '')}</span>${adminCtl}</li>`;
    }).join('');
    let form = '';
    if (isOwner() && req.status !== 'Withdrawn') {
      const livePosts = (req.posts || []).filter((p) => !p.withdrawn);
      const kinds = [['extend', 'Extend the deadline'], ['wording', 'Correct the wording'], ['withdraw', 'Withdraw a post']];
      const body = !changeKind ? '' : `<div class="hire-change-form">
        ${changeKind === 'extend' ? `<div class="form-field"><label for="chgDate">New deadline<span class="req-mark">*</span></label><input class="field-input" type="date" id="chgDate" min="${esc(H.addDays(H.todayKey(), 1))}" value="${esc(H.addDays((req.settings.deadline > H.todayKey() ? req.settings.deadline : H.todayKey()), 7))}"></div>` : ''}
        ${changeKind === 'withdraw' ? `<div class="form-field"><label for="chgPost">Post<span class="req-mark">*</span></label><select class="field-select" id="chgPost">${livePosts.map((p) => `<option value="${esc(p.id)}">${esc(H.postLabel(req, p.id))}</option>`).join('')}</select></div>` : ''}
        ${changeKind === 'wording' ? `<div class="form-field"><label for="chgText">What should change<span class="req-mark">*</span></label><textarea class="field-textarea" id="chgText" rows="3" placeholder="e.g. Post 1's experience should read 'embedded systems', not 'embedded software'"></textarea></div>` : ''}
        <div class="form-field"><label for="chgReason">Reason<span class="req-mark">*</span></label><input class="field-input" type="text" id="chgReason" placeholder="Goes to Admin with the request"></div>
        <div class="form-errors" id="chgErrors" hidden></div>
        <div class="todo-actions"><button class="btn-outline" type="button" data-change-kind="">Cancel</button><button class="btn-primary" type="button" data-action="send-change">Send to Admin</button></div>
      </div>`;
      form = `<p class="hire-sub-title">Ask Admin for a change</p>
        <div class="toggle-group">${kinds.filter((k) => k[0] !== 'withdraw' || livePosts.length).map((k) => `<button class="toggle-btn${changeKind === k[0] ? ' active' : ''}" type="button" data-change-kind="${k[0]}">${k[1]}</button>`).join('')}</div>${body}`;
    }
    if (!list && !form) return '';
    return `<section class="wizard-body-card"><h2 class="hire-card-title">Changes</h2>
      <p class="hire-card-sub">The ad can't be edited after publishing — changes go through Admin.</p>
      ${list ? `<ul class="hire-comment-list">${list}</ul>` : ''}${form}</section>`;
  }

  function render() {
    const root = $('hireRoot');
    const scrollEl = document.querySelector('.app-main');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    if (req.type === 'adhoc') {
      root.innerHTML = crumbsHtml() + headHtml() + '<div class="notice-line"><span class="nl-text">Adhoc hiring has no advertisement.</span><span class="nl-action"><a href="' + MyIITB.ROOT + 'drona/hiring/request/?id=' + encodeURIComponent(req.id) + '">Open the request</a></span></div>';
      return;
    }
    let body;
    if (req.status === 'Draft' || req.status === 'Awaiting PI approval') {
      body = `<div class="notice-line"><span class="nl-text">This request hasn't been submitted to Admin yet.</span><span class="nl-action"><a href="${MyIITB.ROOT}drona/hiring/request/?id=${encodeURIComponent(req.id)}">Open the request</a></span></div>`;
    } else if (isLive()) {
      body = liveHtml();
    } else {
      body = prepareHtml();
    }
    root.innerHTML = crumbsHtml() + headHtml() + body;
    if (scrollEl) scrollEl.scrollTop = keep;
  }

  function errors(id, msgs) {
    const el = $(id);
    if (!el) return;
    el.hidden = !msgs.length;
    el.innerHTML = msgs.length ? '<strong>Before you send</strong><ul>' + msgs.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>' : '';
  }

  function refresh() { req = State.findById('hiringRequests', req.id); render(); }

  function handle(action) {
    if (action === 'copy') {
      const pid = req.ad && req.ad.postingIds && req.ad.postingIds[0];
      const url = new URL(pid ? MyIITB.ROOT + 'careers/advertisement/?id=' + encodeURIComponent(pid) : location.href, location.href).href;
      const done = () => { flash = 'Link copied'; const b = document.querySelector('[data-action="copy"]'); if (b) { b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1600); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done); else done();
      return;
    }
    if (action === 'print') { window.print(); return; }
    if (action === 'regenerate') { adminDraft = H.generateAdText(req, '(assigned on publishing)'); flash = 'Regenerated from the request — not saved yet.'; render(); return; }
    if (action === 'save-ad') { adminDraft = $('adText').value; H.adminSaveAd(req, adminDraft); flash = 'Draft saved.'; refresh(); return; }
    if (action === 'publish') {
      const text = $('adText').value;
      const minKey = H.addDays(H.todayKey(), H.MIN_APPLICATION_DAYS);
      let r = req;
      if (!r.settings.deadline || r.settings.deadline < minKey) {
        r = H.save(Object.assign({}, r, { settings: Object.assign({}, r.settings, { deadline: minKey }) }), 'Deadline moved to ' + H.fmtKey(minKey) + ' (minimum ' + H.MIN_APPLICATION_DAYS + ' days)');
      }
      H.publish(r, text);
      adminDraft = null; flash = '';
      refresh(); return;
    }
    if (action === 'return') {
      const t = $('adReturn').value.trim();
      if (!t) { errors('adErrors', ['Add a comment so the PI knows what to change.']); $('adReturn').classList.add('field-invalid'); $('adReturn').focus(); return; }
      H.returnWithComment(req, t);
      location.href = session().home || MyIITB.ROOT + 'home/admin/';
      return;
    }
    if (action === 'simulate') {
      req = H.simulateDeadlinePassed(req);
      if (req.status === 'Scrutiny') { location.href = MyIITB.ROOT + 'drona/hiring/scrutiny/?id=' + encodeURIComponent(req.id); return; }
      render(); return;
    }
    if (action === 'sample') { H.sampleApplicants(req); location.href = MyIITB.ROOT + 'drona/hiring/scrutiny/?id=' + encodeURIComponent(req.id); return; }
    if (action === 'send-change') {
      const reason = ($('chgReason').value || '').trim();
      const msgs = [];
      const change = { kind: changeKind, reason };
      if (changeKind === 'extend') {
        change.newDeadline = $('chgDate').value;
        if (!change.newDeadline || change.newDeadline <= H.todayKey()) msgs.push('Pick a new deadline after today.');
      }
      if (changeKind === 'withdraw') change.postId = $('chgPost').value;
      if (changeKind === 'wording') { change.text = ($('chgText').value || '').trim(); if (!change.text) msgs.push('Say what should change.'); }
      if (!reason) msgs.push('Add a reason.');
      if (msgs.length) { errors('chgErrors', msgs); return; }
      H.requestChange(req, change);
      changeKind = '';
      refresh();
    }
  }

  // Autosave the Admin's draft while typing, so an open portal preview tab follows along (2026-11-10).
  let draftTimer = null;
  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      const fresh = State.findById('hiringRequests', req.id);
      if (!fresh || ['Submitted', 'With Admin'].indexOf(fresh.status) === -1) return;
      req = H.adminSaveAd(fresh, adminDraft) || fresh;
    }, 400);
  }

  function bind() {
    const root = $('hireRoot');
    root.addEventListener('click', (e) => {
      const kind = e.target.closest('[data-change-kind]');
      if (kind) { changeKind = kind.dataset.changeKind; render(); return; }
      const dec = e.target.closest('[data-decide]');
      if (dec) {
        const id = dec.dataset.change;
        const note = ($('note-' + id) || {}).value || '';
        const txt = $('wd-' + id);
        H.decideChange(req, id, dec.dataset.decide, { note: note.trim(), text: dec.dataset.decide === 'apply' && txt ? txt.value : '' });
        delete wordingDraft[id];
        refresh(); return;
      }
      const act = e.target.closest('[data-action]');
      if (act && !act.disabled) handle(act.dataset.action);
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'adText') { adminDraft = e.target.value; scheduleDraftSave(); }
      if (e.target.dataset.wording) wordingDraft[e.target.dataset.wording] = e.target.value;
    });
  }

  function boot() {
    return MyIITB.MockData.boot().then(() => {
      MyIITB.Chrome.applyHeader();
      if (MyIITB.Chrome.bindHubNav) MyIITB.Chrome.bindHubNav('team');
      if (MyIITB.Chrome.bindRoleSwitcher) MyIITB.Chrome.bindRoleSwitcher();
      const id = UI.qs('id');
      req = id ? State.findById('hiringRequests', id) : null;
      $('hireBackBtn').addEventListener('click', () => {
        location.href = isAdmin() ? (session().home || MyIITB.ROOT + 'home/admin/') : MyIITB.ROOT + 'drona/?view=team';
      });
      if (!req) { $('hireRoot').innerHTML = UI.emptyState('No hiring request found.'); return; }
      req = H.syncShortfall(req) || req;
      bind();
      render();
      if (MyIITB.StoreObserver) {
        MyIITB.StoreObserver.subscribe(() => {
          const fresh = State.findById('hiringRequests', req.id);
          if (!fresh) return;
          const typing = document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName) && $('hireRoot').contains(document.activeElement);
          if (typing && fresh.status === req.status) return;
          req = fresh;
          render();
        });
      }
    });
  }

  boot().catch((err) => {
    const root = $('hireRoot');
    if (root) root.innerHTML = UI.emptyState('Advertisement failed to load: ' + (err && err.message ? err.message : err));
    console.error(err);
  });
})(window);
