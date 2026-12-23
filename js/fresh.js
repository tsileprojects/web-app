// 23-Dec-2026: makes the browser always load the newest version of this page (GitHub Pages caches pages for 10 minutes)
(function () {
  try {
    var me = document.currentScript && document.currentScript.getAttribute('data-ver'); if (!me) return;
    var key = 'fresh_' + location.pathname;
    fetch(location.pathname + '?nc=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/data-ver="([^"]+)"/); if (!m || m[1] === me) return;
      if (sessionStorage.getItem(key) === m[1]) return;   // already tried once for this version
      sessionStorage.setItem(key, m[1]);
      var q = location.search.replace(/([?&])v=[^&]*&?/, '$1').replace(/[?&]$/, '');
      location.replace(location.pathname + (q ? q + '&' : '?') + 'v=' + encodeURIComponent(m[1]) + location.hash);
    }).catch(function () {});
  } catch (e) {}
})();
