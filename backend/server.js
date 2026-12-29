// 進入點：建立伺服器、設定安全標頭，並把請求分給 API 或靜態檔案
const http = require("http");
const { PORT } = require("./lib/config");
const { contentSecurityPolicy } = require("./lib/csp");
const { handleApi } = require("./lib/api");
const { handleStatic } = require("./lib/static");
const { migratePlaintextPasswords } = require("./lib/accounts");
const { initStorage, flush } = require("./lib/storage");

const SECURITY_HEADERS = [
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
  ["Cross-Origin-Resource-Policy", "same-origin"],
  ["Cross-Origin-Embedder-Policy", "require-corp"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "same-origin"],
  ["Content-Security-Policy", contentSecurityPolicy()]
];

const server = http.createServer((req, res) => {
  for (const [name, value] of SECURITY_HEADERS) res.setHeader(name, value);

  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split("?")[0]);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  if (urlPath.startsWith("/api/")) {
    handleApi(req, res, urlPath);
  } else {
    try {
      handleStatic(req, res, urlPath);
    } catch (err) {
      console.error("讀取檔案失敗：", err);
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("伺服器處理失敗");
    }
  }
});

async function start() {
  try {
    await initStorage();
    const migrated = await migratePlaintextPasswords();
    if (migrated > 0) console.log(`已將 ${migrated} 個帳號的明文密碼轉為雜湊（原本的密碼不變）。`);
  } catch (err) {
    console.error(err.code === "ENOENT"
      ? "找不到帳號資料，請先依 docs/deployment.md 建立。"
      : `讀取資料失敗：${err.message}`);
    process.exitCode = 1;
    return;
  }
  server.listen(PORT, () => {
    console.log(`伺服器已啟動：http://localhost:${PORT}/`);
  });
}

// 雲端主機關閉前會送 SIGTERM：把還沒寫完的資料寫進資料庫再結束
process.on("SIGTERM", () => {
  server.close();
  flush().finally(() => process.exit(0));
});

start();
