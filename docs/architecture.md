# 系統架構

## 分層

| 層 | 位置 | 內容 |
|---|---|---|
| 展示層 | `frontend/` | 各功能頁面（HTML/CSS/JS），在瀏覽器執行 |
| 應用層 | `backend/` | Node.js 內建 `http` 模組，提供靜態檔案與 REST API |
| 資料層 | `database/` | JSON 與 Excel 檔案（帳號、學程、課程、評論）；雲端部署時同步到 PostgreSQL |

## 後端模組

| 檔案 | 職責 |
|---|---|
| `server.js` | 進入點、安全標頭、分派請求 |
| `lib/config.js` | 路徑與設定值 |
| `lib/api.js` | API 路由與統一的權限檢查 |
| `lib/csp.js` | 內容安全政策（CSP） |
| `lib/static.js` | 靜態檔案白名單與頁面權限 |
| `lib/accounts.js` | 帳號資料讀寫與驗證 |
| `lib/password.js` | 密碼雜湊（scrypt） |
| `lib/sessions.js` | 登入狀態 |
| `lib/rate-limit.js` | 登入失敗次數限制 |
| `lib/courses.js` | 課程 Excel 讀寫 |
| `lib/catalog.js` | 全站共用的課程資料 |
| `lib/reviews.js` | 使用者的課程評價 |
| `lib/storage.js` | 資料檔保存與資料庫同步 |
| `lib/http.js` | 錯誤類別、JSON 收發 |

API 清單見 [api.md](api.md)。

## 登入流程

```mermaid
sequenceDiagram
    participant B as 瀏覽器
    participant S as 伺服器
    participant D as 帳密.json
    B->>S: POST /api/login（帳號、密碼）
    S->>D: 讀取密碼雜湊
    S->>S: 以 scrypt 比對
    S-->>B: HttpOnly cookie＋帳號資料（不含密碼）
    B->>S: 其他請求（自動帶 cookie）
    S->>S: 檢查登入與角色
    S-->>B: 資料，或 401／403
```

## 頁面

| 頁面 | 使用者 | 功能 |
|---|---|---|
| 首頁.html | 全部 | 登入 |
| 忘記密碼.html / 變更密碼.html | 全部 | 密碼管理 |
| 選課系統.html / 預選課程.html / 已收藏課程.html | 學生 | 選課 |
| 學分查詢.html / 學程查詢.html | 學生 | 查詢 |
| 課程評論.html | 學生 | 課程評論 |
| 個人帳號管理.html | 全部 | 個人資料 |
| 課程管理.html / 所有個人帳號管理.html | 管理者 | 後台管理 |

