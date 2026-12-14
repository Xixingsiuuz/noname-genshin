import { get } from "../../../../noname.js";
export default {
  sst_kangkai: {
    audio: "ext:原神/audio/xingqiu/skill:3:ogg",
    locked: false,
    trigger: { global: "useCardToPlayer" },
    filter(e, p) {
      return e.card.name === "sha" && e.player.isIn() && get.distance(p, e.player) <= 1;
    },
    prompt: "你可以发动【慷慨】",
    prompt2: false,
    logTarget: "player",
    check(e, p) {
      return get.attitude(p, e.player) > 0 && (e.player === p || p.countCards("he") > 0);
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      if (!target.isIn()) return;
      await target.draw();
      // 参照曹昂：受益者为自己时，仅摸牌，不向自己交牌。
      if (target === player) return;
      if (!player.isIn() || !target.isIn() || !player.countCards("he")) return;
      const result = await player
        .chooseCard("he", true, "慷慨：展示并交给其一张牌")
        .set("ai", (card) => {
          const value = get.value(card, player);
          return get.attitude(player, target) > 0 ? get.value(card, target) - value : -value;
        })
        .forResult();
      const card = result.cards?.[0];
      if (!card || !target.isIn() || !player.getCards("he").includes(card)) return;
      await player.showCards([card], "慷慨");
      if (!target.isIn() || !player.getCards("he").includes(card)) return;
      await player.give(card, target);
      if (target.isIn() && target.getCards("h").includes(card) && get.type(card) === "equip")
        await target.chooseUseTarget(card);
    },
    ai: { threaten: 1.2 },
  },
  sst_yulian: {
    audio: "ext:原神/audio/xingqiu/skill:3:ogg",
    locked: true,
    forced: true,
    trigger: { global: "phaseEnd" },
    filter(e, p) {
      return p.countCards("h") < 4;
    },
    async content(e, t, p) {
      await p.drawTo(4);
    },
    ai: { threaten: 1.5 },
  },
};
