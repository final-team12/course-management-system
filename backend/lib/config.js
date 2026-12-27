// 路徑與設定值
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(PROJECT_ROOT, "database");

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  FRONTEND_DIR: path.join(PROJECT_ROOT, "frontend"),
  DATA_DIR,
  ACCOUNTS_PATH: path.join(DATA_DIR, "帳密.json"),
  COMPLETED_COURSES_PATH: path.join(DATA_DIR, "已修課程.json"),
  COURSE_FOLDER_NAME: "所有課程",
  COURSE_FOLDER_PATH: path.join(DATA_DIR, "所有課程"),
  MANUAL_COURSE_FILE: "手動匯入課程.xlsx",
  XLSX_BROWSER_FILE: path.join(__dirname, "..", "node_modules", "@e965", "xlsx", "dist", "xlsx.full.min.js"),
  SESSION_HOURS: 8,
  MAX_BODY_BYTES: 10 * 1024 * 1024
};
