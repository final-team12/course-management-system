/*
 * 共用版面：所有登入後頁面的「左上角漢堡選單」與「右上角個人資訊」都由這支程式統一產生，
 * 讓每一頁的排版、圖示、順序完全一致。各頁原本自己寫的漢堡選單與個人資訊區塊，
 * 會由 css/portal-layout.css 隱藏（各頁原本的 JavaScript 仍可正常運作，不會出錯）。
 *
 * 個人資料修改後，呼叫 window.PortalLayout.refresh() 就能立即更新右上角資訊。
 */
(() => {
  const SESSION_KEY = "ntunhs_active_user";

  const STUDENT_MENU = [
    { href: "選課系統.html", icon: "🔍", label: "查詢" },
    { href: "已收藏課程.html", icon: "⭐", label: "已收藏課程" },
    { href: "課程評論.html", icon: "💬", label: "課程評論" },
    { href: "學分查詢.html", icon: "🎓", label: "學分查詢" },
    { href: "學程查詢.html", icon: "📘", label: "學程查詢" },
    { href: "預選課程.html", icon: "📁", label: "預選課程" },
    { href: "個人帳號管理.html", icon: "👤", label: "個人帳號管理" }
  ];

  const ADMIN_MENU = [
    { href: "課程管理.html", icon: "📚", label: "課程管理" },
    { href: "所有個人帳號管理.html", icon: "👥", label: "所有個人帳號管理" },
    { href: "個人帳號管理.html", icon: "👤", label: "個人帳號管理" }
  ];

  // 各頁原本放在個人資訊區塊下方的快捷按鈕，會搬到統一的個人資訊卡片下方
  const EXTRA_SELECTORS = [
    ".portal-user-widget .switch-pill-btn",
    ".portal-user-widget .saved-courses-pill",
    ".portal-user-widget .query-shortcut-pill"
  ];

  // 左下角快捷列：各頁有實際功能的按鈕搬進統一的快捷列，圖示統一
  const PAGE_DOCK_ACTIONS = [
    { selector: "#openWriteReviewBtn", icon: "✏️" },
    { selector: "#quickClearBtn", icon: "🗑️" }
  ];

  const DEFAULT_AVATAR_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.5"></circle><path d="M3.5 21c0-4.6 3.8-8 8.5-8s8.5 3.4 8.5 8z"></path></svg>';

  function readUser() {
    try {
      const user = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      return user && typeof user === "object" ? user : null;
    } catch (error) {
      console.error("讀取登入者資料失敗：", error);
      return null;
    }
  }

  function describeUser(user) {
    const username = String(
      user.username || user.studentId || user["學號"] || user["帳號"] || ""
    ).trim();
    const name = String(user.name || user["姓名"] || username || "使用者").trim();
    let department = String(
      user.department || user.dept || user.major || user["系所"] || ""
    ).trim();

    const Dept = window.NtunhsDept;
    if (Dept) {
      // 系所依學號第 3、4 碼判斷（departments.js），查不到才用登入資料裡的系所
      department = Dept.fromStudentId(username) || Dept.normalize(department);
    } else if (department === "健管系" || department.includes("健康事業管理")) {
      department = "健康事業管理系";
    } else if (department === "資管系" || department.includes("資訊管理")) {
      department = "資訊管理系";
    }
    if (department === "一般系所") department = "";

    const isSystemUser = Boolean(
      user.isSystem ||
      user.role === "admin" ||
      user.role === "system" ||
      username.toLowerCase() === "admin" ||
      username.toLowerCase() === "system"
    );

    // 學號前兩碼 = 入學年（例如 13 → 113 學年入學），換算成目前年級
    const yearMatch = username.match(/^(\d{2})/);
    const calculatedGrade = yearMatch ? 15 - Number(yearMatch[1]) + 1 : 0;
    const gradeLabel = calculatedGrade >= 1 && calculatedGrade <= 7 ? `${calculatedGrade}年級` : "";
    const classDigit = username.length >= 7 ? username[6] : "";
    const classLabel = classDigit === "1" ? "A0班" : classDigit === "2" ? "B0班" : "";
    const departmentShort = Dept ? Dept.shortName(department) : department;
    const gradeSummary = [gradeLabel, departmentShort, classLabel].filter(Boolean).join("・");

    return {
      username,
      name,
      department: department || (isSystemUser ? "系統管理" : "系所未設定"),
      gradeSummary: gradeSummary || "年級資料未設定",
      isSystemUser,
      avatar: String(user.avatar || user.avatarUrl || user["頭像"] || "").trim()
    };
  }

  function currentPageName() {
    const last = location.pathname.split("/").pop() || "";
    try {
      return decodeURIComponent(last);
    } catch (e) {
      return last;
    }
  }

  // ---------- 舊版各頁自己的個人資訊欄位（保留相容，避免舊程式找不到元素） ----------
  function fillLegacyFields(info) {
    document.querySelectorAll("[data-portal-user-name]").forEach((el) => {
      el.textContent = info.username ? `${info.name}（${info.username}）` : info.name;
    });
    document.querySelectorAll("[data-portal-user-id]").forEach((el) => {
      el.textContent = "";
      el.hidden = true;
    });
    document.querySelectorAll("[data-portal-user-department]").forEach((el) => {
      el.textContent = info.department;
    });
    document.querySelectorAll("[data-portal-user-grade]").forEach((el) => {
      el.textContent = info.gradeSummary;
      el.hidden = info.isSystemUser;
    });
  }

  // ---------- 統一的漢堡選單 ----------
  function buildMenu(info) {
    const page = currentPageName();
    const items = info.isSystemUser ? ADMIN_MENU : STUDENT_MENU;

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "pl-hamburger";
    openBtn.title = "開啟功能選單";
    openBtn.setAttribute("aria-label", "開啟功能選單");
    openBtn.innerHTML = "<span></span><span></span><span></span>";

    const backdrop = document.createElement("div");
    backdrop.className = "pl-backdrop";

    const drawer = document.createElement("aside");
    drawer.className = "pl-drawer";
    drawer.setAttribute("aria-label", "功能選單");
    drawer.innerHTML = `
      <div class="pl-drawer-header">
        <span class="pl-drawer-title">${info.isSystemUser ? "系統管理選單" : "學生選課選單"}</span>
        <button type="button" class="pl-drawer-close" aria-label="關閉選單">✕</button>
      </div>
      <nav class="pl-drawer-nav">
        ${items.map((item) => `
          <a class="pl-nav-item${item.href === page ? " active" : ""}" href="${item.href}"${item.href === page ? ' aria-current="page"' : ""}>
            <span class="pl-nav-icon" aria-hidden="true">${item.icon}</span>
            <span class="pl-nav-label">${item.label}</span>
          </a>`).join("")}
      </nav>
      <button type="button" class="pl-logout-btn">登出</button>
    `;

    const confirmBox = document.createElement("div");
    confirmBox.className = "pl-confirm-backdrop";
    confirmBox.innerHTML = `
      <div class="pl-confirm-box" role="dialog" aria-modal="true">
        <div class="pl-confirm-title">確定要登出嗎？</div>
        <div class="pl-confirm-actions">
          <button type="button" class="pl-confirm-yes">登出</button>
          <button type="button" class="pl-confirm-no">取消</button>
        </div>
      </div>
    `;

    const open = () => document.body.classList.add("pl-menu-open");
    const close = () => document.body.classList.remove("pl-menu-open");
    openBtn.addEventListener("click", open);
    backdrop.addEventListener("click", close);
    drawer.querySelector(".pl-drawer-close").addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });

    drawer.querySelector(".pl-logout-btn").addEventListener("click", () => {
      close();
      confirmBox.classList.add("show");
    });
    confirmBox.querySelector(".pl-confirm-no").addEventListener("click", () => confirmBox.classList.remove("show"));
    confirmBox.addEventListener("click", (e) => {
      if (e.target === confirmBox) confirmBox.classList.remove("show");
    });
    confirmBox.querySelector(".pl-confirm-yes").addEventListener("click", () => {
      fetch("/api/logout", { method: "POST", keepalive: true }).catch(() => {});
      sessionStorage.removeItem(SESSION_KEY);
      location.href = "首頁.html";
    });

    openLogoutConfirm = () => confirmBox.classList.add("show");
    document.body.append(openBtn, backdrop, drawer, confirmBox);
  }

  let openLogoutConfirm = () => {};

  // ---------- 統一的左下角快捷列 ----------
  let dock = null;

  function buildDock() {
    dock = document.createElement("div");
    dock.className = "pl-dock";

    PAGE_DOCK_ACTIONS.forEach(({ selector, icon }) => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.className = "pl-dock-btn";
      el.textContent = icon;
      dock.appendChild(el);
    });

    const logoutBtn = document.createElement("button");
    logoutBtn.type = "button";
    logoutBtn.className = "pl-dock-btn";
    logoutBtn.title = "登出";
    logoutBtn.setAttribute("aria-label", "登出");
    logoutBtn.textContent = "🚪";
    logoutBtn.addEventListener("click", () => openLogoutConfirm());

    const avatar = document.createElement("a");
    avatar.className = "pl-dock-avatar";
    avatar.href = "個人帳號管理.html";
    avatar.title = "個人帳號管理";
    avatar.setAttribute("data-pl-dock-avatar", "");

    dock.append(logoutBtn, avatar);
    document.body.appendChild(dock);
  }

  // ---------- 統一的右上角個人資訊 ----------
  let widget = null;

  function buildWidget() {
    widget = document.createElement("div");
    widget.className = "pl-profile";
    widget.innerHTML = `
      <div class="pl-profile-actions">
        <button type="button" class="pl-icon-btn" data-pl-notify title="系統通知" aria-label="系統通知">🔔</button>
        <a class="pl-icon-btn" href="個人帳號管理.html" title="個人帳號管理" aria-label="個人帳號管理">⚙️</a>
      </div>
      <a class="pl-avatar" href="個人帳號管理.html" title="個人帳號管理" data-pl-avatar></a>
      <div class="pl-name" data-pl-name></div>
      <div class="pl-tag" data-pl-dept></div>
      <div class="pl-tag pl-tag-light" data-pl-grade></div>
      <div class="pl-extras"></div>
    `;
    widget.querySelector("[data-pl-notify]").addEventListener("click", () => {
      alert("目前沒有新的通知");
    });

    const extras = widget.querySelector(".pl-extras");
    document.querySelectorAll(EXTRA_SELECTORS.join(",")).forEach((el) => {
      el.classList.add("pl-extra-pill");
      extras.appendChild(el);
    });
    if (!extras.children.length) extras.remove();

    document.body.appendChild(widget);
  }

  function showAvatar(container, avatar) {
    if (!avatar) {
      container.innerHTML = DEFAULT_AVATAR_SVG;
      return;
    }
    const img = document.createElement("img");
    img.src = avatar;
    img.alt = "個人頭像";
    container.replaceChildren(img);
  }

  function fillWidget(info) {
    if (!widget) return;
    widget.querySelector("[data-pl-name]").textContent = info.username
      ? `${info.name}（${info.username}）`
      : info.name;
    widget.querySelector("[data-pl-dept]").textContent = info.department;
    const gradeEl = widget.querySelector("[data-pl-grade]");
    gradeEl.textContent = info.gradeSummary;
    gradeEl.hidden = info.isSystemUser;

    showAvatar(widget.querySelector("[data-pl-avatar]"), info.avatar);
    if (dock) showAvatar(dock.querySelector("[data-pl-dock-avatar]"), info.avatar);
  }

  function refresh() {
    const user = readUser();
    if (!user) return;
    const info = describeUser(user);
    fillLegacyFields(info);
    fillWidget(info);
  }

  // 以伺服器的登入狀態為準：未登入就回登入頁；瀏覽器裡的資料與伺服器不同（例如被竄改）就覆蓋掉
  async function verifySession() {
    let res;
    try {
      res = await fetch("/api/me", { cache: "no-store" });
    } catch (error) {
      console.warn("無法連線伺服器：", error);
      return;
    }
    if (res.status === 401) {
      sessionStorage.removeItem(SESSION_KEY);
      location.replace("首頁.html");
      return;
    }
    if (!res.ok) return;

    const { account } = await res.json();
    const local = readUser() || {};
    const role = account.isSystem ? "admin" : "student";
    if (local.username === account.username && local.role === role && Boolean(local.isSystem) === account.isSystem) return;

    const Dept = window.NtunhsDept;
    const saved = account.department || account["系所"] || "";
    const department = account.isSystem
      ? saved || "系統管理"
      : (Dept && (Dept.fromStudentId(account.username) || Dept.normalize(saved))) || saved;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      username: account.username,
      name: account.name || account["姓名"] || "",
      department,
      role,
      isSystem: account.isSystem,
      isHSM: department === "健康事業管理系",
      isIM: department === "資訊管理系",
      email: account.email || "",
      avatar: account.avatar || ""
    }));
    location.reload();
  }

  function init() {
    verifySession();
    const user = readUser();
    if (!user) return;
    const info = describeUser(user);
    document.body.classList.add("portal-unified");
    buildMenu(info);
    buildWidget();
    buildDock();
    refresh();
  }

  window.PortalLayout = { refresh };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
