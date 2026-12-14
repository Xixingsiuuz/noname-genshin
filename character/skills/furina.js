import { game, get, _status } from "../../../../noname.js";
import { setHuanyanEffect } from "../../ui/huanyan-effect.js";

function showHuanyanEffect(target, source, active) {
  game.broadcastAll(setHuanyanEffect, target, source, active);
  game.addVideo("fanHuanyanEffect", target, [source.dataset.position, active]);
}
function recordHuanyanCaption(player) {
  const caption = get.translation(player.storage.sst_huanyan_targets || []);
  game.addVideo("storage", player, ["sst_huanyan_caption", caption]);
}
function clearHuanyanEffects(player) {
  game.addVideo("storage", player, ["sst_huanyan_caption", ""]);
  for (const target of player.storage.sst_huanyan_targets || []) {
    showHuanyanEffect(target, player, false);
  }
}

export default {
  sst_shanyao_loss: { audio: "ext:原神/audio/furina/skill:3:ogg" },
  sst_shanyao_loss_success: {
    audio: [
      "ext:原神/audio/furina/skill/sst_shanyao_loss1.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_loss2.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_loss3.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_ally1.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_ally2.ogg",
    ],
  },
  sst_shanyao_heal: { audio: "ext:原神/audio/furina/skill:3:ogg" },
  sst_shanyao_heal_success: {
    audio: [
      "ext:原神/audio/furina/skill/sst_shanyao_heal1.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_heal2.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_heal3.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_ally1.ogg",
      "ext:原神/audio/furina/skill/sst_shanyao_ally2.ogg",
    ],
  },

  sst_shanyao: {
    audio: false,
    locked: true,
    forced: true,
    init(player) {
      showHuanyanEffect(player, player, true);
    },
    onremove(player) {
      showHuanyanEffect(player, player, false);
    },
    group: ["sst_shanyao_effect"],
    subSkill: {
      effect: {
        trigger: { global: "phaseBefore", player: "enterGame" },
        locked: true,
        silent: true,
        popup: false,
        filter(event) {
          return event.name !== "phase" || game.phaseNumber === 0;
        },
        async content(event, trigger, player) {
          showHuanyanEffect(player, player, true);
        },
      },
    },
    trigger: { player: ["loseHpEnd", "damageEnd", "recoverEnd"] },
    filter(event, player) {
      return event.num > 0;
    },
    async content(event, trigger, player) {
      const voice =
        "sst_shanyao_" +
        (trigger.name === "recover" ? "heal" : "loss") +
        (player.storage.sst_zhongyu_state === "success" ? "_success" : "");
      game.trySkillAudio(voice, player, true);
      let count = trigger.name === "recover" ? 2 : 1;
      if (player.storage.sst_zhongyu_state === "success") count++;
      await player.draw(count);
      const linked = (player.storage.sst_huanyan_targets || [])
        .filter((p) => p.isIn())
        .sortBySeat(_status.currentPhase || player);
      for (const target of linked) {
        if (target.isIn()) await target.draw(count);
      }
    },
  },
  sst_huanyan: {
    locked: false,
    marktext: "宴",
    audio: "ext:原神/audio/furina/skill:3:ogg",
    trigger: { player: "phaseUseBegin" },
    direct: true,
    filter(event, player) {
      return game.hasPlayer((p) => p !== player && p.isIn());
    },
    async content(event, trigger, player) {
      const result = await player
        .chooseTarget(
          get.prompt("sst_huanyan"),
          "选择任意名其他角色，增加等量体力上限；直到你的下个回合开始，这些角色共享【闪耀】摸牌，且其使用牌指定目标后，若你体力大于上限一半，你失去1点体力",
          [1, Infinity],
          (card, player, target) => target !== player,
        )
        .set("ai", (target) => get.attitude(player, target))
        .forResult();
      if (!result.bool) return;
      const selected = result.targets;
      player.logSkill("sst_huanyan", selected);
      if (!Array.isArray(player.storage.sst_huanyan_targets)) {
        player.storage.sst_huanyan_targets = [];
      }
      for (const target of selected) {
        if (!player.storage.sst_huanyan_targets.includes(target)) {
          player.storage.sst_huanyan_targets.push(target);
        }
        showHuanyanEffect(target, player, true);
      }
      recordHuanyanCaption(player);
      player.markSkill("sst_huanyan");
      await player.gainMaxHp(selected.length);
      if (player.storage.sst_zhongyu_state === "success") {
        await player.recover(selected.length);
      }
    },
    intro: {
      content(storage, player) {
        const targets = player.storage.sst_huanyan_targets || [];
        return (
          "共享【闪耀】的角色：" +
          (targets.length ? get.translation(targets) : player.storage.sst_huanyan_caption || "无")
        );
      },
    },
    group: ["sst_huanyan_cost", "sst_huanyan_expire"],
    onremove(player) {
      clearHuanyanEffects(player);
      delete player.storage.sst_huanyan_targets;
    },
    subSkill: {
      cost: {
        locked: false,
        trigger: { global: "useCard2" },
        forced: true,
        silent: true,
        filter(event, player) {
          const targets = player.storage.sst_huanyan_targets || [];
          return (
            targets.includes(event.player) &&
            event.targets &&
            event.targets.length > 0 &&
            player.hp * 2 > player.maxHp
          );
        },
        async content(event, trigger, player) {
          // 结算时再次检查，避免其他技能先结算后体力已不大于一半。
          if (player.hp * 2 > player.maxHp) {
            await player.loseHp();
          }
        },
      },
      expire: {
        trigger: { player: ["phaseBegin", "dieBegin"] },
        locked: false,
        forced: true,
        silent: true,
        popup: false,
        firstDo: true,
        filter(event, player) {
          return (player.storage.sst_huanyan_targets || []).length > 0;
        },
        async content(event, trigger, player) {
          clearHuanyanEffects(player);
          delete player.storage.sst_huanyan_targets;
          player.unmarkSkill("sst_huanyan");
        },
      },
    },
  },
  sst_zhongyu: {
    locked: false,
    ai: {
      effect: {
        target(card, source, target) {
          if (target.storage.sst_zhongyu_state || !get.tag(card, "damage")) return;
          const current = get.event();
          // damageEffect uses a synthetic damage card while the response event is nested
          // under sha. Read that sha's actual damage, including wine's extraDamage.
          let damage =
            current?.card === card
              ? (current.num ?? current.baseDamage ?? get.tag(card, "damage"))
              : get.tag(card, "damage");
          if (["damage", "firedamage", "thunderdamage"].includes(card.name)) {
            const seen = new Set();
            let event = current;
            while (event && !seen.has(event)) {
              seen.add(event);
              if (event.name === "sha") {
                if (
                  event.player === source &&
                  event.target === target &&
                  typeof event.baseDamage === "number" &&
                  typeof event.extraDamage === "number" &&
                  !source.hasSkillTag("jueqing", false, target) &&
                  !target.hasSkill("gangzhi")
                ) {
                  damage = event.baseDamage + event.extraDamage;
                }
                break;
              }
              if (event.name === "damage" || event.name === "useCard") break;
              event = typeof event.getParent === "function" ? event.getParent() : null;
            }
          }
          if (damage > 1) return "zeroplayertarget";
        },
      },
    },
    dutySkill: true,
    derivation: ["sst_duqi"],
    mark: true,
    marktext: "谕",
    intro: {
      content(storage, player) {
        const missionState = player.storage.sst_zhongyu_state;
        return missionState === "success"
          ? "使命成功"
          : missionState === "failure"
            ? "使命失败"
            : "使命进行中";
      },
    },
    group: ["sst_zhongyu_guard", "sst_zhongyu_success", "sst_zhongyu_failure"],
    subSkill: {
      guard: {
        audio: "ext:原神/audio/furina/skill:2:ogg",
        trigger: { player: "damageBegin4" },
        forced: true,
        locked: false,
        filter(event, player) {
          return !player.storage.sst_zhongyu_state && event.num > 1;
        },
        async content(event, trigger, player) {
          if (!player.storage.sst_zhongyu_state && trigger.num > 1) trigger.cancel();
        },
      },
      success: {
        locked: false,
        audio: "ext:原神/audio/furina/skill:true:ogg",
        trigger: { player: "phaseZhunbeiBegin" },
        forced: true,
        skillAnimation: true,
        filter(event, player) {
          return !player.storage.sst_zhongyu_state && player.maxHp >= 10;
        },
        async content(event, trigger, player) {
          player.storage.sst_zhongyu_state = "success";
          game.addVideo("storage", player, ["sst_zhongyu_state", "success"]);
          player.popup("使命成功");
          player.markSkill("sst_zhongyu");
        },
      },
      failure: {
        locked: false,
        audio: "ext:原神/audio/furina/skill:true:ogg",
        trigger: { player: "dying" },
        forced: true,
        filter(event, player) {
          return !player.storage.sst_zhongyu_state;
        },
        async content(event, trigger, player) {
          player.storage.sst_zhongyu_state = "failure";
          game.addVideo("storage", player, ["sst_zhongyu_state", "failure"]);
          player.popup("使命失败");
          player.markSkill("sst_zhongyu");
          player.removeSkill("sst_shanyao");
          player.removeSkill("sst_huanyan");
          player.addSkill("sst_duqi");
        },
      },
    },
  },
  sst_duqi: {
    audio: "ext:原神/audio/furina/skill:2:ogg",
    forced: true,
    locked: true,
    trigger: { player: "damageBegin4" },
    filter(event, player) {
      const elemental = typeof event.hasNature === "function" ? event.hasNature() : Boolean(event.nature);
      return elemental;
    },
    async content(event, trigger, player) {
      trigger.cancel();
    },
    ai: { nofire: true, nothunder: true },
  },
};
