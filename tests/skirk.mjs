import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// 隔离技能逻辑检查，不替代游戏引擎中的完整对局验证。
const source = readFileSync(new URL("../character/skills/skirk.js", import.meta.url), "utf8")
  .replace(/^import .*;\r?\n/, "").replace("export default", "globalThis.skills =");
const status = {};
const context = {
  _status: status,
  lib: {
    filter: { cardEnabled: () => true },
    skill: { fengyin: { skillBlocker: skill => skill === "ordinary" } },
  },
  game: { checkMod: () => "unchanged" },
  get: {},
};
vm.runInNewContext(source, context);
const skills = context.skills;
// Keep the local engine's required-tag behavior: getExpansions() is not all cards.
const nativePlayer = readFileSync(new URL("../../../noname/library/element/player.js", import.meta.url), "utf8");
const nativeCard = readFileSync(new URL("../../../noname/library/element/card.js", import.meta.url), "utf8");
const getExpansions = new Function(`return ({${nativePlayer.match(/  getExpansions\(tag\) \{[\s\S]*?\n  \}/)[0]}}).getExpansions;`)();
const hasGaintag = new Function(`return ({${nativeCard.match(/  hasGaintag\(tag\) \{[\s\S]*?\n  \}/)[0]}}).hasGaintag;`)();
const card = id => ({id, gaintag:[], hasGaintag});
const ancestor = (parent, predicate) => {
  while (parent) {
    if (typeof predicate === "function" ? predicate(parent) : parent.name === predicate) return parent;
    parent = parent.parent;
  }
};
const evt = (name, parent, cards = []) => ({
  name, parent, cards,
  getParent(predicate) { return ancestor(this.parent, predicate); },
  getg() { return cards; },
});
const player = {
  storage: {}, history: [], hand: [],
  getHistory(type, filter) { return this.history.filter(filter); },
  getCards() { return this.hand; },
  hasUseTarget() { return false; },
};
const phase = evt("phaseDraw");
const first = evt("gain", phase, [{}]);
player.history.push(first);
assert.equal(skills.sst_jianliu.filter(first, player), true);
await skills.sst_jianliu.content({}, first, player);
assert.equal(skills.sst_jianliu.filter(first, player), false, "同一获牌事件不能重复触发");
const second = evt("gain", phase, [{}]);
player.history.push(second);
assert.equal(skills.sst_jianliu.filter(second, player), false, "没有可用牌也消耗首次机会");
const otherPhase = evt("phaseUse");
const nextGain = evt("gain", otherPhase, [{}]);
player.history.push(nextGain);
assert.equal(skills.sst_jianliu.filter(nextGain, player), true, "换阶段后重新获得机会");
const asyncPhase = evt("phaseDiscard");
const asyncGain = evt("loseAsync", asyncPhase, [{}]);
player.history.push(evt("gain", asyncGain, asyncGain.cards));
assert.equal(skills.sst_jianliu.filter(asyncGain, player), true, "支持异步获牌");
assert.equal(skills.sst_jianliu.filter(evt("gain", undefined, [{}]), player), false, "游戏初始发牌不属于阶段");
player.storage.sst_xingmie = true;
status.currentPhase = {};
assert.equal(skills.sst_jianliu.filter(nextGain, player), false, "极灭后回合外不能发动");
status.currentPhase = player;
assert.equal(skills.sst_jianliu.filter(nextGain, player), true);

const usePhase = evt("phaseUse");
const material = { name: "sha", nature: "fire" };
const useGain = evt("gain", usePhase, [material]);
const attacker = {
  ...player, storage: {}, history: [useGain], hand: [material],
  hasUseTarget(card, distance, checkCount) {
    assert.equal(card.name, "sha");
    assert.equal(card.nature, undefined, "属性杀素材转换为普通杀");
    assert.equal(distance, false);
    assert.equal(checkCount, true, "选牌时检查使用次数");
    return true;
  },
  chooseToUse(params) {
    assert.equal(params.addCount, false, "剑流不占用正常出杀额度");
    assert.equal(params.sst_jianliu_cards[0], material);
    assert.equal(params.norestore, true, "取消时不退回额外选择界面");
    status.event = params;
    const backup = skills.sst_jianliu.subSkill.backup;
    assert.equal(backup.position, "h");
    assert.equal(backup.selectCard, 1);
    assert.equal(backup.viewAs.name, "sha");
    assert.equal(backup.viewAs.nature, undefined);
    assert.equal(backup.filterCard(material, this), true);
    assert.equal(backup.filterCard({}, this), false, "仅本次获牌可转化");
    assert.equal(skills.sst_jianliu.mod.targetInRange(backup.viewAs), true);
    assert.equal(skills.sst_jianliu.mod.cardUsable(backup.viewAs), Infinity, "正常次数耗尽仍可使用剑流杀");
    assert.equal(skills.sst_jianliu.mod.cardUsable({ name: "sha" }), undefined, "普通杀仍遵守正常次数");
    calls.push("sword");
    return {
      backup(skill) { assert.equal(skill, "sst_jianliu_backup"); },
      then(resolve) { resolve({ bool: true }); },
    };
  },
};

const calls = [];
await skills.sst_jianliu.content({}, useGain, attacker);
assert.equal(calls.pop(), "sword");
await skills.sst_xingmie.content({}, {}, {
  storage: {},
  awakenSkill() { calls.push("awaken"); },
  syncStorage() {},
  addSkill(skill) { calls.push(skill); },
  async draw(num) { assert.equal(num, 2); calls.push("draw"); },
});
assert.deepEqual(calls, ["awaken", "sst_xingmie_buff", "draw"], "先加伤后摸牌");
const damage = { card: { name: "sha" }, num: 1 };
assert.equal(skills.sst_xingmie_buff.filter(damage), true);
await skills.sst_xingmie_buff.content({}, damage);
assert.equal(damage.num, 2);
assert.equal(skills.sst_xingmie_buff.filter({ card: { name: "juedou" } }), false);

let expansions = [], sealed = [];
const target = {
  storage: {},
  isIn: () => true, countCards: () => 2,
  getCards(position, filter) {
    const cards = position === "x" ? expansions : hand;
    return filter ? cards.filter(filter) : cards.slice();
  },
  addSkill(skill) { assert.equal(skill, "sst_guiji_store"); },
  addTempSkill(skill, expiry) {
    assert.equal(skill, "sst_guiji_silenced");
    assert.equal(expiry.global, "phaseAfter");
  },
  getExpansions,
  async addToExpansion(params) {
    assert.equal(params.visible, false);
    assert.equal(params.gaintag[0], "sst_guiji_store");
    for (const card of params.cards) card.gaintag.push(...params.gaintag);
    sealed.push(...params.cards); expansions.push(...params.cards);
    hand = hand.filter(c => !params.cards.includes(c));
  },
  async gain(cards) {
    calls.push("return"); hand.push(...cards);
    expansions = expansions.filter(c => !cards.includes(c));
    sealed = sealed.filter(c => !cards.includes(c));
  },
  async loseToDiscardpile(cards) {
    calls.push("discard");
    assert.ok(cards.every(c => c.hasGaintag("sst_guiji_store")), "不能弃置其他技能放置的牌");
    expansions = expansions.filter(c => !cards.includes(c));
    sealed = sealed.filter(c => !cards.includes(c));
  },
  removeSkill() {},
};
let hand = [card(1),card(2)];
const owner = { ...player, storage:{}, choosePlayerCard(t, position, forced) {
  assert.equal(t,target);assert.equal(position,"hej");assert.equal(forced,true);
  return {set(){return this},async forResult(){return {cards:[hand[0]]}}};
}};
const voiceCalls = [];
context.game.trySkillAudio = (id, who) => { voiceCalls.push([id, who]); };
const designated = {target,card:{name:"sha"}};
assert.equal(skills.sst_guiji.forced,true);
assert.equal(skills.sst_guiji.locked,false);
assert.equal(skills.sst_guiji.filter(designated,owner),true);
assert.equal(skills.sst_guiji.filter({...designated,card:{name:"juedou"}},owner),false);
await skills.sst_guiji.content({},designated,owner);
await skills.sst_guiji.content({},designated,owner);
assert.equal(voiceCalls.length,0,"盖牌不播音");
assert.equal(expansions.length,2,"每次指定目标立即扣一张牌");
assert.equal(target.getExpansions().length,0,"原生 getExpansions 不传标签不会返回全部扩展牌");
assert.equal(target.getExpansions("sst_guiji_store").length,2);
const store=skills.sst_guiji_store;
assert.equal(store.filter({name:"damage",num:0},target),false);
assert.equal(store.filter({name:"damage",num:1},target),true);
const otherDamaged = card("other-expansion-damaged");
expansions.push(otherDamaged);
await store.content({}, {name:"damage",num:1},target);
assert.equal(voiceCalls.length,1);
assert.equal(voiceCalls[0][0],"sst_guiji_capture");
assert.equal(voiceCalls[0][1],owner);
assert.equal(calls.pop(),"discard","任何来源伤害弃置扣牌");
assert.deepEqual(expansions,[otherDamaged],"受到伤害后保留其他技能的扩展牌");
assert.equal(store.filter({name:"phase"},target),false,"已弃置的牌不能返还");
hand=[card(3)];
await skills.sst_guiji.content({},designated,owner);
const otherReturned = card("other-expansion");
expansions.push(otherReturned);
await store.content({}, {name:"phase"},target);
assert.equal(calls.pop(),"return");
assert.equal(voiceCalls.length,1,"回合结束返还不播音");
assert.equal(hand.length,1,"回合结束只取得归寂放置的牌");
assert.deepEqual(expansions,[otherDamaged,otherReturned],"返还后其他技能的扩展牌仍原样保留");
hand=[card(4),card(5)];
await skills.sst_guiji.content({},designated,owner);
await skills.sst_guiji.content({},designated,owner);
const movedAway = target.getExpansions("sst_guiji_store")[0];
expansions = expansions.filter(c => c !== movedAway);
await store.content({}, {name:"phase"},target);
assert.equal(hand.length,1,"只返还结算时仍在武将牌上的牌");
assert.ok(!hand.includes(movedAway),"已被其他效果移走的扣牌不会重新拿回");
assert.equal(store.filter({name:"phase"},target),false,"返还后不重复结算");
assert.deepEqual(expansions,[otherDamaged,otherReturned],"牌被移走时仍不影响其他技能的扩展牌");
hand=[card(6)];
await skills.sst_guiji.content({},designated,owner);
store.onremove(target);
assert.deepEqual(expansions,[otherDamaged,otherReturned],"移除归寂扣牌标记也只清理归寂放置的牌");
owner.storage.sst_xingmie=true;status.currentPhase={};
assert.equal(skills.sst_guiji.filter(designated,owner),false);
status.currentPhase=owner;
assert.equal(skills.sst_guiji.filter(designated,owner),true);
const blockerCalls = [];
const blockedTarget = {
  addSkillBlocker(skill) { blockerCalls.push(["add", skill]); },
  removeSkillBlocker(skill) { blockerCalls.push(["remove", skill]); },
};
skills.sst_guiji_silenced.init(blockedTarget, "sst_guiji_silenced");
assert.equal(skills.sst_guiji_silenced.skillBlocker("ordinary", blockedTarget), true);
assert.equal(skills.sst_guiji_silenced.skillBlocker("locked", blockedTarget), false);
skills.sst_guiji_silenced.onremove(blockedTarget, "sst_guiji_silenced");
assert.deepEqual(blockerCalls, [["add", "sst_guiji_silenced"], ["remove", "sst_guiji_silenced"]]);
console.log("丝柯克：首次获牌、指定目标封印、逐次扣牌、伤后弃牌、回合结束返还、封印到期清理及星灭顺序检查通过。");

// 实际发动路径取出选牌 AI，覆盖藤甲、属性、敌友和防具失效。
const armor = { name: "tengjia", value: 4 }, valuable = { name: "shan", value: 9 };
let attitude = -1, ignored = false, invalid = false, equipped = true, rank;
context.get.value = c => c.value;
context.get.attitude = () => attitude;
context.game.hasNature = c => !!c.nature;
const aiTarget = {
  isIn: () => true, addTempSkill() {}, countCards: () => 2,
  getCards: () => equipped ? [armor] : [], getEquip: () => equipped ? armor : null, hasSkillTag: () => invalid,
};
const aiPlayer = {
  hasSkillTag: () => ignored,
  choosePlayerCard() { return {
    set(key, value) { if (key === "ai") rank = value; return this; },
    forResult: async () => ({ cards: [] }),
  }; },
};
const aiTrigger = { target: aiTarget, card: { name: "sha" } };
await skills.sst_guiji.content({}, aiTrigger, aiPlayer);
const score = c => rank({ link: c });
assert(score(armor) > score(valuable), "普通杀优先盖敌方藤甲");
aiTrigger.card.nature = "fire";
assert(score(armor) < score(valuable), "火杀不盲目移除增伤藤甲");
aiTrigger.card.nature = "thunder";
assert(score(armor) < score(valuable), "雷杀沿用正常估值");
delete aiTrigger.card.nature;
attitude = 1;
assert(score(armor) < score(valuable), "友方保留阻挡普通杀的藤甲");
attitude = -1;
for (const state of ["ignored", "invalid", "hand"]) {
  ignored = state === "ignored"; invalid = state === "invalid"; equipped = state !== "hand";
  assert(score(armor) < score(valuable), "不奖励无效防具或手中的藤甲");
}

ignored = invalid = false; equipped = true;
armor.name = "bagua";
assert(score(armor) > score(valuable), "有效防具沿用破军加权");
attitude = 1;
assert.equal(score(armor), -4, "友方不追加破军防具奖励");
attitude = -1;
ignored = true;
assert.equal(score(armor), 4, "无视防具时恢复静态估值");
ignored = false; invalid = true;
assert.equal(score(armor), 4, "防具失效时恢复静态估值");
invalid = false; equipped = false;
assert.equal(score(armor), 4, "手中防具不获得装备奖励");
console.log("归寂 AI：破军防具加权与藤甲情境判断检查通过。");
