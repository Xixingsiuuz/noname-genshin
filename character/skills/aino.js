import { game, get, lib, ui, _status } from "../../../../noname.js";
import { duck, duckOf, canReceiveDuck } from "../../card/aino.js";

const fieldDuck = () => game.findPlayer((player) => duckOf(player));
const cost = (player, target) => Math.max(1, get.distance(player, target));
const canPay = (card, player) => lib.filter.cardDiscardable(card, player, "sst_chongya");

const inDiscardPile = (card) => !card._selfDestroyed && get.position(card, true) === "d";

const payableCards = (player) => player.getCards("he", (card) => card.name !== duck && canPay(card, player));

function moveValue(player, target) {
  const attitude = get.attitude(player, target);
  const next = target.getNext();
  const nextAttitude =
    next !== player && canReceiveDuck(next, { name: duck }) ? get.attitude(player, next) : 0;
  const harm = 2 + target.countCards("e") + (target.hp + (target.hujia || 0) <= 2 ? 1 : 0);
  return (-attitude * harm) / 3 - nextAttitude / 6;
}

function preferredCost(player) {
  const holder = fieldDuck();
  if (!holder) return 0;
  const cards = payableCards(player)
    .map((card) => Math.max(0.2, get.value(card, player) / 3))
    .sort((a, b) => a - b);
  let best = 0;
  let count = 0;
  for (const target of game.filterPlayer()) {
    if (target === player || target === holder || !canReceiveDuck(target, duckOf(holder))) continue;
    const distance = cost(player, target);
    if (distance > cards.length) continue;
    const gain = moveValue(player, target) - cards.slice(0, distance).reduce((sum, value) => sum + value, 0);
    if (gain > best) {
      best = gain;
      count = distance;
    }
  }
  return count;
}

// getGlobalHistory reads the current turn, not all previous turns.
function roundDiscardedEquips(player) {
  const cards = new Set();
  for (const move of game.getGlobalHistory("cardMove")) {
    if (move.name !== "cardsDiscard" && move.position !== ui.discardPile) continue;
    for (const card of move.cards || move.cards2 || []) {
      if (inDiscardPile(card) && get.type(card, null, false) === "equip" && player.hasUseTarget(card))
        cards.add(card);
    }
  }
  return [...cards];
}

export default {
  sst_miaoxie: {
    audio: "ext:原神/audio/aino/skill:2:ogg",
    trigger: { player: "phaseUseEnd" },
    direct: true,
    locked: false,
    filter: (event, player) => roundDiscardedEquips(player).length > 0,
    async content(event, trigger, player) {
      const cards = roundDiscardedEquips(player);
      if (!cards.length) return;
      const choice = await player
        .chooseButton(["妙械：使用任意张装备牌", [cards, "card"]], [1, Infinity])
        .set("manualConfirm", true)
        .set("fanPairedConfirm", true)
        .set("filterButton", (button) => inDiscardPile(button.link) && player.hasUseTarget(button.link))
        .set("ai", (button) => {
          if (ui.selected.buttons.some((other) => get.subtype(other.link) === get.subtype(button.link)))
            return 0;
          return player.getUseValue(button.link);
        })
        .forResult();
      if (!choice.bool || !choice.links?.length) return;
      player.logSkill("sst_miaoxie");
      // Native chooseButton preserves click order; never sort this queue by subtype or seat.
      for (const card of [...new Set(choice.links)]) {
        if (!player.isIn()) break;
        if (!cards.includes(card) || !inDiscardPile(card) || !player.hasUseTarget(card)) continue;
        // Same direct physical-card use as native Yang Hu's rongbei, with no gain/hand step.
        await player.chooseUseTarget({ card, forced: true, nopopup: true });
      }
    },
  },
  sst_chongya: {
    audio: "ext:原神/audio/aino/skill:6:ogg",
    locked: true,
    trigger: { player: "phaseZhunbeiBegin" },
    forced: true,
    filter: (event, player) =>
      !fieldDuck() && canReceiveDuck(player, { name: duck }, true) && player.hasUseTarget({ name: duck }),
    async content(event, trigger, player) {
      if (
        !fieldDuck() &&
        canReceiveDuck(player, { name: duck }, true) &&
        player.hasUseTarget({ name: duck })
      ) {
        const card = game.createCard(duck, "spade", 5);
        card.sst_duck_creatingUse = true;
        try {
          await player.chooseUseTarget({ card, forced: true, nopopup: true });
        } finally {
          delete card.sst_duck_creatingUse;
        }
      }
    },
    group: "sst_chongya_move",
    subSkill: {
      move: {
        audio: "sst_chongya",
        locked: true,
        enable: "phaseUse",
        usable: 1,
        position: "he",
        discard: false,
        lose: false,
        delay: false,
        manualConfirm: true,
        fanPairedConfirm: true,
        complexSelect: true,
        selectCard() {
          const target = ui.selected.targets[0];
          const event = _status.event;
          if (!target && event.isMine?.()) {
            for (const card of ui.selected.cards.splice(0)) {
              card.classList.remove("selected");
              card.updateTransform?.();
            }
          }
          const text = target
            ? "请选择弃置的牌：" + ui.selected.cards.length + "/" + cost(event.player, target)
            : "请选择一名其他角色";
          const label = event.skillDialog?.querySelector?.(".fan-chongya-prompt");
          if (label) label.textContent = text;
          // The native AI chooses cards before targets; retain its joint selection.
          return [0, target ? cost(event.player, target) : Infinity];
        },
        selectTarget: [0, 1],
        filter(event, player) {
          const holder = fieldDuck();
          return (
            holder &&
            game.hasPlayer(
              (target) =>
                target !== player &&
                target !== holder &&
                canReceiveDuck(target, duckOf(holder)) &&
                payableCards(player).length >= cost(player, target),
            )
          );
        },
        filterCard(card, player) {
          const target = ui.selected.targets[0];
          return (
            (!_status.event.isMine?.() || !!target) &&
            card.name !== duck &&
            canPay(card, player) &&
            (!target || ui.selected.cards.length < cost(player, target))
          );
        },
        filterTarget(card, player, target) {
          const holder = fieldDuck();
          return (
            holder &&
            target !== player &&
            target !== holder &&
            canReceiveDuck(target, duckOf(holder)) &&
            ui.selected.cards.length <= cost(player, target) &&
            payableCards(player).length >= cost(player, target)
          );
        },
        filterOk() {
          return (
            ui.selected.targets.length === 1 &&
            ui.selected.cards.length === cost(_status.event.player, ui.selected.targets[0])
          );
        },
        prompt: '<span class="fan-chongya-prompt">请选择一名其他角色</span>',
        prompt2: false,
        async content(event, trigger, player) {
          const { target, cards } = event;
          const holder = fieldDuck();
          const card = holder && duckOf(holder);
          if (
            !card ||
            !canReceiveDuck(target, card) ||
            cards.length !== cost(player, target) ||
            cards.some((item) => !player.getCards("he").includes(item) || !canPay(item, player))
          )
            return;
          const payment = player.discard(cards);
          await payment;
          if (
            payment.done?.cards2?.length === cards.length &&
            duckOf(holder) === card &&
            canReceiveDuck(target, card)
          )
            await target.equip(card);
        },
        check(card) {
          const player = _status.event.player;
          return ui.selected.cards.length < preferredCost(player) ? 100 - get.value(card, player) : 0;
        },
        ai: {
          order: 7,
          result: {
            player(player) {
              return preferredCost(player) ? 1 : 0;
            },
            target(player, target) {
              if (ui.selected.cards.length !== cost(player, target)) return 0;
              return moveValue(player, target) / (get.attitude(player, target) || 1);
            },
          },
        },
      },
    },
  },
};
