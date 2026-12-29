// HTTP 共用工具：錯誤類別、JSON 回應、讀取請求內容
const { MAX_BODY_BYTES } = require("./config");

// 可以安全顯示給使用者看的錯誤；其他例外一律回傳固定訊息
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.publicMessage = message;
  }
}

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  });
  res.end(JSON.stringify(payload));
}

function sendGzipJson(res, body) {
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Encoding": "gzip",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  // 只接受 JSON：瀏覽器的跨站表單送不出這個 Content-Type，可擋掉 CSRF
  const type = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") {
    return Promise.reject(new HttpError(415, "請求格式必須是 JSON。"));
  }
  if (Number(req.headers["content-length"]) > maxBytes) {
    return Promise.reject(new HttpError(413, "資料太大。"));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new HttpError(413, "資料太大。"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf-8") || "{}");
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
        resolve(body);
      } catch {
        reject(new HttpError(400, "資料格式不正確。"));
      }
    });
    req.on("error", reject);
  });
}

module.exports = { HttpError, sendJson, sendGzipJson, readJsonBody };
