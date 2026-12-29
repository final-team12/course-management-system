/*
 * 國北護各系「系所代碼」、「學號」對照表與各系對應修課樣板（全站共用）
 *
 * - courseCodes：課程 Excel 裡「系所代碼」欄位的開頭（例如資管系 22XXX → "22"）
 * - studentCode：學號第 3、4 碼（例如 132200000 → 第 3、4 碼 "22" → 資訊管理系）
 *   學號前 2 碼是入學學年（13 = 113 學年入學）。
 * - sampleCourses：當後端無修課紀錄或離線預覽時，依系所提供的對應課程範例
 */
(function (root) {
  const COMMON_GENERAL = [
    { semester: "113-1", name: "國文（一）", type: "通識必修", credits: 2, score: 86 },
    { semester: "113-1", name: "英文（一）", type: "通識必修", credits: 2, score: 84 },
    { semester: "113-2", name: "國文（二）", type: "通識必修", credits: 2, score: 88 },
    { semester: "113-2", name: "英文（二）", type: "通識必修", credits: 2, score: 85 }
  ];

  const COMMON_CROSS = [
    { semester: "114-1", name: "人工智慧與健康生活", type: "跨系或跨領域課程", credits: 2, score: 89 },
    { semester: "114-2", name: "高齡社會與創新服務", type: "跨系或跨領域課程", credits: 2, score: 87 }
  ];

  const DEPARTMENTS = [
    {
      name: "資訊管理系",
      short: "資管系",
      courseCodes: ["22"],
      studentCode: "22",
      aliases: ["資訊管理學系", "資管"],
      sampleCourses: [
        { semester: "113-1", name: "計算機概論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-1", name: "程式設計（一）", type: "專業必修", credits: 3, score: 90 },
        { semester: "113-1", name: "管理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "程式設計（二）", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "資料結構", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "統計學", type: "專業必修", credits: 3, score: 83 },
        { semester: "114-1", name: "資料庫管理系統", type: "專業必修", credits: 3, score: 91 },
        { semester: "114-1", name: "作業系統", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "系統分析與設計", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "電腦網路與資安", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "演算法", type: "專業必修", credits: 3, score: 84 },
        { semester: "114-2", name: "專案管理", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "網頁程式設計", type: "專業選修", credits: 3, score: 92 },
        { semester: "114-2", name: "健康資訊科技導論", type: "專業選修", credits: 3, score: 88 },
        { semester: "115-1", name: "雲端運算實務", type: "專業選修", credits: 3, score: 87 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "健康事業管理系",
      short: "健管系",
      courseCodes: ["21"],
      studentCode: "21",
      aliases: ["健康事業管理學系", "健管", "建管系", "建管"],
      sampleCourses: [
        { semester: "113-1", name: "健康事業管理導論", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-1", name: "會計學（一）", type: "專業必修", credits: 3, score: 82 },
        { semester: "113-1", name: "管理學", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "經濟學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "生物統計學", type: "專業必修", credits: 3, score: 83 },
        { semester: "113-2", name: "會計學（二）", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "醫療機構管理", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "流行病學概論", type: "專業必修", credits: 3, score: 85 },
        { semester: "114-1", name: "醫務財務管理", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "醫療品質管理", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-2", name: "衛生法規與倫理", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "健康資訊管理", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "健康保險實務", type: "專業選修", credits: 3, score: 89 },
        { semester: "114-2", name: "醫療行銷管理", type: "專業選修", credits: 3, score: 87 },
        { semester: "115-1", name: "健康產業營運分析", type: "專業選修", credits: 2, score: 85 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "休閒產業與健康促進系",
      short: "休閒產業與健康促進系",
      courseCodes: ["23"],
      studentCode: "23",
      aliases: ["休閒產業與健康促進學系", "休閒產業"],
      sampleCourses: [
        { semester: "113-1", name: "休閒產業概論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-1", name: "觀光與餐旅管理", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-1", name: "健康促進概論", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "休閒心理學", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-2", name: "活動企劃與管理", type: "專業必修", credits: 3, score: 89 },
        { semester: "113-2", name: "統計學", type: "專業必修", credits: 3, score: 82 },
        { semester: "114-1", name: "健康促進企劃", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "休閒服務業行銷", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-1", name: "溫泉與養生觀光", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "銀髮休閒與健康管理", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "遊憩資源規劃", type: "專業必修", credits: 3, score: 85 },
        { semester: "114-2", name: "休閒法規與風險管理", type: "專業必修", credits: 3, score: 84 },
        { semester: "114-1", name: "戶外遊憩活動設計", type: "專業選修", credits: 3, score: 88 },
        { semester: "114-2", name: "體適能與健康生活", type: "專業選修", credits: 2, score: 90 },
        { semester: "115-1", name: "觀光數位行銷", type: "專業選修", credits: 3, score: 86 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    // Word 檔中長期照護系的學號範例與休閒產業系相同（23），應為誤植；依系所代碼 24XXX 推定學號第 3、4 碼為 24
    {
      name: "長期照護系",
      short: "長照系",
      courseCodes: ["24"],
      studentCode: "24",
      aliases: ["長期照護學系", "長照"],
      sampleCourses: [
        { semester: "113-1", name: "長期照護導論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-1", name: "人類發展學", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-1", name: "解剖生理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "老人醫學概論", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "長期照護政策與法規", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-2", name: "照顧管理與評估", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "高齡失智照護", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "機構式長期照護實務", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "復能與輔具應用", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "社區與居家照護服務", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "安寧療護與生命教育", type: "專業必修", credits: 3, score: 91 },
        { semester: "114-2", name: "長期照護機構營運管理", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "社區照護資源整合", type: "專業選修", credits: 3, score: 88 },
        { semester: "114-2", name: "高齡活動設計與帶領", type: "專業選修", credits: 2, score: 90 },
        { semester: "115-1", name: "智慧長照科技應用", type: "專業選修", credits: 3, score: 87 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "語言治療與聽力學系",
      short: "語言治療與聽力學系",
      courseCodes: ["25"],
      studentCode: "",
      aliases: ["語言治療", "聽力"],
      sampleCourses: [
        { semester: "113-1", name: "語音學概論", type: "專業必修", credits: 3, score: 89 },
        { semester: "113-1", name: "言語解剖與生理學", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-1", name: "普通心理學", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "聽力學導論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-2", name: "聽覺解剖與生理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "語言學概論", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-1", name: "兒童語言障礙", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "構音與音韻障礙", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "基礎聽力評估", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "成人神經性語言障礙", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-2", name: "吞嚥障礙", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "助聽器與聽覺輔具", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "兒童語言發展與評估", type: "專業選修", credits: 3, score: 89 },
        { semester: "114-2", name: "嗓音障礙臨床實務", type: "專業選修", credits: 2, score: 87 },
        { semester: "115-1", name: "聽覺復健概論", type: "專業選修", credits: 3, score: 88 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "嬰幼兒保護系",
      short: "嬰幼兒保護系",
      courseCodes: ["31"],
      studentCode: "31",
      aliases: ["嬰幼兒保育系", "幼保系", "幼保", "嬰幼兒"],
      sampleCourses: [
        { semester: "113-1", name: "嬰幼兒發展", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-1", name: "幼兒教保概論", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-1", name: "嬰幼兒衛生與保健", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "兒童保護政策與法規", type: "專業必修", credits: 3, score: 90 },
        { semester: "113-2", name: "幼兒營養與膳食", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "親職教育", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "幼兒行為觀察與記錄", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "嬰幼兒課程設計", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-1", name: "特殊需求嬰幼兒照顧", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "早期療育導論", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-2", name: "教保機構行政與管理", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-2", name: "幼兒遊戲與學習環境", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "托育機構實務", type: "專業選修", credits: 3, score: 88 },
        { semester: "114-2", name: "嬰幼兒繪本與說故事", type: "專業選修", credits: 2, score: 91 },
        { semester: "115-1", name: "兒童安全與急救", type: "專業選修", credits: 3, score: 87 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "運動保健系",
      short: "運保系",
      courseCodes: ["32"],
      studentCode: "32",
      aliases: ["運動保健學系", "運保"],
      sampleCourses: [
        { semester: "113-1", name: "運動生理學", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-1", name: "人體解剖學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-1", name: "運動保健概論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-2", name: "運動生物力學", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "運動傷害防護", type: "專業必修", credits: 3, score: 89 },
        { semester: "113-2", name: "運動營養學", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "運動處方設計", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "肌力與體能訓練理論", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "運動按摩與筋膜放鬆", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "高齡運動指導", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "運動心理學", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-2", name: "體適能檢測與評估", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "肌力與體能訓練實務", type: "專業選修", credits: 3, score: 90 },
        { semester: "114-2", name: "運動場館經營管理", type: "專業選修", credits: 2, score: 85 },
        { semester: "115-1", name: "運動貼紮技術", type: "專業選修", credits: 3, score: 89 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "生死與健康心理諮商系",
      short: "生死與健康心理諮商系",
      courseCodes: ["331", "33"],
      studentCode: "33",
      aliases: ["生死與健康心理諮商學系", "生死"],
      sampleCourses: [
        { semester: "113-1", name: "生死學導論", type: "專業必修", credits: 3, score: 90 },
        { semester: "113-1", name: "普通心理學", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-1", name: "人類發展心理學", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-2", name: "諮商理論與技術", type: "專業必修", credits: 3, score: 89 },
        { semester: "113-2", name: "變態心理學", type: "專業必修", credits: 3, score: 85 },
        { semester: "113-2", name: "生命倫理與法律", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-1", name: "健康心理學", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "失落與悲傷輔導", type: "專業必修", credits: 3, score: 91 },
        { semester: "114-1", name: "團體諮商與領導", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "心理測驗與評量", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-2", name: "危機處遇與自殺防治", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-2", name: "安寧療護心理照顧", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "悲傷輔導與陪伴實務", type: "專業選修", credits: 3, score: 90 },
        { semester: "114-2", name: "表達性藝術治療", type: "專業選修", credits: 2, score: 88 },
        { semester: "115-1", name: "正念減壓與自我照顧", type: "專業選修", credits: 3, score: 87 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "高齡健康照護系",
      short: "高齡健康照護系",
      courseCodes: ["13"],
      studentCode: "13",
      aliases: ["高齡健康照護學系", "高齡"],
      sampleCourses: [
        { semester: "113-1", name: "高齡學導論", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-1", name: "高齡者生理與健康評估", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-1", name: "解剖生理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "銀髮族營養與膳食", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "高齡心理與社會調適", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-2", name: "慢性病健康管理", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-1", name: "失智症整合照護", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "高齡用藥安全與照護", type: "專業必修", credits: 3, score: 85 },
        { semester: "114-1", name: "社區健康促進實務", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "衰弱預防與肌力促進", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "高齡友善環境規劃", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "高齡照護案例管理", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "健康老化介入方案", type: "專業選修", credits: 3, score: 88 },
        { semester: "114-2", name: "高齡智慧照護應用", type: "專業選修", credits: 2, score: 87 },
        { semester: "115-1", name: "代間共學與社區營造", type: "專業選修", credits: 3, score: 90 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "護理系",
      short: "護理系",
      courseCodes: ["111"],
      studentCode: "11",
      aliases: ["護理學系"],
      sampleCourses: [
        { semester: "113-1", name: "解剖生理學（一）", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-1", name: "護理學導論", type: "專業必修", credits: 2, score: 89 },
        { semester: "113-1", name: "生物化學", type: "專業必修", credits: 2, score: 83 },
        { semester: "113-2", name: "基本護理學（一）", type: "專業必修", credits: 3, score: 88 },
        { semester: "113-2", name: "藥理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "113-2", name: "病理學", type: "專業必修", credits: 3, score: 85 },
        { semester: "114-1", name: "內外科護理學（一）", type: "專業必修", credits: 4, score: 87 },
        { semester: "114-1", name: "身體評估", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "產科護理學", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "內外科護理學（二）", type: "專業必修", credits: 4, score: 86 },
        { semester: "114-2", name: "兒科護理學", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-2", name: "精神科護理學", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-1", name: "臨床溝通與衛教技巧", type: "專業選修", credits: 2, score: 90 },
        { semester: "114-2", name: "實證護理導論", type: "專業選修", credits: 2, score: 88 },
        { semester: "115-1", name: "急重症護理概論", type: "專業選修", credits: 3, score: 86 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    },
    {
      name: "護理助產及婦女健康系",
      short: "護理助產及婦女健康系",
      courseCodes: ["1C"],
      studentCode: "",
      aliases: ["護理助產", "助產", "婦女健康"],
      sampleCourses: [
        { semester: "113-1", name: "解剖生理學", type: "專業必修", credits: 3, score: 86 },
        { semester: "113-1", name: "助產學導論", type: "專業必修", credits: 3, score: 90 },
        { semester: "113-1", name: "婦女健康概論", type: "專業必修", credits: 2, score: 88 },
        { semester: "113-2", name: "基本護理學", type: "專業必修", credits: 3, score: 87 },
        { semester: "113-2", name: "產科護理學", type: "專業必修", credits: 3, score: 91 },
        { semester: "113-2", name: "藥理學", type: "專業必修", credits: 3, score: 84 },
        { semester: "114-1", name: "正常分娩與助產實務", type: "專業必修", credits: 3, score: 89 },
        { semester: "114-1", name: "產前與產後照護", type: "專業必修", credits: 3, score: 90 },
        { semester: "114-1", name: "新生兒照護與評估", type: "專業必修", credits: 3, score: 88 },
        { semester: "114-2", name: "高危險妊娠護理", type: "專業必修", credits: 3, score: 87 },
        { semester: "114-2", name: "婦科疾病與護理", type: "專業必修", credits: 3, score: 86 },
        { semester: "114-2", name: "母乳哺育支持與諮詢", type: "專業必修", credits: 3, score: 92 },
        { semester: "114-1", name: "婦女健康促進", type: "專業選修", credits: 3, score: 89 },
        { semester: "114-2", name: "溫柔生產與家庭支持", type: "專業選修", credits: 2, score: 90 },
        { semester: "115-1", name: "社區婦幼保健實務", type: "專業選修", credits: 3, score: 88 },
        ...COMMON_GENERAL,
        ...COMMON_CROSS
      ]
    }
  ];

  const EXTRA_UNITS = ["通識教育中心"];

  function clean(value) {
    return String(value ?? "").replace(/\s+/g, "").trim();
  }

  function find(name) {
    const normalized = normalize(name);
    return DEPARTMENTS.find((d) => d.name === normalized) || null;
  }

  // 系所名稱（含簡稱、舊名、常見錯字）→ 正式名稱；認不出來就原樣回傳
  function normalize(rawName) {
    const text = clean(rawName);
    if (!text) return "";
    const exact = DEPARTMENTS.find((d) => d.name === text || d.short === text || d.aliases.includes(text));
    if (exact) return exact.name;
    // 「護理助產」要比「護理」先比對，避免被誤判成護理系
    const ordered = [...DEPARTMENTS].sort((a, b) => b.name.length - a.name.length);
    const partial = ordered.find((d) =>
      text.includes(d.name) || [d.short, ...d.aliases].some((alias) => alias.length >= 2 && text.includes(alias))
    );
    return partial ? partial.name : text;
  }

  // 學號 → 系所（看第 3、4 碼）
  function fromStudentId(studentId) {
    const id = clean(studentId);
    if (!/^\d{4,}/.test(id)) return "";
    const code = id.slice(2, 4);
    const dept = DEPARTMENTS.find((d) => d.studentCode && d.studentCode === code);
    return dept ? dept.name : "";
  }

  // 課程的系所代碼（例如 22140）→ 系所，最長的代碼優先比對
  function fromCourseCode(courseCode) {
    const code = clean(courseCode).toUpperCase();
    if (!code) return "";
    let best = null;
    DEPARTMENTS.forEach((d) => {
      d.courseCodes.forEach((prefix) => {
        if (code.startsWith(prefix.toUpperCase()) && (!best || prefix.length > best.prefix.length)) {
          best = { prefix, name: d.name };
        }
      });
    });
    return best ? best.name : "";
  }

  function sampleCoursesFor(deptOrStudentId) {
    const byId = fromStudentId(deptOrStudentId);
    const dept = find(byId || deptOrStudentId);
    return dept ? dept.sampleCourses.map((c) => ({ ...c })) : [];
  }

  function shortName(name) {
    const dept = find(normalize(name));
    return dept ? dept.short : String(name || "");
  }

  function names() {
    return DEPARTMENTS.map((d) => d.name);
  }

  // 系所代碼第 4 碼 → 學制（例如 22160 → 碩士班）
  const SYSTEMS = {
    1: "二專", 2: "二技", 3: "二技(三年)", 4: "四技", 5: "學士後多元專長",
    6: "碩士班", 7: "博士班", 8: "學士後學位學程", 9: "學士後系"
  };

  function systemFromCourseCode(courseCode) {
    const code = clean(courseCode);
    return code.length === 5 ? SYSTEMS[code[3]] || "" : "";
  }

  const api = {
    DEPARTMENTS,
    EXTRA_UNITS,
    normalize,
    fromStudentId,
    fromCourseCode,
    systemFromCourseCode,
    sampleCoursesFor,
    shortName,
    names
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NtunhsDept = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
