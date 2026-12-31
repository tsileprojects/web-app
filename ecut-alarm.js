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
  document.head.appendChild(st);
  var el = document.createElement('div'); el.id = 'ecwA'; el.setAttribute('role', 'alert');
  el.innerHTML = '<span class="i">&#128680;</span><div id="ecwT"></div><button class="x" type="button" title="Hide for 10 minutes">HIDE 10 MIN</button>';
  (document.body || document.documentElement).appendChild(el);
  var hideUntil = 0, lastSnd = 0, ac = null;
  el.querySelector('.x').onclick = function (e) { e.stopPropagation(); hideUntil = Date.now() + 600000; el.classList.remove('on'); };
  el.onclick = function () { var m = document.querySelector('a.menu-link[data-embed="ecut.html"]'); if (m) m.click(); else window.open('ecut.html', '_blank'); };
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
    if (!r || !r.ok || !r.late || !r.late.length) { el.classList.remove('on'); return; }
    if (Date.now() < hideUntil) return;
    var L = r.late, top3 = L.slice(0, 3).map(function (x) { return esc(x.no) + ' · ' + esc(x.table) + ' · ' + esc(x.style) + ' (' + esc(x.cat) + ') · <b>' + x.min + ' min late</b>' + (x.lvl >= 3 ? ' · ESCALATED' : ''); }).join('<br>');
    document.getElementById('ecwT').innerHTML = (L[0].unit || 'TS9') + ' CUTTING — ' + L.length + ' LAY SLIP' + (L.length > 1 ? 'S' : '') + ' NOT RETURNED IN TIME<small>' + top3 + '</small>';
    el.classList.add('on');
    if (Date.now() - lastSnd > 120000) { lastSnd = Date.now(); beep(); }
  }
  poll(); setInterval(poll, 60000);
})();
