/*
  Faculty Self Assessment portal (pages/faculty-assessment-report.html)
  Entry: my.iitb landing > Employee tab > "Faculty Portal" applet (renamed 2026-11-16). Opens on Profile (?view=profile).

  IA from the reverse card sort + interviews (2026-11-13, "Final IA" sheet in
  Reference Material/FSA Intervieqws/reverse card sorting.xlsx):
    Left nav = the 7 headings, ONE PAGE PER HEADING. The portal OPENS ON PROFILE.
    No Dashboard page (2026-11-17, user): its parts sit on Profile — profile card · Your CV · "Check this newly found
    information about you" (only while there is some; Reject · Edit · Approve) · Academic record · Professional
    experience (IITB promotions folded in) · Awards · Previous year reports (View → document viewer).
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
      B('Products developed', 'Manual', ['Product', 'Target industry', 'Phase', 'Associated IP', 'Status']),
      B('Commercialisation', 'IRCC', ['Name', 'Type', 'Role', 'With', 'Revenue or equity', 'Year'], { rowsFn: () => commercialRows() }),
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
    ]}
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
    'Products developed': "List of all products, software tools and systems you've developed from your research that aren't commercially available yet. Please add any new ones.",
    'Commercialisation': "List of all technologies you've transferred or licensed to industry, and startups you've founded. Data is from IRCC.",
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
  const OLD_HASH = { 'courses-taught': 'teaching', 'faculty-advising': 'services', 'to-the-institute': 'services', 'to-the-profession': 'services' };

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
  // dates in mono, a range stacked on two lines.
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
    if (c.num) return `<td class="num${c.center || CENTER_COLS.includes(col) ? ' is-center' : ''}">${esc(c.main)}</td>`;
    if (c.html != null) return `<td>${c.html}</td>`;   // trusted html built in this file
    // Equal facts (contact): plain stacked lines in one style, no main value (rule 14).
    if (c.stack) return `<td>${c.stack.length ? c.stack.map((l) => `<p class="fsa-stack" title="${esc(l)}">${esc(l)}</p>`).join('') : '—'}</td>`;
    if (c.mono) return `<td${RIGHT_COLS.includes(col) ? ' class="is-right"' : ''}><span class="num fsa-date">${(c.lines || [c.main]).map(esc).join('<br>')}</span></td>`;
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
  // Feedback = the course feedback score from ASC, as it comes through (2026-11-19, user — the quote idea was dropped).
  const feedbackCell = (r) => r.cells[3];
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
  const SERVICE_ROWS = [
    { from: 2015, to: 2016, service: 'sabbatical', cells: ['University of Delaware, USA', 'Research visit', { mono: true, main: '01 Jul 2015' }, { mono: true, main: '30 Jun 2016' }] },
    { from: 2019, to: 2021, service: 'lien', cells: ['A national research laboratory', 'Deputation', { mono: true, main: '01 Aug 2019' }, { mono: true, main: '31 Jul 2021' }] },
    { from: 2023, to: 2023, service: 'sabbatical', cells: ['TU Delft, Netherlands', 'Visiting Professor', { mono: true, main: '01 Jan 2023' }, { mono: true, main: '30 Jun 2023' }] }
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
    'products-developed': null,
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
    const noun = kinds && kinds.length === 1 ? b.chips.find((c) => c.key === kinds[0]).label.replace(/s$/, '').toLowerCase() : '';
    const cells = b.cols.map((col, i) => {
      if (col === 'Status') return '<td class="col-status"></td>';
      const ph = i === 0 ? `Add ${noun ? 'an ' + noun : col.toLowerCase()}` : DATE_COLS.includes(col) ? (col === 'Period' ? 'Jul 2024 – Present' : 'Year') : col;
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
        : { main: v, ref: label, meta: [] };   // Programme is its own column there
      if (col === 'Status') return { status: true, main: 'Added by you', meta: [] };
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

  function blockTableHtml(b) {
    const rows = blockRows(b);
    const base = b.rowsFn ? b.rowsFn() : (DATA[slug(b.title)] || []);
    const msg = !base.length ? 'No records yet.'
      : !modeRows(b).length ? 'Nothing in ' + CURRENT_YEAR + '. Switch to Overall to see earlier records.'
      : 'Nothing of the ticked types. Tick another type above.';
    const html = tableHtml(b.cols, rows, msg);
    return slug(b.title) in MANUAL ? html.replace('<tbody>', '<tbody>' + addRowHtml(b)) : html;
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
  const FIELDS = [
    'Full name', 'Date of birth', 'Employee ID (SAP)', 'Employee ID (legacy)', 'Institutional email', 'Department email',
    'Personal email', 'Phone', 'Present post', 'Date of joining the present post', 'Date of joining IIT Bombay', 'Academic unit',
    'Present residential address', 'Area of specialization', 'Scopus Author ID', 'ORCID iD', 'Google Scholar', 'LinkedIn',
    'Website', 'GitHub', 'YouTube', 'X (Twitter)', 'Instagram', 'Behance'
  ].map((l) => [l, profileVal('personal-details', l) || profileVal('scopus-google-scholar-and-orcid', l)]);
  const fv = (label) => { const hit = FIELDS.find(([l]) => l === label); return hit && hit[1] ? hit[1] : ''; };
  const WIDE_FIELDS = ['Present residential address', 'Area of specialization', 'Academic unit'];

  // Icon links under the photo — only the ones the faculty member has given.
  const PROFILE_LINKS = [
    ['Institutional email', 'mail', 'Email', (v) => `mailto:${v}`],
    ['Website', 'globe', 'Website'],
    ['LinkedIn', 'linkedin', 'LinkedIn'],
    ['Google Scholar', 'scholar', 'Google Scholar'],
    ['Scopus Author ID', 'link', 'Scopus profile', (v) => `https://www.scopus.com/authid/detail.uri?authorId=${encodeURIComponent(v)}`],
    ['ORCID iD', 'link', 'ORCID profile', (v) => `https://orcid.org/${encodeURIComponent(v)}`],
    ['Behance', 'behance', 'Behance'], ['GitHub', 'github', 'GitHub'], ['YouTube', 'youtube', 'YouTube'],
    ['X (Twitter)', 'twitter', 'X (Twitter)'], ['Instagram', 'instagram', 'Instagram']
  ];
  const asUrl = (v) => (/^(https?:|mailto:)/i.test(v) ? v : `https://${v}`);
  function profileLinksHtml() {
    const links = PROFILE_LINKS.map(([field, ic, label, toHref]) => {
      const v = fv(field);
      return v ? { ic, label, href: toHref ? toHref(v) : asUrl(v) } : null;
    }).filter(Boolean);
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
        <div class="fsa-photo" role="img" aria-label="Profile photo"><span>${esc(initials)}</span></div>
        ${profileLinksHtml()}
      </div>
      <div class="fsa-profile-main">
        <p class="fsa-profile-name">${esc(name)}</p>
        ${meta.map((m, i) => `<p class="fsa-profile-meta${i === 0 ? ' is-primary' : ''}">${esc(m)}</p>`).join('')}
        <div class="fsa-profile-tags">${sinceTags().map((t) => `<span class="fsa-tag">${esc(t)}</span>`).join('')}</div>
      </div>
      ${dl([['Employee ID (SAP)', fv('Employee ID (SAP)')], ['Employee ID (legacy)', fv('Employee ID (legacy)')], ['Scopus ID', fv('Scopus Author ID')], ['ORCID iD', fv('ORCID iD')]], 'fsa-profile-ids')}
      ${dl([['Email', fv('Institutional email')], ['Department email', fv('Department email')], ['Personal email', fv('Personal email')], ['Phone', fv('Phone')]], 'fsa-profile-reach')}`;
  }

  // Profile cards (agreed 2026-11-20, user — replaces v7's grouped cards): six same-size cards in one row, no group
  // headings, our card style. Course feedback · Students taught · New courses introduced · Interns hosted ·
  // Publications · RDF balance. Counted live from the tables, except the FICTIONAL placeholders below (department /
  // institute feedback averages, responses, RDF balance) — flagged on the card until ASC / IRCC data comes in.
  const rowsOf = (id) => DATA[id] || [];
  const lakhCr = (n) => (!n ? '—' : n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);
  const DUMMY = { deptAvg: '4.1', instiAvg: '3.9', responses: 214, rdf: 840000, rdfAsOf: '20 Nov 2026' };
  function profileStats() {
    const pubs = rowsOf('publications');
    const teach = rowsOf('courses').concat(rowsOf('labs'));
    // Own feedback: mean of the course scores of the last two years.
    const recent = rowsOf('courses').filter((r) => (r.from || 0) >= CURRENT_YEAR - 2).map((r) => Number(cellText(r.cells[3]))).filter((n) => n > 0);
    const own = recent.length ? (recent.reduce((a, b) => a + b, 0) / recent.length).toFixed(1) : '—';
    // Interns hosted, all years: Internal (IITB / IRCC sponsored) vs External (zero parts dropped).
    const interns = rowsOf('interns');
    const internIn = interns.filter((r) => /^Internal/i.test(cellText(r.cells[1]))).length;
    const internSplit = [['Internal', internIn], ['External', interns.length - internIn]].filter(([, n]) => n).map(([l, n]) => `${l} ${n}`).join(' · ');
    // Students taught split by course level (UG / PG from the course's reference line) — ASC gives the level per course,
    // not each student's programme, so UG / PG is as fine as it goes (2026-11-20, user). Zero parts are dropped.
    const strength = (r) => Number(cellText(r.cells[2])) || 0;
    const lvl = (re) => teach.filter((r) => re.test(r.cells[0].ref || '')).reduce((n, r) => n + strength(r), 0);
    const ug = lvl(/· UG ·/), pg = lvl(/· PG ·/), allTaught = teach.reduce((n, r) => n + strength(r), 0);
    const teachSplit = [['UG', ug], ['PG', pg], ['Other', allTaught - ug - pg]].filter(([, n]) => n).map(([l, n]) => `${l} ${n.toLocaleString('en-IN')}`).join(' · ');
    // Publications by type, all years (zero types dropped).
    const pubType = (r) => { const t = (r.cells[0].ref || '').split(' · ')[0];
      return /^Journal/.test(t) ? 'Journal' : /^Conference/.test(t) ? 'Conference' : /Chapter/.test(t) ? 'Chapter' : /Book|Monograph/.test(t) ? 'Book' : 'Other'; };
    const pubSplit = ['Journal', 'Conference', 'Book', 'Chapter', 'Other'].map((k) => [k, pubs.filter((r) => pubType(r) === k).length])
      .filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(' · ');
    // [group, tone, [[label, value, jump-to block, meta lines[], dummy?]]]
    return [
      ['Teaching', 'blue', [
        // One short line; the period and response count move to the hover text (2026-11-20, user: too much text).
        ['Course feedback', own, 'courses', [`Dept average ${DUMMY.deptAvg}`, `Insti average ${DUMMY.instiAvg}`], true,
          `Your average over the last 2 years (${DUMMY.responses} responses). Dept / Insti average = all courses in your department / the institute over the same years.`],
        ['Students taught', teach.reduce((s, r) => s + (Number(cellText(r.cells[2])) || 0), 0).toLocaleString('en-IN'), 'courses', [teachSplit]],
        ['New courses introduced', String(newCourseCount()), 'courses', ['All years']]]],
      // Students graduated, Citations, Active projects dropped; Currently guiding swapped for New courses + Interns (2026-11-20, user).
      ['Guidance', 'green', [
        ['Interns hosted', String(interns.length), 'interns', [internSplit]]]],
      ['Research', 'teal', [
        ['Publications', String(pubs.length), 'publications', [pubSplit]]]],
      ['Funds', 'amber', [
        ['RDF balance', lakhCr(DUMMY.rdf), null, [`As of ${DUMMY.rdfAsOf} across all your RDF accounts`], true]]]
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

  function profileCardHtml(b) {
    const inputs = FIELDS.map(([label], i) => `
      <label class="fsa-field${WIDE_FIELDS.includes(label) ? ' is-wide' : ''}">
        <span class="fsa-field-label">${esc(label)}</span>
        <input class="field-input fsa-field-input" type="text" data-field-idx="${i}" placeholder="—">
      </label>`).join('');
    return `<div class="fsa-block" id="${slug(b.title)}">
      <h3 class="sr-only">${esc(b.title)}</h3>
      <div class="fsa-fields-card" data-profile-card>
        <div class="fsa-profile-card">
          <div class="fsa-profile-header" data-profile-header>${profileHeaderHtml()}</div>
          <button type="button" class="fsa-icon-btn fsa-profile-edit" data-profile-edit aria-expanded="false" aria-label="Edit personal details">${icon('edit')}</button>
        </div>
        <div class="fsa-profile-stats is-new" data-profile-stats>${profileStatsHtml()}</div>
        <div class="fsa-fields-panel" data-fields-panel hidden><div class="fsa-fields-grid">${inputs}</div></div>
      </div>
    </div>`;
  }

  function refreshProfile() {
    const h = document.querySelector('[data-profile-header]');
    const s = document.querySelector('[data-profile-stats]');
    if (h) h.innerHTML = profileHeaderHtml();
    if (s) s.innerHTML = profileStatsHtml();
  }
  function setProfileEdit(open, save) {
    const card = document.querySelector('[data-profile-card]');
    if (!card) return;
    const inputs = card.querySelectorAll('.fsa-field-input');
    if (open) inputs.forEach((inp) => { inp.value = FIELDS[Number(inp.dataset.fieldIdx)][1] || ''; });
    if (!open && save) { inputs.forEach((inp) => { FIELDS[Number(inp.dataset.fieldIdx)][1] = inp.value.trim(); }); refreshProfile(); }
    const btn = card.querySelector('[data-profile-edit]');
    card.querySelector('[data-fields-panel]').hidden = !open;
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
    'sponsored-projects': ['sponsored'], 'consultancy-projects': ['consultancy'] };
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

  // Profile (2026-11-19, user). Order:
  //   profile card · Your CV · newly found information (only while there is some) · Academic record … Awards · Previous year reports
  function pageHtml(p) {
    let body;
    if (p.id === 'profile') {
      const [card, ...rest] = p.blocks;
      body = blockHtml(card) + cvBlockHtml() + foundBlockHtml() + rest.map(blockHtml).join('') + reportsBlockHtml();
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
  function cvBlockHtml() {
    return `<div class="fsa-block" id="your-cv">
        <div class="fsa-block-head"><div class="fsa-block-title"><h3 class="fsa-block-heading">Your CV</h3></div></div>
        <div class="fsa-cv-lines">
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
  function reportsBlockHtml() {
    return `<div class="fsa-block" id="previous-reports">
        <div class="fsa-block-head"><div class="fsa-block-title"><h3 class="fsa-block-heading">Previous year reports</h3></div></div>
        ${tableHtml(['Year', 'Submitted'], (SAMPLE.overview || []).map((r) => ({ cells: [r.cells[0], r.cells[2]] })), 'No reports yet.', '<span class="sr-only">Actions</span>',
          (r) => `<td class="fsa-dl-col"><a class="btn-outline fsa-dl-btn" href="document.html?doc=fsa.${encodeURIComponent(mainOf(r.cells[0]))}" target="_blank" rel="noopener">View</a></td>`)}
      </div>`;
  }

  function navHtml() {
    const item = (view, label, ic) =>
      `<a class="nav-item" href="?view=${view}" data-view="${view}">${icon(ic)}${esc(label)}</a>`;
    let html = '';
    PAGES.forEach((p) => {
      html += item(p.id, p.label, p.icon);
      if (p.subnav) {
        html += `<div class="nav-sub nav-tree" data-sub="${p.id}" hidden>${p.blocks.map((b) =>
          `<a class="nav-item nav-sub-item" href="?view=${p.id}#${slug(b.title)}" data-view="${p.id}" data-jump="${slug(b.title)}">${esc(b.title)}</a>`).join('')}</div>`;
      }
    });
    return html;
  }

  function currentView() {
    const q = (new URLSearchParams(location.search).get('view') || '').toLowerCase();
    if (VIEWS.includes(q)) return q;
    if (OLD_VIEW[q]) return OLD_VIEW[q];
    const h = location.hash.slice(1);
    if (OLD_HASH[h]) return OLD_HASH[h];
    return DEFAULT_VIEW;
  }

  function setView(view, jump, pushUrl) {
    const next = VIEWS.includes(view) ? view : DEFAULT_VIEW;
    document.querySelectorAll('.fsa-page').forEach((p) => { p.hidden = p.dataset.panel !== next; });
    // Sub-items open while you are on their page and fold away when you leave (2026-11-20, user).
    document.querySelectorAll('#fsaNav .nav-sub').forEach((s) => { s.hidden = s.dataset.sub !== next; });
    document.querySelectorAll('#fsaNav .nav-item').forEach((a) => {
      const on = jump ? a.dataset.jump === jump : (a.dataset.view === next && !a.dataset.jump);
      a.classList.toggle('active', on);
    });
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
    // Pages sit straight under .app-main, so the shared rule keeps their heading for screen readers only.
    document.getElementById('bootError').insertAdjacentHTML('beforebegin', PAGES.map(pageHtml).join(''));

    document.getElementById('fsaNav').addEventListener('click', (e) => {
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
        refreshBlock(id);
        const page = pageOf(id);
        if (page) setView(page.id, id, true);
        return;
      }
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
      const btn = e.target.closest('.seg-toggle button');
      if (!btn) return;
      const block = btn.closest('.fsa-block');
      if (block) { MODE[block.id] = btn.dataset.mode; refreshBlock(block.id); }
    });
    // Chip filters (checkboxes): tick / untick a type.
    document.getElementById('fsaMain').addEventListener('change', (e) => {
      const cb = e.target.closest('[data-chip]');
      if (!cb) return;
      const block = cb.closest('.fsa-block');
      const b = block && blockById(block.id);
      if (!b) return;
      const on = chipsOn(b);
      if (cb.checked) on.add(cb.dataset.chip); else on.delete(cb.dataset.chip);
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
    setView(currentView(), h && !OLD_HASH[h] ? h : null, false);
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
