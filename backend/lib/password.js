// 密碼雜湊：Node.js 內建的 scrypt，每個密碼使用不同的隨機 salt
const crypto = require("crypto");
const { promisify } = require("util");
const { HttpError } = require("./http");

const scrypt = promisify(crypto.scrypt);
const KEY_LENGTH = 64;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// 只檢查新設定的密碼；原本的密碼仍可登入
function assertStrongPassword(password, username) {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new HttpError(400, `新密碼長度需為 ${MIN_PASSWORD_LENGTH}～${MAX_PASSWORD_LENGTH} 個字元。`);
  }
  if (password === username) throw new HttpError(400, "新密碼不可與帳號相同。");
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

// 帳號不存在時也拿這個值做一次運算，讓回應時間一致，無法藉此猜出帳號是否存在
const DUMMY_HASH = `scrypt$${"0".repeat(32)}$${"0".repeat(KEY_LENGTH * 2)}`;

async function verifyPassword(password, storedHash) {
  const [scheme, saltHex, keyHex] = String(storedHash || DUMMY_HASH).split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), KEY_LENGTH);
  return Boolean(storedHash) && expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword, assertStrongPassword };
