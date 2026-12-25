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
    return best || document.title || 'TSPL report';
  }

  /* table -> array of rows (collapsed rows and folded columns included, so every number is in the file) */
  function grid(t) {
    var out = [], lv = [], head = 0, rows = t.rows;
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i], r = [];
      if (tr.closest('table') !== t) continue;
      for (var j = 0; j < tr.cells.length; j++) {
        var c = tr.cells[j];
        var v = txt(c), sp = Math.min(+c.colSpan || 1, 30);
        r.push(v); for (var k = 1; k < sp; k++) r.push('');
      }
      if (!r.some(function (x) { return x !== ''; })) continue;
      var cl = ' ' + (tr.className || '') + ' ';
      lv.push(/ (gG|tt|tot|total) /.test(cl) || /^(grand )?total\b/i.test(r[0]) ? 't' : / gB /.test(cl) ? 1 : / gS /.test(cl) ? 2 : / gC /.test(cl) ? 3 : 0);
      if (tr.parentElement && tr.parentElement.tagName === 'THEAD') head = out.length + 1;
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
    return { rows: out, head: head, lv: lv };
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

  function excel(t, btn) {
    var lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Preparing…';
    load(EJ, function () { return !!window.ExcelJS; }, function (err) {
      if (err) { btn.disabled = false; btn.innerHTML = lbl; return alertBox('Excel library could not load. Check the internet and try again.'); }
      try { drawXls(t, function () { btn.disabled = false; btn.innerHTML = lbl; }); } catch (e) { btn.disabled = false; btn.innerHTML = lbl; alertBox('Excel could not be made: ' + e.message); }
    });
  }
  /* same "Command Center" look as the PDF: midnight title band, gold header, KPI strip, buyer accent bar */
  function drawXls(t, done) {
    var g = grid(t), ttl = title(t), when = stamp(), by = who();
    var head = g.rows.slice(0, g.head || 0), body = g.rows.slice(g.head || 0), lv = g.lv.slice(g.head || 0),
      hdr = head.length ? head[head.length - 1] : (g.rows[0] || []).map(function (_, i) { return 'Col ' + (i + 1); }), n = hdr.length;
    var A = function (h) { return { argb: 'FF' + h } }, NAVY = A('0B1220'), INK = A('111A2E'), GOLD = A('F5B731'), WHITE = A('FFFFFF'), MUTE = A('A0AEC8'), SOFT = A('ECF1FA');
    var ACC = ['22D3EE', 'A78BFA', 'F472B6', '34D399', 'FBBF24', '60A5FA', 'F87171'];
    var fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: c }; };
    var F = 'Calibri';
    var wb = new ExcelJS.Workbook(); wb.creator = 'TSPL'; wb.created = new Date();
    var ws = wb.addWorksheet('Report', { views: [{ showGridLines: false }], properties: { defaultRowHeight: 18 } });
    var band = function (r, f) { for (var c = 1; c <= n; c++) ws.getCell(r, c).fill = fill(f); };
    /* title band */
    ws.addRow(['T E X P O R T   S Y N D I C A T E']); band(1, NAVY); ws.mergeCells(1, 1, 1, n);
    ws.getCell(1, 1).font = { name: F, size: 9, bold: true, color: GOLD }; ws.getRow(1).height = 20;
    ws.addRow([String(ttl).toUpperCase()]); band(2, NAVY); ws.mergeCells(2, 1, 2, n);
    ws.getCell(2, 1).font = { name: F, size: 18, bold: true, color: WHITE }; ws.getRow(2).height = 30;
    ws.addRow(['Report taken: ' + when + (by ? '   ·   by ' + by : '') + '   ·   TSPL Command Center']); band(3, NAVY); ws.mergeCells(3, 1, 3, n);
    ws.getCell(3, 1).font = { name: F, size: 10, color: MUTE }; ws.getRow(3).height = 20;
    ws.addRow([]); band(4, GOLD); ws.getRow(4).height = 3;
    ws.addRow([]); ws.getRow(5).height = 8;
    /* KPI strip from the grand total row */
    var ti = lv.lastIndexOf('t'), r0 = 6;
    if (ti > -1) {
      var tot = body[ti], lab = [''], val = [String(body[ti][0] || 'GRAND TOTAL').toUpperCase()];
      for (var c = 1; c < n; c++) { var v = tot[c]; var ok = v !== '' && v !== '-' && /\d/.test(v); lab.push(ok ? String(hdr[c]).toUpperCase() : ''); val.push(ok ? num(v) : ''); }
      ws.addRow(lab); ws.addRow(val);
      for (c = 1; c <= n; c++) {
        var l = ws.getCell(r0, c), vv = ws.getCell(r0 + 1, c), has = true;
        l.fill = vv.fill = fill(has ? INK : WHITE);
        l.font = { name: F, size: 8, bold: true, color: MUTE }; vv.font = { name: F, size: c === 1 ? 11 : 15, bold: true, color: c === 1 ? GOLD : WHITE };
        l.alignment = { horizontal: c === 1 ? 'left' : 'right', vertical: 'bottom', indent: 1 }; vv.alignment = { horizontal: c === 1 ? 'left' : 'right', vertical: 'middle', indent: 1 };
        if (lab[c - 1] && c > 1) l.border = { top: { style: 'thick', color: A(ACC[(c - 2) % ACC.length]) } };
        fmt(vv, hdr[c - 1]);
      }
      ws.getRow(r0).height = 20; ws.getRow(r0 + 1).height = 30;
      ws.addRow([]); ws.getRow(r0 + 2).height = 10; r0 += 3;
    }
    /* table header */
    var hr = ws.addRow(hdr.map(function (h) { return String(h).toUpperCase(); })), hRow = hr.number;
    hr.height = 26;
    hr.eachCell({ includeEmpty: true }, function (cell, c) { cell.fill = fill(INK); cell.font = { name: F, size: 9.5, bold: true, color: GOLD }; cell.alignment = { horizontal: c === 1 ? 'left' : 'right', vertical: 'middle', indent: 1, wrapText: true }; cell.border = { bottom: { style: 'medium', color: GOLD } }; });
    /* body */
    var bi = -1;
    body.forEach(function (r, i) {
      var L = lv[i]; if (L === 1) bi++;
      var row = ws.addRow(r.map(function (v, c) { return c === 0 ? v : num(v); }));
      row.height = L === 1 || L === 't' ? 22 : 18;
      row.eachCell({ includeEmpty: true }, function (cell, c) {
        var font = { name: F, size: 10, color: A('28304A') }, al = { horizontal: c === 1 ? 'left' : 'right', vertical: 'middle', indent: 1 };
        if (L === 't') { cell.fill = fill(NAVY); font = { name: F, size: 11, bold: true, color: GOLD }; cell.border = { top: { style: 'medium', color: GOLD } }; }
        else if (L === 1) { cell.fill = fill(SOFT); font = { name: F, size: 10.5, bold: true, color: A('0F172A') }; }
        else if (L === 2) { font.bold = true; font.color = A('1E293B'); if (c === 1) al.indent = 3; }
        else if (L === 3) { font.color = A('64708A'); font.size = 9.5; if (c === 1) al.indent = 5; }
        else if (i % 2) cell.fill = fill(A('F8FAFD'));
        if (L !== 't') cell.border = { bottom: { style: 'hair', color: A('DEE4EE') } };
        if (c === 1 && typeof L === 'number' && L >= 1 && bi > -1) cell.border = Object.assign({}, cell.border, { left: { style: L === 1 ? 'thick' : 'medium', color: A(ACC[bi % ACC.length]) } });
        if (/% of target/i.test(hdr[c - 1]) && typeof cell.value === 'number' && L !== 't') { font.bold = true; font.color = A(cell.value >= 1 ? '16A34A' : cell.value >= 0.5 ? 'CA8A04' : 'DC2626'); }
        cell.font = font; cell.alignment = al; fmt(cell, hdr[c - 1]);
      });
    });
    /* widths, freeze, filter, print */
    hdr.forEach(function (h, c) { var m = String(h).length + 2; g.rows.forEach(function (r) { m = Math.max(m, String(r[c] || '').length + 2); }); ws.getColumn(c + 1).width = Math.min(c === 0 ? Math.max(m + 4, 30) : m + 2, c === 0 ? 60 : 22); });
    ws.views = [{ state: 'frozen', ySplit: hRow, xSplit: 1, showGridLines: false }];
    ws.autoFilter = { from: { row: hRow, column: 1 }, to: { row: hRow, column: n } };
    ws.pageSetup = { orientation: n > 6 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9, printTitlesRow: hRow + ':' + hRow };
    ws.headerFooter = { oddFooter: '&L&8TSPL · ' + String(ttl).replace(/&/g, '&&').slice(0, 80) + ' · ' + when + '&R&8Page &P of &N' };
    wb.xlsx.writeBuffer().then(function (buf) {
      var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fname(ttl) + '.xlsx'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); done();
    }, function (e) { done(); alertBox('Excel could not be made: ' + e.message); });
  }
  function fmt(cell, h) {
    var v = cell.value; if (typeof v !== 'number') return;
    if (/% of target/i.test(h || '')) cell.numFmt = '0%';
    else if (/cons|\/ ?pc|rate|avg/i.test(h || '') || Math.round(v) !== v) cell.numFmt = '#,##0.000';
    else cell.numFmt = '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0';
  }
  function pdf(t, btn) {
    var lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Preparing…';
    load(JP, function () { return !!(window.jspdf && window.jspdf.jsPDF); }, function (e1) {
      if (e1) { btn.disabled = false; btn.innerHTML = lbl; return alertBox('PDF library could not load. Check the internet and try again.'); }
      load(AT, function () { return !!(window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable); }, function (e2) {
        btn.disabled = false; btn.innerHTML = lbl;
        if (e2) return alertBox('PDF library could not load. Check the internet and try again.');
        try { drawPdf(t); } catch (e) { alertBox('PDF could not be made: ' + e.message); }
      });
    });
  }
  /* "Command Center" look: midnight header band, gold accents, KPI tiles, accent bar per buyer */
  function drawPdf(t) {
    var g = grid(t), ttl = clean(title(t)), cols = (g.rows[0] || []).length, when = stamp(), by = clean(who());
    var doc = new window.jspdf.jsPDF({ orientation: cols > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 26;
    var NAVY = [11, 18, 32], INK = [17, 26, 46], GOLD = [245, 183, 49], CYAN = [34, 211, 238], SOFT = [236, 241, 250];
    var ACC = [[34, 211, 238], [167, 139, 250], [244, 114, 182], [52, 211, 153], [251, 191, 36], [96, 165, 250], [248, 113, 113]];
    var head = g.rows.slice(0, g.head || 0).map(function (r) { return r.map(clean); }),
      body = g.rows.slice(g.head || 0).map(function (r) { return r.map(clean); }),
      lv = g.lv.slice(g.head || 0), hdr = head.length ? head[head.length - 1] : [];
    var pcCol = hdr.indexOf('% of target');
    /* buyer colour index for the accent bar */
    var bi = -1, acc = lv.map(function (L) { if (L === 1) bi++; return bi < 0 ? 0 : bi % ACC.length; });

    function band(first) {
      var bh = first ? 78 : 40;
      doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]); doc.rect(0, 0, W, bh, 'F');
      doc.setFillColor(INK[0], INK[1], INK[2]); doc.rect(W * 0.55, 0, W * 0.45, bh, 'F');
      doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]); doc.rect(0, bh, W, 2.2, 'F');
      doc.setFillColor(CYAN[0], CYAN[1], CYAN[2]); doc.rect(M, first ? 18 : 12, 3, first ? 42 : 18, 'F');
      doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(first ? 8.5 : 7);
      doc.text('T E X P O R T   S Y N D I C A T E', M + 10, first ? 25 : 18);
      doc.setTextColor(255, 255, 255); doc.setFontSize(first ? 17 : 11);
      doc.text(ttl.toUpperCase(), M + 10, first ? 47 : 31, { maxWidth: W * 0.62 });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(first ? 8.5 : 7); doc.setTextColor(180, 192, 214);
      doc.text('REPORT TAKEN', W - M, first ? 25 : 18, { align: 'right' });
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(first ? 11 : 8.5);
      doc.text(when, W - M, first ? 41 : 31, { align: 'right' });
      if (first) { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(180, 192, 214); doc.text((by ? 'by ' + by + '  ·  ' : '') + 'TSPL Command Center', W - M, 56, { align: 'right' }); }
      return bh + 2.2;
    }
    var y = band(true) + 14;

    /* KPI tiles from the grand-total row */
    var ti = lv.lastIndexOf('t');
    if (ti > -1 && hdr.length) {
      var tot = body[ti], tiles = [];
      for (var c = 1; c < hdr.length && tiles.length < 7; c++) if (tot[c] !== '' && tot[c] !== '-' && /\d/.test(tot[c])) tiles.push([hdr[c], tot[c]]);
      if (tiles.length) {
        var gap = 8, tw = (W - 2 * M - gap * (tiles.length - 1)) / tiles.length, th = 50;
        tiles.forEach(function (k, i) {
          var x = M + i * (tw + gap), a = ACC[i % ACC.length];
          doc.setFillColor(INK[0], INK[1], INK[2]); doc.roundedRect(x, y, tw, th, 6, 6, 'F');
          doc.setFillColor(a[0], a[1], a[2]); doc.rect(x + 8, y + 7, 18, 2.2, 'F');
          doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8); doc.setTextColor(160, 174, 200);
          doc.text(String(k[0]).toUpperCase().slice(0, 24), x + 8, y + 20);
          doc.setFontSize(tw < 80 ? 12 : 15); doc.setTextColor(255, 255, 255);
          doc.text(String(k[1]), x + 8, y + 40);
        });
        y += th + 6;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110, 120, 140);
        doc.text(clean(String(body[ti][0] || 'Grand total')).toUpperCase() + '  ·  tiles show the grand total of the table below', M, y + 6);
        y += 14;
      }
    }

    var fs = cols > 14 ? 6 : cols > 10 ? 7 : 7.8;
    doc.autoTable({
      head: head.length ? head : undefined, body: body, startY: y, margin: { left: M, right: M, top: 54, bottom: 34 },
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: fs, cellPadding: { top: 4, bottom: 4, left: 5, right: 5 }, textColor: [40, 48, 66], lineColor: [222, 228, 238], lineWidth: { bottom: 0.4 }, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: INK, textColor: GOLD, fontStyle: 'bold', fontSize: fs - 0.3, cellPadding: { top: 6, bottom: 6, left: 5, right: 5 } },
      columnStyles: { 0: { cellWidth: cols > 6 ? Math.min(250, (W - 2 * M) * 0.34) : 'auto' } },
      didParseCell: function (d) {
        var v = String(d.cell.raw == null ? '' : d.cell.raw);
        if (d.section === 'head') { if (d.column.index > 0) d.cell.styles.halign = 'right'; d.cell.text = [v.toUpperCase()]; return; }
        var L = lv[d.row.index];
        if (d.column.index > 0 && /^[-\d,.%+ ]+$/.test(v)) d.cell.styles.halign = 'right';
        if (L === 't') { d.cell.styles.fillColor = NAVY; d.cell.styles.textColor = GOLD; d.cell.styles.fontStyle = 'bold'; d.cell.styles.fontSize = fs + 0.6; }
        else if (L === 1) { d.cell.styles.fillColor = SOFT; d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [15, 23, 42]; d.cell.styles.fontSize = fs + 0.5; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 5, bottom: 5, left: 11, right: 5 }; }
        else if (L === 2) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [30, 41, 59]; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 4, bottom: 4, left: 18, right: 5 }; }
        else if (L === 3) { d.cell.styles.textColor = [100, 112, 134]; d.cell.styles.fontSize = fs - 0.4; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 3, bottom: 3, left: 28, right: 5 }; }
        else if (d.row.index % 2) d.cell.styles.fillColor = [248, 250, 253];
        if (d.column.index === pcCol && /%$/.test(v) && L !== 't') { var p = parseFloat(v); d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = p >= 100 ? [22, 163, 74] : p >= 50 ? [202, 138, 4] : [220, 38, 38]; }
      },
      didDrawCell: function (d) {
        if (d.section !== 'body' || d.column.index !== 0) return;
        var L = lv[d.row.index];
        if (typeof L === 'number' && L >= 1) { var a = ACC[acc[d.row.index]]; doc.setFillColor(a[0], a[1], a[2]); doc.rect(d.cell.x, d.cell.y, L === 1 ? 3.5 : 1.6, d.cell.height, 'F'); }
      },
      didDrawPage: function (d) {
        if (d.pageNumber > 1) band(false);
        doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]); doc.rect(M, H - 24, W - 2 * M, 0.8, 'F');
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor(120, 130, 150);
        doc.text('TSPL  ·  ' + ttl.slice(0, 90) + '  ·  ' + when + '  ·  Confidential - for management', M, H - 13);
        doc.text('Page ' + d.pageNumber + ' of {tp}', W - M, H - 13, { align: 'right' });
      }
    });
    if (typeof doc.putTotalPages === 'function') doc.putTotalPages('{tp}');
    doc.save(fname(title(t)) + '.pdf');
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
  var timer = 0;
  function scan() { clearTimeout(timer); timer = setTimeout(function () { var ts = document.getElementsByTagName('table'); for (var i = 0; i < ts.length; i++) try { attach(ts[i]); } catch (e) {} }, 350); }
  function start() { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
