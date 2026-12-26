/* TSPL App in-app viewer helper - loaded on every portal page */
// Inside the TSPL App viewer (25-Dec-2026): links stay inside the app, Home / Log out go back to the app
(function () {
    if (window.__tsplIn) return; window.__tsplIn = 1;
    try {
        if (self === top || top.location.host !== location.host || !/\/m\.html$/.test(top.location.pathname)) return;
        document.addEventListener('click', function (e) {
            var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
            var h = a.getAttribute('href') || ''; if (/^(#|javascript:|mailto:|tel:)/i.test(h)) return;
            var u; try { u = new URL(h, location.href); } catch (x) { return; }
            var pg = u.pathname.split('/').pop();
            if (u.host === location.host && /^(index|main_ho|home|home_classic|m)\.html$|^unit_[a-z0-9]+\.html$|^$/i.test(pg)) { e.preventDefault(); top.postMessage({ tspl: 'close' }, location.origin); return; }
            if (a.target === '_blank' || a.target === '_top') { e.preventDefault(); top.postMessage({ tspl: 'open', url: u.href, name: (a.innerText || '').trim().slice(0, 60) }, location.origin); }
        }, true);
        var wo = window.open; window.open = function (url, n, f) { if (url) { try { top.postMessage({ tspl: 'open', url: new URL(url, location.href).href }, location.origin); return null; } catch (x) {} } return wo.apply(window, arguments); };
    } catch (e) {}
})();

/* 26-Dec-2026: Happy New Year 2027 strip (switches itself off after 10-Jan-2027) */
(function () { try { if (window.top !== window.self || Date.now() > 1799605799000) return; var s = document.createElement('script'); s.src = 'ny-strip.js?t=' + Math.floor(Date.now() / 3e5); (document.body || document.documentElement).appendChild(s); } catch (e) {} })();
