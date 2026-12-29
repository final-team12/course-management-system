// 產生動態掃描（DAST）用的假帳號，密碼每次隨機；寫入指定資料夾並印出登入 cookie
// 用法：node seed.js accounts <資料夾>／node seed.js cookie <資料夾> <網址> <帳號>
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const [, , command, dir, base, username] = process.argv;
const secretFile = path.join(dir, "secrets.json");

async function main() {
  if (command === "accounts") {
    const secrets = { admin: crypto.randomUUID(), student001: crypto.randomUUID() };
    const accounts = Object.entries(secrets).map(([name, value]) => ({
      username: name, role: name === "admin" ? "admin" : "student", name, email: `${name}@example.com`, password: value
    }));
    fs.writeFileSync(secretFile, JSON.stringify(secrets));
    fs.writeFileSync(path.join(dir, "帳密.json"), JSON.stringify(accounts));
    return;
  }
  const secrets = JSON.parse(fs.readFileSync(secretFile, "utf-8"));
  const res = await fetch(`${base}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: secrets[username] })
  });
  if (!res.ok) throw new Error(`登入失敗：${res.status}`);
  console.log(res.headers.get("set-cookie").split(";")[0]);
}

main();
