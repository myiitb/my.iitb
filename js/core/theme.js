/* Light / dark mode (UI-11b, user 23 Dec). Linked in every page's <head> before the page draws, so it never flashes.
   The theme itself is on the page: <html data-theme="staff | external | student"> (Abhikalpa's three audiences).
   The mode is the person's choice from the account menu, kept in localStorage and followed by every open tab. */
(function (global) {
  var MyIITB = (global.MyIITB = global.MyIITB || {});
  var KEY = 'myiitb_v3_mode';
  var root = document.documentElement;
  function read() { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } }
  function apply(mode) { if (mode === 'dark') root.dataset.mode = 'dark'; else delete root.dataset.mode; }
  if (!root.dataset.theme) root.dataset.theme = 'staff';
  apply(read());
  global.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(read()); });
  MyIITB.Theme = {
    isDark: function () { return root.dataset.mode === 'dark'; },
    set: function (mode) { try { localStorage.setItem(KEY, mode); } catch (e) { /* this tab only */ } apply(mode); }
  };
})(window);
