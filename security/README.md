# 原始碼檢測與弱點掃描

## 使用工具

| 類型 | 工具 | 方式 |
|---|---|---|
| 原始碼靜態分析（SAST） | GitHub CodeQL | 每次 push 自動執行，結果在 repo 的 Security → Code scanning |
| 動態弱點掃描（DAST） | OWASP ZAP（full scan） | 每次 push 到 main 自動執行，以未登入、學生、管理者三種身分攻擊測試所有頁面與 API（`security/dast/`） |
| 相依套件弱點 | Dependabot、`npm audit` | Dependabot 自動警報；`cd backend && npm audit` |
| 機密外洩（含 Git 歷史） | gitleaks 8.21 | `gitleaks git . --config .gitleaks.toml` |
| 原始碼靜態分析（預掃） | Semgrep 1.190 | 開發中自行檢查用，正式報告以 CodeQL 為準 |

每次 push 到 main，GitHub Actions 會自動執行 CodeQL、OWASP ZAP、npm audit、gitleaks 與登入權限測試（`.github/workflows/`）。

## 通過標準

無中風險（Medium）及高風險（High / Critical）的 issue。

## 掃描紀錄

| 日期 | 工具 | Commit | Critical | High | Medium | 結果 |
|---|---|---|---|---|---|---|
| 2026-12-21 | npm audit | d5885fd | 0 | 1 | 0 | 未通過：`xlsx` 套件 |
| 2026-12-27 | CodeQL | 7b7d092 | 0 | 1 | 0 | 未通過：驗證碼隨機數的寫法 |
| 2026-12-27 | CodeQL（`security-extended`） | 3b91851 | 0 | 0 | 0 | 通過 |
| 2026-12-27 | npm audit | 3b91851 | 0 | 0 | 0 | 通過 |
| 2026-12-27 | gitleaks（自訂規則，完整歷史） | 3b91851 | 0 | 0 | 0 | 通過 |
| 2026-12-27 | CodeQL（`security-extended`） | c91fb2a（上線版本） | 0 | 0 | 0 | 通過 |
| 2026-12-27 | npm audit | c91fb2a（上線版本） | 0 | 0 | 0 | 通過 |
| 2026-12-27 | gitleaks（自訂規則，完整歷史） | c91fb2a（上線版本） | 0 | 0 | 0 | 通過 |

之後每次 push 的最新結果見 [Actions](https://github.com/final-team12/course-management-system/actions)。

## gitleaks 自訂規則說明

gitleaks 內建規則只辨識 API Key、Token 等特定格式，抓不到程式裡寫死的明文密碼（例如在 JSON 裡直接寫 password 欄位和它的值）。因此本專案在根目錄的 `.gitleaks.toml` 加了一條 `hardcoded-password-field` 規則。

驗證規則有效：用它掃描清理前的 repo 備份，可抓到 10 筆寫死的密碼（原 `帳密.json` 與兩個頁面的預設帳號）；清理後的 repo 為 0 筆。

### 清理紀錄

| 日期 | 處理 |
|---|---|
| 2026-12-21 | 用 `git filter-repo` 從所有歷史中移除 `帳密.json` |
| 2026-12-21 | 用 `git filter-repo --replace-text` 將歷史中寫死的預設密碼改為空字串 |
