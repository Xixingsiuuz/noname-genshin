import { lib, game, get, ui, _status } from "../../../../noname.js";

export function lingRecords(player) {
  return player.storage.sst_yinling_records || [];
}
export function usesLing(event, player) {
  return lingRecords(player).some((r) => event.cards?.some((c) => r.cards.includes(c)));
}
export function yinlingPool() {
  const cards = new Set();
  for (const move of game.getGlobalHistory("cardMove")) {
    if (move.name === "cardsDiscard" || (move.name === "lose" && move.position === ui.discardPile)) {
      for (const card of move.cards || []) if (get.position(card, true) === "d") cards.add(card);
    }
  }
  return [...cards];
}
const sameSuit = (cards) =>
  cards.length === 2 && cards[0] !== cards[1] && get.suit(cards[0], false) === get.suit(cards[1], false);
const hasPair = (cards) =>
  cards.some((card, i) =>
    cards.slice(i + 1).some((other) => get.suit(card, false) === get.suit(other, false)),
  );
export function lingDiscardable(owner, target) {
  const marked = new Set(lingRecords(owner).flatMap((r) => r.cards));
  return target
    .getCards("hej")
    .filter((card) => marked.has(card) && lib.filter.cardDiscardable(card, target, "sst_pixie"));
}
function clearLing(player) {
  const cards = new Set(lingRecords(player).flatMap((r) => r.cards));
  delete player.storage.sst_yinling_records;
  for (const target of [...game.players, ...game.dead]) {
    const removable = [...cards].filter(
      (card) =>
        !game.players.some(
          (other) => other !== player && lingRecords(other).some((r) => r.cards.includes(card)),
        ),
    );
    target.removeGaintag("sst_yinling", removable);
  }
}
export default {
  sst_yinling: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseEnd" },
    filter() {
      return hasPair(yinlingPool());
    },
    async content(event, trigger, player) {
      const pool = yinlingPool();
      if (!hasPair(pool)) return;
      const validCards = () => ui.selected.buttons.map((button) => button.link);
      const result = await player
        .chooseButtonTarget({
          createDialog: ["银翎：选择两张同花色牌与一名角色", pool],
          prompt2: false,
          forced: false,
          canHidden: false,
          selectButton: [0, 2],
          selectTarget: [0, 1],
          complexSelect: true,
          manualConfirm: true,
          fanPairedConfirm: true,
          filterButton(button) {
            return (
              get.position(button.link, true) === "d" &&
              (!ui.selected.buttons.length ||
                get.suit(button.link, false) === get.suit(ui.selected.buttons[0].link, false))
            );
          },
          filterTarget: (card, owner, target) => target.isIn(),
          filterOk: () =>
            sameSuit(validCards()) &&
            validCards().every((c) => get.position(c, true) === "d") &&
            ui.selected.targets.length === 1 &&
            ui.selected.targets[0].isIn(),
          ai1(button) {
            const selected = validCards();
            if (
              !selected.length &&
              !pool.some(
                (c) =>
                  c !== button.link &&
                  get.position(c, true) === "d" &&
                  get.suit(c, false) === get.suit(button.link, false),
              )
            )
              return 0;
            const recipients = ui.selected.targets.length ? ui.selected.targets : game.filterPlayer();
            return Math.max(
              0,
              ...recipients.map(
                (target) => get.attitude(player, target) * (get.value(button.link, target) + 2),
              ),
            );
          },
          ai2(target) {
            const value = validCards().reduce((sum, card) => sum + get.value(card, target), 0);
            return (get.attitude(player, target) * (value + 4)) / (1 + target.countCards("h") / 5);
          },
        })
        .forResult();
      const cards = result.links,
        target = result.targets?.[0];
      if (
        !result.bool ||
        !target?.isIn() ||
        !cards ||
        !sameSuit(cards) ||
        cards.some((card) => !pool.includes(card) || get.position(card, true) !== "d")
      )
        return;
      player.logSkill("sst_yinling", target);
      game.trySkillAudio("sst_yinling_give_voice", player, true);
      (player.storage.sst_yinling_records ||= []).push({ cards: cards.slice() });
      await target.gain(cards, "gain2");
      const held = cards.filter((card) => target.getCards("he").includes(card));
      if (held.length) target.addGaintag(held, "sst_yinling");
    },
    onremove: clearLing,
    group: ["sst_yinling_draw", "sst_yinling_expire", "sst_yinling_mark"],
    subSkill: {
      give_voice: { audio: "ext:原神/audio/lanyan/skill:4:ogg" },
      use_voice: { audio: "ext:原神/audio/lanyan/skill:3:ogg" },
      mark: {
        audio: false,
        forced: true,
        locked: false,
        popup: false,
        trigger: { global: ["gainAfter", "loseAfter", "loseAsyncAfter", "equipAfter", "addJudgeAfter"] },
        filter: (event, player) => lingRecords(player).length > 0,
        async content(event, trigger, player) {
          const marked = new Set(lingRecords(player).flatMap((r) => r.cards));
          for (const target of game.players) {
            const cards = target.getCards("he").filter((c) => marked.has(c));
            if (cards.length) target.addGaintag(cards, "sst_yinling");
          }
        },
      },
      draw: {
        audio: false,
        forced: true,
        locked: false,
        popup: false,
        trigger: { global: ["useCard", "respond"] },
        filter: usesLing,
        async content(event, trigger, player) {
          game.trySkillAudio("sst_yinling_use_voice", player, true);
          for (const target of [player, trigger.player].sortBySeat(_status.currentPhase || player))
            if (target.isIn()) await target.draw(1, "nodelay");
        },
      },
      expire: {
        audio: false,
        charlotte: true,
        forced: true,
        popup: false,
        firstDo: true,
        priority: 100,
        trigger: { player: "phaseBegin" },
        filter: (event, player) => lingRecords(player).length > 0,
        async content(event, trigger, player) {
          clearLing(player);
        },
      },
    },
  },
  sst_pixie: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { global: "damageBegin4" },
    filter: (event, player) =>
      event.num > 0 &&
      game.hasNature(event) &&
      event.player.isIn() &&
      lingDiscardable(player, event.player).length > 0,
    async content(event, trigger, player) {
      const target = trigger.player;
      if (!target.isIn() || !lingDiscardable(player, target).length) return;
      const result = await target
        .chooseCard("hej", true, "辟邪：弃置一张“翎”")
        .set("prompt2", false)
        .set("filterCard", (card) => lingDiscardable(player, target).includes(card))
        .set("ai", (card) => 10 - get.value(card, target))
        .forResult();
      const card = result.cards?.[0];
      if (!result.bool || !target.isIn() || !lingDiscardable(player, target).includes(card)) return;
      await target.discard(card);
      if (target.getCards("hej").includes(card)) return;
      trigger.cancel();
      game.trySkillAudio("sst_pixie_voice", player, true);
    },
    subSkill: { voice: { audio: "ext:原神/audio/lanyan/skill:3:ogg" } },
  },
};
