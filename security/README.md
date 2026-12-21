# 原始碼檢測與弱點掃描

## 使用工具

| 類型 | 工具 | 方式 |
|---|---|---|
| 原始碼靜態分析（SAST） | GitHub CodeQL | 每次 push 自動執行，結果在 repo 的 Security → Code scanning |
| 相依套件弱點 | Dependabot、`npm audit` | Dependabot 自動警報；`cd backend && npm audit` |
| 機密外洩（含 Git 歷史） | gitleaks 8.21 | `gitleaks git . --config .gitleaks.toml` |

## 通過標準

無中風險（Medium）及高風險（High / Critical）的 issue。

## 掃描紀錄

| 日期 | 工具 | Commit | Critical | High | Medium | 結果 |
|---|---|---|---|---|---|---|
| 2026-12-21 | gitleaks（自訂規則） | d5885fd | 0 | 0 | 0 | 通過：歷史中 0 筆寫死的憑證 |
| 2026-12-21 | npm audit | d5885fd | 0 | 1 | 0 | 未通過：`xlsx` 套件（見 issues.md 第 5 項） |

掃描結果截圖放在本資料夾。

## gitleaks 自訂規則說明

gitleaks 內建規則只辨識 API Key、Token 等特定格式，抓不到程式裡寫死的明文密碼（例如 `"password": "admin123"`）。因此本專案在根目錄的 `.gitleaks.toml` 加了一條 `hardcoded-password-field` 規則。

驗證規則有效：用它掃描清理前的 repo 備份，可抓到 10 筆寫死的密碼（原 `帳密.json` 與兩個頁面的預設帳號）；清理後的 repo 為 0 筆。

### 清理紀錄

| 日期 | 處理 |
|---|---|
| 2026-12-21 | 用 `git filter-repo` 從所有歷史中移除 `帳密.json` |
| 2026-12-21 | 用 `git filter-repo --replace-text` 將歷史中寫死的 `admin123`、`password123` 改為空字串 |
