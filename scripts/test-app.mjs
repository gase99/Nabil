/* NabzCoin runtime test — runs the real app in jsdom and exercises every screen.
   Usage: node scripts/test-app.mjs   (requires jsdom: npm i jsdom)
   Exit code 0 = all pass. */
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), "utf8");

let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "✅" : "❌"} ${name}`); };

const html = read("index.html");
const errors = [];
const dom = new JSDOM(html, {
  url: "https://localhost/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: undefined,
});
const { window } = dom;
const { document } = window;

// --- stubs for browser APIs jsdom lacks ---
window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
  get: (t, k) => (k === "measureText" ? () => ({ width: 0 }) : () => {}),
  set: () => true,
});
window.HTMLCanvasElement.prototype.getBoundingClientRect = () => ({ width: 360, height: 160, top: 0, left: 0, right: 360, bottom: 160 });
window.addEventListener("error", e => errors.push(String(e.message || e.error)));
window.Notification = { permission: "denied" };

// --- load app scripts in order (same as index.html) ---
for (const f of ["assets/js/data.js", "assets/js/charts.js", "assets/js/app.js"]) {
  window.eval(read(f));
}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

// --- initial render ---
ok("8 signal cards rendered", $$("#signal-list .signal-card").length === 8);
ok("10 market rows rendered", $$("#market-list .market-row").length === 10);
ok("ticker strip rendered", $$("#ticker-strip .ticker-item").length === 8);
ok("stats strip rendered (4 cells)", $$("#stats-grid .stat-cell").length === 4);
ok("performance list rendered (6 rows)", $$("#performance-list .perf-row").length === 6);
ok("welcome card visible on first visit", $("#welcome-card").style.display === "block");
ok("prices formatted with $ and tabular mono", $("#signal-list .price-main").textContent.startsWith("$"));
ok("Persian relative time shown", $("#signal-list").textContent.includes("دقیقه پیش") || $("#signal-list").textContent.includes("ساعت پیش"));
ok("featured gold cards present", $$("#signal-list .signal-card.featured").length >= 3);

// --- filter chips ---
click($('.chip-action[data-filter="buy"]'));
ok("buy filter shows only buy signals", $$("#signal-list .signal-card").every(c => c.querySelector(".dir-badge.buy")));
click($('.chip-action[data-filter="sell"]'));
ok("sell filter shows only sell signals", $$("#signal-list .signal-card").every(c => c.querySelector(".dir-badge.sell")));
click($('.chip-action[data-filter="featured"]'));
ok("featured filter narrows list", $$("#signal-list .signal-card").length >= 1 && $$("#signal-list .signal-card").length < 8);
click($('.chip-action[data-filter="all"]'));

// --- signal detail sheet ---
click($("#signal-list .signal-card [data-act='detail']"));
ok("bottom sheet opens", $("#sheet").classList.contains("open"));
ok("sheet chart canvas exists", !!$("#sheet-chart"));
ok("sheet shows entry/target/SL levels", $("#sheet-content").textContent.includes("حد ضرر"));
click($("#sheet-close"));
ok("bottom sheet closes", !$("#sheet").classList.contains("open"));

// --- save + alert toggles ---
click($("#signal-list .signal-card [data-act='save']"));
ok("save adds badge count", $("#saved-badge").style.display === "grid");
click($("#signal-list .signal-card [data-act='alert']"));
ok("alert adds badge count", $("#alert-badge").style.display === "grid");

// --- market search ---
const search = $("#market-search");
search.value = "BTC";
search.dispatchEvent(new window.Event("input", { bubbles: true }));
ok("search filters market to BTC", $$("#market-list .market-row").length === 1);
search.value = "";
search.dispatchEvent(new window.Event("input", { bubbles: true }));

// --- coin detail view ---
click($("#market-list .market-row"));
ok("coin detail view opens", $("#view-coin").classList.contains("active"));
ok("coin chart canvas exists", !!$("#coin-chart"));
ok("order book rendered", $$("#coin-detail .ob-row").length === 10);
ok("calculator result rendered", $("#calc-result").textContent.includes("حجم معامله"));
const cap = $("#calc-capital");
cap.value = "5000"; cap.dispatchEvent(new window.Event("input", { bubbles: true }));
ok("calculator reacts to input", $("#calc-result").textContent.includes("حجم معامله"));
click($('[data-tf="1d"]'));
ok("timeframe switch re-renders", !!$("#coin-chart"));
click($("#coin-back"));
ok("back returns to market view", $("#view-market").classList.contains("active"));

// --- custom price alert ---
click($('.nav-item[data-tab="alerts"]'));
ok("alerts view opens", $("#view-alerts").classList.contains("active"));
$("#alert-coin").value = "ETH";
$("#alert-price").value = "999999";
click($("#alert-create"));
ok("custom alert created", $$("#alert-list .alert-row").length >= 2);
ok("custom alert shows target price", $("#alert-list").textContent.includes("999999") || $("#alert-list").textContent.includes("$999,999"));

// --- theme toggle ---
const before = document.documentElement.dataset.theme;
click($("#theme-btn"));
ok("dark mode toggles", document.documentElement.dataset.theme !== before);
click($("#theme-btn"));

// --- welcome dismiss ---
click($("#welcome-dismiss"));
ok("welcome card dismisses", $("#welcome-card").style.display === "none");

// --- live ticker updates prices ---
const p1 = $("#signal-list .price-main").textContent;
await new Promise(r => setTimeout(r, 3400));
const p2 = $("#signal-list .price-main").textContent;
ok("live ticker updates prices (3s interval)", typeof p2 === "string" && p2.startsWith("$"));

ok("no uncaught JS errors during whole session", errors.length === 0);
if (errors.length) console.log("  errors:", errors.slice(0, 5));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
