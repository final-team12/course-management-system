# API 規格

API 定義在 `backend/lib/api.js`。請求與回應皆為 JSON（UTF-8），請求內容上限 10 MB（`PUT /api/courses` 為 30 MB），`Content-Type` 必須是 `application/json`。

登入後伺服器發出 `HttpOnly; Secure; SameSite=Strict` 的 session cookie，有效 8 小時。所有 API 都不會回傳密碼或密碼雜湊。

| 方法 | 路徑 | 權限 | 說明 |
|---|---|---|---|
| POST | `/api/login` | 公開 | 登入。`{ username, password }`，成功回傳 `account` |
| POST | `/api/logout` | 公開 | 登出 |
| POST | `/api/change-password` | 需目前密碼 | `{ username, currentPassword, newPassword }`，成功後須重新登入 |
| POST | `/api/forgot-password` | 公開 | `{ username, email }`，登記重設申請，由管理者重設 |
| GET | `/api/me` | 已登入 | 取得自己的帳號資料 |
| POST | `/api/update-profile` | 已登入（本人） | `{ email, avatar }`，只能改自己的資料 |
| GET | `/api/completed-courses` | 已登入（本人） | 自己的已修課程；管理者可用 `?username=` 查詢 |
| GET | `/api/courses` | 已登入 | 所有課程；學生看到的不含課程摘要 |
| PUT | `/api/courses` | 課程管理者 | `{ files, courses }` 整批更新課程 |
| GET | `/api/reviews` | 已登入 | 使用者補充的評價（不顯示作者） |
| POST | `/api/reviews` | 已登入 | `{ reviewId, text, rating }`，1～500 字、1～5 星 |
| GET | `/api/accounts` | 課程管理者 | 所有帳號 |
| PUT | `/api/accounts` | 課程管理者 | `{ accounts: [...] }` 整批更新；`password` 留空表示不變，改學號時以 `originalUsername` 指定原帳號 |
| GET | `/api/course-folder-files` | 課程管理者 | 課程檔案列表 |
| POST | `/api/save-course-excel` | 課程管理者 | `{ courses: [...] }` 寫回原 Excel 檔 |

## 狀態碼

| 狀態碼 | 說明 |
|---|---|
| 200 | 成功，`{ "ok": true, ... }` |
| 400 | 資料不正確，`{ "ok": false, "message": "原因" }` |
| 401 | 未登入，或帳號密碼錯誤 |
| 403 | 權限不足 |
| 404 | 查無資料或 API |
| 409 | 學號重複 |
| 413 / 415 | 內容太大／格式不是 JSON |
| 429 | 失敗次數過多，5 分鐘後再試 |
| 500 | 伺服器處理失敗 |

## 靜態檔案

`backend/lib/static.js` 只提供白名單內的檔案：`frontend/` 的網頁、`學程.json`、`畢業門檻.json`（需登入）與課程檔（限管理者）。`帳密.json`、`已修課程.json`、`課程資料.json`、`課程評論.json` 與後端程式無法下載。未登入開啟內頁會導回登入頁。
