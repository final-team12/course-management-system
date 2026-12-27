// 會變動的資料檔（帳號、修課紀錄、課程、評論）的保存
// 平常存成 DATA_DIR 裡的 JSON 檔；有設定 DATABASE_URL 時另外同步到 PostgreSQL，
// 讓「重新啟動就清空硬碟」的雲端主機也能保住資料
const fs = require("fs");
const path = require("path");
const {
  DATA_DIR, SEED_DIR, DATABASE_URL,
  ACCOUNTS_PATH, COMPLETED_COURSES_PATH, COURSE_DATA_PATH, REVIEWS_PATH
} = require("./config");

// 資料庫中的名稱 → 檔案路徑
const DOCUMENTS = new Map([
  ["accounts", ACCOUNTS_PATH],
  ["completed-courses", COMPLETED_COURSES_PATH],
  ["courses", COURSE_DATA_PATH],
  ["reviews", REVIEWS_PATH]
]);

let pool = null;
let pending = Promise.resolve();

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch (err) {
    if (err.code === "ENOENT") return fallback;
    throw err;
  }
}

// 先寫到暫存檔再取代，避免寫到一半中斷而損毀資料
function writeFileSafely(filePath, text) {
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, text, { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tempPath, filePath);
}

function saveToDatabase(name, text) {
  return pool.query(
    `INSERT INTO documents (name, content, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (name) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`,
    [name, text]
  );
}

function writeJson(filePath, value, indent) {
  const text = JSON.stringify(value, null, indent);
  writeFileSafely(filePath, text);
  if (!pool) return;
  const name = [...DOCUMENTS].find(([, item]) => item === filePath)[0];
  // 依序寫入，後面的修改才不會被前面的蓋掉
  pending = pending
    .then(() => saveToDatabase(name, text))
    .catch((err) => console.error(`寫入資料庫失敗（${name}）：`, err.message));
}

// 等待所有修改都寫進資料庫（關閉伺服器前使用）
const flush = () => pending;

// 啟動時還原資料：資料庫 → 既有檔案 → SEED_DIR 的初始檔
async function initStorage() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (SEED_DIR) {
    for (const [name, filePath] of DOCUMENTS) {
      const seedPath = path.join(SEED_DIR, `${name}.json`);
      if (!fs.existsSync(filePath) && fs.existsSync(seedPath)) {
        writeFileSafely(filePath, fs.readFileSync(seedPath, "utf-8"));
      }
    }
  }
  if (!DATABASE_URL) return;

  const { Pool } = require("pg");
  pool = new Pool({ connectionString: DATABASE_URL, max: 2 });
  pool.on("error", (err) => console.error("資料庫連線中斷：", err.message));
  await pool.query(
    `CREATE TABLE IF NOT EXISTS documents (
       name text PRIMARY KEY, content text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
     )`
  );
  const { rows } = await pool.query("SELECT name, content FROM documents");
  const stored = new Map(rows.map((row) => [row.name, row.content]));
  for (const [name, filePath] of DOCUMENTS) {
    if (stored.has(name)) {
      writeFileSafely(filePath, stored.get(name));
    } else if (name !== "accounts" && fs.existsSync(filePath)) {
      await saveToDatabase(name, fs.readFileSync(filePath, "utf-8"));
    }
    // accounts 等明文密碼轉成雜湊後才會存進資料庫（見 accounts.js）
  }
}

module.exports = { readJson, writeJson, initStorage, flush };
