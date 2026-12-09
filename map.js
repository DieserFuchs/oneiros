(() => {
"use strict";
const NS = "http://www.w3.org/2000/svg";
const $ = id => document.getElementById(id);
const svg = $("map"), D = DATA;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// 万km → 「1億5,000万km」表記
const fmt = v => { v = Math.round(v); const o = Math.floor(v / 10000), r = v % 10000;
  return (o ? o.toLocaleString() + "億" : "") + (r || !o ? r.toLocaleString() + "万" : "") + "km"; };
// 距離の段階: 近(1億km未満) / 中(3億km未満) / 遠
// 名前が未設定の星は「無名星 ID」と表示
// 人口 (万人単位) → 「1,200万人」「1億2,000万人」
const fmtPop = v => { const o = Math.floor(v / 10000), r = Math.round((v % 10000) * 100) / 100; return (o ? o.toLocaleString() + "億" : "") + (r || !o ? r.toLocaleString() + "万" : "") + "人"; };
const dn = p => p.name || `無名星 ${p.id}`;
const isNeutral = c => !!c && (c.neutral === true || c.id === "C00");
const tier = d => d < 10000 ? 0 : d < 30000 ? 1 : 2;
const TW = [3, 2, 1.2], TA = [0.9, 0.6, 0.4];
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };

// ---- 検証 ----
const errs = [], byId = new Map(), cmap = new Map(D.countries.map(c => [c.id, c])), fmap = new Map((D.factions || []).map(f => [f.id, f]));
D.planets.forEach(p => { if (byId.has(p.id)) errs.push(`IDが重複しています: ${p.id}`); byId.set(p.id, p); });
D.countries.forEach(c => { if (c.faction && !fmap.has(c.faction)) errs.push(`${c.id}: 存在しない陣営ID「${c.faction}」`); });
const adj = new Map(D.planets.map(p => [p.id, new Set()]));
D.planets.forEach(p => {
  if (p.url && !/^https?:\/\//i.test(p.url)) errs.push(`${p.id}: urlは http:// か https:// で始めてください`);
  if (p.population != null && !(Number.isFinite(p.population) && p.population >= 0)) errs.push(`${p.id}: 人口は0以上の数にしてください`);
  if (p.spare != null && !Number.isFinite(p.spare)) errs.push(`${p.id}: 予備の数値は数にしてください`);
  if (!cmap.has(p.owner)) errs.push(`${p.id}: 存在しない国ID「${p.owner}」`);
  (p.links || []).forEach(t => {
    if (t === p.id) errs.push(`${p.id}: 自分自身に接続しています`);
    else if (!byId.has(t)) errs.push(`${p.id}: 存在しない接続先「${t}」`);
    else { adj.get(p.id).add(t); adj.get(t).add(p.id); }
  });
});
adj.forEach((s, id) => { if (s.size < 1 || s.size > 4) errs.push(`${id}: 接続数が${s.size}本です (1〜4本にしてください)`); });
if (errs.length) { const e = $("errors"); e.hidden = false; e.innerHTML = "データにエラーがあります:<ul>" + errs.map(x => `<li>${esc(x)}</li>`).join("") + "</ul>"; }

// ---- 航路 ----
const edges = [], seen = new Set();
adj.forEach((s, a) => s.forEach(b => {
  const k = [a, b].sort().join("|"); if (seen.has(k)) return; seen.add(k);
  const A = byId.get(a), B = byId.get(b); edges.push({ a: A, b: B, d: Math.hypot(A.x - B.x, A.y - B.y) });
}));

// ---- 描画 ----
const world = el("g", {}, svg), gE = el("g", {}, world), gL = el("g", {}, world), gP = el("g", {}, world);
const invs = [];
const inv = (x, y, p) => { const g = el("g", {}, p); invs.push({ g, x, y }); return g; };
edges.forEach(e => {
  const t = tier(e.d);
  e.line = el("line", { x1: e.a.x, y1: e.a.y, x2: e.b.x, y2: e.b.y, class: "edge", "stroke-width": TW[t], "stroke-opacity": TA[t], "vector-effect": "non-scaling-stroke" }, gE);
  e.lab = inv((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, gL);
  el("text", { class: "elabel", "text-anchor": "middle", dy: "-5" }, e.lab).textContent = fmt(e.d);
});
D.planets.forEach(p => {
  const g = inv(p.x, p.y, gP); g.setAttribute("class", "planet"); g.style.cursor = "pointer";
  const c = cmap.get(p.owner);
  el("circle", { r: 18, fill: "transparent" }, g);
  el("circle", { r: 14, class: "ring" }, g);
  el("circle", { r: 9, class: "core", fill: c ? c.color : "#9aa5c0" }, g);
  el("text", { class: "pname" + (p.name ? "" : " unnamed"), "text-anchor": "middle", y: 27 }, g).textContent = dn(p);
  g.addEventListener("click", ev => { ev.stopPropagation(); if (!moved) select(p.id); });
  p.g = g;
});

// ---- 表示位置 (パン・ズーム) ----
const v = { k: 1, tx: 0, ty: 0 }; let fitK = 1;
function apply() {
  world.setAttribute("transform", `translate(${v.tx} ${v.ty}) scale(${v.k})`);
  invs.forEach(i => i.g.setAttribute("transform", `translate(${i.x} ${i.y}) scale(${1 / v.k})`));
  queueStars();
}
function bounds() {
  if (!D.planets.length) return { minx: 0, miny: 0, w: 1, h: 1 };
  const xs = D.planets.map(p => p.x), ys = D.planets.map(p => p.y), minx = Math.min(...xs), miny = Math.min(...ys);
  return { minx, miny, w: Math.max(...xs) - minx, h: Math.max(...ys) - miny };
}
function fit() {
  const b = bounds(), W = svg.clientWidth, H = svg.clientHeight, pad = Math.min(90, W / 6);
  fitK = Math.min((W - 2 * pad) / (b.w || 1), (H - 2 * pad) / (b.h || 1));
  v.k = fitK; v.tx = (W - b.w * fitK) / 2 - b.minx * fitK; v.ty = (H - b.h * fitK) / 2 - b.miny * fitK; apply();
}
function zoomAt(mx, my, f) {
  const nk = Math.min(fitK * 300, Math.max(fitK * 0.3, v.k * f)), r = nk / v.k;
  v.tx = mx - (mx - v.tx) * r; v.ty = my - (my - v.ty) * r; v.k = nk; apply();
}
let drag = null, moved = false;
svg.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; moved = false; });
window.addEventListener("pointermove", e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 4) return;
  moved = true; v.tx += dx; v.ty += dy; drag = { x: e.clientX, y: e.clientY }; apply();
});
window.addEventListener("pointerup", () => { drag = null; });
svg.addEventListener("click", () => { if (!moved) select(null); });
svg.addEventListener("wheel", e => {
  e.preventDefault(); const r = svg.getBoundingClientRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
}, { passive: false });
$("fit").onclick = fit;
$("zin").onclick = () => zoomAt(svg.clientWidth / 2, svg.clientHeight / 2, 1.5);
$("zout").onclick = () => zoomAt(svg.clientWidth / 2, svg.clientHeight / 2, 1 / 1.5);

// ---- 選択・詳細パネル ----
const panel = $("panel");
function select(id) {
  D.planets.forEach(p => p.g.classList.toggle("sel", p.id === id));
  edges.forEach(e => {
    const on = !!id && (e.a.id === id || e.b.id === id);
    [e.line, e.lab].forEach(n => { n.classList.toggle("hl", on); n.classList.toggle("dim", !!id && !on); });
  });
  if (!id) { panel.innerHTML = '<p class="hint">星をクリックすると詳細が表示されます。</p>'; return; }
  const p = byId.get(id), c = cmap.get(p.owner), f = c && c.faction ? fmap.get(c.faction) : null;
  const ls = [...adj.get(id)].map(t => { const q = byId.get(t); return { q, d: Math.hypot(p.x - q.x, p.y - q.y) }; }).sort((a, b) => a.d - b.d);
  panel.innerHTML = `<h2>${esc(dn(p))}</h2>
    <p class="meta"><i class="dot" style="background:${c ? esc(c.color) : "#9aa5c0"}"></i>${c ? esc(c.name) : "所有国不明"}　ID: ${esc(p.id)}</p>
    <p class="meta">陣営: ${f ? esc(f.name) : "なし"}</p>
    ${c && c.user ? `<p class="meta">ユーザー: <a href="https://scratch.mit.edu/users/${encodeURIComponent(c.user)}/" target="_blank" rel="noopener noreferrer">${esc(c.user)}</a></p>` : ""}
    ${p.url && /^https?:\/\//i.test(p.url) ? `<p><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">設定資料を開く ↗</a></p>` : ""}
    ${p.population != null ? `<p class="meta">人口: ${fmtPop(p.population)}</p>` : ""}
    <h3>つながる航路</h3><ul>${ls.map(l => `<li><span>${esc(dn(l.q))}</span><b>${fmt(l.d)}</b></li>`).join("")}</ul>`;
  curId = id;
  if (isNeutral(c)) panel.insertAdjacentHTML("beforeend", applyBox(id));
}

// ---- 検索 (ID・名前・国名) ----
const norm = s => String(s).normalize("NFKC").toLowerCase();
const qIn = $("q"), qRes = $("qres");
function runSearch() {
  const q = norm(qIn.value.trim());
  if (!q) { qRes.hidden = true; return []; }
  const hits = D.planets.filter(p => norm(p.id + " " + dn(p) + " " + ((cmap.get(p.owner) || {}).name || "") + " " + ((cmap.get(p.owner) || {}).user || "")).includes(q)).slice(0, 8);
  qRes.innerHTML = hits.length
    ? hits.map(p => { const c = cmap.get(p.owner) || {}; return `<li><button data-id="${esc(p.id)}"><i class="dot" style="background:${esc(c.color || "#9aa5c0")}"></i>${esc(p.id)} ${esc(dn(p))}${c.name ? `<span class="hint"> (${esc(c.name)})</span>` : ""}</button></li>`; }).join("")
    : '<li class="none">見つかりません</li>';
  qRes.hidden = false; return hits;
}
function goTo(id) {
  const p = byId.get(id); if (!p) return;
  qRes.hidden = true; qIn.value = ""; select(id);
  v.k = Math.min(fitK * 300, Math.max(v.k, fitK * 2.5));
  v.tx = svg.clientWidth / 2 - p.x * v.k; v.ty = svg.clientHeight / 2 - p.y * v.k; apply();
}
qIn.addEventListener("input", runSearch);
qIn.addEventListener("keydown", e => {
  if (e.key === "Enter") { const h = runSearch(); if (h[0]) goTo(h[0].id); }
  else if (e.key === "Escape") { qIn.value = ""; qRes.hidden = true; }
});
qRes.addEventListener("click", e => { const b = e.target.closest("button"); if (b) goTo(b.dataset.id); });
document.addEventListener("click", e => { if (!e.target.closest(".search")) qRes.hidden = true; });

// ---- 申請フォーム (無所属の星) ----
let curId = null;
const settleSources = id => [...adj.get(id)].map(t => byId.get(t)).filter(q => { const c = cmap.get(q.owner); return c && !isNeutral(c); });
function applyBox(id) {
  const n = settleSources(id).length;
  return `<div class="apply"><h3>この星に申請する</h3>
    <div class="abtns"><button data-act="found">建国</button><button data-act="settle"${n ? "" : " disabled"}>入植</button></div>
    ${n ? "" : '<p class="hint">入植は、国の星と航路でつながっている星だけです。</p>'}<div id="aform"></div></div>`;
}
function openForm(mode) {
  const p = byId.get(curId), srcs = settleSources(curId);
  const user = '<label>ユーザー名<input data-f="user"></label>', sname = '<label>星の名前 (任意)<input data-f="sname"></label>';
  const body = mode === "found"
    ? '<label>国名<input data-f="country"></label>' + user + sname
    : `<label>入植元<select data-f="src">${srcs.map(q => `<option value="${esc(q.id)}">${esc(dn(q))} (${esc((cmap.get(q.owner) || {}).name || "")})</option>`).join("")}</select></label>` + user + sname;
  const link = D.applyUrl && /^https?:\/\//i.test(D.applyUrl) ? `<p><a href="${esc(D.applyUrl)}" target="_blank" rel="noopener noreferrer">申請先を開く ↗</a></p>` : "";
  $("aform").dataset.mode = mode;
  $("aform").innerHTML = body + '<textarea id="atext" readonly></textarea><div id="acnt" class="hint"></div><button data-act="copy">申請文をコピー</button>' + link;
  updateApply();
}
function updateApply() {
  const f = $("aform"); if (!f || !f.dataset.mode) return;
  // 区切り文字「/」と改行は入力から除く (申請文の形を崩さないため)
  const v = k => { const e = f.querySelector(`[data-f="${k}"]`); return e ? e.value.replace(/[\/／\r\n]+/g, " ").trim() : ""; };
  const found = f.dataset.mode === "found";
  const req = found ? [v("country"), v("user")] : [v("src"), v("user")];
  const parts = found ? ["【建国】" + curId, v("country") || "?", v("user") || "?", v("sname") || "-"]
                      : ["【入植】" + curId, v("src") || "?", v("user") || "?", v("sname") || "-"];
  const t = parts.join("/");
  $("atext").value = t;
  $("acnt").textContent = (found ? "形式: 星/国名/ユーザー名/星名" : "形式: 星/入植元/ユーザー名/星名") + `　${t.length}/500字` + (req.every(Boolean) ? "" : "　※必須項目を入れてください");
  f.querySelector('[data-act="copy"]').disabled = !req.every(Boolean);
}
panel.addEventListener("input", updateApply);
panel.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled || !curId) return;
  if (b.dataset.act !== "copy") return openForm(b.dataset.act);
  const t = $("atext").value;
  try { await navigator.clipboard.writeText(t); } catch (x) { $("atext").select(); document.execCommand("copy"); }
  b.textContent = "コピーしました"; setTimeout(() => b.textContent = "申請文をコピー", 1500);
});

// ---- PNG書き出し ----
$("png").onclick = () => {
  const W = 1600, H = 1000, pad = 130, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), FONT = '"Hiragino Sans","Yu Gothic",Meiryo,sans-serif';
  g.fillStyle = "#0b1226"; g.fillRect(0, 0, W, H);
  let s = 1234; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#fff";
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.2 + rnd() * 0.6; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.2, 1 + rnd() * 1.2); }
  g.globalAlpha = 1;
  const b = bounds(), k = Math.min((W - 2 * pad) / (b.w || 1), (H - 2 * pad) / (b.h || 1));
  const X = p => (W - b.w * k) / 2 + (p.x - b.minx) * k, Y = p => (H - b.h * k) / 2 + (p.y - b.miny) * k;
  g.textAlign = "center"; g.lineJoin = "round";
  const text = (t, x, y, col, size) => { g.font = `${size}px ${FONT}`; g.lineWidth = 5; g.strokeStyle = "#0b1226"; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  edges.forEach(e => { const t = tier(e.d); g.globalAlpha = TA[t]; g.strokeStyle = "#6f86b8"; g.lineWidth = TW[t] * 1.3;
    g.beginPath(); g.moveTo(X(e.a), Y(e.a)); g.lineTo(X(e.b), Y(e.b)); g.stroke(); });
  g.globalAlpha = 1;
  edges.forEach(e => text(fmt(e.d), (X(e.a) + X(e.b)) / 2, (Y(e.a) + Y(e.b)) / 2 - 7, "#8fa0c6", 15));
  D.planets.forEach(p => { const col = (cmap.get(p.owner) || {}).color || "#9aa5c0";
    g.beginPath(); g.arc(X(p), Y(p), 12, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = "#0b1226"; g.stroke();
    text(dn(p), X(p), Y(p) + 34, p.name ? "#dfe8ff" : "#8fa0c6", 17); });
  g.textAlign = "left"; text("オネイロス星間航路図", 30, 48, "#dfe8ff", 28);
  c.toBlob(bl => { const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "onelos-map.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
};

// ---- 星空の背景 (開くたびにランダム・ドラッグで少しずれる) ----
const sc = $("stars"), sx = sc.getContext("2d");
// 奥(f小)ほど暗くて動きが小さい。f は地図の移動量に対するずれの割合
const LAYERS = [{ f: 0.03, s: 1, a: [0.2, 0.45] }, { f: 0.07, s: 1, a: [0.3, 0.65] }, { f: 0.14, s: 1.6, a: [0.5, 0.95] }];
const REDUCE = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const STARS = Array.from({ length: 600 }, () => {
  const r = Math.random(), c = Math.random(), L = r < 0.55 ? 0 : r < 0.88 ? 1 : 2, ly = LAYERS[L];
  return { u: Math.random(), w: Math.random(), L, a: ly.a[0] + Math.random() * (ly.a[1] - ly.a[0]),
    col: c < 0.15 ? "207,224,255" : c < 0.25 ? "255,226,184" : "255,255,255" };
});
let starsQueued = false, sW = 0, sH = 0;
function sizeStars() {
  const dpr = Math.min(2, window.devicePixelRatio || 1); sW = sc.clientWidth; sH = sc.clientHeight;
  sc.width = Math.round(sW * dpr); sc.height = Math.round(sH * dpr); sx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function drawStars() {
  starsQueued = false; if (!sW || !sH) return;
  sx.clearRect(0, 0, sW, sH);
  const n = Math.min(STARS.length, Math.max(200, Math.round(sW * sH / 2500)));   // 画面の広さに比例
  for (let i = 0; i < n; i++) {
    const s = STARS[i], ly = LAYERS[s.L], f = REDUCE ? 0 : ly.f;   // 動きを減らす設定の人は固定
    let x = (s.u * sW + v.tx * f) % sW, y = (s.w * sH + v.ty * f) % sH; if (x < 0) x += sW; if (y < 0) y += sH;
    sx.fillStyle = `rgba(${s.col},${s.a})`; sx.fillRect(x, y, ly.s, ly.s);
  }
}
function queueStars() { if (!starsQueued) { starsQueued = true; requestAnimationFrame(drawStars); } }
window.addEventListener("resize", () => { sizeStars(); queueStars(); });

sizeStars(); select(null); fit();
})();
