// 產生動態掃描（DAST）用的假帳號，或以假帳號登入並印出 cookie
// 用法：node seed.js accounts <資料夾>／node seed.js cookie <網址> <帳號>
// 每次掃描由環境變數 SCAN_SEED 傳入隨機值，不使用真實帳號
const fs = require("node:fs");
const path = require("node:path");

const [, , command, target, username] = process.argv;
const keyFor = (name) => `${process.env.SCAN_SEED}-${name}`;

function writeAccounts() {
  const accounts = [["admin", "admin"], ["student001", "student"]].map(([name, role]) => ({
    username: name, role, name, email: `${name}@example.com`, password: keyFor(name)
  }));
  fs.writeFileSync(path.join(target, "帳密.json"), JSON.stringify(accounts));
}

async function printCookie() {
  const res = await fetch(`${target}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: keyFor(username) })
  });
  if (!res.ok) throw new Error(`登入失敗：${res.status}`);
  console.log(res.headers.get("set-cookie").split(";")[0]);
}

if (!process.env.SCAN_SEED) throw new Error("請設定環境變數 SCAN_SEED");
if (command === "accounts") writeAccounts();
else printCookie();
