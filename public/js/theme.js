// Loaded blocking in <head> (tiny, cached) so a saved theme applies before first
// paint. Default is "system": nothing stored, no data-theme, CSS follows
// prefers-color-scheme. Only an explicit light/dark choice is persisted.
(function () {
  var KEY = 'ditdit-theme';
  var root = document.documentElement;

  function normalize(value) {
    return value === 'light' || value === 'dark' ? value : 'system';
  }

  function load() {
    try { return normalize(localStorage.getItem(KEY)); } catch (e) { return 'system'; }
  }

  function save(choice) {
    try {
      if (choice === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch (e) {}
  }

  // Browser UI colour: one <meta> per scheme; an override points both at one colour.
  var metas = [].slice.call(document.querySelectorAll('meta[name="theme-color"]'));
  var colors = {};
  metas.forEach(function (m) {
    m.scheme = m.media.indexOf('dark') > -1 ? 'dark' : 'light';
    colors[m.scheme] = m.content;
  });

  function apply(choice) {
    if (choice === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', choice);
    metas.forEach(function (m) { m.content = colors[choice === 'system' ? m.scheme : choice]; });
  }

  var current = load();
  apply(current);

  document.addEventListener('DOMContentLoaded', function () {
    var menu = document.querySelector('[data-theme-menu]');
    if (!menu) return;
    var summary = menu.querySelector('summary');
    var radios = [].slice.call(menu.querySelectorAll('input[name="theme"]'));

    function sync() {
      radios.forEach(function (r) { r.checked = r.value === current; });
    }
    sync();
    menu.hidden = false;

    menu.addEventListener('change', function (e) {
      current = normalize(e.target.value);
      apply(current);
      save(current);
    });

    // Close on Escape, on a click outside and when focus moves elsewhere.
    menu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; summary.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target)) menu.open = false;
    });
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });

    // Keep other open tabs in step. pageshow covers the back/forward cache and
    // browsers that restore old radio states on reload.
    function reload() { current = load(); apply(current); sync(); }
    window.addEventListener('storage', function (e) {
      if (e.key === KEY || e.key === null) reload();
    });
    window.addEventListener('pageshow', reload);
  });
})();
