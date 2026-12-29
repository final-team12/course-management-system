// 產生 ZAP Automation Framework 的掃描計畫：明確列出所有頁面與 API，確保登入後的功能都掃得到
// 用法：node plan.js <guest|student001|admin> <cookie> > plan.json（YAML 相容 JSON）
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const [, , role, cookie = ""] = process.argv;
const BASE = "http://localhost:3000";
const JSON_HEADER = ["Content-Type:application/json"];
const pages = fs.readdirSync(path.resolve(__dirname, "..", "..", "frontend")).filter((name) => name.endsWith(".html"));

const get = (url) => ({ url: `${BASE}${encodeURI(url)}`, method: "GET" });
const send = (method, url, body) => ({ url: `${BASE}${url}`, method, headers: JSON_HEADER, data: JSON.stringify(body) });

const requests = [
  get("/"),
  ...pages.map((name) => get(`/${name}`)),
  ...["學程.json", "畢業門檻.json", "departments.js", "course-store.js", "preselect-store.js", "portal-user-profile.js"].map((name) => get(`/${name}`)),
  get("/api/me"),
  get("/api/reviews"),
  get("/api/completed-courses?username=student001"),
  get("/api/accounts"),
  get("/api/course-folder-files"),
  send("POST", "/api/login", { username: "zap", password: "zap" }),
  send("POST", "/api/change-password", { username: "zap", currentPassword: "zap", newPassword: crypto.randomUUID() }),
  send("POST", "/api/forgot-password", { username: "zap", email: "zap@example.com" }),
  send("POST", "/api/update-profile", { email: "zap@example.com", avatar: "" }),
  send("POST", "/api/reviews", { reviewId: "rev_1", text: "zap", rating: 5 }),
  send("PUT", "/api/courses", { files: ["zap.xlsx"], courses: [{ "編號": "1", "學期": "1151", "科目名稱": "zap" }] }),
  send("POST", "/api/save-course-excel", { courses: [{ "科目名稱": "zap" }] }),
  send("PUT", "/api/accounts", { accounts: [{ username: "admin", role: "admin", name: "zap", email: "" }, { username: "student001", role: "student", name: "zap", email: "" }] })
];

const plan = {
  env: {
    contexts: [{ name: "site", urls: [BASE], includePaths: [`${BASE}.*`], excludePaths: [`${BASE}/api/logout.*`] }],
    parameters: { failOnError: true, failOnWarning: false, progressToStdout: true }
  },
  jobs: [
    ...(cookie ? [{
      type: "replacer",
      parameters: { deleteAllRules: true },
      rules: [{ description: "login", matchType: "req_header", matchString: "Cookie", matchRegex: false, replacementString: cookie }]
    }] : []),
    { type: "requestor", requests },
    { type: "spider", parameters: { context: "site", url: BASE, maxDuration: 3 } },
    { type: "spiderAjax", parameters: { context: "site", url: BASE, maxDuration: 3 } },
    { type: "passiveScan-wait", parameters: { maxDuration: 5 } },
    { type: "activeScan", parameters: { context: "site", maxScanDurationInMins: 15, maxRuleDurationInMins: 3 } },
    { type: "passiveScan-wait", parameters: { maxDuration: 5 } },
    { type: "report", parameters: { template: "traditional-json", reportDir: "/zap/wrk", reportFile: `${role}.json` } }
  ]
};

console.log(JSON.stringify(plan, null, 2));
