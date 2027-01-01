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

  var CSS3 = "#ecwSm{margin-bottom:12px}#ecwSmB{width:100%;display:flex;align-items:center;gap:14px;flex-wrap:wrap;border:1px solid rgba(34,211,238,.45);background:linear-gradient(90deg,rgba(34,211,238,.14),rgba(167,139,250,.10));color:var(--txt);border-radius:14px;padding:14px 18px;font:inherit;cursor:pointer;text-align:left}#ecwSmB b{font-size:14px;letter-spacing:.2em;text-transform:uppercase;color:#fff}#ecwSmB .ar{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:8px;background:var(--c1);color:#0B1120;font-size:14px;transform:rotate(90deg);transition:.2s}#ecwSm.cz #ecwSmB .ar{transform:none}#ecwSmB em{margin-left:auto;font-style:normal;font-weight:900;font-size:12px;padding:6px 14px;border-radius:999px;background:var(--c1);color:#0B1120}#ecwSmB em:before{content:'Hide'}#ecwSm.cz #ecwSmB em:before{content:'Show details'}#ecwSmB:hover{box-shadow:0 0 0 1px var(--c1),0 0 30px rgba(34,211,238,.25)}#ecwSmS{display:flex;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--mut)}#ecwSmS .p{border:1px solid var(--edge);border-radius:999px;padding:3px 10px}#ecwSmS .p b{font-size:13px;letter-spacing:0;text-transform:none;margin-left:3px}#ecwSmS .bt b{color:#FBBF24}#ecwSmS .aw b{color:#34D399}#ecwSmS .dc b{color:#A78BFA}#ecwSmT{margin-top:10px;max-height:560px;overflow:auto;border:1px solid var(--edge);border-radius:14px;background:rgba(2,6,23,.45)}#ecwSm.cz #ecwSmT{display:none}#ecw .smT{width:100%;border-collapse:collapse;font-size:13px}#ecw .smT th{position:sticky;top:0;z-index:1;background:#0b1430;color:var(--gold);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;padding:9px 10px;text-align:right;white-space:nowrap}#ecw .smT th.l,#ecw .smT td.l{text-align:left}#ecw .smT th.bt{color:#FBBF24}#ecw .smT th.aw{color:#34D399}#ecw .smT th.dc{color:#A78BFA}#ecw .smT td{padding:9px 10px;text-align:right;font-variant-numeric:tabular-nums;border-bottom:1px solid rgba(148,163,184,.1)}#ecw .smT td.bt{background:rgba(251,191,36,.05)}#ecw .smT td.aw{background:rgba(52,211,153,.05)}#ecw .smT td.dc{background:rgba(167,139,250,.06)}#ecw .smT td.bd{color:var(--bad);font-weight:900}#ecw .smT .z{color:#475569}#ecw .gB{cursor:pointer;background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 16%,transparent),transparent 70%)}#ecw .gB td{padding:12px 10px;font-size:14px}#ecw .gB td:first-child{box-shadow:inset 4px 0 0 var(--pc)}#ecw .gB:hover{background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 28%,transparent),transparent 80%)}#ecw .gBn{color:#fff;font-size:15px;text-shadow:0 0 14px color-mix(in srgb,var(--pc) 55%,transparent)}#ecw .gMeta{color:var(--mut);font-size:11.5px;margin-left:10px;font-weight:600}#ecw .gBar{display:inline-block;vertical-align:middle;width:110px;height:6px;border-radius:9px;background:rgba(148,163,184,.15);margin-left:12px;overflow:hidden}#ecw .gBar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--pc),#fff8)}#ecw .gDot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--pc);box-shadow:0 0 10px var(--pc);margin:0 9px 0 4px;vertical-align:1px}#ecw .gCar{display:inline-block;width:14px;color:var(--pc);transition:transform .2s;font-size:12px}#ecw .open>td>.gCar{transform:rotate(90deg)}#ecw .gS{cursor:pointer;background:rgba(255,255,255,.025)}#ecw .gS td:first-child{padding-left:34px;box-shadow:inset 4px 0 0 color-mix(in srgb,var(--pc) 45%,transparent)}#ecw .gS:hover{background:rgba(255,255,255,.06)}#ecw .gS b{color:#F1F5F9}#ecw .gC{cursor:pointer;background:rgba(2,6,23,.35)}#ecw .gC td{font-size:12.5px}#ecw .gC td:first-child{padding-left:62px;box-shadow:inset 4px 0 0 color-mix(in srgb,var(--pc) 22%,transparent)}#ecw .gC:hover{background:color-mix(in srgb,var(--pc) 10%,rgba(2,6,23,.5))}#ecw .gG td{position:sticky;bottom:0;background:#0F2A4D;color:#fff;font-weight:800;padding:11px 10px;border-top:1px solid rgba(34,211,238,.4)}";
  var CSS2 = "#ecwBar{width:100%;display:flex;align-items:center;gap:14px;border:1px solid rgba(251,191,36,.45);background:linear-gradient(90deg,rgba(251,191,36,.12),rgba(34,211,238,.08));color:var(--txt);border-radius:14px;padding:14px 18px;font:inherit;cursor:pointer;text-align:left;margin-bottom:14px}#ecwBar b{font-size:14px;letter-spacing:.2em;text-transform:uppercase;color:#fff}#ecwBar .ar{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:8px;background:var(--gold);color:#0B1120;font-size:14px;transform:rotate(90deg);transition:.2s}#ecwBar span#ecwBarS{color:var(--mut);font-size:13px}#ecwBar i.bd{font-style:normal;color:var(--bad);font-weight:900}#ecwBar em{margin-left:auto;font-style:normal;font-weight:900;font-size:12px;padding:6px 14px;border-radius:999px;background:var(--gold);color:#0B1120}#ecwBar em:before{content:'Hide'}#ecwBar em{font-size:0}#ecwBar em:before{font-size:12px}#ecw.ecwC #ecwBody{display:none}#ecw.ecwC #ecwBar{margin-bottom:0}#ecw.ecwC #ecwBar .ar{transform:none}#ecw.ecwC #ecwBar em:before{content:'Show details'}#ecwBar:hover{box-shadow:0 0 0 1px var(--gold),0 0 30px rgba(251,191,36,.25)}#ecw .ecTg{cursor:pointer;user-select:none;display:flex;align-items:center;gap:8px}#ecw .ecTg:before{content:'\\25BE';display:inline-flex;width:22px;height:22px;align-items:center;justify-content:center;border-radius:6px;background:rgba(251,191,36,.15);font-size:11px;transition:.2s}#ecw .ecTg:after{content:'Hide';margin-left:auto;font-size:10px;letter-spacing:.08em;padding:3px 9px;border-radius:999px;border:1px solid rgba(251,191,36,.4)}#ecw .ecZ .ecTg:before{transform:rotate(-90deg)}#ecw .ecZ .ecTg:after{content:'Show';background:var(--gold);color:#0B1120}#ecw .ecBox.ecZ>:not(h3):not(.ecRgH){display:none}#ecw .ecBox.ecZ .ecRgH>:not(h3){display:none}#ecw .ecBox.ecZ .ecRgH{margin-bottom:0}#ecw .ecBox.ecZ h3{margin:0}#ecw .ecRgH h3.ecTg{flex:1}#ecw .ecRgH h3.ecTg:after{margin-left:auto}";
  var HTML = "<div class=\"fcrH\"><h2>&#9670; TS9 Lay Slip Control &middot; live</h2><small id=\"ecwS\">loading\u2026</small>\n <div class=\"ecBtns\"><span id=\"ecwRange\"><button type=\"button\" data-d=\"1\" class=\"on\">Today</button><button type=\"button\" data-d=\"7\">7 days</button><button type=\"button\" data-d=\"31\">31 days</button></span>\n <button type=\"button\" id=\"ecwBell\">\ud83d\udd14 Desktop alerts</button><button type=\"button\" id=\"ecwXls\">\u2b07 Excel</button><button type=\"button\" id=\"ecwPdf\">\u2b07 PDF</button><button type=\"button\" class=\"btn\" id=\"ecwFull\">Open e-Cutmax Web &#8599;</button></div></div>\n <div class=\"ecKs\" id=\"ecwK\"></div>\n <div class=\"ecG\"><div class=\"glass ecBox\"><h3>Cutting tables \u00b7 live</h3><div id=\"ecwB\"></div></div>\n  <div class=\"glass ecBox\"><h3 class=\"bad\">Late lay slips</h3><div id=\"ecwL\" class=\"ecScroll\"></div></div>\n  <div class=\"glass ecBox\"><h3>Notifications</h3><div id=\"ecwN\" class=\"ecScroll\"></div></div></div>\n <div class=\"glass ecBox\" style=\"margin-top:12px\"><div class=\"ecRgH\"><h3>Lay slip register</h3><small id=\"ecwCnt\"></small><input id=\"ecwQ\" placeholder=\"Search slip, style, colour, table, user\"><select id=\"ecwSt\"><option value=\"\">All</option><option value=\"ISSUED\">On table</option><option value=\"CLOSED\">Returned</option><option value=\"LATE\">Late</option><option value=\"CANCELLED\">Cancelled</option></select></div><div class=\"ecScroll\" style=\"max-height:520px\" id=\"ecwR\"></div></div>\n <div id=\"ecwToasts\"></div>", CSS = "#ecw{--c1:#22D3EE;--c2:#A78BFA;--gold:#FBBF24;--ok:#34D399;--bad:#FB7185;--txt:#E2E8F0;--mut:#8291AD;--glass:rgba(15,23,42,.58);--edge:rgba(148,163,184,.16);color:var(--txt);font-family:Inter,'Segoe UI',Roboto,Arial,sans-serif}#ecw.ecwStand{max-width:1480px;margin:16px auto 0;padding:18px 20px;border-radius:20px;background:radial-gradient(1200px 400px at 10% -10%,rgba(34,211,238,.14),transparent),radial-gradient(900px 400px at 100% 0,rgba(167,139,250,.14),transparent),#070d1f;box-shadow:0 20px 60px rgba(2,6,23,.35);box-sizing:border-box}#ecw .glass{background:var(--glass);border:1px solid var(--edge);border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05);position:relative;overflow:hidden}#ecw .fcrH{display:flex;align-items:center;gap:12px;margin:0 0 12px;flex-wrap:wrap}#ecw .fcrH h2{margin:0;font-size:15px;letter-spacing:.22em;text-transform:uppercase;color:#fff}#ecw .fcrH small{color:var(--mut);font-size:12px}#ecw .btn{border:0;border-radius:12px;padding:10px 16px;font-weight:800;color:#0B1120;background:linear-gradient(90deg,var(--gold),#F472B6);cursor:pointer;font-family:inherit;box-shadow:0 0 24px rgba(251,191,36,.3)}#ecw .up{color:var(--ok)}#ecw .dn{color:var(--bad)}#ecw .wa{color:var(--gold)}#ecw [data-no]{cursor:pointer}#ecw .ecTb[data-no]:hover,#ecw .ecLt[data-no]:hover{transform:translateY(-2px);box-shadow:0 0 0 1px var(--gold),0 10px 30px rgba(251,191,36,.18)}#ecw .ecTb,#ecw .ecLt{transition:.15s}#ecw .ecRg tr[data-no]:hover td{background:rgba(251,191,36,.07)}#ecw .ecN[data-no]:hover b{color:var(--gold)}#ecwDv{position:fixed;inset:0;z-index:2147483002;background:rgba(2,6,23,.72);backdrop-filter:blur(6px);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:30px 14px;--c1:#22D3EE;--gold:#FBBF24;--ok:#34D399;--bad:#FB7185;--txt:#E2E8F0;--mut:#8291AD;--edge:rgba(148,163,184,.16);font-family:Inter,'Segoe UI',Roboto,Arial,sans-serif}#ecwDv.on{display:flex}#ecwDv .pn{width:min(1100px,100%);background:linear-gradient(160deg,#0b1a36,#0a1024 60%);border:1px solid rgba(251,191,36,.45);border-radius:20px;box-shadow:0 30px 90px rgba(0,0,0,.6);padding:20px 22px;color:var(--txt);animation:ecIn .3s ease;box-sizing:border-box}#ecwDv .hd{display:flex;gap:14px;align-items:flex-start;border-bottom:1px solid var(--edge);padding-bottom:12px;margin-bottom:14px}#ecwDv .hd h3{margin:0;font-size:22px;letter-spacing:.06em;color:#fff}#ecwDv .hd .sb{color:var(--mut);font-size:13px;margin-top:3px}#ecwDv .hd .x{margin-left:auto;display:flex;gap:8px}#ecwDv .hd button{border:1px solid rgba(251,191,36,.5);background:rgba(251,191,36,.08);color:var(--gold);border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer;font-family:inherit}#ecwDv .g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px}#ecwDv .c{background:rgba(15,23,42,.7);border:1px solid var(--edge);border-radius:14px;padding:10px 12px}#ecwDv .c .n{font-size:10.5px;color:var(--mut);letter-spacing:.08em;text-transform:uppercase}#ecwDv .c .v{font-size:18px;font-weight:900;margin-top:3px;font-variant-numeric:tabular-nums}#ecwDv h4{margin:16px 0 8px;font-size:11.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}#ecwDv table{width:100%;border-collapse:collapse;font-size:12.5px}#ecwDv th{background:#0b1430;color:var(--gold);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;padding:7px 8px;text-align:right}#ecwDv td{padding:7px 8px;border-bottom:1px solid var(--edge);text-align:right;font-variant-numeric:tabular-nums}#ecwDv th:first-child,#ecwDv td:first-child{text-align:left}#ecwDv .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 18px;font-size:12.5px}#ecwDv .kv div{display:flex;justify-content:space-between;border-bottom:1px dashed var(--edge);padding:5px 0}#ecwDv .kv span{color:var(--mut)}#ecwDv .kv b{text-align:right}#ecwDv .tl{display:flex;gap:0;margin:6px 0 14px}#ecwDv .tl div{flex:1;position:relative;padding:22px 6px 0;font-size:12px;text-align:center;color:var(--mut)}#ecwDv .tl div:before{content:'';position:absolute;top:8px;left:0;right:0;height:3px;background:var(--edge)}#ecwDv .tl div:after{content:'';position:absolute;top:3px;left:50%;width:13px;height:13px;margin-left:-6px;border-radius:50%;background:#334155}#ecwDv .tl div.on{color:var(--txt)}#ecwDv .tl div.on:before{background:var(--c1)}#ecwDv .tl div.on:after{background:var(--c1);box-shadow:0 0 12px var(--c1)}#ecwDv .tl div.bad:after{background:var(--bad);box-shadow:0 0 12px var(--bad)}#ecwDv .tl b{display:block;color:#fff;font-size:13px}#ecwDv .ecP{display:inline-block;border-radius:6px;padding:2px 7px;font-weight:800;font-size:11px;vertical-align:middle;letter-spacing:0;background:rgba(148,163,184,.15)}#ecwDv .ecP.ok{background:rgba(52,211,153,.15);color:var(--ok)}#ecwDv .ecP.wa{background:rgba(251,191,36,.15);color:var(--gold)}#ecwDv .ecP.bad{background:rgba(251,113,133,.18);color:var(--bad)}#ecwDv .up{color:var(--ok)}#ecwDv .dn{color:var(--bad)}#ecwDv .wa{color:var(--gold)}@media(max-width:900px){#ecwDv .g{grid-template-columns:repeat(2,1fr)}#ecwDv .kv{grid-template-columns:1fr}}\n#ecw .ecBtns{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#ecw .ecBtns .btn{margin-left:0}\n#ecw .ecBtns>button:not(.btn),#ecwRange button{border:1px solid rgba(251,191,36,.45);background:rgba(251,191,36,.08);color:var(--gold);border-radius:10px;padding:8px 12px;font-weight:800;font-family:inherit;cursor:pointer;font-size:12px}\n#ecwRange{display:inline-flex;gap:0}#ecwRange button{border-radius:0}#ecwRange button:first-child{border-radius:10px 0 0 10px}#ecwRange button:last-child{border-radius:0 10px 10px 0}#ecwRange button.on{background:var(--gold);color:#0B1120}\n.ecKs{display:grid;grid-template-columns:repeat(8,1fr);gap:10px;margin-bottom:12px}.ecK{padding:12px 14px}.ecK .n{font-size:11px;color:var(--mut)}.ecK .v{font-size:26px;font-weight:900;margin:4px 0 2px;font-variant-numeric:tabular-nums;background:linear-gradient(90deg,#fff,var(--gold));-webkit-background-clip:text;background-clip:text;color:transparent}\n.ecK.ok .v{background:linear-gradient(90deg,#fff,var(--ok));-webkit-background-clip:text;background-clip:text}.ecK.bad .v{background:linear-gradient(90deg,#fff,var(--bad));-webkit-background-clip:text;background-clip:text}.ecK.wa .v{background:linear-gradient(90deg,#fff,var(--gold));-webkit-background-clip:text;background-clip:text}\n.ecK.bad{box-shadow:0 0 0 1px rgba(251,113,133,.5),0 0 30px rgba(251,113,133,.25)}.ecK.pulse{animation:ecPulse 1.4s infinite}@keyframes ecPulse{50%{box-shadow:0 0 0 2px rgba(251,113,133,.9),0 0 46px rgba(251,113,133,.55)}}\n.ecG{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:12px}.ecBox{padding:14px 16px}.ecBox h3{margin:0 0 10px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}.ecBox h3.bad{color:var(--bad)}\n.ecScroll{max-height:330px;overflow:auto}.ecSec{margin-bottom:10px}.ecSecH{font-weight:900;letter-spacing:.12em;color:var(--c1);margin-bottom:6px}.ecSecH small{color:var(--mut);letter-spacing:0;font-weight:600;margin-left:6px}\n.ecTbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.ecTb{border:1px solid var(--edge);border-radius:12px;padding:8px 10px;background:rgba(34,211,238,.06)}.ecTb .t{font-weight:900;color:var(--c1)}.ecTb .s{font-weight:800;font-size:12.5px;margin-top:2px}.ecTb .c{font-size:11px;color:var(--mut)}.ecTb .m{font-weight:900;margin:4px 0 2px;font-variant-numeric:tabular-nums;color:var(--ok)}\n.ecTb.soon{border-color:rgba(251,191,36,.6)}.ecTb.soon .m{color:var(--gold)}.ecTb.l1,.ecTb.l2,.ecTb.l3{border-color:rgba(251,113,133,.7);background:rgba(251,113,133,.12)}.ecTb.l1 .m,.ecTb.l2 .m,.ecTb.l3 .m{color:var(--bad)}.ecTb.l3{animation:ecPulse 1.2s infinite}\n.ecLt{border-left:4px solid var(--bad);background:rgba(251,113,133,.08);border-radius:8px;padding:8px 10px;margin-bottom:7px;font-size:12.5px}.ecLt.l3{animation:ecPulse 1.2s infinite}.ecLt span,.ecLt em{display:block;font-size:11.5px;color:var(--mut);font-style:normal}.ecLt em{color:var(--bad);font-weight:700}\n.ecN{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--edge);font-size:12.5px}.ecN i{width:9px;height:9px;border-radius:50%;margin-top:5px;flex:none;background:var(--c1)}.ecN.ret i{background:var(--ok)}.ecN.late i{background:var(--bad);box-shadow:0 0 10px var(--bad)}.ecN.can i{background:var(--mut)}\n.ecN div{flex:1}.ecN span{display:block;color:var(--mut);font-size:11.5px}.ecN em{font-style:normal;color:var(--mut);font-size:11px}\n.ecRgH{display:flex;gap:10px;align-items:center;margin-bottom:8px}.ecRgH h3{margin:0}.ecRgH small{color:var(--mut)}.ecRgH input,.ecRgH select{background:rgba(2,6,23,.6);border:1px solid var(--edge);color:var(--txt);border-radius:10px;padding:8px 10px;font-family:inherit}.ecRgH input{margin-left:auto;width:300px}\ntable.ecRg{width:100%;border-collapse:collapse;font-size:12px}.ecRg th{position:sticky;top:0;background:#0b1430;color:var(--gold);text-align:left;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;padding:7px 8px}.ecRg td{padding:7px 8px;border-bottom:1px solid var(--edge);vertical-align:top}.ecRg .r{text-align:right}.ecRg small{color:var(--mut)}\n.ecP{display:inline-block;border-radius:6px;padding:2px 7px;font-weight:800;font-size:10.5px;background:rgba(148,163,184,.15)}.ecP.ok{background:rgba(52,211,153,.15);color:var(--ok)}.ecP.wa{background:rgba(251,191,36,.15);color:var(--gold)}.ecP.bad{background:rgba(251,113,133,.18);color:var(--bad)}\n.ecEmpty{color:var(--mut);padding:10px;text-align:center}.ecLive{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 10px var(--ok);animation:ecPulse 1.6s infinite;margin-right:4px}\n#ecwToasts{position:fixed;right:18px;top:18px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:380px}\n.ecT{background:linear-gradient(135deg,#0b1f3a,#111a3a);border:1px solid rgba(251,191,36,.55);border-radius:14px;padding:12px 14px;box-shadow:0 18px 50px rgba(0,0,0,.55);animation:ecIn .45s ease;transition:.5s}.ecT b{display:block;color:var(--gold)}.ecT span{font-size:12px;color:var(--txt)}\n.ecT.late{border-color:rgba(251,113,133,.8)}.ecT.late b{color:var(--bad)}.ecT.ret{border-color:rgba(52,211,153,.7)}.ecT.ret b{color:var(--ok)}.ecT.out{opacity:0;transform:translateX(40px)}@keyframes ecIn{from{opacity:0;transform:translateX(60px)}}\n@media(max-width:1300px){.ecKs{grid-template-columns:repeat(4,1fr)}.ecG{grid-template-columns:1fr}}\n";
  function ensureDv() {
    if (!$('ecwCss')) { var st = document.createElement('style'); st.id = 'ecwCss'; st.textContent = CSS + CSS2 + CSS3; document.head.appendChild(st); }
    if (!$('ecwDv')) { var d = document.createElement('div'); d.id = 'ecwDv'; d.setAttribute('role', 'dialog'); document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-dvx]')) { d.classList.remove('on'); return; }
        if (e.target.closest('[data-dvall]')) { lateList(LL, LLT); return; } var r = e.target.closest('[data-dvno]'); if (r) { var x = LL.filter(function (q) { return q.no === r.getAttribute('data-dvno'); })[0]; if (x) showSlip(x, true); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') d.classList.remove('on'); }); }
  }
  /* list of late / chosen lay slips (HO alarm bar click) - no login, same tab */
  var LL = [], LLT = '';
  function lateList(list, title) {
    ensureDv(); LL = list || []; LLT = title || ''; var d = $('ecwDv');
    d.innerHTML = '<div class="pn"><div class="hd"><div><h3>' + (title || 'LATE LAY SLIPS') + ' &nbsp;<span class="ecP ' + (title ? 'wa' : 'bad') + '">' + LL.length + '</span></h3><div class="sb">' + (title ? 'TS9 cutting · ' + LL.length + ' lay slips' : 'TS9 cutting · not returned in time · live') + ' · click a lay slip for all its details</div></div><div class="x"><button type="button" data-dvx="1">✕ Close</button></div></div>' +
      (LL.length ? LL.map(function (s) { return '<div class="ecLt l' + (s.late > 60 ? 3 : s.late > 30 ? 2 : 1) + '" data-dvno="' + esc(s.no) + '" style="cursor:pointer;display:flex;gap:14px;align-items:center"><div style="flex:1"><b>' + esc(s.no) + '</b> · ' + esc(s.sec) + ' ' + esc(s.tb) + '<span>' + esc(s.buyer) + ' # ' + esc(s.style) + ' · ' + esc(s.colour) + ' · ' + esc(s.cat) + ' · ' + n0(s.pcs) + ' pcs · ' + n0(s.pp) + ' plies</span><em>' + (s.late ? s.late + ' min late · ' : '') + 'issued ' + hm(T(s.at)) + ' · due ' + hm(T(s.due)) + ' · ' + esc(s.by) + '</em></div><b style="color:var(--gold)">Details ▸</b></div>'; }).join('') : '<div class="ecEmpty">✓ No late lay slips now</div>') + '</div>';
    d.classList.add('on'); d.scrollTop = 0;
  }
  window.ECWLate = lateList;
  window.ECWSlip = function (s) { LL = [s]; showSlip(s, false); };
  /* 01-Jan-2027: lay slip summary strip (Bitting / After wash / Direct cut) - buyer > style > colour, click to expand */
  var SMO = { b: {}, s: {} }; try { SMO = JSON.parse(sessionStorage.getItem('ecwSmO') || '{"b":{},"s":{}}'); } catch (e) {}
  var PAL = ['#22D3EE', '#A78BFA', '#F472B6', '#FBBF24', '#34D399', '#60A5FA', '#FB923C', '#E879F9', '#4ADE80', '#F87171'];
  function ctype(s) { var c = String(s.cat || '').toLowerCase(); return /bitt/.test(c) ? 'bt' : /after/.test(c) ? 'aw' : 'dc'; }
  function sumRows() {
    var B = {}, bo = [];
    (F.slips || []).forEach(function (s) { if (s.st === 'CANCELLED') return;
      var b = B[s.buyer] || (bo.push(s.buyer), B[s.buyer] = { n: s.buyer, S: {}, so: [], T: z() }), st = b.S[s.style] || (b.so.push(s.style), b.S[s.style] = { n: s.style, C: {}, co: [], T: z() }), c = st.C[s.colour] || (st.co.push(s.colour), st.C[s.colour] = { n: s.colour, T: z(), L: [] });
      [b.T, st.T, c.T].forEach(function (t) { add(t, s); }); c.L.push(s); });
    return { B: B, bo: bo.sort(function (a, b) { return B[b].T.pcs - B[a].T.pcs; }) };
    function z() { return { n: 0, bt: 0, aw: 0, dc: 0, pcs: 0, open: 0, ret: 0, cut: 0, late: 0, fi: 0, uom: {} }; }
    function add(t, s) { t.n++; t[ctype(s)] += s.pcs; t.pcs += s.pcs; if (s.st === 'ISSUED') t.open++; if (s.st === 'CLOSED') { t.ret++; t.cut += s.cut; } if (s.late > 0 || s.retLate > 0) t.late++; t.fi += s.fIss; t.uom[s.uom] = 1; }
  }
  function drawSum() {
    var w = $('ecwSmT'); if (!w) return; var R = sumRows(), G = { n: 0, bt: 0, aw: 0, dc: 0, pcs: 0, open: 0, ret: 0, cut: 0, late: 0, fi: 0 };
    R.bo.forEach(function (k) { var t = R.B[k].T; Object.keys(G).forEach(function (q) { G[q] += t[q]; }); });
    var per = DAYS === 1 ? 'today' : 'last ' + DAYS + ' days';
    $('ecwSmS').innerHTML = '<span class="p bt">Bitting <b>' + n0(G.bt) + '</b></span><span class="p aw">After wash <b>' + n0(G.aw) + '</b></span><span class="p dc">Direct cut <b>' + n0(G.dc) + '</b></span><span class="p">Total <b>' + n0(G.pcs) + '</b> pcs · ' + G.n + ' lay slips · ' + R.bo.length + ' buyers · ' + per + '</span>';
    var f = function (v) { return v ? n0(v) : '<span class="z">–</span>'; }, mx = R.bo.length ? R.B[R.bo[0]].T.pcs || 1 : 1;
    var num = function (t) { return '<td class="r">' + t.n + '</td><td class="r bt">' + f(t.bt) + '</td><td class="r aw">' + f(t.aw) + '</td><td class="r dc">' + f(t.dc) + '</td><td class="r"><b>' + n0(t.pcs) + '</b></td><td class="r">' + f(t.open) + '</td><td class="r">' + f(t.ret) + '</td><td class="r">' + f(t.cut) + '</td><td class="r ' + (t.late ? 'bd' : '') + '">' + f(t.late) + '</td><td class="r">' + n2(t.fi, 1) + '</td>'; };
    var h = '<table class="smT"><tr><th class="l">Buyer › Style › Colour</th><th>Lays</th><th class="bt">Bitting</th><th class="aw">After wash</th><th class="dc">Direct cut</th><th>Total pcs</th><th>On table</th><th>Returned</th><th>Cut pcs</th><th>Late</th><th>Fabric issued</th></tr>';
    R.bo.forEach(function (bk, i) { var b = R.B[bk], pc = PAL[i % PAL.length], bO = !!SMO.b[bk];
      h += '<tr class="gB' + (bO ? ' open' : '') + '" data-smb="' + esc(bk) + '" style="--pc:' + pc + '"><td class="l"><span class="gCar">&#9656;</span><span class="gDot"></span><b class="gBn">' + esc(b.n) + '</b><span class="gMeta">' + b.so.length + ' style' + (b.so.length > 1 ? 's' : '') + '</span><span class="gBar"><i style="width:' + Math.max(4, Math.round(b.T.pcs / mx * 100)) + '%"></i></span></td>' + num(b.T) + '</tr>';
      if (!bO) return;
      b.so.sort(function (x, y) { return b.S[y].T.pcs - b.S[x].T.pcs; }).forEach(function (sk) { var st = b.S[sk], k2 = bk + '|' + sk, sO = !!SMO.s[k2];
        h += '<tr class="gS' + (sO ? ' open' : '') + '" data-sms="' + esc(k2) + '" style="--pc:' + pc + '"><td class="l"><span class="gCar">&#9656;</span><b>' + esc(st.n) + '</b><span class="gMeta">' + st.co.length + ' colour' + (st.co.length > 1 ? 's' : '') + '</span></td>' + num(st.T) + '</tr>';
        if (sO) st.co.forEach(function (ck) { var c = st.C[ck]; h += '<tr class="gC" data-smc="' + esc(k2 + '|' + ck) + '" style="--pc:' + pc + '" title="Click for the lay slips"><td class="l">' + esc(c.n) + ' <span class="gMeta">' + c.L.map(function (s) { return s.no.replace(/^TS9[AB]-LS-0*/, s.sec + '-'); }).join(', ') + '</span></td>' + num(c.T) + '</tr>'; });
      });
    });
    h += '<tr class="gG"><td class="l"><b>GRAND TOTAL</b><span class="gMeta">' + R.bo.length + ' buyers</span></td>' + num(G) + '</tr></table>';
    w.innerHTML = R.bo.length ? h : '<div class="ecEmpty">No lay slips in this period</div>';
    w._R = R;
  }
  function sumClick(e) {
    var t = e.target.closest('[data-smb],[data-sms],[data-smc]'); if (!t) return;
    if (t.hasAttribute('data-smb')) { var k = t.getAttribute('data-smb'); SMO.b[k] = !SMO.b[k]; }
    else if (t.hasAttribute('data-sms')) { var k2 = t.getAttribute('data-sms'); SMO.s[k2] = !SMO.s[k2]; }
    else { var p = t.getAttribute('data-smc').split('|'), R = $('ecwSmT')._R, c = R && R.B[p[0]] && R.B[p[0]].S[p[1]] && R.B[p[0]].S[p[1]].C[p.slice(2).join('|')]; if (c) lateList(c.L, esc(p[1]) + ' · ' + esc(p.slice(2).join('|'))); return; }
    try { sessionStorage.setItem('ecwSmO', JSON.stringify(SMO)); } catch (x) {} drawSum();
  }
  function mount() {
    var h = $('ecw'); if (!h) return false;
    if (!$('ecwK')) h.innerHTML = h.classList.contains('ecwStand') ? '<div id="ecwSm"><button type="button" id="ecwSmB"><span class="ar">&#9656;</span><b>Lay slip summary</b><span id="ecwSmS">loading…</span><em></em></button><div id="ecwSmT"></div></div><button type="button" id="ecwBar"><span class="ar">&#9656;</span><b>TS9 Lay Slip Register</b><span id="ecwBarS">loading…</span><em>Show</em></button><div id="ecwBody">' + HTML + '</div>' : HTML;
    if ($('ecwBar')) { var op = ''; try { op = sessionStorage.getItem('ecwOpen') || ''; } catch (e) {} if (op !== '1') h.classList.add('ecwC');
      var so = ''; try { so = sessionStorage.getItem('ecwSmOpen') || ''; } catch (e) {} if (so !== '1') $('ecwSm').classList.add('cz');
      $('ecwSmB').onclick = function () { var m = $('ecwSm'); m.classList.toggle('cz'); try { sessionStorage.setItem('ecwSmOpen', m.classList.contains('cz') ? '' : '1'); } catch (e) {} };
      $('ecwSmT').addEventListener('click', sumClick);
      $('ecwBar').onclick = function () { h.classList.toggle('ecwC'); try { sessionStorage.setItem('ecwOpen', h.classList.contains('ecwC') ? '' : '1'); } catch (e) {} }; }
    /* each box (tables, late, notifications, register) opens with its own button */
    var BO = {}; try { BO = JSON.parse(sessionStorage.getItem('ecwBoxOpen') || '{}'); } catch (e) {}
    [].forEach.call(h.querySelectorAll('.ecBox h3'), function (t) { var b = t.closest('.ecBox'), k = t.textContent.trim(); t.classList.add('ecTg'); if (!BO[k]) b.classList.add('ecZ');
      t.onclick = function () { b.classList.toggle('ecZ'); if (b.classList.contains('ecZ')) delete BO[k]; else BO[k] = 1; try { sessionStorage.setItem('ecwBoxOpen', JSON.stringify(BO)); } catch (e) {} }; });
    ensureDv();
    h.addEventListener('click', function (e) { var t = e.target.closest('[data-no]'); if (t && F) detail(t.getAttribute('data-no')); });
    return true;
  }
  /* full details of one lay slip (click any table card, late item, notification or register row) */
  function detail(no) { var s = (F.slips || []).filter(function (x) { return x.no === no; })[0]; if (s) showSlip(s, false); }
  function showSlip(s, back) {
    ensureDv(); var d = $('ecwDv');
    var x = s.x || {}, rt = s.ratio || {}, cs = s.cutS || {}, sz = Object.keys(rt); Object.keys(cs).forEach(function (k) { if (sz.indexOf(k) < 0) sz.push(k); });
    var rs = sz.reduce(function (a, k) { return a + (+rt[k] || 0); }, 0), closed = s.st === 'CLOSED', used = closed ? s.fIss - s.fRet : 0;
    var stt = s.st === 'ISSUED' ? (s.late > 0 ? '<span class="ecP bad">LATE ' + s.late + ' min</span>' : '<span class="ecP wa">ON TABLE · ' + Math.max(0, Math.round((T(s.due).getTime() - Date.now()) / 60000)) + ' min left</span>') : closed ? (s.retLate ? '<span class="ecP wa">RETURNED ' + s.retLate + ' min late</span>' : '<span class="ecP ok">RETURNED ON TIME</span>') : '<span class="ecP">' + esc(s.st) + '</span>';
    var c = function (n, v, cl) { return '<div class="c"><div class="n">' + n + '</div><div class="v ' + (cl || '') + '">' + v + '</div></div>'; };
    var kv = function (a) { var r = a.filter(function (p) { return p[1] !== '' && p[1] != null && p[1] !== '-' && p[1] !== 0; }); return r.length ? '<div class="kv">' + r.map(function (p) { return '<div><span>' + p[0] + '</span><b>' + esc(p[1]) + '</b></div>'; }).join('') + '</div>' : '<div class="ecEmpty">-</div>'; };
    var h = '<div class="pn"><div class="hd"><div><h3>' + esc(s.no) + ' &nbsp;' + stt + '</h3><div class="sb">' + esc(s.sec) + ' · Table ' + esc(s.tb) + ' · ' + esc(s.buyer) + ' # ' + esc(s.style) + ' · ' + esc(s.colour) + ' · ' + esc(s.fabric) + ' · ' + esc(s.cat) + '</div></div><div class="x">' + (back ? '<button type="button" data-dvall="1">‹ Back to list</button>' : '') + '<button type="button" data-dvx="1">✕ Close</button></div></div>';
    h += '<div class="tl"><div class="on"><b>Issued</b>' + dm(T(s.at)) + '<br>' + esc(s.by) + '</div><div class="' + (s.st === 'ISSUED' && s.late > 0 ? 'bad' : closed ? 'on' : '') + '"><b>Return by</b>' + dm(T(s.due)) + '</div><div class="' + (closed ? (s.retLate ? 'bad' : 'on') : '') + '"><b>Returned</b>' + (closed ? dm(T(s.cAt)) + '<br>' + esc(s.cBy) : s.st === 'CANCELLED' ? 'cancelled' : 'not yet') + '</div><div class="' + (s.soAt ? 'on' : '') + '"><b>Sign-off</b>' + esc(s.so || '-') + (s.soBy ? '<br>' + esc(s.soBy) : '') + '</div></div>';
    h += '<div class="g">' + c('Cut №', esc(s.cutNo || '-')) + c('Plies plan / laid', n0(s.pp) + (closed ? ' / ' + n0(s.pa) : '')) + c('Pcs plan / cut', n0(s.pcs) + (closed ? ' / ' + n0(s.cut) : ''), closed && s.cut < s.pcs ? 'wa' : '') + c('Marker length', n2(s.ml, 3) + ' m' + (s.alw ? ' <small>+ ' + n2(s.alw, 1) + ' cm</small>' : ''))
      + c('Fabric plan', n2(s.fPlan) + ' ' + esc(s.uom)) + c('Fabric issued', n2(s.fIss) + ' ' + esc(s.uom)) + c('Fabric used', closed ? n2(used) + ' ' + esc(s.uom) : '-') + c('Cons / pc · actual / approved', (s.act ? n2(s.act, 4) : '-') + ' / ' + (s.appr ? n2(s.appr, 4) : '-') + (s.v != null && closed ? ' <small class="' + (s.v > 2 ? 'dn' : s.v > 0 ? 'wa' : 'up') + '">(' + (s.v > 0 ? '+' : '') + n2(s.v, 1) + '%)</small>' : '')) + '</div>';
    if (sz.length) h += '<h4>Size ratio &amp; pieces</h4><table><tr><th>Size</th>' + sz.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '<th>Total</th></tr>'
      + '<tr><td>Ratio</td>' + sz.map(function (k) { return '<td>' + (rt[k] || '-') + '</td>'; }).join('') + '<td><b>' + rs + '</b></td></tr>'
      + '<tr><td>Plan pcs (× ' + n0(s.pp) + ' plies)</td>' + sz.map(function (k) { return '<td>' + n0((+rt[k] || 0) * s.pp) + '</td>'; }).join('') + '<td><b>' + n0(s.pcs) + '</b></td></tr>'
      + (closed ? '<tr><td>Cut pcs</td>' + sz.map(function (k) { var p = (+rt[k] || 0) * s.pp, v = +cs[k] || 0; return '<td class="' + (v < p ? 'wa' : '') + '">' + n0(v) + '</td>'; }).join('') + '<td><b>' + n0(s.cut) + '</b></td></tr>' : '') + '</table>';
    h += '<h4>Lay sheet</h4>' + kv([['Marker №', s.marker], ['Lay type', x.layType], ['Lay length / ply', x.layLen ? x.layLen + ' m' : ''], ['Lay length actual', closed && s.ll ? n2(s.ll, 3) + ' m' : ''], ['Marker width', x.mWidth ? x.mWidth + '"' : ''], ['Fabric width', x.fWidth ? x.fWidth + '"' : (s.widA ? n2(s.widA, 1) + ' cm' : '')], ['GSM', x.gsm || s.gsmA || ''], ['Bit weight', x.bitWt], ['Shrinkage', x.shrink ? x.shrink + '%' : ''], ['Req. metres', x.reqM], ['Req. kg', x.reqKg], ['Rolls', s.rolls], ['Style desc', x.sdesc], ['Sub desc', x.subDesc], ['Fabric desc', x.fdesc], ['TOD', x.tob], ['Prints', s.prints]]);
    if (closed) h += '<h4>Return</h4>' + kv([['Fabric returned', n2(s.fRet) + ' ' + s.uom], ['End bits', n2(s.eb) + ' ' + s.uom + (s.fIss ? ' (' + n2(s.eb / s.fIss * 100, 1) + '%)' : '')], ['Damage pcs', s.dmg ? n0(s.dmg) + (s.dmgR ? ' · ' + s.dmgR : '') : ''], ['Returned by', s.cBy], ['Returned at', dm(T(s.cAt))], ['Late by', s.retLate ? s.retLate + ' min' : 'on time']]);
    var fl = [s.flags, s.reasons, s.rem, s.cancel ? 'Cancelled: ' + s.cancel : ''].filter(function (v) { return v; });
    if (fl.length) h += '<h4>Flags &amp; remarks</h4><div style="font-size:12.5px;line-height:1.6">' + fl.map(esc).join('<br>') + '</div>';
    d.innerHTML = h + '</div>'; d.classList.add('on'); d.scrollTop = 0;
  }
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
      FEED.unshift({ k: e.k, no: e.s.no, t: e.t, d: e.d, at: new Date().toISOString() }); toast(e);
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
    drawSum();
    if ($('ecwBarS')) $('ecwBarS').innerHTML = '<span class="ecLive"></span>' + issT.length + ' issued today · ' + open.length + ' on tables · ' + (late.length ? '<i class="bd">' + late.length + ' LATE</i>' : '0 late') + ' · ' + retT.length + ' returned';
    $('ecwK').innerHTML = k.map(function (x) { return '<div class="glass ecK ' + x[3] + '"><div class="n">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="n">' + x[2] + '</div></div>'; }).join('');
    // live tables
    $('ecwB').innerHTML = ['TS9A', 'TS9B'].map(function (sec) {
      var o = open.filter(function (s) { return s.sec === sec; }).sort(function (a, b) { return String(a.tb).localeCompare(String(b.tb), undefined, { numeric: true }); });
      return '<div class="ecSec"><div class="ecSecH">' + sec + ' <small>' + o.length + ' on tables</small></div><div class="ecTbs">' + (o.length ? o.map(function (s) {
        var left = Math.round((T(s.due).getTime() - now) / 60000), cls = s.late > 60 ? 'l3' : s.late > 30 ? 'l2' : s.late > 0 ? 'l1' : left < 15 ? 'soon' : '';
        return '<div class="ecTb ' + cls + '" data-no="' + esc(s.no) + '" title="Click for full lay slip details"><div class="t">' + esc(s.tb) + '</div><div class="s">' + esc(s.style) + '</div><div class="c">' + esc(s.colour) + '</div><div class="m">' + (s.late > 0 ? 'LATE ' + s.late + ' min' : left + ' min left') + '</div><div class="c">' + esc(s.no) + ' · ' + n0(s.pcs) + ' pcs</div></div>';
      }).join('') : '<div class="ecEmpty">No lay slip on the tables</div>') + '</div></div>';
    }).join('');
    // late list
    $('ecwL').innerHTML = late.length ? late.map(function (s) { return '<div class="ecLt l' + (s.late > 60 ? 3 : s.late > 30 ? 2 : 1) + '" data-no="' + esc(s.no) + '"><b>' + esc(s.no) + '</b> · ' + esc(s.sec) + ' ' + esc(s.tb) + '<span>' + esc(s.buyer) + ' # ' + esc(s.style) + ' · ' + esc(s.colour) + '</span><em>' + s.late + ' min late · due ' + hm(T(s.due)) + ' · ' + esc(s.by) + '</em></div>'; }).join('') : '<div class="ecEmpty">✓ No late lay slips</div>';
    // notifications feed (session) + today's events rebuilt from data when empty
    var fd = FEED.length ? FEED : S.slice().sort(function (a, b) { return String(b.cAt || b.at).localeCompare(String(a.cAt || a.at)); }).slice(0, 25).map(function (s) {
      return s.st === 'CLOSED' ? { k: s.retLate ? 'late' : 'ret', no: s.no, t: 'Returned ' + s.no + (s.retLate ? ' · ' + s.retLate + ' min late' : ''), d: s.style + ' · cut ' + n0(s.cut) + ' pcs', at: T(s.cAt).toISOString() }
        : s.st === 'CANCELLED' ? { k: 'can', no: s.no, t: 'Cancelled ' + s.no, d: s.style + ' · ' + s.cancel, at: T(s.at).toISOString() }
          : { k: s.late > 0 ? 'late' : 'new', no: s.no, t: 'Issued ' + s.no + ' · ' + s.sec + ' ' + s.tb, d: s.style + ' · ' + n0(s.pcs) + ' pcs · return by ' + hm(T(s.due)), at: T(s.at).toISOString() };
    });
    $('ecwN').innerHTML = fd.length ? fd.map(function (e) { return '<div class="ecN ' + e.k + '"' + (e.no ? ' data-no="' + esc(e.no) + '"' : '') + '><i></i><div><b>' + esc(e.t) + '</b><span>' + esc(e.d) + '</span></div><em>' + hm(new Date(e.at)) + '</em></div>'; }).join('') : '<div class="ecEmpty">No activity yet</div>';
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
        return '<tr data-no="' + esc(s.no) + '" title="Click for full lay slip details"><td><b>' + esc(s.no) + '</b></td><td>' + esc(s.sec) + ' · ' + esc(s.tb) + '</td><td>' + esc(s.buyer) + ' # ' + esc(s.style) + '<br><small>' + esc(s.colour) + ' · ' + esc(s.cat) + '</small></td><td>' + esc(s.cutNo) + '</td><td class="r">' + n0(s.pp) + '</td><td class="r">' + n0(s.pcs) + '</td><td>' + dm(T(s.at)) + '<br><small>' + esc(s.by) + '</small></td><td>' + hm(T(s.due)) + '</td><td>' + stt + '</td><td class="r">' + (s.st === 'CLOSED' ? n0(s.cut) : '-') + '</td><td class="r">' + (s.st === 'CLOSED' ? n2(s.fIss - s.fRet) + ' ' + esc(s.uom) : '-') + '</td><td class="r ' + (s.v > 2 ? 'dn' : s.v > 0 ? 'wa' : 'up') + '">' + (s.v == null || s.st !== 'CLOSED' ? '-' : (s.v > 0 ? '+' : '') + n2(s.v, 1) + '%') + '</td><td class="r">' + (s.st === 'CLOSED' ? n2(s.eb) : '-') + '</td><td><small>' + esc(s.flags) + '</small></td></tr>';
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
    if (!mount()) return;
    [].forEach.call(document.querySelectorAll('#ecwRange button'), function (b) { b.onclick = function () { DAYS = +b.dataset.d; [].forEach.call(document.querySelectorAll('#ecwRange button'), function (x) { x.classList.toggle('on', x === b); }); SEEN = null; load(); }; });
    $('ecwQ').oninput = $('ecwSt').onchange = function () { if (F) drawReg(); };
    $('ecwXls').onclick = function () { if (F) excel(); }; $('ecwPdf').onclick = function () { if (F) pdf(); };
    $('ecwBell').onclick = function () { try { Notification.requestPermission().then(function (p) { $('ecwBell').textContent = p === 'granted' ? '🔔 Alerts ON' : '🔕 Alerts blocked'; }); } catch (e) {} };
    try { if (window.Notification && Notification.permission === 'granted') $('ecwBell').textContent = '🔔 Alerts ON'; } catch (e) {}
    $('ecwFull').onclick = function () { try { var m = window.top && window.top !== window && window.top.document.querySelector('a.menu-link[data-embed="ecut.html"]'); if (m) { m.click(); return; } } catch (e) {} window.open('ecut.html', '_blank'); };
    load(); setInterval(load, 60000); setInterval(function () { if (F) draw(); }, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
