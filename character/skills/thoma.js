import { lib, game, get, ui, _status } from "../../../../noname.js";
const weapon = (c, p) => get.subtype(c) === "equip1" && lib.filter.cardDiscardable(c, p);
export default {
  sst_yindu: {
    audio: "ext:原神/audio/thoma/skill:4:ogg",
    locked: false,
    direct: true,
    trigger: { global: "damageBegin1" },
    filter: (e, p) => e.source && e.source !== p && e.source.isIn() && e.num > 0,
    async content(event, trigger, player) {
      const source = trigger.source;
      if (source === player) return;
      const next = player.chooseCard("he", [0, 1], "引渡：选择武器后弃置，或失去1点体力");
      next
        .set("filterCard", weapon)
        .set("prompt2", false)
        .set("manualConfirm", true)
        .set("filterOk", () => false);
      next.set("processAI", () => {
        const benefit = get.attitude(player, trigger.player) > 0 && get.attitude(player, source) < 0;
        if (!benefit) return { bool: false };
        const cards = player
          .getCards("he", (c) => weapon(c, player))
          .sort((a, b) => get.value(a, player) - get.value(b, player));
        if (cards.length && get.value(cards[0], player) < 5)
          return { bool: true, cards: [cards[0]], cost: "weapon" };
        return player.hp > 2 ? { bool: true, cards: [], cost: "hp" } : { bool: false };
      });
      let controls;
      const refresh = (current) => {
        if (current !== next || !next.isMine()) return;
        ui.confirm?.close();
        if (!controls)
          controls = ["弃置武器", "失去体力", "取消"].map((label) =>
            ui.create.control(label, function (link) {
              if (_status.event !== next) return;
              const cards = ui.selected.cards.slice();
              if (
                link === "弃置武器" &&
                (cards.length !== 1 || !player.getCards("he").includes(cards[0]) || !weapon(cards[0], player))
              )
                return;
              next.result = {
                bool: link !== "取消",
                cards: link === "弃置武器" ? cards : [],
                cost: link === "弃置武器" ? "weapon" : "hp",
              };
              controls.forEach((control) => control.close());
              controls = null;
              game.uncheck();
              game.resume();
            }),
          );
        const enabled =
          ui.selected.cards.length === 1 &&
          player.getCards("he").includes(ui.selected.cards[0]) &&
          weapon(ui.selected.cards[0], player);
        const button = controls[0].childNodes[0];
        button.classList.toggle("disabled", !enabled);
        button.style.opacity = enabled ? "" : "0.4";
        button.style.pointerEvents = enabled ? "" : "none";
        button.setAttribute("aria-disabled", String(!enabled));
      };
      lib.hooks.checkEnd.push(refresh);
      let result;
      try {
        result = await next.forResult();
      } finally {
        lib.hooks.checkEnd.remove(refresh);
        controls?.forEach((control) => control.close());
      }
      if (!result.bool || !source.isIn()) return;
      if (result.cost === "weapon") {
        const card = result.cards?.[0];
        if (!card || !player.getCards("he").includes(card) || !weapon(card, player)) return;
        player.logSkill("sst_yindu", source);
        await player.discard(card);
      } else {
        player.logSkill("sst_yindu", source);
        await player.loseHp();
      }
      if (!source.isIn()) return;
      const answer = await source
        .chooseControl("受到伤害", "防止伤害")
        .set("prompt", "引渡：选择一项")
        .set("prompt2", false)
        .set("ai", () =>
          get.damageEffect(source, player, source) >
          get.damageEffect(trigger.player, source, source) * trigger.num
            ? 0
            : 1,
        )
        .forResult();
      if (answer.index === 0) await source.damage(1, player);
      else trigger.cancel();
    },
  },
  sst_jiachen: {
    audio: "ext:原神/audio/thoma/skill:3:ogg",
    locked: false,
    direct: true,
    trigger: {
      global: [
        "loseAfter",
        "equipAfter",
        "addJudgeAfter",
        "gainAfter",
        "loseAsyncAfter",
        "addToExpansionAfter",
      ],
    },
    filter(event, player) {
      return (
        !player.storage.sst_jiachen_used && game.hasPlayer((t) => t.isIn() && event.getl?.(t)?.es?.length > 0)
      );
    },
    async content(event, trigger, player) {
      const targets = game
        .filterPlayer((t) => trigger.getl?.(t)?.es?.length > 0)
        .sortBySeat(_status.currentPhase || player);
      for (const target of targets) {
        if (player.storage.sst_jiachen_used || !target.isIn()) continue;
        const ok = await player
          .chooseBool("你可以发动【家臣】，令" + get.translation(target) + "获得1点护甲")
          .set("prompt2", false)
          .set("ai", () => target.hujia < 5 && get.attitude(player, target) > 0)
          .forResult();
        if (!ok.bool) continue;
        player.storage.sst_jiachen_used = true;
        player.addTempSkill("sst_jiachen_used", "phaseAfter");
        player.logSkill("sst_jiachen", target);
        await target.changeHujia(1, "gain", 5);
      }
    },
  },
  sst_jiachen_used: { charlotte: true, onremove: true },
};
