# 部署說明

## 本機執行

見 README 的「部署說明」。

## 公開網址（Render）

網站：<https://ntunhs-course-team12.onrender.com>（2026-12-27 上線）

設定寫在 repo 根目錄的 `render.yaml`，包含一個 Node.js 網站與一個 PostgreSQL 資料庫。

1. 用 GitHub 帳號登入 [Render](https://dashboard.render.com/)
2. **New → Blueprint**，選擇 `final-team12/course-management-system` 並套用
3. 第一次啟動會因為沒有帳號資料而失敗，屬正常現象
4. 進入網站服務的 **Environment → Secret Files**，新增：
   - `accounts.json`：內容為 `帳密.json`
   - `completed-courses.json`：內容為 `已修課程.json`（選填）
5. 儲存並重新部署，完成後即可用 `https://….onrender.com` 開啟

帳號只在資料庫還沒有資料時匯入一次，並立即轉成雜湊；確認可以登入後，請刪除這兩個 Secret File。

程式更新後，到 Render 按 **Manual Deploy → Deploy latest commit** 才會套用。

### 免費方案的限制

- 15 分鐘沒有人使用會休眠，下次開啟約需等 1 分鐘
- 免費資料庫建立 30 天後到期

## 資料保存

| 資料 | 檔案（`database/`） | 資料庫中的名稱 |
|---|---|---|
| 帳號 | `帳密.json` | `accounts` |
| 修課紀錄 | `已修課程.json` | `completed-courses` |
| 課程 | `課程資料.json` | `courses` |
| 使用者評價 | `課程評論.json` | `reviews` |

有設定 `DATABASE_URL` 時，每次修改都會同步到資料庫，啟動時再還原。沒有設定時只存成檔案，主機必須能永久保存檔案。

尚未匯入課程時，網站使用 `database/課程資料.預設.json`。收藏與預選課程存在使用者自己的瀏覽器。

## 注意事項

1. `帳密.json`、`已修課程.json`、`.env` 不可提交到 GitHub
2. 登入 cookie 設為 `Secure`：只能用 `http://localhost` 或 HTTPS 網址登入
3. 登入狀態存在記憶體，重新啟動後須重新登入
