import { lib, game, get, ui, _status } from "../../../../noname.js";
const drills = ["zhengsu_leijin", "zhengsu_bianzhen", "zhengsu_mingzhi"];
export const emptySlots = (player) => [1, 2, 3, 4, 5].filter((i) => player.hasEmptySlot(i));
const available = (card) => !!get.position(card, true);
export function installSaraEquipNames() {
  const prototype = lib.element.Player.prototype;
  const native = prototype.$addVirtualEquip;
  if (native.sstSaraNames) return;
  function render(card, cards) {
    const result = native.call(this, card, cards);
    if (card.name?.startsWith("sst_yanzhen_") && cards?.length === 1) {
      game.broadcastAll(
        (player, material) => {
          for (const node of player.node.equips.childNodes) {
            if (
              !node.name?.startsWith("sst_yanzhen_") ||
              node.cards?.length !== 1 ||
              node.cards[0] !== material
            )
              continue;
            // Reuse the real card's native visual layers. Keep the virtual card's
            // identity, text, event listeners and equipment-slot bookkeeping.
            for (const key of ["image", "background", "avatar", "framebg"]) {
              const source = material.node[key];
              const previous = node.node[key];
              if (source) {
                const layer = source.cloneNode(true);
                if (previous) previous.replaceWith(layer);
                else node.insertBefore(layer, node.firstChild);
                node.node[key] = layer;
              } else if (previous && (key === "avatar" || key === "framebg")) {
                previous.remove();
                delete node.node[key];
              }
            }
            for (const cls of ["fullskin", "fullimage", "fullborder"]) {
              node.classList.toggle(cls, material.classList.contains(cls));
            }
            for (const key of [
              "backgroundImage",
              "backgroundSize",
              "backgroundPosition",
              "backgroundRepeat",
            ]) {
              node.style[key] = material.style[key];
            }
            const name = get.translation({ name: material.name, nature: material.nature });
            node.node.name2.innerHTML = `${get.translation(node.suit)}${get.strNumber(node.number)} [${name}]`;
          }
        },
        this,
        cards[0],
      );
    }
    return result;
  }
  render.sstSaraNames = true;
  prototype.$addVirtualEquip = render;
}
export function lostBlack(event, player, area) {
  const loss = event.getl?.(player);
  return (loss?.[area] || []).filter((card) => get.color(card, player) === "black");
}
export function lostBlackSha(event, player) {
  const loss = event.getl?.(player);
  return (loss?.hs || []).filter((card) => {
    const snapshot = loss.vcard_map?.get(card) || card;
    return get.name(snapshot, false) === "sha" && get.color(snapshot, false) === "black";
  });
}
export function canPlaceLostSha(event, player) {
  const cards = lostBlackSha(event, player);
  return cards.length > 0 && cards.length <= emptySlots(player).length && cards.every(available);
}
export function validSaraAllocation(moved, cards, slots) {
  if (!Array.isArray(moved) || moved.length !== slots.length + 1 || moved[0].length) return false;
  if (moved.slice(1).some((row) => !Array.isArray(row) || row.length > 1)) return false;
  const assigned = moved.slice(1).flat();
  return (
    assigned.length === cards.length &&
    new Set(assigned).size === cards.length &&
    cards.every((card) => assigned.includes(card))
  );
}
export const wojieDiscardCount = (player) => player.storage.sst_wojie_count || 0;
// Evaluate only legal hand/equipment discards; opposing hidden hands use a
// neutral estimate rather than reading their identities.
export function wojieDiscardPools(player) {
  return game
    .filterPlayer((target) => target !== player && target.countDiscardableCards(player, "he") > 0)
    .map((target) => {
      const attitude = get.attitude(player, target);
      return target
        .getDiscardableCards(player, "he")
        .map((card) => {
          const value = target.getCards("e").includes(card) ? get.value(card, target) : 4;
          return (-attitude * value) / 5;
        })
        .filter((value) => value > 0)
        .sort((a, b) => b - a);
    })
    .filter((pool) => pool.length);
}
export function wojieChainValue(pools, costs, limit) {
  const take = (count) => {
    const remaining = pools.map((pool) => pool.slice());
    const ranked = remaining
      .map((pool, index) => ({ index, value: pool[0] || 0 }))
      .sort((a, b) => b.value - a.value);
    let score = 0;
    for (const { index, value } of ranked.slice(0, count)) {
      score += value;
      remaining[index].shift();
    }
    return { score, remaining: remaining.filter((pool) => pool.length) };
  };
  const stop = take(limit).score;
  if (!costs.length || !pools.length) return stop;
  const chain = take(Math.max(0, limit - 1));
  return Math.max(stop, chain.score - costs[0] + wojieChainValue(chain.remaining, costs.slice(1), limit + 1));
}
export function wojieSelfDiscardScore(player, card, limit) {
  const cost = get.value(card, player);
  if (
    !player.getCards("e").includes(card) ||
    get.color(card, player) !== "black" ||
    !player.hasSkill("sst_wojie")
  )
    return -cost;
  const costs = player
    .getDiscardableCards(player, "e")
    .filter((other) => other !== card && get.color(other, player) === "black")
    .map((other) => get.value(other, player))
    .sort((a, b) => a - b);
  const pools = wojieDiscardPools(player);
  // Other targets selected in this same activation still resolve once. Reserve
  // their expected cards before estimating the nested activation's proceeds.
  const reserved = pools.map((pool) => pool.slice());
  reserved.sort((a, b) => b[0] - a[0]);
  for (const pool of reserved.slice(0, Math.max(0, limit - 1))) pool.shift();
  return (
    -cost +
    wojieChainValue(
      reserved.filter((pool) => pool.length),
      costs,
      limit + 1,
    )
  );
}
export function wojieDiscardTargetScore(player, target, limit) {
  const cards = target.getDiscardableCards(player, "he");
  if (!cards.length) return 0;
  if (target === player) return Math.max(...cards.map((card) => wojieSelfDiscardScore(player, card, limit)));
  const equipment = target.getCards("e");
  return Math.max(
    ...cards.map(
      (card) =>
        (-get.attitude(player, target) * (equipment.includes(card) ? get.value(card, target) : 4)) / 5,
    ),
  );
}
function createCover(type) {
  const name = `sst_yanzhen_${type}`;
  if (lib.card[name]) return;
  lib.translate[name] = "严阵";
  lib.translate[name + "_info"] = `原本是一张${get.translation(type)}牌，置入装备栏。`;
  lib.card[name] = {
    type,
    originalType: type,
    derivation: "sst_sara",
    fullskin: true,
    ai: { basic: { equipValue: 2 } },
    cardPrompt(card) {
      return `原本是一张${get.translation(type)}牌，被置入${get
        .subtypes(card)
        .map((i) => get.translation(i))
        .join("、")}栏。`;
    },
    // Native lose/gain expands the virtual equipment into its real materials.
    // Do not redirect those materials or remove the gain event's selected card.
  };
  game.finishCard(name);
}
export default {
  sst_yanzhen: {
    audio: "ext:原神/audio/sara/skill:3:ogg",
    locked: true,
    group: "sst_yanzhen_place",
    init() {
      installSaraEquipNames();
      for (const type of ["basic", "trick", "equip"]) game.broadcastAll(createCover, type);
    },
    trigger: { global: "phaseUseBegin" },
    direct: true,
    filter(event, player) {
      return (
        player.countCards("e", (card) => get.color(card, player) === "black") > 0 &&
        drills.some((id) => !event.player.hasSkill(id))
      );
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      const result = await player
        .chooseCard(
          "e",
          `严阵：选择交给${get.translation(target)}的黑色牌`,
          (card) => get.color(card, player) === "black",
        )
        .set("prompt2", false)
        .set("manualConfirm", true)
        .set("fanPairedConfirm", true)
        .set("ai", (card) => (get.attitude(player, target) > 0 ? 8 - get.value(card, player) : 0))
        .forResult();
      const card = result.cards?.[0];
      if (!result.bool || !target.isIn() || !player.getCards("e").includes(card)) return;
      player.logSkill("sst_yanzhen", target);
      await target.gain(card, player, "give");
      if (!target.isIn()) return;
      const available = drills.filter((id) => !target.hasSkill(id));
      if (!available.length) return;
      const choice = await player
        .chooseButton(["严阵：选择整肃类型", [available, "vcard"]], true)
        .set("prompt2", false)
        .set("ai", (button) => {
          const cards = target.getCards("h");
          if (button.link[2] === "zhengsu_bianzhen")
            return Math.max(
              ...["spade", "heart", "club", "diamond"].map(
                (suit) => cards.filter((c) => get.suit(c, target) === suit).length,
              ),
            );
          if (button.link[2] === "zhengsu_mingzhi") return target.needsToDiscard() >= 2 ? 2 : 0;
          return new Set(cards.map((c) => get.number(c))).size >= 3 ? 2.5 : 0.5;
        })
        .forResult();
      const name = choice.links?.[0]?.[2];
      if (!name || !target.isIn() || target.hasSkill(name)) return;
      target.addTempSkill(name, { player: ["phaseDiscardAfter", "phaseAfter"] });
      target.addTempSkill("sst_yanzhen_reward", { player: ["phaseDiscardAfter", "phaseAfter"] });
      target.markAuto("sst_yanzhen_reward", [{ owner: player, name }]);
      target.popup(name, "thunder");
    },
    subSkill: {
      reward: {
        charlotte: true,
        forced: true,
        popup: false,
        onremove: true,
        trigger: { player: "phaseDiscardEnd" },
        async content(event, trigger, player) {
          const entries = player.getStorage("sst_yanzhen_reward").slice();
          player.storage.sst_yanzhen_reward = [];
          for (const { owner, name } of entries) {
            if (!player.isIn()) break;
            if (!player.storage[name]) {
              player.popup("整肃失败", "fire");
              continue;
            }
            player.popup("整肃成功", "wood");
            game.log(player, "整肃成功");
            game.trySkillAudio(
              owner === player ? "sst_yanzhen_self_voice" : "sst_yanzhen_other_voice",
              owner,
              true,
            );
            await player.chooseDrawRecover(2, "整肃奖励：摸两张牌或回复1点体力", true);
          }
        },
      },
    },
  },
  sst_yanzhen_self_voice: { audio: "ext:原神/audio/sara/skill:3:ogg" },
  sst_yanzhen_other_voice: { audio: "ext:原神/audio/sara/skill:3:ogg" },
  sst_yanzhen_place_voice: { audio: "ext:原神/audio/sara/skill:3:ogg" },
  sst_yanzhen_full_voice: { audio: "ext:原神/audio/sara/skill:1:wav" },
  sst_yanzhen_overflow_voice: { audio: "ext:原神/audio/sara/skill:1:wav" },
  sst_wojie_discard_voice: { audio: "ext:原神/audio/sara/skill:3:ogg" },
  sst_wojie_count: { charlotte: true, onremove: true },
  sst_yanzhen_place: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    sourceSkill: "sst_yanzhen",
    trigger: {
      player: "loseAfter",
      global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
    },
    filter(event, player) {
      const cards = lostBlackSha(event, player);
      return cards.length > 0 && (cards.length > emptySlots(player).length || canPlaceLostSha(event, player));
    },
    async content(event, trigger, player) {
      const cards = lostBlackSha(trigger, player);
      const empty = emptySlots(player);
      if (cards.length > empty.length) {
        game.trySkillAudio(
          empty.length ? "sst_yanzhen_overflow_voice" : "sst_yanzhen_full_voice",
          player,
          true,
        );
        return;
      }
      const origins = new Map(cards.map((card) => [card, card.parentNode]));
      if (canPlaceLostSha(trigger, player) && cards.length === 1) {
        const fixed = cards.length === 1 ? cards[0] : null;
        let result;
        if (empty.length === 1) {
          result = { bool: true, links: [empty[0]] };
        } else {
          const dialog = ui.create.dialog(
            fixed ? "严阵：选择空装备栏" : "严阵：选择一张牌和空装备栏",
            cards,
            "hidden",
          );
          if (fixed) {
            const button = dialog.buttons.find((button) => button.link === fixed);
            button.classList.add("selected");
            button.style.pointerEvents = "none";
            dialog.buttons = dialog.buttons.filter((item) => item !== button);
          }
          dialog.add([emptySlots(player).map((i) => [i, get.translation(`equip${i}`)]), "tdnodes"]);
          result = await player
            .chooseButton(dialog, fixed ? 1 : 2, true)
            .set("closeDialog", true)
            .set(
              "filterButton",
              (button) =>
                !ui.selected.buttons.length || typeof button.link !== typeof ui.selected.buttons[0].link,
            )
            .set("prompt2", false)
            .set("fanPairedConfirm", false)
            .set("manualConfirm", true)
            .set("filterOk", () => {
              const links = ui.selected.buttons.map((button) => button.link);
              const card = fixed || links.find((link) => typeof link !== "number");
              const slot = links.find((link) => typeof link === "number");
              return (
                links.length === (fixed ? 1 : 2) &&
                cards.includes(card) &&
                available(card) &&
                card.parentNode === origins.get(card) &&
                emptySlots(player).includes(slot)
              );
            })
            .set("ai", (button) => {
              if (typeof button.link === "number") {
                const slot = button.link;
                const matching = player
                  .getCards("h")
                  .filter((card) => get.subtypes(card).includes(`equip${slot}`));
                return 5 - Math.max(0, ...matching.map((card) => get.equipValue(card, player))) + slot / 20;
              }
              const owner = get.owner(button.link);
              return (
                3 +
                (owner && owner !== player
                  ? (-get.attitude(player, owner) * get.value(button.link, owner)) / 5
                  : 0)
              );
            })
            .forResult();
        }
        const card = fixed || result.links?.find((link) => typeof link !== "number");
        const slot = result.links?.find((link) => typeof link === "number");
        if (
          result.bool &&
          cards.includes(card) &&
          available(card) &&
          card.parentNode === origins.get(card) &&
          emptySlots(player).includes(slot)
        ) {
          player.logSkill("sst_yanzhen_place");
          game.trySkillAudio("sst_yanzhen_place_voice", player, true);
          const type = get.type2(card, false);
          game.broadcastAll(createCover, type);
          const virtual = get.autoViewAs({ name: `sst_yanzhen_${type}` }, [card]);
          virtual.subtypes = [`equip${slot}`];
          await player.equip(virtual);
        }
      } else if (canPlaceLostSha(trigger, player)) {
        const slots = emptySlots(player);
        const result = await player
          .chooseToMove("严阵：将全部黑色【杀】分配至空装备栏", true)
          .set("list", [
            ["待分配", cards.slice()],
            ...slots.map((slot) => [get.translation(`equip${slot}`), []]),
          ])
          .set("fanPairedConfirm", false)
          .set("filterMove", (from, to, moved) => {
            if (typeof to !== "number") return true;
            return to === 0 || moved[to].length < 1;
          })
          .set(
            "filterOk",
            (moved) =>
              validSaraAllocation(moved, cards, slots) &&
              player.isIn() &&
              cards.every((card) => available(card) && card.parentNode === origins.get(card)) &&
              moved.slice(1).every((row, index) => !row.length || player.hasEmptySlot(slots[index])),
          )
          .set("processAI", () => {
            const moved = [[], ...slots.map(() => [])];
            const ranked = slots
              .map((slot, index) => ({
                slot,
                index,
                cost: Math.max(
                  0,
                  ...player
                    .getCards("h")
                    .filter((card) => get.subtypes(card).includes(`equip${slot}`))
                    .map((card) => get.equipValue(card, player)),
                ),
              }))
              .sort((a, b) => a.cost - b.cost || b.slot - a.slot);
            cards.forEach((card, index) => moved[ranked[index].index + 1].push(card));
            return moved;
          })
          .forResult();
        if (
          result.bool &&
          player.isIn() &&
          validSaraAllocation(result.moved, cards, slots) &&
          cards.every((card) => available(card) && card.parentNode === origins.get(card)) &&
          result.moved.slice(1).every((row, index) => !row.length || player.hasEmptySlot(slots[index]))
        ) {
          player.logSkill("sst_yanzhen_place");
          game.trySkillAudio("sst_yanzhen_place_voice", player, true);
          for (let index = 0; index < slots.length; index++) {
            const card = result.moved[index + 1][0];
            if (!card) continue;
            if (
              !player.isIn() ||
              !player.hasEmptySlot(slots[index]) ||
              !available(card) ||
              card.parentNode !== origins.get(card)
            )
              break;
            const type = get.type2(card, false);
            game.broadcastAll(createCover, type);
            const virtual = get.autoViewAs({ name: `sst_yanzhen_${type}` }, [card]);
            virtual.subtypes = [`equip${slots[index]}`];
            await player.equip(virtual);
          }
        }
      }
    },
  },
  sst_wojie: {
    locked: false,
    direct: true,
    trigger: {
      player: "loseAfter",
      global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
    },
    filter(event, player) {
      return lostBlack(event, player, "es").length > 0;
    },
    async content(event, trigger, player) {
      if (player.isIn() && lostBlack(trigger, player, "es").length) {
        const limit = wojieDiscardCount(player) + 1;
        const result = await player
          .chooseTarget(
            `我界：选择至多${limit}名角色，各弃置一张牌`,
            [1, limit],
            (card, user, target) => target.countDiscardableCards(user, "he") > 0,
          )
          .set("prompt2", false)
          .set("manualConfirm", true)
          .set("fanPairedConfirm", true)
          .set("ai", (target) => wojieDiscardTargetScore(player, target, limit))
          .forResult();
        if (!result.bool || !player.isIn() || !result.targets?.length || result.targets.length > limit)
          return;
        const targets = result.targets.filter(
          (target) => target.isIn() && target.countDiscardableCards(player, "he") > 0,
        );
        if (!targets.length) return;
        targets.sortBySeat(_status.currentPhase || player);
        player.addTempSkill("sst_wojie_count", { global: "phaseAfter" });
        player.storage.sst_wojie_count = wojieDiscardCount(player) + 1;
        player.logSkill("sst_wojie", targets);
        game.trySkillAudio("sst_wojie_discard_voice", player, true);
        for (const target of targets) {
          if (!player.isIn()) break;
          if (target.isIn() && target.countDiscardableCards(player, "he") > 0) {
            await player.discardPlayerCard(target, "he", true).set("ai", (button) => {
              if (target === player)
                return wojieSelfDiscardScore(player, button.link, wojieDiscardCount(player));
              return (-get.attitude(player, target) * get.buttonValue(button)) / 5;
            });
          }
        }
      }
    },
  },
};
