/**
 * Prototype V3 — mockData.js
 * Prefers embedded MyIITB.SEED (js/seedData.js) so pages work via file:// double-click.
 * When served over HTTP, still tries fetch to pick up JSON edits without regenerating.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function embeddedSeed() {
    return MyIITB.SEED ? clone(MyIITB.SEED) : null;
  }

  function seedUrl() {
    const path = MyIITB.State.toRootPath('data/initial_state.json');
    try {
      return new URL(path, location.href).href;
    } catch (e) {
      return path;
    }
  }

  async function loadSeed() {
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    if (isHttp) {
      try {
        const res = await fetch(seedUrl(), { cache: 'no-store' });
        if (res.ok) return res.json();
      } catch (e) {
        /* fall through to embed */
      }
    }
    const embed = embeddedSeed();
    if (embed) return embed;
    throw new Error('No seed available. Include js/seedData.js, or serve over HTTP.');
  }

  /** Every page boots through here, so the hiring deadline sweep runs everywhere (closes
   * advertisements whose deadline passed — candidate portal stops listing them). */
  async function boot(options) {
    const state = await bootInner(options);
    try {
      const a = MyIITB.State.sweepHiringDeadlines && MyIITB.State.sweepHiringDeadlines();
      // Open MOUs with no activity for the set months → warned, then Abandoned (2026-11-23).
      const b = MyIITB.State.sweepMouInactivity && MyIITB.State.sweepMouInactivity();
      if (a || b) return MyIITB.State.getState();
    } catch (e) { /* sweep is best-effort */ }
    return state;
  }

  async function bootInner(options) {
    const opts = options || {};
    const State = MyIITB.State;
    if (!State) throw new Error('stateManager.js must load before mockData.js');

    if (opts.forceReset) {
      const seed = await loadSeed();
      State.resetFromSeed(seed);
      return State.getState();
    }

    let state = State.getState();
    if (state && Array.isArray(state.projects)) {
      try {
        const seed = await loadSeed();
        // Seed revision: bump "seedRevision" in data/initial_state.json (and regenerate
        // js/seedData.js) whenever the seed DATA changes. Every browser holding an older
        // store then reloads from the seed once, automatically — no "Reset store" needed.
        // Demo actions taken since the last revision are discarded on that one reload.
        if (seed.seedRevision && state.seedRevision !== seed.seedRevision) {
          console.info('MyIITB: seed revision ' + (state.seedRevision || 'none') + ' → ' + seed.seedRevision + ', store reloaded from seed.');
          State.resetFromSeed(seed);
          return State.getState();
        }
        const seedRoles = seed.cast && seed.cast.roles;
        const stateRoles = state.cast && state.cast.roles;
        const needsCast =
          seedRoles &&
          (!stateRoles ||
            stateRoles.length !== seedRoles.length ||
            !stateRoles[0] ||
            !stateRoles[0].landingTabs);
        const seedStatuses = seed.statuses && seed.statuses.projects;
        const stateStatuses = state.statuses && state.statuses.projects;
        const needsStatuses =
          seedStatuses &&
          (!stateStatuses ||
            stateStatuses['awaiting-dean'] !== seedStatuses['awaiting-dean'] ||
            !stateStatuses['claim-funds']);
        let dirty = false;
        if (needsCast) { state.cast = seed.cast; dirty = true; }
        if (needsStatuses) { state.statuses = seed.statuses; dirty = true; }
        // New status names (2026-11-22): merge missing keys in place, no seed bump.
        if (!needsStatuses && seed.statuses && state.statuses) {
          Object.keys(seed.statuses).forEach((k) => {
            const want = seed.statuses[k] || {};
            const have = state.statuses[k] || (state.statuses[k] = {});
            Object.keys(want).forEach((key) => { if (!(key in have)) { have[key] = want[key]; dirty = true; } });
          });
        }
        if (!Array.isArray(state.reminders)) { state.reminders = []; dirty = true; }
        if (!Array.isArray(state.applications)) { state.applications = []; dirty = true; }
        if (!state.candidateProfile && seed.candidateProfile) {
          state.candidateProfile = seed.candidateProfile;
          dirty = true;
        }
        // Keep landingTabs in sync with seed when tabs change (no full reset needed)
        if (seedRoles && stateRoles) {
          seedRoles.forEach((seedRole) => {
            const stateRole = stateRoles.find((r) => r.id === seedRole.id);
            if (!stateRole || !seedRole.landingTabs) return;
            const want = seedRole.landingTabs.join('|');
            const have = (stateRole.landingTabs || []).join('|');
            if (want !== have) {
              stateRole.landingTabs = seedRole.landingTabs.slice();
              if (seedRole.landingDefaultTab) stateRole.landingDefaultTab = seedRole.landingDefaultTab;
              dirty = true;
            }
            if (seedRole.id === 'candidate') {
              if (seedRole.name) stateRole.name = seedRole.name;
              if (seedRole.welcomeName) stateRole.welcomeName = seedRole.welcomeName;
            }
          });
        }
        if (state.candidateProfile && seed.candidateProfile &&
            state.candidateProfile.desiredField == null &&
            seed.candidateProfile.desiredField != null) {
          state.candidateProfile.desiredField = seed.candidateProfile.desiredField;
          dirty = true;
        }
        if (dirty) State.setState(state);
      } catch (e) {
        console.warn('Seed soft-upgrade skipped:', e.message);
      }
      return State.getState();
    }

    const seed = await loadSeed();
    return State.ensureState(seed);
  }

  MyIITB.MockData = { loadSeed, boot, seedUrl, embeddedSeed };
})(window);
