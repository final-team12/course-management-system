// API 路由：每一條都標明需要的權限（public／user／admin），由 handleApi 統一檢查
const {
  COMPLETED_COURSES_PATH, MAX_PROFILE_BODY_BYTES, MAX_ADMIN_BODY_BYTES, MAX_COURSE_BODY_BYTES
} = require("./config");
const { HttpError, sendJson, sendGzipJson, readJsonBody } = require("./http");
const accounts = require("./accounts");
const sessions = require("./sessions");
const courses = require("./courses");
const catalog = require("./catalog");
const reviews = require("./reviews");
const { readJson } = require("./storage");
const limiter = require("./rate-limit");
const { hashPassword, verifyPassword, assertStrongPassword } = require("./password");

async function login(req, res) {
  const body = await readJsonBody(req);
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  if (!username || !password) throw new HttpError(400, "請完整輸入帳號與密碼。");

  limiter.assertNotLimited(req, username);
  const account = accounts.findAccount(username);
  if (!(await verifyPassword(password, account?.passwordHash))) {
    limiter.recordFailure(req, username);
    throw new HttpError(401, "帳號或密碼錯誤，請重新確認。");
  }
  limiter.clearFailures(req, username);
  sendJson(res, 200, { ok: true, account: accounts.toPublic(account) }, {
    "Set-Cookie": sessions.createSession(username)
  });
}

async function logout(req, res) {
  sendJson(res, 200, { ok: true }, { "Set-Cookie": sessions.destroySession(req) });
}

async function me(req, res, user) {
  sendJson(res, 200, { ok: true, account: accounts.toPublic(user) });
}

async function changePassword(req, res) {
  const body = await readJsonBody(req);
  const username = String(body.username || "").trim();
  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");
  if (!username || !currentPassword || !newPassword) throw new HttpError(400, "請完整填寫所有欄位。");

  limiter.assertNotLimited(req, username);
  const account = accounts.findAccount(username);
  if (!(await verifyPassword(currentPassword, account?.passwordHash))) {
    limiter.recordFailure(req, username);
    throw new HttpError(401, "帳號或目前密碼輸入錯誤。");
  }
  if (currentPassword === newPassword) throw new HttpError(400, "新密碼不可與目前密碼相同。");

  assertStrongPassword(newPassword, username);

  const passwordHash = await hashPassword(newPassword);
  accounts.updateAccount(username, (item) => { item.passwordHash = passwordHash; });
  limiter.clearFailures(req, username);
  sessions.destroyUserSessions(username);
  sendJson(res, 200, { ok: true, message: "密碼變更成功！請用新密碼重新登入。" });
}

// 忘記密碼：只登記申請，由管理員在「所有個人帳號管理」重設，不會顯示密碼
async function forgotPassword(req, res) {
  const body = await readJsonBody(req);
  const username = String(body.username || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  if (!username || !email) throw new HttpError(400, "請輸入帳號與 EMAIL。");

  limiter.assertNotLimited(req, username);
  const account = accounts.findAccount(username);
  const emails = account ? [account.email, ...(Array.isArray(account.emails) ? account.emails : [])] : [];
  if (!emails.some((item) => item && String(item).toLowerCase() === email)) {
    limiter.recordFailure(req, username);
    throw new HttpError(404, "查無相符的帳號與 EMAIL 紀錄，請確認後再試。");
  }
  accounts.updateAccount(username, (item) => { item.resetRequestedAt = new Date().toISOString(); });
  sendJson(res, 200, { ok: true, message: "已通知電算中心，請稍等 1~2 工作天。" });
}

async function updateProfile(req, res, user) {
  const body = await readJsonBody(req, MAX_PROFILE_BODY_BYTES);
  const email = accounts.cleanEmail(body.email);
  const avatar = accounts.cleanAvatar(body.avatar, user.avatar);
  const updated = accounts.updateAccount(accounts.usernameOf(user), (item) => {
    item.email = email;
    item.avatar = avatar;
  });
  sendJson(res, 200, { ok: true, message: "個人資料已更新。", account: accounts.toPublic(updated) });
}

async function listAccounts(req, res) {
  sendJson(res, 200, { ok: true, accounts: accounts.readAccounts().map(accounts.toPublic) });
}

async function replaceAccounts(req, res, user) {
  const body = await readJsonBody(req, MAX_ADMIN_BODY_BYTES);
  if (!Array.isArray(body.accounts)) throw new HttpError(400, "資料格式不正確，需為 accounts 陣列。");
  const updated = await accounts.replaceAccounts(body.accounts);
  // 被重設密碼的使用者必須重新登入（管理員自己除外）
  const self = accounts.usernameOf(user);
  for (const item of body.accounts) {
    const username = String(item.username || "").trim();
    if (item.password && username !== self) sessions.destroyUserSessions(username);
  }
  sendJson(res, 200, { ok: true, message: "帳號資料已更新。", accounts: updated.map(accounts.toPublic) });
}

async function completedCourses(req, res, user) {
  const requested = new URL(req.url, "http://localhost").searchParams.get("username");
  const username = accounts.isAdmin(user) && requested ? requested : accounts.usernameOf(user);
  const data = readJson(COMPLETED_COURSES_PATH, {});
  const records = new Map(Object.entries(data.students || {})).get(username) || [];
  sendJson(res, 200, { ok: true, source: data.source || "已修課程.json", courses: records });
}

async function listCourseFiles(req, res) {
  sendJson(res, 200, { ok: true, files: courses.listCourseFiles() });
}

async function saveCourses(req, res) {
  const body = await readJsonBody(req, MAX_COURSE_BODY_BYTES);
  if (!Array.isArray(body.courses)) throw new HttpError(400, "資料格式不正確，需為 courses 陣列。");
  const files = courses.saveCoursesToExcelFolder(body.courses);
  sendJson(res, 200, {
    ok: true,
    files,
    message: files.length > 0
      ? `已儲存，並寫回 Excel：所有課程/${files.join("、所有課程/")}`
      : "已儲存（內容沒有變動，Excel 不需更新）。"
  });
}

async function getCatalog(req, res, user) {
  sendGzipJson(res, catalog.compressedCatalog(accounts.isAdmin(user)));
}

async function replaceCatalog(req, res) {
  const count = catalog.replaceCatalog(await readJsonBody(req, MAX_COURSE_BODY_BYTES));
  sendJson(res, 200, { ok: true, count });
}

async function listReviews(req, res) {
  sendJson(res, 200, { ok: true, reviews: reviews.listReviews() });
}

async function addReview(req, res, user) {
  const list = reviews.addReview(accounts.usernameOf(user), await readJsonBody(req));
  sendJson(res, 200, { ok: true, reviews: list });
}

const ROUTES = new Map([
  ["POST /api/login", { access: "public", handler: login }],
  ["POST /api/logout", { access: "public", handler: logout }],
  ["POST /api/change-password", { access: "public", handler: changePassword }],
  ["POST /api/forgot-password", { access: "public", handler: forgotPassword }],
  ["GET /api/me", { access: "user", handler: me }],
  ["POST /api/update-profile", { access: "user", handler: updateProfile }],
  ["GET /api/completed-courses", { access: "user", handler: completedCourses }],
  ["GET /api/courses", { access: "user", handler: getCatalog }],
  ["GET /api/reviews", { access: "user", handler: listReviews }],
  ["POST /api/reviews", { access: "user", handler: addReview }],
  ["PUT /api/courses", { access: "admin", handler: replaceCatalog }],
  ["GET /api/accounts", { access: "admin", handler: listAccounts }],
  ["PUT /api/accounts", { access: "admin", handler: replaceAccounts }],
  ["GET /api/course-folder-files", { access: "admin", handler: listCourseFiles }],
  ["POST /api/save-course-excel", { access: "admin", handler: saveCourses }]
]);

async function handleApi(req, res, urlPath) {
  try {
    const route = ROUTES.get(`${req.method} ${urlPath}`);
    if (!route) throw new HttpError(404, "查無此 API。");
    const user = route.access === "public" ? null : sessions.currentAccount(req);
    if (route.access !== "public" && !user) throw new HttpError(401, "請先登入。");
    if (route.access === "admin" && !accounts.isAdmin(user)) throw new HttpError(403, "權限不足。");
    await route.handler(req, res, user);
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { ok: false, message: err.publicMessage });
      return;
    }
    console.error("API 處理失敗：", err);
    sendJson(res, 500, { ok: false, message: "伺服器處理失敗，請稍後再試。" });
  }
}

module.exports = { handleApi };
