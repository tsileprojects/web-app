/**
 * ==============================================================
 *  PRODUCTION CONTROL (30 Nov 2026) - part of TSPL Error Monitor
 *  Follows the CEO mail of 29-Nov-2026 on bogus production / hourly updates.
 *
 *  pcTick()  every 10 min (trigger made by setupProdCtl):
 *    - reads today's DPR datamaster (DPR_DM_L1, hours AB..AJ) line by line
 *    - keeps a snapshot per day (PC_Snap): when each hour value first appeared,
 *      whether the slot was seen EMPTY after its lock time (= late),
 *      and every change made to an hour AFTER its lock time (= edit)
 *    - mails the unit head when a line misses 2+ hours in a row
 *    - mails the CEO at the check times (default 11:30, 14:30, 17:30) when any
 *      production is not updated, and an end-of-day scorecard (default 19:00)
 *  ?action=pc_dash&date=&unit=   read feed for prodctl.html
 *  ?action=pc_fsa&token=&unit=&date=&kind=decl|aud&qty=&note=
 *      factory declaration of packed-not-offered goods / FSA auditor count
 *  Settings: tab PC_Settings of the monitor log spreadsheet (emails, hour times).
 *  Nothing here writes to the DPR or any factory sheet - read only.
 * ==============================================================
 */
const PC = { SET: 'PC_Settings', SNAP: 'PC_Snap', LOG: 'PC_Log', FSA: 'PC_FSA', ADMIN: 'rahul.tblr@texportsyndicate.com' };
const PC_DEF = [
  ['mail_on', 'Y', 'Y = send mails, N = dashboard only'],
  ['ceo_to', '', 'CEO email (escalations + end-of-day scorecard go here directly)'],
  ['admin_cc', PC.ADMIN, 'Program admin - copied on every mail (Rahul Kumar)'],
  ['ho_cc', '', 'Other HO people copied on CEO mails (comma separated, optional)'],
  ['head_FIPL', '', 'FIPL factory head email(s)'], ['head_TS2', '', 'TS2 factory head email(s)'], ['head_TS4', '', 'TS4 factory head email(s)'],
  ['head_TS9', '', 'TS9 factory head email(s)'], ['head_AP2', '', 'AP factory head email(s)'],
  ['fsa_auditors', '', 'Emails allowed to enter FSA auditor counts (admins always can)'],
  ['hour_end', '10:00,11:00,12:00,13:00,14:30,15:30,16:30,17:30,18:30', 'End time of DPR hour 1..9 (AB..AJ)'],
  ['grace_min', '20', 'Minutes after the hour ends before the slot locks'],
  ['check_hours', '8', 'Hours 1..N must be entered on weekdays (hour 9 = OT, checked only if entered)'],
  ['sat_check_hours', '8', 'Hours that must be entered on Saturday'],
  ['ceo_times', '11:30,14:30,17:30', 'Check times - CEO is mailed if any production is not updated'],
  ['eod_time', '19:00', 'End-of-day scorecard time (CEO + heads + admin)'],
  ['half_day_time', '13:30', 'Half-day production mail time (CEO + heads + admin)'],
  ['hourly_alerts', 'N', 'Y = also send hourly head alerts and CEO check-time escalations (uses many mails), N = only half-day + end-of-day mails'],
  ['head_after', '2', 'Mail the unit head when a line misses this many hours in a row'],
  ['spike_x', '1.5', 'Flag an hour above this multiple of the line hourly target'],
  ['start_date', '2026-11-30', 'First day of control']
];
const PC_UNITS = ['FIPL', 'TS2', 'TS4', 'TS9', 'AP2'];
const PC_DPR = { FIPL: '1unmW6na_mnjW0eiMDjTv0DhEetiALnC1TCeIZ4dIWZE', TS2: '10qAXKEyirFodDMSn9vEOyK3GGwWwOSEcYMz42yzyKNI', TS4: '1tpRTDRU-KvBz8oCXEecW14T1oTftux_tAUwWL8uLMYI',
  TS9: '1eYtbYh6Oje4zRgpK3q5V4_wRgkwEGWBdZ-jnaTQfa_Q', AP2: '19gl11gAXMK3W7HYgPBYGj4bZduxEPfP4TggMp3eSCB0' };   // 0x_DPR_<unit>_Live_1.0, tab DPR
const PC_NICE = { AP2: 'AP' };

function pcSs_() { return ss_(); }
function pcSheet_(name, head) {
  const ss = pcSs_(); let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function pcSettings_() {
  const sh = pcSheet_(PC.SET, ['Key', 'Value', 'What it is']);
  // display values: the sheet turns 2026-11-30 / 19:00 into dates and times otherwise
  const v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues() : [];
  const o = {}; v.forEach(r => { if (r[0]) o[String(r[0]).trim()] = String(r[1] == null ? '' : r[1]).trim(); });
  const miss = PC_DEF.filter(d => !(d[0] in o));
  if (miss.length) { sh.getRange(sh.getLastRow() + 1, 1, miss.length, 3).setValues(miss); miss.forEach(d => o[d[0]] = d[1]); }
  const dm = String(o.start_date).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (dm) o.start_date = dm[3] + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[1]).slice(-2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.start_date)) o.start_date = '2026-11-30';
  o.hourEnd = String(o.hour_end).split(',').map(s => pcMin_(s));
  o.grace = Math.max(0, Number(o.grace_min) || 20);
  return o;
}
function pcMin_(s) { const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : 0; }
function pcHm_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
function pcTz_() { return Session.getScriptTimeZone(); }
function pcToday_() { return Utilities.formatDate(new Date(), pcTz_(), 'yyyy-MM-dd'); }
function pcNowMin_() { const s = Utilities.formatDate(new Date(), pcTz_(), 'HH:mm'); return pcMin_(s); }
function pcEmails_(s) { return String(s || '').split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(x => /@/.test(x)); }
function pcLog_(type, unit, line, detail) {
  try { pcSheet_(PC.LOG, ['Time', 'Type', 'Unit', 'Line', 'Detail']).appendRow([new Date(), type, unit || '', line || '', String(detail || '').slice(0, 400)]); } catch (e) {}
}
function pcDow_(date) { return new Date(date + 'T12:00:00').getDay(); }   // 0 Sun .. 6 Sat
function pcNeed_(st, date) { return pcDow_(date) === 6 ? Number(st.sat_check_hours) || 8 : Number(st.check_hours) || 8; }
function pcLock_(st, i) { return (st.hourEnd[i] || 0) + st.grace; }

/* ---------- snapshot storage: one row per date, JSON in column B ---------- */
function pcSnapGet_(date) {
  const sh = pcSheet_(PC.SNAP, ['Date', 'Snapshot JSON', 'Updated']);
  const n = sh.getLastRow() - 1; if (n < 1) return { row: 0, s: null };
  const d = sh.getRange(2, 1, n, 1).getDisplayValues();
  for (let i = n - 1; i >= 0; i--) if (d[i][0] === date) { const raw = sh.getRange(i + 2, 2).getValue(); try { return { row: i + 2, s: JSON.parse(raw) }; } catch (e) { return { row: i + 2, s: null }; } }
  return { row: 0, s: null };
}
function pcSnapPut_(date, row, s) {
  const sh = pcSheet_(PC.SNAP, ['Date', 'Snapshot JSON', 'Updated']), js = JSON.stringify(s);
  if (row) sh.getRange(row, 2, 1, 2).setValues([[js, new Date()]]);
  else { sh.appendRow(["'" + date, js, new Date()]); }
}

/* ---------- read today's DPR ---------- */
function pcDpr_(date) {
  // D unit F line G buyer H style X target Z status AB..AJ hours AK today pro AL cum pro O cum load AN downtime BE GM BF FM BG PM BH floor IC BI supervisor
  const q = "select D, F, G, H, X, Z, AB, AC, AD, AE, AF, AG, AH, AI, AJ, AK, AL, O, AN, BE, BF, BG, BH, BI where C = date '" + date + "' and E = 'Sew'";
  // read each unit's live DPR sheet directly (no sync delay); fall back to the datamaster if a unit sheet cannot be read
  const rows0 = [], bad = [];
  Object.keys(PC_DPR).forEach(u => { const r = appCsv_({ id: PC_DPR[u], sheet: 'DPR' }, q); if (r.error) bad.push(u); else r.rows.forEach(x => rows0.push(x)); });
  if (bad.length) { const r = appCsv_(kpiSrc_('PROD'), q); if (r.error) throw new Error('DPR read failed: ' + r.error); r.rows.forEach(x => { if (bad.indexOf(String(x[0]).trim().toUpperCase()) > -1) rows0.push(x); }); }
  const r = { rows: rows0 };
  const num = v => { const s = String(v == null ? '' : v).trim(); if (s === '') return null; const n = Number(s.replace(/,/g, '')); return isNaN(n) ? null : n; };
  const out = [];
  r.rows.forEach(c => {
    const u = String(c[0] || '').trim().toUpperCase(); if (PC_UNITS.indexOf(u) < 0) return;
    const l = String(c[1] || '').trim(); if (!l) return;
    const an0 = String(c[18] || '').trim(), hh = c.slice(6, 15).map(num).map(v => v === 0 && !pcReason_(an0) ? null : v);
    out.push({ u: u, l: l, b: String(c[2] || '').trim(), s: String(c[3] || '').replace(/^#\s*/, '').trim(), x: num(c[4]) || 0, z: String(c[5] || '').trim(),
      h: hh, ak: num(c[15]), al: num(c[16]), o: num(c[17]), an: String(c[18] || '').trim(),
      gm: String(c[19] || '').trim(), fm: String(c[20] || '').trim(), pm: String(c[21] || '').trim(), ic: String(c[22] || '').trim(), sup: String(c[23] || '').trim() });
  });
  return out;
}
// a line is expected to report when it is not marked Line Off and has a style or a target.
// The DPR sheet shows 0 in empty hours, so 0 counts as NOT entered unless a downtime reason (AN) is given.
function pcReason_(an) { return !/^\s*(na|n\/a|-+|0|nil|none|no|ok)?\s*$/i.test(String(an || '')); }   // a real downtime reason, not the NA default
function pcExpected_(r) { return !/off/i.test(r.z) && (r.x > 0 || !!r.s); }

/* ---------- update the snapshot (no mails) ---------- */
function pcUpdate_(date, force) {
  const st = pcSettings_(), now = pcNowMin_(), today = pcToday_();
  const g = pcSnapGet_(date); let s = g.s;
  if (s && date !== today) return { st: st, s: s };                       // past days are frozen
  if (s && !force && Date.now() - (s.at || 0) < 4 * 60000) return { st: st, s: s };
  const rows = pcDpr_(date);
  if (!s) s = { date: date, first: now, at: 0, L: {}, mail: {}, units: {} };
  const seen = {};
  rows.forEach(r => {
    let k = r.u + '|' + r.l + '|' + r.s; if (seen[k]) k += '|' + (++seen[k]); else seen[k] = 1;
    let L = s.L[k];
    if (!L) L = s.L[k] = { u: r.u, l: r.l, b: r.b, s: r.s, h: Array(9).fill(null), t: Array(9).fill(''), m: Array(9).fill(0), e: [] };
    Object.assign(L, { b: r.b, x: r.x, z: r.z, ak: r.ak, al: r.al, o: r.o, an: r.an, gm: r.gm, fm: r.fm, pm: r.pm, ic: r.ic, sup: r.sup, exp: pcExpected_(r) ? 1 : 0 });
    for (let i = 0; i < 9; i++) {
      const v = r.h[i], old = L.h[i], lock = pcLock_(st, i);
      if (date === today) {
        if (v == null && now > lock) L.m[i] = 1;                        // seen empty after the lock = late if it comes later
        if (old == null && v != null) L.t[i] = pcHm_(now);
        if (old != null && v != null && v !== old && now > lock && L.t[i]) { L.e.push([i + 1, old, v, pcHm_(now)]); pcLog_('EDIT', r.u, r.l, 'Hour ' + (i + 1) + ' changed ' + old + ' -> ' + v + ' at ' + pcHm_(now) + ' (after lock ' + pcHm_(lock) + ')'); }
        if (old != null && v == null && now > lock) { L.e.push([i + 1, old, null, pcHm_(now)]); pcLog_('EDIT', r.u, r.l, 'Hour ' + (i + 1) + ' value ' + old + ' removed at ' + pcHm_(now)); }
      }
      L.h[i] = v;
    }
  });
  PC_UNITS.forEach(u => { s.units[u] = rows.filter(r => r.u === u).length; });
  s.at = Date.now(); s.atHm = pcHm_(now);
  pcSnapPut_(date, g.row, s);
  return { st: st, s: s };
}

/* ---------- evaluate: statuses + red flags ---------- */
function pcEval_(st, s, date, nowMin) {
  const need = pcNeed_(st, date), today = date === pcToday_(), now = today ? nowMin : 24 * 60, sx = Number(st.spike_x) || 1.5;
  const lines = [], U = {};
  PC_UNITS.forEach(u => U[u] = { u: u, lines: 0, slots: 0, ontime: 0, late: 0, miss: 0, edits: 0, flags: 0, dpr: (s.units || {})[u] || 0, missNow: [] });
  Object.keys(s.L || {}).forEach(k => {
    const L = s.L[k]; if (!L.exp && !L.h.some(v => v != null)) return;
    const u = U[L.u]; if (!u) return; u.lines++;
    const cell = [], fl = [];
    const hrTgt = L.x > 0 ? L.x / need : 0;
    let run = 0, maxRun = 0;
    for (let i = 0; i < 9; i++) {
      const lock = pcLock_(st, i), v = L.h[i], must = i < need, due = now > lock;
      let c;
      if (v != null) { c = L.m[i] ? 'late' : 'ok'; if (L.e.some(e => e[0] === i + 1)) c = 'edit'; }
      else if (!must) c = 'na';
      else if (due) c = 'miss';
      else c = 'wait';
      cell.push(c);
      if (must && (c === 'ok' || c === 'late' || c === 'edit' || c === 'miss')) { u.slots++; if (c === 'ok') u.ontime++; else if (c === 'miss') u.miss++; else u.late++; }
      if (c === 'miss') { run++; maxRun = Math.max(maxRun, run); } else if (c !== 'wait' && c !== 'na') run = 0;
      if (v != null && hrTgt > 0 && v > hrTgt * sx && v - hrTgt > 20) fl.push('Hour ' + (i + 1) + ': ' + v + ' pcs vs hourly target ' + Math.round(hrTgt) + ' (spike)');
      if (v === 0 && !pcReason_(L.an) && must) fl.push('Hour ' + (i + 1) + ': 0 pcs with no downtime reason');
    }
    const ent = L.h.map((v, i) => [i, v]).filter(x => x[1] != null && x[1] > 0);
    if (ent.length >= 4) { const last = ent[ent.length - 1][1], prev = ent.slice(0, -1).map(x => x[1]), avg = prev.reduce((a, b) => a + b, 0) / prev.length; if (avg > 0 && last > avg * 2 && last - avg > 30) fl.push('Last hour ' + last + ' pcs is more than double the earlier average ' + Math.round(avg) + ' (dump)'); }
    const sum = L.h.reduce((a, v) => a + (v || 0), 0);
    if (L.ak != null && L.ak !== sum && (L.ak || sum)) fl.push('Today Pro ' + L.ak + ' does not match the hourly total ' + sum);
    if (!(L.x > 0) && L.exp && now > pcLock_(st, 0)) fl.push('Target not entered for today');
    if (L.x > 0 && sum === L.x && sum >= 50 && (!today || cell.filter(c => c === 'ok' || c === 'late' || c === 'edit').length >= need)) fl.push('Day output ' + sum + ' is exactly equal to the target – check the hourly entries');
    if (L.x > 0 && sum > L.x * 1.3 && sum - L.x > 50) fl.push('Day output ' + sum + ' is ' + Math.round(sum / L.x * 100) + '% of target ' + L.x);
    L.e.forEach(e => fl.push('Hour ' + e[0] + ' changed after lock: ' + e[1] + ' -> ' + (e[2] == null ? 'blank' : e[2]) + ' at ' + e[3]));
    u.edits += L.e.length; u.flags += fl.length;
    const missH = cell.map((c, i) => c === 'miss' ? i + 1 : 0).filter(Boolean);
    if (missH.length) u.missNow.push({ l: L.l, s: L.s, hrs: missH, run: maxRun, who: [L.fm && 'FM ' + L.fm, L.pm && 'PM ' + L.pm, L.ic && 'Floor IC ' + L.ic, L.sup && 'Sup ' + L.sup].filter(Boolean).join(', ') });
    lines.push({ u: L.u, l: L.l, b: L.b, s: L.s, x: L.x, z: L.z, h: L.h, t: L.t, c: cell, sum: sum, ak: L.ak, fl: fl, run: maxRun, fm: L.fm, pm: L.pm, ic: L.ic, sup: L.sup, gm: L.gm, an: L.an });
  });
  PC_UNITS.forEach(k => { const u = U[k]; u.pct = u.slots ? Math.round(u.ontime / u.slots * 100) : null; u.noDpr = !u.dpr && now > pcLock_(st, 0); });
  lines.sort((a, b) => a.u < b.u ? -1 : a.u > b.u ? 1 : (parseFloat(a.l) || 0) - (parseFloat(b.l) || 0) || (a.l < b.l ? -1 : 1));
  return { lines: lines, units: U, need: need };
}

/* ---------- mails ---------- */
// The Google account shares ONE daily mail limit with the needle DC, FSA reports and sign-in codes.
// Production Control always leaves this many recipients free for them (head mails leave more).
const PC_RESERVE_CEO = 25, PC_RESERVE_HEAD = 45, PC_RESERVE_KEY = 5;   // KEY = the 2 daily mails (half-day + end-of-day) go first
function pcSend_(st, to, cc, subject, html, reserve) {
  if (String(st.mail_on).toUpperCase() !== 'Y') return false;
  to = pcEmails_(to); cc = pcEmails_(cc).filter(e => to.indexOf(e) < 0);
  if (!to.length) { to = cc; cc = []; } if (!to.length) return false;
  const keep = reserve == null ? PC_RESERVE_CEO : reserve;
  const left = MailApp.getRemainingDailyQuota();
  if (left - keep < to.length + cc.length) { pcLog_('MAIL-SKIP', '', '', 'Daily mail limit (' + left + ' left, ' + (to.length + cc.length) + ' needed): ' + subject); return false; }
  MailApp.sendEmail({ to: to.join(','), cc: cc.join(','), subject: subject, htmlBody: html, name: 'TSPL Production Control' });
  pcLog_('MAIL', '', '', subject + ' -> ' + to.concat(cc).join(','));
  return true;
}
function pcEsc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function pcDateNice_(d) { return Utilities.formatDate(new Date(d + 'T12:00:00'), pcTz_(), 'dd-MMM-yyyy (EEE)'); }
const PC_CSS = 'font-family:Arial,sans-serif;font-size:14px;color:#111';
const PC_TH = 'style="background:#7f1d1d;color:#fff;padding:6px 8px;border:1px solid #999;text-align:left"';
const PC_TD = 'style="padding:6px 8px;border:1px solid #999"';
const PC_LINK = 'https://tsileprojects.github.io/web-app/prodctl.html';

function pcMissTable_(st, units) {
  let h = '<table style="border-collapse:collapse;margin:8px 0 14px"><tr><th ' + PC_TH + '>Unit</th><th ' + PC_TH + '>Line</th><th ' + PC_TH + '>Style</th><th ' + PC_TH + '>Hours NOT updated</th><th ' + PC_TH + '>Responsible</th></tr>';
  units.forEach(u => {
    if (u.noDpr) h += '<tr><td ' + PC_TD + '><b>' + (PC_NICE[u.u] || u.u) + '</b></td><td ' + PC_TD + ' colspan="4"><b style="color:#b91c1c">No production entered for ANY line today</b></td></tr>';
    u.missNow.forEach(m => { h += '<tr><td ' + PC_TD + '><b>' + (PC_NICE[u.u] || u.u) + '</b></td><td ' + PC_TD + '>' + pcEsc_(m.l) + '</td><td ' + PC_TD + '>' + pcEsc_(m.s) + '</td><td ' + PC_TD + '><b style="color:#b91c1c">' + m.hrs.map(i => 'H' + i + ' (' + pcHm_(st.hourEnd[i - 1]) + ')').join(', ') + '</b></td><td ' + PC_TD + '>' + pcEsc_(m.who || '-') + '</td></tr>'; });
  });
  return h + '</table>';
}
function pcHeads_(st, list) { return list.map(u => st['head_' + u] || '').join(','); }

function pcCeoMail_(st, date, ev, at) {
  const bad = PC_UNITS.map(u => ev.units[u]).filter(u => u.missNow.length || u.noDpr);
  if (!bad.length) return false;
  const lines = bad.reduce((a, u) => a + u.missNow.length, 0), slots = bad.reduce((a, u) => a + u.missNow.reduce((x, m) => x + m.hrs.length, 0), 0);
  const names = bad.map(u => PC_NICE[u.u] || u.u).join(', ');
  const subject = 'ESCALATION: Production NOT updated - ' + names + ' - ' + lines + ' line(s), ' + slots + ' hour(s) - ' + pcDateNice_(date) + ' ' + at;
  let h = '<div style="' + PC_CSS + '"><p>Dear Sir,</p>' +
    '<p>As per your mail dated <b>29-Nov-2026</b>, hourly production must be updated in the production monitoring tool. ' +
    'As of <b>' + at + '</b> today the following has <b style="color:#b91c1c">NOT been updated</b>, even after the ' + st.grace + '-minute grace time:</p>' +
    pcMissTable_(st, bad) +
    '<p><b>Unit-wise compliance today (hours entered on time):</b></p>' + pcScoreTable_(ev) +
    '<p>The factory heads concerned were already alerted by the system and warned that this would be escalated to you.</p>' +
    '<p>Live view: <a href="' + PC_LINK + '">Production Control</a></p>' +
    '<p style="color:#555;font-size:12px">Automatic mail from TSPL Production Control. Data source: DPR datamaster. Program admin: Rahul Kumar (' + PC.ADMIN + ').</p></div>';
  return pcSend_(st, st.ceo_to, [st.admin_cc, st.ho_cc].join(','), subject, h);   // heads were already mailed; keeps the daily mail limit safe
}
function pcScoreTable_(ev) {
  let h = '<table style="border-collapse:collapse;margin:6px 0 12px"><tr><th ' + PC_TH + '>Unit</th><th ' + PC_TH + '>Lines</th><th ' + PC_TH + '>On time %</th><th ' + PC_TH + '>Late</th><th ' + PC_TH + '>Not updated</th><th ' + PC_TH + '>Changed after lock</th><th ' + PC_TH + '>Red flags</th></tr>';
  PC_UNITS.forEach(k => { const u = ev.units[k]; const col = u.pct == null ? '#555' : u.pct >= 95 ? '#067647' : u.pct >= 80 ? '#b45309' : '#b91c1c';
    h += '<tr><td ' + PC_TD + '><b>' + (PC_NICE[k] || k) + '</b></td><td ' + PC_TD + '>' + (u.noDpr ? '<b style="color:#b91c1c">no DPR</b>' : u.lines) + '</td><td ' + PC_TD + '><b style="color:' + col + '">' + (u.pct == null ? '-' : u.pct + '%') + '</b></td><td ' + PC_TD + '>' + u.late + '</td><td ' + PC_TD + '>' + (u.miss ? '<b style="color:#b91c1c">' + u.miss + '</b>' : 0) + '</td><td ' + PC_TD + '>' + (u.edits ? '<b style="color:#b91c1c">' + u.edits + '</b>' : 0) + '</td><td ' + PC_TD + '>' + (u.flags ? '<b style="color:#b45309">' + u.flags + '</b>' : 0) + '</td></tr>'; });
  return h + '</table>';
}
function pcHeadMail_(st, date, u, at) {
  const hu = PC_NICE[u.u] || u.u, n = u.missNow.length;
  const subject = 'URGENT: ' + hu + ' production NOT updated - ' + n + ' line(s) - ' + at + ' - escalates to CEO & Director at next check';
  const h = '<div style="' + PC_CSS + '"><p>Dear ' + hu + ' Factory Head,</p>' +
    '<p>As per the CEO &amp; Director mail of <b>29-Nov-2026</b>, production must be entered every hour. The lines below have <b style="color:#b91c1c">missed ' + st.head_after + ' or more hours in a row</b>:</p>' +
    pcMissTable_(st, [u]) +
    '<p><b>Get these entered now.</b> Anything still missing at the next check time (' + st.ceo_times + ') goes directly to Mr. Barinder Singh Basan (CEO &amp; Director) with your unit name and the responsible staff.</p>' +
    '<p>Note: values changed after an hour is locked are recorded and reported to the CEO &amp; Director in the end-of-day scorecard.</p>' +
    '<p>Live view: <a href="' + PC_LINK + '?unit=' + u.u + '">Production Control - ' + hu + '</a></p></div>';
  return pcSend_(st, st['head_' + u.u], [st.ceo_to, st.admin_cc].join(','), subject, h, PC_RESERVE_HEAD);   // Mr. Basan is copied on every mail
}
function pcProdTable_(ev) {
  let h = '<table style="border-collapse:collapse;margin:6px 0 12px"><tr><th ' + PC_TH + '>Unit</th><th ' + PC_TH + '>Lines</th><th ' + PC_TH + '>Output so far (pcs)</th><th ' + PC_TH + '>Day target (pcs)</th><th ' + PC_TH + '>% of day target</th><th ' + PC_TH + '>Hours on time %</th><th ' + PC_TH + '>Hours not updated</th></tr>';
  let to = 0, tt = 0;
  PC_UNITS.forEach(k => { const u = ev.units[k], ls = ev.lines.filter(l => l.u === k), o = ls.reduce((a, l) => a + (l.sum || 0), 0), t = ls.reduce((a, l) => a + (l.x > 0 ? l.x : 0), 0); to += o; tt += t;
    const pct = t ? Math.round(o / t * 100) : null, col = u.pct == null ? '#555' : u.pct >= 95 ? '#067647' : u.pct >= 80 ? '#b45309' : '#b91c1c';
    h += '<tr><td ' + PC_TD + '><b>' + (PC_NICE[k] || k) + '</b></td><td ' + PC_TD + '>' + (u.noDpr ? '<b style="color:#b91c1c">no DPR</b>' : u.lines) + '</td><td ' + PC_TD + '>' + o.toLocaleString('en-IN') + '</td><td ' + PC_TD + '>' + (t ? t.toLocaleString('en-IN') : '-') + '</td><td ' + PC_TD + '>' + (pct == null ? '-' : pct + '%') + '</td><td ' + PC_TD + '><b style="color:' + col + '">' + (u.pct == null ? '-' : u.pct + '%') + '</b></td><td ' + PC_TD + '>' + (u.miss ? '<b style="color:#b91c1c">' + u.miss + '</b>' : 0) + '</td></tr>'; });
  h += '<tr><td ' + PC_TD + '><b>Total</b></td><td ' + PC_TD + '></td><td ' + PC_TD + '><b>' + to.toLocaleString('en-IN') + '</b></td><td ' + PC_TD + '><b>' + (tt ? tt.toLocaleString('en-IN') : '-') + '</b></td><td ' + PC_TD + '><b>' + (tt ? Math.round(to / tt * 100) + '%' : '-') + '</b></td><td ' + PC_TD + '></td><td ' + PC_TD + '></td></tr>';
  return h + '</table>';
}
function pcHalfMail_(st, date, ev, at) {
  const bad = PC_UNITS.map(u => ev.units[u]).filter(u => u.missNow.length || u.noDpr);
  const subject = 'Production Control - Half-day production - ' + pcDateNice_(date) + ' ' + at + (bad.length ? ' - NOT updated: ' + bad.map(u => PC_NICE[u.u] || u.u).join(', ') : '');
  let h = '<div style="' + PC_CSS + '"><p>Dear Sir,</p><p>Half-day production status as of <b>' + at + '</b> on <b>' + pcDateNice_(date) + '</b>:</p>' + pcProdTable_(ev);
  if (bad.length) h += '<p><b style="color:#b91c1c">Production NOT updated (after the ' + st.grace + '-minute grace time):</b></p>' + pcMissTable_(st, bad) + '<p><b>Factory heads: get these entered now.</b> Anything still missing is reported to Mr. Barinder Singh Basan (CEO &amp; Director) in the end-of-day scorecard.</p>';
  else h += '<p style="color:#067647"><b>All due hours are updated.</b></p>';
  h += '<p>Live view: <a href="' + PC_LINK + '">Production Control</a></p><p style="color:#555;font-size:12px">Automatic mail from TSPL Production Control. Program admin: Rahul Kumar (' + PC.ADMIN + ').</p></div>';
  return pcSend_(st, st.ceo_to, [st.admin_cc, st.ho_cc, pcHeads_(st, PC_UNITS)].join(','), subject, h, PC_RESERVE_KEY);
}
function pcEodMail_(st, date, ev) {
  const flags = ev.lines.filter(l => l.fl.length);
  const subject = 'Production Control - End of day scorecard - ' + pcDateNice_(date);
  let h = '<div style="' + PC_CSS + '"><p>Dear Sir,</p><p>End-of-day production for <b>' + pcDateNice_(date) + '</b>:</p>' + pcProdTable_(ev) + '<p><b>Update compliance:</b></p>' + pcScoreTable_(ev);
  const bad = PC_UNITS.map(u => ev.units[u]).filter(u => u.missNow.length || u.noDpr);
  if (bad.length) h += '<p><b style="color:#b91c1c">Still NOT updated at end of day:</b></p>' + pcMissTable_(st, bad);
  if (flags.length) {
    h += '<p><b>Red flags (possible bogus / wrong entries):</b></p><table style="border-collapse:collapse;margin:6px 0 12px"><tr><th ' + PC_TH + '>Unit</th><th ' + PC_TH + '>Line</th><th ' + PC_TH + '>Style</th><th ' + PC_TH + '>What was found</th><th ' + PC_TH + '>Responsible</th></tr>';
    flags.slice(0, 60).forEach(l => { h += '<tr><td ' + PC_TD + '>' + (PC_NICE[l.u] || l.u) + '</td><td ' + PC_TD + '>' + pcEsc_(l.l) + '</td><td ' + PC_TD + '>' + pcEsc_(l.s) + '</td><td ' + PC_TD + '>' + l.fl.map(pcEsc_).join('<br>') + '</td><td ' + PC_TD + '>' + pcEsc_([l.fm && 'FM ' + l.fm, l.pm && 'PM ' + l.pm].filter(Boolean).join(', ') || '-') + '</td></tr>'; });
    h += '</table>'; if (flags.length > 60) h += '<p>+ ' + (flags.length - 60) + ' more on the dashboard.</p>';
  } else h += '<p style="color:#067647"><b>No red flags today.</b></p>';
  const fsa = pcFsaRows_().filter(r => r.date === date);
  if (fsa.length) {
    h += '<p><b>Packed but not offered for FSA - factory declared vs FSA auditor:</b></p><table style="border-collapse:collapse;margin:6px 0 12px"><tr><th ' + PC_TH + '>Unit</th><th ' + PC_TH + '>Factory declared</th><th ' + PC_TH + '>FSA auditor</th><th ' + PC_TH + '>Difference</th></tr>';
    fsa.forEach(r => { const d = r.aud != null && r.decl != null ? r.decl - r.aud : null; h += '<tr><td ' + PC_TD + '>' + (PC_NICE[r.unit] || r.unit) + '</td><td ' + PC_TD + '>' + (r.decl == null ? '-' : r.decl.toLocaleString('en-IN')) + '</td><td ' + PC_TD + '>' + (r.aud == null ? '<i>pending</i>' : r.aud.toLocaleString('en-IN')) + '</td><td ' + PC_TD + '>' + (d == null ? '-' : '<b style="color:' + (d > 0 ? '#b91c1c' : '#067647') + '">' + d.toLocaleString('en-IN') + '</b>') + '</td></tr>'; });
    h += '</table>';
  }
  h += '<p>Live view: <a href="' + PC_LINK + '">Production Control</a></p><p style="color:#555;font-size:12px">Automatic mail from TSPL Production Control. Program admin: Rahul Kumar (' + PC.ADMIN + ').</p></div>';
  return pcSend_(st, st.ceo_to, [st.admin_cc, st.ho_cc, pcHeads_(st, PC_UNITS)].join(','), subject, h, PC_RESERVE_KEY);
}

/* ---------- the trigger ---------- */
function pcTick() {
  const date = pcToday_(), dow = pcDow_(date);
  if (dow === 0) return;
  // own guard instead of the shared script lock (other monitor triggers hold that lock every minute)
  const cache = CacheService.getScriptCache(); if (cache.get('pc_tick_busy')) return; cache.put('pc_tick_busy', '1', 300);
  PropertiesService.getScriptProperties().setProperty('pc_last_tick', new Date().toISOString());
  try {
    const st0 = pcSettings_(); if (date < st0.start_date) return;
    const now = pcNowMin_(); if (now < st0.hourEnd[0] - 30 || now > pcMin_(st0.eod_time) + 90) return;
    const u = pcUpdate_(date, true), st = u.st, s = u.s, ev = pcEval_(st, s, date, now), at = pcHm_(now);
    s.mail = s.mail || {}; let changed = false;
    const hourly = String(st.hourly_alerts).toUpperCase() === 'Y';   // 02-Dec-2026: off by default to save the daily mail limit
    // 0) half-day production mail
    const half = pcMin_(st.half_day_time || '13:30');
    // not marked done until it really goes out: retried every tick for 2 hours (02-Dec-2026)
    if (!s.mail.half && now >= half && now < half + 120) { let ok = false; try { ok = pcHalfMail_(st, date, ev, at); } catch (e) { pcLog_('ERR', '', '', 'half-day mail: ' + e.message); } if (ok || now >= half + 110) { s.mail.half = (ok ? '' : 'NOT SENT ') + at; changed = true; } }
    // 1) unit heads: a line missing head_after+ hours in a row; once per newly locked hour, max 2 a day per unit
    const ha = Number(st.head_after) || 2;
    let lastLocked = -1; for (let i = 0; i < 9; i++) if (now > pcLock_(st, i)) lastLocked = i;
    PC_UNITS.forEach(k => {
      const un = ev.units[k], key = 'head_' + k, cnt = 'headn_' + k;
      const hit = un.noDpr || un.missNow.some(m => m.run >= ha);
      if (hourly && hit && s.mail[key] !== lastLocked && (s.mail[cnt] || 0) < 2) {
        const show = Object.assign({}, un, { missNow: un.missNow.filter(m => m.run >= ha) });
        try { if (pcHeadMail_(st, date, show, at)) { s.mail[cnt] = (s.mail[cnt] || 0) + 1; } } catch (e) { pcLog_('ERR', k, '', 'head mail: ' + e.message); }
        s.mail[key] = lastLocked; changed = true;
      }
    });
    // 2) CEO check times
    if (hourly) String(st.ceo_times).split(',').map(x => x.trim()).filter(Boolean).forEach(t => {
      const tm = pcMin_(t), key = 'ceo_' + t;
      if (!s.mail[key] && now >= tm && now < tm + 60) { try { pcCeoMail_(st, date, ev, at); } catch (e) { pcLog_('ERR', '', '', 'ceo mail: ' + e.message); } s.mail[key] = at; changed = true; }
    });
    // 3) end of day scorecard
    const eod = pcMin_(st.eod_time);
    if (!s.mail.eod && now >= eod && now < eod + 90) { let ok = false; try { ok = pcEodMail_(st, date, ev); } catch (e) { pcLog_('ERR', '', '', 'eod mail: ' + e.message); } if (ok || now >= eod + 80) { s.mail.eod = (ok ? '' : 'NOT SENT ') + at; changed = true; } }
    if (changed) { const g = pcSnapGet_(date); pcSnapPut_(date, g.row, s); }
  } catch (e) { pcLog_('ERR', '', '', e.message); }
  finally { cache.remove('pc_tick_busy'); }
}

/* ---------- FSA: factory declared vs FSA auditor ---------- */
const PC_FSA_HEAD = ['Date', 'Unit', 'Declared packed not offered (pcs)', 'Declared by', 'Declared at', 'FSA auditor count (pcs)', 'Audited by', 'Audited at', 'Remarks', 'Packed - awaiting price tickets / cartons (pcs)'];
function pcFsaRows_() {
  const sh = pcSheet_(PC.FSA, PC_FSA_HEAD), n = sh.getLastRow() - 1; if (n < 1) return [];
  const v = sh.getRange(2, 1, n, 10).getValues(), d = sh.getRange(2, 1, n, 1).getDisplayValues();
  const num = x => x === '' || x == null ? null : Number(x);
  return v.map((r, i) => ({ row: i + 2, date: d[i][0], unit: String(r[1]), decl: num(r[2]), declBy: String(r[3]), declAt: r[4] ? axFmt_(new Date(r[4])) : '', aud: num(r[5]), audBy: String(r[6]), audAt: r[7] ? axFmt_(new Date(r[7])) : '', note: String(r[8]), trim: num(r[9]) }));
}
function pcFsa_(p) {
  const u = axUser_(p.token); if (!u) return { ok: false, error: 'signin' };
  const st = pcSettings_(), email = axEmail_(u.email), admin = /admin/i.test(u.role || '') || email === PC.ADMIN;
  const unit = String(p.unit || '').toUpperCase(); if (PC_UNITS.indexOf(unit) < 0) return { ok: false, error: 'Pick the unit' };
  const today = pcToday_(), date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? p.date : today;
  if (date > today) return { ok: false, error: 'Date cannot be in the future' };
  if (!admin && date !== today) return { ok: false, error: 'Only today can be entered' };
  const kind = p.kind === 'aud' ? 'aud' : p.kind === 'trim' ? 'trim' : 'decl', qty = Math.round(Number(p.qty));
  if (!(qty >= 0 && qty <= 5000000)) return { ok: false, error: 'Enter the quantity in pieces' };
  if (kind !== 'aud' && !admin && u.unit && String(u.unit).toUpperCase() !== unit && !/^(HO|ALL)$/i.test(u.unit)) return { ok: false, error: 'You can declare only for ' + u.unit };
  const audList = pcEmails_(st.fsa_auditors);   // empty list = auditor count open to any signed-in user (changes still logged)
  if (kind === 'aud' && !admin && audList.length && audList.indexOf(email) < 0) return { ok: false, error: 'Only FSA auditors can enter the audited count. Ask the admin to add you.' };
  const lk = LockService.getScriptLock(); lk.waitLock(15000);
  try {
    const rows = pcFsaRows_(), r = rows.filter(x => x.date === date && x.unit === unit)[0], sh = pcSheet_(PC.FSA, PC_FSA_HEAD), now = new Date();
    const who = (u.name || email) + ' <' + email + '>', note = axClean_(p.note, 200);
    if (r && kind === 'decl' && r.decl != null && !admin) return { ok: false, error: 'Already declared (' + r.decl + ') by ' + r.declBy + '. Only the admin can change it.' };
    if (r && kind === 'aud' && r.aud != null && !admin && audList.length) return { ok: false, error: 'Auditor count already entered (' + r.aud + ') by ' + r.audBy + '. Only the admin can change it.' };
    if (r) {
      if (kind === 'decl') sh.getRange(r.row, 3, 1, 3).setValues([[qty, who, now]]); else if (kind === 'aud') sh.getRange(r.row, 6, 1, 3).setValues([[qty, who, now]]); else sh.getRange(r.row, 10).setValue(qty);
      if (note) sh.getRange(r.row, 9).setValue((r.note ? r.note + ' | ' : '') + note);
      pcLog_('FSA-' + kind.toUpperCase(), unit, '', date + ': ' + (kind === 'decl' ? r.decl : kind === 'aud' ? r.aud : r.trim) + ' -> ' + qty + ' by ' + who);
    } else {
      sh.appendRow(["'" + date, unit, kind === 'decl' ? qty : '', kind === 'decl' ? who : '', kind === 'decl' ? now : '', kind === 'aud' ? qty : '', kind === 'aud' ? who : '', kind === 'aud' ? now : '', note, kind === 'trim' ? qty : '']);
      pcLog_('FSA-' + kind.toUpperCase(), unit, '', date + ': ' + qty + ' by ' + who);
    }
    return { ok: true };
  } finally { lk.releaseLock(); }
}

/* ---------- read feed ---------- */
function pcDash_(p) {
  const today = pcToday_(), date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? p.date : today;
  let st, s;
  try { const u = pcUpdate_(date, String(p.fresh) === '1'); st = u.st; s = u.s; }
  catch (e) { return { ok: false, error: e.message }; }
  const ev = pcEval_(st, s, date, pcNowMin_());
  // 7-day scorecard from stored snapshots
  const sh = pcSheet_(PC.SNAP, ['Date', 'Snapshot JSON', 'Updated']), n = sh.getLastRow() - 1, hist = [];
  if (n > 0) {
    const from = Math.max(0, n - 10), v = sh.getRange(2 + from, 1, n - from, 2).getValues(), dv = sh.getRange(2 + from, 1, n - from, 1).getDisplayValues();
    v.forEach((r, i) => { const d = dv[i][0]; if (d > date) return; try { const e2 = pcEval_(st, JSON.parse(r[1]), d, pcNowMin_()); hist.push({ date: d, units: PC_UNITS.map(k => { const u = e2.units[k]; return [k, u.pct, u.miss, u.late, u.edits, u.flags, u.noDpr ? 1 : 0]; }) }); } catch (e) {} });
  }
  const fsa = pcFsaRows_().filter(r => r.date >= Utilities.formatDate(new Date(Date.now() - 20 * 864e5), pcTz_(), 'yyyy-MM-dd')).map(r => { delete r.row; return r; });
  return { ok: true, date: date, today: today, at: s.atHm || '', need: ev.need, hourEnd: st.hourEnd.map(pcHm_), grace: st.grace, ceoTimes: st.ceo_times, eod: st.eod_time,
    mailOn: String(st.mail_on).toUpperCase() === 'Y', ceoSet: pcEmails_(st.ceo_to).length > 0, headsSet: PC_UNITS.filter(k => pcEmails_(st['head_' + k]).length),
    mails: s.mail || {}, units: PC_UNITS.map(k => ev.units[k]), lines: ev.lines, hist: hist, fsa: fsa,
    baseline: { date: '2026-11-29', by: 'FSA backlog published by Mumtaz', v: { FIPL: 11371, TS2: 8867, TS4: 33872, TS9: 38082, AP2: 23185 } } };
}

/* ---------- one-time setup (run from the editor) ---------- */
function setupProdCtl() {
  pcSettings_(); pcSheet_(PC.SNAP, ['Date', 'Snapshot JSON', 'Updated']); pcSheet_(PC.LOG, ['Time', 'Type', 'Unit', 'Line', 'Detail']); pcSheet_(PC.FSA, PC_FSA_HEAD);
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'pcTick')) ScriptApp.newTrigger('pcTick').timeBased().everyMinutes(10).create();
  const u = pcUpdate_(pcToday_(), true);
  Logger.log('Production Control ready. Lines today: ' + Object.keys(u.s.L).length + ' | settings tab: ' + PC.SET + ' in ' + pcSs_().getUrl());
}
