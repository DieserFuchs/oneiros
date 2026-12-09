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
// 星のデータの形を揃える (新しい欄が無い古いデータにも、population / spare を補う)
const nn = v => v === undefined ? null : v;
const canon = p => {
  const o = { id: p.id, name: p.name, x: p.x, y: p.y, owner: p.owner, links: p.links || [], url: p.url || "",
    population: nn(p.population), spare: nn(p.spare), sizeClass: nn(p.sizeClass), specialties: p.specialties || [] };
  for (const k in p) if (!(k in o)) o[k] = p[k];
  return o;
};
W.planets = W.planets.map(canon);
const CLEAN = JSON.stringify(W);   // 公開中の data.js の内容 (未公開の変更の判定に使う)
const BASEP = new Map(JSON.parse(CLEAN).planets.map(p => [p.id, JSON.stringify(p)]));
const changed = p => BASEP.get(p.id) !== JSON.stringify(p);
const isNeutral = c => !!c && (c.neutral === true || c.id === "C00");
const dirty = () => JSON.stringify(W) !== CLEAN;
function showDirty() {
  const d = dirty(), b = $("dirty");
  b.textContent = d ? "● 未公開の変更あり (出力→アップロードで公開)" : "✓ 公開中の data.js と同じ";
  b.className = "badge " + (d ? "warn" : "ok");
}
// 未公開の変更があるまま閉じようとしたら、ブラウザの確認を出す
window.addEventListener("beforeunload", e => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } });

const dn = p => p.name || `無名星 ${p.id}`;
const P = id => W.planets.find(p => p.id === id), C = id => W.countries.find(c => c.id === id);
const numOrNull = id => { const t = $(id).value.trim(); return t === "" ? null : Number(t); };
const num = id => { const s = $(id).value.trim(); return s === "" ? NaN : Number(s); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ base: BASE, data: W })); } catch (e) {} showDirty(); };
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
    if (p.population != null && !(Number.isFinite(p.population) && p.population >= 0)) e.push(`${p.id}: 人口は0以上の数にしてください`);
    if (p.spare != null && !Number.isFinite(p.spare)) e.push(`${p.id}: 予備の数値は数にしてください`);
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
      W = s.data; W.planets = W.planets.map(canon); $("draft").hidden = false;
      $("draft").innerHTML = '下書きを復元しました。 <button id="drop">破棄して data.js の内容に戻す</button>';
      $("drop").onclick = () => { localStorage.removeItem(KEY); location.reload(); };
    } else if (s) {
      // data.js が更新されていた。内容が同じなら捨てる。違うなら退避して知らせる (黙って消さない)
      if (JSON.stringify(s.data) !== CLEAN) localStorage.setItem(KEY + "-old", JSON.stringify(s));
      localStorage.removeItem(KEY);
    }
    const old = JSON.parse(localStorage.getItem(KEY + "-old"));
    if (old) {
      const box = $("olddraft"); box.hidden = false;
      box.innerHTML = '以前の下書きが残っています (data.js が更新されたため、今回は読み込んでいません)。 <button id="oldDl">下書きをダウンロード</button> <button id="oldDrop">破棄</button>';
      $("oldDl").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(old.data, null, 2)], { type: "application/json" })); a.download = "draft-old.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
      $("oldDrop").onclick = () => { if (confirm("以前の下書きを破棄します。よろしいですか?")) { localStorage.removeItem(KEY + "-old"); box.hidden = true; } };
    }
  } catch (e) {}
  $("applyUrl").value = W.applyUrl; showDirty(); renderAll(); loadForm(null);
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
  $("plist").innerHTML = W.planets.filter(p => !q || norm(p.id + " " + dn(p) + " " + ((C(p.owner) || {}).name || "")).includes(q)).map(p => `<li><button data-id="${esc(p.id)}" class="${p.id === sel ? "on" : ""}"><i class="dot" style="background:${esc((C(p.owner) || {}).color || "#9aa5c0")}"></i>${changed(p) ? "● " : ""}${esc(p.id)} ${esc(dn(p))}</button></li>`).join("");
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
  $("fName").value = p ? p.name : ""; $("fUrl").value = p ? (p.url || "") : ""; $("fPop").value = p && p.population != null ? p.population : ""; $("fSpare").value = p && p.spare != null ? p.spare : ""; renderOwner();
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
  const pop = numOrNull("fPop"), spare = numOrNull("fSpare");
  if ((pop !== null && !(Number.isFinite(pop) && pop >= 0)) || (spare !== null && !Number.isFinite(spare))) return msg("人口は0以上の数、予備は数で入れてください", true);
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return msg("座標を入れてください", true);
  if (links.size < 1 || links.size > 4) return msg("接続は1〜4本にしてください", true);
  const full = [...links].filter(q => neighbors(q).filter(n => n !== id).length >= 4);
  if (full.length) return msg(`${full.join(", ")} は既に4本つながっているため接続できません`, true);
  let p = P(id);
  if (!p) { p = { id, name, x: c.x, y: c.y, owner, links: [], url: "", population: null, spare: null, sizeClass: null, specialties: [] }; W.planets.push(p); }
  Object.assign(p, { name, x: c.x, y: c.y, owner, url, population: pop, spare });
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
      + (changed(p) ? `<circle cx="${X(p.x) + 9}" cy="${Y(p.y) - 9}" r="3.5" fill="#ffd27a"/>` : "")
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
  $("ctable").innerHTML = W.countries.map(c => `<tr data-id="${esc(c.id)}"><td>${esc(c.id)}</td><td><input data-k="name" value="${esc(c.name)}"></td><td><input data-k="color" type="color" value="${esc(c.color)}"></td><td><select data-k="faction">${fo(c.faction)}</select></td><td><input data-k="user" value="${esc(c.user || "")}" size="12"></td><td><button data-del>削除</button></td></tr>`).join("");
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

// ---- 申請文の取り込み ----
const COLORS = ["#4aa3ff", "#5fd38d", "#ff7a6b", "#ffc857", "#b48cff", "#4fd1c5", "#ff8fc7", "#9ccc65", "#ff9f43", "#7aa2ff", "#e0e060", "#d0d0ff"];
function importOne(line, done) {
  const ng = msg => ({ ng: true, line, msg });
  const m = line.match(/^【(建国|入植)】(.+)$/);
  if (!m) return ng("形式が違います (【建国】か【入植】で始めてください)");
  const kind = m[1], f = m[2].split("/").map(x => x.trim());
  if (f.length !== 4) return ng(`項目が${f.length}つです (星/${kind === "建国" ? "国名" : "入植元"}/ユーザー名/星の名前 の4つ)`);
  const [sid, a, user, sn] = f, sname = sn === "-" ? "" : sn;
  if (!a || a === "?" || !user || user === "?") return ng("未入力の項目 (?) があります");
  const p = P(sid); if (!p) return ng(`星 ${sid} が見つかりません`);
  const oc = C(p.owner); if (!isNeutral(oc)) return ng(`${sid} は既に ${oc ? oc.name : p.owner} が所有しています`);
  const warn = []; let owner;
  if (kind === "建国") {
    if (W.countries.some(c => c.name === a)) return ng(`同名の国「${a}」があります`);
    const used = new Set(W.countries.map(c => String(c.color).toLowerCase()));
    const id = nextId("C", W.countries);
    W.countries.push({ id, name: a, color: COLORS.find(x => !used.has(x)) || "#cccccc", faction: null, user });
    owner = C(id);
  } else {
    const s = P(a); if (!s) return ng(`入植元 ${a} が見つかりません`);
    const sc = C(s.owner); if (isNeutral(sc)) return ng(`入植元 ${a} は無所属です (国の星を指定してください)`);
    if (!neighbors(sid).includes(a)) return ng(`${a} は ${sid} と航路でつながっていません`);
    if (sc.user && sc.user.toLowerCase() !== user.toLowerCase()) warn.push(`ユーザー名が ${sc.name} の登録 (${sc.user}) と違います`);
    owner = sc;
  }
  p.owner = owner.id; if (sname) p.name = sname;
  done.push(`${kind}${sid}(${user})`);
  return { line, msg: `${sid} → ${owner.name}${sname ? `、名前: ${sname}` : ""}`, warn };
}
function importLines(apply) {
  const snap = JSON.stringify(W), done = [];
  const lines = $("impText").value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const res = lines.map(l => importOne(l, done));
  if (!apply) W = JSON.parse(snap);   // 確認だけのときは元に戻す
  else if (done.length) {
    persist(); renderAll(); loadForm(sel && P(sel) ? sel : null);
    const mm = $("memo"); mm.value = (mm.value ? mm.value + " / " : "") + done.join(" / ");
    $("impText").value = res.filter(r => r.ng).map(r => r.line).join("\n");   // エラーの行だけ残す
  }
  $("impRes").innerHTML = res.map(r => `<li class="${r.ng ? "ng" : r.warn.length ? "warn" : "ok"}">${r.ng ? "✗" : r.warn.length ? "⚠" : "✓"} <code>${esc(r.line)}</code><br>${esc(r.msg)}${(r.warn || []).map(w => "<br>⚠ " + esc(w)).join("")}</li>`).join("");
  const ok = res.filter(r => !r.ng).length;
  $("impSum").textContent = !res.length ? "" : apply ? `${ok}件を反映しました` + (res.length > ok ? ` / ${res.length - ok}件はエラーのため残してあります` : "") : `${ok}件反映できます` + (res.length > ok ? ` / ${res.length - ok}件はエラー` : "");
}
$("impCheck").onclick = () => importLines(false);
$("impApply").onclick = () => importLines(true);

// ---- 出力 ----
function gen() {
  const j = JSON.stringify, arr = (a, ind) => a.length ? "[\n" + a.map(x => "    " + j(x)).join(",\n") + "\n  ]" : "[]";
  return `// ===== 星間航路図データ =====
// 管理画面 (admin.html) で編集して出力できます。手で書き換えてもOKです。
// 座標 x,y は「万km」単位 (1億5千万km = 15000)。距離は座標から自動計算されます。
// links は片側に書けば双方向になります。各星は接続が 1〜4 本必要です。
// population=人口(万人)。空は null。spare=予備の数値(今は使いません)。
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
