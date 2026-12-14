import { game, get } from "../../../../noname.js";
export default {
  sst_talang_gain_voice: { audio: "ext:原神/audio/beidou/skill:2:ogg" },
  sst_talang_response_voice: { audio: "ext:原神/audio/beidou/skill:3:ogg" },
  sst_talang_release_voice: { audio: "ext:原神/audio/beidou/skill:3:ogg" },
  // 主动入口只选择伤害目标；与获得蓄力后的询问共用资源，不设置阶段次数。
  sst_talang_release: {
    audio: false,
    locked: false,
    enable: "phaseUse",
    filter: (event, player) => player.isIn() && player.hasSkill("sst_talang") && player.countCharge() >= 2,
    selectTarget: 1,
    filterTarget: (card, player, target) => target.isIn() && player.countCharge() >= 2,
    async content(event, trigger, player) {
      const target = event.targets?.[0];
      if (!target?.isIn() || !player.isIn() || !player.hasSkill("sst_talang") || player.countCharge() < 2)
        return;
      player.removeCharge(2);
      game.trySkillAudio("sst_talang_release_voice", player, true);
      await target.damage(1, "thunder", player);
    },
    ai: {
      order: 8,
      result: { target: (player, target) => get.damageEffect(target, player, target, "thunder") },
    },
  },
  sst_talang: {
    audio: false,
    locked: false,
    forced: true,
    popup: false,
    chargeSkill: 2,
    group: "sst_talang_release",
    trigger: { player: ["phaseUseBegin", "useCardAfter", "respondAfter"] },
    filter(event, player) {
      return (
        player.countCharge(true) > 0 &&
        (event.name === "phaseUse" || (Array.isArray(event.respondTo) && event.respondTo[0] !== player))
      );
    },
    async content(event, trigger, player) {
      const before = player.countCharge();
      player.addCharge(trigger.name === "phaseUse" ? 1 : 2);
      if (player.countCharge() <= before) return;
      game.trySkillAudio(
        trigger.name === "phaseUse" ? "sst_talang_gain_voice" : "sst_talang_response_voice",
        player,
        true,
      );
      if (!player.isIn() || !player.hasSkill("sst_talang") || player.countCharge() < 2) return;
      const result = await player
        .chooseTarget("你可以发动【踏浪】，消耗2个蓄力点造成1点雷电伤害", (card, player, target) =>
          target.isIn(),
        )
        .set("prompt2", false)
        .set("ai", (target) => get.damageEffect(target, player, player, "thunder"))
        .forResult();
      const target = result.targets?.[0];
      if (
        !result.bool ||
        !target?.isIn() ||
        !player.isIn() ||
        !player.hasSkill("sst_talang") ||
        player.countCharge() < 2
      )
        return;
      player.removeCharge(2);
      player.logSkill("sst_talang", target);
      game.trySkillAudio("sst_talang_release_voice", player, true);
      await target.damage(1, "thunder", player);
    },
    ai: {
      threaten: 1.5,
      effect: {
        target(card, source, target) {
          if (source !== target && get.tag(card, "respond") && target.countCharge(true) > 0) return [1, 0.3];
        },
      },
    },
  },
};
