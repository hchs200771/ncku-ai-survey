const RESPONSE_SHEET = "回覆";
const HEADERS = [
  "時間", "稱呼", "系級", "AI 程度", "最想交給 AI 的事",
  "想帶走的成果", "電腦", "Claude 方案", "LINE", "Email",
  "要通知", "建議方案", "裝置"
];

function doPost(e) {
  let lock;
  let locked = false;
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return json_({ ok: true });

    lock = LockService.getScriptLock();
    lock.waitLock(10000);
    locked = true;

    const outcomes = Array.isArray(data.outcomes)
      ? data.outcomes.map(cleanText_).join("、")
      : "";

    responseSheet_().appendRow([
      new Date(), data.name, data.dept, data.level, data.weeklyTask,
      outcomes, data.os, data.plan, data.line, data.email,
      data.notify === true, data.suggestedPlan, data.userAgent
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
  PropertiesService.getScriptProperties()
    .setProperty("SHEET_ID", SpreadsheetApp.getActiveSpreadsheet().getId());
  responseSheet_().setFrozenRows(1);
}

function responseSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  const spreadsheet = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error("找不到試算表，請先在編輯器執行 setup()。");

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
