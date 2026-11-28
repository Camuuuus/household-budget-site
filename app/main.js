// 家庭账本 · main.js — one job: the site's behaviour.
// Wires the page together: month view, summary, charts, budgets, goals,
// ledger, settings and backups. Data lives in data.js, looks in style.css.
import {
  EXPENSE_CATS, INCOME_CATS, CAT_COLORS, SAMPLE_STATE,
  defaultState, sanitizeState, loadState, saveState, uid,
} from "./data.js";

let state = loadState();
let viewDate = latestDataMonth();
let formType = "expense";
let editingId = null;
let filterType = "all";

// Open on the newest month that actually has records (November 2026 for the
// sample household), so the first paint always shows real figures.
function latestDataMonth() {
  let latest = "";
  for (const t of state.transactions) {
    if (typeof t.date === "string" && t.date > latest) latest = t.date;
  }
  if (!latest) { const d = new Date(); d.setDate(1); return d; }
  const parts = latest.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
}

function $(id) { return document.getElementById(id); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function toISODate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function monthKeyOf(dateStr) { return (dateStr || "").slice(0, 7); }
function viewKey() { return viewDate.getFullYear() + "-" + pad(viewDate.getMonth() + 1); }

function fmt(n) {
  try {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency", currency: state.currency,
      maximumFractionDigits: (state.currency === "JPY" ? 0 : 2),
    }).format(n || 0);
  } catch (e) {
    return state.currency + " " + (n || 0).toFixed(2);
  }
}

function curSymbol() {
  try {
    const parts = new Intl.NumberFormat("zh-CN", { style: "currency", currency: state.currency }).formatToParts(0);
    for (const p of parts) if (p.type === "currency") return p.value;
  } catch (e) { /* fall through */ }
  return state.currency;
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}

function monthTx(key) {
  return state.transactions.filter((t) => monthKeyOf(t.date) === key);
}

function sum(list, type) {
  return list.filter((t) => t.type === type)
    .reduce((a, t) => a + (Number(t.amount) || 0), 0);
}

// Once the household changes anything, it is no longer the pristine sample.
function markEdited() { state.isSample = false; }

/* ---------------- render: summary ---------------- */
function renderSummary() {
  const list = monthTx(viewKey());
  const inc = sum(list, "income"), exp = sum(list, "expense");
  const bal = inc - exp;
  $("monthLabel").textContent = viewDate.getFullYear() + " 年 " + (viewDate.getMonth() + 1) + " 月";
  const b = $("statBalance");
  b.textContent = fmt(bal);
  b.className = "v " + (bal > 0 ? "pos" : bal < 0 ? "neg" : "");
  $("statIncome").textContent = fmt(inc);
  $("statExpense").textContent = fmt(exp);
  $("statIncomeCount").textContent = list.filter((t) => t.type === "income").length + " 笔收入";
  $("statExpenseCount").textContent = list.filter((t) => t.type === "expense").length + " 笔支出";
  $("statRate").textContent = inc > 0 ? Math.round((bal / inc) * 100) + "%" : "—";
}

/* ---------------- render: donut ---------------- */
function renderDonut() {
  const list = monthTx(viewKey()).filter((t) => t.type === "expense");
  const byCat = {};
  list.forEach((t) => { byCat[t.category] = (byCat[t.category] || 0) + (Number(t.amount) || 0); });
  const entries = Object.keys(byCat)
    .map((k) => ({ name: k, amt: byCat[k] }))
    .sort((a, b) => b.amt - a.amt);
  const total = entries.reduce((a, e) => a + e.amt, 0);
  const area = $("donutArea");
  if (!total) {
    area.innerHTML = '<div class="empty">本月还没有支出记录。<br/>在左边记下第一笔吧。</div>';
    return;
  }
  const r = 62, c = 2 * Math.PI * r;
  let offset = 0, segs = "";
  entries.forEach((e) => {
    const frac = e.amt / total;
    const dash = Math.max(frac * c - 2.5, 0.5);
    segs += '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="' + (CAT_COLORS[e.name] || "#999") +
      '" stroke-width="21" stroke-dasharray="' + dash.toFixed(2) + " " + (c - dash).toFixed(2) +
      '" stroke-dashoffset="' + (-offset).toFixed(2) + '"/>';
    offset += frac * c;
  });
  const legend = entries.map((e) => (
    '<div class="li"><i class="dot" style="background:' + (CAT_COLORS[e.name] || "#999") + '"></i>' +
    esc(e.name) + '<span class="amt">' + fmt(e.amt) + '</span><span class="pct">' +
    Math.round((e.amt / total) * 100) + "%</span></div>"
  )).join("");
  area.innerHTML =
    '<div class="donut-flex"><div class="donut-box"><svg width="148" height="148" viewBox="0 0 148 148">' + segs +
    '</svg><div class="donut-center"><div class="t">本月支出</div><div class="a">' + fmt(total) + '</div></div></div>' +
    '<div class="legend">' + legend + "</div></div>";
}

/* ---------------- render: 6-month bars ---------------- */
function renderBars() {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth() - i, 1);
    const key = d.getFullYear() + "-" + pad(d.getMonth() + 1);
    const list = monthTx(key);
    months.push({ label: (d.getMonth() + 1) + "月", inc: sum(list, "income"), exp: sum(list, "expense") });
  }
  let max = 0;
  months.forEach((m) => { max = Math.max(max, m.inc, m.exp); });
  if (!max) {
    $("barsArea").innerHTML = '<div class="empty">近 6 个月还没有记录。</div>';
    return;
  }
  $("barsArea").innerHTML = '<div class="bars">' + months.map((m) => {
    const ih = Math.round((m.inc / max) * 100), eh = Math.round((m.exp / max) * 100);
    return '<div class="bar-col"><div class="bar-pair">' +
      '<div class="bar inc" style="height:' + ih + '%" title="收入 ' + esc(fmt(m.inc)) + '"></div>' +
      '<div class="bar exp" style="height:' + eh + '%" title="支出 ' + esc(fmt(m.exp)) + '"></div>' +
      '</div><div class="bar-lab">' + m.label + "</div></div>";
  }).join("") + "</div>";
}

/* ---------------- render: budgets ---------------- */
function renderBudgets() {
  const key = viewKey();
  const spent = {};
  monthTx(key).filter((t) => t.type === "expense")
    .forEach((t) => { spent[t.category] = (spent[t.category] || 0) + (Number(t.amount) || 0); });
  $("budgetList").innerHTML = EXPENSE_CATS.map((c) => {
    const budget = Number(state.budgets[c.name]) || 0;
    const used = spent[c.name] || 0;
    const pct = budget > 0 ? Math.round((used / budget) * 100) : 0;
    const cls = budget > 0 && pct >= 100 ? "over" : budget > 0 && pct >= 80 ? "warn" : "";
    let badge = "";
    if (budget > 0 && pct >= 100) badge = '<span class="badge over">已超支</span>';
    else if (budget > 0 && pct >= 80) badge = '<span class="badge warn">接近上限 ' + pct + "%</span>";
    else if (budget > 0) badge = '<span class="badge ok">已用 ' + pct + "%</span>";
    const bar = budget > 0
      ? '<div class="track"><div class="fill ' + cls + '" style="width:' + Math.min(pct, 100) + '%"></div></div>'
      : '<div class="track"><div class="fill" style="width:0%"></div></div>';
    return '<div class="budget-row"><div class="budget-head">' +
      '<span class="name"><i class="dot" style="background:' + c.color + '"></i>' + esc(c.name) + "</span>" + badge +
      '<span class="nums">' + (budget > 0 ? fmt(used) + " / " + fmt(budget) : "本月已花 " + fmt(used)) + "</span></div>" +
      bar +
      '<div class="budget-set"><span class="lbl">月预算</span>' +
      '<input type="number" min="0" step="0.01" inputmode="decimal" data-budget="' + esc(c.name) + '" value="' + (budget > 0 ? budget : "") + '" placeholder="未设置" />' +
      '<button type="button" class="btn-small" data-save-budget="' + esc(c.name) + '">保存</button></div></div>';
  }).join("");
}

/* ---------------- render: goals ---------------- */
function renderGoals() {
  const box = $("goalList");
  if (!state.goals.length) {
    box.innerHTML = '<div class="empty">还没有储蓄目标，在上面新建一个吧。</div>';
    return;
  }
  box.innerHTML = state.goals.map((g) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
    const done = g.target > 0 && g.saved >= g.target;
    return '<div class="goal"><div class="goal-head"><span class="gname">' + esc(g.name) + "</span>" +
      (done ? '<span class="badge ok">已达成</span>' : "") +
      '<span class="gnums">' + fmt(g.saved) + " / " + fmt(g.target) + "</span></div>" +
      '<div class="track"><div class="fill" style="width:' + pct + '%"></div></div>' +
      '<div class="pct-line">已完成 ' + pct + "%" + (done ? "" : "，还差 " + fmt(Math.max(g.target - g.saved, 0))) + "</div>" +
      '<div class="goal-actions"><input type="number" min="0" step="0.01" inputmode="decimal" placeholder="存入金额" data-goal-amt="' + esc(g.id) + '" />' +
      '<button type="button" class="btn-small" data-goal-add="' + esc(g.id) + '">存入</button>' +
      '<button type="button" class="btn-del" data-goal-del="' + esc(g.id) + '">删除目标</button></div></div>';
  }).join("");
}

/* ---------------- render: ledger ---------------- */
function renderLedger() {
  const q = ($("q").value || "").trim().toLowerCase();
  const list = state.transactions.slice().sort((a, b) => (
    a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1)
  )).filter((t) => {
    if (filterType !== "all" && t.type !== filterType) return false;
    if (q && (t.category + " " + (t.note || "")).toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
  const box = $("txList");
  if (!list.length) {
    box.innerHTML = '<div class="empty">' + (state.transactions.length ? "没有符合条件的记录，换个关键词试试。" : "账本还是空的。在左边记下第一笔收入或支出，这里就会出现记录。") + "</div>";
  } else {
    box.innerHTML = list.map((t) => {
      const color = CAT_COLORS[t.category] || "#999";
      const d = new Date(t.date + "T00:00:00");
      const dateTxt = isNaN(d) ? esc(t.date) : (d.getMonth() + 1) + "月" + d.getDate() + "日";
      return '<div class="tx"><div class="ic" style="background:' + color + '22;color:' + color + '">' + esc(t.category.slice(0, 1)) + "</div>" +
        '<div class="main"><div class="cat">' + esc(t.category) + '</div><div class="meta">' + dateTxt +
        (t.note ? " · " + esc(t.note) : "") + "</div></div>" +
        '<div class="amt ' + (t.type === "income" ? "inc" : "exp") + '">' + (t.type === "income" ? "+" : "−") + fmt(t.amount) + "</div>" +
        '<div class="ops"><button type="button" data-edit="' + esc(t.id) + '">编辑</button><button type="button" data-del="' + esc(t.id) + '">删除</button></div></div>';
    }).join("");
  }
  const totalInc = sum(state.transactions, "income"), totalExp = sum(state.transactions, "expense");
  $("ledgerFoot").textContent = state.transactions.length
    ? "共 " + state.transactions.length + " 笔 · 累计收入 " + fmt(totalInc) + " · 累计支出 " + fmt(totalExp) + " · 累计结余 " + fmt(totalInc - totalExp)
    : "";
  $("ledgerDesc").textContent = q || filterType !== "all" ? "正在筛选，点「全部」可看所有记录。" : "全部记录，按日期从新到旧。";
}

function renderAll() {
  $("householdTitle").textContent = state.householdName || "我家账本";
  $("curSymbol").textContent = curSymbol();
  $("sampleNote").style.display = state.isSample ? "block" : "none";
  renderSummary(); renderDonut(); renderBars(); renderBudgets(); renderGoals(); renderLedger();
}

/* ---------------- form ---------------- */
function fillCategories() {
  const cats = formType === "expense" ? EXPENSE_CATS : INCOME_CATS;
  $("fCategory").innerHTML = cats.map((c) => '<option value="' + esc(c.name) + '">' + esc(c.name) + "</option>").join("");
  $("quickCats").innerHTML = cats.slice(0, 5).map((c) => (
    '<button type="button" data-quick="' + esc(c.name) + '">' + esc(c.name) + "</button>"
  )).join("");
  markQuick();
}

function markQuick() {
  const cur = $("fCategory").value;
  const btns = $("quickCats").querySelectorAll("button");
  for (const b of btns) b.className = b.getAttribute("data-quick") === cur ? "on" : "";
}

function setType(t) {
  formType = t;
  $("typeExpense").className = t === "expense" ? "on-expense" : "";
  $("typeIncome").className = t === "income" ? "on-income" : "";
  fillCategories();
  if (!editingId) $("btnSaveTx").textContent = t === "expense" ? "＋ 添加支出" : "＋ 添加收入";
}

function showErr(el, msg) { el.textContent = msg; el.style.display = msg ? "block" : "none"; }

function resetForm() {
  editingId = null;
  $("fAmount").value = ""; $("fNote").value = "";
  $("fDate").value = toISODate(new Date());
  $("formTitle").textContent = "记一笔";
  $("btnCancelEdit").style.display = "none";
  showErr($("formErr"), "");
  setType(formType);
}

/* ---------------- form events ---------------- */
$("typeExpense").addEventListener("click", () => setType("expense"));
$("typeIncome").addEventListener("click", () => setType("income"));
$("fCategory").addEventListener("change", markQuick);
$("quickCats").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-quick]");
  if (b) { $("fCategory").value = b.getAttribute("data-quick"); markQuick(); }
});

$("btnSaveTx").addEventListener("click", () => {
  const amt = parseFloat($("fAmount").value);
  const date = $("fDate").value;
  if (!amt || amt <= 0) { showErr($("formErr"), "请先填一个大于 0 的金额。"); $("fAmount").focus(); return; }
  if (!date) { showErr($("formErr"), "请选择日期。"); return; }
  const rec = {
    type: formType,
    amount: Math.round(amt * 100) / 100,
    category: $("fCategory").value,
    date,
    note: $("fNote").value.trim(),
  };
  if (editingId) {
    for (let i = 0; i < state.transactions.length; i++) {
      if (state.transactions[i].id === editingId) { rec.id = editingId; state.transactions[i] = rec; break; }
    }
  } else {
    rec.id = uid();
    state.transactions.push(rec);
  }
  markEdited();
  saveState(state);
  const d = new Date(date + "T00:00:00");
  viewDate = new Date(d.getFullYear(), d.getMonth(), 1);
  resetForm(); renderAll();
});
$("btnCancelEdit").addEventListener("click", resetForm);

/* ---------------- ledger events ---------------- */
$("txList").addEventListener("click", (e) => {
  const editBtn = e.target.closest("button[data-edit]");
  const delBtn = e.target.closest("button[data-del]");
  if (editBtn) {
    const id = editBtn.getAttribute("data-edit");
    const t = state.transactions.filter((x) => x.id === id)[0];
    if (!t) return;
    editingId = id;
    setType(t.type);
    $("fCategory").value = t.category; markQuick();
    $("fAmount").value = t.amount; $("fDate").value = t.date; $("fNote").value = t.note || "";
    $("formTitle").textContent = "编辑这笔记录";
    $("btnSaveTx").textContent = "保存修改";
    $("btnCancelEdit").style.display = "block";
    showErr($("formErr"), "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (delBtn) {
    const did = delBtn.getAttribute("data-del");
    state.transactions = state.transactions.filter((x) => x.id !== did);
    if (editingId === did) resetForm();
    markEdited();
    saveState(state); renderAll();
  }
});
$("q").addEventListener("input", renderLedger);
document.querySelectorAll(".chips button").forEach((b) => {
  b.addEventListener("click", () => {
    filterType = b.getAttribute("data-f");
    document.querySelectorAll(".chips button").forEach((x) => { x.className = x === b ? "on" : ""; });
    renderLedger();
  });
});

/* ---------------- month nav ---------------- */
$("prevMonth").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1); renderAll();
});
$("nextMonth").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1); renderAll();
});
$("thisMonth").addEventListener("click", () => {
  viewDate = new Date(); viewDate.setDate(1); renderAll();
});

/* ---------------- budgets events ---------------- */
$("budgetList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-save-budget]");
  if (!b) return;
  const cat = b.getAttribute("data-save-budget");
  const input = document.querySelector('input[data-budget="' + cat + '"]');
  const v = parseFloat(input.value);
  if (!v || v <= 0) delete state.budgets[cat];
  else state.budgets[cat] = Math.round(v * 100) / 100;
  markEdited();
  saveState(state); renderBudgets(); showDataMsg("「" + cat + "」的月预算已保存。");
});

/* ---------------- goals events ---------------- */
$("btnAddGoal").addEventListener("click", () => {
  const name = $("gName").value.trim();
  const target = parseFloat($("gTarget").value);
  if (!name) { showErr($("goalErr"), "给目标起个名字吧。"); return; }
  if (!target || target <= 0) { showErr($("goalErr"), "请填一个大于 0 的目标金额。"); return; }
  state.goals.push({ id: uid(), name, target: Math.round(target * 100) / 100, saved: 0 });
  $("gName").value = ""; $("gTarget").value = "";
  showErr($("goalErr"), "");
  markEdited();
  saveState(state); renderGoals();
});
$("goalList").addEventListener("click", (e) => {
  const add = e.target.closest("button[data-goal-add]");
  const del = e.target.closest("button[data-goal-del]");
  if (add) {
    const id = add.getAttribute("data-goal-add");
    const input = document.querySelector('input[data-goal-amt="' + id + '"]');
    const v = parseFloat(input.value);
    if (!v || v <= 0) return;
    state.goals.forEach((g) => { if (g.id === id) g.saved = Math.round((g.saved + v) * 100) / 100; });
    markEdited();
    saveState(state); renderGoals();
  }
  if (del) {
    const did = del.getAttribute("data-goal-del");
    state.goals = state.goals.filter((g) => g.id !== did);
    markEdited();
    saveState(state); renderGoals();
  }
});

/* ---------------- settings & data ---------------- */
function showDataMsg(msg) {
  const el = $("dataMsg");
  el.textContent = msg; el.style.display = "block";
  clearTimeout(showDataMsg._t);
  showDataMsg._t = setTimeout(() => { el.style.display = "none"; }, 4200);
}
$("setName").addEventListener("input", () => {
  state.householdName = $("setName").value.trim() || "我家账本";
  $("householdTitle").textContent = state.householdName;
  markEdited();
  saveState(state);
});
$("setCurrency").addEventListener("change", () => {
  state.currency = $("setCurrency").value;
  markEdited();
  saveState(state); renderAll();
});

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(() => { URL.revokeObjectURL(url); }, 800);
}
$("btnExportJson").addEventListener("click", () => {
  download("household-budget-backup-" + toISODate(new Date()) + ".json", JSON.stringify(state, null, 2), "application/json");
  showDataMsg("JSON 备份已导出，换设备时用它导入即可恢复。");
});
$("btnExportCsv").addEventListener("click", () => {
  const cell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const rows = [["日期", "类型", "分类", "金额", "货币", "备注"]];
  state.transactions.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((t) => {
    rows.push([t.date, t.type === "income" ? "收入" : "支出", t.category, t.amount, state.currency, t.note || ""]);
  });
  download("household-budget-" + toISODate(new Date()) + ".csv", "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  showDataMsg("CSV 已导出，可以用 Excel 或表格软件打开。");
});
$("fileImport").addEventListener("change", () => {
  const file = $("fileImport").files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const s = JSON.parse(reader.result);
      if (!s || !Array.isArray(s.transactions)) throw new Error("bad");
      state = sanitizeState(s);
      saveState(state);
      $("setName").value = state.householdName === "我家账本" ? "" : state.householdName;
      $("setCurrency").value = state.currency;
      viewDate = latestDataMonth();
      resetForm(); renderAll();
      showDataMsg("导入成功，共恢复 " + state.transactions.length + " 笔记录。");
    } catch (err) {
      showDataMsg("导入失败：这个文件不是有效的账本备份。");
    }
    $("fileImport").value = "";
  };
  reader.readAsText(file);
});

$("btnRestoreSample").addEventListener("click", () => {
  state = JSON.parse(JSON.stringify(SAMPLE_STATE));
  saveState(state);
  $("setName").value = "";
  $("setCurrency").value = state.currency;
  viewDate = latestDataMonth();
  resetForm(); renderAll();
  showDataMsg("已恢复示例家庭数据。");
});

let clearArmed = false, clearTimer = null;
$("btnClear").addEventListener("click", () => {
  const btn = $("btnClear");
  if (!clearArmed) {
    clearArmed = true;
    btn.textContent = "再点一次确认清空（不可恢复）";
    btn.classList.add("armed");
    clearTimer = setTimeout(() => {
      clearArmed = false; btn.textContent = "清空全部数据"; btn.classList.remove("armed");
    }, 5000);
    return;
  }
  clearTimeout(clearTimer);
  clearArmed = false;
  btn.textContent = "清空全部数据"; btn.classList.remove("armed");
  const keepName = state.householdName, keepCur = state.currency;
  state = defaultState(); state.householdName = keepName; state.currency = keepCur;
  saveState(state);
  $("setName").value = keepName === "我家账本" ? "" : keepName;
  viewDate = new Date(); viewDate.setDate(1);
  resetForm(); renderAll();
  showDataMsg("全部记录已清空。");
});

/* ---------------- init ---------------- */
$("setName").value = state.householdName === "我家账本" ? "" : state.householdName;
$("setName").placeholder = "当前：" + state.householdName;
$("setCurrency").value = state.currency;
$("fDate").value = toISODate(new Date());
setType("expense");
renderAll();
