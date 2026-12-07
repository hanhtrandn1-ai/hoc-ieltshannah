/**
 * Góc học của Amy – đồng bộ tiến độ qua Google Sheet + AI chấm phát âm (Gemini).
 *
 * CÁCH CÀI (làm 1 lần, khoảng 5 phút):
 * 1. Tạo 1 Google Sheet mới, đặt tên "Amy – tiến độ học".
 * 2. Menu Tiện ích mở rộng → Apps Script. Xoá code mẫu, dán toàn bộ file này vào, bấm Lưu.
 * 3. Bên trái bấm ⚙️ Cài đặt dự án → mục "Thuộc tính tập lệnh" → Thêm:
 *      SYNC_KEY   = một mật khẩu tự đặt, ví dụ amy-2026-hn  (nhập đúng mã này trên web)
 *      GEMINI_KEY = API key Gemini (lấy miễn phí ở https://aistudio.google.com/apikey) – không bắt buộc,
 *                   không có thì web vẫn chấm bằng nhận dạng giọng nói của trình duyệt.
 *      GEMINI_MODEL = (không bắt buộc) mặc định gemini-2.5-flash
 * 4. Bấm Triển khai → Tùy chọn triển khai mới → loại "Ứng dụng web":
 *      Thực thi với tư cách: Tôi  ·  Người có quyền truy cập: Bất kỳ ai
 *    → Triển khai → cấp quyền → copy URL kết thúc bằng /exec.
 * 5. Mở hoc.ieltshannah.com/amy/ → nút ⚙️ "Cài đặt của mẹ" → dán URL + SYNC_KEY → Lưu.
 */
const SHEET_NAME = 'recs';

function doGet() {
  return out_({ ok: true, app: 'amy-sync', time: new Date().toISOString() });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  const P = PropertiesService.getScriptProperties();
  if (!req.key || req.key !== P.getProperty('SYNC_KEY')) return out_({ ok: false, error: 'key' });
  try {
    if (req.action === 'ping') return out_({ ok: true });
    if (req.action === 'sync') return out_(sync_(req.recs || {}));
    if (req.action === 'ai') return out_(ai_(req, P));
    return out_({ ok: false, error: 'action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

/* Each record: id | t (ms) | json. Newer t wins, so phones/tablets can study offline and merge later. */
function sync_(incoming) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const last = sh.getLastRow();
    const rows = last > 1 ? sh.getRange(2, 1, last - 1, 3).getValues() : [];
    const index = {}, all = {};
    rows.forEach(function (r, i) {
      if (!r[0]) return;
      index[r[0]] = i;
      try { all[r[0]] = JSON.parse(r[2]); } catch (e) {}
    });
    let changed = false;
    const append = [];
    Object.keys(incoming).forEach(function (id) {
      const rec = incoming[id];
      if (!rec || typeof rec.t !== 'number') return;
      const cur = all[id];
      if (cur && cur.t >= rec.t) return;
      all[id] = rec;
      const row = [id, rec.t, JSON.stringify(rec)];
      if (id in index) { rows[index[id]] = row; changed = true; }
      else append.push(row);
    });
    if (changed && rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
    if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, 3).setValues(append);
    return { ok: true, recs: all };
  } finally {
    lock.releaseLock();
  }
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, 3).setValues([['id', 't', 'data']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* Gemini listens to the child's recording and scores pronunciation. */
function ai_(req, P) {
  const key = P.getProperty('GEMINI_KEY');
  if (!key) return { ok: false, error: 'no GEMINI_KEY' };
  const model = P.getProperty('GEMINI_MODEL') || 'gemini-2.5-flash';
  const isZh = req.lang !== 'vi';
  const prompt = [
    'You are a kind pronunciation coach for Amy, a 4-year-old Vietnamese girl.',
    isZh ? 'She is learning Mandarin Chinese. Target: "' + req.target + '"' + (req.pinyin ? ' (pinyin: ' + req.pinyin + ')' : '') + (req.meaning ? ', meaning: ' + req.meaning : '') + '.'
         : 'She is learning to read Vietnamese. Target text: "' + req.target + '".',
    'Listen to the audio. Judge only whether she said the target clearly (sounds' + (isZh ? ' and tones' : ' and dấu thanh') + '). Be generous for a 4-year-old.',
    'Reply ONLY JSON: {"score": 0-100, "heard": "what you heard' + (isZh ? ' in hanzi' : '') + '", "tip": "one short encouraging sentence in Vietnamese for her mother, naming the one sound/tone to fix if any"}.',
    'If the audio is silent or unrelated, score 0 and tip asks her to try again louder.'
  ].join('\n');
  const body = {
    contents: [{ parts: [{ inline_data: { mime_type: req.mime || 'audio/wav', data: req.audio } }, { text: prompt }] }],
    generationConfig: { response_mime_type: 'application/json', temperature: 0.2 }
  };
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'gemini ' + res.getResponseCode() };
  const j = JSON.parse(res.getContentText());
  const text = (((j.candidates || [])[0] || {}).content || {}).parts;
  const raw = text && text[0] && text[0].text || '{}';
  let result;
  try { result = JSON.parse(raw.replace(/```json|```/g, '')); } catch (e) { result = { score: null, tip: raw.slice(0, 200) }; }
  return { ok: true, result: result };
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
