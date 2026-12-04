import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../character/skills/chiori.js", import.meta.url), "utf8");
const a = { suit: "spade", name: "sha" }, b = { suit: "spade" }, c = { suit: "heart" };
let hand = [a, c], special = [], enemies = [];
let dying = false;
const player = { hp: 4, isDying: () => dying, getCards: zone => zone === "h" ? hand : special, canUse: () => true };
const get = { suit: card => card.suit, tag: (card, tag) => card[tag] || 0,
  attitude: () => -5, damageEffect: () => 1 };
const game = { hasPlayer: fn => enemies.some(fn) };
const skills = new Function("game", "get", "ui", source.replace(/^import .*;\r?\n/gm, "")
  .replace("export default", "return"))(game, get, {});
const order = card => skills.sst_yuxiu.mod.aiOrder(player, card, 6);
assert.equal(order(a), -1, "首回合保留尚缺花色");
hand = [a, b, c]; assert.notEqual(order(a), -1, "重复花色可用");
hand = [a, c]; assert.equal(order(a), -1, "操作后重新评估");
special = [{ suit: "spade", hasGaintag: () => true }];
assert.notEqual(order(a), -1, "已有同花色袖无需再留");
assert.equal(order(special[0]), 8, "优先用袖补牌");
special = []; assert.equal(order({ name: "sha", cards: [a, c] }), -1, "多素材转化保留花色");
assert.notEqual(order({ cards: [a], draw: 2 }), -1, "补牌可继续");
for (const hp of [1, 2]) {
  player.hp = hp;
  const tao = { name: "tao", suit: "heart", recover: 1 };
  const jiu = { name: "jiu", suit: "club", recover: 0.1 };
  const shan = { name: "shan", suit: "diamond" };
  hand = [a, tao, jiu, shan];
  for (const card of hand) assert.equal(order(card), -1, "四种花色均留作袖，包括桃酒");
  dying = true; assert.notEqual(order(tao), -1, "真正濒死允许自救"); dying = false;
  let score;
  player.chooseCard = () => ({ set(key, value) { if (key === "ai") score = value; return this; },
    async forResult() { return { bool: false }; } });
  get.value = card => card === tao ? 12 : 5;
  await skills.sst_yuxiu.cost({}, {}, player);
  for (const card of hand) assert(score(card) > 0, "高价值桃也愿意放袖");
}
hand = [a, c];
const enemy = { hp: 1, isIn: () => true, countCards: () => 0 };
enemies = [enemy]; assert.notEqual(order(a), -1, "可信斩杀放行");
assert.equal(skills.sst_yuxiu.ai.effect.player_use(a, player, enemy), undefined);
enemy.hujia = 1; assert.equal(order(a), -1, "护甲阻止斩杀推断");
assert.equal(skills.sst_yuxiu.ai.effect.player_use(a, player, enemy), "zeroplayertarget");
console.log("PASS: 千织留袖花色、状态重评、多素材、补牌、自救与斩杀边界（模拟）");
