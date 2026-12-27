// 登入狀態：伺服器端保存，瀏覽器只拿到隨機代碼（HttpOnly cookie，JavaScript 讀不到）
const crypto = require("crypto");
const { SESSION_HOURS } = require("./config");
const { findAccount } = require("./accounts");

const COOKIE_NAME = "ntunhs_session";
const MAX_AGE_SECONDS = SESSION_HOURS * 60 * 60;
const sessions = new Map();

function readToken(req) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === COOKIE_NAME) return value || "";
  }
  return "";
}

function createSession(username) {
  const now = Date.now();
  for (const [key, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(key);
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { username, expiresAt: now + MAX_AGE_SECONDS * 1000 });
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE_SECONDS}`;
}

function destroySession(req) {
  sessions.delete(readToken(req));
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

function destroyUserSessions(username) {
  for (const [key, session] of sessions) {
    if (session.username === username) sessions.delete(key);
  }
}

// 每次都重新查帳號：帳號被刪除或角色變更會立即生效
function currentAccount(req) {
  const session = sessions.get(readToken(req));
  if (!session || session.expiresAt <= Date.now()) return null;
  return findAccount(session.username);
}

module.exports = { createSession, destroySession, destroyUserSessions, currentAccount };
