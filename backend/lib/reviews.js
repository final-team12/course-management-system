// 使用者在「課程評論」補充的評價（預設評論寫在前端頁面）
const { REVIEWS_PATH } = require("./config");
const { HttpError } = require("./http");
const { readJson, writeJson } = require("./storage");

const MAX_TEXT_LENGTH = 500;
const MAX_REVIEWS = 5000;

const readReviews = () => readJson(REVIEWS_PATH, []);

// 不回傳是誰寫的，只給評價內容
const toPublic = ({ reviewId, text, rating }) => ({ reviewId, text, rating });
const listReviews = () => readReviews().map(toPublic);

function addReview(username, body) {
  const reviewId = String(body.reviewId || "");
  const text = String(body.text || "").trim();
  const rating = Number(body.rating);
  if (!/^rev_\d{1,4}$/.test(reviewId)) throw new HttpError(400, "查無此課程評論。");
  if (!text || text.length > MAX_TEXT_LENGTH) throw new HttpError(400, `評價請填寫 1～${MAX_TEXT_LENGTH} 字。`);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, "星數需為 1～5。");

  const list = readReviews();
  if (list.length >= MAX_REVIEWS) throw new HttpError(409, "評價數量已達上限。");
  // 新的評價排在最前面
  writeJson(REVIEWS_PATH, [{ reviewId, text, rating, username, createdAt: new Date().toISOString() }, ...list], 2);
  return listReviews();
}

module.exports = { listReviews, addReview };
