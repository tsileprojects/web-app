/* TS9 e-Cutmax Web – Command Center live panel (display only, no login) · 01-Jan-2027
   Lay slips issued / returned / late, live tables, notifications, Excel + PDF export. */
(function () {
  var URL = window.TSPL_MONITOR_URL || 'https://script.google.com/macros/s/AKfycbz4dLAQFFJ1yxrHJZrQRtzThsVHRuVcJz3ZrYb3SBMTXIVq6NonUXgDWqnVzE-9b9k0/exec';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var n0 = function (v) { return (Math.round(+v || 0)).toLocaleString('en-IN'); };
  var n2 = function (v, d) { return (+v || 0).toFixed(d == null ? 2 : d); };
  var T = function (s) { return s ? new Date(String(s).replace(' ', 'T') + '+05:30') : null; };
  var hm = function (d) { return d ? ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) : '-'; };
  var dm = function (d) { return d ? ('0' + d.getDate()).slice(-2) + '-' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + hm(d) : '-'; };
  var DAYS = 1, F = null, SEEN = null, LATE_SEEN = {}, FEED = [];
  try { FEED = JSON.parse(sessionStorage.getItem('ecwccFeed') || '[]'); } catch (e) {}

  function jsonp(params, cb) {
    var n = 'ecwcc' + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement('script'), done = false;
    window[n] = function (r) { done = true; cb(r); try { delete window[n]; } catch (e) { window[n] = undefined; } s.remove(); };
    s.onerror = function () { if (!done) cb(null); s.remove(); };
    setTimeout(function () { if (!done) { cb(null); window[n] = function () {}; } }, 30000);
    s.src = URL + '?' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') + '&callback=' + n;
    document.body.appendChild(s);
  }
  function lib(src, test, cb) { if (test()) return cb(); var s = document.createElement('script'); s.src = src; s.onload = cb; s.onerror = function () { alert('Could not load the export library. Check the internet and try again.'); }; document.head.appendChild(s); }

  function today(s) { var d = T(s); if (!d) return false; var t = new Date(); return d.toDateString() === t.toDateString(); }
  function load() {
    jsonp({ action: 'ecw_feed', days: DAYS }, function (r) {
      if (!r || !r.ok) { $('ecwS').textContent = 'Live feed not reachable – retrying'; return; }
      notify(r); F = r; draw();
    });
  }
  /* notifications: new slip issued, slip returned, slip late */
  function notify(r) {
    var ev = [], cur = {};
    r.slips.forEach(function (s) { cur[s.no] = s.st; });
    if (SEEN) r.slips.forEach(function (s) {
      if (!(s.no in SEEN) && s.st === 'ISSUED') ev.push({ k: 'new', s: s, t: 'New lay slip ' + s.no + ' · ' + s.sec + ' ' + s.tb, d: s.buyer + ' # ' + s.style + ' · ' + s.colour + ' · ' + n0(s.pcs) + ' pcs · return by ' + hm(T(s.due)) });
      else if (SEEN[s.no] === 'ISSUED' && s.st === 'CLOSED') ev.push({ k: s.retLate ? 'late' : 'ret', s: s, t: 'Returned ' + s.no + (s.retLate ? ' · ' + s.retLate + ' min LATE' : ' · on time'), d: s.style + ' · cut ' + n0(s.cut) + ' pcs' + (s.v != null ? ' · cons ' + (s.v > 0 ? '+' : '') + n2(s.v, 1) + '%' : '') });
    });
    r.slips.forEach(function (s) {
      if (s.st === 'ISSUED' && s.late > 0) { var lvl = s.late > 60 ? 3 : s.late > 30 ? 2 : 1; if ((LATE_SEEN[s.no] || 0) < lvl) { LATE_SEEN[s.no] = lvl; ev.push({ k: 'late', s: s, t: 'LATE ' + s.late + ' min · ' + s.no + ' · ' + s.sec + ' ' + s.tb, d: s.style + ' · ' + s.colour + ' · issued by ' + s.by }); } }
    });
    SEEN = cur;
    ev.forEach(function (e) {
      FEED.unshift({ k: e.k, t: e.t, d: e.d, at: new Date().toISOString() }); toast(e);
      try { if (window.Notification && Notification.permission === 'granted' && document.hidden) new Notification('TS9 e-Cutmax · ' + e.t, { body: e.d }); } catch (x) {}
    });
    FEED = FEED.slice(0, 60); try { sessionStorage.setItem('ecwccFeed', JSON.stringify(FEED)); } catch (e) {}
  }
  function toast(e) {
    var w = $('ecwToasts'); if (!w) return; var d = document.createElement('div');
    d.className = 'ecT ' + e.k; d.innerHTML = '<b>' + esc(e.t) + '</b><span>' + esc(e.d) + '</span>'; w.appendChild(d);
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 600); }, e.k === 'late' ? 14000 : 9000);
  }

  function draw() {
    var S = F.slips, now = Date.now();
    var issT = S.filter(function (s) { return today(s.at) && s.st !== 'CANCELLED'; }), retT = S.filter(function (s) { return s.st === 'CLOSED' && today(s.cAt); });
    var open = S.filter(function (s) { return s.st === 'ISSUED'; }), late = open.filter(function (s) { return s.late > 0; }).sort(function (a, b) { return b.late - a.late; });
    var retLate = retT.filter(function (s) { return s.retLate > 0; }), fi = 0, fu = 0, eb = 0, cv = [];
    retT.forEach(function (s) { fi += s.fIss; fu += s.fIss - s.fRet; eb += s.eb; if (s.v != null && s.appr) cv.push(s.v); });
    var avgV = cv.length ? cv.reduce(function (a, b) { return a + b; }, 0) / cv.length : null, so = S.filter(function (s) { return /PENDING/.test(s.so); }).length;
    $('ecwS').innerHTML = '<span class="ecLive"></span> Live · updated ' + hm(new Date()) + ' · TS9A + TS9B' + (F.error ? ' · <span style="color:var(--bad)">' + esc(F.error) + '</span>' : '');
    var k = [['Lay slips issued today', n0(issT.length), n0(issT.reduce(function (a, s) { return a + s.pcs; }, 0)) + ' pcs planned', ''],
      ['Returned today', n0(retT.length), n0(retT.reduce(function (a, s) { return a + s.cut; }, 0)) + ' pcs cut', 'ok'],
      ['On tables now', n0(open.length), 'lay slips being laid / cut', ''],
      ['LATE – not returned', n0(late.length), late.length ? 'oldest ' + late[0].late + ' min' : 'all on time', late.length ? 'bad pulse' : 'ok'],
      ['Returned late today', n0(retLate.length), retT.length ? n2(retLate.length / retT.length * 100, 0) + '% of returns' : '-', retLate.length ? 'wa' : 'ok'],
      ['Cons vs approved', avgV == null ? '-' : (avgV > 0 ? '+' : '') + n2(avgV, 1) + '%', 'avg of returned slips', avgV == null ? '' : avgV > 2 ? 'bad' : avgV > 0 ? 'wa' : 'ok'],
      ['End bits', fi ? n2(eb / fi * 100, 1) + '%' : '-', 'of fabric issued (returned)', fi && eb / fi * 100 > 2.5 ? 'bad' : 'ok'],
      ['Sign-off / requests', n0(so) + ' / ' + n0(F.reqs || 0), 'waiting for FM / HO', so + (F.reqs || 0) ? 'wa' : 'ok']];
    $('ecwK').innerHTML = k.map(function (x) { return '<div class="glass ecK ' + x[3] + '"><div class="n">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="n">' + x[2] + '</div></div>'; }).join('');
    // live tables
    $('ecwB').innerHTML = ['TS9A', 'TS9B'].map(function (sec) {
      var o = open.filter(function (s) { return s.sec === sec; }).sort(function (a, b) { return String(a.tb).localeCompare(String(b.tb), undefined, { numeric: true }); });
      return '<div class="ecSec"><div class="ecSecH">' + sec + ' <small>' + o.length + ' on tables</small></div><div class="ecTbs">' + (o.length ? o.map(function (s) {
        var left = Math.round((T(s.due).getTime() - now) / 60000), cls = s.late > 60 ? 'l3' : s.late > 30 ? 'l2' : s.late > 0 ? 'l1' : left < 15 ? 'soon' : '';
        return '<div class="ecTb ' + cls + '"><div class="t">' + esc(s.tb) + '</div><div class="s">' + esc(s.style) + '</div><div class="c">' + esc(s.colour) + '</div><div class="m">' + (s.late > 0 ? 'LATE ' + s.late + ' min' : left + ' min left') + '</div><div class="c">' + esc(s.no) + ' · ' + n0(s.pcs) + ' pcs</div></div>';
      }).join('') : '<div class="ecEmpty">No lay slip on the tables</div>') + '</div></div>';
    }).join('');
    // late list
    $('ecwL').innerHTML = late.length ? late.map(function (s) { return '<div class="ecLt l' + (s.late > 60 ? 3 : s.late > 30 ? 2 : 1) + '"><b>' + esc(s.no) + '</b> · ' + esc(s.sec) + ' ' + esc(s.tb) + '<span>' + esc(s.buyer) + ' # ' + esc(s.style) + ' · ' + esc(s.colour) + '</span><em>' + s.late + ' min late · due ' + hm(T(s.due)) + ' · ' + esc(s.by) + '</em></div>'; }).join('') : '<div class="ecEmpty">✓ No late lay slips</div>';
    // notifications feed (session) + today's events rebuilt from data when empty
    var fd = FEED.length ? FEED : S.slice().sort(function (a, b) { return String(b.cAt || b.at).localeCompare(String(a.cAt || a.at)); }).slice(0, 25).map(function (s) {
      return s.st === 'CLOSED' ? { k: s.retLate ? 'late' : 'ret', t: 'Returned ' + s.no + (s.retLate ? ' · ' + s.retLate + ' min late' : ''), d: s.style + ' · cut ' + n0(s.cut) + ' pcs', at: T(s.cAt).toISOString() }
        : s.st === 'CANCELLED' ? { k: 'can', t: 'Cancelled ' + s.no, d: s.style + ' · ' + s.cancel, at: T(s.at).toISOString() }
          : { k: s.late > 0 ? 'late' : 'new', t: 'Issued ' + s.no + ' · ' + s.sec + ' ' + s.tb, d: s.style + ' · ' + n0(s.pcs) + ' pcs · return by ' + hm(T(s.due)), at: T(s.at).toISOString() };
    });
    $('ecwN').innerHTML = fd.length ? fd.map(function (e) { return '<div class="ecN ' + e.k + '"><i></i><div><b>' + esc(e.t) + '</b><span>' + esc(e.d) + '</span></div><em>' + hm(new Date(e.at)) + '</em></div>'; }).join('') : '<div class="ecEmpty">No activity yet</div>';
    drawReg();
  }
  function rows() {
    var q = ($('ecwQ').value || '').toLowerCase(), st = $('ecwSt').value;
    return F.slips.filter(function (s) { return (!st || s.st === st || (st === 'LATE' && (s.late > 0 || s.retLate > 0))) && (!q || [s.no, s.sec, s.tb, s.buyer, s.style, s.colour, s.by, s.cutNo].join(' ').toLowerCase().indexOf(q) > -1); })
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function drawReg() {
    var R = rows();
    $('ecwR').innerHTML = '<table class="ecRg"><tr><th>Slip</th><th>Sec · Table</th><th>Buyer / Style / Colour</th><th>Cut №</th><th class="r">Plies</th><th class="r">Plan pcs</th><th>Issued</th><th>Return by</th><th>Status</th><th class="r">Cut pcs</th><th class="r">Fabric used</th><th class="r">Cons var</th><th class="r">End bits</th><th>Flags</th></tr>' +
      (R.length ? R.map(function (s) {
        var stt = s.st === 'ISSUED' ? (s.late > 0 ? '<span class="ecP bad">LATE ' + s.late + 'm</span>' : '<span class="ecP wa">ON TABLE</span>') : s.st === 'CLOSED' ? (s.retLate ? '<span class="ecP wa">RETURNED +' + s.retLate + 'm</span>' : '<span class="ecP ok">RETURNED</span>') : '<span class="ecP">' + esc(s.st) + '</span>';
        return '<tr><td><b>' + esc(s.no) + '</b></td><td>' + esc(s.sec) + ' · ' + esc(s.tb) + '</td><td>' + esc(s.buyer) + ' # ' + esc(s.style) + '<br><small>' + esc(s.colour) + ' · ' + esc(s.cat) + '</small></td><td>' + esc(s.cutNo) + '</td><td class="r">' + n0(s.pp) + '</td><td class="r">' + n0(s.pcs) + '</td><td>' + dm(T(s.at)) + '<br><small>' + esc(s.by) + '</small></td><td>' + hm(T(s.due)) + '</td><td>' + stt + '</td><td class="r">' + (s.st === 'CLOSED' ? n0(s.cut) : '-') + '</td><td class="r">' + (s.st === 'CLOSED' ? n2(s.fIss - s.fRet) + ' ' + esc(s.uom) : '-') + '</td><td class="r ' + (s.v > 2 ? 'dn' : s.v > 0 ? 'wa' : 'up') + '">' + (s.v == null || s.st !== 'CLOSED' ? '-' : (s.v > 0 ? '+' : '') + n2(s.v, 1) + '%') + '</td><td class="r">' + (s.st === 'CLOSED' ? n2(s.eb) : '-') + '</td><td><small>' + esc(s.flags) + '</small></td></tr>';
      }).join('') : '<tr><td colspan="14" class="ecEmpty">No lay slips in this period</td></tr>') + '</table>';
    $('ecwCnt').textContent = R.length + ' lay slips';
  }
  function exportRows() {
    return rows().map(function (s) {
      return { 'Slip No': s.no, 'Section': s.sec, 'Table': s.tb, 'Category': s.cat, 'Buyer': s.buyer, 'Style': s.style, 'Colour': s.colour, 'Fabric': s.fabric, 'Cut No': s.cutNo, 'Marker': s.marker,
        'Marker Length (m)': s.ml, 'Plies': s.pp, 'Plan Pcs': s.pcs, 'Fabric Plan': s.fPlan, 'Fabric Issued': s.fIss, 'UOM': s.uom, 'Issued By': s.by, 'Issued At': dm(T(s.at)), 'Return By': dm(T(s.due)),
        'Status': s.st, 'Late Now (min)': s.late || '', 'Returned At': s.cAt ? dm(T(s.cAt)) : '', 'Returned Late (min)': s.retLate || '', 'Plies Laid': s.pa || '', 'Pcs Cut': s.st === 'CLOSED' ? s.cut : '',
        'Fabric Returned': s.st === 'CLOSED' ? s.fRet : '', 'End Bits': s.st === 'CLOSED' ? s.eb : '', 'Damage Pcs': s.dmg || '', 'Actual Cons / pc': s.act || '', 'Approved Cons / pc': s.appr || '', 'Cons Var %': s.v == null ? '' : s.v, 'Flags': s.flags, 'Sign-off': s.so, 'Cancel Reason': s.cancel };
    });
  }
  function fname(ext) { var d = new Date(); return 'TS9_Lay_Slips_' + (DAYS === 1 ? 'today' : 'last_' + DAYS + '_days') + '_' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.' + ext; }
  function excel() {
    lib('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', function () { return !!window.XLSX; }, function () {
      var wb = XLSX.utils.book_new(), R = exportRows(), ws = XLSX.utils.json_to_sheet(R);
      ws['!cols'] = Object.keys(R[0] || { a: 1 }).map(function (k) { return { wch: Math.max(10, Math.min(28, k.length + 2)) }; });
      XLSX.utils.book_append_sheet(wb, ws, 'Lay Slips');
      var sum = {}; F.slips.forEach(function (s) { var k = s.sec; sum[k] = sum[k] || { Section: k, Issued: 0, 'Plan Pcs': 0, Returned: 0, 'Pcs Cut': 0, 'On Tables': 0, 'Late Now': 0, 'Returned Late': 0 };
        var o = sum[k]; if (s.st !== 'CANCELLED') { o.Issued++; o['Plan Pcs'] += s.pcs; } if (s.st === 'CLOSED') { o.Returned++; o['Pcs Cut'] += s.cut; if (s.retLate) o['Returned Late']++; } if (s.st === 'ISSUED') { o['On Tables']++; if (s.late > 0) o['Late Now']++; } });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(Object.keys(sum).map(function (k) { return sum[k]; })), 'Summary');
      XLSX.writeFile(wb, fname('xlsx'));
    });
  }
  function pdf() {
    lib('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); }, function () {
      lib('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API.autoTable); }, function () {
        var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = doc.internal.pageSize.getWidth();
        doc.setFillColor(11, 31, 58); doc.rect(0, 0, W, 22, 'F'); doc.setTextColor(245, 215, 122); doc.setFontSize(16); doc.text('TS9 e-Cutmax · Lay Slip Report', 10, 11);
        doc.setFontSize(9); doc.setTextColor(220, 228, 240); doc.text((DAYS === 1 ? 'Today' : 'Last ' + DAYS + ' days') + ' · generated ' + dm(new Date()) + ' · TEXPORT SYNDICATE', 10, 17);
        var K = [].map.call(document.querySelectorAll('#ecwK .ecK'), function (e) { return [e.children[0].textContent, e.children[1].textContent, e.children[2].textContent]; });
        doc.autoTable({ startY: 26, head: [K.map(function (k) { return k[0]; })], body: [K.map(function (k) { return k[1]; }), K.map(function (k) { return k[2]; })], theme: 'grid', styles: { fontSize: 8, halign: 'center' }, headStyles: { fillColor: [201, 161, 59], textColor: [11, 31, 58] } });
        var R = rows();
        doc.autoTable({ startY: doc.lastAutoTable.finalY + 5, head: [['Slip', 'Sec', 'Tbl', 'Buyer / Style', 'Colour', 'Cut', 'Plies', 'Plan pcs', 'Issued', 'Return by', 'Status', 'Cut pcs', 'Fab used', 'Cons var', 'End bits']],
          body: R.map(function (s) { return [s.no, s.sec, s.tb, s.buyer + ' # ' + s.style, s.colour, s.cutNo, n0(s.pp), n0(s.pcs), dm(T(s.at)), hm(T(s.due)), s.st === 'ISSUED' ? (s.late > 0 ? 'LATE ' + s.late + 'm' : 'ON TABLE') : s.st === 'CLOSED' ? (s.retLate ? 'RETURNED +' + s.retLate + 'm' : 'RETURNED') : s.st,
            s.st === 'CLOSED' ? n0(s.cut) : '-', s.st === 'CLOSED' ? n2(s.fIss - s.fRet) : '-', s.v == null || s.st !== 'CLOSED' ? '-' : (s.v > 0 ? '+' : '') + n2(s.v, 1) + '%', s.st === 'CLOSED' ? n2(s.eb) : '-']; }),
          theme: 'striped', styles: { fontSize: 7.2, cellPadding: 1.4 }, headStyles: { fillColor: [11, 31, 58], textColor: [245, 215, 122] },
          didParseCell: function (d) { if (d.section === 'body' && d.column.index === 10 && /LATE|\+/.test(String(d.cell.raw))) d.cell.styles.textColor = [200, 30, 50]; } });
        var pc = doc.internal.getNumberOfPages(); for (var i = 1; i <= pc; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(120); doc.text('TSPL WEB · e-Cutmax Web · page ' + i + ' / ' + pc, W - 60, doc.internal.pageSize.getHeight() - 5); }
        doc.save(fname('pdf'));
      });
    });
  }
  function init() {
    if (!$('ecwK')) return;
    [].forEach.call(document.querySelectorAll('#ecwRange button'), function (b) { b.onclick = function () { DAYS = +b.dataset.d; [].forEach.call(document.querySelectorAll('#ecwRange button'), function (x) { x.classList.toggle('on', x === b); }); SEEN = null; load(); }; });
    $('ecwQ').oninput = $('ecwSt').onchange = function () { if (F) drawReg(); };
    $('ecwXls').onclick = function () { if (F) excel(); }; $('ecwPdf').onclick = function () { if (F) pdf(); };
    $('ecwBell').onclick = function () { try { Notification.requestPermission().then(function (p) { $('ecwBell').textContent = p === 'granted' ? '🔔 Alerts ON' : '🔕 Alerts blocked'; }); } catch (e) {} };
    try { if (window.Notification && Notification.permission === 'granted') $('ecwBell').textContent = '🔔 Alerts ON'; } catch (e) {}
    $('ecwFull').onclick = function () { try { var m = window.parent && window.parent !== window && window.parent.document.querySelector('a.menu-link[data-embed="ecut.html"]'); if (m) { m.click(); return; } } catch (e) {} window.open('ecut.html', '_blank'); };
    load(); setInterval(load, 60000); setInterval(function () { if (F) draw(); }, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
