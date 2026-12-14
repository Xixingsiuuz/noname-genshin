import { game, get } from "../../../../noname.js";

function previousColor(player, current) {
  const history = player.getAllHistory("useCard", (evt) => evt !== current && evt.card.name === "sha");
  const last = history[history.length - 1];
  return last ? (last.sst_canguang_color ?? get.color(last.card, player)) : undefined;
}
function different(card, player, current) {
  const before = previousColor(player, current),
    color = get.color(card, player);
  return card.name === "sha" && before !== undefined && color !== "unsure" && color !== before;
}
function handMaterials(card, player) {
  const cards = card.cards?.length ? card.cards : [card];
  return cards.length > 0 && cards.every((item) => player.getCards("h").includes(item));
}
function usedFromHand(use, player) {
  const cards = use.cards || [];
  if (!cards.length) return false;
  const losses = player.getHistory("lose", (loss) => loss.getParent() === use);
  return cards.every((card) => losses.some((loss) => loss.hs?.includes(card)));
}

export default {
  sst_zhuying: {
    audio: "ext:原神/audio/clorinde/skill:2:ogg",
    logAudio: () => false,
    locked: true,
    forced: true,
    trigger: { player: "useCardToPlayered" },
    filter(event) {
      return event.card.name === "sha" && event.isFirstTarget;
    },
    async content(event, trigger, player) {
      const use = trigger.getParent();
      if (use.sst_zhuying_processed) return;
      use.sst_zhuying_processed = true;
      if (player.countMark("sst_zhuying") >= 2) {
        player.removeMark("sst_zhuying", 2, false);
        use.effectCount++;
        use.sst_zhuying_draw = true;
        game.trySkillAudio("sst_zhuying", player, true);
      } else {
        player.addMark("sst_zhuying", 1, false);
        game.trySkillAudio("sst_zhuying_gain_voice", player, true);
      }
    },
    marktext: "影",
    intro: { content: "mark" },
    group: "sst_zhuying_draw",
    subSkill: {
      gain_voice: { audio: "ext:原神/audio/clorinde/skill:2:ogg" },
      draw: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: { player: "useCardAfter" },
        filter(event) {
          return event.sst_zhuying_draw === true && !event.sst_zhuying_drawn;
        },
        async content(event, trigger, player) {
          trigger.sst_zhuying_drawn = true;
          if (player.isIn()) await player.draw(2);
        },
      },
    },
    ai: {
      effect: {
        player(card, player) {
          if (card.name !== "sha" || player.countMark("sst_zhuying") < 2) return;
          // 额外结算保留原生敌友伤害评价；摸牌收益按整牌分摊。
          const targets = Math.max(
            1,
            game.countPlayer((target) => player.canUse(card, target)),
          );
          return [2, 0.8 / targets];
        },
      },
    },
  },
  sst_canguang: {
    audio: "ext:原神/audio/clorinde/skill:2:ogg",
    logAudio: () => false,
    locked: true,
    forced: true,
    priority: 1,
    trigger: { player: "useCard1" },
    filter(event) {
      return event.card.name === "sha";
    },
    async content(event, trigger, player) {
      const eligible = different(trigger.card, player, trigger) && usedFromHand(trigger, player);
      trigger.sst_canguang_color = get.color(trigger.card, player);
      if (!eligible) return;
      game.trySkillAudio("sst_canguang", player, true);
      if (trigger.addCount !== false) {
        trigger.addCount = false;
        const stat = player.getStat("card");
        if (stat.sha > 0) stat.sha--;
      }
    },
    mod: {
      cardUsable(card, player) {
        if (handMaterials(card, player) && different(card, player)) return Infinity;
      },
      aiOrder(player, card, num) {
        // 先使用不消耗正常额度的杀，后续选牌按最新历史重新判断。
        if (num > 0 && handMaterials(card, player) && different(card, player)) return num + 0.5;
      },
    },
  },
};
