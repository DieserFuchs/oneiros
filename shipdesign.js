(() => {
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const R = RULES;
let S = Ship.base();
const sign = n => (n > 0 ? "+" : "") + n;

function render() {
  const a = Ship.audit(S);
  $("shipPts").innerHTML = `<span class="${a.shipPts > R.shipBudget ? "over" : "good"}">ポイント収支 ${sign(a.shipPts)} / 上限 ${R.shipBudget}</span>`;
  $("stats").innerHTML = R.stats.map(t => {
    const v = S[t.key];
    return `<div class="srow"><span class="sl">${t.label}</span>
      <button data-st="${t.key}" data-d="-1" ${v <= t.min ? "disabled" : ""}>−</button><b>${v}</b>
      <button data-st="${t.key}" data-d="1" ${v >= t.max ? "disabled" : ""}>＋</button>
      <span class="sub">基本${t.base}・${t.min}〜${t.max}・1段階${t.pts}点 (現在 ${sign((v - t.base) * t.pts)}点)</span></div>`;
  }).join("");
  $("guns").innerHTML = S.guns.map((g, i) => {
    const t = Ship.gunType(g.type), p = Ship.gunPts(g);
    const typeSel = R.guns.map(x => `<option value="${x.name}"${x.name === g.type ? " selected" : ""}>${x.name} (${x.slots}枠)</option>`).join("");
    return `<div class="gcard"><b>砲${i + 1}</b><select data-g="${i}" data-f="type">${typeSel}</select>
      <span class="g">威力 <button data-g="${i}" data-f="power" data-d="-1" ${g.power <= t.basePower ? "disabled" : ""}>−</button><b>${g.power}</b>
        <button data-g="${i}" data-f="power" data-d="1" ${g.power >= R.gunRule.maxPower || p + R.gunRule.powerPts > t.pool ? "disabled" : ""}>＋</button></span>
      <span class="g">消費 <button data-g="${i}" data-f="cost" data-d="-1" ${g.cost <= R.gunRule.minCost || p + R.gunRule.costPts > t.pool ? "disabled" : ""}>−</button><b>${g.cost}</b>
        <button data-g="${i}" data-f="cost" data-d="1" ${g.cost >= t.baseCost ? "disabled" : ""}>＋</button></span>
      <span class="pp sub ${p > t.pool ? "over" : ""}">砲ポイント ${p} / ${t.pool}</span>
      <button data-g="${i}" data-f="del">削除</button></div>`;
  }).join("") || '<p class="hint">砲がありません。追加してください。</p>';
  $("slotInfo").innerHTML = `<span class="${a.slots > R.slots ? "over" : ""}">砲枠 ${a.slots} / ${R.slots}</span>`;
  const left = R.slots - a.slots;
  $("addType").innerHTML = R.guns.map(x => `<option value="${x.name}">${x.name} (${x.slots}枠)</option>`).join("");
  $("addGun").disabled = left < 1;
  $("audit").innerHTML = a.errors.length ? `<span class="over">✗ 監査に通りません</span><ul>${a.errors.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : '<span class="good">✓ 監査OK</span>';
  $("toBattle").disabled = !!a.errors.length;
  if (document.activeElement !== $("spec")) $("spec").value = Ship.format(S);
}

$("stats").onclick = e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  S[b.dataset.st] += Number(b.dataset.d); render();
};
$("guns").onclick = e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const i = Number(b.dataset.g), g = S.guns[i];
  if (b.dataset.f === "del") S.guns.splice(i, 1); else g[b.dataset.f] += Number(b.dataset.d);
  render();
};
$("guns").onchange = e => {
  const s = e.target.closest("select"); if (!s) return;
  const t = Ship.gunType(s.value), i = Number(s.dataset.g);
  S.guns[i] = { type: t.name, power: t.basePower, cost: t.baseCost }; render();   // 種類を変えたら割り振りは初期化
};
$("addGun").onclick = () => { const t = Ship.gunType($("addType").value); S.guns.push({ type: t.name, power: t.basePower, cost: t.baseCost }); render(); };
$("sname").oninput = () => { S.name = $("sname").value.replace(/[\/／\r\n]/g, " "); render(); };
$("toBase").onclick = () => { S = Ship.base(); $("sname").value = S.name; $("loadMsg").textContent = ""; render(); };
$("load").onclick = () => {
  const r = Ship.parse($("spec").value);
  $("loadMsg").textContent = r.errors.join(" / "); if (r.errors.length) return;
  S = r.ship; $("sname").value = S.name; $("spec").blur(); render();
};
$("copy").onclick = async () => {
  const t = Ship.format(S);
  try { await navigator.clipboard.writeText(t); } catch (x) { $("spec").select(); document.execCommand("copy"); }
  $("copy").textContent = "コピーしました"; setTimeout(() => $("copy").textContent = "コピー", 1500);
};
$("toBattle").onclick = () => { location.href = "battle.html#ship=" + encodeURIComponent(Ship.format(S)); };

$("sname").value = S.name; render();
})();
