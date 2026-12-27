// 網站使用的課程資料：由管理員在「課程管理」匯入，所有使用者共用
const zlib = require("zlib");
const { COURSE_DATA_PATH, DEFAULT_COURSE_DATA_PATH } = require("./config");
const { HttpError } = require("./http");
const { readJson, writeJson } = require("./storage");

const MAX_COURSES = 30000;
const MAX_FIELDS = 40;
const ADMIN_ONLY_FIELDS = new Set(["_課程中文摘要"]);

// 壓縮後的回應暫存在記憶體，資料更新時清空
const cache = new Map();

function readCatalog() {
  const data = readJson(COURSE_DATA_PATH, null) || readJson(DEFAULT_COURSE_DATA_PATH, null);
  return data && Array.isArray(data.courses) ? data : { files: [], courses: [] };
}

// 學生頁面用不到課程摘要，省略後下載較快
function compressedCatalog(forAdmin) {
  if (!cache.has(forAdmin)) {
    const { files, courses } = readCatalog();
    const list = forAdmin ? courses : courses.map((course) => Object.fromEntries(
      Object.entries(course).filter(([key]) => !ADMIN_ONLY_FIELDS.has(key))
    ));
    cache.set(forAdmin, zlib.gzipSync(JSON.stringify({ ok: true, files: forAdmin ? files : [], courses: list })));
  }
  return cache.get(forAdmin);
}

function cleanCourse(course) {
  if (!course || typeof course !== "object" || Array.isArray(course)) {
    throw new HttpError(400, "課程資料包含無效項目。");
  }
  const entries = Object.entries(course);
  if (entries.length > MAX_FIELDS) throw new HttpError(400, "課程欄位過多。");
  return Object.fromEntries(entries.map(([key, value]) => [key, typeof value === "boolean" ? value : String(value ?? "")]));
}

function replaceCatalog({ files, courses }) {
  if (!Array.isArray(courses) || !Array.isArray(files)) throw new HttpError(400, "資料格式不正確。");
  if (courses.length > MAX_COURSES) throw new HttpError(413, "課程筆數過多。");
  writeJson(COURSE_DATA_PATH, { files: files.map(String), courses: courses.map(cleanCourse) });
  cache.clear();
  return courses.length;
}

module.exports = { compressedCatalog, replaceCatalog };
