/* TSPL cutting drill-down for phones (24-Dec-2026): Buyer > Style > Colour, like the portal's e-Cutmax window.
   Used by the TSPL App (m.html) and TSPL Cutting (cutting.html). Tap a buyer to open its styles, a style to open its
   colours; "Cut log" (style) or a colour opens that style's full FCR + cut log in the same screen (js/fcr-style.js), no login.
   TSPLCutTree.html(rows, o) -> HTML   rows = ecm_day rows; o = { mode: 'awdc'|'aw'|'dc'|'bt', ty: fn(row)->'bt'|'aw'|'dc',
     cum: feed.cum, plan: window.TSPL_CUT_PLAN, d1, d2, fac, styles: ecm_list styles (for buyer of plan rows) }
   TSPLCutTree.bind(element)  (once) */
(function () {
  'use strict';
  if (window.TSPLCutTree) return;
  var css = '.ctT{border-radius:18px;overflow:hidden;background:linear-gradient(160deg,#060B18,#0B1328 60%,#0A0F1F);border:1px solid rgba(148,163,184,.18);color:#E2E8F0;margin:10px 0}' +
    '.ctT .hd{display:flex;align-items:center;gap:8px;padding:12px 12px 10px;border-bottom:1px solid rgba(148,163,184,.14)}.ctT .hd b{font-size:13px;letter-spacing:.14em;text-transform:uppercase}.ctT .hd small{display:block;font-size:11px;color:#8291AD;letter-spacing:0;font-weight:500}' +
    '.ctT .hd button{margin-left:auto;background:rgba(255,255,255,.06);border:1px solid rgba(148,163,184,.3);color:#E2E8F0;font-weight:700;font-size:11px;border-radius:999px;padding:6px 10px;cursor:pointer}' +
    '.ctT .ch{display:grid;grid-template-columns:minmax(0,1fr) 62px 66px 60px;gap:6px;padding:8px 12px;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:#8291AD;font-weight:800;background:#0A1124;position:-webkit-sticky;position:sticky;top:0;z-index:1}.ctT .ch span{text-align:right}.ctT .ch .tg{color:#FBBF24}.ctT .ch .wp{color:#FB7185}' +
    '.ctT .r{display:grid;grid-template-columns:minmax(0,1fr) 62px 66px 60px;gap:6px;align-items:center;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,.08);cursor:pointer}' +
    '.ctT .r .n b{color:#F1F5F9}.ctT .rc .n b{color:#E2E8F0}.ctT .r .v{color:#CBD5E1}.ctT .r .v span{color:inherit}.ctT .r .n{min-width:0}.ctT .r .n b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ctT .r .n small{display:block;font-size:10.5px;color:#8291AD;margin-top:2px;white-space:normal}' +
    '.ctT .r .v{text-align:right;font-variant-numeric:tabular-nums;font-size:13px}.ctT .r .v.tg{color:#FCD34D;font-weight:700}.ctT .r .v.wp{color:#FDA4AF;font-weight:800}.ctT .r .v.qq{color:#fff;font-weight:800}' +
    '.ctT .pc{display:block;font-size:9.5px;font-weight:900;color:#0B1220;background:#67E8F9;border-radius:5px;padding:0 4px;margin-top:2px;text-align:center}' +
    '.ctT .rb{background:rgba(148,163,184,.07);box-shadow:inset 4px 0 0 var(--pc)}@supports (color:color-mix(in srgb,red 50%,blue)){.ctT .rb{background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 18%,transparent),transparent 75%)}}.ctT .rb .n b{font-size:14.5px;color:#fff}' +
    '.ctT .rb .n b:before{content:"\\25B8";display:inline-block;width:14px;color:var(--pc);transition:transform .2s}.ctT .rb.op .n b:before{transform:rotate(90deg)}' +
    '.ctT .rs{background:rgba(255,255,255,.025);box-shadow:inset 4px 0 0 color-mix(in srgb,var(--pc) 45%,transparent)}.ctT .rs .n{padding-left:14px}.ctT .rs .n b{font-size:13px}' +
    '.ctT .rs .n b:before{content:"\\25B8";display:inline-block;width:12px;color:var(--pc);transition:transform .2s}.ctT .rs.op .n b:before{transform:rotate(90deg)}' +
    '.ctT .rc{background:rgba(2,6,23,.4);box-shadow:inset 4px 0 0 color-mix(in srgb,var(--pc) 22%,transparent)}.ctT .rc .n{padding-left:28px}.ctT .rc .n b{font-size:12.5px;font-weight:700;white-space:normal}' +
    '.ctT .u{font-size:9.5px;font-weight:800;color:var(--pc);border:1px solid color-mix(in srgb,var(--pc) 55%,transparent);border-radius:5px;padding:0 5px;margin-left:6px}' +
    '.ctT .lg{display:inline-block;margin-top:5px;font-size:10.5px;font-weight:800;color:#67E8F9;border:1px solid rgba(103,232,249,.4);border-radius:999px;padding:2px 9px}' +
    '.ctT .ty{font-size:9.5px;font-weight:800;border-radius:5px;padding:1px 6px;margin-right:6px}' +
    '.ctT .rg{background:#0F2A4D;cursor:default}.ctT .rg .n b{color:#fff;font-size:13.5px}.ctT .ft{padding:9px 12px 12px;font-size:10.5px;color:#8291AD;line-height:1.5}' +
    '.ctT .em{padding:22px 12px;text-align:center;color:#8291AD;font-size:13px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var OPEN = { b: {}, s: {} }, PAL = ['#22D3EE', '#A78BFA', '#F472B6', '#34D399', '#FBBF24', '#60A5FA', '#FB923C', '#F87171'];
  var TYN = { bt: ['Bitting', '#FBBF24', 'rgba(251,191,36,.16)'], aw: ['After wash', '#34D399', 'rgba(52,211,153,.16)'], dc: ['Direct cut', '#C4B5FD', 'rgba(167,139,250,.18)'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n0(v) { return Math.round(v || 0).toLocaleString('en-IN'); }
  function ck(c) { return String(c || '').toUpperCase().replace(/\(\s*DIRECT\s*CUT\s*\)/, '').replace(/\s+/g, ' ').trim(); }
  function num1(v) { var m = String(v || '').match(/\d{4,}/); return m ? m[0] : ''; }
  function dd(o) { var M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return Object.keys(o).sort().map(function (d) { return d.slice(8) + '-' + M[+d.slice(5, 7) - 1]; }).join(', '); }

  function html(rows, o) {
    o = o || {}; var mode = o.mode || 'awdc', isB = mode === 'bt', ok = function (t) { return mode === 'awdc' ? (t === 'aw' || t === 'dc') : t === mode; };
    var B = {}, bo = [];
    rows.forEach(function (x) { var t = o.ty(x); if (!ok(t)) return;
      var bk = String(x.buyer || '-').trim() || '-', b = B[bk] || (B[bk] = (bo.push(bk), { n: bk, S: {}, so: [] }));
      var s = b.S[x.id] || (b.S[x.id] = (b.so.push(x.id), { id: x.id, u: x.u, style: x.style, C: {}, co: [] }));
      var k = ck(x.col) + '|' + t, c = s.C[k] || (s.C[k] = (s.co.push(k), { col: ck(x.col), t: t, cn: [], ds: {}, q: 0, l: 0, f: 0 }));
      c.q += x.q || 0; c.l += x.l || 0; c.f += x.tot || x.f || 0; if (x.cuts) c.cn.push(x.cuts); c.ds[x.d] = 1; });
    /* target: TS9 day-wise plan, by style no. (once, to the file with most pcs) */
    var PL = o.plan, pk = isB ? 'bit' : 'cut', planOn = !!(PL && PL.rows && o.d1 && (o.fac === 'ALL' || o.fac === 'TS9' || !o.fac)), PT = {}, plOnly = [];
    if (planOn) PL.rows.forEach(function (p) { var t = 0; Object.keys(p[pk] || {}).forEach(function (d) { if (d >= o.d1 && d <= (o.d2 || o.d1)) t += p[pk][d] || 0; }); if (!t) return;
      if (/^\d{4,5}$/.test(p.n)) { var q = PT[p.n] || (PT[p.n] = { t: 0, nm: [] }); q.t += t; q.nm.push(p.st); } else plOnly.push({ n: '', st: p.st, t: t }); });
    var best = {};
    bo.forEach(function (bk) { B[bk].so.forEach(function (sid) { var s = B[bk].S[sid], q = 0; s.co.forEach(function (k) { q += s.C[k].q; }); s.q = q; if (s.u !== 'TS9') return; var n = num1(s.style); if (n && PT[n] && (!best[n] || q > best[n].q)) best[n] = s; }); });
    Object.keys(PT).forEach(function (n) { if (best[n]) best[n].tg = PT[n].t; else plOnly.push({ n: n, st: PT[n].nm.join(' / '), t: PT[n].t }); });
    plOnly.forEach(function (p, i) { var by = /primark/i.test(p.st) ? 'Primark' : ''; if (!by && p.n) (o.styles || []).some(function (s2) { if (s2.u === 'TS9' && num1(s2.style) === p.n && s2.buyer) { by = s2.buyer; return true; } return false; });
      by = by || 'TS9 plan'; var b = B[by] || (B[by] = (bo.push(by), { n: by, S: {}, so: [] })), id = 'plan_' + i; b.S[id] = { id: id, u: 'TS9', style: p.st + ' (plan)', C: {}, co: [], q: 0, tg: p.t, plan: 1 }; b.so.push(id); });
    /* WIP = bitted so far - cut after wash so far (style file, last 120 days, from feed.cum) */
    var CUM = o.cum || {};
    var tot = function (s) { var T = { q: 0, aw: 0, dc: 0, bt: 0, l: 0, f: 0 }; s.co.forEach(function (k) { var c = s.C[k]; T.q += c.q; T[c.t] += c.q; T.l += c.l; T.f += c.f; }); T.tg = s.tg || 0; T.wip = null;
      var c2 = !s.plan && CUM[s.id]; if (c2) { var bt = 0, aw = 0; Object.keys(c2).forEach(function (cc) { bt += c2[cc][0] || 0; aw += c2[cc][1] || 0; }); if (bt) T.wip = Math.max(0, bt - aw); } return T; };
    var bl = bo.map(function (bk) { var b = B[bk], T = { q: 0, aw: 0, dc: 0, bt: 0, l: 0, f: 0, tg: 0, wip: null };
      b.so.forEach(function (sid) { var s = b.S[sid]; s.T = tot(s); ['q', 'aw', 'dc', 'bt', 'l', 'f', 'tg'].forEach(function (k) { T[k] += s.T[k] || 0; }); if (s.T.wip != null) T.wip = (T.wip || 0) + s.T.wip; });
      b.so.sort(function (x, y) { return b.S[y].T.q - b.S[x].T.q || b.S[y].T.tg - b.S[x].T.tg; }); b.T = T; return b; }).sort(function (x, y) { return y.T.q - x.T.q || y.T.tg - x.T.tg; });
    var G = { q: 0, aw: 0, dc: 0, bt: 0, l: 0, f: 0, tg: 0, wip: null }; bl.forEach(function (b) { ['q', 'aw', 'dc', 'bt', 'l', 'f', 'tg'].forEach(function (k) { G[k] += b.T[k] || 0; }); if (b.T.wip != null) G.wip = (G.wip || 0) + b.T.wip; });
    var mx = bl.reduce(function (m, b) { return Math.max(m, b.T.q); }, 1), ts9 = o.fac === 'TS9';
    var nums = function (T, pct) { return '<div class="v tg">' + (T.tg == null ? '–' : n0(T.tg)) + '</div><div class="v qq">' + n0(T.q) + (T.tg && pct ? '<span class="pc">' + Math.round(T.q / T.tg * 100) + '%</span>' : '') + '</div><div class="v wp">' + (T.wip == null ? '<span style="color:#475569">–</span>' : n0(T.wip)) + '</div>'; };
    var split = function (T) { if (isB) return 'lays ' + n0(T.l) + (T.q && T.f ? ' · cons ' + (T.f / T.q).toFixed(3) : ''); return (mode === 'awdc' ? 'AW ' + n0(T.aw) + ' · DC ' + n0(T.dc) + ' · ' : '') + 'lays ' + n0(T.l) + (T.q && T.f ? ' · cons ' + (T.f / T.q).toFixed(3) : ''); };
    var title = { awdc: 'After wash + Direct cut', aw: 'After wash', dc: 'Direct cut', bt: 'Bitting' }[mode];
    var h = '<div class="ctT"><div class="hd"><div><b>' + title + '</b><small>buyer › style › colour · tap to open · ' + bl.length + ' buyers</small></div><button type="button" data-ctx="1">Expand all</button></div>' +
      '<div class="ch"><div>Buyer › Style</div><span class="tg">Target</span><span>Pcs</span><span class="wp">' + (isB ? 'Bitting WIP' : 'Cutting WIP') + '</span></div>';
    if (!bl.length) return h + '<div class="em">No ' + title.toLowerCase() + ' cutting entered for this period.</div></div>';
    bl.forEach(function (b, bi) {
      var pc = PAL[bi % PAL.length], bOp = !!OPEN.b[b.n];
      h += '<div class="r rb' + (bOp ? ' op' : '') + '" data-ctb="' + esc(b.n) + '" style="--pc:' + pc + '"><div class="n"><b>' + esc(b.n) + '</b><small>' + b.so.length + ' style' + (b.so.length > 1 ? 's' : '') + ' · ' + split(b.T) + '</small><div style="height:4px;border-radius:4px;background:rgba(148,163,184,.15);margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.max(3, Math.round(b.T.q / mx * 100)) + '%;background:' + pc + '"></i></div></div>' + nums(b.T, ts9) + '</div>';
      b.so.forEach(function (sid) {
        var s = b.S[sid], sk = b.n + '|' + sid, sOp = bOp && !!OPEN.s[sk], cl = s.co.map(function (k) { return s.C[k]; }).sort(function (x, y) { return y.q - x.q; });
        h += '<div class="r rs' + (sOp ? ' op' : '') + '" data-cts="' + esc(sk) + '" data-ctp="' + esc(b.n) + '" style="--pc:' + pc + (bOp ? '' : ';display:none') + '"><div class="n"><b>' + esc(s.style) + '<span class="u">' + esc(s.u) + '</span></b><small>' + (s.plan ? 'planned · no cutting yet' : cl.length + ' colour' + (cl.length > 1 ? 's' : '') + ' · ' + split(s.T)) + '</small>' + (s.plan ? '' : '<span class="lg" data-ctlog="' + esc(s.id) + '">&#128203; Cut log &amp; FCR</span>') + '</div>' + nums(s.T, true) + '</div>';
        cl.forEach(function (c) { var tn = TYN[c.t] || TYN.dc;
          h += '<div class="r rc" data-ctlog="' + esc(s.id) + '" data-ctq="' + esc(sk) + '" style="--pc:' + pc + (sOp ? '' : ';display:none') + '"><div class="n"><b><span class="ty" style="color:' + tn[1] + ';background:' + tn[2] + '">' + tn[0] + '</span>' + esc(c.col) + '</b><small>cut ' + esc(c.cn.join(', ')) + ' · ' + dd(c.ds) + ' · lays ' + n0(c.l) + (c.q && c.f ? ' · cons ' + (c.f / c.q).toFixed(3) : '') + '</small></div><div class="v tg">–</div><div class="v qq">' + n0(c.q) + '</div><div class="v wp">–</div></div>';
        });
      });
    });
    h += '<div class="r rg"><div class="n"><b>GRAND TOTAL</b><small>' + split(G) + '</small></div>' + nums(G, ts9) + '</div>';
    return h + '<div class="ft">Target = TS9 day-wise plan (' + (isB ? 'bitting' : 'cutting') + ') for these dates, by style. ' + (isB ? 'Bitting' : 'Cutting') + ' WIP = bitted so far − cut after wash so far (last 120 days). Tap a colour or "Cut log &amp; FCR" to see the cut log here.</div></div>';
  }
  function show(root) {
    root.querySelectorAll('.ctT .rb').forEach(function (b) { var bo = b.classList.contains('op'), bn = b.getAttribute('data-ctb');
      root.querySelectorAll('.ctT .rs').forEach(function (s) { if (s.getAttribute('data-ctp') !== bn) return; s.style.display = bo ? '' : 'none'; var so = bo && s.classList.contains('op'), sk = s.getAttribute('data-cts');
        root.querySelectorAll('.ctT .rc').forEach(function (c) { if (c.getAttribute('data-ctq') === sk) c.style.display = so ? '' : 'none'; }); }); });
  }
  function bind(root) {
    if (!root || root.__ctBound) return; root.__ctBound = 1;
    root.addEventListener('click', function (e) {
      var lg = e.target.closest('[data-ctlog]'); if (lg && root.contains(lg)) { e.stopPropagation(); if (window.TSPLFcr) window.TSPLFcr.open(lg.getAttribute('data-ctlog')); return; }
      var b = e.target.closest('.ctT .rb'); if (b) { b.classList.toggle('op'); OPEN.b[b.getAttribute('data-ctb')] = b.classList.contains('op'); show(root); return; }
      var s = e.target.closest('.ctT .rs'); if (s) { s.classList.toggle('op'); OPEN.s[s.getAttribute('data-cts')] = s.classList.contains('op'); show(root); return; }
      var x = e.target.closest('[data-ctx]'); if (x) { var on = x.textContent.indexOf('Expand') === 0; root.querySelectorAll('.ctT .rb,.ctT .rs').forEach(function (r) { r.classList.toggle('op', on); if (r.classList.contains('rb')) OPEN.b[r.getAttribute('data-ctb')] = on; else OPEN.s[r.getAttribute('data-cts')] = on; }); x.textContent = on ? 'Collapse all' : 'Expand all'; show(root); }
    });
  }
  window.TSPLCutTree = { html: html, bind: bind };
})();
