// 限制同一來源對同一帳號的失敗次數，防止暴力猜密碼
const { HttpError } = require("./http");

const WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map();

const keyOf = (req, username) => `${req.socket.remoteAddress}|${username}`;

function assertNotLimited(req, username) {
  const now = Date.now();
  for (const [key, record] of failures) {
    if (record.resetAt <= now) failures.delete(key);
  }
  const record = failures.get(keyOf(req, username));
  if (record && record.count >= MAX_FAILURES) {
    throw new HttpError(429, "嘗試次數過多，請 5 分鐘後再試。");
  }
}

function recordFailure(req, username) {
  const key = keyOf(req, username);
  const record = failures.get(key) || { count: 0, resetAt: Date.now() + WINDOW_MS };
  record.count++;
  failures.set(key, record);
}

function clearFailures(req, username) {
  failures.delete(keyOf(req, username));
}

module.exports = { assertNotLimited, recordFailure, clearFailures };
