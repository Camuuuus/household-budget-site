// 家庭账本 · data.js — one job: the data model.
// Categories, the sample household shown on first visit, and loading/saving
// the household's own records in this browser's local storage. No network.

export const STORE_KEY = "household-budget-v1";

export const EXPENSE_CATS = [
  { name: "买菜做饭", color: "#e08a1e" },
  { name: "房租房贷", color: "#5b7fb4" },
  { name: "水电网费", color: "#7a9e43" },
  { name: "交通出行", color: "#4f9da6" },
  { name: "外出吃饭", color: "#d9532f" },
  { name: "医疗健康", color: "#c2547a" },
  { name: "教育学习", color: "#6c5bb5" },
  { name: "娱乐休闲", color: "#b565a7" },
  { name: "购物日用", color: "#3f7fbf" },
  { name: "其他支出", color: "#8a8f6a" },
];

export const INCOME_CATS = [
  { name: "工资", color: "#0e7569" },
  { name: "奖金", color: "#2e9e5b" },
  { name: "利息理财", color: "#4f9da6" },
  { name: "副业收入", color: "#7a9e43" },
  { name: "其他收入", color: "#5b7fb4" },
];

export const CAT_COLORS = {};
for (const c of EXPENSE_CATS.concat(INCOME_CATS)) CAT_COLORS[c.name] = c.color;

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// A compact row: [date, type, category, amount, note]
function tx(date, type, category, amount, note, id) {
  return { id: id || uid(), date, type, category, amount, note: note || "" };
}

let sampleSeq = 0;
function s(date, type, category, amount, note) {
  sampleSeq += 1;
  return tx(date, type, category, amount, note, "sample-" + String(sampleSeq).padStart(2, "0"));
}

// The sample household: a Singapore family, June–November 2026, SGD.
// Shown on first visit so the site is never an empty shell; the settings
// card says so, and "清空全部数据" removes it for good.
export const SAMPLE_STATE = {
  householdName: "我家账本",
  currency: "SGD",
  isSample: true,
  transactions: [
    // June 2026
    s("2026-06-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-06-03", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-06-05", "income", "工资", 5200, "月薪"),
    s("2026-06-06", "expense", "买菜做饭", 92.4, "超市买菜"),
    s("2026-06-09", "expense", "水电网费", 121.3, "水电费"),
    s("2026-06-12", "expense", "外出吃饭", 45.5, "周末聚餐"),
    s("2026-06-20", "expense", "购物日用", 64.2, "日用品"),
    // July 2026
    s("2026-07-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-07-02", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-07-04", "expense", "买菜做饭", 104.6, "超市买菜"),
    s("2026-07-05", "income", "工资", 5200, "月薪"),
    s("2026-07-08", "expense", "水电网费", 138.45, "水电网费"),
    s("2026-07-11", "expense", "外出吃饭", 62, "朋友聚餐"),
    s("2026-07-15", "expense", "买菜做饭", 88.3, "菜市场"),
    s("2026-07-18", "income", "奖金", 500, "季度奖金"),
    s("2026-07-22", "expense", "医疗健康", 38, "药房"),
    // August 2026
    s("2026-08-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-08-03", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-08-05", "income", "工资", 5200, "月薪"),
    s("2026-08-07", "expense", "买菜做饭", 97.8, "超市买菜"),
    s("2026-08-09", "expense", "水电网费", 129.9, "水电网费"),
    s("2026-08-14", "expense", "外出吃饭", 58.4, "外出吃饭"),
    s("2026-08-16", "expense", "教育学习", 150, "网课"),
    s("2026-08-19", "expense", "买菜做饭", 110.25, "超市买菜"),
    s("2026-08-23", "expense", "娱乐休闲", 42, "电影"),
    // September 2026
    s("2026-09-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-09-02", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-09-05", "income", "工资", 5200, "月薪"),
    s("2026-09-05", "expense", "买菜做饭", 101.35, "超市买菜"),
    s("2026-09-08", "expense", "水电网费", 142.1, "水电网费"),
    s("2026-09-12", "expense", "外出吃饭", 71.2, "家庭聚餐"),
    s("2026-09-16", "expense", "买菜做饭", 93.6, "菜市场"),
    s("2026-09-19", "expense", "购物日用", 78.5, "日用品"),
    s("2026-09-25", "expense", "医疗健康", 52, "看牙"),
    // October 2026
    s("2026-10-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-10-02", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-10-03", "expense", "买菜做饭", 108.9, "超市买菜"),
    s("2026-10-05", "income", "工资", 5200, "月薪"),
    s("2026-10-08", "expense", "水电网费", 135.6, "水电网费"),
    s("2026-10-10", "expense", "外出吃饭", 66.3, "外出吃饭"),
    s("2026-10-14", "expense", "买菜做饭", 95.45, "菜市场"),
    s("2026-10-15", "income", "利息理财", 38.75, "定存利息"),
    s("2026-10-17", "expense", "教育学习", 120, "书和课程"),
    s("2026-10-24", "expense", "娱乐休闲", 35, "电影"),
    // November 2026 — the month the site opens on
    s("2026-11-01", "expense", "房租房贷", 1850, "月租"),
    s("2026-11-02", "expense", "交通出行", 128, "交通卡充值"),
    s("2026-11-03", "expense", "买菜做饭", 86.5, "超市买菜"),
    s("2026-11-05", "income", "工资", 5200, "月薪"),
    s("2026-11-06", "expense", "购物日用", 89.9, "日用品"),
    s("2026-11-07", "expense", "外出吃饭", 68, "周末聚餐"),
    s("2026-11-08", "expense", "水电网费", 132.6, "水电费"),
    s("2026-11-09", "expense", "医疗健康", 45, "药房"),
    s("2026-11-10", "expense", "买菜做饭", 128.4, "超市买菜"),
    s("2026-11-11", "expense", "教育学习", 120, "网课续费"),
    s("2026-11-13", "expense", "外出吃饭", 52.5, "工作午餐"),
    s("2026-11-14", "expense", "娱乐休闲", 68, "演唱会门票"),
    s("2026-11-15", "income", "利息理财", 42.5, "定存利息"),
    s("2026-11-15", "expense", "交通出行", 86, "打车"),
    s("2026-11-17", "expense", "买菜做饭", 96.2, "菜市场"),
    s("2026-11-18", "expense", "水电网费", 58.9, "宽带费"),
    s("2026-11-19", "expense", "购物日用", 56.4, "日用品"),
    s("2026-11-20", "income", "奖金", 800, "年终奖金"),
    s("2026-11-21", "expense", "外出吃饭", 74.8, "家庭聚餐"),
    s("2026-11-22", "expense", "娱乐休闲", 64, "电影和零食"),
    s("2026-11-24", "expense", "买菜做饭", 112.75, "超市买菜"),
    s("2026-11-26", "expense", "其他支出", 25, "快递费"),
  ],
  budgets: {
    "买菜做饭": 500,
    "房租房贷": 1900,
    "水电网费": 200,
    "交通出行": 250,
    "外出吃饭": 300,
    "医疗健康": 150,
    "教育学习": 200,
    "娱乐休闲": 120,
    "购物日用": 300,
    "其他支出": 100,
  },
  goals: [
    { id: "sample-goal-1", name: "年底旅行", target: 2000, saved: 1350 },
    { id: "sample-goal-2", name: "应急金", target: 5000, saved: 3200 },
  ],
};

export function defaultState() {
  return { householdName: "我家账本", currency: "SGD", isSample: false, transactions: [], budgets: {}, goals: [] };
}

function cloneSample() {
  return JSON.parse(JSON.stringify(SAMPLE_STATE));
}

export function sanitizeState(input) {
  const out = defaultState();
  if (!input || typeof input !== "object") return out;
  out.householdName = typeof input.householdName === "string" && input.householdName
    ? input.householdName.slice(0, 40) : out.householdName;
  out.currency = typeof input.currency === "string" && /^[A-Z]{3}$/.test(input.currency) ? input.currency : "SGD";
  out.isSample = input.isSample === true;
  out.transactions = (Array.isArray(input.transactions) ? input.transactions : [])
    .filter((t) => t && (t.type === "income" || t.type === "expense")
      && isFinite(Number(t.amount)) && Number(t.amount) > 0 // a zero or negative amount would corrupt the sums
      && typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date)
      && typeof t.category === "string" && t.category)
    .map((t) => ({
      id: typeof t.id === "string" && t.id ? t.id.slice(0, 40) : uid(),
      type: t.type,
      amount: Math.round(Number(t.amount) * 100) / 100,
      category: t.category.slice(0, 20),
      date: t.date,
      note: typeof t.note === "string" ? t.note.slice(0, 60) : "",
    }));
  if (input.budgets && typeof input.budgets === "object") {
    for (const c of EXPENSE_CATS) {
      const v = Number(input.budgets[c.name]);
      if (isFinite(v) && v > 0) out.budgets[c.name] = v;
    }
  }
  out.goals = (Array.isArray(input.goals) ? input.goals : [])
    .filter((g) => g && typeof g.name === "string" && g.name && isFinite(Number(g.target)) && Number(g.target) > 0)
    .map((g) => ({
      id: typeof g.id === "string" && g.id ? g.id.slice(0, 40) : uid(),
      name: g.name.slice(0, 30),
      target: Math.round(Number(g.target) * 100) / 100,
      saved: Math.max(0, Math.round((Number(g.saved) || 0) * 100) / 100),
    }));
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return cloneSample(); // first visit: show the sample household
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return cloneSample();
    return sanitizeState(parsed);
  } catch (e) {
    return cloneSample();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    // Storage full or unavailable (private mode): the page still works in memory.
  }
}
