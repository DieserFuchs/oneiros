// 艦のスペック(作成・監査・書式)。艦設計ページと会戦練習ページで共有します。
const Ship = (() => {
"use strict";
const R = RULES;
const gunType = n => R.guns.find(g => g.name === n);
const base = () => {
  const o = { name: "基本艦", guns: [{ type: "単装", power: 2, cost: 1 }, { type: "三連装", power: 7, cost: 3 }] };
  R.stats.forEach(s => o[s.key] = s.base); return o;
};
const gunPts = g => { const t = gunType(g.type); return t ? (g.power - t.basePower) * R.gunRule.powerPts + (t.baseCost - g.cost) * R.gunRule.costPts : 0; };

// 監査: errors が空なら合格
function audit(ship) {
  const e = []; let pts = 0, slots = 0;
  if (!ship.name || ship.name.length > 20) e.push("艦名は1〜20文字にしてください");
  R.stats.forEach(s => {
    const v = ship[s.key];
    if (!Number.isInteger(v) || v < s.min || v > s.max) e.push(`${s.label}は${s.min}〜${s.max}の整数にしてください`);
    else pts += (v - s.base) * s.pts;
  });
  if (pts > R.shipBudget) e.push(`艦のポイントが${pts - R.shipBudget}点超過しています (${pts} / ${R.shipBudget})`);
  if (ship.energy > ship.energyMax) e.push("初期エネルギーがエネルギー上限を超えています");
  if (!ship.guns.length) e.push("砲が1つもありません");
  ship.guns.forEach((g, i) => {
    const t = gunType(g.type), n = `砲${i + 1}`;
    if (!t) { e.push(`${n}: 砲の種類が不明です`); return; }
    slots += t.slots;
    if (!Number.isInteger(g.power) || g.power < t.basePower || g.power > R.gunRule.maxPower) e.push(`${n}(${t.name}): 威力は${t.basePower}〜${R.gunRule.maxPower}にしてください`);
    if (!Number.isInteger(g.cost) || g.cost > t.baseCost || g.cost < R.gunRule.minCost) e.push(`${n}(${t.name}): 消費は${R.gunRule.minCost}〜${t.baseCost}にしてください`);
    const p = gunPts(g); if (p > t.pool) e.push(`${n}(${t.name}): 砲のポイントが${p - t.pool}点超過しています (${p} / ${t.pool})`);
    if (g.cost > ship.energyMax) e.push(`${n}: 消費${g.cost}がエネルギー上限${ship.energyMax}を超えていて撃てません`);
  });
  if (slots > R.slots) e.push(`砲枠が${slots - R.slots}枠超過しています (${slots} / ${R.slots})`);
  return { errors: e, shipPts: pts, slots };
}

// 書式: 【艦】名前/耐10/上5/初1/充1/盾3/砲:単装(威2消1),三連装(威7消3)
const format = s => `【艦】${s.name}/` + R.stats.map(t => t.short + s[t.key]).join("/") + "/砲:" + s.guns.map(g => `${g.type}(威${g.power}消${g.cost})`).join(",");
function parse(text) {
  const e = [], ship = base(); ship.guns = [];
  const t = String(text).trim().replace(/^【艦】/, "").replace(/（/g, "(").replace(/）/g, ")").replace(/[／]/g, "/").replace(/[，、]/g, ",");
  const f = t.split("/").map(x => x.trim());
  ship.name = (f[0] || "").slice(0, 40) || "無名艦";
  const gre = new RegExp("^(" + R.guns.map(g => g.name).join("|") + ")\\(威(\\d+)消(\\d+)\\)$");
  f.slice(1).filter(Boolean).forEach(tok => {
    const m = tok.match(/^(.)(\d+)$/), st = m && R.stats.find(s => s.short === m[1]);
    if (st) { ship[st.key] = Number(m[2]); return; }
    if (tok.startsWith("砲:")) {
      tok.slice(2).split(",").map(x => x.trim()).filter(Boolean).forEach(g => {
        const q = g.match(gre); if (q) ship.guns.push({ type: q[1], power: Number(q[2]), cost: Number(q[3]) }); else e.push(`読み取れない砲: ${g}`);
      }); return;
    }
    e.push(`読み取れない項目: ${tok}`);
  });
  return { ship, errors: e };
}

// 行動の一覧: 0=何もしない(別扱い)、1=充填、2=シールド、3〜=砲1,2,...
function actions(ship) {
  return [{ id: 1, name: "充填", type: "charge", gain: ship.gain, desc: `エネルギー+${ship.gain}` },
    { id: 2, name: "シールド", type: "shield", desc: "そのターンの被害を0にする (残り回数を1使う)" },
    ...ship.guns.map((g, i) => ({ id: 3 + i, name: `砲${i + 1} ${g.type}`, type: "attack", cost: g.cost, dmg: g.power, desc: `エネルギー${g.cost}を使い、相手に${g.power}ダメージ` }))];
}
return { base, audit, format, parse, actions, gunType, gunPts };
})();
