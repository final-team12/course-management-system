// 路徑與設定值
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(PROJECT_ROOT, "database");

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  FRONTEND_DIR: path.join(PROJECT_ROOT, "frontend"),
  DATA_DIR,
  // 選填：雲端部署用（見 docs/deployment.md）
  DATABASE_URL: process.env.DATABASE_URL || "",
  SEED_DIR: process.env.SEED_DIR || "",
  ACCOUNTS_PATH: path.join(DATA_DIR, "帳密.json"),
  COMPLETED_COURSES_PATH: path.join(DATA_DIR, "已修課程.json"),
  COURSE_DATA_PATH: path.join(DATA_DIR, "課程資料.json"),
  DEFAULT_COURSE_DATA_PATH: path.join(DATA_DIR, "課程資料.預設.json"),
  REVIEWS_PATH: path.join(DATA_DIR, "課程評論.json"),
  COURSE_FOLDER_NAME: "所有課程",
  COURSE_FOLDER_PATH: path.join(DATA_DIR, "所有課程"),
  MANUAL_COURSE_FILE: "手動匯入課程.xlsx",
  XLSX_BROWSER_FILE: path.join(__dirname, "..", "node_modules", "@e965", "xlsx", "dist", "xlsx.full.min.js"),
  SESSION_HOURS: 8,
  // 請求大小上限：不用登入的 API 最嚴格，避免被大量資料塞爆
  MAX_BODY_BYTES: 16 * 1024,
  MAX_PROFILE_BODY_BYTES: 512 * 1024,
  MAX_ADMIN_BODY_BYTES: 10 * 1024 * 1024,
  MAX_COURSE_BODY_BYTES: 30 * 1024 * 1024
};
