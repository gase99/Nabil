/* NabzCoin — Canvas charts: sparkline + candlestick (deterministic per seed) */
window.NABZ_CHARTS = (() => {
  function seeded(seed) {
    let s = seed * 9301 + 49297;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function genSeries(seed, n, base, vol) {
    const rnd = seeded(seed);
    const out = []; let p = base * (1 - vol * n / 2);
    for (let i = 0; i < n; i++) {
      const drift = (base * vol * 0.08);
      p += drift + (rnd() - 0.5) * base * vol;
      out.push(p);
    }
    out[n - 1] = base;
    return out;
  }
  function colors() {
    const dark = document.documentElement.dataset.theme === "dark";
    return {
      up: dark ? "#4ADE80" : "#15803D",
      down: dark ? "#F87171" : "#B91C1C",
      grid: dark ? "#353436" : "#E5E2E3",
      text: dark ? "#C6C6CD" : "#76777D",
      entry: dark ? "#FFBA46" : "#CA8A04",
      sl: dark ? "#F87171" : "#B91C1C",
      tp: dark ? "#4ADE80" : "#15803D",
    };
  }
  function fit(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
    const ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }
  function sparkline(canvas, seed, base, up) {
    const { ctx, w, h } = fit(canvas); const c = colors();
    const data = genSeries(seed, 28, base, 0.012);
    const min = Math.min(...data), max = Math.max(...data), pad = (max - min) * 0.15 || 1;
    const X = i => (i / (data.length - 1)) * w;
    const Y = v => h - ((v - min + pad) / (max - min + pad * 2)) * h;
    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.strokeStyle = up ? c.up : c.down; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = up ? "rgba(21,128,61,.08)" : "rgba(185,28,28,.08)"; ctx.fill();
  }
  function candlestick(canvas, seed, base, levels) {
    const { ctx, w, h } = fit(canvas); const c = colors();
    const n = 30, data = genSeries(seed + 7, n, base, 0.014);
    const candles = data.map((close, i) => {
      const open = i ? data[i - 1] : close * 0.999;
      const hi = Math.max(open, close) * (1 + Math.random() * 0.002);
      const lo = Math.min(open, close) * (1 - Math.random() * 0.002);
      return { open, close, hi, lo };
    });
    let min = Math.min(...candles.map(k => k.lo)), max = Math.max(...candles.map(k => k.hi));
    if (levels) { min = Math.min(min, levels.sl); max = Math.max(max, levels.tp); }
    const pad = (max - min) * 0.12 || 1; min -= pad; max += pad;
    const Y = v => h - ((v - min) / (max - min)) * h;
    // grid
    ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, (h / 4) * i); ctx.lineTo(w, (h / 4) * i); ctx.stroke(); }
    const step = w / n, bw = Math.max(3, step * 0.62);
    candles.forEach((k, i) => {
      const x = i * step + step / 2, up = k.close >= k.open;
      ctx.strokeStyle = up ? c.up : c.down; ctx.fillStyle = up ? c.up : c.down;
      ctx.beginPath(); ctx.moveTo(x, Y(k.hi)); ctx.lineTo(x, Y(k.lo)); ctx.stroke();
      const t = Y(Math.max(k.open, k.close)), b = Y(Math.min(k.open, k.close));
      ctx.fillRect(x - bw / 2, t, bw, Math.max(1.5, b - t));
    });
    if (levels) {
      const line = (v, col, label) => {
        ctx.strokeStyle = col; ctx.setLineDash([5, 4]); ctx.beginPath();
        ctx.moveTo(0, Y(v)); ctx.lineTo(w, Y(v)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = col; ctx.font = "10px IBM Plex Mono, monospace"; ctx.textAlign = "left";
        ctx.fillText(label, 4, Y(v) - 3);
      };
      line(levels.entry, c.entry, "ENTRY"); line(levels.tp, c.tp, "TP"); line(levels.sl, c.sl, "SL");
    }
  }
  return { sparkline, candlestick, genSeries };
})();
