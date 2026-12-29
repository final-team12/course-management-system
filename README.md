# 國北護課程管理系統（Course Management System）

系統分析與設計期末專題 — final-team12

提供學生選課、預選課程、收藏課程、學分與學程查詢、課程評論，以及管理者的課程與帳號管理功能。

**網站：** <https://ntunhs-course-team12.onrender.com>（閒置後第一次開啟約需等 1 分鐘）

## 系統架構圖

```mermaid
flowchart LR
    subgraph Client["瀏覽器（frontend/）"]
        L[首頁.html<br/>登入]
        S[選課系統 / 預選課程<br/>已收藏課程 / 課程評論]
        Q[學分查詢 / 學程查詢]
        A[課程管理 / 帳號管理<br/>（管理者）]
    end

    subgraph Server["Node.js 伺服器（backend/）"]
        ST[靜態檔案白名單<br/>lib/static.js]
        API[REST API 與權限檢查<br/>lib/api.js]
        AUTH[登入狀態與密碼雜湊<br/>lib/sessions.js、password.js]
    end

    subgraph Data["資料（database/）"]
        ACC[(帳密.json<br/>帳號資料)]
        PRG[(學程.json<br/>學程對照表)]
        XLS[(所有課程/*.xls<br/>課程資料)]
        CRS[(課程資料.json<br/>課程評論.json)]
        PG[(PostgreSQL<br/>雲端部署時同步)]
    end

    L & S & Q & A -->|HTTP GET| ST
    L & A -->|fetch JSON| API
    ST --> PRG
    ST --> AUTH
    API --> AUTH
    API --> ACC
    API --> XLS
    API --> CRS
    ACC & CRS -.-> PG
```

詳細說明見 [docs/architecture.md](docs/architecture.md)。

## 專案結構

```
course-management-system/
├── README.md
├── docs/                 # 系統文件（架構、部署）
├── frontend/             # 網頁（HTML、CSS、前端 JS）
├── backend/              # Node.js 伺服器與 API
├── database/             # 資料檔（帳號、學程、課程）
├── tests/                # 測試
├── security/             # 原始碼檢測與弱點掃描報告
├── .github/workflows/    # GitHub Actions（CodeQL 掃描）
├── .env.example          # 環境變數範本
├── render.yaml           # 雲端部署設定
└── .gitignore
```

## 部署說明

### 環境需求

- Node.js 18 以上
- npm

### 安裝與啟動

```bash
# 1. 取得程式碼
git clone https://github.com/final-team12/course-management-system.git
cd course-management-system

# 2. 進入後端資料夾並安裝套件（xlsx，用於讀寫課程 Excel 檔）
cd backend
npm install

# 3. 設定環境變數（可略過，預設埠號 3000）
cp ../.env.example ../.env

# 4. 建立帳號資料檔（實際帳號不可提交到 GitHub）
cp ../database/帳密.example.json ../database/帳密.json
cp ../database/已修課程.example.json ../database/已修課程.json
# 編輯 database/帳密.json，在 password 欄位設定密碼
# 伺服器啟動時會自動把密碼轉成雜湊，檔案裡不會留下明文

# 5. 啟動伺服器
npm start
```

開啟瀏覽器前往 `http://localhost:3000/` 即可看到登入頁。

公開網址的部署步驟見 [docs/deployment.md](docs/deployment.md)。

## 環境變數

| 變數 | 說明 | 預設值 |
|---|---|---|
| `PORT` | 伺服器埠號 | `3000` |
| `DATABASE_URL` | PostgreSQL 連線字串，雲端部署用 | 不使用資料庫 |
| `SEED_DIR` | 第一次啟動時匯入初始資料的資料夾 | 無 |

## 資安規範

- 不得提交 `.env`、API Key、密碼、私鑰或正式環境憑證
- 實際帳號資料 `database/帳密.json` 已列入 `.gitignore`，只提交範本 `帳密.example.json`
- 密碼以 scrypt 雜湊儲存，登入與權限都由後端檢查
- 執行資安測試：`cd backend && npm test`
- 每次 push 會由 GitHub Actions 自動執行 CodeQL、OWASP ZAP、npm audit、gitleaks 與資安測試，報告整理於 [security/](security/)

## 開發規範

### 分支

- `main`：可正常執行的版本，不直接 push
- 功能分支：`feature/功能名稱`，例如 `feature/course-search`
- 修正分支：`fix/問題名稱`

完成後開 Pull Request 合併到 `main`。

### Commit 訊息格式

| 前綴 | 用途 | 範例 |
|---|---|---|
| `feat:` | 新功能 | `feat: add course search API` |
| `fix:` | 修正錯誤 | `fix: correct course registration validation` |
| `docs:` | 文件 | `docs: update API specification` |
| `test:` | 測試 | `test: add course search test cases` |
| `refactor:` | 重構 | `refactor: reorganize course service` |

每位組員請用**自己的 GitHub 帳號**提交，`git config user.email` 要設成綁定在自己 GitHub 帳號的信箱。

## 組員分工

| 組員 | 角色 | 負責項目 |
|---|---|---|
| 吳秉潼 | Developer | 網頁開發與設計 |
| 陳毅 | Developer | 網頁開發、程式除蟲 |
| 李宇鴻 | Developer | 網頁開發 |
| 蕭貫倫 | Security Lead | GitHub 組織與 repo 建置、專案結構整理、資安檢測與弱點掃描、資安文件 |
| 申翔崴 | Security | 資安組組員 |
| 莊維成 | Document Lead | 期末簡報 |

## 文件

- [需求分析](docs/requirements.md)
- [使用案例](docs/use-case.md)
- [系統架構](docs/architecture.md)
- [API 規格](docs/api.md)
- [部署說明](docs/deployment.md)
- [資安問題清單](security/issues.md)
