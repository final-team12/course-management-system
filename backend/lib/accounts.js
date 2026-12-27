// 帳號資料（database/帳密.json）的讀寫與驗證
const fs = require("fs");
const { ACCOUNTS_PATH } = require("./config");
const { HttpError } = require("./http");
const { hashPassword } = require("./password");

const SECRET_FIELDS = ["password", "密碼", "passwordHash"];
const AVATAR_PATTERN = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_AVATAR_LENGTH = 400 * 1024;

const usernameOf = (account) => String(account.username ?? account["學號"] ?? "").trim();

function isAdmin(account) {
  return ["admin", "system"].includes(String(account.role || "").toLowerCase())
    || ["admin", "system"].includes(usernameOf(account).toLowerCase());
}

function readAccounts() {
  const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_PATH, "utf-8"));
  const list = Array.isArray(parsed) ? parsed : parsed.users;
  if (!Array.isArray(list)) throw new Error("帳密.json 格式不正確");
  return list;
}

// 先寫到暫存檔再取代，避免寫到一半中斷而損毀資料
function writeAccounts(list) {
  const tempPath = `${ACCOUNTS_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(list, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tempPath, ACCOUNTS_PATH);
}

function findAccount(username) {
  return readAccounts().find((account) => usernameOf(account) === username) || null;
}

// 回傳給前端的資料，不含密碼與雜湊
function toPublic(account) {
  const result = Object.fromEntries(
    Object.entries(account).filter(([key]) => !SECRET_FIELDS.includes(key))
  );
  result.username = usernameOf(account);
  result.isSystem = isAdmin(account);
  return result;
}

function withPasswordHash(account, passwordHash) {
  const result = Object.fromEntries(
    Object.entries(account).filter(([key]) => !SECRET_FIELDS.includes(key))
  );
  return passwordHash ? { ...result, passwordHash } : result;
}

// 啟動時把舊的明文密碼轉成雜湊；使用者原本的密碼不變
async function migratePlaintextPasswords() {
  const list = readAccounts();
  let migrated = 0;
  const next = [];
  for (const account of list) {
    const plain = String(account.password ?? account["密碼"] ?? "");
    if (plain) {
      next.push(withPasswordHash(account, await hashPassword(plain)));
      migrated++;
    } else {
      next.push(withPasswordHash(account, account.passwordHash));
    }
  }
  const hasSecrets = list.some((account) => "password" in account || "密碼" in account);
  if (hasSecrets) writeAccounts(next);
  return migrated;
}

// 更新單一帳號；傳入的函式直接修改該帳號物件
function updateAccount(username, change) {
  const list = readAccounts();
  const account = list.find((item) => usernameOf(item) === username);
  if (!account) throw new HttpError(404, "查無此帳號。");
  change(account);
  writeAccounts(list);
  return account;
}

function cleanAvatar(value, current) {
  const avatar = String(value ?? "");
  if (avatar === "" || avatar === String(current || "")) return avatar;
  if (avatar.length > MAX_AVATAR_LENGTH || !AVATAR_PATTERN.test(avatar)) {
    throw new HttpError(400, "頭像格式不正確或檔案太大。");
  }
  return avatar;
}

function cleanEmail(value) {
  const email = String(value ?? "").trim();
  if (email.length > 254 || (email && !/^[^\s@<>"']+@[^\s@<>"']+$/.test(email))) {
    throw new HttpError(400, "Email 格式不正確。");
  }
  return email;
}

// 管理員整批更新帳號：沒有填新密碼的帳號沿用原本的雜湊
async function replaceAccounts(items) {
  const current = new Map(readAccounts().map((account) => [usernameOf(account), account]));
  const seen = new Set();
  const next = [];

  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new HttpError(400, "帳號資料包含無效項目。");
    }
    const username = usernameOf(item);
    if (!username) throw new HttpError(400, "學號或帳號不可為空。");
    if (seen.has(username)) throw new HttpError(409, "學號或帳號重複。");
    seen.add(username);

    const previous = current.get(String(item.originalUsername ?? username).trim());
    const password = String(item.password ?? "");
    const passwordHash = password ? await hashPassword(password) : previous?.passwordHash;
    if (!passwordHash) throw new HttpError(400, "新帳號必須設定密碼。");

    const name = String(item.name ?? item["姓名"] ?? "").trim();
    const { originalUsername, isSystem, resetRequestedAt, ...rest } = item;
    const record = withPasswordHash({
      ...rest,
      username,
      "學號": username,
      name,
      "姓名": name,
      email: String(item.email ?? "") === String(previous?.email ?? "") ? String(item.email ?? "") : cleanEmail(item.email),
      avatar: cleanAvatar(item.avatar, previous?.avatar)
    }, passwordHash);
    if (!password && previous?.resetRequestedAt) record.resetRequestedAt = previous.resetRequestedAt;
    next.push(record);
  }

  if (!next.some(isAdmin)) throw new HttpError(400, "至少要保留一個管理員帳號。");
  writeAccounts(next);
  return next;
}

module.exports = {
  usernameOf, isAdmin, readAccounts, findAccount, toPublic, updateAccount,
  replaceAccounts, migratePlaintextPasswords, cleanAvatar, cleanEmail
};
