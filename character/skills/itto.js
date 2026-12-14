import { game, get, lib, _status } from "../../../../noname.js";

export default {
  sst_guiwang_damage: { audio: "ext:原神/audio/itto/skill:true:ogg" },
  sst_guiwang_hurt: { audio: "ext:原神/audio/itto/skill:2:ogg" },
  sst_guiwang_move: {
    audio: [
      "ext:原神/audio/itto/skill/sst_guiwang_move1.ogg",
      "ext:原神/audio/itto/skill/sst_guiwang_move2.ogg",
    ],
  },
  sst_yongyi_lose: { audio: "ext:原神/audio/itto/skill:3:ogg" },
  sst_guiwang: {
    audio: "ext:原神/audio/itto/skill:2:ogg",
    logAudio: () => false,
    chargeSkill: 5,
    locked: false,
    forced: true,
    trigger: { player: "damageEnd", source: "damageSource" },
    async content(event, trigger, player) {
      // 每点分别结算，避免多点伤害只执行一次；满蓄力仍执行选项。
      const voiced = new Set();
      const speak = (id) => {
        if (!voiced.has(id)) {
          game.trySkillAudio(id, player, true);
          voiced.add(id);
        }
      };
      for (let i = 0; i < trigger.num && player.isIn(); i++) {
        const chargeBefore = player.countCharge();
        player.addCharge(1);
        // 读取实际触发分支，兼容自伤时分别触发受伤与伤害来源的情况。
        if (player.countCharge() > chargeBefore) {
          speak(event.triggername === "damageSource" ? "sst_guiwang_damage" : "sst_guiwang_hurt");
        }
        const movable = player.canMoveCard(null, true);
        const full = () => player.countCharge() > 0 && player.countCharge() >= player.getMaxCharge();
        const discardable = (target) => target.isIn() && target.countDiscardableCards(player, "hej") > 0;
        const discardScore = (target) => get.effect(target, { name: "guohe" }, player, player);
        const moveScore = movable
          ? Math.max(
              0,
              ...game
                .filterPlayer()
                .flatMap((from) =>
                  from
                    .getCards("e")
                    .flatMap((card) =>
                      game
                        .filterPlayer((to) => to !== from && !to.isMin() && to.canEquip(card, false))
                        .map(
                          (to) =>
                            (get.value(card, to) * get.attitude(player, to) -
                              get.value(card, from) * get.attitude(player, from)) /
                            20,
                        ),
                    ),
                ),
            )
          : 0;
        const discardScoreTotal = game
          .filterPlayer(discardable)
          .reduce((sum, target) => sum + Math.max(0, discardScore(target)), 0);
        const { links } = await player
          .chooseButton(["鬼王：选择一项", [["摸牌", "移动装备", "背水"], "textbutton"]], true)
          .set("prompt2", false)
          .set(
            "filterButton",
            (button) =>
              button.link === "摸牌" ||
              (player.canMoveCard(null, true) && (button.link === "移动装备" || full())),
          )
          .set("ai", (button) =>
            button.link === "摸牌"
              ? 2
              : button.link === "移动装备"
                ? moveScore
                : 2 + moveScore + discardScoreTotal - 3,
          )
          .forResult();
        const choice = links?.[0];
        if (choice === "背水" && (!full() || !player.canMoveCard(null, true))) continue;
        if (choice === "背水") speak("sst_guiwang");
        if (choice === "摸牌" || choice === "背水") await player.draw();
        if ((choice === "移动装备" || choice === "背水") && player.isIn() && player.canMoveCard(null, true)) {
          const move = player.moveCard({ nojudge: true, forced: true, prompt: "鬼王：移动一张装备牌" });
          // 原生 moveCard 在最终选牌确认后创建 equip 子事件；此时尚未执行装备效果。
          move.pushHandler("onNextEquip", (equip, { state }) => {
            if (state === "begin") speak("sst_guiwang_move");
          });
          await move;
        }
        if (choice === "背水" && player.isIn() && full()) {
          player.removeCharge(player.countCharge());
          if (!game.hasPlayer(discardable)) continue;
          const { targets } = await player
            .chooseTarget(
              "鬼王：选择要弃置其区域内牌的角色",
              [1, Infinity],
              (card, owner, target) => target.countDiscardableCards(owner, "hej") > 0,
            )
            .set("prompt2", false)
            .set("ai", discardScore)
            .forResult();
          for (const target of (targets || []).sortBySeat(_status.currentPhase || player)) {
            if (!player.isIn()) break;
            if (discardable(target)) await player.discardPlayerCard(target, "hej", true);
          }
        }
      }
    },
  },
  sst_yongyi: {
    audio: "ext:原神/audio/itto/skill:4:ogg",
    logAudio: () => false,
    enable: "phaseUse",
    usable: 1,
    locked: false,
    filter(event, player) {
      return player.countCards("h") > 0;
    },
    filterTarget(card, player, target) {
      return player !== target && player.canCompare(target);
    },
    async content(event, trigger, player) {
      const target = event.target;
      if (!player.canCompare(target)) return;
      // 发动已确认且目标可拼点：选牌前播音，玩家与电脑共用此路径。
      game.trySkillAudio("sst_yongyi", player, true);
      const result = await player.chooseToCompare(target).forResult();
      // 平局双方均没赢，次数在惩罚（可能引发嵌套伤害）前返还。
      if (!result.bool) player.getStat("skill").sst_yongyi--;
      if (result.cancelled || typeof result.num1 !== "number" || typeof result.num2 !== "number") return;
      if (!result.bool) game.trySkillAudio("sst_yongyi_lose", player, true);
      const losers = result.num1 === result.num2 ? [player, target] : [result.bool ? target : player];
      losers.sortBySeat(_status.currentPhase || player);
      for (const loser of losers) {
        if (!loser.isIn()) continue;
        const other = loser === player ? target : player;
        const canDiscard =
          loser.countCards("e", (card) => lib.filter.cardDiscardable(card, loser, "sst_yongyi")) > 0;
        let discard = false;
        if (canDiscard)
          discard =
            (
              await loser
                .chooseControl("弃置装备", "受到伤害")
                .set("prompt", "勇仪：选择一项")
                .set("prompt2", false)
                .set("ai", () => "弃置装备")
                .forResult()
            ).control === "弃置装备";
        if (discard) await loser.chooseToDiscard("e", 1, true).set("prompt", "勇仪：弃置一张装备牌");
        else await loser.damage(1, other.isIn() ? other : "nosource");
      }
    },
    ai: { order: 6, result: { target: -1 } },
  },
};
