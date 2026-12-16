/**
 * Prototype V3 — stateManager.js
 * One shared store in localStorage. Roles are views of the same data.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});
  const DEFAULT_ROOT = 'myiitb_v3_state';

  // Each page is index.html in its own folder (home/pi/, drona/projects/ …) and sets MyIITB.ROOT, the path back to
  // the V3 root ('' on the sign-in page, '../../' two folders down) before any script runs (2026-11-27 restructure).
  function root() { return MyIITB.ROOT || ''; }
  // Root-relative path ('css/…', 'home/pi/', './') → a URL that works from this page.
  function toRootPath(p) { return root() + (p || './'); }
  // A stored home ('home/pi/'; older tabs and saved states may still hold 'landing-pi.html' or '../../home/pi/')
  // → its root-relative form.
  function homePath(p) {
    let h = String(p || '').replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^pages\//, '');
    const m = /^landing-([\w-]+)\.html/.exec(h); if (m) h = 'home/' + m[1] + '/';
    if (h === 'index.html') h = '';
    return h;
  }
  function toPagePath(p) { return toRootPath(homePath(p) || './'); }

  function rootKey(state) {
    return (state && state.storageKeys && state.storageKeys.root) || DEFAULT_ROOT;
  }

  function getState() {
    try {
      const raw = localStorage.getItem(DEFAULT_ROOT);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const key = rootKey(parsed);
      if (key !== DEFAULT_ROOT) {
        const alt = localStorage.getItem(key);
        if (alt) return JSON.parse(alt);
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function setState(state) {
    const key = rootKey(state) || DEFAULT_ROOT;
    localStorage.setItem(key, JSON.stringify(state));
    if (key !== DEFAULT_ROOT) localStorage.setItem(DEFAULT_ROOT, JSON.stringify(state));
    try {
      global.dispatchEvent(new CustomEvent('myiitb:state', { detail: { key } }));
    } catch (e) { /* ignore */ }
    return state;
  }

  function ensureState(seed) {
    const existing = getState();
    if (existing && Array.isArray(existing.projects)) return existing;
    if (!seed) return null;
    return setState(structuredClone ? structuredClone(seed) : JSON.parse(JSON.stringify(seed)));
  }

  function resetFromSeed(seed) {
    if (!seed) throw new Error('resetFromSeed requires seed');
    return setState(structuredClone ? structuredClone(seed) : JSON.parse(JSON.stringify(seed)));
  }

  function list(collection) {
    const state = getState();
    if (!state) return [];
    return Array.isArray(state[collection]) ? state[collection] : [];
  }

  function findById(collection, id) {
    return list(collection).find((row) => row.id === id || row.code === id) || null;
  }

  function upsert(collection, record) {
    const state = getState();
    if (!state) throw new Error('State not booted');
    if (!Array.isArray(state[collection])) state[collection] = [];
    const id = record.id || record.code;
    const idx = state[collection].findIndex((r) => (r.id || r.code) === id);
    if (collection === 'projects') record = stampProjectHandover(idx >= 0 ? state[collection][idx] : null, record);
    if (idx >= 0) state[collection][idx] = { ...state[collection][idx], ...record };
    else state[collection].unshift(record);
    return setState(state);
  }

  /** Days with each person (2026-11-24, user — AJ review B5). When a project reaches a new person (a waiting status
   *  or pendingWith changes), `withSince` records when. The prototype has no real delays, so a handover is taken to
   *  have happened 2–3 days ago and the project's earlier dates move back the same amount; a new submission is dated
   *  3 days back. A co-PI then sees about 3 days, the Head about 5–6, the Dean about a week — never "0 days". */
  function stampProjectHandover(prev, record) {
    // A caller that sets withSince itself wins; one merely carried over from the stored record doesn't count.
    if (record.withSince && (!prev || record.withSince !== prev.withSince)) return record;
    const next = Object.assign({}, prev || {}, record);
    if (!PROJECT_WAITING_AT[next.status]) return record;
    if (prev && prev.status === next.status && prev.pendingWith === next.pendingWith) return record;
    const id = String(next.id || next.code || '');
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    for (let i = 0; i < next.status.length; i++) h = (h * 31 + next.status.charCodeAt(i)) | 0;
    const k = prev ? 2 + (Math.abs(h) % 2) : 3;
    const back = (v) => { const d = parseLooseDate(v) || new Date(attendanceTodayKey() + 'T00:00:00'); return dateLabel(new Date(d.getTime() - k * 864e5)); };
    const out = Object.assign({}, record, { withSince: dateLabel(new Date(new Date(attendanceTodayKey() + 'T00:00:00').getTime() - k * 864e5)) });
    if (!prev) {
      out.firstSubmittedAt = out.withSince;
      out.submittedAt = out.withSince;
    } else {
      // A start date after the prototype's today (stamped with the real date) is treated as today first.
      const today = new Date(attendanceTodayKey() + 'T00:00:00');
      const clamp = (v) => { const d = parseLooseDate(v); return d && d <= today ? v : dateLabel(today); };
      if (next.firstSubmittedAt) out.firstSubmittedAt = back(clamp(next.firstSubmittedAt));
      if (next.submittedAt) out.submittedAt = back(clamp(next.submittedAt));
    }
    return out;
  }
  function dateLabel(d) {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /** Removes one record by id / code (used for owner-deleted drafts, 2026-11-11). */
  function remove(collection, id) {
    const state = getState();
    if (!state || !Array.isArray(state[collection])) return null;
    const before = state[collection].length;
    state[collection] = state[collection].filter((r) => (r.id || r.code) !== id);
    return before === state[collection].length ? null : setState(state);
  }

  function updateStatus(collection, id, status, extra) {
    const row = findById(collection, id);
    if (!row) return null;
    const patch = { ...row, status, ...(extra || {}) };
    if (collection === 'projects') {
      const map = (getState().statuses && getState().statuses.projects) || {};
      patch.statusLabel = (extra && extra.statusLabel) || map[status] || status;
    }
    if (collection === 'mous') {
      const map = (getState().statuses && getState().statuses.mous) || {};
      patch.statusLabel = map[status] || status;
    }
    upsert(collection, patch);
    return patch;
  }

  /** Rule (2026-11-10): Dean does not see a project to approve until its MOU is signed. True when the project
      needs an MOU and the linked one is not Active yet (no MOU needed = never waits). */
  function projectWaitsOnMou(project) {
    if (!project || !project.mouRequired) return false;
    const raw = String(project.mouStatus || '');
    if (/^not required/i.test(raw)) return false;
    const code = (raw.match(/MOU\/[\w./-]+/i) || [])[0];
    const mou = code ? findById('mous', code)
      : (list('mous') || []).find((m) => m.projectCode && (m.projectCode === project.code || m.projectCode === project.id));
    if (mou) return !/active/i.test(mou.status || '');
    return !/active/i.test(raw);
  }

  /** Sponsored overheads by RDF share (2026-11-19, user): 70% IRCC; of the 30%, half to the PIs' RDFs and half to the
      departments' DDFs, both split by the RDF share the PI sets per person when picking co-PIs. The PI's share
      counts for the project's department, each co-PI's for their own; no separate share for the PI's department.
      people = [{ name, role: 'PI' | 'Co-PI', dept, share }]; shares add up to 100 (the PI keeps the rest).
      Office of Dean R&D has no DDF, so a project run there books the PI's share to the PI's own department
      (`fallbackDept`). Returns rows {kind: 'ircc'|'dept'|'person', label, pct, amount}. */
  function sponsoredOhShares(oh, people, fallbackDept, parentPct) {
    const total = Math.max(0, Number(oh) || 0);
    const list = (people || []).filter((p) => p && p.name).map((p) => ({
      name: p.name, role: p.role || 'Co-PI', share: Math.max(0, Number(p.share) || 0),
      dept: (/dean r&d/i.test(p.dept || '') && fallbackDept) ? fallbackDept : (p.dept || fallbackDept || '')
    }));
    if (!list.length) return [{ kind: 'ircc', label: 'IRCC', pct: '70%', amount: Math.round(total * 0.7) }];
    const sum = list.reduce((s, p) => s + p.share, 0) || 1;
    const ircc = Math.round(total * 0.7);
    const pool = total - ircc;
    const piPool = Math.round(pool / 2);
    const deptPool = pool - piPool;
    const pctLabel = (n) => { const r = Math.round(n * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)) + '%'; };
    // Split a pool by weights, first row takes the rounding.
    const split = (amount, weights) => {
      const out = weights.map((w) => Math.floor(amount * w / sum));
      if (out.length) out[0] += amount - out.reduce((s, a) => s + a, 0);
      return out;
    };
    const ddf = ddfSplit(deptPool, list, fallbackDept, parentPct);
    const personAmts = split(piPool, list.map((p) => p.share));
    return [{ kind: 'ircc', label: 'IRCC', pct: '70%', amount: ircc }]
      .concat(ddf.map((d) => Object.assign({}, d, { pct: pctLabel(15 * d.frac) })))
      .concat(list.map((p, i) => ({ kind: 'person', label: 'RDF · ' + p.name, role: p.role, pct: pctLabel(15 * p.share / sum), amount: personAmts[i] })));
  }

  /** One DDF splitter for Sponsored and Consultancy (PRJ-20, 10 Dec, user). DDF = Department Development Fund.
      When the project runs outside the PI's own (parent) department, the parent takes the % the PI types first
      (`parentPct`: empty until typed — empty counts as 0, `parentEmpty` set); its own row, never merged. The rest splits
      by RDF share: the PI's share goes to the project's department, each co-PI's to that co-PI's department. Office of
      Dean R&D has no DDF: the PI's share goes to the PI's own department (`fallbackDept`), and there is no parent row.
      people = [{ name, role: 'PI' | 'Co-PI', dept, share }]. Returns rows {kind: 'dept', label, dept, frac, amount,
      parent?, parentPct?, parentEmpty?}; `frac` = the row's part of the DDF amount. */
  function ddfSplit(amount, people, fallbackDept, parentPct) {
    const total = Math.max(0, Number(amount) || 0);
    const list = (people || []).filter((p) => p && p.name).map((p) => ({
      role: p.role || 'Co-PI', share: Math.max(0, Number(p.share) || 0),
      dept: (/dean r&d/i.test(p.dept || '') && fallbackDept) ? fallbackDept : (p.dept || fallbackDept || '')
    }));
    if (!list.length) return [];
    const sum = list.reduce((s, p) => s + p.share, 0) || 1;
    const projDept = (list.find((p) => p.role === 'PI') || list[0]).dept;
    const parent = fallbackDept && !/dean r&d/i.test(fallbackDept) && fallbackDept !== projDept ? fallbackDept : '';
    const empty = parentPct == null || parentPct === '' || isNaN(Number(parentPct));
    const ppct = empty ? 0 : Math.min(100, Math.max(0, Math.round(Number(parentPct))));
    const cut = parent ? ppct / 100 : 0;
    const depts = [];
    list.forEach((p) => {
      const d = depts.find((x) => x.dept === p.dept);
      if (d) d.share += p.share; else depts.push({ dept: p.dept, share: p.share });
    });
    const parentAmt = Math.round(total * cut);
    const rest = total - parentAmt;
    const amts = depts.map((d) => Math.floor(rest * d.share / sum));
    if (amts.length) amts[0] += rest - amts.reduce((s, a) => s + a, 0);
    const parentRow = parent ? [Object.assign({ kind: 'dept', label: 'DDF · ' + parent + ' · parent department', dept: parent,
      frac: cut, amount: parentAmt, parent: true, parentPct: empty ? null : ppct }, empty ? { parentEmpty: true } : {})] : [];
    return parentRow.concat(depts.map((d, i) => ({ kind: 'dept', label: 'DDF · ' + d.dept, dept: d.dept,
      frac: (1 - cut) * d.share / sum, amount: amts[i] })));
  }

  /** Consultancy: where the money goes (2026-11-19, user; IRCC CPRN 2023 §15). Total overheads = the 20% overheads
      plus the 30% institute share on the fees (CF / CPTS / LF). Shown by where it goes, not by rule:
      institute share 50% DDF · 30% IRCC · 10% library + 5% welfare (Institute main account) · 5% Director's fund;
      overheads 75% IRCC · 25% Institute main account. DDF = Department Development Fund of the departments
      involved — the PI's and the project's, split equally when they differ (user, 2026-11-19; `dept` may be a
      name or a list). The 30% is taken from the fees at disbursement, so it is not added
      to the Final total. After it, the PI decides how the remaining 70% of the fees is shared with co-PIs. */
  function consultancyShares(fees, overheads, dept, split) {
    const depts = [];
    (Array.isArray(dept) ? dept : [dept]).forEach((d) => { if (d && depts.indexOf(d) === -1) depts.push(d); });
    const f = Math.max(0, Number(fees) || 0);
    const oh = Math.max(0, Number(overheads) || 0);
    const share = Math.round(f * 0.3);
    const ddf = Math.round(share * 0.5);
    const irccFromShare = Math.round(share * 0.3);
    const director = Math.round(share * 0.05);
    const irccFromOh = Math.round(oh * 0.75);
    const ircc = irccFromShare + irccFromOh;
    const main = (share - ddf - irccFromShare - director) + (oh - irccFromOh);
    const n = Math.max(1, depts.length);
    const each = Math.floor(ddf / n);
    // With the RDF shares (`split` {people, piDept, parentPct}, PRJ-20, 10 Dec): the DDF splits as on Sponsored — the
    // parent department's % first, the rest by RDF share, so co-PI departments get theirs. Older records: equal split.
    const byRdf = split && Array.isArray(split.people) && split.people.length
      ? ddfSplit(ddf, split.people, split.piDept || '', split.parentPct) : null;
    const ddfRows = byRdf ? byRdf.map((r) => Object.assign({}, r, {
      title: 'Department Development Fund — half of the 30% institute share on fees' + (r.parent ? ', the PI’s department share first' : ', by RDF share')
    })) : (depts.length ? depts : ['']).map((d, i) => ({
      label: 'DDF' + (d ? ' · ' + d : ''),
      amount: each + (i === 0 ? ddf - each * n : 0),
      title: 'Department Development Fund — half of the 30% institute share on fees' + (n > 1 ? ', split equally between ' + n + ' departments' : '')
    }));
    // Short breakdown (2026-11-19, user): only the big portions — DDF, IRCC, and one Institute row for the main
    // account, library, welfare and the Director's fund (the detail stays in the tooltip).
    const summary = ddfRows.concat([
      { label: 'IRCC', amount: ircc, title: '30% of the institute share on fees, and 75% of the overheads' },
      { label: 'Institute', amount: main + director, title: 'Institute main account (library, student and staff welfare, and 25% of the overheads for equipment and facilities) and the Director’s Discretionary Fund (5% of the institute share on fees)' }
    ]);
    return {
      fees: f, overheads: oh, instituteShare: share, total: share + oh, summary: summary,
      rows: ddfRows.concat([
        { label: 'IRCC', amount: ircc, title: '30% of the institute share on fees, and 75% of the overheads' },
        { label: 'Institute main account', amount: main, title: 'Library and student / staff welfare from the institute share, and 25% of the overheads for equipment and facilities' },
        { label: 'Director’s Discretionary Fund', amount: director, title: '5% of the institute share on fees' }
      ])
    };
  }

  /** MOU needed, none under way (2026-11-18, user): the project needs an MOU and has none linked — or the
      linked one ended (rejected / abandoned / withdrawn). Drives the PI's "Start or link an MOU" To Do from
      the moment the project is submitted. Returns '' (nothing needed), 'none' or the ended MOU's status. */
  function projectMouToStart(project) {
    if (!project || !project.mouRequired) return '';
    if (/rejected|closed/i.test(project.status || '') || /seed|internal|grant/i.test(project.typeLabel || '')) return '';
    const raw = String(project.mouStatus || '');
    if (/^not required/i.test(raw)) return '';
    const code = (raw.match(/MOU\/[\w./-]+/i) || [])[0];
    const mou = code ? findById('mous', code)
      : (list('mous') || []).find((m) => (m.projectCode && (m.projectCode === project.code || m.projectCode === project.id)) ||
        (m.linkedProjects || []).indexOf(project.code) !== -1);
    const ended = /rejected|abandon|withdrawn|dormant|closed/i;
    if (mou) return ended.test(mou.status || '') ? String(mou.statusLabel || mou.status).toLowerCase() : '';
    if (/^yes|active mou on file|mou on file/i.test(raw)) return '';
    return ended.test(raw) ? 'rejected' : 'none';
  }

  /** Consultancy days (PRJ-47, 10 Dec, user): a person's expected involvement on consultancy projects, in days.
      Available = the yearly allowance − days on approved projects (the Dean has approved: dean-accepted onward, not
      closed); awaiting = days on proposals the Dean hasn't approved yet. The allowance and non-working days are never
      shown. person = { code, name }; the PI's days are `piDays`, each co-PI's `coPiInvites[].days`. */
  const CONSULTANCY_DAYS_PER_YEAR = 52; // IRCC demo 22 Nov: 52 days a year
  function consultancyDays(person) {
    const p = person || {};
    const code = String(p.code || '');
    const name = String(p.name || '').trim().toLowerCase();
    const login = code ? loginCodeFor(code, p.name) : '';
    const same = (c, n) => (c && (c === code || c === login)) || (name && String(n || '').trim().toLowerCase() === name);
    let approved = 0;
    let awaiting = 0;
    (list('projects') || []).forEach((x) => {
      if (!/consult/i.test(x.typeLabel || '')) return;
      const st = String(x.status || '');
      const isApproved = /^(dean-accepted|claim-funds|active)$/.test(st);
      const isWaiting = /^(awaiting-copi|copi-declined|pending|clarification|returned-to-hod|awaiting-dean)$/.test(st);
      if (!isApproved && !isWaiting) return;
      let d = 0;
      if (same(x.piCode, x.pi)) d += Number(x.piDays) || 0;
      (x.coPiInvites || []).forEach((i) => {
        if (i.dropped || /rejected|withdrawn/.test(i.status || '')) return;
        if (same(i.code, i.name)) d += Number(i.days) || 0;
      });
      if (isApproved) approved += d; else awaiting += d;
    });
    return { available: Math.max(0, CONSULTANCY_DAYS_PER_YEAR - approved), approved, awaiting };
  }

  /** A project's Final total as saved ("₹12,00,000"), else '' — the MOU's outlay comes from it (MOU-3, 10 Dec). */
  function projectFinalTotal(p) {
    if (!p) return '';
    return ((p.budgetLines || []).find((l) => /^(final\s+)?total$/i.test(String(l.label || '').trim())) || {}).amount || p.finalTotal || p.total || '';
  }

  /** Keep linked project.mouStatus in sync with MOU lifecycle. */
  function syncProjectMouStatus(mou, phase) {
    if (!mou || !mou.projectCode) return;
    (mou.linkedProjects || []).filter((c) => c !== mou.projectCode).forEach((c) =>
      syncProjectMouStatus(Object.assign({}, mou, { projectCode: c, linkedProjects: [] }), phase));
    const project = findById('projects', mou.projectCode);
    if (!project) return;
    const code = mou.code || mou.id;
    // Only the project's own MOU moves its MOU line (MOU-26, 10 Dec): an NDA, amendment or agreement under it leaves a
    // line that names another live MOU ("Yes — Active (…)" / "In progress (…)") as it is.
    const own = !mou.docType || mou.docType === 'mou' || !!mou.fromProjectForm;
    const named = (String(project.mouStatus || '').match(/\(([^)]+)\)\s*$/) || [])[1] || '';
    if (!own && named && named !== code && /^(yes|in progress|not submitted)/i.test(project.mouStatus || '')) return;
    let mouStatus = project.mouStatus;
    if (phase === 'active') {
      mouStatus = 'Yes — Active (' + code + ')';
    } else if (phase === 'in-progress') {
      mouStatus = 'In progress (' + code + ')';
    } else if (phase === 'rejected') {
      mouStatus = 'Rejected (' + code + ')';
    } else if (phase === 'abandoned') {
      mouStatus = 'Abandoned (' + code + ')';
    }
    upsert('projects', Object.assign({}, project, {
      mouRequired: project.mouRequired !== false,
      mouStatus
    }));
    if (phase === 'active') autoApproveOnMou(project.id || project.code);
  }

  /** Accept before the MOU (Drona 5.2 + 12, 2026-11-22, user): a project the Dean or Associate Dean accepted while its
      MOU was unsigned is approved on its own the moment the MOU turns Active (the signed copy is uploaded). The Dean
      signs the MOU, so a second click would only repeat that decision. */
  function autoApproveOnMou(projectId) {
    const p = findById('projects', projectId);
    if (!p || p.status !== 'dean-accepted' || projectWaitsOnMou(p)) return null;
    const assigned = pickDealingStaff(p);
    const by = (p.deanAccepted && p.deanAccepted.by) || 'Dean R&D';
    updateStatus('projects', projectId, 'claim-funds', {
      pendingWith: 'pi',
      statusNote: 'Approved — MOU signed',
      dealingStaff: assigned.name,
      dealingStaffEmail: assigned.email,
      dealingStaffPhone: assigned.phone || '',
      activityResolvedByRole: 'dean',
      activitySeenBy: {}
    });
    addReminder({ forRole: 'pi', forPiCode: p.piCode || '', projectId: p.id || p.code, kind: 'project-decision',
      title: 'Approved — MOU signed',
      desc: (p.title || 'Project') + ' — ' + by + ' accepted it and the signed MOU is in. Use Claim funds to activate. Dealing staff: ' + assigned.name + '.' });
    addReminder({ forRole: 'dean', projectId: p.id || p.code, kind: 'project-decision',
      title: 'Approved — MOU signed',
      desc: (p.title || 'Project') + ' — approved on its own when the signed MOU was uploaded.' });
    return findById('projects', projectId);
  }

  /** Dean or Associate Dean R&D (2026-11-22, user): both log in as role 'dean' and share one queue — whoever acts first
      decides. The cast id ('adean') tells them apart for names and status lines. */
  function deanWord(session) {
    const ss = session || getSession() || {};
    return ss.castId === 'adean' ? 'Associate Dean' : 'Dean';
  }
  function ensureProjectStatusLabel(key, label) {
    const st = getState();
    if (st && st.statuses && st.statuses.projects && !st.statuses.projects[key]) {
      st.statuses.projects[key] = label;
      setState(st);
    }
  }

  function appendMouHistory(mou, line) {
    const history = Array.isArray(mou.history) ? mou.history.slice() : [];
    history.push(line);
    return history;
  }

  /** Who's actually acting — prefer the real person's name over the generic desk/role label. */
  function actorName(session) {
    return (session && (session.name || session.label)) || 'Someone';
  }

  /** Named leadership actor for Activity/history lines — "<name> (<designation>)". Falls back to
   * the designation alone if the seed has no name on file for that role. */
  function leadershipTag(roleId, designation) {
    const roles = (getState().cast && getState().cast.roles) || [];
    const r = roles.find((x) => x.id === roleId);
    return (r && r.name) ? `${r.name} (${designation})` : designation;
  }

  /**
   * Shared cross-role log — unlike `remarks`/`decisionRemarks` (which get overwritten on every
   * decision), this accumulates. Any participant who writes a remark while acting on the record
   * — MOU Team, Lawyers, Dean, PI — gets appended here, and it's visible to whoever views the
   * record next, regardless of their role. Position on the page (top/bottom) still TBD.
   */
  /** Dashboard Activity Log widget — per-viewer "seen" flag on a resolved record.
   * Generic across collections so MOU/IPR can adopt it the same way Project does.
   * No-ops (no write) once already marked, so repeated dashboard renders don't
   * keep touching localStorage. */
  function markActivitySeen(collection, id, role) {
    if (!role) return;
    const state = getState();
    if (!state || !Array.isArray(state[collection])) return;
    const row = state[collection].find((r) => (r.id || r.code) === id);
    if (!row) return;
    if (row.activitySeenBy && row.activitySeenBy[role]) return;
    row.activitySeenBy = Object.assign({}, row.activitySeenBy, { [role]: true });
    setState(state);
  }

  /* Project discussion (2026-11-24, user): every post carries a kind (comment · approve · reject · clarify · reply ·
   * accept · decline · withdraw · …), the poster's login code and the time, so the thread at the end of the record
   * shows events and comments in one list. Older posts (no kind) read as comments. */
  function appendComment(record, text, session, kind) {
    const log = Array.isArray(record.commentLog) ? record.commentLog.slice() : [];
    const trimmed = String(text || '').trim();
    if (!trimmed) return log;
    log.push({
      by: actorName(session),
      role: (session && session.role) || '',
      code: (session && session.code) || '',
      castId: (session && session.castId) || '',
      kind: kind || 'comment',
      text: trimmed,
      // The prototype's today with the clock time, so new posts sit after the seed's dates.
      ts: protoNowIso(),
      at: dateLabel(new Date(protoNowIso()))
    });
    return log;
  }

  function protoNowIso() {
    const now = new Date();
    const d = new Date(attendanceTodayKey() + 'T00:00:00');
    d.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
    return d.toISOString();
  }

  /** A plain comment on a project — nothing moves (2026-11-24, user: anyone on the project, any time). */
  function commentOnProject(projectId, text) {
    const project = findById('projects', projectId);
    const t = String(text || '').trim();
    if (!project || !t) return null;
    const session = getSession() || {};
    upsert('projects', Object.assign({}, project, { commentLog: appendComment(project, t, session, 'comment') }));
    // Everyone else on the project hears about it as an update (2026-11-24, user): the PI, accepted co-PIs, the Head
    // once it has reached the Head, the Dean once it has reached the Dean.
    const st = project.status || '';
    const reachedHead = !/^(draft|awaiting-copi|copi-declined)$/.test(st); // co-PIs first, then the Heads (PRJ-3)
    const reachedDean = /^(awaiting-dean|dean-accepted|claim-funds|active|closed)$/.test(st) || !!(project.clarify && project.clarify.from === 'dean');
    const pid = project.id || project.code;
    const title = actorName(session) + ' commented on ' + (project.title || 'a project');
    const desc = '“' + t + '”';
    let n = 0;
    const send = (r) => addReminder(Object.assign({ id: 'rem-' + Date.now() + '-c' + (n++), projectId: pid, title, desc, kind: 'project-comment' }, r));
    if (project.piCode && project.piCode !== session.code) send({ forRole: 'pi', forPiCode: project.piCode });
    (project.coPiInvites || []).filter((i) => i.status === 'accepted' && !i.dropped).forEach((i) => {
      const code = loginCodeFor(i.code, i.name);
      if (code && code !== session.code) send({ forRole: 'copi', forCoPiCode: code });
    });
    if (reachedHead && session.role !== 'hod') send({ forRole: 'hod' });
    if (reachedDean && session.role !== 'dean') send({ forRole: 'dean' });
    return findById('projects', projectId);
  }

  function pendingWithLabel(pw) {
    if (pw === 'mou') return 'MOU Team';
    if (pw === 'iprt') return 'IPR Team';
    if (pw === 'legal') return 'Lawyers'; // shared legal review, both IPR filings and MOU legal handoff
    if (pw === 'dean') return 'Dean';
    if (pw === 'pi') return 'PI';
    if (pw === 'admin') return 'Admin Team';
    if (pw === 'client') return 'Client';
    if (pw === 'office') return 'Patent Office';
    return pw || '—';
  }

  function appendStaffHistory(row, line) {
    const history = Array.isArray(row.history) ? row.history.slice() : [];
    history.push(line);
    return history;
  }

  /**
   * Hire notifications:
   * - Regular Publish → Admin Reminder + Candidate Reminder (ad live; no Admin gate)
   * - Adhoc joining pack → Admin Reminder + Today queue (pendingWith: admin)
   */
  function notifyPostingSubmitted(posting) {
    if (!posting) return;
    const isAdhoc = /adhoc/i.test(posting.hiringType || '');
    const isRegularLive = /regular/i.test(posting.hiringType || '') &&
      /advertised/i.test(posting.status || '');
    if (isAdhoc) {
      if (posting.pendingWith !== 'admin') return;
      addReminder({
        forRole: 'admin',
        staffId: posting.id || posting.empCode,
        title: 'Adhoc hire — verify committee pack',
        desc: (posting.designation || posting.name || 'Posting') +
          (posting.candidateName ? ' — ' + posting.candidateName : '') +
          ' · from ' + (posting.pi || 'PI'),
        kind: 'staff-submitted',
        action: 'review'
      });
      return;
    }
    if (isRegularLive) {
      const label = posting.designation || posting.name || 'Posting';
      const project = posting.projectTitle || posting.project || 'Project';
      addReminder({
        forRole: 'admin',
        staffId: posting.id || posting.empCode,
        title: 'Regular ad published',
        desc: label + ' · ' + project + ' · from ' + (posting.pi || 'PI'),
        kind: 'staff-ad-published',
        action: 'view'
      });
      const desired = getCandidateProfile().desiredField;
      if (postingMatchesDesiredField(posting, desired)) {
        addReminder({
          forRole: 'candidate',
          staffId: posting.id || posting.empCode,
          title: 'New posting in your field',
          desc: label + ' · ' + project +
            (desired ? ' — matches ' + desired : ' — apply now'),
          kind: 'ad-published',
          action: 'view'
        });
      }
    }
  }

  function getCandidateProfile() {
    const state = getState();
    const p = (state && state.candidateProfile) || {};
    return {
      fullName: p.fullName || '',
      email: p.email || '',
      phone: p.phone || '',
      qualification: p.qualification || '',
      experience: p.experience || '',
      cvFile: p.cvFile || null,
      desiredField: p.desiredField || '',
      degree: p.degree || '',
      discipline: p.discipline || '',
      years: p.years == null ? null : p.years,
      updatedAt: p.updatedAt || null
    };
  }

  /** True if posting text overlaps candidate desired field (prototype match). */
  function postingMatchesDesiredField(posting, desiredField) {
    const field = String(desiredField || '').trim().toLowerCase();
    if (!field || !posting) return false;
    const hay = [
      posting.designation,
      posting.name,
      posting.jobDescription,
      posting.qualification,
      posting.department,
      posting.projectTitle,
      posting.project
    ].join(' ').toLowerCase();
    return hay.indexOf(field) !== -1 ||
      field.split(/\s+/).filter(Boolean).some((w) => w.length > 3 && hay.indexOf(w) !== -1);
  }

  function saveCandidateProfile(partial) {
    const state = getState();
    if (!state) throw new Error('State not booted');
    state.candidateProfile = Object.assign({}, getCandidateProfile(), partial || {}, {
      updatedAt: new Date().toISOString()
    });
    setState(state);
    return state.candidateProfile;
  }

  function advertisedPostings() {
    return list('staff').filter((s) =>
      s.kind === 'posting' &&
      /regular/i.test(s.hiringType || '') &&
      /advertised/i.test(s.status || '')
    );
  }

  // Sample applicants (Scrutiny prototype tool / seed) aren't the candidate persona's own.
  function applicationsForCandidate() {
    return list('applications').filter((a) => !a.sample).slice().sort((a, b) =>
      String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
    );
  }

  function applicationForPosting(postingId) {
    if (!postingId) return null;
    return list('applications').find((a) => a.postingId === postingId && !a.sample) || null;
  }

  function submitApplication(postingId, extras) {
    const posting = findById('staff', postingId);
    if (!posting || posting.kind !== 'posting') return null;
    if (!/advertised/i.test(posting.status || '')) return null;
    const existing = applicationForPosting(posting.id || postingId);
    if (existing) return existing;

    const profile = getCandidateProfile();
    const x = extras || {};
    const fullName = String(x.fullName || profile.fullName || '').trim();
    if (!fullName) return null;

    const app = {
      id: 'app-' + Date.now(),
      postingId: posting.id || postingId,
      postingCode: posting.empCode || '',
      designation: posting.designation || posting.name || 'Position',
      projectTitle: posting.projectTitle || posting.project || '',
      projectCode: posting.projectCode || '',
      pi: posting.pi || '',
      piCode: posting.piCode || '',
      status: 'Submitted',
      statusLabel: 'Submitted',
      applicantName: fullName,
      email: String(x.email || profile.email || '').trim(),
      phone: String(x.phone || profile.phone || '').trim(),
      qualification: String(x.qualification || profile.qualification || '').trim(),
      degree: x.degree || profile.degree || '',
      discipline: x.discipline || profile.discipline || '',
      years: x.years != null ? x.years : profile.years,
      experience: String(x.experience || profile.experience || '').trim(),
      cvFile: x.cvFile || profile.cvFile || null,
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
      }),
      history: ['Application submitted']
    };
    upsert('applications', app);

    if (posting.piCode || posting.pi) {
      addReminder({
        forRole: 'pi',
        forPiCode: posting.piCode || undefined,
        // Routes to the hiring request (live ad page) when the posting came from one (2026-11-10).
        hiringId: posting.hiringRequestId || undefined,
        staffId: posting.hiringRequestId ? undefined : (posting.id || postingId),
        title: 'New application received',
        desc: fullName + ' applied for ' + (posting.designation || 'position') + (posting.empCode ? ' · ' + posting.empCode : ''),
        kind: 'application-submitted',
        action: 'view'
      });
    }
    return app;
  }

  function staffActionsFor(row, roleId) {
    if (!row || row.kind === 'member') return [];
    const role = roleId || (getSession() && getSession().role) || '';
    const pw = row.pendingWith;
    const out = [];
    function add(action, label, tone, remarksRequired) {
      out.push({ action, label, tone: tone || 'primary', remarksRequired: !!remarksRequired });
    }
    // Admin gates Adhoc verification (and future scrutiny) — not Regular ads.
    if (role === 'admin' && pw === 'admin' && /adhoc/i.test(row.hiringType || '')) {
      add('accept', 'Confirm joining', 'accept');
      add('clarify', 'Clarify', 'clarify', true);
      add('reject', 'Reject', 'reject', true);
    }
    if (role === 'pi' && pw === 'pi') {
      add('resubmit', 'Resubmit to Admin', 'accept');
    }
    return out;
  }

  function decideStaff(staffId, action, remarks) {
    const row = findById('staff', staffId);
    if (!row || row.kind === 'member') return null;
    const session = getSession() || {};
    const role = session.role || '';
    const allowed = staffActionsFor(row, role).some((a) => a.action === action);
    if (!allowed) return null;

    const note = String(remarks || '').trim();
    const map = (getState().statuses && getState().statuses.staff) || {};
    let nextStatus = row.status;
    let pendingWith = row.pendingWith;
    let historyLine = '';
    let reminderTitle = '';
    let reminderDesc = '';
    let remindPi = true;
    let memberRecord = null;

    if (action === 'accept') {
      if (!/adhoc/i.test(row.hiringType || '')) return null;
      nextStatus = 'Joined';
      pendingWith = null;
      historyLine = 'Admin accepted — joining confirmed';
      reminderTitle = 'Adhoc hire approved';
      reminderDesc = (row.candidateName || row.designation || 'Staff') + ' is Active.';
      const empCode = '3' + String(Date.now()).slice(-7);
      memberRecord = {
        id: 'member-' + Date.now(),
        kind: 'member',
        empCode,
        name: row.candidateName || 'New staff',
        designation: row.designation,
        grade: row.grade || '—',
        department: row.department || session.dept || '—',
        project: row.project || row.projectTitle,
        projectCode: row.projectCode || '',
        projectTitle: row.projectTitle || row.project || '',
        pi: row.pi,
        piCode: row.piCode,
        hiringType: 'Adhoc',
        tenureRange: row.tenureRange || row.duration || '89 Days',
        duration: row.duration || '89 Days',
        email: '—',
        salary: 'On file with HR',
        postingId: row.id || row.empCode,
        cvFile: row.cvFile || null,
        status: 'Active',
        statusLabel: map.Active || 'Active / Joined',
        pendingWith: null,
        history: ['Joined from Adhoc posting — Admin accepted']
      };
    } else if (action === 'clarify') {
      nextStatus = 'Clarification Requested';
      pendingWith = 'pi';
      historyLine = 'Admin requested clarification from PI';
      reminderTitle = 'Staff hire clarification';
      reminderDesc = (row.designation || 'Posting') + ' — Admin asked for clarification.';
    } else if (action === 'resubmit') {
      if (!/adhoc/i.test(row.hiringType || '')) return null;
      pendingWith = 'admin';
      nextStatus = 'Awaiting Verification';
      historyLine = 'PI resubmitted to Admin';
      reminderTitle = 'Adhoc hire resubmitted';
      reminderDesc = (row.designation || 'Posting') + ' — PI resubmitted.';
      remindPi = false;
    } else if (action === 'reject') {
      nextStatus = 'Rejected';
      pendingWith = null;
      historyLine = 'Admin rejected';
      reminderTitle = 'Staff hire rejected';
      reminderDesc = (row.designation || 'Posting') + ' was rejected.';
    } else {
      return null;
    }

    if (note) {
      historyLine += ' — ' + note;
      reminderDesc += ' Remarks: ' + note;
    }

    const extra = {
      pendingWith,
      statusLabel: map[nextStatus] || nextStatus,
      decidedBy: session.label || session.role,
      decidedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      decisionRemarks: note || null,
      history: appendStaffHistory(row, historyLine)
    };
    if (memberRecord) {
      extra.joinedMemberId = memberRecord.id;
      extra.name = (row.candidateName || row.designation) + ' (joined)';
    }

    const updated = updateStatus('staff', staffId, nextStatus, extra);
    if (memberRecord) upsert('staff', memberRecord);

    if (reminderTitle) {
      if (remindPi) {
        addReminder({
          forRole: 'pi',
          forPiCode: row.piCode || (getState().cast && getState().cast.pi && getState().cast.pi.code) || '',
          staffId: row.id || row.empCode,
          title: reminderTitle,
          desc: reminderDesc,
          kind: 'staff-decision'
        });
      } else {
        addReminder({
          forRole: 'admin',
          staffId: row.id || row.empCode,
          title: reminderTitle,
          desc: reminderDesc,
          kind: 'staff-decision',
          action: 'review'
        });
      }
    }
    return updated;
  }

  function appendIprHistory(ipr, line) {
    const history = Array.isArray(ipr.history) ? ipr.history.slice() : [];
    history.push(line);
    return history;
  }

  /** PI submitted a new IPR — IPR Team Reminder + Today queue. */
  function notifyIprSubmitted(ipr) {
    if (!ipr) return;
    addReminder({
      forRole: 'ipr',
      iprId: ipr.id || ipr.idfCode,
      title: 'New IPR submitted',
      desc: (ipr.title || ipr.idfCode || 'IPR') + ' — from ' + (ipr.applicant || ipr.pi || 'PI') + '. Review disclosure.',
      kind: 'ipr-submitted',
      action: 'review'
    });
  }

  /**
   * Actions for current session on this IPR filing.
   * IPR Team and Lawyers both use role `ipr`; verbs depend on status / pendingWith.
   * Pipeline order: IPR Team → Dean → Lawyers → Filed → Granted.
   */
  function iprActionsFor(ipr, roleId) {
    if (!ipr) return [];
    const role = roleId || (getSession() && getSession().role) || '';
    const status = ipr.status || '';
    const pw = ipr.pendingWith;
    const out = [];
    function add(action, label, tone, remarksRequired) {
      out.push({ action, label, tone: tone || 'primary', remarksRequired: !!remarksRequired });
    }

    if (role === 'pi' && pw === 'pi') {
      add('resubmit', 'Resubmit to IPR team', 'accept');
    }

    if (role === 'ipr' && (pw === 'iprt' || pw === 'office')) {
      if (/under ipr review/i.test(status)) {
        add('clarifyPi', 'Clarify', 'clarify', true);
        add('forwardDean', 'Forward to Dean', 'accept');
        add('reject', 'Reject', 'reject', true);
      } else if (/approved by dean/i.test(status)) {
        add('forwardLegal', 'Forward to Lawyers', 'accept');
      } else if (/cleared by legal/i.test(status)) {
        add('markFiled', 'Mark as filed', 'accept');
      } else if (/filed|awaiting examination/i.test(status) && pw === 'office') {
        add('examinerQuery', 'Record examiner query', 'clarify', true);
        add('recordGrant', 'Record grant', 'accept');
        add('recordOfficeReject', 'Record Patent Office rejection', 'reject', true);
      } else if (/examiner query/i.test(status) && pw === 'iprt') {
        add('forwardOffice', 'Forward response to Patent Office', 'accept');
      }
    }

    if (role === 'legal' && pw === 'legal' && /under legal review/i.test(status)) {
      add('clearLegal', 'Clear for filing', 'accept');
      add('clarifyTeam', 'Clarify', 'clarify', true);
      add('reject', 'Reject', 'reject', true);
    }

    if (role === 'ipr' && pw === 'iprt' && /pending dean approval/i.test(status)) {
      add('clarifyPi', 'Clarify', 'clarify', true);
      add('forwardDean', 'Forward to Dean', 'accept');
    }

    if (role === 'ipr' && pw === 'iprt' && /under legal review/i.test(status)) {
      add('clarifyPi', 'Clarify', 'clarify', true);
      add('forwardLegal', 'Forward to Lawyers', 'accept');
    }

    if (role === 'dean' && pw === 'dean' && /pending dean approval/i.test(status)) {
      add('deanApprove', 'Approve filing', 'accept');
      add('clarifyTeam', 'Clarify', 'clarify', true);
      add('reject', 'Reject', 'reject', true);
    }

    return out;
  }

  function decideIpr(iprId, action, remarks, filingCode) {
    const ipr = findById('ipr', iprId);
    if (!ipr) return null;
    const session = getSession() || {};
    const role = session.role || '';
    const allowed = iprActionsFor(ipr, role).some((a) => a.action === action);
    if (!allowed) return null;

    const note = String(remarks || '').trim();
    const map = (getState().statuses && getState().statuses.ipr) || {};
    let nextStatus = ipr.status;
    let pendingWith = ipr.pendingWith;
    let reminderTitle = '';
    let reminderDesc = '';
    let historyLine = '';
    let remindRole = 'pi';

    if (action === 'forwardDean') {
      nextStatus = 'Pending Dean Approval';
      pendingWith = 'dean';
      reminderTitle = 'IPR forwarded to Dean';
      reminderDesc = (ipr.title || 'IPR') + ' is awaiting Dean approval.';
      historyLine = 'IPR Team forwarded to the Dean for approval';
      remindRole = 'dean';
    } else if (action === 'deanApprove') {
      nextStatus = 'Approved by Dean';
      pendingWith = 'iprt';
      reminderTitle = 'Dean approved IPR';
      reminderDesc = (ipr.title || 'IPR') + ' — cleared to forward to Lawyers.';
      historyLine = leadershipTag('dean', 'Dean R&D') + ' approved — cleared to forward to Lawyers';
      remindRole = 'ipr';
    } else if (action === 'forwardLegal') {
      nextStatus = 'Under Legal Review';
      pendingWith = 'legal';
      reminderTitle = 'IPR with Lawyers';
      reminderDesc = (ipr.title || 'IPR') + ' — under legal review.';
      historyLine = 'IPR Team forwarded to Lawyers';
      remindRole = 'legal';
    } else if (action === 'clearLegal') {
      nextStatus = 'Cleared by Legal';
      pendingWith = 'iprt';
      reminderTitle = 'Lawyers cleared IPR';
      reminderDesc = (ipr.title || 'IPR') + ' — ready to file.';
      historyLine = 'Lawyers cleared — ready to file';
      remindRole = 'ipr';
    } else if (action === 'markFiled') {
      nextStatus = 'Filed – Awaiting Examination';
      pendingWith = 'office';
      reminderTitle = 'IPR filed';
      reminderDesc = (ipr.title || 'IPR') + ' — filed with the patent office.';
      historyLine = 'Filed with the patent office';
      remindRole = 'pi';
    } else if (action === 'recordGrant') {
      nextStatus = 'Patent Active / Granted';
      pendingWith = null;
      reminderTitle = 'IPR granted';
      reminderDesc = (ipr.title || 'IPR') + ' is now Active / Granted.';
      historyLine = 'Recorded as granted / active';
      remindRole = 'pi';
    } else if (action === 'examinerQuery') {
      nextStatus = 'Examiner Query Received';
      pendingWith = 'pi';
      reminderTitle = 'Examiner query on IPR';
      reminderDesc = (ipr.title || 'IPR') + ' — respond via IPR Team.';
      historyLine = 'Examiner query recorded';
      remindRole = 'pi';
    } else if (action === 'forwardOffice') {
      nextStatus = 'Filed – Awaiting Examination';
      pendingWith = 'office';
      reminderTitle = 'Response sent to patent office';
      reminderDesc = (ipr.title || 'IPR') + ' — awaiting examination again.';
      historyLine = 'Forwarded response to the patent office';
      remindRole = 'pi';
    } else if (action === 'clarifyPi') {
      pendingWith = 'pi';
      historyLine = 'Clarification requested from PI';
      reminderTitle = 'IPR clarification requested';
      reminderDesc = (ipr.title || 'IPR') + ' — IPR Team asked for clarification.';
      remindRole = 'pi';
    } else if (action === 'clarifyTeam') {
      pendingWith = 'iprt';
      if (/pending dean approval/i.test(ipr.status)) {
        nextStatus = 'Pending Dean Approval';
        historyLine = leadershipTag('dean', 'Dean R&D') + ' requested clarification from IPR Team';
      } else {
        nextStatus = 'Under Legal Review';
        historyLine = 'Lawyers requested clarification from IPR Team';
      }
      reminderTitle = 'IPR clarification via Team';
      reminderDesc = (ipr.title || 'IPR') + ' — clarification requested.';
      remindRole = 'ipr';
    } else if (action === 'resubmit') {
      if (/pending dean approval/i.test(ipr.status)) {
        nextStatus = 'Pending Dean Approval';
        pendingWith = 'iprt';
      } else if (/under legal review/i.test(ipr.status)) {
        nextStatus = 'Under Legal Review';
        pendingWith = 'iprt';
      } else if (/examiner query/i.test(ipr.status)) {
        nextStatus = 'Examiner Query Received';
        pendingWith = 'iprt';
      } else {
        nextStatus = 'Under IPR Review';
        pendingWith = 'iprt';
      }
      historyLine = 'PI resubmitted to IPR Team';
      reminderTitle = 'IPR resubmitted';
      reminderDesc = (ipr.title || 'IPR') + ' — PI resubmitted.';
      remindRole = 'ipr';
    } else if (action === 'reject' || action === 'recordOfficeReject') {
      if (action === 'recordOfficeReject') nextStatus = 'Application Rejected (Patent Office)';
      else if (role === 'dean') nextStatus = 'Rejected by Dean';
      else if (pw === 'legal' || /under legal review/i.test(ipr.status)) nextStatus = 'Rejected by Legal';
      else nextStatus = 'Rejected by IPR';
      pendingWith = null;
      historyLine = (role === 'dean' ? leadershipTag('dean', 'Dean R&D') : actorName(session) || role || 'Reviewer') + ' rejected';
      reminderTitle = 'IPR rejected';
      reminderDesc = (ipr.title || 'IPR') + ' was rejected.';
      remindRole = 'pi';
    } else {
      return null;
    }

    if (note) {
      reminderDesc += ' Remarks: ' + note;
      historyLine += ' — ' + note;
    }

    const extra = {
      pendingWith,
      statusLabel: map[nextStatus] || nextStatus,
      decidedBy: session.label || session.role,
      decidedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      decisionRemarks: note || null,
      remarks: note || ipr.remarks || null,
      history: appendIprHistory(ipr, historyLine)
    };

    // Filing code (real patent/trademark/etc. office application number) only exists once
    // the IPR Team actually marks the disclosure filed — the attorney relays it to them,
    // it doesn't come from Drona itself, so it's entered by hand at this one step.
    if (action === 'markFiled') {
      const trimmedFilingCode = String(filingCode || '').trim();
      if (trimmedFilingCode) extra.filingCode = trimmedFilingCode;
    }

    const updated = updateStatus('ipr', iprId, nextStatus, extra);

    if (reminderTitle) {
      const rem = {
        iprId: ipr.id || ipr.idfCode,
        title: reminderTitle,
        desc: reminderDesc,
        kind: 'ipr-decision',
        action: 'review'
      };
      if (remindRole === 'pi') {
        rem.forRole = 'pi';
        rem.forPiCode = ipr.piCode || (getState().cast && getState().cast.pi && getState().cast.pi.code) || '';
      } else {
        rem.forRole = remindRole;
      }
      addReminder(rem);
    }

    return updated;
  }

  /** PI submitted a new MOU — MOU Team Reminder + Today queue. */
  function notifyMouSubmitted(mou) {
    if (!mou) return;
    addReminder({
      forRole: 'mou',
      mouId: mou.id || mou.code,
      title: 'New MOU submitted',
      desc: (mou.title || mou.code || 'MOU') + ' — from ' + (mou.pi || 'PI') + '. Review intake.',
      kind: 'mou-submitted',
      action: 'review'
    });
  }

  /**
   * Actions available for current session on this MOU.
   * Returns [{ action, label, tone, remarksRequired }]
   */
  /* MOU statuses (2026-11-16, user): the chip says who has the MOU — the MOU team, the client, the PI, the
   * Lawyers — then the paper signature: Awaiting signatures → Active (2026-11-18). The running
   * day count is not part of the chip; it sits under it as meta ("Open for 22 days"). */
  /* Awaiting signatures (2026-11-18, user): one chip from "sent to sign" until the signed copy is uploaded, so the PI
   * reads it as "agreed, the parties are signing". The two steps under it stay apart by signingDate \u2014 'dean' (Dean R&D
   * and the client to sign) and 'signed' (the Dean marked it signed; the client's signature and the signed copy follow;
   * uploading the copy makes it Active). The line under the chip says which. */
  /* Draft (MOU-1, user 10 Dec): an MOU the project form started, with the PI until the PI submits it. Only the PI
   * (and the PI's delegate) sees it; no clock runs on it. */
  const MOU_STATUS = {
    draft: 'Draft',
    team: 'With MOU team', client: 'With client', pi: 'With PI', legal: 'With Lawyers',
    dean: 'Awaiting signatures', signed: 'Partially signed', copi: 'With co-PI', active: 'Active'
  };
  /* Version row (2026-11-23, user): "The document is with Dean R&D" = sent to sign (Awaiting signatures); ticking
   * "Signed by Dean R&D" on that row = Partially signed (the client still signs); ticking "Final MOU" on any upload =
   * Active. Older records still read "Awaiting signatures" + signingDate as the signed stage. */
  const MOU_LEGACY = { 'Ready for Dean\u2019s signature': 'dean', 'Signed \u2014 copy to upload': 'signed' };
  const MOU_HOLDER = { mou: 'team', client: 'client', pi: 'pi', copi: 'copi', legal: 'legal', dean: 'dean' };
  /* IITB agreement templates (AJ 3 Dec, user 9 Dec \u2014 MOU-9, PRJ-10): "No draft" on New MOU and on the project form's
   * step 3 lists them as links to the placeholder document page (drona/document/?doc=<id>). */
  const MOU_TEMPLATES = [
    { id: 'iitb.tpl-mou', name: 'General MOU' },
    { id: 'iitb.tpl-gra', name: 'General Research Agreement' },
    { id: 'iitb.tpl-psa', name: 'Project Specific Agreement' },
    { id: 'iitb.tpl-consultancy', name: 'Consultancy' },
    { id: 'iitb.tpl-nda', name: 'NDA' },
    { id: 'iitb.tpl-mta', name: 'MTA' },
    { id: 'iitb.tpl-amendment', name: 'Amendment' }
  ];
  /** D2 (user R1-9, PRJ-10): the templates a project's agreement offers, by project type. General MOU and Amendment
      show only on New MOU, which keeps the full list. */
  const PROJECT_MOU_TEMPLATES = {
    sponsored: ['Project Specific Agreement', 'General Research Agreement', 'NDA', 'MTA'],
    consultancy: ['Consultancy', 'NDA', 'MTA']
  };
  function projectMouTemplates(type) {
    const names = PROJECT_MOU_TEMPLATES[type === 'consultancy' ? 'consultancy' : 'sponsored'];
    return names.map((n) => MOU_TEMPLATES.find((t) => t.name === n)).filter(Boolean);
  }
  /** The templates with the one that matches first ("General MOU" or "General MOU template"); unknown \u2192 as listed. */
  function mouTemplatesFirst(first) {
    const hit = MOU_TEMPLATES.find((t) => t.name === first || t.name + ' template' === first);
    return hit ? [hit].concat(MOU_TEMPLATES.filter((t) => t !== hit)) : MOU_TEMPLATES.slice();
  }
  function mouStage(m) {
    const s = String((m && m.status) || '');
    // A signing date the MOU team typed in Terms (C5) is not a signature: only older records read date = signed.
    if (s === MOU_STATUS.dean) return m.signingDate && !m.signingDateFromTerms ? 'signed' : 'dean';
    if (s === MOU_STATUS.signed) return 'signed';
    if (MOU_LEGACY[s]) return MOU_LEGACY[s];
    const hit = Object.keys(MOU_STATUS).find((k) => MOU_STATUS[k] === s);
    if (hit) return hit;
    return /^active/i.test(s) ? 'active' : 'other';
  }
  const mouIsDraft = (m) => String((m && m.status) || '') === MOU_STATUS.draft;
  /** The PI's side of an MOU: the PI, or the PI's delegate (MOU-1, user 10 Dec). Co-PIs are not on it. */
  function isMouOwnerSide(mou, roleId) {
    const session = getSession() || {};
    const role = roleId || session.role || '';
    if (!mou) return false;
    if (role === 'pi') return !mou.piCode || mou.piCode === session.code;
    const r = findRole(role) || {};
    return !!(r.delegateOf && r.delegateOf.code && r.delegateOf.code === mou.piCode);
  }
  /** A Draft MOU can go to the MOU team once the client's draft is on it (MOU-1, user 10 Dec). */
  function mouDraftReady(mou) {
    return mouVersions(mou).some((v) => v.byRole === 'client');
  }

  /**
   * Actions available for current session on this MOU.
   * Returns [{ action, label, tone, remarksRequired }]
   */
  function mouActionsFor(mou, roleId) {
    if (!mou) return [];
    const session = getSession() || {};
    const role = roleId || session.role || '';
    const st = mouStage(mou);
    const out = [];

    function add(action, label, tone, remarksRequired) {
      out.push({ action, label, tone: tone || 'primary', remarksRequired: !!remarksRequired });
    }

    if (role === 'mou') {
      // Mark as abandoned (2026-11-23, user): the MOU team closes an MOU that isn't going anywhere — any open stage.
      if (['team', 'client', 'pi', 'copi', 'legal', 'dean', 'signed'].indexOf(st) !== -1) add('abandon', 'Mark as abandoned', 'reject', true);
      if (st === 'team') {
        // No Lawyers step on MOUs (2026-11-18, user): the MOU team is the lawyers. "With Lawyers" stays only for old records.
        // Ask the PI / Send to client / The client has replied are gone (2026-11-18, user): the MOU team says who has the
        // document when it logs a version ("The document is with", Versions table).
        add('reject', 'Reject', 'reject', true);
      }
      // Marking it signed moved to the version row (2026-11-23, user): "Signed by Dean R&D" / "Final MOU".
    }
    // The Dean has no actions on an MOU (MOU-22, AJ 3 Dec, user 9 Dec): he signs the paper copy the MOU team brings and
    // the MOU team marks it in the version row. decideMou keeps 'deanSign' / 'clarifyTeam' so older records still read.
    if ((role === 'pi' || role === 'copi') && st === 'pi' && (!mou.piCode || mou.piCode === session.code)) {
      add('resubmit', 'Reply to the MOU team', 'accept', true);
    }
    // Submit the Draft (MOU-1, user 10 Dec): once the client's draft is uploaded; the note is optional.
    if (st === 'draft' && isMouOwnerSide(mou, role)) {
      add('submitDraft', 'Submit to the MOU team', 'accept', false);
      const last = out[out.length - 1];
      if (!mouDraftReady(mou)) { last.disabled = true; last.hint = 'Upload the client’s draft in Versions first.'; }
    }
    return out;
  }

  /** The PI submits a Draft MOU (MOU-1, user 10 Dec): With MOU team, the clock starts today. */
  function submitMouDraft(mouId, note) {
    const mou = findById('mous', mouId);
    if (!mou || !mouIsDraft(mou) || !isMouOwnerSide(mou) || !mouDraftReady(mou)) return null;
    const session = getSession() || {};
    const today = todayLabel();
    const text = String(note || '').trim();
    const extra = { pendingWith: 'mou', firstSubmittedAt: today, submittedAt: today,
      history: appendMouHistory(mou, 'Submitted to the MOU team' + (text ? ': ' + text : '')) };
    if (text) extra.commentLog = appendComment(mou, text, session);
    const next = updateStatus('mous', mouId, MOU_STATUS.team, extra);
    syncProjectMouStatus(Object.assign({}, mou, extra, { status: MOU_STATUS.team }), 'in-progress');
    notifyMouSubmitted(next);
    return findById('mous', mouId);
  }

  /**
   * MOU Team / Legal (IPR) / Dean / PI decisions.
   * action: clarifyPi | forwardLegal | clearToDean | clarifyTeam | approveToClient |
   *         forwardDean | recordClientSig | recordClientQuery | recordInstituteSig |
   *         respondClient | resubmit | reject
   */
  function decideMou(mouId, action, remarks) {
    const mou = findById('mous', mouId);
    if (!mou) return null;
    const session = getSession() || {};
    const role = session.role || '';
    const allowed = mouActionsFor(mou, role).some((a) => a.action === action && !a.disabled);
    if (!allowed) return null;
    if (action === 'submitDraft') return submitMouDraft(mouId, remarks);

    const note = String(remarks || '').trim();
    const map = (getState().statuses && getState().statuses.mous) || {};
    let nextStatus = mou.status;
    let pendingWith = mou.pendingWith;
    let reminderTitle = '';
    let reminderDesc = '';
    let historyLine = '';
    let syncPhase = 'in-progress';
    const t = mou.title || 'MOU';
    if (action === 'forwardLegal') {
      nextStatus = MOU_STATUS.legal; pendingWith = 'legal';
      reminderTitle = 'MOU sent to the Lawyers'; reminderDesc = t + ' is with the Lawyers.';
      historyLine = 'MOU team sent it to the Lawyers';
    } else if (action === 'forwardClient') {
      nextStatus = MOU_STATUS.client; pendingWith = 'client';
      reminderTitle = 'MOU sent to the client'; reminderDesc = t + ' is with the client.';
      historyLine = 'MOU team sent it to the client';
    } else if (action === 'clarifyPi') {
      nextStatus = MOU_STATUS.pi; pendingWith = 'pi';
      reminderTitle = 'The MOU team asked you about an MOU'; reminderDesc = t + ' is with you.';
      historyLine = 'MOU team asked the PI';
    } else if (action === 'returnToMou' || action === 'respondClient' || action === 'resubmit' || action === 'clarifyTeam') {
      nextStatus = MOU_STATUS.team; pendingWith = 'mou';
      const who = action === 'returnToMou' ? 'The Lawyers cleared it' : action === 'respondClient' ? 'The client replied'
        : action === 'resubmit' ? 'The PI replied' : leadershipTag('dean', 'Dean R&D') + ' returned it';
      reminderTitle = 'MOU back with the MOU team'; reminderDesc = t + ' — ' + who.toLowerCase() + '.';
      historyLine = who + ' — back with the MOU team';
    } else if (action === 'deanSign') {
      // Paper signature (2026-11-23, user): the Dean marks it signed from the Decision box (no upload); the MOU team
      // uploads the copy signed by all parties, which makes it Active.
      const clientDone = !!(mou.signedBy || {}).client;
      nextStatus = MOU_STATUS.signed; pendingWith = clientDone ? 'mou' : 'client';
      reminderTitle = 'MOU signed by Dean R&D';
      reminderDesc = t + (clientDone ? ' — signed by both; the MOU team uploads the final copy.' : ' — the client signs next.');
      historyLine = 'Signed by Dean R&D (marked by ' + (role === 'dean' ? leadershipTag('dean', 'Dean R&D') : (actorName(session) || 'the MOU team')) + ')';
    } else if (action === 'abandon') {
      nextStatus = 'Abandoned'; pendingWith = null;
      reminderTitle = 'MOU abandoned'; reminderDesc = t + ' was marked abandoned by the MOU team. Start a new MOU if it is still needed.';
      historyLine = (actorName(session) || 'MOU team') + ' marked it abandoned';
      syncPhase = 'abandoned';
    } else if (action === 'reject') {
      nextStatus = 'Rejected'; pendingWith = null;
      reminderTitle = 'MOU rejected'; reminderDesc = t + ' was rejected.';
      historyLine = (role === 'dean' ? leadershipTag('dean', 'Dean R&D') : actorName(session) || role || 'Reviewer') + ' rejected';
      syncPhase = 'rejected';
    } else {
      return null;
    }

    if (note) {
      reminderDesc += ' Remarks: ' + note;
      historyLine += ' — ' + note;
    }

    const extra = {
      pendingWith,
      statusLabel: map[nextStatus] || nextStatus,
      decidedBy: session.label || session.role,
      decidedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      decisionRemarks: note || null,
      history: appendMouHistory(mou, historyLine),
      commentLog: note ? appendComment(mou, note, session) : (mou.commentLog || [])
    };
    if (action === 'deanSign') {
      // Signing date = the day it is marked signed (user, 2026-11-16), not the upload day.
      extra.signingDate = mou.signingDate || todayLabel();
      extra.signedMarkedBy = role === 'dean' ? 'Dean' : (actorName(session) || 'MOU team');
      extra.signedBy = Object.assign({}, mou.signedBy || {}, { dean: todayLabel() });
    }

    const updated = updateStatus('mous', mouId, nextStatus, extra);
    syncProjectMouStatus(Object.assign({}, mou, extra, { status: nextStatus }), syncPhase);

    if (action === 'deanSign' && role === 'dean') {
      addReminder({ forRole: 'mou', mouId: mou.id || mou.code, title: 'MOU signed by Dean R&D',
        desc: t + ' — upload the copy signed by all parties once the client signs.', kind: 'mou-version' });
    }
    if (reminderTitle && !(action === 'resubmit')) {
      addReminder({
        forRole: 'pi',
        forPiCode: mou.piCode || (getState().cast && getState().cast.pi && getState().cast.pi.code) || '',
        mouId: mou.id || mou.code,
        projectId: mou.projectCode || null,
        title: reminderTitle,
        desc: reminderDesc,
        kind: 'mou-decision'
      });
    }

    return updated;
  }

  function setViewRecord(kind, record) {
    const state = getState() || {};
    const keys = state.storageKeys || {};
    const map = {
      project: keys.viewProject || 'myiitb_viewProject',
      mou: keys.viewMou || 'myiitb_viewMou',
      ipr: keys.viewIpr || 'myiitb_viewIpr',
      staff: keys.viewStaff || 'myiitb_viewProfile'
    };
    const key = map[kind];
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(record));
  }

  function takeViewRecord(kind) {
    const state = getState() || {};
    const keys = state.storageKeys || {};
    const map = {
      project: keys.viewProject || 'myiitb_viewProject',
      mou: keys.viewMou || 'myiitb_viewMou',
      ipr: keys.viewIpr || 'myiitb_viewIpr',
      staff: keys.viewStaff || 'myiitb_viewProfile'
    };
    const key = map[kind];
    if (!key) return null;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    localStorage.removeItem(key);
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  /**
   * Which record a detail page shows (2026-11-10 fix). The one-shot handoff from the page that linked here wins;
   * otherwise ?id= in the address. The chosen id is written back into the address, so refresh, a new tab or a
   * copied link reopen the same record — before this, a refresh fell back to the first record in the list.
   */
  function resolveViewRecord(kind, collection) {
    const handoff = takeViewRecord(kind);
    let id = '';
    try { id = new URLSearchParams(location.search).get('id') || ''; } catch (e) { /* no URL */ }
    let rec = null;
    if (handoff) rec = findById(collection, handoff.id || handoff.code || handoff.empCode) || handoff;
    else if (id) rec = findById(collection, id) || list(collection).find((r) => r.empCode === id) || null;
    const key = rec && (rec.id || rec.code || rec.empCode);
    if (key && global.history && history.replaceState) {
      try {
        const u = new URL(location.href);
        if (u.searchParams.get('id') !== key) { u.searchParams.set('id', key); history.replaceState(history.state, '', u.toString()); }
      } catch (e) { /* file:// edge cases — page still works */ }
    }
    return rec;
  }

  /** Updates drop off Today's Reminder card once opened (2026-11-10). */
  function markReminderRead(id) {
    const r = id && list('reminders').find((x) => x.id === id);
    if (r && !r.read) upsert('reminders', Object.assign({}, r, { read: true }));
  }

  function addReminder(reminder) {
    const state = getState();
    if (!state) throw new Error('State not booted');
    if (!Array.isArray(state.reminders)) state.reminders = [];
    const row = Object.assign({
      id: 'rem-' + Date.now(),
      createdAt: new Date().toISOString(),
      read: false
    }, reminder);
    state.reminders.unshift(row);
    setState(state);
    return row;
  }

  function remindersFor(roleId, personCode) {
    const role = roleId || '';
    const code = personCode || '';
    return list('reminders').filter((r) => {
      // Faculty logins (PI and Co-PI) are both people who can be PI on one project and co-PI on
      // another (2026-11-17): co-PI reminders reach whoever is addressed by code on either login.
      if (role === 'pi') {
        if (r.forRole === 'copi') return !!(code && r.forCoPiCode === code);
        if (r.forRole && r.forRole !== 'pi') return false;
        if (r.forPiCode && code && r.forPiCode !== code) return false;
        return true;
      }
      if (role === 'copi') {
        if (r.forRole === 'pi') return !!(code && r.forPiCode === code);
        if (r.forRole !== 'copi') return false;
        if (r.forCoPiCode && code && r.forCoPiCode !== code) return false;
        return true;
      }
      return r.forRole === role;
    });
  }

  /** The login code for a person picked from the faculty directory (2026-11-17). The directory spells
   *  names in full with its own codes ("Anirudha Nanasaheb Joshi", P85207); a prototype login with the
   *  same first + last name (Anirudha Joshi, A4J7O2) is that person, so invites reach their login. */
  function loginCodeFor(code, name) {
    const t = String(name || '').toLowerCase().trim();
    const role = t && roleDefs().find((r) => {
      if (r.code === code) return true;
      const w = String(r.name || '').toLowerCase().split(/\s+/).filter(Boolean);
      return w.length > 1 && t.indexOf(w[0]) === 0 && t.endsWith(w[w.length - 1]);
    });
    return (role && role.code) || code || '';
  }

  function coPiInviteFor(project, coPiCode) {
    if (!project || !coPiCode) return null;
    return (project.coPiInvites || []).find((i) => i.code === coPiCode || loginCodeFor(i.code, i.name) === coPiCode) || null;
  }

  function pendingCoPiInvites(coPiCode) {
    if (!coPiCode) return [];
    return list('projects').filter((p) => {
      const inv = coPiInviteFor(p, coPiCode);
      return inv && inv.status === 'invited';
    });
  }

  /** Queue items this role must act on — not broadcast to everyone. */
  function pendingApprovals(roleId) {
    const role = roleId || (getSession() && getSession().role) || '';
    const session = getSession() || {};
    const base = pendingApprovalsBase(role, session);
    base.hiring = hiringQueue(role, session.code);
    return base;
  }

  function pendingApprovalsBase(role, session) {
    const empty = { projects: [], mous: [], ipr: [], staff: [] };

    if (role === 'copi') {
      return {
        projects: pendingCoPiInvites(session.code)
          .concat(list('projects').filter((p) => clarifyEntryFor(p, session))), // asked to clarify (2026-11-22)
        mous: [],
        ipr: [],
        staff: []
      };
    }

    if (role === 'pi') {
      return {
        projects: list('projects').filter((p) => p.status === 'clarification' &&
            (clarifyEntryFor(p, session) || (p.pendingWith === 'pi' && !(p.clarify && p.clarify.asked))))
          .concat(pendingCoPiInvites(session.code)), // invited as co-PI on someone else's project (2026-11-17)
        // Only this PI's MOUs (sprint 15 Dec B1 bug fix: it counted every PI's, so MOU/2026/300 showed for the seed PI).
        mous: list('mous').filter((m) => (m.pendingWith === 'pi' || m.pendingWith === 'copi') && isMouOwnerSide(m, 'pi')),
        ipr: list('ipr').filter((i) => i.pendingWith === 'pi'),
        staff: list('staff').filter((s) =>
          s.kind !== 'member' && (s.pendingWith === 'pi' || /clarification requested/i.test(s.status || ''))
        )
      };
    }

    if (role === 'hod') {
      return {
        projects: list('projects').filter((p) => p.status === 'pending' || clarifyEntryFor(p, session) ||
          (p.pendingWith === 'hod' && !(p.status === 'clarification' && p.clarify && p.clarify.asked))),
        mous: [],
        ipr: [],
        staff: []
      };
    }
    if (role === 'dean') {
      return {
        projects: list('projects').filter((p) => p.status === 'awaiting-dean' || p.pendingWith === 'dean'),
        mous: list('mous').filter((m) => m.pendingWith === 'dean'),
        ipr: list('ipr').filter((i) =>
          i.pendingWith === 'dean' || /pending dean approval/i.test(i.status || '')
        ),
        staff: []
      };
    }
    if (role === 'mou') {
      return {
        projects: [],
        // An unassigned open MOU stays in the MOU team's queue to assign, even when it starts With client (MOU-17, 2026-12-01).
        // A Draft is the PI's until submitted (MOU-1, user 10 Dec).
        mous: list('mous').filter((m) => !mouIsDraft(m) && (m.pendingWith === 'mou' || (mouIsOpen(m) && !/abandon/i.test(m.status || '') && !(m.mouMember && m.mouMember.name)))),
        ipr: [],
        staff: []
      };
    }
    if (role === 'ipr') {
      return {
        projects: [],
        mous: [],
        ipr: list('ipr').filter((i) =>
          i.pendingWith === 'iprt' ||
          i.pendingWith === 'office' ||
          /under ipr review|approved by dean|filed|examiner query/i.test(i.status || '')
        ).filter((i) => i.pendingWith !== 'dean' && i.pendingWith !== 'pi' && i.pendingWith !== 'legal'),
        staff: []
      };
    }
    if (role === 'legal') {
      return {
        projects: [],
        mous: list('mous').filter((m) => m.pendingWith === 'legal'),
        ipr: list('ipr').filter((i) => i.pendingWith === 'legal'),
        staff: []
      };
    }
    if (role === 'admin') {
      return {
        projects: [],
        mous: [],
        ipr: [],
        staff: list('staff').filter((s) =>
          s.kind !== 'member' && s.pendingWith === 'admin'
        )
      };
    }
    return empty;
  }

  /**
   * Pick dealing staff contact for a newly sanctioned project.
   * Reuses existing assignment when present; otherwise rotates cast.dealingStaff.
   */
  function pickDealingStaff(project) {
    const cast = (getState().cast && getState().cast.dealingStaff) || [];
    const roster = cast.map((d) => {
      if (typeof d === 'string') {
        const slug = d.toLowerCase().replace(/[^a-z]/g, '.') || 'staff';
        return { name: d, email: slug + '@iitb.ac.in' };
      }
      return { name: d.name || 'Dealing staff', email: d.email || '', phone: d.phone || '' };
    });
    if (project.dealingStaff && project.dealingStaff !== '—') {
      const hit = roster.find((d) => d.name === project.dealingStaff);
      return {
        name: project.dealingStaff,
        email: project.dealingStaffEmail || (hit && hit.email) || '',
        phone: project.dealingStaffPhone || (hit && hit.phone) || ''
      };
    }
    if (!roster.length) return { name: 'Accounts Desk', email: 'accounts@iitb.ac.in' };
    const n = (list('projects') || []).filter((p) => p.dealingStaff && p.dealingStaff !== '—').length;
    return roster[n % roster.length];
  }

  /**
   * HoD / Dean project decision. Status stays a waiting/claim label;
   * "HoD approved" / "Dean approved" go to PI Reminder only.
   * Dean accept → Claim funds (PI button → Active).
   */
  /* ---------- Ask whom (2026-11-22, user) ----------
   * Later rungs choose whom to ask: the Head asks the PI and / or co-PIs; the Dean asks the Head, the PI and / or
   * co-PIs (checkboxes, several at once). The project waits as 'clarification' until everyone asked has answered,
   * then goes straight back to whoever asked. clarify = {from, fromName, question, askedAt,
   * asked:[{kind: pi|copi|hod, code, name, answer?, answeredAt?}]}. No discussion app, no email. */
  function clarifyCandidates(project, askerRole) {
    const p = project || {};
    const out = [];
    const roles = roleDefs();
    if (askerRole === 'dean') {
      const hod = roles.find((r) => r.id === 'hod');
      out.push({ kind: 'hod', code: (hod && hod.code) || '', name: (hod && hod.name) || 'Head of Department', role: 'Head' });
    }
    out.push({ kind: 'pi', code: p.piCode || '', name: p.pi || 'PI', role: 'PI' });
    (p.coPiInvites || []).filter((i) => i.status === 'accepted' && !i.dropped).forEach((i) => {
      out.push({ kind: 'copi', code: loginCodeFor(i.code, i.name), name: i.name, role: 'Co-PI' });
    });
    return out;
  }

  /** Does this open ask wait on the person signed in here (role + login code)? */
  function clarifyEntryFor(project, session) {
    const p = project || {};
    const c = p.clarify;
    if (p.status !== 'clarification' || !c || !Array.isArray(c.asked)) return null;
    const ss = session || getSession() || {};
    return c.asked.find((a) => !a.answer && (
      (a.kind === 'pi' && ss.role === 'pi') || // PI queues stay unscoped (prototype convention)
      (a.kind === 'copi' && a.code && a.code === ss.code) ||
      (a.kind === 'hod' && ss.role === 'hod'))) || null;
  }

  function clarifyPendingWith(asked) {
    const open = (asked || []).filter((a) => !a.answer);
    if (open.some((a) => a.kind === 'pi')) return 'pi';
    if (open.some((a) => a.kind === 'copi')) return 'copi';
    if (open.some((a) => a.kind === 'hod')) return 'hod';
    return null;
  }

  function requestClarification(projectId, asked, question) {
    const project = findById('projects', projectId);
    const q = String(question || '').trim();
    const session = getSession() || {};
    // Nobody ticked = an open question (2026-11-24, user): everyone who could be asked sees it, and the first
    // answer sends it back.
    const open = !Array.isArray(asked) || !asked.length;
    if (open && project) asked = clarifyCandidates(project, session.role === 'dean' ? 'dean' : 'hod');
    if (!project || !q || !asked || !asked.length) return null;
    const from = session.role === 'dean' ? 'dean' : 'hod';
    const map = (getState().statuses && getState().statuses.projects) || {};
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const list = asked.map((a) => ({ kind: a.kind, code: a.code || '', name: a.name || '' }));
    // fromWord: "Dean" or "Associate Dean"; returnTo: an accepted project waiting for its MOU goes back to that wait.
    const clarify = { from, fromWord: from === 'dean' ? deanWord(session) : 'Head', fromName: session.name || session.label || from,
      question: q, askedAt: today, asked: list, open, returnTo: project.status === 'dean-accepted' ? 'dean-accepted' : null };
    updateStatus('projects', projectId, 'clarification', {
      clarify,
      pendingWith: clarifyPendingWith(list),
      statusNote: map.clarification || 'Clarification requested',
      decidedBy: session.label || session.role,
      decidedAt: today,
      decisionRemarks: q,
      commentLog: appendComment(project, (open ? 'Asked for clarification: ' : 'Asked ' + list.map((a) => a.name).join(', ') + ' for clarification: ') + q, session, 'clarify')
    });
    const who = from === 'dean' ? deanWord(session) + ' R&D' : 'Head';
    const names = list.map((a) => a.name).join(', ');
    // The PI always hears about it: a To Do when asked (Today skips this update then), else an update.
    addReminder({
      forRole: 'pi',
      forPiCode: project.piCode || '',
      projectId: project.id || project.code,
      title: 'Clarification requested',
      desc: (project.title || 'Project') + ' — ' + who + ' asked ' + names + ': “' + q + '”'
    });
    return findById('projects', projectId);
  }

  function answerClarification(projectId, answer) {
    const project = findById('projects', projectId);
    const a = String(answer || '').trim();
    const session = getSession() || {};
    const entry = clarifyEntryFor(project, session);
    if (!project || !a || !entry) return null;
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const c = project.clarify;
    const asked = c.asked.map((x) => (x === entry ? Object.assign({}, x, { answer: a, answeredAt: today, answeredByName: session.label || x.name }) : x));
    const done = !!c.open || asked.every((x) => x.answer);
    const map = (getState().statuses && getState().statuses.projects) || {};
    const back = c.returnTo || (c.from === 'dean' ? 'awaiting-dean' : 'pending');
    const nextStatus = done ? back : 'clarification';
    updateStatus('projects', projectId, nextStatus, {
      clarify: Object.assign({}, c, { asked }),
      pendingWith: done ? (back === 'dean-accepted' ? null : c.from === 'dean' ? 'dean' : 'hod') : clarifyPendingWith(asked),
      statusNote: map[nextStatus] || nextStatus,
      commentLog: appendComment(project, 'Replied: ' + a, session, 'reply')
    });
    if (done) {
      addReminder({
        forRole: c.from === 'dean' ? 'dean' : 'hod',
        projectId: project.id || project.code,
        title: 'Clarification answered',
        desc: (project.title || 'Project') + ' — every answer is in.',
        action: 'review'
      });
      // The MOU may have been signed while the question was open.
      if (back === 'dean-accepted') autoApproveOnMou(projectId);
    }
    return findById('projects', projectId);
  }

  const DECISION_WORD = { approve: 'Approved', reject: 'Rejected', clarify: 'Asked for clarification',
    sendBackToPi: 'Asked the PI', forwardToDean: 'Replied and sent it to the Dean R&D', forwardToHead: 'Replied' };
  function decisionWord(decision, nextStatus, noMou) {
    if (noMou) return 'Approved without waiting for the MOU';
    if (decision === 'approve' && nextStatus === 'dean-accepted') return 'Approved in principle';
    return DECISION_WORD[decision] || '';
  }
  function decideProject(projectId, decision, remarks) {
    const project = findById('projects', projectId);
    if (!project) return null;
    // B9 (AJ review, 2026-11-24, user): "Approve without waiting for the MOU" (tick + Approve). Since 10 Dec (user) the
    // tick is only recorded (`deanAccepted.noMouWait`): both buttons lead to dean-accepted ("Waiting for MOU") and the
    // project moves on only when the MOU is Active (`autoApproveOnMou`).
    const noMou = decision === 'approveNoMou';
    if (noMou) decision = 'approve';
    const session = getSession() || {};
    const map = (getState().statuses && getState().statuses.projects) || {};
    const note = String(remarks || '').trim();
    let nextStatus = project.status;
    let reminderTitle = '';
    let reminderDesc = '';
    let reminderForRole = 'pi';
    let pendingWith = null;

    if (decision === 'approve') {
      if (session.role === 'hod' || project.status === 'pending') {
        // Co-PIs first, then the Heads, then the Dean (PRJ-3, 10 Dec, user): the Heads see it only once every co-PI
        // accepted, so a Head approval always goes to the Dean. One Head login's approval stands for both Heads.
        nextStatus = 'awaiting-dean';
        pendingWith = 'dean';
        reminderTitle = 'HoD approved';
        reminderDesc = (project.title || 'Project') + ' — now waiting for Dean.';
      } else if ((session.role === 'dean' || project.status === 'awaiting-dean') && projectWaitsOnMou(project)) {
        // Accept before the MOU is signed (Drona 5.2, 2026-11-22, user): approved now, active once the signed MOU is in.
        ensureProjectStatusLabel('dean-accepted', 'Accepted — waiting for MOU');
        nextStatus = 'dean-accepted';
        pendingWith = null;
        reminderTitle = deanWord(session) + ' R&D accepted — waiting for MOU';
        reminderDesc = (project.title || 'Project') + (noMou ? ' — approved without waiting for the MOU' : '') + ' — it will be approved and active when the signed MOU is uploaded.';
      } else if (session.role === 'dean' || project.status === 'awaiting-dean') {
        nextStatus = 'claim-funds';
        pendingWith = 'pi';
        reminderTitle = deanWord(session) + ' R&D approved — claim funds';
        reminderDesc = (project.title || 'Project') + ' — use Claim funds to activate.';
      }
    } else if (decision === 'reject') {
      nextStatus = 'rejected';
      pendingWith = null;
      reminderTitle = session.role === 'dean' ? deanWord(session) + ' R&D rejected' : 'HoD rejected';
      reminderDesc = (project.title || 'Project') + ' was rejected.';
    } else if (decision === 'clarify') {
      if (session.role === 'dean') {
        // Ladder: Dean sends back one rung at a time — to Head first, not straight to PI.
        nextStatus = 'returned-to-hod';
        pendingWith = 'hod';
        reminderTitle = 'Clarification requested';
        reminderDesc = (project.title || 'Project') + ' — Dean asked for clarification; Head is reviewing first.';
      } else {
        nextStatus = 'clarification';
        pendingWith = 'pi';
        reminderTitle = 'Clarification requested';
        reminderDesc = (project.title || 'Project') + ' — Head asked for clarification.';
      }
    } else if (decision === 'forwardToHead') {
      // PI resubmits after addressing Head's clarification — re-enters Head's normal queue.
      nextStatus = 'pending';
      pendingWith = 'hod';
      reminderTitle = 'Project resubmitted';
      reminderDesc = (project.title || 'Project') + ' — PI resubmitted after clarification.';
      reminderForRole = 'hod';
    } else if (decision === 'forwardToDean') {
      // Head forwards a Dean-bounced project back up, once resolved.
      nextStatus = 'awaiting-dean';
      pendingWith = 'dean';
      reminderTitle = 'Forwarded to Dean';
      reminderDesc = (project.title || 'Project') + ' — Head forwarded it back to Dean.';
    } else if (decision === 'sendBackToPi') {
      // Head sends a Dean-bounced project one more rung down, to PI.
      nextStatus = 'clarification';
      pendingWith = 'pi';
      reminderTitle = 'Clarification requested';
      reminderDesc = (project.title || 'Project') + ' — Head sent it back for your action.';
    } else {
      return null;
    }

    if (note) reminderDesc += ' Remarks: ' + note;

    // Drona 4.2 (2026-11-22, user — no discussion app): the open question and its answer live on the
    // project as `clarify` {from, fromName, question, askedAt, deanQuestion?, answer?, answeredBy?, answeredAt?};
    // chips, the Decision boxes and Today read it. A decision (approve / reject) clears it.
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const asker = session.label || session.name || session.role;
    const prevClar = project.clarify || null;
    let clarify = prevClar;
    if (decision === 'clarify') {
      clarify = { from: session.role === 'dean' ? 'dean' : 'hod', fromName: asker, question: note, askedAt: today };
    } else if (decision === 'sendBackToPi') {
      clarify = { from: 'hod', fromName: asker, question: note, askedAt: today,
        deanQuestion: prevClar && prevClar.from === 'dean' ? prevClar.question : null };
    } else if (decision === 'forwardToHead') {
      clarify = Object.assign({}, prevClar, { answer: note, answeredBy: 'pi', answeredAt: today });
    } else if (decision === 'forwardToDean') {
      clarify = Object.assign({}, prevClar, { answer: note, answeredBy: 'hod', answeredAt: today });
    } else if (decision === 'approve' || decision === 'reject') {
      clarify = null;
    }

    const extra = {
      clarify,
      pendingWith,
      statusNote: map[nextStatus] || nextStatus,
      ...(decision === 'reject' ? { statusLabel: 'Rejected by ' + (session.role === 'dean' ? deanWord(session) + ' R&D' : 'Head') } : {}),
      ...(nextStatus === 'dean-accepted' ? { deanAccepted: Object.assign({ by: deanWord(session) + ' R&D', name: session.name || '', at: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }, noMou ? { noMouWait: true } : {}) } : {}),
      // A Head reject while co-PIs haven't answered closes their invites (they got it at the same time, PRJ-3).
      ...(decision === 'reject' && (project.coPiInvites || []).some((i) => i.status === 'invited') ? { coPiInvites: project.coPiInvites.map((i) => (i.status === 'invited' ? Object.assign({}, i, { status: 'withdrawn' }) : i)) } : {}),
      decidedBy: session.label || session.role,
      decidedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      decisionRemarks: note || null,
      // The decision is a post in the discussion; the remark rides on it (2026-11-24, user).
      commentLog: appendComment(project, decisionWord(decision, nextStatus, noMou) + (note ? (decisionWord(decision, nextStatus, noMou) ? ': ' : '') + note : ''), session, decision)
    };

    // Dashboard Activity Log widget: only the two dead-end outcomes count as
    // "resolved" for it — Dean's sanction and a reject at either rung. Every
    // other decision just moves `pendingWith` and stays visible live (chain-
    // position based, no stored actor needed). `activitySeenBy` resets so
    // whoever's eligible sees the resolution once, fresh.
    if (decision === 'approve' && nextStatus === 'claim-funds') {
      extra.activityResolvedByRole = 'dean';
      extra.activitySeenBy = {};
    } else if (decision === 'reject') {
      extra.activityResolvedByRole = session.role;
      extra.activitySeenBy = {};
    }

    // On Dean sanction, assign dealing staff (name + email) for the PI directory.
    if (decision === 'approve' && nextStatus === 'claim-funds') {
      const assigned = pickDealingStaff(project);
      extra.dealingStaff = assigned.name;
      extra.dealingStaffEmail = assigned.email;
      extra.dealingStaffPhone = assigned.phone || ''; // people call first (Phase 2, 2026-11-11)
      reminderDesc += ' Dealing staff: ' + assigned.name +
        (assigned.email ? ' (' + assigned.email + ')' : '') + '.';
    }

    const updated = updateStatus('projects', projectId, nextStatus, extra);

    addReminder({
      forRole: reminderForRole,
      forPiCode: reminderForRole === 'pi'
        ? (project.piCode || (getState().cast && getState().cast.pi && getState().cast.pi.code) || '')
        : undefined,
      projectId: project.id || project.code,
      title: reminderTitle,
      desc: reminderDesc,
      action: reminderForRole !== 'pi' ? 'review' : undefined,
      kind: reminderForRole === 'hod' ? 'project-resubmitted' : 'project-decision'
    });

    return updated;
  }

  /** PI Claim funds → Active (placeholder until a dedicated claim page exists). */
  function claimFunds(projectId) {
    const project = findById('projects', projectId);
    if (!project || project.status !== 'claim-funds') return null;
    const map = (getState().statuses && getState().statuses.projects) || {};
    const updated = updateStatus('projects', projectId, 'active', {
      pendingWith: null,
      statusNote: map.active || 'Active',
      claimedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    });
    addReminder({
      forRole: 'pi',
      forPiCode: project.piCode || '',
      projectId: project.id || project.code,
      title: 'Funds claimed',
      desc: (project.title || 'Project') + ' is now Active.',
      kind: 'project-claim'
    });
    return updated;
  }

  /** Claim funds page (2026-11-19, user — spec md files/specs/claim-funds.md): the PI claims one credit from the list of
   *  unidentified amounts for one of their projects, with a supporting document (Drona asks for one, plus two
   *  optional) and a note. The credit leaves the list and goes to the project's dealing staff (claim.status 'sent'). */
  function claimCredit(creditId, projectId, docs, note) {
    const state = getState();
    if (!state) return null;
    const credit = (state.unidentifiedCredits || []).find((c) => c.id === creditId);
    const project = findById('projects', projectId);
    if (!credit || credit.claimedBy || !project) return null;
    const session = getSession() || {};
    credit.claimedBy = session.code || 'pi';
    credit.claimedByName = session.name || '';
    credit.claimedFor = project.id || project.code;
    credit.claimedAt = new Date().toISOString();
    credit.claim = { status: 'sent', docs: docs || [], note: note || '', dealingStaff: project.dealingStaff || '' };
    setState(state);
    // 2026-11-23, user: the project turns Active once the fund is claimed — no wait for the dealing staff for now.
    creditClaim(creditId);
    return credit;
  }

  /** The dealing staff credits a claimed amount to the project and quotes the SAP document number — what Drona's
   *  Accounts query shows ("The funds have been credited to project vide doc no. …"). The prototype runs it from a
   *  skip link. The project gets a receipt; a project still at Claim funds turns Active. */
  function creditClaim(creditId, docNo) {
    const state = getState();
    if (!state) return null;
    const credit = (state.unidentifiedCredits || []).find((c) => c.id === creditId);
    if (!credit || !credit.claim || credit.claim.status !== 'sent') return null;
    const pIdx = state.projects.findIndex((p) => (p.id || p.code) === credit.claimedFor);
    if (pIdx < 0) return null;
    const at = new Date().toISOString();
    credit.claim = { ...credit.claim, status: 'credited', docNo: docNo || String(2552000000 + Math.floor(Math.random() * 999999)), creditedAt: at };
    const receipts = (state.projects[pIdx].receipts || []).concat([{
      creditId: credit.id, refNo: credit.refNo, amount: credit.amount, currency: credit.currency || 'INR',
      dated: credit.dated, from: credit.sender, docNo: credit.claim.docNo, at
    }]);
    const project = state.projects[pIdx];
    state.projects[pIdx] = { ...project, receipts };
    setState(state);
    if (project.status === 'claim-funds') claimFunds(project.id || project.code);
    return credit;
  }

  /** After PI creates a project, notify each selected Co-PI. */
  function notifyCoPiInvites(project) {
    if (!project) return;
    (project.coPiInvites || []).filter((i) => i.status === 'invited').forEach((inv) => {
      addReminder({
        forRole: 'copi',
        forCoPiCode: inv.code || '',
        projectId: project.id || project.code,
        title: 'Project invite — Co-PI',
        desc: (project.title || 'Untitled') + ' · invited by ' + (project.pi || 'PI'),
        kind: 'copi-invite',
        action: 'review'
      });
    });
  }

  /** Co-PI Accept / Reject invite after reviewing the project profile. */
  function decideCoPiInvite(projectId, decision, remarks) {
    const project = findById('projects', projectId);
    const session = getSession() || {};
    if (!project || (session.role !== 'copi' && session.role !== 'pi') || !session.code) return null;
    const invites = Array.isArray(project.coPiInvites) ? project.coPiInvites.slice() : [];
    const idx = invites.findIndex((i) => (i.code === session.code || loginCodeFor(i.code, i.name) === session.code) && i.status === 'invited');
    if (idx < 0) return null;

    const next = decision === 'approve' ? 'accepted' : decision === 'reject' ? 'rejected' : null;
    if (!next) return null;

    invites[idx] = Object.assign({}, invites[idx], { code: session.code, // older invites carried the directory code
      status: next,
      decidedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      decisionRemarks: String(remarks || '').trim() || null
    });

    let coPis = Array.isArray(project.coPis) ? project.coPis.slice() : [];
    const label = (invites[idx].name || session.name) +
      (invites[idx].dept ? ' — ' + invites[idx].dept : '');
    if (next === 'accepted') {
      if (!coPis.some((c) => String(c).indexOf(invites[idx].name || session.name) !== -1)) {
        coPis.push(label);
      }
    } else {
      coPis = coPis.filter((c) => String(c).indexOf(invites[idx].name || '') === -1);
    }

    const viewers = Array.isArray(project.viewers) ? project.viewers.slice() : [];
    if (next === 'accepted' && viewers.indexOf('Co-PI') === -1) viewers.push('Co-PI');

    const rk = String(remarks || '').trim();
    let updated = upsert('projects', Object.assign({}, project, {
      coPiInvites: invites,
      coPis,
      viewers,
      commentLog: appendComment(project, (next === 'accepted' ? 'Accepted the co-PI invite' : 'Declined the co-PI invite') + (rk ? ': ' + rk : ''), session, next === 'accepted' ? 'accept' : 'decline')
    }));
    const moved = advanceCoPiStage(findById('projects', project.id || project.code)); // upsert returns the store, not the row

    // Clear open invite reminders for this Co-PI + project
    const state = getState();
    if (state && Array.isArray(state.reminders)) {
      state.reminders = state.reminders.filter((r) => !(
        r.kind === 'copi-invite' &&
        r.forCoPiCode === session.code &&
        (r.projectId === project.id || r.projectId === project.code)
      ));
      setState(state);
    }

    addReminder({
      forRole: 'pi',
      forPiCode: project.piCode || '',
      projectId: project.id || project.code,
      title: next === 'accepted' ? 'Co-PI accepted' : 'Co-PI declined',
      desc: (session.name || 'Co-PI') + (next === 'accepted' ? ' joined ' : ' declined ') +
        (project.title || 'the project') +
        (remarks ? '. Remarks: ' + remarks : '') +
        (moved && moved.status === 'pending' ? '. Every co-PI has accepted, so it now goes to the Head.' : ''),
      kind: 'copi-invite-response'
    });

    return updated;
  }

  /* Co-PIs first, then the Heads, then the Dean (PRJ-3, PRJ-23, 10 Dec, user — reverses 7 Dec's "all together").
     Submit with co-PIs → 'awaiting-copi' (every invited co-PI at once); once every co-PI accepts → 'pending' (the Heads
     at once); a decline → 'copi-declined', back with the PI, whose Continue drops that co-PI (their RDF share goes back
     to the PI) and returns it to the co-PIs still to answer, or to the Heads. */
  const COPI_STAGES = ['pending', 'awaiting-copi', 'copi-declined'];
  function coPiStageFor(project) {
    const live = (project.coPiInvites || []).filter((i) => !i.dropped);
    if (live.some((i) => i.status === 'rejected')) return 'copi-declined';
    return live.some((i) => i.status === 'invited') ? 'awaiting-copi' : 'pending';
  }
  function setProjectStage(project, next) {
    const map = (getState().statuses && getState().statuses.projects) || {};
    const accepted = (project.coPiInvites || []).some((i) => !i.dropped && i.status === 'accepted');
    const extra = {
      pendingWith: next === 'pending' ? 'hod' : next === 'awaiting-dean' ? 'dean' : next === 'copi-declined' ? 'pi' : 'copi',
      statusLabel: map[next] || next,
      statusNote: next === 'pending' ? (accepted ? 'All co-PIs accepted · with the Heads' : 'With the Heads')
        : next === 'awaiting-dean' ? 'Head approved'
        : next === 'copi-declined' ? 'A co-PI declined'
        : 'With the co-PIs'
    };
    return updateStatus('projects', project.id || project.code, next, extra);
  }
  /** Moves a project on when the co-PI invites allow it. Returns the updated project, or null. */
  function advanceCoPiStage(project) {
    if (!project || COPI_STAGES.indexOf(project.status) === -1) return null;
    const next = coPiStageFor(project);
    if (next === project.status) {
      if (next === 'pending') return setProjectStage(project, next); // refresh the note as co-PIs answer
      return null;
    }
    const moved = setProjectStage(project, next); // the PI's reminder comes from decideCoPiInvite
    if (next === 'pending') {
      addReminder({ forRole: 'hod', projectId: project.id || project.code, title: 'Project ready for approval',
        desc: (project.title || 'Project') + ' — every co-PI accepted.', action: 'review' });
    }
    return moved;
  }
  /* Status groups for the projects list Filter (2026-11-22, user). Each Drona proposal status falls in one:
     Waiting  — WP, WCP, WPDH, WH, WD, WDACR, WHCSIF, WPMOU, FAD, forwarded to the Associate Dean, PDA
     Clarification — CC, PDHC, HC, DC, DCH, DCPDH, DACRC, HCSIFC
     Approved — DA, DACRA, HCSIFA (V3: Dean approved, funds not claimed yet)
     Rejected — RJ, RP, RD, RDACR, RHCSIF
     plus V3's own Active and Closed. A co-PI's decline counts as Clarification: it is back with the PI. */
  const PROJECT_STATUS_GROUPS = [
    { key: 'waiting', label: 'Waiting' },
    { key: 'clarification', label: 'Clarification' },
    { key: 'approved', label: 'Approved' },
    { key: 'active', label: 'Active' },
    { key: 'closed', label: 'Closed' },
    { key: 'rejected', label: 'Rejected' }
  ];
  function projectStatusGroup(p) {
    const s = String((p && p.status) || '').toLowerCase();
    if (/reject|withdrawn/.test(s)) return 'rejected';
    if (s === 'clarification' || s === 'returned-to-hod' || s === 'copi-declined') return 'clarification';
    if (s === 'claim-funds') return 'approved';
    if (s === 'active') return 'active';
    if (/closed|complete/.test(s)) return 'closed';
    if (s === 'draft') return 'draft';
    return 'waiting'; // awaiting-copi · pending · awaiting-dean
  }

  /* ---------- Withdraw (Drona 8.2, 2026-11-22, user) ----------
   * No revision in the prototype, and the PI doesn't "reject" their own proposal — they withdraw it, with a reason,
   * any time before the Dean accepts. Everyone who had accepted so far (co-PIs, the Head once past the Head) gets an
   * update with the reason, so they know why the opportunity is gone; so do whoever holds it now and anyone still
   * asked to clarify, whose To Do would otherwise just vanish. Invited co-PIs see the invite withdrawn. Final. */
  const WITHDRAWABLE = ['awaiting-copi', 'copi-declined', 'pending', 'clarification', 'returned-to-hod', 'awaiting-dean', 'dean-accepted'];
  function canWithdrawProject(project, session) {
    const p = project || {};
    const ss = session || getSession() || {};
    return ss.role === 'pi' && !!p.piCode && p.piCode === ss.code && WITHDRAWABLE.indexOf(p.status) !== -1;
  }

  function withdrawProject(projectId, reason) {
    const project = findById('projects', projectId);
    const why = String(reason || '').trim();
    const session = getSession() || {};
    if (!project || !why || !canWithdrawProject(project, session)) return null;
    const st = getState();
    if (st.statuses && st.statuses.projects && !st.statuses.projects.withdrawn) {
      st.statuses.projects.withdrawn = 'Withdrawn by PI';
      setState(st);
    }
    const c = project.clarify || null;
    const openAsked = c && Array.isArray(c.asked) ? c.asked.filter((a) => !a.answer) : [];
    // Who hears: accepted co-PIs + invited ones; the Head once it got past (or is with) the Head; the Dean when it
    // reached the Dean; people still asked to clarify.
    const headAccepted = project.status === 'awaiting-dean' || project.status === 'dean-accepted' || (c && c.from === 'dean') || project.status === 'returned-to-hod';
    const tellHead = headAccepted || project.status === 'pending' || (c && c.from === 'hod') || openAsked.some((a) => a.kind === 'hod');
    const tellDean = project.status === 'awaiting-dean' || project.status === 'dean-accepted' || (c && c.from === 'dean') || project.status === 'returned-to-hod';
    const coPis = (project.coPiInvites || []).filter((i) => !i.dropped && (i.status === 'accepted' || i.status === 'invited'));
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const coPiInvites = (project.coPiInvites || []).map((i) => (i.status === 'invited' && !i.dropped ? Object.assign({}, i, { status: 'withdrawn' }) : i));
    updateStatus('projects', projectId, 'withdrawn', {
      pendingWith: null,
      clarify: null,
      coPiInvites,
      withdrawReason: why,
      withdrawnAt: today,
      withdrawnBy: project.pi || session.label || 'PI',
      statusNote: 'Withdrawn by PI',
      activityResolvedByRole: 'pi',
      activitySeenBy: {},
      commentLog: appendComment(project, 'Withdrawn: ' + why, session, 'withdraw')
    });
    const title = (project.pi || 'The PI') + ' withdrew ' + (project.title || 'a project');
    const desc = '“' + why + '”';
    const pid = project.id || project.code;
    let n = 0;
    const send = (r) => addReminder(Object.assign({ id: 'rem-' + Date.now() + '-w' + (n++), projectId: pid, title, desc, kind: 'withdrawn' }, r));
    coPis.forEach((i) => send({ forRole: 'copi', forCoPiCode: loginCodeFor(i.code, i.name),
      title: i.status === 'invited' ? (project.pi || 'The PI') + ' withdrew ' + (project.title || 'a project') + ' — your invite is closed' : title }));
    if (tellHead) send({ forRole: 'hod' });
    if (tellDean) send({ forRole: 'dean' });
    return findById('projects', projectId);
  }

  /** PI goes on without the co-PIs who declined: they drop off and their RDF shares go back to the PI. */
  function continueWithoutDeclined(projectId) {
    const project = findById('projects', projectId);
    const session = getSession() || {};
    if (!project || project.status !== 'copi-declined') return null;
    if (session.code && project.piCode && session.code !== project.piCode) return null;
    const declined = (project.coPiInvites || []).filter((i) => i.status === 'rejected' && !i.dropped);
    if (!declined.length) return null;
    const freed = declined.reduce((s, i) => s + (Number(i.share) || 0), 0);
    const invites = (project.coPiInvites || []).map((i) => (i.status === 'rejected' && !i.dropped) ? Object.assign({}, i, { dropped: true }) : i);
    const names = declined.map((i) => i.name);
    let rdfShares = Array.isArray(project.rdfShares) ? project.rdfShares.filter((r) => names.indexOf(r.name) === -1) : project.rdfShares;
    if (Array.isArray(rdfShares)) {
      rdfShares = rdfShares.map((r) => r.role === 'PI' ? Object.assign({}, r, { share: (Number(r.share) || 0) + freed }) : r);
    }
    const note = 'Continuing without ' + names.join(', ') + '.';
    upsert('projects', Object.assign({}, project, {
      coPiInvites: invites,
      rdfShares,
      ohShares: null, // worked out again from rdfShares on View
      hasCoPi: invites.some((i) => !i.dropped) ? 'Yes' : 'No',
      commentLog: appendComment(project, note, session)
    }));
    const saved = findById('projects', project.id || project.code);
    return advanceCoPiStage(saved) || saved;
  }

  /** Invited co-PI asks the PI a question before deciding (2026-11-17). The invite stays open; the
   *  question goes into the project's discussion and the PI gets a Reply To Do (landing researchRows). */
  function askCoPiQuestion(projectId, text) {
    const project = findById('projects', projectId);
    const session = getSession() || {};
    const q = String(text || '').trim();
    if (!project || !q || !session.code) return null;
    const invites = (project.coPiInvites || []).slice();
    const idx = invites.findIndex((i) => (i.code === session.code || loginCodeFor(i.code, i.name) === session.code) && i.status === 'invited');
    if (idx < 0) return null;
    const at = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    invites[idx] = Object.assign({}, invites[idx], { code: session.code, question: { text: q, at, answer: null, answeredAt: null } });
    return upsert('projects', Object.assign({}, project, {
      coPiInvites: invites,
      commentLog: appendComment(project, 'Asked before accepting the co-PI invite: ' + q, session, 'clarify')
    }));
  }

  /** Open questions from invited co-PIs on a project (PI's Reply To Do). */
  function openCoPiQuestions(project) {
    return ((project && project.coPiInvites) || []).filter((i) => i.status === 'invited' && i.question && !i.question.answer);
  }

  /** PI answers an invited co-PI's question; the invitee then accepts or declines. */
  function answerCoPiQuestion(projectId, inviteCode, text) {
    const project = findById('projects', projectId);
    const session = getSession() || {};
    const a = String(text || '').trim();
    if (!project || !a || project.piCode !== session.code) return null;
    const invites = (project.coPiInvites || []).slice();
    const idx = invites.findIndex((i) => i.code === inviteCode && i.question && !i.question.answer);
    if (idx < 0) return null;
    const at = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    invites[idx] = Object.assign({}, invites[idx], { question: Object.assign({}, invites[idx].question, { answer: a, answeredAt: at }) });
    return upsert('projects', Object.assign({}, project, {
      coPiInvites: invites,
      commentLog: appendComment(project, 'Replied to ' + (invites[idx].name || 'the invited co-PI') + ': ' + a, session, 'reply')
    }));
  }

  /* ---- Per-tab session (role / home). Data stays in localStorage. ---- */
  const SESSION_KEY = 'myiitb_v3_session';

  // Stored home is root-relative ('home/pi/'); getSession() hands it back as a URL that works from this page.
  function rawSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function getSession() {
    const s = rawSession();
    return s && s.home !== undefined ? Object.assign({}, s, { home: toPagePath(s.home) }) : s;
  }

  function setSession(partial) {
    const next = Object.assign({}, rawSession() || {}, partial || {});
    if (next.home !== undefined) next.home = homePath(next.home);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    return getSession();
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function roleDefs(state) {
    const s = state || getState() || {};
    return (s.cast && Array.isArray(s.cast.roles)) ? s.cast.roles : [];
  }

  function findRole(roleId, state) {
    return roleDefs(state).find((r) => r.id === roleId) || null;
  }

  function enterRole(roleId, state) {
    const role = findRole(roleId, state) || {
      id: roleId,
      label: roleId,
      name: '',
      home: './'
    };
    return setSession({
      role: role.actsAs || role.id, // Associate Dean R&D acts as 'dean' (2026-11-22, user)
      castId: role.id,
      label: role.label,
      name: role.name || '',
      code: role.code || '',
      dept: role.dept || '',
      home: role.home || './',
      enteredAt: Date.now()
    });
  }

  /* ---- Attendance & Leave (Cluster A) — staff self-service. State-driven "today", not
   * wall-clock derived, so the demo behaves the same regardless of when it's opened. ---- */
  const ATTENDANCE_TODAY = '2026-11-10'; // real date (2026-11-10, user); seed shifted +70 days to match

  function attendanceTodayKey() {
    return ATTENDANCE_TODAY;
  }

  function fmtTime(d) {
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return h + ':' + m + ' ' + ap;
  }

  function punchIn(staffId, location) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.attendance || []).slice();
    const dateKey = ATTENDANCE_TODAY;
    let row = list.find((a) => a.date === dateKey);
    if (row && row.punchIn) return staff;
    const time = fmtTime(new Date());
    if (row) {
      row.punchIn = time;
      row.locationIn = location || row.locationIn || 'IDC Building';
    } else {
      list.push({
        date: dateKey,
        punchIn: time,
        punchOut: null,
        locationIn: location || 'IDC Building',
        locationOut: null,
        hours: null,
        absentReason: null,
        remarks: ''
      });
    }
    return upsert('staff', Object.assign({}, staff, { attendance: list }));
  }

  function punchOut(staffId, location) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.attendance || []).slice();
    const dateKey = ATTENDANCE_TODAY;
    const row = list.find((a) => a.date === dateKey);
    if (!row || !row.punchIn || row.punchOut) return staff;
    row.punchOut = fmtTime(new Date());
    row.locationOut = location || row.locationOut || 'IDC Building';
    return upsert('staff', Object.assign({}, staff, { attendance: list }));
  }

  /** Staff explains a working day with no punch — sets/creates that day's absence reason
   * (+ an optional free-text remark alongside it). Submitting here always lands as 'pending' —
   * applied, not approved; it's on record but not yet decided. */
  function setAbsentReason(staffId, dateKey, reason, remarks) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.attendance || []).slice();
    let row = list.find((a) => a.date === dateKey);
    if (row) {
      row.absentReason = reason;
      row.remarks = remarks || '';
      row.absentReasonStatus = 'pending';
    } else {
      list.push({ date: dateKey, punchIn: null, punchOut: null, locationIn: null, locationOut: null, hours: null, absentReason: reason, remarks: remarks || '', absentReasonStatus: 'pending' });
    }
    return upsert('staff', Object.assign({}, staff, { attendance: list }));
  }

  /* IITB calendar (closed) holidays — https://www.iitb.ac.in/holidayslist. Only the demo span
   * (Aug–Nov 2026). Moon-dependent dates (Id) may shift; fine for the prototype. Restricted
   * Holidays are deliberately not here — they're optional leave, not holidays. */
  const HOLIDAYS = {
    '2026-08-15': 'Independence Day',
    '2026-08-26': 'Id-E-Milad',
    '2026-09-14': 'Ganesh Chaturthi',
    '2026-10-02': 'Gandhi Jayanti',
    '2026-10-20': 'Dussehra',
    '2026-11-08': 'Diwali',
    '2026-11-24': "Guru Nanak's Birthday"
  };

  function holidayName(key) {
    return HOLIDAYS[key] || null;
  }

  function dayKeysBetween(fromKey, toKey) {
    const out = [];
    const a = String(fromKey).split('-').map(Number);
    const d = new Date(a[0], a[1] - 1, a[2]);
    let guard = 0;
    while (guard++ < 400) {
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (key > toKey) break;
      out.push(key);
      d.setDate(d.getDate() + 1);
    }
    return out;
  }

  function isWorkingDay(key) {
    const a = String(key).split('-').map(Number);
    const dow = new Date(a[0], a[1] - 1, a[2]).getDay();
    return dow !== 0 && dow !== 6 && !HOLIDAYS[key];
  }

  /** Days a request actually counts for. Working days only, except Earned Leave, which follows
   * the sandwich rule: weekends/holidays between its first and last working day count too
   * (Fri alone = 1 day; Fri + following Mon = 4 days). */
  function requestDayKeys(req) {
    if (!req || !req.from) return [];
    const all = dayKeysBetween(req.from, req.to || req.from);
    const working = all.filter(isWorkingDay);
    if (req.type === 'Earned Leave' && working.length) {
      return all.filter((k) => k >= working[0] && k <= working[working.length - 1]);
    }
    return working;
  }

  /** Days a request costs — a half-day single-day request counts 0.5. */
  function requestDayCount(req) {
    const n = requestDayKeys(req).length;
    return req && req.halfDay && n === 1 ? 0.5 : n;
  }

  /** A month the staff member has already submitted to the PI is read-only for them. */
  function isAttendanceLocked(staff, dateKey) {
    const month = String(dateKey).slice(0, 7);
    return ((staff && staff.monthlyAttendance) || []).some((m) => m.month === month);
  }

  /** Balance is computed from applications: deducted on application (pending or approved),
   * given back on rejection/withdrawal. Only the yearly totals come from the seed. */
  function leaveBalance(staff) {
    const b = (staff && staff.leaveBalance) || {};
    const casualTotal = b.casualTotal != null ? b.casualTotal : 8;
    const earnedTotal = b.earnedTotal != null ? b.earnedTotal : 30;
    const used = { 'Casual Leave': 0, 'Earned Leave': 0 };
    const pending = { 'Casual Leave': 0, 'Earned Leave': 0 };
    ((staff && staff.leaveRequests) || []).forEach((r) => {
      if (!(r.type in used)) return;
      if (r.status !== 'pending' && r.status !== 'approved') return;
      const n = requestDayCount(r);
      used[r.type] += n;
      if (r.status === 'pending') pending[r.type] += n;
    });
    return {
      casualTotal,
      casualUsed: used['Casual Leave'],
      casualRemaining: casualTotal - used['Casual Leave'],
      casualPending: pending['Casual Leave'],
      earnedTotal,
      earnedUsed: used['Earned Leave'],
      earnedRemaining: earnedTotal - used['Earned Leave'],
      earnedPending: pending['Earned Leave']
    };
  }

  function submitLeaveRequest(staffId, req) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.leaveRequests || []).slice();
    // Casual Leave needs no approval — approved the moment it's applied. Everything else
    // (Earned Leave, WFH, Workshop, Other) waits for the PI.
    const auto = req.type === 'Casual Leave';
    const row = {
      id: 'lr-' + staffId + '-' + Date.now(),
      from: req.from,
      to: req.to,
      type: req.type,
      reason: req.reason || '',
      halfDay: !!req.halfDay,
      attachmentName: req.attachmentName || null,
      status: auto ? 'approved' : 'pending',
      requestedAt: ATTENDANCE_TODAY,
      decidedAt: auto ? ATTENDANCE_TODAY : null,
      decidedBy: auto ? 'Auto-approved (Casual Leave)' : null
    };
    list.push(row);
    return upsert('staff', Object.assign({}, staff, { leaveRequests: list }));
  }

  /** Staff withdraws (deletes) their own pending request, with a reason. Kept on file as
   * 'withdrawn' so the request history still shows it; the balance gets the days back. */
  function withdrawLeaveRequest(staffId, requestId, reason) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.leaveRequests || []).slice();
    const idx = list.findIndex((r) => r.id === requestId);
    if (idx === -1 || list[idx].status !== 'pending') return null;
    list[idx] = Object.assign({}, list[idx], {
      status: 'withdrawn',
      withdrawnAt: ATTENDANCE_TODAY,
      withdrawReason: String(reason || '').trim()
    });
    return upsert('staff', Object.assign({}, staff, { leaveRequests: list }));
  }

  /** PI decision on a staff member's leave request — 'approved' or 'rejected'. */
  function decideLeaveRequest(staffId, requestId, decision, remarks) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.leaveRequests || []).slice();
    const row = list.find((r) => r.id === requestId);
    if (!row || row.status !== 'pending') return null;
    row.status = decision;
    row.decidedAt = ATTENDANCE_TODAY;
    row.decidedBy = (getSession() || {}).name || (getSession() || {}).label || 'PI';
    if (remarks) row.remarks = String(remarks).trim();
    return upsert('staff', Object.assign({}, staff, { leaveRequests: list }));
  }

  /* ---- Shared day status (staff page + PI page read the same rules) ---- */
  const LEAVE_TYPES_PAID = ['Casual Leave', 'Earned Leave'];
  const AUTO_APPROVE_DAYS = 3;

  function addDaysKey(key, n) {
    const a = String(key).split('-').map(Number);
    const d = new Date(a[0], a[1] - 1, a[2] + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** The live (pending/approved) request that counts this day, or null. */
  function leaveRequestFor(staff, key) {
    return ((staff && staff.leaveRequests) || []).find((r) =>
      (r.status === 'pending' || r.status === 'approved') &&
      key >= r.from && key <= (r.to || r.from) &&
      requestDayKeys(r).indexOf(key) !== -1) || null;
  }

  function dayDecisionFor(staff, key) {
    return ((staff && staff.dayDecisions) || []).find((d) => d.date === key) || null;
  }

  /** Same statuses the staff calendar uses, plus 'lop' (PI marked loss of pay — shown blue). */
  function attendanceDayStatus(staff, key, todayKey) {
    const today = todayKey || ATTENDANCE_TODAY;
    const dec = dayDecisionFor(staff, key);
    if (dec && dec.as === 'lop') return 'lop';
    const r = leaveRequestFor(staff, key);
    if (r) return r.status === 'pending' ? 'leave-pending' : (LEAVE_TYPES_PAID.indexOf(r.type) !== -1 ? 'leave' : 'request-ok');
    if (holidayName(key)) return 'holiday';
    if (!isWorkingDay(key)) return 'weekend';
    if (key > today) return 'upcoming';
    const row = ((staff && staff.attendance) || []).find((a) => a.date === key);
    const isToday = key === today;
    if (!row) return isToday ? 'no-record' : 'missing';
    if (row.punchIn && !row.punchOut && isToday) return 'no-record';
    if (row.punchIn && row.punchOut) {
      const m = /(\d+)h\s*(\d+)?/.exec(row.hours || '');
      const mins = m ? parseInt(m[1], 10) * 60 + parseInt(m[2] || '0', 10) : 0;
      return mins && mins < 8 * 60 ? 'short' : 'complete';
    }
    if (row.punchIn || row.punchOut) return 'short';
    if (row.absentReason) return row.absentReasonStatus === 'accepted' ? 'explained' : 'explained-pending';
    return 'missing';
  }

  /** Date the 3-day auto-approval lands on for a pending request. */
  function autoApproveDate(req) {
    return addDaysKey(req.requestedAt || ATTENDANCE_TODAY, AUTO_APPROVE_DAYS);
  }

  /** No PI action within 3 days → approved. Runs when either side opens its page. */
  function autoApproveDueLeave() {
    let changed = 0;
    list('staff').forEach((staff) => {
      if (staff.kind !== 'member') return;
      let touched = false;
      const reqs = (staff.leaveRequests || []).map((r) => {
        if (r.status !== 'pending' || autoApproveDate(r) > ATTENDANCE_TODAY) return r;
        touched = true; changed++;
        return Object.assign({}, r, { status: 'approved', decidedAt: autoApproveDate(r), decidedBy: 'Auto-approved (no PI action in 3 days)', autoApproved: true });
      });
      if (touched) upsert('staff', Object.assign({}, staff, { leaveRequests: reqs }));
    });
    return changed;
  }

  /** PI takes back an Approve / Reject made this session — the request is pending again. */
  function undoLeaveDecision(staffId, requestId) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const reqs = (staff.leaveRequests || []).map((r) => (r.id !== requestId ? r : Object.assign({}, r, {
      status: 'pending', decidedAt: null, decidedBy: null, remarks: undefined
    })));
    return upsert('staff', Object.assign({}, staff, { leaveRequests: reqs }));
  }

  /**
   * PI classifies a past day during the monthly review: 'working' | 'leave' | 'lop' | null (clear).
   * - working → the day's attendance row is accepted (green); the previous row is kept so a
   *   later change can restore it.
   * - leave   → an approved one-day leave request is created (blue, balance deducted).
   *   `leaveType` is chosen by the caller (CL first, then EL).
   * - lop     → PLACEHOLDER POLICY (awaiting real rule): record-only loss of pay. Stored and
   *   shown (blue, "LOP"); no salary is calculated here — admin calculates.
   * Every call is appended to `dayDecisionLog[]` (who / when / what / remark) for research
   * on how PIs handle unexplained days; `dayDecisions[]` holds the current answer per date.
   */
  function classifyAttendanceDay(staffId, dateKey, as, opts) {
    const o = opts || {};
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const who = o.auto ? 'Auto (end of PI window)' : ((getSession() || {}).name || 'PI');
    let attendance = (staff.attendance || []).slice();
    let reqs = (staff.leaveRequests || []).slice();
    let decisions = (staff.dayDecisions || []).slice();
    const prev = decisions.find((d) => d.date === dateKey);

    // Undo the previous classification first.
    if (prev) {
      if (prev.as === 'leave') reqs = reqs.filter((r) => r.id !== prev.leaveRequestId);
      if (prev.as === 'working') {
        attendance = attendance.filter((a) => a.date !== dateKey);
        if (prev.prevRow) attendance.push(prev.prevRow);
      }
      decisions = decisions.filter((d) => d.date !== dateKey);
    }

    const entry = { date: dateKey, as: as, decidedBy: who, decidedAt: ATTENDANCE_TODAY, remark: o.remark || '', auto: !!o.auto };
    if (as === 'working') {
      const row = attendance.find((a) => a.date === dateKey);
      entry.prevRow = row ? JSON.parse(JSON.stringify(row)) : null;
      attendance = attendance.filter((a) => a.date !== dateKey);
      attendance.push(Object.assign({ date: dateKey, punchIn: null, punchOut: null, locationIn: null, locationOut: null, hours: null, remarks: '' },
        row || {}, { absentReason: (row && row.absentReason) || 'Counted as working by PI', absentReasonStatus: 'accepted' }));
    } else if (as === 'leave') {
      const id = 'lr-cls-' + staffId + '-' + dateKey;
      entry.leaveType = o.leaveType || 'Casual Leave';
      entry.leaveRequestId = id;
      reqs.push({ id, from: dateKey, to: dateKey, type: entry.leaveType, reason: 'Counted as leave in monthly review',
        status: 'approved', requestedAt: ATTENDANCE_TODAY, decidedAt: ATTENDANCE_TODAY, decidedBy: who,
        remarks: o.remark || '', source: 'pi-classification' });
    }
    if (as) decisions.push(entry);
    const log = (staff.dayDecisionLog || []).concat([{ date: dateKey, as: as || 'cleared', leaveType: entry.leaveType || null,
      decidedBy: who, decidedAt: ATTENDANCE_TODAY, remark: o.remark || '', auto: !!o.auto }]);
    return upsert('staff', Object.assign({}, staff, { attendance, leaveRequests: reqs, dayDecisions: decisions, dayDecisionLog: log }));
  }

  /** Monthly submission state per staff for a month:
   * 'not-yet' | 'staff' (submitted by staff) | 'staff-auto' | 'admin' (PI submitted) | 'admin-auto'. */
  function monthSubmissionState(staff, monthKey) {
    const m = ((staff && staff.monthlyAttendance) || []).find((x) => x.month === monthKey);
    if (!m) return 'not-yet';
    if (m.adminStatus) return m.adminStatus;
    return m.autoSubmitted ? 'staff-auto' : 'staff';
  }

  /** PI (or the end-of-Thursday auto step) sends a staff member's month to admin. */
  function submitMonthToAdmin(staffId, monthKey, opts) {
    const o = opts || {};
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const listM = (staff.monthlyAttendance || []).slice();
    let idx = listM.findIndex((m) => m.month === monthKey);
    if (idx === -1) {
      listM.push({ month: monthKey, submittedOn: ATTENDANCE_TODAY, status: 'pending', autoSubmitted: true, remarksByDate: {} });
      idx = listM.length - 1;
    }
    listM[idx] = Object.assign({}, listM[idx], {
      adminStatus: o.auto ? 'admin-auto' : 'admin',
      submittedToAdminAt: ATTENDANCE_TODAY,
      submittedToAdminBy: o.auto ? 'Auto-submitted (end of Thursday)' : ((getSession() || {}).name || 'PI'),
      adminFlags: o.flags || []
    });
    return upsert('staff', Object.assign({}, staff, { monthlyAttendance: listM }));
  }

  /** Staff reviews & submits a prior month's attendance for PI approval (monthly cycle). */
  function submitMonthlyAttendance(staffId, monthKey, summary, remarksByDate) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.monthlyAttendance || []).slice();
    if (list.some((m) => m.month === monthKey)) return staff;
    list.push(Object.assign({
      month: monthKey,
      submittedOn: ATTENDANCE_TODAY,
      status: 'pending',
      decidedAt: null,
      decidedBy: null,
      remarksByDate: remarksByDate || {}
    }, summary));
    return upsert('staff', Object.assign({}, staff, { monthlyAttendance: list }));
  }

  /** PI decision on a staff member's submitted monthly attendance. */
  function decideMonthlyAttendance(staffId, monthKey, decision, remarks) {
    const staff = findById('staff', staffId);
    if (!staff || staff.kind !== 'member') return null;
    const list = (staff.monthlyAttendance || []).slice();
    const row = list.find((m) => m.month === monthKey);
    if (!row || row.status !== 'pending') return null;
    row.status = decision;
    row.decidedAt = ATTENDANCE_TODAY;
    row.decidedBy = (getSession() || {}).name || (getSession() || {}).label || 'PI';
    if (remarks) row.piRemarks = String(remarks).trim();
    return upsert('staff', Object.assign({}, staff, { monthlyAttendance: list }));
  }

  function homeUrl() {
    const s = getSession();
    return (s && s.home) || toRootPath('./');
  }

  /* ---- Hiring requests (2026-11-10 — "MyIITB Hiring – Updated PI Pages Spec", phase 1) ----
   * hiringRequests[] holds the PI's request (Regular or Adhoc). Costs, MOU limits and the
   * actions live in js/hiringEngine.js (loaded only by the hire pages). Kept here: the queue
   * (landings need it without the engine) and the deadline sweep (candidate pages need it).
   * Hiring uses the wall-clock date — unlike attendance's fixed ATTENDANCE_TODAY — so
   * deadlines behave like real ones; the advertisement window has a prototype tool to close one. */
  function hiringTodayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* Phase 2 stages (2026-11-10). Regular: … Advertised → Closed (no applicants) | Scrutiny (PI
   * shortlists) → Shortlist with Admin (evidence check) → Selection → Awaiting sign-off →
   * Report with Admin. Adhoc: Draft → Selection → Awaiting sign-off → Report with Admin. */
  const HIRING_PI_STAGES = ['Scrutiny', 'Selection', 'Awaiting sign-off'];
  const HIRING_ADMIN_STAGES = ['Shortlist with Admin', 'Report with Admin'];

  /** Hiring requests a role must act on (To Do on Today). */
  function hiringQueue(roleId, personCode) {
    const rows = list('hiringRequests');
    if (roleId === 'pi' || roleId === 'copi') {
      const mine = (r) => !personCode || r.piCode === personCode ||
        (r.coPiCodes || []).indexOf(personCode) !== -1;
      return rows.filter((r) => mine(r) && (r.status === 'Awaiting PI approval' ||
        HIRING_PI_STAGES.indexOf(r.status) !== -1 || (r.scrutiny && r.scrutiny.sentToPi && r.status === 'Scrutiny')));
    }
    if (roleId === 'admin') {
      return rows.filter((r) =>
        r.status === 'Submitted' || r.status === 'With Admin' || HIRING_ADMIN_STAGES.indexOf(r.status) !== -1 ||
        ((r.ad && r.ad.changeRequests) || []).some((c) => c.status === 'open'));
    }
    // Delegated staff: scrutiny they can run for their PI.
    const role = findRole(roleId) || {};
    if (role.delegateOf) {
      return rows.filter((r) => r.piCode === role.delegateOf.code && r.status === 'Scrutiny' && !(r.scrutiny && r.scrutiny.sentToPi));
    }
    return [];
  }

  /** The one place that decides which hiring window a row / reminder / To Do opens. */
  function hiringWindowHref(r, roleId) {
    if (!r) return MyIITB.ROOT + 'drona/hiring/request/';
    const id = encodeURIComponent(r.id);
    const role = roleId || (getSession() || {}).role || '';
    if (r.status === 'Scrutiny' || r.status === 'Shortlist with Admin') return MyIITB.ROOT + 'drona/hiring/scrutiny/?id=' + id;
    if (r.status === 'Selection') return MyIITB.ROOT + 'drona/hiring/selection/?id=' + id;
    if (r.status === 'Awaiting sign-off' || r.status === 'Report with Admin') return MyIITB.ROOT + 'drona/hiring/report/?id=' + id;
    if (r.type !== 'adhoc' && ['Submitted', 'With Admin', 'Advertised', 'Closed', 'Withdrawn'].indexOf(r.status) !== -1 &&
      (role === 'admin' || ['Advertised', 'Closed', 'Withdrawn'].indexOf(r.status) !== -1)) {
      return MyIITB.ROOT + 'drona/hiring/advertisement/?id=' + id;
    }
    return MyIITB.ROOT + 'drona/hiring/request/?id=' + id;
  }

  /** Advertised requests whose deadline has passed → Scrutiny when anyone applied, else Closed. */
  function sweepHiringDeadlines() {
    const state = getState();
    if (!state || !Array.isArray(state.hiringRequests)) return 0;
    const today = hiringTodayKey();
    let closed = 0;
    state.hiringRequests.forEach((r) => {
      if (r.status !== 'Advertised' || !r.settings || !r.settings.deadline) return;
      if (r.settings.deadline >= today) return;
      const ids = (r.ad && r.ad.postingIds) || [];
      const applied = (state.applications || []).filter((a) => ids.indexOf(a.postingId) !== -1).length;
      r.status = applied ? 'Scrutiny' : 'Closed';
      r.statusLabel = r.status;
      r.statusTrail = (r.statusTrail || []).concat([{ status: r.status, at: today }]);
      r.pendingWith = applied ? 'pi' : null;
      if (applied) r.scrutiny = Object.assign({ decisions: {} }, r.scrutiny, { openedAt: today });
      r.history = (r.history || []).concat(['Applications closed — deadline ' + r.settings.deadline + ' passed' +
        (applied ? '; scrutiny opened with ' + applied + ' application' + (applied === 1 ? '' : 's') : '; no applications')]);
      ids.forEach((pid) => {
        const p = (state.staff || []).find((s) => s.id === pid);
        if (p && /advertised/i.test(p.status || '')) { p.status = 'Closed'; p.statusLabel = 'Closed'; }
      });
      if (applied) {
        (state.reminders = state.reminders || []).unshift({
          id: 'rem-' + Date.now() + '-' + r.id, forRole: 'pi', forPiCode: r.piCode, hiringId: r.id,
          title: 'Scrutiny open — shortlist applicants', desc: applied + ' application' + (applied === 1 ? '' : 's') + ' · ' + (r.projectCode || ''),
          kind: 'hiring-scrutiny', action: 'review', read: false, createdAt: new Date().toISOString()
        });
      }
      closed++;
    });
    if (closed) setState(state);
    return closed;
  }

  /* ---------- Phase 3 (2026-11-11): waiting time, service standards, contacts, MOU versions ----------
   * UI rules 10–11. Days are counted from first submission (firstSubmittedAt, else submittedAt) up to the
   * prototype's today. Standards are the Dean's, kept in the shared store (placeholders until set). */
  // mouDays 90: about 80% of MOUs are signed within 3 months (user, 2026-11-19; was a 20-day placeholder).
  // mouAbandonMonths: an open MOU with no activity this long is marked Abandoned (2026-11-23, user — the rule is known,
  // the number isn't; 6 is a PLACEHOLDER until IRCC says).
  const DEFAULT_STANDARDS = { mouDays: 90, invoiceDays: 21, otherDays: 7, mouAbandonMonths: 6 };

  /** Last thing that happened on an MOU: newest version, else first submission. Version stamps read "10 Nov 2026, 5:15 pm". */
  function mouLastActivity(m) {
    const dates = (m.versions || []).map((v) => parseLooseDate(String(v.at || '').split(',')[0]))
      .concat([parseLooseDate(m.lastActivityAt), parseLooseDate(m.submittedAt), parseLooseDate(m.firstSubmittedAt)])
      .filter(Boolean);
    return dates.length ? new Date(Math.max.apply(null, dates)) : null;
  }
  /** When an open MOU will be marked Abandoned, and how many days are left (null for signed / ended / draft MOUs). */
  function mouAbandonInfo(m) {
    if (!m || /^(active|initiated)|reject|abandon|withdrawn|dormant|closed/i.test(m.status || '')) return null;
    const last = mouLastActivity(m);
    if (!last) return null;
    const at = new Date(last);
    at.setMonth(at.getMonth() + serviceStandards().mouAbandonMonths);
    const today = new Date(attendanceTodayKey() + 'T00:00:00');
    return { last, at, daysLeft: Math.round((at - today) / 864e5) };
  }
  /** Inactivity rule (2026-11-23, user): PI + MOU team are warned a month and a week before; then the MOU is Abandoned.
      Runs on every boot, like the hiring deadline sweep. Any new version resets the clock (it is new activity). */
  function sweepMouInactivity() {
    const state = getState();
    if (!state || !Array.isArray(state.mous)) return 0;
    const ended = [];
    let changed = 0;
    const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const remind = (m, title, desc, kind) => {
      (state.reminders = state.reminders || []).unshift(
        { id: 'rem-' + Date.now() + '-pi-' + kind + '-' + (m.id || m.code), forRole: 'pi', forPiCode: m.piCode || '', mouId: m.id || m.code, title, desc, kind: 'mou-' + kind, read: false, createdAt: new Date().toISOString() },
        { id: 'rem-' + Date.now() + '-mou-' + kind + '-' + (m.id || m.code), forRole: 'mou', mouId: m.id || m.code, title, desc, kind: 'mou-' + kind, read: false, createdAt: new Date().toISOString() });
    };
    state.mous.forEach((m) => {
      const info = mouAbandonInfo(m);
      if (!info) return;
      const code = m.code || m.id;
      const warned = m.abandonWarned || {};
      if (info.daysLeft <= 0) {
        m.status = 'Abandoned';
        m.statusLabel = 'Abandoned';
        m.pendingWith = null;
        m.abandonNote = 'No activity since ' + fmt(info.last);
        m.endedAt = fmt(new Date(attendanceTodayKey() + 'T00:00:00'));
        m.history = (m.history || []).concat(['Marked abandoned — no activity since ' + fmt(info.last)]);
        remind(m, 'MOU abandoned — ' + code, 'No activity since ' + fmt(info.last) + '. Start a new MOU if it is still needed.', 'abandoned');
        ended.push(Object.assign({}, m));
        changed++;
      } else if (info.daysLeft <= 7 && !warned.week) {
        m.abandonWarned = Object.assign({}, warned, { week: true, month: true });
        remind(m, 'MOU will be abandoned in ' + info.daysLeft + ' day' + (info.daysLeft === 1 ? '' : 's') + ' — ' + code,
          'No activity since ' + fmt(info.last) + '. A new version keeps it open.', 'abandon-week');
        changed++;
      } else if (info.daysLeft <= 30 && !warned.month) {
        m.abandonWarned = Object.assign({}, warned, { month: true });
        remind(m, 'MOU will be abandoned on ' + fmt(info.at) + ' — ' + code,
          'No activity since ' + fmt(info.last) + '. A new version keeps it open.', 'abandon-month');
        changed++;
      }
    });
    if (changed) setState(state);
    ended.forEach((m) => syncProjectMouStatus(m, 'abandoned'));
    return changed;
  }
  function serviceStandards() {
    return Object.assign({}, DEFAULT_STANDARDS, ((getState() || {}).serviceStandards) || {});
  }
  function setServiceStandard(key, days) {
    const state = getState();
    const n = Math.round(Number(days));
    if (!state || !(n >= 1) || !(key in DEFAULT_STANDARDS)) return null;
    state.serviceStandards = Object.assign({}, DEFAULT_STANDARDS, state.serviceStandards || {}, { [key]: n });
    return setState(state);
  }
  function parseLooseDate(v) {
    if (!v) return null;
    const d = new Date(String(v).replace(/Sept/, 'Sep'));
    return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function daysSince(v) {
    const d = parseLooseDate(v);
    if (!d) return null;
    return Math.max(0, Math.round((new Date(attendanceTodayKey() + 'T00:00:00') - d) / 864e5));
  }
  function todayLabel() {
    return new Date(attendanceTodayKey() + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const PROJECT_WAITING_AT = { 'awaiting-copi': 'Co-PI', pending: 'Head', 'returned-to-hod': 'Head', 'awaiting-dean': 'Dean', clarification: 'PI', 'dean-accepted': 'MOU' };
  /** Waiting time for a pre-active record, or null (active, closed, auto-approving or undated records). */
  function waitingInfo(kind, rec) {
    if (!rec) return null;
    const std = serviceStandards();
    let label = '';
    let limit = std.otherDays;
    let forMou = false;
    if (kind === 'projects') {
      const at = PROJECT_WAITING_AT[rec.status];
      if (!at) return null;
      forMou = rec.status === 'dean-accepted';
      label = forMou ? 'Waiting for MOU' : 'Waiting with ' + at;
      if (forMou) limit = std.mouDays;
    } else if (kind === 'mous') {
      // Total running days (2026-11-16): counted from first submission, not reset when the MOU changes hands.
      const stage = mouStage(rec);
      if (stage === 'active' || stage === 'other' || stage === 'draft') return null; // no clock on a Draft (MOU-1)
      label = MOU_LEGACY[rec.status] ? MOU_STATUS.dean : rec.status;
      limit = std.mouDays;
      forMou = true;
      let d = (daysSince(rec.firstSubmittedAt || rec.submittedAt) == null ? null : Math.max(1, daysSince(rec.firstSubmittedAt || rec.submittedAt)));
      if (d == null) return null;
      // E7 (AJ review, 2026-11-24): "Final agreed version — ready for signatures" ends the MOU team's clock — the count
      // stops on the day it was agreed (signing time isn't the MOU team's).
      const agreedSince = rec.agreedAt ? daysSince(rec.agreedAt) : null;
      if (agreedSince != null) d = Math.max(1, d - agreedSince);
      // Awaiting signatures: who still signs is the chip's hover text, not part of the line (2026-11-22, user \u2014
      // the line under the chip is only "Open for N days").
      const open = (agreedSince != null ? 'Agreed in ' : 'Open for ') + d + (d === 1 ? ' day' : ' days');
      // Partially signed (2026-11-23, user): the meta says which party signed; the open days move to the hover.
      const sb = rec.signedBy || {};
      const whoSigned = stage === 'signed' ? (sb.client && !sb.dean ? 'Client signed' : 'Dean signed') : '';
      const signers = stage === 'dean' ? 'Dean R&D and client to sign \u00b7 ' + open : stage === 'signed' ? open : '';
      const meta = whoSigned || open;
      return { label, days: d, limit, late: agreedSince == null && d > limit, forMou, meta, signers, text: label + (signers ? ' (' + signers + ')' : '') + ' \u00b7 ' + meta };
    } else if (kind === 'staff') {
      // Phase 5 (rule 11): older staff postings (pre-Phase-4) waiting on someone; advertised / active ones don't count.
      const at = { admin: 'Admin', pi: 'PI', hod: 'Head', dean: 'Dean' }[rec.pendingWith];
      if (!at || rec.kind === 'member' || /advertised|active|joined|reject|closed/i.test(String(rec.status || ''))) return null;
      label = 'Waiting with ' + at;
    } else if (kind === 'ipr') {
      // Phase 5 (rule 11): IPR filings up to filing — IPR team, Dean, Lawyers, back with the PI. After filing the
      // Patent Office has it (outside IITB), so no count.
      const at = { iprt: 'IPR team', dean: 'Dean', legal: 'Lawyers', pi: 'PI' }[rec.pendingWith];
      if (!at || /granted|active|reject|filed/i.test(String(rec.status || ''))) return null;
      label = 'Waiting with ' + at;
    } else if (kind === 'hiring') {
      return hiringWaitingInfo(rec, std);
    } else {
      return null;
    }
    const d0 = daysSince(rec.firstSubmittedAt || rec.submittedAt);
    if (d0 == null) return null;
    // Never "0 days" (2026-11-24, user — AJ review B5): anything that arrived today reads 1 day.
    const days = Math.max(1, d0);
    let mine = false;
    let meta = '';
    let approvedBy = '';
    let withDays = null;
    if (kind === 'projects') {
      // Two counts (B5): initiated (first submission) and with the current person (withSince).
      withDays = rec.withSince ? Math.max(1, Math.min(days, daysSince(rec.withSince) || 1)) : days;
    }
    if (kind === 'projects' && rec.status === 'dean-accepted') {
      // Accept before the MOU (2026-11-22, user): the PI's chip is yellow "MOU needed" while no MOU is under way.
      const ss = getSession() || {};
      if (ss.role === 'pi' && projectMouToStart(rec)) { label = 'MOU needed'; mine = true; }
      approvedBy = (rec.deanAccepted && rec.deanAccepted.by) || 'Dean R&D';
      meta = 'Approved by ' + approvedBy + ' · ' + withDays + (withDays === 1 ? ' day' : ' days');
    }
    const dayWord = (n) => n + (n === 1 ? ' day' : ' days');
    return { label, days, limit, late: days > limit, forMou, mine, meta: meta || undefined, approvedBy: approvedBy || undefined,
      initDays: kind === 'projects' ? days : undefined, withDays: withDays == null ? undefined : withDays,
      at: kind === 'projects' ? PROJECT_WAITING_AT[rec.status] : undefined,
      text: label + ' · ' + dayWord(days) };
  }

  /** "Received on 13 Dec 2026 (2 days ago)" (sprint 15 Dec A3, user R3-11): the date line of a project To Do card —
   *  the day it reached you, on the prototype's clock (attendanceTodayKey). Only the To Dos use it; chips and status
   *  lines keep both counts (PRJ-34). */
  function projectDaysLine(p) {
    const w = waitingInfo('projects', p);
    if (!w || w.withDays == null) return '';
    const on = new Date(attendanceTodayKey() + 'T12:00:00');
    on.setDate(on.getDate() - w.withDays);
    const label = on.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return 'Received on ' + label + ' (' + w.withDays + (w.withDays === 1 ? ' day' : ' days') + ' ago)';
  }

  /* Hiring (Phase 4, 2026-11-12): every status that waits on someone counts days from when that status began
   * (hiringRequests[].statusTrail, else submittedAt). Hiring runs on the wall-clock date (hiringTodayKey). Advertised
   * is live, not waiting; Draft is waiting only once returned. 7-day placeholder standard. */
  const HIRING_WAITING_AT = {
    'Awaiting PI approval': 'PI', Returned: 'PI', Submitted: 'Admin', 'With Admin': 'Admin', Scrutiny: 'PI',
    'Shortlist with Admin': 'Admin', Selection: 'PI', 'Awaiting sign-off': 'committee', 'Report with Admin': 'Admin'
  };
  function hiringWaitingInfo(rec, std) {
    const st = rec.statusLabel === 'Returned' ? 'Returned' : rec.status;
    const at = HIRING_WAITING_AT[st];
    if (!at) return null;
    const trail = rec.statusTrail || [];
    const last = trail.length && trail[trail.length - 1].status === st ? trail[trail.length - 1].at : null;
    const from = parseLooseDate(last || rec.submittedAt || rec.createdAt);
    if (!from) return null;
    const today = new Date(hiringTodayKey() + 'T00:00:00');
    const days = Math.max(0, Math.round((today - from) / 864e5));
    const label = st === 'Returned' ? 'Returned to PI' : 'Waiting with ' + at;
    const limit = std.otherDays;
    return { label, days, limit, late: days > limit, forMou: false, text: label + ' · ' + days + (days === 1 ? ' day' : ' days') };
  }

  /** Landline + mobile for a person on a record (rule 10). Cast roles carry their own; anyone else gets a
   *  stable placeholder from their code / name. All numbers are placeholders. */
  function contactFor(person) {
    const p = person || {};
    const role = roleDefs().find((r) => (p.code && r.code === p.code) || (p.role && r.id === p.role) ||
      (p.name && (r.name === p.name || r.label === p.name)));
    if (role && (role.landline || role.mobile)) return { landline: role.landline || '', mobile: role.mobile || '' };
    let h = 7;
    String(p.code || p.name || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    // Fake extensions start with 0 — IITB doesn't use those, so none can ring a real line (2026-11-27, user: public site).
    const ext = '0' + String(100 + (h % 900));
    return { landline: p.landline || '022 2576 ' + ext, mobile: '+91 9' + String(h % 10000).padStart(4, '0') + ' X' + ext };
  }

  /* MOU versions (Phase 3): the versions table on the MOU page is the core of the MOU. Each round is a row.
   * kind: draft | final (marked by the MOU team → Dean signs) | signed (the scan → MOU Active). */
  function mouVersions(mou) {
    if (!mou) return [];
    if (Array.isArray(mou.versions)) return mou.versions;
    return (mou.attachments || []).filter(Boolean).map((f, i) => ({
      n: i + 1, file: f, by: mou.pi || 'PI', byRole: 'pi', at: mou.submittedAt || '',
      comment: i === 0 ? 'First draft' : '', kind: /signed/i.test(f) && /active/i.test(mou.status || '') ? 'signed' : 'draft'
    }));
  }
  function mouIsOpen(mou) {
    return !!mou && !/^active|rejected|dormant|closed/i.test(mou.status || '');
  }
  /** Everyone in the MOU process (2026-11-23, user): PI, co-PIs, each client party, the MOU team member, Dean R&D.
   *  Used for the version row's "Drafted by" and "The document is with" lines. key = what a version stores. */
  function mouStakeholders(mou) {
    if (!mou) return [];
    const out = [];
    const r = (id) => findRole(id) || {};
    out.push({ key: 'pi', role: 'pi', label: 'PI', name: mou.pi || 'PI' });
    const coPis = [];
    (mou.coPis || []).forEach((n) => { if (n && coPis.indexOf(n) === -1) coPis.push(n); });
    mouProjectCodes(mou).forEach((c) => {
      const p = findById('projects', c);
      ((p && p.coPiInvites) || []).filter((i) => i.status !== 'rejected').forEach((i) => { if (i.name && coPis.indexOf(i.name) === -1) coPis.push(i.name); });
    });
    coPis.forEach((n, i) => out.push({ key: 'copi:' + i, role: 'copi', label: 'Co-PI', name: n }));
    [mou.party].concat(mou.otherParties || []).filter(Boolean).forEach((n, i) =>
      out.push({ key: 'client:' + i, role: 'client', label: 'Client', name: n }));
    const mem = mou.mouMember || r('mou').defaultMember || {};
    out.push({ key: 'mou', role: 'mou', label: 'MOU team', name: mem.name || 'MOU team' });
    out.push({ key: 'dean', role: 'dean', label: 'Dean R&D', name: r('dean').name || 'Dean R&D' });
    return out;
  }
  function canAddMouVersion(mou, roleId) {
    const session = getSession() || {};
    const role = roleId || session.role;
    if (!mouIsOpen(mou)) return false;
    // The MOU team, the PI and the PI's delegate upload versions (MOU-20, user 10 Dec); co-PIs and the Dean don't
    // (MOU-19: the MOU team uploads the copy the Dean signed). A Draft is the PI's alone until submitted.
    if (role === 'mou') return !mouIsDraft(mou);
    return isMouOwnerSide(mou, role);
  }
  /** v: { file, comment, at, uploadedBy {name, role}, drafted (stakeholder key), holder (stakeholder key),
   *  deanSigned (only when holder is Dean R&D), final (signed by all → Active) }. */
  function addMouVersion(mouId, v) {
    const mou = findById('mous', mouId);
    const session = getSession() || {};
    if (!mou || !canAddMouVersion(mou)) return null;
    v = v || {};
    // Only the MOU team marks the final agreed version and the signatures (MOU-20, user 9 Dec).
    const isTeam = session.role === 'mou';
    if (!isTeam) v = Object.assign({}, v, { agreed: false, deanSigned: false, clientSigned: false, final: false });
    const people = mouStakeholders(mou);
    const pick = (key) => people.find((x) => x.key === key) || null;
    const versions = mouVersions(mou).slice();
    const who = actorName(session) || session.label || session.role;
    const drafted = pick(v.drafted);
    // Who has it next (MOU-20, MOU-21, user 10 Dec): an MOU team upload goes to the PI — the final agreed version goes to
    // Dean R&D to sign on paper, a Dean-signed copy to the PI for the client's signature, a client-signed copy to the
    // Dean, a copy signed by all to no one. A PI / delegate upload goes to the MOU team (no Send to); on a Draft it
    // stays with the PI.
    const draft = mouIsDraft(mou);
    const holder = isTeam
      ? (v.final ? null : v.deanSigned ? pick('pi') : v.clientSigned ? pick('dean') : v.agreed ? pick('dean') : pick('pi'))
      : (draft ? pick('pi') : pick('mou'));
    const final = !!v.final;
    // Signing (2026-11-23, user): "Agreed by all, sending to Dean for signing" → Awaiting signatures; then either side
    // signs first — Dean R&D or client → Partially signed (meta says who); both → Active.
    const agreed = !final && !!v.agreed;
    const signedBy = Object.assign({}, mou.signedBy || {});
    if (!final && v.deanSigned && !signedBy.dean) signedBy.dean = todayLabel();
    if (!final && v.clientSigned && !signedBy.client) signedBy.client = todayLabel();
    const bothSigned = !final && !!signedBy.dean && !!signedBy.client;
    const deanSigned = !final && !bothSigned && (!!v.deanSigned || !!v.clientSigned);
    const n = versions.length + 1;
    const row = {
      n,
      file: String(v.file || '').trim() || ('MOU_' + String(mou.code || '').replace(/\W+/g, '_') + '_v' + n + (final || deanSigned ? '_signed.pdf' : '.docx')),
      by: drafted ? drafted.name : (v.uploadedBy && v.uploadedBy.name) || who,
      byRole: drafted ? drafted.role : (v.uploadedBy && v.uploadedBy.role) || session.role,
      uploadedBy: who,
      uploadedRole: session.role || '',
      at: v.at || todayLabel(),
      comment: String(v.comment || '').trim(),
      // The MOU team's tick on its own upload (MOU-20, user 11 Dec): 'no' = not on the IITB template; others leave it blank.
      iitbTemplate: isTeam ? (v.iitbTemplate === 'no' ? 'no' : 'yes') : '',
      // An unassigned MOU goes to the team, not to a person (MOU-18, 10 Dec).
      withKey: holder ? holder.key : '', withRole: holder ? holder.role : '',
      withName: !holder ? '' : holder.role === 'mou' && !(mou.mouMember && mou.mouMember.name) ? 'MOU team' : holder.name,
      kind: final || bothSigned ? 'signed' : v.deanSigned ? 'dean-signed' : v.clientSigned ? 'client-signed'
        : agreed || (holder && holder.role === 'dean') ? 'final' : 'draft'
    };
    versions.push(row);
    const extra = { versions, attachments: versions.map((x) => x.file).filter(Boolean), // a "Draft initiated" Version 1 has no file
      history: appendMouHistory(mou, 'Version ' + n + ' uploaded by ' + who) };
    const t = mou.title || mou.code;
    const piRem = (title, desc) => addReminder({ forRole: 'pi', forPiCode: mou.piCode || '', mouId: mou.id || mou.code, title, desc, kind: 'mou-decision' });
    let nextSt;
    let phase = 'in-progress';
    if (v.deanSigned || v.clientSigned || bothSigned) extra.signedBy = signedBy;
    if (final || bothSigned) {
      nextSt = 'Active'; extra.pendingWith = null; phase = 'active';
      extra.signingDate = mou.signingDate || todayLabel(); extra.signingDateFromTerms = false;
      extra.history = extra.history.concat(['Final MOU — signed by all parties; Active']);
      piRem('MOU signed — Active', t + ' — the final MOU is on the MOU page.');
    } else if (deanSigned) {
      // Dean-signed → with the PI to get the client's signature (MOU-21, user 10 Dec).
      const deanDone = !!signedBy.dean;
      nextSt = MOU_STATUS.signed; extra.pendingWith = deanDone ? 'pi' : 'dean';
      extra.signingDate = mou.signingDate || todayLabel(); extra.signingDateFromTerms = false; extra.signedMarkedBy = who;
      const line = deanDone ? 'Signed by Dean R&D — with the PI for the client’s signature' : 'Signed by the client — Dean R&D signs next';
      extra.history = extra.history.concat([line]);
      if (deanDone) piRem('Get the client’s signature', t + ' — Dean R&D has signed. Get the client to sign and send the copy to the MOU team.');
      else piRem('MOU signed by the client', t + ' — Dean R&D signs next.');
    } else if (agreed) {
      nextSt = MOU_STATUS.dean; extra.pendingWith = 'dean'; extra.agreedAt = todayLabel();
      extra.history = extra.history.concat(['Shared with Dean R&D for signature']);
      piRem('MOU agreed — sent to Dean R&D for signing', t + ' — version ' + n + ' is the version to sign.');
    } else if (draft) {
      nextSt = MOU_STATUS.draft; extra.pendingWith = 'pi'; // stays the PI's Draft until submitted (MOU-1)
    } else if (!isTeam && (mouStage(mou) === 'signed' || mouStage(mou) === 'dean')) {
      // While signing, a PI upload (e.g. the client-signed copy) keeps the signing status and goes to the MOU team,
      // who marks the signatures (MOU-20, MOU-21).
      nextSt = mou.status; extra.pendingWith = 'mou';
    } else {
      const hr = holder ? holder.role : 'mou';
      extra.pendingWith = hr;
      nextSt = MOU_STATUS[MOU_HOLDER[hr]] || MOU_STATUS.team;
      if (hr === 'pi' || hr === 'copi') piRem('An MOU is with you', t + ' — version ' + n + ' from ' + who + '.');
      if (hr === 'dean') piRem('MOU sent to Dean R&D to sign', t + ' — version ' + n + ' is the version to sign.');
    }
    if (nextSt !== mou.status) extra.history = extra.history.concat(['Now ' + String(nextSt).toLowerCase()]);
    updateStatus('mous', mouId, nextSt, extra);
    if (phase === 'active' || nextSt !== mou.status) syncProjectMouStatus(Object.assign({}, mou, extra, { status: nextSt }), phase);
    if (session.role !== 'mou' && !draft) {
      addReminder({ forRole: 'mou', mouId: mou.id || mou.code, title: 'New MOU version',
        desc: t + ' — version ' + n + ' from ' + who + '.', kind: 'mou-version' });
    }
    return findById('mous', mouId);
  }
  /** Only the MOU team decides whether more projects may link to an MOU (2026-11-11). */
  function setMouOpenToMore(mouId, open) {
    const mou = findById('mous', mouId);
    if (!mou || (getSession() || {}).role !== 'mou') return null;
    return upsert('mous', Object.assign({}, mou, { openToMoreProjects: !!open }));
  }
  /** The MOU team fills the terms on the MOU page (MOU-15, AJ 3 Dec, user 9 Dec) — open records and Active ones, never
   *  Abandoned or Rejected. t: { scope, durationText, durationParts, duration (words), outlay, signingDate,
   *  effectiveDate, endDate, confidentialitySurvival }; dates as labels ("9 Dec 2026"), any of them may be empty. */
  function saveMouTerms(mouId, t) {
    const mou = findById('mous', mouId);
    const session = getSession() || {};
    if (!mou || session.role !== 'mou' || /abandon|reject|withdrawn|dormant|closed/i.test(mou.status || '')) return null;
    t = t || {};
    const s = (v) => String(v == null ? '' : v).trim();
    const text = s(t.durationText);
    const words = s(t.duration) || text;
    const outlay = s(t.outlay);
    const sign = s(t.signingDate);
    const end = s(t.endDate);
    // A date set by a signature (or an older record's) stays a signature; a date typed here alone is not (mouStage).
    const signedBefore = !!(mou.signingDate && !mou.signingDateFromTerms && !/not yet/i.test(mou.signingDate));
    const who = actorName(session) || 'MOU team';
    return upsert('mous', Object.assign({}, mou, {
      purpose: s(t.scope),
      durationText: text, durationParts: t.durationParts || null, duration: words,
      validity: end ? 'Until ' + end : (words || '—'),
      outlay, financialOutlay: outlay || '—',
      signingDate: sign, signingDateFromTerms: signedBefore ? false : !!sign,
      effectiveDate: s(t.effectiveDate),
      endDate: end,
      confidentialitySurvival: s(t.confidentialitySurvival),
      termByHand: true, // the MOU's own term from now on, not the linked projects' (mouTermFromProjects)
      termsUpdatedAt: new Date().toISOString(), termsUpdatedBy: who,
      history: appendMouHistory(mou, 'Terms updated by ' + who)
    }));
  }
  function mouProjectCodes(mou) {
    const codes = (mou && mou.linkedProjects) ? mou.linkedProjects.slice() : [];
    if (mou && mou.projectCode && codes.indexOf(mou.projectCode) === -1) codes.unshift(mou.projectCode);
    return codes;
  }
  /** MOUs a project can link to: the PI's MOUs with no project yet, plus MOUs open to more projects. */
  function linkableMous(project) {
    if (!project) return [];
    return list('mous').filter((m) => !/rejected|dormant|closed/i.test(m.status || '') &&
      mouProjectCodes(m).indexOf(project.code) === -1 &&
      ((!mouProjectCodes(m).length && m.piCode === project.piCode) || m.openToMoreProjects));
  }
  /** MOU term = linked projects' term (2026-11-16, user: "connect and link"). With several projects the MOU
   *  runs to the latest project end. null when nothing linked has an end date. */
  function mouTermFromProjects(mou) {
    if (mou && mou.termByHand) return null; // term changed by hand on the New MOU form (2026-11-18) — the MOU keeps its own
    const codes = mou ? mouProjectCodes(mou) : [];
    let best = null;
    codes.forEach((c) => {
      const p = (list('projects') || []).find((x) => x.code === c || x.id === c);
      // A project still in approval has no real end date yet (PRJ-8, 2026-12-10) — it doesn't set the MOU term.
      const end = p && /^(claim-funds|active|closed|complete)/.test(String(p.status || '')) && parseLooseDate(p.endDate);
      if (end && (!best || end > best.end)) best = { end, project: p };
    });
    if (!best) return null;
    const pad = (n) => String(n).padStart(2, '0');
    return {
      endISO: best.end.getFullYear() + '-' + pad(best.end.getMonth() + 1) + '-' + pad(best.end.getDate()),
      endLabel: best.end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      duration: best.project.duration || '',
      projectCode: best.project.code,
      projectCount: codes.length
    };
  }

  /** MOU team staff Manisha can assign an MOU to (2026-11-23, user): the team's default member (Manisha) plus everyone
   *  already handling an MOU. */
  function mouTeamStaff() {
    const out = [];
    const seen = {};
    const add = (m) => { if (m && m.name && !seen[m.name]) { seen[m.name] = 1; out.push(m); } };
    add((findRole('mou') || {}).defaultMember);
    list('mous').forEach((m) => add(m.mouMember));
    return out;
  }
  /** Manisha (MOU team) assigns an MOU to herself or to a staff member. New MOUs from the PI come in unassigned. */
  function assignMou(mouId, member) {
    const mou = findById('mous', mouId);
    if (!mou || !member || !member.name) return null;
    const who = actorName(getSession() || {}) || 'MOU team';
    return upsert('mous', Object.assign({}, mou, { mouMember: member, assignedBy: who, assignedAt: new Date().toISOString(),
      history: appendMouHistory(mou, 'Assigned to ' + member.name + ' by ' + who) }));
  }
  /* An MOU's contacts (PRJ-10, 2026-12-10, user): legalContacts[] on records from the new forms, else the MOU's own
   * contact, else its client contact. Read live — a linked project shows these and never copies them. */
  function mouContactsOf(mou) {
    if (!mou) return [];
    const legal = (Array.isArray(mou.legalContacts) ? mou.legalContacts : []).filter((c) => c && c.name);
    if (legal.length) return legal;
    if (mou.mouContact && mou.mouContact.name) return [mou.mouContact];
    if (mou.contactName) return [{ name: mou.contactName, designation: mou.contactDesignation || '', email: mou.email || '', phone: mou.phone || '' }];
    return [];
  }

  /* Ethics / biosafety options (PRJ-12, PRJ-13, 2026-12-10, user; boards from rnd.iitb.ac.in). A board option needs
   * that committee's clearance; Chemicals or radiation is an agreement only (no IITB committee found — PENDING).
   * `sentence` = the form row with its examples (user 15–16 Dec, sprint D3); the row's small line, shown once ticked, is
   * "Requires <board> clearance — …" or, for chemicals, `pledge`; `name` / `examples` for compact places. */
  const ETHICS_OPTIONS = [
    { key: 'irb', sentence: 'This project involves non-clinical human participation, such as surveys, interviews, user studies, or focus groups.', name: 'People', examples: 'surveys, interviews, user studies, focus groups', board: 'IRB', boardName: 'Institutional Review Board', what: 'research with people', url: 'https://rnd.iitb.ac.in/institute_review_board' },
    { key: 'iec', sentence: 'This project involves clinical or medical human participation, such as clinical studies, health records, or blood and tissue samples.', name: 'People, health or medical', examples: 'clinical studies, health records, blood and tissue samples', board: 'IEC', boardName: 'Institute Ethics Committee', what: 'biomedical and health research with people', url: 'https://rnd.iitb.ac.in/iec' },
    { key: 'iaec', sentence: 'This project involves animal participation, such as live animal subjects or animal tissue.', name: 'Animals', examples: 'live animal subjects, animal tissue', board: 'IAEC', boardName: 'Institute Animal Ethics Committee', what: 'research with animals', url: 'https://rnd.iitb.ac.in/iaec' },
    { key: 'ibsc', sentence: 'This project involves micro-organisms or genetic material, such as bacteria, viruses, rDNA, or GMOs.', name: 'Micro-organisms or genetic material', examples: 'bacteria, viruses, rDNA, GMOs', board: 'IBSC', boardName: 'Institute Biosafety Committee', what: 'micro-organisms and genetic material', url: 'https://rnd.iitb.ac.in/index.php/ibsc' },
    { key: 'chem', sentence: 'This project involves hazardous chemicals or radiation, such as solvents, drugs, drug intermediates, radioactive materials, or X-ray sources.', pledge: 'Requires strict safety compliance — I agree to prioritize safety and follow all institute safety guidelines.', name: 'Chemicals or radiation', examples: 'solvents, drugs, drug intermediates, radioactive materials, X-ray sources' }
  ];
  // The last row (user 16 Dec: AJ's words, AJ review 20 Nov).
  const ETHICS_NONE_SENTENCE = 'I declare that the project does not involve any of the above.';
  const ETHICS_STATUS_LABEL = { none: 'Clearance not initiated', review: 'In process', received: 'Received' };
  /** The PI's own clearances for a committee that can be linked to a new project (PRJ-13, user 11 Dec): In process or
      Active (seeded `clearances[]`). */
  function linkableClearances(piCode, board) {
    return list('clearances').filter((c) => c && c.board === board && (!piCode || c.piCode === piCode) &&
      (c.status === 'in-process' || c.status === 'active'));
  }

  /** The MOU team marks a version "not on the IITB template" (MOU-20, user 11 Dec): 'no' ticked, 'yes' unticked. */
  function setMouVersionTemplate(mouId, n, value) {
    const mou = findById('mous', mouId);
    if (!mou) return null;
    const versions = (mou.versions || []).map((v) => v.n === n ? Object.assign({}, v, { iitbTemplate: value === 'no' ? 'no' : 'yes' }) : v);
    const who = (getSession() || {}).name || 'MOU team';
    return upsert('mous', Object.assign({}, mou, { versions,
      history: appendMouHistory(mou, 'Version ' + n + (value === 'no' ? ' marked not on the IITB template' : ' marked on the IITB template') + ' by ' + who) }));
  }

  function linkMouToProject(projectId, mouId) {
    const project = findById('projects', projectId);
    const mou = findById('mous', mouId);
    if (!project || !mou) return null;
    const codes = mouProjectCodes(mou);
    if (codes.indexOf(project.code) === -1) codes.push(project.code);
    const linked = Object.assign({}, mou, { projectCode: mou.projectCode || project.code,
      projectTitle: mou.projectTitle || project.title, linkedProjects: codes,
      history: appendMouHistory(mou, 'Linked to project ' + project.code) });
    const term = mouTermFromProjects(linked);
    if (term) Object.assign(linked, { duration: term.duration || linked.duration, endDate: term.endISO,
      validity: 'Until ' + term.endLabel });
    upsert('mous', linked);
    const code = mou.code || mou.id;
    const active = /^active/i.test(mou.status || '');
    return upsert('projects', Object.assign({}, project, { mouRequired: true,
      linkedMouId: mou.id || mou.code, // an existing MOU the PI linked (PRJ-10): View shows its contact
      mouStatus: active ? 'Yes — Active (' + code + ')' : 'In progress (' + code + ')',
      commentLog: appendComment(project, 'Linked MOU ' + code + '.', getSession()) }));
  }

  // Asking the Dean to step in was removed (MOU-25, user 10 Dec): a stuck MOU goes to the discussion app (PENDING).

  MyIITB.State = {
    serviceStandards,
    setServiceStandard,
    daysSince,
    waitingInfo,
    projectDaysLine,
    contactFor,
    mouVersions,
    canAddMouVersion,
    addMouVersion,
    mouStakeholders,
    setMouOpenToMore,
    saveMouTerms,
    MOU_TEMPLATES,
    projectMouTemplates,
    mouTemplatesFirst,
    mouProjectCodes,
    linkableMous,
    linkMouToProject,
    mouContactsOf,
    ethicsOptions: ETHICS_OPTIONS,
    ethicsNoneSentence: ETHICS_NONE_SENTENCE,
    ethicsStatusLabel: ETHICS_STATUS_LABEL,
    linkableClearances,
    setMouVersionTemplate,
    mouTeamStaff,
    assignMou,
    MOU_STATUS,
    mouStage,
    mouTermFromProjects,
    submitMouDraft,
    mouIsDraft,
    mouDraftReady,
    isMouOwnerSide,
    mouIsOpen,
    hiringTodayKey,
    hiringQueue,
    hiringWindowHref,
    sweepHiringDeadlines,
    sweepMouInactivity,
    mouAbandonInfo,
    toRootPath,
    toPagePath,
    getState,
    setState,
    ensureState,
    resetFromSeed,
    list,
    findById,
    upsert,
    remove,
    updateStatus,
    setViewRecord,
    takeViewRecord,
    resolveViewRecord,
    markReminderRead,
    pendingApprovals,
    projectWaitsOnMou,
    projectMouToStart,
    consultancyShares,
    sponsoredOhShares,
    ddfSplit,
    consultancyDays,
    projectFinalTotal,
    appendComment,
    addReminder,
    remindersFor,
    decideProject,
    clarifyCandidates,
    deanWord,
    autoApproveOnMou,
    canWithdrawProject,
    withdrawProject,
    clarifyEntryFor,
    commentOnProject,
    requestClarification,
    answerClarification,
    markActivitySeen,
    claimFunds,
    claimCredit,
    creditClaim,
    decideMou,
    mouActionsFor,
    decideIpr,
    iprActionsFor,
    pendingWithLabel,
    syncProjectMouStatus,
    notifyMouSubmitted,
    notifyIprSubmitted,
    notifyPostingSubmitted,
    decideStaff,
    staffActionsFor,
    getCandidateProfile,
    saveCandidateProfile,
    postingMatchesDesiredField,
    advertisedPostings,
    applicationsForCandidate,
    applicationForPosting,
    submitApplication,
    notifyCoPiInvites,
    continueWithoutDeclined,
    projectStatusGroup,
    PROJECT_STATUS_GROUPS,
    advanceCoPiStage,
    decideCoPiInvite,
    askCoPiQuestion,
    answerCoPiQuestion,
    openCoPiQuestions,
    coPiInviteFor,
    loginCodeFor,
    pendingCoPiInvites,
    getSession,
    setSession,
    clearSession,
    roleDefs,
    findRole,
    enterRole,
    homeUrl,
    attendanceTodayKey,
    punchIn,
    punchOut,
    setAbsentReason,
    leaveBalance,
    holidayName,
    isWorkingDay,
    requestDayKeys,
    requestDayCount,
    isAttendanceLocked,
    submitLeaveRequest,
    withdrawLeaveRequest,
    decideLeaveRequest,
    submitMonthlyAttendance,
    decideMonthlyAttendance,
    leaveRequestFor,
    dayDecisionFor,
    attendanceDayStatus,
    autoApproveDate,
    autoApproveDueLeave,
    undoLeaveDecision,
    classifyAttendanceDay,
    monthSubmissionState,
    submitMonthToAdmin,
    addDaysKey,
    AUTO_APPROVE_DAYS,
    SESSION_KEY
  };
})(window);
