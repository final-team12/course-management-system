// 從伺服器取得管理員匯入的課程資料，供「選課系統」與「預選課程」共用
window.CourseStore = (() => {
  let courses = [];

  const ready = fetch("/api/courses", { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      courses = Array.isArray(data.courses) ? data.courses : [];
    })
    .catch((error) => console.error("讀取課程資料失敗：", error));

  return { ready, getCourses: () => courses };
})();
