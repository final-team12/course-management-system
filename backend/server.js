const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
// 專案資料夾結構：frontend/ 放網頁，database/ 放資料檔，backend/ 放本程式
const PROJECT_ROOT = path.resolve(__dirname, "..");
const FRONTEND_DIR = path.join(PROJECT_ROOT, "frontend");
const DATA_DIR = path.join(PROJECT_ROOT, "database");
const DB_PATH = path.join(DATA_DIR, "帳密.json");
const COURSE_FOLDER_PATH = path.join(DATA_DIR, "所有課程");
// 靜態檔案依序從這些資料夾尋找（前端頁面優先，其次為資料檔）
const STATIC_ROOTS = [FRONTEND_DIR, DATA_DIR];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv; charset=utf-8"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readAccountsDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, "[]", "utf-8");
    return { rawStructure: [], list: [], isWrapped: false };
  }
  let parsed;
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    parsed = JSON.parse(raw || "[]");
  } catch (err) {
    throw new Error("帳密.json 格式無效：" + err.message);
  }
  if (Array.isArray(parsed)) {
    return { rawStructure: parsed, list: parsed, isWrapped: false };
  }
  if (parsed && Array.isArray(parsed.users)) {
    return { rawStructure: parsed, list: parsed.users, isWrapped: true };
  }
  return { rawStructure: [], list: [], isWrapped: false };
}

function writeAccountsDb(dbInfo, updatedList) {
  const output = dbInfo.isWrapped
    ? { ...dbInfo.rawStructure, users: updatedList }
    : updatedList;
  fs.writeFileSync(DB_PATH, JSON.stringify(output, null, 2), "utf-8");
}

function parseRequestBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      body += chunk.toString("utf-8");
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function normalizeAccount(account) {
  if (!account || typeof account !== "object" || Array.isArray(account)) {
    throw new Error("帳號資料包含無效項目");
  }
  const studentId = String(account.username ?? account["學號"] ?? "").trim();
  const password = String(account.password ?? account["密碼"] ?? "");
  const name = String(account.name ?? account["姓名"] ?? "").trim();
  if (!studentId) {
    throw new Error("學號或帳號不可為空");
  }
  return {
    ...account,
    username: studentId,
    "學號": studentId,
    name,
    "姓名": name,
    password,
    "密碼": password
  };
}

// CSV 欄位跳脫；開頭為 = + - @ 的值前面加 '，避免在 Excel 開啟時被當成公式執行（CSV Injection）
function toCsvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  if (/[",\r\n]/.test(text)) {
    text = '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

const COURSE_COLUMNS = [
  ["編號", "編號"], ["學期", "學期"], ["系所", "系所"], ["年級", "年級"], ["班組", "班組"],
  ["科目名稱", "科目名稱"], ["教師姓名", "教師姓名"], ["上課人數", "上課人數"], ["學分數", "學分數"],
  ["課別", "課別"], ["地點", "地點"], ["星期", "星期"], ["節次", "節次"],
  ["課表備註", "_課表備註"], ["課程中文摘要", "_課程中文摘要"]
];

// 將課程資料存成 CSV（UTF-8 含 BOM，Excel 可直接開啟中文）
// 取代原本的 xlsx 套件：該套件有未修補的 High 等級漏洞
function saveCoursesToExcelFolder(courses) {
  if (!fs.existsSync(COURSE_FOLDER_PATH)) {
    fs.mkdirSync(COURSE_FOLDER_PATH, { recursive: true });
  }

  const existingFiles = fs
    .readdirSync(COURSE_FOLDER_PATH, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(xlsx|xls|csv)$/i.test(entry.name) && !entry.name.startsWith("~$"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "zh-Hant"));

  const sourceFileName = existingFiles[0] || "課程資料.csv";
  const targetFileName = sourceFileName.replace(/\.(xlsx|xls|csv)$/i, "") + ".csv";
  const targetFilePath = path.join(COURSE_FOLDER_PATH, targetFileName);

  const lines = [COURSE_COLUMNS.map(([header]) => toCsvCell(header)).join(",")];
  for (const course of courses) {
    lines.push(COURSE_COLUMNS.map(([, key]) => toCsvCell(course?.[key])).join(","));
  }
  fs.writeFileSync(targetFilePath, "\uFEFF" + lines.join("\r\n") + "\r\n", "utf-8");

  // 原本是 .xls / .xlsx 時，存成同名 .csv 後移除舊檔，避免前端重複載入相同課程
  if (sourceFileName !== targetFileName) {
    fs.unlinkSync(path.join(COURSE_FOLDER_PATH, sourceFileName));
  }

  return targetFileName;
}

const server = http.createServer(async (req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split("?")[0]);
  } catch (err) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  // API：列出「所有課程」資料夾可讀取的課程檔案
  if (req.method === "GET" && urlPath === "/api/course-folder-files") {
    try {
      if (!fs.existsSync(COURSE_FOLDER_PATH)) {
        return sendJson(res, 200, { ok: true, files: [] });
      }
      const files = fs.readdirSync(COURSE_FOLDER_PATH, { withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.(xlsx|xls|csv)$/i.test(entry.name) && !entry.name.startsWith("~$"))
        .map((entry) => entry.name)
        .sort((a, b) => a.localeCompare(b, "zh-Hant"));
      return sendJson(res, 200, { ok: true, files });
    } catch (err) {
      console.error("讀取課程資料夾失敗：", err);
      return sendJson(res, 500, { ok: false, message: "讀取課程資料夾失敗。" });
    }
  }

  // API：儲存修改後的課程並更新「所有課程」資料夾內的 Excel 檔案
  if (req.method === "POST" && urlPath === "/api/save-course-excel") {
    try {
      const payload = await parseRequestBody(req);
      const courses = Array.isArray(payload.courses) ? payload.courses : null;
      if (!courses) {
        return sendJson(res, 400, { ok: false, message: "資料格式不正確，需為 courses 陣列。" });
      }
      const savedFileName = saveCoursesToExcelFolder(courses);
      return sendJson(res, 200, {
        ok: true,
        fileName: savedFileName,
        message: `已儲存並更新「所有課程/${savedFileName}」！`
      });
    } catch (err) {
      console.error("寫入課程 Excel 失敗：", err);
      return sendJson(res, 500, { ok: false, message: err.message || "寫入課程 Excel 檔案失敗。" });
    }
  }

  // API：取得所有帳號（帳密.json）
  if (req.method === "GET" && urlPath === "/api/accounts") {
    try {
      const dbInfo = readAccountsDb();
      return sendJson(res, 200, { ok: true, accounts: dbInfo.list });
    } catch (err) {
      console.error("讀取 帳密.json 發生錯誤：", err);
      return sendJson(res, 500, { ok: false, message: "讀取 帳密.json 失敗。" });
    }
  }

  // API：整批更新／新增／刪除帳號並直接寫入 帳密.json
  if (req.method === "PUT" && urlPath === "/api/accounts") {
    try {
      const payload = await parseRequestBody(req);
      const accounts = Array.isArray(payload.accounts) ? payload.accounts : null;
      if (!accounts) {
        return sendJson(res, 400, { ok: false, message: "資料格式不正確，需為 accounts 陣列。" });
      }
      let normalized;
      try {
        normalized = accounts.map(normalizeAccount);
      } catch (validationError) {
        return sendJson(res, 400, { ok: false, message: validationError.message });
      }
      const dbInfo = readAccountsDb();
      writeAccountsDb(dbInfo, normalized);
      return sendJson(res, 200, { ok: true, message: "已同步更新至 帳密.json。", accounts: normalized });
    } catch (err) {
      console.error("寫入 帳密.json 發生錯誤：", err);
      return sendJson(res, 500, { ok: false, message: "寫入 帳密.json 失敗。" });
    }
  }

  // API：新增單筆帳號並寫入 帳密.json
  if (req.method === "POST" && urlPath === "/api/accounts") {
    try {
      let newAccount;
      try {
        newAccount = normalizeAccount(await parseRequestBody(req));
      } catch (validationError) {
        return sendJson(res, 400, { ok: false, message: validationError.message });
      }
      const studentId = newAccount.username;
      const dbInfo = readAccountsDb();
      const duplicate = dbInfo.list.some((account) =>
        String(account.username ?? account["學號"] ?? "").trim() === studentId
      );
      if (duplicate) {
        return sendJson(res, 409, { ok: false, message: "學號或帳號重複。" });
      }
      dbInfo.list.push(newAccount);
      writeAccountsDb(dbInfo, dbInfo.list);
      return sendJson(res, 201, { ok: true, message: "新增成功，已寫入 帳密.json。", account: newAccount });
    } catch (err) {
      console.error("新增帳號寫入 帳密.json 發生錯誤：", err);
      return sendJson(res, 500, { ok: false, message: "新增帳號失敗。" });
    }
  }

  // API：變更密碼並寫入 帳密.json
  if (req.method === "POST" && urlPath === "/api/change-password") {
    try {
      const { username, currentPassword, newPassword } = await parseRequestBody(req);

      if (!username || !currentPassword || !newPassword) {
        return sendJson(res, 400, { ok: false, message: "請完整填寫所有欄位。" });
      }

      const dbInfo = readAccountsDb();
      const list = dbInfo.list;

      if (!Array.isArray(list)) {
        return sendJson(res, 500, { ok: false, message: "帳密.json 格式不正確。" });
      }

      const user = list.find((u) =>
        String(u.username ?? u["學號"] ?? "") === String(username)
      );
      if (!user) {
        return sendJson(res, 404, { ok: false, message: "查無此帳號，請確認後再試。" });
      }

      const storedPassword = String(user.password ?? user["密碼"] ?? "");
      if (storedPassword !== currentPassword) {
        return sendJson(res, 401, { ok: false, message: "目前密碼輸入錯誤。" });
      }

      if (currentPassword === newPassword) {
        return sendJson(res, 400, { ok: false, message: "新密碼不可與目前密碼相同。" });
      }

      user.password = newPassword;
      if ("密碼" in user) {
        user["密碼"] = newPassword;
      }
      writeAccountsDb(dbInfo, list);

      return sendJson(res, 200, {
        ok: true,
        message: "密碼變更成功！已同步更新至 帳密.json。"
      });
    } catch (err) {
      console.error("更新 帳密.json 發生錯誤：", err);
      return sendJson(res, 500, { ok: false, message: "伺服器處理失敗，請稍後再試。" });
    }
  }

  // 靜態檔案服務（預設打開 首頁.html）
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Allow": "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const relativePath = urlPath === "/" ? "首頁.html" : urlPath.replace(/^\/+/, "");

  let filePath = null;
  for (const root of STATIC_ROOTS) {
    const candidate = path.resolve(root, relativePath);
    // 防止路徑穿越攻擊：只允許存取該資料夾內的檔案
    if (candidate !== root && !candidate.startsWith(root + path.sep)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      filePath = candidate;
      break;
    }
  }

  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("找不到檔案");
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("找不到檔案");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    if (req.method === "HEAD") {
      res.end();
    } else {
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log(`伺服器已啟動：http://localhost:${PORT}/首頁.html`);
  console.log(`所有個人帳號管理：http://localhost:${PORT}/所有個人帳號管理.html`);
  console.log(`變更密碼頁：http://localhost:${PORT}/變更密碼.html`);
});