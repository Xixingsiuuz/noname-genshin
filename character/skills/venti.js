import { lib, game, get } from "../../../../noname.js";

export function getYinyouCount(target) {
  return (
    Number(target.getHistory("sourceDamage").some((evt) => evt.num > 0)) +
    Number(!target.getHistory("lose").some((evt) => evt.type === "discard" && evt.cards2?.length)) +
    Number(!game.hasPlayer((current) => current.countCards("h") < target.countCards("h")))
  );
}

export default {
  sst_yinyou: {
    audio: [
      "ext:原神/audio/venti/skill/sst_yinyou1.ogg",
      "ext:原神/audio/venti/skill/sst_yinyou2.ogg",
      "ext:原神/audio/venti/skill/sst_yinyou3.ogg",
    ],
    locked: false,
    direct: true,
    trigger: { global: "phaseJieshuBegin" },
    filter(event, player) {
      return (
        event.player.isIn() &&
        player.countCards("h", (card) => lib.filter.cardDiscardable(card, player, "sst_yinyou")) > 0
      );
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      const result = await player
        .chooseToDiscard("h", 1, "你可以发动【吟游】，弃置一张手牌")
        .set("fanPairedConfirm", true)
        .set("manualConfirm", true)
        .set("prompt2", false)
        .set("ai", (card) => 5 - get.value(card))
        .set("logSkill", ["sst_yinyou", target])
        .forResult();
      if (!result.bool || !target.isIn() || !player.isIn()) return;
      // 在支付弃牌代价及其相关触发结束后统计“此时”。
      const count = getYinyouCount(target);
      if (!count) return;
      const cards = get.cards(count);
      await game.cardsGotoOrdering(cards);
      let gifts = [];
      if (player === target) {
        await player.viewCards("吟游", cards);
      } else {
        const chosen = await player
          .chooseButton(["吟游：选择交给该角色的牌", cards], [0, cards.length], true)
          .set("fanPairedConfirm", true)
          .set("manualConfirm", true)
          .set("ai", (button) => (get.attitude(player, target) > 0 ? get.value(button.link) : 0))
          .forResult();
        gifts = chosen.links || [];
      }
      const available = (card) => get.position(card, true) === "o";
      if (target.isIn() && gifts.some(available)) await target.gain(gifts.filter(available), "gain2");
      // 目标中途离场时，不将已经选定交给它的牌强行转交他人。
      const rest = cards.filter((card) => !gifts.includes(card) && available(card));
      if (player.isIn() && rest.length) await player.gain(rest, "gain2");
    },
  },
  sst_qingzhan: {
    audio: ["ext:原神/audio/venti/skill/sst_qingzhan1.ogg", "ext:原神/audio/venti/skill/sst_qingzhan2.ogg"],
    locked: false,
    direct: true,
    trigger: { player: "phaseZhunbeiBegin" },
    derivation: ["reluoying", "sst_jiushi"],
    async content(event, trigger, player) {
      const result = await player
        .chooseTarget("你可以发动【倾盏】，选择协力角色", (card, player, target) => target !== player)
        .set("prompt2", false)
        .set("fanPairedConfirm", true)
        .set("manualConfirm", true)
        .set("ai", (target) => get.attitude(player, target))
        .forResult();
      if (!result.bool) return;
      const target = result.targets[0];
      player.logSkill("sst_qingzhan", target);
      await player.chooseCooperationFor(target, "sst_qingzhan");
      player.addSkill("sst_qingzhan_result");
    },
  },
  sst_qingzhan_result: {
    charlotte: true,
    forced: true,
    popup: false,
    locked: false,
    // 原生 cooperation 在 phaseAfter 的 lastDo 清理，先于其结算奖励。
    trigger: { global: "phaseAfter" },
    filter(event, player) {
      return player.checkCooperationStatus(event.player, "sst_qingzhan");
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      if (!target.isIn() || !player.isIn() || !player.hasSkill("sst_qingzhan")) return;
      game.trySkillAudio("sst_qingzhan_success", player, true);
      // 用独立来源保留角色原有技能；多次奖励可分别到期。
      const key = `sst_qingzhan_${player.playerid}_${(player.storage.sst_qingzhan_serial = (player.storage.sst_qingzhan_serial || 0) + 1)}`;
      target.addAdditionalSkill(key, "reluoying");
      player.addAdditionalSkill(key, "sst_jiushi");
      (player.storage.sst_qingzhan_rewards || (player.storage.sst_qingzhan_rewards = [])).push({
        target,
        key,
      });
      player.addSkill("sst_qingzhan_expire");
    },
  },
  sst_qingzhan_expire: {
    charlotte: true,
    forced: true,
    popup: false,
    firstDo: true,
    trigger: { global: ["phaseJieshuBegin", "dieAfter"] },
    forceDie: true,
    filter(event, player) {
      return (
        (event.name === "die" && event.player === player) ||
        (player.storage.sst_qingzhan_rewards || []).some((record) => record.target === event.player)
      );
    },
    onremove(player) {
      for (const { target, key } of player.storage.sst_qingzhan_rewards || []) {
        target.removeAdditionalSkill(key);
        player.removeAdditionalSkill(key);
      }
      delete player.storage.sst_qingzhan_rewards;
    },
    async content(event, trigger, player) {
      if (trigger.name === "die" && trigger.player === player) {
        player.removeSkill("sst_qingzhan_expire");
        return;
      }
      const records = player.storage.sst_qingzhan_rewards || [];
      for (const { target, key } of records.filter((record) => record.target === trigger.player)) {
        target.removeAdditionalSkill(key);
        player.removeAdditionalSkill(key);
      }
      player.storage.sst_qingzhan_rewards = records.filter((record) => record.target !== trigger.player);
      if (!player.storage.sst_qingzhan_rewards.length) player.removeSkill("sst_qingzhan_expire");
    },
  },
  sst_qingzhan_success: {
    audio: [
      "ext:原神/audio/venti/skill/sst_qingzhan_success1.ogg",
      "ext:原神/audio/venti/skill/sst_qingzhan_success2.ogg",
    ],
  },
  // 独立实现觉醒后的酒诗，不写入曹植的 storage.chengzhang，避免污染其他技能来源。
  sst_jiushi: {
    audio: ["ext:原神/audio/venti/skill/sst_jiushi1.ogg", "ext:原神/audio/venti/skill/sst_jiushi2.ogg"],
    locked: false,
    group: ["sst_jiushi_use", "sst_jiushi_hurt", "sst_jiushi_gain"],
    subfrequent: [],
  },
  sst_jiushi_use: {
    audio: "sst_jiushi",
    inherit: "rejiushi1",
    sourceSkill: "sst_jiushi",
    locked: false,
  },
  sst_jiushi_hurt: {
    audio: "sst_jiushi",
    sourceSkill: "sst_jiushi",
    locked: false,
    trigger: { player: "damageEnd" },
    filter(event, player) {
      return (
        player.isTurnedOver() &&
        !player
          .getHistory("useCard")
          .some(
            (evt) =>
              evt.card.name === "jiu" &&
              evt.getParent().name === "sst_jiushi_use" &&
              evt.getParent("damage", true) === event,
          )
      );
    },
    prompt: "你可以发动【酒诗】，将武将牌翻面",
    prompt2: false,
    check: (event, player) => player.isTurnedOver(),
    async content(event, trigger, player) {
      await player.turnOver();
    },
  },
  sst_jiushi_gain: {
    audio: false,
    sourceSkill: "sst_jiushi",
    locked: false,
    trigger: { player: "turnOverAfter" },
    forced: true,
    async content(event, trigger, player) {
      const card = get.cardPile2((card) => get.type2(card) === "trick", "random");
      if (card) await player.gain(card, "gain2", "log");
    },
  },
  sst_songshi: {
    audio: false,
    zhuSkill: true,
    limited: true,
    locked: false,
    skillAnimation: true,
    animationColor: "wood",
    trigger: { global: "dying" },
    filter(event, player) {
      return (
        !player.storage.sst_songshi_used &&
        player.hasZhuSkill("sst_songshi") &&
        event.player.isIn() &&
        event.player.group === "wu" &&
        event.player.hp < 1
      );
    },
    prompt: "你可以发动【颂时】，令该角色回复体力至1点",
    prompt2: false,
    check(event, player) {
      return get.attitude(player, event.player) > 0;
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      if (player.storage.sst_songshi_used || !target.isIn() || target.hp >= 1) return;
      player.storage.sst_songshi_used = true;
      player.awakenSkill("sst_songshi");
      game.trySkillAudio("sst_songshi_voice", player, true);
      await target.recover(1 - target.hp);
      if (!target.isIn() || !player.isIn()) return;
      const result = await player
        .chooseTarget("颂时：你可以选择一名角色与其交换位置", (card, player, current) => current !== target)
        .set("prompt2", false)
        .set("fanPairedConfirm", true)
        .set("manualConfirm", true)
        .forResult();
      if (result.bool && target.isIn() && result.targets[0].isIn()) game.swapSeat(target, result.targets[0]);
    },
  },
  sst_songshi_voice: {
    audio: [
      "ext:原神/audio/venti/skill/sst_songshi_voice1.ogg",
      "ext:原神/audio/venti/skill/sst_songshi_voice2.mp3",
      "ext:原神/audio/venti/skill/sst_songshi_voice3.mp3",
    ],
  },
};
