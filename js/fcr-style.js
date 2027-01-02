/* TSPL FCR style view (22-Dec-2026): one style's full e-Cutmax & FCR in the same tab, no extra login.
   Used by the TSPL App (m.html) and the Command Center. Needs js/tspl-config.js (TSPL_MONITOR_URL).
   window.TSPLFcr.open(styleId) */
(function () {
  'use strict';
  if (window.TSPLFcr) return;
  var css = '.fz{position:fixed;inset:0;z-index:90;background:rgba(2,6,23,.86);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:none;overflow:auto;-webkit-overflow-scrolling:touch;color:#E2E8F0;font-family:"Segoe UI",Inter,system-ui,sans-serif}' +
    '.fz.on{display:block}.fz *{box-sizing:border-box}.fz .w{max-width:1200px;margin:0 auto;padding:14px 12px 40px}' +
    '.fz .hd{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 14px;margin:-14px -12px 12px;background:rgba(3,7,18,.92);border-bottom:1px solid rgba(34,211,238,.25);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}' +
    '.fz .hd b{font-size:15px;letter-spacing:.06em}.fz .hd small{display:block;color:#8291AD;font-size:12px;letter-spacing:0;font-weight:400}.fz .x{margin-left:auto;border:1px solid rgba(148,163,184,.3);background:none;color:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}' +
    '.fz .gl{background:rgba(15,23,42,.66);border:1px solid rgba(148,163,184,.16);border-radius:16px;padding:14px;margin-bottom:12px;box-shadow:0 10px 30px rgba(0,0,0,.4)}' +
    '.fz h3{margin:0 0 10px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#CBD5E1;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fz h3:before{content:"\\25C6";color:#22D3EE;font-size:10px}.fz h3 small{letter-spacing:0;text-transform:none;color:#8291AD;font-weight:400;font-size:11.5px}' +
    '.fz .tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}.fz .t{background:rgba(15,23,42,.66);border:1px solid rgba(148,163,184,.16);border-top:2px solid var(--c,#22D3EE);border-radius:14px;padding:12px}' +
    '.fz .t .l{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#8291AD}.fz .t .v{font-size:22px;font-weight:900;margin-top:4px;color:#fff;font-variant-numeric:tabular-nums}.fz .t .n{font-size:11.5px;color:#8291AD;margin-top:2px}' +
    '.fzon #ecwA,.fzon #ecwTw{display:none!important}.fz .lcs{display:none}.fz .lc{background:rgba(2,6,23,.55);border:1px solid rgba(148,163,184,.18);border-left:3px solid #22D3EE;border-radius:12px;padding:10px 11px;margin-bottom:8px}.fz .lc.lt{border-left-color:#F5B731;background:rgba(34,211,238,.07)}' +
    '.fz .lh{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}.fz .lh b{font-size:15px;color:#fff}.fz .lh span{color:#67E8F9;font-weight:700;font-size:13px}.fz .lh small{width:100%;color:#8291AD;font-size:11.5px}' +
    '.fz .lb{display:flex;gap:8px;margin:8px 0 6px}.fz .lb div{flex:1;background:rgba(15,23,42,.8);border-radius:9px;padding:6px 8px}.fz .lb i{display:block;font-style:normal;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:#8291AD}.fz .lb b{font-size:18px;color:#fff;font-variant-numeric:tabular-nums}.fz .lb b.q{color:#FCD34D}' +
    '.fz .lg2{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#8291AD}.fz .lg2 b{color:#E2E8F0;font-weight:700}' +
    '@media (max-width:700px){.fz .lcs{display:block}.fz .ctw{display:none}.fz{-webkit-backdrop-filter:none;backdrop-filter:none;background:#030712}.fz .hd{-webkit-backdrop-filter:none;backdrop-filter:none;background:#030712}.fz .tw{max-height:none}.fz th{position:static}}' +
    '.fz .tw{overflow:auto;-webkit-overflow-scrolling:touch;max-height:60vh;border-radius:10px}.fz table{border-collapse:collapse;width:100%;font-size:12.5px;font-variant-numeric:tabular-nums}' +
    '.fz th{position:sticky;top:0;background:#0B1120;color:#8291AD;font-size:10px;letter-spacing:.1em;text-transform:uppercase;text-align:right;padding:8px 8px;white-space:nowrap;border-bottom:1px solid rgba(148,163,184,.2);z-index:1}' +
    '.fz td{padding:8px 8px;text-align:right;border-bottom:1px solid rgba(148,163,184,.08);white-space:nowrap}.fz .l{text-align:left}.fz tr.tot td{font-weight:800;color:#fff;background:rgba(34,211,238,.07);border-top:1px solid rgba(148,163,184,.2)}' +
    '.fz .ap{background:rgba(251,191,36,.07)}.fz th.ap{background:#1F1A0B;color:#FCD34D}.fz .g{color:#34D399}.fz .a{color:#FBBF24}.fz .r{color:#FB7185}.fz .m{color:#8291AD}' +
    '.fz .tg{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.08em;padding:3px 8px;border-radius:20px;margin:0 6px 6px 0}' +
    '.fz .ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.fz select,.fz .b{background:rgba(2,6,23,.6);border:1px solid rgba(148,163,184,.25);color:#E2E8F0;border-radius:10px;padding:8px 10px;font:inherit;font-size:13px}' +
    '.fz .b{cursor:pointer;font-weight:700}.fz .b.on{background:linear-gradient(90deg,#22D3EE,#A78BFA);color:#0B1120;border:0}.fz label{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#CBD5E1}' +
    '.fz input[type=checkbox]{width:18px;height:18px;margin:0;padding:0;flex:none}.fz label{margin:0;display:flex}.fz select{width:auto;max-width:100%;margin:0;font-size:13px}' +
    '.fz .note{font-size:11.5px;color:#8291AD;margin-top:8px;line-height:1.5}.fz .sk{height:120px;border-radius:14px;background:linear-gradient(90deg,rgba(148,163,184,.06) 25%,rgba(148,163,184,.16) 37%,rgba(148,163,184,.06) 63%);background-size:400% 100%;animation:fzs 1.3s ease infinite}' +
    '@keyframes fzs{0%{background-position:100% 50%}100%{background-position:0 50%}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.className = 'fz'; box.innerHTML = '<div class="w"><div class="hd"><div><b id="fzT">Style</b><small id="fzS"></small></div><button type="button" class="x" id="fzX">&#10005; Close</button></div><div id="fzB"></div></div>';
  function mount() { if (!box.parentNode) document.body.appendChild(box); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n0(v) { return v ? Math.round(v).toLocaleString('en-IN') : '–'; }
  function n1(v) { return v ? (Math.round(v * 10) / 10).toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–'; }
  function n3(v) { return v ? Number(v).toFixed(3) : '–'; }
  function vp(a, b) { return a > 0 && b > 0 ? (a / b - 1) * 100 : null; }
  function vs(v) { return v == null ? '<span class="m">–</span>' : '<b class="' + (v > 2 ? 'r' : v < -2 ? 'g' : 'a') + '">' + (v > 0 ? '+' : '') + v.toFixed(1) + '%</b>'; }
  function jsonp(p, cb) { var n = '__fz' + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement('script'), done = false;
    window[n] = function (r) { done = true; window[n] = function () {}; cb(r); };
    s.src = window.TSPL_MONITOR_URL + '?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&') + '&callback=' + n + '&_=' + Date.now();
    s.onerror = function () { if (!done) { done = true; cb(null); } }; setTimeout(function () { if (!done) { done = true; cb(null); } }, 150000); document.body.appendChild(s); }
  function dk(t) { var m = String(t || '').match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/); if (!m) return ''; var M = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }[m[2].toLowerCase()], y = +m[3]; if (y < 100) y += 2000; return y + '-' + ('0' + M).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
  function today() { var d = new Date(), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return ('0' + d.getDate()).slice(-2) + '-' + m[d.getMonth()] + '-' + String(d.getFullYear()).slice(2); }
  var R = null, S = { d: '', all: false };
  var FL = { over: ['OVER CUT', '#FB7185'], cons: ['CONS > APPROVED', '#FB7185'], tally: ['NOT TALLYING', '#FBBF24'], data: ['CHECK CONS', '#FBBF24'], noapp: ['NO APPROVED CONS', '#A78BFA'], nofab: ['NO FABRIC RECEIPT', '#A78BFA'] };

  function render() {
    var r = R; if (!r) return;
    var cats = (r.cats || []).filter(function (c) { return c.toq || c.cut || c.nu || c.av || (r.cuts || []).some(function (x) { return x.cat === c.n; }); });
    var by = {}; (r.cats || []).forEach(function (c) { by[c.n] = c; });
    var isAW = function (c) { return /after\s*wash/i.test(String(c.cat || '') + ' ' + String(c.col || '')); }, isDC = function (c) { return /direct\s*cut/i.test(String(c.cat || '') + ' ' + String(c.col || '')); };
    var wash = (r.cats || []).some(isAW);
    // approved cons for after-wash fabric = same colour's bitting fabric
    var appr = function (c) { if (c.an || c.ag || !isAW(c)) return { an: c.an || 0, ag: c.ag || 0 };
      var b = (r.cats || []).filter(function (x) { return x.n !== c.n && /bitting/i.test(String(x.cat || '')) && String(x.col || '').trim().toUpperCase() === String(c.col || '').trim().toUpperCase() && (x.an || x.ag); })[0];
      return b ? { an: b.an, ag: b.ag, from: 1 } : { an: 0, ag: 0 }; };
    var name = function (c) { return (c.cat || ('Fabric ' + c.n)) + (c.col ? ' · ' + c.col : ''); };
    var h = '';
    if ((r.flags || []).length) h += '<div class="gl"><h3>Findings</h3>' + r.flags.map(function (f) { var t = FL[f.k] || [String(f.k).toUpperCase(), '#FBBF24']; return '<div style="margin-bottom:6px"><span class="tg" style="color:' + t[1] + ';background:' + t[1] + '1f;box-shadow:inset 0 0 0 1px ' + t[1] + '66">' + t[0] + '</span>' + esc(f.t || '') + (f.c ? ' <span class="m">· ' + esc(f.c) + '</span>' : '') + '</div>'; }).join('') + '</div>';
    // headline tiles: garment fabric (after wash / main)
    var main = cats.filter(function (c) { return wash ? isAW(c) : true; }).sort(function (a, b) { return (b.toq || 0) - (a.toq || 0); })[0] || cats[0] || {};
    var ma = appr(main), toq = main.toq || 0, cut = main.cut || 0, ax = { xn: main.xn, xg: main.xg, from: '' };
    if (!cut) cut = (r.cuts || []).filter(function (c) { return c.cat === main.n; }).reduce(function (a, c) { return a + (c.qty || 0); }, 0);
    if (!ax.xn && isAW(main)) { var bt = (r.cats || []).filter(function (x) { return /bitting/i.test(String(x.cat || '')) && String(x.col || '').trim().toUpperCase() === String(main.col || '').trim().toUpperCase() && x.xn; })[0]; if (bt) ax = { xn: bt.xn, xg: bt.xg, from: ' · bitting fabric (FCR)' }; }
    var ut = {}; (r.util || []).forEach(function (u) { ut[u.cat] = u; });
    var eb = 0, iss = 0; (r.util || []).forEach(function (u) { eb += u.endBits || 0; iss += u.issued || 0; });
    h += '<div class="tl">' +
      tile('Order qty', n0(toq), esc(main.cat || ''), '#E2E8F0') + tile(wash ? 'Cut qty (after wash)' : 'Cut qty', n0(cut), toq ? Math.round(cut / toq * 100) + '% of order' : '', '#22D3EE') +
      tile('Approved net cons', n3(ma.an), 'FCR (F2)' + (ma.from ? ' · from bitting' : ''), '#FBBF24') + tile('Approved gross cons', n3(ma.ag), 'FCR (F2)', '#FBBF24') +
      tile('Actual net cons', n3(ax.xn), vsTxt(vp(ax.xn, ma.an)) + ax.from, '#A78BFA') + tile('Actual gross cons', n3(ax.xg), vsTxt(vp(ax.xg, ma.ag)) + ax.from, '#A78BFA') +
      tile('Fabric issued', n1(iss), 'all fabrics', '#34D399') + tile('End bits', n1(eb), iss ? (Math.round(eb / iss * 1000) / 10) + '% of issued' : '', '#F472B6') + '</div>';
    // consumption by fabric (FCR)
    var T = { toq: 0, cut: 0, nu: 0, gt: 0 };
    h += '<div class="gl"><h3>Consumption by fabric <small>approved vs actual · FCR (F2) and the cut records</small></h3><div class="tw"><table><thead><tr><th class="l">Fabric · colour</th><th>Order</th><th>Cut</th><th class="ap">Approved net</th><th class="ap">Approved gross</th><th>Actual net</th><th>Actual gross</th><th>Net var</th><th>Gross var</th><th>Net fabric</th><th>Gross fabric</th><th>End bits</th></tr></thead><tbody>' +
      cats.map(function (c) { var a = appr(c), u = ut[c.n] || {}; T.toq += c.toq || 0; T.cut += c.cut || 0; T.nu += c.nu || 0; T.gt += c.gt || 0;
        return '<tr><td class="l"><b>' + esc(name(c)) + '</b>' + (isAW(c) ? ' <span class="tg" style="color:#34D399;background:#34D3991f;margin:0">AFTER WASH</span>' : /bitting/i.test(c.cat) ? ' <span class="tg" style="color:#FBBF24;background:#FBBF241f;margin:0">BEFORE WASH</span>' : isDC(c) ? ' <span class="tg" style="color:#A78BFA;background:#A78BFA1f;margin:0">DIRECT CUT</span>' : '') + '</td><td>' + n0(c.toq) + '</td><td>' + n0(c.cut) + '</td><td class="ap">' + n3(a.an) + '</td><td class="ap">' + n3(a.ag) + '</td><td>' + n3(c.xn) + '</td><td>' + n3(c.xg) + '</td><td>' + vs(vp(c.xn, a.an)) + '</td><td>' + vs(vp(c.xg, a.ag)) + '</td><td>' + n1(c.nu) + '</td><td>' + n1(c.gt) + '</td><td>' + n1(u.endBits || (c.eb && c.eb.gen)) + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="note">Approved = approved consumption in the FCR. Actual net = net fabric ÷ cut qty; actual gross = fabric used incl. end bits ÷ cut qty. Var in red = more than 2% above approved.' + (wash ? ' After-wash fabric takes the approved cons of the same colour\'s bitting fabric.' : '') + '</div></div>';
    // cut log
    var cuts = (r.cuts || []).filter(function (c) { return !wash || S.all || isAW(by[c.cat] || {}) || isDC(by[c.cat] || {}); });
    var dates = {}; cuts.forEach(function (c) { if (c.date) dates[c.date] = (dates[c.date] || 0) + 1; });
    var dl = Object.keys(dates).sort(function (a, b) { return dk(b) < dk(a) ? -1 : 1; }), td = today();
    var rows = cuts.filter(function (c) { return !S.d || (S.d === 'nodate' ? !c.date : c.date === S.d); });
    var C = { l: 0, q: 0, kg: 0, m: 0, aq: 0, aw: 0, gw: 0 };
    var cards = '';
    var body = rows.map(function (c) { var f = by[c.cat] || {}, a = appr(f), mt = /mtr|meter|metre/i.test(f.uom || ''), ac = mt ? c.consM : c.consKg, ok = c.lay > 1;
      C.l += c.lay || 0; C.q += c.qty || 0; C.kg += c.reqKg || 0; C.m += c.reqM || 0; if (ok && c.qty) { C.aq += c.qty; C.aw += (a.an || 0) * c.qty; C.gw += (a.ag || 0) * c.qty; }
      /* 02-Jan-2027 (Mr. Basan, iPhone): lay details as cards on a phone - no wide table to scroll */
      cards += '<div class="lc"><div class="lh"><b>Cut ' + esc(c.no) + '</b><span>' + (c.date ? esc(c.date) : '<span class="r">no date</span>') + '</span><small>' + esc(name(f)) + (c.lot ? ' · ' + esc(c.lot) : '') + '</small></div>' +
        '<div class="lb"><div><i>Lays</i><b>' + n0(c.lay) + (c.fixLay != null ? '*' : '') + '</b></div><div><i>Ways</i><b>' + (c.ways ? (Math.round(c.ways * 100) / 100) : '–') + '</b></div><div><i>Cut qty</i><b class="q">' + n0(c.qty) + '</b></div></div>' +
        '<div class="lg2"><span>Cons kg <b>' + n3(c.consKg) + '</b></span><span>Cons mtr <b>' + n3(c.consM) + '</b></span><span class="ap">Appr net <b>' + n3(a.an) + '</b></span><span>vs appr <b>' + (ok ? vs(vp(ac, a.an)) : '–') + '</b></span>' +
        '<span>Req kg <b>' + n1(c.reqKg) + '</b></span><span>Req mtr <b>' + n1(c.reqM) + '</b></span><span>Marker L <b>' + (c.mlen ? c.mlen.toFixed(3) : '–') + '</b></span><span>Marker W <b>' + (c.mw || '–') + '</b></span><span>Fabric W <b>' + (c.fw || '–') + '</b></span><span>No. <b>' + esc(c.start || '') + '–' + esc(c.end || '') + '</b></span></div></div>';
      return '<tr><td class="l">' + esc(name(f)) + '</td><td>' + esc(c.no) + '</td><td class="l">' + (c.date ? esc(c.date) : '<span class="r">no date</span>') + '</td><td class="l">' + esc(c.lot || '') + '</td><td>' + n0(c.lay) + (c.fixLay != null ? ' <span class="a" title="entered as ' + c.fixLay + ' lay in the M sheet">*</span>' : '') + '</td><td>' + (c.ways ? (Math.round(c.ways * 100) / 100) : '–') + '</td><td><b>' + n0(c.qty) + '</b></td>' +
        '<td><b>' + n3(c.consKg) + '</b></td><td>' + n3(c.consM) + '</td><td class="ap">' + n3(a.an) + '</td><td class="ap">' + n3(a.ag) + '</td><td>' + (ok ? vs(vp(ac, a.an)) : '<span class="m">–</span>') + '</td>' +
        '<td>' + n1(c.reqKg) + '</td><td>' + n1(c.reqM) + '</td><td>' + (c.mlen ? c.mlen.toFixed(3) : '–') + '</td><td>' + (c.mw || '–') + '</td><td>' + (c.fw || '–') + '</td><td>' + esc(c.start || '') + '–' + esc(c.end || '') + '</td></tr>'; }).join('');
    h += '<div class="gl"><h3>Cut log' + (wash ? (S.all ? ' · all fabrics' : ' · after wash') : '') + ' <small>' + rows.length + ' cuts · ' + n0(C.q) + ' pcs' + (S.d ? ' · ' + (S.d === 'nodate' ? 'no cut date' : esc(S.d)) : '') + ' · M sheets</small></h3>' +
      '<div class="ctl"><select id="fzD"><option value="">All dates (' + cuts.length + ' cuts)</option>' + (dates[td] ? '' : '<option value="' + td + '"' + (S.d === td ? ' selected' : '') + '>Today ' + td + ' (no cutting yet)</option>') +
      dl.map(function (x) { return '<option value="' + esc(x) + '"' + (x === S.d ? ' selected' : '') + '>' + esc(x) + (x === td ? ' (today)' : '') + ' · ' + dates[x] + ' cuts</option>'; }).join('') + (cuts.some(function (c) { return !c.date; }) ? '<option value="nodate"' + (S.d === 'nodate' ? ' selected' : '') + '>No cut date</option>' : '') + '</select>' +
      '<button type="button" class="b' + (S.d === td ? ' on' : '') + '" data-fzd="' + td + '">Today</button><button type="button" class="b' + (!S.d ? ' on' : '') + '" data-fzd="">All dates</button>' +
      (wash ? '<label><input type="checkbox" id="fzAll"' + (S.all ? ' checked' : '') + '> show before wash (bitting) cuts too</label>' : '') + '</div>' +
      '<div class="lcs">' + (cards || '<div class="m">No cuts on this date.</div>') + (rows.length ? '<div class="lc lt"><div class="lb"><div><i>Total lays</i><b>' + n0(C.l) + '</b></div><div><i>Cut qty</i><b class="q">' + n0(C.q) + '</b></div><div><i>Req kg</i><b>' + n1(C.kg) + '</b></div></div></div>' : '') + '</div>' +
      '<div class="tw ctw"><table><thead><tr><th class="l">Fabric · colour</th><th>Cut №</th><th class="l">Date</th><th class="l">Lot</th><th>Lays</th><th>Ways</th><th>Cut qty</th><th>Avg cons kg</th><th>Avg cons mtr</th><th class="ap">Approved net</th><th class="ap">Approved gross</th><th>Avg vs approved</th><th>Req kg</th><th>Req mtr</th><th>Marker length</th><th>Marker width</th><th>Fabric width</th><th>Numbering</th></tr></thead><tbody>' +
      (body || '<tr><td class="l m" colspan="18">No cuts on this date.</td></tr>') +
      (rows.length ? '<tr class="tot"><td class="l" colspan="4">TOTAL' + (S.d ? ' · ' + (S.d === 'nodate' ? 'no cut date' : esc(S.d)) : '') + '</td><td>' + n0(C.l) + '</td><td></td><td>' + n0(C.q) + '</td><td>' + (C.q && C.kg ? n3(C.kg / C.q) : '–') + '</td><td>' + (C.q && C.m ? n3(C.m / C.q) : '–') + '</td><td class="ap">' + (C.aq ? n3(C.aw / C.aq) : '–') + '</td><td class="ap">' + (C.aq ? n3(C.gw / C.aq) : '–') + '</td><td></td><td>' + n1(C.kg) + '</td><td>' + n1(C.m) + '</td><td colspan="4"></td></tr>' : '') +
      '</tbody></table></div><div class="note">Avg cons = required fabric ÷ cut qty per cut. Avg vs approved compares it with the approved net cons (kg, or mtr when the fabric is in metres). Cuts typed as 1 lay (pieces in Ways) are not compared; * = lays taken from the lay slip.</div></div>';
    // fabric utilisation (C sheets)
    if ((r.util || []).length) {
      var U = { rolls: 0, issued: 0, net: 0, eb: 0, used: 0, rc: 0, leb: 0 };
      h += '<div class="gl"><h3>Fabric utilisation <small>lay slips (C sheets)</small></h3><div class="tw"><table><thead><tr><th class="l">Fabric · colour</th><th>Rolls</th><th>Issued</th><th>Cut qty</th><th>Net fabric</th><th>Net cons</th><th>End bits</th><th>Re-used</th><th>Re-cut</th><th>Left over</th><th>Used</th><th>Gross cons</th></tr></thead><tbody>' +
        r.util.map(function (u) { var f = by[u.cat] || {}; U.rolls += u.rolls || 0; U.issued += u.issued || 0; U.net += u.net || 0; U.eb += u.endBits || 0; U.used += u.used || 0; U.rc += u.rc || 0; U.leb += u.leb || 0;
          return '<tr><td class="l">' + esc(name(f)) + '</td><td>' + n0(u.rolls) + '</td><td>' + n1(u.issued) + '</td><td>' + n0(u.cut) + '</td><td>' + n1(u.net) + '</td><td>' + n3(u.netCons) + '</td><td>' + n1(u.endBits) + '</td><td>' + n1(u.reb) + '</td><td>' + n1(u.rc) + '</td><td>' + n1(u.leb) + '</td><td>' + n1(u.used) + '</td><td>' + n3(u.grossCons) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td class="l">TOTAL</td><td>' + n0(U.rolls) + '</td><td>' + n1(U.issued) + '</td><td></td><td>' + n1(U.net) + '</td><td></td><td>' + n1(U.eb) + '</td><td></td><td>' + n1(U.rc) + '</td><td>' + n1(U.leb) + '</td><td>' + n1(U.used) + '</td><td></td></tr></tbody></table></div></div>';
    }
    // POs
    if ((r.pos || []).length) {
      h += '<div class="gl"><h3>Order break-up <small>OS sheet</small></h3><div class="tw"><table><thead><tr><th class="l">PO</th><th class="l">Colour</th><th class="l">Delivery</th>' + (r.sizes || []).map(function (z) { return '<th>' + esc(z) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' +
        r.pos.map(function (p) { return '<tr><td class="l">' + esc(p.po) + '</td><td class="l">' + esc(p.color) + '</td><td class="l">' + esc(p.del || '') + '</td>' + (p.q || []).map(function (q) { return '<td>' + n0(q) + '</td>'; }).join('') + '<td><b>' + n0(p.tot) + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>';
    }
    $('fzB').innerHTML = h;
  }
  function tile(l, v, n, c) { return '<div class="t" style="--c:' + c + '"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="n">' + n + '</div></div>'; }
  function vsTxt(v) { return v == null ? 'vs approved: –' : 'vs approved ' + (v > 0 ? '+' : '') + v.toFixed(1) + '%'; }
  box.addEventListener('change', function (e) { if (e.target.id === 'fzD') { S.d = e.target.value; render(); } if (e.target.id === 'fzAll') { S.all = e.target.checked; render(); } });
  box.addEventListener('click', function (e) { var b = e.target.closest('[data-fzd]'); if (b) { S.d = b.getAttribute('data-fzd'); render(); } if (e.target.id === 'fzX') close(); });
  function close() { box.classList.remove('on'); document.documentElement.style.overflow = ''; document.documentElement.classList.remove('fzon'); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close(); });
  window.TSPLFcr = {
    open: function (id, hint) {
      mount(); R = null; S = { d: '', all: false };
      $('fzT').textContent = hint && hint.title || 'Loading style…'; $('fzS').textContent = 'e-Cutmax & FCR';
      $('fzB').innerHTML = '<div class="sk"></div><div class="sk" style="margin-top:12px;height:220px"></div>';
      box.classList.add('on'); box.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; document.documentElement.classList.add('fzon');
      jsonp({ action: 'ecm_style', id: id }, function (r) {
        if (!r || !r.ok) { $('fzB').innerHTML = '<div class="gl">Could not open this style' + (r && r.error ? ': ' + esc(r.error) : '') + '. Please try again.</div>'; return; }
        R = r; $('fzT').textContent = r.u + ' · ' + (r.buyer || '') + ' ' + (r.style || ''); $('fzS').textContent = (r.desc || '') + (r.modS ? ' · file updated ' + r.modS : ''); render();
      });
    },
    close: close
  };
})();
