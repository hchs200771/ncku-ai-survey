# 成大校友會 AI 課程興趣問卷

## 本機預覽

在 `survey/` 執行 `python3 -m http.server 8000`，開啟 `http://localhost:8000/`。

## 部署

1. 啟用 [Google Apps Script API](https://script.google.com/home/usersettings)，安裝 [clasp](https://github.com/google/clasp) 並執行 `clasp login`。
2. 在 `apps-script/` 執行 `clasp create --type sheets --title "成大校友會 AI 課程問卷"`，再執行 `clasp push`。若建立專案時產生了預設 manifest，先保留本專案的 `appsscript.json` 設定再上傳。
3. 由建立試算表的帳號在 Apps Script 編輯器執行一次 `setup` 並授權，建立「回覆」工作表。
4. 執行 `clasp deploy --description "成大校友會 AI 課程問卷"`。從 Apps Script 的「管理部署」複製網頁應用程式的 `/exec` 網址，貼到 `config.js` 的 `endpoint`，再將 `index.html` 和 `config.js` 發布到 GitHub Pages 的同一目錄。
5. 在無痕視窗開啟 `/exec` 檢查服務狀態，送出一筆測試回覆並確認「回覆」工作表有新增資料，再公開問卷。

**部署限制**  
Google Apps Script 網頁應用程式無法使用 `getActiveSpreadsheet()`。本專案依規格只宣告 `spreadsheets.currentonly`，所以健康檢查可用，但公開的 POST 無法寫入試算表。要啟用寫入，須先同意變更規格，改用完整的 `spreadsheets` 權限及 `openById()`，或改用其他寫入方式。請在確認測試回覆已寫入後再公開問卷。 [容器繫結指令碼](https://developers.google.com/apps-script/guides/bound#special_methods) · [SpreadsheetApp 授權範圍](https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet-app#openById(String))
