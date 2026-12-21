# 系統架構

## 分層

| 層 | 位置 | 內容 |
|---|---|---|
| 展示層 | `frontend/` | 各功能頁面（HTML/CSS/JS），在瀏覽器執行 |
| 應用層 | `backend/server.js` | Node.js 內建 `http` 模組，提供靜態檔案與 REST API |
| 資料層 | `database/` | JSON 與 Excel 檔案（帳號、學程、課程） |

## API 一覽

| 方法 | 路徑 | 說明 |
|---|---|---|
| GET | `/api/accounts` | 取得帳號列表 |
| PUT | `/api/accounts` | 整批更新帳號 |
| POST | `/api/accounts` | 新增帳號 |
| POST | `/api/change-password` | 變更密碼 |
| GET | `/api/course-folder-files` | 列出課程 Excel 檔 |
| POST | `/api/save-course-excel` | 寫回課程 Excel 檔 |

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

> 待補：登入與權限驗證改由後端處理後，更新本文件的流程說明。
