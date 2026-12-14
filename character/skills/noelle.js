import { lib, game, get, ui, _status } from "../../../../noname.js";
export function installNoelleSelection() {
  if (lib.hooks.checkBegin.some((h) => h.noelleSelection)) return;
  const hook = (event) => {
    if (!event.filterTarget || !event.selectTarget || event._noelleSelect) return;
    const original = event.selectTarget,
      originalFilter = event.filterTarget;
    event.filterTarget = function (card, p, t) {
      const range = get.select(original);
      if (
        p?.hasSkill("sst_saochu") &&
        card?.name === "sha" &&
        range[1] > 0 &&
        ui.selected.targets.length > range[1] &&
        !p.inRange(t)
      )
        return false;
      return originalFilter.apply(this, arguments);
    };
    event._noelleSelect = true;
    event.selectTarget = function () {
      const range = get.select(original).slice(),
        p = event.player,
        card = get.card();
      if (!p?.hasSkill("sst_saochu") || card?.name !== "sha" || range[1] < 1) return range;
      // Original selectTarget has already applied equipment and skill modifiers.
      if (ui.selected.targets.length > range[1]) return [range[0], -1];
      return [range[0], range[1] + 1];
    };
  };
  hook.noelleSelection = true;
  lib.hooks.checkBegin.push(hook);
}
export default {
  sst_saochu: {
    locked: true,
    audio: "ext:原神/audio/noelle/skill:3:ogg",
    init: installNoelleSelection,
    forced: true,
    trigger: { player: "useCard" },
    filter(e, p) {
      return (
        e.card.name === "sha" &&
        game.hasPlayer((t) => t !== p && p.inRange(t) && p.canUse(e.card, t, false)) &&
        game
          .filterPlayer((t) => t !== p && p.inRange(t) && p.canUse(e.card, t, false))
          .every((t) => e.targets.includes(t))
      );
    },
    async content() {},
  },
  sst_nvpu: {
    locked: false,
    direct: true,
    audio: "ext:原神/audio/noelle/skill:3:ogg",
    trigger: { source: "damageSource" },
    filter(e) {
      return e.card?.name === "sha" && e.num > 0;
    },
    async content(e, tr, p) {
      const score = (t, a) =>
        a === "draw"
          ? get.effect(t, { name: "draw" }, p, p)
          : t.isDamaged()
            ? get.recoverEffect(t, p, p)
            : -Infinity;
      installNoelleMaidControls();
      const choice = p
        .chooseTarget("女仆：选择角色和效果", (c, p, t) => t.isIn())
        .set("selectTarget", [0, 1])
        .set("complexSelect", true)
        .set("manualConfirm", true)
        .set("prompt2", false)
        .set("fanNoelleMaid", true)
        .set("filterOk", () => ui.selected.targets.length === 1)
        .set("ai", (t) => Math.max(score(t, "draw"), score(t, "recover")));
      let r;
      try {
        r = await choice.forResult();
      } finally {
        for (const control of choice.noelleControls || []) control.close();
      }
      const t = r.targets?.[0];
      let a = choice.noelleEffect;
      // Native AI selects the target; select its best effect from the latest state.
      if (!a && r.bool && t) a = score(t, "recover") > score(t, "draw") ? "recover" : "draw";
      if (!r.bool || !t?.isIn() || !["draw", "recover"].includes(a) || (a === "recover" && !t.isDamaged()))
        return;
      p.logSkill("sst_nvpu", t);
      if (a === "draw") await t.draw();
      else await t.recover();
    },
    ai: { threaten: 1.4 },
  },
};

export function installNoelleMaidControls() {
  if (lib.hooks.checkEnd.some((h) => h.noelleMaidControls)) return;
  const hook = (event) => {
    if (!event.fanNoelleMaid || !event.isMine()) return;
    // Only effect buttons submit this local selection; never show an extra OK.
    ui.confirm?.close();
    if (!event.noelleControls) {
      const make = (label, effect) =>
        ui.create.control(label, function () {
          if (_status.event !== event) return;
          if (!effect) {
            ui.click.cancel();
            return;
          }
          const target = ui.selected.targets[0];
          if (
            ui.selected.targets.length !== 1 ||
            !target?.isIn() ||
            (effect === "recover" && !target.isDamaged())
          )
            return;
          event.noelleEffect = effect;
          ui.click.ok();
        });
      event.noelleControls = [make("摸一张牌", "draw"), make("回复体力", "recover"), make("取消")];
    }
    const target = ui.selected.targets.length === 1 ? ui.selected.targets[0] : null;
    for (const [index, control] of event.noelleControls.slice(0, 2).entries()) {
      const enabled = !!target?.isIn() && (index === 0 || target.isDamaged());
      control.classList.toggle("disabled", !enabled);
      // Native .control defaults to opacity:0; preserve an explicit visible value.
      control.style.opacity = enabled ? "1" : "0.4";
      control.style.pointerEvents = enabled ? "" : "none";
    }
  };
  hook.noelleMaidControls = true;
  lib.hooks.checkEnd.push(hook);
}
