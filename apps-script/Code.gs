/** ปฏิทินกิจกรรมหน่วย รพ.กองบิน กองบิน 5 (ฝั่งเซิร์ฟเวอร์) */
const SHEET_NAME = 'Events';
const HEADERS = ['id','title','date','category','owner','status','notes','updatedAt'];

function doGet() {
  return ContentService.createTextOutput('Calendar API');
}

/** หน้าเว็บบน GitHub Pages เรียกใช้ผ่านฟังก์ชันนี้ */
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const req = JSON.parse(e.postData.contents);
    const api = { getEvents, getCategories, saveEvents, deleteEvent, saveCategory, deleteCategory };
    if (!Object.prototype.hasOwnProperty.call(api, req.fn)) throw new Error('คำสั่งไม่ถูกต้อง');
    // การอ่านต้องใช้รหัสเข้าดู ส่วนการแก้ไขตรวจ EDIT_PIN ในฟังก์ชันนั้นเอง
    if (req.fn === 'getEvents' || req.fn === 'getCategories') checkPin_(req.view, 'VIEW_PIN');
    return out({ ok: true, data: api[req.fn].apply(null, req.args || []) });
  } catch (err) {
    return out({ ok: false, error: err.message });
  }
}

/** รันครั้งเดียวจากตัวแก้ไขสคริปต์ เพื่อสร้างชีต */
function setup() { getSheet_(); getCatSheet_(); }

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange('A:H').setNumberFormat('@'); // เก็บเป็นข้อความ กันวันที่เพี้ยน
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function getEvents() {
  const rows = getSheet_().getDataRange().getDisplayValues().slice(1);
  return rows.filter(r => r[0]).map(r => Object.fromEntries(HEADERS.map((h, i) => [h, r[i]])));
}

function checkPin_(pin, key) {
  key = key || 'EDIT_PIN';
  const real = PropertiesService.getScriptProperties().getProperty(key);
  if (!real) throw new Error('ยังไม่ได้ตั้ง ' + key + ' ใน Script properties');
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails_' + key) || 0);
  if (fails >= 10) throw new Error('ใส่รหัสผิดหลายครั้ง กรุณารอ 10 นาที');
  if (String(pin) !== real) {
    cache.put('fails_' + key, String(fails + 1), 600);
    throw new Error('รหัสไม่ถูกต้อง');
  }
}

function clean_(ev) {
  const text = (v, n) => String(v || '').trim().slice(0, n);
  const o = {
    id: text(ev.id, 60), title: text(ev.title, 200), date: text(ev.date, 10),
    category: text(ev.category, 20), owner: text(ev.owner, 100),
    status: text(ev.status, 20), notes: text(ev.notes, 1000),
    updatedAt: new Date().toISOString()
  };
  if (!o.id || !o.title || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw new Error('ข้อมูลไม่ครบหรือไม่ถูกต้อง');
  return o;
}

/** เพิ่มหรือแก้ไข (รับหลายรายการ สำหรับงานทำซ้ำ) */
function saveEvents(list, pin) {
  checkPin_(pin);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getSheet_();
    const ids = sh.getDataRange().getDisplayValues().map(r => r[0]);
    list.slice(0, 24).forEach(ev => {
      const o = clean_(ev);
      let row = ids.indexOf(o.id) + 1;
      if (row < 2) { ids.push(o.id); row = ids.length; }
      sh.getRange(row, 1, 1, HEADERS.length).setNumberFormat('@')
        .setValues([HEADERS.map(h => /^[=+\-@]/.test(o[h]) ? "'" + o[h] : o[h])]);
    });
    SpreadsheetApp.flush();
    return getEvents();
  } finally { lock.releaseLock(); }
}

function deleteEvent(id, pin) {
  checkPin_(pin);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getSheet_();
    const row = sh.getDataRange().getDisplayValues().map(r => r[0]).indexOf(id) + 1;
    if (row > 1) sh.deleteRow(row);
    SpreadsheetApp.flush();
    return getEvents();
  } finally { lock.releaseLock(); }
}

/** หมวดหมู่ (เก็บในชีต Categories: id, label, color) */
const CAT_DEFAULTS = [
  ['clinical', 'คลินิกและฉุกเฉิน', 'indigo'],
  ['safety', 'นิรภัยและ 5 ส.', 'emerald'],
  ['admin', 'ธุรการ/IT/พัสดุ/การเงิน', 'amber'],
  ['maintenance', 'ซ่อมบำรุง', 'purple']
];

function getCatSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Categories');
  if (!sh) {
    sh = ss.insertSheet('Categories');
    sh.getRange('A:C').setNumberFormat('@');
    sh.getRange(1, 1, CAT_DEFAULTS.length + 1, 3).setValues([['id', 'label', 'color']].concat(CAT_DEFAULTS));
    sh.setFrozenRows(1);
  }
  return sh;
}

function getCategories() {
  return getCatSheet_().getDataRange().getDisplayValues().slice(1)
    .filter(r => r[0]).map(r => ({ id: r[0], label: r[1], color: r[2] }));
}

function saveCategory(cat, pin) {
  checkPin_(pin);
  const id = String(cat.id || '').replace(/[^\w-]/g, '').slice(0, 20);
  const label = String(cat.label || '').trim().replace(/^[=+\-@]+/, '').slice(0, 60);
  const color = String(cat.color || '').replace(/[^a-z]/g, '').slice(0, 12);
  if (!id || !label) throw new Error('กรุณาใส่ชื่อหมวดหมู่');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getCatSheet_();
    const ids = sh.getDataRange().getDisplayValues().map(r => r[0]);
    const row = ids.indexOf(id) + 1 || ids.length + 1;
    sh.getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[id, label, color]]);
    SpreadsheetApp.flush();
    return getCategories();
  } finally { lock.releaseLock(); }
}

/** ลบหมวดหมู่ โดยย้ายกิจกรรมในหมวดนั้นไปหมวด moveTo ก่อน */
function deleteCategory(id, moveTo, pin) {
  checkPin_(pin);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getCatSheet_();
    const ids = getCategories().map(c => c.id);
    if (ids.length < 2) throw new Error('ต้องมีอย่างน้อย 1 หมวดหมู่');
    if (id === moveTo || ids.indexOf(id) < 0 || ids.indexOf(moveTo) < 0) throw new Error('ข้อมูลหมวดหมู่เปลี่ยนแล้ว กรุณารีเฟรช');
    const events = getSheet_();
    events.getDataRange().getDisplayValues().forEach((r, i) => {
      if (i && r[3] === id) events.getRange(i + 1, 4).setValue(moveTo);
    });
    sh.deleteRow(sh.getDataRange().getDisplayValues().map(r => r[0]).indexOf(id) + 1);
    SpreadsheetApp.flush();
    return { categories: getCategories(), events: getEvents() };
  } finally { lock.releaseLock(); }
}
