// 靜態檔案：只提供白名單內的檔案，網址只用來比對，不會拿來組成檔案路徑
const fs = require("fs");
const path = require("path");
const { FRONTEND_DIR, DATA_DIR, COURSE_FOLDER_NAME, COURSE_FOLDER_PATH, XLSX_BROWSER_FILE } = require("./config");
const { isAdmin } = require("./accounts");
const { currentAccount } = require("./sessions");
const { listCourseFiles } = require("./courses");
const { contentSecurityPolicy } = require("./csp");

const MIME_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "application/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".xls", "application/vnd.ms-excel"],
  [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  [".csv", "text/csv; charset=utf-8"]
]);

const LOGIN_PAGE = "首頁.html";
const PUBLIC_PAGES = new Set([LOGIN_PAGE, "忘記密碼.html", "變更密碼.html"]);
const ADMIN_PAGES = new Set(["課程管理.html", "所有個人帳號管理.html"]);
// database/ 中唯二可以下載的資料檔（需登入）；帳密.json 不在名單內
const DATA_FILES = ["學程.json", "畢業門檻.json"];

function listFiles(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix + entry.name;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(fullPath, `${name}/`);
    return entry.isFile() ? [[name, fullPath]] : [];
  });
}

function accessOf(name) {
  if (ADMIN_PAGES.has(name)) return "admin";
  return name.endsWith(".html") && !PUBLIC_PAGES.has(name) ? "user" : "public";
}

// 檔名 → { 實際路徑, 所需權限 }
function buildFileMap() {
  const files = new Map();
  for (const [name, fullPath] of listFiles(FRONTEND_DIR)) {
    files.set(name, { fullPath, access: accessOf(name) });
  }
  for (const name of DATA_FILES) {
    files.set(name, { fullPath: path.join(DATA_DIR, name), access: "user" });
  }
  for (const name of listCourseFiles()) {
    files.set(`${COURSE_FOLDER_NAME}/${name}`, { fullPath: path.join(COURSE_FOLDER_PATH, name), access: "admin" });
  }
  files.set("vendor/xlsx.full.min.js", { fullPath: XLSX_BROWSER_FILE, access: "public" });
  return files;
}

function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

function handleStatic(req, res, urlPath) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    sendText(res, 405, "Method Not Allowed");
    return;
  }

  const name = urlPath === "/" ? LOGIN_PAGE : urlPath.slice(1);
  const file = buildFileMap().get(name);
  if (!file) {
    sendText(res, 404, "找不到檔案");
    return;
  }

  if (file.access !== "public") {
    const user = currentAccount(req);
    if (!user || (file.access === "admin" && !isAdmin(user))) {
      if (name.endsWith(".html")) {
        res.writeHead(302, { Location: `/${encodeURIComponent(LOGIN_PAGE)}`, "Cache-Control": "no-store" });
        res.end();
      } else {
        sendText(res, user ? 403 : 401, "沒有權限");
      }
      return;
    }
  }

  fs.readFile(file.fullPath, (err, content) => {
    if (err) {
      sendText(res, 404, "找不到檔案");
      return;
    }
    if (name.endsWith(".html")) {
      res.setHeader("Content-Security-Policy", contentSecurityPolicy(content.toString("utf-8")));
    }
    res.writeHead(200, {
      "Content-Type": MIME_TYPES.get(path.extname(file.fullPath).toLowerCase()) || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(req.method === "HEAD" ? undefined : content);
  });
}

module.exports = { handleStatic };
