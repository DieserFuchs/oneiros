(() => {
"use strict";
const $ = id => document.getElementById(id);
const R = RULES;
const act = id => R.actions.find(a => a.id === id) || null;
const fresh = () => ({ hp: R.hp, energy: R.energy, shield: R.shields });
const valid = (a, s) => a.type === "shield" ? s.shield > 0 : a.type === "attack" ? s.energy >= a.cost : true;

// 1ターンを計算する。ia/ib は行動の番号 (0=何もしない)。足りない行動は何もしない扱い。
function step(A, B, ia, ib) {
  const pick = (s, i) => { const a = act(i); return a && valid(a, s) ? a : null; };
  const a = pick(A, ia), b = pick(B, ib);
  const nA = { ...A }, nB = { ...B };
  for (const [s, x] of [[nA, a], [nB, b]]) {
    if (!x) continue;
    if (x.type === "charge") s.energy = Math.min(R.energyMax, s.energy + x.gain);
    else if (x.type === "attack") s.energy -= x.cost;      // 防がれても消費する
    else s.shield -= 1;                                      // 攻撃されなくても減る
  }
  const atkA = a && a.type === "attack" ? a.dmg : 0, atkB = b && b.type === "attack" ? b.dmg : 0;
  const defA = !!a && a.type === "shield", defB = !!b && b.type === "shield";
  const takenA = defA ? 0 : atkB, takenB = defB ? 0 : atkA;
  nA.hp -= takenA; nB.hp -= takenB;
  return { nA, nB, a, b, takenA, takenB, blockedA: defA && atkB > 0, blockedB: defB && atkA > 0,
    invalidA: ia > 0 && !a, invalidB: ib > 0 && !b };
}

// CPU: 自分と相手の状態だけを見て選ぶ (同時行動なので、相手の今回の選択は見ない)
function cpuPick(me, foe, level) {
  const opts = R.actions.filter(a => valid(a, me));
  if (level === "easy") return opts[Math.floor(Math.random() * opts.length)];
  const foeMax = Math.max(0, ...R.actions.filter(a => a.type === "attack" && foe.energy >= a.cost).map(a => a.dmg));
  const myMax = Math.max(0, ...opts.filter(a => a.type === "attack").map(a => a.dmg));
  const w = opts.map(a => {
    if (a.type === "charge") return me.energy >= R.energyMax ? 0.2 : 1;
    if (a.type === "attack") return 1 + a.dmg / 4 + (a.dmg >= foe.hp ? 4 : 0) + (a.dmg === myMax ? 0.5 : 0);
    let x = foeMax ? 0.4 + foeMax / 6 : 0.05;      // 相手が撃てるなら守る価値がある
    if (foeMax >= me.hp) x += 3;                    // 撃たれたら負けるなら強く守る
    return x * (0.5 + 0.5 * me.shield / R.shields); // 残り回数が少ないと控えめに
  });
  let r = Math.random() * w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; }
  return opts[opts.length - 1];
}
window.BattleEngine = { step, cpuPick, fresh };
if (!document.getElementById("cards")) return;

// ---- 画面 ----
let me, cpu, turn, over;
const pips = (n, max, on, off) => `<span class="pips">${on.repeat(n)}<span class="off">${off.repeat(Math.max(0, max - n))}</span></span>`;
function card(name, s) {
  const pct = Math.max(0, s.hp) / R.hp * 100;
  return `<section class="card"><h2>${name}</h2>
    <div class="bar"><i class="${pct <= 30 ? "low" : ""}" style="width:${pct}%"></i></div>
    <div class="row2"><span>耐久</span><b>${Math.max(0, s.hp)} / ${R.hp}</b></div>
    <div class="row2"><span>エネルギー</span>${pips(s.energy, R.energyMax, "●", "○")}</div>
    <div class="row2"><span>シールド残り</span>${pips(s.shield, R.shields, "◆", "◇")}</div></section>`;
}
function render() {
  $("cards").innerHTML = card("あなた", me) + card("CPU", cpu);
  $("acts").innerHTML = R.actions.map(a => `<button data-id="${a.id}" class="${valid(a, me) ? "" : "short"}" ${over ? "disabled" : ""} title="${valid(a, me) ? "" : "足りないので、選ぶと何もしない扱いになります"}">${a.id} ${a.name}<small>${a.desc}</small></button>`).join("")
    + `<button data-id="0" ${over ? "disabled" : ""}>0 何もしない<small>何も起きません</small></button>`;
}
function reset() {
  me = fresh(); cpu = fresh(); turn = 1; over = false;
  $("banner").hidden = true; $("log").innerHTML = ""; render();
}
function play(id) {
  if (over) return;
  const lv = $("lv").value, c = cpuPick(cpu, me, lv), r = step(me, cpu, id, c.id);
  me = r.nA; cpu = r.nB;
  const nm = x => x ? x.name : "何もしない";
  const notes = [];
  if (r.blockedB) notes.push("あなたの砲撃はCPUのシールドに防がれた");
  if (r.blockedA) notes.push("CPUの砲撃はシールドで防いだ");
  if (r.invalidA) notes.push("あなたの行動は足りないため何もしない扱い");
  const li = document.createElement("li");
  li.innerHTML = `<b>ターン${turn}</b>　あなた: ${nm(r.a)} ／ CPU: ${nm(r.b)}`
    + (r.takenA || r.takenB ? `　(あなた -${r.takenA} ／ CPU -${r.takenB})` : "")
    + (notes.length ? `<span class="sub">${notes.join("・")}</span>` : "")
    + `<span class="sub">あなた 耐久${Math.max(0, me.hp)}・EN${me.energy}・盾${me.shield} ／ CPU 耐久${Math.max(0, cpu.hp)}・EN${cpu.energy}・盾${cpu.shield}</span>`;
  $("log").prepend(li); turn++;
  if (me.hp <= 0 || cpu.hp <= 0) {
    over = true; const b = $("banner"); b.hidden = false;
    const win = cpu.hp <= 0 && me.hp > 0, lose = me.hp <= 0 && cpu.hp > 0;
    b.className = win ? "win" : lose ? "lose" : ""; b.textContent = win ? "勝ち！" : lose ? "負け…" : "引き分け";
  }
  render();
}
$("acts").onclick = e => { const b = e.target.closest("button"); if (b && !b.disabled) play(Number(b.dataset.id)); };
document.addEventListener("keydown", e => { if (e.target.tagName === "SELECT" || e.ctrlKey || e.metaKey) return; if (/^[0-4]$/.test(e.key)) play(Number(e.key)); });
$("reset").onclick = reset; $("lv").onchange = reset;
$("rulebox").innerHTML = `<p>開始時: 耐久${R.hp}、エネルギー${R.energy} (上限${R.energyMax})、シールド${R.shields}回 (1会戦で)。毎ターン両者が1つ選び、同時に適用します。</p>`
  + "<ul>" + R.actions.map(a => `<li>${a.id} ${a.name}: ${a.desc}</li>`).join("") + "</ul><ul>" + R.notes.map(n => `<li>${n}</li>`).join("") + "</ul>";
reset();
})();
