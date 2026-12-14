import { lib, game, get, _status } from "../../../../noname.js";
function eligible(event, player, target) {
  return (
    target.isIn() &&
    player.getStorage("sst_tetiao_round").includes(target) &&
    !event.targets.includes(target) &&
    lib.filter.targetEnabled2(event.card, player, target)
  );
}
export default {
  sst_tetiao_choice_voice: { audio: "ext:原神/audio/diona/skill:3:ogg" },
  sst_tetiao_extra_voice: { audio: "ext:原神/audio/diona/skill:6:ogg" },
  sst_tetiao: {
    audio: false,
    locked: false,
    forced: true,
    trigger: { player: "phaseZhunbeiBegin" },
    async content(event, trigger, player) {
      const targets = game.filterPlayer((p) => p !== player).sortBySeat(_status.currentPhase || player);
      if (!targets.length) return;
      game.trySkillAudio("sst_tetiao_choice_voice", player, true);
      const results = await player
        .chooseButtonOL(
          targets.map((target) => [target, ["特调：是否摸一张牌？", [["摸牌", "不摸"], "textbutton"]], true]),
        )
        .set("processAI", function () {
          const current = _status.event.player,
            owner = _status.event.getParent("sst_tetiao").player;
          return {
            bool: true,
            links: [get.attitude(current, owner) > 0 || Math.random() < 0.8 ? "摸牌" : "不摸"],
          };
        })
        .forResult();
      const accepted = targets.filter((p) => results[p.playerid]?.links?.[0] === "摸牌");
      player.addTempSkill("sst_tetiao_round", "phaseAfter");
      player.storage.sst_tetiao_round = [];
      for (const target of accepted) {
        if (target.isIn()) {
          await target.draw();
          player.storage.sst_tetiao_round.push(target);
        }
      }
    },
    group: "sst_tetiao_extra",
    subSkill: {
      round: { charlotte: true, onremove: true },
      extra: {
        audio: false,
        locked: false,
        direct: true,
        trigger: { player: "useCard2" },
        filter(event, player) {
          return (
            event.targets.length === 1 &&
            ["basic", "trick"].includes(get.type(event.card)) &&
            !get.info(event.card).multitarget &&
            get.info(event.card).allowMultiple !== false &&
            game.hasPlayer((t) => eligible(event, player, t))
          );
        },
        async content(event, trigger, player) {
          const result = await player
            .chooseTarget("特调：选择额外目标", [1, Infinity], (card, p, target) =>
              eligible(_status.event.getTrigger(), p, target),
            )
            .set("prompt2", false)
            .set("ai", (target) => get.effect(target, trigger.card, player, player))
            .forResult();
          if (!result.bool) return;
          const targets = result.targets
            .filter((t) => eligible(trigger, player, t))
            .sortBySeat(_status.currentPhase || player);
          if (!targets.length) return;
          player.logSkill("sst_tetiao", targets);
          game.trySkillAudio("sst_tetiao_extra_voice", player, true);
          trigger.targets.addArray(targets);
        },
      },
    },
  },
  sst_zuixiang: {
    audio: "ext:原神/audio/diona/skill:3:ogg",
    locked: false,
    direct: true,
    trigger: { global: "damageSource" },
    filter: (event, player) => event.num > 1 && event.source !== player && event.source?.isIn(),
    async content(event, trigger, player) {
      const target = trigger.source;
      const result = await player
        .chooseBool("醉相：令" + get.translation(target) + "失去1点体力？")
        .set("prompt2", false)
        .set("ai", () => get.effect(target, { name: "losehp" }, player, player) > 0)
        .forResult();
      if (result.bool && target.isIn()) {
        player.logSkill("sst_zuixiang", target);
        await target.loseHp();
      }
    },
  },
};
