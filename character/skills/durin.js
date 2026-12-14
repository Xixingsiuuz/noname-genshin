import { game, get, lib, ui } from "../../../../noname.js";

const unfinished = "sst_weijing_cards";
const audio = "ext:原神/audio/durin/skill:3:ogg";
const silent = ["tao", "wuzhong", "taoyuan", "wugu"];
const ordering = (card) => get.position(card, true) === "o";

const matching = (use, player) =>
  player.getExpansions(unfinished).filter((card) => get.color(card, false) === get.color(use.card));

function extraTarget(use, player, target) {
  const { card, targets } = use;
  const info = get.info(card);
  if (!target.isIn() || targets.includes(target) || info.allowMultiple === false) return false;
  if (!lib.filter.targetEnabled(card, player, target) || !lib.filter.targetInRange(card, player, target))
    return false;
  // The native use-card pipeline supplies the corresponding target after the primary target is added.
  return (
    !info.singleCard ||
    !info.filterAddedTarget ||
    game.hasPlayer((other) => other.isIn() && info.filterAddedTarget(card, player, other, target))
  );
}

export default {
  sst_weijing: {
    trigger: { player: "damageEnd", source: "damageSource" },
    audio,
    direct: true,
    group: unfinished,
    async content(event, trigger, player) {
      const confirm = await player
        .chooseBool("未竟：亮出牌堆顶两张牌，获得一张，将另一张置于武将牌上")
        .set("prompt2", false)
        .set("choice", true)
        .forResult();
      if (!confirm.bool || !player.isIn()) return;
      player.logSkill("sst_weijing");
      const cards = get.cards(2);
      await game.cardsGotoOrdering(cards);
      const reveal = player.showCards(cards, "未竟").set("closeDialog", false);
      let available, chosen;
      try {
        await reveal;
        available = cards.filter(ordering);
        if (!available.length || !player.isIn()) return;
        const dialog = get.idDialog(reveal.videoId);
        const prompt = "未竟：选择获得的牌";
        const caption = dialog?.querySelector(".caption");
        if (caption) {
          dialog.setCaption(prompt);
          if (!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            caption.animate?.([{ opacity: 0.25 }, { opacity: 1 }], {
              duration: 200,
              easing: "ease-out",
            });
          }
        }
        const next = player
          .chooseButton([prompt, available], true)
          .set("manualConfirm", true)
          .set("filterButton", (button) => get.position(button.link, true) === "o")
          .set(
            "ai",
            (button) =>
              get.value(button.link, player) +
              available
                .filter((card) => card !== button.link)
                .reduce(
                  (sum, card) =>
                    sum +
                    2 /
                      (1 +
                        player
                          .getExpansions(unfinished)
                          .filter((stored) => get.color(stored, false) === get.color(card, false)).length),
                  0,
                ),
          );
        if (dialog) {
          next.set("createDialog", null).set("dialog", reveal.videoId);
        }
        const result = await next.forResult();
        chosen = result.links?.[0];
      } finally {
        if (reveal.videoId != null) game.broadcastAll("closeDialog", reveal.videoId);
      }
      if (!player.isIn() || !available.includes(chosen) || !ordering(chosen)) return;
      await player.gain(chosen, "gain2");
      const rest = available.filter((card) => card !== chosen && ordering(card));
      if (rest.length && player.isIn()) {
        await player.addToExpansion({ cards: rest, source: player, animate: "gain2", gaintag: [unfinished] });
      }
    },
  },
  sst_weijing_cards: {
    charlotte: true,
    marktext: "未",
    intro: { name: "未竟", content: "expansion", markcount: "expansion" },
    onremove(player) {
      const cards = player.getExpansions(unfinished);
      if (cards.length) player.loseToDiscardpile(cards);
    },
  },
  sst_hundun: {
    locked: true,
    forced: true,
    audio: false,
    trigger: { player: "useCard2" },
    filter(use, player) {
      return (
        use.targets?.length > 0 &&
        ["basic", "trick"].includes(get.type(use.card)) &&
        matching(use, player).length > 0
      );
    },
    async content(event, trigger, player) {
      const cards = matching(trigger, player);
      if (!cards.length) return;
      const resultCard = await player
        .chooseButton(["混沌：移去一张同色牌", cards], true)
        .set("manualConfirm", true)
        .set("ai", (button) => 8 - get.value(button.link, player))
        .forResult();
      const chosen = resultCard.links?.[0];
      if (!matching(trigger, player).includes(chosen)) return;
      await player.loseToDiscardpile(chosen);
      if (!silent.includes(trigger.card.name)) game.trySkillAudio("sst_hundun_voice", player, true);
      if (!player.isIn()) return;
      if (!game.hasPlayer((target) => extraTarget(trigger, player, target))) {
        trigger.effectCount++;
        return;
      }
      const result = await player
        .chooseTarget("混沌：选择额外目标", true, (card, owner, target) =>
          extraTarget(trigger, owner, target),
        )
        .set("manualConfirm", true)
        .set("ai", (target) => get.effect(target, trigger.card, player, player))
        .forResult();
      const target = result.targets?.[0];
      if (target && extraTarget(trigger, player, target)) trigger.targets.push(target);
    },
  },
  sst_hundun_voice: { audio },
  sst_zixu: {
    audio: false,
    enable: "phaseUse",
    usable: 1,
    sst_ceshi_auto: true,
    filter(event, player) {
      return player.getExpansions(unfinished).length > 0 || player.countCards("he") > 0;
    },
    chooseButton: {
      dialog(event, player) {
        const dialog = ui.create.dialog("自叙");
        dialog.addText(
          `<div class="text" style="width:fit-content;margin:0 auto;text-align:left;">
            选项一，获得武将牌上的一张牌；<br>
            选项二，将一张手牌或装备牌置于武将牌上。
          </div>`,
        );
        const allowed = (label) =>
          label === "选项一"
            ? player.getExpansions(unfinished).length > 0
            : label === "选项二"
              ? player.countCards("he") > 0
              : true;
        const refresh = () => {
          for (const node of ui.control.querySelectorAll("[data-zixu-option], .control > div")) {
            if (!["选项一", "选项二"].includes(node.link)) continue;
            node.dataset.zixuOption = node.link;
            const disabled = !allowed(node.link);
            node.classList.toggle("disabled", disabled);
            node.style.opacity = disabled ? "0.4" : "";
            node.style.pointerEvents = disabled ? "none" : "";
            node.setAttribute("aria-disabled", String(disabled));
          }
        };
        const guard = (event) => {
          const node = event.target.closest?.("[data-zixu-option]");
          if (node && !allowed(node.link)) {
            event.preventDefault();
            event.stopImmediatePropagation();
          }
        };
        let observer;
        if (typeof MutationObserver !== "undefined" && ui.control) {
          observer = new MutationObserver(refresh);
          observer.observe(ui.control, { childList: true, subtree: true });
          observer.observe(player.node.expansions, { childList: true });
          observer.observe(player.node.handcards1, { childList: true });
          observer.observe(player.node.handcards2, { childList: true });
          observer.observe(player.node.equips, { childList: true });
          ui.control.addEventListener("click", guard, true);
          const close = dialog.close;
          dialog.close = function (...args) {
            observer.disconnect();
            ui.control.removeEventListener("click", guard, true);
            return close.apply(this, args);
          };
        }
        return dialog;
      },
      chooseControl() {
        return ["选项一", "选项二", "cancel2"];
      },
      check(event, player) {
        return player.getExpansions(unfinished).length
          ? "选项一"
          : player.countCards("he")
            ? "选项二"
            : "cancel2";
      },
      backup(result) {
        const gain = result.control === "选项一";

        return {
          audio: false,
          sourceSkill: "sst_zixu",
          manualConfirm: !gain,
          fanPairedConfirm: !gain,
          sst_ceshi_auto: gain,

          position: "he",
          selectCard: gain ? 0 : 1,
          filterCard(card, player) {
            return !gain && player.getCards("he").includes(card);
          },

          discard: false,
          lose: false,
          delay: false,

          check(card) {
            return 6 - get.value(card);
          },

          async content(event, trigger, player) {
            let card;

            const refund = () => {
              const stat = player.getStat("skill");
              if (stat.sst_zixu > 0) stat.sst_zixu--;
            };

            if (gain) {
              const cards = player.getExpansions(unfinished);

              if (!cards.length) {
                refund();
                return;
              }

              const result = await player
                .chooseButton(["自叙：获得一张“未竟”", cards], 1)
                .set("manualConfirm", true)
                .set("fanPairedConfirm", true)
                .set("filterButton", (button) => player.getExpansions(unfinished).includes(button.link))
                .set("ai", (button) => get.value(button.link, player))
                .forResult();

              card = result.links?.[0];

              if (!result.bool || !player.isIn() || !player.getExpansions(unfinished).includes(card)) {
                refund();
                return;
              }
            } else {
              card = event.cards?.[0];

              if (!player.isIn() || !player.getCards("he").includes(card)) {
                refund();
                return;
              }
            }

            game.trySkillAudio("sst_zixu_voice", player, true);

            if (gain) {
              await player.gain(card, "gain2");
            } else {
              await player.addToExpansion({
                cards: [card],
                source: player,
                animate: "give",
                gaintag: [unfinished],
              });
            }
          },
        };
      },
      prompt(result) {
        return result.control === "选项一" ? "自叙：选择获得的一张“未竟”" : "自叙：选择放置的一张牌";
      },
    },
    ai: {
      order: 7,
      result: {
        player(player) {
          return player.getExpansions(unfinished).length
            ? 1
            : Math.max(0, ...player.getCards("he").map((card) => (6 - get.value(card, player)) / 3));
        },
      },
    },
  },
  sst_zixu_voice: {
    audio: [
      "ext:原神/audio/durin/skill/sst_zixu1.ogg",
      "ext:原神/audio/durin/skill/sst_zixu2.ogg",
      "ext:原神/audio/durin/skill/sst_zixu3.ogg",
    ],
  },
};
