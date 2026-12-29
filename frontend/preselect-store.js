// 預選課程的共用邏輯：判斷學生的系所年級、自動帶入必修課、存取預選課表
// 供「選課系統」與「預選課程」共用，須在 departments.js、course-store.js 之後載入
window.PreselectStore = (() => {
  const ACTIVE_USER_KEY = "ntunhs_active_user";
  const SAVED_COURSE_ITEMS_KEY = "ntunhs_saved_course_items";
  const PRESELECT_COURSES_KEY = "ntunhs_preselect_courses";

  const CURRENT_SEMESTER = "1151";

  const AUTO_REQUIRED_APPLIED_KEY = "ntunhs_auto_required_applied_v1151_v1";

  // 系所代碼對照規則（越精準的前綴排越前面）
  const DEPT_CODE_RULES = [
    { regex: /^111[0-9A-Z]{2}$/, name: "護理系" },
    { regex: /^331[0-9A-Z]{2}$/, name: "生死與健康心理諮商系" },
    { regex: /^1C[0-9A-Z]{3}$/, name: "護理助產及婦女健康系" },
    { regex: /^22[0-9A-Z]{3}$/, name: "資訊管理系" },
    { regex: /^31[0-9A-Z]{3}$/, name: "嬰幼兒保護系" },
    { regex: /^13[0-9A-Z]{3}$/, name: "高齡健康照護系" },
    { regex: /^23[0-9A-Z]{3}$/, name: "休閒產業與健康促進系" },
    { regex: /^24[0-9A-Z]{3}$/, name: "長期照護系" },
    { regex: /^25[0-9A-Z]{3}$/, name: "語言治療與聽力學系" },
    { regex: /^32[0-9A-Z]{3}$/, name: "運動保健系" },
    { regex: /^33[0-9A-Z]{3}$/, name: "生死與健康心理諮商系" },
    { regex: /^21[0-9A-Z]{3}$/, name: "健康事業管理系" }
  ];

  function cleanCourseCode(value = "") {
    return String(value || "").trim().toUpperCase().replace(/[^0-9A-Z]/g, "");
  }

  function isMasterCourseCode(code = "") {
    const cleaned = cleanCourseCode(code);
    return /^[0-9A-Z]{3}6[0-9A-Z]$/.test(cleaned);
  }

  function matchDeptCodeRule(value = "") {
    const cleaned = cleanCourseCode(value);
    if (!cleaned) return "";
    for (const rule of DEPT_CODE_RULES) {
      if (rule.regex.test(cleaned)) return rule.name;
    }
    return "";
  }

  const MAX_PERIOD = 14;
  const DAYTIME_PERIODS = 10;

  const MODAL_DAY_LABELS = {
    1: "星期一", 2: "星期二", 3: "星期三", 4: "星期四",
    5: "星期五", 6: "星期六", 7: "星期日"
  };

  function normalizeDeptName(rawDept = "", codeCandidate = "") {
    const byRule = matchDeptCodeRule(codeCandidate) || matchDeptCodeRule(rawDept);
    if (byRule) return byRule;

    const d = String(rawDept || "").trim();
    if (d.includes("進修部") || d.includes("夜間班") || d.includes("二技")) {
      if (d.includes("健康事業管理") || d.includes("健管")) return "健康事業管理系進修部";
      if (d.includes("資訊管理") || d.includes("資管")) return "資訊管理系進修部";
      return d;
    }
    if (window.NtunhsDept) return NtunhsDept.normalize(d);
    if (d === "資管系" || d.includes("資管") || d.includes("資訊管理")) return "資訊管理系";
    if (d === "健管系" || d.includes("健管") || d.includes("健康事業管理")) return "健康事業管理系";
    return d;
  }

  function resolveStudentGradeInfo() {
    let activeUser = null;
    try {
      activeUser = JSON.parse(sessionStorage.getItem(ACTIVE_USER_KEY) || "null");
    } catch {
      activeUser = null;
    }

    const username = String(activeUser?.username || "").trim();
    const matchPrefix = username.match(/^(\d{2})/);

    let gradeNum = 3;
    if (matchPrefix) {
      const yy = Number(matchPrefix[1]);
      const calculated = 15 - yy + 1;
      if (calculated >= 1 && calculated <= 7) {
        gradeNum = calculated;
      }
    }

    const seventhDigit = username.length >= 7 ? username[6] : "";
    let classGroup = "";
    let classLabel = "";
    if (seventhDigit === "1") {
      classGroup = "A";
      classLabel = "A0班";
    } else if (seventhDigit === "2") {
      classGroup = "B";
      classLabel = "B0班";
    }

    // 依學號第 3、4 碼判斷系所（departments.js），查不到才用登入資料的系所
    const deptFromId = window.NtunhsDept ? NtunhsDept.fromStudentId(username) : "";
    let dept = deptFromId || normalizeDeptName(activeUser?.department || activeUser?.dept || "");
    if (deptFromId) {
      // 已由學號判斷
    } else if (activeUser?.isHSM || dept.startsWith("健康事業管理系")) {
      dept = "健康事業管理系";
    } else if (activeUser?.isIM || dept.startsWith("資訊管理系")) {
      dept = "資訊管理系";
    } else if (dept.includes("健管") || username.toUpperCase().includes("HSM")) {
      dept = "健康事業管理系";
    } else if (dept.includes("資管") || username.toUpperCase().includes("IM")) {
      dept = "資訊管理系";
    }

    return {
      gradeNum,
      gradeLabel: `${gradeNum}年級`,
      classGroup,
      classLabel,
      department: dept,
      username
    };
  }

  const studentInfo = resolveStudentGradeInfo();

  // 依學號分開存放預選課表，避免不同系所/學生互相覆蓋或殘留舊必修
  function getPreselectStorageKey() {
    const id = studentInfo.username || "guest";
    return `${PRESELECT_COURSES_KEY}_${id}`;
  }

  function detectCourseClassGroup(item, courseName, category, rawClass) {
    const explicit = String(rawClass || "").trim().toUpperCase();
    if (/^(?:A|A0|A班)$/.test(explicit) || explicit.includes("A班") || explicit === "A0") {
      return "A";
    }
    if (/^(?:B|B0|B班)$/.test(explicit) || explicit.includes("B班") || explicit === "B0") {
      return "B";
    }

    const combined = `${courseName} ${category} ${String(item?.section || "")} ${String(item?.["班組"] || "")} ${String(item?.["班別"] || "")}`;
    if (/(?:^|[\s(（【\-_])A0?班?(?:[\s)）】\-_]|$)/.test(combined) || /A0?班/.test(combined)) return "A";
    if (/(?:^|[\s(（【\-_])B0?班?(?:[\s)）】\-_]|$)/.test(combined) || /B0?班/.test(combined)) return "B";

    return "";
  }

  function toDayNumber(token) {
    const cleaned = String(token || "").replace(/^(週|禮拜|星期)/, "").trim();
    if (["1", "一"].includes(cleaned)) return 1;
    if (["2", "二"].includes(cleaned)) return 2;
    if (["3", "三"].includes(cleaned)) return 3;
    if (["4", "四"].includes(cleaned)) return 4;
    if (["5", "五"].includes(cleaned)) return 5;
    if (["6", "六"].includes(cleaned)) return 6;
    if (["7", "日", "天"].includes(cleaned)) return 7;
    return 0;
  }

  function parseSingleCourseSchedule(weekdayField, periodField, rawTimeLoc) {
    let day = toDayNumber(weekdayField);
    const text = String(rawTimeLoc || "");

    if (!day) {
      const dayMatch = text.match(/(?:禮拜|星期|週)([一二三四五六日天1-7])/);
      if (dayMatch) day = toDayNumber(dayMatch[1]);
    }

    const periodSource = String(periodField || text);
    const periods = [];

    const rangeMatches = [...periodSource.matchAll(/(1[0-4]|[1-9])\s*[-~～至]\s*(1[0-4]|[1-9])/g)];
    if (rangeMatches.length > 0) {
      rangeMatches.forEach((m) => {
        const a = Number(m[1]);
        const b = Number(m[2]);
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        for (let p = start; p <= end; p++) {
          if (p >= 1 && p <= MAX_PERIOD && !periods.includes(p)) {
            periods.push(p);
          }
        }
      });
    } else {
      const withoutRoom = periodSource
        .split(/\s+/)
        .filter((tok) => !/^[A-Za-z]+\d+/.test(tok))
        .join(" ");

      let afterDayPart = withoutRoom;
      const afterDayMatch = withoutRoom.match(/(?:禮拜|星期|週)[一二三四五六日天1-7]\s*(.*)$/);
      if (afterDayMatch && afterDayMatch[1]) {
        afterDayPart = afterDayMatch[1];
      }

      const nums = (afterDayPart.match(/\b(1[0-4]|[1-9])\b/g) || []).map(Number);
      if (!day && nums.length >= 2 && nums[0] >= 1 && nums[0] <= 7) {
        day = nums[0];
        nums.slice(1).forEach((p) => {
          if (!periods.includes(p)) periods.push(p);
        });
      } else {
        nums.forEach((p) => {
          if (!periods.includes(p)) periods.push(p);
        });
      }
    }

    if (!day) day = 1;
    if (periods.length === 0) periods.push(1);

    periods.sort((a, b) => a - b);
    const startPeriod = periods[0];
    const endPeriod = periods[periods.length - 1];
    const timeText = MODAL_DAY_LABELS[day] || "星期一";

    return {
      day,
      periods,
      startPeriod,
      endPeriod,
      timeText
    };
  }

  function getAllCatalogCourses() {
    const rawRecords = [];

    const pushFromStorage = (key) => {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(parsed)) {
          rawRecords.push(...parsed);
        } else if (parsed && Array.isArray(parsed.courses)) {
          rawRecords.push(...parsed.courses);
        }
      } catch {}
    };

    rawRecords.push(...CourseStore.getCourses());
    pushFromStorage(SAVED_COURSE_ITEMS_KEY);

    const normalized = [];
    rawRecords.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;

      const displayNo = String(
        item.displayNo || item["編號"] || item.code || item["科目代號"] || ""
      ).trim();
      const semester = String(
        item.semester || item["學期"] || item["學年期"] || ""
      ).replace(/[^0-9]/g, "");

      const codeCandidate = String(
        item["_系所代碼"] ||
          item["_課程代碼"] ||
          item.deptCode ||
          item["系所代碼"] ||
          item["系所代號"] ||
          item["單位代碼"] ||
          item["科目代號"] ||
          item["課程代碼"] ||
          displayNo ||
          ""
      ).trim();

      const rawDeptText = String(
        item.department || item["系所"] || item.deptShort || ""
      ).trim();

      const isMaster = Boolean(item["_是否碩士碼"]) || isMasterCourseCode(codeCandidate);

      const hasNightOrContinuing =
        rawDeptText.includes("進修部") ||
        rawDeptText.includes("夜間班") ||
        rawDeptText.includes("二技");
      const isDayFourYear = !hasNightOrContinuing && !isMaster;
      const department = normalizeDeptName(rawDeptText, codeCandidate);

      const teacher = String(
        item.teacher || item["教師姓名"] || item["教師"] || ""
      ).trim();
      const rawGrade = String(item.grade || item["年級"] || "").trim();
      const gradeDigits = rawGrade.replace(/[^0-9]/g, "");
      const grade = gradeDigits ? `${gradeDigits}年級` : rawGrade;
      const category = String(
        item.category || item.courseType || item["課別"] || ""
      ).trim();
      const courseName = String(
        item.courseName || item.name || item["科目名稱"] || item["課程名稱"] || ""
      ).trim();

      const rawClass = String(
        item.classGroup ||
          item.className ||
          item["班組"] ||
          item["班別"] ||
          item["班級"] ||
          item.section ||
          ""
      ).trim();
      const classGroup = detectCourseClassGroup(item, courseName, category, rawClass);

      const weekdayField = String(item.weekday || item["星期"] || "").trim();
      const periodField = String(item.period || item["節次"] || "").trim();
      const roomField = String(item.room || item["地點"] || item["教室"] || "").trim();
      const rawTimeLoc = String(
        item.locationTime ||
          item.timeLocation ||
          [roomField, weekdayField, periodField].filter(Boolean).join(" ")
      ).trim();

      const sched = parseSingleCourseSchedule(weekdayField, periodField, rawTimeLoc);

      if (!courseName) return;

      normalized.push({
        id: String(
          item.id ||
            `${semester}-${displayNo}-${rawClass}-${courseName}-${weekdayField}-${periodField}-${idx}`
        ),
        displayNo: displayNo || String(idx + 1),
        semester,
        department,
        rawDeptText,
        isMaster,
        isDayFourYear,
        teacher,
        grade,
        gradeNum: gradeDigits ? Number(gradeDigits) : 0,
        classGroup,
        rawClass,
        category,
        courseName,
        weekdayField,
        periodField,
        timeText: sched.timeText,
        locationTime: rawTimeLoc,
        day: sched.day,
        periods: sched.periods,
        startPeriod: sched.startPeriod,
        endPeriod: sched.endPeriod
      });
    });

    const uniqueMap = new Map();
    normalized.forEach((c) => {
      const key = `${c.semester}|${c.department}|${c.gradeNum}|${c.classGroup}|${c.courseName}|${c.day}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, c);
      }
    });
    return Array.from(uniqueMap.values());
  }

  function courseOccupiesPeriod(courseObj, periodNum) {
    if (Array.isArray(courseObj.periods) && courseObj.periods.length > 0) {
      return courseObj.periods.includes(Number(periodNum));
    }
    return (
      Number(periodNum) >= Number(courseObj.startPeriod) &&
      Number(periodNum) <= Number(courseObj.endPeriod)
    );
  }

  // 課表平常顯示到第 10 節，有夜間課時才往下延伸
  function visiblePeriods(courses) {
    return Math.max(DAYTIME_PERIODS, ...courses.map((c) => Number(c.endPeriod) || 0));
  }

  function isRequiredCategory(categoryStr) {
    return String(categoryStr || "").includes("必修");
  }

  function getPreselectedCourses() {
    try {
      const raw = localStorage.getItem(getPreselectStorageKey());
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function setPreselectedCourses(list) {
    localStorage.setItem(getPreselectStorageKey(), JSON.stringify(list));
  }

  function hasTimeConflict(existingList, day, periods) {
    return existingList.some((c) => {
      if (Number(c.day) !== Number(day)) return false;
      return periods.some((p) => courseOccupiesPeriod(c, p));
    });
  }

  function applyRequiredCoursesForStudent(force = false) {
    const markerKey = `${AUTO_REQUIRED_APPLIED_KEY}_${CURRENT_SEMESTER}_${studentInfo.username || "guest"}_${studentInfo.department || "ALL"}_${studentInfo.gradeNum}_${studentInfo.classGroup || "ALL"}`;
    if (!force && sessionStorage.getItem(markerKey) === "1") {
      return 0;
    }

    const catalog = getAllCatalogCourses();
    const semesterCatalog = catalog.some((c) => c.semester === CURRENT_SEMESTER)
      ? catalog.filter((c) => c.semester === CURRENT_SEMESTER)
      : catalog;
    const baseRequired = semesterCatalog.filter((c) => {
      const sameGrade = c.gradeNum === studentInfo.gradeNum;
      const isReq = isRequiredCategory(c.category);
      const sameDept = !studentInfo.department || c.department === studentInfo.department;
      const matchDayFourYear = studentInfo.department ? c.isDayFourYear : true;
      return sameGrade && isReq && sameDept && matchDayFourYear;
    });

    let matchedRequired = baseRequired;
    if (studentInfo.classGroup) {
      const oppositeClass = studentInfo.classGroup === "A" ? "B" : "A";
      const withoutOppositeClass = baseRequired.filter((c) => c.classGroup !== oppositeClass);
      const exactClassCourses = withoutOppositeClass.filter(
        (c) => c.classGroup === studentInfo.classGroup
      );
      const sharedClassCourses = withoutOppositeClass.filter((c) => !c.classGroup);
      if (exactClassCourses.length > 0) {
        matchedRequired = [...exactClassCourses, ...sharedClassCourses];
      } else {
        matchedRequired = withoutOppositeClass;
      }
    }

    // 預設只保留非必修（手動加選）或完全符合目前「系所＋年級＋班級」的必修課
    const manualOrSelected = getPreselectedCourses().filter((item) => {
      if (!item.isRequired) return true;
      const itemDept = normalizeDeptName(item.department || "");
      const sameDept = !studentInfo.department || itemDept === studentInfo.department;
      const itemGradeNum = Number(String(item.grade || "").replace(/[^0-9]/g, "")) || 0;
      const sameGrade = !studentInfo.gradeNum || itemGradeNum === studentInfo.gradeNum;
      if (!sameDept || !sameGrade) return false;
      if (!studentInfo.classGroup) return true;
      const oppositeClass = studentInfo.classGroup === "A" ? "B" : "A";
      if (item.classGroup === oppositeClass) return false;
      const hasExactInCatalog = matchedRequired.some((c) => c.classGroup === studentInfo.classGroup);
      if (hasExactInCatalog && item.classGroup && item.classGroup !== studentInfo.classGroup) {
        return false;
      }
      return true;
    });

    let addedCount = 0;

    matchedRequired.forEach((course) => {
      const alreadyExists = manualOrSelected.some(
        (item) =>
          item.courseName === course.courseName &&
          Number(item.day) === Number(course.day)
      );
      if (alreadyExists) return;

      if (hasTimeConflict(manualOrSelected, course.day, course.periods)) return;

      manualOrSelected.push({
        uid: `req_${course.id}_${Date.now()}_${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`,
        sourceId: course.id,
        displayNo: course.displayNo,
        courseName: course.courseName,
        teacher: course.teacher,
        timeText: course.timeText,
        location: course.locationTime,
        category: course.category,
        semester: course.semester || CURRENT_SEMESTER,
        grade: course.grade,
        department: course.department,
        classGroup: course.classGroup,
        rawClass: course.rawClass,
        isRequired: true,
        day: course.day,
        periods: [...course.periods],
        startPeriod: course.startPeriod,
        endPeriod: course.endPeriod
      });
      addedCount++;
    });

    setPreselectedCourses(manualOrSelected);
    sessionStorage.setItem(markerKey, "1");
    return addedCount;
  }

  return {
    CURRENT_SEMESTER,
    visiblePeriods,
    MODAL_DAY_LABELS,
    studentInfo,
    getAllCatalogCourses,
    courseOccupiesPeriod,
    isRequiredCategory,
    getPreselectedCourses,
    setPreselectedCourses,
    hasTimeConflict,
    applyRequiredCoursesForStudent
  };
})();
