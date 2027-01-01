/* TS9 e-Cutmax Web: late lay slip alarm on HO pages (31-Dec-2026).
   Polls the public ecw_alarm feed every 60 s; shows a flashing red bar with a siren when a lay slip
   is not returned in time (issue time + plies x 1 min + 40 min). Click opens ecut.html. */
(function () {
  if (window.__ecwAlarm || self !== top) return; window.__ecwAlarm = 1;
  var URL = window.TSPL_MONITOR_URL || 'https://script.google.com/macros/s/AKfycbz4dLAQFFJ1yxrHJZrQRtzThsVHRuVcJz3ZrYb3SBMTXIVq6NonUXgDWqnVzE-9b9k0/exec';
  var st = document.createElement('style');
  st.textContent = '#ecwA{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483000;display:none;align-items:center;gap:12px;max-width:min(980px,94vw);padding:12px 16px;border-radius:14px;' +
    'background:repeating-linear-gradient(45deg,#7f1d1d,#7f1d1d 14px,#991b1b 14px,#991b1b 28px);color:#fff;font:700 13px/1.35 system-ui,Arial,sans-serif;box-shadow:0 12px 40px rgba(127,29,29,.6),0 0 0 2px #fecaca;cursor:pointer;animation:ecwB .8s steps(2) infinite}' +
    '#ecwA.on{display:flex}#ecwA .i{font-size:26px;animation:ecwR .5s infinite}#ecwA .x{margin-left:6px;background:#fff;color:#991b1b;border:0;border-radius:8px;padding:6px 10px;font-weight:900;cursor:pointer}' +
    '#ecwA small{display:block;font-weight:600;opacity:.9}@keyframes ecwB{50%{filter:brightness(1.35)}}@keyframes ecwR{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}';
  st.textContent += '#ecwI{position:relative;display:none;align-items:center;justify-content:center;width:38px;height:38px;margin-right:6px;border-radius:10px;border:1px solid #fecaca;background:#fee2e2;color:#b91c1c;font-size:18px;cursor:pointer;vertical-align:middle}#ecwI.on{display:inline-flex}#ecwI.hot{animation:ecwS .6s 6}' +
    '#ecwI b{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#dc2626;color:#fff;font:800 11px/18px system-ui,Arial;text-align:center;box-shadow:0 0 0 2px #fff}#ecwI.fix{position:fixed;top:12px;right:150px;z-index:2147483000}' +
    '@keyframes ecwS{0%,100%{transform:rotate(0)}25%{transform:rotate(-16deg)}75%{transform:rotate(16deg)}}' +
    '#ecwA{left:auto!important;right:18px;bottom:auto!important;top:66px;transform:none!important;max-width:min(520px,92vw)!important;animation:none!important;background:linear-gradient(135deg,#7f1d1d,#991b1b)!important;font-size:12.5px!important}';
  document.head.appendChild(st);
  /* 01-Jan-2027: alarm lives in a red siren icon next to the bell; the red card shows for 2 minutes on a new late slip, then only the count stays */
  var ic = document.createElement('button'); ic.type = 'button'; ic.id = 'ecwI'; ic.title = 'TS9 cutting - lay slips not returned in time'; ic.innerHTML = '&#128680;<b id="ecwIN">0</b>';
  var bell = document.getElementById('btnBell'), slot = document.getElementById('ecwSlot'); if (slot) slot.appendChild(ic); else if (bell && bell.parentNode) bell.parentNode.insertBefore(ic, bell); else { ic.classList.add('fix'); (document.body || document.documentElement).appendChild(ic); }
  ic.onclick = function () { openSlips(''); };
  var SEENL = {}, SHOWU = 0;
  setInterval(function () { if (SHOWU && Date.now() > SHOWU) { SHOWU = 0; el.classList.remove('on'); } }, 5000);
  var el = document.createElement('div'); el.id = 'ecwA'; el.setAttribute('role', 'alert');
  el.innerHTML = '<span class="i">&#128680;</span><div id="ecwT"></div><button class="x" type="button" title="Hide - the count stays on the red icon">HIDE</button>';
  (document.body || document.documentElement).appendChild(el);
  var hideUntil = 0, lastSnd = 0, ac = null;
  el.querySelector('.x').onclick = function (e) { e.stopPropagation(); SHOWU = 0; el.classList.remove('on'); };
  /* 01-Jan-2027: click = late lay slips with full details in this tab (public feed, no login) */
  var LIB = 0;
  function withCC(cb) { if (window.ECWLate) return cb(); if (LIB) { setTimeout(function () { withCC(cb); }, 200); return; } LIB = 1; var s = document.createElement('script'); s.src = 'ecw-cc.js?v=10'; s.onload = function () { cb(); }; document.head.appendChild(s); }
  function feedNow(cb) { var n = '__ecwq' + Date.now(), s = document.createElement('script'); window[n] = function (r) { delete window[n]; s.remove(); cb(r); }; s.onerror = function () { delete window[n]; s.remove(); cb(null); }; s.src = URL + '?action=ecw_feed&days=1&callback=' + n + '&_=' + Date.now(); document.head.appendChild(s); }
  function openSlips(no) { withCC(function () { feedNow(function (r) { if (!r || !r.ok) { alert('Live lay slip data not reachable now - please try again in a minute.'); return; }
    if (no) { var x = r.slips.filter(function (q) { return q.no === no; })[0]; if (x) { window.ECWSlip(x); return; } }
    window.ECWLate(r.slips.filter(function (q) { return q.st === 'ISSUED' && q.late > 0; }).sort(function (p, q) { return q.late - p.late; })); }); }); }
  el.onclick = function () { openSlips(''); };
  document.addEventListener('click', function () { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }, { once: true });
  function beep() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var t = ac.currentTime; for (var i = 0; i < 4; i++) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = i % 2 ? 660 : 990; g.gain.setValueAtTime(0.0001, t + i * .3); g.gain.exponentialRampToValueAtTime(0.2, t + i * .3 + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + i * .3 + .28); o.connect(g); g.connect(ac.destination); o.start(t + i * .3); o.stop(t + i * .3 + .29); } } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function poll() {
    var cb = '__ecw' + Date.now(), s = document.createElement('script');
    window[cb] = function (r) { delete window[cb]; s.remove(); show(r); };
    s.onerror = function () { delete window[cb]; s.remove(); };
    s.src = URL + '?action=ecw_alarm&callback=' + cb + '&_=' + Date.now(); document.head.appendChild(s);
  }
  function show(r) {
    if (!r || !r.ok || !r.late || !r.late.length) { el.classList.remove('on'); ic.classList.remove('on'); SEENL = {}; return; }
    var fresh = false; r.late.forEach(function (x) { var lv = x.lvl || 1; if ((SEENL[x.no] || 0) < lv) { SEENL[x.no] = lv; fresh = true; } });
    ic.classList.add('on'); document.getElementById('ecwIN').textContent = r.late.length;
    if (fresh) { SHOWU = Date.now() + 120000; ic.classList.remove('hot'); void ic.offsetWidth; ic.classList.add('hot'); }
    if (!SHOWU) return;
    var L = r.late, top3 = L.slice(0, 3).map(function (x) { return esc(x.no) + ' · ' + esc(x.table) + ' · ' + esc(x.style) + ' (' + esc(x.cat) + ') · <b>' + x.min + ' min late</b>' + (x.lvl >= 3 ? ' · ESCALATED' : ''); }).join('<br>');
    document.getElementById('ecwT').innerHTML = (L[0].unit || 'TS9') + ' CUTTING — ' + L.length + ' LAY SLIP' + (L.length > 1 ? 'S' : '') + ' NOT RETURNED IN TIME<small>' + top3 + '</small>';
    try { var rc = ic.getBoundingClientRect(); if (rc.bottom > 0 && !ic.classList.contains('fix')) el.style.top = Math.round(rc.bottom + 8) + 'px'; } catch (x) {}
    el.classList.add('on');
    /* 01-Jan-2027: no sound on HO pages (Mr. Basan) - the siren icon and card are enough */
  }
  /* 01-Jan-2027: new lay slip / returned notifications on the HO dashboard (toast, top-right) */
  var seen = null, tw = document.createElement('div'); tw.id = 'ecwTw';
  tw.style.cssText = 'position:fixed;right:18px;top:70px;z-index:2147483001;display:flex;flex-direction:column;gap:8px;max-width:360px';
  (document.body || document.documentElement).appendChild(tw);
  function hm(s) { var d = new Date(String(s).replace(' ', 'T') + '+05:30'); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function toast(t, d, c, no) {
    var own = function (doc, dep) { return [].some.call(doc.querySelectorAll('iframe'), function (x) { if (!x.offsetParent) return false; if (/ecut\.html/.test(x.src || '')) return true; try { var d = x.contentDocument, k = d && d.getElementById('ecwK'); if (k && k.offsetParent) return true; return dep < 3 && d ? own(d, dep + 1) : false; } catch (e) { return false; } }); };
    if (own(document, 0)) return;   // the open e-Cutmax Web / TS9 Lay Slip Control panel shows its own
    var b = document.createElement('div'); b.style.cssText = 'background:linear-gradient(135deg,#0b1f3a,#111a3a);border:1px solid ' + c + ';border-radius:14px;padding:11px 14px;color:#e2e8f0;font:600 12px/1.4 system-ui,Arial,sans-serif;box-shadow:0 16px 44px rgba(0,0,0,.45);cursor:pointer;transition:.5s';
    b.dataset.no = no || ''; b.innerHTML = '<b style="display:block;color:' + c + ';font-size:13px">' + esc(t) + '</b>' + esc(d); b.onclick = function () { openSlips(b.dataset.no || ''); }; tw.appendChild(b);
    setTimeout(function () { b.style.opacity = 0; setTimeout(function () { b.remove(); }, 600); }, 10000);
  }
  function feed() {
    var cb = '__ecwf' + Date.now(), s = document.createElement('script');
    window[cb] = function (r) { delete window[cb]; s.remove(); if (!r || !r.ok) return; var cur = {};
      r.slips.forEach(function (x) { cur[x.no] = x.st; if (!seen) return;
        if (!(x.no in seen) && x.st === 'ISSUED') toast('New lay slip ' + x.no + ' · ' + x.sec + ' ' + x.tb, x.buyer + ' # ' + x.style + ' · ' + x.colour + ' · ' + x.pcs + ' pcs · return by ' + hm(x.due), '#FBBF24', x.no);
        else if (seen[x.no] === 'ISSUED' && x.st === 'CLOSED') toast('Returned ' + x.no + (x.retLate ? ' · ' + x.retLate + ' min late' : ' · on time'), x.style + ' · cut ' + x.cut + ' pcs', x.retLate ? '#FB7185' : '#34D399', x.no); });
      seen = cur; };
    s.onerror = function () { delete window[cb]; s.remove(); };
    s.src = URL + '?action=ecw_feed&days=1&callback=' + cb + '&_=' + Date.now(); document.head.appendChild(s);
  }
  poll(); setInterval(poll, 60000); feed(); setInterval(feed, 60000);
})();
