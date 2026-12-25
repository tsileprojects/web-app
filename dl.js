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
  var XL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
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
    if (/^-?\d+(\.\d+)?%$/.test(s)) return { t: 'n', v: parseFloat(s) / 100, z: '0%' };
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
    load(XL, function () { return !!window.XLSX; }, function (err) {
      btn.disabled = false; btn.innerHTML = lbl;
      if (err) return alertBox('Excel library could not load. Check the internet and try again.');
      var g = grid(t), ttl = title(t);
      var aoa = [['Texport Syndicate · ' + ttl], ['Report taken: ' + stamp() + (who() ? ' · by ' + who() : '') + ' · source: ' + location.pathname.split('/').pop()], []]
        .concat(g.rows.map(function (r, i) { if (i < g.head) return r; var o = r.map(num), L = g.lv[i]; if (typeof L === 'number' && L > 1) o[0] = new Array(L).join('    ') + o[0]; return o; }));
      var ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = (g.rows[0] || []).map(function (_, c) { var m = 8; g.rows.forEach(function (r) { m = Math.max(m, String(r[c] || '').length); }); return { wch: Math.min(m + 2, 48) }; });
      if (g.head) ws['!freeze'] = { xSplit: 0, ySplit: 3 + g.head };
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Report');
      XLSX.writeFile(wb, fname(ttl) + '.xlsx');
    });
  }
  function pdf(t, btn) {
    var lbl = btn.innerHTML; btn.disabled = true; btn.innerHTML = 'Preparing…';
    load(JP, function () { return !!(window.jspdf && window.jspdf.jsPDF); }, function (e1) {
      if (e1) { btn.disabled = false; btn.innerHTML = lbl; return alertBox('PDF library could not load. Check the internet and try again.'); }
      load(AT, function () { return !!(window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable); }, function (e2) {
        btn.disabled = false; btn.innerHTML = lbl;
        if (e2) return alertBox('PDF library could not load. Check the internet and try again.');
        var g = grid(t), ttl = title(t), cols = (g.rows[0] || []).length;
        var doc = new window.jspdf.jsPDF({ orientation: cols > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
        var W = doc.internal.pageSize.getWidth();
        doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('Texport Syndicate · ' + clean(ttl), 30, 32, { maxWidth: W - 60 });
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90);
        doc.text('Report taken: ' + stamp() + (who() ? ' · by ' + clean(who()) : ''), 30, 47);
        var head = g.rows.slice(0, g.head || 0).map(function (r) { return r.map(clean); }),
          body = g.rows.slice(g.head || 0).map(function (r) { return r.map(clean); });
        var fs = cols > 14 ? 6 : cols > 10 ? 7 : 8;
        doc.autoTable({ head: head.length ? head : undefined, body: body, startY: 56, margin: { left: 24, right: 24, bottom: 30 },
          styles: { fontSize: fs, cellPadding: 3, overflow: 'linebreak', lineColor: [205, 210, 220], lineWidth: 0.4 },
          headStyles: { fillColor: [31, 56, 100], textColor: 255, fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [242, 246, 252] },
          didParseCell: function (d) { if (d.section === 'body') { var v = String(d.cell.raw || ''), L = g.lv[d.row.index + (g.head || 0)];
            if (L === 't' || L === 1) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = L === 't' ? [214, 224, 240] : [226, 234, 247]; }
            else if (L === 2) { d.cell.styles.fontStyle = 'bold'; if (d.column.index === 0) d.cell.styles.cellPadding = { top: 3, bottom: 3, right: 3, left: 10 }; }
            else if (L === 3 && d.column.index === 0) d.cell.styles.cellPadding = { top: 3, bottom: 3, right: 3, left: 18 }; if (d.column.index > 0 && /^[-\d,.%+ ]+$/.test(v)) d.cell.styles.halign = 'right'; } },
          didDrawPage: function () { var H = doc.internal.pageSize.getHeight(); doc.setFontSize(7.5); doc.setTextColor(120); doc.text('TSPL · ' + clean(ttl).slice(0, 80) + ' · ' + stamp(), 24, H - 14); doc.text('Page ' + doc.internal.getNumberOfPages(), W - 24, H - 14, { align: 'right' }); } });
        doc.save(fname(ttl) + '.pdf');
      });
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
  var timer = 0;
  function scan() { clearTimeout(timer); timer = setTimeout(function () { var ts = document.getElementsByTagName('table'); for (var i = 0; i < ts.length; i++) try { attach(ts[i]); } catch (e) {} }, 350); }
  function start() { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
