import { game, get, _status } from "../../../../noname.js";

export const damagedBy = (use) =>
  game.players
    .concat(game.dead)
    .some(
      (target) =>
        target.getAllHistory("damage", (evt) => evt.num > 0 && evt.getParent("useCard") === use).length,
    );
export default {
  sst_liemo_start_voice: { audio: "ext:原神/audio/prune/skill:3:ogg" },
  sst_liemo_discard_voice: { audio: "ext:原神/audio/prune/skill:3:ogg" },
  sst_liemo_gain_voice: { audio: "ext:原神/audio/prune/skill:3:ogg" },
  sst_rumo_discard_voice: { audio: "ext:原神/audio/prune/skill:3:ogg" },
  sst_rumo_draw_voice: { audio: "ext:原神/audio/prune/skill:4:ogg" },

  sst_liemo: {
    audio: false,
    locked: false,
    enable: "phaseUse",
    selectTarget: 1,
    filterTarget(card, player, target) {
      return (
        target !== player &&
        !player.getHistory("useSkill", (evt) => evt.skill === "sst_liemo" && evt.targets?.includes(target))
          .length &&
        player.canUse({ name: "huogong", isCard: true }, target)
      );
    },
    async content(event, trigger, player) {
      const target = event.target;
      if (target === player || !target.isIn() || !player.canUse({ name: "huogong", isCard: true }, target))
        return;
      game.trySkillAudio("sst_liemo_start_voice", player, true);
      const use = player.useCard({ name: "huogong", isCard: true }, target);
      use.sst_liemo = true;
      await use;
      if (damagedBy(use) || !player.isIn() || !target.isIn()) return;
      const cards = (use.sst_liemo_shown || []).filter((card) => target.getCards("h").includes(card));
      if (!cards.length) return;
      const result = await target
        .chooseBool("猎魔：是否将火攻展示的牌交给" + get.translation(player) + "？")
        .set("prompt2", false)
        .set("ai", () => get.attitude(target, player) > 0)
        .forResult();
      if (result.bool && player.isIn() && target.isIn()) {
        const available = cards.filter((card) => target.getCards("h").includes(card));
        if (available.length) {
          await target.give(available, player);
          if (available.some((card) => player.getCards("h").includes(card)))
            game.trySkillAudio("sst_liemo_gain_voice", player, true);
        }
      }
    },
    group: ["sst_liemo_record", "sst_liemo_discard"],
    subSkill: {
      discard: {
        audio: false,
        locked: false,
        forced: true,
        popup: false,
        trigger: { player: "chooseToDiscardAfter" },
        filter(event, player) {
          const use = event.getParent("useCard");
          return (
            event.result?.bool &&
            event.getParent().name === "huogong" &&
            use?.sst_liemo &&
            use.player === player
          );
        },
        content(event, trigger, player) {
          game.trySkillAudio("sst_liemo_discard_voice", player, true);
        },
      },
      record: {
        trigger: { global: "showCardsAfter" },
        forced: true,
        popup: false,
        locked: false,
        filter(event, player) {
          const parent = event.getParent(),
            use = event.getParent("useCard");
          return parent.name === "huogong" && use?.sst_liemo && use.player === player;
        },
        content(event, trigger) {
          trigger.getParent("useCard").sst_liemo_shown = trigger.cards.slice();
        },
      },
    },
    ai: {
      order: 8,
      result: {
        target(player, target) {
          const attack = get.effect(target, { name: "huogong" }, player, target) / 5;
          // A friend may voluntarily trade the shown card; a hostile target need not give it.
          const gift = get.attitude(player, target) > 0 && target.countCards("h") > 1 ? 0.5 : 0;
          return attack + gift;
        },
      },
    },
  },
  sst_rumo: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { player: "phaseJieshuBegin" },
    async content(event, trigger, player) {
      const victims = [
        ...new Set(
          player
            .getHistory("sourceDamage", (evt) => evt.num > 0 && evt.player !== player)
            .map((evt) => evt.player),
        ),
      ];
      if (victims.length) {
        let voiced = false;
        victims.sortBySeat(_status.currentPhase || player);
        for (const target of victims) {
          if (player.isIn() && target.isIn() && target.countDiscardableCards(player, "he")) {
            if (!voiced) {
              game.trySkillAudio("sst_rumo_discard_voice", player, true);
              voiced = true;
            }
            await player.discardPlayerCard(target, "he", true);
          }
        }
      } else {
        // The unconditional draw and the lost-card draw are separate entitlements.
        const targets = [
          player,
          ...game.players.filter(
            (target) => target.getHistory("lose", (evt) => evt.cards?.length).length > 0,
          ),
        ].sortBySeat(_status.currentPhase || player);
        game.trySkillAudio("sst_rumo_draw_voice", player, true);
        for (const target of targets) if (target.isIn()) await target.draw(1, "nodelay");
      }
    },
  },
};
