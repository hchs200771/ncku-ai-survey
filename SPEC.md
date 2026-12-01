# Task: Interactive interest survey for 成大校友會 AI 課程 (GitHub Pages + Google Apps Script + Google Sheet)

## Context
Instructor 黃冠學 (成大物理系 100 級) is promoting a 3-hour Claude Code beginner class for NCKU alumni (mostly 40–70 years old, worked for years, not programmers). This survey is shared via a QR code on the poster BEFORE sign-up. Goal: collect what alumni most want AI to do for them, and show off "AI 人的實力" — it must feel noticeably better than a Google Form: one question per screen, smooth, warm, friendly, large text, and a personalised result card at the end.

All UI copy in Traditional Chinese (Taiwan). Polite, warm tone using 您 (respondents are NCKU alumni of all ages; never call them 學長姊 and never call the instructor 學弟 — the instructor speaks as 講師). No emoji.

## Files to create (only inside this `survey/` folder)
- `index.html` — single self-contained page (inline CSS + JS; inline SVG for illustrations). No frameworks, no external scripts. Google Fonts allowed only for "Noto Sans TC" with system fallback `"PingFang TC","Noto Sans TC","Heiti TC",sans-serif`.
- `config.js` — `window.SURVEY_CONFIG = { endpoint: "" };` (endpoint filled in after the Apps Script deploy). `index.html` loads it with `<script src="config.js">`.
- `apps-script/Code.gs` — backend.
- `apps-script/appsscript.json` — manifest: timeZone "Asia/Taipei", runtimeVersion "V8", `webapp: { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" }`, oauthScopes only `https://www.googleapis.com/auth/spreadsheets.currentonly`.
- `README.md` — short deploy steps (clasp create --type sheets, push, deploy; paste the /exec URL into config.js).

## Visual style (match the course poster)
- Cream background (#FFF8EE), dark navy text (#1B2240), accent blue (#2F6BFF), highlight yellow (#FFD84D), green checks (#22A36B), orange (#F07A1F).
- A small cute cartoon robot (inline SVG: round head, antenna, big cyan eyes, blush, smile) that appears in the corner and "reacts" (small bounce/wave CSS animation) when an answer is chosen.
- Thin progress bar at the top ("第 2 / 6 題").
- Mobile-first (most people open from LINE on a phone): max-width 560px centred, 16px side padding, base font ≥ 18px, tap targets ≥ 52px tall. Works at 360px width with no horizontal scroll.
- Smooth slide/fade transitions between screens; respects `prefers-reduced-motion`.
- Option cards: big rounded cards with an inline SVG icon each; selected state = blue border + check.

## Screens (one per screen; Back button on every screen after the first; Enter/next buttons disabled until required input is valid)
0. Welcome: headline「不會寫程式，也能讓 AI 幫你做萬事」, sub「花 1 分鐘告訴講師，您最想讓 AI 幫您做什麼？課程會依大家的回答設計。」, small line「成大校友會｜AI 實作課・講師 黃冠學（物理系 100 級）」. Button「開始」.
1. 怎麼稱呼您？ Two fields: 稱呼 (required, placeholder「例如：王大明」) and 系級 (required, placeholder「例如：物理 85 級」).
2. 您現在用 AI 到哪一步？ single choice:
   - 還沒用過
   - 偶爾聊天問問題
   - 會上傳檔案請它整理、分析
   - 已經會讓 AI 幫我做事（自動化）
3. 您每週重複做、最想交給 AI 的一件事是什麼？ textarea (required, ≥ 4 chars) + tappable example chips that fill the textarea: 「整理股票資料寫報告」「每天看新聞抓重點」「回 Email、LINE 訊息」「整理會議紀錄」「做簡報」「記帳、整理收據」.
4. 三個成果，您最想帶走哪些？（可複選，至少一個） multi choice with one-line description each:
   - 每日股票／新聞報告 — 設定排程，每天自動送到
   - 生活小幫手 — 幫你回信、整理會議重點
   - 個人形象網站 — 做出可以分享的個人網頁
5. 上課要用的電腦 — two single-choice groups on one screen: 電腦：Mac / Windows / 還不確定；Claude 付費方案：已經有 / 還沒有 / 不知道是什麼. Small note「沒有也沒關係，課前會教您準備。」
6. 想收到開課通知嗎？（選填） fields LINE ID and Email (both optional; validate Email format only if filled) + checkbox「我想收到開課通知」. Small privacy note「資料只用於這次課程聯絡，不會外流。」 Button「送出」.
7. Result: "您的 AI 小幫手計畫" card, personalised and generated client-side (no API calls):
   - Greeting with their 稱呼.
   - Map the screen-3 free text by keyword rules to a suggested plan: stock/股/財報/投資 → 每日股票報告; 新聞/資訊 → 每日新聞摘要; 信/mail/LINE/回覆/訊息 → 回信小幫手; 會議/紀錄 → 會議重點整理; 簡報/報告 → 簡報大綱; 帳/收據/發票 → 記帳整理; otherwise → 「專屬生活小幫手」. Show: plan name, a 3-step "AI 會這樣幫你" list (e.g. 1 你講一次需求 2 AI 自動整理 3 每天早上送到你手上) tailored per plan, and an estimated time saved line (e.g. 「預估每週省下約 N 小時」, fixed per plan, labelled 預估).
   - Show a "typing" animation (characters appearing) when the card first renders, so it feels like AI wrote it.
   - Buttons: 「分享給同學」 (Web Share API with the page URL; fallback copies URL and shows「已複製連結」) and 「再填一次」.
   - Line「謝謝您的回覆！開課資訊會再通知您。」

## Submission
- On 送出, POST JSON to `SURVEY_CONFIG.endpoint` with `fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) })` (text/plain avoids a CORS preflight). Payload fields: name, dept, level, weeklyTask, outcomes (array), os, plan, line, email, notify (bool), suggestedPlan, userAgent, submittedAt (ISO).
- Show a loading state on the button. On success → result screen. On failure (network error, non-ok, or endpoint empty) → still show the result screen, store the payload in localStorage key `ncku_ai_survey_pending` (wrapped in try/catch), and retry sending it once on the next page load. If endpoint is empty, `console.warn` once.
- Prevent double submit.
- Honeypot hidden field `website`; if filled, skip sending.

## Backend `Code.gs`
- `doPost(e)`: parse `e.postData.contents` JSON; ignore if honeypot filled; take `LockService.getScriptLock().waitLock(10000)`; get/create sheet named「回覆」in the active spreadsheet; if empty, write header row (中文 headers: 時間, 稱呼, 系級, AI 程度, 最想交給 AI 的事, 想帶走的成果, 電腦, Claude 方案, LINE, Email, 要通知, 建議方案, 裝置); append row (outcomes joined by「、」; time = server `new Date()`); trim every string to 500 chars; return `ContentService.createTextOutput(JSON.stringify({ok:true})).setMimeType(ContentService.MimeType.JSON)`. On error return `{ok:false, error: message}`.
- `doGet()`: return `{ok:true, service:"ncku-ai-survey"}` JSON (health check).
- `setup()`: creates the「回覆」sheet with headers and freezes row 1 (owner runs once to authorize).

## Acceptance
- Open `index.html` via a local static server (`python3 -m http.server` in `survey/`) — every screen works, back/next validation works, result card renders, no console errors (empty endpoint warning is OK).
- No horizontal scroll at 360px width; text ≥ 18px on phones.
- `node --check` passes on the extracted inline JS (extract it to a temp file in the scratch area, not in the repo) and on `apps-script/Code.gs` (copy to a .js temp file).
- Do not create files outside `survey/`. Do not run git.
