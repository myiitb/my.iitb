/*
  Faculty Self Assessment portal (faculty-portal/)
  Entry: my.iitb landing > Employee tab > "Faculty Portal" applet (renamed 2026-11-16). Opens on Profile (?view=profile).

  IA from the reverse card sort + interviews (2026-11-13, "Final IA" sheet in
  Reference Material/FSA Intervieqws/FSA/reverse card sorting.xlsx):
    Left nav = the 7 headings + Annual reports (10 Dec), ONE PAGE PER HEADING. The portal OPENS ON PROFILE.
    No Dashboard page (2026-11-17, user): its parts sit on Profile — profile card · "Check this newly found
    information about you" (only while there is some; Reject · Edit · Approve) · Your CV section (Upload / Download,
    then Academic record · Professional experience (IITB promotions folded in) · Awards). Order: LIST-28.
    2026-11-19 (user): Teaching, Student guidance, Projects, Services, Outreach = ONE table each with checkbox chips and
    no heading; Research outputs = one scrolling page with its tables as left-nav sub-items (Invited talks moved here);
    Publications has type chips. Community services + Events organised are part of Outreach (CEP).
    Old ?view=dashboard / overview links land on Profile.

  Data (2026-11-17): Sharad Bhartiya's rows from the v7 wireframe, in js/fsaSampleData.js (generated), shaped to
  our table rules — v7 columns without a column here sit on the reference / meta lines of a cell. Remove that
  script tag and every table falls back to its empty line. Columns follow the Final IA remarks.
  URL: ?view=<page>. Old links (?view=report|overview, #courses-taught, #faculty-advising) still land.
*/
(function () {
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // block: [title, source (heading tooltip), columns, { noToggle, card, bare, chips, rowsFn, sources }]
  // Rule 22 (2026-11-19): no description line under a heading unless it is one instruction — read-only tables have none;
  // where the data comes from sits in the heading's tooltip.
  const B = (title, src, cols, opts) => Object.assign({ title, src, cols }, opts || {});
  const C = (key, label) => ({ key, label });

  // Merged tables (2026-11-19, user): Teaching, Student guidance, Projects, Services and Outreach are ONE table each,
  // filtered by checkbox chips, with no heading above (`bare`). The rows still live under their source ids in DATA
  // (approve / counts use those); rowsFn maps each source row into the merged columns and tags it with its chip `kind`.
  const PAGES = [
    { id: 'profile', label: 'Profile', icon: 'user', blocks: [
      // Profile card (agreed format, Oct 2026 rounds 7–8 — restored 2026-11-17): personal details + Scopus / ORCID /
      // profile links live in one card, not tables. No on-page heading; one pencil edits every field.
      B('Personal details', 'ASC', [], { card: true, noToggle: true }),
      B('Academic record', 'ASC', ['Degree', 'Class', 'Institute', 'Subject', 'Year'], { noToggle: true, rowsFn: () => academicRows() }),
      // IITB promotion history folded in (2026-11-19, user): a promotion is the next IITB position, with its order no.
      B('Professional experience', 'Manual · IITB Admin Office', ['Organisation', 'Position', 'Period'], { noToggle: true, rowsFn: () => experienceRows() }),
      // Filter chips (2026-11-19, user): academic · professional · government, sorted by who gave it.
      B('Awards and recognitions', 'CV-Sourced & Manual', ['Award', 'Type', 'Given by', 'Year'], {
        chips: [C('academic', 'Academic'), C('professional', 'Professional'), C('government', 'Government')],
        rowsFn: () => awardRows() })
    ]},
    { id: 'teaching', label: 'Teaching', icon: 'book', blocks: [
      B('Courses and labs', 'ASC & ADMS + Manual', ['Course', 'Type', 'Level', 'Semester', 'Credits', 'Strength', 'Feedback'], { bare: true,
        sources: ['courses', 'labs'], chips: [C('course', 'Courses'), C('lab', 'Labs')], rowsFn: () => teachingRows() })
    ]},
    { id: 'guidance', label: 'Student guidance', icon: 'people', blocks: [
      B('Students guided', 'ASC + Manual', ['Student', 'Programme', 'Role', 'Contact', 'Thesis or topic', 'Status'], { bare: true,
        sources: ['student-supervision', 'interns'],
        chips: [C('postdoc', 'Post-docs'), C('phd', 'PhD'), C('pg', 'PG'), C('ug', 'UG'), C('intern', 'Interns')], rowsFn: () => guidanceRows() })
    ]},
    { id: 'projects', label: 'Projects', icon: 'briefcase', blocks: [
      B('All projects', 'IRCC', ['Project', 'Role', 'Agency or client', 'Amount', 'Period', 'Status'], { bare: true,
        sources: ['sponsored-projects', 'consultancy-projects'],
        chips: [C('sponsored', 'Sponsored'), C('consultancy', 'Consultancy')], rowsFn: () => projectRows() })
    ]},
    // One scrolling page; the left nav lists its tables as sub-items (2026-11-19, user). Invited talks moved here.
    { id: 'research', label: 'Research outputs', icon: 'flask', subnav: true, blocks: [
      B('Publications', 'Scopus + CV-Sourced & Manual', ['Title', 'Authors', 'Year', 'Citations', 'Status'], {   // Source folded into the title cell (2026-11-20)
        chips: [C('journal', 'Journal papers'), C('conference', 'Conference papers'), C('book', 'Books'), C('chapter', 'Chapters'), C('other', 'Other')],
        rowsFn: () => publicationRows() }),
      B('Invited talks', 'CV-Sourced & Manual', ['Talk', 'Type', 'Event', 'Place', 'Date'], { rowsFn: () => talkRows() }),
      // Type chips = the five IP types of the IPR workflow (2026-11-19, user).
      B('IPR', 'IRCC', ['Title', 'Type', 'Filed', 'Status'], {
        chips: [C('patent', 'Patents'), C('trademark', 'Trademarks'), C('copyright', 'Copyrights'), C('design', 'Designs'), C('knowhow', 'Know-how')],
        rowsFn: () => rowsOf('ipr').map((r) => {
          const t = mainOf(r.cells[1]) || '';
          return tag(/trademark/i.test(t) ? 'trademark' : /copyright/i.test(t) ? 'copyright' : /design/i.test(t) ? 'design'
            : /know/i.test(t) ? 'knowhow' : 'patent', r, r.cells);
        }) }),
      // Translation (2026-12-02, user; heading renamed from Products developed the same day) = products developed +
      // commercialisation in one table: translation is a product developed;
      // commercialisation is the same product, commercialised. Chips split the two.
      B('Translation', 'IRCC + Manual', ['Product', 'Type', 'Role', 'With', 'Phase', 'Revenue or equity', 'Year'], {
        sources: ['products-developed', 'commercialisation'],
        chips: [C('comm', 'Commercialised'), C('notcomm', 'Not commercialised')], rowsFn: () => productRows() }),
      B('Research labs and facilities', 'IRCC', ['Lab or facility', 'Used by', 'Funding', 'Established', 'Status'])
    ]},
    { id: 'services', label: 'Services', icon: null, blocks: [
      B('All services', 'Dean FA Office · Registrar Office · ASC · CV-Sourced & Manual', ['Role', 'Type', 'Organisation or unit', 'Level', 'Period'], { bare: true,
        sources: ['administrative-positions', 'committees', 'confidential-operations', 'faculty-advising-and-student-support',
          'editorial-boards', 'associations-with-other-organisations', 'honorary-work'],
        chips: [C('inst', 'Institutional'), C('dept', 'Departmental'), C('outside', 'Outside IIT')], rowsFn: () => serviceRows() })
    ]},
    // Community services and Events organised are part of CEP now (2026-11-19, user).
    { id: 'outreach', label: 'Outreach', icon: 'globe', blocks: [
      B('All outreach', 'EO DB + Manual', ['Programme or activity', 'With or where', 'Participants', 'Revenue', 'Dates'], { bare: true,
        sources: ['educational-outreach', 'community-services', 'events-organised'],
        chips: [C('cep', 'CEP courses'), C('online', 'NPTEL and MOOC'), C('community', 'Community'), C('event', 'Events'), C('other', 'Other')],
        rowsFn: () => outreachRows() })
    ]},
    // Annual reports (AJ review 10 Dec, user): the yearly reports with plans and contributions (LIST-23) left Profile
    // for their own page, last in the nav — a list everyone needs, not part of the profile. Rendered by reportsBlockHtml.
    { id: 'reports', label: 'Annual reports', icon: 'file-text', blocks: [] }
  ];

  // The line under each section table (rule 22, 2026-11-19, user): "List of all … . Data is from … ." and,
  // only where the faculty can add records, "Please add … not found in the list." Bare tables show it above the
  // chips, others under the heading.
  const DESC = {
    'Awards and recognitions': "List of all academic, professional and government awards, honours and prizes you've received. Data is from your CV and online sources. Please add any not found in the list.",
    'Courses and labs': "List of all courses and labs you've taught, and teaching labs you've set up or upgraded. Data is from ASC and IRCC.",
    'Students guided': "List of all postdocs, PhD, PG and UG students and interns you've guided. Data is from ASC. Please add external interns not found in the list.",
    'All projects': 'List of all your sponsored and consultancy projects. Data is from IRCC.',
    'Publications': 'List of all your journal and conference papers, books and chapters. Data is from Scopus and Google Scholar. Please add any not found in the list, or correct an entry.',
    'Invited talks': "List of all invited talks, keynotes, plenary talks and seminars you've given. Data is from your CV. Please add any not found in the list.",
    'IPR': 'List of all your patents, trademarks, copyrights, designs and know-how. Data is from IRCC.',
    'Translation': "List of all products, software and technologies from your research: commercialised ones (transferred, licensed or through a startup) and those not commercialised yet. Commercialised data is from IRCC. Please add any products not found in the list.",
    'Research labs and facilities': "List of all research labs, pilot plants and other facilities you've set up or upgraded. Data is from IRCC.",
    'All services': 'List of all your institutional, departmental and outside-IIT Bombay roles. Data is from the Dean FA Office, Registrar Office, ASC and your CV. Please add any not found in the list.',
    'All outreach': 'List of all your CEP, QIP, NPTEL and MOOC courses, community work and events. Courses are from the Education Outreach office, events from your CV. Please add any not found in the list.'
  };

  // Standard CV templates (placeholders until the institute confirms the list) + one custom format.
  // Names and lines from the v7 Export format cards; DRDO added by the user (2026-11-13).
  const CV_TEMPLATES = [
    ['Standard Resume', 'IIT Bombay faculty standard resume — publications, projects, supervision & achievements'],
    ['ANRF Format', 'Anusandhan National Research Foundation — national research priority template'],
    ['DRDO Format', 'Defence Research and Development Organisation'],
    ['ICMR Format', 'Indian Council of Medical Research — biomedical & health research standard'],
    ['DBT Format', 'Department of Biotechnology — life sciences & biotech project report']
  ];

  const VIEWS = PAGES.map((p) => p.id);   // no Dashboard page since 2026-11-17 (its parts are on Profile)
  const DEFAULT_VIEW = 'profile';
  // Links written for the old single-sheet page
  const OLD_VIEW = { report: 'profile', overview: 'profile', dashboard: 'profile' };
  const OLD_HASH = { 'previous-reports': 'reports', 'courses-taught': 'teaching', 'faculty-advising': 'services', 'to-the-institute': 'services', 'to-the-profession': 'services' };

  // Icons come from our sprite (assets/icons/sprite.svg, mirrored in js/iconSprite.js). A name the sprite
  // doesn't have shows a plain square, so a missing icon is visible rather than blank (user, 2026-11-13).
  const icon = (name) => (name && document.getElementById('icon-' + name))
    ? `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"></use></svg>`
    : `<span class="icon icon-missing" aria-hidden="true" title="No icon yet"></span>`;
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function toggleHtml(mode) {
    const all = mode === 'all';
    return `<div class="seg-toggle" role="group" aria-label="Show data">
      <button type="button" data-mode="year"${all ? '' : ' class="active"'} aria-pressed="${!all}">Current year</button>
      <button type="button" data-mode="all"${all ? ' class="active"' : ''} aria-pressed="${all}">Overall</button>
    </div>`;
  }

  // ── Sample data (js/fsaSampleData.js — Sharad Bhartiya from the v7 wireframe, 2026-11-17).
  // Without that file every table shows its empty line, as before.
  const SAMPLE = window.FSA_SAMPLE || { blocks: {}, pending: [], overview: [] };
  const DATA = {};                                   // block id -> rows (Approve adds to these)
  Object.keys(SAMPLE.blocks).forEach((k) => { DATA[k] = SAMPLE.blocks[k].slice(); });
  // Labs (2026-11-19, user): Teaching keeps only teaching labs — lab courses, and teaching labs set up or upgraded.
  // A research lab set up or upgraded goes to Research labs and facilities; a "Teaching Lab" listed there comes
  // to Teaching. v7 doesn't say which kind a set-up / upgrade is, so the sample sorts them by name (RESEARCH_LAB_WORK).
  const RESEARCH_LAB_WORK = [/^Biosensor fabrication lab/, /^Real-time MPC experiment/];
  (function sortLabs() {
    const labs = DATA.labs || [];
    const fac = DATA['research-labs-and-facilities'] || [];
    const funded = (meta) => (meta || []).find((m) => /^Funded by /.test(m));
    const toFacility = (r) => {
      const c = r.cells[0];
      const upgraded = /upgrad/i.test(c.ref || '');
      const f = funded(c.meta);
      return { from: r.from, to: null, cells: [
        { main: c.main, ref: upgraded ? `Research lab · upgraded in ${r.from}` : 'Research lab · set up', meta: (c.meta || []).filter((m) => m !== f) },
        '—', f ? f.replace(/^Funded by /, '') : '—', upgraded ? '—' : { mono: true, main: String(r.from) }, '—'] };
    };
    const toTeaching = (r) => {
      const c = r.cells[0];
      return { from: r.from, to: r.to, cells: [
        { main: c.main, ref: 'Teaching lab', meta: [...(c.meta || []), r.cells[2] && r.cells[2] !== '—' ? 'Funded by ' + r.cells[2] : ''].filter(Boolean) },
        { mono: true, main: 'Since ' + ((r.cells[3] && r.cells[3].main) || r.cells[3]) }, { num: true, main: '—' }, { num: true, main: '—' }] };
    };
    const research = labs.filter((r) => RESEARCH_LAB_WORK.some((re) => re.test(r.cells[0].main)));
    const teachingLabs = fac.filter((r) => /teaching lab/i.test(r.cells[0].ref || ''));
    DATA.labs = labs.filter((r) => !research.includes(r)).map((r) => {
      const ref = r.cells[0].ref || '';
      if (/^Lab Set Up$/i.test(ref)) return Object.assign({}, r, { cells: [Object.assign({}, r.cells[0], { ref: 'Teaching lab · set up' }), ...r.cells.slice(1)] });
      if (/^Lab Upgraded$/i.test(ref)) return Object.assign({}, r, { cells: [Object.assign({}, r.cells[0], { ref: 'Teaching lab · upgraded' }), ...r.cells.slice(1)] });
      return r;
    }).concat(teachingLabs.map(toTeaching));
    DATA['research-labs-and-facilities'] = fac.filter((r) => !teachingLabs.includes(r)).concat(research.map(toFacility));
  })();
  const PENDING_REQUESTS = (SAMPLE.pending || []).slice();
  const CURRENT_YEAR = 2026;                          // prototype "today" (Jan–Dec year)
  const MODE = {};                                    // block id -> 'year' | 'all'; unset = Overall (default since 2026-11-20, user)
  const modeOf = (id) => MODE[id] || 'all';

  // A row counts for the current year if it ran at any point in it. Rows with no year show under Overall only.
  const inYear = (r) => r.from != null && r.from <= CURRENT_YEAR && (r.to == null || r.to >= CURRENT_YEAR);

  // One table cell (UI-RULES rule 14): reference line above, the main value, up to 3 meta lines below.
  // Status cells are centred chips with their meta under the chip; counts and amounts right-aligned in mono;
  // dates in DM Sans, a range stacked on two lines (mono only for numbers compared down a column — user, 10 Dec).
  // Count columns sit centred under their heading (Strength, 2026-11-19, user — the other counts follow it);
  // amounts stay right-aligned (rule 4).
  const CENTER_COLS = ['Strength', 'Credits', 'Citations', 'Participants', 'Feedback'];
  // Period columns are right-aligned (2026-11-19, user) so the years line up whether or not a date has a day.
  const RIGHT_COLS = ['Period', 'Amount', 'Revenue', 'Revenue or equity'];   // amounts: heading over the right-aligned numbers
  function cellHtml(c, col) {
    if (c == null || typeof c !== 'object') return `<td>${esc(c == null || c === '' ? '—' : c)}</td>`;
    const meta = (c.meta || []).map((m) => `<p class="cell-meta cell-sub" title="${esc(m)}">${esc(m)}</p>`).join('');
    if (c.status) {
      const chip = (MyIITB.UI && MyIITB.UI.statusBadge) ? MyIITB.UI.statusBadge(c.main) : esc(c.main);
      return `<td class="col-status">${chip}${meta}</td>`;
    }
    // A number may carry meta lines (Feedback: "by 20%", 2026-12-02) and a hover title.
    if (c.num) return `<td class="num${c.center || CENTER_COLS.includes(col) ? ' is-center' : ''}"${c.title ? ` title="${esc(c.title)}"` : ''}>${esc(c.main)}${meta}</td>`;
    if (c.html != null) return `<td>${c.html}</td>`;   // trusted html built in this file
    // Equal facts (contact): plain stacked lines in one style, no main value (rule 14).
    if (c.stack) return `<td>${c.stack.length ? c.stack.map((l) => `<p class="fsa-stack" title="${esc(l)}">${esc(l)}</p>`).join('') : '—'}</td>`;
    if (c.mono) return `<td${RIGHT_COLS.includes(col) ? ' class="is-right"' : ''}><span class="fsa-date">${(c.lines || [c.main]).map(esc).join('<br>')}</span></td>`;
    const ref = c.ref ? `<p class="cell-meta cell-ref" title="${esc(c.ref)}">${esc(c.ref)}</p>` : '';
    // Meta line with a tag (2026-11-20, user — Figma Drona template): plain meta text, then the tag in teal, same size.
    const tl = c.tagLine && (c.tagLine.text || c.tagLine.tag)
      ? `<p class="cell-meta cell-sub cell-tagline">${c.tagLine.text ? `<span class="cell-tagline-text" title="${esc(c.tagLine.title || c.tagLine.text)}">${esc(c.tagLine.text)}</span>` : ''}${c.tagLine.tag ? `<span class="cell-tag">${esc(c.tagLine.tag)}</span>` : ''}</p>` : '';
    return `<td>${ref}<p class="fsa-cell-main">${esc(c.main)}</p>${tl}${meta}${c.extra || ''}</td>`;   // extra = trusted html built here
  }

  const thHtml = (c) => `<th${c === 'Status' ? ' class="col-status"' : CENTER_COLS.includes(c) ? ' class="is-center"' : RIGHT_COLS.includes(c) ? ' class="is-right"' : ''}>${esc(c)}</th>`;

  function rowsHtml(rows, span, emptyMsg, extraCellFn, cols) {
    if (!rows.length) return `<tr class="fsa-empty-row"><td colspan="${span}">${esc(emptyMsg)}</td></tr>`;
    return rows.map((r) => `<tr>${r.cells.map((c, i) => cellHtml(c, (cols || [])[i])).join('')}${extraCellFn ? extraCellFn(r) : ''}</tr>`).join('');
  }

  /* Fixed column widths on the 8-block table grid (table guidelines rules 1 + 3, user 2026-11-20; replaces the
     2026-11-19 weights). The first column (what the row is) and columns that hold names, titles, organisations or
     topics take 2 blocks; years, dates, types, amounts, counts and status take 1; the actions column takes 1.
     A row adds up to 8 at most; tables with fewer blocks stretch them evenly to the card width.
     table-layout: fixed keeps the widths whatever the rows are; long text wraps or ends in "…" (rule 14). */
  const TWO_BLOCK_COLS = ['Authors', 'Institute', 'Subject', 'Given by', 'Agency or client', 'Organisation', 'Position',
    'Organisation or unit', 'Event', 'With or where', 'With', 'Used by', 'Target industry', 'Associated IP',
    'Thesis or topic', 'Goes to'];
  const colBlocks = (c, i) => (i === 0 || TWO_BLOCK_COLS.includes(c) ? 2 : 1);
  function colgroupHtml(cols, extraHead) {
    const w = cols.map(colBlocks).concat(extraHead != null ? [1] : []);
    // A row adds up to 8 blocks at most: over that, 2-block columns after the first drop to 1, from the right.
    for (let i = w.length - 1; i > 0 && w.reduce((x, y) => x + y, 0) > 8; i--) if (w[i] === 2) w[i] = 1;
    const total = w.reduce((x, y) => x + y, 0);
    return `<colgroup>${w.map((x) => `<col style="width:${(x / total * 100).toFixed(2)}%">`).join('')}</colgroup>`;
  }
  function tableHtml(cols, rows, emptyMsg, extraHead, extraCellFn) {
    const span = cols.length + (extraHead != null ? 1 : 0);
    return `<div class="table-card"><table class="data-table fsa-table is-fixed">${colgroupHtml(cols, extraHead)}
      <thead><tr>${cols.map(thHtml).join('')}${extraHead != null ? `<th class="fsa-dl-col">${extraHead}</th>` : ''}</tr></thead>
      <tbody>${rowsHtml(rows, span, emptyMsg, extraCellFn, cols)}</tbody>
    </table></div>`;
  }

  // ── Merged-table row mappers (2026-11-19). Each returns new row objects {from, to, kind, cells}.
  const mainOf = (c) => (c && typeof c === 'object' ? c.main : c);
  const span = (a, b) => ({ mono: true, lines: [mainOf(a) || '—', mainOf(b) || '—'] });
  const yearSpan = (r) => ({ mono: true, lines: [r.from != null ? String(r.from) : '—', r.to != null ? String(r.to) : 'Present'] });
  const withRef = (c, ref, meta) => {
    const o = typeof c === 'object' && c ? c : { main: c };
    return { main: o.main, ref: [ref, o.ref].filter(Boolean).join(' · '), meta: meta || o.meta || [] };
  };
  const newestFirst = (rows) => rows.sort((a, b) => (b.from || 0) - (a.from || 0));
  const tag = (kind, r, cells) => ({ from: r.from, to: r.to, kind, cells });

  // "I introduced this course" (2026-11-19, user): the faculty marks a course they developed. Kept per course code,
  // so every semester of that course carries the chip. Starts from the courses the data already tags "New Course".
  const courseCode = (r) => { const c = (r.cells[0].ref || '').split(' · ')[0]; return /^[A-Z]{2,3} \d{3}$/.test(c) ? c : ''; };
  let INTRODUCED = null;
  // Teaching labs carry the same tag as "I set up this lab" (2026-11-19, user), keyed "lab:<name>"; the labs the
  // data marks as set up start ticked.
  // An upgrade isn't a set-up, so an upgraded lab gets no tag.
  const ownKey = (r) => courseCode(r) || (/^Teaching lab(?! · upgraded)/.test(r.cells[0].ref || '') ? 'lab:' + r.cells[0].main : '');
  const introduced = () => INTRODUCED || (INTRODUCED = new Set([
    ...rowsOf('courses').filter((r) => /New Course/.test(r.cells[0].ref || '')).map(courseCode),
    ...rowsOf('labs').filter((r) => /set up/i.test(r.cells[0].ref || '')).map(ownKey)].filter(Boolean)));
  const newCourseCount = () => [...introduced()].filter((k) => !k.startsWith('lab:')).length;
  const COURSE_TYPE = /^(Core|Elective|Lab)$/i;
  const COURSE_LEVEL = /^(UG|PG)$/i;
  const refParts = (r) => (r.cells[0].ref || '').split(' · ');
  const courseType = (r, kind) => refParts(r).find((p) => COURSE_TYPE.test(p)) || (kind === 'lab' ? 'Lab' : '—');
  const courseLevel = (r) => refParts(r).find((p) => COURSE_LEVEL.test(p)) || '—';
  function courseCell(r) {
    const code = ownKey(r);
    if (!code) return r.cells[0];
    const on = introduced().has(code);
    const what = code.startsWith('lab:') ? 'I set up this lab' : 'I introduced this course';
    // Type and Level are columns now (2026-11-20, user — 8-block grid: Course 2, the rest 1); the code stays above the name.
    const ref = (r.cells[0].ref || '').split(' · ').filter((p) => p !== 'New Course' && !/credits?$/i.test(p) && !COURSE_TYPE.test(p) && !COURSE_LEVEL.test(p)).join(' · ');
    const extra = on
      ? `<span class="fsa-own-chip">${what}<button type="button" data-introduced="${esc(code)}" aria-label="Remove: ${what}">×</button></span>`
      : `<button type="button" class="fsa-own-add" data-introduced="${esc(code)}">+ ${what}</button>`;
    return Object.assign({}, r.cells[0], { ref, extra });
  }
  // Feedback = the course feedback score from ASC, with how much of the class has answered so far under it:
  // "4.6 / by 20%" (2026-12-02, user). r.responded is a PLACEHOLDER count (fsaSampleData.js) until ASC shares it.
  const respPct = (r) => { const n = Number(cellText(r.cells[2])) || 0; return r.responded != null && n ? Math.round(r.responded / n * 100) : null; };
  const feedbackCell = (r) => {
    const c = r.cells[3];
    const pct = respPct(r);
    if (pct == null || !(Number(cellText(c)) > 0)) return c;
    return Object.assign({}, c, { meta: [`by ${pct}%`], title: `${r.responded} of ${cellText(r.cells[2])} students have given feedback so far` });
  };
  // ── Column distribution (2026-11-19, user): facts people scan down a table get their own column (credits,
  // contact, citations, revenue); identifiers and context stay on the reference / meta lines; the period sits
  // under the status chip instead of a Period column next to it.
  const monYr = (s) => { const m = String(s || '').match(/([A-Z][a-z]{2})[a-z]*\.? (\d{4})/); return m ? `${m[1]} ${m[2]}` : String(s || ''); };
  const periodLine = (a, b) => `${monYr(mainOf(a)) || '—'} – ${b && mainOf(b) && mainOf(b) !== '—' ? monYr(mainOf(b)) : 'Present'}`;
  const statusWith = (st, line) => ({ status: true, main: mainOf(st), meta: [line, ...((st && st.meta) || [])].filter(Boolean).slice(0, 3) });
  const credits = (r) => { const m = (r.cells[0].ref || '').match(/(\d+)\s*credits?/i); return { num: true, main: m ? m[1] : '—' }; };
  // Semesters read "2025 Autumn" / "2026 Spring" / "2026 Summer" (2026-11-19, user — not Odd / Even, no dot).
  // IITB: odd semester = Autumn (Jul–Nov), even = Spring (Jan–Apr).
  const SEM_ORDER = { Spring: 1, Summer: 2, Autumn: 3 };
  const semName = (s) => String(s || '').replace(/^(\d{4}) · Odd$/, '$1 Autumn').replace(/^(\d{4}) · Even$/, '$1 Spring')
    .replace(/^(\d{4}) · Summer$/, '$1 Summer');
  const semCell = (c) => (c && typeof c === 'object' ? Object.assign({}, c, { main: semName(c.main) }) : semName(c));
  const semRankOf = (row) => SEM_ORDER[(String(mainOf(row.cells[1])).match(/(Spring|Summer|Autumn)$/) || [])[1]] || 0;
  function teachingRows() {
    return [
      ...rowsOf('courses').map((r) => tag('course', r, [courseCell(r), courseType(r, 'course'), courseLevel(r), semCell(r.cells[1]), credits(r), r.cells[2], feedbackCell(r)])),
      ...rowsOf('labs').map((r) => tag('lab', r, [courseCell(r), courseType(r, 'lab'), courseLevel(r), semCell(r.cells[1]), credits(r), r.cells[2], feedbackCell(r)]))
    ].sort((a, b) => (b.from || 0) - (a.from || 0) || semRankOf(b) - semRankOf(a));
  }
  // Intern card (2026-11-20, user): interns get a card; the faculty can upload an image of it if they have one.
  // Under the intern's name: "Upload intern card" until there is one, then the card as a document link (rule 19 —
  // opens the viewer in a new tab) with × to remove it. Prototype: Upload takes a dummy file (no picker), session only.
  const INTERN_CARDS = new Set();
  function internCardHtml(name) {
    const n = esc(name);
    return INTERN_CARDS.has(name)
      ? `<p class="fsa-card-line">${MyIITB.UI.docLinkHtml('Intern card', 'intern.' + name)}<button type="button" class="fsa-card-x" data-intern-card="${n}" aria-label="Remove intern card of ${n}">×</button></p>`
      : `<p class="fsa-card-line"><button type="button" class="fsa-fb-link" data-intern-card="${n}">Upload intern card</button></p>`;
  }
  function guidanceRows() {
    const degKind = (d) => (/post\s*-?doc/i.test(d) ? 'postdoc' : /ph\.?d/i.test(d) ? 'phd' : /^(b\.?\s?tech|b\.?s|ug|dual|b\.?des)/i.test(d) ? 'ug' : 'pg');
    // An intern's institute is just its name, as the first meta line under the intern's name (2026-11-19, user —
    // replaces the Institute column; no Internal / External label). Students are IITB's own, so no line for them.
    // v7 gives no institute for external interns: "Institute not recorded" until the intern record asks for it.
    const instName = (src, name) => (/external/i.test(src) ? (name || 'Institute not recorded') : 'IIT Bombay');
    // Status carries the period: "Since Jul 2018" while ongoing (from the chip's own line), else from – to.
    const supStatus = (r) => {
      const st = r.cells[3] || {};
      const since = ((st.meta || [])[0] || '').replace(/^Since\s+/i, '');
      const line = /ongoing/i.test(mainOf(st)) && since ? 'Since ' + monYr(since)
        : `${r.from != null ? r.from : '—'} – ${r.to != null ? r.to : 'Present'}`;
      return { status: true, main: mainOf(st), meta: [line, ...(st.meta || []).slice(1)] };
    };
    // Programme and Role are columns (2026-11-19, user — were the reference line / meta); the roll number stays above
    // the name. Co-guide: the main guide's name sits under the role.
    const roleCell = (meta) => { const co = (meta || []).some((m) => /co-?guide/i.test(m));
      return co ? { main: 'Co-guide', meta: (meta || []).filter((m) => /^guide:/i.test(m)).map((m) => m.replace(/^Guide:\s*/i, 'Guide ')) } : 'Guide'; };
    const sup = rowsOf('student-supervision').map((r) => tag(degKind(mainOf(r.cells[1])), r,
      [{ main: r.cells[0].main, ref: r.cells[0].ref || '', meta: [] }, mainOf(r.cells[1]), roleCell(r.cells[0].meta), '—', r.cells[2], supStatus(r)]));
    const interns = rowsOf('interns').map((r) => tag('intern', r,
      [{ main: mainOf(r.cells[0]), ref: '', meta: [instName(mainOf(r.cells[1]), r.institute)], extra: internCardHtml(mainOf(r.cells[0])) },
        'Intern', 'Guide', { stack: r.cells[0].meta || [] }, '—',
        { status: true, main: r.to != null && r.to < CURRENT_YEAR ? 'Completed' : 'Ongoing', meta: [periodLine(r.cells[2], r.cells[3])] }]));
    return newestFirst([...sup, ...interns]);
  }
  function projectRows() {
    return newestFirst([
      ...rowsOf('sponsored-projects').map((r) => tag('sponsored', r, projectCells(r, 'Sponsored'))),
      ...rowsOf('consultancy-projects').map((r) => tag('consultancy', r, projectCells(r, 'Consultancy')))
    ]);
  }
  // Project · Role · Agency or client · Amount · Period · Status (2026-11-20, user: the period is its own column again,
  // right-aligned like every Period column; grant type and investigators stay as meta).
  function projectCells(r, kind) {
    const p = r.cells[3] || {};
    const [a, b] = p.lines || [p.main];
    // Role (PI / Co-PI) is a column (2026-11-19, user); the project type stays on the reference line (meta).
    const c0 = withRef(r.cells[0], kind);
    const first = (c0.meta || [])[0] || '';
    const role = (first.match(/^(Co-PI|PI)\b/) || [])[1] || '—';
    const rest = first.replace(/^(Co-PI|PI)\s*(·\s*)?/, '');
    const meta = [rest, ...(c0.meta || []).slice(1)].filter(Boolean);
    const period = { mono: true, lines: [monYr(mainOf(a)) || '—', b && mainOf(b) && mainOf(b) !== '—' ? monYr(mainOf(b)) : 'Present'] };
    const st = r.cells[4] || {};
    return [Object.assign({}, c0, { meta }), role, r.cells[1], r.cells[2], period, { status: true, main: mainOf(st), meta: st.meta || [] }];
  }
  // Title · Authors · Source (volume / pages under it) · Year · Citations · Status.
  // Awards: government bodies → Government; institutes, universities and national academies → Academic;
  // societies, conferences, industry → Professional. Newest first.
  function awardRows() {
    const kindOf = (by) => (/govt|government|ministry|dept\.? of|department of|csir|dst\b|serb|icmr|drdo/i.test(by) ? 'government'
      : /iit|institute of tech|university|academy|acad\.|insa|inae|nasi|ias\b/i.test(by) ? 'academic' : 'professional');
    const label = { academic: 'Academic', professional: 'Professional', government: 'Government' };
    return newestFirst(rowsOf('awards-and-recognitions').map((r) => { const k = kindOf(mainOf(r.cells[1]) || '');
      return tag(k, r, [r.cells[0], label[k], r.cells[1], r.cells[2]]); }));
  }
  // Academic record: the class (Distinction, First class…) is a column; ASC often doesn't hold it.
  function academicRows() {
    return rowsOf('academic-record').map((r) => { const m = r.cells[0].meta || [];
      return Object.assign({}, r, { cells: [Object.assign({}, r.cells[0], { meta: [] }), m[0] || '—', r.cells[1], r.cells[2], r.cells[3]] }); });
  }
  // Invited talks: Talk · Type · Event · Place · Date (type was the reference line, place the meta).
  function talkRows() {
    return rowsOf('invited-talks').map((r) => { const t = r.cells[0], ev = r.cells[1] || {};
      return Object.assign({}, r, { cells: [{ main: mainOf(t), ref: '', meta: [] }, (t && t.ref) || '—',
        mainOf(ev) || '—', ((ev && ev.meta) || [])[0] || '—', r.cells[2]] }); });
  }
  // Commercialisation: Name · Type · Role · With · Revenue or equity · Year. Type and the faculty's own role were the
  // reference line / meta; the other investigators and the startup's stage stay as meta.
  function commercialRows() {
    const me = (fv('Full name') || 'Sharad Bhartiya').toLowerCase();
    return rowsOf('commercialisation').map((r) => {
      const c = r.cells[0] || {};
      const [type, sRole] = (c.ref || '').split(' · ');
      let role = sRole || '—';
      let meta = c.meta || [];
      if (!sRole && meta[0]) {
        const people = meta[0].split(/,\s*/);
        const mine = people.find((p) => p.toLowerCase().startsWith(me));
        if (mine) { role = (mine.match(/\(([^)]+)\)/) || [])[1] || '—'; meta = [people.filter((p) => p !== mine).join(', '), ...meta.slice(1)].filter(Boolean); }
      }
      const typeLabel = /startup/i.test(type) ? 'Startup' : /licens/i.test(type) ? 'Licensing' : 'Technology transfer';
      return Object.assign({}, r, { cells: [{ main: c.main, ref: '', meta }, typeLabel, role, r.cells[1], r.cells[2], r.cells[3]] });
    });
  }
  // Products developed (2026-12-02, user): products + commercialisation in one table.
  // Product · Type · Role · With · Phase · Revenue or equity · Year.
  // Not commercialised = the v7 Products Developed rows (With = target industry; associated IP and status go under the
  // name). Commercialised = the IRCC rows (transfers, licences, startups). Where one product sits in both v7 tables it
  // shows once, as the commercialised row carrying the product's details (PRODUCT_DEAL: deal name -> product name).
  const PRODUCT_DEAL = { 'APC software module': 'APC Software Suite', 'Biosensor kit IP': 'Portable Biosensor Kit' };
  function productRows() {
    const NONE = '—';
    const products = rowsOf('products-developed');
    const byName = (n) => products.find((p) => mainOf(p.cells[0]) === n);
    const merged = new Set(Object.values(PRODUCT_DEAL));
    const productMeta = (p) => [...((p.cells[0] || {}).meta || []).slice(0, 1), p.cells[3], mainOf(p.cells[4])].filter((x) => x && x !== NONE);
    const phaseOf = (p) => (p ? p.cells[2] : NONE);
    const out = commercialRows().map((r, i) => {
      const raw = rowsOf('commercialisation')[i];
      const [name, type, role, withCell, money, year] = r.cells;
      if (type === 'Startup') {
        // Startup: the startup is the product; its line of work and stage go under the name, stage = phase.
        const meta = (raw.cells[0].meta || []);
        const stage = (meta[0] || '').split(' · ')[1] || NONE;
        return tag('comm', r, [{ main: name.main, ref: '', meta: [mainOf(withCell), ...meta.slice(1)].filter(Boolean) }, type, role, NONE, stage, money, year]);
      }
      const p = byName(PRODUCT_DEAL[name.main]);
      const cell = p ? { main: mainOf(p.cells[0]), ref: '', meta: [...productMeta(p), ...(name.meta || [])] } : name;
      return tag('comm', r, [cell, type, role, withCell, p ? phaseOf(p) : NONE, money, year]);
    });
    products.filter((p) => !merged.has(mainOf(p.cells[0]))).forEach((p) => {
      const c = p.cells[0] || {};
      out.push(tag('notcomm', p, [{ main: c.main, ref: '', meta: productMeta(p) }, 'Product', c.ref || NONE, p.cells[1] || NONE,
        phaseOf(p), NONE, p.from != null ? { mono: true, main: String(p.from) } : NONE]));
    });
    return newestFirst(out);
  }
  // On screen publications stay together, newest first (2026-11-19, user). The priority order from the FSA
  // interviews — journals, conference papers, books, chapters, the rest, each its own list, "journal and conference
  // cannot mix" — is for the CV export (Your CV › Export), not this table. PUB_ORDER is kept for that export.
  // (Computer science weighs conferences higher — not handled yet.)
  const PUB_ORDER = ['journal', 'conference', 'book', 'chapter', 'other'];
  function publicationRows() {
    const kindOf = (t) => (/journal/i.test(t) ? 'journal' : /conference/i.test(t) ? 'conference' : /chapter/i.test(t) ? 'chapter'
      : /book|monograph/i.test(t) ? 'book' : 'other');
    return newestFirst(publicationRowsRaw(kindOf));
  }
  function publicationRowsRaw(kindOf) {
    return rowsOf('publications').map((r) => {
      const meta = r.cells[0].meta || [];
      const cite = meta.find((m) => /citation/i.test(m));
      const vol = meta.filter((m) => /^(vol|pp|issue)/i.test(m));
      const rest = meta.filter((m) => m !== cite && !vol.includes(m));
      // Figma Drona template 1112:1677 (2026-11-20, user): source id above, title, then the venue + the paper type as
      // a teal tag on the meta line. No Source column; volume / issue / pages sit in the venue's tooltip.
      const refParts = (r.cells[0].ref || '').split(' · ');
      const type = refParts[0] || '';
      const venue = mainOf(r.cells[2]);
      return tag(kindOf(type), r, [
        Object.assign({}, r.cells[0], { ref: refParts.slice(1).join(' · '), meta: rest,
          tagLine: { text: venue && venue !== '—' ? venue : '', title: [venue].concat(vol).filter(Boolean).join(' · '),
            tag: type ? type.charAt(0) + type.slice(1).toLowerCase() : '' } }),
        r.cells[1], r.cells[3],
        { num: true, main: cite ? (cite.match(/\d[\d,]*/) || ['—'])[0] : '—' }, r.cells[4]]);
    });
  }
  function serviceRows() {
    const level = (s) => (/depart|engg\.?$|engineering$/i.test(s || '') ? 'dept' : /institute|iit bombay|iitb/i.test(s || '') ? 'inst' : 'outside');
    const out = [];
    rowsOf('administrative-positions').forEach((r) => out.push(tag(level(r.cells[0].ref), r,
      [withRef(r.cells[0], 'Administrative position'), mainOf(r.cells[1]) === '—' ? 'IIT Bombay' : r.cells[1], span(r.cells[2], r.cells[3])])));
    rowsOf('committees').forEach((r) => out.push(tag(level(r.cells[0].ref), r,
      [{ main: r.cells[0].main, ref: 'Committee · ' + mainOf(r.cells[1]), meta: [] }, r.cells[0].meta[0] || r.cells[0].ref || '—', span(r.cells[2], r.cells[3])])));
    rowsOf('confidential-operations').forEach((r) => out.push(tag('inst', r,
      [{ main: r.cells[0].main, ref: 'Confidential operation', meta: r.cells[0].meta || [] }, r.cells[0].ref || '—', r.cells[2]])));
    // Warden work is institutional (2026-11-19, user), even when it is listed under student support.
    rowsOf('faculty-advising-and-student-support').forEach((r) => out.push(tag(/warden|hostel/i.test(mainOf(r.cells[0])) ? 'inst' : 'dept', r,
      [{ main: mainOf(r.cells[0]), ref: 'Faculty advising', meta: [mainOf(r.cells[1])].filter(Boolean) }, fv('Academic unit') || 'Department', span(r.cells[2], r.cells[3])])));
    rowsOf('editorial-boards').forEach((r) => out.push(tag('outside', r,
      [{ main: mainOf(r.cells[0]), ref: 'Editorial', meta: [] }, r.cells[1], span(r.cells[2], r.cells[3])])));
    rowsOf('associations-with-other-organisations').forEach((r) => out.push(tag(level(mainOf(r.cells[1])), r,
      [withRef(r.cells[0], 'Association'), r.cells[1], span(r.cells[2], r.cells[3])])));
    rowsOf('honorary-work').forEach((r) => out.push(tag('outside', r,
      [{ main: mainOf(r.cells[0]), ref: 'Honorary', meta: [] }, r.cells[1], span(r.cells[2], r.cells[3])])));
    // Latest on top (2026-11-19, user): by start month, not just the year; a year-only date counts as January;
    // on the same start, the one still running first.
    const startOf = (row) => {
      const c = row.cells[row.cells.length - 1];   // Period is the last column
      const s = String(c && c.lines ? c.lines[0] : mainOf(c) || '');
      const t = Date.parse(/^\d{4}$/.test(s) ? `1 Jan ${s}` : /^\d/.test(s) ? s : `1 ${s}`);
      return isNaN(t) ? (row.from ? Date.parse(`1 Jan ${row.from}`) : 0) : t;
    };
    const running = (row) => { const p = row.cells[row.cells.length - 1]; return p && p.lines && /present|—/i.test(p.lines[1]) ? 1 : 0; };
    // Type and Level are columns (2026-11-19, user): the type was the start of the reference line, the level is the
    // row's chip. What is left of the reference line (e.g. "Member") stays above the role; level words drop off it.
    const TYPE = [[/^Administrative position/, 'Administrative post'], [/^Committee/, 'Committee'], [/^Confidential/, 'Confidential operation'],
      [/^Faculty advising/, 'Faculty advising'], [/^Editorial/, 'Editorial'], [/^Association/, 'Associate faculty'], [/^Honorary/, 'Honorary']];
    const LEVEL = { inst: 'Institutional', dept: 'Departmental', outside: 'Outside IIT' };
    out.forEach((row) => {
      const c = row.cells[0] || {};
      const parts = (c.ref || '').split(' · ');
      const hit = TYPE.find(([re]) => re.test(parts[0]));
      const ref = (hit ? parts.slice(1) : parts).filter((p) => !/^(Institute|Department)( \(IITB\))?$/.test(p)).join(' · ');
      row.cells = [Object.assign({}, c, { ref }), hit ? hit[1] : '—', row.cells[1], LEVEL[row.kind] || '—', row.cells[2]];
    });
    return out.sort((a, b) => startOf(b) - startOf(a) || running(b) - running(a));
  }
  function outreachRows() {
    const eoKind = (t) => (/nptel|mooc/i.test(t || '') ? 'online' : /talk|other/i.test(t || '') ? 'other' : 'cep');
    const out = [];
    // Programme or activity · With or where · Participants · Revenue (was a meta line) · Dates.
    const NONE = { num: true, main: '—' };
    rowsOf('educational-outreach').forEach((r) => {
      const meta = r.cells[0].meta || [];
      const rev = meta.find((m) => /^revenue/i.test(m));
      out.push(tag(eoKind(mainOf(r.cells[1])), r,
        [{ main: r.cells[0].main, ref: mainOf(r.cells[1]) || 'Programme', meta: meta.filter((m) => m !== rev) }, r.cells[0].ref || '—', r.cells[2],
          rev ? { num: true, main: rev.replace(/^revenue\s*/i, '') } : NONE, r.cells[3]]));
    });
    rowsOf('community-services').forEach((r) => {
      const meta = r.cells[0].meta || [];
      const n = (meta.find((m) => /students|people|participants/i.test(m)) || '').match(/\d[\d,]*/);
      out.push(tag('community', r, [{ main: r.cells[0].main, ref: 'Community service', meta: meta.filter((m) => !/students|people|participants/i.test(m)) },
        r.cells[1], { num: true, main: n ? n[0] : '—' }, NONE, r.cells[2]]));
    });
    rowsOf('events-organised').forEach((r) => out.push(tag('event', r,
      [{ main: r.cells[0].main, ref: 'Event · ' + (r.cells[0].ref || ''), meta: [mainOf(r.cells[1])].filter(Boolean) },
        (r.cells[0].meta || [])[0] || '—', NONE, NONE, r.cells[2]])));
    return newestFirst(out);
  }
  // Professional experience + IITB promotion history in one table: the promotion's order no. sits under the position.
  // Sabbatical and lien (2026-11-19, user) are rows in the work history with a FIXED tag under the position —
  // they come from IITB's service record (SAP Portal, read-only in v7), so the faculty can't add or remove them.
  // Sabbatical = still IITB staff, on leave to work elsewhere; On lien = a job elsewhere while IITB holds the post.
  // Rows from v7's "Sabbatical / Lien History" (pa-sabbatical): "<position> — <organisation>".
  const SERVICE_TAGS = { sabbatical: 'Sabbatical', lien: 'On lien' };
  // Sample rows (2026-12-10): the place names were Sharad's; now generic, since Anirudha Joshi's service record is not public.
  const SERVICE_ROWS = [
    { from: 2015, to: 2016, service: 'sabbatical', cells: ['A university abroad', 'Research visit', { mono: true, main: '01 Jul 2015' }, { mono: true, main: '30 Jun 2016' }] },
    { from: 2019, to: 2021, service: 'lien', cells: ['A national research laboratory', 'Deputation', { mono: true, main: '01 Aug 2019' }, { mono: true, main: '31 Jul 2021' }] },
    { from: 2017, to: 2017, service: 'sabbatical', cells: ['A design school abroad', 'Visiting Professor', { mono: true, main: '01 Jan 2017' }, { mono: true, main: '30 Jun 2017' }] }
  ];
  // Days where the date comes from a record that has one (2026-11-19, user): promotion orders and the SAP
  // sabbatical / lien dates carry "01 Oct 2012"; what the faculty typed stays "Oct 2012".
  const promoDay = (promos, s) => { const hit = promos.map((p) => mainOf(p.cells[1])).find((d) => d.slice(3) === s); return hit || s; };
  function experienceRows() {
    const promos = rowsOf('iitb-promotion-history');
    const rows = rowsOf('professional-experience').concat(SERVICE_ROWS).map((r) => {
      const iitb = /iit bombay/i.test(mainOf(r.cells[0]));
      const p = iitb && promos.find((x) => mainOf(x.cells[0]) === mainOf(r.cells[1]));
      // From / To are one Period column (2026-11-19, user): start over end, stacked in mono.
      let pos = p ? { main: mainOf(r.cells[1]), ref: 'Promotion', meta: ['Order ' + mainOf(p.cells[2])] } : r.cells[1];
      if (r.service) pos = { main: mainOf(r.cells[1]), extra: `<span class="fsa-fixed-tag">${esc(SERVICE_TAGS[r.service])}</span>` };
      const day = (c) => (iitb ? promoDay(promos, mainOf(c)) : c);
      return Object.assign({}, r, { iitb, cells: [r.cells[0], pos, span(p ? p.cells[1] : day(r.cells[2]), day(r.cells[3]))] });
    });
    promos.forEach((p) => {   // a promotion with no matching experience row still shows
      if (!rows.some((r) => mainOf(r.cells[1]) === mainOf(p.cells[0]))) {
        rows.push({ promoOnly: true, iitb: true, cells: ['IIT Bombay', { main: mainOf(p.cells[0]), ref: 'Promotion', meta: ['Order ' + mainOf(p.cells[2])] }, span(p.cells[1], null)] });
      }
    });
    // Newest first by start date; a promotion-only row ends where the next (newer) position starts.
    const start = (r) => { const s = r.cells[2].lines[0]; const t = Date.parse(/^\d/.test(s) ? s : '1 ' + s); return isNaN(t) ? 0 : t; };
    rows.sort((a, b) => start(b) - start(a));
    // (the next IITB position — a sabbatical or lien in between doesn't end it)
    rows.forEach((r, i) => {
      const next = rows.slice(0, i).reverse().find((x) => x.iitb && !x.service);
      if (r.promoOnly && next) r.cells[2] = { mono: true, lines: [r.cells[2].lines[0], next.cells[2].lines[0]] };
    });
    return rows;
  }

  // Chip filters: block id -> Set of chip keys switched on (all on by default).
  const FILTER = {};
  const chipsOn = (b) => FILTER[slug(b.title)] || (FILTER[slug(b.title)] = new Set(b.chips.map((c) => c.key)));

  // ── Manual entry (2026-11-19, user): a table whose line says "entered manually" keeps its top row as an inline
  // add row — one box per column, the type picked in the first cell on tables with chips, Add (or Enter) puts the
  // record in the table. Value = which chip types can be added by hand (null = the table has no chips).
  const MANUAL = {
    'students-guided': ['intern'],          // only external interns — the rest comes from ASC
    'publications': ['journal', 'conference', 'book', 'chapter', 'other'],
    'invited-talks': null,
    'translation': ['notcomm'],      // commercialised records come from IRCC
    'all-services': ['inst', 'dept', 'outside'],
    'all-outreach': ['cep', 'online', 'community', 'event', 'other'],
    'awards-and-recognitions': ['academic', 'professional', 'government']
  };
  const ADDED = {};                                  // block id -> rows added by hand this session
  const AMOUNT_COLS = ['Amount', 'Revenue', 'Revenue or equity'];
  const DATE_COLS = ['Year', 'Date', 'Dates', 'Period', 'Semester', 'Filed', 'Established'];
  function addRowHtml(b) {
    const id = slug(b.title);
    const kinds = MANUAL[id];
    const typePick = kinds && kinds.length > 1
      ? `<select class="field-input fsa-inline-input fsa-add-type" data-add-type aria-label="Type">${kinds.map((k) =>
        `<option value="${k}">${esc(b.chips.find((c) => c.key === k).label)}</option>`).join('')}</select>` : '';
    const noun = id === 'translation' ? 'product'
      : kinds && kinds.length === 1 ? b.chips.find((c) => c.key === kinds[0]).label.replace(/s$/, '').toLowerCase() : '';
    const cells = b.cols.map((col, i) => {
      if (col === 'Status') return '<td class="col-status"></td>';
      const ph = i === 0 ? `Add ${noun ? (/^[aeiou]/.test(noun) ? 'an ' : 'a ') + noun : col.toLowerCase()}` : DATE_COLS.includes(col) ? (col === 'Period' ? 'Jul 2024 – Present' : 'Year') : col;
      const input = `<input class="field-input fsa-inline-input${i === 0 ? ' is-main' : ''}" type="text" data-add-cell="${i}" placeholder="${esc(ph)}" aria-label="${esc(col)}">`;
      const last = i === b.cols.length - 1 || (i === b.cols.length - 2 && b.cols[b.cols.length - 1] === 'Status');
      return `<td${i === 0 ? ' class="fsa-add-first"' : ''}>${i === 0 ? typePick : ''}${last
        ? `<div class="fsa-add-last">${input}<button type="button" class="btn-accept fsa-approve" data-add="${id}">Add</button></div>` : input}</td>`;
    }).join('');
    return `<tr class="fsa-add-row" data-add-row="${id}">${cells}</tr>`;
  }
  function addManual(id) {
    const b = blockById(id);
    const tr = document.querySelector(`[data-add-row="${id}"]`);
    if (!b || !tr) return;
    const val = (i) => { const el = tr.querySelector(`[data-add-cell="${i}"]`); return el ? el.value.trim() : ''; };
    const first = tr.querySelector('[data-add-cell="0"]');
    if (!val(0)) { first.focus(); return; }
    const kinds = MANUAL[id];
    const pick = tr.querySelector('[data-add-type]');
    const kind = kinds ? (pick ? pick.value : kinds[0]) : undefined;
    const label = kind ? b.chips.find((c) => c.key === kind).label.replace(/s$/, '') : '';
    const cells = b.cols.map((col, i) => {
      const v = val(i);
      if (i === 0) return id === 'students-guided' ? { main: v, ref: '', meta: [] }
        : id === 'publications' ? { main: v, ref: '', meta: [], tagLine: { text: '', tag: label.charAt(0) + label.slice(1).toLowerCase() } }
        : { main: v, ref: id === 'translation' ? '' : label, meta: [] };   // Programme is its own column there
      if (col === 'Status') return { status: true, main: 'Added by you', meta: [] };
      if (!v && id === 'translation' && col === 'Type') return 'Product';
      if (!v) return '—';
      if (col === 'Period') { const [a, z] = v.split(/\s+[–-]\s+/); return { mono: true, lines: [a, z || 'Present'] }; }
      if (DATE_COLS.includes(col)) return { mono: true, main: v };
      if (CENTER_COLS.includes(col) || AMOUNT_COLS.includes(col)) return { num: true, main: v };
      return v;
    });
    // The record's year = the first year typed in any box, else this year.
    const typed = [...tr.querySelectorAll('input')].map((x) => x.value).join(' ');
    const year = Number((typed.match(/\b(19|20)\d{2}\b/) || [CURRENT_YEAR])[0]);
    (ADDED[id] = ADDED[id] || []).unshift({ from: year, to: year, kind, added: true, cells });
    if (kind) chipsOn(b).add(kind);                  // so the new record is visible
    if (year !== CURRENT_YEAR && !b.noToggle) MODE[id] = 'all';
    refreshBlock(id);
    const again = document.querySelector(`[data-add-row="${id}"] [data-add-cell="0"]`);
    if (again) again.focus();
  }

  function modeRows(b) {
    const id = slug(b.title);
    // A hand-added intern gets the intern-card line too, rebuilt each time so an upload shows.
    const added = (ADDED[id] || []).map((r) => (r.kind === 'intern' ? Object.assign({}, r, { cells: [Object.assign({}, r.cells[0], { extra: internCardHtml(r.cells[0].main) }), ...r.cells.slice(1)] }) : r));
    const all = added.concat(b.rowsFn ? b.rowsFn() : (DATA[id] || []));
    return b.noToggle || modeOf(id) === 'all' ? all : all.filter(inYear);
  }
  function blockRows(b) {
    const rows = modeRows(b);
    if (!b.chips) return rows;
    const on = chipsOn(b);
    return rows.filter((r) => on.has(r.kind));
  }

  function chipsHtml(b) {
    if (!b.chips) return '';
    const rows = modeRows(b);
    const on = chipsOn(b);
    return `<div class="fsa-chips" role="group" aria-label="Show these types">${b.chips.map((c) => {
      const n = rows.filter((r) => r.kind === c.key).length;
      return `<label class="fsa-chip${n ? '' : ' is-empty'}"><input type="checkbox" data-chip="${c.key}"${on.has(c.key) ? ' checked' : ''}>${esc(c.label)}<span class="fsa-chip-count">${n}</span></label>`;
    }).join('')}</div>`;
  }

  // Pages (user, 10 Dec; UI-63): a table with more than 25 rows shows 25 at a time, with a bar under it —
  // "1–25 of 98", Rows per page 25 / 50 / 100 / All, Previous · page numbers · Next. Chips, Current year / Overall
  // and a jump from the Profile go back to page 1. Rows per page stays per table until the tab closes.
  // Download still saves every row the filters show.
  const PAGE_MIN = 25;
  const PAGE_SIZES = [25, 50, 100, 0];   // 0 = All
  const PAGE = {};
  const SIZE_KEY = 'fsa_page_sizes';
  const SIZES = (() => { try { return JSON.parse(sessionStorage.getItem(SIZE_KEY)) || {}; } catch (e) { return {}; } })();
  const sizeOf = (id) => (id in SIZES ? SIZES[id] : PAGE_MIN);
  function setPageSize(id, size) {
    SIZES[id] = size;
    try { sessionStorage.setItem(SIZE_KEY, JSON.stringify(SIZES)); } catch (e) { /* private mode: keep it for this page */ }
    PAGE[id] = 1;
  }
  function pageNumbers(page, pages) {   // all of them up to 7; else 1 … around the current one … last
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const out = [1];
    const lo = Math.max(2, Math.min(page - 1, pages - 4));
    const hi = Math.min(pages - 1, Math.max(page + 1, 5));
    if (lo > 2) out.push('…');
    for (let i = lo; i <= hi; i++) out.push(i);
    if (hi < pages - 1) out.push('…');
    out.push(pages);
    return out;
  }
  function pagerHtml(id, page, pages, total, size) {
    const first = size ? (page - 1) * size + 1 : 1;
    const last = size ? Math.min(page * size, total) : total;
    const opts = PAGE_SIZES.map((n) => `<option value="${n}"${n === size ? ' selected' : ''}>${n || 'All'}</option>`).join('');
    const nums = pages > 1 ? pageNumbers(page, pages).map((n) => (n === '…'
      ? '<span class="table-pager-gap" aria-hidden="true">…</span>'
      : `<button type="button" class="table-pager-btn${n === page ? ' is-current' : ''}" data-page-go="${n}"${n === page ? ' aria-current="page"' : ''} aria-label="Page ${n}">${n}</button>`)).join('') : '';
    const step = (to, label, off) => `<button type="button" class="table-pager-btn" data-page-go="${to}"${off ? ' disabled' : ''}>${label}</button>`;
    return `<div class="table-pager" data-pager="${id}">
      <p class="table-pager-info">${first}–${last} of ${total}</p>
      <label class="table-pager-size">Rows per page <select class="field-select" data-page-size>${opts}</select></label>
      ${pages > 1 ? `<nav class="table-pager-pages" aria-label="Pages">${step(page - 1, '‹ Previous', page === 1)}${nums}${step(page + 1, 'Next ›', page === pages)}</nav>` : ''}
    </div>`;
  }

  function blockTableHtml(b) {
    const id = slug(b.title);
    let rows = blockRows(b);
    const base = b.rowsFn ? b.rowsFn() : (DATA[id] || []);
    const msg = !base.length ? 'No records yet.'
      : !modeRows(b).length ? 'Nothing in ' + CURRENT_YEAR + '. Switch to Overall to see earlier records.'
      : 'Nothing of the ticked types. Tick another type above.';
    let pager = '';
    if (rows.length > PAGE_MIN) {
      const size = sizeOf(id);
      const pages = size ? Math.ceil(rows.length / size) : 1;
      const page = Math.min(Math.max(PAGE[id] || 1, 1), pages);
      PAGE[id] = page;
      pager = pagerHtml(id, page, pages, rows.length, size);
      if (size) rows = rows.slice((page - 1) * size, page * size);
    }
    const html = tableHtml(b.cols, rows, msg);
    return (id in MANUAL ? html.replace('<tbody>', '<tbody>' + addRowHtml(b)) : html) + pager;
  }

  // ── Profile card (format agreed in Oct 2026, rounds 7–8; restored 2026-11-17 with v7's field names) ─────────
  // Top tier: photo with profile-link icons under it · name, designation · unit, specialization, address and only
  // the "Faculty since" / "<post> since" tags · campus IDs column (same width as contact) · contact column.
  // Bottom tier: 5 equal label-over-value columns, always Overall, live counts that jump to their tables.
  // One pencil opens every field as an input; tick / Enter saves, Esc discards.
  const profileVal = (id, label) => {
    const r = (DATA[id] || []).find((x) => x.cells[0] === label);
    const v = r ? (typeof r.cells[1] === 'object' ? r.cells[1].main : r.cells[1]) : '';
    return v && v !== '—' ? v : '';
  };
  // Who changes what (LIST-30, user 11 Dec; field catalog v1.5 + v7): every field has one home. 'you' = the portal is
  // its home, he edits it here. Every other field is a copy read from its home: read-only here; `crq` = he can ask that
  // office for a correction (the office fixes its own record, the next sync brings it here).
  const OWNER = {
    'Full name': 'ASC', 'Date of birth': 'ASC', 'Employee ID (SAP)': 'ASC', 'Employee ID (legacy)': 'ASC', 'Institutional email': 'ASC',
    'Phone': 'ASC', 'Present post': 'ASC', 'Academic unit': 'ASC', 'Date of joining IIT Bombay': 'ASC', 'Present residential address': 'ASC',
    'Date of joining the present post': 'IITB Admin Office', 'Scopus Author ID': 'Dean FA Office', 'LDAP ID': 'Computer Centre',
    'Area of specialization': 'you', 'Department email': 'you', 'Personal email': 'you', 'Website': 'you'
  };
  const CRQ_OWNERS = ['ASC', 'IITB Admin Office'];
  // IDs stay as they are — no edit, no flag (user, 11 Dec): SAP and legacy here; LDAP and Scopus have no route anyway.
  const FIXED_IDS = ['Employee ID (SAP)', 'Employee ID (legacy)'];
  const OWNER_NOTE = {
    ASC: 'ASC', 'IITB Admin Office': 'IITB Admin Office · from your promotion record',
    'Dean FA Office': 'Dean FA Office and Library · write to the Dean FA Office to change it', 'Computer Centre': 'Computer Centre · your sign-in ID'
  };
  const FIELDS = [
    'Full name', 'Date of birth', 'Employee ID (SAP)', 'Employee ID (legacy)', 'LDAP ID', 'Institutional email', 'Phone',
    'Present post', 'Academic unit', 'Date of joining IIT Bombay', 'Date of joining the present post', 'Present residential address',
    'Scopus Author ID', 'Area of specialization', 'Department email', 'Personal email', 'Website'
  ].map((l) => [l, profileVal('personal-details', l) || profileVal('scopus-google-scholar-and-orcid', l)]);
  const isMine = (label) => OWNER[label] === 'you';

  // Profile links (user, 11 Dec): he chooses which show — a design professor may give Behance and YouTube, a computer
  // scientist ORCID, Google Scholar and DBLP. One list, at most 5, shown in his order under the Scopus ID.
  // [key, label, sprite icon, href from the value, shows the value as an ID (not an address)]
  const LINK_MAX = 5;
  const SITES = [
    ['orcid', 'ORCID', 'link', (v) => `https://orcid.org/${encodeURIComponent(v.replace(/^https?:\/\/orcid\.org\//i, ''))}`, true],
    ['scholar', 'Google Scholar', 'scholar'], ['dblp', 'DBLP', 'link'], ['youtube', 'YouTube', 'youtube'], ['behance', 'Behance', 'behance'],
    ['linkedin', 'LinkedIn', 'linkedin'], ['github', 'GitHub', 'github'], ['x', 'X', 'twitter'], ['instagram', 'Instagram', 'instagram'],
    ['other', 'Other', 'link']
  ];
  const siteOf = (key) => SITES.find((s) => s[0] === key) || SITES[SITES.length - 1];
  const linkHref = (l) => { const s = siteOf(l.site); return s[3] ? s[3](l.value) : (/^(https?:)/i.test(l.value) ? l.value : `https://${l.value}`); };
  const linkLabel = (l) => (l.site === 'other' ? String(linkHref(l)).replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0] : siteOf(l.site)[1]);
  let LINKS = [['orcid', 'ORCID iD'], ['scholar', 'Google Scholar'], ['dblp', 'DBLP']]
    .map(([site, l]) => ({ site, value: profileVal('scopus-google-scholar-and-orcid', l) })).filter((l) => l.value);
  const linkOf = (site) => (LINKS.find((l) => l.site === site) || {}).value || '';

  // His saved edits, links and correction requests live in localStorage (like the plans, LIST-23); the sample is underneath.
  const PROFILE_KEY = 'myiitb_v3_fsa_profile';
  const profStore = () => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) || {}; } catch (e) { return {}; } };
  const profSave = (patch) => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(Object.assign(profStore(), patch))); } catch (e) { /* private window */ } };
  (() => {
    const st = profStore();
    Object.entries(st.fields || {}).forEach(([l, v]) => { const f = FIELDS.find(([x]) => x === l); if (f) f[1] = v; });
    if (Array.isArray(st.links)) LINKS = st.links.slice(0, LINK_MAX);
  })();
  const corrections = () => profStore().corrections || [];
  const photoHtml = (cls, initials) => SAMPLE.photo
    ? `<div class="fsa-photo has-img${cls}"><img src="${esc(MyIITB.ROOT + SAMPLE.photo)}" alt="Profile photo of ${esc(fv('Full name'))}"></div>`
    : `<div class="fsa-photo${cls}" role="img" aria-label="Profile photo"><span>${esc(initials)}</span></div>`;
  const fv = (label) => { const hit = FIELDS.find(([l]) => l === label); return hit && hit[1] ? hit[1] : ''; };
  const WIDE_FIELDS = ['Present residential address', 'Area of specialization', 'Academic unit'];

  // Icon links under the photo — only the ones the faculty member has given.
  const PROFILE_LINKS = [
    ['Institutional email', 'mail', 'Email', (v) => `mailto:${v}`],
    ['Website', 'globe', 'Website'],
    ['Scopus Author ID', 'link', 'Scopus profile', (v) => `https://www.scopus.com/authid/detail.uri?authorId=${encodeURIComponent(v)}`]
  ];
  const asUrl = (v) => (/^(https?:|mailto:)/i.test(v) ? v : `https://${v}`);
  function profileLinksHtml() {
    const links = PROFILE_LINKS.map(([field, ic, label, toHref]) => {
      const v = fv(field);
      return v ? { ic, label, href: toHref ? toHref(v) : asUrl(v) } : null;
    }).filter(Boolean)
      .concat(LINKS.map((l) => ({ ic: siteOf(l.site)[2], label: linkLabel(l), href: linkHref(l) })));   // his chosen links
    if (!links.length) return '';
    return `<div class="fsa-profile-links">${links.map((l) => `<a class="fsa-profile-link" href="${esc(l.href)}" target="_blank" rel="noopener" title="${esc(l.label)}" aria-label="${esc(l.label)}">${icon(l.ic)}</a>`).join('')}</div>`;
  }

  const cellText = (c) => (c && typeof c === 'object' ? c.main : c) || '';
  function sinceTags() {
    const tags = [];
    if (fv('Date of joining IIT Bombay')) tags.push(`Faculty since ${fv('Date of joining IIT Bombay')}`);
    const post = fv('Present post');
    const promo = (DATA['iitb-promotion-history'] || []).find((r) => cellText(r.cells[0]) === post);
    const since = promo ? cellText(promo.cells[1]) : fv('Date of joining the present post');
    if (post && since) tags.push(`${post} since ${since}`);
    return tags;
  }

  function profileHeaderHtml() {
    const name = fv('Full name') || '—';
    const meta = [[fv('Present post'), fv('Academic unit')].filter(Boolean).join(' · '), fv('Area of specialization'), fv('Present residential address')].filter(Boolean);
    const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
    // Only the emails and research IDs the faculty actually has show (2026-11-20, user) — no "—" rows; a new one appears
    // once it's added. The two employee IDs (SAP, legacy) always show for now.
    const ALWAYS = ['Employee ID (SAP)', 'Employee ID (legacy)'];
    const has = (v) => v && v !== '—';
    const dl = (rows, cls) => `<dl class="fsa-profile-contact ${cls}">${rows.filter(([l, v]) => ALWAYS.includes(l) || has(v)).map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>`;
    return `
      <div class="fsa-profile-side">
        ${photoHtml('', initials)}
        ${profileLinksHtml()}
      </div>
      <div class="fsa-profile-main">
        <p class="fsa-profile-name">${esc(name)}</p>
        ${meta.map((m, i) => `<p class="fsa-profile-meta${i === 0 ? ' is-primary' : ''}">${esc(m)}</p>`).join('')}
        <div class="fsa-profile-tags">${sinceTags().map((t) => `<span class="fsa-tag">${esc(t)}</span>`).join('')}</div>
      </div>
      ${dl([['Employee ID (SAP)', fv('Employee ID (SAP)')], ['Employee ID (legacy)', fv('Employee ID (legacy)')], ['Scopus ID', fv('Scopus Author ID')], ['ORCID iD', linkOf('orcid')]], 'fsa-profile-ids')}
      ${dl([['Email', fv('Institutional email')], ['Department email', fv('Department email')], ['Personal email', fv('Personal email')], ['Phone', fv('Phone')]], 'fsa-profile-reach')}`;
  }

  // Profile cards (2026-12-02, user — replaces the 20 Nov set): six same-size cards in one row, no group headings.
  // Course feedback (the response rate is the big number) · PhD students · RDF · Publications · h-index · Active projects.
  // Students taught, New courses introduced and Interns hosted dropped ("not as useful to me as the others").
  // Counted live from the tables (h-index / i10 from v7), except the PLACEHOLDERS below and the per-course response
  // counts (fsaSampleData.js), flagged on the card until ASC / IRCC data comes in.
  const rowsOf = (id) => DATA[id] || [];
  const lakhCr = (n) => (!n ? "—" : n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);
  const DUMMY = { deptAvg: "4.1", instiAvg: "3.9", rdf: 840000, rdfThisYear: 210000, rdfAsOf: "20 Nov 2026" };
  // Anirudha Joshi's Scopus author page (Scopus ID 55437052100), read 10 Dec 2026 — the header shows these, not counts
  // from the sample tables. Scopus gives no i10-index.
  const SCOPUS = { docs: 103, citations: 868, hIndex: 16, i10: null, asOf: '10 Dec 2026' };
  // His Google Scholar profile (user AEqjoC0AAAAJ), figures sent by the user 10 Dec 2026 (Scholar blocks automated reads).
  // The header and the h-index card use these; Publications stays Scopus (Scholar gives no paper count).
  const SCHOLAR = { citations: 1479, hIndex: 19, i10: 42, since: 2021, citationsSince: 731, hIndexSince: 14, i10Since: 26, asOf: '10 Dec 2026' };
  function profileStats() {
    const pubs = rowsOf("publications");
    // Course feedback, last two years, courses with a score: share of students who answered (big) · mean score.
    const recent = rowsOf("courses").concat(rowsOf("labs")).filter((r) => (r.from || 0) >= CURRENT_YEAR - 2 && Number(cellText(r.cells[3])) > 0);
    const scores = recent.map((r) => Number(cellText(r.cells[3])));
    const own = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—";
    const asked = recent.filter((r) => r.responded != null).reduce((n, r) => n + (Number(cellText(r.cells[2])) || 0), 0);
    const answered = recent.reduce((n, r) => n + (r.responded || 0), 0);
    const rate = asked ? Math.round(answered / asked * 100) + "%" : "—";
    // PhD students: ongoing (big) · graduated · other programmes ongoing (zero parts dropped).
    const sup = rowsOf("student-supervision");
    const prog = (r) => cellText(r.cells[1]);
    const stat = (r) => cellText(r.cells[3]);
    const phdOn = sup.filter((r) => /PhD/i.test(prog(r)) && /Ongoing/i.test(stat(r))).length;
    const phdDone = sup.filter((r) => /PhD/i.test(prog(r)) && /Completed/i.test(stat(r))).length;
    const otherOn = sup.filter((r) => !/PhD/i.test(prog(r)) && /Ongoing/i.test(stat(r)));
    const otherSplit = Object.entries(otherOn.reduce((m, r) => { m[prog(r)] = (m[prog(r)] || 0) + 1; return m; }, {})).map(([k, n]) => `${k} ${n} ongoing`);
    // Active projects (status Ongoing): count (big) · sponsored / consultancy split.
    const ongoing = (id) => rowsOf(id).filter((r) => /Ongoing/i.test(cellText(r.cells[r.cells.length - 1]))).length;
    const sp = ongoing("sponsored-projects"), co = ongoing("consultancy-projects");
    const projSplit = [["Sponsored", sp], ["Consultancy", co]].filter(([, n]) => n).map(([l, n]) => `${l} ${n}`).join(" · ");
    // Publications by type, all years (zero types dropped).
    const pubType = (r) => { const t = (r.cells[0].ref || "").split(" · ")[0];
      return /^Journal/.test(t) ? "Journal" : /^Conference/.test(t) ? "Conference" : /Chapter/.test(t) ? "Chapter" : /Book|Monograph/.test(t) ? "Book" : "Other"; };
    const pubSplit = ["Journal", "Conference", "Book", "Chapter", "Other"].map((k) => [k, pubs.filter((r) => pubType(r) === k).length])
      .filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(" · ");
    // [group, tone, [[label, value, jump-to block, meta lines[], dummy?, hover]]]
    return [
      ["Teaching", "blue", [
        ["Students who gave feedback", rate, "courses", [`Score ${own} · Dept ${DUMMY.deptAvg} · Insti ${DUMMY.instiAvg}`], true,
          `${answered} of ${asked} students in your courses of the last 2 years have given feedback. Score = your average; Dept / Insti = all courses in your department / the institute over the same years.`]]],
      ["Guidance", "green", [
        ["PhD students", String(phdOn), "students-guided", [[phdDone ? `${phdDone} graduated` : "", ...otherSplit].filter(Boolean).join(" · ")], false,
          "PhD students you guide now. Graduated and other programmes are under it."]]],
      ["Funds", "amber", [
        ["RDF balance", lakhCr(DUMMY.rdf), null, [`${lakhCr(DUMMY.rdfThisYear)} credited this year`], true,
          `Total across all your RDF accounts as of ${DUMMY.rdfAsOf}; the line under it is what came in this year.`]]],
      ["Research", "teal", [
        ["Publications", String(pubs.length), "publications", [pubSplit]],
        ["h-index", String(SCHOLAR.hIndex), null, [`i10-index ${SCHOLAR.i10} · Google Scholar`], false,
          "Higher is better for both. h-index: h papers with at least h citations each. i10-index: papers with at least 10 citations."],
        ["Active projects", String(sp + co), "all-projects", [projSplit]]]]
    ];
  }

  function profileStatsHtml() {
    const card = ([label, value, to, meta, dummy, hover]) => {
      const metas = (Array.isArray(meta) ? meta : [meta]).filter(Boolean);
      const inner = `<span class="fsa-stat-value">${esc(value)}</span><span class="fsa-stat-label">${esc(label)}</span>${metas.map((m) => `<span class="fsa-stat-meta">${esc(m)}</span>`).join('')}${dummy ? '<span class="fsa-stat-ph">Placeholder</span>' : ''}`;
      const tipText = [hover, dummy ? 'Placeholder figures — the real ones need ASC / IRCC data.' : ''].filter(Boolean).join(' ');
      const tip = tipText ? ` title="${esc(tipText)}"` : '';
      return to ? `<a class="fsa-stat-card is-link${dummy ? ' is-dummy' : ''}" href="#${esc(to)}" data-goto="${esc(to)}"${tip}>${inner}</a>`
                : `<div class="fsa-stat-card${dummy ? ' is-dummy' : ''}"${tip}>${inner}</div>`;
    };
    return profileStats().flatMap(([, , items]) => items).map(card).join('');
  }

  // ── Profile home, draft 2026-12-08 (AJ 7 Dec + Jake 8 Dec — recordings/AJ on faculty portal home 2026-12-07 - notes.md).
  // Not a rule yet. Header in three parts: IITB info · research IDs and figures · leadership and translation (zeros
  // never shown; when that part is empty, the research figures move into it). Then two cards, each as wide as three of
  // the old six stat cards: a list (≤3 rows) on top and the totals under it as linked figures (round 3), no heading.
  // ?profile=old shows the 2 Dec six-card version for comparison.
  const OLD_PROFILE = /[?&]profile=old\b/.test(location.search);
  const sumRupees = (rows, i) => rows.reduce((n, r) => n + (Number(String(cellText(r.cells[i])).replace(/[^\d]/g, '')) || 0), 0);
  // A figure = big number over a small label. With `goto` it is a link to the table it counts (round 3, 10 Dec): the
  // number is the door, so a strip needs no "View all" — one View all under figures of different things was ambiguous.
  const fig = (value, label, title, goto) => {
    const tip = title ? ` title="${esc(title)}"` : '';
    return goto
      ? `<a class="fsa-fig is-link" href="#${esc(goto)}" data-goto="${esc(goto)}"${tip}><span class="fsa-fig-value">${esc(value)}</span><span class="fsa-fig-label">${esc(label)}</span></a>`   // label in link colour, underlined (AJ review 10 Dec) — no ›
      : `<div class="fsa-fig"${tip}><span class="fsa-fig-value">${esc(value)}</span><span class="fsa-fig-label">${esc(label)}</span></div>`;
  };
  // 10 Dec (Jake): research links and figures follow the SAP / Legacy / LDAP rule — label column, values start at the
  // same place (one grid, `researchHtml`). Links are teal (they are links); figures plain. Source of a figure on hover.
  function researchFigRows() {
    const sc = `From Scopus, ${SCOPUS.asOf}`;
    const gs = (since) => `From Google Scholar, ${SCHOLAR.asOf} · ${since} since ${SCHOLAR.since}`;
    // h-index, Citations, Publications, then a gap and the IDs (user, 10 Dec).
    // A figure shows only when its source is given (user, 11 Dec): Scholar figures need his Google Scholar link,
    // Publications needs a Scopus ID.
    const scholar = linkOf('scholar') ? [['h-index', String(SCHOLAR.hIndex), gs(SCHOLAR.hIndexSince)], ['Citations', SCHOLAR.citations.toLocaleString('en-IN'), gs(SCHOLAR.citationsSince)]] : [];
    return scholar.concat(fv('Scopus Author ID') ? [['Publications', SCOPUS.docs.toLocaleString('en-IN'), sc]] : [])   // i10-index dropped from the header (10 Dec, Jake)
      .map(([l, v, tip]) => `<dt title="${esc(tip)}">${esc(l)}</dt><dd title="${esc(tip)}">${esc(v)}</dd>`).join('');
  }
  function sundryCounts() {
    const ipr = rowsOf('ipr').map((r) => cellText(r.cells[1]));
    const comm = rowsOf('commercialisation').map((r) => r.cells[0].ref || '');
    const pubType = (re) => rowsOf('publications').filter((r) => re.test((r.cells[0].ref || '').split(' · ')[0])).length;
    return [
      // [label, count, the table it opens — header counts are links (user, 10 Dec)]
      ['Leadership positions now', rowsOf('administrative-positions').filter((r) => r.to == null).length, 'administrative-positions'],
      ['Patents', ipr.filter((t) => /patent/i.test(t)).length, 'ipr'],
      ['Copyrights', ipr.filter((t) => /copyright/i.test(t)).length, 'ipr'],
      ['Design registrations', ipr.filter((t) => /design/i.test(t)).length, 'ipr'],
      ['Trademarks', ipr.filter((t) => /trademark/i.test(t)).length, 'ipr'],
      ['Products developed', rowsOf('products-developed').length, 'products-developed'],
      ['Tech transfers and licences', comm.filter((t) => !/startup/i.test(t)).length, 'commercialisation'],
      ['Startups', comm.filter((t) => /startup/i.test(t)).length, 'commercialisation'],
      ['Books', pubType(/^(Book|Monograph)(?!.*Chapter)/i), 'publications'],
      ['Book chapters', pubType(/Chapter/i), 'publications']
    ].filter(([, n]) => n > 0);
  }
  // 10 Dec (Jake): profile links show their address, as X, LinkedIn and browsers do — no https:// and no www., the domain
  // first, the end cut with "…" at the column edge (Chromium URL display guidelines: keep the registrable domain, truncating
  // the end is harmless); the full address is in the link and on hover. Scopus ID and ORCID show the ID itself: people
  // quote them. The ORCID iD shows in full and sets the column's width; the addresses are cut where it ends (user, 10 Dec).
  const displayUrl = (u) => String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
  function researchLinkRows() {
    // Scopus ID (institute-loaded) when there is one, then only the links he chose, in his order (user, 11 Dec).
    // Website moved to the contact lines (user, 10 Dec). IDs (Scopus, ORCID) show in full; addresses are cut (markCutUrls).
    const sc = fv('Scopus Author ID');
    const L = (sc ? [['Scopus ID', sc, `https://www.scopus.com/authid/detail.uri?authorId=${encodeURIComponent(sc)}`, 'is-scopus']] : [])
      .concat(LINKS.map((l) => [linkLabel(l), siteOf(l.site)[4] ? l.value.replace(/^https?:\/\/orcid\.org\//i, '') : displayUrl(linkHref(l)), linkHref(l), siteOf(l.site)[4] ? 'is-id' : 'is-url']));
    const gap = researchFigRows() ? ' is-gap' : '';
    return L.map(([label, text, href, cls], k) => `<dt${k ? '' : ` class="${gap.trim()}"`}>${esc(label)}</dt><dd class="${cls}${k ? '' : gap}"><a href="${esc(href)}" target="_blank" rel="noopener" title="${esc(href)}">${esc(text)}</a></dd>`).join('');
  }
  const researchHtml = () => `<dl class="fsa-home-ids fsa-home-research">${researchFigRows()}${researchLinkRows()}</dl>`;
  // Round 2 (Jake, 8 Dec, "follow AJ on most"): no since line; IDs one per line; current roles by name; the sundry
  // counts only the highest few (SUNDRY_MAX); pencil beside the name. 10 Dec (Jake): research links and sundry counts
  // one per line — side by side they wrapped mid-item ("6 tech transfers and / licences").
  const SUNDRY_MAX = 4;
  function homeHeaderHtml() {
    const name = fv('Full name') || '—';
    const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
    const unit = (fv('Academic unit') || '').split(' · ')[0];
    const ids = [['SAP', fv('Employee ID (SAP)')], ['Legacy', fv('Employee ID (legacy)')], ['LDAP', fv('LDAP ID')]].filter(([, v]) => v);
    const reach = [fv('Institutional email'), fv('Phone')].filter(Boolean).map(esc);
    // Website under email and phone (user, 10 Dec), not with the research IDs.
    if (fv('Website')) reach.push(`<a class="fsa-home-site" href="${esc(asUrl(fv('Website')))}" target="_blank" rel="noopener" title="${esc(asUrl(fv('Website')))}">${esc(displayUrl(asUrl(fv('Website'))))}</a>`);
    // Third part: the translation counts in the IDs' label / value layout. No roles here at all (Jake, 10 Dec — the
    // leadership line came and went the same day); roles stay in their tables.
    const top = sundryCounts().filter(([l]) => !/^Leadership/.test(l)).sort((a, b) => b[1] - a[1]).slice(0, SUNDRY_MAX);
    // Past roles (user, 10 Dec): one plain list under the counts, ended roles only, newest first — headships,
    // society roles (no committee roles, user 10 Dec), each starting with "Former". Active roles stay out of the header.
    const past = rowsOf('administrative-positions').filter((r) => r.to != null)
      .map((r) => ({ to: r.to, role: cellText(r.cells[0]), body: cellText(r.cells[1]), years: `${r.from}–${r.to}` }))
      // Society roles (user, 10 Dec): Associations with other organisations, ended ones only.
      .concat(rowsOf('associations-with-other-organisations').filter((r) => r.to != null)
        .map((r) => ({ to: r.to, role: cellText(r.cells[0]), body: cellText(r.cells[1]), years: `${r.from}–${r.to}` })))
      .sort((a, b) => b.to - a.to);
    const pastHtml = past.length ? `<div class="fsa-home-past">${past.map((p) => `<span class="fsa-home-past-item"><b>Former ${esc(p.role)}</b>, <span class="fsa-home-past-body">${esc(p.body)}</span> <span class="fsa-home-past-years">(${esc(p.years)})</span></span>`).join('')}</div>` : '';
    const hasThird = top.length || past.length;
    const third = `${top.length ? `<dl class="fsa-home-ids fsa-home-counts">${top.map(([l, n, to]) => `<dt><a class="fsa-count-link" href="#${esc(to)}" data-goto="${esc(to)}">${esc(l)}</a></dt><dd>${esc(String(n))}</dd>`).join('')}</dl>` : ''}${pastHtml}`;
    return `
      <div class="fsa-home-part fsa-home-iitb">
        ${photoHtml(' is-small', initials)}
        <div class="fsa-home-who">
          <div class="fsa-home-nameline"><p class="fsa-profile-name">${esc(name)}</p>
            <button type="button" class="fsa-icon-btn fsa-profile-edit" data-profile-edit aria-expanded="false" aria-label="Edit personal details">${icon('edit')}</button></div>
          <p class="fsa-home-line is-primary">${esc([fv('Present post'), unit].filter(Boolean).join(' · '))}</p>
          ${ids.length ? `<dl class="fsa-home-ids">${ids.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        </div>
        ${reach.length ? `<div class="fsa-home-reach">${reach.map((v) => `<p class="fsa-home-line">${v}</p>`).join('')}</div>` : ''}
      </div>
      <div class="fsa-home-part">${researchHtml()}</div>
      ${hasThird ? `<div class="fsa-home-part">${third}</div>` : ''}`;
  }

  // Academics: up to 3 courses of the latest two semesters in a grey box (score out of 100, AJ's scale), then the totals.
  // Round 3 (10 Dec): totals are a strip of figures, each a link (see `fig`); ?cards=line keeps round 2's dotted lines with
  // View all, ?cards=top puts the strip above the box. At most 2 courses per semester (biggest classes first) so both
  // semesters show — before, a semester with 3 courses filled the box and the last semester's heading never appeared.
  const HOME_ROWS = 3;
  const PER_SEM = 2;
  const CARD_LOOK = (location.search.match(/[?&]cards=(line|top)\b/) || [])[1] || 'strip';
  const moreLink = (goto, label) => `<a class="fsa-home-more" href="#${esc(goto)}" data-goto="${esc(goto)}">${esc(label || 'View all')}</a>`;
  const sumLine = (parts, goto) => `<p class="fsa-home-sum">${parts.filter(Boolean).map((p) => `<span>${p}</span>`).join('<span class="fsa-dot"> · </span>')}${goto ? moreLink(goto) : ''}</p>`;
  const nb = (n) => `<span class="fsa-sundry-n">${esc(n)}</span>`;
  // The page a figure opens, for its tooltip ("Open Teaching").
  const destOf = (goto) => { const o = ownerOf(goto); const p = o && pageOf(slug(o.title)); return p ? p.label : ''; };
  // items: { n, show, label, goto, title } — zeros are never shown; the rest share the width.
  const figStrip = (items) => {
    const shown = items.filter((it) => it.n > 0);
    return shown.length ? `<div class="fsa-figs fsa-home-figs">${shown.map((it) =>
      fig(it.show || String(it.n), it.label, it.title || `Open ${destOf(it.goto)}`, it.goto)).join('')}</div>` : '';
  };
  // A group heading in the box gets its own "View all ›" only when no figure in the strip already opens that table
  // (Jake, 10 Dec) — once per table per card; never in the ?cards=line look, whose lines carry View all.
  const groupHead = (label, goto, items, used) => {
    // 10 Dec (AJ review, user): group headings carry no link; each card has one link under its list instead (cardMore).
    used.add(goto);
    return `<p class="fsa-home-group">${esc(label)}</p>`;
  };
  // One link under each card's list (AJ review 10 Dec, user): "View all courses" (Academics → Teaching), "View more
  // details" (Projects → Projects). The ?cards=line look keeps its own View all on the lines.
  const cardMore = (goto, label) => (CARD_LOOK === 'line' ? '' : `<p class="fsa-home-foot">${moreLink(goto, label)}</p>`);
  // Box + totals in the order the look asks for.
  const homeCard = (box, strip, line) => `<div class="fsa-home-card">${CARD_LOOK === 'line' ? box + line
    : CARD_LOOK === 'top' ? strip + box : box + strip}</div>`;
  // A course row has a course code ("CL 102"); the "New Pedagogy" rows in the same table are not courses.
  const isCourse = (r) => /^[A-Z]{2,3}\s?\d{2,4}/.test((r.cells[0].ref || '').split(' · ')[0]);
  function academicsCardHtml() {
    const courses = rowsOf('courses').filter((r) => / · (Odd|Even|Summer)$/.test(cellText(r.cells[1])));
    const semKey = (r) => { const m = cellText(r.cells[1]).match(/^(\d{4}) · (\w+)$/); return m ? Number(m[1]) * 10 + ({ Even: 1, Summer: 2, Odd: 3 }[m[2]] || 0) : 0; };
    const sems = [...new Set(courses.map(semKey))].sort((a, b) => b - a).slice(0, 2);
    const size = (r) => Number(cellText(r.cells[2])) || 0;
    const all = rowsOf('courses').filter(isCourse);
    const students = all.reduce((n, r) => n + size(r), 0);
    const phd = (st) => rowsOf('student-supervision').filter((r) => /PhD/i.test(cellText(r.cells[1])) && st.test(cellText(r.cells[3]))).length;
    const on = phd(/Ongoing/i), done = phd(/Completed/i);
    // Names follow the Field Catalog v1.5 chips (PhD ongoing / PhD graduated). Courses open Teaching with only Courses ticked.
    const items = [
      { n: all.length, label: 'Courses taught', goto: 'courses' },
      { n: students, show: students.toLocaleString('en-IN'), label: 'Students taught', goto: 'courses' },
      { n: on, label: 'PhD ongoing', goto: 'students-guided' },
      { n: done, label: 'PhD graduated', goto: 'students-guided' }];
    const used = new Set();
    let left = HOME_ROWS;
    const groups = sems.map((k) => {
      const rows = courses.filter((r) => semKey(r) === k).sort((a, b) => size(b) - size(a))
        .slice(0, Math.min(left, sems.length > 1 ? PER_SEM : HOME_ROWS));
      left -= rows.length;
      const [y, s] = semName(cellText(rows[0] ? rows[0].cells[1] : '')).split(' ');
      return rows.length ? `${groupHead(`${s} ${y}`, 'courses', items, used)}${rows.map((r) => {
        const code = (r.cells[0].ref || '').split(' · ')[0];
        const sc = Number(cellText(r.cells[3]));
        return `<div class="fsa-home-row"><span class="fsa-home-code">${esc(code)}</span><span class="fsa-home-name" title="${esc(r.cells[0].main)}">${esc(r.cells[0].main)}</span><span class="fsa-home-num" title="Course feedback score, out of 100">${sc > 0 ? Math.round(sc * 20) : ''}</span></div>`;
      }).join('')}` : '';
    }).join('');
    const line = sumLine([`${nb(all.length)} courses taught`, students ? `${nb(students.toLocaleString('en-IN'))} students` : ''], 'courses-and-labs')
      + (on || done ? sumLine([on ? `${nb(on)} active PhD students` : '', done ? `${nb(done)} graduated so far` : ''], 'students-guided') : '');
    return homeCard(`<div class="fsa-home-box">${groups}${cardMore('courses', 'View all courses')}</div>`, figStrip(items), line);
  }
  // Projects: in the grey box, Funds (RDF + running projects) and Education outreach (latest EO course), each under its
  // own heading — the same shape as the two semesters in Academics (round 3, 10 Dec). Totals as for Academics.
  function projectsCardHtml() {
    const row = (name, meta, amt, title) => `<div class="fsa-home-row is-two"><span class="fsa-home-name" title="${esc(name)}">${esc(name)}${meta ? `<span class="fsa-home-meta">${esc(meta)}</span>` : ''}</span><span class="fsa-home-num"${title ? ` title="${esc(title)}"` : ''}>${esc(amt)}</span></div>`;
    const running = [...rowsOf('sponsored-projects').map((r) => ['Sponsored', r]), ...rowsOf('consultancy-projects').map((r) => ['Consultancy', r])]
      .filter(([, r]) => /Ongoing/i.test(cellText(r.cells[r.cells.length - 1]))).sort((a, b) => (b[1].from || 0) - (a[1].from || 0));
    const eo = rowsOf('educational-outreach').slice().sort((a, b) => (b.from || 0) - (a.from || 0));
    const rev = (r) => ((r.cells[0].meta || []).find((m) => /^Revenue/.test(m)) || '').replace(/^Revenue\s*/, '');
    const funds = [row('RDF', '', lakhCr(DUMMY.rdf), `All your RDF accounts as of ${DUMMY.rdfAsOf} — placeholder until IRCC shares RDF balances`),
      ...running.slice(0, eo.length ? HOME_ROWS - 2 : HOME_ROWS - 1).map(([k, r]) => row(r.cells[0].main, `${k} · ${cellText(r.cells[1])}`, lakhCr(sumRupees([r], 2)), 'Sanctioned amount — the balance needs IRCC data'))].join('');
    const outreach = eo.slice(0, 1).map((r) => row(r.cells[0].main, cellText(r.cells[1]), rev(r) ? lakhCr(Number(rev(r).replace(/[^\d]/g, ''))) : '', rev(r) ? 'Revenue' : '')).join('');
    const sp = rowsOf('sponsored-projects'), co = rowsOf('consultancy-projects');
    const liveCount = (rows) => rows.filter((r) => /Ongoing/i.test(cellText(r.cells[r.cells.length - 1]))).length;
    const got = sumRupees(sp, 2) + sumRupees(co, 2);
    const items = [
      // Career totals, every status (10 Dec, Jake: "is it active or total?") — the running ones are the Funds rows.
      // "All …" / "Total received": the longest label that fits one line at 1280 (97 px a figure).
      { n: sp.length, label: 'All sponsored', goto: 'sponsored-projects', title: `All your sponsored projects, ${liveCount(sp)} running — open Projects` },
      { n: co.length, label: 'All consultancy', goto: 'consultancy-projects', title: `All your consultancy projects, ${liveCount(co)} running — open Projects` },
      { n: eo.length, label: 'All EO courses', goto: 'educational-outreach' },
      { n: got, show: lakhCr(got), label: 'Total received', goto: 'all-projects', title: 'Sanctioned amounts of all your sponsored and consultancy projects — open Projects' }];
    const used = new Set();
    const box = `<div class="fsa-home-box">${groupHead('Funds', 'all-projects', items, used)}${funds}${outreach ? `${groupHead('Education outreach', 'educational-outreach', items, used)}${outreach}` : ''}${cardMore('all-projects', 'View more details')}</div>`;
    const line = sumLine([sp.length ? `${nb(sp.length)} sponsored in all` : '', co.length ? `${nb(co.length)} consultancy in all` : '', eo.length ? `${nb(eo.length)} EO courses in all` : '',
      got ? `${nb(lakhCr(got))} received in all` : ''], 'all-projects');
    return homeCard(box, figStrip(items), line);
  }
  const homeCardsHtml = () => academicsCardHtml() + projectsCardHtml();

  // ── Apply for chair professorship (LIST-27; AJ 7 Dec, AJ review 10 Dec, user). AJ is a Professor, so his application
  // is for a chair professorship, not a promotion. One button right under the Academics / Projects cards while the
  // window is open; it is a deep link into the Pragati portal, where the application is made — no download / upload
  // form and no status here (AJ: "It has to go to the Pragati portal… There's a deep link available"). Opens in a new
  // tab. PRAGATI_APPLY_URL is a placeholder until we have the real deep link: the button says so on hover and does
  // nothing. Not eligible = no card at all, no "not eligible" line (#36, user 11 Dec), like a 0 figure: ?promotion=none
  // (or the older closed) shows that case.
  const PROMO_CLOSES = '10 December 2026';  // window 1–10 Dec (user 16 Dec)   // month in full here (user, 10 Dec), over UI-22's short month
  const PRAGATI_APPLY_URL = 'https://pragati.iitb.ac.in/b/mlauth/';   // Pragati sign-in (user, 10 Dec); the deep link to the form itself isn't known
  const promoParam = (new URLSearchParams(location.search).get('promotion') || '').toLowerCase();
  function promotionHtml() {
    if (promoParam === 'none' || promoParam === 'closed') return '';
    const href = PRAGATI_APPLY_URL
      ? `href="${esc(PRAGATI_APPLY_URL)}" target="_blank" rel="noopener" title="Opens the Pragati portal in a new tab"`
      : 'href="#" data-pragati-placeholder title="Opens the Pragati portal — link to come"';
    return `<div class="fsa-promo-wrap" id="apply-promotion">
        <span class="fsa-promo-note">You can apply for Chair Professorship till ${PROMO_CLOSES}</span>
        <a class="btn-accept fsa-promo-btn" ${href}>Apply</a>
      </div>`;
  }

  // Click handling (called from the #fsaMain listener): only the placeholder link needs it.
  function promotionClick(e) {
    if (!e.target.closest('[data-pragati-placeholder]')) return false;
    e.preventDefault();
    return true;
  }

  // Edit panel (LIST-30, user 11 Dec): his own fields and links as inputs; institute records read-only with where they
  // come from, and an inline "Ask for a correction" to ASC or the IITB Admin Office (no modal).
  const linkRowHtml = (l) => `<div class="fsa-link-row" data-link-row>
      <select class="field-select fsa-link-site" aria-label="Site">${SITES.map(([k, lab]) => `<option value="${k}"${k === l.site ? ' selected' : ''}>${esc(lab)}</option>`).join('')}</select>
      <input class="field-input fsa-field-input fsa-link-value" type="text" value="${esc(l.value)}" placeholder="${l.site === 'orcid' ? '0000-0000-0000-0000' : 'Address'}" aria-label="Link">
      <button type="button" class="fsa-icon-btn fsa-link-up" data-link-up aria-label="Move up">${icon('chevron-down')}</button>
      <button type="button" class="fsa-icon-btn fsa-del-btn" data-link-del aria-label="Remove link">${icon('trash')}</button>
    </div>`;
  function linksEditHtml(list) {
    return `${list.map(linkRowHtml).join('')}
      ${list.length < LINK_MAX ? `<button type="button" class="btn-outline fsa-link-add" data-link-add>${icon('plus')} Add link</button>` : `<p class="fsa-fields-note">${LINK_MAX} links at most.</p>`}`;
  }
  // Institute fields are typed over directly (user, 11 Dec; v7 idea): the record doesn't change — saving flags the
  // field and sends the new value to the office that keeps it; "<office> will get back to you". Scopus ID and LDAP
  // have no such route and stay plain text.
  const lastCorrection = (label) => { const l = corrections(); for (let i = l.length - 1; i >= 0; i--) if (l[i].field === label) return [l[i], i]; return [null, -1]; };
  function theirFieldHtml(label, v) {
    const can = CRQ_OWNERS.includes(OWNER[label]) && !FIXED_IDS.includes(label);
    const [c, idx] = lastCorrection(label);
    const waiting = c && c.status === 'waiting';
    const value = can
      ? `<input class="field-input fsa-field-input${waiting ? ' is-flagged' : ''}" type="text" data-crq-label="${esc(label)}" value="${esc(waiting ? c.to : (v || ''))}" placeholder="—" aria-label="${esc(label)}">`
      : `<span class="fsa-field-value">${esc(v || '—')}</span>`;
    const flag = !c ? '' : waiting
      ? `<span class="fsa-crq-sent is-waiting">Flagged · sent to ${esc(c.owner)} ${esc(c.at)} · on record: ${esc(c.from || '—')} · ${esc(c.owner)} will get back to you
          <button type="button" class="fsa-crq-sim" data-crq-sim="${idx}">Prototype: ${esc(c.owner)} corrected it</button></span>`
      : `<span class="fsa-crq-sent">Corrected by ${esc(c.owner)} · ${esc(c.at)}</span>`;
    return `<div class="fsa-field is-readonly${WIDE_FIELDS.includes(label) ? ' is-wide' : ''}">
        <span class="fsa-field-label">${esc(label)}</span>
        ${value}
        <span class="fsa-field-source">${esc(OWNER_NOTE[OWNER[label]] || OWNER[label])}</span>${flag}
      </div>`;
  }
  const theirsHtml = () => FIELDS.filter(([l]) => !isMine(l)).map(([l, v]) => theirFieldHtml(l, v)).join('');
  function renderTheirs() {
    const box = document.querySelector('[data-theirs]');
    if (box) box.innerHTML = theirsHtml();
  }
  function fieldsPanelHtml(draftLinks) {
    const mine = FIELDS.map(([label, v], i) => (isMine(label) ? `
      <label class="fsa-field${WIDE_FIELDS.includes(label) ? ' is-wide' : ''}">
        <span class="fsa-field-label">${esc(label)}</span>
        <input class="field-input fsa-field-input" type="text" data-field-idx="${i}" value="${esc(v || '')}" placeholder="—">
      </label>` : '')).join('');
    return `<p class="fsa-fields-group">Your details</p>
      <div class="fsa-fields-grid">${mine}</div>
      <p class="fsa-fields-group is-sub">Profile links</p>
      <p class="fsa-fields-note">Shown under your Scopus ID, in this order — only the ones you give. Up to ${LINK_MAX}.</p>
      <div class="fsa-links-edit" data-links-edit>${linksEditHtml(draftLinks)}</div>
      <p class="fsa-fields-group">From institute records</p>
      <p class="fsa-fields-note">These come from ASC and other offices. Type a correction over a value and save: it is sent to that office and changes here once they fix their record.</p>
      <div class="fsa-fields-grid" data-theirs>${theirsHtml()}</div>`;
  }
  // Links as typed in the panel (not saved until the tick / Enter).
  // "Other" with a known site's address becomes that site (behance.net → Behance), so he needn't pick it.
  const SITE_HOSTS = [['orcid', /orcid\.org/], ['scholar', /scholar\.google\./], ['dblp', /dblp\./], ['youtube', /youtube\.com|youtu\.be/],
    ['behance', /behance\.net/], ['linkedin', /linkedin\.com/], ['github', /github\.com/], ['x', /(^|\/\/|\.)(x|twitter)\.com/], ['instagram', /instagram\.com/]];
  const guessSite = (site, value) => (site !== 'other' ? site : ((SITE_HOSTS.find(([, re]) => re.test(value)) || ['other'])[0]));
  const draftLinksFromPanel = () => [...document.querySelectorAll('[data-link-row]')]
    .map((r) => { const value = r.querySelector('.fsa-link-value').value.trim(); return { site: guessSite(r.querySelector('.fsa-link-site').value, value), value }; });
  function renderLinksEdit(list) {
    const box = document.querySelector('[data-links-edit]');
    if (box) box.innerHTML = linksEditHtml(list);
  }
  // On save: an institute field typed over becomes a correction request (the record itself is untouched); set back
  // to what is on record, the waiting request is dropped.
  function flagChanges(panel) {
    let list = corrections();
    const at = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    panel.querySelectorAll('[data-crq-label]').forEach((inp) => {
      const field = inp.dataset.crqLabel;
      const to = inp.value.trim();
      const w = list.find((c) => c.field === field && c.status === 'waiting');
      if (to === fv(field) || !to) { if (w) list = list.filter((c) => c !== w); return; }
      if (w && w.to === to) return;
      if (w) list = list.filter((c) => c !== w);
      list = list.concat([{ field, from: fv(field), to, owner: OWNER[field], at, status: 'waiting' }]);
    });
    profSave({ corrections: list });
  }
  // Stands in for the office fixing its record and the next sync bringing it here.
  function simulateCorrected(idx) {
    const list = corrections();
    const c = list[idx];
    if (!c) return;
    c.status = 'corrected';
    const f = FIELDS.find(([l]) => l === c.field);
    if (f) f[1] = c.to;
    const st = profStore();
    profSave({ corrections: list, fields: Object.assign(st.fields || {}, { [c.field]: c.to }) });
    const panel = document.querySelector('[data-fields-panel]');
    const open = panel && !panel.hidden;
    if (open) renderTheirs();
    refreshProfile();
    if (open) {   // the header (and its pencil) was redrawn: keep the pencil showing "save"
      const btn = document.querySelector('[data-profile-card] [data-profile-edit]');
      btn.setAttribute('aria-expanded', 'true');
      btn.classList.add('is-open');
      btn.querySelector('use').setAttribute('href', '#icon-check');
      btn.setAttribute('aria-label', 'Save personal details');
    }
  }

  function profileCardHtml(b) {
    return `<div class="fsa-block" id="${slug(b.title)}">
      <h3 class="sr-only">${esc(b.title)}</h3>
      <div class="fsa-fields-card" data-profile-card>
        <div class="fsa-profile-card">
          <div class="${OLD_PROFILE ? 'fsa-profile-header' : 'fsa-home-header'}" data-profile-header>${OLD_PROFILE ? profileHeaderHtml() : homeHeaderHtml()}</div>
          ${OLD_PROFILE ? `<button type="button" class="fsa-icon-btn fsa-profile-edit" data-profile-edit aria-expanded="false" aria-label="Edit personal details">${icon('edit')}</button>` : ''}
        </div>
        ${OLD_PROFILE ? `<div class="fsa-profile-stats is-new" data-profile-stats>${profileStatsHtml()}</div>` : ''}
        <div class="fsa-fields-panel" data-fields-panel hidden></div>
      </div>
      ${OLD_PROFILE ? '' : `<div class="fsa-home-cards" data-home-cards>${homeCardsHtml()}</div>`}
      ${promotionHtml()}
    </div>`;
  }

  function refreshProfile() {
    const h = document.querySelector('[data-profile-header]');
    const s = document.querySelector('[data-profile-stats]');
    const c = document.querySelector('[data-home-cards]');
    if (h) h.innerHTML = OLD_PROFILE ? profileHeaderHtml() : homeHeaderHtml();
    if (s) s.innerHTML = profileStatsHtml();
    if (c) c.innerHTML = homeCardsHtml();
    requestAnimationFrame(markCutUrls);
  }

  // Cut profile addresses end together (user, 10 Dec): the browser's own ellipsis stopped each one at a different
  // place, Google Scholar's past DBLP's. Each cut address is shortened at a whole letter with "…" so that none ends
  // later than the shortest cut one (DBLP for the sample). The full address stays in the link and on hover.
  // Measured only while Profile shows.
  function markCutUrls() {
    const dds = [...document.querySelectorAll('.fsa-home-research dd.is-url')];
    if (!dds.length || !dds[0].clientWidth) return;
    const links = dds.map((dd) => dd.querySelector('a')).filter(Boolean);
    links.forEach((a) => { if (!a.dataset.full) a.dataset.full = a.textContent; a.textContent = a.dataset.full; });
    const width = (a) => a.getBoundingClientRect().width;
    const fit = (a, limit) => {   // longest prefix + "…" no wider than limit; returns its width
      const full = a.dataset.full;
      let lo = 0, hi = full.length;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); a.textContent = full.slice(0, mid) + '…'; if (width(a) <= limit) lo = mid; else hi = mid - 1; }
      a.textContent = full.slice(0, lo) + '…';
      return width(a);
    };
    // Every address ends where the ORCID iD ends (user, 10 Dec) — the full iD sets the width.
    // He may give no ORCID (user, 11 Dec): then an ORCID-length sample sets the width, so the column stays as narrow.
    let ref = document.querySelector('.fsa-home-research dd.is-id a');
    let probe = null;
    if (!ref) { probe = links[0].cloneNode(); probe.textContent = '0000-0000-0000-0000'; probe.style.position = 'absolute'; probe.style.visibility = 'hidden'; links[0].parentNode.appendChild(probe); ref = probe; }
    const avail = Math.min(probe ? Infinity : dds[0].clientWidth, width(ref));
    if (probe) probe.remove();
    dds.forEach((dd) => { dd.style.minWidth = probe ? `${avail}px` : ''; });   // no ID to size the column: hold it at that width
    const cut = links.filter((a) => width(a) > avail + 0.5);
    if (!cut.length) return;
    const limit = Math.min(...cut.map((a) => fit(a, avail)));
    cut.forEach((a) => fit(a, limit));
  }
  function setProfileEdit(open, save) {
    const card = document.querySelector('[data-profile-card]');
    if (!card) return;
    const panel = card.querySelector('[data-fields-panel]');
    // Fresh from the saved values each time it opens, so Esc discards.
    if (open) { panel.innerHTML = fieldsPanelHtml(LINKS); }
    if (!open && save) {
      // Only his own fields and links are saved (LIST-30); institute records never change here.
      const fields = Object.assign({}, profStore().fields);
      panel.querySelectorAll('[data-field-idx]').forEach((inp) => {
        const f = FIELDS[Number(inp.dataset.fieldIdx)];
        if (!isMine(f[0])) return;
        f[1] = inp.value.trim();
        fields[f[0]] = f[1];
      });
      LINKS = draftLinksFromPanel().filter((l) => l.value).slice(0, LINK_MAX);
      profSave({ fields, links: LINKS });
      flagChanges(panel);
      refreshProfile();
    }
    const inputs = panel.querySelectorAll('.fsa-field-input');
    const btn = card.querySelector('[data-profile-edit]');
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('is-open', open);
    btn.querySelector('use').setAttribute('href', open ? '#icon-check' : '#icon-edit');
    btn.setAttribute('aria-label', open ? 'Save personal details' : 'Edit personal details');
    if (open && inputs[0]) inputs[0].focus();
  }

  function blockHtml(b) {
    if (b.card) return profileCardHtml(b);
    const id = slug(b.title);
    // Download (2026-11-19, user): every table on a section page (not Profile) gets one, beside the toggle.
    // It saves what the table shows now — the ticked types and Current year / Overall — as a CSV.
    const dl = PAGES[0].blocks.includes(b) ? ''
      : `<button type="button" class="btn-outline fsa-dl-btn" data-download="${id}">Download</button>`;
    const toggle = dl + (b.noToggle ? '' : toggleHtml(modeOf(id)));
    const tip = b.src ? ` title="Source: ${esc(b.src)}"` : '';
    // Bare (the page's only table, 2026-11-19): no heading on screen — chips left, Current year | Overall right.
    const desc = DESC[b.title] ? `<p class="fsa-desc">${esc(DESC[b.title])}</p>` : '';
    if (b.bare) {
      return `<div class="fsa-block is-bare" id="${id}">
        <h3 class="sr-only">${esc(b.title)}</h3>
        ${desc ? desc.replace('fsa-desc', 'fsa-desc fsa-bare-desc') : ''}
        <div class="fsa-block-head fsa-toolbar"${tip}>${chipsHtml(b)}<div class="fsa-block-actions">${toggle}</div></div>
        <div class="fsa-table-slot">${blockTableHtml(b)}</div>
      </div>`;
    }
    return `<div class="fsa-block" id="${id}">
      <div class="fsa-block-head">
        <div class="fsa-block-title"><h3 class="fsa-block-heading"${tip}>${esc(b.title)}</h3>${desc}</div>
        <div class="fsa-block-actions">${toggle}</div>
      </div>
      ${b.chips ? `<div class="fsa-toolbar">${chipsHtml(b)}</div>` : ''}
      <div class="fsa-table-slot">${blockTableHtml(b)}</div>
    </div>`;
  }

  // CSV of the rows the table shows now. A cell's reference, main value and meta lines go into one field, " · " apart.
  function downloadTable(id) {
    const b = blockById(id);
    if (!b) return;
    const text = (c) => {
      if (c == null || typeof c !== 'object') return c == null ? '' : String(c);
      if (c.html != null) return c.html.replace(/<button[\s\S]*?<\/button>/g, '').replace(/<[^>]+>/g, '').trim();
      if (c.lines) return c.lines.join(' – ');
      if (c.stack) return c.stack.join(' · ');
      return [c.ref, c.main, ...(c.meta || [])].filter((x) => x && x !== '—').join(' · ') || (c.main || '');
    };
    const rows = blockRows(b).map((r) => r.cells.map(text));
    const csv = MyIITB.Offline.buildCsv({ head: b.cols, rows });
    const scope = b.noToggle || modeOf(id) === 'all' ? 'overall' : String(CURRENT_YEAR);
    MyIITB.Offline.download(`${id}-${scope}.csv`, csv, 'text/csv');
  }

  const ALL_BLOCKS = [];
  PAGES.forEach((p) => p.blocks.forEach((b) => ALL_BLOCKS.push(b)));
  const blockById = (id) => ALL_BLOCKS.find((b) => slug(b.title) === id);
  // A source id (DATA key) -> the block that shows it (itself, or the merged table it feeds).
  const ownerOf = (src) => blockById(src) || ALL_BLOCKS.find((b) => (b.sources || []).includes(src))
    || (src === 'iitb-promotion-history' ? blockById('professional-experience') : null);
  // Which chips a profile number ticks when it jumps into a merged table.
  const SRC_CHIPS = { courses: ['course'], labs: ['lab'], 'student-supervision': ['postdoc', 'phd', 'pg', 'ug'], interns: ['intern'],
    'sponsored-projects': ['sponsored'], 'consultancy-projects': ['consultancy'],
    'students-guided': ['phd'],     // PhD students card (2026-12-02) → Students guided with only PhD ticked
    'educational-outreach': ['cep', 'online', 'other'] };   // EO courses figure (round 3) → Outreach without community / events
  const pageOf = (blockId) => PAGES.find((p) => p.blocks.some((b) => slug(b.title) === blockId));

  function refreshBlock(id) {
    const b = blockById(id);
    const el = b && document.getElementById(id);
    if (el) el.outerHTML = blockHtml(b);
  }

  // ── "Check this newly found information about you" (was Pending requests; 2026-11-19, user).
  // Each record: Reject · Edit · Approve. Edit opens the record's fields under its row; Save and approve adds it.
  const NOUN = [[/journal|conference|paper/i, 'paper', 'papers'], [/chapter/i, 'book chapter', 'book chapters'], [/book|monograph/i, 'book', 'books'],
    [/patent/i, 'patent', 'patents'], [/copyright/i, 'copyright', 'copyrights'], [/talk/i, 'talk', 'talks'], [/award/i, 'award', 'awards']];
  function foundLine() {
    // Says what was found and where (2026-11-19, user): "We found 3 new papers on Scopus that aren't in your
    // profile yet." — counted per type + source; the buttons say what to do, so no instruction here.
    const counts = new Map();
    PENDING_REQUESTS.forEach((p) => {
      const t = (p.row.cells[0].ref || '') + ' ' + p.block;
      const hit = NOUN.find(([re]) => re.test(t)) || [null, 'record', 'records'];
      const src = mainOf(p.cells[2]) || 'online';
      const key = hit[1] + '|' + src;
      const c = counts.get(key) || { n: 0, one: hit[1], many: hit[2], src };
      c.n += 1; counts.set(key, c);
    });
    const parts = [...counts.values()].map((c) => `${c.n} new ${c.n === 1 ? c.one : c.many}${c.src === 'online' ? ' online' : ' on ' + c.src}`);
    const list = parts.length > 3 ? parts.slice(0, 3).join(', ') + ' and more'
      : parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
    return `We found ${list} that ${PENDING_REQUESTS.length === 1 ? "isn't" : "aren't"} in your profile yet.`;
  }
  const PENDING_COLS = ['Record', 'Goes to', 'Source'];
  const pendingActions = (p) => `<td class="fsa-actions-col"><div class="fsa-row-actions">
      <button type="button" class="btn-outline fsa-approve" data-reject="${esc(p.id)}">Reject</button>
      <button type="button" class="btn-outline fsa-approve" data-edit="${esc(p.id)}">Edit</button>
      <button type="button" class="btn-accept fsa-approve" data-approve="${esc(p.id)}">Approve</button>
    </div></td>`;
  let EDITING = null;   // pending id open for editing
  // Edit happens in the row itself (2026-11-19, user): the record's own prefilled text turns into inputs in place —
  // the title where the title is, the details on the line under it. Only text that is already there can be changed
  // (no new fields); Goes to and Source stay fixed. The actions become Cancel · Save and approve.
  const editableCells = (p) => p.row.cells.map((c, i) => [c, i])
    .filter(([c]) => !(c && typeof c === 'object' && c.status) && mainOf(c) && mainOf(c) !== '—');
  function pendingEditCell(p) {
    const cols = (blockById(p.block) || {}).cols || [];
    const input = (c, i, cls) => `<input class="field-input fsa-inline-input${cls}" type="text" data-edit-cell="${i}"
      value="${esc(mainOf(c))}" aria-label="${esc(cols[i] || 'Field ' + (i + 1))}" title="${esc(cols[i] || '')}">`;
    const [first, ...rest] = editableCells(p);
    const ref = p.cells[0].ref ? `<p class="cell-meta cell-ref">${esc(p.cells[0].ref)}</p>` : '';
    return `<td class="fsa-inline-edit">${ref}${first ? input(first[0], first[1], ' is-main') : ''}
      ${rest.length ? `<div class="fsa-inline-line">${rest.map(([c, i]) => input(c, i, '')).join('')}</div>` : ''}</td>`;
  }
  const editActions = (p) => `<td class="fsa-actions-col"><div class="fsa-row-actions">
      <button type="button" class="btn-outline fsa-approve" data-edit-cancel>Cancel</button>
      <button type="button" class="btn-accept fsa-approve" data-edit-save="${esc(p.id)}">Save and approve</button>
    </div></td>`;
  function pendingTableHtml() {
    const body = PENDING_REQUESTS.map((p) => (EDITING === p.id
      ? `<tr class="is-editing" data-edit-row="${esc(p.id)}">${pendingEditCell(p)}${p.cells.slice(1).map(cellHtml).join('')}${editActions(p)}</tr>`
      : `<tr>${p.cells.map(cellHtml).join('')}${pendingActions(p)}</tr>`)).join('');
    return `<div class="table-card"><table class="data-table fsa-table">
      <thead><tr>${PENDING_COLS.map(thHtml).join('')}<th class="fsa-actions-col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${body}</tbody></table></div>`;
  }
  function refreshPending() {
    const block = document.getElementById('found-info');
    if (!block) return;
    block.hidden = !PENDING_REQUESTS.length;
    block.querySelector('[data-found-line]').textContent = PENDING_REQUESTS.length ? foundLine() : '';
    block.querySelector('.fsa-table-slot').innerHTML = pendingTableHtml();
  }
  function takePending(pid) {
    const i = PENDING_REQUESTS.findIndex((p) => p.id === pid);
    return i < 0 ? null : PENDING_REQUESTS.splice(i, 1)[0];
  }
  function approve(ids) {
    const touched = new Set();
    ids.forEach((pid) => {
      const p = takePending(pid);
      if (!p) return;
      const list = (DATA[p.block] = DATA[p.block] || []);
      list.unshift(p.row);
      list.sort((a, b) => (b.from || 0) - (a.from || 0));   // newest first, like the rest of the table
      const owner = ownerOf(p.block);
      if (owner) touched.add(slug(owner.title));
    });
    if (ids.includes(EDITING)) EDITING = null;
    touched.forEach(refreshBlock);
    refreshPending();
    refreshProfile();   // the card's counts are live
  }
  function reject(pid) {
    takePending(pid);
    if (EDITING === pid) EDITING = null;
    refreshPending();
  }
  function saveEdit(pid) {
    const p = PENDING_REQUESTS.find((x) => x.id === pid);
    const tr = document.querySelector(`[data-edit-row="${pid}"]`);
    if (!p || !tr) return;
    tr.querySelectorAll('[data-edit-cell]').forEach((inp) => {
      const i = Number(inp.dataset.editCell);
      const v = inp.value.trim() || mainOf(p.row.cells[i]);   // an emptied box keeps the found text
      const c = p.row.cells[i];
      p.row.cells[i] = c && typeof c === 'object' ? Object.assign({}, c, { main: v }, c.lines ? { lines: null } : {}) : v;
    });
    // A changed year moves the record to that year in the Current year filter.
    const yearCell = p.row.cells.find((c) => c && typeof c === 'object' && c.mono && /^\d{4}$/.test(c.main));
    if (yearCell) p.row.from = p.row.to = Number(yearCell.main);
    approve([pid]);
  }

  // Profile (AJ review 10 Dec, user — LIST-28). Order:
  //   header card · Academics / Projects cards · Apply button (LIST-27) · Your CV section = heading, a container with
  //   Upload CV / Download CV, the newly found information (only while there is some), then Academic record ·
  //   Professional experience · Awards. Annual reports have their own page (LIST-23).
  function pageHtml(p) {
    let body;
    if (p.id === 'profile') {
      const [card, ...rest] = p.blocks;
      // The newly found information sits inside Your CV, after Upload / Download and before the CV's tables (user, 10 Dec).
      body = blockHtml(card)
        + `<div class="fsa-cv-section" id="cv-section">${cvBlockHtml()}${foundBlockHtml()}${rest.map(blockHtml).join('')}</div>`;
    } else if (p.id === 'reports') {
      body = reportsBlockHtml();
    } else {
      body = p.blocks.map(blockHtml).join('');
    }
    return `<section class="hub-panel fsa-page" data-panel="${p.id}" hidden>
      <div class="main-heading"><h1>${esc(p.label)}</h1></div>
      ${body}
    </section>`;
  }

  // Shown only while there are records to check (user, 2026-11-17). Title + one instruction line (rule 22, 2026-11-19).
  function foundBlockHtml() {
    return `<div class="fsa-block" id="found-info"${PENDING_REQUESTS.length ? '' : ' hidden'}>
        <div class="fsa-block-head">
          <div class="fsa-block-title">
            <h3 class="fsa-block-heading">Check this newly found information about you</h3>
            <p class="fsa-desc" data-found-line>${PENDING_REQUESTS.length ? esc(foundLine()) : ''}</p>
          </div>
          <div class="fsa-block-actions"><button type="button" class="btn-outline fsa-approve" data-approve-all>Approve all</button></div>
        </div>
        <div class="fsa-table-slot">${pendingTableHtml()}</div>
      </div>`;
  }

  // Your CV (2026-11-19, user): one line each — the button first, its instruction after it; buttons one width.
  // 10 Dec (AJ review, user): "Your CV" is a section heading; the two lines sit in a white container under it (they sat
  // on the page tint — AJ's low-contrast grey area), and the CV's tables follow in the same section.
  function cvBlockHtml() {
    return `<div class="fsa-block" id="your-cv">
        <h2 class="fsa-cv-heading">Your CV</h2>
        <div class="fsa-cv-lines fsa-cv-card">
          <div class="fsa-cv-line">
            <button type="button" class="btn-outline fsa-dl-btn fsa-cv-btn">Upload CV</button>
            <p class="fsa-desc">Upload your CV. We will pull data not available in your Faculty Profile for review.</p>
          </div>
          <div class="fsa-cv-line">
            <div class="fsa-menu-anchor">
              <button type="button" class="btn-outline fsa-dl-btn fsa-cv-btn" id="cvDownloadBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="cvDownloadMenu">Download CV${icon('chevron-down')}</button>
              <div class="fsa-menu" id="cvDownloadMenu" role="menu" hidden>
                <p class="fsa-menu-label">Standard templates</p>
                ${CV_TEMPLATES.map(([t, d]) => `<button type="button" class="fsa-menu-item" role="menuitem">${esc(t)}<span class="fsa-menu-meta">${esc(d)}</span></button>`).join('')}
                <div class="fsa-menu-sep" role="separator"></div>
                <button type="button" class="fsa-menu-item" role="menuitem">Custom format<span class="fsa-menu-meta">Choose data scope, timeframe and keywords · DOCX or PDF</span></button>
              </div>
            </div>
            <p class="fsa-desc">Download your profile data in the IITB standard template or a custom format.</p>
          </div>
        </div>
      </div>`;
  }

  // Past FSA reports. View opens the report in the document viewer in a new tab; download from there (rule 19).
  // No Status column (2026-11-19, user): every past report is released, so Year · Submitted · View only.
  // ── Previous year reports with plans (2026-12-02, user; LIST-23). One row per year: Year · Plan and contribution ·
  // Status · Actions. The report for year Y, its contribution and the plan for Y+1 are written in December of Y. Top
  // row = next year (Y+1): its plan in an open text box, saved as you type; Edit once submitted. Year Y: its plan, then
  // a Contribution box (2026-12-10) · In progress · View · Submit (greyed until both texts are in). Earlier years: plan
  // and contribution · Submitted + date · View · Download.
  // Data: SAMPLE.reports / SAMPLE.cycle; what is written here lives in localStorage myiitb_v3_fsa_plans.
  const PLAN_KEY = 'myiitb_v3_fsa_plans';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const todayLabel = () => { const d = new Date(); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
  const planStore = () => { try { return JSON.parse(localStorage.getItem(PLAN_KEY)) || {}; } catch (e) { return {}; } };
  const planSave = (s) => { try { localStorage.setItem(PLAN_KEY, JSON.stringify(s)); } catch (e) { /* private window */ } };
  let planEditing = false;

  function reportRows() {
    const cyc = SAMPLE.cycle || {};
    const cur = Number(cyc.current) || new Date().getFullYear();
    const st = planStore();
    const next = { year: cur + 1, next: true, plan: st.nextPlan && st.nextPlan.text ? st.nextPlan : null };
    const rows = (SAMPLE.reports || []).map((r) => Object.assign({}, r));
    const curRow = rows.find((r) => r.year === cur);
    if (curRow) {
      curRow.current = true;
      if (st.submitted) curRow.submitted = st.submitted;
      if (st.contribution && st.contribution.text) curRow.contribution = st.contribution;
    }
    return { cur, submitted: !!(curRow && curRow.submitted), rows: [next].concat(rows) };
  }

  // One row's text is a short dated thread (LIST-23, 2026-12-10): the plan (written the December before), then the
  // contribution (what was done against it, written with the report). Each entry clamps to 2 lines with "… more".
  const entryHtml = (label, e) => `<div class="disc-post fsa-plan"><p class="disc-text"><span class="disc-who">${esc(label)}, ${esc(e.at)}:</span> ${esc(e.text)}</p>
      <button type="button" class="disc-more" hidden>… more</button></div>`;

  function planCellHtml(r, submitted) {
    if (r.next && (!submitted || planEditing)) {
      const txt = r.plan ? r.plan.text : '';
      return `<textarea class="field-textarea fsa-plan-input" rows="2" data-plan-input aria-label="Plan for ${r.year}"
          placeholder="Write your plan for ${r.year}">${esc(txt)}</textarea>` +
        (submitted ? `<div class="fsa-plan-edit-actions"><button type="button" class="btn-accept fsa-dl-btn" data-plan-save>Save</button>
          <button type="button" class="btn-outline fsa-dl-btn" data-plan-cancel>Cancel</button></div>` : '');
    }
    const plan = r.plan ? entryHtml('Plan', r.plan) : '';
    // This year, before Submit: the contribution is an open box under the plan, saved as you type.
    const contrib = r.current && !r.submitted
      ? `<textarea class="field-textarea fsa-plan-input" rows="2" data-contrib-input aria-label="Contribution for ${r.year}"
          placeholder="What you did in ${r.year}, against this plan">${esc(r.contribution ? r.contribution.text : '')}</textarea>`
      : r.contribution ? entryHtml('Contribution', r.contribution) : '';
    return plan || contrib ? `<div class="fsa-thread">${plan}${contrib}</div>` : '—';
  }

  // Submit (this year's row) needs this year's contribution and next year's plan; the tooltip names what is missing.
  function submitBlocker(cur) {
    const st = planStore();
    const miss = [];
    if (!(st.contribution && st.contribution.text)) miss.push('your contribution for ' + cur);
    if (!(st.nextPlan && st.nextPlan.text)) miss.push('your plan for ' + (cur + 1));
    return miss.length ? 'Write ' + miss.join(' and ') + ' first' : '';
  }

  function reportRowHtml(r, ctx) {
    const y = String(r.year);
    const doc = `${MyIITB.ROOT}drona/document/?doc=fsa.${encodeURIComponent(y)}`;
    const view = `<a class="btn-accept fsa-dl-btn fsa-report-icon" href="${doc}" target="_blank" rel="noopener" aria-label="View the ${y} report" title="View">${icon('eye')}</a>`;
    let status = '';
    let actions = '';
    if (r.next) {
      actions = ctx.submitted && !planEditing ? `<button type="button" class="btn-outline fsa-dl-btn fsa-report-icon" data-plan-edit aria-label="Edit the plan for ${y}" title="Edit">${icon('edit')}</button>` : '';
    } else if (!r.submitted) {
      status = MyIITB.UI.chipHtml('pending', 'In progress', '', '', true);
      const why = submitBlocker(ctx.cur);
      actions = view + `<button type="button" class="btn-accept fsa-dl-btn" data-report-submit${why ? ' disabled title="' + esc(why) + '"' : ''}>Submit</button>`;
    } else {
      status = MyIITB.UI.chipHtml('active', 'Submitted') + `<div class="fsa-date fsa-status-date">${esc(r.submitted)}</div>`;
      actions = view + `<button type="button" class="btn-outline fsa-dl-btn fsa-report-icon" data-report-dl="${y}" aria-label="Download the ${y} report" title="Download">${icon('download')}</button>`;
    }
    return `<tr${r.next ? ' class="fsa-plan-next"' : ''}><td><span class="fsa-date">${y}</span></td><td>${planCellHtml(r, ctx.submitted)}</td>
      <td class="col-status">${status}</td><td><div class="fsa-report-actions">${actions}</div></td></tr>`;
  }

  function reportsTableHtml() {
    const ctx = reportRows();
    const w = [1, 4, 1, 2]; // 8 blocks (LIST-21): Year · Plan and contribution · Status · Actions
    return `<div class="table-card"><table class="data-table fsa-table is-fixed"><colgroup>${w.map((x) => `<col style="width:${x / 8 * 100}%">`).join('')}</colgroup>
      <thead><tr><th>Year</th><th>Plan and contribution</th><th class="col-status">Status</th><th>Actions</th></tr></thead>
      <tbody>${ctx.rows.map((r) => reportRowHtml(r, ctx)).join('')}</tbody></table></div>`;
  }

  // Its own page since 10 Dec (AJ review): the page's only table, so no heading — one line above it (rule 22).
  function reportsBlockHtml() {
    return `<div class="fsa-block is-bare" id="annual-reports">
        <p class="fsa-desc fsa-bare-desc">Your Faculty Self Assessment report for each year: your plan for the year and what you did against it. Write this year's contribution and next year's plan, then submit.</p>
        <div class="fsa-table-slot" data-reports-slot>${reportsTableHtml()}</div>
      </div>`;
  }

  // "… more" only on plans past 2 lines (UI-44 look); opening shows the plan in full.
  function checkPlanMore() {
    document.querySelectorAll('#annual-reports .fsa-plan').forEach((li) => {
      const t = li.querySelector('.disc-text');
      const more = li.querySelector('.disc-more');
      if (more && !li.classList.contains('is-open')) more.hidden = !(t.scrollHeight > t.clientHeight + 1);
    });
  }

  function redrawReports(focusSel) {
    const slot = document.querySelector('[data-reports-slot]');
    if (!slot) return;
    slot.innerHTML = reportsTableHtml();
    requestAnimationFrame(checkPlanMore);
    const f = focusSel && slot.querySelector(focusSel);
    if (f) { f.focus(); if (f.setSelectionRange) f.setSelectionRange(f.value.length, f.value.length); }
  }

  function bindReports() {
    const block = document.getElementById('annual-reports');
    if (!block) return;
    // Next year's plan saves as you type (before Submit); Submit turns on once it has text.
    block.addEventListener('input', (e) => {
      const isPlan = e.target.matches('[data-plan-input]');
      if (!(isPlan || e.target.matches('[data-contrib-input]')) || (isPlan && planEditing)) return;
      const st = planStore();
      const text = e.target.value.trim();
      st[isPlan ? 'nextPlan' : 'contribution'] = text ? { at: todayLabel(), text } : null;
      planSave(st);
      const sub = block.querySelector('[data-report-submit]');
      if (sub) {
        const why = submitBlocker(reportRows().cur);
        sub.disabled = !!why;
        if (why) sub.title = why; else sub.removeAttribute('title');
      }
    });
    block.addEventListener('click', (e) => {
      const more = e.target.closest('.disc-more');
      if (more) { more.closest('.fsa-plan').classList.add('is-open'); more.hidden = true; return; }
      if (e.target.closest('[data-report-submit]')) {
        if (submitBlocker(reportRows().cur)) return;
        const st = planStore();
        st.submitted = todayLabel();
        planSave(st);
        redrawReports();
        return;
      }
      if (e.target.closest('[data-plan-edit]')) { planEditing = true; redrawReports('[data-plan-input]'); return; }
      if (e.target.closest('[data-plan-cancel]')) { planEditing = false; redrawReports('[data-plan-edit]'); return; }
      if (e.target.closest('[data-plan-save]')) {
        const input = block.querySelector('[data-plan-input]');
        const text = input ? input.value.trim() : '';
        if (!text) { if (input) input.focus(); return; }
        const st = planStore();
        st.nextPlan = { at: todayLabel(), text };
        planSave(st);
        planEditing = false;
        redrawReports('[data-plan-edit]');
        return;
      }
      const dl = e.target.closest('[data-report-dl]');
      if (dl) {
        const y = dl.dataset.reportDl;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['Placeholder for FSA report ' + y + '\nFaculty Self Assessment ' + y + '\n'], { type: 'text/plain' }));
        a.download = 'FSA report ' + y + '.pdf';
        a.click();
        URL.revokeObjectURL(a.href);
      }
    });
    block.addEventListener('keydown', (e) => {
      if (!planEditing || !e.target.matches('[data-plan-input]')) return;
      if (e.key === 'Escape') { planEditing = false; redrawReports('[data-plan-edit]'); }
    });
    window.addEventListener('resize', checkPlanMore);
    window.addEventListener('resize', markCutUrls);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(markCutUrls);   // widths are wrong before the web font loads
    requestAnimationFrame(checkPlanMore);
  }

  // Research outputs' sub-items can be folded away with the chevron at the item's right; open by default, the choice
  // kept for this tab (user, 10 Dec; NAV-26).
  const NAV_FOLD_KEY = 'myiitb_v3_fsa_nav_folded';
  const navFolded = () => { try { return JSON.parse(sessionStorage.getItem(NAV_FOLD_KEY)) || []; } catch (e) { return []; } };
  function navHtml() {
    const item = (view, label, ic) =>
      `<a class="nav-item" href="?view=${view}" data-view="${view}">${icon(ic)}${esc(label)}</a>`;
    const folded = navFolded();
    let html = '';
    PAGES.forEach((p) => {
      if (!p.subnav) { html += item(p.id, p.label, p.icon); return; }
      const open = folded.indexOf(p.id) === -1;
      html += `<div class="nav-row">${item(p.id, p.label, p.icon)}<button type="button" class="nav-sub-toggle" data-sub-toggle="${p.id}" aria-expanded="${open}" aria-controls="navSub-${p.id}" aria-label="${open ? 'Hide' : 'Show'} ${esc(p.label)} items">${icon('chevron-down')}</button></div>`;
      html += `<div class="nav-sub nav-tree" id="navSub-${p.id}" data-sub="${p.id}"${open ? '' : ' hidden'}>${p.blocks.map((b) =>
        `<a class="nav-item nav-sub-item" href="?view=${p.id}#${slug(b.title)}" data-view="${p.id}" data-jump="${slug(b.title)}">${esc(b.title)}</a>`).join('')}</div>`;
    });
    return html;
  }

  function toggleNavSub(btn) {
    const id = btn.dataset.subToggle;
    const sub = document.getElementById('navSub-' + id);
    const open = btn.getAttribute('aria-expanded') !== 'true';
    sub.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    const label = (PAGES.find((p) => p.id === id) || {}).label || '';
    btn.setAttribute('aria-label', (open ? 'Hide ' : 'Show ') + label + ' items');
    const folded = navFolded().filter((v) => v !== id);
    if (!open) folded.push(id);
    try { sessionStorage.setItem(NAV_FOLD_KEY, JSON.stringify(folded)); } catch (e) { /* private window */ }
    const page = document.querySelector('.fsa-page:not([hidden])');
    if (page) lightNav(page.dataset.panel, location.hash.slice(1));
  }

  function currentView() {
    const q = (new URLSearchParams(location.search).get('view') || '').toLowerCase();
    if (location.hash === '#previous-reports') return 'reports';   // old Profile anchor (before 10 Dec)
    if (VIEWS.includes(q)) return q;
    if (OLD_VIEW[q]) return OLD_VIEW[q];
    const h = location.hash.slice(1);
    if (OLD_HASH[h]) return OLD_HASH[h];
    return DEFAULT_VIEW;
  }

  // Lights the nav item for a page (and block). A jump to a block with no nav item of its own (#to-the-institute),
  // or to a sub-item folded away, keeps its page's item lit.
  function lightNav(next, jump) {
    const ownItem = jump && document.querySelector('#fsaNav .nav-sub:not([hidden]) .nav-item[data-jump="' + CSS.escape(jump) + '"]');
    document.querySelectorAll('#fsaNav .nav-item').forEach((a) => {
      const on = ownItem ? a.dataset.jump === jump : (a.dataset.view === next && !a.dataset.jump);
      a.classList.toggle('active', on);
    });
  }

  function setView(view, jump, pushUrl) {
    const next = VIEWS.includes(view) ? view : DEFAULT_VIEW;
    document.querySelectorAll('.fsa-page').forEach((p) => { p.hidden = p.dataset.panel !== next; });
    // Clamped report text can only be measured once its page shows (Annual reports is its own page, 10 Dec).
    if (next === 'reports') requestAnimationFrame(checkPlanMore);
    if (next === 'profile') requestAnimationFrame(markCutUrls);
    lightNav(next, jump);
    const target = jump && document.getElementById(jump);
    if (target) target.scrollIntoView({ block: 'start' });
    else document.getElementById('fsaMain').scrollTop = 0;
    if (pushUrl) {
      const url = new URL(location.href);
      url.searchParams.set('view', next);
      url.hash = jump || '';
      history.pushState({ view: next, jump }, '', url);
    }
  }

  function init() {
    document.getElementById('fsaNav').innerHTML = navHtml();
    // No Feedback / Helpdesk at the nav foot (AJ review 10 Dec: there is no helpdesk at IITB, and feedback shouldn't
    // be prominent — NAV-28 dropped).
    // Pages sit straight under .app-main, so the shared rule keeps their heading for screen readers only.
    document.getElementById('bootError').insertAdjacentHTML('beforebegin', PAGES.map(pageHtml).join(''));
    bindReports();

    document.getElementById('fsaNav').addEventListener('click', (e) => {
      const tog = e.target.closest('[data-sub-toggle]');
      if (tog) { toggleNavSub(tog); return; }
      const a = e.target.closest('.nav-item');
      if (!a) return;
      e.preventDefault();
      setView(a.dataset.view, a.dataset.jump, true);
    });
    // Current year / Overall toggle per table (Current year = Jan–Dec; Overall is the default); Reject / Edit / Approve / Approve all on the found records.
    document.getElementById('fsaMain').addEventListener('click', (e) => {
      // Profile card: pencil opens / saves every field; a stat value jumps to its table on its own page.
      const pencil = e.target.closest('[data-profile-edit]');
      if (pencil) { const open = pencil.getAttribute('aria-expanded') !== 'true'; setProfileEdit(open, !open); return; }
      // Profile links and correction requests in the edit panel (LIST-30).
      if (e.target.closest('[data-link-add]')) { const l = draftLinksFromPanel(); l.push({ site: 'other', value: '' }); renderLinksEdit(l); const v = document.querySelectorAll('.fsa-link-value'); if (v.length) v[v.length - 1].focus(); return; }
      const del = e.target.closest('[data-link-del]');
      if (del) { const rows = [...document.querySelectorAll('[data-link-row]')]; const l = draftLinksFromPanel(); l.splice(rows.indexOf(del.closest('[data-link-row]')), 1); renderLinksEdit(l); return; }
      const up = e.target.closest('[data-link-up]');
      if (up) { const rows = [...document.querySelectorAll('[data-link-row]')]; const k = rows.indexOf(up.closest('[data-link-row]')); const l = draftLinksFromPanel(); if (k > 0) { [l[k - 1], l[k]] = [l[k], l[k - 1]]; renderLinksEdit(l); } return; }
      const sim = e.target.closest('[data-crq-sim]');
      if (sim) { simulateCorrected(Number(sim.dataset.crqSim)); return; }
      const go = e.target.closest('[data-goto]');
      if (go) {
        // A profile number jumps to its table — in a merged table, with only its chips ticked and Overall on.
        e.preventDefault();
        const src = go.dataset.goto;
        const owner = ownerOf(src);
        if (!owner) return;
        const id = slug(owner.title);
        if (owner.chips) FILTER[id] = new Set(SRC_CHIPS[src] || owner.chips.map((c) => c.key));
        MODE[id] = 'all';
        PAGE[id] = 1;
        refreshBlock(id);
        const page = pageOf(id);
        if (page) setView(page.id, id, true);
        return;
      }
      if (promotionClick(e)) return;
      const card = e.target.closest('[data-intern-card]');
      if (card) {
        const who = card.dataset.internCard;
        if (INTERN_CARDS.has(who)) INTERN_CARDS.delete(who); else INTERN_CARDS.add(who);
        refreshBlock('students-guided');
        return;
      }
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) { addManual(addBtn.dataset.add); return; }
      const dlBtn = e.target.closest('[data-download]');
      if (dlBtn) { downloadTable(dlBtn.dataset.download); return; }
      const own = e.target.closest('[data-introduced]');
      if (own) {
        const code = own.dataset.introduced;
        if (introduced().has(code)) introduced().delete(code); else introduced().add(code);
        refreshBlock('courses-and-labs');
        refreshProfile();
        const again = document.querySelector(`#courses-and-labs [data-introduced="${code}"]`);
        if (again) again.focus();
        return;
      }
      const one = e.target.closest('[data-approve]');
      if (one) { approve([one.dataset.approve]); return; }
      if (e.target.closest('[data-approve-all]')) { approve(PENDING_REQUESTS.map((p) => p.id)); return; }
      const rej = e.target.closest('[data-reject]');
      if (rej) { reject(rej.dataset.reject); return; }
      const ed = e.target.closest('[data-edit]');
      if (ed) {
        EDITING = EDITING === ed.dataset.edit ? null : ed.dataset.edit;
        refreshPending();
        const first = document.querySelector('[data-edit-row] input');
        if (first) first.focus();
        return;
      }
      if (e.target.closest('[data-edit-cancel]')) { EDITING = null; refreshPending(); return; }
      const sv = e.target.closest('[data-edit-save]');
      if (sv) { saveEdit(sv.dataset.editSave); return; }
      const go2 = e.target.closest('[data-page-go]');
      if (go2 && !go2.disabled) {
        const id = go2.closest('[data-pager]').dataset.pager;
        PAGE[id] = Number(go2.dataset.pageGo);
        refreshBlock(id);
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });   // new page starts at its top
        const cur = document.querySelector(`#${id} .table-pager-btn.is-current`);
        if (cur) cur.focus({ preventScroll: true });
        return;
      }
      const btn = e.target.closest('.seg-toggle button');
      if (!btn) return;
      const block = btn.closest('.fsa-block');
      if (block) { MODE[block.id] = btn.dataset.mode; PAGE[block.id] = 1; refreshBlock(block.id); }
    });
    // Chip filters (checkboxes): tick / untick a type.
    document.getElementById('fsaMain').addEventListener('change', (e) => {
      const sizeSel = e.target.closest('[data-page-size]');
      if (sizeSel) {
        const id = sizeSel.closest('[data-pager]').dataset.pager;
        setPageSize(id, Number(sizeSel.value));
        refreshBlock(id);
        const again = document.querySelector(`#${id} [data-page-size]`);
        if (again) again.focus();
        return;
      }
      const cb = e.target.closest('[data-chip]');
      if (!cb) return;
      const block = cb.closest('.fsa-block');
      const b = block && blockById(block.id);
      if (!b) return;
      const on = chipsOn(b);
      if (cb.checked) on.add(cb.dataset.chip); else on.delete(cb.dataset.chip);
      PAGE[block.id] = 1;
      refreshBlock(block.id);
      const again = document.querySelector(`#${block.id} [data-chip="${cb.dataset.chip}"]`);
      if (again) again.focus();
    });
    // Download CV menu: opens right under the button; closes on pick, outside click or Esc (items are placeholders).
    const cvBtn = document.getElementById('cvDownloadBtn');
    const cvMenu = document.getElementById('cvDownloadMenu');
    const setMenu = (open) => { cvMenu.hidden = !open; cvBtn.setAttribute('aria-expanded', String(open)); };
    cvBtn.addEventListener('click', (e) => { e.stopPropagation(); setMenu(cvMenu.hidden); });
    cvMenu.addEventListener('click', (e) => { if (e.target.closest('.fsa-menu-item')) setMenu(false); });
    document.addEventListener('click', (e) => { if (!cvMenu.hidden && !cvMenu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cvMenu.hidden) { setMenu(false); cvBtn.focus(); } });
    window.addEventListener('popstate', () => setView(currentView(), location.hash.slice(1) || null, false));
    // Profile edit: Enter saves every field, Esc discards.
    document.getElementById('fsaMain').addEventListener('keydown', (e) => {
      const addRow = e.target.closest('[data-add-row]');
      if (addRow && e.key === 'Enter') { e.preventDefault(); addManual(addRow.dataset.addRow); return; }
      if (!e.target.matches('.fsa-field-input')) return;
      if (e.key === 'Enter') { e.preventDefault(); setProfileEdit(false, true); }
      if (e.key === 'Escape') setProfileEdit(false, false);
    });

    const h = location.hash.slice(1);
    // Old table anchors (2026-12-02): both merged into Translation.
    const OLD_JUMP = { 'products-developed': 'translation', commercialisation: 'translation' };
    setView(currentView(), h && !OLD_HASH[h] ? (OLD_JUMP[h] || h) : null, false);
  }

  init();

  MyIITB.MockData.boot().then(() => {
    MyIITB.Chrome.applyHeader();
  }).catch((err) => {
    const el = document.getElementById('bootError');
    el.style.display = 'block';
    el.textContent = 'Seed failed to load. Serve Prototype V3 over HTTP. ' + err.message;
  });
})();
