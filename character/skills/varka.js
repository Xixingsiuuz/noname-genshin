import { lib, game, get, ui, _status } from "../../../../noname.js";

const prefix = "sst_shuofeng_weapon_";
const weapons = (player) => player.getVCards("e", (card) => get.subtype(card) === "equip1");
const materialEnabled = (card, player) =>
  game.checkMod(card, player, "unchanged", "cardEnabled2", player) !== false;
function ensureShuofengSlot(player) {
  if (player.storage.sst_shuofeng_slot) return;
  // 先记录再排队，防止初始化和入场触发在同一轮重复扩栏。
  player.storage.sst_shuofeng_slot = true;
  return player.expandEquip(1);
}

// 使用原生虚拟装备保存锦囊实体，不修改实体牌名。离开装备区自动还原。
function weaponName(name) {
  const id = prefix + name;
  if (!lib.card[id]) {
    const range = Array.from(get.translation(name)).length;
    lib.card[id] = {
      type: "equip",
      subtype: "equip1",
      enable: true,
      toself: true,
      derivation: "sst_varka",
      selectTarget: -1,
      modTarget: true,
      filterTarget: (card, player, target) => player === target && target.canEquip(card, true),
      content: lib.element.content.equipCard,
      distance: { attackFrom: 1 - range },
      skills: ["sst_shuofeng_effect"],
      ai: { basic: { equipValue: range + 2 }, equipValue: range + 2 },
    };
    lib.translate[id] = get.translation(name);
    lib.translate[id + "_info"] =
      `武器，攻击范围${range}。当你使用【杀】指定一名角色为目标后，视为对其使用【${get.translation(name)}】。`;
    game.finishCard(id);
  }
  return id;
}

function trickTarget(name, player, target) {
  return name === "wuzhong" ? player : target;
}
function canInvoke(name, player, target) {
  if (name === "wuxie" || !player.isIn() || !target.isIn()) return false;
  // 用户确认：朔风附带的锦囊无视距离，其余用牌合法性仍由原生检查。
  return player.canUse({ name, isCard: true }, trickTarget(name, player, target), false);
}

function kaigeUse(event) {
  const ordering = event.getParent();
  if (ordering?.name !== "orderingDiscard") return;
  const use = ordering.relatedEvent || ordering.getParent();
  return use?.name === "useCard" ? use : undefined;
}

export default {
  sst_shuofeng: {
    audio: false,
    locked: true,
    init(player) {
      // 开局仍走原有静默初始化；中途addSkill也必须获得额外武器栏。
      if (game.phaseNumber > 0) ensureShuofengSlot(player);
    },
    enable: "phaseUse",
    position: "h",
    filterCard(card, player) {
      return (
        get.type(card) === "trick" &&
        materialEnabled(card, player) &&
        player.canEquip({ name: weaponName(get.name(card, player)) }, true)
      );
    },
    selectCard: 1,
    discard: false,
    lose: false,
    delay: false,
    prompt: "将一张普通锦囊牌置为武器",
    prompt2: false,
    check: (card) => 7 - get.value(card),
    async content(event, trigger, player) {
      const material = event.cards[0];
      if (
        !player.getCards("h").includes(material) ||
        get.type(material) !== "trick" ||
        !materialEnabled(material, player)
      )
        return;
      const card = get.autoViewAs({ name: weaponName(get.name(material, player)) }, [material]);
      if (player.canEquip(card, true)) {
        game.trySkillAudio("sst_shuofeng_weapon_voice", player, true);
        await player.equip(card);
      }
    },
    ai: { order: 9, result: { player: 1 } },
    group: "sst_shuofeng_slot",
    subSkill: {
      slot: {
        trigger: { global: "phaseBefore", player: "enterGame" },
        // 基础装备栏设置先于普通开局技能，且不进入同优先级技能的排序询问。
        forced: true,
        silent: true,
        popup: false,
        firstDo: true,
        filter: (event, player) =>
          !player.storage.sst_shuofeng_slot && (event.name !== "phase" || game.phaseNumber === 0),
        async content(event, trigger, player) {
          await ensureShuofengSlot(player);
        },
      },
    },
  },
  sst_xijuan: {
    audio: "ext:原神/audio/varka/skill:3:ogg",
    locked: false,
    enable: ["chooseToUse", "chooseToRespond"],
    position: "he",
    selectCard: [0, 1],
    filterOk: () => ui.selected.cards.length === 1,
    filterCard: (card, player) => get.subtype(card) === "equip1" && materialEnabled(card, player),
    viewAs: { name: "sha", storage: { sst_xijuan: true } },
    viewAsFilter: (player) =>
      player.hasCard((card) => get.subtype(card) === "equip1" && materialEnabled(card, player), "he"),
    check: (card) => 6 - get.value(card),
    prompt: "将一张武器牌当【杀】使用或打出。",
    prompt2: false,
    manualConfirm: true,
    onChooseToUse(event) {
      event.set("fanPairedConfirm", true);
    },
    mod: {
      attackRangeBase(player) {
        // 虚拟装备的界面代理与实体素材不同，原生范围检查只排除实体素材。
        if (_status.event?.skill !== "sst_xijuan" || !ui.selected.cards.some((card) => card.isViewAsCard))
          return;
        const selected = ui.selected.cards;
        return player.getEquipRange(
          player.getVCards(
            "e",
            (weapon) =>
              !weapon.cards?.some((card) => selected.includes(card)) &&
              !selected.some((card) => card.cardSymbol && card[card.cardSymbol] === weapon),
          ),
        );
      },
      selectTarget(card, player, range) {
        if (!card.storage?.sst_xijuan || range[1] === -1) return;
        // 目标数取转化素材自身的攻击范围，不按当前装备武器数量计算。
        const selected = [...(card.cards || []), ...ui.selected.cards];
        const material = selected[0];
        const weapon = weapons(player).find(
          (weapon) =>
            selected.includes(weapon) ||
            weapon.cards?.some((card) => selected.includes(card)) ||
            (material?.cardSymbol && material[material.cardSymbol] === weapon),
        );
        const source = weapon || material;
        if (!source) return;
        const distance = get.info(source)?.distance;
        const count =
          typeof distance?.attackRange === "function"
            ? distance.attackRange(source, player)
            : typeof distance?.attackFrom === "number"
              ? 1 - distance.attackFrom
              : 1;
        range[1] = Math.max(range[1], count);
      },
    },
    ai: {
      respondSha: true,
      skillTagFilter: (player) => player.hasCard((card) => get.subtype(card) === "equip1", "he"),
    },
  },
  sst_shuofeng_effect: {
    audio: false,
    equipSkill: true,
    trigger: { player: "useCardToPlayered" },
    forced: true,
    filter: (event, player) =>
      event.card.name === "sha" &&
      weapons(player).some(
        (card) =>
          card.name.startsWith(prefix) && canInvoke(card.name.slice(prefix.length), player, event.target),
      ),
    async content(event, trigger, player) {
      const snapshot = weapons(player).filter((card) => card.name.startsWith(prefix));
      // 每次指定目标独立计音；只在本目标第一张实际发动的锦囊前播放。
      let voicePlayed = false;
      const playTrickVoice = () => {
        if (voicePlayed) return;
        voicePlayed = true;
        game.trySkillAudio("sst_shuofeng_trick_voice", player, true);
      };
      for (const weapon of snapshot) {
        const name = weapon.name.slice(prefix.length),
          target = trickTarget(name, player, trigger.target);
        if (!weapons(player).includes(weapon) || !canInvoke(name, player, trigger.target)) continue;
        const card = { name, isCard: true };
        if (name === "jiedao") {
          // 第一个目标已绑定，只选择尚未确定的出杀目标。
          const result = await player
            .chooseTarget(
              "朔风：选择【借刀杀人】的出杀目标",
              (cardx, source, current) =>
                _status.event.borrower.isIn() &&
                lib.card.jiedao.filterAddedTarget(
                  { name: "jiedao" },
                  source,
                  current,
                  _status.event.borrower,
                ),
            )
            .set("borrower", target)
            .set("prompt2", false)
            .set("fanPairedConfirm", true)
            .set("ai", (current) => -get.attitude(target, current))
            .forResult();
          if (
            result.bool &&
            canInvoke(name, player, trigger.target) &&
            lib.card.jiedao.filterAddedTarget(card, player, result.targets[0], target)
          ) {
            player.logSkill("sst_shuofeng_effect", target);
            playTrickVoice();
            await player.useCard(card, [target, result.targets[0]]);
          }
        } else {
          if (canInvoke(name, player, trigger.target)) {
            const allTargets = get.select(get.info(card).selectTarget)[1] === -1;
            const targets = allTargets
              ? game
                  .filterPlayer((current) => player.canUse(card, current, false))
                  .sortBySeat(_status.currentPhase || player)
              : [target];
            if (!targets.length) continue;
            player.logSkill("sst_shuofeng_effect", targets);
            playTrickVoice();
            await player.useCard(card, targets);
          }
        }
      }
    },
  },
  sst_kaige: {
    audio: "ext:原神/audio/varka/skill:2:ogg",
    zhuSkill: true,
    round: 1,
    trigger: { global: "cardsDiscardAfter" },
    filter(event, player) {
      // useCardAfter 时素材可能仍在处理区；等结算清理真正入弃牌堆后再回收。
      const use = kaigeUse(event);
      return (
        !!use &&
        player.hasZhuSkill("sst_kaige") &&
        use.player !== player &&
        use.player.group === "wu" &&
        event.cards?.some(
          (card) =>
            get.type(card) === "trick" && use.cards?.includes(card) && get.position(card, true) === "d",
        )
      );
    },
    prompt: "是否发动【凯歌】获得锦囊对应的实体牌？",
    prompt2: false,
    check: () => true,
    async content(event, trigger, player) {
      const use = kaigeUse(trigger);
      const cards = trigger.cards.filter(
        (card) =>
          use?.cards?.includes(card) && get.type(card) === "trick" && get.position(card, true) === "d",
      );
      if (cards.length) await player.gain(cards, "gain2");
    },
  },
  sst_shuofeng_weapon_voice: { audio: "ext:原神/audio/varka/skill:5:ogg" },
  sst_shuofeng_trick_voice: { audio: "ext:原神/audio/varka/skill:2:ogg" },
};
