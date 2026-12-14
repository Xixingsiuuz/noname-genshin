import { game, get, lib, ui } from "../../../../noname.js";
import { unlimitedBennett } from "../balance.js";
const suits = ["spade", "heart", "club", "diamond"];
export function turnSuits(exclude) {
  return game
    .getGlobalHistory("everything", (e) => e.name === "useCard" && e !== exclude)
    .map((e) => get.suit(e.card))
    .filter((s) => suits.includes(s));
}
// 以常见手牌价值为尺度，逐次重算失血与热诚收益；不预测未知牌或队友救援。
export function bennettDamageCost(player) {
  if (player.hasSkillTag("nodamage")) return 0;
  // 原生普通伤害先扣护甲；被护甲完全抵消时不预算热诚收益。
  if (player.hujia > 0 && !player.hasSkillTag("nohujia")) return 2;
  const rescue =
    player.hp <= 1 &&
    player
      .getCards("hs")
      .some((card) => ["tao", "jiu"].includes(get.name(card, player)) && player.canSaveCard(card, player));
  if (player.hp <= 1 && !rescue) return 100;
  const ready =
    player.hasSkill("sst_recheng") &&
    (unlimitedBennett() || !(player.getStat("triggerSkill").sst_recheng >= 1));
  const count = ready ? new Set(turnSuits()).size : 0;
  const healthCost = player.hp <= 1 ? 10 : player.hp === 2 ? 6 : 4;
  return healthCost - count * 3;
}
export default {
  sst_kaituo: {
    group: "sst_bennett_suits",
    audio: false,
    locked: true,
    forced: true,
    trigger: { player: "useCard" },
    filter(e) {
      return suits.includes(get.suit(e.card));
    },
    async content(event, trigger, player) {
      const same = turnSuits(trigger).includes(get.suit(trigger.card));
      if (!same) {
        game.trySkillAudio("sst_kaituo_draw_voice", player, true);
        await player.draw();
        return;
      }
      game.trySkillAudio("sst_kaituo_hurt_voice", player, true);
      const result = await player
        .chooseToDiscard("开拓：弃置两张牌，或受到1点无来源伤害", 2, "he")
        .set("ai", (card) => {
          return bennettDamageCost(player) / 2 - get.value(card, player);
        })
        .forResult();
      if (!result.bool && player.isIn()) await player.damage(1, "nosource");
    },
    ai: {
      effect: {
        player(card, player) {
          const s = get.suit(card);
          if (!suits.includes(s)) return;
          if (!turnSuits().includes(s)) return [1, 1];
          const cost = bennettDamageCost(player);
          const discard = player
            .getCards("he")
            .filter(
              (c) =>
                c !== card &&
                !(card.cards || []).includes(c) &&
                lib.filter.cardDiscardable(c, player, "sst_kaituo"),
            )
            .map((c) => get.value(c, player))
            .sort((a, b) => a - b);
          const payment = discard.length >= 2 ? Math.min(cost, discard[0] + discard[1]) : cost;
          return [1, -payment / 4];
        },
      },
    },
  },
  sst_recheng: {
    group: "sst_bennett_suits",
    audio: "ext:原神/audio/bennett/skill:3",
    locked: false,
    trigger: { player: "damageEnd" },
    get usable() {
      return unlimitedBennett() ? Infinity : 1;
    },
    check() {
      return true;
    },
    filter() {
      return new Set(turnSuits()).size > 0;
    },
    prompt: "你可以发动【热诚】",
    prompt2: false,
    async content(event, trigger, player) {
      const n = new Set(turnSuits()).size;
      if (!n) return;
      const cards = get.cards(n);
      await game.cardsGotoOrdering(cards);
      // 参照本地谋陆逊连营：每次选择一批牌及其接收者，获得后继续分配。
      try {
        let remaining = cards.slice();
        while (player.isIn()) {
          remaining = remaining.filter((c) => get.position(c, true) === "o");
          if (!remaining.length) break;
          const result = await player
            .chooseButtonTarget({
              createDialog: ["热诚：选择分配的牌和角色", remaining],
              forced: true,
              allowChooseAll: true,
              selectButton: remaining.length === 1 ? -1 : [1, remaining.length],
              filterButton: (button) =>
                remaining.includes(button.link) && get.position(button.link, true) === "o",
              filterTarget: (card, owner, target) => target.isIn(),
              ai1: (button) => Math.max(0.1, Math.abs(get.value(button.link, player))),
              ai2: (target) =>
                (get.attitude(player, target) *
                  ui.selected.buttons.reduce((sum, b) => sum + get.value(b.link, target), 0)) /
                (1 + target.countCards("h") * 0.15),
            })
            .forResult();
          const target = result.targets?.[0];
          const chosen = result.links;
          if (!result.bool || !player.isIn() || !target?.isIn() || !chosen?.length) break;
          if (!chosen.every((c) => remaining.includes(c) && get.position(c, true) === "o")) break;
          remaining = remaining.filter((c) => !chosen.includes(c));
          player.line(target, "green");
          const gain = target.gain({ cards: chosen, animate: "draw" });
          gain.giver = player;
          await gain;
        }
      } finally {
        const leftovers = cards.filter((c) => get.position(c, true) === "o");
        if (leftovers.length) await game.cardsDiscard(leftovers);
      }
    },
    ai: { maixie: true, maixie_hp: true },
  },
  // 只展示原生回合历史，不建立会与规则记录脱节的第二套花色状态。
  sst_bennett_suits: {
    audio: false,
    charlotte: true,
    locked: true,
    forced: true,
    popup: false,
    firstDo: true,
    trigger: { global: ["useCard0", "phaseBefore"] },
    mark: true,
    marktext: "开",
    init(player) {
      player.markSkill("sst_bennett_suits");
    },
    intro: {
      name: "开拓",
      markcount() {
        return new Set(turnSuits()).size;
      },
      content() {
        const used = new Set(turnSuits());
        const names = { spade: "♠黑桃", heart: "♥红桃", club: "♣梅花", diamond: "♦方块" };
        return (
          "本回合被用过的花色：" +
          (suits
            .filter((s) => used.has(s))
            .map((s) => names[s])
            .join("、") || "无")
        );
      },
    },
    content(event, trigger, player) {
      player.markSkill("sst_bennett_suits");
    },
  },
  sst_kaituo_draw_voice: { audio: "ext:原神/audio/bennett/skill:3" },
  sst_kaituo_hurt_voice: { audio: "ext:原神/audio/bennett/skill:3" },
};
