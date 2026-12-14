import { lib, game, ui, get, _status } from "../../../noname.js";
import characters from "../character/character.js";

export function installDeveloperDraft() {
  const create = game.createEvent;
  if (create.fanDeveloperDraft) return;
  const wrapped = function (...args) {
    const event = create.apply(this, args);
    const mode = get.mode();
    if (
      args[0] !== "chooseCharacter" ||
      _status.video ||
      _status.connectMode ||
      game.online ||
      !game.getExtensionConfig("原神", "developer_character_test") ||
      !game.getExtensionConfig("原神", "developer_player_draft") ||
      !(
        (mode === "identity" && (!_status.mode || _status.mode === "normal")) ||
        (mode === "doudizhu" && (!_status.mode || _status.mode === "normal")) ||
        (mode === "single" && _status.mode === "dianjiang")
      )
    )
      return event;
    const setContent = event.setContent;
    event.setContent = function () {
      return setContent.call(this, draft);
    };
    return event;
  };
  wrapped.fanDeveloperDraft = true;
  game.createEvent = wrapped;
}

async function draft() {
  ui.arena.classList.add("choose-character");
  lib.init.onfree();
  const mode = get.mode();
  if (mode === "identity" || mode === "doudizhu") {
    const identities = (
      mode === "identity" ? get.identityList(game.players.length).slice() : ["zhu", "fan", "fan"]
    ).randomSort();
    for (const [index, current] of game.players.entries()) {
      current.identity = identities[index];
      current.setIdentity("cai");
      current.identityShown = false;
      if (current.identity === "zhu") game.zhu = current;
    }
    game.zhu.isZhu = true;
    game.zhu.identityShown = true;
    game.zhu.setIdentity();
    game.me.setIdentity();
  } else {
    const result = await game.me
      .chooseControl("先手", "后手")
      .set("prompt", "请选择自己的行动顺序")
      .forResult();
    game.me.identity = result.index === 0 ? "zhu" : "fan";
    game.me.next.identity = result.index === 0 ? "fan" : "zhu";
    game.zhu = game.me.identity === "zhu" ? game.me : game.me.next;
    game.fan = game.zhu.next;
    for (const current of game.players) current.showIdentity();
  }
  const used = new Set();
  let randomOthers = false,
    ownChosen = false,
    active;
  const count =
    get.config("double_character") === true || get.config("double_character") === "double" ? 2 : 1;
  const available = () =>
    Object.keys(lib.character).filter(
      (name) =>
        !used.has(name) && !lib.filter.characterDisabled(name) && !lib.filter.characterDisabled2(name),
    );
  const extensionPool = () =>
    available().filter((name) => Object.hasOwn(characters, name) && name !== "sst_mokuai_ceshi");
  const drafted = new Set();
  const nextTarget = () => {
    const order = [];
    if (mode === "identity" || mode === "doudizhu") order.push(game.zhu);
    if (!order.includes(game.me)) order.push(game.me);
    let current = game.me.next;
    while (current !== game.me) {
      if (!order.includes(current)) order.push(current);
      current = current.next;
    }
    return order.find((target) => !drafted.has(target));
  };
  const seatNumber = (target) => {
    let seat = 1,
      current = game.zhu;
    while (current !== target && seat <= game.players.length) {
      current = current.next;
      seat++;
    }
    return seat;
  };
  const refreshChoice = () => {
    if (!active || _status.event !== active) return;
    active.result = { bool: false, fanDraftRefresh: true };
    ui.confirm?.close();
    active.dialog?.close();
    game.uncheck();
    game.resume();
  };
  const updateIdentities = () => {
    for (const current of game.players) {
      current.isZhu = current === game.zhu;
      current.identityShown = current === game.zhu;
      current.setIdentity(current === game.zhu || current === game.me ? current.identity : "cai");
    }
  };
  const settings = (dialog) => {
    if (mode !== "identity" && mode !== "doudizhu") return;
    const row = (title, values, action) => {
      dialog.add(title);
      const table = ui.create.div(".add-setting", dialog.content);
      for (const [label, value] of values) {
        const button = ui.create.div(".shadowed.reduce_radius.pointerdiv.tdnode", table);
        button.textContent = label;
        button.addEventListener(lib.config.touchscreen ? "touchend" : "click", () => {
          if (_status.dragged || !active || _status.event !== active) return;
          action(value);
          refreshChoice();
        });
      }
    };
    const identities =
      mode === "identity" ? get.identityList(game.players.length).slice() : ["zhu", "fan", "fan"];
    row(
      "选择身份",
      [...new Set(identities)].map((role) => [get.translation(role + "2"), role]),
      (role) => {
        const oldLord = game.zhu;
        identities.splice(identities.indexOf(role), 1);
        identities.randomSort();
        game.me.identity = role;
        for (const current of game.players) if (current !== game.me) current.identity = identities.shift();
        game.zhu = game.players.find((current) => current.identity === "zhu");
        if (game.zhu !== oldLord) game.swapSeat(game.zhu, oldLord, false);
        updateIdentities();
      },
    );
    row(
      "选择座位（主公为1号位）",
      game.players
        .map((target) => [String(seatNumber(target)), target])
        .sort((a, b) => Number(a[0]) - Number(b[0])),
      (target) => {
        if (target !== game.me) game.swapSeat(game.me, target, false);
      },
    );
  };
  const random = ui.create.control("其他随机", () => {
    if (!ownChosen) return;
    randomOthers = true;
    if (active && _status.event === active) {
      active.result = { bool: false, fanRandomOthers: true };
      ui.confirm?.close();
      active.dialog?.close();
      game.uncheck();
      game.resume();
    }
  });
  random.classList.add("disabled");
  random.style.pointerEvents = "none";
  let free;
  try {
    while (drafted.size < game.players.length) {
      const target = nextTarget();
      let names;
      let manual = false;
      if (!randomOthers || target === game.me) {
        const candidates = available();
        const initial = candidates.randomGets(Math.max(8, count));
        const dialog = ui.create.dialog(
          "玩家点将：第" +
            seatNumber(target) +
            "号位" +
            (target === game.me
              ? "（自己：" + get.translation(target.identity) + "）"
              : target === game.zhu
                ? "（主公）"
                : ""),
          [initial, "character"],
        );
        settings(dialog);
        free = ui.create.control("自由点将", () => {
          if (!active || _status.event !== active) return;
          dialog.close();
          const full = ui.create.characterDialog("heightset", (name) => !candidates.includes(name));
          settings(full);
          active.dialog = full;
          full.open();
          game.uncheck();
          game.check();
        });
        // 原生控件按创建顺序排列，自由点将始终位于其他随机左侧。
        random.parentNode.insertBefore(free, random);
        ui.updatec();
        try {
          active = game.me
            .chooseButton(dialog, true)
            .set("selectButton", count)
            .set("manualConfirm", true)
            .set("filterButton", (button) => candidates.includes(button.link) && !used.has(button.link))
            .set("ai", (button) => get.rank(button.link, true));
          const result = await active.forResult();
          if (result.fanDraftRefresh) continue;
          names = result.links;
          manual = !!names?.length;
        } finally {
          active?.dialog?.close();
          dialog.close();
          active = null;
          free.close();
        }
      }
      if (!names?.length) {
        const candidates = extensionPool().randomGets(8);
        candidates.sort((a, b) => get.rank(b, true) - get.rank(a, true));
        names = candidates.slice(0, count);
      }
      if (names.length !== count) throw new Error("玩家点将：可用武将不足");
      // 仅豁免本次手动点将；后备登场及后续 AI 初始化仍遵守测试将池。
      if (manual) target.fanDeveloperManualDraft = true;
      try {
        target.init(names[0], names[1]);
      } finally {
        if (manual) delete target.fanDeveloperManualDraft;
      }
      names.forEach((name) => used.add(name));
      drafted.add(target);
      if (target === game.me) {
        ownChosen = true;
        random.classList.remove("disabled");
        random.style.pointerEvents = "";
        game.addRecentCharacter(...names);
      }
    }
    if (
      (mode === "doudizhu" || (mode === "identity" && game.players.length > 4)) &&
      !game.zhu.isInitFilter("noZhuHp")
    ) {
      game.zhu.hp++;
      game.zhu.maxHp++;
      game.zhu.update();
    }
    _status.characterlist = available();
    if (mode === "single" && get.config("single_control")) {
      game.checkResult = () => game.over(true);
      game.addGlobalSkill("autoswap");
      game.me.next._trueMe = game.me;
    }
  } finally {
    free?.close();
    random.close();
    ui.arena.classList.remove("choose-character");
  }
}
