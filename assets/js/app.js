/* NabzCoin — App logic: tabs, filters, live ticker, sheet, alerts, saved */
(() => {
  const { coins, signals, closedSignals } = window.NABZ_DATA;
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  const faNum = n => String(n).replace(/\d/g, d => FA[d]);
  const fmtPrice = p => {
    if (p >= 1000) return "$" + p.toLocaleString("en-US", { maximumFractionDigits: 0 });
    if (p >= 10) return "$" + p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (p >= 1) return "$" + p.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    return "$" + p.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  };
  const fmtChg = c => (c >= 0 ? "+" : "") + c.toFixed(2) + "%";
  const agoFa = m => m < 60 ? `${faNum(m)} دقیقه پیش` : `${faNum(Math.floor(m / 60))} ساعت پیش`;

  const state = {
    tab: "home", filter: "all", query: "",
    saved: new Set(), alerts: new Map(), watched: new Set(["BTC", "ETH"]),
    prices: Object.fromEntries(coins.map(c => [c.sym, c.price])),
    changes: Object.fromEntries(coins.map(c => [c.sym, c.change24h])),
    coinSym: null, timeframe: "4h", welcomeSeen: false,
  };
  try {
    const raw = localStorage.getItem("nabz-state");
    if (raw) { const s = JSON.parse(raw); state.saved = new Set(s.saved || []); state.watched = new Set(s.watched || ["BTC", "ETH"]); state.welcomeSeen = !!s.welcomeSeen; if (s.theme) document.documentElement.dataset.theme = s.theme; }
  } catch (e) {}
  const persist = () => { try { localStorage.setItem("nabz-state", JSON.stringify({ saved: [...state.saved], watched: [...state.watched], theme: document.documentElement.dataset.theme || "light", welcomeSeen: state.welcomeSeen })); } catch (e) {} };

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const ICON = {
    up: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5l6 8H6z"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 19L6 11h12z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 9a6 6 0 10-12 0c0 6-2 7-2 7h16s-2-1-2-7M10 20a2 2 0 004 0"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>',
    market: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    bellNav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 9a6 6 0 10-12 0c0 6-2 7-2 7h16s-2-1-2-7M10 20a2 2 0 004 0"/></svg>',
    bookmarkNav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 13A8 8 0 1111 4a6.5 6.5 0 009 9z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  };

  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Signal card ---------- */
  function signalCard(s) {
    const price = state.prices[s.sym] ?? s.price;
    const buy = s.dir === "buy";
    const confCls = s.featured ? "gold" : buy ? "bullish" : "bearish";
    const saved = state.saved.has(s.id), alerted = state.alerts.has(s.id);
    return `
    <article class="card-elevated signal-card ${s.featured ? "featured" : ""}" data-id="${s.id}">
      <div class="signal-top">
        <div class="coin-id">
          <div class="coin-avatar">${s.sym.slice(0, 3)}</div>
          <div>
            <div class="label-lg mono" style="font-size:14px">${s.pair}</div>
            <div class="body-sm muted">${s.name} · تایم‌فریم ${s.timeframe}</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
          <span class="dir-badge ${buy ? "buy" : "sell"}">${buy ? ICON.up : ICON.down} ${buy ? "خرید" : "فروش"}</span>
          <span class="body-sm muted">${agoFa(s.minutesAgo)}</span>
        </div>
      </div>
      ${s.featured ? `<div style="margin-top:10px"><span class="conviction-badge">${ICON.bolt} سیگنال ویژه · اطمینان بالا</span></div>` : ""}
      <div class="signal-price-row">
        <span class="mono-lg price-main price-val" data-price-for="${s.sym}">${fmtPrice(price)}</span>
        <span class="chg-pill ${s.change >= 0 ? "up" : "down"}">${s.change >= 0 ? ICON.up : ICON.down}<span data-chg-for="${s.sym}">${fmtChg(s.change)}</span></span>
      </div>
      <div class="conf-row">
        <div class="conf-head"><span>درصد اطمینان سیگنال</span><span class="mono">${faNum(s.confidence)}٪</span></div>
        <div class="conf-track"><div class="conf-fill ${confCls}" style="width:${s.confidence}%"></div></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">
        <span class="ind-badge"><span class="k">RSI</span><span class="v">${faNum(s.rsi)}</span></span>
        <span class="ind-badge"><span class="k">MACD</span><span class="v">${s.macd}</span></span>
        <span class="ind-badge"><span class="k">پیشرفت تا هدف</span><span class="v">${faNum(s.progress)}٪</span></span>
      </div>
      <div class="levels-grid">
        <div class="level-cell"><div class="lk">ورود</div><div class="lv">${fmtPrice(s.entry)}</div></div>
        <div class="level-cell"><div class="lk">هدف ۱</div><div class="lv t-up">${fmtPrice(s.target1)}</div></div>
        <div class="level-cell"><div class="lk">حد ضرر</div><div class="lv t-down">${fmtPrice(s.stopLoss)}</div></div>
      </div>
      <div class="signal-actions">
        <button class="button-primary button-with-icon" data-act="detail">${ICON.chart} مشاهده تحلیل</button>
        <button class="button-icon ${saved ? "active" : ""}" data-act="save" aria-label="ذخیره سیگنال">${ICON.bookmark}</button>
        <button class="button-icon ${alerted ? "active" : ""}" data-act="alert" aria-label="فعال‌سازی هشدار">${ICON.bell}</button>
      </div>
    </article>`;
  }

  function renderSignals() {
    let list = signals;
    if (state.filter === "buy") list = list.filter(s => s.dir === "buy");
    if (state.filter === "sell") list = list.filter(s => s.dir === "sell");
    if (state.filter === "featured") list = list.filter(s => s.featured);
    $("#signal-list").innerHTML = list.length ? list.map(signalCard).join("")
      : `<div class="empty-state"><div class="big">📭</div><p>سیگنالی با این فیلتر یافت نشد.</p></div>`;
  }

  /* ---------- Market ---------- */
  function renderMarket() {
    const q = state.query.trim().toLowerCase();
    const list = coins.filter(c => !q || c.sym.toLowerCase().includes(q) || c.name.includes(state.query.trim()));
    $("#market-list").innerHTML = list.length ? list.map((c, i) => {
      const p = state.prices[c.sym], chg = state.changes[c.sym];
      return `
      <div class="market-row" data-sym="${c.sym}">
        <span class="rank">${faNum(i + 1)}</span>
        <div class="coin-avatar" style="width:36px;height:36px;font-size:11px">${c.sym.slice(0, 3)}</div>
        <div class="coin-meta">
          <div class="coin-name mono" style="font-size:13px">${c.pair}</div>
          <div class="coin-sub">${c.name} · حجم ${c.volume}</div>
        </div>
        <canvas class="spark" data-spark="${c.sym}"></canvas>
        <div class="price-col">
          <div class="mono-md price-val" data-price-for="${c.sym}">${fmtPrice(p)}</div>
          <div class="mono-sm" style="color:${chg >= 0 ? "var(--bullish)" : "var(--bearish)"}" data-chg-for="${c.sym}">${fmtChg(chg)}</div>
        </div>
        <button class="button-icon star-btn ${state.watched.has(c.sym) ? "active" : ""}" data-watch="${c.sym}" aria-label="افزودن به دیده‌بانی">${ICON.star}</button>
      </div>`;
    }).join("") : `<div class="empty-state"><div class="big">🔍</div><p>ارزی یافت نشد.</p></div>`;
    $$("#market-list canvas[data-spark]").forEach(cv => {
      const c = coins.find(x => x.sym === cv.dataset.spark);
      window.NABZ_CHARTS.sparkline(cv, c.seed, state.prices[c.sym], state.changes[c.sym] >= 0);
    });
  }

  /* ---------- Alerts & saved ---------- */
  function renderAlerts() {
    const items = [...state.alerts.values()];
    $("#alert-list").innerHTML = items.length ? items.map(a => `
      <div class="alert-row">
        <div class="coin-avatar" style="width:36px;height:36px;font-size:11px">${a.sym.slice(0, 3)}</div>
        <div class="grow">
          <div class="label-lg mono" style="font-size:13px">${a.pair}</div>
          <div class="body-sm muted">${a.custom
            ? (a.cond === "above" ? "رسیدن به قیمت یا بالاتر" : "رسیدن به قیمت یا پایین‌تر") + " · " + fmtPrice(a.target1)
            : (a.dir === "buy" ? "هشدار خرید" : "هشدار فروش") + " · هدف " + fmtPrice(a.target1)}</div>
        </div>
        <button class="switch ${a.on ? "on" : ""}" data-alert-toggle="${a.id}" aria-label="روشن/خاموش"></button>
        <button class="button-icon" data-alert-del="${a.id}" aria-label="حذف هشدار">${ICON.trash}</button>
      </div>`).join("")
      : `<div class="empty-state"><div class="big">🔔</div><p>هشداری فعال نیست.<br>از فرم بالا یا بخش سیگنال‌ها، هشدار بسازید.</p></div>`;
    const onCount = items.filter(a => a.on).length;
    const badge = $("#alert-badge");
    badge.textContent = faNum(onCount); badge.style.display = onCount ? "grid" : "none";
  }
  function renderSaved() {
    const items = signals.filter(s => state.saved.has(s.id));
    $("#saved-list").innerHTML = items.length ? items.map(signalCard).join("")
      : `<div class="empty-state"><div class="big">🔖</div><p>سیگنالی ذخیره نشده است.<br>روی آیکون نشان، سیگنال را ذخیره کنید.</p></div>`;
    const badge = $("#saved-badge");
    badge.textContent = faNum(items.length); badge.style.display = items.length ? "grid" : "none";
  }

  /* ---------- Ticker strip ---------- */
  function renderTicker() {
    $("#ticker-strip").innerHTML = coins.slice(0, 8).map(c => {
      const chg = state.changes[c.sym];
      return `<span class="ticker-item"><span class="sym mono">${c.sym}</span><span class="mono" data-price-for="${c.sym}">${fmtPrice(state.prices[c.sym])}</span><span class="chg ${chg >= 0 ? "up" : "down"}" data-chg-for="${c.sym}">${fmtChg(chg)}</span></span>`;
    }).join("");
  }

  /* ---------- Home stats + performance ---------- */
  function renderStats() {
    const wins = closedSignals.filter(s => s.pnl > 0).length;
    const winRate = Math.round((wins / closedSignals.length) * 100);
    const avgConf = Math.round(signals.reduce((a, s) => a + s.confidence, 0) / signals.length);
    const activeAlerts = [...state.alerts.values()].filter(a => a.on).length;
    $("#stats-grid").innerHTML = `
      <div class="stat-cell"><div class="sk">نرخ برد سیگنال‌ها</div><div class="sv bullish">${faNum(winRate)}٪</div></div>
      <div class="stat-cell"><div class="sk">سیگنال‌های امروز</div><div class="sv">${faNum(signals.length)}</div></div>
      <div class="stat-cell"><div class="sk">میانگین اطمینان</div><div class="sv gold">${faNum(avgConf)}٪</div></div>
      <div class="stat-cell"><div class="sk">هشدارهای فعال</div><div class="sv">${faNum(activeAlerts)}</div></div>`;
  }
  function renderPerformance() {
    $("#performance-list").innerHTML = closedSignals.map(s => `
      <div class="perf-row">
        <span class="dir-badge ${s.dir === "buy" ? "buy" : "sell"}">${s.dir === "buy" ? ICON.up : ICON.down}</span>
        <div class="grow">
          <div class="label-lg mono" style="font-size:13px">${s.pair}</div>
          <div class="body-sm muted">${s.result} · ${faNum(s.hoursAgo)} ساعت پیش</div>
        </div>
        <span class="pnl-chip ${s.pnl >= 0 ? "up" : "down"}">${fmtChg(s.pnl)}</span>
      </div>`).join("");
  }

  /* ---------- Bottom sheet ---------- */
  let sheetSignal = null;
  function openSheet(s) {
    sheetSignal = s;
    const buy = s.dir === "buy";
    const price = state.prices[s.sym] ?? s.price;
    $("#sheet-content").innerHTML = `
      <div class="sheet-head">
        <div class="coin-id">
          <div class="coin-avatar">${s.sym.slice(0, 3)}</div>
          <div>
            <div class="label-lg mono">${s.pair}</div>
            <div class="body-sm muted">${s.name} · ${agoFa(s.minutesAgo)}</div>
          </div>
        </div>
        <button class="button-icon" id="sheet-close" aria-label="بستن">${ICON.close}</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
        <span class="dir-badge ${buy ? "buy" : "sell"}">${buy ? ICON.up : ICON.down} سیگنال ${buy ? "خرید" : "فروش"}</span>
        ${s.featured ? `<span class="conviction-badge">${ICON.bolt} سیگنال ویژه</span>` : ""}
        <span class="ind-badge"><span class="k">اطمینان</span><span class="v">${faNum(s.confidence)}٪</span></span>
      </div>
      <div class="chart-wrap">
        <canvas id="sheet-chart"></canvas>
        <div class="chart-legend">
          <span><span class="dot" style="background:var(--gold-accent)"></span>ورود</span>
          <span><span class="dot" style="background:var(--bullish)"></span>هدف</span>
          <span><span class="dot" style="background:var(--bearish)"></span>حد ضرر</span>
          <span class="mono" style="margin-inline-start:auto">${fmtPrice(price)}</span>
        </div>
      </div>
      <div class="levels-grid">
        <div class="level-cell"><div class="lk">ورود</div><div class="lv">${fmtPrice(s.entry)}</div></div>
        <div class="level-cell"><div class="lk">هدف ۱</div><div class="lv t-up">${fmtPrice(s.target1)}</div></div>
        <div class="level-cell"><div class="lk">هدف ۲</div><div class="lv t-up">${fmtPrice(s.target2)}</div></div>
        <div class="level-cell"><div class="lk">حد ضرر</div><div class="lv t-down">${fmtPrice(s.stopLoss)}</div></div>
        <div class="level-cell"><div class="lk">RSI</div><div class="lv">${faNum(s.rsi)}</div></div>
        <div class="level-cell"><div class="lk">MACD</div><div class="lv">${s.macd}</div></div>
      </div>
      <div style="margin-top:16px">
        <div class="conf-head"><span>پیشرفت تا هدف</span><span class="mono">${faNum(s.progress)}٪</span></div>
        <div class="progress-track">
          <div class="progress-fill ${buy ? "bullish" : "bearish"}" style="width:${s.progress}%;background:${buy ? "var(--bullish)" : "var(--bearish)"}"></div>
          <div class="progress-marker" style="inset-inline-start:${s.progress}%"></div>
        </div>
      </div>
      <div class="analysis-list">
        ${s.analysis.map(a => `<div class="analysis-item"><span class="muted">${a.k}</span><span style="font-weight:600;text-align:left;color:${a.tone === "bullish" ? "var(--bullish)" : a.tone === "bearish" ? "var(--bearish)" : "var(--on-surface)"}">${a.v}</span></div>`).join("")}
      </div>
      <div class="signal-actions" style="margin-top:16px">
        <button class="button-primary ${buy ? "button-bullish" : "button-bearish"}" id="sheet-alert">${ICON.bell} فعال‌سازی هشدار</button>
        <button class="button-secondary" id="sheet-save">${state.saved.has(s.id) ? "حذف از ذخیره‌ها" : "ذخیره سیگنال"}</button>
      </div>
      <p class="disclaimer">این تحلیل صرفاً اطلاع‌رسانی است و توصیه سرمایه‌گذاری نیست. پیش از معامله، مدیریت ریسک را رعایت کنید.</p>`;
    $("#sheet-backdrop").classList.add("open");
    $("#sheet").classList.add("open");
    requestAnimationFrame(() => {
      const coin = coins.find(c => c.sym === s.sym);
      window.NABZ_CHARTS.candlestick($("#sheet-chart"), coin.seed, price, { entry: s.entry, tp: s.target1, sl: s.stopLoss });
    });
    $("#sheet-close").onclick = closeSheet;
    $("#sheet-alert").onclick = () => { toggleAlert(s); closeSheet(); };
    $("#sheet-save").onclick = () => { toggleSave(s); openSheet(s); };
  }
  function closeSheet() { $("#sheet-backdrop").classList.remove("open"); $("#sheet").classList.remove("open"); }

  /* ---------- Coin detail view ---------- */
  const TF_LABEL = { "1h": "۱ ساعته", "4h": "۴ ساعته", "1d": "۱ روزه" };
  const TF_SEED = { "1h": 5, "4h": 11, "1d": 23 };
  function orderBook(price) {
    const rows = [];
    for (let i = 5; i >= 1; i--) rows.push({ side: "ask", p: price * (1 + i * 0.0006), amt: (Math.random() * 2 + 0.2), total: 0 });
    for (let i = 1; i <= 5; i++) rows.push({ side: "bid", p: price * (1 - i * 0.0006), amt: (Math.random() * 2 + 0.2), total: 0 });
    let cum = 0; rows.forEach(r => { cum += r.amt; r.total = cum; });
    const max = cum;
    return { rows, max };
  }
  function openCoin(sym) {
    state.coinSym = sym;
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-coin"));
    $$(".nav-item").forEach(n => n.classList.remove("active"));
    renderCoinDetail();
    window.scrollTo({ top: 0 });
  }
  function renderCoinDetail() {
    const c = coins.find(x => x.sym === state.coinSym);
    if (!c) return;
    const price = state.prices[c.sym], chg = state.changes[c.sym];
    const sig = signals.find(s => s.sym === c.sym);
    const { rows, max } = orderBook(price);
    const obRow = r => `
      <div class="ob-row ${r.side}">
        <span class="ob-bg" style="width:${(r.total / max) * 100}%"></span>
        <span style="color:${r.side === "ask" ? "var(--bearish)" : "var(--bullish)"}">${fmtPrice(r.p)}</span>
        <span>${r.amt.toFixed(3)}</span><span>${r.total.toFixed(3)}</span>
      </div>`;
    $("#coin-detail").innerHTML = `
      <div class="coin-hero">
        <div class="coin-id">
          <div class="coin-avatar">${c.sym.slice(0, 3)}</div>
          <div>
            <div class="label-lg mono">${c.pair}</div>
            <div class="body-sm muted">${c.name}</div>
          </div>
          ${sig ? `<span class="dir-badge ${sig.dir === "buy" ? "buy" : "sell"}" style="margin-inline-start:auto">${sig.dir === "buy" ? ICON.up : ICON.down} سیگنال ${sig.dir === "buy" ? "خرید" : "فروش"}</span>` : ""}
        </div>
        <div class="price-row">
          <span class="mono-lg price-val" data-price-for="${c.sym}">${fmtPrice(price)}</span>
          <span class="chg-pill ${chg >= 0 ? "up" : "down"}">${chg >= 0 ? ICON.up : ICON.down}<span data-chg-for="${c.sym}">${fmtChg(chg)}</span></span>
        </div>
        <div class="tf-row">
          ${Object.keys(TF_LABEL).map(tf => `<button class="tf-chip ${state.timeframe === tf ? "active" : ""}" data-tf="${tf}">${TF_LABEL[tf]}</button>`).join("")}
        </div>
        <canvas class="big-chart" id="coin-chart" style="margin-top:12px"></canvas>
      </div>
      <div class="stats-4">
        <div class="level-cell"><div class="lk">سقف ۲۴ ساعته</div><div class="lv t-up">${fmtPrice(c.high24)}</div></div>
        <div class="level-cell"><div class="lk">کف ۲۴ ساعته</div><div class="lv t-down">${fmtPrice(c.low24)}</div></div>
        <div class="level-cell"><div class="lk">حجم ۲۴ ساعته</div><div class="lv">$${c.volume}</div></div>
        <div class="level-cell"><div class="lk">تغییر ۲۴ ساعته</div><div class="lv ${chg >= 0 ? "t-up" : "t-down"}">${fmtChg(chg)}</div></div>
      </div>
      <div class="section-head"><h2 class="section-title">دفتر سفارش</h2><span class="body-sm muted">شبیه‌سازی لحظه‌ای</span></div>
      <div class="orderbook">
        <div class="ob-head"><span>قیمت</span><span>مقدار</span><span>جمع</span></div>
        ${rows.map(obRow).join("")}
      </div>
      <div class="profile-card">
        <div class="title-md" style="margin-bottom:10px">ماشین‌حساب حجم معامله (بر اساس ریسک)</div>
        <div class="form-row"><label class="form-label">سرمایه (دلار)</label><input class="form-input mono" id="calc-capital" type="number" min="0" value="1000"></div>
        <div class="form-row"><label class="form-label">ریسک هر معامله (٪)</label><input class="form-input mono" id="calc-risk" type="number" min="0" max="100" value="2"></div>
        <div class="form-row"><label class="form-label">قیمت ورود</label><input class="form-input mono" id="calc-entry" type="number" min="0" step="any" value="${price.toFixed(price < 1 ? 4 : 2)}"></div>
        <div class="form-row"><label class="form-label">حد ضرر</label><input class="form-input mono" id="calc-sl" type="number" min="0" step="any" value="${sig ? sig.stopLoss : (price * 0.97).toFixed(price < 1 ? 4 : 2)}"></div>
        <div class="calc-result" id="calc-result"></div>
      </div>
      ${sig ? `<button class="button-primary button-block" id="coin-open-signal" style="margin-bottom:12px">${ICON.chart} مشاهده تحلیل سیگنال</button>` : ""}
      <button class="button-secondary button-block" id="coin-alert" style="margin-bottom:12px">${ICON.bell} ساخت هشدار قیمت برای ${c.sym}</button>`;
    requestAnimationFrame(() => {
      window.NABZ_CHARTS.candlestick($("#coin-chart"), c.seed * TF_SEED[state.timeframe], price, sig ? { entry: sig.entry, tp: sig.target1, sl: sig.stopLoss } : null);
    });
    $$("#coin-detail [data-tf]").forEach(b => b.onclick = () => { state.timeframe = b.dataset.tf; renderCoinDetail(); });
    const calc = () => {
      const cap = parseFloat($("#calc-capital").value), risk = parseFloat($("#calc-risk").value);
      const entry = parseFloat($("#calc-entry").value), sl = parseFloat($("#calc-sl").value);
      const out = $("#calc-result");
      if (!(cap > 0 && risk > 0 && entry > 0 && sl > 0 && entry !== sl)) { out.innerHTML = `<p class="body-sm muted" style="grid-column:1/-1">مقادیر معتبر وارد کنید.</p>`; return; }
      const riskAmt = cap * risk / 100, perUnit = Math.abs(entry - sl);
      const qty = riskAmt / perUnit, posVal = qty * entry;
      out.innerHTML = `
        <div class="level-cell"><div class="lk">مقدار ریسک (دلار)</div><div class="lv">$${riskAmt.toFixed(2)}</div></div>
        <div class="level-cell"><div class="lk">حجم معامله</div><div class="lv">${qty.toFixed(qty < 1 ? 4 : 3)} ${c.sym}</div></div>
        <div class="level-cell"><div class="lk">ارزش پوزیشن</div><div class="lv">$${posVal.toFixed(2)}</div></div>
        <div class="level-cell"><div class="lk">ریسک هر واحد</div><div class="lv">$${perUnit.toFixed(price < 1 ? 4 : 2)}</div></div>`;
    };
    ["calc-capital", "calc-risk", "calc-entry", "calc-sl"].forEach(id => $("#" + id).addEventListener("input", calc));
    calc();
    const os = $("#coin-open-signal"); if (os) os.onclick = () => openSheet(sig);
    $("#coin-alert").onclick = () => { switchTab("alerts"); $("#alert-coin").value = c.sym; $("#alert-price").value = price.toFixed(price < 1 ? 4 : 2); $("#alert-price").focus(); };
  }
  $("#coin-back").addEventListener("click", () => switchTab("market"));

  /* ---------- Actions ---------- */
  function toggleSave(s) {
    if (state.saved.has(s.id)) { state.saved.delete(s.id); toast("از ذخیره‌ها حذف شد"); }
    else { state.saved.add(s.id); toast("سیگنال ذخیره شد"); }
    persist(); renderSignals(); renderSaved();
  }
  function toggleAlert(s) {
    if (state.alerts.has(s.id)) { state.alerts.delete(s.id); toast("هشدار غیرفعال شد"); }
    else { state.alerts.set(s.id, { id: s.id, sym: s.sym, pair: s.pair, dir: s.dir, target1: s.target1, on: true }); toast("هشدار فعال شد"); }
    renderSignals(); renderAlerts(); renderStats();
  }

  document.addEventListener("click", e => {
    const actBtn = e.target.closest("[data-act]");
    if (actBtn) {
      const card = actBtn.closest("[data-id]"); const s = signals.find(x => x.id === card.dataset.id);
      if (actBtn.dataset.act === "detail") openSheet(s);
      if (actBtn.dataset.act === "save") toggleSave(s);
      if (actBtn.dataset.act === "alert") toggleAlert(s);
      return;
    }
    const watch = e.target.closest("[data-watch]");
    if (watch) {
      const sym = watch.dataset.watch;
      state.watched.has(sym) ? state.watched.delete(sym) : state.watched.add(sym);
      persist(); renderMarket(); toast(state.watched.has(sym) ? "به فهرست دیده‌بانی اضافه شد" : "از فهرست دیده‌بانی حذف شد");
      return;
    }
    const mRow = e.target.closest(".market-row");
    if (mRow) { openCoin(mRow.dataset.sym); return; }
    const at = e.target.closest("[data-alert-toggle]");
    if (at) { const a = state.alerts.get(at.dataset.alertToggle); a.on = !a.on; renderAlerts(); return; }
    const ad = e.target.closest("[data-alert-del]");
    if (ad) { state.alerts.delete(ad.dataset.alertDel); renderSignals(); renderAlerts(); renderStats(); toast("هشدار حذف شد"); return; }
    const nav = e.target.closest(".nav-item");
    if (nav) { switchTab(nav.dataset.tab); return; }
    const chip = e.target.closest(".chip-action");
    if (chip) {
      $$(".chip-action").forEach(c => c.classList.remove("active"));
      chip.classList.add("active"); state.filter = chip.dataset.filter; renderSignals();
      return;
    }
  });
  $("#sheet-backdrop").addEventListener("click", closeSheet);

  function switchTab(tab) {
    state.tab = tab;
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + tab));
    $$(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.tab === tab));
    if (tab === "market") renderMarket();
    if (tab === "alerts") renderAlerts();
    if (tab === "saved") renderSaved();
    window.scrollTo({ top: 0 });
  }

  /* ---------- Search / theme / profile ---------- */
  $("#market-search").addEventListener("input", e => { state.query = e.target.value; renderMarket(); });
  function syncThemeBtn() {
    const dark = document.documentElement.dataset.theme === "dark";
    $("#theme-icon").innerHTML = dark ? ICON.sun : ICON.moon;
    $("#theme-state").textContent = dark ? "روشن" : "خاموش";
    $("#theme-switch").classList.toggle("on", dark);
  }
  function toggleTheme() {
    const dark = document.documentElement.dataset.theme === "dark";
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    persist(); syncThemeBtn();
    if (state.tab === "market") renderMarket();
    if (sheetSignal && $("#sheet").classList.contains("open")) openSheet(sheetSignal);
  }
  $("#theme-btn").addEventListener("click", toggleTheme);
  $("#theme-switch").addEventListener("click", toggleTheme);

  /* ---------- Custom price alerts ---------- */
  $("#alert-coin").innerHTML = coins.map(c => `<option value="${c.sym}">${c.pair} — ${c.name}</option>`).join("");
  $("#alert-create").addEventListener("click", () => {
    const sym = $("#alert-coin").value;
    const price = parseFloat($("#alert-price").value);
    const cond = $("#alert-cond").value;
    if (!(price > 0)) { toast("قیمت هدف معتبر وارد کنید"); return; }
    const c = coins.find(x => x.sym === sym);
    const id = "custom-" + sym + "-" + Date.now();
    state.alerts.set(id, { id, sym, pair: c.pair, dir: cond === "above" ? "buy" : "sell", target1: price, on: true, custom: true, cond });
    $("#alert-price").value = "";
    renderAlerts(); renderStats(); toast("هشدار قیمت فعال شد");
  });
  function checkAlerts() {
    state.alerts.forEach(a => {
      if (!a.on) return;
      const p = state.prices[a.sym];
      const hit = a.custom
        ? (a.cond === "above" ? p >= a.target1 : p <= a.target1)
        : (a.dir === "buy" ? p >= a.target1 : p <= a.target1);
      if (hit) {
        a.on = false;
        const msg = `هشدار رسید: ${a.pair} به ${fmtPrice(p)} رسید`;
        toast(msg);
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification("نبض‌کوین", { body: msg, icon: "assets/icons/icon-192.png" }); } catch (e) {}
        }
        renderAlerts(); renderStats();
      }
    });
  }

  /* ---------- Welcome + PWA install ---------- */
  if (!state.welcomeSeen) $("#welcome-card").style.display = "block";
  $("#welcome-dismiss").addEventListener("click", () => {
    state.welcomeSeen = true; persist(); $("#welcome-card").style.display = "none";
  });
  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferredInstall = e;
    $("#install-banner").style.display = "block";
    $("#welcome-install").style.display = "inline-flex";
  });
  async function doInstall() {
    if (!deferredInstall) { toast("از منوی کروم: «نصب برنامه» را بزنید"); return; }
    deferredInstall.prompt();
    const { outcome } = await deferredInstall.userChoice;
    if (outcome === "accepted") toast("نبض‌کوین نصب شد 🎉");
    deferredInstall = null; $("#install-banner").style.display = "none";
  }
  $("#install-btn").addEventListener("click", doInstall);
  $("#welcome-install").addEventListener("click", doInstall);
  window.addEventListener("appinstalled", () => { $("#install-banner").style.display = "none"; toast("نبض‌کوین نصب شد 🎉"); });

  /* ---------- Share + notifications ---------- */
  $("#share-btn").addEventListener("click", async () => {
    const data = { title: "نبض‌کوین", text: "تحلیل بازار و سیگنال‌های خرید و فروش ارز دیجیتال", url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(location.href); toast("لینک کپی شد"); } catch (e) { toast("اشتراک‌گذاری پشتیبانی نمی‌شود"); } }
  });
  $("#notif-switch").addEventListener("click", async e => {
    const el = e.currentTarget;
    if (!el.classList.contains("on") && "Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch (err) {}
    }
    el.classList.toggle("on");
    toast(el.classList.contains("on") ? "اعلان‌ها روشن شد" : "اعلان‌ها خاموش شد");
  });

  /* ---------- Live simulated ticker ---------- */
  setInterval(() => {
    coins.forEach(c => {
      const drift = (Math.random() - 0.48) * 0.004;
      state.prices[c.sym] = Math.max(0.0001, state.prices[c.sym] * (1 + drift));
      state.changes[c.sym] += drift * 100;
      document.querySelectorAll(`[data-price-for="${c.sym}"]`).forEach(el => {
        el.textContent = fmtPrice(state.prices[c.sym]);
        el.classList.remove("flash-up", "flash-down"); void el.offsetWidth;
        el.classList.add(drift >= 0 ? "flash-up" : "flash-down");
        setTimeout(() => el.classList.remove("flash-up", "flash-down"), 600);
      });
      document.querySelectorAll(`[data-chg-for="${c.sym}"]`).forEach(x => x.textContent = fmtChg(state.changes[c.sym]));
    });
    checkAlerts();
  }, 3000);

  /* ---------- Init ---------- */
  renderTicker(); renderSignals(); renderMarket(); renderAlerts(); renderSaved(); renderStats(); renderPerformance(); syncThemeBtn();
})();
