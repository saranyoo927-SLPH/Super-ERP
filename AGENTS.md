# SELAPHUM HOSPITAL SMART ERP — บริบทโปรเจกต์

> ไฟล์นี้ให้ AI (Codex / Claude) อ่านก่อนเริ่มงานทุกครั้ง
> AGENTS.md และ CLAUDE.md มีเนื้อหาเหมือนกัน ถ้าแก้ไฟล์หนึ่ง ต้องแก้อีกไฟล์ให้ตรงกันด้วย

## 1. ภาพรวมระบบ

- ชื่อระบบ: **ระบบสารสนเทศเพื่อการบริหาร โรงพยาบาลเสลภูมิ / SELAPHUM HOSPITAL SMART ERP**
- เจ้าของ: กลุ่มงานประกันสุขภาพ ยุทธศาสตร์ โรงพยาบาลเสลภูมิ จ.ร้อยเอ็ด (ผู้ดูแล: ศรัญญู ทิพประมวล)
- ผู้ใช้หลัก: ผู้บริหารโรงพยาบาล / คณะกรรมการบริหาร (ดูภาพรวม ไม่ใช่ผู้ใช้สายเทคนิค)
- รูปแบบ: Dashboard **ไฟล์ HTML ไฟล์เดียว (single-file)** หลายแท็บ ไม่มี build step ไม่มี backend ของตัวเอง
- Deploy: GitHub Pages → https://saranyoo927-slph.github.io/Super-ERP/ (branch `main`)
- ไลบรารี: Chart.js (CDN), Google Fonts (CDN)
- ธีม: navy / teal dark theme, ฟอนต์ TH Sarabun New

## 2. ไฟล์สำคัญ

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | **ไฟล์ dashboard หลัก** (ทุกแท็บอยู่ในไฟล์นี้; GitHub Pages เปิดไฟล์นี้) |
| `tps_live_patch.js` | patch ของแท็บ TPS Score |
| `risk_live_patch.js` | patch ของแท็บ Risk Score |
| `unitcost_update.js` | สคริปต์อัปเดตแท็บ Unit Cost |
| `richmenu_befast.jpg`, `richmenu_befast.png`, `richmenu_befast2.png` | รูป rich menu ของโปรเจกต์อื่น (LINE BEFAST) — **ไม่เกี่ยวกับ dashboard ห้ามแก้ ห้ามลบ** |

> ก่อนแก้ ให้ตรวจว่า index.html โหลดไฟล์ .js ตัวไหนบ้าง (ดูแท็ก `<script src=...>`) และไฟล์ .js ตัวไหนไม่ได้ถูกใช้แล้ว ให้รายงานก่อน ห้ามลบเอง

## 3. แท็บและแหล่งข้อมูล (ตรวจจากโค้ดและทดสอบ GAS จริงเมื่อ 1 ธ.ค. 2569)

> ทุกแท็บโหลดแบบเรียงชั้น (fallback): ลองแหล่งแรกก่อน ไม่สำเร็จจึงไปชั้นถัดไป ชั้นสุดท้ายคือ **ค่าปี 2569 ที่ hardcode ไว้**
> ค่าคงที่ URL ทั้งหมดอยู่ที่ `index.html` ส่วน `// ==================== CONFIGURATION ====================` (ประมาณบรรทัด 3422–3505)

| แท็บ (`data-tab`) | ลำดับ fallback | ชั้นสุดท้าย (hardcode) | หมายเหตุ |
|---|---|---|---|
| ภาพรวม ERP (`erp-overview`) | การ์ดดึงค่าจากแท็บอื่นหลังแท็บนั้นโหลดเสร็จ; การ์ด TPS/Risk ถูกแก้โดย `tps_live_patch.js` / `risk_live_patch.js`; การ์ดบุคลากรรอ `D70.hrd` | การ์ดบุคลากร `446`, ป้าย `Q1/2569`, `ก.พ. 2569`, `ต.ค.68–ก.พ.69` อยู่ใน HTML | การ์ด TPS/Risk ไม่มี id — patch หาโดยข้อความใน `.st` |
| Billing (`erp-billing`) | `NHSO_BILLING_URL?action=all&fy=2570` | ไม่มี (แสดงข้อความเตือน) | **dynamic แล้ว ปี 2570** (ไม่ได้ hardcode) |
| KPI (`erp-kpi`) | ① `KPI_WEB_APP_URL?action=kpi&fy=2570` (KPI70 — **ทำงานแล้ว**) → ② `GS_WEB_APP_URL?action=all` → ③ gviz ชีต `KPI69` | รายการ KPI 82 ตัวของปี 2569 | โหลด KPI70 สำเร็จ → `KPI_MODE_70 = true`, เขียนหัวข้อ/dropdown เดือน (ต.ค. 69–ก.ย. 70) ใหม่, ปิดการคิดคะแนน 1–5 แบบเดิม, แสดงแถบสถานะผ่าน `slpKpiNote()` |
| แผนงบประมาณ (`overview`) | ① `json.budget` จาก KPI70 (แท็บ `Budget Control70`) → ② `GS_WEB_APP_URL` → ③ gviz `Budget Control` | รายการโครงการ "ปี 2569" | แสดงเฉพาะโครงการ active เรียงยอดใช้จ่าย มาก→น้อย (top 10) · ⚠️ ดูหมายเหตุ `budget.fiscalYear` ในส่วนที่ 4 |
| TPS Score (`tps-score`) | ① `D70.tps` → ② `TPS__WEB_APP_URL?action=tps` | `renderTPSChartsHardcoded()` ใน `tps_live_patch.js` | วงแหวนสีน้ำเงิน/navy |
| Risk Score (`risk-score`) | ① `D70.risk` → ② `GS_WEB_APP_URL?action=risk` → ③ gviz | `RISK_FALLBACK` (ต.ค.68–เม.ย.69, รายปี 2562–2569) ใน `risk_live_patch.js` | วงแหวนสีแดงเข้ม |
| PlanFin (`planfin`) | ① `D70.planfin` → ② `PF_WEBAPP_URL` (**ยังว่าง**) → ③ gviz ชีต `สรุปPlanfin` | ตัวเลข 5 เดือน ต.ค.68–ก.พ.69 ใน `renderPlanFinCharts()` | NI รายเดือน + ผลประเมินผ่าน/ไม่ผ่าน |
| แผนเงินบำรุง (`finance`) | ① `D70.fin` → ② gviz (`FIN_SHEET_ID`) → ③ `FIN_WEBAPP_URL` | ตัวเลข ต.ค.68–ก.พ.69 | ถ้า `D70.fin.monthsFilled === 0` → `SLP_EMPTY('tab-finance')` + `SLP_EMPTY('erpOvFinance')` แสดง 0 (ไม่ย้อนไปใช้ปีเก่า) |
| Unit Cost (`unitcost`) | ① `D70.uc` → ② `UC_WEBAPP_URL` | Q2/2569 จาก `unitcost_update.js` (+ Q4/2568 ใน `UC_Q4`) | ถ้า `D70.uc.status==='ok'` แต่ `!ok` (ไม่มีข้อมูล รพ.เสลภูมิ) → `SLP_EMPTY` แท็บ + การ์ดภาพรวม OPD/IPD แสดง 0 · ถ้าใช้ fallback `unitcost_update.js` จะเขียนหัวแท็บว่า "Q2/2569 — Live Data" |

ไฟล์ `.js` ที่ `index.html` โหลด (ท้ายไฟล์): `tps_live_patch.js`, `risk_live_patch.js`, `unitcost_update.js` — **ใช้งานอยู่ทั้ง 3 ไฟล์**

`slpFyNote()` จะแสดงแถบ "ปีงบ …" บนแท็บ TPS/Risk/PlanFin/เงินบำรุง/Unit Cost และแก้เลขปี (และเลข `Q?/25xx` เมื่อมี `src.quarter`) ในหัวข้อให้อัตโนมัติ **เฉพาะเมื่อ Data70 ส่งข้อมูลแท็บนั้นมา** · แท็บ KPI ใช้ `slpKpiNote()` (เรียก `slpFyNote` ภายใน) · แผนงบประมาณยังไม่มีแถบนี้

ระหว่างโหลด สคริปต์ `#slp-zero` ใน `<head>` จะแสดงตัวเลขทุกแท็บเป็น 0 จนคำขอไป Google ทั้งหมดเสร็จ (สูงสุด 45 วินาที) · `window.SLP_EMPTY(el)` = ล็อกพื้นที่นั้นให้เป็น 0 ถาวรเมื่อชีตปีนี้ยังไม่มีข้อมูล

> ⚠️ 1 ธ.ค. 2569 มีการแก้ `index.html` ตรงบน `main` 6 commit — merge เข้า `fy2570` แล้ว (commit `9082d59`) · ต่อจากนี้ให้แก้ใน `fy2570` เท่านั้น

## 4. GAS Web App (แหล่งข้อมูลสด)

ผลทดสอบ GET (อ่านอย่างเดียว) เมื่อ 1 ธ.ค. 2569:

| ค่าคงที่ใน index.html | URL (`…/macros/s/<ID>/exec`) | ผลทดสอบ |
|---|---|---|
| `NHSO_BILLING_URL` | `AKfycbx_yyoCV0PONUepW6R4jIYP_0dkepKBdk5AGQqEN-AouPLT2LaJDfBW_axvORe6gTN2HQ` | ✅ 200 · `fiscalYear: 2570` · `version: FY2570-1` · อ่านชีต 2570 (`1tS153…`) · ข้อมูล ต.ค.69–พ.ย.69 |
| `DATA70_URL` | `AKfycbyMOLe9Dv8tbAbDPlybZW0z1E8UekssbqQ1LMToivA_PvuGvKAIEcc9OF-qtxnQx2iPMA` | ✅ 200 (`?action=all`) · เป็นโค้ด `Data70.gs` แล้ว (ตรวจ 30 ธ.ค. 2569) · คีย์ `tps, risk, planfin, uc, hrd, cost, cash, fin` · แคช 5 นาที (`&nocache=1` ข้ามแคช) |
| `UC_WEBAPP_URL` | `AKfycbzw0rVAXiqBQQ6lQv8NWG95igDr0pcBSh6M2DJkKNOj5IRPFGQEbYeC3q6ZZxo-dvXz` | ไม่ได้ทดสอบรอบนี้ · อ่านชีต `ชีต1` |
| `GS_WEB_APP_URL` (KPI/Budget/Risk ปี 2569) | `AKfycbyyYZaFAU-z5qAs8ZO2TtrfxyRHSMrsVV1QeOyN-xW0wYtWAWnRPqNCiEYLbY9V3yBJYQ` | ไม่ได้ทดสอบรอบนี้ |
| `TPS__WEB_APP_URL` | `AKfycbz5crl4ztfJmbtGL9uZr5Zieyr2ILQ2rY4cskDpN1henYWer89iVwAgNQPptZV_hWRbSw` | ไม่ได้ทดสอบรอบนี้ |
| `FIN_WEBAPP_URL` | `AKfycbxbeytZWxq5Twiw-UEXaoIv4-Z5lW0-U8rHM16w2QKk5_BNRxIPsIifowUH4xQK-FxX` | ไม่ได้ทดสอบรอบนี้ |
| `KPI_WEB_APP_URL` (KPI70.gs) | `AKfycbzezVYrZszRyoPbmRzUg_Dwuc_Nwy6oTuCbBooS_RbIOUfygPaHvpusSaV3-JArfCpYlA` | ✅ 200 (`?action=kpi&fy=2570`) · `fiscalYear: 2570` · keys `success, fiscalYear, timestamp, kpi, budget` · `kpi.items` 33 ตัวชี้วัด · เดือน ต.ค. 69–ก.ย. 70 · **ยังไม่มีผลงานรายเดือน** (kpiMonthly ว่างทุกตัว) · ยังไม่กำหนดเป้า 17 ตัว · `budget.tab = Budget Control70`, 79 โครงการ แต่ **`budget.fiscalYear = 2569`** (อ่านจากชื่อแผนแถวบนของแท็บ — ต้องตรวจว่าชื่อแผนในชีตยังเป็นปี 2569 หรือข้อมูลยังเป็นปีเก่า) |
| `PF_WEBAPP_URL` | — | **ยังไม่มี URL — คงค่าว่างไว้** |

URL ที่ **ห้ามใช้แล้ว**:
- `AKfycbzbWVxL0JqeaGBUP0pezOWVjCt_9Yx9vwYrKlcGfD2Ul6-sRrSF_egrE6P04MAbrR6U` — คืน 404 (deployment ถูกลบ/ปิดแล้ว)
- `AKfycbyArHIuQ3DJzu2sanQz88GgaMqz-r6C84YfCfcZr-QV8kCk8gX1ykW6yn70iSppcVLI` — Billing ปี 2569 (ชีต `1RA1fH…`, ต.ค.68–ก.ย.69, ไม่มี `fiscalYear`, warning `ipSum: Sheet not found: ip sum`) เก็บไว้อ้างอิงเท่านั้น

### Billing (FY2570) — keys ที่ได้จริง
```
success, version, fiscalYear, timestamp, source, pivot, pivotMap, smt, op, opFixed, ip, ipSum,
anc, telemed, changeRight, hcDrug, ofc, lgo, otherFunds, kidney, rh, ktpClaim, mophClaim,
instrument, cataract
```
- `source.sheetId` ต้องเป็น `1tS153Tcczis5EfavPCIJlXHt5OrRdH2quF0bR0iSPs4`
- ข้อมูลรายเดือนใช้ป้ายแบบ `ต.ค. 69`, `พ.ย. 69` (มีเว้นวรรค)

### Data70 (FY2570) — ที่โค้ดคาดหวัง
- `d70Get()` เรียก `DATA70_URL + '?action=all'` ครั้งเดียว แล้วทุกแท็บใช้ผลชุดเดียวกัน (`D70`)
- keys ที่โค้ดอ่าน: `tps`, `risk`, `planfin`, `fin`, `uc`, `hrd` (แต่ละตัวมี `fy`, `period`, `warnings`)
- deploy `Data70.gs` แล้ว (ธ.ค. 2569) แก้โค้ดครั้งต่อไปให้ออก New version บน deployment เดิม
- ชีตต้นทาง 8 ไฟล์ตั้งการแชร์เป็น "จำกัด" (repo นี้เป็น public และรหัสชีตอยู่ใน `Data70.gs`) **ห้ามเปิดเป็น "ทุกคนที่มีลิงก์"** · Data70 อ่านด้วยสิทธิ์เจ้าของสคริปต์

### กติกาการเรียก GAS
```js
fetch(GAS_URL, { redirect: 'follow' })
  .then(r => r.json())
```
- **ต้องใส่ `redirect: 'follow'` เสมอ**
- แหล่งข้อมูลหลักต้องเป็น GAS Web App · **ห้ามเพิ่มการใช้ Google Visualization API (gviz) ใหม่** แต่ fallback gviz เดิม (KPI, Budget, Risk, PlanFin, Finance) คงไว้ได้ ห้ามลบโดยไม่ได้สั่ง
- ทดสอบ GAS ได้เฉพาะ GET ที่อ่านอย่างเดียว ห้ามเรียก action ที่เขียนข้อมูล
- ถ้าแก้โค้ด GAS แล้ว deploy ด้วย *Manage deployments → Edit → New version* URL จะคงเดิม
  (ห้ามสร้าง New deployment ถ้าไม่จำเป็น เพราะจะได้ URL ใหม่)

## 5. เป้าหมายรอบนี้: อัปเดตเป็นปีงบประมาณ 2570

- ปีงบ 2570 = **ต.ค. 2569 – ก.ย. 2570** (เดือนแรกของปีงบคือ ต.ค.; เรียงเดือน ต.ค. → ก.ย. เสมอ)
- แหล่งข้อมูลใหม่: Google Sheet **"NHSO DATA SELAPHUM 2570"**
  - Sheet ID ปี 2570: `1tS153Tcczis5EfavPCIJlXHt5OrRdH2quF0bR0iSPs4`
  - Sheet ID ปี 2569 (ของเดิมที่ Billing GAS ใช้อยู่): `1RA1fHBfmC1xnkvtPWxtk23PlCP132L-tMqHY-cNoYUM`
  - การย้ายไปปี 2570 = แก้ Billing GAS ให้ `SpreadsheetApp.openById()` ชี้ไป Sheet ID ปี 2570
    และตรวจว่าชื่อชีตย่อยทั้ง 13 ชีตในไฟล์ปี 2570 ตรงกับปี 2569 (ถ้าไม่ตรงให้รายงานก่อน)
- งานที่ต้องทำ (ทำทีละข้อ ทดสอบ แล้ว commit ก่อนขึ้นข้อถัดไป):
  1. สำรวจทุกจุดที่ผูกกับปี 2569 (ชื่อปี, ช่วงเดือน, ค่าคงที่, ข้อความหัวแท็บ) แล้วรายงานก่อนแก้
  2. แท็บ Billing: เปลี่ยนจาก hardcode → ดึงจาก Billing GAS (ปรับ GAS ให้อ่านชีตปี 2570)
  3. แท็บ Unit Cost: ชี้ไปข้อมูลปี 2570
  4. แท็บ PlanFin / TPS / Risk Score / แผนเงินบำรุง: อัปเดตค่าปี 2570 (ถ้ายังไม่มีข้อมูล ให้แสดง "รอข้อมูล" ไม่ใช่ตัวเลขปีเก่า)
  5. แท็บภาพรวม ERP: ตรวจว่าการ์ดทุกใบดึงค่าปี 2570 แล้ว
- เป้าหมายรองที่ต้องรองรับ: รายงานการรับเงินชดเชย สปสช. ปีงบ 2570 สำหรับคณะกรรมการบริหารโรงพยาบาล

## 6. กติกาการแก้โค้ด (ต้องปฏิบัติตาม)

1. **คงเป็นไฟล์ HTML ไฟล์เดียว** ห้ามแยก CSS/JS ออกเป็นไฟล์ใหม่ (ยกเว้นไฟล์ patch ที่มีอยู่แล้ว)
2. **แก้ทีละแท็บ** ห้ามรื้อแท็บอื่นที่ไม่เกี่ยวข้อง และห้ามเปลี่ยนธีม/ฟอนต์/สีโดยไม่ได้สั่ง
3. ข้อความบนหน้าจอเป็น **ภาษาไทย**, ปีแสดงเป็น **พ.ศ.**, ตัวเลขคั่นหลักพัน (`toLocaleString('th-TH')`), เงินแสดงหน่วย บาท / ล้านบาท
4. ทุกแท็บที่ดึง GAS ต้องมี **loading state** + **fallback** + ข้อความแจ้งเมื่อโหลดไม่สำเร็จ ห้ามปล่อยหน้าว่างหรือกราฟพัง
5. **ห้ามใส่ข้อมูลระบุตัวบุคคล (PII)** เช่น ชื่อผู้ป่วย HN CID ลงในไฟล์ เพราะ repo นี้เป็น public
6. ห้าม commit ไฟล์ Excel/CSV ต้นฉบับที่มีข้อมูลรายบุคคล (เพิ่มลง `.gitignore`)
7. ก่อนแก้ใหญ่ ให้เสนอแผนก่อน เมื่อแก้เสร็จให้สรุปสั้น ๆ ว่าแก้อะไร ไฟล์ไหน บรรทัดไหน
8. หลังแก้ ให้ตรวจว่าไม่มี JS error ใน console และกราฟ Chart.js ถูก destroy ก่อนวาดใหม่ (กัน canvas ซ้อน)
9. ตัวเลขทุกตัวต้องมาจากข้อมูลจริง ห้ามสร้างตัวเลขตัวอย่างขึ้นมาเองโดยไม่แจ้ง

## 7. การทดสอบ

- เปิดด้วย VS Code extension **Live Server** แล้วตรวจ DevTools (F12):
  - Console: ไม่มี error สีแดง
  - Network: request ไป `script.google.com` ได้ status 200 และ JSON มี keys ครบ
- ตรวจทุกแท็บทั้งบนจอกว้างและจอแคบ (มือถือ)

## 8. Git workflow

- ทำงานใน branch `fy2570` ห้ามแก้ `main` ตรง ๆ
- commit ทีละงาน ข้อความ commit เป็นภาษาไทยได้ เช่น `FY2570: Billing tab ดึงข้อมูลจาก GAS`
- merge เข้า `main` เมื่อทดสอบครบแล้วเท่านั้น (GitHub Pages จะอัปเดตเองภายใน 1–2 นาที)

## 9. การแบ่งงาน Claude / Codex

- Claude: วางแผน, ปรับโครงสร้าง, งานที่แก้หลายจุดในไฟล์ใหญ่
- Codex: งานย่อยที่ชัดเจน, แก้บั๊กเฉพาะจุด, review diff
- ห้ามสองตัวแก้ไฟล์เดียวกันพร้อมกัน — ทำทีละตัว และ commit คั่นทุกครั้ง
