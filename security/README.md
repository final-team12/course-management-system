# 原始碼檢測與弱點掃描

## 使用工具

| 類型 | 工具 | 方式 |
|---|---|---|
| 原始碼靜態分析（SAST） | GitHub CodeQL | 每次 push 自動執行，結果在 repo 的 Security → Code scanning |
| 相依套件弱點 | Dependabot、`npm audit` | Dependabot 自動警報；`cd backend && npm audit` |

## 通過標準

無中風險（Medium）及高風險（High / Critical）的 issue。

## 掃描紀錄

| 日期 | 工具 | Commit | Critical | High | Medium | 結果 |
|---|---|---|---|---|---|---|
| （待補） | | | | | | |

掃描結果截圖放在本資料夾。
