# 部署說明

## 本機執行

見 README 的「部署說明」。

## 注意事項

1. `database/帳密.json`、`.env` 不在 GitHub 上，部署時需在伺服器上另外建立
2. 課程 Excel 檔放在 `database/所有課程/`
3. 樣式檔與圖片放在 `frontend/css/`、`frontend/img/`
4. 登入 cookie 設為 `Secure`：只能用 `http://localhost` 或 HTTPS 網址登入，用區域網路 IP 的 http 網址無法登入
5. 登入狀態存在記憶體，重新啟動伺服器後須重新登入
6. 帳號與課程資料存在 `database/` 的檔案中，主機必須能永久保存檔案
7. 正式部署請使用 HTTPS（例如放在 Nginx 反向代理之後）

> 待補：正式部署環境（主機、網域、啟動方式）確定後補上。
