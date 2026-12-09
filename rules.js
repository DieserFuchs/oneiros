// ===== OW 模擬会戦ルール (数値は仮) =====
// ここの数値を書き換えると、艦設計ページと会戦練習ページに反映されます。
// ※ 将来サイコロなどの運要素を足すときは、battle.js の step() を変更します。
const RULES = {
  // 艦の能力。base=基本艦の値、pts=1段階あたりのポイント (上げると使い、下げると戻る)
  stats: [
    { key: "hp",        label: "耐久",           short: "耐", base: 10, min: 6, max: 16, pts: 3 },
    { key: "energyMax", label: "エネルギー上限", short: "上", base: 5,  min: 3, max: 8,  pts: 2 },
    { key: "energy",    label: "初期エネルギー", short: "初", base: 1,  min: 0, max: 3,  pts: 2 },
    { key: "gain",      label: "充填量",         short: "充", base: 1,  min: 1, max: 2,  pts: 6 },
    { key: "shield",    label: "シールド回数",   short: "盾", base: 3,  min: 1, max: 5,  pts: 3 }
  ],
  shipBudget: 0,   // 艦の能力のポイント収支の上限 (0=基本艦と釣り合う範囲)
  slots: 4,        // 砲枠の数 (将来: サイズ分類ごとに変える)
  // 砲の種類。slots=使う枠、basePower/baseCost=割り振り前の値、pool=割り振れるポイント
  guns: [
    { name: "単装",   slots: 1, basePower: 1, baseCost: 2, pool: 3 },
    { name: "連装",   slots: 2, basePower: 3, baseCost: 3, pool: 4 },
    { name: "三連装", slots: 3, basePower: 5, baseCost: 4, pool: 4 },
    { name: "四連装", slots: 4, basePower: 6, baseCost: 5, pool: 5 }
  ],
  // 砲のポイント: 威力+1 に powerPts 点、消費-1 に costPts 点
  gunRule: { powerPts: 1, costPts: 2, minCost: 1, maxPower: 9 },
  notes: [
    "1ターンに撃てる砲は1門です。毎ターン両者が1つ選び、同時に適用します",
    "撃ち合った場合は、両方にダメージが入ります",
    "防がれた砲撃もエネルギーを使います",
    "攻撃されなくても、シールドは1回減ります",
    "エネルギーやシールド回数が足りない行動は「何もしない」になります (消費もありません)",
    "相手だけの耐久を0以下にしたら勝ち。両者が同時に0以下なら引き分けです"
  ]
};
