/**
 * خادم منصة «بين الأطباء» (Google Apps Script).
 *
 * الخصوصية: لا يصل إلى هذا البرنامج عنوان الجهاز (IP) ولا حساب الكاتب، لأن Google لا تمرّرهما إليه.
 * ولا يحفظ وقت وصول المشاركة: يُحفظ يوم النشر فقط. ونص المشاركة التي لا تُنشر يُمحى من الجدول،
 * لكن سجل إصدارات الجدول وسجل التنفيذ في Google قد يحتفظان بأثر منه أو بوقته.
 *
 * التشغيل أول مرة: نفّذ الدالة setup ثم افتح سجل التنفيذ لترى مفتاح الإدارة.
 */
const COLS = ['id', 'n', 'parent', 'topic', 'kind', 'text', 'status', 'reason', 'day'];
const KINDS = ['opinion', 'witness', 'heard', 'question'];
const REASONS = ['personal', 'patient', 'claim', 'insult', 'identity', 'offtopic'];
const MAX_TEXT = 1000;
const MIN_TEXT = 5;
const MAX_PENDING = 300;
const MAX_PER_MINUTE = 30;
const FIRST_TOPIC = {
  id: 't1',
  title: 'انتخابات رئيس فرع نقابة الأطباء بالبصرة',
  question: 'شنو أهم شي تنتظره من رئاسة فرع البصرة بدورتها الجاية؟'
};

function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SHEET')) {
    const book = SpreadsheetApp.create('بين الأطباء: المشاركات');
    book.getSheets()[0].setName('posts').appendRow(COLS);
    p.setProperty('SHEET', book.getId());
  }
  if (!p.getProperty('TOPICS')) p.setProperty('TOPICS', JSON.stringify([FIRST_TOPIC]));
  if (!p.getProperty('KEY')) p.setProperty('KEY', newKey_());
  console.log('مفتاح الإدارة (لا ترسله لأحد): ' + p.getProperty('KEY'));
}

/** نفّذها إذا شككت أن المفتاح وصل إلى غيرك: يبطل القديم ويظهر الجديد في السجل. */
function resetKey() {
  PropertiesService.getScriptProperties().setProperty('KEY', newKey_());
  setup();
}

function newKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }

function doGet() { return run_(feed_); }

function doPost(e) {
  return run_(function () {
    let q;
    try { q = JSON.parse(e.postData.contents); } catch (err) { fail_('bad_request'); }
    if (!q || typeof q !== 'object') fail_('bad_request');
    if (q.a === 'post') return locked_(function () { return post_(q); });
    if (q.a === 'queue' || q.a === 'decide' || q.a === 'topic') {
      const key = PropertiesService.getScriptProperties().getProperty('KEY');
      if (!key || q.key !== key) fail_('bad_key');
      if (q.a === 'queue') return queue_();
      return locked_(function () { return q.a === 'decide' ? decide_(q) : topic_(q); });
    }
    fail_('bad_request');
  });
}

function run_(fn) {
  let out;
  try { out = Object.assign({ ok: true }, fn()); }
  catch (err) {
    if (!err.code) console.error(err.stack || String(err)); // لا يُكتب نص المشاركة في السجل
    out = { ok: false, error: err.code || 'server' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function fail_(code) { const e = new Error(code); e.code = code; throw e; }

function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) fail_('busy');
  try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

function sheet_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('posts');
}

function rows_(sheet) {
  return sheet.getDataRange().getValues().slice(1).map(function (v, i) {
    const o = { row: i + 2 };
    COLS.forEach(function (c, j) { o[c] = v[j]; });
    return o;
  });
}

/** الفاصلة العليا تُبقي القيمة نصًا، فلا تُنفَّذ معادلة ولا يتحول نص إلى رقم أو تاريخ. */
function str_(s) { return s ? "'" + s : ''; }

function topics_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('TOPICS')); }

function clean_(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

function feed_() {
  const posts = [], removed = [], reasons = {};
  rows_(sheet_()).forEach(function (r) {
    if (r.status === 'published') {
      posts.push({ id: r.id, n: r.n, parent: r.parent, topic: r.topic, kind: r.kind, text: r.text, day: r.day });
    } else if (r.status === 'removed') {
      removed.push({ id: r.id, reason: r.reason });
      reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    }
  });
  return { topics: topics_(), posts: posts, removed: removed.slice(-300), reasons: reasons };
}

function post_(q) {
  const cache = CacheService.getScriptCache();
  const count = Number(cache.get('rate') || 0);
  if (count >= MAX_PER_MINUTE) fail_('busy');
  cache.put('rate', String(count + 1), 60);

  if (String(q.text == null ? '' : q.text).length > MAX_TEXT + 200) fail_('long');
  const text = clean_(q.text, MAX_TEXT);
  if (text.length < MIN_TEXT) fail_('short');
  if (KINDS.indexOf(q.kind) < 0) fail_('bad_request');

  const sheet = sheet_(), rows = rows_(sheet);
  let topic = q.topic, parent = '';
  if (q.parent) {
    const p = rows.filter(function (r) { return r.id === q.parent && r.status === 'published' && !r.parent; })[0];
    if (!p) fail_('gone');
    parent = p.id; topic = p.topic;
  }
  if (!topics_().some(function (t) { return t.id === topic; })) fail_('bad_request');
  const pending = rows.filter(function (r) { return r.status === 'pending'; });
  if (pending.length >= MAX_PENDING) fail_('full');
  const same = pending.filter(function (r) { return r.text === text && r.parent === parent; })[0];
  if (same) return { id: same.id };

  const id = 'p' + Utilities.getUuid().replace(/-/g, '');
  sheet.appendRow([id, '', parent, topic, q.kind, str_(text), 'pending', '', '']);
  return { id: id };
}

/** تُرتَّب المشاركات المنتظرة بمعرّف عشوائي لا بوقت الوصول. */
function queue_() {
  const pending = rows_(sheet_()).filter(function (r) { return r.status === 'pending'; })
    .map(function (r) { return { id: r.id, parent: r.parent, topic: r.topic, kind: r.kind, text: r.text }; })
    .sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  return { pending: pending };
}

function decide_(q) {
  const sheet = sheet_(), rows = rows_(sheet);
  const r = rows.filter(function (x) { return x.id === q.id; })[0];
  if (!r || r.status === 'removed') fail_('gone');
  if (q.publish === true) {
    if (r.status === 'published') return {};
    let n = '';
    if (!r.parent) n = rows.reduce(function (m, x) { return Math.max(m, Number(x.n) || 0); }, 0) + 1;
    write_(sheet, r, { n: n, status: 'published', day: Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd') });
  } else {
    if (REASONS.indexOf(q.reason) < 0) fail_('bad_request');
    write_(sheet, r, { text: '', status: 'removed', reason: q.reason, day: '' });
  }
  return {};
}

function write_(sheet, r, change) {
  Object.assign(r, change);
  sheet.getRange(r.row, 1, 1, COLS.length).setValues([COLS.map(function (c) {
    return c === 'text' || c === 'day' ? str_(r[c]) : r[c];
  })]);
}

/** الموضوع الرائج هو الأخير في القائمة. pick يعيد موضوعًا سابقًا إلى الصدارة. */
function topic_(q) {
  if (q.pick) return pick_(q.pick);
  const title = clean_(q.title, 120), question = clean_(q.question, 200);
  if (!title || !question) fail_('short');
  const topics = topics_();
  if (q.isNew === true) topics.push({ id: 't' + (topics.length + 1), title: title, question: question });
  else Object.assign(topics[topics.length - 1], { title: title, question: question });
  PropertiesService.getScriptProperties().setProperty('TOPICS', JSON.stringify(topics));
  return { topics: topics };
}

function pick_(id) {
  const topics = topics_(), chosen = topics.filter(function (t) { return t.id === id; })[0];
  if (!chosen) fail_('gone');
  const next = topics.filter(function (t) { return t !== chosen; }).concat(chosen);
  PropertiesService.getScriptProperties().setProperty('TOPICS', JSON.stringify(next));
  return { topics: next };
}
