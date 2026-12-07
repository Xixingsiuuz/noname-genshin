import { lib, game, get, _status } from "../../../../noname.js";

const stages = ["sst_quanzhen_jizhi", "sst_quanzhen_shanjia", "sst_quanzhen_jixi", "sst_quanzhen_pojun"];
export function formations(player, stage) {
  return game.filterPlayer(owner => owner.storage.sst_quanzhen?.stage === stage
    && owner.storage.sst_quanzhen.targets.includes(player)).sortBySeat(_status.currentPhase || player);
}
export function advance(owner, stage) {
  if (owner.storage.sst_quanzhen?.stage !== stage || stage >= 3) return false;
  owner.storage.sst_quanzhen.stage++;
  refresh(owner);
  return true;
}
function refresh(owner) {
  const state = owner.storage.sst_quanzhen;
  for (const target of state.targets.slice().sortBySeat(_status.currentPhase || owner)) {
    if (!target.isIn()) continue;
    target.addAdditionalSkill(`sst_quanzhen_${owner.playerid}`, stages[state.stage]);
  }
  owner.markSkill("sst_quanzhen");
}
function clear(owner) {
  const state = owner.storage.sst_quanzhen;
  if (!state) return;
  for (const target of state.targets) target.removeAdditionalSkill(`sst_quanzhen_${owner.playerid}`);
  delete owner.storage.sst_quanzhen;
  owner.unmarkSkill("sst_quanzhen");
}
async function activate(player, stage) {
  const owners = formations(player, stage);
  if (!owners.length) return false;
  let owner = owners[0];
  if (owners.length > 1) {
    const result = await player.chooseTarget("选择要推进的犬阵", true,
      (card, player, target) => formations(player, stage).includes(target)).set("ai", target => get.attitude(player, target)).forResult();
    owner = result.targets?.[0];
  }
  if (!owner || !formations(player, stage).includes(owner)) return false;
  advance(owner, stage);
  game.trySkillAudio(["sst_quanzhen_jizhi_voice", "sst_quanzhen_shanjia_voice", "sst_quanzhen_jixi_voice"][stage], owner, true);
  return true;
}
export default {
  sst_quanzhen_jizhi_voice: { audio: ["ext:原神/audio/gorou/skill/sst_quanzhen_jizhi_voice1.ogg", "ext:原神/audio/gorou/skill/sst_quanzhen_jizhi_voice2.ogg"] },
  sst_quanzhen_shanjia_voice: { audio: "ext:原神/audio/gorou/skill:2:ogg" },
  sst_quanzhen_jixi_voice: { audio: "ext:原神/audio/gorou/skill:3:ogg" },
  sst_quanzhen: {
    audio: "ext:原神/audio/gorou/skill:2:wav", locked: false,
    derivation: stages,
    trigger: { player: "phaseUseBegin" }, direct: true,
    group: "sst_quanzhen_clear",
    intro: { content(storage) { return storage ? `当前可发动：${get.translation(stages[storage.stage])}<br>阵内角色：${get.translation(storage.targets)}` : "尚未布阵"; } },
    onremove: clear,
    async content(event, trigger, player) {
      const result = await player.chooseTarget("犬阵：选择任意名角色", [1, Infinity])
        .set("prompt2", false).set("ai", target => get.attitude(player, target)).forResult();
      if (!result.bool) return;
      clear(player);
      player.logSkill("sst_quanzhen", result.targets);
      player.storage.sst_quanzhen = { stage: 0, targets: result.targets.slice() };
      refresh(player);
    },
    subSkill: { clear: {
      trigger: { player: ["phaseBegin", "dieAfter"] }, forced: true, popup: false, charlotte: true,
      async content(event, trigger, player) { clear(player); },
    } },
  },
  sst_quanzhen_jizhi: {
    audio: false, locked: false, trigger: { player: "useCard" },
    filter: (event, player) => get.type(event.card) === "trick" && formations(player, 0).length > 0,
    prompt: "是否发动犬阵·集智？", prompt2: false,
    check: () => true,
    async content(event, trigger, player) {
      if (!await activate(player, 0)) return;
      const next = player.draw("nodelay"); next.gaintag.add("sst_quanzhen_jizhi"); await next;
      player.addTempSkill("sst_quanzhen_jizhi_mark");
    },
    subSkill: { mark: { charlotte: true,
      onremove(player) { player.removeGaintag("sst_quanzhen_jizhi"); },
      mod: {
        ignoredHandcard: card => card.hasGaintag("sst_quanzhen_jizhi") || undefined,
        cardDiscardable(card, player, name) { if (name === "phaseDiscard" && card.hasGaintag("sst_quanzhen_jizhi")) return false; },
      },
    } },
  },
  sst_quanzhen_shanjia: {
    audio: false, locked: false, enable: "phaseUse",
    filter: (event, player) => formations(player, 1).length > 0,
    async content(event, trigger, player) {
      if (!await activate(player, 1)) return;
      await player.draw(3);
      let lost = 0;
      for (const history of player.actionHistory) for (const loss of history.lose) lost += (loss.es || []).filter(card => get.type(card) === "equip").length;
      const num = Math.max(0, 3 - lost);
      const result = num ? await player.chooseToDiscard("he", num, true).forResult() : {};
      const cards = result.cards || [];
      if (!cards.some(card => get.type(card, "trick", card.original === "h" ? player : false) === "trick")) player.addTempSkill("mbshanjia_nodis", "phaseChange");
      if (!cards.some(card => get.type(card, "trick", card.original === "h" ? player : false) === "basic")) {
        await player.chooseUseTarget({ card: new lib.element.VCard({ name: "sha", isCard: true }), addCount: false, prompt: "缮甲：是否视为使用一张无任何次数限制的【杀】？" });
      }
    },
    ai: { order: 7, result: { player(player) {
      let lost = 0;
      for (const history of player.actionHistory) for (const loss of history.lose) lost += (loss.es || []).filter(card => get.type(card) === "equip").length;
      const cost = Math.max(0, 3 - lost);
      const cheap = player.getCards("he").filter(card => get.value(card, player) < 6).length;
      return 1 + (3 - cost) * 0.7 + Math.min(cost, cheap) * 0.2;
    } } },
  },
  sst_quanzhen_jixi: {
    audio: false, locked: false, trigger: { global: "phaseEnd" },
    getTargets(player) { return player.getHistory("useCard").flatMap(evt => evt.targets || []).unique().remove(player); },
    filter(event, player) { return formations(player, 2).length > 0 && lib.skill.sst_quanzhen_jixi.getTargets(player).length > 0 && event.player?.countDiscardableCards(player, "he") > 0; },
    logTarget: event => event.player,
    prompt: "是否发动犬阵·急袭？", prompt2: false,
    check(event, player) { return get.effect(event.player, { name: "guohe" }, player, player) + Math.max(0, ...lib.skill.sst_quanzhen_jixi.getTargets(player).map(target => get.effect(target, { name: "shunshou" }, player, player))) > 0; },
    async content(event, trigger, player) {
      if (!await activate(player, 2)) return;
      await player.discardPlayerCard(trigger.player, "he", true);
      const card = get.autoViewAs({ name: "shunshou", isCard: true });
      const targets = lib.skill.sst_quanzhen_jixi.getTargets(player).filter(target => target.isIn() && player.canUse(card, target, false));
      if (targets.length) await player.chooseUseTarget({ card, nodistance: true, selectTarget: [1, targets.length], filterTarget(card, player, target) { return target.isIn() && get.event().targets.includes(target) && player.canUse(card, target, false); } }).set("targets", targets);
    },
  },
  sst_quanzhen_pojun: {
    audio: false, locked: false, trigger: { player: "useCardToPlayered" }, direct: true,
    group: "sst_quanzhen_pojun_damage",
    filter(event, player) { return formations(player, 3).length > 0 && lib.skill.repojun.filter(event, player); },
    async content(event, trigger, player) { await lib.skill.repojun.content(event, trigger, player); },
    ai: { unequip_ai: true, directHit_ai: true, skillTagFilter(player, tag, arg) { return lib.skill.repojun.ai.skillTagFilter(player, tag, arg); } },
    subSkill: { damage: {
      audio: "repojun", locked: false, forced: true, trigger: { source: "damageBegin1" },
      filter(event, player) { return formations(player, 3).length > 0 && lib.skill.repojun3.filter(event, player); },
      check: (event, player) => get.attitude(player, event.player) < 0,
      content(event, trigger) { trigger.num++; },
    } },
  },
};
