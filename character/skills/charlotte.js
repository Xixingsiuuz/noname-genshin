import { game, get, ui, _status } from "../../../../noname.js";

const tag = "sst_zhenxiang_cards";
export function remaining(record) {
  return record.target.getExpansions(tag).filter((card) => record.cards.includes(card));
}
// Synchronous AI-only projection: native distance ignores selected equipment;
// native armor AI respects unequip2. Always restore both before returning.
export function projectedUses(player, target, covered = []) {
  const selected = ui.selected.cards;
  const ownTag = Object.getOwnPropertyDescriptor(target, "hasSkillTag");
  const hasTag = target.hasSkillTag;
  const armorCovered = covered.some(
    (card) => target.getCards("e").includes(card) && get.subtype(card) === "equip2",
  );
  try {
    ui.selected.cards = [...(selected || []), ...covered];
    if (armorCovered)
      target.hasSkillTag = function (name, ...args) {
        return name === "unequip2" || hasTag.call(this, name, ...args);
      };
    return player
      .getCards("h")
      .filter(
        (card) =>
          !covered.includes(card) &&
          player.canUse(card, target, undefined, true) &&
          get.effect(target, card, player, player) > 0,
      ).length;
  } finally {
    ui.selected.cards = selected;
    if (armorCovered) {
      if (ownTag) Object.defineProperty(target, "hasSkillTag", ownTag);
      else delete target.hasSkillTag;
    }
  }
}
export function coverScore(player, target, card, selected = []) {
  const before = projectedUses(player, target, selected);
  const after = projectedUses(player, target, [...selected, card]);
  // More covered cards than likely uses risk the full original-X penalty.
  if (after < selected.length + 1) return -1;
  const value = get.value(card, target);
  const attitude = get.attitude(player, target);
  return (after - before) * 8 + (attitude < 0 ? value : 6 - value);
}
async function finish(player) {
  const record = player.storage.sst_zhenxiang;
  if (!record) return;
  delete player.storage.sst_zhenxiang;
  const cards = remaining(record);
  if (!cards.length) {
    if (player.isIn()) {
      game.trySkillAudio("sst_zhenxiang_success_voice", player, true);
      await player.draw(record.x);
    }
    return;
  }
  if (record.target.isIn()) {
    game.trySkillAudio("sst_zhenxiang_failure_voice", player, true);
    await record.target.gain(cards, "gain2");
    if (player.isIn())
      await player.chooseToDiscard("he", record.x, true, `真相：弃置${record.x}张牌`).set("prompt2", false);
  } else await record.target.loseToDiscardpile(cards);
}
export default {
  sst_zhenxiang: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseUseBegin" },
    group: ["sst_zhenxiang_expose", "sst_zhenxiang_end"],
    filter: () => game.players.some((p) => p.isIn() && p.countCards("he")),
    async content(event, trigger, player) {
      const result = await player
        .chooseTarget("真相：你可以选择一名角色", (card, owner, target) => target.countCards("he") > 0)
        .set("prompt2", false)
        .set("ai", (target) => {
          const uses = Math.max(
            projectedUses(player, target),
            ...target.getCards("he").map((card) => projectedUses(player, target, [card])),
          );
          return uses ? uses - get.attitude(player, target) / 3 : 0;
        })
        .forResult();
      const target = result.targets?.[0];
      if (!result.bool || !target?.isIn()) return;
      const choice = await player
        .choosePlayerCard(target, "he", [1, target.countCards("he")], "真相：选择要置于武将牌上的牌")
        .set("prompt2", false)
        .set("ai", (button) => {
          return coverScore(
            player,
            target,
            button.link,
            ui.selected.buttons.map((item) => item.link),
          );
        })
        .forResult();
      if (!choice.bool || !target.isIn()) return;
      const cards = choice.cards || choice.links || [];
      if (!cards.length || cards.some((card) => !target.getCards("he").includes(card))) return;
      player.logSkill("sst_zhenxiang", target);
      game.trySkillAudio("sst_zhenxiang_start_voice", player, true);
      const record = { target, cards: cards.slice(), x: cards.length, phase: trigger };
      player.storage.sst_zhenxiang = record;
      const next = target.addToExpansion(cards, target, "giveAuto");
      next.gaintag.add(tag);
      await next;
    },
    subSkill: {
      start_voice: { audio: "ext:原神/audio/charlotte/skill:7:ogg" },
      remove_voice: { audio: "ext:原神/audio/charlotte/skill:3:ogg" },
      success_voice: { audio: "ext:原神/audio/charlotte/skill:3:ogg" },
      failure_voice: { audio: "ext:原神/audio/charlotte/skill:3:ogg" },
      expose: {
        audio: false,
        locked: false,
        forced: true,
        popup: false,
        trigger: { player: "useCardToPlayer" },
        filter(event, player) {
          const r = player.storage.sst_zhenxiang;
          return (
            !!r &&
            event.target === r.target &&
            event.getParent("phaseUse") === r.phase &&
            remaining(r).length > 0
          );
        },
        async content(event, trigger, player) {
          const r = player.storage.sst_zhenxiang;
          if (!r || !r.target.isIn()) return;
          const cards = remaining(r);
          if (!cards.length) return;
          let card = cards[0];
          if (cards.length > 1) {
            const result = await player
              .chooseButton(["真相：将一张牌置入弃牌堆", cards], true)
              .set("ai", (button) => -get.value(button.link, r.target) * get.attitude(player, r.target))
              .forResult();
            card = result.links?.[0];
          }
          if (!card || !remaining(r).includes(card)) return;
          game.trySkillAudio("sst_zhenxiang_remove_voice", player, true);
          await r.target.loseToDiscardpile(card);
        },
      },
      end: {
        audio: false,
        locked: false,
        forced: true,
        popup: false,
        trigger: { player: "phaseEnd" },
        filter: (event, player) => !!player.storage.sst_zhenxiang,
        async content(event, trigger, player) {
          await finish(player);
        },
      },
    },
    ai: { threaten: 1.5 },
  },
  sst_zhenxiang_cards: {
    charlotte: true,
    marktext: "相",
    intro: { content: "expansion", markcount: "expansion" },
  },
  sst_baoshe: {
    audio: false,
    locked: false,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return game.players.some((p) => p !== player && p.isIn() && p.countCards("h") > player.countCards("h"));
    },
    async content(event, trigger, player) {
      game.trySkillAudio("sst_baoshe_voice", player, true);
      const others = game.players
        .filter((p) => p !== player && p.isIn() && p.countCards("h") > player.countCards("h"))
        .sortBySeat(_status.currentPhase || player);
      for (const donor of others) {
        if (!player.isIn()) break;
        if (!donor.isIn() || donor.countCards("h") <= player.countCards("h")) continue;
        const result = await donor
          .chooseCard("he", "报社：你可以交给夏洛蒂一张牌")
          .set("prompt2", false)
          .set("ai", (card) => (get.attitude(donor, player) > 0 ? 6 - get.value(card, donor) : -1))
          .forResult();
        const card = result.cards?.[0];
        if (
          result.bool &&
          player.isIn() &&
          donor.isIn() &&
          donor.countCards("h") > player.countCards("h") &&
          card &&
          donor.getCards("he").includes(card)
        )
          await donor.give(card, player);
      }
    },
    subSkill: { voice: { audio: "ext:原神/audio/charlotte/skill:3:ogg" } },
    ai: {
      order: 2,
      result: {
        player(player) {
          return game.players.some(
            (p) =>
              p !== player &&
              p.isIn() &&
              p.countCards("h") > player.countCards("h") &&
              get.attitude(p, player) > 0,
          )
            ? 1
            : 0;
        },
      },
    },
  },
};
