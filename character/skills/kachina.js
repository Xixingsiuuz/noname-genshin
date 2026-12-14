import { game, get, _status } from "../../../../noname.js";

export default {
  sst_baishi: {
    audio: "ext:原神/audio/kachina/skill:3:ogg",
    locked: false,
    enable: "phaseUse",
    usable: 1,
    prompt: "选择角色，令手牌较少者摸至与对方相同",
    prompt2: false,
    filterTarget: () => true,
    async content(event, trigger, player) {
      const target = event.targets[0];
      if (!player.isIn() || !target?.isIn()) return;
      const n = target.countCards("h") - player.countCards("h");
      if (n > 0) await player.draw(n);
      else if (n < 0) await target.draw(-n);
    },
    ai: {
      order: 8,
      result: {
        player(player, target) {
          const n = target.countCards("h") - player.countCards("h");
          return n > 0 ? n : (-n * get.attitude(player, target)) / 3;
        },
      },
    },
  },
  sst_zhuanzhuan_voice: {
    audio: [1, 2, 3].map((n) => `ext:原神/audio/kachina/skill/sst_zhuanzhuan${n}.ogg`),
  },
  sst_zhuanzhuan: {
    audio: false,
    locked: false,
    trigger: { player: "phaseJieshuBegin" },
    direct: true,
    filter() {
      return game.countPlayer((target) => target.countCards("e") > 0) >= 2;
    },
    async content(event, trigger, player) {
      const targets = game
        .filterPlayer((target) => target.countCards("e") > 0)
        .sortBySeat(_status.currentPhase || player);
      if (targets.length < 2) return;
      const activation = await player
        .chooseBool("是否发动【转转】？")
        .set("prompt2", false)
        .set(
          "ai",
          () => targets.reduce((sum, target) => sum + get.damageEffect(target, player, player), 0) > 0,
        )
        .forResult();
      if (!activation.bool) return;
      player.logSkill("sst_zhuanzhuan");
      game.trySkillAudio("sst_zhuanzhuan_voice", player, true);
      const plans = targets.map((from, i) => {
        const to = targets[(i + 1) % targets.length];
        return {
          from,
          to,
          cards: from.getCards("e").filter((card) => !to.isMin() && to.canEquip(card, false)),
        };
      });
      const list = plans.map(({ from, to, cards }) => [
        from,
        {
          createDialog: [
            "转转：选择装备移给" + get.translation(to) + "，或受到伤害",
            cards,
            [
              [["hurt", "受到伤害"], ...(!cards.length ? [["disabled", "移动装备（无法移动）"]] : [])],
              "textbutton",
            ],
          ],
          forced: true,
          selectButton: 1,
          filterButton: (button) => button.link !== "disabled",
          sstMoveValues: cards.map((card) => [
            card,
            (get.attitude(from, to) * get.value(card, to)) / 5 - get.value(card, from),
          ]),
          sstHurtValue: get.damageEffect(from, player, from),
          ai: (button) =>
            button.link === "hurt"
              ? _status.event.sstHurtValue
              : (_status.event.sstMoveValues.find((pair) => pair[0] === button.link)?.[1] ?? -Infinity),
        },
      ]);
      const results = await player.chooseButtonOL(list).forResult();
      for (const plan of plans) {
        const selected = results[plan.from.playerid]?.links?.[0];
        if (plan.cards.includes(selected)) plan.card = selected;
        else plan.hurt = true;
      }
      for (const { from, to, card, hurt } of plans) {
        if (!from.isIn()) continue;
        if (hurt) await from.damage(1, player);
        else if (
          card &&
          to.isIn() &&
          from.getCards("e").includes(card) &&
          !to.isMin() &&
          to.canEquip(card, false)
        )
          await to.equip(card);
      }
    },
    ai: {
      order: 7,
      result: {
        player(player) {
          return game
            .filterPlayer((target) => target.countCards("e") > 0)
            .reduce((sum, target) => sum + get.damageEffect(target, player, player), 0) > 0
            ? 1
            : 0;
        },
      },
    },
  },
};
