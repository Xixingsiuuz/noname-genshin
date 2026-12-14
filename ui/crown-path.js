// Local standard identity variant. Wild ambition retains the native nei camp
// internally so native victory and attitude calculations treat each independently.
export function evaluateCrownPath(player, lord, heir, round, ownTurn) {
  const hand = player.countCards("h");
  // Default to independence. Serving is an exceptional succession survival play.
  const wild = 6 + (player.hp <= 2 ? 3 : 0) + (hand <= 3 ? 1 : 0) + (ownTurn ? 2 : 0) + (round >= 2 ? 2 : 0);
  const loyal = player === heir && lord?.isIn() && lord.hp <= 1 && player.hp <= 1 && hand <= 1 ? 12 : 0;
  if (loyal > wild) return "loyal";
  if (wild >= 8) return "wild";
  return null;
}
export function installCrownPath(lib, game, ui, get, status) {
  if (game.fanCrownInstalled) return;
  game.fanCrownInstalled = true;
  lib.mode.identity.config.sst_crown_path = {
    name: "储君&野心家",
    init: false,
    frequent: true,
    restart: true,
    intro: "仅用于本地标准身份局；开局后按本局设置执行。",
  };
  const active = () => status.fanCrownActive === true;
  const eligible = (p) =>
    active() &&
    !status.over &&
    p?.isIn() &&
    p.identity === "nei" &&
    !p.storage.sst_zetu_used &&
    game.players.length >= 5 &&
    !!status.currentPhase;
  const reveal = (p) => {
    p.identityShown = true;
    p.ai.shown = 1;
    p.setIdentity(p.storage.sst_yexinjia ? "sst_yexinjia" : p.identity);
    p.node.identity.classList.remove("guessing");
  };
  Object.assign(lib.translate, {
    sst_chujun: "储君",
    sst_chujun_bg: "储",
    sst_chujun_info: "主公死亡后，若你为忠臣，你继位。",
    sst_yexinjia: "野心家",
    sst_yexinjia_bg: "野",
    sst_yexinjia2: "野心家",
    sst_lichu: "立储",
    sst_lichu_info: "首轮出牌阶段或其他角色的结束阶段，你可以指定一名其他角色为储君。每局限一次。",
    sst_crown_rule: "储君&野心家",
    sst_crown_feiyang: "飞扬",
    sst_crown_feiyang_info: "判定阶段开始时，你可以弃置两张手牌，然后弃置判定区里的一张牌。",
    sst_crown_bahu: "跋扈",
    sst_crown_bahu_info: "锁定技。准备阶段，你摸一张牌；你使用【杀】的次数上限+1。",
  });
  lib.skill.sst_chujun = { mark: true, intro: { content: "主公死亡后，若你为忠臣，你继位。" } };
  async function appoint(p) {
    if (!active() || status.fanCrownAppointed || p !== game.zhu || !p.isIn() || game.roundNumber !== 1)
      return;
    const result = await p
      .chooseTarget("选择一名角色成为储君", (card, player, target) => target !== player && target.isIn())
      .set("prompt2", false)
      .set("ai", (t) => get.attitude(p, t) + t.hp / 4)
      .forResult();
    if (!result.bool || status.fanCrownAppointed || !result.targets[0]?.isIn()) return;
    status.fanCrownAppointed = true;
    status.fanCrownHeir = result.targets[0];
    result.targets[0].addSkill("sst_chujun");
    p.$fullscreenpop("立储", "metal");
    game.log(p, "立", result.targets[0], "为储君");
  }
  lib.skill.sst_lichu = {
    enable: "phaseUse",
    group: "sst_lichu_end",
    filter: (e, p) =>
      active() && p.isIn() && p === game.zhu && !status.fanCrownAppointed && game.roundNumber === 1,
    async content(e, t, p) {
      await appoint(p);
    },
    ai: { order: 9, result: { player: 1 } },
  };
  lib.skill.sst_lichu_end = {
    trigger: { global: "phaseJieshuBegin" },
    direct: true,
    locked: false,
    filter: (e, p) =>
      active() &&
      p === game.zhu &&
      p.isIn() &&
      e.player !== p &&
      !status.fanCrownAppointed &&
      game.roundNumber === 1,
    async content(e, t, p) {
      await appoint(p);
    },
  };
  async function convert(p) {
    const pending = p.storage.sst_zetu_pending;
    delete p.storage.sst_zetu_pending;
    if (!pending || !p.isIn() || p.identity !== "nei") return;
    if (pending.path === "loyal") {
      p.identity = "zhong";
      p.$fullscreenpop("侍奉明主", "metal");
      if (p === game.me || p.identityShown) p.setIdentity("zhong");
    } else {
      if (!pending.immediateApplied) {
        p.storage.sst_yexinjia = true;
        reveal(p);
        p.$fullscreenpop("自立", "thunder");
        p.addSkills(["sst_crown_feiyang", "sst_crown_bahu"]);
      }
      if (p.isDamaged()) {
        const r = await p
          .chooseControl("回复体力", "摸两张牌")
          .set("prompt", "自立：选择一项")
          .set("prompt2", false)
          .set("ai", () => (p.hp <= 2 ? 0 : 1))
          .forResult();
        if (r.index === 0) await p.recover();
        else await p.draw(2);
      } else await p.draw(2);
    }
    game.checkResult();
  }
  function commit(p, path) {
    if (!eligible(p)) return false;
    p.storage.sst_zetu_used = true;
    p.storage.sst_zetu_pending = { path, turn: status.currentPhase };
    if (
      path === "wild" &&
      status.currentPhase === p &&
      (status.event?.name === "phaseUse" || status.event?.getParent("phaseUse")?.name === "phaseUse")
    ) {
      p.storage.sst_zetu_pending.immediateApplied = true;
      p.storage.sst_yexinjia = true;
      reveal(p);
      p.node.identity.firstChild.textContent = "野";
      p.$fullscreenpop("自立", "thunder");
      p.addSkills(["sst_crown_feiyang", "sst_crown_bahu"]);
      const next = game.createEvent("fanZetuImmediate");
      next.setContent(async () => {
        await convert(p);
      });
      const choice = status.event;
      if (status.paused && choice?.name === "chooseToUse" && choice.type === "phase" && choice.player === p) {
        game.uncheck();
        choice.result = { bool: true };
        choice.finish();
        game.resume();
      }
    }
    return true;
  }
  lib.skill.sst_crown_feiyang = {
    trigger: { player: "phaseJudgeBegin" },
    direct: true,
    filter: (e, p) =>
      p.countCards("j") > 0 &&
      p.countCards("h", (c) => lib.filter.cardDiscardable(c, p, "sst_crown_feiyang")) >= 2,
    async content(e, t, p) {
      const r = await p
        .chooseToDiscard("h", 2, "飞扬：弃置两张手牌", "弃置判定区里的一张牌")
        .set("ai", (c) => (p.hasJudge("lebu") || p.hasJudge("bingliang") ? 6 - get.value(c) : 0))
        .forResult();
      if (r.bool && p.countCards("j")) await p.discardPlayerCard(p, "j", true);
    },
  };
  lib.skill.sst_crown_bahu = {
    forced: true,
    locked: true,
    trigger: { player: "phaseZhunbeiBegin" },
    async content(e, t, p) {
      await p.draw();
    },
    mod: {
      cardUsable(c, p, n) {
        if (c.name === "sha") return n + 1;
      },
    },
  };
  lib.skill.sst_crown_rule = {
    trigger: { global: ["phaseAfter", "dieAfter"] },
    forced: true,
    popup: false,
    silent: true,
    filter: (e, p, name) =>
      active() &&
      p === game.players[0] &&
      (name === "dieAfter"
        ? !!e.player.storage.sst_zetu_pending
        : game.players.some(
            (current) => current.isIn() && current.storage.sst_zetu_pending?.turn === e.player,
          )),
    async content(event, trigger) {
      if (event.triggername === "phaseAfter") {
        const players = game.players.slice().sortBySeat(status.currentPhase || game.zhu);
        for (const p of players)
          if (p.isIn() && p.storage.sst_zetu_pending?.turn === trigger.player) await convert(p);
      }
      if (event.triggername === "dieAfter") delete trigger.player.storage.sst_zetu_pending;
    },
  };
  lib.skill.sst_crown_bootstrap = {
    trigger: { global: "phaseBefore" },
    forced: true,
    popup: false,
    filter: () => !status.fanCrownInitialized,
    // AsyncCompiler保留原函数闭包；普通content会被StepCompiler重建并丢失start。
    async content() {
      status.fanCrownInitialized = true;
      start();
    },
  };
  lib.skill.sst_crown_ai = {
    trigger: { global: "phaseBegin" },
    forced: true,
    silent: true,
    popup: false,
    filter: (e, p) =>
      active() &&
      p === game.players[0] &&
      game.players.some((current) => current !== game.me && eligible(current)),
    async content() {
      for (const p of game.players.slice().sortBySeat(status.currentPhase || game.zhu)) {
        if (p === game.me || !eligible(p)) continue;
        const path = evaluateCrownPath(
          p,
          game.zhu,
          status.fanCrownHeir,
          game.roundNumber,
          status.currentPhase === p,
        );
        if (path) commit(p, path);
      }
    },
  };
  game.addGlobalSkill("sst_crown_bootstrap");
  function start() {
    status.fanCrownActive =
      lib.config.mode === "identity" &&
      !status.connectMode &&
      status.mode === "normal" &&
      !!get.config("sst_crown_path") &&
      !get.config("special_identity") &&
      !get.config("enable_commoner");
    if (!active()) return;
    game.addGlobalSkill("sst_crown_rule");
    game.addGlobalSkill("sst_crown_ai");
    game.zhu.addSkill("sst_lichu");
    for (const p of game.players) {
      const dieDisplay = p.$dieAfter;
      p.$dieAfter = function (...args) {
        const result = dieDisplay.apply(this, args);
        if (!status.video && this.node.dieidentity) {
          if (this === status.fanCrownHeir && this.identity === "zhong")
            this.node.dieidentity.innerHTML = "储君";
          else if (this.storage.sst_yexinjia) {
            this.node.dieidentity.innerHTML = "野心家";
            // Native death rendering saw the internal nei identity before this replacement.
            // Fit three characters to the actual frame, including narrow layouts.
            Object.assign(this.node.dieidentity.style, {
              fontSize: `${Math.min(40, Math.max(1, ((this.clientWidth || 130) - 12) / 3))}px`,
              width: "100%",
              left: "0",
              boxSizing: "border-box",
              padding: "0 6px",
              whiteSpace: "nowrap",
              textAlign: "center",
            });
          }
        }
        return result;
      };
      const setIdentity = p.setIdentity;
      p.setIdentity = function (identity, ...args) {
        const result = setIdentity.call(
          this,
          this.storage.sst_yexinjia && (!identity || identity === "nei") ? "sst_yexinjia" : identity,
          ...args,
        );
        if (this.storage.sst_yexinjia && (!identity || identity === "nei" || identity === "sst_yexinjia"))
          this.node.identity.firstChild.textContent = "野";
        return result;
      };
      const die = p.dieAfter,
        reward = p.dieAfter2;
      p.dieAfter = async function (source) {
        const heir = status.fanCrownHeir;
        if (this === game.zhu && heir?.isIn() && heir.identity === "zhong") {
          if (source === heir) await heir.modedDiscard(heir.getCards("he"));
          const n = Math.min(2, this.countCards("hej"));
          if (n && heir.isIn()) await heir.gainPlayerCard(this, "hej", n, true);
          if (heir.isIn()) {
            this.identity = "zhong";
            this.isZhu = false;
            heir.identity = "zhu";
            heir.isZhu = true;
            game.zhu = heir;
            reveal(heir);
            heir.$fullscreenpop(
              source === heir ? "储君夺位" : "储君继位",
              source === heir ? "fire" : "metal",
            );
            const skills = heir
              .getStockSkills(true, true)
              .filter((s) => get.info(s)?.zhuSkill && !heir.hasSkill(s));
            if (skills.length) await heir.addSkills(skills);
            await heir.gainMaxHp(1);
            await heir.recover(1);
          }
        } else if (this === heir && this.identity === "zhong" && game.zhu?.isIn()) await game.zhu.loseHp(1);
        return die.call(this, source);
      };
      p.dieAfter2 = function (source) {
        if (source?.storage.sst_yexinjia) {
          source.draw(3);
          return;
        }
        return reward.call(this, source);
      };
    }
    let expanded = false;
    const row = ui.create.div(".fan-crown-path", ui.arena);
    Object.assign(row.style, {
      position: "absolute",
      right: "20px",
      bottom: "150px",
      zIndex: 30,
      display: "none",
    });
    function render() {
      row.replaceChildren();
      for (const [label, path] of expanded
        ? [
            ["侍奉明主", "loyal"],
            ["自立", "wild"],
            ["取消", null],
          ]
        : [["择途", "open"]]) {
        const b = ui.create.div(".menubutton", label, row);
        b.style.margin = "6px";
        b.addEventListener("click", (event) => {
          event.stopPropagation();
          if (path === "open") expanded = true;
          else {
            if (path) commit(game.me, path);
            expanded = false;
          }
          render();
        });
      }
    }
    render();
    const timer = setInterval(() => {
      const ok = eligible(game.me);
      row.style.display = ok ? "" : "none";
      if (!ok && expanded) {
        expanded = false;
        render();
      }
      if (status.over) {
        clearInterval(timer);
        row.remove();
      }
    }, 80);
  }
}
