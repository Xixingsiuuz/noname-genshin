import { initializeBalance, installBalanceMenu, refreshBalanceMenu, legacyNefer, neferLatestText, neferLegacyText } from "./character/balance.js";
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
      // 原生 logSkill 负责实际发动节点；限定技公共展示不受普通技能弹字设置影响。
      if (!lib.element.player.trySkillAnimate.fanLimitedPublic) {
        const nativeAnimate = lib.element.player.trySkillAnimate;
        const animate = function (name, ...args) {
          const info = lib.skill[name];
          if (name?.startsWith("sst_") && info?.limited && info.skillAnimation &&
              (game.online || lib.config.skill_animation_type === "off")) {
            this.$skill(info.animationStr || lib.translate[name], info.skillAnimation, info.animationColor, "main");
            return;
          }
          return nativeAnimate.call(this, name, ...args);
        };
        animate.fanLimitedPublic = true;
        lib.element.player.trySkillAnimate = animate;
      }
      if (typeof document !== "undefined" && !document.getElementById("sst-kirara-glyph")) {
        const style = document.createElement("style"); style.id = "sst-kirara-glyph";
        style.textContent = ["xinwei", "huangcao", "shousha"].map(name => `@font-face{font-family:"${name}";src:url("${lib.assetURL}extension/原神/font/kirara-bo.ttf?v=20261128-xinwei");unicode-range:U+72DB;}`).join("\n");
        document.head.appendChild(style);
      }
      installBalanceMenu();
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_huanwu = () => legacyNefer() ? neferLegacyText : neferLatestText;
      // 详情页没有 player 参数，不读取 dynamicTranslate。静态入口也按同一版本解析。
      Object.defineProperty(lib.translate, "sst_huanwu_info", {
        configurable: true, enumerable: true,
        get: () => legacyNefer() ? neferLegacyText : neferLatestText,
        // content 之后引擎还会合并技能包翻译，不能让该静态值覆盖版本选择。
        set() {},
      });
      installCharacterCategories(lib);
      installCrownPath(lib, game, ui, get, _status);
      installWandererDeathAudio(game, lib, get);
      updater.start();
      installSharedZhinang(get, () => _status);
      (lib.dynamicTranslate || (lib.dynamicTranslate = {})).sst_tianlin = player => player.storage.sst_duanyu_failed
        ? "锁定技，每轮开始时，你选择一个本局游戏未选择过的基本牌或普通锦囊牌的牌名，那之后，当其他角色本回合首次使用牌名被【天霖】选择过，且非转化的牌指定目标时，你于此牌结算后将其置于你的武将牌上，称为“忆”，然后你摸一张牌。"
        : lib.translate.sst_tianlin_info;
      if (!lib.hooks.checkEnd.some(fn => fn.fanTianlinAuto)) {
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
          const automatic = () => info?.sst_tianlin_auto || info?.sst_wanli_auto ||
            info?.sst_ceshi_auto || info?.sst_cyno_open_choice || fixedTarget();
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
          return !!game.getExtensionConfig("原神", "auto_sort_handcards") &&
            !!game.me && game.me.countCards("h") > 1 &&
            (event.name === "gameDraw" || (event.name === "phase" && event.player === game.me)
              || event.player === game.me || !!event.getg?.(game.me)?.length);
        },
        async content() {
          sortLocalHandcards();
        },
      };
      game.addGlobalSkill("sst_auto_sort_handcards");
      registerLocalSkills?.();
    },
    precontent() {
      installCynoRarity(get, lib, ui, game, () => inConnectMode() ? null : game.getExtensionConfig("原神", "cyno_rarity"));
      const hideMenuBar = !!game.getExtensionConfig("原神", "hide_native_menu_bar");
      saveNativeMenuBarPreference(hideMenuBar);
      if (hideMenuBar) hideNativeMenuBar();
      lib.characterFilter.sst_mokuai_ceshi = () =>
        game.getExtensionConfig("原神", "test_features") === true;
      // 扩展加载时注册，武将详情页直接从此表读取称号。
      Object.assign(lib.characterTitle, characterTitles);
      Object.assign(lib.characterIntro, characterIntros);
    },
    config: {
      balance_adjustment: {
        name: "平衡性调整", init: true, restart: true,
        intro: "默认开启，联机强制开启。使用最新版武将。关闭后，可逐项启用其他可能更强版本的角色。修改后重启生效。",
        onclick(value) {
          if (inConnectMode() && !value) return false;
          game.saveExtensionConfig("原神", "balance_adjustment", value);
          refreshBalanceMenu();
        },
      },
      balance_nefer: {
        name: '<span class="sst-balance-child">奈芙尔</span>', init: false, restart: true,
        intro: "开启后，使用旧版【幻舞】：出牌阶段接出牌阶段。",
        onclick(value) {
          if (inConnectMode()) return false;
          game.saveExtensionConfig("原神", "balance_nefer", value);
        },
      },
      hide_native_menu_bar: {
        name: "隐藏白色菜单栏",
        intro: "适用于桌面客户端。开启立即隐藏，关闭后重启游戏生效。",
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
        onclick() { void updater.check(true); },
      },
      auto_check_update: {
        name: "启动时检查更新",
        intro: "检查 GitHub 正式发布版本；同一新版只自动提醒一次。",
        init: true,
        onclick(value) { game.saveExtensionConfig("原神", "auto_check_update", value); },
      },
      test_features: {
        name: "测试功能",
        intro: "开启后，可在自由选将中手动选择「模块测试」。",
        init: false,
        onclick(value) { game.saveExtensionConfig("原神", "test_features", value); },
      },
      auto_sort_handcards: {
        name: "手牌自动排序",
        intro: "使用扩展独立牌序：类别、牌名、属性、花色、点数。开启后、自己获得牌及自己回合开始时整理；不改变原生整理按钮。",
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
      character: ["font/kirara-bo.ttf",...collectedPortraitFiles],
      card: ["image/card/sst_zhongquanchujiya-framed.png", ...cynoPackArt, "image/card/sst_pengrenshenji-mechanism.png", "image/card/sst_zhuxing-mechanism.png",
        "image/card/sst_guizhongji-mechanism.png", "image/card/sst_chengehu-mechanism.png"],
      skill: [], audio: [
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

"audio/gorou/skill/sst_quanzhen_jizhi_voice1.mp3","audio/gorou/skill/sst_quanzhen_jizhi_voice2.mp3","audio/gorou/skill/sst_quanzhen1.wav","audio/gorou/skill/sst_quanzhen2.wav","audio/gorou/skill/sst_quanzhen_shanjia_voice1.ogg","audio/gorou/skill/sst_quanzhen_shanjia_voice2.ogg","audio/gorou/skill/sst_quanzhen_jixi_voice1.ogg","audio/gorou/skill/sst_quanzhen_jixi_voice2.ogg","audio/gorou/skill/sst_quanzhen_jixi_voice3.ogg","audio/gorou/die/sst_gorou1.ogg","audio/gorou/die/sst_gorou2.ogg","audio/gorou/die/sst_gorou3.ogg","audio/thoma/skill/sst_jiachen1.ogg","audio/thoma/skill/sst_jiachen2.ogg","audio/thoma/skill/sst_jiachen3.ogg","audio/thoma/skill/sst_yindu1.ogg","audio/thoma/skill/sst_yindu2.ogg","audio/thoma/skill/sst_yindu3.ogg","audio/thoma/skill/sst_yindu4.ogg","audio/thoma/die/sst_thoma1.ogg","audio/thoma/die/sst_thoma2.ogg","audio/thoma/die/sst_thoma3.ogg",
"audio/sara/skill/sst_yanzhen_full_voice1.wav","audio/sara/skill/sst_yanzhen_overflow_voice1.wav",
"audio/sara/skill/sst_yanzhen1.ogg","audio/sara/skill/sst_yanzhen2.ogg","audio/sara/skill/sst_yanzhen3.ogg","audio/sara/skill/sst_yanzhen_other_voice1.ogg","audio/sara/skill/sst_yanzhen_other_voice2.ogg","audio/sara/skill/sst_yanzhen_other_voice3.ogg","audio/sara/skill/sst_yanzhen_self_voice1.ogg","audio/sara/skill/sst_yanzhen_self_voice2.ogg","audio/sara/skill/sst_yanzhen_self_voice3.ogg","audio/sara/skill/sst_yanzhen_place_voice1.ogg","audio/sara/skill/sst_yanzhen_place_voice2.ogg","audio/sara/skill/sst_yanzhen_place_voice3.ogg","audio/sara/skill/sst_wojie_discard_voice1.ogg","audio/sara/skill/sst_wojie_discard_voice2.ogg","audio/sara/skill/sst_wojie_discard_voice3.ogg","audio/sara/die/sst_sara1.ogg","audio/sara/die/sst_sara2.ogg","audio/sara/die/sst_sara3.ogg","audio/kirara/die/sst_kirara1.mp3","audio/kirara/die/sst_kirara2.mp3","audio/kirara/die/sst_kirara3.mp3","audio/kirara/originals/sst_bohe_draw_voice1.mp3","audio/kirara/originals/sst_bohe_draw_voice2.mp3","audio/kirara/originals/sst_bohe_draw_voice3.mp3","audio/kirara/originals/sst_bohe_give_voice1.mp3","audio/kirara/originals/sst_bohe_give_voice2.mp3","audio/kirara/originals/sst_bohe_give_voice3.mp3","audio/kirara/originals/sst_kirara1.mp3","audio/kirara/originals/sst_kirara2.mp3","audio/kirara/originals/sst_kirara3.mp3","audio/kirara/originals/不——趴——！.wav","audio/kirara/originals/我才不要做那么丢人的事呢！这也太奇怪了吧？.wav","audio/kirara/skill/sst_bohe_draw_voice1.mp3","audio/kirara/skill/sst_bohe_draw_voice2.mp3","audio/kirara/skill/sst_bohe_draw_voice3.mp3","audio/kirara/skill/sst_bohe_give_voice1.mp3","audio/kirara/skill/sst_bohe_give_voice2.mp3","audio/kirara/skill/sst_bohe_give_voice3.mp3","audio/kirara/skill/sst_bupa2.wav","audio/kirara/skill/sst_bupa_voice1.wav","audio/kirara/skill/sst_bupa_voice2.wav","audio/diona/skill/sst_tetiao_choice_voice1.mp3","audio/diona/skill/sst_tetiao_choice_voice2.mp3","audio/diona/skill/sst_tetiao_choice_voice3.mp3",
"audio/diona/skill/sst_tetiao_extra_voice1.mp3","audio/diona/skill/sst_tetiao_extra_voice2.mp3","audio/diona/skill/sst_tetiao_extra_voice3.mp3","audio/diona/skill/sst_tetiao_extra_voice4.mp3","audio/diona/skill/sst_tetiao_extra_voice5.mp3","audio/diona/skill/sst_tetiao_extra_voice6.mp3","audio/diona/skill/sst_zuixiang1.mp3","audio/diona/skill/sst_zuixiang2.mp3","audio/diona/skill/sst_zuixiang3.mp3","audio/diona/die/sst_diona1.mp3","audio/diona/die/sst_diona2.mp3","audio/diona/die/sst_diona3.mp3",
"audio/fischl/skill/sst_ruzhen_voice4.ogg","audio/fischl/skill/sst_ruzhen_voice5.ogg",
"audio/fischl/skill/sst_sihuan_draw_voice1.ogg","audio/fischl/skill/sst_sihuan_draw_voice2.ogg","audio/fischl/skill/sst_sihuan_draw_voice3.ogg","audio/fischl/skill/sst_sihuan_success_voice1.ogg","audio/fischl/skill/sst_sihuan_success_voice2.ogg","audio/fischl/skill/sst_sihuan_failure_voice1.ogg","audio/fischl/skill/sst_sihuan_failure_voice2.ogg","audio/fischl/skill/sst_ruzhen_voice1.ogg","audio/fischl/skill/sst_ruzhen_voice3.ogg","audio/fischl/die/sst_fischl1.ogg","audio/fischl/die/sst_fischl2.ogg","audio/fischl/die/sst_fischl3.ogg","audio/fischl/skill/sst_yexun_voice1.ogg","audio/fischl/skill/sst_ruzhen_voice2.ogg","audio/fischl/skill/sst_yexun_voice3.ogg","audio/fischl/skill/sst_yexun_voice4.ogg","audio/fischl/skill/sst_yexun_voice2.ogg",
"audio/razor/skill/sst_jie_heal_voice2.ogg","audio/razor/skill/sst_jie_sha_voice1.ogg","audio/razor/skill/sst_jie_sha_voice2.ogg","audio/razor/skill/sst_jie_heal_voice1.ogg",
"audio/razor/die/sst_razor1.ogg","audio/razor/die/sst_razor2.ogg","audio/razor/die/sst_razor3.ogg","audio/razor/skill/sst_gangji_blade1.ogg","audio/razor/skill/sst_gangji_blade2.ogg","audio/razor/skill/sst_gangji_blade3.ogg","audio/razor/skill/sst_gangji_blade4.ogg","audio/razor/skill/sst_gangji_blade5.ogg","audio/razor/skill/sst_gangji_blade6.ogg","audio/razor/skill/sst_gangji_blade7.ogg","audio/razor/skill/sst_gangji_blade8.ogg","audio/razor/skill/sst_jie1.ogg","audio/razor/skill/sst_jie2.ogg","audio/razor/skill/sst_jie3.ogg",
"audio/beidou/skill/sst_talang_gain_voice1.mp3","audio/beidou/skill/sst_talang_gain_voice2.mp3","audio/beidou/skill/sst_talang_response_voice1.mp3","audio/beidou/skill/sst_talang_response_voice2.mp3","audio/beidou/skill/sst_talang_response_voice3.mp3","audio/beidou/skill/sst_talang_release_voice1.mp3","audio/beidou/skill/sst_talang_release_voice2.mp3","audio/beidou/skill/sst_talang_release_voice3.mp3","audio/beidou/die/sst_beidou1.mp3","audio/beidou/die/sst_beidou2.mp3","audio/beidou/die/sst_beidou3.mp3",
"audio/barbara/skill/sst_yanchang_link_voice1.mp3","audio/barbara/skill/sst_yanchang_link_voice2.mp3","audio/barbara/skill/sst_yanchang_link_voice3.mp3","audio/barbara/skill/sst_yanchang_heal_voice1.mp3","audio/barbara/skill/sst_yanchang_heal_voice2.mp3","audio/barbara/skill/sst_yanchang_heal_voice3.mp3","audio/barbara/skill/sst_anke1.mp3","audio/barbara/skill/sst_anke2.mp3","audio/barbara/skill/sst_anke3.mp3","audio/barbara/die/sst_barbara1.mp3","audio/barbara/die/sst_barbara2.mp3","audio/barbara/die/sst_barbara3.mp3","audio/barbara/skill/sst_anke4.mp3",
"audio/ningguang/skill/sst_tianquan_full1.ogg","audio/ningguang/skill/sst_tianquan_full2.ogg","audio/ningguang/skill/sst_tianquan_open1.ogg","audio/ningguang/skill/sst_yizhi1.ogg","audio/ningguang/skill/sst_yizhi2.ogg","audio/ningguang/skill/sst_yizhi3.ogg","audio/ningguang/die/sst_ningguang1.ogg","audio/ningguang/die/sst_ningguang2.ogg","audio/ningguang/die/sst_ningguang3.ogg","audio/ningguang/skill/sst_tianquan_full3.wav","audio/ningguang/skill/sst_tianquan_full4.wav","audio/ningguang/skill/sst_tianquan_open2.wav","audio/ningguang/skill/sst_tianquan_open3.wav",
        "audio/xiangling/die/sst_xiangling1.mp3",
"audio/sucrose/skill/sst_huifeng_link_voice1.mp3",
"audio/sucrose/skill/sst_huifeng_link_voice2.mp3",
"audio/sucrose/skill/sst_huifeng_link_voice3.mp3",
"audio/sucrose/skill/sst_huifeng_damage_voice1.mp3",
"audio/sucrose/skill/sst_huifeng_damage_voice2.mp3",
"audio/sucrose/skill/sst_huifeng_damage_voice3.mp3",
"audio/sucrose/skill/sst_shikong1.mp3",
"audio/sucrose/skill/sst_shikong2.mp3",
"audio/sucrose/skill/sst_shikong3.mp3",
"audio/sucrose/die/sst_sucrose1.mp3",
"audio/sucrose/die/sst_sucrose2.mp3",
"audio/sucrose/die/sst_sucrose3.mp3",
"audio/sucrose/skill/sst_shikong4.mp3",
"audio/sucrose/skill/sst_shikong5.mp3",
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
"audio/chongyun/skill/sst_xingluo_hurt1.mp3",
"audio/chongyun/skill/sst_xingluo_hurt2.mp3",
"audio/chongyun/skill/sst_xingluo_hurt3.mp3",

"audio/chongyun/skill/sst_xingluo2.ogg",
"audio/chongyun/skill/sst_xingluo3.ogg",
"audio/chongyun/skill/sst_quxie1.ogg",
"audio/chongyun/skill/sst_quxie2.ogg",
"audio/chongyun/skill/sst_quxie3.ogg",
"audio/chongyun/skill/sst_quxie4.ogg",
"audio/chongyun/die/sst_chongyun1.ogg",
"audio/chongyun/die/sst_chongyun2.ogg",
"audio/chongyun/die/sst_chongyun3.ogg",

"audio/xingqiu/skill/sst_kaikang1.ogg",
"audio/xingqiu/skill/sst_kaikang2.ogg",
"audio/xingqiu/skill/sst_kaikang3.ogg",
"audio/xingqiu/skill/sst_yulian1.ogg",
"audio/xingqiu/skill/sst_yulian2.ogg",
"audio/xingqiu/skill/sst_yulian3.ogg",
"audio/xingqiu/die/sst_xingqiu1.ogg",
"audio/xingqiu/die/sst_xingqiu2.ogg",
"audio/xingqiu/die/sst_xingqiu3.ogg",

"audio/bennett/die/sst_bennett2.mp3",
"audio/bennett/die/sst_bennett3.mp3",

        "audio/xiangling/die/sst_xiangling2.mp3",
        "audio/xiangling/die/sst_xiangling3.mp3",

        "audio/xiangling/skill/sst_baiwei_feast_voice1.mp3",
        "audio/xiangling/skill/sst_baiwei_feast_voice2.mp3",
        "audio/xiangling/skill/sst_baiwei_feast_voice3.mp3",
        "audio/xiangling/skill/sst_baiwei_pyronado_voice1.mp3",
        "audio/xiangling/skill/sst_baiwei_pyronado_voice2.mp3",
        "audio/xiangling/skill/sst_baiwei_pyronado_voice3.mp3",
        "audio/xiangling/skill/sst_tianjiao_voice1.mp3",
        "audio/xiangling/skill/sst_tianjiao_voice2.mp3",
        "audio/xiangling/skill/sst_tianjiao_voice3.mp3",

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

        "audio/dehya/skill/sst_chizong1.mp3", "audio/dehya/skill/sst_chizong2.mp3", "audio/dehya/skill/sst_chizong3.mp3", "audio/dehya/skill/sst_shixue_self1.mp3", "audio/dehya/skill/sst_shixue_self2.mp3", "audio/dehya/skill/sst_shixue_self3.mp3", "audio/dehya/skill/sst_shixue_ally1.mp3", "audio/dehya/skill/sst_shixue_ally2.mp3", "audio/dehya/skill/sst_shixue_ally3.mp3", "audio/dehya/die/sst_dehya1.mp3", "audio/dehya/die/sst_dehya2.mp3", "audio/dehya/die/sst_dehya3.mp3",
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
      "audio/ganyu/skill/sst_liutian1.mp3",
      "audio/ganyu/skill/sst_liutian2.mp3",
      "audio/ganyu/skill/sst_liutian3.mp3",
      "audio/ganyu/skill/sst_liutian4.mp3",
      "audio/ganyu/skill/sst_linji1.mp3",
      "audio/ganyu/skill/sst_linji2.mp3",
      "audio/ganyu/skill/sst_linji3.mp3",
      "audio/ganyu/skill/sst_xingzuo1.mp3",
      "audio/ganyu/skill/sst_xingzuo2.mp3",
      "audio/ganyu/skill/sst_xingzuo3.mp3",
      "audio/ganyu/skill/sst_xingzuo4.mp3",
      "audio/ganyu/die/sst_ganyu1.mp3",
      "audio/ganyu/die/sst_ganyu2.mp3",
      "audio/ganyu/die/sst_ganyu3.mp3",
      "audio/ganyu/skill/sst_liutian_sha1.mp3",
      "audio/ganyu/skill/sst_liutian_sha2.mp3", "audio/ganyu/skill/sst_liutian_sha3.mp3",
"audio/wanderer/skill/sst_shixin_pending1.mp3","audio/wanderer/skill/sst_shixin_pending2.mp3","audio/wanderer/skill/sst_xunshen_draw_pending1.mp3","audio/wanderer/skill/sst_xunshen_draw_pending2.mp3","audio/wanderer/skill/sst_xunshen_loss1.mp3","audio/wanderer/skill/sst_xunshen_loss2.mp3","audio/wanderer/skill/sst_genchu_discard1.mp3","audio/wanderer/skill/sst_genchu_discard2.mp3","audio/wanderer/skill/sst_genchu_success_voice1.mp3","audio/wanderer/skill/sst_genchu_success_voice2.mp3","audio/wanderer/skill/sst_shixin_success_voice1.mp3","audio/wanderer/skill/sst_shixin_success_voice2.mp3","audio/wanderer/skill/sst_wendao_voice1.mp3","audio/wanderer/skill/sst_wendao_voice2.mp3","audio/wanderer/die/sst_wanderer1.mp3","audio/wanderer/die/sst_wanderer2.mp3","audio/wanderer/die/sst_wanderer3.mp3","audio/wanderer/skill/sst_genchu_failure_voice1.mp3","audio/wanderer/skill/sst_genchu_failure_voice2.mp3","audio/wanderer/skill/sst_genchu_failure_voice3.mp3","audio/wanderer/skill/sst_genchu_raiden_alive1.mp3","audio/wanderer/skill/sst_genchu_raiden_dead1.mp3","audio/wanderer/skill/sst_shixin_failure_voice1.mp3","audio/wanderer/skill/sst_shixin_failure_voice2.mp3","audio/wanderer/skill/sst_shixin_failure_voice3.mp3","audio/wanderer/skill/sst_shixin_failure_voice4.mp3","audio/wanderer/skill/sst_shixin_failure_voice5.mp3","audio/wanderer/skill/sst_xunshen_draw_failure1.mp3","audio/wanderer/skill/sst_xunshen_draw_failure2.mp3","audio/wanderer/skill/sst_xunshen_draw_failure3.mp3","audio/wanderer/skill/sst_xunshen_draw_failure4.mp3","audio/wanderer/skill/sst_xunshen_draw_failure5.mp3","audio/wanderer/skill/sst_xunshen_draw_failure6.mp3","audio/wanderer/skill/sst_xunshen_draw_failure7.mp3","audio/wanderer/die/sst_wanderer_failure1.mp3","audio/wanderer/die/sst_wanderer_failure2.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_start1.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_start2.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_start3.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_draw1.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_draw2.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_draw3.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_prevent1.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_prevent2.mp3",
      "audio/zhongli_rework/skill/sst_dingqi_prevent3.mp3",

      "audio/zhongli_rework/skill/sst_re_dixin_give1.mp3",
      "audio/zhongli_rework/skill/sst_re_dixin_give2.mp3",
      "audio/zhongli_rework/skill/sst_re_dixin_give3.mp3",
      "audio/zhongli_rework/skill/sst_re_dixin_remove1.mp3",
      "audio/zhongli_rework/skill/sst_re_dixin_remove2.mp3",
      "audio/zhongli_rework/skill/sst_re_dixin_remove3.mp3",
      "audio/zhongli_rework/skill/sst_re_xianyou1.mp3",
      "audio/zhongli_rework/skill/sst_re_xianyou2.mp3",
      "audio/zhongli_rework/die/sst_re_zhongli1.mp3",
      "audio/zhongli_rework/die/sst_re_zhongli2.mp3",
      "audio/zhongli_rework/die/sst_re_zhongli3.mp3",

      "audio/nefer/skill/sst_huanwu1.mp3",
      "audio/nefer/skill/sst_huanwu2.mp3",
      "audio/nefer/skill/sst_huanwu3.mp3",
      "audio/nefer/skill/sst_miwen1.mp3",
      "audio/nefer/skill/sst_miwen2.mp3",
      "audio/nefer/skill/sst_miwen3.mp3",
      "audio/nefer/die/sst_nefer1.mp3",
      "audio/nefer/die/sst_nefer2.mp3",
      "audio/nefer/die/sst_nefer3.mp3",
      "audio/nefer/skill/sst_huanwu_use_voice1.mp3",
      "audio/nefer/skill/sst_huanwu_use_voice2.mp3",
      "audio/nefer/skill/sst_huanwu_use_voice3.mp3",

      "audio/kazuha/skill/sst_jilv1.mp3",
      "audio/kazuha/skill/sst_jilv2.mp3",
      "audio/kazuha/skill/sst_zhenxiu1.mp3",
      "audio/kazuha/skill/sst_zhenxiu2.mp3",
      "audio/kazuha/skill/sst_jilv_give1.mp3",
      "audio/kazuha/skill/sst_jilv_give2.mp3",
      "audio/kazuha/skill/sst_jilv_give3.mp3",
      "audio/kazuha/skill/sst_huanlei1.mp3",
      "audio/kazuha/skill/sst_huanlei2.mp3",
      "audio/kazuha/skill/sst_huanlei3.mp3",
      "audio/kazuha/die/sst_kazuha1.mp3",
      "audio/kazuha/die/sst_kazuha2.mp3",
      "audio/kazuha/die/sst_kazuha3.mp3",
      "audio/kazuha/skill/sst_jilv3.mp3",

      "audio/varesa/skill/sst_shanlie_damage_voice1.mp3",
      "audio/varesa/skill/sst_shanlie_damage_voice2.mp3",
      "audio/varesa/skill/sst_shanlie_damage_voice3.mp3",
      "audio/varesa/skill/sst_shanlie_recover_voice1.mp3",
      "audio/varesa/skill/sst_shanlie_recover_voice2.mp3",
      "audio/varesa/die/sst_varesa1.mp3",
      "audio/varesa/die/sst_varesa2.mp3",
      "audio/varesa/die/sst_varesa3.mp3",
      "audio/varesa/skill/sst_haoyan1.mp3",
      "audio/varesa/skill/sst_haoyan2.mp3",

      "audio/lyney/skill/sst_huanxi1.mp3",
      "audio/lyney/skill/sst_huanxi2.mp3",
      "audio/lyney/skill/sst_huanxi_wrong1.mp3",
      "audio/lyney/skill/sst_huanxi_wrong2.mp3",
      "audio/lyney/skill/sst_huanxi_wrong3.mp3",
      "audio/lyney/skill/sst_huanxi_right1.mp3",
      "audio/lyney/skill/sst_huanxi_right2.mp3",
      "audio/lyney/skill/sst_moshu1.mp3",
      "audio/lyney/skill/sst_moshu2.mp3",
      "audio/lyney/skill/sst_moshu3.mp3",
      "audio/lyney/die/sst_lyney1.mp3",
      "audio/lyney/die/sst_lyney2.mp3",
      "audio/lyney/die/sst_lyney3.mp3",

      "audio/sigewinne/skill/sst_jingyang1.mp3",
      "audio/sigewinne/skill/sst_jingyang2.mp3",
      "audio/sigewinne/skill/sst_jingyang3.mp3",
      "audio/sigewinne/skill/sst_jingyang_hehu1.mp3",
      "audio/sigewinne/skill/sst_jingyang_hehu2.mp3",
      "audio/sigewinne/skill/sst_jingyang_hehu3.mp3",
      "audio/sigewinne/skill/sst_jiyu1.mp3",
      "audio/sigewinne/skill/sst_jiyu2.mp3",
      "audio/sigewinne/skill/sst_jiyu3.mp3",
      "audio/sigewinne/die/sst_sigewinne1.mp3",
      "audio/sigewinne/die/sst_sigewinne2.mp3",
      "audio/sigewinne/die/sst_sigewinne3.mp3",

      "audio/furina/skill/sst_zhongyu_guard1.mp3",
      "audio/furina/skill/sst_zhongyu_guard2.mp3",

      "audio/furina/die/sst_furina.mp3",
      "audio/furina/skill/sst_duqi1.mp3",
      "audio/furina/skill/sst_duqi2.mp3",
      "audio/furina/skill/sst_huanyan1.mp3",
      "audio/furina/skill/sst_huanyan2.mp3",
      "audio/furina/skill/sst_huanyan3.mp3",
      "audio/furina/skill/sst_shanyao_ally1.mp3",
      "audio/furina/skill/sst_shanyao_ally2.mp3",
      "audio/furina/skill/sst_shanyao_heal1.mp3",
      "audio/furina/skill/sst_shanyao_heal2.mp3",
      "audio/furina/skill/sst_shanyao_heal3.mp3",
      "audio/furina/skill/sst_shanyao_loss1.mp3",
      "audio/furina/skill/sst_shanyao_loss2.mp3",
      "audio/furina/skill/sst_shanyao_loss3.mp3",
      "audio/furina/skill/sst_zhongyu_failure.mp3",
      "audio/furina/skill/sst_zhongyu_success.mp3",

      "audio/nilou/skill/sst_pianzhuan_repeat_voice1.ogg",
      "audio/nilou/skill/sst_pianzhuan_repeat_voice2.ogg",
      "audio/nilou/skill/sst_pianzhuan_repeat_voice3.ogg",
      "audio/nilou/skill/sst_pianzhuan_guard_voice1.ogg",
      "audio/nilou/skill/sst_pianzhuan_guard_voice2.ogg",
      "audio/nilou/skill/sst_pianzhuan_guard_voice3.ogg",

      "audio/nilou/skill/sst_chuchen_extra.mp3",
      "audio/nilou/die/sst_nilou_extra2.mp3",
      "audio/nilou/die/sst_nilou_extra3.mp3",
      "audio/nahida/skill/sst_huaqiu_start_voice1.mp3",
      "audio/nahida/skill/sst_huaqiu_start_voice2.mp3",
      "audio/nahida/skill/sst_huaqiu_guard_voice1.mp3",
      "audio/nahida/skill/sst_huaqiu_guard_voice2.mp3",
      "audio/nahida/skill/sst_huaqiu_end_voice1.mp3",
      "audio/nahida/skill/sst_wenshou_select_voice1.mp3",
      "audio/nahida/skill/sst_wenshou_select_voice2.mp3",
      "audio/nahida/skill/sst_wenshou_bless_voice1.mp3",
      "audio/nahida/skill/sst_wenshou_bless_voice2.mp3",
      "audio/nahida/skill/sst_wenshou_punish_voice1.mp3",
      "audio/nahida/skill/sst_wenshou_punish_voice2.mp3",
      "audio/nahida/skill/sst_wenshou_gain_voice1.mp3",
      "audio/nahida/skill/sst_wenshou_gain_voice2.mp3",
      "audio/nahida/skill/sst_huanjing_voice1.mp3",
      "audio/nahida/skill/sst_huanjing_voice2.mp3",
      "audio/nahida/skill/sst_huanjing_voice3.mp3",
      "audio/nahida/die/sst_nahida1.mp3",
      "audio/nahida/die/sst_nahida2.mp3",
      "audio/nahida/die/sst_nahida3.mp3",
      "audio/chasca/skill/sst_tiaoting1.mp3", "audio/chasca/skill/sst_tiaoting2.mp3", "audio/chasca/skill/sst_tiaoting3.mp3", "audio/chasca/skill/sst_tiaoting4.mp3", "audio/chasca/skill/sst_tiaoting5.mp3",
      "audio/chasca/skill/sst_xixin1.mp3", "audio/chasca/skill/sst_xixin2.mp3", "audio/chasca/skill/sst_xixin3.mp3",
      "audio/chasca/die/sst_chasca1.mp3", "audio/chasca/die/sst_chasca2.mp3",
      "audio/clorinde/skill/sst_zhuying_gain_voice1.mp3",
      "audio/clorinde/skill/sst_zhuying_gain_voice2.mp3",
      "audio/clorinde/skill/sst_zhuying1.mp3",
      "audio/clorinde/skill/sst_zhuying2.mp3",
      "audio/clorinde/skill/sst_canguang1.mp3",
      "audio/clorinde/skill/sst_canguang2.mp3",
      "audio/clorinde/die/sst_clorinde1.mp3",
      "audio/clorinde/die/sst_clorinde2.mp3",
      "audio/clorinde/die/sst_clorinde3.mp3",

      "audio/emilie/skill/sst_xiecui_voice1.mp3",
      "audio/emilie/skill/sst_xiecui_voice2.mp3",
      "audio/emilie/skill/sst_xiecui_voice3.mp3",
      "audio/emilie/skill/sst_yuxun_record_voice1.mp3",
      "audio/emilie/skill/sst_yuxun_record_voice2.mp3",
      "audio/emilie/skill/sst_yuxun_convert_voice1.mp3",
      "audio/emilie/skill/sst_yuxun_convert_voice2.mp3",
      "audio/emilie/skill/sst_yuxun_convert_voice3.mp3",
      "audio/emilie/die/sst_emilie1.mp3",
      "audio/emilie/die/sst_emilie2.mp3",
      "audio/emilie/die/sst_emilie3.mp3",

      "audio/arlecchino/skill/sst_chiyi1.mp3",
      "audio/arlecchino/skill/sst_chiyi2.mp3",
      "audio/arlecchino/skill/sst_luhuo_start1.mp3",
      "audio/arlecchino/skill/sst_luhuo_start2.mp3",
      "audio/arlecchino/skill/sst_luhuo_start3.mp3",
      "audio/arlecchino/skill/sst_luhuo_draw1.mp3",
      "audio/arlecchino/skill/sst_luhuo_draw2.mp3",
      "audio/arlecchino/skill/sst_luhuo_attack1.mp3",
      "audio/arlecchino/skill/sst_luhuo_attack2.mp3",
      "audio/arlecchino/skill/sst_ruyue_rise1.mp3",
      "audio/arlecchino/skill/sst_ruyue_fall1.mp3",
      "audio/arlecchino/skill/sst_ruyue_rise2.mp3",
      "audio/arlecchino/skill/sst_ruyue_fall2.mp3",
      "audio/arlecchino/skill/sst_ruyue_convert_voice1.mp3",
      "audio/arlecchino/skill/sst_ruyue_convert_voice2.mp3",
      "audio/arlecchino/skill/sst_ruyue_convert_voice3.mp3",
      "audio/arlecchino/die/sst_arlecchino1.mp3",
      "audio/arlecchino/die/sst_arlecchino2.mp3",
      "audio/arlecchino/die/sst_arlecchino3.mp3",

      "audio/wriothesley/skill/sst_dianyu1.mp3",
      "audio/wriothesley/skill/sst_dianyu2.mp3",
      "audio/wriothesley/skill/sst_dianyu_end_voice1.mp3",
      "audio/wriothesley/skill/sst_dianyu_end_voice2.mp3",
      "audio/wriothesley/skill/sst_dianyu_gain_voice1.mp3",
      "audio/wriothesley/skill/sst_dianyu_gain_voice2.mp3",
      "audio/wriothesley/die/sst_wriothesley1.mp3",
      "audio/wriothesley/die/sst_wriothesley2.mp3",
      "audio/wriothesley/die/sst_wriothesley3.mp3",
      "audio/skirk/skill/sst_jianliu_backup1.mp3",
      "audio/skirk/skill/sst_jianliu_backup2.mp3",
      "audio/skirk/skill/sst_jianliu_backup3.mp3",
      "audio/skirk/skill/sst_guiji1.mp3",
      "audio/skirk/skill/sst_guiji2.mp3",
      "audio/skirk/skill/sst_guiji_capture1.mp3",
      "audio/skirk/skill/sst_guiji_capture2.mp3",
      "audio/skirk/skill/sst_xingmie1.mp3",
      "audio/skirk/skill/sst_xingmie2.mp3",
      "audio/skirk/skill/sst_xingmie3.mp3",
      "audio/skirk/die/sst_skirk1.mp3",
      "audio/skirk/die/sst_skirk2.mp3",
      "audio/skirk/die/sst_skirk3.mp3",

      "audio/sandrone/skill/sst_xigou_number.mp3",
      "audio/sandrone/skill/sst_xigou_suit.mp3",
      "audio/sandrone/skill/sst_xigou_type.mp3",
      "audio/sandrone/skill/sst_xigou_view.mp3",
      "audio/sandrone/skill/sst_wanli_choice1.mp3",
      "audio/sandrone/skill/sst_wanli_choice2.mp3",
      "audio/sandrone/skill/sst_wanli_choice3.mp3",
      "audio/sandrone/skill/sst_wanli_beishui1.mp3",
      "audio/sandrone/skill/sst_wanli_beishui2.mp3",
      "audio/sandrone/skill/sst_wanli_beishui3.mp3",
      "audio/sandrone/skill/sst_yaoyue_voice1.mp3",
      "audio/sandrone/skill/sst_yaoyue_voice2.mp3",
      "audio/sandrone/die/sst_sandrone1.mp3",
      "audio/sandrone/die/sst_sandrone2.mp3",
      "audio/sandrone/die/sst_sandrone3.mp3",

        "audio/durin/skill/sst_hundun1.mp3",
        "audio/durin/skill/sst_hundun2.mp3",
        "audio/durin/skill/sst_hundun3.mp3",
        "audio/durin/skill/sst_suxing_voice1.mp3",
        "audio/durin/skill/sst_suxing_voice2.mp3",
        "audio/durin/skill/sst_suxing_voice3.mp3",
        "audio/durin/skill/sst_zixu1.mp3",
        "audio/durin/skill/sst_zixu2.mp3",
        "audio/durin/skill/sst_zixu3.mp3",
        "audio/durin/die/sst_durin1.mp3",
        "audio/durin/die/sst_durin2.mp3",
        "audio/durin/die/sst_durin3.mp3",
        "audio/nicole/die/sst_nicole1.mp3",
        "audio/nicole/die/sst_nicole2.mp3",
        "audio/nicole/die/sst_nicole3.mp3",

        "audio/nicole/skill/sst_tianlin_before1.mp3",
        "audio/nicole/skill/sst_tianlin_before2.mp3",
        "audio/nicole/skill/sst_duanyu_success.mp3",
        "audio/nicole/skill/sst_duanyu_failure.mp3",
        "audio/nicole/skill/sst_xuanji_story1.mp3",
        "audio/nicole/skill/sst_tianlin_after1.mp3",
        "audio/nicole/skill/sst_tianlin_after2.mp3",
        "audio/nicole/skill/sst_tianlin_after3.mp3",
        "audio/nicole/skill/sst_tianlin_after4.mp3",
        "audio/nicole/skill/sst_tianlin_after5.mp3",
        "audio/nicole/skill/sst_duanyu_guard1.mp3",
        "audio/nicole/skill/sst_duanyu_guard2.mp3",
        "audio/nicole/skill/sst_duanyu_guard3.mp3",
        "audio/nicole/skill/sst_tianlin_draw_voice1.mp3",
        "audio/nicole/skill/sst_tianlin_draw_voice2.mp3",
        "audio/nicole/skill/sst_tianlin_draw_voice3.mp3",
        "audio/nicole/skill/sst_xuanji_story2.mp3",
        "audio/nicole/skill/sst_xuanji_story3.mp3",
        "audio/nicole/skill/sst_xuanji_story4.mp3",
        "audio/nicole/skill/sst_xuanji_story5.mp3",

      "audio/citlali/skill/sst_yingxin_start.mp3", "audio/citlali/skill/sst_yingxin_draw1.mp3", "audio/citlali/skill/sst_yingxin_draw2.mp3", "audio/citlali/skill/sst_zhuyao_lose1.mp3", "audio/citlali/skill/sst_zhuyao_lose2.mp3", "audio/citlali/skill/sst_zhuyao_draw1.mp3", "audio/citlali/skill/sst_zhuyao_draw2.mp3", "audio/citlali/skill/sst_zhuyao_chengshi.mp3", "audio/citlali/skill/sst_citlali_lianying1.mp3", "audio/citlali/skill/sst_citlali_lianying2.mp3", "audio/citlali/skill/sst_miyan_use1.mp3", "audio/citlali/skill/sst_miyan_use2.mp3", "audio/citlali/skill/sst_miyan_turn1.mp3", "audio/citlali/skill/sst_miyan_turn2.mp3", "audio/citlali/die/sst_citlali1.mp3", "audio/citlali/die/sst_citlali2.mp3", "audio/citlali/die/sst_citlali3.mp3",
      "audio/mona/skill/sst_jiliu1.mp3", "audio/mona/skill/sst_jiliu2.mp3", "audio/mona/skill/sst_jiliu3.mp3", "audio/mona/skill/sst_shuijing1.mp3", "audio/mona/skill/sst_shuijing2.mp3", "audio/mona/skill/sst_shuijing3.mp3", "audio/mona/die/sst_mona1.mp3", "audio/mona/die/sst_mona2.mp3", "audio/mona/die/sst_mona3.mp3",
      "audio/qiqi/skill/sst_due_gain1.mp3", "audio/qiqi/skill/sst_due_gain2.mp3", "audio/qiqi/skill/sst_due_give1.mp3", "audio/qiqi/skill/sst_due_give2.mp3", "audio/qiqi/skill/sst_huihai_voice1.mp3", "audio/qiqi/skill/sst_huihai_voice2.mp3", "audio/qiqi/skill/sst_huihai_voice3.mp3", "audio/qiqi/die/sst_qiqi1.mp3", "audio/qiqi/die/sst_qiqi2.mp3", "audio/qiqi/die/sst_qiqi3.mp3",
      "audio/jean/skill/sst_fengya_voice1.mp3", "audio/jean/skill/sst_fengya_voice2.mp3", "audio/jean/skill/sst_fengya_voice3.mp3", "audio/jean/skill/sst_shiya_heal1.mp3", "audio/jean/skill/sst_shiya_heal2.mp3", "audio/jean/skill/sst_shiya_heal3.mp3", "audio/jean/die/sst_jean1.mp3", "audio/jean/die/sst_jean2.mp3", "audio/jean/die/sst_jean3.mp3",
      "audio/xiao/skill/sst_nuowu_start1.mp3", "audio/xiao/skill/sst_nuowu_start2.mp3", "audio/xiao/skill/sst_nuowu_start3.mp3", "audio/xiao/skill/sst_nuowu_damage1.mp3", "audio/xiao/skill/sst_nuowu_damage2.mp3", "audio/xiao/skill/sst_nuowu_damage3.mp3", "audio/xiao/skill/sst_jiangmo1.mp3", "audio/xiao/skill/sst_jiangmo2.mp3", "audio/xiao/die/sst_xiao1.mp3", "audio/xiao/die/sst_xiao2.mp3", "audio/xiao/die/sst_xiao3.mp3",
      "audio/hutao/die/sst_hutao1.mp3", "audio/hutao/die/sst_hutao2.mp3", "audio/hutao/die/sst_hutao3.mp3",
      "audio/hutao/skill/sst_qiyun_intro.mp3", "audio/hutao/skill/sst_qiyun_sun.mp3", "audio/hutao/skill/sst_qiyun_morning.mp3",
      "audio/hutao/skill/sst_qiyun_name.mp3", "audio/hutao/skill/sst_qiyun_hilichurl.mp3",
      "audio/hutao/skill/sst_qiyun_ningguang.mp3",
      "audio/hutao/skill/sst_wangsheng_customer1.mp3", "audio/hutao/skill/sst_wangsheng_customer2.mp3", "audio/hutao/skill/sst_wangsheng_customer3.mp3",
      "audio/hutao/skill/sst_youdie_burst1.mp3", "audio/hutao/skill/sst_youdie_burst2.mp3", "audio/hutao/skill/sst_youdie_burst3.mp3",
          
      "audio/xianyun/skill/sst_luanyin1.mp3", "audio/xianyun/skill/sst_luanyin2.mp3",
      "audio/xianyun/skill/sst_luanyin3.mp3", "audio/xianyun/skill/sst_xianzhu1.mp3",
      "audio/xianyun/skill/sst_xianzhu2.mp3", "audio/xianyun/die/sst_xianyun.mp3",
      "audio/nilou/die/sst_nilou.mp3",
      "audio/nilou/skill/sst_chuchen.mp3",
      "audio/nilou/skill/sst_pianzhuan_guard_voice.mp3",
      "audio/nilou/skill/sst_pianzhuan_repeat_voice.mp3",
      "audio/nilou/skill/sst_pianzhuan_yang_voice.mp3",
      "audio/nilou/skill/sst_pianzhuan_yin_voice.mp3",

      "audio/albedo/skill/sst_xiansheng.mp3", "audio/albedo/skill/sst_baie.mp3", "audio/albedo/die/sst_albedo.mp3",
      "audio/albedo/skill/sst_xiansheng_burst.mp3", "audio/albedo/skill/sst_baie_ascension.mp3",
      "audio/raiden/skill/sst_suoguo_voice1.mp3",
      "audio/raiden/skill/sst_suoguo_voice2.mp3",
      "audio/raiden/skill/sst_suoguo_voice3.mp3",
      "audio/raiden/skill/sst_wuxiang_duel_voice.mp3",
      "audio/raiden/skill/sst_wuxiang_hurt_voice.mp3",
      "audio/raiden/skill/sst_wuxiang_ready_voice.mp3",
      "audio/raiden/skill/sst_wuxiang_sha_voice.mp3",
      "audio/raiden/skill/sst_wuxiang_thunder_voice1.mp3",
      "audio/raiden/skill/sst_wuxiang_thunder_voice2.mp3",
      "audio/raiden/skill/sst_wuxiang_thunder_voice3.mp3",
      "audio/raiden/skill/sst_yushen_voice.mp3",
      "audio/raiden/skill/sst_yushen_voice_hm.mp3",
      "audio/raiden/skill/sst_yushen_voice_cooking.mp3",
      "audio/raiden/skill/sst_yushen_awaken_voice.mp3",
      "audio/raiden/die/sst_raiden.mp3",

      "audio/ajax/skill/sst_jingwu_convert_voice2.mp3",
      "audio/ajax/skill/sst_jingwu_gain_voice2.mp3",
      "audio/ajax/skill/sst_jingwu_damage_voice2.mp3",
      "audio/ajax/skill/sst_jingwu_draw_voice2.mp3",
      "audio/ajax/skill/sst_kuanglan2.mp3",
      "audio/ajax/skill/sst_kuanglan_repay_voice1.mp3",
      "audio/ajax/skill/sst_kuanglan_repay_voice2.mp3",
      "audio/ajax/die/sst_ajax2.mp3",
      "audio/ajax/skill/sst_jingwu_convert_voice.mp3", "audio/ajax/skill/sst_jingwu_gain_voice.mp3",
      "audio/ajax/skill/sst_jingwu_damage_voice.mp3", "audio/ajax/skill/sst_jingwu_draw_voice.mp3",
      "audio/ajax/skill/sst_kuanglan.mp3", "audio/ajax/die/sst_ajax1.mp3",
      "audio/mavuika/skill/sst_chihun_gain1.mp3", "audio/mavuika/skill/sst_chihun_gain2.mp3",
      "audio/mavuika/skill/sst_chihun_gain3.mp3", "audio/mavuika/skill/sst_chihun_overflow1.mp3",
      "audio/mavuika/skill/sst_chihun_overflow2.mp3",
      "audio/mavuika/skill/sst_chihun_convert1.mp3", "audio/mavuika/skill/sst_chihun_convert2.mp3",
      "audio/mavuika/skill/sst_fentian_charge1.mp3", "audio/mavuika/skill/sst_fentian_charge2.mp3",
      "audio/mavuika/skill/sst_fentian_fire1.mp3", "audio/mavuika/skill/sst_fentian_fire2.mp3",
      "audio/mavuika/skill/sst_fentian_fire3.mp3", "audio/mavuika/skill/sst_zailin1.mp3", "audio/mavuika/skill/sst_zailin2.mp3", "audio/mavuika/skill/sst_zailin3.mp3",
      "audio/mavuika/die/sst_mavuika1.mp3", "audio/mavuika/die/sst_mavuika2.mp3", "audio/mavuika/die/sst_mavuika3.mp3",
      "audio/klee/skill/sst_huohua_blast1.mp3", "audio/klee/skill/sst_huohua_blast2.mp3",
      "audio/klee/skill/sst_huohua_blast3.mp3", "audio/klee/skill/sst_taopao1.mp3",
      "audio/klee/skill/sst_taopao2.mp3", "audio/klee/skill/sst_taopao3.mp3", "audio/klee/die/sst_klee.mp3",
      "audio/zhongli/skill/sst_dixin_give1.mp3", "audio/zhongli/skill/sst_dixin_give2.mp3",
      "audio/zhongli/skill/sst_dixin_remove.mp3", "audio/zhongli/skill/sst_qianyan_armor.mp3",
      "audio/zhongli/skill/sst_xianyou.mp3", "audio/zhongli/die/sst_zhongli.mp3",
      "audio/eula/skill/sst_langhua_start.mp3",
      "audio/eula/skill/sst_langhua_low1.mp3", "audio/eula/skill/sst_langhua_low2.mp3",
      "audio/eula/skill/sst_langhua_mid1.mp3", "audio/eula/skill/sst_langhua_mid2.mp3",
      "audio/eula/skill/sst_langhua_high1.mp3", "audio/eula/skill/sst_langhua_high2.mp3",
      "audio/eula/die/sst_eula.mp3",
      "audio/zibai/skill/sst_nichi1.mp3",
      "audio/zibai/skill/sst_nichi2.mp3",
      "audio/zibai/skill/sst_nichi3.mp3",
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
      "audio/zibai/skill/sst_yanjian_full_damage1.mp3",
      "audio/zibai/skill/sst_yanjian_full_damage2.mp3",
      "audio/zibai/skill/sst_yanjian_full_damage3.mp3",
      "audio/zibai/skill/sst_yunjian_form1.mp3",
      "audio/zibai/skill/sst_yunjian_form2.mp3",
      "audio/zibai/skill/sst_yunjian_full1.mp3",
      "audio/zibai/skill/sst_yunjian_full2.mp3",
      "audio/zibai/skill/sst_yunjian_full3.mp3",
      "audio/zibai/skill/sst_yunjian_full4.mp3",
      "audio/keqing/skill/sst_kejuan1.mp3", "audio/keqing/skill/sst_kejuan2.mp3",
      "audio/keqing/skill/sst_leili1.mp3", "audio/keqing/skill/sst_leili2.mp3",
      "audio/keqing/skill/sst_yuheng1.mp3", "audio/keqing/skill/sst_yuheng2.mp3", "audio/keqing/die/sst_keqing.mp3",
      "audio/diluc/skill/sst_niyan1.mp3", "audio/diluc/skill/sst_niyan2.mp3", "audio/diluc/skill/sst_niyan3.mp3",
      "audio/diluc/skill/sst_chenxi1.mp3", "audio/diluc/skill/sst_chenxi2.mp3", "audio/diluc/die/sst_diluc.mp3",
      "audio/tighnari/skill/sst_bowu_knowledge.mp3",
      "audio/tighnari/skill/sst_bowu_mistakes.ogg",
      "audio/tighnari/skill/sst_bowu_draw1.mp3",
      "audio/tighnari/skill/sst_bowu_draw2.mp3",
      "audio/tighnari/skill/sst_xunlin_skill1.mp3",
      "audio/tighnari/skill/sst_xunlin_skill2.mp3",
      "audio/tighnari/skill/sst_xunlin_skill3.mp3",
      "audio/tighnari/skill/sst_xunlin_burst1.mp3",
      "audio/tighnari/skill/sst_xunlin_burst2.mp3",
      "audio/tighnari/skill/sst_xunlin_burst3.mp3",
      "audio/tighnari/die/sst_tighnari1.mp3",
      "audio/tighnari/die/sst_tighnari2.mp3",
      "audio/tighnari/die/sst_tighnari3.mp3",
      "audio/shenhe/skill/sst_xinzhai.mp3", "audio/shenhe/skill/sst_yizhou1.mp3",
      "audio/shenhe/skill/sst_yizhou_start_extra.mp3",
      "audio/shenhe/skill/sst_yizhou_move_extra1.mp3",
      "audio/shenhe/skill/sst_yizhou_move_extra2.mp3",
      "audio/shenhe/skill/sst_lingwei_extra1.mp3",
      "audio/shenhe/skill/sst_lingwei_extra2.mp3",
      "audio/shenhe/skill/sst_xinzhai_extra1.mp3",
      "audio/shenhe/skill/sst_xinzhai_extra2.mp3",
      "audio/shenhe/skill/sst_yizhou2.mp3", "audio/shenhe/skill/sst_lingwei.mp3", "audio/shenhe/die/sst_shenhe.mp3",
      "audio/shenhe/die/sst_shenhe_extra1.mp3",
      "audio/shenhe/die/sst_shenhe_extra2.mp3",





      "audio/itto/skill/sst_guiwang_damage.mp3",
      "audio/itto/skill/sst_guiwang1.mp3",
      "audio/itto/skill/sst_guiwang2.mp3",
      "audio/itto/skill/sst_guiwang_hurt1.mp3",
      "audio/itto/skill/sst_guiwang_hurt2.mp3",
      "audio/itto/skill/sst_yongyi1.mp3",
      "audio/itto/skill/sst_yongyi2.mp3",
      "audio/itto/skill/sst_yongyi3.mp3",
      "audio/itto/skill/sst_yongyi4.mp3",
      "audio/itto/skill/sst_yongyi_lose1.mp3",
      "audio/itto/skill/sst_yongyi_lose2.mp3",
      "audio/itto/skill/sst_yongyi_lose3.mp3",
      "audio/itto/die/sst_itto.mp3",
      "audio/itto/skill/sst_guiwang_move1.ogg",
      "audio/itto/skill/sst_guiwang_move2.ogg",
      "audio/navia/die/sst_navia1.mp3",
      "audio/navia/die/sst_navia2.mp3",
      "audio/navia/die/sst_navia3.mp3",
      "audio/navia/skill/sst_cijue_start1.mp3",
      "audio/navia/skill/sst_cijue_start2.mp3",
      "audio/navia/skill/sst_cijue_start3.mp3",
      "audio/navia/skill/sst_cijue_start4.mp3",
      "audio/navia/skill/sst_cijue_start5.mp3",
      "audio/navia/skill/sst_cijue_win1.mp3",
      "audio/navia/skill/sst_cijue_win2.mp3",
      "audio/navia/skill/sst_xianjing_damage1.mp3",
      "audio/navia/skill/sst_xianjing_damage2.mp3",
      "audio/navia/skill/sst_xianjing_damage3.mp3",
      "audio/navia/skill/sst_xianjing_other1.mp3",
      "audio/navia/skill/sst_xianjing_other2.mp3",
      "audio/navia/skill/sst_xianjing_other3.mp3",
      "audio/ayaka/die/sst_ayaka.mp3",
      "audio/ayaka/skill/sst_bailu_party.mp3",
      "audio/ayaka/skill/sst_binghua_take_extra1.mp3",
      "audio/ayaka/skill/sst_binghua_take_extra2.mp3",
      "audio/ayaka/die/sst_ayaka_extra1.mp3",
      "audio/ayaka/die/sst_ayaka_extra2.mp3",
      "audio/ayaka/skill/sst_bailu_extra.mp3",
      "audio/ayaka/skill/sst_bailu.mp3",
      "audio/ayaka/skill/sst_binghua_choice.mp3",
      "audio/ayaka/skill/sst_binghua_intro.mp3",
      "audio/ayaka/skill/sst_binghua_take.mp3",
      "audio/ayaka/skill/sst_moran1.mp3",
      "audio/ayaka/skill/sst_moran2.mp3",
      "audio/ayato/die/sst_ayato.mp3",
      "audio/ayato/skill/sst_sanxing1.mp3",
      "audio/ayato/skill/sst_sanxing2.mp3",
      "audio/ayato/skill/sst_xingjia1.mp3",
      "audio/ayato/skill/sst_xingjia2.mp3",
      "audio/columbina/die/sst_columbina.mp3",
      "audio/columbina/skill/sst_sulv1.mp3",
      "audio/columbina/skill/sst_sulv2.mp3",
      "audio/columbina/skill/sst_xiangchou1.mp3",
      "audio/columbina/skill/sst_xiangchou2.mp3",
      "audio/columbina/skill/sst_xiangchou3.mp3",
      "audio/columbina/skill/sst_xiayin1.mp3",
      "audio/columbina/skill/sst_xiayin2.mp3",
      "audio/columbina/skill/sst_xiayin_flip1.mp3",
      "audio/columbina/skill/sst_xiayin_flip2.mp3",
      "audio/columbina/skill/sst_xiayin_use1.mp3",
      "audio/columbina/skill/sst_xiayin_use2.mp3",
      "audio/columbina/skill/sst_zhenyue_reveal.mp3",
      "audio/kinich/skill/sst_xuanlie_sha_voice1.mp3",
      "audio/kinich/skill/sst_xuanlie_sha_voice2.mp3",
      "audio/kinich/skill/sst_xuanlie_gain_voice1.mp3",
      "audio/kinich/skill/sst_xuanlie_gain_voice2.mp3",
      "audio/kinich/skill/sst_shouxing_yang_voice1.mp3",
      "audio/kinich/skill/sst_shouxing_yang_voice2.mp3",
      "audio/kinich/skill/sst_shouxing_yin_voice1.mp3",
      "audio/kinich/skill/sst_shouxing_yin_voice2.mp3",
      "audio/kinich/die/sst_kinich1.mp3",
      "audio/kinich/die/sst_kinich2.mp3",
      "audio/kokomi/skill/sst_miaosuan_select_voice1.mp3",
      "audio/kokomi/skill/sst_miaosuan_select_voice2.mp3",
      "audio/kokomi/skill/sst_miaosuan_select_voice3.mp3",
      "audio/kokomi/skill/sst_miaosuan_gain_voice1.mp3",
      "audio/kokomi/skill/sst_miaosuan_gain_voice2.mp3",
      "audio/kokomi/skill/sst_miaosuan_draw_voice1.mp3",
      "audio/kokomi/skill/sst_miaosuan_draw_voice2.mp3",
      "audio/kokomi/skill/sst_miaosuan_draw_voice3.mp3",
      "audio/kokomi/skill/sst_haiji1.mp3",
      "audio/kokomi/skill/sst_haiji2.mp3",
      "audio/kokomi/skill/sst_haiji3.mp3",
      "audio/kokomi/die/sst_kokomi1.mp3",
      "audio/kokomi/die/sst_kokomi2.mp3",
      "audio/kokomi/die/sst_kokomi3.mp3",
      "audio/mualani/skill/sst_polang_gain_voice1.mp3",
      "audio/mualani/skill/sst_polang_gain_voice2.mp3",
      "audio/mualani/skill/sst_polang_gain_voice3.mp3",
      "audio/mualani/skill/sst_polang_gain_voice4.mp3",
      "audio/mualani/skill/sst_polang_gain_voice5.mp3",
      "audio/mualani/skill/sst_polang_gain_voice6.mp3",
      "audio/mualani/skill/sst_polang_release_voice1.mp3",
      "audio/mualani/skill/sst_polang_release_voice2.mp3",
      "audio/mualani/skill/sst_polang_release_voice3.mp3",
      "audio/mualani/skill/sst_polang_heavy_voice1.mp3",
      "audio/mualani/skill/sst_polang_heavy_voice2.mp3",
      "audio/mualani/skill/sst_polang_heavy_voice3.mp3",
      "audio/mualani/die/sst_mualani1.mp3",
      "audio/mualani/die/sst_mualani2.mp3",
      "audio/mualani/die/sst_mualani3.mp3",
      "audio/neuvillette/skill/sst_yilong_voice1.mp3",
      "audio/neuvillette/skill/sst_yilong_voice2.mp3",
      "audio/neuvillette/skill/sst_yilong_voice3.mp3",
      "audio/neuvillette/skill/sst_shenpan_voice1.mp3",
      "audio/neuvillette/skill/sst_shenpan_voice2.mp3",
      "audio/neuvillette/skill/sst_shenpan_voice3.mp3",
      "audio/neuvillette/die/sst_neuvillette1.mp3",
      "audio/neuvillette/die/sst_neuvillette2.mp3",
      "audio/neuvillette/die/sst_neuvillette3.mp3",
      "audio/neuvillette/skill/sst_leiyu1.mp3",
      "audio/neuvillette/skill/sst_leiyu2.mp3",
      "audio/chiori/skill/sst_yuxiu1.mp3",
      "audio/chiori/skill/sst_yuxiu2.mp3",
      "audio/chiori/skill/sst_yuxiu3.mp3",
      "audio/chiori/skill/sst_yuxiu_use1.mp3",
      "audio/chiori/skill/sst_yuxiu_use2.mp3",
      "audio/chiori/skill/sst_yuxiu_use3.mp3",
      "audio/chiori/skill/sst_feiren1.mp3",
      "audio/chiori/skill/sst_feiren2.mp3",
      "audio/chiori/skill/sst_feiren3.mp3",
      "audio/chiori/die/sst_chiori1.mp3",
      "audio/chiori/die/sst_chiori2.mp3",
      "audio/chiori/die/sst_chiori3.mp3",
      "audio/xilonen/skill/sst_duanyin1.mp3",
      "audio/xilonen/skill/sst_duanyin2.mp3",
      "audio/xilonen/skill/sst_duanyin3.mp3",
      "audio/xilonen/skill/sst_zhuhun1.mp3",
      "audio/xilonen/skill/sst_zhuhun2.mp3",
      "audio/xilonen/skill/sst_zhuhun3.mp3",
      "audio/xilonen/skill/sst_duanyin_yin_voice1.mp3",
      "audio/xilonen/skill/sst_duanyin_yin_voice2.mp3",
      "audio/xilonen/skill/sst_duanyin_change_voice1.mp3",
      "audio/xilonen/skill/sst_duanyin_change_voice2.mp3",
      "audio/xilonen/die/sst_xilonen1.mp3",
      "audio/xilonen/die/sst_xilonen2.mp3",
      "audio/xilonen/die/sst_xilonen3.mp3",
      "audio/escoffier/skill/sst_xianggao1.mp3",
      "audio/escoffier/skill/sst_xianggao2.mp3",
      "audio/escoffier/skill/sst_xianggao3.mp3",
      "audio/escoffier/skill/sst_tiaoshuang1.mp3",
      "audio/escoffier/skill/sst_tiaoshuang2.mp3",
      "audio/escoffier/skill/sst_tiaoshuang3.mp3",
      "audio/escoffier/skill/sst_tiaoshuang_chengshi1.mp3",
      "audio/escoffier/skill/sst_tiaoshuang_chengshi2.mp3",
      "audio/escoffier/skill/sst_tiaoshuang_chengshi3.mp3",
      "audio/escoffier/die/sst_escoffier1.mp3",
      "audio/escoffier/die/sst_escoffier2.mp3",
      "audio/escoffier/die/sst_escoffier3.mp3",
      "audio/escoffier/skill/sst_tiaoshuang_chengshi4.mp3",
      "audio/baizhu/skill/sst_wenbu1.mp3",
      "audio/baizhu/skill/sst_wenbu2.mp3",
      "audio/baizhu/skill/sst_wenbu3.mp3",
      "audio/baizhu/skill/sst_shiqi1.mp3",
      "audio/baizhu/skill/sst_shiqi2.mp3",
      "audio/baizhu/skill/sst_shiqi3.mp3",
      "audio/baizhu/die/sst_baizhu1.mp3",
      "audio/baizhu/die/sst_baizhu2.mp3",
      "audio/baizhu/die/sst_baizhu3.mp3",
      "audio/baizhu/skill/sst_tongxuan1.mp3",
      "audio/baizhu/skill/sst_tongxuan2.mp3",
      "audio/baizhu/skill/sst_tongxuan3.mp3",
      "audio/lauma/skill/sst_shengyong1.mp3",
      "audio/lauma/skill/sst_shengyong2.mp3",
      "audio/lauma/skill/sst_shengyong3.mp3",
      "audio/lauma/skill/sst_shengyong_draw1.mp3",
      "audio/lauma/skill/sst_shengyong_draw2.mp3",
      "audio/lauma/skill/sst_shengyong_draw3.mp3",
      "audio/lauma/skill/sst_daoge1.mp3",
      "audio/lauma/skill/sst_daoge2.mp3",
      "audio/lauma/skill/sst_daoge3.mp3",
      "audio/lauma/die/sst_lauma1.mp3",
      "audio/lauma/die/sst_lauma2.mp3",
      "audio/lauma/die/sst_lauma3.mp3",
      "audio/yelan/die/sst_yelan1.mp3",
      "audio/yelan/die/sst_yelan2.mp3",
      "audio/yelan/die/sst_yelan3.mp3",
      "audio/yelan/skill/sst_kuanghuo1.mp3",
      "audio/yelan/skill/sst_kuanghuo2.mp3",
      "audio/yelan/skill/sst_kuanghuo3.mp3",
      "audio/yelan/skill/sst_kuanghuo_tax_audio1.mp3",
      "audio/yelan/skill/sst_kuanghuo_tax_audio2.mp3",
      "audio/yelan/skill/sst_kuanghuo_number_audio1.mp3",
      "audio/yelan/skill/sst_kuanghuo_number_audio2.mp3",
      "audio/yelan/skill/sst_yuantu1.mp3",
      "audio/yelan/skill/sst_yuantu2.mp3",
      "audio/yoimiya/die/sst_yoimiya.mp3",
      "audio/yoimiya/skill/sst_huahuo1.mp3",
      "audio/yoimiya/skill/sst_huahuo2.mp3",
      "audio/yoimiya/skill/sst_xiaji.mp3",
      "audio/yoimiya/skill/sst_xiaji_burst1.mp3",
      "audio/yoimiya/skill/sst_xiaji_burst2.mp3",
      "audio/yoimiya/skill/sst_xiaji_burst3.mp3",
    ] },
    intro: "原神原创武将合集。目前收录兹白、芙宁娜、闲云、千织、克洛琳德、希格雯、艾梅莉埃、玛拉妮、基尼奇、希诺宁、恰斯卡、玛薇卡、瓦蕾莎及五种仙家机关。测试版，请先单机验证技能时机。",
    author: "原创武将开发",
    version: EXTENSION_VERSION,
    editable: false,
    connect: true,
  };
  const registerLocalSkills = localCustomization?.install(extension.config, lib, game, _status);
  return extension;
}
