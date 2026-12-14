import { lib, game, get, ui, _status } from "../../../../noname.js";
export const surrounded = (player, partner) =>
  game.filterPlayer((target) => player.inRange(target) && partner.inRange(target));
// 原生整局受伤历史包含当前事件；仅取当前事件之前的另一属性伤害。
export function qualifiesGuzhen(event) {
  if (!(event.num > 0) || !event.player) return false;
  const history = event.player.getAllHistory("damage");
  const index = history.indexOf(event);
  const previous = index < 0 ? history : history.slice(0, index);
  return [
    ["fire", "thunder"],
    ["thunder", "fire"],
  ].some(
    ([now, before]) =>
      game.hasNature(event, now) && previous.some((old) => old.num > 0 && game.hasNature(old, before)),
  );
}
// 标签只反映整局受伤历史，不消耗，也不依赖固阵是否发动。
function refreshGuzhenBadges(targets = [...game.players, ...game.dead]) {
  const active = game.players.some((p) => p.isIn() && p.hasSkill("sst_guzhen"));
  const updates = targets.map((target) => {
    let fire = false,
      thunder = false;
    if (active && target.isIn()) {
      for (const hit of target.getAllHistory("damage")) {
        if (!(hit.num > 0)) continue;
        fire ||= game.hasNature(hit, "fire");
        thunder ||= game.hasNature(hit, "thunder");
        if (fire && thunder) break;
      }
    }
    return [target, fire ? (thunder ? "overload" : "pyro") : thunder ? "electro" : ""];
  });
  game.broadcastAll(function (updates) {
    for (const [target, state] of updates) {
      const marks = target?.node?.marks;
      if (!marks) continue;
      let icon = marks.querySelector(".sst-guzhen-badge");
      if (!state) {
        if (icon) {
          icon.remove();
          ui.updatem(target);
        }
        continue;
      }
      if (icon?.dataset.element === state) continue;
      if (!icon) {
        icon = document.createElement("div");
        icon.className = "card mark drawinghidden sst-guzhen-badge";
        icon.style.background = "rgba(20,16,28,.66) center / contain no-repeat";
        icon.name = icon.skill = "sst_guzhen";
        icon.addEventListener(lib.config.touchscreen ? "touchend" : "click", ui.click.card);
        if (!lib.config.touchscreen) {
          if (lib.config.hover_all) lib.setHover(icon, ui.click.hoverplayer);
          if (lib.config.right_info) icon.oncontextmenu = ui.click.rightplayer;
        }
        icon.setAttribute("role", "button");
        marks.appendChild(icon);
        ui.updatem(target);
      }
      icon.dataset.element = state;
      const nature = { pyro: "火焰", electro: "雷电", overload: "火焰和雷电" }[state];
      icon.info = { name: "固阵", content: "该角色受到过" + nature + "伤害。" };
      icon.setAttribute("aria-label", "固阵：" + icon.info.content);
      icon.style.backgroundImage =
        'url("' + (lib.assetURL || "") + "extension/原神/image/ui/elements/" + state + '.png")';
    }
  }, updates);
}
function installPreview() {
  if (lib.hooks.checkEnd.some((fn) => fn.fanHewei)) return;
  const nodes = new Map();
  const clear = () => {
    for (const node of nodes.values()) node.remove();
    nodes.clear();
  };
  const update = (event) => {
    clear();
    if (event !== _status.event || event.skill !== "sst_hewei" || !event.isMine()) return;
    const partner = ui.selected.targets[0];
    if (!partner) return;
    for (const target of surrounded(event.player, partner)) {
      const node = ui.create.div(".damage.normal-font.damageadded.fan-hewei-preview", target);
      node.textContent = "合围目标";
      node.dataset.nature = "soil";
      Object.assign(node.style, {
        position: "absolute",
        top: "50%",
        left: "50%",
        width: "1em",
        height: "auto",
        writingMode: "vertical-rl",
        textOrientation: "upright",
        whiteSpace: "nowrap",
        fontFamily: "xinwei",
        fontSize: "32px",
        lineHeight: "1.15",
        letterSpacing: "2px",
        textAlign: "center",
        transform: "translate(-50%, -50%)",
        opacity: "1",
        pointerEvents: "none",
        zIndex: "5",
      });
      nodes.set(target, node);
    }
  };
  const hook = (event) => update(event);
  hook.fanHewei = true;
  lib.hooks.checkEnd.push(hook);
  lib.hooks.uncheckEnd.push(() => {
    clear();
  });
}
function benefit(player, partner) {
  return surrounded(player, partner).reduce(
    (sum, target) =>
      sum +
      (target.countDiscardableCards(target, "he")
        ? get.effect(target, { name: "guohe" }, player, player)
        : 0) +
      (!target.isLinked() ? get.effect(target, { name: "tiesuo" }, player, player) : 0),
    0,
  );
}
export default {
  sst_hewei: {
    audio: "ext:原神/audio/chevreuse/skill:3:ogg",
    locked: false,
    enable: "phaseUse",
    usable: 1,
    onChooseToUse: installPreview,
    selectCard: -1,
    filterCard: () => false,
    discard: false,
    lose: false,
    selectTarget: 1,
    filterTarget: () => true,
    manualConfirm: true,
    fanPairedConfirm: true,
    prompt: "选择一名角色，让你们攻击范围均包含的角色弃牌并连环。",
    prompt2: false,
    async content(event, trigger, player) {
      const partner = event.targets[0];
      if (!player.isIn() || !partner?.isIn()) return;
      const targets = surrounded(player, partner).sortBySeat(_status.currentPhase || player);
      const choosing = targets.filter(
        (target) => target.isIn() && target.countDiscardableCards(target, "he"),
      );
      if (choosing.length) {
        const selection = player
          .chooseCardOL(choosing, "he", true, 1, "合围：弃置一张牌", (card, owner) =>
            lib.filter.cardDiscardable(card, owner, "sst_hewei"),
          )
          .set("prompt2", false)
          .set("ai", (card) => 7 - get.value(card));
        selection._args.remove("glow_result");
        const results = await selection.forResult();
        const lose_list = choosing
          .map((target, index) => [
            target,
            (results[index]?.cards || []).filter(
              (card) =>
                target.isIn() &&
                target.getCards("he").includes(card) &&
                lib.filter.cardDiscardable(card, target, "sst_hewei"),
            ),
          ])
          .filter(([, cards]) => cards.length === 1);
        if (lose_list.length) await game.loseAsync({ lose_list }).setContent("discardMultiple");
      }
      for (const target of targets) {
        if (target.isIn()) await target.link(true);
      }
    },
    ai: { order: 7, result: { target: () => 0, player: (player, target) => benefit(player, target) / 5 } },
  },
  sst_guzhen_voice: { audio: [1, 2, 3].map((n) => `ext:原神/audio/chevreuse/skill/sst_guzhen${n}.ogg`) },
  sst_guzhen_badge: {
    charlotte: true,
    silent: true,
    forced: true,
    forceDie: true,
    trigger: { global: ["damageEnd", "dieAfter", "enterGame", "phaseBefore"] },
    filter(event, player, name) {
      if (name === "phaseBefore") return game.phaseNumber === 0;
      if (name !== "damageEnd") return true;
      return event.num > 0 && (game.hasNature(event, "fire") || game.hasNature(event, "thunder"));
    },
    async content(event, trigger) {
      refreshGuzhenBadges(event.triggername === "damageEnd" ? [trigger.player] : undefined);
    },
  },
  sst_guzhen: {
    group: "sst_guzhen_badge",
    init() {
      queueMicrotask(() => refreshGuzhenBadges());
    },
    onremove() {
      queueMicrotask(() => refreshGuzhenBadges());
    },
    audio: false,
    locked: false,
    trigger: { global: "damageEnd" },
    direct: true,
    filter: (event) => qualifiesGuzhen(event),
    async content(event, trigger, player) {
      if (!qualifiesGuzhen(trigger)) return;
      const recovery = (target) =>
        target.isDamaged() ? get.recoverEffect(target, player, player) : -Infinity;
      const draw = (target) => get.effect(target, { name: "wuzhong" }, player, player);
      const chooser = player
        .chooseTarget("固阵：选择一名角色回复体力或摸牌", (card, player, target) => target.isIn())
        .set("prompt2", false)
        .set("manualConfirm", true)
        .set("ai", (target) => Math.max(recovery(target), draw(target)));
      let controls;
      const selected = () =>
        ui.selected.targets.length === 1 && ui.selected.targets[0].isIn() ? ui.selected.targets[0] : null;
      const allowed = (action) => {
        const target = selected();
        return !!target && (action === "draw" || target.isDamaged());
      };
      const refresh = (current) => {
        if (current !== chooser || _status.event !== chooser || !chooser.isMine()) return;
        ui.confirm?.close();
        if (!controls)
          controls = ["回复体力", "摸两张牌", "取消"].map((label) =>
            ui.create.control(label, () => {
              if (_status.event !== chooser) return;
              if (label === "取消") {
                ui.click.cancel();
                return;
              }
              const action = label === "回复体力" ? "heal" : "draw";
              if (!allowed(action)) return;
              chooser.fanGuzhenChoice = action;
              ui.click.ok();
            }),
          );
        for (const control of controls) {
          const node = control.firstChild;
          const disabled = node.link !== "取消" && !allowed(node.link === "回复体力" ? "heal" : "draw");
          node.classList.toggle("disabled", disabled);
          node.setAttribute("aria-disabled", String(disabled));
          node.style.opacity = disabled ? "0.4" : "";
          node.style.pointerEvents = disabled ? "none" : "";
        }
      };
      lib.hooks.checkEnd.push(refresh);
      let result;
      try {
        result = await chooser.forResult();
      } finally {
        const index = lib.hooks.checkEnd.indexOf(refresh);
        if (index >= 0) lib.hooks.checkEnd.splice(index, 1);
        controls?.forEach((control) => control.close());
      }
      if (!result.bool || result.targets?.length !== 1) return;
      const target = result.targets[0];
      const choice = chooser.fanGuzhenChoice || (recovery(target) > draw(target) ? "heal" : "draw");
      if (!target.isIn()) return;
      player.logSkill("sst_guzhen", target);
      game.trySkillAudio("sst_guzhen_voice", player, true);
      if (choice === "heal") {
        if (target.isDamaged()) await target.recover();
      } else await target.draw(2);
    },
    ai: { threaten: 1.8 },
  },
};
