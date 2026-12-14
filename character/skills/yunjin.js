import { lib, game, get, ui } from "../../../../noname.js";

export const records = (player) => player.getStorage("sst_zhuanqu");
export const variants = (name) =>
  name === "sha" ? [undefined, "fire", "thunder"].map((nature) => ({ name, nature })) : [{ name }];
const available = (player) =>
  [...new Set(game.getGlobalHistory("useCard").map((evt) => evt.card.name))]
    // get.type 不传 "trick" 合并参数，保留 delay 与普通 trick 的区别。
    .filter(
      (name) =>
        lib.card[name] && ["basic", "trick"].includes(get.type(name)) && !records(player).includes(name),
    );
const payable = (player, n) => player.getDiscardableCards(player, "he").length >= n;
const usable = (player, name) => variants(name).filter((card) => player.hasUseTarget(card, null, true));
function recordValue(player, name) {
  // 记录本身没有代价，优先选容易由友方转化为收益的牌；无可用牌也可兑换摸牌。
  return Math.max(
    1,
    ...game.filterPlayer().map((target) => {
      const attitude = get.attitude(player, target);
      return attitude > 0 ? Math.max(0, ...variants(name).map((card) => target.getUseValue(card))) : 0;
    }),
  );
}
function performValue(player, target, names) {
  const attitude = get.attitude(player, target);
  return names.reduce(
    (sum, name) =>
      sum +
      Math.max(0, ...usable(target, name).map((card) => target.getUseValue(card))) * Math.sign(attitude),
    0,
  );
}
const audio = (id, count, ext = "wav") =>
  Array.from({ length: count }, (_, i) => `ext:原神/audio/yunjin/skill/${id}${i + 1}.${ext}`);

export default {
  sst_zhuanqu: {
    audio: false,
    direct: true,
    locked: false,
    trigger: { global: "phaseEnd" },
    filter(event, player) {
      return available(player).length > 0;
    },
    mark: true,
    marktext: "曲",
    onremove: true,
    intro: { content: "已记录：$" },
    async content(event, trigger, player) {
      const names = available(player);
      // 与杜预【灭吴】一致，使用原生 vcard 牌名框，不生成虚构花色、点数。
      const result = await player
        .chooseButton([
          "撰曲：你可以记录一个牌名",
          [names.map((name) => [get.type(name), "", name]), "vcard"],
        ])
        .set("prompt2", false)
        .set("fanPairedConfirm", true)
        .set("selectButton", [0, 1])
        .set(
          "filterOk",
          () =>
            ui.selected.buttons.length === 1 && available(player).includes(ui.selected.buttons[0].link[2]),
        )
        .set("ai", (button) => recordValue(player, button.link[2]))
        .forResult();
      const name = result.links?.[0]?.[2];
      if (!result.bool || !available(player).includes(name)) return;
      player.logSkill("sst_zhuanqu", null, null, null, []);
      game.trySkillAudio("sst_zhuanqu_voice", player, true);
      player.markAuto("sst_zhuanqu", [name]);
    },
    ai: { combo: "sst_yanyi" },
  },
  sst_zhuanqu_voice: { audio: audio("sst_zhuanqu_voice", 8) },
  sst_yanyi_use_voice: { audio: audio("sst_yanyi_use_voice", 5) },
  sst_yanyi_draw_voice: { audio: audio("sst_yanyi_draw_voice", 6) },
  sst_yanyi: {
    audio: false,
    forced: true,
    locked: true,
    trigger: { player: "phaseUseEnd" },
    filter(event, player) {
      return records(player).length > 0;
    },
    async content(event, trigger, player) {
      const names = records(player).slice(),
        n = names.length;
      if (!n) return;
      try {
        if (!payable(player, n) && !game.hasPlayer((target) => target !== player)) return;
        const allowed = (index) =>
          index === 0 ? payable(player, n) : game.hasPlayer((target) => target !== player);
        const chooser = player
          .chooseControl("选项一", "选项二")
          .set("seperate", true)
          .set("prompt", "演义")
          .set("choiceList", [
            `弃置${n}张牌，令一名角色依次视为使用记录的牌：${get.translation(names)}。`,
            `你与一名其他角色轮流各摸一张牌，直到累计获得${n}张牌。`,
          ])
          .set("ai", () => {
            if (!allowed(0)) return 1;
            if (!allowed(1)) return 0;
            const cost = player
              .getDiscardableCards(player, "he")
              .map((card) => get.value(card, player))
              .sort((a, b) => a - b)
              .slice(0, n)
              .reduce((a, b) => a + b, 0);
            const value =
              Math.max(0, ...game.filterPlayer().map((target) => performValue(player, target, names))) - cost;
            return value > n * 2 ? 0 : 1;
          });
        // 原生 chooseControl 没有禁用选项接口；独立原生控件按当前支付条件置灰。
        const refresh = () => {
          for (const [index, control] of (chooser.controlbars || []).entries()) {
            const disabled = !allowed(index);
            control.classList.toggle("disabled", disabled);
            control.style.opacity = disabled ? "0.4" : "1";
            control.style.pointerEvents = disabled ? "none" : "";
            control.setAttribute("aria-disabled", String(disabled));
          }
        };
        let observer;
        if (typeof MutationObserver !== "undefined" && ui.control) {
          observer = new MutationObserver(refresh);
          observer.observe(ui.control, { childList: true, subtree: true });
        }
        let result;
        try {
          result = await chooser.forResult();
        } finally {
          observer?.disconnect();
        }
        if (!player.isIn()) return;
        if (result.control === "选项一") {
          if (!payable(player, n)) return;
          const discarded = await player
            .chooseToDiscard("he", n, true, `演义：弃置${n}张牌`)
            .set("prompt2", false)
            .set("ai", (card) => 7 - get.value(card, player))
            .forResult();
          if (!discarded.bool || discarded.cards?.length !== n) return;
          game.trySkillAudio("sst_yanyi_use_voice", player, true);
          const chosen = await player
            .chooseTarget("演义：选择使用牌的角色", true)
            .set("prompt2", false)
            .set("ai", (target) => performValue(player, target, names))
            .forResult();
          const target = chosen.targets?.[0];
          if (!target?.isIn()) return;
          player.line(target);
          for (const name of names) {
            if (!target.isIn()) break;
            const cards = usable(target, name);
            if (!cards.length) continue;
            let card = cards[0];
            if (cards.length > 1) {
              const choice = await target
                .chooseButton(
                  ["演义：选择杀的属性", [cards.map((c) => ["基本", "", c.name, c.nature]), "vcard"]],
                  true,
                )
                .set("ai", (button) => target.getUseValue({ name: "sha", nature: button.link[3] }))
                .set("filterButton", (button) =>
                  usable(target, name).some((c) => c.nature === button.link[3]),
                )
                .forResult();
              card = cards.find((c) => c.nature === choice.links?.[0]?.[3]);
            }
            if (!card || !target.isIn() || !usable(target, name).some((c) => c.nature === card.nature))
              continue;
            // 牌面未给次数或距离豁免，沿用原生合法性与使用计数；逐张按最新状态重评。
            await target.chooseUseTarget({
              card,
              cards: [],
              forced: true,
              prompt: `演义：使用${get.translation(card)}，请选择目标`,
              prompt2: false,
            });
          }
        } else {
          if (!game.hasPlayer((target) => target !== player)) return;
          const chosen = await player
            .chooseTarget("演义：选择一名其他角色", true, (card, user, target) => user !== target)
            .set("prompt2", false)
            .set("ai", (target) => get.attitude(player, target))
            .forResult();
          const target = chosen.targets?.[0];
          if (!target?.isIn() || !player.isIn()) return;
          game.trySkillAudio("sst_yanyi_draw_voice", player, true);
          player.line(target);
          // 次序由技能明确指定，云堇先摸；以实际获得牌数累计，不把被替换的摸牌算入。
          let gained = 0;
          while (gained < n && player.isIn() && target.isIn()) {
            let roundGain = 0;
            for (const receiver of [player, target]) {
              if (gained >= n || !player.isIn() || !target.isIn()) break;
              const before = receiver.getHistory("gain").length;
              const draw = receiver.draw(1);
              await draw;
              const count = receiver
                .getHistory("gain")
                .slice(before)
                .filter((evt) => evt.getParent("draw") === draw)
                .reduce((sum, evt) => sum + evt.cards.length, 0);
              gained += count;
              roundGain += count;
            }
            // 持续禁止摸牌时避免没有任何进展的无限循环。
            if (!roundGain) break;
          }
        }
      } finally {
        player.unmarkAuto("sst_zhuanqu", records(player).slice());
      }
    },
  },
};
