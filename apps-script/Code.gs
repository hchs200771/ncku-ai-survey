const RESPONSE_SHEET = "回覆";
const HEADERS = [
  "時間", "稱呼", "系級", "AI 程度", "最想交給 AI 的事",
  "想帶走的成果", "電腦", "Claude 方案", "Email",
  "要通知", "建議方案", "裝置"
];

const ALLOWED = {
  level: ["還沒用過", "偶爾聊天問問題", "會上傳檔案請它整理、分析", "已經會讓 AI 幫我做事（自動化）"],
  outcomes: ["每日股票／新聞報告", "生活小幫手", "個人形象網站"],
  os: ["Mac", "Windows", "還不確定"],
  plan: ["已經有", "還沒有", "不知道是什麼"],
  suggestedPlan: ["每日股票報告", "每日新聞摘要", "回信小幫手", "會議重點整理", "簡報大綱", "記帳整理", "專屬生活小幫手"]
};
const MAX_PER_MINUTE = 20;
const MAX_ROWS = 5000;

function validate_(data) {
  if (!data || typeof data !== "object") return "格式錯誤";
  if (!cleanText_(data.name) || !cleanText_(data.dept)) return "缺少稱呼或系級";
  if (cleanText_(data.weeklyTask).length < 4) return "缺少想交給 AI 的事";
  for (const key of ["level", "os", "plan", "suggestedPlan"]) {
    if (!ALLOWED[key].includes(data[key])) return "選項不正確：" + key;
  }
  if (!Array.isArray(data.outcomes) || data.outcomes.length === 0 || data.outcomes.length > 3
      || !data.outcomes.every(v => ALLOWED.outcomes.includes(v))) return "選項不正確：outcomes";
  const email = cleanText_(data.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Email 格式錯誤";
  return "";
}

function rateLimited_() {
  const cache = CacheService.getScriptCache();
  const key = "count_" + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(count), 120);
  return count > MAX_PER_MINUTE;
}

function doPost(e) {
  let lock;
  let locked = false;
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return json_({ ok: true });
    const invalid = validate_(data);
    if (invalid) return json_({ ok: false, error: invalid });

    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    locked = true;
    if (rateLimited_()) return json_({ ok: false, error: "送出太頻繁，請稍後再試" });
    if (responseSheet_().getLastRow() >= MAX_ROWS) return json_({ ok: false, error: "回覆已達上限" });

    const outcomes = Array.isArray(data.outcomes)
      ? data.outcomes.map(cleanText_).join("、")
      : "";

    responseSheet_().appendRow([
      new Date(), data.name, data.dept, data.level, data.weeklyTask,
      outcomes, data.os, data.plan, data.email,
      data.notify === true, data.suggestedPlan, cleanText_(data.userAgent).slice(0, 200)
    ].map(value => typeof value === "string" ? sheetText_(value) : value ?? ""));
    SpreadsheetApp.flush();
    return json_({ ok: true });
  } catch (error) {
    return json_({ ok: false, error: error.message });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: "ncku-ai-survey" });
}

function setup() {
  responseSheet_().setFrozenRows(1);
}

function responseSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error("找不到試算表。");

  const sheet = spreadsheet.getSheetByName(RESPONSE_SHEET)
    || spreadsheet.insertSheet(RESPONSE_SHEET);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function cleanText_(value) {
  return typeof value === "string" ? Array.from(value.trim()).slice(0, 500).join("") : "";
}

function sheetText_(value) {
  const text = cleanText_(value);
  // Keep user-provided formulas as literal text in Sheets.
  return /^[=+\-@']/.test(text) ? "'" + text : text;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
