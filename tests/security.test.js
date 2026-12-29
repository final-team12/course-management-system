// 資安測試：啟動真正的伺服器（使用暫存資料夾的假資料），驗證登入與權限
// 執行方式：cd backend && npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const PORT = 34567;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(__dirname, "..");
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-test-"));
const secrets = { admin: crypto.randomUUID(), student: crypto.randomUUID(), other: crypto.randomUUID() };
let server;

const request = (url, { cookie, body, ...options } = {}) => fetch(BASE + encodeURI(url), {
  redirect: "manual",
  ...options,
  headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
  body: body && JSON.stringify(body)
});
const post = (url, body, cookie) => request(url, { method: "POST", body, cookie });
const readDb = () => JSON.parse(fs.readFileSync(path.join(dataDir, "帳密.json"), "utf-8"));

async function login(username, password) {
  const res = await post("/api/login", { username, password });
  return { res, cookie: (res.headers.get("set-cookie") || "").split(";")[0] };
}

test.before(async () => {
  const account = (username, role, password) => ({ username, role, password, "密碼": password, name: username, email: `${username}@example.com` });
  fs.writeFileSync(path.join(dataDir, "帳密.json"), JSON.stringify([
    account("admin", "admin", secrets.admin),
    account("student001", "student", secrets.student),
    account("student002", "student", secrets.other)
  ]));
  fs.writeFileSync(path.join(dataDir, "已修課程.json"), JSON.stringify({ students: { student002: [{ name: "機密課程" }] } }));
  fs.copyFileSync(path.join(ROOT, "database", "學程.json"), path.join(dataDir, "學程.json"));
  server = spawn(process.execPath, [path.join(ROOT, "backend", "server.js")], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir }, stdio: ["ignore", "pipe", "inherit"]
  });
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (text) => String(text).includes("伺服器已啟動") && resolve());
    server.on("exit", () => reject(new Error("伺服器無法啟動")));
  });
});

test.after(() => {
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test("啟動後資料檔不含明文密碼", () => {
  const raw = JSON.stringify(readDb());
  for (const secret of Object.values(secrets)) assert.ok(!raw.includes(secret));
  assert.ok(readDb().every((item) => item.passwordHash.startsWith("scrypt$")));
});

test("帳密檔、原始碼與路徑穿越都無法下載", async () => {
  const { cookie } = await login("admin", secrets.admin);
  for (const url of ["/帳密.json", "/已修課程.json", "/課程資料.json", "/課程評論.json", "/server.js", "/../backend/server.js"]) {
    assert.equal((await request(url, { cookie })).status, 404, url);
  }
  assert.equal((await fetch(`${BASE}/..%2F..%2Fetc%2Fpasswd`)).status, 404);
});

test("原本的密碼可以登入，回應不含密碼，cookie 設定安全屬性", async () => {
  const { res } = await login("student001", secrets.student);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
  const text = await res.text();
  assert.ok(!text.includes(secrets.student) && !text.includes("passwordHash") && !text.includes("密碼"));
});

test("錯誤密碼與不存在的帳號回應相同", async () => {
  const wrong = await login("student001", "wrong");
  const missing = await login("nobody", "wrong");
  assert.equal(wrong.res.status, 401);
  assert.deepEqual(await wrong.res.json(), await missing.res.json());
});

test("未登入不能使用受保護的 API 與頁面", async () => {
  for (const url of ["/api/me", "/api/accounts", "/api/completed-courses", "/api/course-folder-files", "/api/courses", "/api/reviews"]) {
    assert.equal((await request(url)).status, 401, url);
  }
  assert.equal((await request("/選課系統.html")).status, 302);
  assert.equal((await request("/學程.json")).status, 401);
  assert.equal((await request("/首頁.html")).status, 200);
});

test("學生不能使用管理功能，也看不到別人的成績", async () => {
  const { cookie } = await login("student001", secrets.student);
  assert.equal((await request("/api/accounts", { cookie })).status, 403);
  assert.equal((await request("/api/accounts", { cookie, method: "PUT", body: { accounts: [] } })).status, 403);
  assert.equal((await post("/api/save-course-excel", { courses: [] }, cookie)).status, 403);
  assert.equal((await request("/課程管理.html", { cookie })).status, 302);
  assert.equal((await request("/選課系統.html", { cookie })).status, 200);
  const other = await (await request("/api/completed-courses?username=student002", { cookie })).json();
  assert.deepEqual(other.courses, []);
});

test("管理員匯入的課程所有人都看得到，學生不能修改", async () => {
  const admin = await login("admin", secrets.admin);
  const student = await login("student001", secrets.student);
  const body = { files: ["a.xls"], courses: [{ "科目名稱": "測試課程", "_課程中文摘要": "摘要" }] };
  const put = (cookie, data = body) => request("/api/courses", { cookie, method: "PUT", body: data });
  assert.equal((await put(student.cookie)).status, 403);
  assert.equal((await put(admin.cookie)).status, 200);
  assert.equal((await put(admin.cookie, { files: [], courses: ["x"] })).status, 400);
  const seen = await (await request("/api/courses", { cookie: student.cookie })).json();
  assert.deepEqual(seen.courses, [{ "科目名稱": "測試課程" }]);
});

test("評價會檢查內容，且不會顯示是誰寫的", async () => {
  const { cookie } = await login("student001", secrets.student);
  const add = (body) => post("/api/reviews", body, cookie);
  assert.equal((await add({ reviewId: "rev_1", text: "x".repeat(501), rating: 5 })).status, 400);
  assert.equal((await add({ reviewId: "<img>", text: "好", rating: 5 })).status, 400);
  assert.equal((await add({ reviewId: "rev_1", text: "好", rating: 9 })).status, 400);
  const { reviews } = await (await add({ reviewId: "rev_1", text: "好", rating: 4 })).json();
  assert.deepEqual(reviews, [{ reviewId: "rev_1", text: "好", rating: 4 }]);
});

test("學生修改個人資料時不能改別人或提升權限", async () => {
  const { cookie } = await login("student001", secrets.student);
  const res = await post("/api/update-profile", { oldUsername: "student002", username: "student002", role: "admin", email: "new@example.com", avatar: "" }, cookie);
  assert.equal(res.status, 200);
  const [, me, other] = readDb();
  assert.equal(me.email, "new@example.com");
  assert.equal(me.role, "student");
  assert.equal(other.email, "student002@example.com");
  assert.equal((await post("/api/update-profile", { email: "", avatar: 'x" onerror="alert(1)' }, cookie)).status, 400);
});

test("管理員改學號時保留密碼，重設密碼後舊登入失效", async () => {
  const { cookie } = await login("admin", secrets.admin);
  const student = await login("student002", secrets.other);
  const { accounts } = await (await request("/api/accounts", { cookie })).json();
  assert.ok(!JSON.stringify(accounts).includes("passwordHash"));

  const renamed = accounts.map((item) => item.username === "student002" ? { ...item, originalUsername: "student002", username: "student003" } : item);
  assert.equal((await request("/api/accounts", { cookie, method: "PUT", body: { accounts: renamed } })).status, 200);
  assert.equal((await request("/api/me", { cookie: student.cookie })).status, 401);
  const again = await login("student003", secrets.other);
  assert.equal(again.res.status, 200);

  const next = crypto.randomUUID();
  const reset = renamed.map((item) => item.username === "student003" ? { ...item, originalUsername: "student003", password: next } : item);
  assert.equal((await request("/api/accounts", { cookie, method: "PUT", body: { accounts: reset } })).status, 200);
  assert.equal((await request("/api/me", { cookie: again.cookie })).status, 401);
  assert.equal((await login("student003", next)).res.status, 200);
});

test("不能刪掉最後一個管理員，新帳號必須有密碼", async () => {
  const { cookie } = await login("admin", secrets.admin);
  const { accounts } = await (await request("/api/accounts", { cookie })).json();
  const put = (list) => request("/api/accounts", { cookie, method: "PUT", body: { accounts: list } });
  assert.equal((await put(accounts.filter((item) => item.username !== "admin"))).status, 400);
  assert.equal((await put([...accounts, { username: "new", name: "new" }])).status, 400);
});

test("忘記密碼只登記申請，不會洩漏密碼", async () => {
  const res = await post("/api/forgot-password", { username: "admin", email: "admin@example.com" });
  assert.equal(res.status, 200);
  assert.ok(!(await res.text()).includes(secrets.admin));
  assert.ok(readDb()[0].resetRequestedAt);
  assert.equal((await post("/api/forgot-password", { username: "admin", email: "x@example.com" })).status, 404);
});

test("變更密碼後要用新密碼登入", async () => {
  const { cookie } = await login("student001", secrets.student);
  const next = crypto.randomUUID();
  assert.equal((await post("/api/change-password", { username: "student001", currentPassword: secrets.student, newPassword: next })).status, 200);
  assert.equal((await request("/api/me", { cookie })).status, 401);
  assert.equal((await login("student001", secrets.student)).res.status, 401);
  assert.equal((await login("student001", next)).res.status, 200);
});

test("登出後 cookie 失效", async () => {
  const { cookie } = await login("admin", secrets.admin);
  await request("/api/logout", { method: "POST", cookie });
  assert.equal((await request("/api/me", { cookie })).status, 401);
});

test("跨站表單格式與過多失敗嘗試會被拒絕", async () => {
  const form = await fetch(`${BASE}/api/login`, { method: "POST", body: "username=admin" });
  assert.equal(form.status, 415);
  for (let i = 0; i < 10; i++) await login("brute", "wrong");
  assert.equal((await login("brute", "wrong")).res.status, 429);
});

test("CSP 不使用 unsafe-inline，頁內程式以雜湊值放行", async () => {
  const page = await request("/首頁.html");
  const policy = page.headers.get("content-security-policy");
  assert.doesNotMatch(policy, /unsafe-/);
  const html = (await page.text()).replace(/\r\n?/g, "\n");
  const start = html.indexOf("<script>") + "<script>".length;
  const script = html.slice(start, html.indexOf("</script>", start));
  assert.ok(policy.includes(crypto.createHash("sha256").update(script).digest("base64")));
  assert.match(page.headers.get("strict-transport-security"), /max-age=\d{8}/);
});

test("頁面沒有行內事件與 style 屬性（會被 CSP 擋下）", () => {
  const dir = path.join(ROOT, "frontend");
  for (const name of fs.readdirSync(dir).filter((file) => /\.(html|js)$/.test(file))) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, name), "utf-8"), /<[^>]*\s(?:style|on[a-z]+)="/, name);
  }
});

test("過大的請求與過短的新密碼會被拒絕", async () => {
  const large = await post("/api/login", { username: "admin", password: "a".repeat(20 * 1024) });
  assert.equal(large.status, 413);
  const { cookie } = await login("admin", secrets.admin);
  const { accounts } = await (await request("/api/accounts", { cookie })).json();
  const res = await request("/api/accounts", {
    method: "PUT", cookie, body: { accounts: accounts.map((item) => ({ ...item, password: "123" })) }
  });
  assert.equal(res.status, 400);
});

test("同一人短時間大量新增評價會被限制", async () => {
  const { cookie } = await login("admin", secrets.admin);
  const statuses = [];
  for (let i = 0; i < 12; i++) {
    statuses.push((await post("/api/reviews", { reviewId: "rev_1", text: "測試", rating: 5 }, cookie)).status);
  }
  assert.equal(statuses.at(-1), 429);
});
