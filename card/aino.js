import { lib, get, ui, game, _status } from "../../../noname.js";

import {
  duckBackgroundOpacity,
  duckAnimationOpacity,
  duckSpinAsset,
  duckAnimationSize,
  duckMoveDuration,
  duckTransferSource,
  playDuckTransfer,
} from "../ui/aino-duck-transfer.js";

// Broadcast sound separately from animation; each client uses its own audio settings.
function playDuckSound(kind) {
  game.broadcastAll(function (sound) {
    if (!lib.config.background_audio || !["start", "loop"].includes(sound)) return;
    game.playAudio("ext:原神/audio/aino/effects/duck-" + sound + ".mp3");
  }, kind);
}

export const duck = "sst_zhongquanchujiya";
export const duckOf = (player) => player.getCards("e").find((card) => card.name === duck);
export const isAino = (player) => [player.name, player.name1, player.name2].includes("sst_aino");
export const canReceiveDuck = (player, card, replace = true) =>
  player.isIn() &&
  !player.isMin() &&
  (replace ? player.canEquip(card, true) : player.hasEmptySlot("equip2") && player.canEquip(card));

const discardable = (player, zone) =>
  player.getCards(zone, (card) => lib.filter.cardDiscardable(card, player, duck));

function nextRecipient(player, card) {
  const seen = new Set([player]);
  for (let next = player.getNext(); next && !seen.has(next); next = next.getNext()) {
    if (canReceiveDuck(next, card)) return next;
    seen.add(next);
  }
}

function thunderCost(player) {
  const effect = get.damageEffect(player, null, player, "thunder");
  if (!effect) return 0;
  const remaining = player.hp - Math.max(0, 2 - (player.hujia || 0));
  const danger = remaining <= 0 ? (player.isZhu ? 120 : 65) : remaining === 1 ? 12 : 0;
  return (
    danger +
    (effect > 0 ? -Math.min(6, effect) : Math.max(10, -effect * 2) / (1 + Math.min(2, player.hujia || 0)))
  );
}

// 只根据公开手牌数估算下家是否会接着弃牌。
export function routeCost(viewer, first, card, count) {
  let total = 0,
    weight = 1;
  const seen = new Set();
  for (let target = first; target && !seen.has(target); target = nextRecipient(target, card)) {
    seen.add(target);
    const side = Math.max(-1, Math.min(1, get.attitude(viewer, target) / 4));
    const armor = target.getEquip(2);
    const replace = armor && armor !== card ? get.value(armor, target) : 0;
    if (isAino(target)) {
      total += weight * side * (replace - 10);
      break;
    }
    const damage = thunderCost(target);
    const pay = target.countCards("h") >= count && count * 4 <= damage;
    total += weight * side * (replace + (pay ? count * 4 : damage));
    if (!pay && damage >= 65) break;
    count = pay ? count + 1 : 1;
    weight *= 0.65;
  }
  return total;
}

function duckChoice(player, card, count, discard, damage, back) {
  const cards = discardable(player, "h")
    .sort((a, b) => get.value(a, player) - get.value(b, player))
    .slice(0, count);
  const cost = cards.reduce((sum, item) => sum + get.value(item, player), 0);
  const next = nextRecipient(player, card);
  let harm = thunderCost(player);
  if (harm && player.isLinked()) {
    for (const other of game.filterPlayer((target) => target !== player && target.isLinked())) {
      harm += Math.max(-1, Math.min(1, get.attitude(player, other) / 4)) * thunderCost(other);
    }
  }
  const options = [{ control: damage, cards: [], cost: harm + routeCost(player, next, card, 1) }];
  if (cards.length === count)
    options.push({ control: discard, cards, cost: cost + routeCost(player, next, card, count + 1) });
  if (discardable(player, "e").includes(card)) options.push({ control: back, cards, cost: cost + harm + 1 });
  return { bool: true, ...options.sort((a, b) => a.cost - b.cost)[0] };
}

export const ainoCards = {
  [duck]: {
    derivation: "sst_aino",
    type: "equip",
    subtype: "equip2",
    // 传递动画已单独等待，避免嵌套装备事件结束时逐层延迟。
    equipDelay: false,
    fullskin: true,
    image: "ext:原神/image/card/sst_zhongquanchujiya-framed.png",
    skills: ["sst_zhongquanchujiya_guard"],
    destroy(card, position) {
      return position === "discardPile";
    },
    async onEquip(event, trigger, player) {
      const card = event.card.cards[0];
      if (isAino(player)) return;
      const stillEquipped = () => player.isIn() && duckOf(player) === card;
      if (!stillEquipped()) return;
      const equipEvent = event.getParent?.("equip");
      const source = duckTransferSource(equipEvent, card, player, game.players.concat(game.dead || []));
      if (!source && card.sst_duck_previousDiscard === undefined) playDuckSound("start");
      if (source) {
        playDuckSound("loop");
        const base = lib.assetURL + "extension/原神/image/effects/aino/";
        const duration = duckMoveDuration(game.getExtensionConfig("原神", "developer_duck_move_duration"));
        const size = duckAnimationSize(game.getExtensionConfig("原神", "developer_duck_animation_size"));
        const spinAsset = duckSpinAsset(game.getExtensionConfig("原神", "developer_duck_spin_speed"));
        const opacity = duckAnimationOpacity(
          game.getExtensionConfig("原神", "developer_duck_animation_opacity"),
        );
        game.addVideo("fanDuckTransfer", player, [
          source.dataset.position,
          spinAsset,
          duration,
          size,
          opacity,
          duckBackgroundOpacity(game.getExtensionConfig("原神", "developer_duck_background_opacity")),
        ]);
        game.broadcastAll(
          playDuckTransfer,
          source,
          player,
          base + spinAsset,
          base + "duck-windmill-v3.png",
          duration,
          size,
          opacity,
          duckBackgroundOpacity(game.getExtensionConfig("原神", "developer_duck_background_opacity")),
        );
        // Native vvfast divides delay by three; retain the configured visual duration.
        await game.delay(0, lib.config?.game_speed === "vvfast" ? duration * 3 : duration);
        if (!stillEquipped()) return;
      }
      const count = (card.sst_duck_previousDiscard || 0) + 1;
      delete card.sst_duck_previousDiscard;
      let discarded = 0;
      const canBack = () => discardable(player, "e").includes(card);
      const discard = "弃置" + count + "张手牌";
      const damage = "受到2点雷电伤害",
        back = "背水";
      const selection = player.chooseCard({
        position: "h",
        selectCard: [0, count],
        forced: true,
        prompt: "重拳出击鸭：请选择一项（背水依次弃手牌、受雷伤、弃置此防具）",
        prompt2: false,
        filterCard: (item) => discardable(player, "h").includes(item),
        filterOk: () => false,
        autochoose: () => false,
        custom: {
          add: {
            card() {
              const current = _status.event;
              if (current !== selection || !current.isMine()) return;
              if (current.promptbar) current.promptbar.textContent = ui.selected.cards.length + "/" + count;
              if (!current.fanDuckControl) {
                current.fanDuckControl = ui.create.control(discard, damage, back, function (link) {
                  if (_status.event !== current || !stillEquipped() || (link === back && !canBack())) return;
                  const cards = ui.selected.cards.slice();
                  if (
                    link === discard &&
                    (cards.length !== count || cards.some((item) => !discardable(player, "h").includes(item)))
                  )
                    return;
                  current.result = { bool: true, cards: link === damage ? [] : cards, control: link };
                  current.fanDuckControl.close();
                  game.uncheck();
                  if (ui.confirm) ui.confirm.close();
                  game.resume();
                });
              }
              current.fanDuckControl.classList.add("fan-skill-buttons");
              ui.updatec();
              const unavailable =
                ui.selected.cards.length !== count ||
                ui.selected.cards.some((item) => !discardable(player, "h").includes(item));
              for (const [index, disabled] of [
                [0, unavailable],
                [2, !canBack()],
              ]) {
                const button = current.fanDuckControl.childNodes[index];
                button.classList.toggle("disabled", disabled);
                button.style.opacity = disabled ? "0.4" : "";
                button.style.pointerEvents = disabled ? "none" : "";
                button.setAttribute("aria-disabled", String(disabled));
              }
            },
          },
          replace: {},
        },
        processAI() {
          return duckChoice(player, card, count, discard, damage, back);
        },
      });
      let choice;
      try {
        choice = await selection.forResult();
      } finally {
        selection.fanDuckControl?.close();
      }
      if (!stillEquipped()) return;
      const allIn = choice.control === back;
      if (allIn && !canBack()) return;
      if (choice.control === discard || allIn) {
        const available = discardable(player, "h");
        let cards = choice.cards || [];
        if (allIn && available.length <= count) cards = available;
        else if (allIn && cards.length !== count) {
          const result = await player
            .chooseCard("h", count, true, "背水：请选择弃置的手牌")
            .set("filterCard", (item) => discardable(player, "h").includes(item))
            .set("ai", (item) => 8 - get.value(item, player))
            .forResult();
          cards = result.cards || [];
        }
        if (
          !stillEquipped() ||
          cards.length !== (allIn ? Math.min(count, discardable(player, "h").length) : count) ||
          !cards.every((item) => discardable(player, "h").includes(item))
        )
          return;
        if (cards.length) {
          const loss = player.discard(cards);
          await loss;
          discarded = (loss.cards2 || loss.done?.cards2 || []).filter((item) => cards.includes(item)).length;
        }
      }
      if (!stillEquipped()) return;
      if (choice.control === damage || allIn) {
        await player.damage(2, "thunder", "nosource");
        if (!stillEquipped()) return;
        if (allIn) {
          if (canBack()) await player.discard(card);
          return;
        }
      }
      const next = nextRecipient(player, card);
      if (!next) return;
      card.sst_duck_previousDiscard = discarded;
      try {
        await next.equip(card);
      } finally {
        delete card.sst_duck_previousDiscard;
      }
    },
    ai: { basic: { equipValue: 5 } },
  },
};

export const ainoCardTranslate = {
  [duck]: "重拳出击鸭",
  [duck + "_info"]:
    `锁定技，当你受到非雷电伤害时，防止之。<br>锁定技，此牌进入你的装备区时，若你不是爱诺，你须选择一项：弃置X张手牌（X为你的上家因此弃置的牌数+1）；受到2点雷电伤害。${get.poptip("rule_beishui")}：弃置此牌。然后将此牌置入下家的装备区（可替换原装备）。`,
};
