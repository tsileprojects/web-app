/* TSPL - Download Excel / Download PDF on every report table (25-Dec-2026, asked by Mr. Basan, CEO).
   Shown only to HO main / CEO portal logins and app users who are Admin or unit HO (same rule as Deep reports) (analysis-files rule).
   Each file is stamped with the date + time it was taken, so hourly reports can be tallied with day closure. */
(function () {
  if (window.__tsplDl) return; window.__tsplDl = 1;
  function allowed() {
    try {
      var s = JSON.parse(sessionStorage.getItem('userLoggedIn') || 'null');
      if (s && !s.app && /^(main_ho|ceo)\.html$/i.test(s.redirect || '')) return true;
      if (s && String(s.role || '').toLowerCase() === 'admin') return true;
      var a = JSON.parse(localStorage.getItem('tsplUser') || 'null');
      if (a && localStorage.getItem('tsplToken')) {
        var un = String(a.unit || '').toUpperCase(), r = String(a.role || '').toLowerCase();
        if (r === 'admin' || un === 'HO' || un === 'ALL') return true;
      }
    } catch (e) {}
    return false;
  }
  if (!allowed()) return;

  var css = document.createElement('style');
  css.textContent = '.tdl{display:flex;justify-content:flex-end;gap:6px;margin:4px 0 6px;flex-wrap:wrap}' +
    '.tdl button{font:600 11.5px/1 system-ui,Segoe UI,Arial,sans-serif;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(20,30,55,.85);color:#e8eefc;cursor:pointer;white-space:nowrap}' +
    '.tdl button:hover{background:#25407a}.tdl button[disabled]{opacity:.55;cursor:wait}' +
    '.tdl .x{border-color:#2e8b57}.tdl .p{border-color:#c0392b}@media print{.tdl{display:none}}';
  document.head.appendChild(css);

  function load(src, test, cb) {
    if (test()) return cb();
    var s = document.createElement('script'); s.src = src; s.onload = function () { cb(); }; s.onerror = function () { cb(new Error('load')); }; document.head.appendChild(s);
  }
  var EJ = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
    JP = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
    AT = 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js';

  function txt(el) {   /* text of every piece, with a space between inline pieces (badge, colour, cut no.) */
    var a = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { var p = n.parentElement; if (p && p.closest('.tdl,script,style,svg')) continue; var v = n.nodeValue.trim(); if (v) a.push(v); }
    return a.join(' ').replace(/[▸▾▶▼◂●•]/g, '').replace(/\s+/g, ' ').replace(/\s+([,.%)])/g, '$1').replace(/\(\s+/g, '(').trim();
  }
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }

  function title(t) {
    var n = t, best = '';
    for (var i = 0; i < 7 && n && n !== document.body; i++) {
      n = n.parentElement; if (!n) break;
      var hs = n.querySelectorAll('h1,h2,h3,h4,.ttl,.title,.gT,.hd,.cardT,.secT');
      for (var j = 0; j < hs.length; j++) {
        var h = hs[j]; if (h.contains(t) || t.contains(h)) continue;
        if (h.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) { var x = txt(h); if (x && x.length < 140) best = x; }
      }
      if (best) break;
    }
    return noClick(best || document.title || 'TSPL report');
  }

  function noClick(x) { return String(x).replace(/\s*[·,-]?\s*(click|tap)\b[^·]*/gi, '').replace(/\s*·\s*$/, '').trim(); }
  /* table -> array of rows (collapsed rows and folded columns included, so every number is in the file) */
  function grid(t) {
    var out = [], lv = [], head = 0, rows = t.rows, spans = [];
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i], r = [], sg = [];
      if (tr.closest('table') !== t) continue;
      for (var j = 0; j < tr.cells.length; j++) {
        var c = tr.cells[j];
        var v = txt(c), sp = Math.min(+c.colSpan || 1, 30);
        for (var k = 0; k < sp; k++) sg.push(v);
        r.push(v); for (var k2 = 1; k2 < sp; k2++) r.push('');
      }
      if (!r.some(function (x) { return x !== ''; })) continue;
      var cl = ' ' + (tr.className || '') + ' ';
      lv.push(/ (gG|tt|tot|total) /.test(cl) || /^(grand )?total\b/i.test(r[0]) ? 't' : / gB /.test(cl) ? 1 : / gS /.test(cl) ? 2 : / gC /.test(cl) ? 3 : 0);
      if (tr.parentElement && tr.parentElement.tagName === 'THEAD') { head = out.length + 1; spans[out.length] = sg; }
      else if (!head && out.length === 0 && tr.cells[0] && tr.cells[0].tagName === 'TH') head = 1;
      out.push(r);
    }
    var w = out.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    out.forEach(function (r) { while (r.length < w) r.push(''); });
    var NP = /^(-?[\d,]+(?:\.\d+)?)\s+(-?[\d.]+%)$/;
    for (var c = w - 1; c >= 0; c--) {   /* a number with its % badge (e.g. Total pcs 4,352 · 24% of target) -> two columns */
      var hit = 0, bad = 0;
      for (var i2 = head; i2 < out.length; i2++) { var v2 = out[i2][c]; if (NP.test(v2)) hit++; else if (v2 !== '' && !/^-?[\d,]+(\.\d+)?$|^[–—-]$/.test(v2)) bad++; }
      if (!hit || bad) continue;
      var hasT = head && out[head - 1].some(function (h) { return /target/i.test(h); });
      out.forEach(function (r, i3) {
        if (i3 < head) { r.splice(c + 1, 0, i3 === head - 1 ? (hasT ? '% of target' : r[c] + ' %') : ''); return; }
        var m2 = NP.exec(r[c]); if (m2) { r[c] = m2[1]; r.splice(c + 1, 0, m2[2]); } else r.splice(c + 1, 0, '');
      });
    }
    out = out.map(function (r) { return r.map(function (v) { return v.replace(/\s*›\s*/g, ' / '); }); });
    var labels = head ? out[head - 1].slice() : []; if (head > 1 && spans[head - 2]) labels = labels.map(function (v, c) { var gp = spans[head - 2][c]; return gp && gp !== v ? gp + ' ' + v : v; });
    return { rows: out, head: head, lv: lv, labels: labels };
  }
  function num(v) {
    var s = String(v).replace(/[₹\s]/g, '');
    if (/^-?\d+(\.\d+)?%$/.test(s)) return parseFloat(s) / 100;
    if (/^[–—-]$/.test(s)) return '';
    if (/^-?[\d,]+(\.\d+)?$/.test(s) && /\d/.test(s)) return Number(s.replace(/,/g, ''));
    return v;
  }
  function stamp() { var d = new Date(); return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }); }
  function fstamp() { var d = new Date(), p = function (x) { return ('0' + x).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()); }
  function who() { try { var a = JSON.parse(localStorage.getItem('tsplUser') || 'null'); if (a && a.name) return a.name; var s = JSON.parse(sessionStorage.getItem('userLoggedIn') || 'null'); return (s && s.username) || ''; } catch (e) { return ''; } }
  function fname(t) { return (String(t).replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'TSPL_report') + '_' + fstamp(); }

  /* ================= shared look ================= */
  var C = { NAVY: [11, 18, 32], INK: [17, 26, 46], GOLD: [245, 183, 49], CYAN: [34, 211, 238], SOFT: [236, 241, 250],
    ACC: [[34, 211, 238], [167, 139, 250], [244, 114, 182], [52, 211, 153], [251, 191, 36], [96, 165, 250], [248, 113, 113]] };
  function hex(c) { return c.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase(); }

  /* ---------- KPI cards on a dashboard page (e-Cutmax Date-wise etc.) ---------- */
  function kpiGroups() {
    var out = [], seen = [];
    function vis(e) { return e && visible(e); }
    document.querySelectorAll('.cw').forEach(function (w) {
      if (!vis(w)) return; var items = [];
      w.querySelectorAll('.cwN').forEach(function (n) { seen.push(n); var l = n.querySelector('.cwL'), v = n.querySelector('.cwV'); if (!v) return;
        var s = [].slice.call(n.querySelectorAll('.cwS')).map(txt).join(' · '); items.push({ l: l ? txt(l) : '', v: txt(v), n: noClick(s) }); });
      var h = w.querySelector('.cwH'), f = w.querySelector('.cwF');
      if (items.length) out.push({ sec: h ? txt(h) : 'Summary', items: items, foot: f ? noClick(txt(f)) : '' });
    });
    var loose = [];
    document.querySelectorAll('.kpi').forEach(function (k) { if (!vis(k) || k.closest('.tdl')) return; var l = k.querySelector('.l'), v = k.querySelector('.v'), n = k.querySelector('.n'); if (v) loose.push({ l: l ? txt(l) : '', v: txt(v), n: n ? noClick(txt(n)) : '' }); });
    if (loose.length) out.push({ sec: 'Key figures', items: loose, foot: '' });
    return out;
  }
  function pageTitle() {
    var h = document.querySelector('h1'), t = h ? txt(h) : document.title, ctx = '';
    try { ctx = typeof window.TSPL_DL_CTX === 'function' ? window.TSPL_DL_CTX() : (window.TSPL_DL_CTX || ''); } catch (e) {}
    return t.split('|')[0].trim() + (ctx ? ' · ' + ctx : '');
  }
  function pageTables() { return [].slice.call(document.getElementsByTagName('table')).filter(function (t) { return visible(t) && t.rows.length > 1 && !t.closest('[data-nodl]'); }); }

  /* ================= EXCEL ================= */
  function withLib(src, ok, btn, fn) {
    var lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Preparing…';
    var end = function () { btn.disabled = false; btn.innerHTML = lbl; };
    load(src, ok, function (err) { if (err) { end(); return alertBox('The download library could not load. Check the internet and try again.'); } try { fn(end); } catch (e) { end(); alertBox('File could not be made: ' + e.message); } });
  }
  function excel(t, btn) { withLib(EJ, function () { return !!window.ExcelJS; }, btn, function (end) { var wb = newWb(); xlTable(wb, 'Report', t, title(t), true); saveWb(wb, title(t), end); }); }
  function excelPage(btn) {
    withLib(EJ, function () { return !!window.ExcelJS; }, btn, function (end) {
      var wb = newWb(), ttl = pageTitle(); xlDash(wb, ttl, kpiGroups());
      pageTables().forEach(function (t, i) { var nm = (i + 1) + ' ' + title(t).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 26); xlTable(wb, nm, t, title(t), false); });
      saveWb(wb, ttl, end);
    });
  }
  function newWb() { var wb = new ExcelJS.Workbook(); wb.creator = 'TSPL'; wb.created = new Date(); return wb; }
  function saveWb(wb, ttl, end) {
    wb.xlsx.writeBuffer().then(function (buf) {
      var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fname(ttl) + '.xlsx'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); end();
    }, function (e) { end(); alertBox('Excel could not be made: ' + e.message); });
  }
  var XF = 'Calibri', A = function (c) { return { argb: 'FF' + (typeof c === 'string' ? c : hex(c)) }; }, fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: A(c) }; };
  function xlBand(ws, n, ttl) {
    var when = stamp(), by = who();
    var put = function (r, text, font, h) { ws.getRow(r).values = [text]; for (var c = 1; c <= n; c++) ws.getCell(r, c).fill = fill(C.NAVY); ws.mergeCells(r, 1, r, n); ws.getCell(r, 1).font = font; ws.getCell(r, 1).alignment = { vertical: 'middle', indent: 1 }; ws.getRow(r).height = h; };
    put(1, 'T E X P O R T   S Y N D I C A T E', { name: XF, size: 9, bold: true, color: A(C.GOLD) }, 20);
    put(2, String(ttl).toUpperCase(), { name: XF, size: 18, bold: true, color: A('FFFFFF') }, 30);
    put(3, 'Report taken: ' + when + (by ? '   ·   by ' + by : '') + '   ·   TSPL Command Center', { name: XF, size: 10, color: A('A0AEC8') }, 20);
    for (var c = 1; c <= n; c++) ws.getCell(4, c).fill = fill(C.GOLD); ws.getRow(4).height = 3; ws.getRow(5).height = 8;
    return 6;
  }
  function xlDash(wb, ttl, groups) {
    var ws = wb.addWorksheet('Dashboard', { views: [{ showGridLines: false }] }), PER = 3, n = PER * 2;
    for (var c = 1; c <= n; c++) ws.getColumn(c).width = 22;
    var r = xlBand(ws, n, ttl), k = 0;
    groups.forEach(function (gp) {
      ws.getRow(r).values = [gp.sec.toUpperCase()]; ws.mergeCells(r, 1, r, n);
      ws.getCell(r, 1).font = { name: XF, size: 11, bold: true, color: A(C.GOLD) }; ws.getCell(r, 1).alignment = { vertical: 'middle', indent: 1 };
      ws.getCell(r, 1).border = { bottom: { style: 'medium', color: A(C.GOLD) } }; ws.getRow(r).height = 24; r++;
      for (var i = 0; i < gp.items.length; i += PER) {
        [0, 1, 2].forEach(function (j) { ws.getRow(r + j).height = j === 1 ? 34 : j === 0 ? 18 : 30; });
        for (var j = 0; j < PER; j++) {
          var it = gp.items[i + j], c1 = j * 2 + 1, acc = C.ACC[(k++) % C.ACC.length];
          [r, r + 1, r + 2].forEach(function (rr) { ws.mergeCells(rr, c1, rr, c1 + 1); for (var cc = c1; cc <= c1 + 1; cc++) ws.getCell(rr, cc).fill = fill(it ? C.INK : 'FFFFFF'); });
          if (!it) continue;
          var a = ws.getCell(r, c1), b = ws.getCell(r + 1, c1), d = ws.getCell(r + 2, c1);
          a.value = it.l.toUpperCase(); a.font = { name: XF, size: 8.5, bold: true, color: A('A0AEC8') }; a.alignment = { vertical: 'bottom', indent: 1 };
          for (var cc = c1; cc <= c1 + 1; cc++) ws.getCell(r, cc).border = { top: { style: 'thick', color: A(acc) } };
          var nv = num(it.v); b.value = nv; b.font = { name: XF, size: 20, bold: true, color: A('FFFFFF') }; b.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }; fmt(b, it.l, it.v);
          d.value = it.n; d.font = { name: XF, size: 8.5, color: A('C8D2E6') }; d.alignment = { vertical: 'top', wrapText: true, indent: 1 };
        }
        r += 3; ws.getRow(r).height = 6; r++;
      }
      if (gp.foot) { ws.getRow(r).values = [gp.foot]; ws.mergeCells(r, 1, r, n); ws.getCell(r, 1).font = { name: XF, size: 8.5, italic: true, color: A('64708A') }; r++; }
      ws.getRow(r).height = 10; r++;
    });
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
  }
  function xlTable(wb, sheet, t, ttl, kpis) {
    var g = grid(t), head = g.rows.slice(0, g.head || 0), body = g.rows.slice(g.head || 0), lv = g.lv.slice(g.head || 0),
      hdr = head.length > 1 && g.labels && g.labels.length ? g.labels : head.length ? head[head.length - 1] : (g.rows[0] || []).map(function (_, i) { return 'Col ' + (i + 1); }), n = Math.max(hdr.length, 3);
    var ws = wb.addWorksheet(sheet.slice(0, 31), { views: [{ showGridLines: false }] });
    var r0 = xlBand(ws, n, ttl), ti = lv.lastIndexOf('t');
    if (kpis && ti > -1) {
      var tot = body[ti], lab = [''], val = [String(tot[0] || 'GRAND TOTAL').toUpperCase()];
      var hl = g.labels && g.labels.length ? g.labels : hdr;
      for (var c = 1; c < hdr.length; c++) { var v = tot[c], ok = /^-?[\d,.]+%?$/.test(String(v).trim()) && /\d/.test(v); lab.push(ok ? String(hl[c]).toUpperCase() : ''); val.push(ok ? num(v) : ''); }
      ws.getRow(r0).values = lab; ws.getRow(r0 + 1).values = val;
      for (c = 1; c <= hdr.length; c++) {
        var l = ws.getCell(r0, c), vv = ws.getCell(r0 + 1, c);
        l.fill = vv.fill = fill(C.INK); l.font = { name: XF, size: 8, bold: true, color: A('A0AEC8') }; vv.font = { name: XF, size: c === 1 ? 11 : 15, bold: true, color: A(c === 1 ? C.GOLD : 'FFFFFF') };
        l.alignment = { horizontal: c === 1 ? 'left' : 'right', vertical: 'bottom', indent: 1 }; vv.alignment = { horizontal: c === 1 ? 'left' : 'right', vertical: 'middle', indent: 1 };
        if (lab[c - 1] && c > 1) l.border = { top: { style: 'thick', color: A(C.ACC[(c - 2) % C.ACC.length]) } };
        fmt(vv, hdr[c - 1], tot[c - 1]);
      }
      ws.getRow(r0).height = 20; ws.getRow(r0 + 1).height = 30; ws.getRow(r0 + 2).height = 10; r0 += 3;
    }
    var hr = ws.getRow(r0); hr.values = hdr.map(function (h) { return String(h).toUpperCase(); }); hr.height = 26;
    for (var c2 = 1; c2 <= hdr.length; c2++) { var hc = ws.getCell(r0, c2); hc.fill = fill(C.INK); hc.font = { name: XF, size: 9.5, bold: true, color: A(C.GOLD) }; hc.alignment = { horizontal: c2 === 1 ? 'left' : 'right', vertical: 'middle', indent: 1, wrapText: true }; hc.border = { bottom: { style: 'medium', color: A(C.GOLD) } }; }
    var bi = -1;
    body.forEach(function (rw, i) {
      var L = lv[i]; if (L === 1) bi++;
      var row = ws.getRow(r0 + 1 + i); row.values = rw.map(function (v, c) { return c === 0 ? v : num(v); }); row.height = L === 1 || L === 't' ? 22 : 18;
      for (var c = 1; c <= hdr.length; c++) {
        var cell = ws.getCell(r0 + 1 + i, c), font = { name: XF, size: 10, color: A('28304A') }, al = { horizontal: c === 1 ? 'left' : 'right', vertical: 'middle', indent: 1 };
        if (L === 't') { cell.fill = fill(C.NAVY); font = { name: XF, size: 11, bold: true, color: A(C.GOLD) }; cell.border = { top: { style: 'medium', color: A(C.GOLD) } }; }
        else if (L === 1) { cell.fill = fill(C.SOFT); font = { name: XF, size: 10.5, bold: true, color: A('0F172A') }; }
        else if (L === 2) { font.bold = true; font.color = A('1E293B'); if (c === 1) al.indent = 3; }
        else if (L === 3) { font.color = A('64708A'); font.size = 9.5; if (c === 1) al.indent = 5; }
        else if (i % 2) cell.fill = fill('F8FAFD');
        if (L !== 't') cell.border = { bottom: { style: 'hair', color: A('DEE4EE') } };
        if (c === 1 && typeof L === 'number' && L >= 1 && bi > -1) cell.border = Object.assign({}, cell.border, { left: { style: L === 1 ? 'thick' : 'medium', color: A(C.ACC[bi % C.ACC.length]) } });
        if (/% of target/i.test(hdr[c - 1]) && typeof cell.value === 'number' && L !== 't') { font.bold = true; font.color = A(cell.value >= 1 ? '16A34A' : cell.value >= 0.5 ? 'CA8A04' : 'DC2626'); }
        cell.font = font; cell.alignment = al; fmt(cell, hdr[c - 1], rw[c - 1]);
      }
    });
    hdr.forEach(function (h, c) { var m = String(h).length + 2; g.rows.forEach(function (r) { m = Math.max(m, String(r[c] || '').length + 2); }); ws.getColumn(c + 1).width = Math.min(c === 0 ? Math.max(m + 4, 30) : m + 2, c === 0 ? 60 : 22); });
    ws.views = [{ state: 'frozen', ySplit: r0, xSplit: 1, showGridLines: false }];
    ws.autoFilter = { from: { row: r0, column: 1 }, to: { row: r0, column: hdr.length } };
    ws.pageSetup = { orientation: hdr.length > 6 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9, printTitlesRow: r0 + ':' + r0 };
    ws.headerFooter = { oddFooter: '&L&8TSPL · ' + String(ttl).replace(/&/g, '&&').slice(0, 80) + ' · ' + stamp() + '&R&8Page &P of &N' };
  }
  function fmt(cell, h, raw) {
    var v = cell.value; if (typeof v !== 'number') return;
    var dm = raw != null && /\.(\d+)%?$/.exec(String(raw));
    if (raw != null && /%$/.test(String(raw).trim())) { cell.numFmt = dm ? '0.' + new Array(dm[1].length + 1).join('0') + '%' : '0%'; return; }
    if (dm) { cell.numFmt = '#,##0.' + new Array(dm[1].length + 1).join('0'); return; }
    if (/%/.test(h || '') && v <= 5 && /% of target|loss|%$/i.test(h || '')) cell.numFmt = '0.0%';
    else if (/cons|\/ ?pc|rate|avg/i.test(h || '') || Math.round(v) !== v) cell.numFmt = '#,##0.000';
    else cell.numFmt = '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0';
  }

  /* ================= PDF ================= */
  function pdfLibs(btn, fn) {
    withLib(JP, function () { return !!(window.jspdf && window.jspdf.jsPDF); }, btn, function (end) {
      load(AT, function () { return !!(window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable); }, function (e2) { end(); if (e2) return alertBox('PDF library could not load. Check the internet and try again.'); try { fn(); } catch (e) { alertBox('PDF could not be made: ' + e.message); } });
    });
  }
  function pdf(t, btn) { pdfLibs(btn, function () { var g = grid(t), n = (g.rows[0] || []).length, ttl = clean(title(t)), P = newPdf(ttl, n > 6, n > 16 ? 'a3' : 'a4'); var y = P.band(true) + 14; if (n <= 16) y = pdfTotTiles(P, g, y); pdfTable(P, g, y); P.save(title(t)); }); }
  function pdfPage(btn) {
    pdfLibs(btn, function () {
      var ttl = clean(pageTitle()), P = newPdf(ttl, true), y = P.band(true) + 16, doc = P.doc;
      kpiGroups().forEach(function (gp) { y = pdfKpi(P, gp, y); });
      pageTables().forEach(function (t) {
        var g = grid(t); doc.addPage(); y = P.band(false) + 14;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(C.INK[0], C.INK[1], C.INK[2]); doc.text(clean(title(t)).toUpperCase(), P.M, y + 4);
        doc.setFillColor(C.GOLD[0], C.GOLD[1], C.GOLD[2]); doc.rect(P.M, y + 8, 40, 2, 'F');
        pdfTable(P, g, y + 18);
      });
      P.save(pageTitle());
    });
  }
  function newPdf(ttl, land, fmtp) {
    var doc = new window.jspdf.jsPDF({ orientation: land ? 'landscape' : 'portrait', unit: 'pt', format: fmtp || 'a4' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 26, when = stamp(), by = clean(who());
    var P = { doc: doc, W: W, H: H, M: M, when: when, ttl: ttl };
    P.band = function (first) {
      var bh = first ? 78 : 40, N = C.NAVY, I = C.INK, G = C.GOLD, Y = C.CYAN;
      doc.setFillColor(N[0], N[1], N[2]); doc.rect(0, 0, W, bh, 'F');
      doc.setFillColor(I[0], I[1], I[2]); doc.rect(W * 0.55, 0, W * 0.45, bh, 'F');
      doc.setFillColor(G[0], G[1], G[2]); doc.rect(0, bh, W, 2.2, 'F');
      doc.setFillColor(Y[0], Y[1], Y[2]); doc.rect(M, first ? 18 : 12, 3, first ? 42 : 18, 'F');
      doc.setTextColor(G[0], G[1], G[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(first ? 8.5 : 7);
      doc.text('T E X P O R T   S Y N D I C A T E', M + 10, first ? 25 : 18);
      doc.setTextColor(255, 255, 255); doc.setFontSize(first ? (ttl.length > 60 ? 13 : 17) : 10);
      doc.text(ttl.toUpperCase(), M + 10, first ? 47 : 31, { maxWidth: W * 0.62 });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(first ? 8.5 : 7); doc.setTextColor(180, 192, 214);
      doc.text('REPORT TAKEN', W - M, first ? 25 : 18, { align: 'right' });
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(first ? 11 : 8.5);
      doc.text(when, W - M, first ? 41 : 31, { align: 'right' });
      if (first) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(180, 192, 214); doc.text((by ? 'by ' + by + '  ·  ' : '') + 'TSPL Command Center', W - M, 56, { align: 'right' }); }
      return bh + 2.2;
    };
    P.foot = function (pn) {
      doc.setFillColor(C.GOLD[0], C.GOLD[1], C.GOLD[2]); doc.rect(M, H - 24, W - 2 * M, 0.8, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor(120, 130, 150);
      doc.text('TSPL  ·  ' + ttl.slice(0, 90) + '  ·  ' + when + '  ·  Confidential - for management', M, H - 13);
      doc.text('Page ' + pn + ' of {tp}', W - M, H - 13, { align: 'right' });
    };
    P.save = function (name) {
      var n = doc.internal.getNumberOfPages();
      for (var i = 1; i <= n; i++) { doc.setPage(i); if (!P['f' + i]) P.foot(i); }
      if (typeof doc.putTotalPages === 'function') doc.putTotalPages('{tp}');
      doc.save(fname(name) + '.pdf');
    };
    return P;
  }
  function tile(P, x, y, w, h, k, i, big) {
    var d = P.doc, a = C.ACC[i % C.ACC.length];
    d.setFillColor(C.INK[0], C.INK[1], C.INK[2]); d.roundedRect(x, y, w, h, 6, 6, 'F');
    d.setFillColor(a[0], a[1], a[2]); d.rect(x + 10, y + 8, 22, 2.4, 'F');
    d.setFont('helvetica', 'bold'); d.setFontSize(7); d.setTextColor(160, 174, 200); d.text(clean(String(k.l)).toUpperCase().slice(0, 34), x + 10, y + 22);
    d.setFontSize(big ? (w < 120 ? 16 : 24) : (w < 80 ? 12 : 15)); d.setTextColor(255, 255, 255); d.text(clean(String(k.v)), x + 10, y + (big ? 48 : 40));
    if (k.n && big) { d.setFont('helvetica', 'normal'); d.setFontSize(7.2); d.setTextColor(190, 200, 220); d.text(d.splitTextToSize(clean(k.n), w - 20).slice(0, 3), x + 10, y + 62); }
  }
  function pdfKpi(P, gp, y) {
    var d = P.doc, per = gp.items.length <= 3 ? gp.items.length : gp.items.length === 4 ? 4 : 5, gap = 9, tw = (P.W - 2 * P.M - gap * (per - 1)) / per, th = 86;
    var rows = Math.ceil(gp.items.length / per);
    if (y + 22 + rows * (th + gap) > P.H - 34) { d.addPage(); y = P.band(false) + 14; }
    d.setFont('helvetica', 'bold'); d.setFontSize(9.5); d.setTextColor(C.INK[0], C.INK[1], C.INK[2]); d.text(clean(gp.sec).toUpperCase(), P.M, y + 4);
    d.setFillColor(C.GOLD[0], C.GOLD[1], C.GOLD[2]); d.rect(P.M, y + 8, 40, 2, 'F'); y += 18;
    gp.items.forEach(function (k, i) { var c = i % per, r = Math.floor(i / per); tile(P, P.M + c * (tw + gap), y + r * (th + gap), tw, th, k, i, true); });
    y += rows * (th + gap);
    if (gp.foot) { d.setFont('helvetica', 'normal'); d.setFontSize(7.5); d.setTextColor(110, 120, 140); d.text(d.splitTextToSize(clean(gp.foot), P.W - 2 * P.M).slice(0, 2), P.M, y + 2); y += 14; }
    return y + 10;
  }
  function pdfTotTiles(P, g, y) {
    var body = g.rows.slice(g.head || 0), lv = g.lv.slice(g.head || 0), hdr = g.labels && g.labels.length ? g.labels : g.head ? g.rows[g.head - 1] : [], ti = lv.lastIndexOf('t');
    if (ti < 0 || !hdr.length) return y;
    var tot = body[ti], tiles = [];
    for (var c = 1; c < hdr.length && tiles.length < 7; c++) if (/^-?[\d,.]+%?$/.test(String(tot[c]).trim()) && /\d/.test(tot[c])) tiles.push({ l: hdr[c], v: tot[c] });
    if (!tiles.length) return y;
    var gap = 8, tw = (P.W - 2 * P.M - gap * (tiles.length - 1)) / tiles.length;
    tiles.forEach(function (k, i) { tile(P, P.M + i * (tw + gap), y, tw, 50, k, i, false); });
    y += 56; P.doc.setFont('helvetica', 'normal'); P.doc.setFontSize(7.5); P.doc.setTextColor(110, 120, 140);
    P.doc.text(clean(String(tot[0] || 'Grand total')).toUpperCase() + '  ·  tiles show the grand total of the table below', P.M, y + 6);
    return y + 14;
  }
  function pdfTable(P, g, y) {
    var doc = P.doc, W = P.W, M = P.M, cols = (g.rows[0] || []).length;
    var head = g.rows.slice(0, g.head || 0).map(function (r) { return r.map(clean); }), body = g.rows.slice(g.head || 0).map(function (r) { return r.map(clean); }),
      lv = g.lv.slice(g.head || 0), hdr = head.length ? head[head.length - 1] : [], pcCol = hdr.indexOf('% of target');
    var bi = -1, acc = lv.map(function (L) { if (L === 1) bi++; return bi < 0 ? 0 : bi % C.ACC.length; });
    var fs = cols > 24 ? 6.2 : cols > 14 ? 6.5 : cols > 10 ? 7 : 7.8, wide = cols > 16, lc = 0; for (var q = 0; q < cols; q++) { if (/^(buyer|style|colour|color)/i.test(String(hdr[q] || ''))) lc = q + 1; else break; }
    doc.autoTable({ horizontalPageBreak: wide, horizontalPageBreakRepeat: wide && lc ? Array.apply(null, Array(lc)).map(function (_, i) { return i; }) : undefined,
      head: head.length ? head : undefined, body: body, startY: y, margin: { left: M, right: M, top: 54, bottom: 34 }, theme: 'plain',
      styles: { font: 'helvetica', fontSize: fs, cellPadding: wide ? { top: 3, bottom: 3, left: 3, right: 3 } : { top: 4, bottom: 4, left: 5, right: 5 }, textColor: [40, 48, 66], lineColor: [222, 228, 238], lineWidth: { bottom: 0.4 }, overflow: wide ? 'visible' : 'linebreak', cellWidth: wide ? 'wrap' : 'auto', valign: 'middle' },
      headStyles: { fillColor: C.INK, textColor: C.GOLD, fontStyle: 'bold', fontSize: fs - 0.3, cellPadding: { top: 6, bottom: 6, left: 5, right: 5 } },
      columnStyles: wide ? {} : { 0: { cellWidth: cols > 6 ? Math.min(250, (W - 2 * M) * 0.34) : 'auto' } },
      didParseCell: function (d) {
        var v = String(d.cell.raw == null ? '' : d.cell.raw);
        if (d.section === 'head') { if (d.column.index > 0) d.cell.styles.halign = 'right'; d.cell.text = [v.toUpperCase()]; return; }
        var L = lv[d.row.index];
        if (d.column.index > 0 && /^[-\d,.%+ ]+$/.test(v)) d.cell.styles.halign = 'right';
        if (L === 't') { d.cell.styles.fillColor = C.NAVY; d.cell.styles.textColor = C.GOLD; d.cell.styles.fontStyle = 'bold'; d.cell.styles.fontSize = fs + 0.6; }
        else if (L === 1) { d.cell.styles.fillColor = C.SOFT; d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [15, 23, 42]; d.cell.styles.fontSize = fs + 0.5; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 5, bottom: 5, left: 11, right: 5 }; }
        else if (L === 2) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [30, 41, 59]; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 4, bottom: 4, left: 18, right: 5 }; }
        else if (L === 3) { d.cell.styles.textColor = [100, 112, 134]; d.cell.styles.fontSize = fs - 0.4; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 3, bottom: 3, left: 28, right: 5 }; }
        else if (d.row.index % 2) d.cell.styles.fillColor = [248, 250, 253];
        if (d.column.index === pcCol && /%$/.test(v) && L !== 't') { var p = parseFloat(v); d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = p >= 100 ? [22, 163, 74] : p >= 50 ? [202, 138, 4] : [220, 38, 38]; }
      },
      didDrawCell: function (d) {
        if (d.section !== 'body' || d.column.index !== 0) return;
        var L = lv[d.row.index];
        if (typeof L === 'number' && L >= 1) { var a = C.ACC[acc[d.row.index]]; doc.setFillColor(a[0], a[1], a[2]); doc.rect(d.cell.x, d.cell.y, L === 1 ? 3.5 : 1.6, d.cell.height, 'F'); }
      },
      didDrawPage: function (d) { var pn = doc.internal.getCurrentPageInfo().pageNumber; if (d.pageNumber > 1) P.band(false); P.foot(pn); P['f' + pn] = 1; }
    });
  }
  function clean(s) { return String(s).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, function (c) { return c === '–' || c === '—' ? '-' : c === '·' ? '·' : c === '₹' ? 'Rs ' : c === '№' ? 'No.' : ''; }); }
  function alertBox(m) { try { console.warn(m); } catch (e) {} var d = document.createElement('div'); d.textContent = m; d.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#a33;color:#fff;padding:10px 14px;border-radius:8px;z-index:99999;font:13px system-ui'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000); }

  function attach(t) {
    if (t.__dl || t.hasAttribute('data-nodl') || t.closest('[data-nodl],.tdl')) return;
    if (!visible(t) || t.rows.length < 2) return;
    t.__dl = 1;
    var bar = document.createElement('div'); bar.className = 'tdl';
    bar.innerHTML = '<button type="button" class="x" title="Download this report as Excel">⬇ Download Excel</button><button type="button" class="p" title="Download this report as PDF">⬇ Download PDF</button>';
    bar.children[0].onclick = function (e) { e.stopPropagation(); excel(t, this); };
    bar.children[1].onclick = function (e) { e.stopPropagation(); pdf(t, this); };
    for (var q = t.parentElement, z = 0; q && z < 6; q = q.parentElement, z++) {   /* window header toolbar (Expand all / Collapse all) */
      var slot = q.querySelector('.gTb,[data-dl-slot]');
      if (slot && !slot.contains(t) && !slot.querySelector('.tdl') && (slot.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) { bar.style.cssText = 'display:inline-flex;margin:0 0 0 6px'; slot.appendChild(bar); return; }
    }
    var a = t;   /* put the bar above the scroll box that holds the table */
    for (var i = 0; i < 4 && a.parentElement && a.parentElement !== document.body; i++) {
      var p = a.parentElement, ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll') { a = p; break; }
      if (p.children.length > 1) break;
      a = p;
    }
    if (a.previousElementSibling && a.previousElementSibling.className === 'tdl') return;
    a.parentNode.insertBefore(bar, a);
  }
  /* dashboard pages: one Excel + PDF of every KPI card and table on screen, next to the page's own header buttons */
  function attachPage() {
    if (document.querySelector('.tdlp')) return;
    var slot = document.querySelector('[data-dl-page]') || (document.getElementById('btnRefresh') || {}).parentElement;
    if (!slot || kpiGroups().length === 0) return;
    var bar = document.createElement('div'); bar.className = 'tdl tdlp'; bar.style.cssText = 'display:inline-flex;margin:0 4px';
    bar.innerHTML = '<button type="button" class="x" title="All cards and tables on this screen as Excel">⬇ Download Excel</button><button type="button" class="p" title="All cards and tables on this screen as PDF">⬇ Download PDF</button>';
    bar.children[0].onclick = function () { excelPage(this); }; bar.children[1].onclick = function () { pdfPage(this); };
    slot.insertBefore(bar, slot.firstChild);
  }
  var timer = 0;
  function scan() { clearTimeout(timer); timer = setTimeout(function () { var ts = document.getElementsByTagName('table'); for (var i = 0; i < ts.length; i++) try { attach(ts[i]); } catch (e) {} try { attachPage(); } catch (e) {} }, 350); }
  function start() { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
