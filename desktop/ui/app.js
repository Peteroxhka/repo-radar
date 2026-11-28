"use strict";

// Public client configuration, identical to the website. Only the publishable key lives here.
const API = "https://tlqsmwsjeogudgijnpnu.supabase.co/rest/v1/rpc/search_catalog";
const KEY = "sb_publishable_JZI-XLfqRhq1jzYwxaFdQg_bQMyy5ob";
const SITE = "https://peteroxhka.github.io/repo-radar/";
const PAGE = 48;
const SMOKE = new URLSearchParams(location.search).has("smoke");

const CATEGORIES = [
  ["all", "Все проекты", "grid"], ["ai", "ИИ", "spark"], ["tools", "Инструменты", "wrench"],
  ["programming", "Код", "code"], ["web", "Веб", "globe"], ["data", "Данные", "db"],
  ["games", "Игры", "gamepad"], ["learning", "Обучение", "book"], ["other", "Другое", "dots"],
];
const SORTS = [
  ["popular", "Популярные"], ["recent", "Недавно обновлённые"], ["newest", "Новые"],
  ["forked", "Больше форков"], ["least", "Меньше звёзд"],
];
const THEMES = [["auto", "Авто"], ["dark", "Тёмная"], ["light", "Светлая"], ["space", "Космос"]];
const LANGS = ["Python", "JavaScript", "TypeScript", "Go", "Rust", "Java", "C++", "C#", "C", "Kotlin", "Swift", "PHP", "Ruby", "Shell", "HTML", "CSS"];
const LANG_COLORS = {
  Python: "#3572a5", JavaScript: "#f1e05a", TypeScript: "#3178c6", Go: "#00add8", Rust: "#dea584", Java: "#b07219",
  "C++": "#f34b7d", "C#": "#178600", C: "#7a7a7a", Kotlin: "#a97bff", Swift: "#f05138", PHP: "#4f5d95",
  Ruby: "#cc342d", Shell: "#89e051", HTML: "#e34c26", CSS: "#563d7c", Markdown: "#6b7f99", Vue: "#41b883",
};

// Static icon paths (24x24 stroke icons).
const ICONS = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.7 2.7-2.3-.7-.7-2.3z",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z",
  db: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  gamepad: "M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2L14 13h-4l-1.8 2A3 3 0 0 1 3 13v-1a4 4 0 0 1 4-4zM8 10v3M6.5 11.5h3M16 11h.01M18 12.5h.01",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  star: "M12 3.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 17l-5.4 3 1.2-6-4.5-4.2 6.1-.7z",
  fork: "M6 3v6M6 9a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V3M12 12v9",
  close: "M6 6l12 12M18 6L6 18",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  copy: "M9 9h10v11H9zM5 15V4h10",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
};

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";

function icon(name, solid = false) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  if (solid) svg.setAttribute("class", "solid");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", ICONS[name] ?? "");
  svg.append(path);
  return svg;
}
function iconSpan(name, solid = false) {
  const span = document.createElement("span");
  span.className = "ico";
  span.append(icon(name, solid));
  return span;
}
// Tiny DOM helper: all dynamic text goes through textContent, never innerHTML.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "text") el.textContent = value;
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

// ---------- formatting ----------
function compact(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".0", "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(".0", "") + "k";
  return String(n);
}
const full = new Intl.NumberFormat("ru-RU");
const rtf = new Intl.RelativeTimeFormat("ru", { numeric: "auto" });
function ago(iso) {
  if (!iso) return "—";
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86400000);
  if (Number.isNaN(days)) return "—";
  const abs = Math.abs(days);
  if (abs < 1) return "сегодня";
  if (abs < 31) return rtf.format(days, "day");
  if (abs < 365) return rtf.format(Math.round(days / 30), "month");
  return rtf.format(Math.round(days / 365), "year");
}
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

// ---------- state ----------
const store = {
  get(key, fallback) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage may be unavailable */ } },
};
const state = {
  q: "", category: store.get("rr-category", "all"), lang: "", sort: store.get("rr-sort", "popular"),
  desc: false, rows: [], total: 0, offset: 0, loading: false, exhausted: false, done: false,
};
if (!CATEGORIES.some(([id]) => id === state.category)) state.category = "all";
if (!SORTS.some(([id]) => id === state.sort)) state.sort = "popular";
let controller = null;
let generation = 0;
let focusBeforeDrawer = null;

// ---------- native bridge ----------
function post(message) {
  if (window.chrome?.webview) window.chrome.webview.postMessage(message);
}
function openExternal(url) {
  if (window.chrome?.webview) post({ type: "open", url });
  else window.open(url, "_blank", "noopener");
}

// ---------- data ----------
async function fetchPage(signal, offset) {
  const res = await fetch(API, {
    method: "POST", signal,
    headers: {
      apikey: KEY, "Content-Type": "application/json",
      "Content-Profile": "repo_radar", "Accept-Profile": "repo_radar",
    },
    body: JSON.stringify({
      q: state.q.trim(), category_filter: state.category, language_filter: state.lang.trim(),
      sort_by: state.sort, include_description: state.desc, page_size: PAGE, page_offset: offset,
    }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    throw new Error(`Каталог ответил ${res.status}. ${detail}`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("Каталог вернул неожиданный ответ.");
  return data;
}

async function load(reset) {
  if (state.loading && !reset) return;
  controller?.abort();
  controller = new AbortController();
  const mine = ++generation;
  const signal = controller.signal;

  if (reset) {
    Object.assign(state, { rows: [], total: 0, offset: 0, exhausted: false, done: false });
    $("grid").replaceChildren();
    document.querySelector(".results").scrollTop = 0;
  }
  state.loading = true;
  renderState();
  if (reset) showSkeletons();

  try {
    const page = await fetchPage(signal, state.offset);
    if (mine !== generation) return;
    state.offset += page.length;
    if (page.length) state.total = Number(page[0].total_count) || state.total;
    if (page.length < PAGE || state.offset >= state.total) state.exhausted = true;
    state.rows.push(...page.filter((r) => r.category !== "console_webkit"));
    state.done = true;
    state.error = null;
  } catch (error) {
    if (error.name === "AbortError" || mine !== generation) return;
    state.error = error.message || "Не удалось загрузить каталог.";
    state.done = true;
  } finally {
    if (mine === generation) state.loading = false;
  }
  if (mine !== generation) return;
  render();
  if (SMOKE) reportSmoke();
}

function reportSmoke() {
  const ok = !state.error && state.rows.some((r) => r.full_name.toLowerCase() === "peteroxhka/repo-radar");
  post({ type: "smoke", ok, count: state.rows.length, error: state.error ?? null });
}

// ---------- rendering ----------
function showSkeletons() {
  $("grid").replaceChildren(...Array.from({ length: 9 }, () => h("div", { class: "skeleton" })));
}

function card(row) {
  const lang = row.language;
  const dot = h("span", { class: "dot" });
  dot.style.background = LANG_COLORS[lang] ?? "var(--muted)";
  const owner = row.owner_login ? `${row.owner_login}/` : "";
  const repoName = row.name || row.full_name.split("/").pop();
  return h("button", { class: "card", type: "button", onclick: () => openDrawer(row) },
    h("div", { class: "card-head" },
      h("span", { class: "lang" }, dot, h("span", { text: lang || "Без языка" })),
      h("span", { class: "stars" }, iconSpan("star", true), h("span", { text: compact(row.stars ?? 0) }))),
    h("div", { class: "name" }, h("span", { class: "owner", text: owner }), h("b", { text: repoName })),
    h("p", { class: row.description ? "desc" : "desc empty", text: row.description || "Описание отсутствует" }),
    h("div", { class: "card-foot" },
      h("span", {}, iconSpan("fork"), h("span", { text: compact(row.forks_count ?? 0) })),
      h("span", {}, iconSpan("clock"), h("span", { text: ago(row.pushed_at) })),
      row.license_spdx && row.license_spdx !== "NOASSERTION" ? h("span", { text: row.license_spdx }) : null));
}

function render() {
  $("grid").replaceChildren(...state.rows.map(card));
  renderState();
  renderCount();
}

function renderCount() {
  const el = $("count");
  if (state.error || !state.done) { el.textContent = ""; return; }
  el.textContent = state.rows.length
    ? `${full.format(state.total)} ${plural(state.total, "проект", "проекта", "проектов")}`
    : "";
}

function renderState() {
  const box = $("state"), more = $("more"), btn = $("more-btn");
  box.hidden = true; box.className = "state"; box.replaceChildren();
  more.hidden = true;
  if (state.error) {
    box.hidden = false; box.classList.add("error");
    box.append(h("strong", { text: "Не удалось загрузить каталог" }), h("p", { text: state.error }),
      h("button", { class: "btn", type: "button", onclick: () => load(state.rows.length === 0), text: "Повторить" }));
    $("grid").replaceChildren(...state.rows.map(card));
    return;
  }
  if (state.done && !state.loading && state.rows.length === 0) {
    box.hidden = false;
    box.append(h("strong", { text: "Ничего не найдено" }), h("p", { text: "Попробуйте изменить запрос, язык или категорию." }));
    return;
  }
  if (state.rows.length && !state.exhausted) {
    more.hidden = false;
    btn.disabled = state.loading;
    btn.textContent = state.loading ? "Загрузка…" : "Показать ещё";
  }
}

// ---------- drawer ----------
function openDrawer(row) {
  focusBeforeDrawer = document.activeElement;
  $("d-owner").textContent = row.owner_login ?? "";
  $("d-title").textContent = row.name || row.full_name;
  $("d-desc").textContent = row.description || "Описание отсутствует.";
  const stat = (label, value) => h("div", { class: "stat" }, h("dt", { text: label }), h("dd", { text: value }));
  $("d-stats").replaceChildren(
    stat("Звёзды", full.format(row.stars ?? 0)), stat("Форки", full.format(row.forks_count ?? 0)),
    stat("Язык", row.language || "—"),
    stat("Лицензия", row.license_spdx && row.license_spdx !== "NOASSERTION" ? row.license_spdx : "—"),
    stat("Обновлён", ago(row.pushed_at)), stat("Категория", (CATEGORIES.find(([id]) => id === row.category) ?? [, "—"])[1]));
  $("d-open").onclick = () => openExternal(row.html_url);
  $("d-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(row.html_url); toast("Ссылка скопирована"); }
    catch { toast("Не удалось скопировать"); }
  };
  $("scrim").hidden = false; $("drawer").hidden = false;
  $("d-close").focus();
}
function closeDrawer() {
  if ($("drawer").hidden) return;
  $("scrim").hidden = true; $("drawer").hidden = true;
  focusBeforeDrawer?.focus?.();
}
let toastTimer;
function toast(text) {
  const el = $("toast");
  el.textContent = text; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

// ---------- controls ----------
function buildCategories() {
  $("cats").replaceChildren(...CATEGORIES.map(([id, label, ico]) =>
    h("button", {
      class: "cat", type: "button", "data-id": id, title: label, "aria-label": label,
      "aria-pressed": String(id === state.category), onclick: () => {
        state.category = id; store.set("rr-category", id); markCategory(); load(true);
      },
    }, iconSpan(ico), h("span", { text: label }))));
  markCategory();
}
function markCategory() {
  for (const btn of $("cats").children) btn.setAttribute("aria-pressed", String(btn.dataset.id === state.category));
  $("title").textContent = CATEGORIES.find(([id]) => id === state.category)?.[1] ?? "Все проекты";
}

function applyTheme(name) {
  document.documentElement.dataset.theme = name;
  for (const btn of $("themes").children) btn.setAttribute("aria-pressed", String(btn.dataset.id === name));
}
function buildThemes() {
  const saved = store.get("rr-theme", "auto");
  const current = THEMES.some(([id]) => id === saved) ? saved : "auto";
  $("themes").replaceChildren(...THEMES.map(([id, label]) =>
    h("button", { type: "button", "data-id": id, text: label, onclick: () => { store.set("rr-theme", id); applyTheme(id); } })));
  applyTheme(current);
}

function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

function init() {
  for (const el of document.querySelectorAll(".ico[data-icon]")) el.append(icon(el.dataset.icon));
  buildThemes();
  buildCategories();

  $("sort").replaceChildren(...SORTS.map(([id, label]) => h("option", { value: id, text: label })));
  $("sort").value = state.sort;
  $("langs").replaceChildren(...LANGS.map((l) => h("option", { value: l })));

  const search = debounce(() => load(true), 350);
  $("q").addEventListener("input", (e) => { state.q = e.target.value; search(); });
  $("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { state.q = e.target.value; load(true); } });
  $("lang").addEventListener("input", debounce((e) => { state.lang = e.target.value; load(true); }, 350));
  $("sort").addEventListener("change", (e) => { state.sort = e.target.value; store.set("rr-sort", state.sort); load(true); });
  $("desc").addEventListener("change", (e) => { state.desc = e.target.checked; if (state.q.trim()) load(true); });
  $("more-btn").addEventListener("click", () => load(false));
  $("site-link").addEventListener("click", () => openExternal(SITE));
  $("scrim").addEventListener("click", closeDrawer);
  $("d-close").addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("q").focus(); $("q").select(); }
    if (e.key === "/" && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); $("q").focus(); }
  });
  // Block the browser context menu and file drops: this is an app window, not a web page.
  document.addEventListener("contextmenu", (e) => { if (!e.target.closest("input, .d-desc")) e.preventDefault(); });
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", (e) => e.preventDefault());

  // Load the next page when the sentinel scrolls into view.
  new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting) && state.done && !state.loading && !state.exhausted && !state.error) load(false);
  }, { root: document.querySelector(".results"), rootMargin: "400px" }).observe($("sentinel"));

  if (SMOKE) { state.q = "@Peteroxhka"; $("q").value = state.q; state.category = "all"; state.sort = "popular"; }
  load(true);
}

document.addEventListener("DOMContentLoaded", init);
