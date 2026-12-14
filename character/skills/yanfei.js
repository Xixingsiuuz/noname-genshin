import { game, get, ui, _status } from "../../../../noname.js";
const tag = "sst_danhuo";
export function damageUseAncestor(event, user) {
  const seen = new Set();
  for (let parent = event.getParent(); parent && !seen.has(parent); parent = parent.getParent?.()) {
    seen.add(parent);
    if (parent.name === "useCard" && parent.player === user && get.tag(parent.card, "damage")) return parent;
  }
  return null;
}
export function gainedCards(event, target) {
  const cards = event.getg?.(target) || (event.player === target ? event.cards : []) || [];
  return cards.filter((card) => target.getCards("he").includes(card));
}
const standardSuits = ["spade", "heart", "club", "diamond"];
const suits = (player) => [
  ...new Set(
    player
      .getExpansions(tag)
      .map((card) => get.suit(card, false))
      .filter((suit) => standardSuits.includes(suit)),
  ),
];
// Only public equipment is inspected. Hidden hand cards have a neutral estimate.
export function danhuoCoverScore(player, target, card, attack) {
  const attitude = get.attitude(player, target);
  const equipment = target.getCards("e").includes(card);
  const value = equipment ? get.value(card, target) : 4;
  const removal = (-Math.sign(attitude) * value) / 4;
  if (removal <= 0) return removal;
  const missingSuit =
    equipment &&
    standardSuits.includes(get.suit(card, false)) &&
    !suits(player).includes(get.suit(card, false));
  // Stripping armor precedes shaBegin; do not claim to bypass innate skills.
  const armor = attack?.name === "sha" && equipment && get.subtype(card) === "equip2" && attitude < 0;
  return removal + (missingSuit ? 0.35 : 0.1) + (armor ? 1 : 0);
}
function coverPlan(player, target, attack) {
  if (attack?.name !== "sha" || !target?.isIn()) return null;
  let best = null;
  for (const card of target.getCards("he")) {
    const score = danhuoCoverScore(player, target, card, attack);
    if (score > 0 && (!best || score > best.score)) best = { card, score };
  }
  return best;
}
function projectedCoverPlan(player, target, attack) {
  const plan = coverPlan(player, target, attack);
  if (!plan) return null;
  // A multi-target Sha still grants only one cover. Attribute that benefit once.
  const candidates = [...new Set([...(ui.selected.targets || []), target])];
  let bestTarget = target,
    bestScore = -Infinity;
  for (const candidate of candidates) {
    const score = coverPlan(player, candidate, attack)?.score || 0;
    if (score > bestScore) {
      bestScore = score;
      bestTarget = candidate;
    }
  }
  return bestTarget === target ? plan : null;
}
export default {
  sst_danhuo_cover_voice: { audio: "ext:原神/audio/yanfei/skill:3:ogg" },
  sst_danhuo_burn_voice: { audio: "ext:原神/audio/yanfei/skill:3:ogg" },
  sst_fashou_voice: {
    audio: [
      "ext:原神/audio/yanfei/skill/sst_fashou_voice1.wav",
      "ext:原神/audio/yanfei/skill/sst_fashou_voice2.wav",
      "ext:原神/audio/yanfei/skill/sst_fashou_voice3.ogg",
      "ext:原神/audio/yanfei/skill/sst_fashou_voice4.ogg",
      "ext:原神/audio/yanfei/skill/sst_fashou_voice5.ogg",
    ],
  },
  sst_fashou_used: { charlotte: true },
  sst_danhuo: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "useCardToPlayered" },
    filter(event) {
      return (
        event.isFirstTarget &&
        event.card.name === "sha" &&
        event.targets.some((t) => t.isIn() && t.countCards("he"))
      );
    },
    marktext: "丹",
    intro: { content: "expansion", markcount: "expansion" },
    onremove(player) {
      const cards = player.getExpansions(tag);
      if (cards.length) player.loseToDiscardpile(cards);
    },
    group: "sst_danhuo_burn",
    ai: {
      // Native AI checks this only while evaluating effects, never as a rule mod.
      ignoreSkill: true,
      skillTagFilter(player, name, arg) {
        if (name !== "ignoreSkill" || arg?.isLink || !player.hasSkill("sst_danhuo")) return false;
        const plan = projectedCoverPlan(player, arg?.target, arg?.card);
        if (!plan || !arg.target.getCards("e").includes(plan.card)) return false;
        return (get.info(plan.card)?.skills || []).includes(arg.skill);
      },
      effect: {
        player(card, player, target, current, linking) {
          if (linking) return;
          const plan = projectedCoverPlan(player, target, card);
          if (plan) return [1, plan.score];
        },
      },
    },
    async content(event, trigger, player) {
      const targets = trigger.targets.slice();
      const result = await player
        .chooseTarget(
          "丹火：选择一名目标取牌",
          (card, owner, target) => targets.includes(target) && target.countCards("he") > 0,
        )
        .set("prompt2", false)
        .set("ai", (target) => coverPlan(player, target, trigger.card)?.score || 0)
        .forResult();
      const target = result.targets?.[0];
      if (!result.bool || !target?.isIn()) return;
      const choice = await player
        .choosePlayerCard(target, "he", "丹火：选择一张牌")
        .set("prompt2", false)
        .set("ai", (button) => danhuoCoverScore(player, target, button.link, trigger.card))
        .forResult();
      const card = (choice.cards || choice.links)?.[0];
      if (!choice.bool || !card || !target.isIn() || !target.getCards("he").includes(card)) return;
      player.logSkill(tag, target);
      const next = player.addToExpansion([card], target, "giveAuto");
      next.gaintag.add(tag);
      await next;
      game.trySkillAudio("sst_danhuo_cover_voice", player, true);
    },
    subSkill: {
      burn: {
        audio: false,
        locked: false,
        enable: "phaseUse",
        usable: 1,
        filter(event, player) {
          return suits(player).length === 4;
        },
        chooseButton: {
          dialog(event, player) {
            return ui.create.dialog("丹火：选择四张花色各不相同的牌", player.getExpansions(tag));
          },
          select: 4,
          filter(button) {
            return (
              standardSuits.includes(get.suit(button.link, false)) &&
              !ui.selected.buttons.some((item) => get.suit(item.link, false) === get.suit(button.link, false))
            );
          },
          check() {
            return 1;
          },
          backup(links) {
            return {
              audio: false,
              filterCard: () => false,
              selectCard: -1,
              filterTarget: true,
              async content(event, trigger, player) {
                const current = player.getExpansions(tag);
                if (
                  links.length !== 4 ||
                  standardSuits.some(
                    (suit) => links.filter((c) => get.suit(c, false) === suit).length !== 1,
                  ) ||
                  links.some((c) => !current.includes(c))
                )
                  return;
                const target = event.targets[0];
                if (!target?.isIn()) return;
                await player.loseToDiscardpile(links);
                game.trySkillAudio("sst_danhuo_burn_voice", player, true);
                if (target.isIn() && player.isIn())
                  await target.damage({ source: player, num: 1, nature: "fire", nocard: true });
              },
              ai: {
                result: {
                  target(player, target) {
                    return get.damageEffect(target, player, target, "fire");
                  },
                },
              },
            };
          },
          prompt: () => "丹火：选择一名角色造成火焰伤害",
        },
        ai: {
          order: 8,
          result: {
            player(player) {
              return suits(player).length === 4 &&
                game.filterPlayer().some((t) => get.damageEffect(t, player, player, "fire") > 0)
                ? 1
                : 0;
            },
          },
        },
      },
    },
  },
  sst_fashou: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { global: ["gainAfter", "loseAsyncAfter"] },
    getIndex(event, player) {
      return game
        .filterPlayer((t) => damageUseAncestor(event, t) && gainedCards(event, t).length > 0)
        .sortBySeat(_status.currentPhase || player);
    },
    filter(event, player, name, target) {
      return (
        !player.hasSkill("sst_fashou_used") &&
        !!target?.isIn() &&
        !!damageUseAncestor(event, target) &&
        gainedCards(event, target).length > 0
      );
    },
    async content(event, trigger, player) {
      const target = event.indexedData;
      if (!target?.isIn() || player.hasSkill("sst_fashou_used") || !damageUseAncestor(trigger, target))
        return;
      const cards = gainedCards(trigger, target);
      if (!cards.length) return;
      const choice = await player
        .chooseBool(`法兽：将${get.translation(target)}获得的牌置于武将牌上？`)
        .set("prompt2", false)
        .set(
          "ai",
          () =>
            get.attitude(player, target) < 0 ||
            (target === player && cards.every((c) => get.value(c, player) < 4)),
        )
        .forResult();
      if (!choice.bool || player.hasSkill("sst_fashou_used")) return;
      const remaining = gainedCards(trigger, target).filter((c) => cards.includes(c));
      if (!remaining.length || !target.isIn() || !player.isIn() || !damageUseAncestor(trigger, target))
        return;
      player.addTempSkill("sst_fashou_used", "phaseAfter");
      player.logSkill("sst_fashou", target);
      const next = player.addToExpansion(remaining, target, "giveAuto");
      next.gaintag.add(tag);
      await next;
      game.trySkillAudio("sst_fashou_voice", player, true);
    },
  },
};
