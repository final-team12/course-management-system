// 內容安全政策（CSP）：只執行本站檔案，以及雜湊值相符的頁內 <script>／<style>
// 不使用 unsafe-inline，被注入的程式碼因為雜湊值不符，瀏覽器不會執行
const crypto = require("crypto");

const INLINE_BLOCK = /<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/g;

function hashesOf(html) {
  const hashes = { script: [], style: [] };
  // 瀏覽器解析 HTML 時會把 CRLF 轉成 LF，計算雜湊前要一致
  for (const [, tag, attributes, content] of html.replace(/\r\n?/g, "\n").matchAll(INLINE_BLOCK)) {
    if (/\ssrc=/.test(attributes || "")) continue;
    hashes[tag].push(`'sha256-${crypto.createHash("sha256").update(content).digest("base64")}'`);
  }
  return hashes;
}

function contentSecurityPolicy(html = "") {
  const { script, style } = hashesOf(html);
  return [
    "default-src 'self'",
    ["script-src 'self'", ...script].join(" "),
    ["style-src 'self'", ...style].join(" "),
    "img-src 'self' data: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join("; ");
}

module.exports = { contentSecurityPolicy };
