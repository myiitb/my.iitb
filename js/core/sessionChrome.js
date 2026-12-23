/**
 * Prototype V3 — sessionChrome.js
 * Applies per-tab persona to header; wires Back → role landing (sessionStorage).
 * Avatar opens a role launcher menu (landings in new tabs).
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  let docCloseBound = false;
  let openWrap = null;

  function initial(name) {
    const n = String(name || '').trim();
    return n ? n.charAt(0).toUpperCase() : '?';
  }

  function closeRoleMenu() {
    if (!openWrap) return;
    const menu = openWrap.querySelector('.role-switcher-menu');
    const btn = openWrap.querySelector('.avatar');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
    openWrap = null;
  }

  function roleList() {
    const State = MyIITB.State;
    if (!State || !State.roleDefs) return [];
    try {
      return State.roleDefs(State.getState()) || [];
    } catch (e) {
      return [];
    }
  }

  /* Role groups for the launcher at index.html and the avatar menu (NAV-23, 2026-12-03, user).
   * A cast role not listed here falls into "Other" at the end. */
  const ROLE_GROUPS = [
    { title: 'Faculty', ids: ['pi', 'copi', 'hod'] },
    { title: "Dean's office", ids: ['dean', 'adean'] },
    { title: 'IRCC desks', ids: ['mou', 'ipr', 'legal', 'admin'] },
    { title: 'Accounts', ids: ['accounts-ircc', 'accounts-dealing'] },
    { title: 'Students, staff and candidates', ids: ['student', 'staff', 'candidate'] }
  ];

  function roleGroups(roles) {
    const list = roles || roleList();
    const used = new Set();
    const out = ROLE_GROUPS.map((g) => {
      const rs = g.ids.map((id) => list.find((r) => r.id === id)).filter(Boolean);
      rs.forEach((r) => used.add(r.id));
      return { title: g.title, roles: rs };
    }).filter((g) => g.roles.length);
    const rest = list.filter((r) => !used.has(r.id));
    if (rest.length) out.push({ title: 'Other', roles: rest });
    return out;
  }

  function ensureWrap(avatar) {
    if (avatar.parentElement && avatar.parentElement.classList.contains('role-switcher')) {
      return avatar.parentElement;
    }
    const wrap = document.createElement('div');
    wrap.className = 'role-switcher';
    avatar.parentNode.insertBefore(wrap, avatar);
    wrap.appendChild(avatar);
    return wrap;
  }

  function buildMenu(wrap) {
    const UI = MyIITB.UI;
    const session = MyIITB.State && MyIITB.State.getSession ? MyIITB.State.getSession() : null;
    const currentRoleId = (session && (session.castId || session.role)) || null;
    let menu = wrap.querySelector('.role-switcher-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'role-switcher-menu';
      menu.setAttribute('role', 'menu');
      menu.hidden = true;
      wrap.appendChild(menu);
    }

    const row = (r) => {
      const active = r.id === currentRoleId;
      const home = r.home ? MyIITB.State.toPagePath(r.home) : MyIITB.State.toRootPath('./');
      const sub = [r.name, r.dept].filter(Boolean).join(' · ');
      return `
        <button type="button" class="role-switcher-item${active ? ' is-current' : ''}"
          role="menuitem" data-role-home="${UI.escapeHtml(home)}"
          ${active ? 'aria-current="true"' : ''}>
          <span class="role-switcher-initial">${UI.escapeHtml(initial(r.name || r.label))}</span>
          <span class="role-switcher-text">
            <span class="role-switcher-label">${UI.escapeHtml(r.label || r.id)}</span>
            ${sub ? `<span class="role-switcher-sub">${UI.escapeHtml(sub)}</span>` : ''}
          </span>
          ${active ? '<span class="role-switcher-now">This tab</span>' : ''}
        </button>`;
    };
    const groups = roleGroups();
    const rows = groups.map((g) => `
      <p class="role-switcher-group">${UI.escapeHtml(g.title)}</p>
      ${g.roles.map(row).join('')}`).join('');

    const onLauncher = !MyIITB.ROOT; // only the role launcher sits at the V3 root
    const launcher = MyIITB.State.toRootPath('./');
    // NAV-24 (2026-12-03, user): the usual account menu under the avatar, with the role switcher already open beside it.
    const me = roleList().find((r) => r.id === currentRoleId) || {};
    const myName = (session && session.name) || me.name || '';
    const myLine = [me.label || (session && session.label) || '', me.dept].filter(Boolean).join(' · ');
    menu.innerHTML = `
      <div class="role-switcher-panel account-panel">
        <div class="account-head">
          <span class="role-switcher-initial">${UI.escapeHtml(initial(myName || myLine))}</span>
          <span class="role-switcher-text">
            <span class="role-switcher-label">${UI.escapeHtml(myName || 'Not signed in')}</span>
            ${myLine ? `<span class="role-switcher-sub">${UI.escapeHtml(myLine)}</span>` : ''}
          </span>
        </div>
        <div class="account-list">
          <a class="account-item" href="#" role="menuitem" data-account-noop>My profile</a>
          <a class="account-item" href="#" role="menuitem" data-account-noop>Settings</a>
          <a class="account-item" href="#" role="menuitem" data-account-mode>${MyIITB.Theme && MyIITB.Theme.isDark() ? 'Light mode' : 'Dark mode'}</a>
          <a class="account-item" href="#" role="menuitem" data-account-noop>Help</a>
        </div>
        <a class="account-item account-signout" href="${UI.escapeHtml(launcher)}" role="menuitem">Sign out</a>
      </div>
      <div class="role-switcher-panel roles-panel">
        <p class="role-switcher-heading">Open role in a new tab</p>
        <div class="role-switcher-list">${rows || '<p class="role-switcher-empty">No roles in seed.</p>'}</div>
        ${onLauncher ? '' : `<a class="role-switcher-footer" href="${UI.escapeHtml(launcher)}" target="_blank" rel="noopener">All roles</a>`}
      </div>`;

    // Prototype: My profile / Settings / Help go nowhere yet (like the header settings icon).
    menu.querySelectorAll('[data-account-noop]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); closeRoleMenu(); }));
    // Light / dark (UI-11b): every open tab follows. The label names what a click gives.
    const mode = menu.querySelector('[data-account-mode]');
    if (mode) mode.addEventListener('click', (e) => {
      e.preventDefault();
      const dark = !MyIITB.Theme.isDark();
      MyIITB.Theme.set(dark ? 'dark' : 'light');
      mode.textContent = dark ? 'Light mode' : 'Dark mode';
    });
    // Sign out = leave this tab's role and go back to the role launcher.
    const out = menu.querySelector('.account-signout');
    if (out) out.addEventListener('click', () => { try { MyIITB.State.clearSession(); } catch (e) { /* no store */ } });

    menu.querySelectorAll('[data-role-home]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const home = btn.getAttribute('data-role-home');
        if (home) window.open(home, '_blank', 'noopener');
        closeRoleMenu();
      });
    });

    return menu;
  }

  function bindOneAvatar(avatar) {
    if (!avatar || avatar.dataset.roleSwitcher === '1') return;
    avatar.dataset.roleSwitcher = '1';
    avatar.setAttribute('role', 'button');
    avatar.setAttribute('tabindex', '0');
    avatar.setAttribute('aria-haspopup', 'menu');
    avatar.setAttribute('aria-expanded', 'false');
    avatar.setAttribute('aria-label', 'Open role in another tab');
    if (!avatar.getAttribute('title')) {
      avatar.setAttribute('title', 'Switch role (opens in new tab)');
    }

    const wrap = ensureWrap(avatar);

    function toggle(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const menu = buildMenu(wrap);
      const willOpen = menu.hidden;
      if (openWrap && openWrap !== wrap) closeRoleMenu();
      menu.hidden = !willOpen;
      avatar.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      openWrap = willOpen ? wrap : null;
    }

    avatar.addEventListener('click', toggle);
    avatar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') toggle(e);
      if (e.key === 'Escape') closeRoleMenu();
    });
  }

  function bindRoleSwitcher(scope) {
    const root = scope || document;
    root.querySelectorAll('.avatar').forEach(bindOneAvatar);

    if (!docCloseBound) {
      docCloseBound = true;
      document.addEventListener('click', (e) => {
        if (openWrap && !openWrap.contains(e.target)) closeRoleMenu();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeRoleMenu();
      });
    }
  }

  function applyHeader() {
    const UI = MyIITB.UI;
    const State = MyIITB.State;
    if (!State || !UI) return null;
    const session = State.getSession();
    if (!session || !session.role) return null;

    const avatar = document.querySelector('.app-header .avatar');
    if (avatar) avatar.textContent = initial(session.name || session.label);

    document.querySelectorAll('[data-back-home]').forEach((btn) => {
      if (btn.dataset.backHomeBound === '1') return;
      btn.dataset.backHomeBound = '1';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        location.href = State.homeUrl();
      });
    });

    document.querySelectorAll('.app-header [data-settings]').forEach((link) => {
      if (link.dataset.settingsBound === '1') return;
      link.dataset.settingsBound = '1';
      link.addEventListener('click', (e) => e.preventDefault());
    });

    bindRoleSwitcher(document);
    return session;
  }

  function goHome() {
    location.href = MyIITB.State.homeUrl();
  }

  /**
   * Detail pages (project/staff/compliance-detail) use the same nav sidebar as
   * the hubs now, instead of a per-record context sidebar — this just marks
   * which of its (role-gated) links is "here" for the page it's called from.
   * IPR pages pass 'ipr-only' since drona/ipr/'s own sidebar has no
   * cross-links to Projects/Team/MOUs, only itself.
   */
  /**
   * Left nav (UI rule 6, 2026-11-11): one list on every hub and detail page —
   * Projects · MOUs and agreements · Human resources · IPR · Ethics · Internships.
   * Faculty roles (PI, Co-PI, Head, Dean…) see all of it; desk teams keep only their own slice,
   * as before. Ethics / Internships are greyed "Coming soon" items.
   */
  const NAV_ALL = ['projects', 'mous', 'team', 'ipr', 'ethics', 'internships'];
  /* One left nav for every role, same items in the same order (AJ review 2026-11-20). Each role still opens on its
     own section first (Dashboard.hubNavForRole). */
  function navItemsForRole() {
    return NAV_ALL.slice();
  }

  function bindHubNav(activeView) {
    const State = MyIITB.State;
    const session = (State && State.getSession && State.getSession()) || {};
    const nav = document.querySelector('.app-sidebar .nav-list');
    if (!nav) return;
    const onIpr = activeView === 'ipr-only' || activeView === 'ipr';
    const here = onIpr ? 'ipr' : activeView;
    const allowed = navItemsForRole(session.role, onIpr);
    nav.querySelectorAll('.nav-item[data-view]').forEach((link) => {
      const view = link.dataset.view;
      link.hidden = allowed.indexOf(view) === -1;
      link.classList.toggle('active', view === here);
    });
  }

  /* Tab title = the signed-in person's name, on every page (2026-11-20, user) — not the role, app or page name.
     Pages that set their own title later are put back to the name. No one signed in (the sign-in page) = untouched. */
  function personTitle() {
    let s = null;
    try { s = JSON.parse(global.sessionStorage.getItem('myiitb_v3_session') || 'null'); } catch (e) { s = null; }
    return s && s.name ? s.name + ' — MyIITB V3' : '';
  }
  let titleWatched = false;
  function keepPersonTitle() {
    if (!global.MyIITB || !global.MyIITB.ROOT) return; // the sign-in page (at the V3 root) keeps its own title
    // The name is read each time: right after sign-in the landing saves the session after this first runs.
    const fix = () => { const want = personTitle(); if (want && document.title !== want) document.title = want; };
    fix();
    if (titleWatched) return;
    titleWatched = true;
    let el = document.querySelector('title');
    if (!el) { el = document.createElement('title'); document.head.appendChild(el); }
    new MutationObserver(fix).observe(el, { childList: true, characterData: true, subtree: true });
  }
  /* IPR and Human resources greyed in the left nav like Ethics / Internships (2026-11-20, user): not
     clickable. Their pages still open from To Do items and direct links. */
  const SOON_NAV = ['ipr', 'team'];
  /* Same left nav order for every role (2026-11-24, user — AJ review A8: people give directions over the phone,
     "second option, MOUs"). The MOU team's MOUs-first reorder (23 Nov) is gone; use deep links instead. */
  /* Dean dashboard in the left nav, just above Projects (2026-11-23, user — was a card on the Dean tab). Dean and
     Associate Dean only (session role 'dean'). No data-view, so bindHubNav leaves it alone. */
  function deanDashboardNav() {
    let s = null;
    try { s = JSON.parse(global.sessionStorage.getItem('myiitb_v3_session') || 'null'); } catch (e) { s = null; }
    if (!s || s.role !== 'dean') return;
    const here = /\/drona\/dashboard\/(index\.html)?$/.test(global.location.pathname);
    document.querySelectorAll('.app-sidebar .nav-list').forEach((list) => {
      if (list.querySelector(':scope > .nav-item[data-nav="dashboard"]')) return;
      const projects = list.querySelector(':scope > .nav-item[data-view="projects"]');
      if (!projects) return;
      const a = document.createElement('a');
      a.className = 'nav-item' + (here ? ' active' : '');
      a.setAttribute('data-nav', 'dashboard');
      a.href = MyIITB.ROOT + 'drona/dashboard/';
      a.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-bar-chart"></use></svg>Dashboard';
      list.insertBefore(a, projects);
      if (here) list.querySelectorAll(':scope > .nav-item.active:not([data-nav="dashboard"])').forEach((x) => x.classList.remove('active'));
    });
  }
  function greySoonNav() {
    document.querySelectorAll('.nav-item[data-view]:not(.nav-sub-item)').forEach((link) => {
      if (SOON_NAV.indexOf(link.dataset.view) === -1 || link.classList.contains('is-disabled')) return;
      link.classList.add('is-disabled');
      link.classList.remove('active');
      link.setAttribute('aria-disabled', 'true');
      link.removeAttribute('href');
      // Greyed only — no "Coming soon" tag (2026-11-22, user).
    });
    document.querySelectorAll('#teamSubNav').forEach((sub) => { sub.hidden = true; });
  }
  if (global.document) {
    // Capture phase: beats the hub's own nav click handlers.
    document.addEventListener('click', (e) => {
      const link = e.target.closest && e.target.closest('.nav-item.is-disabled');
      if (link) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    const boot = () => { keepPersonTitle(); greySoonNav(); deanDashboardNav(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
    global.addEventListener('load', () => { keepPersonTitle(); greySoonNav(); deanDashboardNav(); });
  }

  MyIITB.Chrome = { applyHeader, goHome, initial, bindRoleSwitcher, closeRoleMenu, bindHubNav, navItemsForRole, roleGroups };
})(window);
