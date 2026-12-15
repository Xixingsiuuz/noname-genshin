import { miaosuanText } from "./character/translate.js";
import { installElementFilter } from "./ui/element-filter.js";
import { installComputerSkins } from "./ui/ai-skins.js";
import { installDuckTransferReplay } from "./ui/aino-duck-transfer.js";
import {
  initializeBalance,
  installBalanceMenu,
  refreshBalanceMenu,
  legacyNefer,
  neferLatestText,
  neferLegacyText,
} from "./character/balance.js";
import { unlimitedBennett, bennettLatestText, bennettAlternativeText } from "./character/balance.js";
import { installFischlReplay } from "./character/skills/fischl.js";
import { installZibaiCanvasEyes } from "./ui/zibai-eyes.js";
import { installCrownPath } from "./ui/crown-path.js";
import { collectedPortraitFiles } from "./ui/collected-portrait-map.js";
import { installCharacterCategories } from "./character/categories.js";
import { installCynoRarity } from "./ui/cyno-rarity.js";
import { installWandererDeathAudio } from "./ui/wanderer-voices.js";
import { createUpdateChecker, EXTENSION_VERSION } from "./ui/update-check.js";
import { installHuanyanReplay } from "./ui/huanyan-effect.js";
import { installSharedZhinang } from "./character/zhinang.js";
import { installDetailPortraits, installSkinSelectPreviews } from "./ui/detail-portraits.js";
import { installMoranFrost } from "./ui/moran-frost.js";
import { createCharacterPackage, createSkillPackage } from "./character/index.js";
import { createCardPackage } from "./card/index.js";
import { lib, game, ui, _status } from "../../noname.js";
import { installSelectionConfirm } from "./ui/confirm.js";
import characterTitles from "./character/title.js";
import characterIntros from "./character/intro.js";
import { installZibaiControlPrivacy } from "./ui/zibai-control-privacy.js";
import { installSkillVoices } from "./ui/skill-voices.js";
import { get } from "../../noname.js";
import { installMechanismCardStyle } from "./ui/mechanism-cards.js";
import { cynoPackArt, installCynoPackReplay } from "./character/skills/cyno.js";
import { sortExtensionHandcards } from "./ui/auto-sort-handcards.js";
import { installCynoCardPrompt } from "./ui/cyno-card-prompt.js";
import { installPoptipStack } from "./ui/poptip-stack.js";
import { installDerivedEquipSubtitle } from "./card/cyno-sound.js";

function sortLocalHandcards() {
  if (game.me && game.me.countCards("h") > 1) {
    sortExtensionHandcards(game, ui, get, _status);
  }
}

const localCustomization = await import("./developer-mode.local.js").catch(() => null);

function saveNativeMenuBarPreference(hidden) {
  if (!globalThis.process?.versions?.electron || typeof globalThis.require !== "function") return;
  try {
    const require = globalThis.require;
    const { app } = require("@electron/remote");
    const path = require("path").join(app.getPath("userData"), "fan-hide-native-menu-bar");
    const fs = require("fs");
    if (hidden) fs.writeFileSync(path, "");
    else fs.rmSync(path, { force: true });
  } catch (error) {
    console.warn("[原神] 无法保存启动菜单栏设置", error);
  }
}

function hideNativeMenuBar() {
  if (!globalThis.process?.versions?.electron || typeof globalThis.require !== "function") return;
  try {
    const remote = globalThis.require("@electron/remote");
    const nativeWindow = remote.getCurrentWindow();
    if (nativeWindow?.isMenuBarVisible?.()) nativeWindow.setMenuBarVisibility(false);
  } catch (error) {
    console.warn("[原神] 无法隐藏窗口菜单栏", error);
  }
}

export const type = "extension";

export default function () {
  initializeBalance();
  const inConnectMode = () => _status.connectMode || game.online || lib.config.mode === "connect";
  const updater = createUpdateChecker(game);
  const extension = {
    name: "原神",
    content() {
      // 仅扩展无选牌按钮的文字提示，保留原生字号与窄屏换行。
      if (!document.getElementById("sst-wide-text-prompt")) {
        const style = document.createElement("style");
        style.id = "sst-wide-text-prompt";
        style.textContent = `
          #arena > .dialog.nobutton:not(.popped):not(.fullwidth):not(.halfleft):not(.halfright) {
            width: min(660px, calc(100% - 48px)) !important;
            left: max(24px, calc(50% - 330px)) !important;
            margin-left: 0;
          }
        `;
        document.head.appendChild(style);
      }
      // 原生 logSkill 负责实际发动节点；限定技公共展示不受普通技能弹字设置影响。
      if (!lib.element.player.trySkillAnimate.fanLimitedPublic) {
        const nativeAnimate = lib.element.player.trySkillAnimate;
        const animate = function (name, ...args) {
          const info = lib.skill[name];
          if (
            name?.startsWith("sst_") &&
            info?.limited &&
            info.skillAnimation &&
            (game.online || lib.config.skill_animation_type === "off")
          ) {
            this.$skill(
              info.animationStr || lib.translate[name],
              info.skillAnimation,
              info.animationColor,
              "main",
            );
            return;
          }
          return nativeAnimate.call(this, name, ...args);
        };
        animate.fanLimitedPublic = true;
        lib.element.player.trySkillAnimate = animate;
      }
      if (typeof document !== "undefined" && !document.getElementById("sst-kirara-glyph")) {
        const style = document.createElement("style");
        style.id = "sst-kirara-glyph";
        style.textContent = ["xinwei", "huangcao", "shousha"]
          .map(
            (name) =>
              `@font-face{font-family:"${name}";src:url("${lib.assetURL}extension/原神/font/kirara-bo.ttf?v=20261128-xinwei");unicode-range:U+72DB;}`,
          )
          .join("\n");
        document.head.appendChild(style);
      }
      installBalanceMenu();
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_miaosuan = miaosuanText;
      Object.defineProperty(lib.translate, "sst_miaosuan_info", {
        configurable: true,
        enumerable: true,
        get: miaosuanText,
        set() {},
      });
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_recheng = () =>
        unlimitedBennett() ? bennettAlternativeText : bennettLatestText;
      Object.defineProperty(lib.translate, "sst_recheng_info", {
        configurable: true,
        enumerable: true,
        get: () => (unlimitedBennett() ? bennettAlternativeText : bennettLatestText),
        set() {},
      });
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_huanwu = () =>
        legacyNefer() ? neferLegacyText : neferLatestText;
      // 详情页没有 player 参数，不读取 dynamicTranslate。静态入口也按同一版本解析。
      Object.defineProperty(lib.translate, "sst_huanwu_info", {
        configurable: true,
        enumerable: true,
        get: () => (legacyNefer() ? neferLegacyText : neferLatestText),
        // content 之后引擎还会合并技能包翻译，不能让该静态值覆盖版本选择。
        set() {},
      });
      installCharacterCategories(lib);
      installElementFilter(ui, lib, get);
      installCrownPath(lib, game, ui, get, _status);
      installWandererDeathAudio(game, lib, get);
      updater.start();
      installSharedZhinang(get, () => _status);
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_tianlin = (player) =>
        player.storage.sst_duanyu_failed
          ? "锁定技，每轮开始时，你选择一个本局游戏未选择过的基本牌或普通锦囊牌的牌名，那之后，当其他角色本回合首次使用牌名被【天霖】选择过，且非转化的牌指定目标时，你于此牌结算后将其置于你的武将牌上，称为“忆”，然后你摸一张牌。"
          : lib.translate.sst_tianlin_info;
      if (!lib.hooks.checkEnd.some((fn) => fn.fanTianlinAuto)) {
        const submit = (event, { ok }) => {
          if (!ok || !event.isMine() || event.sst_tianlin_submitting) return;
          const skill = event.skill;
          const info = lib.skill[skill];
          const fixedTarget = () => {
            if (!info?.sst_cyno_fixed_target || ui.selected.cards.length !== 1) return false;
            const card = get.card();
            if (!card) return false;
            const definition = get.info(card);
            if (definition?.notarget) return true;
            const range = lib.filter.selectTarget(card, event.player);
            return (range?.[0] === -1 && range[1] === -1) || (range?.[0] === 0 && range[1] === 0);
          };
          const automatic = () =>
            info?.sst_tianlin_auto ||
            info?.sst_wanli_auto ||
            info?.sst_ceshi_auto ||
            info?.sst_cyno_open_choice ||
            fixedTarget();
          if (!automatic()) return;
          event.sst_tianlin_submitting = true;
          // chooseToUse 在 check() 返回后仍会 pause()。同步 ok/resume 会被后面的
          // pause 再次暂停，形成无按钮的死界面；须等本轮选择初始化完成再提交。
          Promise.resolve().then(() => {
            try {
              // filterOk is optional. Re-run the native full legality check instead;
              // keep the guard set so this check cannot schedule another submission.
              if (_status.event === event && event.skill === skill && game.check() && automatic()) {
                // Match native autoConfirm: check() may recreate the outer confirm bar.
                // Close it before entering the skill's own chooseControl.
                if (ui.confirm) ui.confirm.close();
                if (event.skillDialog === true) event.skillDialog = false;
                ui.click.ok();
              }
            } finally {
              event.sst_tianlin_submitting = false;
            }
          });
        };
        submit.fanTianlinAuto = true;
        lib.hooks.checkEnd.push(submit);
      }
      installHuanyanReplay(game);
      installDuckTransferReplay(game, lib);
      installFischlReplay();
      installCynoPackReplay();
      installMechanismCardStyle();
      installSkillVoices(get);
      installMoranFrost(lib);
      installSelectionConfirm(ui, _status, lib);
      installCynoCardPrompt(lib, ui, get, _status);
      installPoptipStack(lib, game, get, _status);
      installDerivedEquipSubtitle();
      installZibaiControlPrivacy(game, lib);
      installDetailPortraits(ui, lib, game);
      installComputerSkins();
      installSkinSelectPreviews(get, lib);
      installZibaiCanvasEyes(ui, game, lib, _status);
      // 始终注册，允许在本局中即时切换选项；仅影响本机玩家。
      lib.skill.sst_auto_sort_handcards = {
        trigger: {
          global: ["gainAfter", "loseAsyncAfter", "gameDrawAfter", "phaseBegin"],
        },
        forced: true,
        silent: true,
        popup: false,
        filter(event) {
          return (
            !!game.getExtensionConfig("原神", "auto_sort_handcards") &&
            !!game.me &&
            game.me.countCards("h") > 1 &&
            (event.name === "gameDraw" ||
              (event.name === "phase" && event.player === game.me) ||
              event.player === game.me ||
              !!event.getg?.(game.me)?.length)
          );
        },
        async content() {
          sortLocalHandcards();
        },
      };
      game.addGlobalSkill("sst_auto_sort_handcards");
      registerLocalSkills?.();
    },
    precontent() {
      installCynoRarity(get, lib, ui, game, () =>
        inConnectMode() ? null : game.getExtensionConfig("原神", "cyno_rarity"),
      );
      const hideMenuBar = !!game.getExtensionConfig("原神", "hide_native_menu_bar");
      saveNativeMenuBarPreference(hideMenuBar);
      if (hideMenuBar) hideNativeMenuBar();
      lib.characterFilter.sst_mokuai_ceshi = () => game.getExtensionConfig("原神", "test_features") === true;
      // 扩展加载时注册，武将详情页直接从此表读取称号。
      Object.assign(lib.characterTitle, characterTitles);
      Object.assign(lib.characterIntro, characterIntros);
    },
    config: {
      ai_random_skin: {
        name: "人机换装",
        intro: "开启后，电脑选用此扩展的角色会随机选择原画和皮肤。重启生效。",
        init: false,
        onclick(value) {
          game.saveExtensionConfig("原神", "ai_random_skin", value);
        },
      },
      balance_adjustment: {
        name: "新版角色",
        init: true,
        restart: true,
        intro: "默认开启，联机强制开启。使用最新版角色。关闭后，可逐项启用旧版角色。重启生效。",
        onclick(value) {
          if (inConnectMode() && !value) return false;
          game.saveExtensionConfig("原神", "balance_adjustment", value);
          refreshBalanceMenu();
        },
      },
      balance_nefer: {
        name: '<span class="sst-balance-child">奈芙尔</span>',
        init: false,
        restart: true,
        intro: "开启后，使用旧版【幻舞】：出牌阶段接出牌阶段。",
        onclick(value) {
          if (inConnectMode()) return false;
          game.saveExtensionConfig("原神", "balance_nefer", value);
        },
      },
      balance_bennett: {
        name: '<span class="sst-balance-child">班尼特</span>',
        init: false,
        restart: true,
        intro: "开启后，【热诚】无每回合次数限制。重启生效。",
        onclick(value) {
          if (inConnectMode()) return false;
          game.saveExtensionConfig("原神", "balance_bennett", value);
        },
      },
      balance_kokomi: {
        name: '<span class="sst-balance-child">珊瑚宫心海</span>',
        init: false,
        restart: true,
        intro: "开启后，旧版【妙算】于每轮结束时结算，乘势效果可将一种非智囊锦囊牌名记录为智囊牌。重启生效。",
        onclick(value) {
          if (inConnectMode()) return false;
          game.saveExtensionConfig("原神", "balance_kokomi", value);
        },
      },
      hide_native_menu_bar: {
        name: "隐藏菜单",
        intro: "适用于桌面客户端。开启隐藏顶部菜单，关闭后重启游戏生效。",
        init: false,
        onclick(value) {
          game.saveExtensionConfig("原神", "hide_native_menu_bar", value);
          saveNativeMenuBarPreference(value);
          if (value) hideNativeMenuBar();
        },
      },
      check_update: {
        name: "检查更新",
        clear: true,
        onclick() {
          void updater.check(true);
        },
      },
      auto_check_update: {
        name: "启动时检查更新",
        intro: "检查 GitHub 正式发布版本；同一新版只自动提醒一次。",
        init: true,
        onclick(value) {
          game.saveExtensionConfig("原神", "auto_check_update", value);
        },
      },
      test_features: {
        name: "测试功能",
        intro: "开启后，可在自由选将中手动选择「模块测试」。",
        init: false,
        onclick(value) {
          game.saveExtensionConfig("原神", "test_features", value);
        },
      },
      auto_sort_handcards: {
        name: "手牌自动排序",
        intro:
          "使用扩展独立牌序：类别、牌名、属性、花色、点数。开启后、自己获得牌及回合开始时整理。",
        init: false,
        onclick(value) {
          game.saveExtensionConfig("原神", "auto_sort_handcards", value);
          if (value) sortLocalHandcards();
        },
      },
      cyno_rarity: {
        name: "召唤王卡牌罕贵度",
        intro: "仅单机生效，修改为默认以外的选项后，获得的召唤王卡牌必定具有该罕贵度。召唤王卡牌来源于赛诺。",
        init: "random",
        item: { random: "默认", normal: "普通", gold: "金闪", mirror: "镜碎", holo: "全息" },
        onclick(value) {
          if (inConnectMode() && value !== "random") return false;
          game.saveExtensionConfig("原神", "cyno_rarity", value);
        },
      },
    },
    package: {
      character: createCharacterPackage(),
      skill: createSkillPackage(),
      card: createCardPackage(),
    },
    files: {
      character: [
        "image/ui/elements/anemo.png",
        "image/ui/elements/geo.png",
        "image/ui/elements/electro.png",
        "image/ui/elements/dendro.png",
        "image/ui/elements/hydro.png",
        "image/ui/elements/pyro.png",
        "image/ui/elements/overload.png",
        "image/ui/elements/cryo.png",
        "font/kirara-bo.ttf",
        ...collectedPortraitFiles,
      ],
      card: [
        "image/card/sst_zhongquanchujiya-framed.png",
        ...cynoPackArt,
        "image/card/sst_pengrenshenji-mechanism.png",
        "image/card/sst_zhuxing-mechanism.png",
        "image/card/sst_guizhongji-mechanism.png",
        "image/card/sst_chengehu-mechanism.png",
      ],
      skill: [],
      audio: [
        "audio/varka/skill/sst_shuofeng_weapon_voice1.ogg",
        "audio/varka/skill/sst_shuofeng_weapon_voice2.ogg",
        "audio/varka/skill/sst_shuofeng_weapon_voice3.ogg",
        "audio/varka/skill/sst_shuofeng_weapon_voice4.ogg",
        "audio/varka/skill/sst_shuofeng_weapon_voice5.ogg",
        "audio/varka/skill/sst_xijuan1.ogg",
        "audio/varka/skill/sst_xijuan2.ogg",
        "audio/varka/skill/sst_xijuan3.ogg",
        "audio/varka/die/sst_varka1.ogg",
        "audio/varka/die/sst_varka2.ogg",
        "audio/varka/die/sst_varka3.ogg",
        "audio/varka/skill/sst_shuofeng_trick_voice1.ogg",
        "audio/varka/skill/sst_shuofeng_trick_voice2.ogg",
        "audio/varka/skill/sst_kaige1.ogg",
        "audio/varka/skill/sst_kaige2.ogg",

        "audio/kachina/skill/sst_baishi1.ogg",
        "audio/kachina/skill/sst_baishi2.ogg",
        "audio/kachina/skill/sst_baishi3.ogg",
        "audio/kachina/skill/sst_zhuanzhuan1.ogg",
        "audio/kachina/skill/sst_zhuanzhuan2.ogg",
        "audio/kachina/skill/sst_zhuanzhuan3.ogg",
        "audio/kachina/die/sst_kachina1.ogg",
        "audio/kachina/die/sst_kachina2.ogg",
        "audio/kachina/die/sst_kachina3.ogg",

        "audio/lisa/skill/sst_guancang1.ogg",
        "audio/lisa/skill/sst_guancang2.ogg",
        "audio/lisa/skill/sst_guancang3.ogg",
        "audio/lisa/skill/sst_guancang_thunder_voice1.ogg",
        "audio/lisa/skill/sst_guancang_thunder_voice2.ogg",
        "audio/lisa/skill/sst_guancang_thunder_voice3.ogg",
        "audio/lisa/die/sst_lisa1.ogg",
        "audio/lisa/die/sst_lisa2.ogg",
        "audio/lisa/die/sst_lisa3.ogg",
        "audio/lisa/skill/sst_wucha1.ogg",
        "audio/lisa/skill/sst_wucha2.ogg",
        "audio/lisa/skill/sst_wucha3.ogg",

        "audio/iansan/skill/sst_jiaolian_effect_voice1.ogg",
        "audio/iansan/skill/sst_jiaolian_effect_voice2.ogg",
        "audio/iansan/skill/sst_jiaolian_effect_voice3.ogg",
        "audio/iansan/skill/sst_jiaolian_chengshi_voice1.ogg",
        "audio/iansan/skill/sst_jiaolian_chengshi_voice2.ogg",
        "audio/iansan/skill/sst_jiaolian_chengshi_voice3.ogg",
        "audio/iansan/die/sst_iansan1.ogg",
        "audio/iansan/die/sst_iansan2.ogg",
        "audio/iansan/die/sst_iansan3.ogg",
        "audio/iansan/skill/sst_liliang3.ogg",
        "audio/iansan/skill/sst_liliang1.wav",
        "audio/iansan/skill/sst_liliang2.wav",

        "audio/lynette/die/sst_lynette1.ogg",
        "audio/lynette/die/sst_lynette2.ogg",
        "audio/lynette/die/sst_lynette3.ogg",
        "audio/lynette/skill/sst_daiji1.wav",
        "audio/lynette/skill/sst_daiji2.wav",
        "audio/lynette/skill/sst_daiji3.wav",
        "audio/lynette/skill/sst_qiaoshi_move_voice1.wav",
        "audio/lynette/skill/sst_qiaoshi_move_voice2.wav",
        "audio/lynette/skill/sst_qiaoshi_move_voice3.wav",
        "audio/lynette/skill/sst_qiaoshi_move_voice4.wav",
        "audio/lynette/skill/sst_qiaoshi_discard_voice1.wav",
        "audio/lynette/skill/sst_qiaoshi_discard_voice2.wav",

        "audio/gaming/skill/sst_gaming_sha_voice1.ogg",
        "audio/gaming/skill/sst_gaming_sha_voice2.ogg",
        "audio/gaming/skill/sst_gaming_sha_voice3.ogg",
        "audio/gaming/skill/sst_wushou1.ogg",
        "audio/gaming/skill/sst_wushou2.ogg",
        "audio/gaming/skill/sst_wushou3.ogg",
        "audio/gaming/skill/sst_baobiao_chest_voice1.ogg",
        "audio/gaming/skill/sst_baobiao_chest_voice2.ogg",
        "audio/gaming/skill/sst_baobiao_chest_voice3.ogg",
        "audio/gaming/die/sst_gaming1.ogg",
        "audio/gaming/die/sst_gaming2.ogg",
        "audio/gaming/die/sst_gaming3.ogg",
        "audio/gaming/skill/sst_baobiao_idle_voice.ogg",

        "audio/chevreuse/skill/sst_hewei1.ogg",
        "audio/chevreuse/skill/sst_hewei2.ogg",
        "audio/chevreuse/skill/sst_hewei3.ogg",
        "audio/chevreuse/skill/sst_guzhen1.ogg",
        "audio/chevreuse/skill/sst_guzhen2.ogg",
        "audio/chevreuse/skill/sst_guzhen3.ogg",
        "audio/chevreuse/die/sst_chevreuse1.ogg",
        "audio/chevreuse/die/sst_chevreuse2.ogg",
        "audio/chevreuse/die/sst_chevreuse3.ogg",

        "audio/amber/skill/sst_zhencha_view_voice1.ogg",
        "audio/amber/skill/sst_zhencha_view_voice2.ogg",
        "audio/amber/skill/sst_zhencha_view_voice3.ogg",
        "audio/amber/skill/sst_zhencha_discard_voice1.ogg",
        "audio/amber/skill/sst_zhencha_discard_voice2.ogg",
        "audio/amber/skill/sst_zhencha_discard_voice3.ogg",
        "audio/amber/die/sst_amber1.ogg",
        "audio/amber/die/sst_amber2.ogg",
        "audio/amber/die/sst_amber3.ogg",
        "audio/amber/skill/sst_guanjun1.ogg",
        "audio/amber/skill/sst_guanjun2.ogg",
        "audio/amber/skill/sst_guanjun3.ogg",

        "audio/ifa/skill/sst_yujie_first_voice1.ogg",
        "audio/ifa/skill/sst_yujie_first_voice2.ogg",
        "audio/ifa/skill/sst_yujie_second_voice1.ogg",
        "audio/ifa/skill/sst_yujie_second_voice2.ogg",
        "audio/ifa/skill/sst_jijiu1.ogg",
        "audio/ifa/skill/sst_jijiu2.ogg",
        "audio/ifa/skill/sst_jijiu3.ogg",
        "audio/ifa/die/sst_ifa1.ogg",
        "audio/ifa/die/sst_ifa2.ogg",
        "audio/ifa/die/sst_ifa3.ogg",

        "audio/jahoda/skill/sst_haigou_start_voice1.ogg",
        "audio/jahoda/skill/sst_haigou_start_voice2.ogg",
        "audio/jahoda/skill/sst_haigou_start_voice3.ogg",
        "audio/jahoda/skill/sst_haigou_hurt_voice1.ogg",
        "audio/jahoda/skill/sst_haigou_hurt_voice2.ogg",
        "audio/jahoda/skill/sst_haigou_hurt_voice3.ogg",
        "audio/jahoda/skill/sst_haigou_gain_voice1.ogg",
        "audio/jahoda/skill/sst_haigou_gain_voice2.ogg",
        "audio/jahoda/skill/sst_haigou_gain_voice3.ogg",
        "audio/jahoda/die/sst_jahoda1.ogg",
        "audio/jahoda/die/sst_jahoda2.ogg",
        "audio/jahoda/die/sst_jahoda3.ogg",
        "audio/jahoda/skill/sst_baozang1.ogg",
        "audio/jahoda/skill/sst_baozang2.ogg",
        "audio/jahoda/skill/sst_baozang3.ogg",
        "audio/jahoda/skill/sst_baozang4.ogg",

        "audio/ororon/skill/sst_cangmi_prepare_voice1.ogg",
        "audio/ororon/skill/sst_cangmi_prepare_voice2.ogg",
        "audio/ororon/skill/sst_cangmi_prepare_voice3.ogg",
        "audio/ororon/skill/sst_cangmi_prepare_voice4.ogg",
        "audio/ororon/skill/sst_cangmi_distribute_voice1.ogg",
        "audio/ororon/skill/sst_cangmi_distribute_voice2.ogg",
        "audio/ororon/skill/sst_tonggan_discard_voice1.ogg",
        "audio/ororon/skill/sst_tonggan_discard_voice2.ogg",
        "audio/ororon/skill/sst_tonggan_discard_voice3.ogg",
        "audio/ororon/skill/sst_tonggan_draw_voice1.ogg",
        "audio/ororon/skill/sst_tonggan_draw_voice2.ogg",
        "audio/ororon/skill/sst_tonggan_draw_voice3.ogg",
        "audio/ororon/die/sst_ororon1.ogg",
        "audio/ororon/die/sst_ororon2.ogg",
        "audio/ororon/die/sst_ororon3.ogg",

        "audio/charlotte/die/sst_charlotte1.ogg",
        "audio/charlotte/die/sst_charlotte2.ogg",
        "audio/charlotte/die/sst_charlotte3.ogg",
        "audio/charlotte/skill/sst_baoshe_voice1.ogg",
        "audio/charlotte/skill/sst_baoshe_voice2.ogg",
        "audio/charlotte/skill/sst_baoshe_voice3.ogg",
        "audio/charlotte/skill/sst_zhenxiang_failure_voice1.ogg",
        "audio/charlotte/skill/sst_zhenxiang_failure_voice2.ogg",
        "audio/charlotte/skill/sst_zhenxiang_failure_voice3.ogg",
        "audio/charlotte/skill/sst_zhenxiang_remove_voice1.ogg",
        "audio/charlotte/skill/sst_zhenxiang_remove_voice2.ogg",
        "audio/charlotte/skill/sst_zhenxiang_remove_voice3.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice1.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice2.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice3.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice4.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice5.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice6.ogg",
        "audio/charlotte/skill/sst_zhenxiang_start_voice7.ogg",
        "audio/charlotte/skill/sst_zhenxiang_success_voice1.ogg",
        "audio/charlotte/skill/sst_zhenxiang_success_voice2.ogg",
        "audio/charlotte/skill/sst_zhenxiang_success_voice3.ogg",

        "audio/lanyan/skill/sst_pixie_voice1.ogg",
        "audio/lanyan/skill/sst_pixie_voice2.ogg",
        "audio/lanyan/skill/sst_pixie_voice3.ogg",
        "audio/lanyan/skill/sst_yinling_give_voice1.ogg",
        "audio/lanyan/skill/sst_yinling_give_voice2.ogg",
        "audio/lanyan/skill/sst_yinling_give_voice3.ogg",
        "audio/lanyan/skill/sst_yinling_give_voice4.ogg",
        "audio/lanyan/skill/sst_yinling_use_voice1.ogg",
        "audio/lanyan/skill/sst_yinling_use_voice2.ogg",
        "audio/lanyan/skill/sst_yinling_use_voice3.ogg",
        "audio/lanyan/die/sst_lanyan1.ogg",
        "audio/lanyan/die/sst_lanyan2.ogg",
        "audio/lanyan/die/sst_lanyan3.ogg",

        "audio/kaeya/skill/sst_lengren1.ogg",
        "audio/kaeya/skill/sst_lengren2.ogg",
        "audio/kaeya/skill/sst_lengren3.ogg",
        "audio/kaeya/skill/sst_cangfeng_start_voice1.ogg",
        "audio/kaeya/skill/sst_cangfeng_start_voice2.ogg",
        "audio/kaeya/skill/sst_cangfeng_start_voice3.ogg",
        "audio/kaeya/skill/sst_cangfeng_sha_voice1.ogg",
        "audio/kaeya/skill/sst_cangfeng_sha_voice2.ogg",
        "audio/kaeya/skill/sst_cangfeng_sha_voice3.ogg",
        "audio/kaeya/die/sst_kaeya1.ogg",
        "audio/kaeya/die/sst_kaeya2.ogg",
        "audio/kaeya/die/sst_kaeya3.ogg",

        "audio/freminet/skill/sst_shenqian_bottom_voice1.ogg",
        "audio/freminet/skill/sst_shenqian_bottom_voice2.ogg",
        "audio/freminet/skill/sst_shenqian_bottom_voice3.ogg",
        "audio/freminet/skill/sst_shenqian_draw_voice1.ogg",
        "audio/freminet/skill/sst_shenqian_draw_voice2.ogg",
        "audio/freminet/skill/sst_shenqian_draw_voice3.ogg",
        "audio/freminet/die/sst_freminet1.ogg",
        "audio/freminet/die/sst_freminet2.ogg",
        "audio/freminet/die/sst_freminet3.ogg",

        "audio/venti/skill/sst_songshi_voice2.mp3",
        "audio/venti/skill/sst_songshi_voice3.mp3",

        "audio/flins/skill/sst_zhangdeng1.ogg",
        "audio/flins/skill/sst_zhangdeng2.ogg",
        "audio/flins/skill/sst_zhangdeng3.ogg",
        "audio/flins/skill/sst_zhangdeng_use_voice1.ogg",
        "audio/flins/skill/sst_zhangdeng_use_voice2.ogg",
        "audio/flins/skill/sst_moke1.ogg",
        "audio/flins/skill/sst_moke2.ogg",
        "audio/flins/skill/sst_moke3.ogg",
        "audio/flins/skill/sst_moke4.ogg",
        "audio/flins/die/sst_flins1.ogg",
        "audio/flins/die/sst_flins2.ogg",
        "audio/flins/die/sst_flins3.ogg",

        "audio/mizuki/skill/sst_anshen_start_voice1.ogg",
        "audio/mizuki/skill/sst_anshen_start_voice2.ogg",
        "audio/mizuki/skill/sst_anshen_give_voice1.ogg",
        "audio/mizuki/skill/sst_anshen_give_voice2.ogg",
        "audio/mizuki/skill/sst_anshen_heal_voice1.ogg",
        "audio/mizuki/skill/sst_anshen_heal_voice2.ogg",
        "audio/mizuki/skill/sst_chanyi_voice1.ogg",
        "audio/mizuki/skill/sst_chanyi_voice2.ogg",
        "audio/mizuki/die/sst_mizuki1.ogg",
        "audio/mizuki/die/sst_mizuki2.ogg",
        "audio/mizuki/die/sst_mizuki3.ogg",

        "audio/ineffa/skill/sst_wentai1.ogg",
        "audio/ineffa/skill/sst_wentai2.ogg",
        "audio/ineffa/skill/sst_miyuan_charge1.ogg",
        "audio/ineffa/skill/sst_miyuan_charge2.ogg",
        "audio/ineffa/skill/sst_miyuan_charge3.ogg",
        "audio/ineffa/skill/sst_miyuan_use1.ogg",
        "audio/ineffa/skill/sst_miyuan_use2.ogg",
        "audio/ineffa/skill/sst_miyuan_guohe.ogg",
        "audio/ineffa/die/sst_ineffa1.ogg",
        "audio/ineffa/die/sst_ineffa2.ogg",
        "audio/ineffa/die/sst_ineffa3.ogg",

        "audio/venti/skill/sst_yinyou1.ogg",
        "audio/venti/skill/sst_yinyou2.ogg",
        "audio/venti/skill/sst_yinyou3.ogg",
        "audio/venti/skill/sst_qingzhan1.ogg",
        "audio/venti/skill/sst_qingzhan2.ogg",
        "audio/venti/skill/sst_qingzhan_success1.ogg",
        "audio/venti/skill/sst_qingzhan_success2.ogg",
        "audio/venti/skill/sst_songshi_voice1.ogg",
        "audio/venti/die/sst_venti1.ogg",
        "audio/venti/die/sst_venti2.ogg",
        "audio/venti/die/sst_venti3.ogg",
        "audio/venti/skill/sst_jiushi1.ogg",
        "audio/venti/skill/sst_jiushi2.ogg",

        "audio/neuvillette/skill/sst_leiyu_source.ogg",

        "audio/yaemiko/skill/sst_tianhu_yang_voice1.ogg",
        "audio/yaemiko/skill/sst_tianhu_yang_voice2.ogg",
        "audio/yaemiko/skill/sst_tianhu_yin_voice1.ogg",
        "audio/yaemiko/skill/sst_tianhu_yin_voice2.ogg",
        "audio/yaemiko/skill/sst_yingxiang_voice1.ogg",
        "audio/yaemiko/skill/sst_yingxiang_voice2.ogg",
        "audio/yaemiko/skill/sst_yingxiang_voice3.ogg",
        "audio/yaemiko/skill/sst_mingshen_voice1.ogg",
        "audio/yaemiko/skill/sst_mingshen_voice2.ogg",
        "audio/yaemiko/skill/sst_mingshen_easter_voice.ogg",
        "audio/yaemiko/die/sst_yaemiko1.ogg",
        "audio/yaemiko/die/sst_yaemiko2.ogg",
        "audio/yaemiko/die/sst_yaemiko3.ogg",

        "audio/prune/skill/sst_liemo_start_voice1.ogg",
        "audio/prune/skill/sst_liemo_start_voice2.ogg",
        "audio/prune/skill/sst_liemo_start_voice3.ogg",
        "audio/prune/skill/sst_liemo_discard_voice1.ogg",
        "audio/prune/skill/sst_liemo_discard_voice2.ogg",
        "audio/prune/skill/sst_liemo_discard_voice3.ogg",
        "audio/prune/skill/sst_rumo_discard_voice1.ogg",
        "audio/prune/skill/sst_rumo_discard_voice2.ogg",
        "audio/prune/skill/sst_rumo_discard_voice3.ogg",
        "audio/prune/die/sst_prune1.ogg",
        "audio/prune/die/sst_prune2.ogg",
        "audio/prune/die/sst_prune3.ogg",
        "audio/prune/skill/sst_liemo_gain_voice1.ogg",
        "audio/prune/skill/sst_liemo_gain_voice2.ogg",
        "audio/prune/skill/sst_liemo_gain_voice3.ogg",
        "audio/prune/skill/sst_rumo_draw_voice1.ogg",
        "audio/prune/skill/sst_rumo_draw_voice2.ogg",
        "audio/prune/skill/sst_rumo_draw_voice3.ogg",
        "audio/prune/skill/sst_rumo_draw_voice4.ogg",

        "audio/illuga/skill/sst_xunye_discard_voice1.ogg",
        "audio/illuga/skill/sst_xunye_discard_voice2.ogg",
        "audio/illuga/skill/sst_xunye_discard_voice3.ogg",
        "audio/illuga/skill/sst_xunye_miss_voice1.ogg",
        "audio/illuga/skill/sst_xunye_miss_voice2.ogg",
        "audio/illuga/skill/sst_xunye_miss_voice3.ogg",
        "audio/illuga/skill/sst_xunye_damage_voice1.ogg",
        "audio/illuga/skill/sst_xunye_damage_voice2.ogg",
        "audio/illuga/skill/sst_xunye_damage_voice3.ogg",
        "audio/illuga/die/sst_illuga1.ogg",
        "audio/illuga/die/sst_illuga2.ogg",
        "audio/illuga/die/sst_illuga3.ogg",
        "audio/illuga/skill/sst_tuoshen_give_voice1.ogg",
        "audio/illuga/skill/sst_tuoshen_give_voice2.ogg",
        "audio/illuga/skill/sst_tuoshen_give_voice3.ogg",

        "audio/aino/skill/sst_miaoxie1.ogg",
        "audio/aino/skill/sst_miaoxie2.ogg",
        "audio/aino/skill/sst_chongya1.ogg",
        "audio/aino/skill/sst_chongya2.ogg",
        "audio/aino/skill/sst_chongya3.ogg",
        "audio/aino/skill/sst_chongya4.ogg",
        "audio/aino/skill/sst_chongya5.ogg",
        "audio/aino/skill/sst_chongya6.ogg",
        "audio/aino/die/sst_aino1.ogg",
        "audio/aino/die/sst_aino2.ogg",
        "audio/aino/die/sst_aino3.ogg",

        "audio/sethos/skill/sst_yinlu1.ogg",
        "audio/sethos/skill/sst_yinlu2.ogg",
        "audio/sethos/skill/sst_guixian1.ogg",
        "audio/sethos/skill/sst_guixian2.ogg",
        "audio/sethos/skill/sst_guixian3.ogg",
        "audio/sethos/die/sst_sethos1.ogg",
        "audio/sethos/die/sst_sethos2.ogg",
        "audio/sethos/die/sst_sethos3.ogg",

        "audio/shinobu/skill/sst_tongcai_voice1.ogg",
        "audio/shinobu/skill/sst_tongcai_voice2.ogg",
        "audio/shinobu/skill/sst_tongcai_voice3.ogg",
        "audio/shinobu/skill/sst_geshe_yang_voice1.ogg",
        "audio/shinobu/skill/sst_geshe_yang_voice2.ogg",
        "audio/shinobu/skill/sst_geshe_yang_voice3.ogg",
        "audio/shinobu/skill/sst_geshe_yin_voice1.ogg",
        "audio/shinobu/skill/sst_geshe_yin_voice2.ogg",
        "audio/shinobu/skill/sst_geshe_yin_voice3.ogg",
        "audio/shinobu/die/sst_shinobu1.ogg",
        "audio/shinobu/die/sst_shinobu2.ogg",
        "audio/shinobu/die/sst_shinobu3.ogg",
        "audio/shinobu/skill/sst_tongcai_voice4.wav",
        "audio/shinobu/skill/sst_tongcai_voice5.wav",
        "audio/shinobu/skill/sst_tongcai_chengshi_voice2.wav",
        "audio/shinobu/skill/sst_tongcai_chengshi_voice3.wav",

        "audio/heizou/skill/sst_kanpo_start_voice1.ogg",
        "audio/heizou/skill/sst_kanpo_start_voice2.ogg",
        "audio/heizou/skill/sst_kanpo_start_voice3.ogg",
        "audio/heizou/skill/sst_luxin_burst_voice1.ogg",
        "audio/heizou/skill/sst_luxin_burst_voice2.ogg",
        "audio/heizou/skill/sst_luxin_burst_voice3.ogg",
        "audio/heizou/skill/sst_kanpo_failure_voice1.ogg",
        "audio/heizou/skill/sst_kanpo_failure_voice2.ogg",
        "audio/heizou/skill/sst_kanpo_success_voice1.ogg",
        "audio/heizou/skill/sst_kanpo_success_voice2.ogg",
        "audio/heizou/skill/sst_luxin1.ogg",
        "audio/heizou/skill/sst_luxin2.ogg",
        "audio/heizou/skill/sst_luxin3.ogg",
        "audio/heizou/die/sst_heizou1.ogg",
        "audio/heizou/die/sst_heizou2.ogg",
        "audio/heizou/die/sst_heizou3.ogg",

        "audio/yunjin/skill/sst_zhuanqu_voice1.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice2.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice3.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice4.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice5.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice6.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice7.wav",
        "audio/yunjin/skill/sst_zhuanqu_voice8.wav",
        "audio/yunjin/skill/sst_yanyi_use_voice1.wav",
        "audio/yunjin/skill/sst_yanyi_use_voice2.wav",
        "audio/yunjin/skill/sst_yanyi_use_voice3.wav",
        "audio/yunjin/skill/sst_yanyi_use_voice4.wav",
        "audio/yunjin/skill/sst_yanyi_use_voice5.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice1.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice2.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice3.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice4.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice5.wav",
        "audio/yunjin/skill/sst_yanyi_draw_voice6.wav",
        "audio/yunjin/die/sst_yunjin1.ogg",
        "audio/yunjin/die/sst_yunjin2.ogg",
        "audio/yunjin/die/sst_yunjin3.ogg",

        "audio/gorou/skill/sst_quanzhen_give_voice1.ogg",
        "audio/gorou/skill/sst_quanzhen_give_voice2.ogg",
        "audio/gorou/skill/sst_quanzhen_give_voice3.ogg",
        "audio/gorou/skill/sst_quanzhen_refund_voice1.ogg",
        "audio/gorou/skill/sst_quanzhen_refund_voice2.ogg",
        "audio/gorou/skill/sst_quanzhen_refund_voice3.ogg",
        "audio/gorou/skill/sst_quanzhen1.wav",
        "audio/gorou/skill/sst_quanzhen2.wav",
        "audio/gorou/die/sst_gorou1.ogg",
        "audio/gorou/die/sst_gorou2.ogg",
        "audio/gorou/die/sst_gorou3.ogg",

        "audio/thoma/skill/sst_jiachen1.ogg",
        "audio/thoma/skill/sst_jiachen2.ogg",
        "audio/thoma/skill/sst_jiachen3.ogg",
        "audio/thoma/skill/sst_yindu1.ogg",
        "audio/thoma/skill/sst_yindu2.ogg",
        "audio/thoma/skill/sst_yindu3.ogg",
        "audio/thoma/skill/sst_yindu4.ogg",
        "audio/thoma/die/sst_thoma1.ogg",
        "audio/thoma/die/sst_thoma2.ogg",
        "audio/thoma/die/sst_thoma3.ogg",

        "audio/sara/skill/sst_yanzhen_full_voice1.wav",
        "audio/sara/skill/sst_yanzhen_overflow_voice1.wav",
        "audio/sara/skill/sst_yanzhen1.ogg",
        "audio/sara/skill/sst_yanzhen2.ogg",
        "audio/sara/skill/sst_yanzhen3.ogg",
        "audio/sara/skill/sst_yanzhen_other_voice1.ogg",
        "audio/sara/skill/sst_yanzhen_other_voice2.ogg",
        "audio/sara/skill/sst_yanzhen_other_voice3.ogg",
        "audio/sara/skill/sst_yanzhen_self_voice1.ogg",
        "audio/sara/skill/sst_yanzhen_self_voice2.ogg",
        "audio/sara/skill/sst_yanzhen_self_voice3.ogg",
        "audio/sara/skill/sst_yanzhen_place_voice1.ogg",
        "audio/sara/skill/sst_yanzhen_place_voice2.ogg",
        "audio/sara/skill/sst_yanzhen_place_voice3.ogg",
        "audio/sara/skill/sst_wojie_discard_voice1.ogg",
        "audio/sara/skill/sst_wojie_discard_voice2.ogg",
        "audio/sara/skill/sst_wojie_discard_voice3.ogg",
        "audio/sara/die/sst_sara1.ogg",
        "audio/sara/die/sst_sara2.ogg",
        "audio/sara/die/sst_sara3.ogg",

        "audio/kirara/die/sst_kirara1.ogg",
        "audio/kirara/die/sst_kirara2.ogg",
        "audio/kirara/die/sst_kirara3.ogg",
        "audio/kirara/skill/sst_bohe_draw_voice1.ogg",
        "audio/kirara/skill/sst_bohe_draw_voice2.ogg",
        "audio/kirara/skill/sst_bohe_draw_voice3.ogg",
        "audio/kirara/skill/sst_bohe_give_voice1.ogg",
        "audio/kirara/skill/sst_bohe_give_voice2.ogg",
        "audio/kirara/skill/sst_bohe_give_voice3.ogg",
        "audio/kirara/skill/sst_bupa_voice1.wav",
        "audio/kirara/skill/sst_bupa_voice2.wav",
        "audio/kirara/skill/sst_bupa_voice3.wav",

        "audio/diona/skill/sst_tetiao_choice_voice1.ogg",
        "audio/diona/skill/sst_tetiao_choice_voice2.ogg",
        "audio/diona/skill/sst_tetiao_choice_voice3.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice1.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice2.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice3.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice4.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice5.ogg",
        "audio/diona/skill/sst_tetiao_extra_voice6.ogg",
        "audio/diona/skill/sst_zuixiang1.ogg",
        "audio/diona/skill/sst_zuixiang2.ogg",
        "audio/diona/skill/sst_zuixiang3.ogg",
        "audio/diona/die/sst_diona1.ogg",
        "audio/diona/die/sst_diona2.ogg",
        "audio/diona/die/sst_diona3.ogg",

        "audio/fischl/skill/sst_ruzhen_voice4.ogg",
        "audio/fischl/skill/sst_ruzhen_voice5.ogg",
        "audio/fischl/skill/sst_simeng_draw_voice1.ogg",
        "audio/fischl/skill/sst_simeng_draw_voice2.ogg",
        "audio/fischl/skill/sst_simeng_draw_voice3.ogg",
        "audio/fischl/skill/sst_simeng_success_voice1.ogg",
        "audio/fischl/skill/sst_simeng_success_voice2.ogg",
        "audio/fischl/skill/sst_simeng_success_voice3.ogg",
        "audio/fischl/skill/sst_simeng_success_voice4.ogg",
        "audio/fischl/skill/sst_simeng_failure_voice1.ogg",
        "audio/fischl/skill/sst_simeng_failure_voice2.ogg",
        "audio/fischl/skill/sst_ruzhen_voice1.ogg",
        "audio/fischl/skill/sst_ruzhen_voice3.ogg",
        "audio/fischl/die/sst_fischl1.ogg",
        "audio/fischl/die/sst_fischl2.ogg",
        "audio/fischl/die/sst_fischl3.ogg",
        "audio/fischl/skill/sst_yexun_voice1.ogg",
        "audio/fischl/skill/sst_ruzhen_voice2.ogg",
        "audio/fischl/skill/sst_yexun_voice3.ogg",
        "audio/fischl/skill/sst_yexun_voice4.ogg",
        "audio/fischl/skill/sst_yexun_voice2.ogg",

        "audio/razor/skill/sst_jie_heal_voice2.ogg",
        "audio/razor/skill/sst_jie_sha_voice1.ogg",
        "audio/razor/skill/sst_jie_sha_voice2.ogg",
        "audio/razor/skill/sst_jie_heal_voice1.ogg",
        "audio/razor/die/sst_razor1.ogg",
        "audio/razor/die/sst_razor2.ogg",
        "audio/razor/die/sst_razor3.ogg",
        "audio/razor/skill/sst_gangji_blade1.ogg",
        "audio/razor/skill/sst_gangji_blade2.ogg",
        "audio/razor/skill/sst_gangji_blade3.ogg",
        "audio/razor/skill/sst_gangji_blade4.ogg",
        "audio/razor/skill/sst_gangji_blade5.ogg",
        "audio/razor/skill/sst_gangji_blade6.ogg",
        "audio/razor/skill/sst_gangji_blade7.ogg",
        "audio/razor/skill/sst_gangji_blade8.ogg",
        "audio/razor/skill/sst_jie1.ogg",
        "audio/razor/skill/sst_jie2.ogg",
        "audio/razor/skill/sst_jie3.ogg",

        "audio/beidou/skill/sst_talang_gain_voice1.ogg",
        "audio/beidou/skill/sst_talang_gain_voice2.ogg",
        "audio/beidou/skill/sst_talang_response_voice1.ogg",
        "audio/beidou/skill/sst_talang_response_voice2.ogg",
        "audio/beidou/skill/sst_talang_response_voice3.ogg",
        "audio/beidou/skill/sst_talang_release_voice1.ogg",
        "audio/beidou/skill/sst_talang_release_voice2.ogg",
        "audio/beidou/skill/sst_talang_release_voice3.ogg",
        "audio/beidou/die/sst_beidou1.ogg",
        "audio/beidou/die/sst_beidou2.ogg",
        "audio/beidou/die/sst_beidou3.ogg",

        "audio/barbara/skill/sst_yanchang_link_voice1.ogg",
        "audio/barbara/skill/sst_yanchang_link_voice2.ogg",
        "audio/barbara/skill/sst_yanchang_link_voice3.ogg",
        "audio/barbara/skill/sst_yanchang_heal_voice1.ogg",
        "audio/barbara/skill/sst_yanchang_heal_voice2.ogg",
        "audio/barbara/skill/sst_yanchang_heal_voice3.ogg",
        "audio/barbara/skill/sst_anke1.ogg",
        "audio/barbara/skill/sst_anke2.ogg",
        "audio/barbara/skill/sst_anke3.ogg",
        "audio/barbara/die/sst_barbara1.ogg",
        "audio/barbara/die/sst_barbara2.ogg",
        "audio/barbara/die/sst_barbara3.ogg",
        "audio/barbara/skill/sst_anke4.ogg",

        "audio/ningguang/skill/sst_tianquan_full1.ogg",
        "audio/ningguang/skill/sst_tianquan_full2.ogg",
        "audio/ningguang/skill/sst_tianquan_open1.ogg",
        "audio/ningguang/skill/sst_yizhi1.ogg",
        "audio/ningguang/skill/sst_yizhi2.ogg",
        "audio/ningguang/skill/sst_yizhi3.ogg",
        "audio/ningguang/die/sst_ningguang1.ogg",
        "audio/ningguang/die/sst_ningguang2.ogg",
        "audio/ningguang/die/sst_ningguang3.ogg",
        "audio/ningguang/skill/sst_tianquan_full3.wav",
        "audio/ningguang/skill/sst_tianquan_full4.wav",
        "audio/ningguang/skill/sst_tianquan_open2.wav",
        "audio/ningguang/skill/sst_tianquan_open3.wav",

        "audio/xiangling/die/sst_xiangling1.ogg",

        "audio/sucrose/skill/sst_huifeng_link_voice1.ogg",
        "audio/sucrose/skill/sst_huifeng_link_voice2.ogg",
        "audio/sucrose/skill/sst_huifeng_link_voice3.ogg",
        "audio/sucrose/skill/sst_huifeng_damage_voice1.ogg",
        "audio/sucrose/skill/sst_huifeng_damage_voice2.ogg",
        "audio/sucrose/skill/sst_huifeng_damage_voice3.ogg",
        "audio/sucrose/skill/sst_shikong1.ogg",
        "audio/sucrose/skill/sst_shikong2.ogg",
        "audio/sucrose/skill/sst_shikong3.ogg",
        "audio/sucrose/die/sst_sucrose1.ogg",
        "audio/sucrose/die/sst_sucrose2.ogg",
        "audio/sucrose/die/sst_sucrose3.ogg",
        "audio/sucrose/skill/sst_shikong4.mp3",
        "audio/sucrose/skill/sst_shikong5.mp3",
        "audio/sucrose/skill/sst_shikong6.mp3",
        "audio/sucrose/skill/sst_shikong7.mp3",
        "audio/sucrose/skill/sst_shikong8.mp3",

        "audio/bennett/skill/sst_kaituo_draw_voice1.mp3",
        "audio/bennett/skill/sst_kaituo_draw_voice2.mp3",
        "audio/bennett/skill/sst_kaituo_draw_voice3.mp3",
        "audio/bennett/skill/sst_kaituo_hurt_voice1.mp3",
        "audio/bennett/skill/sst_kaituo_hurt_voice2.mp3",
        "audio/bennett/skill/sst_kaituo_hurt_voice3.mp3",
        "audio/bennett/skill/sst_recheng1.mp3",
        "audio/bennett/skill/sst_recheng2.mp3",
        "audio/bennett/skill/sst_recheng3.mp3",
        "audio/bennett/die/sst_bennett1.mp3",

        "audio/noelle/skill/sst_saochu1.ogg",
        "audio/noelle/skill/sst_saochu2.ogg",
        "audio/noelle/skill/sst_saochu3.ogg",
        "audio/noelle/skill/sst_nvpu1.ogg",
        "audio/noelle/skill/sst_nvpu2.ogg",
        "audio/noelle/skill/sst_nvpu3.ogg",
        "audio/noelle/die/sst_noelle1.ogg",
        "audio/noelle/die/sst_noelle2.ogg",
        "audio/noelle/die/sst_noelle3.ogg",

        "audio/chongyun/skill/sst_xingluo1.ogg",
        "audio/chongyun/skill/sst_xingluo_hurt1.ogg",
        "audio/chongyun/skill/sst_xingluo_hurt2.ogg",
        "audio/chongyun/skill/sst_xingluo_hurt3.ogg",
        "audio/chongyun/skill/sst_xingluo2.ogg",
        "audio/chongyun/skill/sst_xingluo3.ogg",
        "audio/chongyun/skill/sst_quxie1.ogg",
        "audio/chongyun/skill/sst_quxie2.ogg",
        "audio/chongyun/skill/sst_quxie3.ogg",
        "audio/chongyun/skill/sst_quxie4.ogg",
        "audio/chongyun/die/sst_chongyun1.ogg",
        "audio/chongyun/die/sst_chongyun2.ogg",
        "audio/chongyun/die/sst_chongyun3.ogg",

        "audio/xingqiu/skill/sst_kangkai1.ogg",
        "audio/xingqiu/skill/sst_kangkai2.ogg",
        "audio/xingqiu/skill/sst_kangkai3.ogg",
        "audio/xingqiu/skill/sst_yulian1.ogg",
        "audio/xingqiu/skill/sst_yulian2.ogg",
        "audio/xingqiu/skill/sst_yulian3.ogg",
        "audio/xingqiu/die/sst_xingqiu1.ogg",
        "audio/xingqiu/die/sst_xingqiu2.ogg",
        "audio/xingqiu/die/sst_xingqiu3.ogg",

        "audio/bennett/die/sst_bennett2.mp3",
        "audio/bennett/die/sst_bennett3.mp3",

        "audio/xiangling/die/sst_xiangling2.ogg",
        "audio/xiangling/die/sst_xiangling3.ogg",
        "audio/xiangling/skill/sst_dachu_voice1.mp3",
        "audio/xiangling/skill/sst_dachu_voice2.mp3",
        "audio/xiangling/skill/sst_dachu_voice3.mp3",
        "audio/xiangling/skill/sst_dachu_voice4.mp3",
        "audio/xiangling/skill/sst_xuanhuo_fire_voice1.ogg",
        "audio/xiangling/skill/sst_xuanhuo_fire_voice2.ogg",
        "audio/xiangling/skill/sst_xuanhuo_fire_voice3.ogg",
        "audio/xiangling/skill/sst_xuanhuo_charge_voice1.ogg",
        "audio/xiangling/skill/sst_xuanhuo_charge_voice2.ogg",
        "audio/xiangling/skill/sst_xuanhuo_charge_voice3.ogg",

        "audio/linnea/skill/sst_bowen_reveal_voice1.mp3",
        "audio/linnea/skill/sst_bowen_reveal_voice2.mp3",
        "audio/linnea/skill/sst_bowen_convert_voice1.mp3",
        "audio/linnea/skill/sst_bowen_convert_voice2.mp3",
        "audio/linnea/skill/sst_bowen_convert_voice3.mp3",
        "audio/linnea/skill/sst_bowen_convert_voice4.mp3",
        "audio/linnea/skill/sst_bowen_convert_voice5.mp3",
        "audio/linnea/skill/sst_shizhi_draw_voice1.mp3",
        "audio/linnea/skill/sst_shizhi_draw_voice2.mp3",
        "audio/linnea/skill/sst_shizhi_cancel_voice1.mp3",
        "audio/linnea/skill/sst_shizhi_cancel_voice2.mp3",
        "audio/linnea/skill/sst_shizhi_cancel_voice3.mp3",
        "audio/linnea/die/sst_linnea1.mp3",
        "audio/linnea/die/sst_linnea2.mp3",
        "audio/linnea/die/sst_linnea3.mp3",

        "audio/dehya/skill/sst_chizong1.ogg",
        "audio/dehya/skill/sst_chizong2.ogg",
        "audio/dehya/skill/sst_chizong3.ogg",
        "audio/dehya/skill/sst_shixue_self1.ogg",
        "audio/dehya/skill/sst_shixue_self2.ogg",
        "audio/dehya/skill/sst_shixue_self3.ogg",
        "audio/dehya/skill/sst_shixue_ally1.ogg",
        "audio/dehya/skill/sst_shixue_ally2.ogg",
        "audio/dehya/skill/sst_shixue_ally3.ogg",
        "audio/dehya/die/sst_dehya1.ogg",
        "audio/dehya/die/sst_dehya2.ogg",
        "audio/dehya/die/sst_dehya3.ogg",

        "audio/alhaitham/skill/sst_jipin_draw1.ogg",
        "audio/alhaitham/skill/sst_jipin_draw2.ogg",
        "audio/alhaitham/skill/sst_zhengyan_voice1.ogg",
        "audio/alhaitham/skill/sst_zhengyan_voice2.ogg",
        "audio/alhaitham/skill/sst_zhengyan_voice3.ogg",
        "audio/alhaitham/skill/sst_zhengyan_voice4.ogg",
        "audio/alhaitham/skill/sst_zhengyan_voice5.ogg",
        "audio/alhaitham/skill/sst_jipin_give1.ogg",
        "audio/alhaitham/skill/sst_jipin_give2.ogg",
        "audio/alhaitham/die/sst_alhaitham1.ogg",
        "audio/alhaitham/die/sst_alhaitham2.ogg",
        "audio/alhaitham/die/sst_alhaitham3.ogg",

        "audio/cyno/skill/sst_zhaohuan_pack1.ogg",
        "audio/cyno/skill/sst_zhaohuan_pack2.ogg",
        "audio/cyno/skill/sst_zhaohuan_pack3.ogg",
        "audio/cyno/skill/sst_zhaohuan_pack4.ogg",
        "audio/cyno/skill/sst_zhaohuan_pack5.ogg",
        "audio/cyno/skill/sst_zhaohuan_negate1.ogg",
        "audio/cyno/skill/sst_zhaohuan_negate2.ogg",
        "audio/cyno/skill/sst_zhaohuan_negate3.ogg",
        "audio/cyno/skill/sst_zhaohuan_damage1.ogg",
        "audio/cyno/skill/sst_zhaohuan_damage2.ogg",
        "audio/cyno/skill/sst_zhaohuan_damage3.ogg",
        "audio/cyno/skill/sst_zhaohuan_other1.ogg",
        "audio/cyno/skill/sst_zhaohuan_other2.ogg",
        "audio/cyno/skill/sst_zhaohuan_other3.ogg",
        "audio/cyno/skill/sst_zhaohuan_self1.ogg",
        "audio/cyno/skill/sst_zhaohuan_self2.ogg",
        "audio/cyno/skill/sst_zhaohuan_self3.ogg",
        "audio/cyno/die/sst_cyno1.ogg",
        "audio/cyno/die/sst_cyno2.ogg",
        "audio/cyno/die/sst_cyno3.ogg",
        "audio/cyno/skill/sst_lengfeng1.mp3",
        "audio/cyno/skill/sst_lengfeng2.mp3",
        "audio/cyno/skill/sst_lengfeng3.mp3",
        "audio/cyno/skill/sst_lengfeng4.mp3",
        "audio/cyno/skill/sst_lengfeng5.mp3",
        "audio/cyno/skill/sst_lengfeng6.mp3",
        "audio/cyno/skill/sst_lengfeng7.mp3",
        "audio/cyno/skill/sst_lengfeng8.mp3",
        "audio/cyno/skill/sst_lengfeng9.mp3",
        "audio/cyno/skill/sst_lengfeng10.mp3",
        "audio/cyno/skill/sst_lengfeng11.mp3",
        "audio/cyno/skill/sst_lengfeng12.mp3",
        "audio/cyno/skill/sst_lengfeng13.mp3",
        "audio/cyno/skill/sst_zhaohuan_open1.mp3",
        "audio/cyno/card/attack.ogg",

        "audio/ganyu/skill/sst_liutian1.ogg",
        "audio/ganyu/skill/sst_liutian2.ogg",
        "audio/ganyu/skill/sst_liutian3.ogg",
        "audio/ganyu/skill/sst_liutian4.ogg",
        "audio/ganyu/skill/sst_linji1.ogg",
        "audio/ganyu/skill/sst_linji2.ogg",
        "audio/ganyu/skill/sst_linji3.ogg",
        "audio/ganyu/skill/sst_xingzuo1.ogg",
        "audio/ganyu/skill/sst_xingzuo2.ogg",
        "audio/ganyu/skill/sst_xingzuo3.ogg",
        "audio/ganyu/skill/sst_xingzuo4.ogg",
        "audio/ganyu/die/sst_ganyu1.ogg",
        "audio/ganyu/die/sst_ganyu2.ogg",
        "audio/ganyu/die/sst_ganyu3.ogg",
        "audio/ganyu/skill/sst_liutian_sha1.ogg",
        "audio/ganyu/skill/sst_liutian_sha2.ogg",
        "audio/ganyu/skill/sst_liutian_sha3.ogg",

        "audio/wanderer/skill/sst_shixin_pending1.ogg",
        "audio/wanderer/skill/sst_shixin_pending2.ogg",
        "audio/wanderer/skill/sst_xunshen_draw_pending1.ogg",
        "audio/wanderer/skill/sst_xunshen_draw_pending2.ogg",
        "audio/wanderer/skill/sst_xunshen_loss1.ogg",
        "audio/wanderer/skill/sst_xunshen_loss2.ogg",
        "audio/wanderer/skill/sst_genchu_discard1.ogg",
        "audio/wanderer/skill/sst_genchu_discard2.ogg",
        "audio/wanderer/skill/sst_genchu_success_voice1.ogg",
        "audio/wanderer/skill/sst_genchu_success_voice2.ogg",
        "audio/wanderer/skill/sst_shixin_success_voice1.ogg",
        "audio/wanderer/skill/sst_shixin_success_voice2.ogg",
        "audio/wanderer/skill/sst_wendao_voice1.ogg",
        "audio/wanderer/skill/sst_wendao_voice2.ogg",
        "audio/wanderer/die/sst_wanderer1.ogg",
        "audio/wanderer/die/sst_wanderer2.ogg",
        "audio/wanderer/die/sst_wanderer3.ogg",
        "audio/wanderer/skill/sst_genchu_failure_voice1.mp3",
        "audio/wanderer/skill/sst_genchu_failure_voice2.mp3",
        "audio/wanderer/skill/sst_genchu_failure_voice3.mp3",
        "audio/wanderer/skill/sst_genchu_raiden_alive1.mp3",
        "audio/wanderer/skill/sst_genchu_raiden_dead1.mp3",
        "audio/wanderer/skill/sst_shixin_failure_voice1.mp3",
        "audio/wanderer/skill/sst_shixin_failure_voice2.mp3",
        "audio/wanderer/skill/sst_shixin_failure_voice3.mp3",
        "audio/wanderer/skill/sst_shixin_failure_voice4.mp3",
        "audio/wanderer/skill/sst_shixin_failure_voice5.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure1.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure2.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure3.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure4.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure5.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure6.mp3",
        "audio/wanderer/skill/sst_xunshen_draw_failure7.mp3",
        "audio/wanderer/die/sst_wanderer_failure1.mp3",
        "audio/wanderer/die/sst_wanderer_failure2.mp3",

        "audio/zhongli_rework/skill/sst_dingqi_start1.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_start2.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_start3.mp3",
        "audio/zhongli_rework/skill/sst_dingqi_draw1.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_draw2.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_draw3.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_prevent1.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_prevent2.ogg",
        "audio/zhongli_rework/skill/sst_dingqi_prevent3.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_give1.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_give2.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_give3.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_remove1.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_remove2.ogg",
        "audio/zhongli_rework/skill/sst_re_dixin_remove3.ogg",
        "audio/zhongli_rework/skill/sst_re_xianyou1.ogg",
        "audio/zhongli_rework/skill/sst_re_xianyou2.ogg",
        "audio/zhongli_rework/die/sst_re_zhongli1.ogg",
        "audio/zhongli_rework/die/sst_re_zhongli2.ogg",
        "audio/zhongli_rework/die/sst_re_zhongli3.ogg",

        "audio/nefer/skill/sst_huanwu1.ogg",
        "audio/nefer/skill/sst_huanwu2.ogg",
        "audio/nefer/skill/sst_huanwu3.ogg",
        "audio/nefer/skill/sst_miwen1.ogg",
        "audio/nefer/skill/sst_miwen2.ogg",
        "audio/nefer/skill/sst_miwen3.ogg",
        "audio/nefer/die/sst_nefer1.ogg",
        "audio/nefer/die/sst_nefer2.ogg",
        "audio/nefer/die/sst_nefer3.ogg",
        "audio/nefer/skill/sst_huanwu_use_voice1.ogg",
        "audio/nefer/skill/sst_huanwu_use_voice2.ogg",
        "audio/nefer/skill/sst_huanwu_use_voice3.ogg",

        "audio/kazuha/skill/sst_jilv1.ogg",
        "audio/kazuha/skill/sst_jilv2.ogg",
        "audio/kazuha/skill/sst_zhenxiu1.ogg",
        "audio/kazuha/skill/sst_zhenxiu2.ogg",
        "audio/kazuha/skill/sst_jilv_give1.ogg",
        "audio/kazuha/skill/sst_jilv_give2.ogg",
        "audio/kazuha/skill/sst_jilv_give3.ogg",
        "audio/kazuha/skill/sst_huanlei1.ogg",
        "audio/kazuha/skill/sst_huanlei2.ogg",
        "audio/kazuha/skill/sst_huanlei3.ogg",
        "audio/kazuha/die/sst_kazuha1.ogg",
        "audio/kazuha/die/sst_kazuha2.ogg",
        "audio/kazuha/die/sst_kazuha3.ogg",
        "audio/kazuha/skill/sst_jilv3.ogg",

        "audio/varesa/skill/sst_shanlie_damage_voice1.ogg",
        "audio/varesa/skill/sst_shanlie_damage_voice2.ogg",
        "audio/varesa/skill/sst_shanlie_damage_voice3.ogg",
        "audio/varesa/skill/sst_shanlie_recover_voice1.ogg",
        "audio/varesa/skill/sst_shanlie_recover_voice2.ogg",
        "audio/varesa/die/sst_varesa1.ogg",
        "audio/varesa/die/sst_varesa2.ogg",
        "audio/varesa/die/sst_varesa3.ogg",
        "audio/varesa/skill/sst_haoyan1.ogg",
        "audio/varesa/skill/sst_haoyan2.ogg",

        "audio/lyney/skill/sst_huanxi1.ogg",
        "audio/lyney/skill/sst_huanxi2.ogg",
        "audio/lyney/skill/sst_huanxi_wrong1.ogg",
        "audio/lyney/skill/sst_huanxi_wrong2.ogg",
        "audio/lyney/skill/sst_huanxi_wrong3.ogg",
        "audio/lyney/skill/sst_huanxi_right1.ogg",
        "audio/lyney/skill/sst_huanxi_right2.ogg",
        "audio/lyney/skill/sst_moshu1.ogg",
        "audio/lyney/skill/sst_moshu2.ogg",
        "audio/lyney/skill/sst_moshu3.ogg",
        "audio/lyney/die/sst_lyney1.ogg",
        "audio/lyney/die/sst_lyney2.ogg",
        "audio/lyney/die/sst_lyney3.ogg",

        "audio/sigewinne/skill/sst_jingyang1.ogg",
        "audio/sigewinne/skill/sst_jingyang2.ogg",
        "audio/sigewinne/skill/sst_jingyang3.ogg",
        "audio/sigewinne/skill/sst_jingyang_hehu1.ogg",
        "audio/sigewinne/skill/sst_jingyang_hehu2.ogg",
        "audio/sigewinne/skill/sst_jingyang_hehu3.ogg",
        "audio/sigewinne/skill/sst_jiyu1.ogg",
        "audio/sigewinne/skill/sst_jiyu2.ogg",
        "audio/sigewinne/skill/sst_jiyu3.ogg",
        "audio/sigewinne/die/sst_sigewinne1.ogg",
        "audio/sigewinne/die/sst_sigewinne2.ogg",
        "audio/sigewinne/die/sst_sigewinne3.ogg",

        "audio/furina/skill/sst_zhongyu_guard1.ogg",
        "audio/furina/skill/sst_zhongyu_guard2.ogg",
        "audio/furina/die/sst_furina.ogg",
        "audio/furina/skill/sst_duqi1.ogg",
        "audio/furina/skill/sst_duqi2.ogg",
        "audio/furina/skill/sst_huanyan1.ogg",
        "audio/furina/skill/sst_huanyan2.ogg",
        "audio/furina/skill/sst_huanyan3.ogg",
        "audio/furina/skill/sst_shanyao_ally1.ogg",
        "audio/furina/skill/sst_shanyao_ally2.ogg",
        "audio/furina/skill/sst_shanyao_heal1.ogg",
        "audio/furina/skill/sst_shanyao_heal2.ogg",
        "audio/furina/skill/sst_shanyao_heal3.ogg",
        "audio/furina/skill/sst_shanyao_loss1.ogg",
        "audio/furina/skill/sst_shanyao_loss2.ogg",
        "audio/furina/skill/sst_shanyao_loss3.ogg",
        "audio/furina/skill/sst_zhongyu_failure.ogg",
        "audio/furina/skill/sst_zhongyu_success.ogg",

        "audio/nilou/skill/sst_pianzhuan_repeat_voice1.ogg",
        "audio/nilou/skill/sst_pianzhuan_repeat_voice2.ogg",
        "audio/nilou/skill/sst_pianzhuan_repeat_voice3.ogg",
        "audio/nilou/skill/sst_pianzhuan_guard_voice1.ogg",
        "audio/nilou/skill/sst_pianzhuan_guard_voice2.ogg",
        "audio/nilou/skill/sst_pianzhuan_guard_voice3.ogg",
        "audio/nilou/skill/sst_chuchen_extra.ogg",
        "audio/nilou/die/sst_nilou_extra2.ogg",
        "audio/nilou/die/sst_nilou_extra3.ogg",

        "audio/nahida/skill/sst_huaqiu_start_voice1.ogg",
        "audio/nahida/skill/sst_huaqiu_start_voice2.ogg",
        "audio/nahida/skill/sst_huaqiu_guard_voice1.ogg",
        "audio/nahida/skill/sst_huaqiu_guard_voice2.ogg",
        "audio/nahida/skill/sst_huaqiu_end_voice1.ogg",
        "audio/nahida/skill/sst_wenshou_select_voice1.ogg",
        "audio/nahida/skill/sst_wenshou_select_voice2.ogg",
        "audio/nahida/skill/sst_wenshou_bless_voice1.ogg",
        "audio/nahida/skill/sst_wenshou_bless_voice2.ogg",
        "audio/nahida/skill/sst_wenshou_punish_voice1.ogg",
        "audio/nahida/skill/sst_wenshou_punish_voice2.ogg",
        "audio/nahida/skill/sst_wenshou_gain_voice1.ogg",
        "audio/nahida/skill/sst_wenshou_gain_voice2.ogg",
        "audio/nahida/skill/sst_huanjing_voice1.ogg",
        "audio/nahida/skill/sst_huanjing_voice2.ogg",
        "audio/nahida/skill/sst_huanjing_voice3.ogg",
        "audio/nahida/die/sst_nahida1.ogg",
        "audio/nahida/die/sst_nahida2.ogg",
        "audio/nahida/die/sst_nahida3.ogg",

        "audio/chasca/skill/sst_tiaoting1.ogg",
        "audio/chasca/skill/sst_tiaoting2.ogg",
        "audio/chasca/skill/sst_tiaoting3.ogg",
        "audio/chasca/skill/sst_tiaoting4.ogg",
        "audio/chasca/skill/sst_tiaoting5.ogg",
        "audio/chasca/skill/sst_xixin1.ogg",
        "audio/chasca/skill/sst_xixin2.ogg",
        "audio/chasca/skill/sst_xixin3.ogg",
        "audio/chasca/die/sst_chasca1.ogg",
        "audio/chasca/die/sst_chasca2.ogg",

        "audio/clorinde/skill/sst_zhuying_gain_voice1.ogg",
        "audio/clorinde/skill/sst_zhuying_gain_voice2.ogg",
        "audio/clorinde/skill/sst_zhuying1.ogg",
        "audio/clorinde/skill/sst_zhuying2.ogg",
        "audio/clorinde/skill/sst_canguang1.ogg",
        "audio/clorinde/skill/sst_canguang2.ogg",
        "audio/clorinde/die/sst_clorinde1.ogg",
        "audio/clorinde/die/sst_clorinde2.ogg",
        "audio/clorinde/die/sst_clorinde3.ogg",

        "audio/emilie/skill/sst_xiecui_voice1.ogg",
        "audio/emilie/skill/sst_xiecui_voice2.ogg",
        "audio/emilie/skill/sst_xiecui_voice3.ogg",
        "audio/emilie/skill/sst_yuxun_record_voice1.ogg",
        "audio/emilie/skill/sst_yuxun_record_voice2.ogg",
        "audio/emilie/skill/sst_yuxun_convert_voice1.ogg",
        "audio/emilie/skill/sst_yuxun_convert_voice2.ogg",
        "audio/emilie/skill/sst_yuxun_convert_voice3.ogg",
        "audio/emilie/die/sst_emilie1.ogg",
        "audio/emilie/die/sst_emilie2.ogg",
        "audio/emilie/die/sst_emilie3.ogg",

        "audio/arlecchino/skill/sst_chiyi1.ogg",
        "audio/arlecchino/skill/sst_chiyi2.ogg",
        "audio/arlecchino/skill/sst_luhuo_start1.ogg",
        "audio/arlecchino/skill/sst_luhuo_start2.ogg",
        "audio/arlecchino/skill/sst_luhuo_start3.ogg",
        "audio/arlecchino/skill/sst_luhuo_draw1.ogg",
        "audio/arlecchino/skill/sst_luhuo_draw2.ogg",
        "audio/arlecchino/skill/sst_luhuo_attack1.ogg",
        "audio/arlecchino/skill/sst_luhuo_attack2.ogg",
        "audio/arlecchino/skill/sst_ruyue_rise1.ogg",
        "audio/arlecchino/skill/sst_ruyue_fall1.ogg",
        "audio/arlecchino/skill/sst_ruyue_rise2.ogg",
        "audio/arlecchino/skill/sst_ruyue_fall2.ogg",
        "audio/arlecchino/skill/sst_ruyue_convert_voice1.ogg",
        "audio/arlecchino/skill/sst_ruyue_convert_voice2.ogg",
        "audio/arlecchino/skill/sst_ruyue_convert_voice3.ogg",
        "audio/arlecchino/die/sst_arlecchino1.ogg",
        "audio/arlecchino/die/sst_arlecchino2.ogg",
        "audio/arlecchino/die/sst_arlecchino3.ogg",

        "audio/wriothesley/skill/sst_dianyu1.ogg",
        "audio/wriothesley/skill/sst_dianyu2.ogg",
        "audio/wriothesley/skill/sst_dianyu_end_voice1.ogg",
        "audio/wriothesley/skill/sst_dianyu_end_voice2.ogg",
        "audio/wriothesley/skill/sst_dianyu_gain_voice1.ogg",
        "audio/wriothesley/skill/sst_dianyu_gain_voice2.ogg",
        "audio/wriothesley/die/sst_wriothesley1.ogg",
        "audio/wriothesley/die/sst_wriothesley2.ogg",
        "audio/wriothesley/die/sst_wriothesley3.ogg",

        "audio/skirk/skill/sst_jianliu_backup1.ogg",
        "audio/skirk/skill/sst_jianliu_backup2.ogg",
        "audio/skirk/skill/sst_jianliu_backup3.ogg",
        "audio/skirk/skill/sst_guiji1.ogg",
        "audio/skirk/skill/sst_guiji2.ogg",
        "audio/skirk/skill/sst_guiji_capture1.ogg",
        "audio/skirk/skill/sst_guiji_capture2.ogg",
        "audio/skirk/skill/sst_xingmie1.ogg",
        "audio/skirk/skill/sst_xingmie2.ogg",
        "audio/skirk/skill/sst_xingmie3.ogg",
        "audio/skirk/die/sst_skirk1.ogg",
        "audio/skirk/die/sst_skirk2.ogg",
        "audio/skirk/die/sst_skirk3.ogg",

        "audio/sandrone/skill/sst_xigou_number.ogg",
        "audio/sandrone/skill/sst_xigou_suit.ogg",
        "audio/sandrone/skill/sst_xigou_type.ogg",
        "audio/sandrone/skill/sst_xigou_view.ogg",
        "audio/sandrone/skill/sst_wanli_choice1.ogg",
        "audio/sandrone/skill/sst_wanli_choice2.ogg",
        "audio/sandrone/skill/sst_wanli_choice3.ogg",
        "audio/sandrone/skill/sst_wanli_beishui1.ogg",
        "audio/sandrone/skill/sst_wanli_beishui2.ogg",
        "audio/sandrone/skill/sst_wanli_beishui3.ogg",
        "audio/sandrone/skill/sst_yaoyue_voice1.ogg",
        "audio/sandrone/skill/sst_yaoyue_voice2.ogg",
        "audio/sandrone/die/sst_sandrone1.ogg",
        "audio/sandrone/die/sst_sandrone2.ogg",
        "audio/sandrone/die/sst_sandrone3.ogg",

        "audio/durin/skill/sst_weijing1.ogg",
        "audio/durin/skill/sst_weijing2.ogg",
        "audio/durin/skill/sst_weijing3.ogg",
        "audio/durin/skill/sst_hundun_voice1.ogg",
        "audio/durin/skill/sst_hundun_voice2.ogg",
        "audio/durin/skill/sst_hundun_voice3.ogg",
        "audio/durin/skill/sst_zixu1.ogg",
        "audio/durin/skill/sst_zixu2.ogg",
        "audio/durin/skill/sst_zixu3.ogg",
        "audio/durin/die/sst_durin1.ogg",
        "audio/durin/die/sst_durin2.ogg",
        "audio/durin/die/sst_durin3.ogg",

        "audio/nicole/die/sst_nicole1.ogg",
        "audio/nicole/die/sst_nicole2.ogg",
        "audio/nicole/die/sst_nicole3.ogg",
        "audio/nicole/skill/sst_tianlin_before1.ogg",
        "audio/nicole/skill/sst_tianlin_before2.ogg",
        "audio/nicole/skill/sst_duanyu_success.ogg",
        "audio/nicole/skill/sst_duanyu_failure.ogg",
        "audio/nicole/skill/sst_xuanji_story1.ogg",
        "audio/nicole/skill/sst_tianlin_after1.ogg",
        "audio/nicole/skill/sst_tianlin_after2.ogg",
        "audio/nicole/skill/sst_tianlin_after3.ogg",
        "audio/nicole/skill/sst_tianlin_after4.ogg",
        "audio/nicole/skill/sst_tianlin_after5.ogg",
        "audio/nicole/skill/sst_duanyu_guard1.ogg",
        "audio/nicole/skill/sst_duanyu_guard2.ogg",
        "audio/nicole/skill/sst_duanyu_guard3.ogg",
        "audio/nicole/skill/sst_tianlin_draw_voice1.ogg",
        "audio/nicole/skill/sst_tianlin_draw_voice2.ogg",
        "audio/nicole/skill/sst_tianlin_draw_voice3.ogg",
        "audio/nicole/skill/sst_xuanji_story2.ogg",
        "audio/nicole/skill/sst_xuanji_story3.ogg",
        "audio/nicole/skill/sst_xuanji_story4.ogg",
        "audio/nicole/skill/sst_xuanji_story5.ogg",

        "audio/citlali/skill/sst_yingxin_start.ogg",
        "audio/citlali/skill/sst_yingxin_draw1.ogg",
        "audio/citlali/skill/sst_yingxin_draw2.ogg",
        "audio/citlali/skill/sst_zhuyao_lose1.ogg",
        "audio/citlali/skill/sst_zhuyao_lose2.ogg",
        "audio/citlali/skill/sst_zhuyao_draw1.ogg",
        "audio/citlali/skill/sst_zhuyao_draw2.ogg",
        "audio/citlali/skill/sst_zhuyao_chengshi.ogg",
        "audio/citlali/skill/sst_citlali_lianying1.ogg",
        "audio/citlali/skill/sst_citlali_lianying2.ogg",
        "audio/citlali/skill/sst_miyan_use1.ogg",
        "audio/citlali/skill/sst_miyan_use2.ogg",
        "audio/citlali/skill/sst_miyan_turn1.ogg",
        "audio/citlali/skill/sst_miyan_turn2.ogg",
        "audio/citlali/die/sst_citlali1.ogg",
        "audio/citlali/die/sst_citlali2.ogg",
        "audio/citlali/die/sst_citlali3.ogg",

        "audio/mona/skill/sst_jiliu1.ogg",
        "audio/mona/skill/sst_jiliu2.ogg",
        "audio/mona/skill/sst_jiliu3.ogg",
        "audio/mona/skill/sst_shuijing1.ogg",
        "audio/mona/skill/sst_shuijing2.ogg",
        "audio/mona/skill/sst_shuijing3.ogg",
        "audio/mona/die/sst_mona1.ogg",
        "audio/mona/die/sst_mona2.ogg",
        "audio/mona/die/sst_mona3.ogg",

        "audio/qiqi/skill/sst_due_gain1.ogg",
        "audio/qiqi/skill/sst_due_gain2.ogg",
        "audio/qiqi/skill/sst_due_give1.ogg",
        "audio/qiqi/skill/sst_due_give2.ogg",
        "audio/qiqi/skill/sst_huihai_voice1.ogg",
        "audio/qiqi/skill/sst_huihai_voice2.ogg",
        "audio/qiqi/skill/sst_huihai_voice3.ogg",
        "audio/qiqi/die/sst_qiqi1.ogg",
        "audio/qiqi/die/sst_qiqi2.ogg",
        "audio/qiqi/die/sst_qiqi3.ogg",

        "audio/jean/skill/sst_fengya_voice1.ogg",
        "audio/jean/skill/sst_fengya_voice2.ogg",
        "audio/jean/skill/sst_fengya_voice3.ogg",
        "audio/jean/skill/sst_shiya_heal1.ogg",
        "audio/jean/skill/sst_shiya_heal2.ogg",
        "audio/jean/skill/sst_shiya_heal3.ogg",
        "audio/jean/die/sst_jean1.ogg",
        "audio/jean/die/sst_jean2.ogg",
        "audio/jean/die/sst_jean3.ogg",

        "audio/xiao/skill/sst_nuowu_start1.ogg",
        "audio/xiao/skill/sst_nuowu_start2.ogg",
        "audio/xiao/skill/sst_nuowu_start3.ogg",
        "audio/xiao/skill/sst_nuowu_damage1.ogg",
        "audio/xiao/skill/sst_nuowu_damage2.ogg",
        "audio/xiao/skill/sst_nuowu_damage3.ogg",
        "audio/xiao/skill/sst_jiangmo1.ogg",
        "audio/xiao/skill/sst_jiangmo2.ogg",
        "audio/xiao/die/sst_xiao1.ogg",
        "audio/xiao/die/sst_xiao2.ogg",
        "audio/xiao/die/sst_xiao3.ogg",

        "audio/hutao/die/sst_hutao1.ogg",
        "audio/hutao/die/sst_hutao2.ogg",
        "audio/hutao/die/sst_hutao3.ogg",
        "audio/hutao/skill/sst_qiyun_intro.ogg",
        "audio/hutao/skill/sst_qiyun_sun.ogg",
        "audio/hutao/skill/sst_qiyun_morning.ogg",
        "audio/hutao/skill/sst_qiyun_name.ogg",
        "audio/hutao/skill/sst_qiyun_hilichurl.mp3",
        "audio/hutao/skill/sst_qiyun_ningguang.ogg",
        "audio/hutao/skill/sst_wangsheng_customer1.ogg",
        "audio/hutao/skill/sst_wangsheng_customer2.ogg",
        "audio/hutao/skill/sst_wangsheng_customer3.ogg",
        "audio/hutao/skill/sst_youdie_burst1.ogg",
        "audio/hutao/skill/sst_youdie_burst2.ogg",
        "audio/hutao/skill/sst_youdie_burst3.ogg",

        "audio/xianyun/skill/sst_luanyin1.ogg",
        "audio/xianyun/skill/sst_luanyin2.ogg",
        "audio/xianyun/skill/sst_luanyin3.ogg",
        "audio/xianyun/skill/sst_xianzhu1.ogg",
        "audio/xianyun/skill/sst_xianzhu2.ogg",
        "audio/xianyun/die/sst_xianyun.ogg",

        "audio/nilou/die/sst_nilou.ogg",
        "audio/nilou/skill/sst_chuchen.ogg",
        "audio/nilou/skill/sst_pianzhuan_guard_voice.ogg",
        "audio/nilou/skill/sst_pianzhuan_repeat_voice.ogg",
        "audio/nilou/skill/sst_pianzhuan_yang_voice.ogg",
        "audio/nilou/skill/sst_pianzhuan_yin_voice.ogg",

        "audio/albedo/skill/sst_xiansheng.ogg",
        "audio/albedo/skill/sst_baie.ogg",
        "audio/albedo/die/sst_albedo.ogg",
        "audio/albedo/skill/sst_xiansheng_burst.ogg",
        "audio/albedo/skill/sst_baie_ascension.ogg",

        "audio/raiden/skill/sst_suoguo_voice1.ogg",
        "audio/raiden/skill/sst_suoguo_voice2.ogg",
        "audio/raiden/skill/sst_suoguo_voice3.ogg",
        "audio/raiden/skill/sst_wuxiang_duel_voice.ogg",
        "audio/raiden/skill/sst_wuxiang_hurt_voice.ogg",
        "audio/raiden/skill/sst_wuxiang_ready_voice.ogg",
        "audio/raiden/skill/sst_wuxiang_sha_voice.ogg",
        "audio/raiden/skill/sst_wuxiang_thunder_voice1.ogg",
        "audio/raiden/skill/sst_wuxiang_thunder_voice2.ogg",
        "audio/raiden/skill/sst_wuxiang_thunder_voice3.ogg",
        "audio/raiden/skill/sst_yushen_voice.ogg",
        "audio/raiden/skill/sst_yushen_voice_hm.ogg",
        "audio/raiden/skill/sst_yushen_voice_cooking.ogg",
        "audio/raiden/skill/sst_yushen_awaken_voice.ogg",
        "audio/raiden/die/sst_raiden.ogg",

        "audio/ajax/skill/sst_jingwu_convert_voice2.ogg",
        "audio/ajax/skill/sst_jingwu_gain_voice2.ogg",
        "audio/ajax/skill/sst_jingwu_damage_voice2.ogg",
        "audio/ajax/skill/sst_jingwu_draw_voice2.ogg",
        "audio/ajax/skill/sst_kuanglan2.ogg",
        "audio/ajax/skill/sst_kuanglan_repay_voice1.ogg",
        "audio/ajax/skill/sst_kuanglan_repay_voice2.ogg",
        "audio/ajax/die/sst_ajax2.ogg",
        "audio/ajax/skill/sst_jingwu_convert_voice.ogg",
        "audio/ajax/skill/sst_jingwu_gain_voice.ogg",
        "audio/ajax/skill/sst_jingwu_damage_voice.ogg",
        "audio/ajax/skill/sst_jingwu_draw_voice.ogg",
        "audio/ajax/skill/sst_kuanglan.ogg",
        "audio/ajax/die/sst_ajax1.ogg",

        "audio/mavuika/skill/sst_chihun_gain1.ogg",
        "audio/mavuika/skill/sst_chihun_gain2.ogg",
        "audio/mavuika/skill/sst_chihun_gain3.ogg",
        "audio/mavuika/skill/sst_chihun_overflow1.ogg",
        "audio/mavuika/skill/sst_chihun_overflow2.ogg",
        "audio/mavuika/skill/sst_chihun_convert1.ogg",
        "audio/mavuika/skill/sst_chihun_convert2.ogg",
        "audio/mavuika/skill/sst_fentian_charge1.ogg",
        "audio/mavuika/skill/sst_fentian_charge2.ogg",
        "audio/mavuika/skill/sst_fentian_fire1.ogg",
        "audio/mavuika/skill/sst_fentian_fire2.ogg",
        "audio/mavuika/skill/sst_fentian_fire3.ogg",
        "audio/mavuika/skill/sst_zailin1.ogg",
        "audio/mavuika/skill/sst_zailin2.ogg",
        "audio/mavuika/skill/sst_zailin3.ogg",
        "audio/mavuika/die/sst_mavuika1.ogg",
        "audio/mavuika/die/sst_mavuika2.ogg",
        "audio/mavuika/die/sst_mavuika3.ogg",

        "audio/klee/skill/sst_huohua_blast1.ogg",
        "audio/klee/skill/sst_huohua_blast2.ogg",
        "audio/klee/skill/sst_huohua_blast3.mp3",
        "audio/klee/skill/sst_taopao1.ogg",
        "audio/klee/skill/sst_taopao2.ogg",
        "audio/klee/skill/sst_taopao3.ogg",
        "audio/klee/die/sst_klee.ogg",

        "audio/zhongli/skill/sst_dixin_give1.ogg",
        "audio/zhongli/skill/sst_dixin_give2.ogg",
        "audio/zhongli/skill/sst_dixin_remove.ogg",
        "audio/zhongli/skill/sst_qianyan_armor.ogg",
        "audio/zhongli/skill/sst_xianyou.ogg",
        "audio/zhongli/die/sst_zhongli.ogg",

        "audio/eula/skill/sst_langhua_start.ogg",
        "audio/eula/skill/sst_langhua_low1.ogg",
        "audio/eula/skill/sst_langhua_low2.ogg",
        "audio/eula/skill/sst_langhua_mid1.ogg",
        "audio/eula/skill/sst_langhua_mid2.ogg",
        "audio/eula/skill/sst_langhua_high1.ogg",
        "audio/eula/skill/sst_langhua_high2.ogg",
        "audio/eula/die/sst_eula.ogg",

        "audio/zibai/skill/sst_nichi1.ogg",
        "audio/zibai/skill/sst_nichi2.ogg",
        "audio/zibai/skill/sst_nichi3.ogg",
        "audio/zibai/skill/sst_renjian_full_gift.mp3",
        "audio/zibai/skill/sst_renjian_full_reveal1.mp3",
        "audio/zibai/skill/sst_renjian_full_reveal2.mp3",
        "audio/zibai/skill/sst_renjian_gift.mp3",
        "audio/zibai/skill/sst_renjian_reveal1.mp3",
        "audio/zibai/skill/sst_renjian_reveal2.mp3",
        "audio/zibai/skill/sst_sanxiang_leave_ren1.mp3",
        "audio/zibai/skill/sst_sanxiang_leave_ren2.mp3",
        "audio/zibai/skill/sst_sanxiang_leave_yan.mp3",
        "audio/zibai/skill/sst_sanxiang_leave_yun.mp3",
        "audio/zibai/skill/sst_yanjian_control_voice1.mp3",
        "audio/zibai/skill/sst_yanjian_control_voice2.mp3",
        "audio/zibai/skill/sst_yanjian_damage1.mp3",
        "audio/zibai/skill/sst_yanjian_damage2.mp3",
        "audio/zibai/skill/sst_yanjian_full_control_voice.mp3",
        "audio/zibai/skill/sst_yanjian_full_damage1.ogg",
        "audio/zibai/skill/sst_yanjian_full_damage2.ogg",
        "audio/zibai/skill/sst_yanjian_full_damage3.mp3",
        "audio/zibai/skill/sst_yunjian_form1.mp3",
        "audio/zibai/skill/sst_yunjian_form2.mp3",
        "audio/zibai/skill/sst_yunjian_form3.mp3",
        "audio/zibai/skill/sst_yunjian_form4.mp3",
        "audio/zibai/skill/sst_yunjian_form5.mp3",
        "audio/zibai/skill/sst_yunjian_form6.mp3",
        "audio/zibai/skill/sst_yunjian_form7.mp3",
        "audio/zibai/skill/sst_yunjian_form8.mp3",
        "audio/zibai/skill/sst_yunjian_full1.ogg",
        "audio/zibai/skill/sst_yunjian_full2.mp3",
        "audio/zibai/skill/sst_yunjian_full3.mp3",
        "audio/zibai/skill/sst_yunjian_full4.mp3",

        "audio/keqing/skill/sst_kejuan1.ogg",
        "audio/keqing/skill/sst_kejuan2.ogg",
        "audio/keqing/skill/sst_leili1.ogg",
        "audio/keqing/skill/sst_leili2.ogg",
        "audio/keqing/skill/sst_yuheng1.ogg",
        "audio/keqing/skill/sst_yuheng2.ogg",
        "audio/keqing/die/sst_keqing.ogg",

        "audio/diluc/skill/sst_niyan1.mp3",
        "audio/diluc/skill/sst_niyan2.mp3",
        "audio/diluc/skill/sst_niyan3.mp3",
        "audio/diluc/skill/sst_chenxi1.mp3",
        "audio/diluc/skill/sst_chenxi2.mp3",
        "audio/diluc/die/sst_diluc.mp3",

        "audio/tighnari/skill/sst_bowu_knowledge.ogg",
        "audio/tighnari/skill/sst_bowu_mistakes.ogg",
        "audio/tighnari/skill/sst_bowu_draw1.ogg",
        "audio/tighnari/skill/sst_bowu_draw2.ogg",
        "audio/tighnari/skill/sst_xunlin_skill1.ogg",
        "audio/tighnari/skill/sst_xunlin_skill2.ogg",
        "audio/tighnari/skill/sst_xunlin_skill3.ogg",
        "audio/tighnari/skill/sst_xunlin_burst1.ogg",
        "audio/tighnari/skill/sst_xunlin_burst2.ogg",
        "audio/tighnari/skill/sst_xunlin_burst3.ogg",
        "audio/tighnari/die/sst_tighnari1.ogg",
        "audio/tighnari/die/sst_tighnari2.ogg",
        "audio/tighnari/die/sst_tighnari3.ogg",

        "audio/shenhe/skill/sst_xinzhai.ogg",
        "audio/shenhe/skill/sst_yizhou1.ogg",
        "audio/shenhe/skill/sst_yizhou_start_extra.ogg",
        "audio/shenhe/skill/sst_yizhou_move_extra1.ogg",
        "audio/shenhe/skill/sst_yizhou_move_extra2.ogg",
        "audio/shenhe/skill/sst_lingwei_extra1.ogg",
        "audio/shenhe/skill/sst_lingwei_extra2.ogg",
        "audio/shenhe/skill/sst_xinzhai_extra1.ogg",
        "audio/shenhe/skill/sst_xinzhai_extra2.ogg",
        "audio/shenhe/skill/sst_yizhou2.ogg",
        "audio/shenhe/skill/sst_lingwei.ogg",
        "audio/shenhe/die/sst_shenhe.ogg",
        "audio/shenhe/die/sst_shenhe_extra1.ogg",
        "audio/shenhe/die/sst_shenhe_extra2.ogg",

        "audio/itto/skill/sst_guiwang_damage.ogg",
        "audio/itto/skill/sst_guiwang1.ogg",
        "audio/itto/skill/sst_guiwang2.ogg",
        "audio/itto/skill/sst_guiwang_hurt1.ogg",
        "audio/itto/skill/sst_guiwang_hurt2.ogg",
        "audio/itto/skill/sst_yongyi1.ogg",
        "audio/itto/skill/sst_yongyi2.ogg",
        "audio/itto/skill/sst_yongyi3.ogg",
        "audio/itto/skill/sst_yongyi4.ogg",
        "audio/itto/skill/sst_yongyi_lose1.ogg",
        "audio/itto/skill/sst_yongyi_lose2.ogg",
        "audio/itto/skill/sst_yongyi_lose3.ogg",
        "audio/itto/die/sst_itto.ogg",
        "audio/itto/skill/sst_guiwang_move1.ogg",
        "audio/itto/skill/sst_guiwang_move2.ogg",

        "audio/navia/die/sst_navia1.ogg",
        "audio/navia/die/sst_navia2.ogg",
        "audio/navia/die/sst_navia3.ogg",
        "audio/navia/skill/sst_cijue_start1.mp3",
        "audio/navia/skill/sst_cijue_start2.mp3",
        "audio/navia/skill/sst_cijue_start3.mp3",
        "audio/navia/skill/sst_cijue_start4.ogg",
        "audio/navia/skill/sst_cijue_start5.ogg",
        "audio/navia/skill/sst_cijue_win1.mp3",
        "audio/navia/skill/sst_cijue_win2.mp3",
        "audio/navia/skill/sst_xianjing_damage1.ogg",
        "audio/navia/skill/sst_xianjing_damage2.ogg",
        "audio/navia/skill/sst_xianjing_damage3.ogg",
        "audio/navia/skill/sst_xianjing_other1.ogg",
        "audio/navia/skill/sst_xianjing_other2.ogg",
        "audio/navia/skill/sst_xianjing_other3.ogg",

        "audio/ayaka/die/sst_ayaka.ogg",
        "audio/ayaka/skill/sst_bailu_party.ogg",
        "audio/ayaka/skill/sst_binghua_take_extra1.ogg",
        "audio/ayaka/skill/sst_binghua_take_extra2.ogg",
        "audio/ayaka/die/sst_ayaka_extra1.ogg",
        "audio/ayaka/die/sst_ayaka_extra2.ogg",
        "audio/ayaka/skill/sst_bailu_extra.ogg",
        "audio/ayaka/skill/sst_bailu.ogg",
        "audio/ayaka/skill/sst_binghua_choice.ogg",
        "audio/ayaka/skill/sst_binghua_intro.ogg",
        "audio/ayaka/skill/sst_binghua_take.ogg",
        "audio/ayaka/skill/sst_moran1.ogg",
        "audio/ayaka/skill/sst_moran2.ogg",

        "audio/ayato/die/sst_ayato.mp3",
        "audio/ayato/skill/sst_sanxing1.mp3",
        "audio/ayato/skill/sst_sanxing2.mp3",
        "audio/ayato/skill/sst_xingjia1.mp3",
        "audio/ayato/skill/sst_xingjia2.mp3",

        "audio/columbina/die/sst_columbina.ogg",
        "audio/columbina/skill/sst_sulv1.ogg",
        "audio/columbina/skill/sst_sulv2.ogg",
        "audio/columbina/skill/sst_xiangchou1.ogg",
        "audio/columbina/skill/sst_xiangchou2.ogg",
        "audio/columbina/skill/sst_xiangchou3.ogg",
        "audio/columbina/skill/sst_xiayin_flip1.ogg",
        "audio/columbina/skill/sst_xiayin_flip2.ogg",
        "audio/columbina/skill/sst_xiayin_use1.ogg",
        "audio/columbina/skill/sst_xiayin_use2.ogg",
        "audio/columbina/skill/sst_zhenyue_reveal.ogg",

        "audio/kinich/skill/sst_xuanlie_sha_voice1.ogg",
        "audio/kinich/skill/sst_xuanlie_sha_voice2.ogg",
        "audio/kinich/skill/sst_xuanlie_gain_voice1.ogg",
        "audio/kinich/skill/sst_xuanlie_gain_voice2.ogg",
        "audio/kinich/skill/sst_shouxing_yang_voice1.ogg",
        "audio/kinich/skill/sst_shouxing_yang_voice2.ogg",
        "audio/kinich/skill/sst_shouxing_yin_voice1.ogg",
        "audio/kinich/skill/sst_shouxing_yin_voice2.ogg",
        "audio/kinich/die/sst_kinich1.ogg",
        "audio/kinich/die/sst_kinich2.ogg",

        "audio/kokomi/skill/sst_miaosuan_select_voice1.ogg",
        "audio/kokomi/skill/sst_miaosuan_select_voice2.ogg",
        "audio/kokomi/skill/sst_miaosuan_select_voice3.ogg",
        "audio/kokomi/skill/sst_miaosuan_gain_voice1.ogg",
        "audio/kokomi/skill/sst_miaosuan_gain_voice2.ogg",
        "audio/kokomi/skill/sst_miaosuan_draw_voice1.ogg",
        "audio/kokomi/skill/sst_miaosuan_draw_voice2.ogg",
        "audio/kokomi/skill/sst_miaosuan_draw_voice3.ogg",
        "audio/kokomi/skill/sst_haiji1.ogg",
        "audio/kokomi/skill/sst_haiji2.ogg",
        "audio/kokomi/skill/sst_haiji3.ogg",
        "audio/kokomi/die/sst_kokomi1.ogg",
        "audio/kokomi/die/sst_kokomi2.ogg",
        "audio/kokomi/die/sst_kokomi3.ogg",

        "audio/mualani/skill/sst_polang_gain_voice1.ogg",
        "audio/mualani/skill/sst_polang_gain_voice2.ogg",
        "audio/mualani/skill/sst_polang_gain_voice3.ogg",
        "audio/mualani/skill/sst_polang_gain_voice4.ogg",
        "audio/mualani/skill/sst_polang_gain_voice5.ogg",
        "audio/mualani/skill/sst_polang_gain_voice6.ogg",
        "audio/mualani/skill/sst_polang_release_voice1.ogg",
        "audio/mualani/skill/sst_polang_release_voice2.ogg",
        "audio/mualani/skill/sst_polang_release_voice3.ogg",
        "audio/mualani/skill/sst_polang_heavy_voice1.ogg",
        "audio/mualani/skill/sst_polang_heavy_voice2.ogg",
        "audio/mualani/skill/sst_polang_heavy_voice3.ogg",
        "audio/mualani/die/sst_mualani1.ogg",
        "audio/mualani/die/sst_mualani2.ogg",
        "audio/mualani/die/sst_mualani3.ogg",

        "audio/neuvillette/skill/sst_yilong_voice1.ogg",
        "audio/neuvillette/skill/sst_yilong_voice2.ogg",
        "audio/neuvillette/skill/sst_yilong_voice3.ogg",
        "audio/neuvillette/skill/sst_shenpan_voice1.ogg",
        "audio/neuvillette/skill/sst_shenpan_voice2.ogg",
        "audio/neuvillette/skill/sst_shenpan_voice3.ogg",
        "audio/neuvillette/die/sst_neuvillette1.ogg",
        "audio/neuvillette/die/sst_neuvillette2.ogg",
        "audio/neuvillette/die/sst_neuvillette3.ogg",
        "audio/neuvillette/skill/sst_leiyu1.ogg",
        "audio/neuvillette/skill/sst_leiyu2.ogg",

        "audio/chiori/skill/sst_yuxiu1.ogg",
        "audio/chiori/skill/sst_yuxiu2.ogg",
        "audio/chiori/skill/sst_yuxiu3.ogg",
        "audio/chiori/skill/sst_yuxiu_use1.ogg",
        "audio/chiori/skill/sst_yuxiu_use2.ogg",
        "audio/chiori/skill/sst_yuxiu_use3.ogg",
        "audio/chiori/skill/sst_feiren1.ogg",
        "audio/chiori/skill/sst_feiren2.ogg",
        "audio/chiori/skill/sst_feiren3.ogg",
        "audio/chiori/die/sst_chiori1.ogg",
        "audio/chiori/die/sst_chiori2.ogg",
        "audio/chiori/die/sst_chiori3.ogg",

        "audio/xilonen/skill/sst_duanyin1.ogg",
        "audio/xilonen/skill/sst_duanyin2.ogg",
        "audio/xilonen/skill/sst_duanyin3.ogg",
        "audio/xilonen/skill/sst_zhuhun1.ogg",
        "audio/xilonen/skill/sst_zhuhun2.ogg",
        "audio/xilonen/skill/sst_zhuhun3.ogg",
        "audio/xilonen/skill/sst_duanyin_yin_voice1.ogg",
        "audio/xilonen/skill/sst_duanyin_yin_voice2.ogg",
        "audio/xilonen/skill/sst_duanyin_change_voice1.ogg",
        "audio/xilonen/skill/sst_duanyin_change_voice2.ogg",
        "audio/xilonen/skill/sst_duanyin_change_voice3.ogg",
        "audio/xilonen/die/sst_xilonen1.ogg",
        "audio/xilonen/die/sst_xilonen2.ogg",
        "audio/xilonen/die/sst_xilonen3.ogg",

        "audio/escoffier/skill/sst_xianggao1.ogg",
        "audio/escoffier/skill/sst_xianggao2.ogg",
        "audio/escoffier/skill/sst_xianggao3.ogg",
        "audio/escoffier/skill/sst_tiaoshuang1.ogg",
        "audio/escoffier/skill/sst_tiaoshuang2.ogg",
        "audio/escoffier/skill/sst_tiaoshuang3.ogg",
        "audio/escoffier/skill/sst_tiaoshuang_chengshi1.ogg",
        "audio/escoffier/skill/sst_tiaoshuang_chengshi2.ogg",
        "audio/escoffier/skill/sst_tiaoshuang_chengshi3.ogg",
        "audio/escoffier/die/sst_escoffier1.ogg",
        "audio/escoffier/die/sst_escoffier2.ogg",
        "audio/escoffier/die/sst_escoffier3.ogg",
        "audio/escoffier/skill/sst_tiaoshuang_chengshi4.ogg",

        "audio/baizhu/skill/sst_wenbu1.ogg",
        "audio/baizhu/skill/sst_wenbu2.ogg",
        "audio/baizhu/skill/sst_wenbu3.ogg",
        "audio/baizhu/skill/sst_shiqi1.ogg",
        "audio/baizhu/skill/sst_shiqi2.ogg",
        "audio/baizhu/skill/sst_shiqi3.ogg",
        "audio/baizhu/die/sst_baizhu1.ogg",
        "audio/baizhu/die/sst_baizhu2.ogg",
        "audio/baizhu/die/sst_baizhu3.ogg",
        "audio/baizhu/skill/sst_tongxuan1.ogg",
        "audio/baizhu/skill/sst_tongxuan2.ogg",
        "audio/baizhu/skill/sst_tongxuan3.ogg",

        "audio/lauma/skill/sst_shengyong1.ogg",
        "audio/lauma/skill/sst_shengyong2.ogg",
        "audio/lauma/skill/sst_shengyong3.ogg",
        "audio/lauma/skill/sst_shengyong_draw1.ogg",
        "audio/lauma/skill/sst_shengyong_draw2.ogg",
        "audio/lauma/skill/sst_shengyong_draw3.ogg",
        "audio/lauma/skill/sst_daoge1.ogg",
        "audio/lauma/skill/sst_daoge2.ogg",
        "audio/lauma/skill/sst_daoge3.ogg",
        "audio/lauma/die/sst_lauma1.ogg",
        "audio/lauma/die/sst_lauma2.ogg",
        "audio/lauma/die/sst_lauma3.ogg",

        "audio/yelan/die/sst_yelan1.ogg",
        "audio/yelan/die/sst_yelan2.ogg",
        "audio/yelan/die/sst_yelan3.ogg",
        "audio/yelan/skill/sst_kuanghuo1.ogg",
        "audio/yelan/skill/sst_kuanghuo2.ogg",
        "audio/yelan/skill/sst_kuanghuo3.ogg",
        "audio/yelan/skill/sst_kuanghuo_tax_audio1.ogg",
        "audio/yelan/skill/sst_kuanghuo_tax_audio2.ogg",
        "audio/yelan/skill/sst_kuanghuo_number_audio1.ogg",
        "audio/yelan/skill/sst_kuanghuo_number_audio2.ogg",
        "audio/yelan/skill/sst_yuantu1.ogg",
        "audio/yelan/skill/sst_yuantu2.ogg",

        "audio/yoimiya/die/sst_yoimiya.ogg",
        "audio/yoimiya/skill/sst_huahuo1.ogg",
        "audio/yoimiya/skill/sst_huahuo2.ogg",
        "audio/yoimiya/skill/sst_xiaji.ogg",
        "audio/yoimiya/skill/sst_xiaji_burst1.ogg",
        "audio/yoimiya/skill/sst_xiaji_burst2.ogg",
        "audio/yoimiya/skill/sst_xiaji_burst3.ogg",
      ],
    },
    intro:
      "原神原创武将合集。目前收录兹白、芙宁娜、闲云、千织、克洛琳德、希格雯、艾梅莉埃、玛拉妮、基尼奇、希诺宁、恰斯卡、玛薇卡、瓦蕾莎及五种仙家机关。测试版，请先单机验证技能时机。",
    author: "原创武将开发",
    version: EXTENSION_VERSION,
    editable: false,
    connect: true,
  };
  const registerLocalSkills = localCustomization?.install(extension.config, lib, game, _status);
  return extension;
}
