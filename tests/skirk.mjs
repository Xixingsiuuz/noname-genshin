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
  isIn: () => true, countCards: () => 2, getCards: () => hand,
  addSkill(skill) { assert.equal(skill, "sst_guiji_store"); },
  addTempSkill(skill, expiry) {
    assert.equal(skill, "sst_guiji_silenced");
    assert.equal(expiry.global, "phaseAfter");
  },
  getExpansions: tag => tag ? expansions.filter(c => sealed.includes(c)) : expansions,
  async addToExpansion(params) {
    assert.equal(params.visible, false);
    assert.equal(params.gaintag[0], "sst_guiji_store");
    sealed.push(...params.cards); expansions.push(...params.cards);
    hand = hand.filter(c => !params.cards.includes(c));
  },
  async gain(cards) { calls.push("return"); hand.push(...cards); expansions = []; sealed = []; },
  async loseToDiscardpile(cards) { calls.push("discard"); assert.equal(cards.length, expansions.length); expansions=[];sealed=[]; },
  removeSkill() {},
};
let hand = [{id:1},{id:2}];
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
const store=skills.sst_guiji_store;
assert.equal(store.filter({name:"damage",num:0},target),false);
assert.equal(store.filter({name:"damage",num:1},target),true);
await store.content({}, {name:"damage",num:1},target);
assert.equal(voiceCalls.length,1);
assert.equal(voiceCalls[0][0],"sst_guiji_capture");
assert.equal(voiceCalls[0][1],owner);
assert.equal(calls.pop(),"discard","任何来源伤害弃置扣牌");
assert.equal(store.filter({name:"phase"},target),false,"已弃置的牌不能返还");
hand=[{id:3}];
await skills.sst_guiji.content({},designated,owner);
expansions.push({id:"other-expansion"});
await store.content({}, {name:"phase"},target);
assert.equal(calls.pop(),"return");
assert.equal(voiceCalls.length,1,"回合结束返还不播音");
assert.equal(hand.length,2,"回合结束取得武将牌上的牌");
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
