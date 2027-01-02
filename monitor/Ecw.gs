/* ================= TS9 e-CUTMAX WEB (action=ecw_*) =================
   31-Dec-2026 (Rahul for Mr. Basan): web program for TS9 cutting entry, replacing the slow e-Cutmax Google Sheets step by step.
   Categories: After Wash, Direct Cut, Bitting.  Flow: Style master -> Issue lay slip (print) -> Return lay slip (actual qty) -> FCR.
   Controls: order qty + allowance, one open slip per table, GSM / width check at issue, fabric issue vs plan,
             plies / pieces never above the slip, lay length, consumption vs approved, end bits, damages, sign-off.
   Return time = issue time + plies x 1 min (laying) + 40 min (cutting); late slips raise an alarm here and on the HO dashboard.
   Sign-in: the TSPL Cutting usernames (ts9.cutting ...) or HO email sign-in. Data: own spreadsheet "TS9 e-Cutmax Web DB".
   Nothing in the existing e-Cutmax Google Sheets is changed. */
const ECW = {
  UNITS: ['TS9'],
  SECS: ['TS9A', 'TS9B'],   // 31-Dec-2026: two TS9 cutting sections, each with its own login, tables and slip numbers
  CATS: ['After Wash', 'Direct Cut', 'Bitting'],
  ST_HDR: ['Key', 'Unit', 'Buyer', 'Style', 'Colour', 'Fabric', 'Category', 'UOM', 'Approved Cons / pc', 'Order Qty', 'Allowance %', 'GSM', 'Width (cm)',
           'Opening Cut (e-Cutmax)', 'Active', 'Updated By', 'Updated At', 'Source', 'e-Cutmax (JSON)'],
  SL_HDR: ['Slip No', 'Unit', 'Status', 'Table', 'Category', 'Buyer', 'Style', 'Colour', 'Fabric', 'UOM', 'Style Key', 'Marker No', 'Marker Length (m)', 'Allowance (cm/ply)',
           'Ratio (JSON)', 'Ratio Sum', 'Plies Plan', 'Pcs Plan', 'Fabric Plan', 'Fabric Issued', 'Rolls', 'GSM Actual', 'Width Actual (cm)', 'Issued By', 'Issued At', 'Due At',
           'Plies Actual', 'Lay Length Actual (m)', 'Pcs Cut (JSON)', 'Pcs Cut', 'Fabric Returned', 'End Bits', 'Damage Pcs', 'Damage Reason', 'Actual Cons / pc',
           'Approved Cons / pc', 'Cons Var %', 'Flags', 'Reasons', 'Closed By', 'Closed At', 'Sign-off', 'Sign-off By', 'Sign-off At', 'Cancel Reason', 'Remarks', 'Prints', 'Lay Sheet (JSON)'],
  LOG_HDR: ['Time', 'User', 'Action', 'Slip / Key', 'Details'],
  RQ_HDR: ['Req No', 'Requested At', 'Section', 'Type', 'Slip / Style Key', 'Details (JSON)', 'Reason', 'Requested By', 'Status', 'Decided By', 'Decided At', 'HO Note'],
  DEF: { minPerPly: 1, cutMin: 40, allowCm: 2, consAmber: 2, consRed: 3, endBitMax: 2.5, dmgMax: 0.5, gsmTol: 5, layTolCm: 3, issueTol: 3, tables: 'T1,T2,T3,T4,T5,T6,T7,T8,T9,T10', tables_TS9A: 'T1,T2,T3,T4,T5,T6,T7,T8,T9,T10', tables_TS9B: 'T1,T2,T3,T4,T5,T6,T7,T8,T9,T10' }
};

function ecwSS_() {
  const pr = PropertiesService.getScriptProperties(); let id = pr.getProperty('ECW_SS'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('TS9 e-Cutmax Web DB'); pr.setProperty('ECW_SS', ss.getId());
    const first = ss.getSheets()[0]; first.setName('Styles');
  }
  [['Styles', ECW.ST_HDR], ['Slips', ECW.SL_HDR], ['Log', ECW.LOG_HDR], ['Requests', ECW.RQ_HDR], ['Config', ['Key', 'Value', 'Note']]].forEach(x => {
    let sh = ss.getSheetByName(x[0]);
    if (!sh) sh = ss.insertSheet(x[0]);
    if (sh.getLastRow() < 1) { sh.getRange(1, 1, 1, x[1].length).setValues([x[1]]).setFontWeight('bold').setBackground('#0B1F3A').setFontColor('#ffffff'); sh.setFrozenRows(1); }
    else if (sh.getLastColumn() < x[1].length) sh.getRange(1, 1, 1, x[1].length).setValues([x[1]]).setFontWeight('bold').setBackground('#0B1F3A').setFontColor('#ffffff');
  });
  const cf = ss.getSheetByName('Config');
  if (cf.getLastRow() < 2) {
    const notes = { minPerPly: 'laying minutes per ply', cutMin: 'cutting minutes per lay', allowCm: 'default lay length allowance cm per ply', consAmber: 'cons var % that needs a reason',
      consRed: 'cons var % that needs FM / HO sign-off', endBitMax: 'end bits % of issued that needs a reason', dmgMax: 'damage % of pieces that needs a reason', gsmTol: 'GSM tolerance % at issue',
      layTolCm: 'lay length tolerance cm above marker + allowance', issueTol: 'fabric issued above plan % that needs a reason', tables: 'cutting tables (comma separated)', tables_TS9A: 'TS9A cutting tables', tables_TS9B: 'TS9B cutting tables' };
    cf.getRange(2, 1, Object.keys(ECW.DEF).length, 3).setValues(Object.keys(ECW.DEF).map(k => [k, ECW.DEF[k], notes[k] || '']));
    cf.getRange(Object.keys(ECW.DEF).length + 2, 1, 1, 3).setValues([['seq', 0, 'last lay slip number - do not edit']]);
  }
  return ss;
}
function ecwCfg_(ss) {
  const o = Object.assign({}, ECW.DEF); const sh = (ss || ecwSS_()).getSheetByName('Config'), n = sh.getLastRow() - 1;
  if (n > 0) sh.getRange(2, 1, n, 2).getValues().forEach(r => { const k = String(r[0]).trim(); if (k && !/^seq/.test(k)) o[k] = typeof ECW.DEF[k] === 'number' ? +r[1] || ECW.DEF[k] : String(r[1]); });
  return o;
}
function ecwUser_(p) {
  const u = axUser_(p.token); if (!u) return null;
  const unit = String(u.unit || '').toUpperCase();
  if (u.role === 'Admin' || !unit || /^(HO|ALL)$/.test(unit) || ECW.UNITS.indexOf(unit) > -1 || ECW.SECS.indexOf(unit) > -1) return u;
  return null;
}
/* section of the signed-in user: TS9A / TS9B logins are fixed to their section; TS9 and HO logins choose one (p.sec) */
function ecwSec_(u, want) { const un = String(u.unit || '').toUpperCase(); if (ECW.SECS.indexOf(un) > -1) return un; want = String(want || '').toUpperCase(); return ECW.SECS.indexOf(want) > -1 ? want : ''; }
function ecwCanSlip_(u, s) { const un = String(u.unit || '').toUpperCase(); return ECW.SECS.indexOf(un) < 0 || s.unit === un; }
/* 31-Dec-2026: only the TS9A / TS9B cutting logins issue, return and cancel lay slips; HO reviews and approves */
function ecwOp_(u) { const un = String(u.unit || '').toUpperCase(); return ECW.SECS.indexOf(un) > -1 ? un : ''; }
const ECW_OPMSG = 'Lay slips are issued and returned only from the TS9A / TS9B cutting logins. HO reviews the data and approves requests.';
function ecwReqs_(ss, days) {
  const sh = ss.getSheetByName('Requests'); if (!sh) return []; const n = sh.getLastRow() - 1; if (n < 1) return [];
  const from = Date.now() - (days || 45) * 864e5;
  return sh.getRange(2, 1, n, ECW.RQ_HDR.length).getValues().map((r, i) => { let d = {}; try { d = JSON.parse(r[5] || '{}'); } catch (e) {}
    return { row: i + 2, no: String(r[0]), at: ecwIso_(r[1]), sec: String(r[2]), type: String(r[3]), ref: String(r[4]), d: d, reason: String(r[6]), by: String(r[7]), status: String(r[8]), dBy: String(r[9]), dAt: ecwIso_(r[10]), note: String(r[11]) }; })
    .filter(q => q.no && (q.status === 'PENDING' || new Date(q.at + '+05:30').getTime() >= from));
}
function ecwExtraPcs_(reqs, key) { return reqs.filter(q => q.type === 'OVERCUT' && q.status === 'APPROVED' && q.ref === key).reduce((a, q) => a + ecwN_(q.d.pcs), 0); }
function ecwIsHo_(u) { return u && (u.role === 'Admin' || /^(HO|ALL)$/i.test(String(u.unit || '')) || /manager|fm|admin|head/i.test(String(u.role || ''))); }
function ecwN_(v) { const n = parseFloat(String(v == null ? '' : v).replace(/[,\s]/g, '')); return isNaN(n) ? 0 : n; }
function ecwR_(n, d) { const f = Math.pow(10, d == null ? 2 : d); return Math.round(n * f) / f; }
function ecwIso_(d) { return d ? Utilities.formatDate(new Date(d), 'Asia/Kolkata', "yyyy-MM-dd'T'HH:mm:ss") : ''; }
function ecwKey_(o) { return [o.unit, o.buyer, o.style, o.colour, o.fabric, o.category].map(x => String(x || '').trim().toUpperCase()).join('|'); }
function ecwLog_(ss, u, act, key, det) { ss.getSheetByName('Log').appendRow([new Date(), (u && (u.name || u.email)) || '-', act, key, String(det || '').slice(0, 4000)]); }

/* 01-Jan-2027: TS9 knit lines are in KG. A line whose e-Cutmax cuts have no bit weight but metres (woven / polyester like Disney 1000145555) stays in metres */
function ecwUom_(r) {
  if (!/^TS9/i.test(String(r[1]))) return String(r[7] || 'm');
  if (String(r[7]).toLowerCase() === 'm!' ) return 'm';
  try { const e = r[18] ? JSON.parse(r[18]) : null, c = (e && e.cuts || []).filter(k => ecwN_(k.plies) > 0);
    if (c.length && c.every(k => !(ecwN_(k.bit) > 0)) && c.some(k => ecwN_(k.reqM) > 0)) return 'm'; } catch (x) {}
  return 'kg';
}
function ecwStyles_(ss) {
  const sh = ss.getSheetByName('Styles'), n = sh.getLastRow() - 1; if (n < 1) return [];
  return sh.getRange(2, 1, n, ECW.ST_HDR.length).getValues().map((r, i) => ({ row: i + 2, key: String(r[0]), unit: String(r[1]), buyer: String(r[2]), style: String(r[3]), colour: String(r[4]),
    fabric: String(r[5]), category: String(r[6]), uom: ecwUom_(r), cons: ecwN_(r[8]), oq: ecwN_(r[9]), al: r[10] === '' ? 3 : ecwN_(r[10]), gsm: ecwN_(r[11]), width: ecwN_(r[12]),
    open: ecwN_(r[13]), active: String(r[14] || 'Y').toUpperCase() !== 'N', src: String(r[17] || ''), e: (function () { try { return r[18] ? JSON.parse(r[18]) : null; } catch (x) { return null; } })() })).filter(x => x.key);
}
function ecwSlipObj_(r, i) {
  const o = {}; ECW.SL_HDR.forEach((h, j) => o[h] = r[j]);
  const js = v => { try { return JSON.parse(v || '{}'); } catch (e) { return {}; } };
  return { row: i + 2, no: String(o['Slip No']), unit: String(o['Unit']), status: String(o['Status']), table: String(o['Table']), category: String(o['Category']), buyer: String(o['Buyer']),
    style: String(o['Style']), colour: String(o['Colour']), fabric: String(o['Fabric']), uom: String(o['UOM'] || 'm'), key: String(o['Style Key']), marker: String(o['Marker No']),
    ml: ecwN_(o['Marker Length (m)']), alw: ecwN_(o['Allowance (cm/ply)']), ratio: js(o['Ratio (JSON)']), rs: ecwN_(o['Ratio Sum']), pp: ecwN_(o['Plies Plan']), pcsPlan: ecwN_(o['Pcs Plan']),
    fPlan: ecwN_(o['Fabric Plan']), fIss: ecwN_(o['Fabric Issued']), rolls: String(o['Rolls']), gsmA: ecwN_(o['GSM Actual']), widA: ecwN_(o['Width Actual (cm)']),
    by: String(o['Issued By']), at: ecwIso_(o['Issued At']), due: ecwIso_(o['Due At']), pa: ecwN_(o['Plies Actual']), ll: ecwN_(o['Lay Length Actual (m)']), cutS: js(o['Pcs Cut (JSON)']),
    cut: ecwN_(o['Pcs Cut']), fRet: ecwN_(o['Fabric Returned']), eb: ecwN_(o['End Bits']), dmg: ecwN_(o['Damage Pcs']), dmgR: String(o['Damage Reason']), act: ecwN_(o['Actual Cons / pc']),
    appr: ecwN_(o['Approved Cons / pc']), var: o['Cons Var %'] === '' ? null : ecwN_(o['Cons Var %']), flags: String(o['Flags']), reasons: String(o['Reasons']), cBy: String(o['Closed By']),
    cAt: ecwIso_(o['Closed At']), so: String(o['Sign-off']), soBy: String(o['Sign-off By']), soAt: ecwIso_(o['Sign-off At']), cancel: String(o['Cancel Reason']), rem: String(o['Remarks']), prints: ecwN_(o['Prints']), x: js(o['Lay Sheet (JSON)']) };
}
function ecwSlips_(ss, sinceDays) {
  const sh = ss.getSheetByName('Slips'), n = sh.getLastRow() - 1; if (n < 1) return [];
  const all = sh.getRange(2, 1, n, ECW.SL_HDR.length).getValues().map(ecwSlipObj_);
  if (!sinceDays) return all;
  const lim = Date.now() - sinceDays * 864e5;
  return all.filter(s => s.status === 'ISSUED' || /PENDING/.test(s.so) || new Date(s.at).getTime() >= lim);
}
/* pieces already committed for a style line: e-Cutmax opening + returned slips + open slips */
function ecwUsed_(slips, key, exceptNo) {
  let cut = 0, open = 0;
  slips.forEach(s => { if (s.key !== key || s.no === exceptNo) return; if (s.status === 'ISSUED') open += s.pcsPlan; else if (s.status === 'CLOSED') cut += s.cut; });
  return { cut: cut, open: open };
}
function ecwLate_(s, now) { if (s.status !== 'ISSUED' || !s.due) return 0; const m = Math.round((now - new Date(s.due + '+05:30').getTime()) / 60000); return m > 0 ? m : 0; }

/* ---------- read: everything the page needs ---------- */
function ecwMeta_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const ss = ecwSS_(), cfg = ecwCfg_(ss), st = ecwStyles_(ss), sl = ecwSlips_(ss, +p.days || 45), now = Date.now();
  const used = {}; st.forEach(x => { const q = ecwUsed_(sl, x.key, ''); used[x.key] = q; });
  sl.forEach(s => { s.late = ecwLate_(s, now); });
  const mySec = ecwSec_(u, ''), slips = mySec ? sl.filter(s => s.unit === mySec) : sl;
  const rq = ecwReqs_(ss, +p.days || 45), reqs = mySec ? rq.filter(q => q.sec === mySec) : rq;
  st.forEach(ecwSlim_);
  let sync = {}; try { sync = JSON.parse(PropertiesService.getScriptProperties().getProperty('ECW_SYNC') || '{}'); } catch (e) {}
  const rqAll = ecwReqs_(ss, 3650); st.forEach(x => { const e = ecwExtraPcs_(rqAll, x.key); if (e) x.extra = e; });
  return { ok: true, user: { name: u.name || u.email, unit: u.unit || '', ho: ecwIsHo_(u), sec: mySec, op: !!ecwOp_(u) }, secs: ECW.SECS, cfg: cfg, styles: st, used: used, slips: slips, reqs: reqs, sync: sync, now: ecwIso_(new Date()) };
}

/* ---------- public alarm feed for the HO dashboard (no figures beyond what the alarm needs) ---------- */
function ecwAlarm_() {
  const c = CacheService.getScriptCache(), hit = c.get('ecw_alarm'); if (hit) return JSON.parse(hit);
  let out = { ok: true, late: [], open: 0, pend: 0, req: 0, at: ecwIso_(new Date()) };
  try {
    const id = PropertiesService.getScriptProperties().getProperty('ECW_SS');
    if (id) {
      const ss = SpreadsheetApp.openById(id), sl = ecwSlips_(ss, 3), now = Date.now();
      sl.forEach(s => { if (s.status === 'ISSUED') { out.open++; const m = ecwLate_(s, now); if (m > 0) out.late.push({ no: s.no, unit: s.unit, table: s.table, style: s.style, colour: s.colour, cat: s.category, by: s.by, min: m, lvl: m > 60 ? 3 : m > 30 ? 2 : 1 }); }
        if (/PENDING/.test(s.so)) out.pend++; });
      out.req = ecwReqs_(ss, 3).filter(q => q.status === 'PENDING').length;
      out.late.sort((a, b) => b.min - a.min);
    }
  } catch (e) { out.error = String(e.message || e); }
  c.put('ecw_alarm', JSON.stringify(out), 45); return out;
}

/* ---------- style master ---------- */
function ecwStyleSave_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  if (p.cid && axSeen_(p.cid)) return { ok: true, duplicate: true };
  const o = { unit: String(p.unit || 'TS9').toUpperCase(), buyer: String(p.buyer || '').trim(), style: String(p.style || '').trim().replace(/^#\s*/, ''), colour: String(p.colour || '').trim(),
    fabric: String(p.fabric || '').trim(), category: String(p.category || '').trim() };
  if (ECW.UNITS.indexOf(o.unit) < 0) return { ok: false, error: 'Unit not enabled' };
  if (!o.buyer || !o.style || !o.colour || !o.fabric || ECW.CATS.indexOf(o.category) < 0) return { ok: false, error: 'Buyer, style, colour, fabric and category are all needed' };
  const cons = ecwN_(p.cons), oq = Math.round(ecwN_(p.oq)), al = p.al === '' || p.al == null ? 3 : ecwN_(p.al), uom = /kg/i.test(p.uom) ? 'kg' : /pcs|pc/i.test(p.uom) ? 'pcs' : 'm';
  if (!(cons > 0 && cons < 20)) return { ok: false, error: 'Approved consumption per piece is needed (per piece, in ' + uom + ')' };
  if (!(oq > 0)) return { ok: false, error: 'Order quantity is needed' };
  if (al < 0 || al > 10) return { ok: false, error: 'Allowance must be 0 to 10 %' };
  const key = ecwKey_(o), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = ecwSS_(), sh = ss.getSheetByName('Styles'), st = ecwStyles_(ss), ex = st.find(x => x.key === key);
    const row = [key, o.unit, o.buyer, o.style, o.colour, o.fabric, o.category, uom, cons, oq, al, ecwN_(p.gsm) || '', ecwN_(p.width) || '', ex ? ex.open : ecwN_(p.open), p.active === 'N' ? 'N' : 'Y', u.name || u.email, new Date(), ex ? ex.src || 'web' : 'web'];
    if (ex && !ecwIsHo_(u) && ex.src === 'e-Cutmax' && (cons !== ex.cons || oq !== ex.oq)) return { ok: false, error: 'Approved consumption and order qty of imported styles can be changed by HO only' };
    if (ex) sh.getRange(ex.row, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    ecwLog_(ss, u, ex ? 'style edit' : 'style add', key, JSON.stringify({ cons: cons, oq: oq, al: al, uom: uom }));
    return { ok: true, key: key };
  } finally { lock.releaseLock(); }
}

/* ---------- issue a lay slip ---------- */
function ecwIssue_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  if (p.cid && axSeen_(p.cid)) return { ok: true, duplicate: true };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const ss = ecwSS_(), cfg = ecwCfg_(ss), st = ecwStyles_(ss), sl = ecwSlips_(ss, 0), m = st.find(x => x.key === String(p.key || ''));
    if (!m || !m.active) return { ok: false, error: 'Choose an active style line from the master' };
    const sec = ecwOp_(u); if (!sec) return { ok: false, error: ECW_OPMSG, code: 'NOOP' };
    const table = String(p.table || '').trim(); if (!table) return { ok: false, error: 'Choose the cutting table' };
    const busy = sl.find(s => s.status === 'ISSUED' && s.unit === sec && s.table === table);
    if (busy) return { ok: false, error: 'Table ' + table + ' still has lay slip ' + busy.no + ' (' + busy.style + ') not returned. Return it first - one open lay per table.', code: 'TABLE' };
    let ratio; try { ratio = JSON.parse(p.ratio || '{}'); } catch (e) { return { ok: false, error: 'Bad size ratio' }; }
    const R = {}; Object.keys(ratio).forEach(k => { const v = Math.round(ecwN_(ratio[k])); if (String(k).trim() && v > 0) R[String(k).trim().toUpperCase()] = v; });
    const rs = Object.keys(R).reduce((a, k) => a + R[k], 0); if (!rs) return { ok: false, error: 'Enter the size ratio (pieces per ply per size)' };
    const pp = Math.round(ecwN_(p.plies)); if (!(pp >= 1 && pp <= 400)) return { ok: false, error: 'Plies must be 1 to 400' };
    const ml = ecwN_(p.ml); if (!(ml > 0.2 && ml < 30)) return { ok: false, error: 'Marker length in metres is needed (0.2 to 30 m)' };
    const alw = p.alw === '' || p.alw == null ? cfg.allowCm : ecwN_(p.alw); if (alw < 0 || alw > 10) return { ok: false, error: 'Allowance must be 0 to 10 cm per ply' };
    const pcs = pp * rs, flags = [], reasons = [];
    if (!(m.cons > 0)) flags.push('NO-CONS');   // no approved consumption in the master yet: allowed, but shown to HO
    // order qty + allowance
    const q = ecwUsed_(sl, m.key, ''), extra = ecwExtraPcs_(ecwReqs_(ss, 3650), m.key), base = Math.floor(m.oq * (1 + m.al / 100)), cap = base + extra, after = m.open + q.cut + q.open + pcs;
    /* 02-Jan-2027 (Rahul): cutting logins have full rights - over cut is no longer blocked, the slip is issued and flagged OVERCUT for HO to see */
    if (after > cap) { flags.push('OVERCUT'); reasons.push('Over cut ' + (after - cap) + ' pcs: order ' + m.oq + ' + ' + m.al + '%' + (extra ? ' + HO extra ' + extra : '') + ' = ' + cap + ', cut ' + (m.open + q.cut) + ' + open ' + q.open + ' + this ' + pcs + ' = ' + after); }
    else if (after > base) { flags.push('OVERCUT-HO'); reasons.push('Within HO approved extra ' + extra + ' pcs'); }
    // fabric plan
    let fPlan = 0; const lenM = pp * (ml + alw / 100);
    /* 01-Jan-2027: knit fabric in kg like the e-Cutmax lay sheet - Req kg = plies x bit weight (kg per ply) */
    let bw = 0, rk = 0; try { const xx = JSON.parse(p.x || '{}'); bw = ecwN_(xx.bitWt); rk = ecwN_(xx.reqKg); } catch (e) {}
    if (m.uom === 'kg') { if (rk > 0) fPlan = rk; else if (bw > 0) fPlan = pp * bw; else if (m.gsm > 20 && m.width > 0) fPlan = lenM * (m.width / 100) * m.gsm / 1000; } else if (m.uom === 'pcs') fPlan = pcs; else fPlan = lenM;
    fPlan = ecwR_(fPlan, 2);
    const fIss = ecwN_(p.fiss); if (!(fIss > 0)) return { ok: false, error: 'Enter the fabric issued to this lay (' + m.uom + ')' };
    if (fPlan > 0 && fIss > fPlan * (1 + cfg.issueTol / 100)) {
      if (!String(p.rIss || '').trim()) return { ok: false, error: 'Fabric issued ' + fIss + ' is more than plan ' + fPlan + ' + ' + cfg.issueTol + '%. Give the reason or issue less.', code: 'ISSUE' };
      flags.push('ISSUE>PLAN'); reasons.push('Issue above plan: ' + String(p.rIss).trim());
    }
    // GSM / width at issue
    const gA = ecwN_(p.gsm), wA = ecwN_(p.width);
    if (m.gsm > 0 && gA > 0 && Math.abs(gA - m.gsm) / m.gsm * 100 > cfg.gsmTol) {
      if (!String(p.rGsm || '').trim()) return { ok: false, error: 'GSM ' + gA + ' is outside ' + m.gsm + ' ± ' + cfg.gsmTol + '%. Hold the roll or give the approval / reason.', code: 'GSM' };
      flags.push('GSM'); reasons.push('GSM ' + gA + ' vs ' + m.gsm + ': ' + String(p.rGsm).trim());
    }
    if (m.width > 0 && wA > 0 && wA < m.width - 1) {
      if (!String(p.rWid || '').trim()) return { ok: false, error: 'Width ' + wA + ' cm is narrower than ' + m.width + ' cm. Re-marker or give the reason.', code: 'WIDTH' };
      flags.push('WIDTH'); reasons.push('Width ' + wA + ' vs ' + m.width + ': ' + String(p.rWid).trim());
    }
    const cf = ss.getSheetByName('Config'), cv = cf.getRange(2, 1, cf.getLastRow() - 1, 2).getValues(), sk = 'seq_' + sec; let seqRow = cv.findIndex(r => String(r[0]) === sk);
    if (seqRow < 0) { cf.appendRow([sk, 0, 'last ' + sec + ' lay slip number - do not edit']); seqRow = cf.getLastRow() - 2; }
    /* 01-Jan-2027 guard: never reuse a slip number - next = max(counter, highest number already in Slips) + 1 */
    const slSh = ss.getSheetByName('Slips'), pre = sec + '-LS-', maxNo = slSh.getLastRow() > 1 ? slSh.getRange(2, 1, slSh.getLastRow() - 1, 1).getValues().reduce((a, r) => { const v = String(r[0]); return v.indexOf(pre) === 0 ? Math.max(a, +v.slice(pre.length) || 0) : a; }, 0) : 0;
    const seq = Math.max(Math.round(ecwN_(cv[seqRow] ? cv[seqRow][1] : 0)) || 0, maxNo) + 1; cf.getRange(seqRow + 2, 2).setValue(seq);
    const no = sec + '-LS-' + ('00000' + seq).slice(-5), now = new Date(), due = new Date(now.getTime() + (pp * cfg.minPerPly + cfg.cutMin) * 60000);
    const row = [no, sec, 'ISSUED', table, m.category, m.buyer, m.style, m.colour, m.fabric, m.uom, m.key, String(p.marker || '').trim(), ml, alw, JSON.stringify(R), rs, pp, pcs, fPlan, fIss,
      String(p.rolls || '').trim().slice(0, 300), gA || '', wA || '', u.name || u.email, now, due, '', '', '', '', '', '', '', '', '', m.cons, '', flags.join(' '), reasons.join(' | '), '', '', '', '', '', '', String(p.rem || '').trim().slice(0, 300), 0, ecwExtra_(p.x)];
    ss.getSheetByName('Slips').appendRow(row);
    ecwLog_(ss, u, 'issue', no, JSON.stringify({ table: table, key: m.key, plies: pp, pcs: pcs, fIss: fIss, flags: flags }));
    CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true, slip: ecwSlipObj_(row, ss.getSheetByName('Slips').getLastRow() - 2) };
  } finally { lock.releaseLock(); }
}

/* lay sheet header fields (same as the e-Cutmax lay sheet): cut no, lay type, style / sub description, widths, GSM, fabric req, shrinkage, TOB code */
function ecwExtra_(raw) {
  let x = {}; try { x = JSON.parse(raw || '{}'); } catch (e) { x = {}; }
  const keep = ['cutNo', 'layType', 'sdesc', 'subDesc', 'fdesc', 'mWidth', 'fWidth', 'gsm', 'bitWt', 'reqKg', 'reqM', 'shrink', 'tob', 'layLen'], o = {};
  keep.forEach(k => { if (x[k] != null && String(x[k]).trim() !== '') o[k] = String(x[k]).trim().slice(0, 120); });
  return JSON.stringify(o);
}

/* ---------- return / close a lay slip ---------- */
function ecwClose_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  if (p.cid && axSeen_(p.cid)) return { ok: true, duplicate: true };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const ss = ecwSS_(), cfg = ecwCfg_(ss), st = ecwStyles_(ss), sl = ecwSlips_(ss, 0), s = sl.find(x => x.no === String(p.no || '').trim().toUpperCase());
    if (!s) return { ok: false, error: 'Lay slip not found' };
    if (!ecwOp_(u)) return { ok: false, error: ECW_OPMSG, code: 'NOOP' };
    if (!ecwCanSlip_(u, s)) return { ok: false, error: 'Lay slip ' + s.no + ' belongs to ' + s.unit + ' - return it from the ' + s.unit + ' login' };
    /* 01-Jan-2027: the section login can edit a returned slip directly (no HO approval) - old values go to the Log, slip gets the EDITED flag */
    const EDIT = String(p.edit || '') === '1' && s.status === 'CLOSED';
    if (s.status !== 'ISSUED' && !EDIT) return { ok: false, error: 'Lay slip ' + s.no + ' is already ' + s.status.toLowerCase() };
    /* 01-Jan-2027: colour can be corrected on return - another colour line of the same style moves the slip to that line */
    let KEY = s.key, COL = s.colour; const cc = [];
    const nk = String(p.ckey || '').trim(), nc = String(p.colour || '').trim().slice(0, 80);
    if (nk && nk !== s.key) { const t = st.find(x => x.key === nk); if (!t || String(s.unit).indexOf(t.unit) !== 0 || String(t.style) !== String(s.style)) return { ok: false, error: 'That colour is not a line of style ' + s.style + ' in ' + s.unit }; KEY = t.key; COL = t.colour; }
    else if (nc && nc.toUpperCase() !== String(s.colour).toUpperCase()) COL = nc;
    if (COL !== s.colour) cc.push('Colour ' + s.colour + ' -> ' + COL);
    const RL = p.rolls == null ? null : String(p.rolls).split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(', ').slice(0, 300);
    const m = st.find(x => x.key === KEY) || { open: 0, oq: 0, al: 3, cons: s.appr };
    const pa = Math.round(ecwN_(p.plies)); if (!(pa >= 1)) return { ok: false, error: 'Enter the plies actually laid' };
    let cs; try { cs = JSON.parse(p.cut || '{}'); } catch (e) { return { ok: false, error: 'Bad size quantities' }; }
    const C = {}; let cut = 0;
    const KS = Object.keys(s.ratio); Object.keys(cs || {}).forEach(k => { k = String(k).trim().toUpperCase().slice(0, 12); if (k && KS.indexOf(k) < 0 && Math.round(ecwN_(cs[k])) > 0) KS.push(k); });   // 01-Jan-2027: sizes cut that were not on the slip
    for (const k of KS) {
      const v = Math.round(ecwN_(cs[k])); if (v < 0) return { ok: false, error: 'Negative quantity for ' + k };
      C[k] = v; cut += v;
    }
    if (!cut) return { ok: false, error: 'Enter the pieces cut' };
    const RF = /^(QTY|RATIO|PLIES|LAYLEN|CONS|CONS-RED|CONS-PLAN|ENDBITS|DAMAGE|OVERCUT|EDITED)$/, RR = /^(Qty |Ratio |Plies |Lay length |Cons \+|Cons vs plan|End bits |Cut beyond order)/;
    const flags = s.flags ? s.flags.split(' ').filter(Boolean).filter(f => !EDIT || !RF.test(f)) : [], reasons = s.reasons ? (EDIT ? s.reasons.split(' | ').filter(x => x && !RR.test(x)) : [s.reasons]) : [], need = [];
    /* 01-Jan-2027: a size cut above plies x ratio (marker / ratio changed on the table) is allowed with a reason, flagged RATIO */
    const over = KS.filter(k => C[k] > pa * (s.ratio[k] || 0)).map(k => k + ' ' + C[k] + ' vs ' + (pa * (s.ratio[k] || 0)) + (s.ratio[k] ? '' : ' (size not on slip)'));
    if (pa > s.pp) { if (!String(p.rRat || '').trim()) need.push({ f: 'rRat', t: 'Plies laid ' + pa + ' are more than the slip ' + s.pp + ' - reason needed' }); else { flags.push('PLIES'); reasons.push('Plies ' + pa + ' vs ' + s.pp + ': ' + String(p.rRat).trim()); } }
    if (over.length) { if (!String(p.rRat || '').trim()) need.push({ f: 'rRat', t: 'Size ' + over.join(', ') + ' (plies x ratio) - reason needed (e.g. marker / ratio changed)' }); else { flags.push('RATIO'); reasons.push('Ratio ' + over.join(', ') + ': ' + String(p.rRat).trim()); } }
    if (cut !== s.pcsPlan) { if (!String(p.rQty || '').trim()) need.push({ f: 'rQty', t: 'Pieces cut ' + cut + ' differ from the slip ' + s.pcsPlan + ' - reason needed' }); else { flags.push('QTY'); reasons.push('Qty ' + cut + ' vs ' + s.pcsPlan + ': ' + String(p.rQty).trim()); } }
    const ll = ecwN_(p.ll); if (!(ll > 0)) return { ok: false, error: 'Enter the actual lay length (m)' };
    if (ll > s.ml + (s.alw + cfg.layTolCm) / 100) { if (!String(p.rLl || '').trim()) need.push({ f: 'rLl', t: 'Lay length ' + ll + ' m is above marker ' + s.ml + ' m + ' + s.alw + ' cm + ' + cfg.layTolCm + ' cm - reason needed' }); else { flags.push('LAYLEN'); reasons.push('Lay length ' + ll + ': ' + String(p.rLl).trim()); } }
    const fRet = ecwN_(p.fret), eb = ecwN_(p.eb), dmg = Math.round(ecwN_(p.dmg));
    if (fRet < 0 || eb < 0 || dmg < 0) return { ok: false, error: 'Values cannot be negative' };
    if (fRet + eb > s.fIss) return { ok: false, error: 'Returned fabric + end bits (' + ecwR_(fRet + eb) + ') cannot be more than issued (' + s.fIss + ')' };
    if (p.eb === '' || p.eb == null) return { ok: false, error: 'Weigh / measure the end bits and enter them (0 if none)' };
    const used = s.fIss - fRet, act = ecwR_(used / cut, 4), appr = m.cons || s.appr, v = appr > 0 ? ecwR_((act - appr) / appr * 100, 2) : null;
    /* 01-Jan-2027: impossible consumption is stopped - compared with the slip's own plan (fabric plan / pieces on slip) */
    const planC = s.fPlan > 0 && s.pcsPlan > 0 ? s.fPlan / s.pcsPlan : 0, cr = planC ? act / planC : 1, g = x => String(s.uom).toLowerCase() === 'kg' ? Math.round(x * 1000) + ' g' : ecwR_(x, 3) + ' ' + s.uom;
    if (planC && (cr > 2.5 || cr < 0.4)) return { ok: false, error: 'Consumption ' + g(act) + ' per pc is not possible - plan is ' + g(planC) + ' per pc. Check pieces cut (' + cut + '), plies laid (' + pa + ') and enter the FABRIC RETURNED for plies not laid.', code: 'CONSX' };
    if (planC && cr > 1.15 && !(v != null && v > cfg.consAmber)) { if (!String(p.rCons || '').trim()) need.push({ f: 'rCons', t: 'Consumption ' + g(act) + ' per pc is ' + Math.round((cr - 1) * 100) + '% above the slip plan ' + g(planC) + ' - enter fabric returned or give the reason' }); else { flags.push('CONS-PLAN'); reasons.push('Cons vs plan +' + Math.round((cr - 1) * 100) + '%: ' + String(p.rCons).trim()); } }
    let so = '';
    if (v != null && v > cfg.consAmber) {
      if (!String(p.rCons || '').trim()) need.push({ f: 'rCons', t: 'Consumption ' + act + ' is ' + v + '% above approved ' + appr + ' - reason needed' + (v > cfg.consRed ? ' (and FM / HO sign-off)' : '') });
      else { flags.push(v > cfg.consRed ? 'CONS-RED' : 'CONS'); reasons.push('Cons +' + v + '%: ' + String(p.rCons).trim()); if (v > cfg.consRed) so = 'PENDING'; }
    }
    const ebp = s.fIss > 0 ? eb / s.fIss * 100 : 0;
    if (ebp > cfg.endBitMax) { if (!String(p.rEb || '').trim()) need.push({ f: 'rEb', t: 'End bits ' + ecwR_(ebp, 1) + '% of issued (limit ' + cfg.endBitMax + '%) - reason needed' }); else { flags.push('ENDBITS'); reasons.push('End bits ' + ecwR_(ebp, 1) + '%: ' + String(p.rEb).trim()); } }
    const dp = dmg / (cut + dmg) * 100;
    if (dmg > 0 && !String(p.dmgR || '').trim()) need.push({ f: 'dmgR', t: 'Damage reason needed for ' + dmg + ' pcs' });
    if (dp > cfg.dmgMax) flags.push('DAMAGE');
    const q = ecwUsed_(sl, KEY, s.no), cap = Math.floor((m.oq || 0) * (1 + (m.al || 0) / 100)) + ecwExtraPcs_(ecwReqs_(ss, 3650), KEY);
    if (m.oq && m.open + q.cut + cut > cap && flags.indexOf('OVERCUT-HO') < 0) { flags.push('OVERCUT'); so = 'PENDING'; reasons.push('Cut beyond order + allowance (' + (m.open + q.cut + cut) + ' / ' + cap + ')'); }
    if (need.length) return { ok: false, error: need.map(x => x.t).join(' · '), need: need, code: 'REASON' };
    if (!EDIT) { const late = ecwLate_(s, Date.now()); if (late > 0) flags.push('LATE' + late); } else flags.push('EDITED');
    if (cc.length) { if (flags.indexOf('COLOUR') < 0) flags.push('COLOUR'); reasons.push(cc.join(', ')); }
    const now = new Date(), sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1;
    const upd = { 'Status': 'CLOSED', 'Plies Actual': pa, 'Lay Length Actual (m)': ll, 'Pcs Cut (JSON)': JSON.stringify(C), 'Pcs Cut': cut, 'Fabric Returned': fRet, 'End Bits': eb, 'Damage Pcs': dmg,
      'Damage Reason': String(p.dmgR || '').trim().slice(0, 200), 'Actual Cons / pc': act, 'Approved Cons / pc': appr, 'Cons Var %': v == null ? '' : v, 'Flags': flags.join(' '),
      'Colour': COL, 'Style Key': KEY,
      'Reasons': reasons.join(' | ').slice(0, 1500), 'Closed By': EDIT ? s.cBy : (u.name || u.email), 'Closed At': EDIT ? new Date(s.cAt + '+05:30') : now, 'Sign-off': so };
    if (RL != null) upd['Rolls'] = RL;
    if (EDIT) upd['Remarks'] = ((s.rem ? s.rem + ' | ' : '') + 'Edited ' + ecwIso_(now) + ' by ' + (u.name || u.email)).slice(0, 500);
    Object.keys(upd).forEach(h => sh.getRange(s.row, c(h)).setValue(upd[h]));
    ecwLog_(ss, u, EDIT ? 'edit' : 'return', s.no, JSON.stringify(EDIT ? { old: { plies: s.pa, ll: s.ll, cut: s.cutS, pcs: s.cut, fret: s.fRet, eb: s.eb, dmg: s.dmg, colour: s.colour, rolls: s.rolls }, new: { plies: pa, ll: ll, cut: C, pcs: cut, fret: fRet, eb: eb, dmg: dmg, colour: COL, rolls: RL }, flags: flags } : { plies: pa, cut: cut, act: act, v: v, eb: eb, dmg: dmg, colour: COL, rolls: RL, flags: flags }));
    CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true, no: s.no, cut: cut, act: act, var: v, flags: flags, signoff: so, edit: EDIT };
  } finally { lock.releaseLock(); }
}

function ecwCancel_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const r = String(p.reason || '').trim(); if (r.length < 4) return { ok: false, error: 'Give the reason for cancelling' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = ecwSS_(), sl = ecwSlips_(ss, 0), s = sl.find(x => x.no === String(p.no || '').trim().toUpperCase());
    if (!s || s.status !== 'ISSUED') return { ok: false, error: 'Only an issued (not returned) slip can be cancelled' };
    if (!ecwOp_(u)) return { ok: false, error: ECW_OPMSG, code: 'NOOP' };
    if (!ecwCanSlip_(u, s)) return { ok: false, error: 'This slip belongs to ' + s.unit };
    const sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1;
    sh.getRange(s.row, c('Status')).setValue('CANCELLED'); sh.getRange(s.row, c('Cancel Reason')).setValue(r + ' - ' + (u.name || u.email) + ' ' + ecwIso_(new Date()));
    ecwLog_(ss, u, 'cancel', s.no, r); CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function ecwSignoff_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  if (!ecwIsHo_(u)) return { ok: false, error: 'Sign-off is for the factory manager / HO' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = ecwSS_(), sl = ecwSlips_(ss, 0), s = sl.find(x => x.no === String(p.no || '').trim().toUpperCase());
    if (!s || !/PENDING/.test(s.so)) return { ok: false, error: 'Nothing to sign off on this slip' };
    const ok = p.ok === '1', sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1;
    sh.getRange(s.row, c('Sign-off')).setValue(ok ? 'APPROVED' : 'REJECTED'); sh.getRange(s.row, c('Sign-off By')).setValue((u.name || u.email) + (p.note ? ' - ' + String(p.note).slice(0, 200) : ''));
    sh.getRange(s.row, c('Sign-off At')).setValue(new Date());
    ecwLog_(ss, u, ok ? 'sign-off approve' : 'sign-off reject', s.no, p.note || ''); CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* ---------- correction / over-cut requests: cutting login asks, HO approves ---------- */
function ecwReq_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const sec = ecwOp_(u); if (!sec) return { ok: false, error: 'Requests are sent from the TS9A / TS9B cutting logins' };
  if (p.cid && axSeen_(p.cid)) return { ok: true, duplicate: true };
  const reason = String(p.reason || '').trim(); if (reason.length < 5) return { ok: false, error: 'Write the reason for the request' };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const ss = ecwSS_(), rq = ecwReqs_(ss, 3650), type = String(p.type || '').toUpperCase(); let ref = '', d = {};
    if (type === 'CORR') {
      const s = ecwSlips_(ss, 0).find(x => x.no === String(p.no || '').trim().toUpperCase());
      if (!s) return { ok: false, error: 'Lay slip not found' };
      if (s.unit !== sec) return { ok: false, error: 'This slip belongs to ' + s.unit };
      if (s.status !== 'CLOSED') return { ok: false, error: 'Correction is only for returned (closed) lay slips' };
      if (rq.some(q => q.ref === s.no && q.status === 'PENDING')) return { ok: false, error: 'A correction for ' + s.no + ' is already waiting for HO' };
      let n; try { n = JSON.parse(p.d || '{}'); } catch (e) { return { ok: false, error: 'Bad correction data' }; }
      const pa = Math.round(ecwN_(n.plies)); if (!(pa >= 1 && pa <= s.pp)) return { ok: false, error: 'Plies must be 1 to ' + s.pp };
      const C = {}; let cut = 0;
      const KS2 = Object.keys(s.ratio); Object.keys(n.cut || {}).forEach(k => { if (KS2.indexOf(k) < 0) KS2.push(k); }); for (const k of KS2) { const v = Math.round(ecwN_((n.cut || {})[k])); if (v < 0) return { ok: false, error: 'Size ' + k + ' cannot be negative' }; C[k] = v; cut += v; }
      if (!cut) return { ok: false, error: 'Enter the pieces cut' };
      const ll = ecwN_(n.ll), fIss = n.fiss === '' || n.fiss == null ? s.fIss : ecwN_(n.fiss), fRet = ecwN_(n.fret), eb = ecwN_(n.eb), dmg = Math.round(ecwN_(n.dmg));
      if (!(ll > 0) || !(fIss > 0) || fRet < 0 || eb < 0 || dmg < 0) return { ok: false, error: 'Check lay length, fabric and end bits' };
      if (fRet + eb > fIss) return { ok: false, error: 'Returned + end bits cannot be more than issued' };
      d = { plies: pa, ll: ll, cut: C, pcs: cut, fiss: fIss, fret: fRet, eb: eb, dmg: dmg, dmgR: String(n.dmgR || '').trim().slice(0, 200),
        old: { plies: s.pa, ll: s.ll, cut: s.cutS, pcs: s.cut, fiss: s.fIss, fret: s.fRet, eb: s.eb, dmg: s.dmg, act: s.act, var: s.var } };
      const same = ['plies', 'll', 'pcs', 'fiss', 'fret', 'eb', 'dmg'].every(k => d[k] === d.old[k]) && Object.keys(C).every(k => C[k] === ecwN_(s.cutS[k]));
      if (same) return { ok: false, error: 'Nothing changed - edit the values that are wrong' };
      ref = s.no;
    } else if (type === 'OVERCUT') {
      const st = ecwStyles_(ss), m = st.find(x => x.key === String(p.key || '')); if (!m) return { ok: false, error: 'Style line not found' };
      const pcs = Math.round(ecwN_(p.pcs)); if (!(pcs >= 1)) return { ok: false, error: 'Enter the extra pieces needed' };
      if (rq.some(q => q.ref === m.key && q.type === 'OVERCUT' && q.status === 'PENDING')) return { ok: false, error: 'An over-cut request for this style line is already waiting for HO' };
      d = { pcs: pcs, buyer: m.buyer, style: m.style, colour: m.colour, fabric: m.fabric, cat: m.category, oq: m.oq, al: m.al }; ref = m.key;
    } else return { ok: false, error: 'Unknown request type' };
    const sh = ss.getSheetByName('Requests'), no = 'RQ-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyMMdd-HHmmss') + '-' + sec.slice(-1);
    sh.appendRow([no, new Date(), sec, type, ref, JSON.stringify(d), reason.slice(0, 500), u.name || u.email, 'PENDING', '', '', '']);
    ecwLog_(ss, u, 'request ' + type, ref, reason); CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true, no: no };
  } finally { lock.releaseLock(); }
}
function ecwReqDo_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  if (!ecwIsHo_(u) || ecwOp_(u)) return { ok: false, error: 'Requests are approved by HO / FM only' };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const ss = ecwSS_(), q = ecwReqs_(ss, 3650).find(x => x.no === String(p.no || '').trim());
    if (!q) return { ok: false, error: 'Request not found' };
    if (q.status !== 'PENDING') return { ok: false, error: 'Already ' + q.status.toLowerCase() };
    const ok = p.ok === '1', note = String(p.note || '').trim().slice(0, 300), who = u.name || u.email;
    if (!ok && note.length < 3) return { ok: false, error: 'Write why the request is rejected' };
    if (ok && q.type === 'CORR') {
      const sl = ecwSlips_(ss, 0), s = sl.find(x => x.no === q.ref); if (!s || s.status !== 'CLOSED') return { ok: false, error: 'Lay slip is no longer closed' };
      const d = q.d, used = d.fiss - d.fret, act = ecwR_(used / d.pcs, 4), appr = s.appr, v = appr > 0 ? ecwR_((act - appr) / appr * 100, 2) : null;
      const flags = s.flags.split(' ').filter(Boolean); if (flags.indexOf('CORR') < 0) flags.push('CORR');
      const sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1;
      const upd = { 'Plies Actual': d.plies, 'Lay Length Actual (m)': d.ll, 'Pcs Cut (JSON)': JSON.stringify(d.cut), 'Pcs Cut': d.pcs, 'Fabric Issued': d.fiss, 'Fabric Returned': d.fret, 'End Bits': d.eb,
        'Damage Pcs': d.dmg, 'Damage Reason': d.dmgR, 'Actual Cons / pc': act, 'Cons Var %': v == null ? '' : v, 'Flags': flags.join(' '),
        'Reasons': ((s.reasons ? s.reasons + ' | ' : '') + 'Corrected ' + q.no + ' (' + q.reason + ') approved by ' + who).slice(0, 1500) };
      Object.keys(upd).forEach(h => sh.getRange(s.row, c(h)).setValue(upd[h]));
    }
    const rs = ss.getSheetByName('Requests');
    rs.getRange(q.row, 9, 1, 4).setValues([[ok ? 'APPROVED' : 'REJECTED', who, new Date(), note]]);
    ecwLog_(ss, u, (ok ? 'approve ' : 'reject ') + q.type, q.ref, q.no + ' ' + note + (q.type === 'CORR' ? ' old=' + JSON.stringify(q.d.old) : ''));
    CacheService.getScriptCache().remove('ecw_alarm');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* ---------- 31-Dec-2026: full sync of the TS9 e-Cutmax files (read-only) -> Styles: every buyer / style / colour,
   size-wise order, cut order, cut till date, balance, marker history (cut No., plies, marker, widths, ratio) and planned cuts ---------- */
const ECW_FOLDERS = ['1BBI8NKEpSM1Wv8UZWYAj94GxIV1GCQHk', '1aBNSfLw1zSROTYhBPQdLBM1EbxOLz1w0', '1eKc2efVwWke8RtzN-9LBQOAYc1vQ4Ey_'];
const ECW_MR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => 'M' + n + '!A1:AE300');
function ecwTxt_(v) { return String(v == null ? '' : v).trim(); }
function ecwAfter_(v) { const s = ecwTxt_(v); return s.indexOf(':') > -1 ? s.split(':').slice(1).join(':').trim() : s; }
function ecwD_(v) {   // e-Cutmax cut date: serial number or text like 18-Dec-26
  if (v === '' || v == null) return '';
  if (typeof v === 'number') return Utilities.formatDate(new Date(Math.round((v - 25569) * 864e5)), 'UTC', 'yyyy-MM-dd');
  const d = new Date(String(v).replace(/-(\d\d)$/, '-20$1')); return isNaN(d) ? String(v) : Utilities.formatDate(d, 'Asia/Kolkata', 'yyyy-MM-dd');
}
function ecwParseM_(g) {
  if (!g || g.length < 15) return null;
  const R = (r, c) => (g[r] || [])[c], N = (r, c) => ecwN_(R(r, c));
  const colour = ecwTxt_(R(8, 4)); if (!colour) return null;
  const sizes = []; for (let c = 15; c <= 28; c++) { const s = ecwTxt_(R(7, c)); if (s) sizes.push([s, c]); }
  if (!sizes.length) return null;
  const S = r => { const o = {}; sizes.forEach(([s, c]) => o[s] = N(r, c)); return o; };
  const catTxt = ecwTxt_(R(7, 4)), cutType = ecwTxt_(R(9, 10));
  const category = /after\s*wash/i.test(cutType + catTxt) ? 'After Wash' : /bitt/i.test(cutType + catTxt) ? 'Bitting' : 'Direct Cut';
  const fabric = catTxt.replace(/\((after\s*wash|bitting|direct\s*cut)\)/ig, '').trim() || 'Body';
  const e = { buyer: ecwAfter_(R(3, 2)), style: ecwAfter_(R(4, 2)).replace(/^#\s*/, ''), colour: colour, fabric: fabric, category: category, cutType: cutType,
    sdesc: ecwAfter_(R(7, 8)), subDesc: ecwAfter_(R(8, 8)), tod: ecwTxt_(R(9, 4)), fdesc: ecwTxt_(R(10, 4)) || ecwAfter_(R(10, 2)),
    book: { len: N(5, 5), gsm: N(5, 6), rpt: N(5, 7), w: N(5, 8) }, appr: { len: N(5, 9), gsm: N(5, 10), rpt: N(5, 11), w: N(5, 12) }, act: { len: N(5, 19), gsm: N(5, 21) },
    oqTot: N(5, 13), pm: N(5, 14), toq: N(5, 15), cutTot: N(5, 17), bal: N(5, 18), pmPct: ecwTxt_(R(9, 13)),
    sizes: sizes.map(x => x[0]), oqS: S(8), pmS: S(9), coqS: S(10), cutS: S(12), balS: S(13), cuts: [] };
  for (let r = 15; r < g.length - 2; r += 3) {
    if (ecwN_(R(r, 1)) !== 1) continue;
    const no = ecwTxt_(R(r, 2)), plies = N(r, 4); if (!no || !(plies > 0)) continue;
    const ratio = {}; sizes.forEach(([s, c]) => { const v = N(r, c); if (v) ratio[s] = v; });
    e.cuts.push({ no: no, lot: ecwTxt_(R(r, 3)) || 'Bulk', plies: plies, ml: N(r, 5), alw: N(r, 6), mw: N(r, 7), fw: N(r, 8), bit: N(r, 9), lp: N(r, 10), wp: N(r, 11), rpt: N(r, 12),
      date: ecwD_(R(r, 13)), ratio: ratio, qty: N(r + 2, 3), ways: N(r + 2, 4), ll: N(r + 2, 5), reqM: N(r + 2, 6), reqKg: N(r + 2, 8), start: N(r + 2, 10), end: N(r + 2, 11), note: ecwTxt_(R(r, 30)) });
  }
  return e;
}
function ecwSync(budgetMs, dry, all) {
  const t0 = Date.now(), budget = budgetMs || 300000, cutoff = Date.now() - 120 * 864e5, files = [];
  ECW_FOLDERS.forEach(fid => { let f; try { f = DriveApp.getFolderById(fid); } catch (e) { return; }
    const it = f.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (it.hasNext()) { const x = it.next(); if (x.getLastUpdated().getTime() < cutoff || /^\s*master e-cutmax/i.test(x.getName())) continue; files.push({ id: x.getId(), name: x.getName(), mod: x.getLastUpdated().getTime() }); } });
  files.sort((a, b) => b.mod - a.mod);
  // incremental: a file is read again only when it changed after its last sync (Sheets API allows ~60 reads a minute)
  const known = {}; ecwStyles_(ecwSS_()).forEach(x => { if (x.e && x.e.file) known[x.e.file] = Math.min(known[x.e.file] || 9e15, x.e.mod || 0); });
  const todo = Array.isArray(all) ? files.filter(f => all.indexOf(f.id) > -1) : all ? files : files.filter(f => !(known[f.id] >= f.mod));
  const lines = {}, errs = []; let read = 0, skipped = files.length - todo.length;
  for (let i = 0; i < todo.length; i += 8) {
    if (Date.now() - t0 > budget) break;
    if (i) Utilities.sleep(9000);
    const part = todo.slice(i, i + 8), got = ecmGet_(part.map(f => f.id), ECW_MR);
    part.forEach((f, k) => {
      if (got[k].err) { errs.push(f.name + ': ' + got[k].err); return; } read++;
      ecwFileLines_(f, got[k]).forEach(([key, e]) => { if (!lines[key] || lines[key].mod < e.mod) lines[key] = e; });
    });
  }
  if (dry) { const st0 = ecwStyles_(ecwSS_()), by0 = {}; st0.forEach(x => by0[x.key] = 1); const ks = Object.keys(lines), nw = ks.filter(k => !by0[k]);
    const bc = {}; ks.forEach(k => { const b = lines[k].buyer + ' / ' + lines[k].category; bc[b] = (bc[b] || 0) + 1; });
    return { files: files.length, skipped: skipped, todo: todo.length, read: read, lines: ks.length, match: ks.length - nw.length, newKeys: nw.slice(0, 40), buyers: bc, errs: errs, sample: lines[ks[0]] }; }
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const ss = ecwSS_(), now = new Date(), w = ecwWriteLines_(ss, lines, now), add = w.add, upd = w.upd;
    try { if (!dry) ecwApprFill_(ss, false); } catch (e) {}
    PropertiesService.getScriptProperties().setProperty('ECW_SYNC', JSON.stringify({ at: ecwIso_(now), files: files.length, unchanged: skipped, pending: todo.length - read - errs.length, read: read, lines: Object.keys(lines).length, added: add, updated: upd, errs: errs.slice(0, 10) }));
    ecwLog_(ss, { name: 'e-Cutmax sync' }, 'sync', 'TS9', read + '/' + files.length + ' files, ' + Object.keys(lines).length + ' lines, +' + add + ' new, ' + upd + ' updated' + (errs.length ? ', errors ' + errs.length : ''));
    return { ok: true, files: files.length, unchanged: skipped, pending: todo.length - read - errs.length, read: read, lines: Object.keys(lines).length, added: add, updated: upd, errs: errs };
  } finally { lock.releaseLock(); }
}
/* one e-Cutmax file -> style lines. Two M sheets of the same colour / fabric / cut type (e.g. TOP and BOTTOM of a set)
   are two different lines: the first keeps the plain key, the next ones get the sheet name ("Body_0M · M2") */
function ecwFileLines_(f, grid) {
  const out = [], seen = {};
  ECW_MR.forEach((rg, m) => { const e = ecwParseM_(grid[rg]); if (!e) return;
    e.file = f.id; e.fileName = f.name; e.sheet = 'M' + (m + 1); e.mod = f.mod;
    let key = ecwKey_({ unit: 'TS9', buyer: e.buyer, style: e.style, colour: e.colour, fabric: e.fabric, category: e.category });
    if (seen[key]) { e.fabric = e.fabric + ' · ' + e.sheet; key = ecwKey_({ unit: 'TS9', buyer: e.buyer, style: e.style, colour: e.colour, fabric: e.fabric, category: e.category }); }
    seen[key] = 1; out.push([key, e]); });
  return out;
}
/* 01-Jan-2027: a line with very many cuts keeps EVERY dated cut (no., date, plies, ratio, qty) - only the marker details of old cuts are dropped */
function ecwCompact_(e, now) {
  const c = e.cuts || [], keep = c.slice(-12);
  const cuts = c.slice(0, Math.max(0, c.length - 12)).filter(k => k.date).map(k => ({ no: k.no, date: k.date, plies: k.plies, ratio: k.ratio, qty: k.qty, lot: k.lot })).concat(keep);
  let js = JSON.stringify(Object.assign({}, e, { cuts: cuts, compact: 1, synced: ecwIso_(now) }));
  if (js.length >= 49000) js = JSON.stringify(Object.assign({}, e, { cuts: cuts.filter(k => k.date).map(k => ({ no: k.no, date: k.date, plies: k.plies, ratio: k.ratio, qty: k.qty })), compact: 2, synced: ecwIso_(now) }));
  return js.slice(0, 49900);
}
function ecwWriteLines_(ss, lines, now) {
    const sh = ss.getSheetByName('Styles'), st = ecwStyles_(ss), by = {}; st.forEach(x => by[x.key] = x);
    const add = []; let upd = 0;
    Object.keys(lines).forEach(key => {
      const e = lines[key], ex = by[key], js = JSON.stringify(Object.assign({}, e, { synced: ecwIso_(now) }));
      const al = e.oqTot > 0 ? ecwR_((e.toq - e.oqTot) / e.oqTot * 100, 2) : 3;
      if (ex) {
        // e-Cutmax is the master for order qty, +/- %, cut till date; approved cons is kept when e-Cutmax has none
        const cons = e.appr.gsm > 0 ? e.appr.gsm : ex.cons;   // 01-Jan-2027: approved cons in KG / pc (e-Cutmax 'kg' column), not metres
        if (ex.uom !== 'kg' || String(sh.getRange(ex.row, 8).getValue()) !== 'kg') sh.getRange(ex.row, 8).setValue('kg');
        sh.getRange(ex.row, 9, 1, 6).setValues([[cons || '', e.oqTot || ex.oq || '', al, ex.gsm > 20 ? ex.gsm : '', ex.width || '', e.cutTot]]);
        sh.getRange(ex.row, 19).setValue(js.length < 49000 ? js : ecwCompact_(e, now)); upd++;
      } else add.push([key, 'TS9', e.buyer, e.style, e.colour, e.fabric, e.category, 'kg', e.appr.gsm || '', e.oqTot || '', al, '', '', e.cutTot, 'Y', 'e-Cutmax sync', now, 'e-Cutmax', js.length < 49000 ? js : ecwCompact_(e, now)]);
    });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, ECW.ST_HDR.length).setValues(add);
    return { add: add.length, upd: upd };
}
/* 01-Jan-2027: fresh e-Cutmax data for the line being issued (reads only that one file, ~2 s) */
/* 01-Jan-2027: VG number of the line's e-Cutmax file (from the audit index), for the lay slip issue screen */
/* 02-Jan-2027: one e-Cutmax file can hold more than one VG (1st / 2nd lot) - a VG set per colour line (sheet 'VG') wins over the file's VG */
let ECW_VGM = null, ECW_VGO = null;
function ecwVgO_() { if (ECW_VGO) return ECW_VGO; ECW_VGO = {}; try { const sh = ecwSS_().getSheetByName('VG'); if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(r => { if (r[0] && String(r[1]).trim()) ECW_VGO[String(r[0])] = String(r[1]).trim(); }); } catch (e) {} return ECW_VGO; }
function ecwVgOf_(file, key) { if (key && ecwVgO_()[key]) return ECW_VGO[key]; if (!file) return ''; if (!ECW_VGM) { try { ECW_VGM = ecwVgMap_(); } catch (e) { ECW_VGM = {}; } } return ECW_VGM[file] || ''; }
function ecwVgSet_(ss, u, key, vg) {
  let sh = ss.getSheetByName('VG'); if (!sh) { sh = ss.insertSheet('VG'); sh.getRange(1, 1, 1, 4).setValues([['Style Key', 'VG No.', 'Set By', 'Set At']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  const n = sh.getLastRow(), keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [], i = keys.indexOf(key), row = [key, vg, u.name || u.email || '', ecwIso_(new Date())];
  if (i > -1) sh.getRange(i + 2, 1, 1, 4).setValues([row]); else sh.getRange(n + 1, 1, 1, 4).setValues([row]);
  ECW_VGO = null; CacheService.getScriptCache().remove('ecw_meta'); ecwLog_(ss, u, 'vg', key, vg);
}
function ecwVg_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const key = String(p.key || '').trim(), vg = String(p.vg || '').replace(/\s+/g, '').slice(0, 40);
  if (!key) return { ok: false, error: 'Choose the colour line' }; if (vg && !/^[0-9]{4,6}(\/[0-9]{4,6})*$/.test(vg)) return { ok: false, error: 'VG No. must be numbers, e.g. 28023 or 27999/28023' };
  const ss = ecwSS_(), m = ecwStyles_(ss).find(x => x.key === key); if (!m) return { ok: false, error: 'Style line not found' };
  const all = ecwStyles_(ss).filter(x => x.unit === m.unit && x.buyer === m.buyer && x.style === m.style && x.colour === m.colour).map(x => x.key);   // every fabric / cut type of that colour
  const lock = LockService.getScriptLock(); lock.waitLock(20000); try { all.forEach(k => ecwVgSet_(ss, u, k, vg)); } finally { lock.releaseLock(); }
  return { ok: true, key: key, keys: all, vg: vg || ecwVgOf_(m.e && m.e.file, '') };
}
/* one-off 02-Jan-2027: 5193 SUMMER-27 2nd lot (cutting sheet of 02-Jan) is VG 28023 - the e-Cutmax files say 27999 */
function ecwVgSeed1() {
  const ss = ecwSS_(), u = { name: 'HO (cutting sheet 02-Jan)' }, st = ecwStyles_(ss), out = [];
  st.forEach(x => { if (x.buyer === 'AEO' && (x.style === '5193 SUM' && /CW16 BLUE/.test(x.colour) || x.style === '5193 SUMMER' && /(CW24 OLIVE|CW6 NAVY)/.test(x.colour))) { ecwVgSet_(ss, u, x.key, '28023'); out.push(x.key); } });
  console.log(out.length + ' lines set to VG 28023:\n' + out.join('\n')); return out;
}
function ecwSlim_(x) {
  if (!x.e) return x; x.vg = ecwVgOf_(x.e.file, x.key); const c = x.e.cuts || [], done = c.filter(k => k.date), plan = c.filter(k => !k.date);
  x.e = { sizes: x.e.sizes, oqS: x.e.oqS, coqS: x.e.coqS, cutS: x.e.cutS, balS: x.e.balS, pmPct: x.e.pmPct, toq: x.e.toq, cutTot: x.e.cutTot, sdesc: x.e.sdesc, subDesc: x.e.subDesc, tod: x.e.tod, fdesc: x.e.fdesc,
    book: x.e.book, appr: x.e.appr, act: x.e.act, cutType: x.e.cutType, fileName: x.e.fileName, file: x.e.file, sheet: x.e.sheet, synced: x.e.synced, nCuts: done.length,
    last: done.slice(-3), plan: plan, maxNo: c.reduce((a, k) => Math.max(a, ecwN_(k.no)), 0), lastEnd: c.reduce((a, k) => Math.max(a, ecwN_(k.end)), 0) };
  return x;
}
function ecwLine_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const ss = ecwSS_(), m = ecwStyles_(ss).find(x => x.key === String(p.key || ''));
  if (!m || !m.e || !m.e.file) return { ok: true, styles: [] };
  const f = { id: m.e.file, name: m.e.fileName }; try { const d = DriveApp.getFileById(f.id); f.name = d.getName(); f.mod = d.getLastUpdated().getTime(); } catch (e) { return { ok: false, error: 'e-Cutmax file not reachable' }; }
  const got = ecmGet_([f.id], ECW_MR)[0]; if (got.err) return { ok: false, error: got.err };
  const lines = {}; ecwFileLines_(f, got).forEach(([k, e]) => lines[k] = e);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { ecwWriteLines_(ss, lines, new Date()); } finally { lock.releaseLock(); }
  const rqAll = ecwReqs_(ss, 3650), st = ecwStyles_(ss).filter(x => x.e && x.e.file === f.id).map(ecwSlim_);
  st.forEach(x => { const e = ecwExtraPcs_(rqAll, x.key); if (e) x.extra = e; });
  return { ok: true, styles: st, at: ecwIso_(new Date()) };
}
function ecwSyncNow_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  return ecwSync(240000);
}
function ecwSyncTrigger() { return ecwSync(300000); }   // time trigger (every 30 min): reads the e-Cutmax files, writes only the e-Cutmax Web DB
/* ---------- 01-Jan-2027: Command Center feed (display only, like the TS9 TV): lay slips issued / returned / late, no login ---------- */
function ecwFeed_(p) {
  const days = Math.max(1, Math.min(31, Math.round(+p.days || 1))), ck = 'ecw_feed2_' + days, c = CacheService.getScriptCache(), hit = c.get(ck);
  if (hit) return JSON.parse(hit);
  const out = { ok: true, days: days, at: ecwIso_(new Date()), slips: [], reqs: 0 };
  try {
    const id = PropertiesService.getScriptProperties().getProperty('ECW_SS'); if (!id) return out;
    const ss = SpreadsheetApp.openById(id), now = Date.now(), from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - (days - 1));
    ecwSlips_(ss, days + 2).forEach(s => {
      const t = new Date(s.at + '+05:30').getTime(), ct = s.cAt ? new Date(s.cAt + '+05:30').getTime() : 0;
      if (!(s.status === 'ISSUED' || t >= from.getTime() || ct >= from.getTime())) return;
      out.slips.push({ no: s.no, sec: s.unit, st: s.status, tb: s.table, cat: s.category, buyer: s.buyer, style: s.style, colour: s.colour, fabric: s.fabric, uom: s.uom,
        cutNo: (s.x || {}).cutNo || '', marker: s.marker, ml: s.ml, pp: s.pp, pcs: s.pcsPlan, fPlan: s.fPlan, fIss: s.fIss, by: s.by, at: s.at, due: s.due,
        late: s.status === 'ISSUED' ? Math.max(0, ecwLate_(s, now)) : 0, retLate: s.status === 'CLOSED' && ct && s.due ? Math.max(0, Math.round((ct - new Date(s.due + '+05:30').getTime()) / 60000)) : 0,
        pa: s.pa, cut: s.cut, fRet: s.fRet, eb: s.eb, dmg: s.dmg, act: s.act, appr: s.appr, v: s.var, flags: s.flags, so: s.so, cBy: s.cBy, cAt: s.cAt, cancel: s.cancel, prints: s.prints,
        alw: s.alw, ratio: s.ratio, cutS: s.cutS, rolls: s.rolls, gsmA: s.gsmA, widA: s.widA, ll: s.ll, dmgR: s.dmgR, reasons: s.reasons, soBy: s.soBy, soAt: s.soAt, rem: s.rem, x: s.x });
    });
    out.reqs = ecwReqs_(ss, 7).filter(q => q.status === 'PENDING').length;
  } catch (e) { out.error = String(e.message || e); }
  const js = JSON.stringify(out); if (js.length < 95000) c.put(ck, js, 30); return out;
}
function ecwPrinted_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const ss = ecwSS_(), sl = ecwSlips_(ss, 0), s = sl.find(x => x.no === String(p.no || '').trim().toUpperCase()); if (!s) return { ok: false };
  ss.getSheetByName('Slips').getRange(s.row, ECW.SL_HDR.indexOf('Prints') + 1).setValue(s.prints + 1);
  if (s.prints >= 1) ecwLog_(ss, u, 'reprint', s.no, 'print ' + (s.prints + 1));
  return { ok: true, prints: s.prints + 1 };
}

/* ---------- one-time import of the TS9 style lines from the e-Cutmax sheets (run from the editor) ---------- */
function ecwSeedTs9() {
  const ss = ecwSS_(), have = {}; ecwStyles_(ss).forEach(x => have[x.key] = 1);
  const d1 = Utilities.formatDate(new Date(Date.now() - 75 * 864e5), 'Asia/Kolkata', 'yyyy-MM-dd'), d2 = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  const f = ecmDayFeed_({ d1: d1, d2: d2 }); const L = {};
  (f.rows || []).forEach(r => {
    if (r.u !== 'TS9' || !r.style) return;
    const cat = /after\s*wash/i.test(r.cat) ? 'After Wash' : /bitt/i.test(r.cat) ? 'Bitting' : 'Direct Cut';
    const fabric = String(r.cat || '').replace(/\((after\s*wash|bitting|direct\s*cut)\)/ig, '').trim() || 'Body';
    const o = { unit: 'TS9', buyer: r.buyer || '-', style: String(r.style).replace(/^#\s*/, ''), colour: String(r.col || '-').trim(), fabric: fabric, category: cat };
    const k = ecwKey_(o), x = L[k] || (L[k] = Object.assign(o, { cons: 0, oq: 0, cum: 0, d: '' }));
    if (r.d >= x.d) { x.d = r.d; if (r.ag > 0) x.cons = r.ag; if (r.toq > 0) x.oq = r.toq; if (r.cumCut > 0) x.cum = r.cumCut; x.uom = /kg/i.test(r.uom) ? 'kg' : 'm'; }
  });
  const add = Object.keys(L).filter(k => !have[k]).map(k => { const x = L[k];
    return [k, 'TS9', x.buyer, x.style, x.colour, x.fabric, x.category, x.uom || 'm', x.cons || '', x.oq || '', 3, '', '', x.cum || 0, 'Y', 'import', new Date(), 'e-Cutmax']; });
  if (add.length) { const sh = ss.getSheetByName('Styles'); sh.getRange(sh.getLastRow() + 1, 1, add.length, ECW.ST_HDR.length).setValues(add); }
  ecwLog_(ss, { name: 'import' }, 'seed', 'TS9', add.length + ' style lines from e-Cutmax');
  Logger.log('DB ' + ss.getUrl() + ' | imported ' + add.length + ' TS9 style lines (of ' + Object.keys(L).length + ')');
}

/* ---------- 01-Jan-2027: PRODUCTION REPORT - TS9 cutting from the e-Cutmax files (cut rows of the M sheets, read-only),
   VG / style / colour / size wise for any date or date range. sync=1 first pulls the e-Cutmax files changed since the last sync ---------- */
/* ---------- 01-Jan-2027: lays made in the OLD e-Cutmax Google Sheet format (cut row with a date from the web go-live day) that have
   no web lay slip are brought into the web program as RETURNED slips "<section>-EC-nnnnn" (flag OLD-SHEET), so no cutting is missed.
   A cut row matches a web slip by style line + cut No. (or same day + same plies). Section = the section that issued web slips of that style,
   else 'TS9' (HO sees it, section logins do not). Reads only the web copy of the e-Cutmax data - the factory sheets are never touched. ---------- */
function ecwImportOld_(ss, dry) {
  const cfg = ecwCfg_(ss), GL = /^\d{4}-\d\d-\d\d$/.test(String(cfg.webFrom || '')) ? String(cfg.webFrom) : '2027-01-01';
  const st = ecwStyles_(ss), sl = ecwSlips_(ss, 0), out = [];
  const have = {}, secOf = {};
  sl.forEach(x => { if (x.status === 'CANCELLED') return; const cn = String((x.x || {}).cutNo || '').trim();
    if (cn) have[x.key + '#' + cn] = 1; if (!/-EC-/.test(x.no)) { have[x.key + '@' + String(x.at).slice(0, 10)] = 1; if (x.cAt) have[x.key + '@' + String(x.cAt).slice(0, 10)] = 1; }   // the line used web slips that day -> its sheet rows are those slips
    if (/-EC-/.test(x.no)) have[x.key + '#' + String((x.x || {}).cutNo || '')] = 1;
    if (/^TS9[AB]$/.test(x.unit)) { const k = x.buyer + '|' + x.style; (secOf[k] = secOf[k] || {})[x.unit] = ((secOf[k] || {})[x.unit] || 0) + 1; } });
  st.forEach(m => { const e = m.e; if (!e || !e.cuts || String(m.unit).indexOf('TS9') !== 0) return;
    e.cuts.forEach(k => { if (!k.date || !/^\d{4}-\d\d-\d\d$/.test(k.date) || k.date < GL) return;
      const cn = String(k.no || '').trim(); if (!cn || have[m.key + '#' + cn] || have[m.key + '@' + k.date]) return;
      const C = {}; let q = 0; Object.keys(k.ratio || {}).forEach(z => { const v = Math.round(ecwN_(k.ratio[z]) * ecwN_(k.plies)); if (v) { C[z] = v; q += v; } });
      if (!q && ecwN_(k.qty) > 0) { q = Math.round(ecwN_(k.qty)); C['(no size)'] = q; } if (!q) return;
      const so = secOf[m.buyer + '|' + m.style] || {}, sec = (so.TS9A || 0) >= (so.TS9B || 0) ? (so.TS9A ? 'TS9A' : (so.TS9B ? 'TS9B' : 'TS9')) : 'TS9B';
      out.push({ m: m, e: e, k: k, C: C, q: q, sec: sec }); have[m.key + '#' + cn] = 1; }); });
  if (dry || !out.length) return out.map(o => o.sec + ' · ' + o.m.style + ' · ' + o.m.colour + ' · ' + o.m.category + ' · cut ' + o.k.no + ' · ' + o.k.date + ' · ' + o.q + ' pcs');
  const sh = ss.getSheetByName('Slips'), last = sh.getLastRow(), nos = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [], seq = {};
  const rows = out.map(o => {
    const pre = o.sec + '-EC-'; if (seq[pre] == null) seq[pre] = nos.reduce((a, v) => v.indexOf(pre) === 0 ? Math.max(a, +v.slice(pre.length) || 0) : a, 0);
    const no = pre + ('00000' + (++seq[pre])).slice(-5), k = o.k, m = o.m, d = new Date(k.date + 'T12:00:00+05:30'), ll = ecwN_(k.ll) || (ecwN_(k.ml) + ecwN_(k.alw) / 100);
    let fab = ecwN_(k.reqKg) || (ecwN_(k.bit) * ecwN_(k.plies)); const ref = m.cons || ecwN_((o.e.act || {}).gsm);
    if (fab && o.q && ref && (fab / o.q > ref * 2.5 || fab / o.q < ref * 0.4)) fab = 0;   // sheet row with pieces typed in the ratio (1 ply) - no real fabric figure
    const act = fab && o.q ? ecwR_(fab / o.q, 4) : '', v = act && m.cons ? ecwR_((act - m.cons) / m.cons * 100, 2) : '';
    const x = JSON.stringify({ cutNo: String(k.no), layType: k.lot || 'Bulk', mWidth: k.mw || '', fWidth: k.fw || '', bitWt: k.bit || '', reqKg: k.reqKg ? ecwR_(k.reqKg, 2) : '', reqM: k.reqM ? ecwR_(k.reqM, 2) : '', layLen: ll ? ecwR_(ll, 3) : '', src: 'e-Cutmax sheet' });
    return [no, o.sec, 'CLOSED', 'old sheet', m.category, m.buyer, m.style, m.colour, m.fabric, 'kg', m.key, String(k.no), ecwN_(k.ml), ecwN_(k.alw), JSON.stringify(k.ratio || {}), Object.keys(k.ratio || {}).reduce((a, z) => a + ecwN_(k.ratio[z]), 0),
      ecwN_(k.plies), o.q, fab ? ecwR_(fab, 2) : '', fab ? ecwR_(fab, 2) : '', '', '', '', 'e-Cutmax sheet', d, d, ecwN_(k.plies), ll || '', JSON.stringify(o.C), o.q, 0, '', 0, '', act, m.cons || '', v,
      'OLD-SHEET', 'Lay made in the old e-Cutmax sheet format - no web lay slip', 'e-Cutmax sheet', d, '', '', '', '', ('Imported from ' + (o.e.fileName || '') + ' ' + (o.e.sheet || '') + ' cut ' + k.no).slice(0, 300), 0, x];
  });
  sh.getRange(last + 1, 1, rows.length, ECW.SL_HDR.length).setValues(rows);
  ecwLog_(ss, { name: 'e-Cutmax sheet import' }, 'import', rows.length + ' lays', rows.map(r => r[0] + ' ' + r[6] + ' ' + r[7] + ' cut ' + r[11]).join(', ').slice(0, 3900));
  CacheService.getScriptCache().remove('ecw_alarm');
  return rows.map(r => r[0] + ' · ' + r[6] + ' · ' + r[7] + ' · cut ' + r[11] + ' · ' + r[29] + ' pcs');
}
/* 01-Jan-2027 one-off: TS9B-LS-00001 was already in kg (80 plies x 1.05 bit wt = 84) and was converted twice; imported old-sheet lays
   whose fabric figure is impossible (pieces typed in the ratio, 1 ply) get no fabric / cons. Old values go to the Log. */
function ecwFixCons1() {
  const ss = ecwSS_(), sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1, st = ecwStyles_(ss), out = [];
  ecwSlips_(ss, 0).forEach(s => {
    const m = st.find(y => y.key === s.key) || {}, set = {};
    if (s.no === 'TS9B-LS-00001' && Math.abs(s.fIss - 23.21) < 0.05) { const act = ecwR_(84 / s.cut, 4), ap = m.cons || s.appr; Object.assign(set, { 'Fabric Plan': 84, 'Fabric Issued': 84, 'Actual Cons / pc': act, 'Cons Var %': ap ? ecwR_((act - ap) / ap * 100, 2) : '' }); }
    if (/-EC-/.test(s.no) && s.act > 0) { const ref = m.cons || ecwN_(((m.e || {}).act || {}).gsm); if (ref && (s.act > ref * 2.5 || s.act < ref * 0.4)) Object.assign(set, { 'Fabric Plan': '', 'Fabric Issued': '', 'Actual Cons / pc': '', 'Cons Var %': '' }); }
    if (!Object.keys(set).length) return;
    Object.keys(set).forEach(h => sh.getRange(s.row, c(h)).setValue(set[h]));
    ecwLog_(ss, { name: 'cons fix' }, 'fix', s.no, JSON.stringify({ old: { fPlan: s.fPlan, fIss: s.fIss, act: s.act, v: s.var }, set: set })); out.push(s.no + ' ' + JSON.stringify(set));
  });
  console.log(out.length + ' fixed:\n' + out.join('\n')); return out;
}
/* 01-Jan-2027 one-off (after HO review): return entries fixed from the slips' own figures. Old values go to the Log. */
function ecwFixCons2() {
  const ss = ecwSS_(), sh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1, st = ecwStyles_(ss), out = [], now = ecwIso_(new Date());
  const F = {
    'TS9B-LS-00011': { pa: 143, fRet: (300 - 143) * 2.18, why: 'pieces 858 = 143 plies x ratio - plies laid 143, 157 plies x 2.18 kg returned' },
    'TS9A-LS-00013': { fRet: (80 - 53) * 1.87, why: '27 plies not laid x 1.87 kg returned' },
    'TS9B-LS-00010': { fRet: (80 - 50) * 1.82, why: '30 plies not laid x 1.82 kg returned' },
    'TS9B-LS-00014': { cut: { M: 56, L: 112, XL: 112, XXL: 56 }, fRet: (80 - 56) * 1.84, why: 'ratio (2,2,1,1) was typed as pieces - pieces = 56 plies x ratio; 24 plies x 1.84 kg returned' },
    'TS9A-LS-00011': { uom: 'm', fRet: 9 * 4.03, why: 'metre fabric; 9 plies not laid x 4.03 m returned' },
    'TS9A-LS-00005': { uom: 'm', why: 'polyester fabric in metres (kg label was wrong)' }, 'TS9A-LS-00007': { uom: 'm', why: 'polyester fabric in metres' },
    'TS9A-LS-00010': { uom: 'm', why: 'polyester fabric in metres' }, 'TS9A-LS-00014': { uom: 'm', why: 'polyester fabric in metres' }
  };
  ecwSlips_(ss, 0).forEach(s => {
    const f = F[s.no]; if (!f) return; if (/HO fix 01-Jan/.test(s.rem)) return;   // run once
    const m = st.find(y => y.key === s.key) || {}, set = {};
    if (f.uom) { set['UOM'] = f.uom; if (s.x && s.x.reqKg && f.uom === 'm') { const x = Object.assign({}, s.x); delete x.reqKg; set['Lay Sheet (JSON)'] = JSON.stringify(x); } }
    if (s.status === 'CLOSED') {
      const pa = f.pa || s.pa, C = f.cut || s.cutS, cut = Object.keys(C).reduce((a, k) => a + ecwN_(C[k]), 0), fRet = f.fRet != null ? ecwR_(f.fRet, 2) : s.fRet;
      const act = cut ? ecwR_((s.fIss - fRet) / cut, 4) : '', ap = (f.uom || s.uom) === 'm' ? 0 : (m.cons || s.appr), v = act && ap ? ecwR_((act - ap) / ap * 100, 2) : '';
      Object.assign(set, { 'Plies Actual': pa, 'Pcs Cut (JSON)': JSON.stringify(C), 'Pcs Cut': cut, 'Fabric Returned': fRet, 'Actual Cons / pc': act, 'Cons Var %': v });
      set['Flags'] = (s.flags || '').split(' ').filter(x => x && !/^(CONS|CONS-RED|CONS-PLAN|QTY)$/.test(x)).concat(['CORRECTED']).join(' ');
    }
    set['Remarks'] = ((s.rem ? s.rem + ' | ' : '') + 'HO fix 01-Jan: ' + f.why).slice(0, 500);
    Object.keys(set).forEach(h => sh.getRange(s.row, c(h)).setValue(set[h]));
    ecwLog_(ss, { name: 'HO cons fix' }, 'fix', s.no, JSON.stringify({ old: { uom: s.uom, pa: s.pa, cut: s.cutS, pcs: s.cut, fRet: s.fRet, act: s.act, v: s.var, flags: s.flags }, set: set }));
    out.push(s.no + ': ' + f.why + (set['Actual Cons / pc'] ? ' -> cons ' + ((f.uom || s.uom) === 'm' ? set['Actual Cons / pc'] + ' m' : Math.round(set['Actual Cons / pc'] * 1000) + ' g') : ''));
  });
  CacheService.getScriptCache().remove('ecw_alarm');
  console.log(out.length + ' corrected:\n' + out.join('\n')); return out;
}
/* 02-Jan-2027: approved consumption missing in the web -> taken from the FCR (F2) of the same e-Cutmax file (approved GROSS kg / pc), per colour +
   fabric + cut type. After Wash lines lay washed bitting panels, so their approved = the Bitting approved of the same colour when the FCR has only a
   token After Wash value. Only EMPTY approved cons is filled - values already entered are never changed. Reads the audit index (Drive JSON) only. */
function ecwApprFill_(ss, dry) {
  ss = ss || ecwSS_(); const ix = ecmLoadIndex_(), sh = ss.getSheetByName('Styles'), st = ecwStyles_(ss), out = [], none = [];
  const N = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), T = c => /bitt/i.test(c) ? 'Bitting' : /after/i.test(c) ? 'After Wash' : 'Direct Cut';
  const M = {}; Object.keys(ix.files || {}).forEach(fid => (ix.files[fid].cats || []).forEach(c => { const fab = String(c.cat || '').replace(/\((after\s*wash|bitting|direct\s*cut)\)/ig, '').trim(); M[fid + '|' + N(c.col) + '|' + N(fab) + '|' + T(c.cat)] = c; }));
  st.forEach(x => {
    if (String(x.unit).indexOf('TS9') !== 0 || x.cons > 0 || !x.e || !x.e.file) return;
    const k = x.e.file + '|' + N(x.colour) + '|' + N(x.fabric) + '|', c = M[k + x.category], b = M[k + 'Bitting'];
    let v = c && ecwN_(c.ag) > 0 ? ecwN_(c.ag) : 0, how = 'FCR approved gross';
    if (x.category === 'After Wash' && b && ecwN_(b.ag) > 0 && (!v || v < ecwN_(b.ag) * 0.3)) { v = ecwN_(b.ag); how = 'FCR approved gross of the Bitting line (after wash lays the washed panels)'; }
    if (!(v > 0)) { none.push(x.buyer + ' ' + x.style + ' · ' + x.colour + ' · ' + x.category); return; }
    out.push({ row: x.row, key: x.key, v: ecwR_(v, 4), how: how, t: x.style + ' · ' + x.colour + ' · ' + x.category + ' = ' + Math.round(v * 1000) + ' g' });
  });
  if (!dry && out.length) { const now = ecwIso_(new Date());
    out.forEach(o => { sh.getRange(o.row, 9).setValue(o.v); sh.getRange(o.row, 16, 1, 2).setValues([['FCR approved cons', now]]); });
    ecwLog_(ss, { name: 'approved cons from FCR' }, 'appr', out.length + ' lines', out.map(o => o.t).join('; ').slice(0, 3900));
    /* lay slips of those lines that were issued with no approved cons get it now (cons var recalculated, NO-CONS flag removed) */
    const V = {}; out.forEach(o => V[o.key] = o.v); const ssh = ss.getSheetByName('Slips'), c = h => ECW.SL_HDR.indexOf(h) + 1; let ns = 0;
    ecwSlips_(ss, 0).forEach(sl => { const v = V[sl.key]; if (!v || sl.appr > 0 || String(sl.uom).toLowerCase() !== 'kg' || sl.status === 'CANCELLED') return;
      const va = sl.status === 'CLOSED' && sl.act > 0 ? ecwR_((sl.act - v) / v * 100, 2) : '', fl = (sl.flags || '').split(' ').filter(z => z && z !== 'NO-CONS').join(' ');
      ssh.getRange(sl.row, c('Approved Cons / pc')).setValue(v); ssh.getRange(sl.row, c('Cons Var %')).setValue(va); ssh.getRange(sl.row, c('Flags')).setValue(fl); ns++; });
    if (ns) { ecwLog_(ss, { name: 'approved cons from FCR' }, 'appr-slips', ns + ' slips', ''); CacheService.getScriptCache().remove('ecw_alarm'); } }
  return { filled: out.map(o => o.t + (o.how.indexOf('Bitting') > 0 ? ' (from bitting)' : '')), stillMissing: none };
}
function ecwApprFillDry() { const r = ecwApprFill_(null, true); console.log(r.filled.length + ' can be filled:\n' + r.filled.join('\n') + '\n\n' + r.stillMissing.length + ' still missing (no approved cons in the FCR):\n' + r.stillMissing.join('\n')); return r; }
function ecwApprFill() { const lock = LockService.getScriptLock(); lock.waitLock(30000); try { const r = ecwApprFill_(null, false); console.log(r.filled.length + ' filled. ' + r.stillMissing.length + ' still missing in FCR too:\n' + r.stillMissing.join('\n')); return r; } finally { lock.releaseLock(); } }
function ecwImportOldDry() { const r = ecwImportOld_(ecwSS_(), true); console.log(r.length + ' old-sheet lays to bring in:\n' + r.join('\n')); return r; }
function ecwImportOld() { const lock = LockService.getScriptLock(); lock.waitLock(30000); try { const r = ecwImportOld_(ecwSS_(), false); console.log(r.length + ' imported:\n' + r.join('\n')); return r; } finally { lock.releaseLock(); } }
function ecwVgMap_() {
  const c = CacheService.getScriptCache(), h = c.get('ecw_vgmap'); if (h) { try { return JSON.parse(h); } catch (e) {} }
  const ix = ecmLoadIndex_(), m = {}; Object.keys(ix.files || {}).forEach(id => { const v = ix.files[id]; if (v && v.vg) m[id] = String(v.vg).trim(); });
  try { c.put('ecw_vgmap', JSON.stringify(m), 900); } catch (e) {}
  return m;
}
function ecwProd_(p) {
  const u = ecwUser_(p); if (!u) return { ok: false, error: 'signin' };
  const re = /^\d{4}-\d\d-\d\d$/, today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  let from = re.test(String(p.from)) ? String(p.from) : today, to = re.test(String(p.to)) ? String(p.to) : from; if (to < from) { const t = from; from = to; to = t; }
  const props = PropertiesService.getScriptProperties(); let last = {}; try { last = JSON.parse(props.getProperty('ECW_SYNC') || '{}'); } catch (e) {}
  let sy = null;
  if (String(p.sync) === '1') {
    const age = last.at ? Date.now() - new Date(last.at + '+05:30').getTime() : 9e9;
    if (age > 3 * 60000 || ecwN_(last.pending) > 0 || String(p.force) === '1') { try { sy = ecwSync(20000); } catch (e) { sy = { ok: false, error: String(e && e.message || e) }; } try { last = JSON.parse(props.getProperty('ECW_SYNC') || '{}'); } catch (e) {}
      try { const lk = LockService.getScriptLock(); if (lk.tryLock(15000)) { try { const im = ecwImportOld_(ecwSS_(), false); if (sy) sy.imported = im.length; } finally { lk.releaseLock(); } } } catch (e) {} }
    else sy = { ok: true, fresh: true };
  }
  /* 01-Jan-2027: from the day the web lay slips started (Config webFrom, default 2027-01-01) a lay counts as CUT only when its lay slip is RETURNED
     (actual pcs, on the return date). Issued slips still on the table are shown separately and are not counted. Before that day the e-Cutmax cut rows count. */
  const ss = ecwSS_(), cfg = ecwCfg_(ss), GL = re.test(String(cfg.webFrom || '')) ? String(cfg.webFrom) : '2027-01-01';
  /* 01-Jan-2027: TS9A / TS9B logins see only their own section's lay slips; HO / TS9 logins choose the section (sec) or see all.
     e-Cutmax rows before the go-live day have no section - they show only in the all-sections view */
  const mySec = ecwOp_(u) || (/^TS9[AB]$/.test(String(p.sec || '').toUpperCase()) ? String(p.sec).toUpperCase() : ''), ALLV = !mySec;
  const st = ecwStyles_(ss), vg = ecwVgMap_(), lines = [], bad = [], byKey = {}, sl = ecwSlips_(ss, 0), SK = {}; st.forEach(y => SK[y.key] = y);
  const mk = (x, e) => ({ key: x.key, vg: ecwVgOf_(e && e.file, x.key) || (e && vg[e.file]) || '', buyer: x.buyer, style: x.style, colour: x.colour, fabric: x.fabric, cat: x.category, sizes: (e && e.sizes) || Object.keys(x.ratio || {}), S: {}, pcs: 0, plies: 0, lays: 0, d: {},
    oq: (e && e.oqTot) || x.oq || 0, toq: (e && e.toq) || (x.oq ? Math.floor(x.oq * (1 + (x.al || 0) / 100)) : 0), oqS: (e && e.oqS) || {}, coqS: (e && e.coqS) || {}, cutTot: 0, last: '', file: (e && e.fileName) || 'web lay slips', sheet: (e && e.sheet) || '',
    src: e ? 'e-Cutmax' : 'web lay slip', part: false, open: 0, openN: 0, ePlan: 0 });
  st.forEach(x => {
    const e = x.e; if (!e || !e.cuts || String(x.unit).indexOf('TS9') !== 0) return;
    const L = mk(x, e); let minNo = 9e9, sumAll = 0;
    e.cuts.forEach(k => { const no = ecwN_(k.no); if (no && no < minNo) minNo = no;
      if (k.date && !re.test(k.date)) { bad.push({ style: x.style, colour: x.colour, cat: x.category, no: k.no, date: k.date, file: e.fileName }); return; }
      if (!k.date) return;
      let q = 0; const add = {}; Object.keys(k.ratio || {}).forEach(z => { const v = Math.round(ecwN_(k.ratio[z]) * ecwN_(k.plies)); if (v) { add[z] = v; q += v; } });
      if (!q && ecwN_(k.qty) > 0) { q = Math.round(ecwN_(k.qty)); add['(no size)'] = q; }
      sumAll += q; if (!q) return;
      if (k.date >= GL) { if (ALLV && k.date >= from && k.date <= to) L.ePlan += q; return; }
      L.cutTot += q; if (k.date > L.last) L.last = k.date;   // before go-live the e-Cutmax cut row is the cut
      if (!ALLV || k.date < from || k.date > to) return;
      Object.keys(add).forEach(z => L.S[z] = (L.S[z] || 0) + add[z]); L.pcs += q; L.plies += ecwN_(k.plies); L.lays++; L.d[k.date] = (L.d[k.date] || 0) + q; });
    L.part = !e.compact && minNo > 1 && minNo < 9e9 && e.cuts.length >= 40 && sumAll < (e.cutTot || 0);
    byKey[x.key] = L;
  });
  sl.forEach(s => {
    if (s.status !== 'CLOSED' && s.status !== 'ISSUED') return;
    const mine = ALLV || s.unit === mySec; if (!mine && (s.status !== 'CLOSED' || !byKey[s.key])) return;   // other section: only adds to the line's cut till date
    let L = byKey[s.key]; if (!L) { const m = SK[s.key] || s; L = byKey[s.key] = mk(Object.assign({}, m, { ratio: s.ratio }), m.e || null); if (!L.vg && m.e) L.vg = vg[m.e.file] || ''; }
    if (s.status === 'ISSUED') { const di = String(s.at || '').slice(0, 10); if (di <= to) { L.open += s.pcsPlan; L.openN++; } return; }
    const d = String(s.cAt || s.at || '').slice(0, 10); if (!re.test(d)) return;
    L.cutTot += s.cut; if (d > L.last) L.last = d;
    if (!mine || d < from || d > to) return;
    Object.keys(s.cutS || {}).forEach(z => { const v = Math.round(ecwN_(s.cutS[z])); if (v) L.S[z] = (L.S[z] || 0) + v; }); L.pcs += s.cut; L.plies += s.pa; L.lays++; L.d[d] = (L.d[d] || 0) + s.cut;
  });
  Object.keys(byKey).forEach(k => { const L = byKey[k]; if (L.pcs || L.open || L.ePlan || String(p.all) === '1') lines.push(L); });
  return { ok: true, from: from, to: to, today: today, webFrom: GL, sec: mySec || 'ALL', lines: lines, bad: bad.slice(0, 50), nBad: bad.length, sync: last, synced: sy, at: ecwIso_(new Date()) };
}
/* 01-Jan-2027: run by hand - re-reads only the e-Cutmax files whose cut history was trimmed in the web copy (older than the compact format) */
function ecwSyncTrunc() {
  const ids = []; ecwStyles_(ecwSS_()).forEach(x => { if (x.e && x.e.file && !x.e.compact && (x.e.cuts || []).length >= 40 && ids.indexOf(x.e.file) < 0) ids.push(x.e.file); });
  if (!ids.length) { console.log('No trimmed lines - nothing to read'); return { ok: true, files: 0 }; }
  const r = ecwSync(240000, false, ids); console.log(ids.length + ' files with trimmed lines -> ' + JSON.stringify(r)); return r;
}
/* 01-Jan-2027: run by hand once - TS9 lay slips issued in metres are converted to KG with the lay sheet's own bit weight
   (kg per ply / lay length per ply), like the e-Cutmax lay sheet. dry=true only lists. Old values go to the Log. */
function ecwMigrateKgDry() { return ecwMigrateKg(true); }
function ecwMigrateKg(dry) {
  const ss = ecwSS_(), sh = ss.getSheetByName('Slips'), sl = ecwSlips_(ss, 0), c = h => ECW.SL_HDR.indexOf(h) + 1, st = ecwStyles_(ss), out = { conv: [], skip: [] };
  sl.forEach(s => {
    if (String(s.uom).toLowerCase() === 'kg' || !/^TS9/i.test(s.unit)) return;
    const x = s.x || {}, bw = ecwN_(x.bitWt), ll = ecwN_(x.layLen) || (s.ml + (s.alw || 0) / 100), rk = ecwN_(x.reqKg);
    const k = rk > 0 && s.fPlan > 0 ? rk / s.fPlan : (bw > 0 && ll > 0 ? bw / ll : 0);   // lay sheet Req kg first, else bit weight per metre
    if (!(k > 0)) { out.skip.push(s.no + ' (no bit weight on the lay sheet)'); return; }
    /* fabric issued that was already typed in kg (close to the lay sheet's Req kg, far from the metre plan) is only re-labelled */
    const kgAlready = rk > 0 && s.fPlan > 0 && Math.abs(s.fIss - rk) < Math.abs(s.fIss - s.fPlan) * 0.5, kk = kgAlready ? 1 : k;
    const K = v => ecwR_(ecwN_(v) * kk, 2), fPlan = ecwR_(s.fPlan * k, 2), fIss = K(s.fIss), fRet = K(s.fRet), eb = K(s.eb);
    const m = st.find(y => y.key === s.key) || {}, appr = m.cons || s.appr, act = s.status === 'CLOSED' && s.cut > 0 ? ecwR_((fIss - fRet) / s.cut, 4) : '', v = act && appr > 0 ? ecwR_((act - appr) / appr * 100, 2) : '';
    out.conv.push(s.no + ': ' + s.fIss + (kgAlready ? ' (already kg)' : ' m') + ' -> ' + fIss + ' kg (x ' + ecwR_(kk, 4) + ', plan ' + s.fPlan + ' m / req ' + rk + ' kg)' + (act ? ', cons ' + Math.round(act * 1000) + ' g' : ''));
    if (dry) return;
    const upd = { 'UOM': 'kg', 'Fabric Plan': fPlan, 'Fabric Issued': fIss };
    if (s.status === 'CLOSED') Object.assign(upd, { 'Fabric Returned': fRet, 'End Bits': eb, 'Actual Cons / pc': act, 'Approved Cons / pc': appr || '', 'Cons Var %': v });
    upd['Remarks'] = ((s.rem ? s.rem + ' | ' : '') + 'Fabric converted m -> kg (bit weight ' + bw + ' / lay ' + ecwR_(ll, 3) + ' m)').slice(0, 500);
    Object.keys(upd).forEach(h => { if (c(h) > 0) sh.getRange(s.row, c(h)).setValue(upd[h]); });
    ecwLog_(ss, { name: 'm to kg' }, 'convert', s.no, JSON.stringify({ old: { uom: s.uom, fPlan: s.fPlan, fIss: s.fIss, fRet: s.fRet, eb: s.eb, act: s.act, v: s.var }, k: k }));
  });
  if (!dry) CacheService.getScriptCache().remove('ecw_alarm');
  console.log((dry ? 'DRY RUN ' : '') + out.conv.length + ' converted, ' + out.skip.length + ' skipped\n' + out.conv.join('\n') + '\nSKIPPED: ' + out.skip.join(', '));
  return out;
}
function ecwSyncFull() { return ecwSync(330000, false, true); }   // run once by hand: re-reads every e-Cutmax file (adds lines of duplicate M sheets)
