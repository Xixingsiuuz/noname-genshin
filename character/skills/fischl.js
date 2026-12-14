import { playRuzhenSummon } from "../../ui/effects/ruzhen/summon.js";
import { lib, game, get, ui, _status } from "../../../../noname.js";

export const bottomFour = () => Array.from(ui.cardPile.childNodes).slice(-4).reverse();
const pending = (player) => !player.storage.sst_simeng_result;
const thunderSha = () => ({ name: "sha", nature: "thunder", isCard: true });
export function pileBackup(card, selection = _status.event) {
  // _wuxie uses nouse=true: it runs precontent later under _wuxie, after
  // chooseToUse has finished. Preserve that original selection context/filter.
  const sourceChoice = ["chooseToUse", "chooseToRespond"].includes(selection?.name) ? selection : null;
  const sourceFilter = sourceChoice ? sourceChoice._backup?.filterCard || sourceChoice.filterCard : null;
  return {
    audio: false,
    sourceSkill: "sst_ruzhen",
    log: false,
    sstRuzhenCard: card,
    filterCard: () => false,
    selectCard: -1,
    manualConfirm: true,
    viewAs: { name: card.name, nature: card.nature, suit: card.suit, number: card.number, isCard: true },
    filterOk() {
      return bottomFour().includes(card);
    },
    async precontent(event, trigger, player) {
      const parent = event.getParent();
      const choice = sourceChoice || parent;
      const filter = sourceFilter || choice._backup?.filterCard || choice.filterCard;
      const wrongWuxie =
        parent.name === "_wuxie" &&
        (card.name !== "wuxie" || (choice.id != null && parent.id != null && choice.id !== parent.id));
      if (
        !bottomFour().includes(card) ||
        !player.hasSkill("sst_ruzhen") ||
        wrongWuxie ||
        (choice.player && choice.player !== player) ||
        typeof filter !== "function" ||
        !filter.call(choice, card, player, choice)
      ) {
        event.result.bool = false;
        event.result.cancel = true;
        return;
      }
      event.result.card = card;
      event.result.cards = [card];
      delete event.result.skill;
    },
  };
}

// Private display copies share the native special-card hand layout (铃/木牛流马).
// They are excluded from the owner's card iterator; the real cards stay in the pile.
const views = new WeakMap();
function installRuzhenCardStyle() {
  if (document.getElementById("sst-ruzhen-card-style")) return;
  const style = document.createElement("style");
  style.id = "sst-ruzhen-card-style";
  style.textContent = `
/* 公开状态只标记使命成功，不显示底牌内容。 */
#arena .player.sst-ruzhen-awakened > .count {
  box-shadow: rgba(0,0,0,.2) 0 0 0 1px, rgb(170,131,237) 0 0 5px, rgba(170,131,237,1) 0 0 10px;
  border-radius: 3px;
}
/* 菲谢尔 · 如真 · 幽夜紫晶；仅改变私有底牌预览 */
#arena #me .card.ruzhen-card:not(.selected) {
  box-shadow: rgba(0, 0, 0, 0.2) 0 0 0 1px,
    rgb(170, 131, 237) 0 0 5px, rgba(170, 131, 237, 1) 0 0 10px;
}
/* 同原生 glows 的扩散参数，仅换颜色；不覆盖红色 selected::after。 */
#arena #me .card.ruzhen-card.selected { box-shadow: rgba(0, 0, 0, 0.2) 0 0 0 1px; }
#arena #me .card.ruzhen-card > .gaintag {
  color: #eee1ff;
  -webkit-text-stroke: 0.2px #67439c;
  text-shadow: -1px 0 #533078, 1px 0 #533078, 0 -1px #533078, 0 1px #533078,
    0 0 3px #aa83ed, 0 0 7px rgba(150, 96, 219, 0.65);
}`;
  document.head.appendChild(style);
}

// Public state only: never broadcast the private bottom-card snapshot.
export function showRuzhenSuccess(player) {
  installRuzhenCardStyle();
  player.classList.add("sst-ruzhen-awakened");
  player.markSkill("sst_ruzhen", null, null, true);
  player.node.count.title = "实际手牌数；菲谢尔还可通过如真使用或打出牌堆底四张牌";
}
export function installFischlReplay() {
  if (typeof document !== "undefined") installRuzhenCardStyle();
  game.videoContent.sstRuzhenSuccess = (player) => {
    if (player) showRuzhenSuccess(player);
  };
  game.videoContent.sstRuzhenView = (player, infos) => {
    if (!player) return;
    player.storage.sst_ruzhen_replay_cards = get.infoCards(infos);
    showRuzhenSuccess(player);
    if (!views.has(player)) startView(player);
    else views.get(player).refresh();
  };
}

export function startView(player) {
  stopView(player);
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
  installRuzhenCardStyle();
  let lastVideoSnapshot = null;
  const copies = new Map();
  const previews = new WeakSet();
  const departures = new Map();
  const materialCards = new WeakSet();
  const appearanceTimers = new Set();
  const summonStops = new Map();
  const nativeMaterialWindow = () => {
    const choice = _status.event;
    return (
      choice?.player === player &&
      ["chooseToUse", "chooseToRespond"].includes(choice.name) &&
      choice.skill &&
      choice.skill !== "sst_ruzhen_direct" &&
      !!lib.skill[choice.skill]?.viewAs &&
      typeof choice.position === "string" &&
      choice.position.includes("s")
    );
  };
  function selectable(card) {
    const choice = _status.event;
    if (
      game.me !== player ||
      !player.hasSkill("sst_ruzhen") ||
      !bottomFour().includes(card) ||
      choice?.player !== player ||
      !["chooseToUse", "chooseToRespond"].includes(choice.name) ||
      !choice.isMine() ||
      (choice.skill && choice.skill !== "sst_ruzhen_direct" && !nativeMaterialWindow())
    )
      return false;
    const filter = choice.skill === "sst_ruzhen_direct" ? choice._backup?.filterCard : choice.filterCard;
    if (!filter?.(card, player, choice)) return false;
    // Use this window's filters, exactly as native hand selection does. A response
    // Shan/Wuxie or a rescue Tao need not have a normal proactive-use target.
    return lib.filter.cardRespondable(card, player, choice);
  }
  function updateSelection() {
    const bound =
      _status.event?.skill === "sst_ruzhen_direct" ? lib.skill.sst_ruzhen_direct?.sstRuzhenCard : null;
    for (const [card, copy] of copies) {
      const valid = selectable(card);
      copy.classList.toggle("selectable", valid);
      copy.classList.toggle("selected", valid && (bound === card || ui.selected.cards.includes(card)));
      copy.setAttribute("aria-disabled", String(!valid));
      copy.style.cursor = valid ? "pointer" : "default";
      if (copy._transform)
        copy.style.transform =
          copy._transform +
          (valid && (bound === card || ui.selected.cards.includes(card)) ? " translateY(-20px)" : "");
    }
  }
  const ownIterator = Object.getOwnPropertyDescriptor(player, "iterableGetCards");
  const originalIterator = player.iterableGetCards;
  function* iterate(position, filter) {
    for (const card of originalIterator.call(this, position, filter)) {
      if (!previews.has(card)) yield card;
    }
    const choice = _status.event;
    // Like 铃, offer these as special hand materials, never as h-zone cards.
    if (
      typeof position === "string" &&
      position.includes("s") &&
      choice?.player === player &&
      ["chooseToUse", "chooseToRespond"].includes(choice.name) &&
      player.hasSkill("sst_ruzhen")
    ) {
      for (const card of bottomFour()) {
        let matches = true;
        if (typeof filter === "function") matches = filter(card);
        else if (typeof filter === "string") matches = get.name(card) === filter;
        else if (Array.isArray(filter)) matches = filter.includes(get.name(card));
        else if (filter && typeof filter === "object")
          matches = Object.entries(filter).every(([key, value]) => {
            const actual = ["name", "type", "subtype", "color", "suit", "number"].includes(key)
              ? get[key](card)
              : card[key];
            return Array.isArray(value) ? value.includes(actual) : value == actual;
          });
        if (matches) {
          materialCards.add(card);
          yield card;
        }
      }
    }
  }
  player.iterableGetCards = iterate;
  let refreshing = false;
  function refresh() {
    if (refreshing) return;
    refreshing = true;
    try {
      const active =
        game.me === player &&
        player.isIn() &&
        (_status.video
          ? Array.isArray(player.storage.sst_ruzhen_replay_cards)
          : player.hasSkill("sst_ruzhen"));
      const cards = active ? (_status.video ? player.storage.sst_ruzhen_replay_cards : bottomFour()) : [];
      if (active && !_status.video) {
        const infos = get.cardsInfo(cards);
        const key = JSON.stringify(infos);
        if (key !== lastVideoSnapshot) {
          lastVideoSnapshot = key;
          game.addVideo("sstRuzhenView", player, infos);
        }
      }
      const hand = get.is.singleHandcard() ? player.node.handcards1 : player.node.handcards2;
      let changed = false;
      const incoming = [];
      if (!active) departures.clear();
      for (const [card, copy] of copies) {
        if (!cards.includes(card)) {
          // Do not record hidden previews or bottom-window reordering as a loss.
          // Use/respond completion separately retires snapshots before ordering discard.
          if (active && get.position(card, true) !== "c") departures.set(card, copy);
          const index = ui.selected.cards.indexOf(card);
          if (index >= 0) {
            ui.selected.cards.splice(index, 1);
            card.classList.remove("selected");
            const choice = _status.event;
            queueMicrotask(() => {
              if (_status.event === choice && choice?.player === player) game.check();
            });
          }
          summonStops.get(copy)?.();
          summonStops.delete(copy);
          copy.remove();
          copies.delete(card);
          changed = true;
        }
      }
      for (const card of cards) {
        if (copies.has(card)) continue;
        const copy = ui.create.card(undefined, "noclick", true);
        copy.init([card.suit, card.number, card.name, card.nature]);
        copy.classList.add("glows", "sst-ruzhen-preview", "ruzhen-card");
        copy.addGaintag("牌堆底");
        copy.title = "如真：点击使用或打出（最左为牌堆底）";
        previews.add(copy);
        copy.addEventListener(lib.config.touchscreen ? "touchend" : "click", (e) => {
          e.stopPropagation();
          const choice = _status.event;
          if (!selectable(card)) return;
          if (nativeMaterialWindow()) {
            ui.click.card.call(card);
            updateSelection();
            return;
          }
          if (choice.skill === "sst_ruzhen_direct") {
            if (lib.skill.sst_ruzhen_direct?.sstRuzhenCard === card) {
              ui.click.cancel();
              updateSelection();
              return;
            }
            choice.restore();
          }
          lib.skill.sst_ruzhen_direct = pileBackup(card);
          ui.click.skill("sst_ruzhen_direct");
        });
        departures.delete(card);
        copies.set(card, copy);
        copy.style.opacity = "0";
        copy.style.transition = "none";
        incoming.push([card, copy]);
        changed = true;
      }
      // Keep previews after ordinary hands AND native special cards, in bottom-first pile order.
      const ordered = cards.map((card) => copies.get(card));
      const tail = Array.from(hand.childNodes)
        .filter((node) => !node.classList.contains("removing"))
        .slice(-ordered.length);
      if (ordered.length && !ordered.every((copy, i) => tail[i] === copy)) {
        for (const copy of ordered) hand.appendChild(copy);
        changed = true;
      }
      if (changed && game.me === player) {
        ui.updatehl();
        ui.updateh(true);
        // Commit new cards at their final native slot BEFORE enabling transitions.
        // Existing cards keep the native transform transition and slide left.
        for (const [card, copy] of incoming) {
          void copy.offsetWidth;
          const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
          copy.style.transition = reduced ? "none" : "opacity 350ms ease, transform 500ms ease";
          const timer = setTimeout(() => {
            appearanceTimers.delete(timer);
            if (copy.isConnected && copies.get(card) === copy) {
              copy.style.opacity = "1";
              if (!reduced && game.me === player && (_status.video || player.hasSkill("sst_ruzhen"))) {
                summonStops.get(copy)?.();
                summonStops.set(
                  copy,
                  playRuzhenSummon(copy, {
                    duration: 720,
                    host: ui.arena,
                    zIndex: 3,
                    isActive: () =>
                      game.me === player && player.isIn() && (_status.video || player.hasSkill("sst_ruzhen")),
                  }),
                );
              }
            }
          }, 30);
          appearanceTimers.add(timer);
        }
      }
      updateSelection();
    } finally {
      refreshing = false;
    }
  }
  const observer = new MutationObserver(refresh);
  observer.observe(ui.cardPile, { childList: true });
  observer.observe(player.node.handcards1, { childList: true });
  observer.observe(player.node.handcards2, { childList: true });
  const beforeCheck = () => {
    for (let i = ui.selected.cards.length - 1; i >= 0; i--) {
      const card = ui.selected.cards[i];
      if (materialCards.has(card) && (!player.hasSkill("sst_ruzhen") || !bottomFour().includes(card))) {
        ui.selected.cards.splice(i, 1);
        card.classList.remove("selected");
      }
    }
  };
  lib.hooks.checkBegin.push(beforeCheck);
  const checkHook = () => {
    refresh();
    updateSelection();
  };
  const uncheckHook = () => {
    for (const copy of copies.values()) copy.classList.remove("selectable", "selected");
  };
  lib.hooks.checkEnd.push(checkHook);
  lib.hooks.uncheckEnd.push(uncheckHook);
  function route(event) {
    refresh();
    if (game.me !== player || !player.hasSkill("sst_ruzhen")) return;
    if (["useCard", "respond"].includes(event.name)) {
      for (const card of event.cards || []) departures.delete(card);
    } else if (event.name === "cardsDiscard") {
      for (const card of event.cards || []) {
        const copy = departures.get(card);
        if (!copy) continue;
        departures.delete(card);
        if (get.position(card, true) === "d") player.$throw(copy, 1000, false, false, false);
      }
    } else {
      // Only actual recipients from this movement; no source or rule state changes.
      for (const target of game.filterPlayer((current) => event.getg(current).length > 0)) {
        for (const card of event.getg(target)) {
          const copy = departures.get(card);
          if (!copy) continue;
          departures.delete(card);
          // init=false and log=false keep this private animation off the network/log.
          if (target !== player) player.$give(copy, target, false, false, false);
        }
      }
    }
  }
  const timer = setInterval(refresh, 100);
  views.set(player, {
    observer,
    timer,
    copies,
    departures,
    appearanceTimers,
    summonStops,
    refresh,
    beforeCheck,
    route,
    checkHook,
    uncheckHook,
    ownIterator,
    iterate,
  });
  refresh();
}
export function stopView(player) {
  const view = views.get(player);
  if (!view) return;
  view.observer.disconnect();
  clearInterval(view.timer);
  view.departures.clear();
  for (const stop of view.summonStops.values()) stop();
  view.summonStops.clear();
  for (const timer of view.appearanceTimers) clearTimeout(timer);
  for (const [hooks, hook] of [
    [lib.hooks.checkBegin, view.beforeCheck],
    [lib.hooks.checkEnd, view.checkHook],
    [lib.hooks.uncheckEnd, view.uncheckHook],
  ]) {
    const index = hooks.indexOf(hook);
    if (index >= 0) hooks.splice(index, 1);
  }
  for (const copy of view.copies.values()) copy.remove();
  if (player.iterableGetCards === view.iterate) {
    if (view.ownIterator) Object.defineProperty(player, "iterableGetCards", view.ownIterator);
    else delete player.iterableGetCards;
  }
  views.delete(player);
  if (game.me === player) {
    ui.updatehl();
    ui.updateh(true);
  }
}

export default {
  sst_yexun_voice: { audio: "ext:原神/audio/fischl/skill:4:ogg" },
  sst_simeng_success_voice: { audio: "ext:原神/audio/fischl/skill:2:ogg" },
  sst_simeng_failure_voice: { audio: "ext:原神/audio/fischl/skill:2:ogg" },
  sst_ruzhen_use_voice: {
    audio: [
      "ext:原神/audio/fischl/skill/sst_ruzhen_voice1.ogg",
      "ext:原神/audio/fischl/skill/sst_ruzhen_voice2.ogg",
      "ext:原神/audio/fischl/skill/sst_ruzhen_voice3.ogg",
      "ext:原神/audio/fischl/skill/sst_ruzhen_voice4.ogg",
      "ext:原神/audio/fischl/skill/sst_ruzhen_voice5.ogg",
    ],
  },
  sst_yexun: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { global: "useCardToTargeted" },
    filter(event, player) {
      return (
        event.card.name === "sha" &&
        event.card.isCard === true &&
        event.cards?.length === 1 &&
        event.target.isIn() &&
        player.canUse(thunderSha(), event.target, true, false)
      );
    },
    async content(event, trigger, player) {
      const target = trigger.target;
      const result = await player
        .chooseBool(`发动【夜巡】：视为对${get.translation(trigger.target)}使用雷【杀】`)
        .set("prompt2", false)
        .set("choice", get.effect(target, thunderSha(), player, player) > 0)
        .forResult();
      if (!result.bool || !target.isIn() || !player.canUse(thunderSha(), target, true, false)) return;
      player.logSkill("sst_yexun", target);
      game.trySkillAudio("sst_yexun_voice", player, true);
      const next = player.useCard(thunderSha(), target, false);
      next.addCount = false;
    },
    ai: { threaten: 1.5 },
  },
  sst_simeng: {
    audio: false,
    locked: false,
    forced: true,
    dutySkill: true,
    derivation: "sst_ruzhen",
    mod: {
      aiOrder(player, card, order) {
        if (order <= 0 || !pending(player) || player.getHandcardLimit() !== 0) return;
        const hand = player.getCards("h");
        const materials = card.cards?.length ? card.cards : [card];
        if (!materials.some((item) => hand.includes(item))) return;
        if (get.tag(card, "damage")) {
          // A last-hand attack can complete the mission immediately. Otherwise
          // delay damage only while another useful hand card can be consumed.
          if (hand.every((item) => materials.includes(item))) return order + 10;
          const setup = hand.some(
            (item) =>
              !materials.includes(item) &&
              !get.tag(item, "damage") &&
              player.hasUseTarget(item) &&
              player.getUseValue(item) > 0,
          );
          if (setup) return Math.max(0.1, order * 0.25);
        } else if (player.hasUseTarget(card) && player.getUseValue(card) > 0) {
          return order + 10;
        }
      },
    },
    trigger: { player: "phaseDrawBegin2" },
    filter: (event, player) => pending(player),
    async content(event, trigger, player) {
      trigger.sst_simeng_extra = player.getHandcardLimit();
      trigger.num += trigger.sst_simeng_extra;
      trigger.sst_simeng_reduce = true;
    },
    group: ["sst_simeng_draw_voice", "sst_simeng_reduce", "sst_simeng_success", "sst_simeng_failure"],
    subSkill: {
      draw_voice: {
        audio: "ext:原神/audio/fischl/skill:3:ogg",
        locked: false,
        forced: true,
        popup: false,
        trigger: { player: "gainAfter" },
        filter(event, player) {
          const draw = event.getParent();
          if (!pending(player) || draw.name !== "draw" || !event.getg(player).length) return false;
          const phase = draw.getParent();
          return phase.name === "phaseDraw" && phase.sst_simeng_extra > 0 && !phase.sst_simeng_voice_played;
        },
        async content(event, trigger, player) {
          trigger.getParent().getParent().sst_simeng_voice_played = true;
          game.trySkillAudio("sst_simeng_draw_voice", player, true);
        },
      },
      reduce: {
        audio: false,
        locked: false,
        forced: true,
        popup: false,
        trigger: { player: "phaseDrawEnd" },
        filter: (event) => event.sst_simeng_reduce === true,
        async content(event, trigger, player) {
          delete trigger.sst_simeng_reduce;
          player.addSkill("sst_simeng_limit");
          player.addMark("sst_simeng_limit", 1, false);
        },
      },
      limit: {
        charlotte: true,
        locked: false,
        mark: true,
        marktext: "幻",
        intro: { content: "手牌上限永久减少#" },
        mod: {
          maxHandcard(player, num) {
            return num - player.countMark("sst_simeng_limit");
          },
        },
      },
      success: {
        audio: false,
        locked: false,
        forced: true,
        trigger: { source: "damageSource" },
        filter: (event, player) =>
          pending(player) && player.countCards("h") === 0 && player.getHandcardLimit() === 0,
        async content(event, trigger, player) {
          if (!pending(player)) return;
          player.storage.sst_simeng_result = "success";
          game.trySkillAudio("sst_simeng_success_voice", player, true);
          player.awakenSkill("sst_simeng");
          await player.addSkill("sst_ruzhen");
          showRuzhenSuccess(player);
          game.addVideo("sstRuzhenSuccess", player);
          game.broadcast(function (target) {
            target.classList.add("sst-ruzhen-awakened");
            target.markSkill("sst_ruzhen", null, null, true);
          }, player);
        },
      },
      failure: {
        audio: false,
        locked: false,
        forced: true,
        trigger: { player: "dying" },
        filter: (event, player) => pending(player),
        async content(event, trigger, player) {
          if (!pending(player)) return;
          player.storage.sst_simeng_result = "failure";
          game.trySkillAudio("sst_simeng_failure_voice", player, true);
          player.awakenSkill("sst_simeng");
        },
      },
    },
  },
  sst_ruzhen: {
    audio: false,
    locked: true,
    mark: true,
    marktext: "真",
    intro: { content: "菲谢尔可以如手牌般使用或打出牌堆底的四张牌。" },
    enable: ["chooseToUse", "chooseToRespond"],
    init: startView,
    onremove: stopView,
    group: ["sst_ruzhen_movement", "sst_ruzhen_voice_record", "sst_ruzhen_voice"],
    subSkill: {
      voice_record: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: { player: ["useCardBefore", "respondBefore"] },
        filter: (event) => event.cards?.some((card) => bottomFour().includes(card)),
        async content(event, trigger, player) {
          trigger.sst_ruzhen_voice_pending = true;
        },
      },
      voice: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: { player: ["useCard1", "respond"] },
        filter: (event) => event.sst_ruzhen_voice_pending && !event.sst_ruzhen_voice_played,
        async content(event, trigger, player) {
          trigger.sst_ruzhen_voice_played = true;
          game.trySkillAudio("sst_ruzhen_use_voice", player, true);
        },
      },
      movement: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: {
          global: ["gainAfter", "loseAsyncAfter", "cardsDiscardAfter", "useCardAfter", "respondAfter"],
        },
        filter(event, player) {
          return (
            views.has(player) &&
            (["cardsDiscard", "useCard", "respond"].includes(event.name) || typeof event.getg === "function")
          );
        },
        async content(event, trigger, player) {
          views.get(player)?.route(trigger);
        },
      },
    },
    // Human players select the persistent bottom cards directly. Keep the
    // virtual skill entry only for native AI choice, which cannot click previews.
    filter(event, player) {
      return !event.isMine() && bottomFour().some((card) => event.filterCard(card, player, event));
    },
    hiddenCard(player, name) {
      return bottomFour().some((card) => card.name === name);
    },
    chooseButton: {
      dialog() {
        return ui.create.dialog("如真：选择牌堆底的牌", bottomFour(), "hidden");
      },
      filter(button, player) {
        const event = _status.event.getParent();
        return bottomFour().includes(button.link) && event.filterCard(button.link, player, event);
      },
      check(button) {
        const player = _status.event.player;
        return _status.event.getParent().type === "phase" ? player.getUseValue(button.link) : 1;
      },
      backup(links) {
        return pileBackup(links[0]);
      },
      prompt: () => "如真：使用或打出此牌",
    },
    ai: {
      order: 9,
      respondSha: true,
      respondShan: true,
      skillTagFilter(player, tag) {
        return bottomFour().some((card) => card.name === (tag === "respondSha" ? "sha" : "shan"));
      },
    },
  },
};
