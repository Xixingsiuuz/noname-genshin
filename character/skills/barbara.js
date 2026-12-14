import { game, get, _status } from "../../../../noname.js";

export const barbaraNearby = (player, target) =>
  player.isIn() && target.isIn() && get.distance(player, target) <= 1;
export function barbaraEncoreScores(player) {
  let draw = 0,
    distance = 0;
  for (const target of game.filterPlayer((p) => p.isIn())) {
    const attitude = get.attitude(player, target);
    const d = get.distance(player, target);
    if (d <= 1) draw += attitude / 2;
    else if (d <= 2) {
      // 新纳入的敌人也是主动收益：持续连环增加属性伤害的机会。
      distance += attitude < 0 ? 2.8 : attitude > 0 ? 2.2 : 0.6;
      if (attitude < 0 && target.isDamaged()) distance -= 0.45;
      if (target.isLinked()) distance -= 0.7;
      if (attitude > 0 && target.isDamaged()) distance += 0.6;
    }
  }
  return { draw, distance };
}
const refreshEvents = [
  "phaseBefore",
  "phaseBegin",
  "phaseUseBegin",
  "enterGame",
  "equipAfter",
  "loseAfter",
  "gainAfter",
  "loseAsyncAfter",
  "addToExpansionAfter",
  "dieAfter",
  "reviveAfter",
  "changeSeatAfter",
  "changeSkillsAfter",
  "useCardAfter",
  "useSkillAfter",
  "changeHpAfter",
  "damageAfter",
  "recoverAfter",
  "turnOverAfter",
  "disableEquipAfter",
  "enableEquipAfter",
  "phaseAfter",
];
export default {
  sst_yanchang_link_voice: {
    audio: [
      "ext:原神/audio/barbara/skill/sst_yanchang_link_voice1.ogg",
      "ext:原神/audio/barbara/skill/sst_yanchang_link_voice2.ogg",
      "ext:原神/audio/barbara/skill/sst_yanchang_link_voice3.ogg",
    ],
  },
  sst_yanchang_heal_voice: {
    audio: [
      "ext:原神/audio/barbara/skill/sst_yanchang_heal_voice1.ogg",
      "ext:原神/audio/barbara/skill/sst_yanchang_heal_voice2.ogg",
      "ext:原神/audio/barbara/skill/sst_yanchang_heal_voice3.ogg",
    ],
  },
  sst_yanchang: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    trigger: { global: [...refreshEvents, "linkBefore"] },
    filter(event, player) {
      if (event.name === "link") return barbaraNearby(player, event.player) && event.player.isLinked();
      return game.hasPlayer((target) => barbaraNearby(player, target) && !target.isLinked());
    },
    async content(event, trigger, player) {
      if (trigger.name === "link") {
        trigger.cancel();
        // 原生属性伤害的解除由 _lianhuan4 发起，含连环传导伤害。
        if (trigger.getParent("_lianhuan4")?.name === "_lianhuan4")
          game.trySkillAudio("sst_yanchang_link_voice", player, true);
        return;
      }
      const targets = game
        .filterPlayer((target) => barbaraNearby(player, target) && !target.isLinked())
        .sortBySeat(_status.currentPhase || player);
      let voiced = false;
      for (const target of targets) {
        if (!barbaraNearby(player, target) || target.isLinked()) continue;
        await target.link(true);
        if (target.isLinked() && !voiced) {
          game.trySkillAudio("sst_yanchang_link_voice", player, true);
          voiced = true;
        }
      }
    },
    group: "sst_yanchang_heal",
    subSkill: {
      heal: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: { global: "phaseUseBegin" },
        filter: (event, player) => barbaraNearby(player, event.player),
        async content(event, trigger, player) {
          const target = trigger.player;
          const result = await target
            .chooseBool("演唱：回复1点体力，然后交给" + get.translation(player) + "一张牌")
            .set("prompt2", false)
            .set(
              "ai",
              () =>
                target.isDamaged() &&
                (target === player ||
                  (get.recoverEffect(target, player, target) > 0 &&
                    (get.attitude(target, player) > 0 || target.hp <= 2 || target.countCards("he") <= 1))),
            )
            .forResult();
          if (!result.bool || !barbaraNearby(player, target)) return;
          game.trySkillAudio("sst_yanchang_heal_voice", player, true);
          await target.recover();
          if (!target.isIn() || !player.isIn() || target === player || !target.countCards("he")) return;
          const given = await target
            .chooseCard("he", true, "演唱：交给" + get.translation(player) + "一张牌")
            .set("ai", (card) => 7 - get.value(card))
            .forResult();
          if (
            given.cards?.length &&
            target.isIn() &&
            player.isIn() &&
            target.getCards("he").includes(given.cards[0])
          )
            await target.give(given.cards, player);
        },
      },
    },
    ai: { threaten: 1.5 },
  },
  sst_anke: {
    audio: [
      "ext:原神/audio/barbara/skill/sst_anke1.ogg",
      "ext:原神/audio/barbara/skill/sst_anke2.ogg",
      "ext:原神/audio/barbara/skill/sst_anke3.ogg",
      "ext:原神/audio/barbara/skill/sst_anke4.ogg",
    ],
    logAudio: () => false,
    locked: false,
    direct: true,
    trigger: { player: "recoverAfter" },
    async content(event, trigger, player) {
      const result = await player
        .chooseControl("各摸一张", "距离-1", "cancel2")
        .set("prompt", "你可以发动【安可】，选择一项")
        .set("prompt2", false)
        .set("ai", () => {
          const s = barbaraEncoreScores(player);
          return Math.max(s.draw, s.distance) > 0 ? (s.distance >= s.draw ? 1 : 0) : 2;
        })
        .forResult();
      if (!player.isIn() || !["各摸一张", "距离-1"].includes(result.control)) return;
      player.logSkill("sst_anke", null, null, null, []);
      game.trySkillAudio("sst_anke", player, true);
      if (result.control === "距离-1") {
        player.addTempSkill("sst_anke_distance", { player: "phaseBegin" });
        player.addMark("sst_anke_distance", 1, false);
        if (!player.hasSkill("sst_yanchang")) return;
        // 当场扩大演唱范围，不等到下一次装备或用牌事件。
        const targets = game
          .filterPlayer((t) => barbaraNearby(player, t) && !t.isLinked())
          .sortBySeat(_status.currentPhase || player);
        let voiced = false;
        for (const t of targets) {
          if (!barbaraNearby(player, t) || t.isLinked()) continue;
          await t.link(true);
          if (t.isLinked() && !voiced) {
            game.trySkillAudio("sst_yanchang_link_voice", player, true);
            voiced = true;
          }
        }
      } else {
        const targets = game
          .filterPlayer((t) => barbaraNearby(player, t))
          .sortBySeat(_status.currentPhase || player);
        for (const target of targets) if (target.isIn()) await target.draw();
      }
    },
    subSkill: {
      distance: {
        charlotte: true,
        onremove: true,
        marktext: "安",
        intro: { content: "计算与其他角色的距离-#" },
        mod: {
          globalFrom(from, to, distance) {
            return distance - from.countMark("sst_anke_distance");
          },
        },
      },
    },
  },
};
