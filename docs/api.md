# API 規格

所有 API 由 `backend/server.js` 提供，請求與回應皆為 JSON（UTF-8）。請求內容上限 10 MB。

回應共同格式：

```json
{ "ok": true, "message": "說明文字" }
```

`ok` 為 `false` 時，`message` 為錯誤原因。

> 目前所有 API 都不需登入即可呼叫，這是已知的資安問題，修正後須更新本文件的「權限」欄。見 [security/issues.md](../security/issues.md) 第 3 項。

## 帳號

### GET /api/accounts

取得所有帳號。

| 權限 | 目前：無 ／ 修正後：課程管理者 |
|---|---|

回應 `200`：

```json
{ "ok": true, "accounts": [ { "username": "...", "name": "...", "email": "...", "role": "student" } ] }
```

錯誤：`500` 讀取失敗

### PUT /api/accounts

以傳入的陣列整批取代所有帳號。

| 權限 | 目前：無 ／ 修正後：課程管理者 |
|---|---|

請求：

```json
{ "accounts": [ { "username": "...", "password": "...", "name": "...", "email": "...", "role": "student" } ] }
```

回應：`200` 更新成功（回傳 `accounts`）、`400` 格式不正確或欄位驗證失敗、`500` 寫入失敗

### POST /api/accounts

新增一筆帳號。

| 權限 | 目前：無 ／ 修正後：課程管理者 |
|---|---|

請求：單一帳號物件，欄位同上。

回應：`201` 新增成功（回傳 `account`）、`400` 欄位驗證失敗、`409` 學號或帳號重複、`500` 新增失敗

### POST /api/change-password

變更密碼。

| 權限 | 需知道目前密碼 |
|---|---|

請求：

```json
{ "username": "...", "currentPassword": "...", "newPassword": "..." }
```

回應：

| 狀態碼 | 說明 |
|---|---|
| 200 | 變更成功 |
| 400 | 欄位未填完整，或新密碼與目前密碼相同 |
| 401 | 目前密碼錯誤 |
| 404 | 查無此帳號 |
| 500 | 伺服器處理失敗 |

## 課程

### GET /api/course-folder-files

列出 `database/所有課程/` 中的課程檔案（`.xlsx`、`.xls`、`.csv`）。

| 權限 | 目前：無 ／ 修正後：課程管理者 |
|---|---|

回應 `200`：

```json
{ "ok": true, "files": [ "1151資管系.xls" ] }
```

錯誤：`500` 讀取資料夾失敗

### POST /api/save-course-excel

將課程資料存成 CSV 檔（`database/所有課程/`，UTF-8 含 BOM）。若原本是 `.xls`／`.xlsx`，會改存成同名 `.csv` 並移除舊檔。

| 權限 | 目前：無 ／ 修正後：課程管理者 |
|---|---|

請求：

```json
{ "courses": [ { "...": "課程欄位" } ] }
```

回應：`200` 儲存成功（回傳 `fileName`）、`400` 格式不正確、`500` 寫入失敗

## 靜態檔案

`GET /` 回傳登入頁 `首頁.html`。其他 `GET` 請求依序從 `frontend/`、`database/` 尋找同名檔案，找不到回傳 `404`，路徑跳出這兩個資料夾回傳 `403`。

## 待新增（資安修正）

| 方法 | 路徑 | 說明 |
|---|---|---|
| POST | /api/login | 後端驗證帳號密碼，成功後設定 HttpOnly session cookie |
| POST | /api/logout | 清除 session |
| GET | /api/me | 取得目前登入者資料與角色 |
