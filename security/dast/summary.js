// 整理 ZAP 的 JSON 報告；有 Medium 以上的警示就讓檢查失敗
const fs = require("node:fs");

const LEVELS = ["Informational", "Low", "Medium", "High"];
let failed = false;

for (const file of process.argv.slice(2)) {
  const { site = [] } = JSON.parse(fs.readFileSync(file, "utf-8"));
  const alerts = site.flatMap((item) => item.alerts);
  const counts = LEVELS.map((level, code) => `${level} ${alerts.filter((a) => Number(a.riskcode) === code).length}`);
  console.log(`${file}: ${counts.reverse().join(" / ")}`);
  for (const alert of alerts) {
    console.log(`  [${LEVELS[alert.riskcode]}] ${alert.alert} (${alert.count})`);
    if (Number(alert.riskcode) >= 2) {
      failed = true;
      alert.instances.slice(0, 5).forEach((i) => console.log(`      ${i.method} ${i.uri} ${i.param} ${i.evidence}`.slice(0, 300)));
    }
  }
}

console.log(failed ? "RESULT: Medium or higher alerts found" : "RESULT: no Medium, High or Critical alerts");
process.exitCode = failed ? 1 : 0;
