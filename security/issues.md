# 資安問題清單

通過標準：CodeQL、npm audit 與 OWASP ZAP 都沒有 Medium 以上的問題。

## 已修正

| # | 問題 | 風險 | 修正方式 |
|---|---|---|---|
| 1 | 登入在前端判斷，帳密檔可直接下載 | High | 改由 `POST /api/login` 在後端驗證；靜態檔案改為白名單 |
| 2 | 密碼明文儲存 | High | 以 scrypt 加隨機 salt 雜湊；啟動時自動轉換舊資料；API 不回傳密碼 |
| 3 | API 不用登入就能呼叫 | High | 每條 API 標明權限並統一檢查；個人資料只能改自己的 |
| 4 | 角色存在瀏覽器 | High | 權限由後端判斷，頁面以 `/api/me` 為準 |
| 5 | `xlsx` 0.18.5 有 High 漏洞 | High | 改用 `@e965/xlsx` 0.20.3（SheetJS 0.20.3 在 npm 上的第三方重新發佈版） |
| 6 | 寫死的預設帳號 | Medium | 整段刪除 |
| 7 | 「記住密碼」把密碼存在 localStorage | Medium | 改為只記帳號，並清除舊版留下的密碼 |
| 8 | `innerHTML` 插入未跳脫的資料 | Medium | 全部改為跳脫或 `textContent` |
| 9 | 外部 CDN script | Medium | 改由本站提供 |
| 10 | 忘記密碼頁直接顯示密碼 | High | 改為登記申請，由管理者重設 |
| 11 | 學程查詢頁 `?dept=` 參數可執行惡意程式（XSS） | High | 輸出前跳脫 |
| 12 | 可無限次猜密碼 | Medium | 同一來源對同一帳號 5 分鐘內最多失敗 10 次 |
| 13 | 驗證碼隨機數的寫法（CodeQL） | High | 改用位元運算取值 |
| 14 | 帳號密碼檔曾提交到開發用 repo | Critical | 從歷史移除並改用新的 repo；檔案列入 `.gitignore`，只提交範本 |
| 15 | CSP 允許 `unsafe-inline`，注入的程式碼仍可能執行 | Medium | 移除 `unsafe-inline`，頁內程式改以 SHA-256 雜湊放行 |
| 16 | 未登入也能送出 10 MB 的請求，可能拖垮伺服器 | Medium | 依 API 分級限制大小，未登入的 API 上限 16 KB |
| 17 | 新密碼沒有長度限制 | Medium | 新設定的密碼需 8～128 字元，且不可與帳號相同 |
| 18 | 可無限新增課程評價（洗版） | Low | 每人每小時最多 10 則 |
| 19 | 缺少 HSTS 等安全標頭 | Low | 加上 HSTS、Permissions-Policy 與 Cross-Origin 系列標頭 |

以上行為由 `tests/security.test.js` 自動驗證。

## 待辦

無中風險以上問題，紀錄見 [README.md](README.md)。

## 已知限制

- 登入失敗次數以「來源＋帳號」計算，不限制同一來源嘗試大量不同帳號；學校內多人共用同一個對外 IP，若以來源限制會誤鎖其他同學。
