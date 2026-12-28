/**
 * Data70.gs — API รวมข้อมูลการเงินการคลัง ปีงบประมาณ 2570 (Super-ERP · รพ.เสลภูมิ)
 * ---------------------------------------------------------------------------
 * อ่านชีต "70" ทั้ง 8 ไฟล์ด้วยสิทธิ์ของเจ้าของสคริปต์ → ตั้งค่าแชร์ชีตเป็น "จำกัด" ได้ทุกไฟล์
 * ปีงบที่แสดงอ่านจากข้อมูลในชีตเอง (หัวรายงาน / คอลัมน์ปีงบ) ไม่ได้ตั้งตายตัว
 *
 *   ?action=all                 ทุกแหล่ง (หน้าแดชบอร์ดใช้ตัวนี้ตัวเดียว)
 *   ?action=tps | risk | planfin | uc | hrd | cost | cash
 *   ?action=grid&src=fin        ตารางแผนเงินบำรุงแบบ gviz (ให้ parser เดิมของแท็บเงินบำรุงใช้ต่อ)
 *   &fy=2570                    บังคับปีงบ (risk / planfin / cash) · ไม่ใส่ = ปีล่าสุดที่มีข้อมูล
 *   &nocache=1                  ข้ามแคช 5 นาที
 *
 * Deploy: Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 * ทดสอบใน editor: เลือกฟังก์ชัน testData70 → Run → ดู Execution log
 */

var DATA70_SOURCES = {
  fin:     { id: '1QFbMzlfFfNYQ6sUUtRIjuyxnre_Fh3u4xOLe9K8HY4w', label: 'แผนเงินบำรุง70' },
  cost:    { id: '1FiCOTNA2eQBZEfwAt6B0vY6G33mDRkuTDHDX0-8cJt8', label: 'รายงานต้นทุน 70' },
  cash:    { id: '14fYD97HrfPGxNZjuWC7O0U2JLf5qc22plj7lLqujFDQ', label: 'รายงานรับ - จ่ายเงินบำรุง70' },
  hrd:     { id: '1W5A7HkjmmEENz5BTx1X5DVW0HyBZfynQHvfZhScBZPI', label: 'HRD70' },
  planfin: { id: '1Kd3CVt_1bYX4BH7uAkpZamnS5jq0cJlI1ggrvPypfQo', label: 'PlanFin70' },
  risk:    { id: '1z45LDmWjo11m5-TA_xaF1_VJVRhOpp6emTvgxOfi8wc', label: 'Risk Scoring70' },
  tps:     { id: '1BEBnzLeiDHk69aw7AikO7kZfoDhYbCq7ijIv4jT5PQ0', label: 'TPS Score70' },
  uc:      { id: '1cLqu4hL4yHMozQTmZDbGZIuBUZG_YmOlR6sjJMcAtVU', label: 'Unit cost70' }
};
var D70_HOSP_CODE = '11069';
var D70_CACHE_SEC = 300;

// =========================== WEB APP ===========================
function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = String(p.action || 'all').toLowerCase();
  var fy = p.fy ? parseInt(p.fy, 10) : null;
  var key = 'd70_' + action + '_' + (p.src || '') + '_' + (fy || '');
  var cache = CacheService.getScriptCache();
  if (!p.nocache) {
    var hit = cache.get(key);
    if (hit) return json_(hit);
  }
  var out;
  try {
    out = runAction_(action, p, fy);
    out.success = true;
  } catch (err) {
    out = { success: false, ok: false, status: 'error', error: String(err && err.message || err) };
  }
  out.generatedAt = new Date().toISOString();
  var txt = JSON.stringify(out);
  if (out.success && txt.length < 95000) { try { cache.put(key, txt, D70_CACHE_SEC); } catch (e2) {} }
  return json_(txt);
}

function json_(txt) {
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

function runAction_(action, p, fy) {
  var b = {
    tps:     function () { return buildTPS70(readTab_('tps', 'TPS')); },
    risk:    function () { return buildRisk70(readBook_('risk'), fy); },
    planfin: function () { return buildPlanFin70(readTab_('planfin', /planfin/i), fy); },
    uc:      function () { return buildUC70(readTab_('uc', null)); },
    hrd:     function () { return buildHRD70(readTab_('hrd', 'HRD')); },
    cost:    function () { return buildCost70(readTab_('cost', 'Unit cost')); },
    cash:    function () { return buildCash70(readBook_('cash'), fy); },
    fin:     function () { return buildFinGrid70(readTab_('fin', 'แผนเงินบำรุง')); }
  };
  if (action === 'grid') {
    var src = String(p.src || 'fin');
    if (src !== 'fin') throw new Error('grid รองรับเฉพาะ src=fin');
    return b.fin();
  }
  if (action === 'all') {
    var all = { status: 'ok', sources: {} };
    Object.keys(b).forEach(function (k) {
      try { all[k] = b[k](); all.sources[k] = 'ok'; }
      catch (err) { all[k] = { error: String(err && err.message || err) }; all.sources[k] = 'error'; }
    });
    return all;
  }
  if (!b[action]) throw new Error('ไม่รู้จัก action=' + action);
  return b[action]();
}

// =========================== SHEET READERS ===========================
/** อ่านแท็บเดียว: name = ชื่อแท็บ (string) หรือ RegExp หรือ null (แท็บแรก) → ตาราง 2 มิติของข้อความที่แสดง */
function readTab_(srcKey, name) {
  var ss = SpreadsheetApp.openById(DATA70_SOURCES[srcKey].id);
  var sh = null;
  if (name === null) sh = ss.getSheets()[0];
  else ss.getSheets().forEach(function (s) {
    var t = s.getName();
    if (sh) return;
    if (name instanceof RegExp ? name.test(t) : t.trim() === String(name).trim()) sh = s;
  });
  if (!sh) throw new Error(DATA70_SOURCES[srcKey].label + ': ไม่พบแท็บ ' + name);
  return sh.getDataRange().getDisplayValues();
}

/** อ่านทุกแท็บของไฟล์ → { ชื่อแท็บ: ตาราง } */
function readBook_(srcKey) {
  var ss = SpreadsheetApp.openById(DATA70_SOURCES[srcKey].id);
  var book = {};
  ss.getSheets().forEach(function (s) { book[s.getName()] = s.getDataRange().getDisplayValues(); });
  return book;
}

// =========================== HELPERS (pure) ===========================
var D70_TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/** "1,234.50" / "- 51,397.43 " / "(12.5)" / "-" → number | null */
function d70num(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var s = String(v).replace(/[\s,฿]/g, '');
  if (s === '' || s === '-' || s === '–') return null;
  var neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (!/^-?\d+(\.\d+)?%?$/.test(s)) return null;
  var n = parseFloat(s.replace('%', ''));
  return neg ? -n : n;
}
function d70str(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function d70M(n) { return n === null || n === undefined ? null : Math.round(n / 10000) / 100; }
function d70r2(n) { return n === null || n === undefined ? null : Math.round(n * 100) / 100; }
function d70cell(g, r, c) { return g[r] && g[r][c] !== undefined ? g[r][c] : ''; }

/** "10/2568" → {m:10, y:2568, fy:2569, label:'ต.ค.68', ord} */
function d70period(s) {
  var m = String(s || '').match(/^\s*(\d{1,2})\s*\/\s*(25\d\d)\s*$/);
  if (!m) return null;
  var mo = parseInt(m[1], 10), y = parseInt(m[2], 10);
  if (mo < 1 || mo > 12) return null;
  return { m: mo, y: y, fy: mo >= 10 ? y + 1 : y, label: D70_TH_MON[mo - 1] + String(y).slice(2), ord: y * 12 + mo };
}

/** ป้ายเดือน ต.ค.(fy-1) … ก.ย.(fy) */
function d70fyLabels(fy) {
  var a = [], yy = String(fy - 1).slice(2), y2 = String(fy).slice(2);
  ['ต.ค.', 'พ.ย.', 'ธ.ค.'].forEach(function (m) { a.push(m + yy); });
  ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.'].forEach(function (m) { a.push(m + y2); });
  return a;
}

/** หาปีงบจากข้อความ "ปีงบประมาณ 2569" / "ไตรมาส 1/2569" / "ปี 2569" */
function d70fyFromText(t) {
  var s = String(t || '');
  var m = s.match(/ปีงบประมาณ\s*(25\d\d)/) || s.match(/ไตรมาส\s*\d\s*(?:\/|ปี)\s*(25\d\d)/) || s.match(/ปี\s*(25\d\d)/);
  return m ? parseInt(m[1], 10) : null;
}

function d70findRow(g, re, maxRow) {
  for (var r = 0; r < Math.min(g.length, maxRow || g.length); r++) {
    if (re.test(g[r].join('|'))) return r;
  }
  return -1;
}

function d70headerIndex(row) {
  var idx = {};
  row.forEach(function (h, i) { var k = d70str(h).replace(/\s+/g, ' '); if (k && idx[k] === undefined) idx[k] = i; });
  return idx;
}

// =========================== TPS ===========================
function buildTPS70(g) {
  var title = d70str(d70cell(g, 0, 0));
  var qm = title.match(/ไตรมาส\s*(\d)\s*ปี\s*(25\d\d)/);
  var out = {
    status: 'ok', title: title,
    quarter: qm ? parseInt(qm[1], 10) : null,
    fy: qm ? parseInt(qm[2], 10) : d70fyFromText(title),
    summary: { totalScore: null, totalMax: 15, grade: '' },
    finance: {}, indicators: [], warnings: []
  };
  out.period = out.quarter ? ('ไตรมาส ' + out.quarter + '/' + out.fy) : '';
  var start = d70findRow(g, /เกณฑ์ประสิทธิภาพ/);
  for (var r = 0; r < g.length; r++) {
    var row = g[r], c0 = d70str(row[0]), c1 = d70str(row[1]);
    if (/ผลคะแนนจาก/.test(c1)) {
      out.summary.totalScore = d70num(row[3]);
      var mx = c1.match(/จาก\s*(\d+)/); if (mx) out.summary.totalMax = parseInt(mx[1], 10);
    } else if (/ระดับการประเมิน/.test(c1)) {
      out.summary.grade = d70str(row[3]).charAt(0).toUpperCase();
    } else if (start >= 0 && r < start && /^1\.\d$/.test(c0) && c1) {
      var v = d70num(row[3]); if (v === null) v = d70num(row[4]);
      var keyMap = { '1.1': 'riskScore', '1.2': 'nwc', '1.3': 'netCash', '1.4': 'ebitda', '1.5': 'ni' };
      out.finance[keyMap[c0] || c0] = v;
    }
    if (start < 0 || r <= start) continue;
    var m = c0.match(/^(\d+(?:\.\d+)+)\s+(.+)$/);
    if (!m) continue;
    var actual = d70num(row[6]), score = d70num(row[4]), max = d70num(row[3]);
    var ind = {
      code: m[1], name: m[2].trim(),
      maxScore: max === null ? 0 : max, score: score === null ? 0 : score,
      actual: actual, unit: d70str(row[7]), source: d70str(row[10]), criteria: d70str(row[11]),
      level: m[1].split('.').length
    };
    ind.result = actual === null ? '' : (ind.score >= ind.maxScore && ind.maxScore > 0 ? 'ผ่าน' : 'ไม่ผ่าน');
    out.indicators.push(ind);
  }
  if (out.summary.totalScore === null) {
    var tr = d70findRow(g, /^รวม\|/);
    if (tr >= 0) out.summary.totalScore = d70num(g[tr][4]);
  }
  if (!out.indicators.length) out.warnings.push('ไม่พบตัวชี้วัด TPS ในแท็บ TPS');
  return out;
}

// =========================== RISK SCORING ===========================
function buildRisk70(book, wantFy) {
  var log = null, annualG = null;
  Object.keys(book).forEach(function (n) {
    if (/ลงข้อมูล/.test(n)) log = book[n];
    else if (/สรุปปีงบ/.test(n)) annualG = book[n];
  });
  if (!log) throw new Error('Risk: ไม่พบแท็บ "ลงข้อมูล Risk Scoring"');
  var hr = d70findRow(log, /ประจำเดือน/, 10);
  var H = d70headerIndex(log[hr]);
  var col = function (name) { return H[name] !== undefined ? H[name] : -1; };
  var C = {
    fy: col('ปีงบประมาณ'), mon: col('ประจำเดือน'), cr: col('Current Ratio'), qr: col('Quick Ratio'), cash: col('Cash Ratio'),
    nwc: col('NWC'), nid: col('Ni+Depreciation'), ebitda: col('EBITDA'), net: col('เงินบำรุงคงเหลือ'), risk: col('Risk Scoring')
  };
  var rows = [];
  for (var r = hr + 1; r < log.length; r++) {
    var row = log[r];
    var fy = d70num(row[C.fy]), p = d70period(row[C.mon]), cr = d70num(row[C.cr]);
    if (!fy || cr === null) continue;
    rows.push({ fy: fy, p: p, row: row });
  }
  var fys = rows.map(function (x) { return x.fy; });
  var fy = wantFy || (fys.length ? Math.max.apply(null, fys) : null);
  var monthly = rows.filter(function (x) { return x.fy === fy; }).map(function (x) {
    var row = x.row;
    return {
      month: x.p ? x.p.label : d70str(row[C.mon]), period: d70str(row[C.mon]),
      currentRatio: d70num(row[C.cr]), quickRatio: d70num(row[C.qr]), cashRatio: d70num(row[C.cash]),
      nwc: d70M(d70num(row[C.nwc])), niDep: d70M(d70num(row[C.nid])), ebitda: d70M(d70num(row[C.ebitda])),
      netCash: d70M(d70num(row[C.net])), riskScore: d70num(row[C.risk])
    };
  });
  var annual = [];
  if (annualG) {
    var ah = d70findRow(annualG, /Current Ratio/, 10);
    if (ah >= 0) {
      var A = d70headerIndex(annualG[ah]);
      for (var i = ah + 1; i < annualG.length; i++) {
        var ar = annualG[i], y = d70num(ar[A['ปีงบประมาณ']]), acr = d70num(ar[A['Current Ratio']]);
        if (!y || y < 2500 || acr === null) continue;
        annual.push({ year: y, currentRatio: acr, quickRatio: d70num(ar[A['Quick Ratio']]), cashRatio: d70num(ar[A['Cash Ratio']]), riskScore: d70num(ar[A['Risk Scoring']]) });
      }
    }
  }
  return {
    status: 'ok', fy: fy, monthly: monthly, annual: annual,
    latest: monthly.length ? monthly[monthly.length - 1] : null,
    period: monthly.length ? (monthly[0].month + ' – ' + monthly[monthly.length - 1].month) : '',
    availableFy: fys.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(),
    warnings: monthly.length ? [] : ['ยังไม่มีข้อมูล Risk Scoring ของปีงบ ' + fy]
  };
}

// =========================== PLANFIN ===========================
function buildPlanFin70(g, wantFy) {
  var H = d70headerIndex(g[0]);
  var need = ['TimeID', 'OrgID', 'sort', 'GroupID', 'PlanName', 'ControlAmt', 'AmtX', 'AmtY', 'FYear'];
  need.forEach(function (k) { if (H[k] === undefined) throw new Error('PlanFin: ไม่พบคอลัมน์ ' + k); });
  var recs = [];
  for (var r = 1; r < g.length; r++) {
    var row = g[r], p = d70period(row[H.TimeID]);
    if (!p) continue;
    var org = d70str(row[H.OrgID]);
    if (org && org !== D70_HOSP_CODE) continue;
    if (!d70str(row[H.GroupID])) continue;
    recs.push({
      p: p, fy: d70num(row[H.FYear]) || p.fy, sort: d70num(row[H.sort]), gid: d70str(row[H.GroupID]), name: d70str(row[H.PlanName]),
      planYear: d70num(row[H.ControlAmt]) || 0, planMonth: d70num(row[H.AmtX]) || 0, actual: d70num(row[H.AmtY]) || 0,
      diff: H.Diff !== undefined ? d70num(row[H.Diff]) : null, pct: H.PerDiff !== undefined ? d70num(row[H.PerDiff]) : null
    });
  }
  var fys = recs.map(function (x) { return x.fy; });
  var fy = wantFy || (fys.length ? Math.max.apply(null, fys) : null);
  recs = recs.filter(function (x) { return x.fy === fy; });
  var ords = recs.map(function (x) { return x.p.ord; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  if (!ords.length) return { status: 'empty', fy: fy, monthCount: 0, warnings: ['ยังไม่มีข้อมูล PlanFin ของปีงบ ' + fy] };
  var byMonth = ords.map(function (o) {
    var map = {}; recs.forEach(function (x) { if (x.p.ord === o) map[x.gid] = x; }); return map;
  });
  var labels = ords.map(function (o) { var x = recs.filter(function (z) { return z.p.ord === o; })[0]; return x.p.label; });
  var last = byMonth[byMonth.length - 1];
  var srt = function (gid) { return last[gid] ? last[gid].sort : null; };
  var sRev = srt('P13S'), sExp = srt('P26S');
  var item = function (x) {
    var pct = x.pct !== null ? x.pct : (x.planMonth ? d70r2((x.actual - x.planMonth) / x.planMonth * 100) : 0);
    return {
      code: x.gid, name: x.name, planYear: x.planYear, planMonth: x.planMonth, actual: x.actual,
      diff: x.diff !== null ? x.diff : x.actual - x.planMonth, pct: pct || 0,
      actualM: d70M(x.actual), planMonthM: d70M(x.planMonth), planYearM: d70M(x.planYear)
    };
  };
  var revItems = [], expItems = [];
  Object.keys(last).map(function (k) { return last[k]; }).sort(function (a, b) { return a.sort - b.sort; }).forEach(function (x) {
    if (/S$/.test(x.gid) || (!x.planYear && !x.actual)) return;
    if (sRev !== null && x.sort < sRev) revItems.push(item(x));
    else if (sRev !== null && sExp !== null && x.sort > sRev && x.sort < sExp) expItems.push(item(x));
  });
  var tot = function (gid) {
    var x = last[gid]; if (!x) return null;
    return { planYear: x.planYear, planMonth: x.planMonth, actual: x.actual, actualM: d70M(x.actual), planMonthM: d70M(x.planMonth), planYearM: d70M(x.planYear) };
  };
  var series = function (gid, f) { return byMonth.map(function (m) { return m[gid] ? d70M(m[gid][f]) : null; }); };
  var pctS = function (gid) { return byMonth.map(function (m) { var x = m[gid]; return x && x.planMonth ? d70r2((x.actual - x.planMonth) / x.planMonth * 100) : null; }); };
  var revenue = tot('P13S'), expense = tot('P26S');
  var revPct = revenue && revenue.planMonth ? (revenue.actual - revenue.planMonth) / revenue.planMonth * 100 : 0;
  var expPct = expense && expense.planMonth ? (expense.actual - expense.planMonth) / expense.planMonth * 100 : 0;
  var pass = Math.abs(revPct) <= 5 && Math.abs(expPct) <= 5;
  var out = {
    status: 'ok', fy: fy, monthCount: ords.length, monthLabels: labels, lastMonthLabel: labels[labels.length - 1],
    period: labels[0] + ' – ' + labels[labels.length - 1],
    revItems: revItems, expItems: expItems,
    revenue: revenue, expense: expense, netIncome: tot('P27S'), ebitda: tot('P29S'),
    nwc: tot('P40'), netCash: tot('P70'),
    niMargin: revenue && revenue.actual && last.P27S ? d70r2(last.P27S.actual / revenue.actual * 100) : null,
    trend: { revPlan: series('P13S', 'planMonth'), revAct: series('P13S', 'actual'), expPlan: series('P26S', 'planMonth'), expAct: series('P26S', 'actual'), ni: series('P27S', 'actual') },
    pctDiff: { rev: pctS('P13S'), exp: pctS('P26S') },
    assessment: { pass: pass, label: pass ? 'ผ่านเกณฑ์ ±5%' : 'เกินเกณฑ์ ±5%', revPct: d70r2(revPct), expPct: d70r2(expPct) },
    warnings: []
  };
  return out;
}

// =========================== UNIT COST (รายรพ. รายไตรมาส) ===========================
function buildUC70(g) {
  var hr = d70findRow(g, /หน่วยบริการ/, 6);
  if (hr < 0) throw new Error('Unit cost: ไม่พบแถวหัวตาราง (หน่วยบริการ)');
  var top = g[hr - 1] || [];
  // บล็อกไตรมาส: เริ่มคอลัมน์ D (3) ทุก ๆ 11 คอลัมน์ = 8 ค่า + OP/IP/ผลประเมิน
  var blocks = [];
  for (var c = 3; c < g[hr].length; c += 11) {
    if (!/ต้นทุนบริการผู้ป่วยนอก/.test(d70str(g[hr][c]))) break;
    blocks.push({ col: c, label: d70str(top[c]) });
  }
  var rowsOf = function (b) {
    var out = [];
    for (var r = hr + 1; r < g.length; r++) {
      var row = g[r], code = d70str(row[1]);
      if (!/^\d{5}$/.test(code)) continue;
      var v = function (k) { return d70num(row[b.col + k]); };
      if (v(2) === null) continue;
      out.push({ A: d70str(row[0]), B: code, C: d70str(row[2]), D: v(0), E: v(1), F: v(2), G: v(3), H: v(4), I: v(5), J: v(6), K: v(7),
        OP: v(8), IP: v(9), result: d70str(row[b.col + 10]) });
    }
    return out;
  };
  var pick = null, data = [];
  for (var i = blocks.length - 1; i >= 0; i--) {
    var rs = rowsOf(blocks[i]);
    if (rs.some(function (x) { return x.B === D70_HOSP_CODE; })) { pick = blocks[i]; data = rs; break; }
  }
  var q = (pick || blocks[0]) ? (pick || blocks[0]).label.match(/ไตรมาส\s*(\d)\s*\/\s*(25\d\d)/) : null;
  return {
    status: 'ok', ok: data.length > 0, count: data.length, data: data,
    quarter: q ? parseInt(q[1], 10) : null, fy: q ? parseInt(q[2], 10) : null,
    period: pick ? pick.label : '', updated: new Date().toISOString(),
    quarters: blocks.map(function (b) { return b.label; }),
    warnings: data.length ? [] : ['ชีตยังไม่มีข้อมูล Unit cost ของ รพ.เสลภูมิ จึงแสดงเป็น 0']
  };
}

// =========================== HRD ===========================
function buildHRD70(g) {
  var hr = d70findRow(g, /^ตำแหน่ง\|/, 5);
  if (hr < 0) throw new Error('HRD: ไม่พบหัวตาราง "ตำแหน่ง"');
  var types = g[hr].slice(1).map(d70str);
  var positions = [], total = null;
  for (var r = hr + 1; r < g.length; r++) {
    var name = d70str(g[r][0]); if (!name) continue;
    var vals = {}; types.forEach(function (t, i) { if (t) vals[t] = d70num(g[r][i + 1]) || 0; });
    if (/^รวม/.test(name)) { total = vals; continue; }
    positions.push({ position: name, counts: vals, total: vals['รวม'] || 0 });
  }
  if (!total) {
    total = {}; types.forEach(function (t) { if (t) total[t] = positions.reduce(function (s, p) { return s + (p.counts[t] || 0); }, 0); });
  }
  return { status: 'ok', types: types.filter(Boolean), positions: positions, total: total, grandTotal: total['รวม'] || 0 };
}

// =========================== รายงานต้นทุน (LC/MC รายไตรมาส สะสม) ===========================
function buildCost70(g) {
  var h0 = d70findRow(g, /ปีงบประมาณ/, 10);
  if (h0 < 0) throw new Error('รายงานต้นทุน: ไม่พบแถวหัวตาราง (ปีงบประมาณ)');
  var H = d70headerIndex(g[h0]);
  var keys = Object.keys(H);
  var find = function (re) { for (var i = 0; i < keys.length; i++) if (re.test(keys[i])) return H[keys[i]]; return -1; };
  var cols = {
    lc: [find(/ค่ากลางต้นทุน\s*LC/), find(/^ต้นทุน\s*LC/)],
    drug: [find(/ค่ากลางต้นทุน\s*ค่ายา/), find(/^ต้นทุน\s*ค่ายา/)],
    sci: [find(/ค่ากลางต้นทุน\s*ค่าวัสดุวิทย/), find(/^ต้นทุน\s*ค่าวัสดุวิทย/)],
    nondrug: [find(/ค่ากลางต้นทุน\s*ค่าเวชภัณฑ์/), find(/^ต้นทุน\s*ค่าเวชภัณฑ์/)]
  };
  var rows = [];
  for (var r = h0 + 1; r < g.length; r++) {
    var m = d70str(g[r][0]).match(/^(\d)\s*\/\s*(25\d\d)$/);
    if (!m) continue;
    var rec = { quarter: parseInt(m[1], 10), fy: parseInt(m[2], 10), label: 'Q' + m[1] + '/' + m[2] };
    var has = false;
    Object.keys(cols).forEach(function (k) {
      var mid = d70num(g[r][cols[k][0]]), act = d70num(g[r][cols[k][1]]);
      if (act !== null) has = true;
      rec[k] = { median: mid, actual: act, diff: mid !== null && act !== null ? d70r2(mid - act) : null, pass: mid !== null && act !== null ? act <= mid : null };
    });
    if (has) rows.push(rec);
  }
  var latest = rows.length ? rows[rows.length - 1] : null;
  return { status: 'ok', rows: rows, latest: latest, fy: latest ? latest.fy : null, period: latest ? latest.label : '' };
}

// =========================== รายงานรับ-จ่ายเงินบำรุง ===========================
function buildCash70(book, wantFy) {
  var tabs = Object.keys(book).map(function (n) { var m = n.match(/^ปี\s*(25\d\d)$/); return m ? { name: n, fy: parseInt(m[1], 10) } : null; })
    .filter(Boolean).sort(function (a, b) { return a.fy - b.fy; });
  if (!tabs.length) throw new Error('รับ-จ่าย: ไม่พบแท็บ "ปี25xx"');
  var tab = wantFy ? tabs.filter(function (t) { return t.fy === wantFy; })[0] : tabs[tabs.length - 1];
  if (!tab) return { status: 'empty', fy: wantFy, warnings: ['ไม่พบแท็บ ปี' + wantFy] };
  var g = book[tab.name];
  var hr = d70findRow(g, /^รายการ\|/, 8);
  var periods = g[hr].slice(1).map(function (h) { return d70period(h); });
  var rows = [], filled = 0;
  for (var r = hr + 1; r < g.length; r++) {
    var name = d70str(g[r][0]); if (!name) continue;
    var vals = [], tot = null;
    for (var c = 1; c < g[r].length; c++) {
      if (periods[c - 1]) vals.push(d70num(g[r][c]));
      else if (/รวม/.test(d70str(g[hr][c]))) tot = d70num(g[r][c]);
    }
    vals.forEach(function (v, i) { if (v !== null && v !== 0 && i + 1 > filled) filled = i + 1; });
    rows.push({ name: name, values: vals, total: tot });
  }
  var labels = periods.filter(Boolean).map(function (p) { return p.label; });
  return {
    status: 'ok', fy: tab.fy, title: d70str(d70cell(g, 0, 0)), tab: tab.name, monthLabels: labels, monthsFilled: filled,
    period: filled ? labels[0] + ' – ' + labels[filled - 1] : '', rows: rows
  };
}

// =========================== แผนเงินบำรุง (gviz-compatible grid) ===========================
function buildFinGrid70(g) {
  var title = d70str(d70cell(g, 0, 0));
  var fy = d70fyFromText(title);
  var resCols = [5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49], filled = 0;
  var rows = g.map(function (row) {
    return { c: row.map(function (v) { var n = d70num(v); return { v: n !== null ? n : (d70str(v) === '' ? null : d70str(v)) }; }) };
  });
  g.forEach(function (row) {
    if (!/รวมรายรับ/.test(d70str(row[2]))) return;
    resCols.forEach(function (c, i) { var n = d70num(row[c]); if (n && i + 1 > filled) filled = i + 1; });
  });
  var labels = fy ? d70fyLabels(fy) : [];
  return {
    status: 'ok', fy: fy, title: title, monthLabels: labels, monthsFilled: filled,
    warnings: filled ? [] : ['ยังไม่มีผลการดำเนินงานในชีต'],
    period: filled ? labels[0] + ' – ' + labels[filled - 1] : '',
    table: { rows: rows }
  };
}

// =========================== TEST ===========================
function testData70() {
  ['tps', 'risk', 'planfin', 'uc', 'hrd', 'cost', 'cash', 'fin'].forEach(function (k) {
    try {
      var o = runAction_(k, {}, null);
      Logger.log(k + ': fy=' + o.fy + ' period=' + (o.period || '') + ' warnings=' + JSON.stringify(o.warnings || []));
    } catch (e) { Logger.log(k + ': ERROR ' + e.message); }
  });
}

if (typeof module !== 'undefined') {
  module.exports = { buildTPS70: buildTPS70, buildRisk70: buildRisk70, buildPlanFin70: buildPlanFin70, buildUC70: buildUC70,
    buildHRD70: buildHRD70, buildCost70: buildCost70, buildCash70: buildCash70, buildFinGrid70: buildFinGrid70, d70num: d70num, d70period: d70period };
}
