import { installSelectionCount } from "../../ui/selection-count.js";
import { game, ui, get, _status, lib } from "../../../../noname.js";

export function automaticAssignment(cards, player, targets) {
  const map = new Map();
  targets = targets.filter((target) => target.isIn());
  if (!targets.length) return map;
  for (const card of cards) {
    const target = targets.slice().sort((a, b) => score(b) - score(a))[0];
    function score(t) {
      return (
        (get.attitude(player, t) * get.value(card, t)) / (1 + t.countCards("h") + (map.get(t)?.length || 0))
      );
    }
    if (!map.has(target)) map.set(target, []);
    map.get(target).push(card);
  }
  return map;
}

// 与本地司马徽【称好】一致：分批选牌、选择接收者，全部确定后统一移牌。
async function assign(cards, player) {
  const map = new Map();
  let pending = cards.slice();
  while (pending.length && player.isIn()) {
    pending = pending.filter((card) => player.getExpansions("sst_cangmi").includes(card));
    if (!pending.length || !game.hasPlayer((target) => target.isIn())) break;
    let selected;
    if (pending.length === 1) selected = pending.slice();
    else {
      const result = await player
        .chooseCardButton("藏蜜：选择要分配的牌", true, pending, [1, pending.length])
        .set("prompt2", false)
        .set("manualConfirm", true)
        .set("ai", () => (ui.selected.buttons.length === 0 ? 1 : 0))
        .forResult();
      if (!result.bool) break;
      selected = [...new Set(result.links || [])].filter(
        (card) => pending.includes(card) && player.getExpansions("sst_cangmi").includes(card),
      );
      if (!selected.length) break;
    }
    const result = await player
      .chooseTarget("藏蜜：选择一名角色获得所选的牌", true, (card, owner, target) => target.isIn())
      .set("prompt2", false)
      .set("ai", (target) => {
        const held = target.countCards("h") + (map.get(target)?.length || 0);
        return (
          selected.reduce((sum, card) => sum + get.attitude(player, target) * get.value(card, target), 0) /
          (1 + held)
        );
      })
      .forResult();
    const target = result.targets?.[0];
    if (!result.bool || !target?.isIn()) continue;
    selected = selected.filter((card) => player.getExpansions("sst_cangmi").includes(card));
    if (selected.length) map.set(target, [...(map.get(target) || []), ...selected]);
    pending = pending.filter((card) => !selected.includes(card));
  }
  // 托管/超时异常返回或接收者离场时，仅为仍在武将牌上的未有效分配牌补全。
  const seen = new Set();
  for (const [target, assigned] of map) {
    if (!target.isIn()) {
      map.delete(target);
      continue;
    }
    const valid = assigned.filter((card) => player.getExpansions("sst_cangmi").includes(card));
    map.set(target, valid);
    valid.forEach((card) => seen.add(card));
  }
  const rest = cards.filter((card) => !seen.has(card) && player.getExpansions("sst_cangmi").includes(card));
  for (const [target, assigned] of automaticAssignment(
    rest,
    player,
    game.filterPlayer((target) => target.isIn()),
  )) {
    map.set(target, [...(map.get(target) || []), ...assigned]);
  }
  return map;
}

// Re-evaluated by native chooseCard after every selection. Pair lookahead keeps
// the first card attractive when the second unlocks Tonggan's single-loss reward.
function cangmiCardScore(card, player) {
  const selected = ui.selected.cards;
  const stock = player.getExpansions("sst_cangmi").length;
  const growth = stock + 2 <= player.hp ? 2 : 1;
  const tonggan =
    player.hasSkill("sst_tonggan") &&
    game.hasPlayer(
      (target) =>
        target.isIn() &&
        target.countCards("he", (c) => lib.filter.cardDiscardable(c, target, "sst_tonggan")) > 0 &&
        get.effect(target, { name: "guohe" }, player, player) > 0,
    )
      ? 2
      : 0;
  const base = (c) => 5 + growth - get.value(c, player);
  const emergency = (c) =>
    player.hp <= 2 &&
    get.name(c, player) === "tao" &&
    player.countCards("h", (h) => get.name(h, player) === "tao") <= 1;
  if (emergency(card)) return -10;
  if (selected.length) return base(card) + tonggan;
  const partners = player.getCards("he").filter((c) => c !== card && !emergency(c));
  const partner = partners.reduce((best, c) => Math.max(best, base(c) + tonggan), -Infinity);
  return base(card) + (partner > 0 ? tonggan : 0);
}

export default {
  sst_cangmi: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseZhunbeiBegin" },
    marktext: "蜜",
    intro: { content: "expansion", markcount: "expansion" },
    onremove(player) {
      const cards = player.getExpansions("sst_cangmi");
      if (cards.length) player.loseToDiscardpile(cards);
    },
    group: "sst_cangmi_distribute",
    async content(event, trigger, player) {
      installSelectionCount();
      while (player.isIn()) {
        const stock = player.getExpansions("sst_cangmi").length;
        const choice = await player
          .chooseControl("选项一", "选项二", "cancel2")
          .set("prompt", "藏蜜")
          .set(
            "prompt2",
            `选项一：将至多两张自己的牌置于武将牌上。<br>选项二：将牌堆顶X张牌置于武将牌上（X为你武将牌上的牌数）。`,
          )
          .set("ai", () => {
            const scores = player
              .getCards("he")
              .map((card) => cangmiCardScore(card, player))
              .sort((a, b) => b - a);
            const own = scores.slice(0, 2).reduce((n, v) => n + Math.max(0, v), 0);
            const deck = stock * 3;
            return own > deck ? "选项一" : deck > 0 ? "选项二" : "cancel2";
          })
          .forResult();
        if (!player.isIn() || !["选项一", "选项二"].includes(choice.control)) return;
        let cards;
        if (choice.control === "选项一") {
          const result = await player
            .chooseCard("he", [0, 2], "将至多两张牌置于武将牌上")
            .set("prompt2", false)
            .set("manualConfirm", true)
            .set("fanBackToChoice", true)
            .set("fanSelectionCount", true)
            .set("custom", {
              add: {},
              replace: {
                window() {
                  const current = _status.event;
                  if (
                    current?.name !== "chooseCard" ||
                    !current.fanBackToChoice ||
                    !current.isMine() ||
                    !_status.paused
                  )
                    return;
                  ui.click.cancel();
                },
              },
            })
            .set("ai", (card) => cangmiCardScore(card, player))
            .forResult();
          // 子选择已结束；返回首层前清理选牌确认控件。
          ui.create?.confirm?.("");
          if (!player.isIn()) return;
          if (!result.bool) continue;
          cards = result.cards || [];
          if (cards.length > 2 || cards.some((card) => !player.getCards("he").includes(card))) return;
        } else cards = get.cards(player.getExpansions("sst_cangmi").length);
        if (!cards.length) return;
        player.logSkill("sst_cangmi");
        game.trySkillAudio("sst_cangmi_prepare_voice", player, true);
        const next = player.addToExpansion(cards, "giveAuto");
        next.gaintag.add("sst_cangmi");
        await next;
        return;
      }
    },
    subSkill: {
      prepare_voice: { audio: "ext:原神/audio/ororon/skill:4:ogg" },
      distribute_voice: { audio: "ext:原神/audio/ororon/skill:2:ogg" },
      distribute: {
        audio: false,
        locked: false,
        forced: true,
        trigger: { player: "phaseJieshuBegin" },
        filter(event, player) {
          return player.getExpansions("sst_cangmi").length > player.hp;
        },
        async content(event, trigger, player) {
          const cards = player.getExpansions("sst_cangmi").slice();
          game.trySkillAudio("sst_cangmi_distribute_voice", player, true);
          const map = await assign(cards, player);
          const targets = [...map.keys()].sortBySeat(_status.currentPhase || player);
          const list = targets
            .filter((t) => t.isIn())
            .map((t) => [t, map.get(t).filter((c) => player.getExpansions("sst_cangmi").includes(c))])
            .filter((pair) => pair[1].length);
          if (!list.length) return;
          player.line(
            list.map((pair) => pair[0]),
            "green",
          );
          await game
            .loseAsync({
              gain_list: list,
              player,
              cards: list.flatMap((pair) => pair[1]),
              giver: player,
              animate: "giveAuto",
            })
            .setContent("gaincardMultiple");
        },
      },
    },
  },
  sst_tonggan_draw_voice: { audio: "ext:原神/audio/ororon/skill:3:ogg" },
  sst_tonggan_discard_voice: { audio: "ext:原神/audio/ororon/skill:3:ogg" },
  sst_tonggan: {
    audio: false,
    locked: false,
    direct: true,
    trigger: {
      global: [
        "gainAfter",
        "loseAfter",
        "loseAsyncAfter",
        "equipAfter",
        "addJudgeAfter",
        "addToExpansionAfter",
      ],
    },
    filter(event, player) {
      if (event.getlx === false || event.getParent?.()?.name === "loseAsync") return false;
      return (event.getg?.(player)?.length || 0) >= 2 || (event.getl?.(player)?.cards2?.length || 0) >= 2;
    },
    async content(event, trigger, player) {
      // Resolve the two directions independently; the player only chooses a target.
      const effects = [];
      if ((trigger.getg?.(player)?.length || 0) >= 2) effects.push("draw");
      if ((trigger.getl?.(player)?.cards2?.length || 0) >= 2) effects.push("discard");
      const canDiscard = (target) =>
        target.countCards("he", (card) => lib.filter.cardDiscardable(card, target, "sst_tonggan")) > 0;
      for (const effect of effects) {
        if (!player.isIn()) break;
        const draw = effect === "draw";
        const result = await player
          .chooseTarget(
            draw ? "你可以发动【通感】，令一名角色摸一张牌" : "你可以发动【通感】，令一名角色弃置一张牌",
            (card, owner, target) => target.isIn() && (draw || canDiscard(target)),
          )
          .set("prompt2", false)
          .set("ai", (target) =>
            draw
              ? get.effect(target, { name: "draw" }, player, player)
              : get.effect(target, { name: "guohe" }, target, player),
          )
          .forResult();
        const target = result.targets?.[0];
        if (!result.bool || !target?.isIn() || (!draw && !canDiscard(target))) continue;
        player.logSkill("sst_tonggan", target);
        game.trySkillAudio(draw ? "sst_tonggan_draw_voice" : "sst_tonggan_discard_voice", player, true);
        if (draw) await target.draw();
        else
          await target.chooseToDiscard("he", true, 1, (card) =>
            lib.filter.cardDiscardable(card, target, "sst_tonggan"),
          );
      }
    },
  },
};
