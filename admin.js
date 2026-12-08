(() => {
"use strict";
// ★ パスワードはここで変更。ブラウザ上の簡易ロックなので、誤操作よけ程度のものです。
const ADMIN_PASS = "onelos";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = v => { v = Math.round(v); const o = Math.floor(v / 10000), r = v % 10000;
  return (o ? o.toLocaleString() + "億" : "") + (r || !o ? r.toLocaleString() + "万" : "") + "km"; };
// 数字だけならScratchのプロジェクトURLに変換
const normUrl = s => { s = s.trim(); return /^\d+$/.test(s) ? `https://scratch.mit.edu/projects/${s}/` : s; };
const KEY = "onelos-map-draft", BASE = JSON.stringify(DATA);
let W = JSON.parse(BASE), sel = null, links = new Set(), pv = null;
W.applyUrl = W.applyUrl || ""; W.factions = W.factions || []; W.history = W.history || []; W.nodes = W.nodes || [];

const dn = p => p.name || `無名星 ${p.id}`;
const P = id => W.planets.find(p => p.id === id), C = id => W.countries.find(c => c.id === id);
const num = id => { const s = $(id).value.trim(); return s === "" ? NaN : Number(s); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: W })); } catch (e) {} };
const nextId = (pre, arr) => { let n = 1; const ids = new Set(arr.map(a => a.id)); while (ids.has(pre + String(n).padStart(2, "0"))) n++; return pre + String(n).padStart(2, "0"); };
function adjMap() {
  const m = new Map(W.planets.map(p => [p.id, new Set()]));
  W.planets.forEach(p => (p.links || []).forEach(t => { if (t !== p.id && m.has(t)) { m.get(p.id).add(t); m.get(t).add(p.id); } }));
  return m;
}
const neighbors = id => [...(adjMap().get(id) || [])];

function validate() {
  const e = [], seen = new Set();
  W.planets.forEach(p => { if (seen.has(p.id)) e.push(`IDが重複: ${p.id}`); seen.add(p.id); });
  W.countries.forEach(c => { if (c.faction && !W.factions.some(f => f.id === c.faction)) e.push(`${c.id}: 存在しない陣営ID「${c.faction}」`); });
  W.planets.forEach(p => {
    if (!C(p.owner)) e.push(`${p.id}: 存在しない国ID「${p.owner}」`);
    if (p.url && !/^https?:\/\//i.test(p.url)) e.push(`${p.id}: urlは http:// か https:// で始めてください`);
    (p.links || []).forEach(t => { if (t === p.id) e.push(`${p.id}: 自分自身に接続`); else if (!P(t)) e.push(`${p.id}: 存在しない接続先「${t}」`); });
  });
  adjMap().forEach((s, id) => { if (s.size < 1 || s.size > 4) e.push(`${id}: 接続数が${s.size}本 (1〜4本にしてください)`); });
  return e;
}

// ---- ログイン・タブ ----
$("gateForm").addEventListener("submit", e => {
  e.preventDefault();
  if ($("pass").value === ADMIN_PASS) { $("gate").hidden = true; $("app").hidden = false; init(); }
  else $("gateMsg").textContent = "パスワードが違います";
});
$("tabs").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("on", x === b));
  ["planets", "countries", "factions", "out"].forEach(t => $("t-" + t).hidden = t !== b.dataset.t);
  renderAll();
};

function init() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.base === BASE) {
      W = s.data; $("draft").hidden = false;
      $("draft").innerHTML = '下書きを復元しました。 <button id="drop">破棄して data.js の内容に戻す</button>';
      $("drop").onclick = () => { localStorage.removeItem(KEY); location.reload(); };
    }
  } catch (e) {}
  $("applyUrl").value = W.applyUrl; renderAll(); loadForm(null);
}

function renderAll() { renderPlanetList(); renderOwner(); renderCountries(); renderFactions(); renderErrors(); renderOut(); }
function renderErrors() {
  const e = validate(), box = $("aerrors"); box.hidden = !e.length;
  box.innerHTML = e.length ? "データに問題があります:<ul>" + e.map(x => `<li>${esc(x)}</li>`).join("") + "</ul>" : "";
}

// ---- 星 ----
const norm = t => String(t).normalize("NFKC").toLowerCase();
$("pfilter").oninput = () => renderPlanetList();
function renderPlanetList() {
  const q = norm($("pfilter").value.trim());
  $("plist").innerHTML = W.planets.filter(p => !q || norm(p.id + " " + dn(p) + " " + ((C(p.owner) || {}).name || "")).includes(q)).map(p => `<li><button data-id="${esc(p.id)}" class="${p.id === sel ? "on" : ""}"><i class="dot" style="background:${esc((C(p.owner) || {}).color || "#9aa5c0")}"></i>${esc(p.id)} ${esc(dn(p))}</button></li>`).join("");
}
$("plist").onclick = e => { const b = e.target.closest("button"); if (b) loadForm(b.dataset.id); };
$("pnew").onclick = () => loadForm(null);
function renderOwner() {
  const cur = $("fOwner").value;
  $("fOwner").innerHTML = W.countries.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
  if (cur) $("fOwner").value = cur;
}
function loadForm(id) {
  sel = id; const p = id ? P(id) : null;
  $("fId").value = p ? p.id : nextId("P", W.planets); $("fId").readOnly = !!p;
  $("fName").value = p ? p.name : ""; $("fUrl").value = p ? (p.url || "") : ""; renderOwner();
  $("fOwner").value = p ? p.owner : (W.countries[0] || {}).id || "";
  $("fX").value = p ? p.x : 0; $("fY").value = p ? p.y : 0;
  links = new Set(p ? neighbors(p.id) : []); pv = null;
  $("pdel").hidden = !p; $("fmsg").textContent = ""; $("fmsg").className = "";
  $("cRef").innerHTML = W.planets.filter(q => q.id !== id).map(q => `<option value="${esc(q.id)}">${esc(q.id)} ${esc(dn(q))}</option>`).join("");
  renderPlanetList(); renderLinks(); drawPreview();
}
function cur() { return { x: num("fX"), y: num("fY") }; }
function renderLinks() {
  const c = cur(), others = W.planets.filter(p => p.id !== sel);
  const ok = Number.isFinite(c.x) && Number.isFinite(c.y);
  const list = others.map(p => ({ p, d: ok ? dist(c, p) : 0 })).sort((a, b) => a.d - b.d);
  $("lpick").innerHTML = list.map(l => `<label><input type="checkbox" data-id="${esc(l.p.id)}"${links.has(l.p.id) ? " checked" : ""}>${esc(dn(l.p))} (${esc(l.p.id)}) ${ok ? fmt(l.d) : ""}</label>`).join("");
  const n = links.size; $("lcount").textContent = `— ${n}本` + (n < 1 || n > 4 ? " (1〜4本にしてください)" : "");
  $("lcount").className = n < 1 || n > 4 ? "bad" : "";
}
$("lpick").onchange = e => { const t = e.target; if (t.dataset.id) { t.checked ? links.add(t.dataset.id) : links.delete(t.dataset.id); renderLinks(); drawPreview(); } };
["fX", "fY"].forEach(i => $(i).oninput = () => { renderLinks(); drawPreview(); });
$("cGo").onclick = () => {
  const r = P($("cRef").value), d = num("cDist"), a = num("cAng") * Math.PI / 180;
  if (!r || !Number.isFinite(d) || !Number.isFinite(a)) return msg("基準の星・距離・角度を入れてください", true);
  $("fX").value = Math.round(r.x + d * Math.cos(a)); $("fY").value = Math.round(r.y + d * Math.sin(a));
  msg("座標に反映しました (まだ保存していません)"); renderLinks(); drawPreview();
};
function msg(t, bad) { $("fmsg").textContent = t; $("fmsg").className = bad ? "bad" : ""; }

$("psave").onclick = () => {
  const url = normUrl($("fUrl").value), id = $("fId").value.trim(), name = $("fName").value.trim(), owner = $("fOwner").value, c = cur();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return msg("IDは半角英数字で入力してください", true);
  if (!sel && P(id)) return msg("そのIDは既に使われています", true);
  if (!C(owner)) return msg("所有国を選んでください", true);
  if (url && !/^https?:\/\//i.test(url)) return msg("URLは http:// か https:// で始めてください", true);
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return msg("座標を入れてください", true);
  if (links.size < 1 || links.size > 4) return msg("接続は1〜4本にしてください", true);
  const full = [...links].filter(q => neighbors(q).filter(n => n !== id).length >= 4);
  if (full.length) return msg(`${full.join(", ")} は既に4本つながっているため接続できません`, true);
  let p = P(id);
  if (!p) { p = { id, name, x: c.x, y: c.y, owner, links: [], url: "", sizeClass: null, specialties: [] }; W.planets.push(p); }
  Object.assign(p, { name, x: c.x, y: c.y, owner, url });
  W.planets.forEach(q => { if (q.id !== id && !links.has(q.id)) q.links = (q.links || []).filter(t => t !== id); });
  p.links = [...links].filter(q => !(P(q).links || []).includes(id));
  persist(); renderAll(); loadForm(id); msg("保存しました");
};
$("pdel").onclick = () => {
  if (!sel || !confirm(`${sel} を削除します。よろしいですか?`)) return;
  W.planets = W.planets.filter(p => p.id !== sel);
  W.planets.forEach(q => q.links = (q.links || []).filter(t => t !== sel));
  persist(); renderAll(); loadForm(null);
};

// ---- 配置プレビュー (ホイールで拡大・ドラッグで移動・星クリックで接続の切り替え) ----
const VW = 960, VH = 600, view = { z: 1, tx: 0, ty: 0 };
let pvDrag = null, pvMoved = false;
const pvMap = () => ({ X: x => (pv.ox + (x - pv.a) * pv.k) * view.z + view.tx, Y: y => (pv.oy + (y - pv.d) * pv.k) * view.z + view.ty });
function drawPreview() {
  const c = cur(), ok = Number.isFinite(c.x) && Number.isFinite(c.y), pad = 40;
  if (!pv) {
    const xs = W.planets.map(p => p.x), ys = W.planets.map(p => p.y);
    const a = xs.length ? Math.min(...xs) : -1000, b = xs.length ? Math.max(...xs) : 1000, d = ys.length ? Math.min(...ys) : -1000, e = ys.length ? Math.max(...ys) : 1000;
    const mx = (b - a || 1000) * 0.12, my = (e - d || 1000) * 0.12;
    pv = { a: a - mx, b: b + mx, d: d - my, e: e + my };
  }
  if (ok) { const mx = (pv.b - pv.a) * 0.08, my = (pv.e - pv.d) * 0.08;
    if (c.x < pv.a) pv.a = c.x - mx; if (c.x > pv.b) pv.b = c.x + mx; if (c.y < pv.d) pv.d = c.y - my; if (c.y > pv.e) pv.e = c.y + my; }
  const k = Math.min((VW - 2 * pad) / (pv.b - pv.a), (VH - 2 * pad) / (pv.e - pv.d));
  Object.assign(pv, { k, ox: (VW - (pv.b - pv.a) * k) / 2, oy: (VH - (pv.e - pv.d) * k) / 2 });
  const { X, Y } = pvMap(), z = view.z; let s = "";
  const seen = new Set();
  adjMap().forEach((set, a) => set.forEach(b => {
    const key = [a, b].sort().join("|"); if (seen.has(key) || a === sel || b === sel) return; seen.add(key);
    const A = P(a), B = P(b); s += `<line x1="${X(A.x)}" y1="${Y(A.y)}" x2="${X(B.x)}" y2="${Y(B.y)}" stroke="#6f86b8" stroke-opacity=".5"/>`;
  }));
  if (ok) links.forEach(q => { const Q = P(q); if (Q) s += `<line x1="${X(c.x)}" y1="${Y(c.y)}" x2="${X(Q.x)}" y2="${Y(Q.y)}" stroke="#ffd27a" stroke-width="1.8" stroke-dasharray="6 4"/>`; });
  W.planets.forEach(p => { if (p.id === sel) return;
    const col = esc((C(p.owner) || {}).color || "#9aa5c0"), on = links.has(p.id);
    s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${on ? 9 : 7}" fill="${col}"${on ? ' stroke="#ffd27a" stroke-width="2"' : ""}/>`
      + `<text x="${X(p.x)}" y="${Y(p.y) + 21}" font-size="12" text-anchor="middle" fill="${on ? "#ffd27a" : "#8fa0c6"}">${esc(z >= 2 ? p.id + " " + dn(p) : p.id)}</text>`; });
  if (ok) { const oc = (C($("fOwner").value) || {}).color || "#9aa5c0";
    s += `<circle cx="${X(c.x)}" cy="${Y(c.y)}" r="13" fill="none" stroke="#ffd27a" stroke-width="2"/><circle cx="${X(c.x)}" cy="${Y(c.y)}" r="7" fill="${esc(oc)}"/>`
      + `<text x="${X(c.x)}" y="${Y(c.y) - 18}" font-size="12" text-anchor="middle" fill="#ffd27a">${esc($("fId").value)}</text>`; }
  $("pv").innerHTML = s;
}
const pvEl = $("pv");
const pvPt = e => { const r = pvEl.getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height }; };
function pvZoom(px, py, f) {
  const nz = Math.min(40, Math.max(0.5, view.z * f)), r = nz / view.z;
  view.tx = px - (px - view.tx) * r; view.ty = py - (py - view.ty) * r; view.z = nz; drawPreview();
}
pvEl.addEventListener("pointerdown", e => { pvDrag = { x: e.clientX, y: e.clientY }; pvMoved = false; });
window.addEventListener("pointermove", e => {
  if (!pvDrag) return; const r = pvEl.getBoundingClientRect(), dx = e.clientX - pvDrag.x, dy = e.clientY - pvDrag.y;
  if (!pvMoved && Math.hypot(dx, dy) < 4) return;
  pvMoved = true; view.tx += dx * VW / r.width; view.ty += dy * VH / r.height; pvDrag = { x: e.clientX, y: e.clientY }; drawPreview();
});
window.addEventListener("pointerup", () => { pvDrag = null; });
pvEl.addEventListener("wheel", e => { e.preventDefault(); const p = pvPt(e); pvZoom(p.x, p.y, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
$("pzin").onclick = () => pvZoom(VW / 2, VH / 2, 1.5);
$("pzout").onclick = () => pvZoom(VW / 2, VH / 2, 1 / 1.5);
$("pzfit").onclick = () => { view.z = 1; view.tx = view.ty = 0; drawPreview(); };
pvEl.onclick = e => {
  if (pvMoved || !pv) return; const p = pvPt(e), { X, Y } = pvMap();
  const hit = W.planets.filter(q => q.id !== sel).map(q => ({ q, d: Math.hypot(X(q.x) - p.x, Y(q.y) - p.y) })).sort((a, b) => a.d - b.d)[0];
  if (hit && hit.d < 14) { const id = hit.q.id; links.has(id) ? links.delete(id) : links.add(id); renderLinks(); drawPreview(); return; }
  $("fX").value = Math.round((((p.x - view.tx) / view.z) - pv.ox) / pv.k + pv.a);
  $("fY").value = Math.round((((p.y - view.ty) / view.z) - pv.oy) / pv.k + pv.d);
  renderLinks(); drawPreview();
};
$("fOwner").onchange = drawPreview;
$("fUrl").onchange = () => { $("fUrl").value = normUrl($("fUrl").value); };

// ---- 国 ----
function renderCountries() {
  const fo = v => `<option value="">なし</option>` + W.factions.map(f => `<option value="${esc(f.id)}"${f.id === v ? " selected" : ""}>${esc(f.name)}</option>`).join("");
  $("ctable").innerHTML = W.countries.map(c => `<tr data-id="${esc(c.id)}"><td>${esc(c.id)}</td><td><input data-k="name" value="${esc(c.name)}"></td><td><input data-k="color" type="color" value="${esc(c.color)}"></td><td><select data-k="faction">${fo(c.faction)}</select></td><td><button data-del>削除</button></td></tr>`).join("");
}
$("ctable").addEventListener("input", rowEdit(C));
$("ctable").addEventListener("change", rowEdit(C));
$("ctable").onclick = e => {
  const del = e.target.closest("[data-del]"); if (!del) return; const id = del.closest("tr").dataset.id;
  if (W.planets.some(p => p.owner === id)) return alert("この国を所有する星があるため削除できません");
  W.countries = W.countries.filter(c => c.id !== id); persist(); renderAll();
};
$("cnew").onclick = () => { W.countries.push({ id: nextId("C", W.countries), name: "新しい国", color: "#4aa3ff", faction: null }); persist(); renderAll(); };
function rowEdit(find) {
  return e => { const k = e.target.dataset.k; if (!k) return; const o = find(e.target.closest("tr").dataset.id);
    o[k] = k === "faction" && !e.target.value ? null : e.target.value;
    persist(); renderPlanetList(); renderErrors(); renderOut(); };
}

// ---- 陣営 ----
const F = id => W.factions.find(f => f.id === id);
function renderFactions() {
  $("ftable").innerHTML = W.factions.map(f => `<tr data-id="${esc(f.id)}"><td>${esc(f.id)}</td><td><input data-k="name" value="${esc(f.name)}"></td><td><button data-del>削除</button></td></tr>`).join("");
}
$("ftable").addEventListener("input", rowEdit(F));
$("ftable").onclick = e => {
  const del = e.target.closest("[data-del]"); if (!del) return; const id = del.closest("tr").dataset.id;
  if (W.countries.some(c => c.faction === id)) return alert("この陣営に属する国があるため削除できません");
  W.factions = W.factions.filter(f => f.id !== id); persist(); renderAll();
};
$("fnew").onclick = () => { W.factions.push({ id: nextId("F", W.factions), name: "新しい陣営" }); persist(); renderAll(); };

// ---- 出力 ----
function gen() {
  const j = JSON.stringify, arr = (a, ind) => a.length ? "[\n" + a.map(x => "    " + j(x)).join(",\n") + "\n  ]" : "[]";
  return `// ===== 星間航路図データ =====
// 管理画面 (admin.html) で編集して出力できます。手で書き換えてもOKです。
// 座標 x,y は「万km」単位 (1億5千万km = 15000)。距離は座標から自動計算されます。
// links は片側に書けば双方向になります。各星は接続が 1〜4 本必要です。
// specialties / sizeClass / nodes は将来用の空欄です (今は表示しません)。
const DATA = {
  "version": ${j(W.version || 1)},
  "unit": "万km",
  "applyUrl": ${j(W.applyUrl || "")},
  "history": ${arr(W.history)},
  "factions": ${arr(W.factions)},
  "countries": ${arr(W.countries)},
  "planets": ${arr(W.planets)},
  "nodes": ${arr(W.nodes)}
};
`;
}
function renderOut() { $("odata").value = gen(); }
function commitMemo() {
  const m = $("memo").value.trim(); if (!m) return;
  const d = new Date(), z = n => String(n).padStart(2, "0");
  W.history.push(`${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}: ${m}`);
  $("memo").value = ""; persist(); renderOut();
}
$("applyUrl").value = W.applyUrl;
$("applyUrl").onchange = () => { W.applyUrl = normUrl($("applyUrl").value); $("applyUrl").value = W.applyUrl; persist(); renderOut(); };
$("ocopy").onclick = async () => {
  commitMemo(); const t = $("odata").value;
  try { await navigator.clipboard.writeText(t); $("ocopy").textContent = "コピーしました"; }
  catch (e) { $("odata").select(); document.execCommand("copy"); $("ocopy").textContent = "コピーしました"; }
  setTimeout(() => $("ocopy").textContent = "コピー", 1500);
};
$("odl").onclick = () => {
  commitMemo(); const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("odata").value], { type: "text/javascript" })); a.download = "data.js"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
})();
