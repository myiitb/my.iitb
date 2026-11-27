/**
 * Prototype V3 — storeObserver.js
 * Cross-tab: another tab mutates localStorage → this tab re-paints
 * on the storage event (if visible) or when you switch back to it.
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});
  const ROOT = 'myiitb_v3_state';
  let paint = null;
  let pending = false;

  function runPaint() {
    if (typeof paint !== 'function') return;
    pending = false;
    try {
      paint(MyIITB.State.getState());
    } catch (e) {
      console.warn('MyIITB storeObserver paint failed', e);
    }
  }

  function onRemoteChange() {
    if (document.hidden) {
      pending = true;
      return;
    }
    runPaint();
  }

  /**
   * @param {function(object|null): void} onPaint
   */
  function subscribe(onPaint) {
    paint = onPaint;
    global.addEventListener('storage', (e) => {
      if (!e.key || e.key === ROOT || e.key.indexOf('myiitb_') === 0) onRemoteChange();
    });
    // Same-tab mutations (localStorage does not fire `storage` in the writer tab).
    global.addEventListener('myiitb:state', () => onRemoteChange());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && pending) runPaint();
    });
    global.addEventListener('focus', () => {
      if (pending) runPaint();
    });
  }

  MyIITB.StoreObserver = { subscribe };
})(window);
