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
  (replace ? player.canEquip(card, true) : player.hasEmptySlot("equip1") && player.canEquip(card));

const discardable = (player, zone) =>
  player.getCards(zone, (card) => lib.filter.cardDiscardable(card, player, duck));

// Compare the whole two-damage option against the full, legal discard payment.
function duckDiscardChoice(player, count) {
  const cards = discardable(player, "h")
    .sort((a, b) => get.value(a, player) - get.value(b, player))
    .slice(0, count);
  if (cards.length !== count) return [];
  const cost = cards.reduce((sum, card) => sum + Math.max(0, get.value(card, player)), 0);
  const effect = get.damageEffect(player, null, player);
  let harm = effect >= 0 ? -Math.min(effect, 6) : Math.max(10, -effect * 2);
  if (effect !== 0) {
    const remaining = player.hp - Math.max(0, 2 - (player.hujia || 0));
    harm += remaining <= 0 ? 60 : remaining === 1 ? 12 : remaining === 2 ? 5 : 0;
    const next = player.getNext();
    // A black judgment may stop the duck, helping an ally or sparing an enemy.
    if (next !== player && canReceiveDuck(next, { name: duck }))
      harm -= Math.max(-4, Math.min(4, get.attitude(player, next) / 2));
  }
  return cost <= harm ? cards : [];
}

export const ainoCards = {
  [duck]: {
    derivation: "sst_aino",
    type: "equip",
    subtype: "equip1",
    distance: { attackFrom: -4 },
    fullskin: true,
    image: "ext:原神/image/card/sst_zhongquanchujiya-framed.png",
    destroy(card, position, player, event) {
      // Only the new outside-game duck's native use may pass through ordering.
      if (position === "ordering" && card.sst_duck_creatingUse) return false;
      // 原生 equip 先将旧持有者的实体素材转入 special，再直接装备。
      return (
        position !== "equip" &&
        !(position === "special" && event?.type === "equip" && event.getParent().name === "equip")
      );
    },
    async onEquip(event, trigger, player) {
      const card = event.card.cards[0];
      if (!isAino(player) && card.sst_duck_creatingUse && player.isIn() && duckOf(player) === card)
        playDuckSound("start");
      if (isAino(player)) return;
      const stillEquipped = () => player.isIn() && duckOf(player) === card;
      if (!stillEquipped()) return;
      const equipEvent = event.getParent?.("equip");
      const source = duckTransferSource(equipEvent, card, player, game.players.concat(game.dead || []));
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
      const equips = discardable(player, "e").filter((equip) => equip !== card);
      let discarded = 0;
      if (equips.length) {
        const loss = player.discard(equips);
        await loss;
        discarded += (loss.es || loss.done?.es || []).filter((item) => equips.includes(item)).length;
      }
      if (!stillEquipped()) return;
      const discard = "弃置" + count + "张手牌";
      const damage = "受到2点伤害并判定";
      const selection = player.chooseCard({
        position: "h",
        selectCard: [0, count],
        forced: true,
        prompt: "重拳出击鸭：弃置手牌，或受到2点伤害并判定，有可能弃置重拳出击鸭",
        prompt2: false,
        filterCard: (item) => discardable(player, "h").includes(item),
        filterOk: () => false,
        autochoose: () => false,
        custom: {
          add: {
            card() {
              const current = _status.event;
              if (current !== selection || !current.isMine()) return;
              if (!current.fanDuckControl) {
                current.fanDuckControl = ui.create.control(discard, damage, function (link) {
                  if (_status.event !== current || !stillEquipped()) return;
                  const cards = ui.selected.cards.slice();
                  if (
                    link === discard &&
                    (cards.length !== count || cards.some((item) => !discardable(player, "h").includes(item)))
                  )
                    return;
                  current.result = { bool: true, cards: link === discard ? cards : [], control: link };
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
              const button = current.fanDuckControl.childNodes[0];
              button.classList.toggle("disabled", unavailable);
              button.style.opacity = unavailable ? "0.4" : "";
              button.style.pointerEvents = unavailable ? "none" : "";
              button.setAttribute("aria-disabled", String(unavailable));
            },
          },
          replace: {},
        },
        processAI() {
          const cards = duckDiscardChoice(player, count);
          const preferDiscard = cards.length === count;
          return { bool: true, cards, control: preferDiscard ? discard : damage };
        },
      });
      let choice;
      try {
        choice = await selection.forResult();
      } finally {
        selection.fanDuckControl?.close();
      }
      if (!stillEquipped()) return;
      if (choice.control === discard) {
        const cards = choice.cards || [];
        if (cards.length !== count || cards.some((item) => !discardable(player, "h").includes(item))) return;
        await player.discard(cards);
        discarded += count;
      } else {
        await player.damage(2, "nosource");
        if (!stillEquipped()) return;
        const judged = await player
          .judge(duck, (card) =>
            get.color(card) === "black" ? (get.attitude(player, player.getNext()) > 0 ? 1 : -1) : 0,
          )
          .forResult();
        if (judged.color === "black" && stillEquipped()) await player.discard(card, ui.discardPile);
      }
      if (!stillEquipped()) return;
      const next = player.getNext();
      if (next === player || !canReceiveDuck(next, card)) return;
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
    "锁定技，此牌进入你的装备区时，若你不是爱诺，你弃置装备区的其他牌，然后选择一项：弃置X张手牌（X为你的上家因此弃置的牌数+1）；或受到2点伤害并进行判定，若结果为黑色则将此牌弃置。选项结束后，你将此牌移动至下家的装备区（将对应栏位的原有装备置入弃牌堆）。",
};
