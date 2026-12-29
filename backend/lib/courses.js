// 課程 Excel 檔的讀取與寫回
const fs = require("fs");
const path = require("path");
const XLSX = require("@e965/xlsx");
const { COURSE_FOLDER_PATH, MANUAL_COURSE_FILE } = require("./config");

function listCourseFiles() {
  let entries;
  try {
    entries = fs.readdirSync(COURSE_FOLDER_PATH, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  return entries
    .filter((entry) => entry.isFile() && /\.(xlsx|xls|csv)$/i.test(entry.name) && !entry.name.startsWith("~$"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "zh-Hant"));
}

// 網頁欄位 → Excel 原始欄位名稱（依序嘗試，找到第一個存在的欄位就寫入）
const EXCEL_COLUMN_ALIASES = {
  "編號": ["編號", "序號", "課號"],
  "學期": ["學期", "學年期", "開課學期"],
  "系所": ["系所", "開課系所", "開課單位", "系所名稱"],
  "年級": ["年級", "開課年級"],
  "班組": ["上課班組", "開課班組", "班組", "班級"],
  "科目名稱": ["科目中文名稱", "課程名稱", "科目名稱"],
  "教師姓名": ["授課教師姓名", "教師姓名", "授課教師"],
  "上課人數": ["上課人數", "選課人數", "人數"],
  "學分數": ["學分數", "學分"],
  "課別": ["課別名稱", "課別", "課程類別"],
  "地點": ["上課地點", "地點", "教室"],
  "星期": ["上課星期", "星期"],
  "節次": ["上課節次", "節次"],
  "_課表備註": ["課表備註", "備註"],
  "_課程中文摘要": ["課程中文摘要", "中文摘要"]
};

const EXPORT_COLUMNS = [
  "編號", "學期", "_系所代碼", "系所", "年級", "班組", "科目名稱", "教師姓名", "上課人數",
  "學分數", "課別", "地點", "星期", "節次", "_課表備註", "_課程中文摘要"
];

function cleanHeader(text) {
  return String(text ?? "").replace(/\s+/g, "").trim();
}

// 只回傳資料夾內實際存在的檔案路徑；使用者輸入只用來比對，不會拿來組路徑
function findCourseFile(fileName) {
  const match = listCourseFiles().find((name) => name === fileName);
  return match ? path.join(COURSE_FOLDER_PATH, match) : null;
}

// 直接修改原本 Excel 檔裡「那一列」的儲存格，其餘欄位（科目代碼、英文摘要…）完全保留
function updateRowsInWorkbook(filePath, rows) {
  const wb = XLSX.readFile(filePath, { cellStyles: true });
  let changedCells = 0;

  rows.forEach((course) => {
    const sheetName = wb.SheetNames.includes(course["_來源工作表"])
      ? course["_來源工作表"]
      : wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    const rowIdx = Number(course["_來源列"]);
    const headerIdx = Number(course["_標題列"]);
    if (!ws || !Number.isInteger(rowIdx) || !Number.isInteger(headerIdx)) return;

    const range = XLSX.utils.decode_range(ws["!ref"]);
    const headerMap = new Map();
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r: headerIdx, c })];
      const key = cleanHeader(cell && cell.v);
      if (key && !headerMap.has(key)) headerMap.set(key, c);
    }

    Object.entries(EXCEL_COLUMN_ALIASES).forEach(([field, aliases]) => {
      if (!(field in course)) return;
      const colIdx = aliases.map(cleanHeader).map((a) => headerMap.get(a)).find((c) => c !== undefined);
      if (colIdx === undefined) return;
      const addr = XLSX.utils.encode_cell({ r: rowIdx, c: colIdx });
      const oldCell = ws[addr];
      const newValue = String(course[field] ?? "");
      const oldValue = oldCell ? String(oldCell.w ?? oldCell.v ?? "") : "";
      if (oldValue === newValue) return;
      if (oldCell && oldCell.t === "n" && newValue !== "" && !Number.isNaN(Number(newValue))) {
        ws[addr] = { t: "n", v: Number(newValue) };
      } else {
        ws[addr] = { t: "s", v: newValue };
      }
      if (rowIdx > range.e.r) range.e.r = rowIdx;
      changedCells++;
    });
    ws["!ref"] = XLSX.utils.encode_range(range);
  });

  if (changedCells > 0) {
    const ext = path.extname(filePath).toLowerCase();
    const bookType = ext === ".xls" ? "biff8" : ext === ".csv" ? "csv" : "xlsx";
    XLSX.writeFile(wb, filePath, { bookType });
  }
  return changedCells;
}

function saveCoursesToExcelFolder(courses) {
  fs.mkdirSync(COURSE_FOLDER_PATH, { recursive: true });

  // 1. 有來源檔案的課程：寫回各自的原始 Excel 檔
  const byFile = new Map();
  const withoutSource = [];
  courses.forEach((course) => {
    const filePath = findCourseFile(course && course["_來源檔案"]);
    if (filePath) {
      if (!byFile.has(filePath)) byFile.set(filePath, []);
      byFile.get(filePath).push(course);
    } else if (course && typeof course === "object") {
      withoutSource.push(course);
    }
  });

  const updatedFiles = [];
  for (const [filePath, rows] of byFile) {
    const changed = updateRowsInWorkbook(filePath, rows);
    if (changed > 0) updatedFiles.push(path.basename(filePath));
  }

  // 2. 用「上傳課程檔案」手動匯入、沒有來源檔案的課程：另存成 手動匯入課程.xlsx（不會覆蓋原本的系所檔案）
  if (withoutSource.length > 0) {
    const exportRows = withoutSource.map((c) => {
      const row = {};
      EXPORT_COLUMNS.forEach((col) => {
        row[col.replace(/^_/, "")] = c[col] ?? "";
      });
      return row;
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(exportRows), "課程清單");
    XLSX.writeFile(wb, path.join(COURSE_FOLDER_PATH, MANUAL_COURSE_FILE));
    updatedFiles.push(MANUAL_COURSE_FILE);
  }

  return updatedFiles;
}

module.exports = { listCourseFiles, findCourseFile, saveCoursesToExcelFolder };
