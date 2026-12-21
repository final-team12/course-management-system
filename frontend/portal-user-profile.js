(() => {
  let user = null;
  try {
    user = JSON.parse(sessionStorage.getItem("ntunhs_active_user") || "null");
  } catch (error) {
    console.error("讀取登入者資料失敗：", error);
  }

  if (!user || typeof user !== "object") return;

  const username = String(
    user.username || user.studentId || user["學號"] || user["帳號"] || ""
  ).trim();
  const name = String(user.name || user["姓名"] || username || "使用者").trim();
  let department = String(
    user.department || user.dept || user.major || user["系所"] || ""
  ).trim();

  if (user.isHSM || department === "健管系" || department.includes("健康事業管理")) {
    department = "健康事業管理系";
  } else if (
    user.isIM ||
    department === "資管系" ||
    department === "資訊管理學系" ||
    department.includes("資訊管理")
  ) {
    department = "資訊管理系";
  }

  const yearMatch = username.match(/^(\d{2})/);
  const calculatedGrade = yearMatch ? 15 - Number(yearMatch[1]) + 1 : 0;
  const gradeLabel = calculatedGrade >= 1 && calculatedGrade <= 7
    ? `${calculatedGrade}年級`
    : "";
  const classDigit = username.length >= 7 ? username[6] : "";
  const classLabel = classDigit === "1" ? "A0班" : classDigit === "2" ? "B0班" : "";
  const departmentShort = department === "健康事業管理系"
    ? "健管系"
    : department === "資訊管理系"
      ? "資管系"
      : department;
  const isSystemUser =
    user.isSystem ||
    user.role === "admin" ||
    user.role === "system" ||
    username.toLowerCase() === "admin" ||
    username.toLowerCase() === "system";
  const gradeSummary = [gradeLabel, departmentShort, classLabel].filter(Boolean).join("・")
    || "年級資料未設定";

  document.querySelectorAll("[data-portal-user-name]").forEach((element) => {
    element.textContent = username ? `${name}（${username}）` : name;
  });
  document.querySelectorAll("[data-portal-user-id]").forEach((element) => {
    element.textContent = "";
    element.hidden = true;
  });
  document.querySelectorAll("[data-portal-user-department]").forEach((element) => {
    element.textContent = department || "系所未設定";
  });
  document.querySelectorAll("[data-portal-user-grade]").forEach((element) => {
    element.textContent = gradeSummary;
    element.hidden = isSystemUser;
  });
})();
