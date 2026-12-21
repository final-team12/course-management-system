# 資安問題清單（待修正）

通過標準：CodeQL 與 npm audit 都沒有 Medium 以上的問題。請認領後在「負責人」欄填名字，修好後打勾。

## 高風險（High / Critical）

- [ ] **1. 登入在前端判斷，帳密檔可直接下載**
  - 位置：`frontend/首頁.html`、`frontend/忘記密碼.html`、`frontend/個人帳號管理.html`（都 `fetch('帳密.json')`）
  - 問題：瀏覽器下載整份帳號密碼再比對，任何人打開 `/帳密.json` 就拿到所有人密碼
  - 修法：後端新增 `POST /api/login`，在伺服器比對密碼，登入成功發 `HttpOnly` cookie；前端不再讀取 `帳密.json`；`server.js` 的靜態檔案服務不要開放 `database/` 資料夾
  - 負責人：

- [ ] **2. 密碼以明文儲存與比對**
  - 位置：`backend/server.js`（`/api/change-password`、`/api/accounts`）
  - 修法：用 `bcrypt` 雜湊後儲存，比對用 `bcrypt.compare`；任何 API 都不回傳密碼欄位
  - 負責人：

- [ ] **3. 帳號 API 不用登入就能呼叫**
  - 位置：`backend/server.js` 的 `GET/PUT/POST /api/accounts`、`/api/save-course-excel`
  - 問題：任何人都能讀取所有帳號、覆蓋整份帳號資料、新增管理員帳號、改課程檔
  - 修法：每個 API 先檢查登入 session，管理功能再檢查角色是否為 admin
  - 負責人：

- [ ] **4. 角色權限存在瀏覽器的 sessionStorage**
  - 位置：`frontend/portal-user-profile.js` 及各頁面
  - 問題：使用者在 console 改一行就能變管理員
  - 修法：權限由後端判斷（配合第 1、3 項）；前端只負責顯示
  - 負責人：

- [ ] **5. 相依套件 `xlsx` 0.18.5 有 High 漏洞（npm audit）**
  - 位置：`backend/package.json`
  - 問題：Prototype Pollution、ReDoS，npm 上的版本不會再修
  - 修法：改從 SheetJS 官方來源安裝新版（`npm install https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`），或改用 `exceljs`
  - 負責人：

## 中風險（Medium）

- [ ] **6. 硬編碼帳密**
  - 位置：`frontend/忘記密碼.html` 的 `FALLBACK_ACCOUNTS`、`frontend/所有個人帳號管理.html` 的 `DEFAULT_ACCOUNTS`
  - 現況：原本寫死的 `password123`、`admin123` 已從程式和 Git 歷史中清除（改成空字串，帳號無法再用來登入）
  - 修法：把這兩個寫死的帳號陣列整個刪除，帳號只從後端取得；並把實際使用中的管理員密碼換掉（`admin123` 曾出現在 GitHub 上）
  - 負責人：

- [ ] **7. 「記住密碼」把密碼存在 localStorage**
  - 位置：`frontend/首頁.html`（`REMEMBER_STORAGE_KEY`）
  - 修法：只記帳號，不記密碼；或交給瀏覽器內建的密碼管理
  - 負責人：

- [ ] **8. 使用 `innerHTML` 插入資料（XSS 風險）**
  - 位置：9 個頁面共約 38 處（`grep -n innerHTML frontend/*.html`）
  - 修法：插入使用者輸入或 API 資料時改用 `textContent`，或先跳脫 HTML
  - 負責人：

- [ ] **9. 外部 CDN script 沒有完整性檢查**
  - 位置：`frontend/課程管理.html` 引用 `cdn.sheetjs.com`
  - 修法：加上 `integrity` 與 `crossorigin` 屬性，或改放本地檔案
  - 負責人：

## 其他待補

- [ ] `frontend/css/`、`frontend/img/`、`database/所有課程/` 沒有上傳到 GitHub，網站樣式與課程資料目前缺少（請把檔案放進對應資料夾後提交）
- [ ] 舊的 `帳密.json` 曾出現在 GitHub 上，裡面的密碼應視為已外洩，請全部更換
