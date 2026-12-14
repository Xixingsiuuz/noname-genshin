import { lib, game, get, _status } from "../../../../noname.js";
export default {
  sst_gangji: {
    locked: true,
    audio: false,
    group: "sst_gangji_blade",
    init(player, skill) {
      player.addExtraEquip(
        skill,
        "chixueqingfeng",
        true,
        (p) => !p.getEquips(1).length && !!lib.card.chixueqingfeng,
      );
    },
    onremove(player, skill) {
      player.removeExtraEquip(skill);
    },
    mod: {
      attackRangeBase(player) {
        if (!player.getEquips(1).length) return 2;
      },
    },
  },
  sst_gangji_blade: {
    inherit: "chixueqingfeng",
    equipSkill: false,
    locked: true,
    audio: [
      "ext:原神/audio/razor/skill/sst_gangji_blade1.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade2.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade3.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade4.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade5.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade6.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade7.ogg",
      "ext:原神/audio/razor/skill/sst_gangji_blade8.ogg",
    ],
    filter(event, player) {
      return !player.getEquips(1).length && event.card.name === "sha";
    },
    ai: {
      unequip_ai: true,
      directHit_ai: true,
      skillTagFilter(player, tag, arg) {
        return !player.getEquips(1).length && arg?.card?.name === "sha";
      },
    },
  },
  sst_jie: {
    locked: false,
    direct: true,
    audio: false,
    trigger: { source: "damageSource" },
    filter(event, player) {
      const phase = event.getParent("phaseUse");
      return player.isPhaseUsing() && phase?.player === player && player.hp <= player.maxHp / 2;
    },
    async content(event, trigger, player) {
      const phase = trigger.getParent("phaseUse");
      const result = await player
        .chooseControl("回复体力", "增加杀次数", "cancel2")
        .set("prompt", "饥饿：选择一项")
        .set("prompt2", false)
        .set("ai", () => {
          const attacks = player.getCards("h", (c) => get.name(c, player) === "sha");
          const useful = attacks.some((c) =>
            game.hasPlayer(
              (t) => t !== player && player.canUse(c, t, false) && get.effect(t, c, player, player) > 0,
            ),
          );

          const limit = player.getCardUsable("sha");
          return useful && attacks.length > Math.max(0, limit) && player.hp > 1 ? 1 : 0;
        })
        .forResult();
      if (
        result.control === "cancel2" ||
        !player.isIn() ||
        !player.isPhaseUsing() ||
        phase?.player !== player ||
        player.hp > player.maxHp / 2
      )
        return;
      if (!["回复体力", "增加杀次数"].includes(result.control)) return;
      player.logSkill("sst_jie");
      if (result.control === "回复体力") {
        game.trySkillAudio("sst_jie_heal_voice", player);
        await player.recover();
      } else {
        game.trySkillAudio("sst_jie_sha_voice", player);
        phase.sst_jie_extra = (phase.sst_jie_extra || 0) + 1;
        player.addTempSkill("sst_jie_extra", "phaseUseAfter");
      }
    },
  },
  sst_jie_extra: {
    charlotte: true,
    locked: false,
    mod: {
      cardUsable(card, player, num) {
        const phase = _status.event.getParent("phaseUse");
        if (card.name === "sha" && phase?.player === player) return num + (phase.sst_jie_extra || 0);
      },
    },
  },
  sst_jie_heal_voice: { audio: "ext:原神/audio/razor/skill:2:ogg" },
  sst_jie_sha_voice: {
    audio: [
      "ext:原神/audio/razor/skill/sst_jie_sha_voice1.ogg",
      "ext:原神/audio/razor/skill/sst_jie_sha_voice2.ogg",
    ],
  },
};
