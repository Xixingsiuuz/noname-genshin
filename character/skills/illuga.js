import { lib, game, get, ui, _status } from "../../../../noname.js";

export function causedDamage(use) {
  return game.players
    .concat(game.dead)
    .some(
      (target) =>
        target.getAllHistory(
          "damage",
          (damage) => damage.num > 0 && damage.card === use.card && damage.getParent("useCard") === use,
        ).length > 0,
    );
}
export default {
  sst_xunye_discard_voice: { audio: "ext:原神/audio/illuga/skill:3:ogg" },
  sst_xunye_miss_voice: { audio: "ext:原神/audio/illuga/skill:3:ogg" },
  sst_xunye_damage_voice: { audio: "ext:原神/audio/illuga/skill:3:ogg" },
  sst_tuoshen_give_voice: { audio: "ext:原神/audio/illuga/skill:3:ogg" },

  sst_xunye: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { global: "useCardToTargeted" },
    filter: (event) => event.card.name === "sha" && event.target.isIn(),
    group: "sst_xunye_settle",
    async content(event, trigger, player) {
      const use = trigger.getParent("useCard"),
        target = trigger.target;
      const records = use.sst_xunye_records || (use.sst_xunye_records = []);
      if (records.some((record) => record.owner === player && record.target === target)) return;
      const record = { owner: player, target, count: 0 };

      const result = await player
        .chooseToDiscard("he", [1, 2], "巡夜：你可以弃置至多两张牌")
        .set("chooseonly", true)
        .set("prompt2", false)
        .set("ai", (card) => {
          const hostile = get.attitude(player, use.player) < 0;
          const args = { ...use.customArgs?.default, ...use.customArgs?.[target.playerid] };
          const required = Math.max(1, args.shanRequired || 1);
          const forcedHit = use.directHit?.includes(target) || args.directHit || args.directHit2;
          const safe =
            target === player
              ? !forcedHit &&
                player
                  .getCards("hs")
                  .filter(
                    (shan) =>
                      shan !== card &&
                      !ui.selected.cards.includes(shan) &&
                      get.name(shan, player) === "shan" &&
                      lib.filter.cardEnabled(shan, player, "forceEnable"),
                  ).length >= required
              : !forcedHit && target.mayHaveShan(use.player, "use");
          const punish = hostile && use.player.isIn() && use.player.countDiscardableCards(player, "he") > 0;
          return (
            (safe ? 5 + (punish ? 3 : hostile ? 0 : -4) : get.attitude(player, target) > 0 ? 2 : -3) -
            get.value(card)
          );
        })
        .forResult();
      if (!result.bool || !result.cards?.length) return;
      records.push(record);
      record.count = result.cards.length;
      player.logSkill("sst_xunye", target);
      game.trySkillAudio("sst_xunye_discard_voice", player, true);
      const discard = player.discard(result.cards);
      discard.discarder = player;
      await discard;
    },
    subSkill: {
      settle: {
        audio: false,
        locked: false,
        forced: true,
        popup: false,
        trigger: { global: "useCardAfter" },
        filter: (event, player) => event.sst_xunye_records?.some((record) => record.owner === player),
        async content(event, trigger, player) {
          const records = trigger.sst_xunye_records.filter((record) => record.owner === player);
          trigger.sst_xunye_records = trigger.sst_xunye_records.filter((record) => record.owner !== player);

          const targets = records.map((record) => record.target).sortBySeat(_status.currentPhase || player);
          for (const target of targets) {
            if (!player.isIn()) break;
            const record = records.find((record) => record.target === target);
            const damaged =
              target.getAllHistory(
                "damage",
                (damage) =>
                  damage.num > 0 && damage.card === trigger.card && damage.getParent("useCard") === trigger,
              ).length > 0;
            if (damaged) {
              if (!target.isIn()) continue;
              game.trySkillAudio("sst_xunye_damage_voice", player, true);
              await target.draw();
            } else if (record.count) {
              game.trySkillAudio("sst_xunye_miss_voice", player, true);
              await player.draw(record.count);
              if (
                player.isIn() &&
                trigger.player.isIn() &&
                trigger.player.countDiscardableCards(player, "he")
              ) {
                await player.discardPlayerCard(trigger.player, "he", record.count, true);
              }
            }
          }
        },
      },
    },
  },
  sst_tuoshen: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "discardAfter" },
    filter(event, player) {
      return (
        player.storage.sst_tuoshen_round !== game.roundNumber &&
        event.cards?.some((card) => get.position(card, true) === "d") &&
        game.hasPlayer((target) => target !== player && player.inRange(target))
      );
    },
    async content(event, trigger, player) {
      if (!lib.skill.sst_tuoshen.filter(trigger, player)) return;
      const result = await player
        .chooseTarget(
          "脱身：令攻击范围内的一名其他角色获得弃置的牌",
          (card, owner, target) => target !== owner && owner.inRange(target),
        )
        .set("prompt2", false)
        .set("ai", (target) => get.attitude(player, target))
        .forResult();
      if (!result.bool || !player.isIn() || !lib.skill.sst_tuoshen.filter(trigger, player)) return;
      const target = result.targets[0];
      const cards = trigger.cards.filter((card) => get.position(card, true) === "d");
      if (!target.isIn() || target === player || !player.inRange(target) || !cards.length) return;
      player.storage.sst_tuoshen_round = game.roundNumber;
      player.logSkill("sst_tuoshen", target);
      game.trySkillAudio("sst_tuoshen_give_voice", player, true);
      await target.gain(cards, "gain2");
      if (target.isIn() && player.isIn()) {
        target.addSkill("sst_tuoshen_pending");
        target.markAuto("sst_tuoshen_pending", [player]);
      }
    },
  },
  sst_tuoshen_pending: {
    audio: false,
    charlotte: true,
    forced: true,
    popup: false,
    trigger: { player: "useCardToPlayer" },
    marktext: "脱",
    intro: { content: "下次使用牌指定$为目标时，取消对应目标" },
    filter(event, player) {
      return player.getStorage("sst_tuoshen_pending").includes(event.target);
    },
    async content(event, trigger, player) {
      const target = trigger.target;
      player.unmarkAuto("sst_tuoshen_pending", [target]);
      trigger.getParent("useCard").targets.remove(target);
      if (!player.getStorage("sst_tuoshen_pending").length) player.removeSkill("sst_tuoshen_pending");
    },
    onremove: true,
    ai: {
      effect: {
        player(card, player, target) {
          if (target && player.getStorage("sst_tuoshen_pending").includes(target)) return "zeroplayertarget";
        },
      },
    },
  },
};
