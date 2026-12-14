import { game, get, lib } from "../../../../noname.js";

// Only inspect colors actually known to the skill owner; hidden hands remain risks, not facts.
function discardPool(player, target) {
  return target.getDiscardableCards(player, "hej");
}
function known(player, card) {
  return card.isKnownBy(player);
}
function safePool(player, target) {
  return discardPool(player, target).filter((card) => !known(player, card) || get.color(card) !== "red")
    .length;
}
function selfSave(player) {
  return player
    .getCards("hs")
    .some((card) => ["tao", "jiu"].includes(get.name(card, player)) && player.canSaveCard(card, player));
}
// Support strength alone is not evidence that an ally can finish the fight.
export function allyFinishValue(player) {
  const allies = game.filterPlayer((t) => t !== player && t.isIn() && get.attitude(player, t) > 2);
  const enemies = game.filterPlayer((t) => t.isIn() && get.attitude(player, t) < -2);
  return (
    allies.reduce((sum, ally) => {
      const attacks = ally
        .getCards("h")
        .filter(
          (c) => known(player, c) && ["sha", "juedou", "nanman", "wanjian"].includes(get.name(c, ally)),
        ).length;
      const support = ally.hasSkill("qiaosi") || ally.hasSkill("xinfu_jingxie");
      const durability = Math.min(3, Math.max(0, ally.hp));
      const resources = Math.min(4, ally.countCards("h"));
      const strength = (durability * 0.5 + resources * 0.35 + attacks * 1.5) * (support ? 0.25 : 1);
      return sum + strength;
    }, 0) /
    Math.max(
      1,
      enemies.reduce((sum, t) => sum + Math.max(1, t.hp) * 0.6 + t.countCards("h") * 0.15, 0),
    )
  );
}
export function xingluoScore(player, target, n) {
  const pool = discardPool(player, target),
    count = Math.min(n, pool.length);
  const forcedRed = count > safePool(player, target);
  const damage = get.damageEffect(target, player, player);
  const strips = pool.length ? get.effect(target, { name: "guohe" }, player, player) * count : 0;
  let value = damage + strips;
  if (player.hp <= 1 && forcedRed && !selfSave(player)) {
    // A lord's death ends the identity game before allies can capitalize.
    if (get.mode() === "identity" && player.identity === "zhu") return -100;
    const finish = allyFinishValue(player);
    if (finish < 0.65) return -100;
    value -= Math.max(1, 6 / (finish + 0.5));
  }
  return value;
}
export function xingluoCount(player, target) {
  let best = 3;
  for (let n = 4; n <= player.countCharge(); n++)
    if (xingluoScore(player, target, n) > xingluoScore(player, target, best)) best = n;
  return best;
}
export function xingluoDiscardAI(player, target, button) {
  const card = button.link;
  // Black public cards precede unknown hands; never read a hidden card's color/value.
  if (!known(player, card)) return 100;
  if (get.color(card) !== "red") return 200 + get.value(card, target);
  return get.value(card, target);
}

export default {
  sst_xingluo_hurt: { audio: "ext:原神/audio/chongyun/skill:3:ogg" },
  sst_xingluo: {
    audio: "ext:原神/audio/chongyun/skill:3:ogg",
    chargeSkill: 4,
    locked: false,
    direct: true,
    trigger: { player: "phaseUseBegin" },
    filter(e, p) {
      return p.countCharge() >= 3 && game.hasPlayer((t) => t !== p && t.isIn());
    },
    async content(e, t, p) {
      const r = await p
        .chooseTarget("你可以发动【星落】，选择一名角色", (c, p, t) => t !== p && t.isIn())
        .set("prompt2", false)
        .set("ai", (target) => xingluoScore(p, target, xingluoCount(p, target)))
        .forResult();
      const target = r.targets?.[0];
      if (!target || !target.isIn() || p.countCharge() < 3) return;
      let n = 3;
      if (p.countCharge() > 3) {
        const choices = Array.from({ length: p.countCharge() - 2 }, (_, i) => String(i + 3));
        const a = await p
          .chooseControl(...choices, "cancel2")
          .set("prompt", "星落：选择移除的蓄力点数")
          .set("prompt2", false)
          .set("ai", () => String(xingluoCount(p, target)))
          .forResult();
        if (a.control === "cancel2") return;
        n = Number(a.control);
      }
      if (!Number.isInteger(n) || n < 3 || p.countCharge() < n || !target.isIn()) return;
      p.logSkill("sst_xingluo", target);
      p.removeCharge(n);
      // Keep an already committed effect alive through the owner's dying/death sequence.
      e.forceDie = true;
      const amount = Math.min(n, target.countDiscardableCards(p, "hej"));
      if (amount > 0) {
        const result = await p
          .discardPlayerCard(target, "hej", amount, true)
          .set("ai", (button) => xingluoDiscardAI(p, target, button))
          .forResult();
        if (result.bool && result.cards?.some((c) => get.color(c) === "red")) {
          game.trySkillAudio("sst_xingluo_hurt", p, true);
          await p.loseHp();
        }
      }
      if (target.isIn()) await target.damage(1, p);
    },
  },
  sst_quxie: {
    global: "sst_quxie_ai",
    audio: "ext:原神/audio/chongyun/skill:4:ogg",
    locked: true,
    forced: true,
    trigger: { global: "useCardToTargeted" },
    filter(e, p) {
      return e.card.name === "sha" && e.player !== p && e.target.isIn() && get.distance(p, e.target) <= 1;
    },
    async content(e, t, p) {
      const source = t.player,
        target = t.target;
      const eff = get.effect(target, t.card, source, source);
      const r = await source
        .chooseToDiscard(
          "he",
          "驱邪：弃置一张基本牌，否则此杀对该目标无效",
          (c) => get.type(c) === "basic" && lib.filter.cardDiscardable(c, source, "sst_quxie"),
        )
        .set("ai", (c) => (eff > 0 ? 8 - get.value(c) : 0))
        .forResult();
      if (!r.bool) t.getParent().excluded.add(target);
      if (p.isIn()) p.addCharge(1);
    },
    ai: { threaten: 1.5 },
  },
  sst_quxie_ai: {
    ai: {
      effect: {
        target(card, source, target) {
          if (
            card.name !== "sha" ||
            source === target ||
            !game.hasPlayer((p) => p !== source && p.hasSkill("sst_quxie") && get.distance(p, target) <= 1)
          )
            return;
          const materials = card.cards || [];
          const basic = source.getCards(
            "he",
            (c) =>
              get.type(c) === "basic" &&
              c !== card &&
              !materials.includes(c) &&
              lib.filter.cardDiscardable(c, source, "sst_quxie"),
          );
          if (!basic.length) return "zerotarget";
          return [1, 0, 0.7, 0];
        },
      },
    },
  },
};
