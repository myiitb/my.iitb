/**
 * Prototype V3 — newMouForm.js
 * New MOU or agreement (2026-12-02, user "port": the standalone v3 study standalone/new-mou-form.html as V3 —
 * mou-flow.md MOU-3 … MOU-9, UI-51; reworked AJ 3 Dec, user 9 Dec). One white container, three sections:
 *   Agreement details — Linked project (optional; its details as plain text under it) · Document type* · amend
 *     choice / blocked note · Link to another agreement? · Purpose* (+ what the MOU team will treat it as) · Do you
 *     have a draft ready?* Scope · duration · outlay come from a linked project (shown, not asked); with no project
 *     only Scope is asked (MOU-3, MOU-7, 10 Dec). Only the PI or the PI's delegate starts one (MOU-1, 10 Dec).
 *   Parties — Party 1 (a project's client prefilled, editable until Submit — MOU-6, 10 Dec), then its
 *     Contact: the project contact + "Legal contact: same as project contact", or four fields; "Add contact" adds more
 *     (user 9 Dec). Party 2+ in their own boxes (a project's other clients read-only), Add another party, PI, co-PIs
 *     (chips; a project's have no remove).
 *   Draft? No → the IITB templates as links right under the question; the PI makes the draft and uploads it later.
 *   Documents — Yes or No: Version 1 as the MOU page's Versions row (upload + "on an IITB template?" + comment, Drafted
 *     by under it). Submit is greyed until the file is in → With MOU team.
 *     Additional documents. Then the approval chain (UI-42) above Submit.
 * Real state, not the study's DATA copy: projects, mous, session, faculty / client directories.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  /* Purposes: Drona's 9 (MOU team, 20 Nov 2026) + Material transfer (user, 1 Dec). The IITB templates (the MOU team's 7)
     are State.MOU_TEMPLATES; categoryFor() names the one that matches. */
  const PURPOSES = ['Sponsored Project', 'Consultancy Project', 'Discussions', 'Licensing Technology', 'Material transfer', 'Donation Related',
    'Student Sponsorship', 'Setting up of Lab/Centre', 'Research Collaboration with University', 'Research Collaboration with Company', 'Any Other'];
  const WHAT_HINT = {
    mou: 'The main MOU with a party.',
    nda: 'A non-disclosure agreement.',
    agreement: 'Project specific, consultancy, material transfer or licence.',
    amendment: 'A change to an existing MOU or agreement.'
  };
  const WHAT_LABEL = { mou: 'MOU', nda: 'NDA', agreement: 'Agreement', amendment: 'Amendment' };

  /* Duration — one box, read into years / months / days (MOU-7). */
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const UNIT = { y: 'y', yr: 'y', yrs: 'y', year: 'y', years: 'y', m: 'm', mo: 'm', mos: 'm', month: 'm', months: 'm',
    w: 'w', wk: 'w', wks: 'w', week: 'w', weeks: 'w', d: 'd', day: 'd', days: 'd' };
  /* "2 years 6 months", "18 mo", "1 yr, 20 days" → {y, m, d}; null if any part can't be read; '' for empty. */
  function readDuration(text) {
    const t = String(text || '').trim().toLowerCase();
    if (!t) return '';
    const out = { y: 0, m: 0, d: 0 };
    const rest = t.replace(/(\d+)\s*([a-z]+)/g, (all, n, u) => { const k = UNIT[u]; if (!k) return all; if (k === 'w') out.d += 7 * n; else out[k] += +n; return ' '; });
    if (rest.replace(/\band\b|[,&+\s]/g, '')) return null;
    if (!out.y && !out.m && !out.d) return null;
    out.y += Math.floor(out.m / 12); out.m %= 12;
    return out;
  }
  const durWords = (r) => [r.y && plural(r.y, 'year'), r.m && plural(r.m, 'month'), r.d && plural(r.d, 'day')].filter(Boolean).join(' ');
  const durDays = (r) => r.y * 365 + r.m * 30 + r.d;
  MyIITB.MouDuration = { read: readDuration, words: durWords, days: durDays };

  function boot() {
    return MyIITB.MockData.boot().then((state) => {
  MyIITB.Chrome.applyHeader();
  MyIITB.Chrome.bindHubNav('mous');
  const UI = MyIITB.UI;
  const State = MyIITB.State;
  const esc = UI.escapeHtml;
  const $ = (id) => document.getElementById(id);
  const radio = (name) => (document.querySelector(`input[name="${name}"]:checked`) || {}).value || '';
  const setRadio = (name, v) => document.querySelectorAll(`input[name="${name}"]`).forEach((r) => { r.checked = r.value === v; });
  const mono = (t) => `<span class="mono">${esc(t)}</span>`;
  const session = State.getSession() || {};
  const castPi = (state.cast && state.cast.pi) || {};
  const piCode = session.code || castPi.code || '';
  const piName = session.name || castPi.name || 'PI';
  const piDept = session.dept || castPi.dept || '';
  const guide = piCode
    ? '(' + piCode + ') ' + piName + (piDept ? ' · ' + piDept : '')
    : piName;
  const FACULTY = MyIITB.FACULTY_DIRECTORY || [];
  const deptOf = (name) => ((FACULTY.find((f) => f.name === name) || {}).dept || '');

  $('mouPurposeSel').innerHTML = '<option value="">Select</option>' + PURPOSES.map((t) => `<option>${esc(t)}</option>`).join('');

  /* ---------- Projects ---------- */
  const projectSelect = $('mouProjectSelect');
  function myProjects() {
    return (State.list('projects') || []).filter((p) => piCode && p.piCode === piCode);
  }
  projectSelect.innerHTML = '<option value="">No project</option>' + myProjects().map((p) =>
    `<option value="${esc(p.id || p.code)}">${esc((p.code || '') + ' — ' + (p.title || 'Untitled'))}</option>`).join('');
  const fromProjectParam = new URLSearchParams(location.search).get('project');
  if (fromProjectParam) {
    const fp = State.findById('projects', fromProjectParam);
    if (fp && Array.from(projectSelect.options).some((o) => o.value === (fp.id || fp.code))) projectSelect.value = fp.id || fp.code;
  }
  const currentProject = () => (projectSelect.value ? State.findById('projects', projectSelect.value) : null);
  const projectByCode = (code) => (State.list('projects') || []).find((p) => p.code === code || p.id === code) || null;
  const projectStatusText = (p) => (((state.statuses || {}).projects || {})[p.status]) || p.status || '';
  const projectCoPis = (p) => (p.coPiInvites || []).filter((i) => i.status !== 'rejected').map((i) => i.name).filter(Boolean);
  const purposeOfProject = (p) => (p ? (/consult/i.test(p.typeLabel || p.type || '') ? 'Consultancy Project' : 'Sponsored Project') : '');

  /* ---------- Agreements (real mous[]) ---------- */
  const ALL_MOUS = (State.list('mous') || []).filter((m) => !/reject|abandon|withdrawn/i.test(m.status || ''));
  const codeOf = (m) => m.code || m.id;
  const idOf = (m) => m.id || m.code;
  const kindOf = (m) => (m.mouKind === 'master' || /master/i.test([m.mouType, m.mouCategory].join(' ')) ? 'master' : 'mou');
  const catOf = (m) => (m.mouCategory === 'Any Other' ? (m.mouCategoryOther || 'Any Other') : (m.mouCategory || m.mouType || m.category || ''));
  function validityOf(m) {
    const term = State.mouTermFromProjects && State.mouTermFromProjects(m);
    return (term && term.endLabel ? 'Until ' + term.endLabel : '') || m.validity || (typeof m.duration === 'string' ? m.duration : '') || '';
  }
  /* The PI's own agreements (MOU-4). */
  function poolMous() {
    return ALL_MOUS.filter((m) => piCode && m.piCode === piCode);
  }
  /* The project's agreements: its MOU / master MOU and any record with its code (or named in its MOU status) — most
     specific first (MOU-4). */
  function projectAgreements() {
    const p = currentProject(); if (!p) return [];
    const named = (String(p.mouStatus || '').match(/MOU\/[\w./-]+/i) || [])[0] || '';
    return ALL_MOUS.filter((m) => State.mouProjectCodes(m).indexOf(p.code) !== -1 || (named && codeOf(m) === named))
      .sort((a, b) => (kindOf(a) === 'master') - (kindOf(b) === 'master'));
  }
  /* The project's MOU: its own (not an NDA / agreement filed under it), else the master it sits under. The agreement
     the project form's step 3 started (fromProjectForm, an MOU or an agreement) is the project's own too (MOU-6). */
  function projectMou() {
    const list = projectAgreements();
    const own = (m) => !m.docType || m.docType === 'mou' || (m.fromProjectForm && m.docType === 'agreement');
    return list.find((m) => kindOf(m) !== 'master' && own(m)) || list.find((m) => kindOf(m) === 'master') || null;
  }
  /* none = no project · nomou = project, no MOU yet · mou = project with its MOU · master = under a master MOU */
  function situation() {
    if (!currentProject()) return 'none';
    const pm = projectMou();
    return !pm ? 'nomou' : kindOf(pm) === 'master' ? 'master' : 'mou';
  }

  const st = { linked: null, purposeByHand: false, lastWhat: '' };
  const parentMou = () => st.linked;
  const what = () => radio('mouWhat');

  /* Purpose preselected from the answers above: NDA → Discussions; amendment → the parent's; else the project's type
     (or the linked parent's project). Returns [purpose, where from]. */
  function defaultPurpose() {
    const w = what(), p = currentProject(), par = parentMou();
    if (w === 'nda') return ['Discussions', '· from NDA'];
    if (w === 'amendment' && par) {
      const pp = State.mouProjectCodes(par).map(projectByCode).filter(Boolean)[0];
      const v = (PURPOSES.indexOf(par.mouPurpose) !== -1 ? par.mouPurpose : '') || purposeOfProject(pp) ||
        (/sponsored/i.test([par.category, par.mouType].join(' ')) ? 'Sponsored Project' : '');
      return v ? [v, `· same as ${codeOf(par)}`] : ['', ''];
    }
    if (p) return [purposeOfProject(p), `· from ${p.code}`];
    if (par) {
      const pp = State.mouProjectCodes(par).map(projectByCode).filter(Boolean)[0];
      if (pp) return [purposeOfProject(pp), `· from ${codeOf(par)}`];
    }
    return ['', ''];
  }
  /* What the MOU team will treat it as, and the template that goes with it (study categoryFor, unchanged). */
  function categoryFor() {
    const w = what(), pur = $('mouPurposeSel').value, par = parentMou(), proj = pur === 'Sponsored Project' || pur === 'Consultancy Project';
    if (w === 'amendment') return { cat: 'Amendment', tpl: 'Amendment template' };
    if (w === 'nda') return { cat: 'Non-disclosure agreement (NDA)', tpl: 'NDA template' };
    if (!w || !pur) return null;
    if (pur === 'Material transfer') return { cat: 'Material transfer agreement (MTA)', tpl: 'MTA template' };
    if (pur === 'Licensing Technology') return { cat: 'Licence agreement', tpl: '', team: true };
    if (w === 'mou') return { cat: 'General MOU', tpl: 'General MOU template' };
    if (proj && (par || (currentProject() && pur === 'Sponsored Project'))) return { cat: 'Project specific agreement', tpl: 'Project Specific Agreement template' };
    if (pur === 'Consultancy Project') return { cat: 'Consultancy agreement', tpl: 'Consultancy template' };
    if (par) return { cat: 'Statement of work (SOW) under ' + codeOf(par), tpl: 'General Research Agreement template' };
    return { cat: 'Research agreement', tpl: 'General Research Agreement template' };
  }

  /* ---------- The matrix: one pass sets every dependent row ---------- */
  function syncWhat() {
    const w = what(), sit = situation(), p = currentProject(), pm = projectMou();
    $('mouWhatHint').textContent = WHAT_HINT[w] || '';
    // Project with an MOU + "MOU": no second MOU — amend it, or a new agreement under it.
    const ask = w === 'mou' && (sit === 'mou' || sit === 'master');
    $('mouAmendAsk').hidden = !ask;
    if (ask) {
      $('mouAmendAskText').innerHTML = sit === 'master' ? `This project is under the master MOU ${mono(codeOf(pm))}. What is this request?`
        : `This project already has an MOU (${mono(codeOf(pm))}). What is this request?`;
      $('mouAmendPickA').innerHTML = `Amend ${mono(codeOf(pm))}`;
    }
    setRadio('mouAmendPick', '');
    // Amendment with a project that has no MOU: nothing to amend.
    const blocked = w === 'amendment' && sit === 'nomou';
    $('mouBlockNote').hidden = !blocked;
    if (blocked) $('mouBlockNoteText').textContent = `${p.code} does not have an MOU yet, so there is nothing to amend. Select MOU, NDA or Agreement instead.`;
    syncLink();
    syncPurpose();
  }
  /* Purpose: shown once a type is picked (and not blocked); preselected until the PI changes it. */
  function syncPurpose() {
    const show = !!what() && $('mouBlockNote').hidden;
    $('mouPurposeRow').hidden = !show;
    if (show && !st.purposeByHand && !$('mouPurposeSel').value) {
      const d = defaultPurpose();
      $('mouPurposeSel').value = d[0]; $('mouPurposeFrom').textContent = d[0] ? d[1] : '';
    }
    $('mouPurposeOtherField').hidden = !show || $('mouPurposeSel').value !== 'Any Other';
    const c = show ? categoryFor() : null;
    $('mouCatLine').innerHTML = !c ? (show ? 'Pick a purpose to see how the MOU team will file it.' : '')
      : c.team ? `The MOU team will treat this as: <strong>${esc(c.cat)}</strong> · the licensing team drafts and handles it.`
        : `The MOU team will treat this as: <strong>${esc(c.cat)}</strong> · they can change this.`;
    syncShape();
  }
  /* A project with an agreement pre-answers the link (Yes + its first agreement); the PI can change or clear it. */
  function prefillLink() {
    const first = projectAgreements()[0];
    st.linked = first || null;
    setRadio('mouLink', first ? 'yes' : 'no');
    $('mouLinkSel').dataset.pool = '';
  }
  /* Link row: always shown, before a type too; an amendment asks which agreement it amends (required). Blocked: hidden. */
  function syncLink() {
    const w = what(), mine = projectAgreements(), p = currentProject();
    const required = w === 'amendment';
    $('mouLinkRow').hidden = !$('mouBlockNote').hidden;
    $('mouLinkAsk').hidden = required;
    $('mouLinkSelLabel').textContent = required ? 'Which agreement are you amending?' : 'Which agreement?';
    const rest = poolMous().filter((m) => mine.indexOf(m) === -1);
    const o = (m, tag) => `<option value="${esc(idOf(m))}">${esc(codeOf(m))} — ${esc(m.party || m.title || '')}${tag ? ' · ' + esc(tag) : ''}</option>`;
    const key = (p ? p.code : '') + '|' + mine.map(codeOf).join(',');
    if ($('mouLinkSel').dataset.pool !== key) {
      $('mouLinkSel').innerHTML = '<option value="">Select</option>' +
        (mine.length ? `<optgroup label="${esc(p.code)}'s agreements">${mine.map((m) => o(m, kindOf(m) === 'master' ? 'master MOU' : 'project MOU')).join('')}</optgroup>` +
          (rest.length ? '<optgroup label="Your other agreements">' : '') : '') +
        rest.map((m) => o(m)).join('') + (mine.length && rest.length ? '</optgroup>' : '');
      $('mouLinkSel').dataset.pool = key;
      $('mouLinkSel').value = st.linked ? idOf(st.linked) : '';
    }
    const showSel = required || radio('mouLink') === 'yes';
    $('mouLinkField').hidden = !showSel;
    if (!showSel && st.linked) { st.linked = null; $('mouLinkSel').value = ''; }
    const fromProject = st.linked && mine.indexOf(st.linked) !== -1;
    $('mouLinkInfo').textContent = showSel && st.linked
      ? [fromProject ? 'From ' + p.code : '', catOf(st.linked), st.linked.statusLabel || st.linked.status, validityOf(st.linked)].filter(Boolean).join(' · ')
      : showSel ? 'Its party fills Party 1.' : 'The MOU team can link it later if needed.';
  }

  /* MOU · NDA · Agreement keep everything below; only a move to / from Amendment resets link + purpose (MOU-4). */
  const onWhat = () => {
    const now = what(), was = st.lastWhat; st.lastWhat = now;
    if (was && (now === 'amendment') !== (was === 'amendment')) { prefillLink(); st.purposeByHand = false; $('mouPurposeSel').value = ''; }
    syncWhat();
  };
  document.querySelectorAll('input[name="mouWhat"]').forEach((r) => r.addEventListener('change', onWhat));
  document.querySelectorAll('input[name="mouAmendPick"]').forEach((r) => r.addEventListener('change', (e) => { setRadio('mouWhat', e.target.value); onWhat(); }));
  $('mouPurposeSel').addEventListener('change', () => { st.purposeByHand = true; $('mouPurposeFrom').textContent = ''; syncPurpose(); });
  document.querySelectorAll('input[name="mouLink"]').forEach((r) => r.addEventListener('change', () => { syncLink(); syncPurpose(); }));
  $('mouLinkSel').addEventListener('change', (e) => {
    const m = e.target.value ? (ALL_MOUS.find((x) => idOf(x) === e.target.value) || null) : null;
    st.linked = m;
    if (m) linkFillsParty(m);
    syncLink(); syncPurpose();
  });
  /* The linked agreement brings its party (editable). With a project the project's party stays; a different party on
     the linked agreement is added as another party. Seed MOUs carry no contacts. */
  function linkFillsParty(m) {
    const code = codeOf(m);
    if (currentProject()) {
      if (m.party && m.party !== $('mouPartyName').value.trim() && !otherParties.some((o) => o.name === m.party)) {
        otherParties.push(newParty({ name: m.party, type: m.partyType, from: code }));
        renderOthers();
      }
    } else if (m.party) {
      $('mouPartyName').value = m.party;
      setPartyType(m.partyType || '');
      $('mouPartyFrom').textContent = '· from ' + code;
      syncCountry();
    }
  }

  /* ---------- Draft or not → Documents (MOU-9, AJ 3 Dec, user 9 Dec) ----------
     No → only the IITB templates as links, right under the question, the category's match first. The PI downloads one,
     saves the form as a draft, makes the draft with the party and uploads it here later.
     Both → Version 1 as the Versions row in Documents: upload + comment, Drafted by Client · PI
     under it. Submit stays greyed until the file is in; it always goes to the MOU team. */
  function syncShape() {
    const mode = radio('mouMode');
    $('mouModeHint').textContent = mode === 'review' ? "Upload the party's draft under Documents below. It goes to the MOU team."
      : mode === 'create' ? "Send the party a template; your work is saved as a draft. Upload the party's draft under Documents when it comes back." : '';
    $('mouV1Empty').hidden = !!mode;
    $('mouV1Wrap').hidden = !mode;
    $('mouV1Upload').hidden = !mode;
    $('mouTplLinks').hidden = mode !== 'create';
    const c = categoryFor(), first = c && c.tpl ? c.tpl : '';
    const list = $('mouTplList');
    if (list.dataset.first !== first || !list.innerHTML) {
      list.dataset.first = first;
      list.innerHTML = State.mouTemplatesFirst(first).map((t) =>
        `<a class="doc-link" href="../document/?doc=${esc(t.id)}" target="_blank" rel="noopener">${esc(t.name)}</a>`).join('');
    }
    syncLines();
  }
  function syncLines() {
    const mode = radio('mouMode');
    $('mouV1Lines').hidden = !(mode && !!mouUploadedFile);
    renderDrafted();
    syncSubmit();
  }
  /* Drafted by (MOU-9, user 9 Dec): the first draft always comes from the party, never the PI. One party → its name;
     several → the PI picks which one sent it. */
  let draftedBy = '', draftedPicked = false; // picked = the PI chose it among several parties
  const draftParties = () => [$('mouPartyName').value.trim()].concat(otherParties.map((o) => String(o.name || '').trim())).filter(Boolean);
  function renderDrafted() {
    const ps = draftParties();
    if (ps.length === 1) draftedBy = ps[0];
    else if (ps.indexOf(draftedBy) < 0 || !draftedPicked) draftedBy = '';
    const box = $('mouDraftedOpts'), key = JSON.stringify([ps, draftedBy]);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = ps.length < 2 ? '<span class="version-line-value">' + esc(ps[0] || 'The party') + '</span>'
      : ps.map((p, i) => '<label class="radio-option"><input type="radio" name="mouDraftedPick" value="' + i + '"' +
        (p === draftedBy ? ' checked' : '') + '> <span>' + esc(p) + '</span></label>').join('');
  }
  $('mouDraftedOpts').addEventListener('change', (e) => {
    const r = e.target.closest('input[name="mouDraftedPick"]'); if (!r) return;
    draftedBy = draftParties()[Number(r.value)] || '';
    draftedPicked = !!draftedBy;
    $('mouDraftedOpts').dataset.key = JSON.stringify([draftParties(), draftedBy]);
    extraChanged();
  });
  // Submit is greyed until the draft is uploaded (MOU-9, AJ 3 Dec); the draft autosaves meanwhile.
  function syncSubmit() {
    const off = !mouUploadedFile;
    $('mouSubmitBtn').disabled = off;
    // The reason is the tooltip only (MOU-9, user 15 Dec), dropped once Submit opens.
    $('mouSubmitWrap').title = off ? 'Upload the draft to submit. Your work is saved as a draft until then.' : '';
    $('mouSubmitHint').hidden = !off;
  }
  document.querySelectorAll('input[name="mouMode"]').forEach((r) => r.addEventListener('change', syncShape));

  /* ---------- Typeahead (V3 .typeahead-results / .typeahead-item) ---------- */
  function typeahead(input, box, search, render, onPick) {
    let items = [];
    const open = () => {
      items = search(input.value.trim());
      box.innerHTML = items.length ? items.map((it, i) => `<div class="typeahead-item" data-i="${i}">${render(it)}</div>`).join('')
        : (input.value.trim() && search.empty ? `<div class="typeahead-empty">${esc(search.empty)}</div>` : '');
      box.style.display = box.innerHTML ? 'block' : 'none';
    };
    input.addEventListener('input', open);
    input.addEventListener('focus', open);
    input.addEventListener('blur', () => setTimeout(() => { box.style.display = 'none'; }, 150));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') box.style.display = 'none'; });
    box.addEventListener('mousedown', (e) => {
      const it = e.target.closest('.typeahead-item'); if (!it) return;
      // Blur first, so the typed text's own change event lands before the pick re-renders the box (Party 2+).
      e.preventDefault(); input.blur(); onPick(items[Number(it.dataset.i)]); box.style.display = 'none';
    });
  }
  const CLIENTS = MyIITB.CLIENT_DIRECTORY || [];
  const clientSearch = (q) => (q.length < 1 ? [] : CLIENTS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8));
  const clientRender = (c) => `<div class="ti-name">${esc(c.name)}</div><div class="ti-meta">${esc(c.kind)} · in the client directory</div>`;
  /* A party's address (MOU-8, user 9 Dec): the project's client address, else the client directory's, by name. */
  const directoryAddress = (name) => { const c = CLIENTS.find((x) => x.name === name); return (c && c.address) || ''; };

  /* ---------- PI, co-PIs (faculty directory search; a project's co-PIs are plain chips, no remove — MOU-6) ---------- */
  $('mouPiText').innerHTML = esc(piName) + (piDept ? ' <span class="hint">· ' + esc(piDept) + ' (you)</span>' : '');
  const coPis = []; // {name, dept, fixed}
  function renderCoPis() {
    $('mouCoPiChips').innerHTML = coPis.map((c, i) =>
      `<span class="chip">${esc(c.name)}${c.dept ? ' <span class="chip-meta">' + esc(c.dept) + '</span>' : ''}${c.fixed ? '' : `<button type="button" data-remove-copi="${i}" aria-label="Remove ${esc(c.name)}">&times;</button>`}</span>`).join('');
  }
  $('mouCoPiChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove-copi]'); if (!b) return;
    coPis.splice(Number(b.dataset.removeCopi), 1); renderCoPis(); extraChanged();
  });
  const facultySearch = (q) => {
    q = q.toLowerCase();
    if (q.length < 2) return [];
    return FACULTY.filter((f) => !coPis.some((c) => c.name === f.name) && f.name !== piName)
      .filter((f) => [f.name, f.code, f.dept, f.designation].concat(f.topics || []).join(' ').toLowerCase().indexOf(q) !== -1)
      .slice(0, 12);
  };
  facultySearch.empty = 'No matching faculty found';
  typeahead($('mouCoPiSearch'), $('mouCoPiResults'), facultySearch,
    (f) => `<div class="ti-name">${esc(f.name)}</div><div class="ti-meta">${esc(f.dept || '')}</div>`,
    (f) => { coPis.push({ name: f.name, dept: f.dept || '' }); $('mouCoPiSearch').value = ''; renderCoPis(); extraChanged(); });

  /* ---------- Party 1 ---------- */
  const PARTY_TYPES = Array.from($('mouPartyTypeSel').options).map((o) => o.value).filter(Boolean);
  const setPartyType = (v) => { $('mouPartyTypeSel').value = PARTY_TYPES.indexOf(v) !== -1 ? v : ''; syncPartyTypeOther(); };
  const getPartyType = () => $('mouPartyTypeSel').value;
  const syncPartyTypeOther = () => { $('mouPartyTypeOtherField').hidden = getPartyType() !== 'Any Other'; };
  /* A project's client type in the party-type words (projects say e.g. "Indian Industry"). */
  function partyTypeFromProject(p) {
    const t = String(p.clientType || p.agency || '');
    if (PARTY_TYPES.indexOf(t) !== -1) return t;
    if (/gov/i.test(t)) return 'Government';
    if (/academ|univ|institut/i.test(t)) return 'Academic';
    if (/industr|company|private|pvt|ltd/i.test(t)) return p.nationality && p.nationality !== 'Indian' ? 'Multi National Company' : 'Indian Company';
    return '';
  }
  /* Country: its own field, preselected where the party type says it (India for Indian types; never for a foreign individual). */
  const COUNTRIES = ['India', 'Australia', 'Bangladesh', 'Belgium', 'Brazil', 'Canada', 'China', 'Denmark', 'Finland', 'France',
    'Germany', 'Israel', 'Italy', 'Japan', 'Malaysia', 'Nepal', 'Netherlands', 'New Zealand', 'Norway', 'Singapore',
    'South Africa', 'South Korea', 'Spain', 'Sri Lanka', 'Sweden', 'Switzerland', 'Taiwan', 'United Arab Emirates',
    'United Kingdom', 'United States', 'Other'];
  const INDIAN_TYPES = ['Indian Company', 'Indian Individual', 'Government'];
  const countryOpts = (type, v) => '<option value="">Select country</option>' + COUNTRIES.map((c) =>
    '<option' + (c === v ? ' selected' : '') + (c === 'India' && type === 'Foreign Individual' ? ' disabled' : '') + '>' + esc(c) + '</option>').join('');
  const countryFor = (type, v) => (type === 'Foreign Individual' && v === 'India') ? '' : (!v && INDIAN_TYPES.indexOf(type) !== -1 ? 'India' : v);
  function syncCountry() {
    const type = getPartyType();
    $('mouPartyCountry').innerHTML = countryOpts(type, countryFor(type, $('mouPartyCountry').value));
    syncPartyTypeOther();
  }
  $('mouPartyTypeSel').addEventListener('change', (e) => { if (e.isTrusted) $('mouCountryFrom').textContent = ''; syncCountry(); });
  // Only the PI's own pick drops the "from" mark, not a draft restore.
  $('mouPartyCountry').addEventListener('change', (e) => { if (e.isTrusted) $('mouCountryFrom').textContent = ''; });
  // An edited address is the PI's, no longer "from" the project (MOU-8, user 10 Dec).
  $('mouPartyAddress').addEventListener('input', (e) => {
    if (e.target.value !== (e.target.dataset.prefill || '')) $('mouPartyAddressFrom').textContent = '';
  });
  syncCountry();
  typeahead($('mouPartyName'), $('mouPartyResults'), clientSearch, clientRender, (c) => {
    $('mouPartyName').value = c.name; setPartyType(c.kind); $('mouPartyFrom').textContent = ''; syncCountry();
    if (!$('mouPartyAddress').value.trim()) $('mouPartyAddress').value = c.address || '';
    // The directory's contact fills an empty legal contact (no project), as it filled the primary contact before.
    if (!currentProject() && !['mouLegalName', 'mouLegalDesig', 'mouLegalEmail', 'mouLegalPhone'].some((id) => $(id).value.trim())) {
      $('mouLegalName').value = c.contactName || ''; $('mouLegalDesig').value = c.contactDesignation || '';
      $('mouLegalEmail').value = c.contactEmail || ''; $('mouLegalPhone').value = c.contactPhone || '';
    }
    renderChain(); extraChanged();
  });
  $('mouPartyName').addEventListener('input', (e) => { if (e.isTrusted) $('mouPartyFrom').textContent = ''; });

  /* ---------- Contact, inside the Party 1 box (MOU-8, AJ 3 Dec, user 9 Dec) ----------
     With a project: "Project contact" as read-only text and "Legal contact: same as project contact" (ticked); untick →
     the legal contact's four fields. No project → the four fields at once. "Add contact" adds a set in its own box. */
  let projectContact = null; // { name, designation, email, phone } from the linked project — the first of projectContacts
  let projectContacts = []; // every contact of the linked project (MOU-8, 2026-12-10)
  const legalMore = []; // more legal contacts: { name, designation, email, phone }
  function syncLegal() {
    const hasProj = !!(currentProject() && projectContact && projectContact.name);
    $('mouLegalProject').hidden = !hasProj;
    $('mouLegalProjectFrom').textContent = hasProj ? '· from ' + currentProject().code : '';
    if (hasProj) {
      const line = (c) => [esc(c.name), esc(c.designation), esc(c.email), c.phone ? mono(c.phone) : ''].filter(Boolean).join(' · ');
      const all = projectContacts.length ? projectContacts : [projectContact];
      $('mouLegalProjectText').innerHTML = all.map(line).join('<br>');
    }
    $('mouLegalFields').hidden = hasProj && $('mouLegalSame').checked;
  }
  $('mouLegalSame').addEventListener('change', syncLegal);
  function renderLegalMore() {
    $('mouLegalMore').innerHTML = legalMore.map((c, i) => {
      const n = i + 2;
      const id = 'mouLegal' + n;
      const f = (k, label, type, ph, req) => `<div class="form-field"><label for="${id}${k}">${label}${req ? '<span class="req-mark" aria-hidden="true">*</span>' : ' <span class="hint">(optional)</span>'}</label>` +
        `<input class="field-input" type="${type}" id="${id}${k}" data-lk="${k}" value="${esc(c[k] || '')}" placeholder="${ph}" autocomplete="off"></div>`;
      return `<div class="party-box legal-box" data-legal="${i}">
        <div class="party-box-head"><span>Legal contact ${n}</span>
          <button type="button" class="party-del" data-legal-del="${i}" aria-label="Remove legal contact ${n}"><svg aria-hidden="true"><use href="#icon-trash"></use></svg></button></div>
        <div class="form-row">${f('name', 'Name', 'text', 'Full name', true)}${f('designation', 'Designation', 'text', 'e.g. Head, Legal', false)}</div>
        <div class="form-row">${f('email', 'Email', 'email', 'Official email', true)}${f('phone', 'Phone', 'text', 'Phone number', true)}</div>
      </div>`;
    }).join('');
  }
  $('mouAddLegalBtn').addEventListener('click', () => {
    legalMore.push({ name: '', designation: '', email: '', phone: '' });
    renderLegalMore();
    extraChanged();
    const boxes = $('mouLegalMore').querySelectorAll('.legal-box');
    const last = boxes[boxes.length - 1];
    last.scrollIntoView({ behavior: 'smooth', block: 'center' });
    last.querySelector('[data-lk="name"]').focus({ preventScroll: true });
  });
  $('mouLegalMore').addEventListener('input', (e) => {
    const k = e.target.dataset.lk; const box = e.target.closest('[data-legal]'); if (!k || !box) return;
    legalMore[Number(box.dataset.legal)][k] = e.target.value;
  });
  $('mouLegalMore').addEventListener('click', (e) => {
    const b = e.target.closest('[data-legal-del]'); if (!b) return;
    legalMore.splice(Number(b.dataset.legalDel), 1); renderLegalMore(); extraChanged();
  });
  /* Saved legalContacts[] (MOU-8): the first is the project contact (sameAsProject) or the typed one; then the rest. */
  function legalContacts() {
    const out = [];
    const t = (v) => String(v || '').trim();
    if (!$('mouLegalProject').hidden && $('mouLegalSame').checked) {
      out.push({ name: t(projectContact.name), designation: t(projectContact.designation), email: t(projectContact.email), phone: t(projectContact.phone), sameAsProject: true });
    } else {
      const c = { name: t($('mouLegalName').value), designation: t($('mouLegalDesig').value), email: t($('mouLegalEmail').value), phone: t($('mouLegalPhone').value), sameAsProject: false };
      if (c.name || c.designation || c.email || c.phone) out.push(c);
    }
    legalMore.forEach((c) => {
      const x = { name: t(c.name), designation: t(c.designation), email: t(c.email), phone: t(c.phone), sameAsProject: false };
      if (x.name || x.designation || x.email || x.phone) out.push(x);
    });
    return out;
  }

  /* ---------- Party 2, 3 … one box each (UI-51 repeated items) ----------
     A linked project's other clients come in fixed (MOU-6): name and type as read-only text, no delete; country,
     address and contact are fields filled from the project / directory, and the PI can change them (user 10 Dec). */
  const otherParties = [];
  function newParty(x) {
    x = x || {};
    const type = PARTY_TYPES.indexOf(x.type) !== -1 ? x.type : '';
    return { name: x.name || '', type, typeOther: '', typeLabel: x.typeLabel || '', from: x.from || '', fixed: !!x.fixed, fromProject: !!x.fromProject,
      address: x.address || '', country: countryFor(type, x.country === 'Outside India' ? '' : (x.country || '')),
      contactName: x.contactName || '', contactDesignation: x.contactDesignation || '', contactEmail: x.contactEmail || '', contactPhone: x.contactPhone || '' };
  }
  function renderOthers() {
    $('mouOtherParties').innerHTML = otherParties.map((o, i) => {
      const n = i + 2;
      const id = 'mouParty' + n;
      const from = o.from ? '· from ' + esc(o.from) : '';
      const nameType = o.fixed ? `<div class="form-row">
        <div class="form-field"><label>Party name <span class="hint">${from}</span></label><p class="ro-value">${esc(o.name)}</p></div>
        <div class="form-field"><label>Party type</label><p class="ro-value">${esc(o.type || o.typeLabel || '—')}</p></div>
      </div>` : `<div class="form-row">
        <div class="form-field typeahead-wrap">
          <label for="${id}Name">Party name<span class="req-mark" aria-hidden="true">*</span> <span class="hint">${from}</span></label>
          <div class="typeahead-anchor"><input class="field-input" type="text" id="${id}Name" data-k="name" value="${esc(o.name)}" placeholder="Full legal name of the organisation" autocomplete="off">
            <div class="typeahead-results" style="display:none;"></div></div>
        </div>
        <div class="form-field">
          <label for="${id}Type">Party type<span class="req-mark" aria-hidden="true">*</span></label>
          <select class="field-select" id="${id}Type" data-k="type"><option value="">Select type</option>${PARTY_TYPES.map((t) => `<option${t === o.type ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
        </div>
      </div>`;
      // Country and address are fields for every party, a project's client too (MOU-6, user 10 Dec).
      const country = `<div class="form-field">
            <label for="${id}Country">Country<span class="req-mark" aria-hidden="true">*</span></label>
            <select class="field-select" id="${id}Country" data-k="country">${countryOpts(o.type, o.country)}</select>
          </div>`;
      return `<div class="party-box" data-i="${i}">
      <div class="party-box-head"><span>Party ${n}</span>
        ${o.fixed ? '' : `<button type="button" class="party-del" data-del="${i}" aria-label="Remove Party ${n}"><svg aria-hidden="true"><use href="#icon-trash"></use></svg></button>`}</div>
      ${nameType}
      <div class="party-where">
        ${o.type === 'Any Other' && !o.fixed ? `<div class="form-field">
          <label for="${id}TypeOther">Specify party type<span class="req-mark" aria-hidden="true">*</span></label>
          <input class="field-input" type="text" id="${id}TypeOther" data-k="typeOther" value="${esc(o.typeOther)}">
        </div>` : ''}
        <div class="form-field">
          <label for="${id}Address">Address<span class="req-mark" aria-hidden="true">*</span></label>
          <textarea class="field-textarea" id="${id}Address" data-k="address" rows="3" placeholder="Street address, city, state, PIN / ZIP">${esc(o.address)}</textarea>
        </div>
        <div class="form-row">
          ${country}
          <div></div>
        </div>
      </div>
      <div class="form-field party-contact">
        <label>Primary contact<span class="req-mark" aria-hidden="true">*</span></label>
        <div class="mou-contact-fields">
          <div class="form-row">
            <input class="field-input" type="text" data-k="contactName" value="${esc(o.contactName)}" placeholder="Full name" aria-label="Party ${n} contact name">
            <input class="field-input" type="text" data-k="contactDesignation" value="${esc(o.contactDesignation)}" placeholder="Designation (optional)" aria-label="Party ${n} designation">
          </div>
          <div class="form-row">
            <input class="field-input" type="email" data-k="contactEmail" value="${esc(o.contactEmail)}" placeholder="Official email" aria-label="Party ${n} contact email">
            <input class="field-input" type="text" data-k="contactPhone" value="${esc(o.contactPhone)}" placeholder="Phone number" aria-label="Party ${n} contact phone">
          </div>
        </div>
      </div>
    </div>`;
    }).join('');
    $('mouOtherParties').querySelectorAll('.party-box').forEach((box) => {
      const o = otherParties[Number(box.dataset.i)];
      const nameEl = box.querySelector('[data-k="name"]');
      if (!nameEl) return; // a project's client: no search
      typeahead(nameEl, box.querySelector('.typeahead-results'), clientSearch, clientRender, (c) => {
        Object.assign(o, { name: c.name, type: PARTY_TYPES.indexOf(c.kind) !== -1 ? c.kind : o.type, from: '' });
        o.country = countryFor(o.type, o.country);
        if (!o.contactName) Object.assign(o, { contactName: c.contactName || '', contactDesignation: c.contactDesignation || '', contactEmail: c.contactEmail || '', contactPhone: c.contactPhone || '' });
        if (!o.address.trim()) o.address = c.address || '';
        renderOthers();
        extraChanged();
      });
    });
  }
  $('mouAddPartyBtn').addEventListener('click', () => {
    otherParties.push(newParty());
    renderOthers();
    extraChanged();
    const boxes = $('mouOtherParties').querySelectorAll('.party-box');
    const last = boxes[boxes.length - 1];
    last.scrollIntoView({ behavior: 'smooth', block: 'center' });
    last.querySelector('[data-k="name"]').focus({ preventScroll: true });
  });
  $('mouOtherParties').addEventListener('input', (e) => {
    const k = e.target.dataset.k; const box = e.target.closest('.party-box'); if (!k || !box) return;
    otherParties[Number(box.dataset.i)][k] = e.target.value;
  });
  $('mouOtherParties').addEventListener('change', (e) => {
    const k = e.target.dataset.k; const box = e.target.closest('.party-box'); if (!k || !box) return;
    const o = otherParties[Number(box.dataset.i)];
    o[k] = e.target.value;
    if (k === 'type') { o.country = countryFor(o.type, o.country); renderOthers(); }
  });
  $('mouOtherParties').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]'); if (!btn) return;
    otherParties.splice(Number(btn.dataset.del), 1); renderOthers(); extraChanged();
  });

  /* ---------- Project: its details read-only (MOU-6, AJ 3 Dec, user 9–10 Dec) ----------
     Under the picker as plain text: type · client · duration · status · its MOU / agreements, then the brief. Party 1 =
     its client: name and type read-only; country (from nationality) and address (from the project / directory) filled
     into fields the PI can change. Its other clients the same way (no delete), its co-PIs as plain chips, its contact as
     the legal contact. No project → every field open. */
  const realText = (v) => { const t = String(v == null ? '' : v).trim(); return t && t !== '—' ? t : ''; };
  const countryFromNationality = (n) => (/^indian$/i.test(n || '') ? 'India' : /^foreign$/i.test(n || '') ? 'Outside India' : '');
  const countryFromKind = (k) => (!k ? '' : /foreign|multi national/i.test(k) ? 'Outside India' : 'India');
  /* "Dr. S. Ramamurthy, Director" → name + designation, unless the project keeps the designation on its own. */
  /* All of a project's contacts (MOU-8, 2026-12-10): contacts[] on projects from the step form, else the old single one. */
  function contactsOfProject(p) {
    const list = (Array.isArray(p && p.contacts) ? p.contacts : []).filter((c) => c && realText(c.name))
      .map((c) => ({ name: realText(c.name), designation: realText(c.designation), email: realText(c.email), phone: realText(c.phone) }));
    if (list.length) return list;
    const one = contactOfProject(p);
    return one.name ? [one] : [];
  }
  function contactOfProject(p) {
    const whole = realText(p.contactPerson) || realText(p.contactName);
    let name = whole, desig = realText(p.contactDesignation);
    if (!desig && whole.indexOf(',') !== -1) { name = whole.slice(0, whole.indexOf(',')).trim(); desig = whole.slice(whole.indexOf(',') + 1).trim(); }
    return { name, designation: desig, email: realText(p.contactEmail), phone: realText(p.contactPhone) };
  }
  let projectParty = null; // { name, type, country } of Party 1 from the project
  function applyFromProject() {
    const p = currentProject();
    const from = p ? '· from ' + p.code : '';
    const pm = projectMou();
    const more = p ? projectAgreements().filter((m) => m !== pm) : [];
    const mouLine = !p ? '' : !pm ? 'no MOU yet'
      : kindOf(pm) === 'master' ? 'under master MOU ' + codeOf(pm)
        : (pm.docType && pm.docType !== 'mou' ? 'agreement: ' : 'MOU: ') + codeOf(pm) + (pm.status && !/^active/i.test(pm.status) ? ' (' + pm.status + ')' : '');
    $('mouProjectHint').textContent = !p ? 'You can also link this later, when you submit your project proposal.'
      : [p.typeLabel || p.type, p.clientName || p.agency, realText(p.duration), projectStatusText(p), mouLine,
        more.length ? 'also ' + more.map(codeOf).join(', ') : ''].filter(Boolean).join(' · ');
    $('mouProjectBrief').textContent = p && realText(p.brief) ? realText(p.brief) : '';
    $('mouProjectBrief').hidden = !(p && realText(p.brief));
    // Co-PIs: the project's, as plain chips (no remove); any added by hand stay removable.
    coPis.length = 0;
    if (p) projectCoPis(p).forEach((n) => coPis.push({ name: n, dept: deptOf(n), fixed: true }));
    renderCoPis();
    $('mouCoPiFrom').textContent = p && coPis.length ? from : '';
    // A previous project's clients go; this project's come in, editable and removable until Submit (MOU-6, 10 Dec).
    for (let i = otherParties.length - 1; i >= 0; i--) if (otherParties[i].fromProject || otherParties[i].fixed) otherParties.splice(i, 1);
    // Scope · duration · outlay (MOU-3, user 15 Dec): from a linked project, saved but not shown; no project → Scope asked.
    $('mouScopeField').hidden = !!p;
    // Party 1's address (MOU-8, user 10 Dec): filled from the project's client address (or the directory's) and the PI
    // can change it. A refill replaces only an empty field or the last fill, never the PI's own words.
    const addrEl = $('mouPartyAddress');
    const projAddr = p ? (realText(p.clientAddress) || directoryAddress(p.clientName || p.agency || '')) : '';
    if (!addrEl.value.trim() || addrEl.value === (addrEl.dataset.prefill || '')) addrEl.value = projAddr;
    if (projAddr) addrEl.dataset.prefill = projAddr; else delete addrEl.dataset.prefill;
    $('mouPartyAddressFrom').textContent = projAddr && addrEl.value === projAddr ? from : '';
    if (!p) {
      projectContact = null; projectContacts = [];
      projectParty = null;
      if (/DR[A-Z]?\//.test($('mouPartyFrom').textContent)) { $('mouPartyName').value = ''; setPartyType(''); $('mouPartyFrom').textContent = ''; }
      $('mouCountryFrom').textContent = ''; syncCountry();
    } else {
      const client = p.clientName || p.agency || '';
      // A different Party 1 → the earlier party's typed legal contact no longer applies.
      const before = $('mouPartyName').value.trim();
      if (before && before !== client) ['mouLegalName', 'mouLegalDesig', 'mouLegalEmail', 'mouLegalPhone'].forEach((id) => { $(id).value = ''; });
      $('mouPartyName').value = client;
      setPartyType(partyTypeFromProject(p));
      $('mouPartyFrom').textContent = client ? from : '';
      syncCountry();
      projectParty = { name: client, type: partyTypeFromProject(p) || realText(p.clientType), country: countryFromNationality(p.nationality) };
      if (projectParty.country === 'India') $('mouPartyCountry').innerHTML = countryOpts(getPartyType(), 'India');
      $('mouCountryFrom').textContent = $('mouPartyCountry').value ? from : '';
      projectContacts = contactsOfProject(p);
      projectContact = projectContacts[0] || contactOfProject(p);
      $('mouLegalSame').checked = true;
      (p.clients || []).forEach((c) => {
        if (!c || !c.name || c.name === client) return;
        const dup = otherParties.findIndex((o) => o.name === c.name);
        if (dup !== -1) otherParties.splice(dup, 1); // a hand-added copy gives way to the project's
        const kind = c.kind || c.type || '';
        otherParties.push(newParty({ name: c.name, type: kind, typeLabel: kind, from: p.code, fixed: false, fromProject: true, country: countryFromKind(kind),
          address: realText(c.address) || directoryAddress(c.name),
          contactName: realText(c.contactName), contactDesignation: realText(c.contactDesignation),
          contactEmail: realText(c.contactEmail) || realText(c.email), contactPhone: realText(c.contactPhone) }));
      });
    }
    renderOthers();
    syncLegal();
    syncWhat();
    renderChain();
  }
  projectSelect.addEventListener('change', () => {
    prefillLink();
    st.purposeByHand = false; $('mouPurposeSel').value = ''; $('mouPurposeFrom').textContent = '';
    applyFromProject();
  });

  /* ---------- Documents ---------- */
  let mouUploadedFile = '';
  const supportDocs = [];
  $('uploadMouBtn').addEventListener('click', () => $('mouFileInput').click());
  $('mouFileInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    mouUploadedFile = f ? f.name : '';
    $('mouFileName').textContent = mouUploadedFile || 'Upload first draft';
    $('mouFileName').classList.toggle('has-file', !!mouUploadedFile);
    $('mouFileDrop').classList.remove('field-invalid');
    syncLines();
  });
  function renderSupport() {
    $('mouSupportChips').innerHTML = supportDocs.map((n, i) =>
      `<span class="chip">${esc(n)}<button type="button" data-remove-doc="${i}" aria-label="Remove ${esc(n)}">&times;</button></span>`).join('');
  }
  $('mouSupportChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove-doc]'); if (!b) return;
    supportDocs.splice(Number(b.dataset.removeDoc), 1); renderSupport(); extraChanged();
  });
  $('mouSupportBtn').addEventListener('click', () => $('mouSupportInput').click());
  $('mouSupportInput').addEventListener('change', (e) => {
    Array.from(e.target.files || []).forEach((f) => supportDocs.push(f.name));
    e.target.value = '';
    renderSupport();
  });

  /* ---------- Approval chain (UI-42, MOU-9, AJ 3 Dec, user 9 Dec) ----------
     At the end, above Submit, as New Project's threads (UI.approvalThreadsHtml). Always the agreement: You → co-PIs (one
     stacked step) → MOU team → Dean R&D (signs) → the party (signs). With a linked project, the project's own line
     under it, where it stands now, ending at the Dean: only people in the approval chain show (PRJ-3, user 14 Dec).
     Redrawn as the form changes. */
  const deptShort = (d) => (d && UI.deptShort ? UI.deptShort(d) : d || '');
  function projectThreadStages(p) {
    const stt = String(p.status || '');
    const c = p.clarify || {};
    const log = Array.isArray(p.commentLog) ? p.commentLog : [];
    const stages = [{ key: 'pi', people: [{ name: session.code && session.code === p.piCode ? 'You' : (p.pi || 'PI'), role: 'PI' }] }];
    const invites = (p.coPiInvites || []).filter((i) => i.status !== 'rejected' && i.name);
    if (invites.length) stages.push({ key: 'copi', people: invites.map((i) => ({ name: i.name, role: 'Co-PI' + (deptOf(i.name) ? ' · ' + deptShort(deptOf(i.name)) : '') })) });
    const dir = FACULTY.find((f) => f.code === p.piCode);
    const ownDept = p.piDept || (dir && dir.dept) || p.dept || '';
    const depts = [ownDept, p.dept].filter((d, i, arr) => d && !/dean r&d/i.test(d) && arr.indexOf(d) === i);
    const hod = (State.findRole && State.findRole('hod')) || {};
    if (depts.length) stages.push({ key: 'head', people: depts.map((d) => ({ name: hod.name && hod.dept === d ? hod.name : 'Head of ' + deptShort(d), role: 'Head · ' + deptShort(d) })) });
    const deanId = /consult/i.test(String(p.type || p.typeLabel || '')) ? 'adean' : 'dean';
    const dean = (State.findRole && State.findRole(deanId)) || {};
    stages.push({ key: 'dean', people: [{ name: dean.name || (deanId === 'adean' ? 'Associate Dean R&D' : 'Dean R&D'), role: deanId === 'adean' ? 'Associate Dean R&D' : 'Dean R&D' }] });
    const at = (k) => stages.findIndex((s) => s.key === k);
    const headOrDean = at('head') >= 0 ? at('head') : at('dean');
    let cur = headOrDean, ended = false;
    if (/^(dean-accepted|claim-funds|active|closed|complete)/.test(stt)) cur = stages.length; // the Dean has approved: all done
    else if (!stt || stt === 'draft') cur = 0;
    else if (/^(awaiting-copi|copi-declined)$/.test(stt)) cur = at('copi') >= 0 ? at('copi') : headOrDean;
    else if (stt === 'clarification') cur = c.from === 'dean' ? at('dean') : headOrDean;
    else if (stt === 'awaiting-dean') cur = at('dean');
    else if (stt === 'rejected') { ended = true; const rej = log.slice().reverse().find((x) => x.kind === 'reject'); cur = rej && rej.role === 'hod' ? headOrDean : at('dean'); }
    else if (stt === 'withdrawn') { ended = true; cur = p.headApprovedAt ? at('dean') : headOrDean; }
    return stages.map((s, i) => ({ people: s.people,
      state: i < cur ? 'done' : i === cur ? (ended ? 'ended' : 'current') : 'todo' }));
  }
  function renderChain() {
    const el = $('mouApprovalChain');
    if (!el) return;
    const p = currentProject();
    const dean = (State.findRole && State.findRole('dean')) || {};
    const stages = [{ state: 'current', people: [{ name: 'You', role: 'PI' + (piDept ? ' · ' + deptShort(piDept) : '') }] }];
    if (coPis.length) stages.push({ people: coPis.map((c) => ({ name: c.name, role: 'Co-PI' + (c.dept ? ' · ' + deptShort(c.dept) : '') })) });
    stages.push({ people: [{ name: 'MOU team', role: 'IRCC' }] });
    stages.push({ people: [{ name: dean.name || 'Dean R&D', role: 'Dean R&D · signs' }] });
    const parties = [$('mouPartyName').value.trim()]
      .concat(otherParties.map((o) => String(o.name || '').trim())).filter(Boolean);
    stages.push({ people: (parties.length ? parties : ['The party']).map((n) => ({ name: n, role: 'Party · signs' })) });
    const kind = WHAT_LABEL[what()] || 'Agreement';
    let html = UI.approvalThreadsHtml({ label: 'Who approves and signs this ' + (/^(MOU|NDA)$/.test(kind) ? kind : kind.toLowerCase()), stages })
      .replace('<div class="at-label">Project</div>', '<div class="at-label">' + esc(kind) + '</div>');
    // With a linked project, its own chain (Project, then its Agreement) replaces the form's agreement row (MOU-16, user 15 Dec).
    const projectChain = p && MyIITB.Detail && MyIITB.Detail.projectChainHtml ? MyIITB.Detail.projectChainHtml(p) : '';
    // A project past approval (Active …) gives people tiles, not a chain: then only this agreement's row shows.
    if (/at-label">Agreement</.test(projectChain)) html = projectChain;
    else if (/at-chain/.test(projectChain)) html = projectChain + html;
    else if (p && !projectChain) html += UI.approvalThreadsHtml({ label: p.code + ' approval', stages: projectThreadStages(p) });
    el.innerHTML = html;
  }

  prefillLink();
  applyFromProject();

  /* ---------- Save ---------- */
  const mouTeamName = () => (((State.findRole && State.findRole('mou')) || {}).defaultMember || {}).name || 'MOU team';
  function buildMouRecord(asDraft) {
    const project = currentProject();
    // Party 1 as typed: a linked project only prefills it (MOU-6, 10 Dec).
    const partyName = $('mouPartyName').value.trim();
    const docType = what();
    const purpose = $('mouPurposeRow').hidden ? '' : $('mouPurposeSel').value;
    const purposeOther = purpose === 'Any Other' ? $('mouPurposeOther').value.trim() : '';
    const purposeLabel = purpose === 'Any Other' ? (purposeOther || 'Any Other') : purpose;
    const c = categoryFor();
    const categoryLabel = c ? c.cat : '';
    const mode = radio('mouMode') || 'create';
    const id = 'mou-' + Date.now();
    // Legal contacts (MOU-8): the first also fills the older contact fields lists and old pages read.
    const legal = legalContacts();
    const first = legal[0] || {};
    const link = $('mouLinkField').hidden || $('mouLinkRow').hidden ? null : parentMou();
    const partyType = getPartyType() === 'Any Other' ? ($('mouPartyTypeOther').value.trim() || 'Any Other') : (getPartyType() || (project && projectParty ? projectParty.type : ''));
    const others = otherParties.filter((o) => o.name.trim()).map((o) => ({ name: o.name.trim(),
      type: o.fixed ? (o.type || o.typeLabel || '') : o.type === 'Any Other' ? (o.typeOther.trim() || 'Any Other') : o.type,
      address: o.address.trim(), country: o.country,
      contactName: o.contactName.trim(), contactDesignation: o.contactDesignation.trim(), contactEmail: o.contactEmail.trim(),
      contactPhone: o.contactPhone.trim(), fromMou: o.from && !/^DR/.test(o.from) ? o.from : '' }));
    // First holder (MOU-9, MOU-11 chip): a draft goes to the MOU team; no draft = the PI sent the party an IITB template.
    // A submit always carries the uploaded draft to the MOU team (MOU-9, user 9 Dec); agreementMode keeps whether it
    // started on an IITB template.
    const status = asDraft ? 'Initiated' : State.MOU_STATUS.team;
    const pi = piName;
    const todayLabel = new Date((State.attendanceTodayKey ? State.attendanceTodayKey() : new Date().toISOString().slice(0, 10)) + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    // Provisional code: the next number in the MOU/<year>/ series, grey on the MOU page until the MOU team confirms it (MOU-15).
    const yr = new Date().getFullYear();
    const lastNo = (State.list('mous') || []).reduce((m, x) => {
      const k = String(x.code || '').split('/');
      return k[0] === 'MOU' && k[1] === String(yr) && /^\d+$/.test(k[2] || '') ? Math.max(m, +k[2]) : m;
    }, 0);
    const mou = {
      id,
      code: 'MOU/' + yr + '/' + String(lastNo + 1).padStart(3, '0'),
      codePending: true,
      // Name = what it is about (linked project, else the party).
      title: (project && project.title) || partyName || categoryLabel || 'MOU',
      docType, // 'mou' | 'nda' | 'agreement' | 'amendment' (MOU-3)
      // Scope (field name kept, lists read it): the linked project's brief, else what the PI typed (MOU-3, 10 Dec).
      purpose: project ? (String(project.brief || '').trim() === '—' ? '' : String(project.brief || '').trim()) : $('mouScope').value.trim(),
      mouPurpose: purpose, mouPurposeOther: purposeOther,
      purposeOther,
      // The derived category (MOU-5): category / mouType / mouCategory all carry it so lists and filters keep working.
      category: categoryLabel || purposeLabel || '—',
      mouCategory: categoryLabel,
      mouType: categoryLabel || (WHAT_LABEL[docType] || 'MOU'),
      agreementMode: mode,
      // The linked agreement (MOU-4): parentCode + the fields the MOU page and lists read.
      parentCode: link ? codeOf(link) : '',
      linksToExisting: !!link,
      linkedMouId: link ? idOf(link) : '',
      linkedMouCode: link ? codeOf(link) : '',
      party: partyName || 'New Party',
      partyType: partyType || '—',
      partyAddress: $('mouPartyAddress').value.trim(),
      partyCountry: $('mouPartyCountry').value || (project && projectParty ? projectParty.country : ''),
      partyFromMou: link && !project && link.party === partyName ? codeOf(link) : '',
      legalContacts: legal, // [{ name, designation, email, phone, sameAsProject }] (MOU-8)
      contactName: first.name || '—',
      email: first.email || '—',
      phone: first.phone || '—',
      mouContactSame: !!first.sameAsProject,
      mouContact: first.sameAsProject ? null : { name: first.name || '', designation: first.designation || '', email: first.email || '', phone: first.phone || '' },
      hasExistingProject: project ? 'yes' : 'no',
      openToMoreProjects: false, // the MOU team's question on the MOU page
      projectCode: project ? project.code : '',
      projectTitle: project ? project.title : '',
      project: project ? '(' + project.code + ') ' + project.title : 'Not linked to a project',
      otherParties: others.map((o) => o.name),
      otherPartyDetails: others,
      coPis: coPis.map((x) => x.name),
      // Duration and outlay from a linked project (MOU-3, MOU-7, 10 Dec); the MOU team confirms them in Terms.
      outlay: project ? State.projectFinalTotal(project) : '',
      financialOutlay: project ? (State.projectFinalTotal(project) || '—') : '—',
      guide,
      piCode,
      pi,
      durationText: project && project.duration && project.duration !== '—' ? project.duration : '',
      durationParts: null,
      duration: '',
      endDate: '',
      validity: '—',
      iitbTemplate: '', // the MOU team marks it (MOU-20)
      signingDate: '',
      value: '—',
      supportingDocs: supportDocs.slice(),
      attachments: mouUploadedFile ? [mouUploadedFile] : [],
      versions: mouFirstVersion(mode, partyName, pi),
      trackChanges: [],
      remarks: '',
      mouMember: null, // Manisha assigns it (MOU-17)
      status,
      statusLabel: status,
      pendingWith: asDraft ? null : 'mou',
      submittedBy: { name: session.name || piName || '', role: session.role || '', email: (session.email || '') },
      submittedAt: todayLabel,
      // "Open for N days" counts from the first submission (MOU-12).
      firstSubmittedAt: asDraft ? '' : todayLabel,
      history: asDraft ? ['Saved as draft'] : ['Submitted to the MOU Team — the draft for the MOU team to review']
    };
    if (project) mou.linkedProjects = [project.code];
    return { mou, project };
  }
  /* Version 1 (MOU-9, MOU-18): the Versions row the PI filled, to the MOU team — for Yes and No alike (a template
     draft is made first, then uploaded). Read by the MOU page's Versions table. */
  function mouFirstVersion(mode, party, pi) {
    const now = new Date();
    const day = new Date((State.attendanceTodayKey ? State.attendanceTodayKey() : now.toISOString().slice(0, 10)) + 'T12:00:00');
    const at = day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
      now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    if (!mouUploadedFile) return [];
    const note = ($('mouDraftComment').value || '').trim();
    const who = { name: draftedBy || draftParties()[0] || party || 'Client', role: 'client' }; // always the party (user 9 Dec)
    return [{ n: 1, by: who.name, byRole: who.role,
      uploadedBy: session.name || piName, uploadedRole: session.role || 'pi', at,
      file: mouUploadedFile, template: '', iitbTemplate: '',
      comment: note || 'Draft for review', kind: 'draft',
      withKey: 'mou', withName: 'MOU team', withRole: 'mou' }]; // not yet assigned to anyone (MOU-18)
  }

  /* ---------- The draft: what the form adds as you go (MOU-10, A7 user 9 Dec) ----------
     FormDraft restores the form's own fields in page order. Party 2+, more legal contacts, co-PIs and the file names
     ride in one hidden field, last in the form: written on every change, read back when a draft reopens. */
  const mouFormEl = $('mouForm');
  const extraEl = $('mouExtraState');
  const writeExtra = () => {
    extraEl.value = JSON.stringify({ others: otherParties, legal: legalMore, coPis, file: mouUploadedFile, support: supportDocs, drafted: draftedBy, draftedPicked });
  };
  function extraChanged() { writeExtra(); extraEl.dispatchEvent(new Event('change', { bubbles: true })); }
  extraEl.addEventListener('input', () => { // FormDraft restore
    let x = null;
    try { x = JSON.parse(extraEl.value || 'null'); } catch (err) { x = null; }
    if (!x || typeof x !== 'object') return;
    otherParties.length = 0;
    (x.others || []).forEach((o) => otherParties.push(Object.assign(newParty(), o)));
    legalMore.length = 0;
    (x.legal || []).forEach((c) => legalMore.push(Object.assign({ name: '', designation: '', email: '', phone: '' }, c)));
    coPis.length = 0;
    (x.coPis || []).forEach((c) => coPis.push(c));
    mouUploadedFile = x.file || '';
    draftedBy = x.drafted || '';
    draftedPicked = !!x.draftedPicked;
    $('mouFileName').textContent = mouUploadedFile || 'Upload first draft';
    $('mouFileName').classList.toggle('has-file', !!mouUploadedFile);
    supportDocs.length = 0;
    (x.support || []).forEach((n) => supportDocs.push(n));
    renderOthers(); renderLegalMore(); renderCoPis(); renderSupport(); syncLines(); renderChain();
  });
  mouFormEl.addEventListener('input', writeExtra);
  mouFormEl.addEventListener('change', writeExtra);
  // The approval chain follows the form: type, co-PIs, parties.
  mouFormEl.addEventListener('input', renderChain);
  mouFormEl.addEventListener('change', renderChain);
  // Drafted by follows the party names.
  mouFormEl.addEventListener('input', () => { if (!$('mouV1Lines').hidden) renderDrafted(); });
  writeExtra();

  // Draft band + autosave + Delete draft (MOU-10); drafts stay out of mous[] until submitted.
  const draft = MyIITB.FormDraft.attach({
    form: mouFormEl, mount: mouFormEl.closest('main') || mouFormEl.parentNode, collection: 'mouDrafts', kind: 'mou', heading: 'New MOU or agreement',
    title: () => (currentProject() || {}).title || $('mouPartyName').value.trim() || ((categoryFor() || {}).cat || ''),
    afterDelete: MyIITB.ROOT + 'drona/?view=mous', deleteBefore: $('mouSubmitWrap'), savedIn: 'You’ll find it in MOUs and agreements.'
  });

  mouFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    mouFormEl.querySelectorAll('.field-invalid').forEach((el) => el.classList.remove('field-invalid'));
    const missing = [];
    const need = (ok, label, el) => { if (!ok) { missing.push(label); if (el) el.classList.add('field-invalid'); } };
    const mode = radio('mouMode');
    // Always: the draft answer, its upload (Yes or No — Submit is greyed until it is in), the amend choice, and no
    // amendment of nothing.
    need(mode, 'Do you have a draft ready?');
    need(mouUploadedFile, 'Upload draft', $('mouFileDrop'));
    if (!$('mouAmendAsk').hidden) need(false, 'Amend the project MOU, or a new agreement under it');
    if (!$('mouBlockNote').hidden) need(false, 'Cannot amend — this project has no MOU. Choose MOU, NDA or Agreement.');
    if (!MyIITB.skipFormMandates()) {
      need(what(), 'Document type');
      if (!$('mouPurposeRow').hidden) {
        need($('mouPurposeSel').value, 'Purpose', $('mouPurposeSel'));
        if ($('mouPurposeSel').value === 'Any Other') need($('mouPurposeOther').value.trim(), 'Purpose — please specify', $('mouPurposeOther'));
      }
      if (!$('mouLinkRow').hidden && !$('mouLinkField').hidden) need(parentMou(), $('mouLinkSelLabel').textContent, $('mouLinkSel'));
      // The legal contact fields, when they show (MOU-8).
      if (!$('mouLegalFields').hidden) {
        need($('mouLegalName').value.trim(), 'Legal contact name', $('mouLegalName'));
        need($('mouLegalEmail').value.trim(), 'Legal contact email', $('mouLegalEmail'));
        need($('mouLegalPhone').value.trim(), 'Legal contact phone', $('mouLegalPhone'));
      }
      $('mouLegalMore').querySelectorAll('.legal-box').forEach((box, i) => {
        const c = legalMore[i], n = i + 2, at = (k) => box.querySelector(`[data-lk="${k}"]`);
        need(String(c.name || '').trim(), `Legal contact ${n} name`, at('name'));
        need(String(c.email || '').trim(), `Legal contact ${n} email`, at('email'));
        need(String(c.phone || '').trim(), `Legal contact ${n} phone`, at('phone'));
      });
      // Party 1's name and type are always fields (MOU-6, 10 Dec): prefilled from a project, typed otherwise.
      need($('mouPartyName').value.trim(), 'Party 1 name', $('mouPartyName'));
      need(getPartyType(), 'Party 1 type', $('mouPartyTypeSel'));
      if (getPartyType() === 'Any Other') need($('mouPartyTypeOther').value.trim(), 'Party 1 — specify party type', $('mouPartyTypeOther'));
      if (!currentProject()) need($('mouScope').value.trim(), 'Scope of the agreement', $('mouScope'));
      need($('mouPartyAddress').value.trim(), 'Party 1 address', $('mouPartyAddress'));
      need($('mouPartyCountry').value, 'Party 1 country', $('mouPartyCountry'));
      $('mouOtherParties').querySelectorAll('.party-box').forEach((box, i) => {
        const o = otherParties[i], n = i + 2, at = (k) => box.querySelector(`[data-k="${k}"]`);
        if (!o.fixed) {
          need(o.name.trim(), `Party ${n} name`, at('name'));
          need(o.type, `Party ${n} type`, at('type'));
          if (o.type === 'Any Other') need(o.typeOther.trim(), `Party ${n} — specify party type`, at('typeOther'));
        }
        need(o.address.trim(), `Party ${n} address`, at('address'));
        need(o.country, `Party ${n} country`, at('country'));
        need(o.contactName.trim(), `Party ${n} contact name`, at('contactName'));
        need(o.contactEmail.trim(), `Party ${n} contact email`, at('contactEmail'));
        need(o.contactPhone.trim(), `Party ${n} contact phone`, at('contactPhone'));
      });
      if (draftParties().length > 1) need(draftedBy, 'Drafted by — which party sent the draft', $('mouDraftedOpts'));
    }
    if (missing.length) {
      // Listed above the buttons — no modals.
      $('mouErrors').innerHTML = '<strong>Required:</strong><ul>' + missing.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>';
      $('mouErrors').hidden = false;
      $('mouErrors').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    $('mouErrors').hidden = true;
    const built = buildMouRecord(false);
    const sit = situation(); // before the new record joins mous[]
    draft.clear();
    State.upsert('mous', built.mou);
    // The project's MOU status moves to In progress only when it had no MOU yet: an amendment or an agreement under
    // its MOU leaves "Yes — Active (MOU/…)" as it is.
    if (built.mou.projectCode && sit === 'nomou' && State.syncProjectMouStatus) State.syncProjectMouStatus(built.mou, 'in-progress');
    if (State.notifyMouSubmitted) State.notifyMouSubmitted(built.mou);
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
