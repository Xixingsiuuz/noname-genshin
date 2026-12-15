import { legacyKokomi } from "./balance.js";
import { get as nativeGet, lib } from "../../../noname.js";

// 旧引擎没有 poptip 系统；只在本扩展描述中提供兼容提示，不修改全局 get。
const escapeTip = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const get = {
  poptip(id) {
    if (typeof nativeGet.poptip === "function") return nativeGet.poptip(id);
    const name =
      characterTranslate[id] ||
      lib.translate[id] ||
      { rule_beishui: "背水", rule_chengshi: "成势" }[id] ||
      id;
    const info = skillTranslateForLegacy[id + "_info"] || lib.translate[id + "_info"] || "";
    return `<span data-fan-legacy-tip="${escapeTip(id)}" title="${escapeTip(info.replace(/<[^>]*>/g, ""))}">【${escapeTip(name)}】</span>`;
  },
};
let skillTranslateForLegacy = {};
if (typeof document !== "undefined")
  document.addEventListener("mouseover", (event) => {
    const node = event.target.closest?.("[data-fan-legacy-tip]");
    if (!node) return;
    const id = node.dataset.fanLegacyTip;
    const name = lib.translate[id] || skillTranslateForLegacy[id] || characterTranslate[id];
    if (name) node.textContent = `【${name}】`;
    node.title = String(lib.translate[id + "_info"] || skillTranslateForLegacy[id + "_info"] || "").replace(
      /<[^>]*>/g,
      "",
    );
  });

export const characterTranslate = {
  sst_shinobu: "久岐忍",
  sst_heizou: "鹿野院平藏",
  sst_yunjin: "云堇",
  sst_gorou: "五郎",
  sst_quanzhen: "犬阵",
  sst_quanzhen_info:
    "出牌阶段开始时，你可以选择任意名角色，直到你的下个回合开始：一名“犬阵”角色使用【杀】指定目标后，其他“犬阵”角色可以展示并交给其一张黑色牌。你以此法交出牌后，此【杀】不计入次数限制。",

  sst_thoma: "托马",
  sst_sara: "九条裟罗",
  sst_yanfei: "烟绯",
  sst_xinyan: "辛焱",
  sst_fischl: "菲谢尔",
  sst_razor: "雷泽",
  sst_barbara: "芭芭拉",
  sst_ningguang: "凝光",
  sst_noelle: "诺艾尔",
  sst_chongyun: "重云",
  sst_sucrose: "砂糖",
  sst_huifeng: "慧风",
  sst_xingluo: "星落",
  sst_xingluo_info:
    "蓄力技（0/4），出牌阶段开始时，你可以移除至少3个蓄力点并选择一名其他角色，弃置其等量张牌，然后对其造成1点伤害。以此法弃置红色牌时，你失去1点体力。",
  sst_quxie: "驱邪",
  sst_quxie_info:
    "锁定技，你距离1以内的角色成为其他角色使用【杀】的目标后，此【杀】的使用者选择一项：弃置一张基本牌；令此杀对该目标无效。然后你获得1个蓄力点。",
  sst_huifeng_info:
    "每回合限两次，一名角色受到属性伤害时，你可以令该角色的上家和下家依次进入连环状态，若已处于连环状态则改为受到你造成的1点相同属性的伤害。",
  sst_shikong: "失控",
  sst_shikong_info:
    "锁定技，处于连环状态的角色受到属性伤害后，其弃置X张牌，然后你摸一张牌（X为本回合受到过属性伤害的角色数）。",
  sst_xingqiu: "行秋",
  sst_kangkai: "慷慨",
  sst_kangkai_info:
    "你距离1以内的角色使用【杀】指定一名角色为目标时，你可以令使用者摸一张牌。然后你展示并交给其一张牌，若此牌为装备牌，该角色可以使用之。",
  sst_yulian: "雨帘",
  sst_yulian_info: "锁定技，每回合结束时，你将手牌摸至四张。",
  sst_bennett: "班尼特",
  sst_xiangling: "香菱",
  sst_kaeya: "凯亚",
  sst_amber: "安柏",
  sst_lisa: "丽莎",
  sst_guancang: "馆藏",
  sst_guancang_info:
    "出牌阶段限一次，你可以令手牌数不大于你的所有其他角色依次选择一项：交给你一张锦囊牌；受到1点雷电伤害。",
  sst_wucha: "午茶",
  sst_wucha_info: "出牌阶段结束时，若你本阶段未使用过【杀】，你回复1点体力。",
  sst_kirara: "绮良良",
  sst_freminet: "菲米尼",
  sst_gaming: "嘉明",
  sst_kachina: "卡齐娜",
  sst_sethos: "赛索斯",
  sst_lynette: "琳妮特",
  sst_charlotte: "夏洛蒂",
  sst_dahlia: "塔利雅",
  sst_ororon: "欧洛伦",
  sst_iansan: "伊安珊",
  sst_ifa: "伊法",
  sst_lanyan: "蓝砚",
  sst_prune: "布伦妮",
  sst_illuga: "叶洛亚",
  sst_cyno: "赛诺",
  sst_mokuai_ceshi: "模块测试",
  sst_alhaitham: "艾尔海森",
  sst_dehya: "迪希雅",
  sst_sp_sandrone: "SP桑多涅",
  sst_sp_sandrone_prefix: "SP",
  sst_sandrone: "桑多涅",
  sst_linnea: "莉奈娅",
  sst_tighnari: "提纳里",
  sst_mona: "莫娜",
  sst_qiqi: "七七",
  sst_jean: "琴",
  sst_xiao: "魈",
  sst_itto: "荒泷一斗",
  sst_yaemiko: "八重神子",
  sst_xilonen: "希诺宁",
  sst_kinich: "基尼奇",
  sst_mualani: "玛拉妮",
  sst_emilie: "艾梅莉埃",
  sst_sigewinne: "希格雯",
  sst_chevreuse: "夏沃蕾",
  sst_hewei: "合围",
  sst_hewei_info:
    "出牌阶段限一次，你可以选择一名角色，你与其攻击范围内均包含的角色各弃置一张牌，然后这些角色进入连环状态。",
  sst_guzhen: "固阵",
  sst_guzhen_info:
    "一名角色受到火焰/雷电伤害后，若其本局游戏受到过雷电/火焰伤害，你可以令一名角色摸两张牌或回复1点体力。",
  sst_furina: "芙宁娜",
  sst_xianyun: "闲云",
  sst_chiori: "千织",
  sst_clorinde: "克洛琳德",
  sst_albedo: "阿贝多",
  sst_citlali_revised: "茜特菈莉",
  sst_ganyu: "甘雨",
  sst_hutao: "胡桃",
  sst_yelan: "夜兰",
  sst_ajax: "阿贾克斯",
  sst_keqing: "刻晴",
  sst_zhongli: "钟离",
  sst_ayato: "神里绫人",
  sst_raiden: "雷电影",
  sst_venti: "温迪",
  sst_nilou: "妮露",
  sst_baizhu: "白术",
  sst_varka: "法尔伽",
  sst_zibai: "兹白",
  sst_nefer: "奈芙尔",
  sst_columbina: "哥伦比娅",
  sst_flins: "菲林斯",
  sst_chasca: "恰斯卡",
  sst_lauma: "菈乌玛",
  sst_ineffa: "伊涅芙",
  sst_navia: "娜维娅",
  sst_navia_prefix: "明花蔓舵",
  sst_lyney: "林尼",
  sst_lyney_prefix: "惑光幻戏",
  sst_arlecchino: "阿蕾奇诺",
  sst_mavuika: "玛薇卡",
  sst_varesa: "瓦蕾莎",
  sst_escoffier: "爱可菲",
  sst_jahoda: "雅珂达",
  sst_aino: "爱诺",
  sst_skirk: "丝柯克",
  sst_skirk_prefix: "虚渊暗星",
  sst_neuvillette: "那维莱特",
  sst_neuvillette_prefix: "谕告的潮音",
  sst_wriothesley: "莱欧斯利",
  sst_wriothesley_prefix: "寂罪的密使",
  sst_mizuki: "梦见月瑞希",
  sst_mizuki_prefix: "绮梦缱绻",
  sst_nahida: "纳西妲",
  sst_nahida_prefix: "白草净华",
  sst_ayaka: "神里绫华",
  sst_shenhe: "申鹤",
  sst_yoimiya: "宵宫",
  sst_diluc: "迪卢克",
  sst_eula: "优菈",
  sst_kazuha: "枫原万叶",
  sst_kokomi: "珊瑚宫心海",
  sst_klee: "可莉",
  sst_nicole: "尼可",
  sst_re_zhongli: "钟离",
  sst_wanderer: "流浪者",
  sst_durin: "杜林",
};

export function miaosuanText() {
  if (legacyKokomi())
    return `每轮开始时，你可以秘密选择一名角色，本轮结束时，若该角色本轮内回复过体力或体力值已满，你获得每种${get.poptip("rule_zhinang")}牌各一张，然后将至多等量张手牌交给该角色。${get.poptip("rule_chengshi")}：将一种不为${get.poptip("rule_zhinang")}牌的锦囊牌名记录为智囊牌。`;
  return `每轮开始时，你可以秘密选择一名角色。直到本轮结束，每回合结束时，若该角色本回合内回复过体力或体力值已满，你摸一张牌。${get.poptip("rule_chengshi")}：你从牌堆随机获得一张${get.poptip("rule_zhinang")}牌，然后可以将此牌交给一名其他角色。`;
}

export function createSkillTranslate() {
  const duck = get.poptip("sst_zhongquanchujiya");
  return (skillTranslateForLegacy = {
    sst_tongcai: "通才",
    sst_tongcai_record: "通才",
    sst_geshe: "割舍",
    sst_tongcai_info: `回合结束时，若本回合进入弃牌堆的牌包含所有花色或类别，你可以将其中任意张牌交给等量名角色各一张。${get.poptip("rule_chengshi")}：令一名其他角色翻面。`,
    sst_geshe_info:
      "转换技，出牌阶段限一次，<br>阳：你可以失去1点体力，然后弃置一名角色区域内的两张牌；<br>阴：你可以回复1点体力，然后弃置一名角色区域内的一张牌。",
    sst_kanpo: "勘破",
    sst_luxin: "戮心",
    sst_kanpo_info:
      "出牌阶段开始时，你可以破解一名其他角色的至多三条线索，然后从牌堆，弃牌堆，其他角色区域内获得对应的牌。",
    sst_luxin_info:
      "你使用【杀】指定一名角色为目标时，可以观看其手牌，弃置其中一张牌，然后若你本阶段【勘破】破解过该角色的所有线索：弃置其所有与此牌颜色相同的牌。",
    sst_zhuanqu: "撰曲",
    sst_yanyi: "演义",
    sst_zhuanqu_info: "每回合结束时，你可以记录一个本回合被使用过且未记录的基本或普通锦囊的牌名。",
    sst_yanyi_info:
      "锁定技，出牌阶段结束时，若【撰曲】有记录的牌名，你选择一项：弃置X张牌，令一名角色依次视为使用【撰曲】记录的牌名的牌；你与一名其他角色轮流各摸一张牌，直到你们累计以此法获得X张牌（X为记录的牌名数）。然后清除【撰曲】记录。",
    sst_yindu: "引渡",
    sst_yindu_info:
      "其他角色造成伤害时，你可以弃置一张武器牌或失去1点体力，令其选择一项：受到你造成的1点伤害；防止此伤害。",
    sst_jiachen: "家臣",
    sst_jiachen_info: "每回合限一次，一名角色失去装备牌后，你可以令其获得1点护甲。",
    sst_yanzhen: "严阵",
    sst_yanzhen_place: "严阵",
    sst_yanzhen_info: `锁定技，当你失去手牌中的黑色【杀】后，将这些牌置入你空置的装备栏。一名角色的出牌阶段开始时，你可以令其获得你装备区的一张黑色牌，然后令其进行“${get.poptip("rule_zhengsu")}”。`,
    sst_wojie: "我界",
    sst_wojie_info: "当你失去装备区的黑色牌后，你可以弃置至多X名角色各一张牌（X为此技能本回合发动的次数）。",
    sst_danhuo: "丹火",
    sst_danhuo_burn: "丹火",
    sst_danhuo_info:
      "当你使用【杀】指定目标后，你可以将一名目标角色的一张牌置于你的武将牌上。出牌阶段限一次，你可以移去武将牌上四张花色各不相同的牌，然后对一名角色造成1点火焰伤害。",
    sst_fashou: "法兽",
    sst_fashou_info:
      "每回合限一次，一名角色于使用伤害牌的结算过程中获得牌后，你可以将其获得的牌置于你的武将牌上。",
    sst_yaobai: "摇摆",
    sst_yaobai_info:
      "出牌阶段开始时，你可以令所有其他角色同时选择摸一张牌或弃置一张牌，然后你选择一个方向并摸X张牌（X为那个方向上连续选择摸牌的角色数）。",
    sst_gaoge: "高歌",
    sst_gaoge_info: "出牌阶段，你可以多使用已损失体力值数量张【杀】。",
    sst_dunying: "遁影",
    sst_dunying_info:
      "每轮各限一次，一名角色的回合结束时，若该角色手牌数：大于你，你可以令其弃置X张牌，你获得等量张" +
      get.poptip("ying") +
      "（X为其与你手牌数之差）；小于你，你可以与其交换手牌。",
    sst_yexun: "夜巡",
    sst_yexun_info: "一名角色成为非虚拟【杀】的目标后，你可以视为对其使用一张雷【杀】。",
    sst_simeng: "似梦",
    sst_simeng_info:
      "使命技，摸牌阶段，你多摸你的手牌上限数张牌，然后你的手牌上限-1。<br>成功：当你造成伤害后，若你的手牌数和手牌上限均为0，你获得技能" +
      get.poptip("sst_ruzhen") +
      "。<br>失败：当你进入濒死状态时，使命失败。",
    sst_ruzhen: "如真",
    sst_ruzhen_info: "锁定技，牌堆底的四张牌对你可见，你可以将这些牌如手牌般使用或打出",
    sst_simeng_limit: "似梦",
    sst_barbara: "芭芭拉",
    sst_beidou: "北斗",
    sst_diona: "迪奥娜",
    sst_yizhi: "一掷",
    sst_yanchang: "演唱",
    sst_yanchang_info:
      "锁定技，你距离1以内的角色始终处于连环状态。这些角色的出牌阶段开始时，可以回复1点体力，然后交给你一张牌。",
    sst_anke: "安可",
    sst_anke_info:
      "当你回复体力后，你可以选择一项：令你距离1以内的角色各摸一张牌；直到你的下个回合开始，你计算与其他角色的距离-1。",
    sst_talang_release: "踏浪",
    sst_talang: "踏浪",
    sst_talang_info:
      "蓄力技（0/2），<br>1.出牌阶段开始时，你获得1个蓄力点。<br>2.当你响应其他角色使用的牌后，你获得2个蓄力点。<br>3.出牌阶段，或当你获得蓄力点后，你可以消耗2个蓄力点，对一名角色造成1点雷电伤害。",
    sst_tetiao: "特调",
    sst_tetiao_info:
      "准备阶段，所有其他角色同时选择是否摸一张牌。直到本回合结束，你使用基本牌或普通锦囊牌指定唯一目标时，你可以令任意名以此法摸牌的角色也成为此牌的目标。",
    sst_zuixiang: "醉相",
    sst_zuixiang_info: "其他角色造成大于1点的伤害后，你可以令其失去1点体力。",
    sst_yizhi_info:
      "蓄力技（3/3），一名角色受到会令其进入濒死状态的伤害时，你可以消耗3个蓄力点并弃置所有手牌（无牌则不弃），防止此伤害，然后对当前回合角色造成1点伤害。",
    sst_tianquan: "天权",
    sst_tianquan_info:
      "锁定技，你的手牌上限+X。每轮开始时，你获得1个蓄力点，然后摸X张牌（X为你的蓄力点数）。",
    sst_saochu: "扫除",
    sst_saochu_info: "锁定技，你使用的【杀】可以选择攻击范围内的所有角色为目标。",
    sst_nvpu: "女仆",
    sst_nvpu_info: "你使用【杀】对一名角色造成伤害后，你可以令一名角色摸一张牌或回复1点体力。",
    sst_bennett_suits: "花色",
    sst_kaituo: "开拓",
    sst_kaituo_info:
      "锁定技，你使用牌时，若此牌与本回合被使用过其他牌的花色：均不同，你摸一张牌；任意一个相同，你弃置两张牌或受到1点无来源伤害。",
    sst_recheng: "热诚",
    sst_recheng_info:
      "每回合限一次，当你受到伤害后，你可以观看牌堆顶X张牌，然后将这些牌交给任意角色（X为本回合被使用过牌的花色数）。",
    sst_lengren: "冷刃",
    sst_lengren_info: "你使用【杀】对一名角色造成伤害时，你可以依次弃置该角色两张牌。",
    sst_cangfeng: "藏锋",
    sst_cangfeng_info:
      "出牌阶段限一次，你可以亮出牌堆顶的四张牌并秘密选择其中一张，令一名其他角色获得至少一张亮出的牌，你获得其余的牌。该角色以此法获得你选择的牌时，将其获得的牌弃置，然后你视为对其使用一张【杀】。",
    sst_zhencha: "侦察",
    sst_zhencha_info:
      "出牌阶段限一次，你可以观看一名其他角色至多X张手牌，将已标记的牌弃置，然后标记其余观看的牌（X为你的攻击范围）。",
    sst_guanjun: "冠军",
    sst_guanjun_info: "锁定技，每轮开始时，你执行一个额外回合。",
    sst_bohe: "狛荷",
    sst_bohe_info:
      "出牌阶段限一次，你可以交给一名其他角色一张牌并展示之。该角色使用此牌时，你摸X张牌并回复1点体力（X为此牌在该角色手牌中经过的结束阶段数，至多为5）。",
    sst_bupa: "不趴",
    sst_bupa_info: "当你受到伤害时，你可以弃置两张牌，令此伤害-1。",
    sst_shenqian: "深潜",
    sst_shenqian_info:
      "当你使用牌指定目标后，观看牌堆底的三张牌，并将其中一张置于牌堆顶。当你成为一张牌的目标后，摸一张牌。",
    sst_wushou: "舞兽",
    sst_wushou_info:
      "出牌阶段限一次，你可以令任意角色议事，若议事结果为红色且所有意见相同，这些角色依次将其展示牌当【杀】使用；否则，这些角色各摸一张牌。",
    sst_baobiao: "保镖",
    sst_baobiao_tag: "镖",
    sst_baobiao_info: "锁定技，你的牌置入弃牌堆后，若此牌被展示过，你获得之。",
    sst_baishi: "拜师",
    sst_baishi_info: "出牌阶段限一次，你可以选择一名角色，你与其手牌数较少者将手牌摸至与对方相同。",
    sst_zhuanzhuan: "转转",
    sst_zhuanzhuan_info:
      "结束阶段，若场上装备区有牌的角色数不少于2，你可以令这些角色同时选择一项：将装备区的一张牌置入下一名此技能目标的装备区；受到你造成的1点伤害。",
    sst_daiji: "待机",
    sst_daiji_info: "锁定技，其他角色于出牌阶段对你使用牌后，若你未响应，本阶段结束。",
    sst_qiaoshi: "巧施",
    sst_qiaoshi_info:
      "出牌阶段限一次，你可以移动场上一张装备牌，并摸等于移入的区域牌数张牌。然后若场上有其他区域与此区域的牌数相同，则将这些区域的牌置入弃牌堆。",

    sst_yinlu_effect: "路",
    sst_yinlu: "引路",
    sst_yinlu_info:
      "每轮限一次，一名角色的回合结束时，你可以弃置X张牌，令其执行一个额外回合，此回合内其使用额定回合未使用过的花色的牌无距离和次数限制（X为4-其额定回合使用过牌的花色数）。",
    sst_guixian: "归贤",
    sst_guixian_info: "你使用的【杀】结算后若未造成伤害，你可以将此牌交给一名其他角色并摸一张牌。",
    sst_zhenxiang: "真相",
    sst_zhenxiang_cards: "真相",
    sst_zhenxiang_info:
      "出牌阶段开始时，你可以将一名角色的X张牌置于其武将牌上。你使用牌指定该角色为目标时，移去其中一张。回合结束时，若其武将牌上有牌，其获得之，然后你弃置X张牌；否则，你摸X张牌（X为任意值）。",
    sst_baoshe: "报社",
    sst_baoshe_info: "出牌阶段限一次，你可以令手牌数大于你的角色依次选择是否交给你一张牌。",
    sst_zhuji: "祝祭",
    sst_zhuji_info:
      "出牌阶段开始时，你可以令所有其他角色各选择是否交给你一张手牌，然后你视为使用一张以你和以此法交出牌的角色为目标的【五谷丰登】。",
    sst_haoshi: "好事",
    sst_haoshi_info:
      "出牌阶段，你可以将X张牌当一张任意普通锦囊牌使用，只能指定本回合未成为过你使用牌目标的角色为目标（X未本回合未成为过你使用牌目标的角色数）。",
    sst_cangmi: "藏蜜",
    sst_cangmi_info:
      "准备阶段，你可以将至多两张牌或牌堆顶的X张牌置于你的武将牌上（X为你武将牌上的牌数）。结束阶段，若你武将牌上的牌数大于体力值，你将这些牌分配给任意角色。",
    sst_tonggan: "通感",
    sst_tonggan_info: "当你一次性获得/失去至少两张牌后，你可以令一名角色摸/弃置一张牌。",
    sst_yujie: "羽结",
    sst_yujie_info:
      "出牌阶段开始时，你可以令一名手牌数少于你的角色摸两张牌，然后其交给你其中一张牌并展示之。你使用此牌后，若另一张牌不在该角色的手牌中，你摸两张牌。",
    sst_jijiu: "疾救",
    sst_jijiu_info: "你的回合外，你可以将一张黑色牌当【桃】使用。",
    sst_yujie_tag: "羽结",
    sst_liemo: "猎魔",
    sst_liemo_info:
      "出牌阶段，你可以视为对一名本回合未以此法选择过的其他角色使用一张【火攻】，此牌结算后若未造成伤害，该角色可以交给你其展示的牌。",
    sst_rumo: "入魔",
    sst_rumo_info:
      "锁定技，结束阶段，若你本回合对其他角色造成过伤害，你弃置这些角色各一张牌；否则，你和本回合失去过牌的角色各摸一张牌。",
    sst_yinling: "银翎",
    sst_yinling_tag: "翎",
    sst_yinling_info:
      "回合结束时，你可以将本回合进入弃牌堆的两张花色相同的牌交给一名角色，称为“翎”。直到你的下个回合开始，一名角色使用或打出“翎”时，其与你各摸一张牌。",
    sst_pixie: "辟邪",
    sst_pixie_info: "锁定技，一名角色受到属性伤害时，该角色弃置一张“翎”，防止之。",
    sst_xunye: "巡夜",
    sst_xunye_info:
      "一名角色成为【杀】的目标后，你可以弃置至多两张牌，若如此做，此【杀】结算后：若未对其造成伤害，你摸X张牌并弃置此【杀】使用者X张牌（X为你以此法弃置的牌数）；否则，目标角色摸一张牌。",
    sst_tuoshen: "脱身",
    sst_tuoshen_info:
      "每轮限一次，当你的牌被弃置后，你可以令攻击范围内的一名角色获得之，然后其下次使用牌指定你为目标时，取消之。",
    sst_tuoshen_pending: "脱身",
    sst_haigou: "海钩",
    sst_haigou_info:
      "出牌阶段限一次，你可以弃置任意张牌并展示一名其他角色等量张手牌，其依次对你使用展示的【杀】，然后你获得其余的牌。",
    sst_baozang: "宝藏",
    sst_baozang_info: "每回合结束时，若你已受伤且手牌数小于体力值，你摸一张牌并回复1点体力。",
    sst_miaoxie: "妙械",
    sst_miaoxie_info: "出牌阶段结束时，你可以使用一张本回合置入弃牌堆的装备牌。",
    sst_chongya: "冲鸭",
    sst_chongya_move: "冲鸭",
    sst_zhongquanchujiya_guard: "重拳出击鸭",
    sst_chongya_info: `准备阶段，若场上没有${duck}，你可以弃置两张牌，从游戏外获得并使用之。<br>出牌阶段限一次，你可以将装备区的此牌置入一名其他角色的装备区（可替换原装备）。此牌进入弃牌堆时，将其销毁。`,

    sst_weijing: "未竟",
    sst_weijing_info:
      "当你造成或受到伤害后，你可以亮出牌堆顶的两张牌，获得其中一张，将另一张牌置于你的武将牌上。",
    sst_hundun: "混沌",
    sst_hundun_info:
      "锁定技，你使用一张基本牌或普通锦囊牌指定目标时，移去你武将牌上一张与此牌颜色相同的牌，若场上有未成为此牌目标的合法目标角色，令其中一名角色也成为此牌的目标；否则，此牌多结算一次。",
    sst_weijing_cards: "未竟",
    sst_zixu: "自叙",
    sst_zixu_backup: "自叙",
    sst_zixu_info: "出牌阶段限一次，你可以选择一项：获得武将牌上的一张牌；将一张牌置于你的武将牌上。",
    sst_lengfeng: "冷风",
    sst_lengfeng_info: "你对其他角色造成伤害时，该角色可以弃置两张牌，然后此伤害-1。",
    sst_zhaohuan: "召唤",
    sst_zhaohuan_info:
      "锁定技，游戏开始时，你弃置所有手牌，展示收藏的“召唤王卡牌包”，选择一个获得相应的牌，然后随机将六个其他“卡牌包”扣置于你的武将牌上。出牌阶段开始时，你随机获得一个武将牌上的“卡牌包”，若无牌可获得则你死亡。“召唤王”衍生牌置入弃牌堆时，将其销毁。",
    sst_zhaohuan_reserve: "卡牌包",
    sst_ceshi: "测试",
    sst_ceshi_info:
      "出牌阶段，你可以选择一项：<br>1.获得任意张牌；<br>2.摸至多十张牌；<br>3.获得【原神】扩展的一个技能；<br>4.获得【原神】扩展的任意张衍生牌；<br>5.调整你的体力值和上限为任意值；<br>6.将任意张牌交给一名其他角色。",
    sst_biesi: "别死",
    sst_biesi_info: "当你死亡后，你可以复活，然后调整体力至体力上限。",
    sst_zhengyan: "诤言",
    sst_zhengyan_info: "锁定技，你使用的黑色牌不可被响应，红色牌造成的伤害+1。",
    sst_jipin: "济贫",
    sst_jipin_info:
      "出牌阶段限一次，你可以摸一张牌；或者将一张【桃】交给一名已受伤的其他角色，然后摸三张牌。",
    sst_chizong: "炽鬃",
    sst_chizong_give: "炽鬃",
    sst_chizong_info: "其他角色的出牌阶段限一次，其可以交给你一张装备牌，然后你视为使用一张【杀】。",
    sst_shixue: "狮血",
    sst_shixue_info:
      "每回合限一次，与你距离1以内的角色受到伤害后，若你的体力值不小于体力上限的一半，你可以失去1点体力，令该角色回复1点体力；否则，你回复1点体力。",
    sst_shixin: "失心",
    sst_shixin_info: "锁定技，你对对你造成过伤害的角色使用牌无距离和次数限制。",
    sst_xunshen: "寻神",
    sst_xunshen_info: "锁定技，你的手牌数始终为2。摸牌阶段，你失去1点体力，然后少摸两张牌。",
    sst_genchu: "根除",
    sst_genchu_info:
      "使命技。每回合限一次，你对其他角色造成伤害后，可以弃置你与其区域内各一张牌。<br>成功：当你进入濒死状态时，回复体力至1点，然后失去【寻神】，获得" +
      get.poptip("sst_wendao") +
      "。<br>失败：当你杀死一名角色后，【寻神】中的“2”改为“4”。",
    sst_wendao: "问道",
    sst_wendao_info: "锁定技，你的手牌数至少为2。摸牌阶段，你回复1点体力，然后多摸两张牌。",
    sst_re_dixin: "地心",
    sst_re_dixin_give: "地心·获得护甲",
    sst_re_dixin_remove: "地心·移除护甲",
    sst_re_dixin_info:
      "出牌阶段限两次，你可以选择一项：1.失去1点体力，令你与一名角色各获得1点护甲；2.移除一名其他角色的护甲。",
    sst_dingqi: "定契",
    sst_dingqi_contract: "契",
    sst_dingqi_info:
      "准备阶段，你可以将一张牌置于一名角色的武将牌上，称为“契”。在该角色的以下时机，将这些“契”置入弃堆并执行对应效果：受到伤害时，防止此伤害；回合结束时，摸X张牌（X为其体力值且至多为5）。",
    sst_re_xianyou: "闲游",
    sst_re_xianyou_info: "主公技，出牌阶段限一次，你可以弃置一名其他蜀势力角色区域内的一张牌。然后摸两张牌。",
    "#sst_huanwu1": "我看懂了。",
    "#sst_huanwu2": "别说谎。",
    "#sst_huanwu3": "真言如影。",
    "#sst_miwen1": "欺谎的唤声。",
    "#sst_miwen2": "索见诸心。",
    "#sst_miwen3": "如是观想，真谜具解。",
    "#sst_nefer1:die": "黄沙…追上我了…",
    "#sst_nefer2:die": "无解的…谜题…",
    "#sst_nefer3:die": "能预见的…结局…",
    "#sst_huanwu_use_voice1": "剖析时间。",
    "#sst_huanwu_use_voice2": "原来如此。",
    "#sst_huanwu_use_voice3": "说点真话。",
    sst_sp_xigou: "析构",
    sst_sp_xigou_info:
      "锁定技，你使用或打出非虚拟且非转化的牌结算后，记录此牌的点数，花色，类别。每名角色回合结束后，若你的记录包含全部：<br>点数，你随机获得所有点数的牌各一张；<br>花色，你随机获得所有花色的牌各一张；<br>类别，你随机获得所有类别的牌各一张；<br>那之后，清除对应的记录。",
    sst_sp_wanli: "万理",
    sst_sp_wanli_info:
      "结束阶段，你可以删除【析构】中的点数，花色，类别中的一项的一个记录，然后依次为其他两项各添加一个你选择的记录。",
    sst_sp_yaoyue: "邀月",
    sst_sp_yaoyue_info:
      "出牌阶段限一次，你可以选择任意名女性角色和至多两名男性角色，获得其各一张手牌，然后依次交给这些角色各一张牌。",
    sst_xigou: "析构",
    sst_xigou_info:
      "锁定技，你使用或打出非虚拟且非转化的牌时，依次记录此牌的点数、花色和类别中的一项。你记录类别后，从牌堆和其他角色区域内获得所有与你记录的点数、花色和类别均相同的牌，若没有获得牌则摸两张牌。然后清除所有记录值。",
    sst_wanli: "万理",
    sst_wanli_info: `出牌阶段限一次，你可以修改【析构】中一个已记录的点数或花色为任意值；或令下一次因【析构】获得牌时也能从弃牌堆获得。若【析构】中仅有类别未记录，你可以${get.poptip("rule_beishui")}：你失去1点体力，然后为【析构】执行一次类别记录（记录值由你选择）。`,
    sst_yaoyue: "邀月",
    sst_yaoyue_info:
      "出牌阶段开始时，你可以选择任意名女性角色和至多两名男性角色，获得其各一张手牌，然后依次交给这些角色各一张牌。",
    sst_tianlin: "天霖",
    sst_tianlin_convert: "天霖",
    sst_tianlin_info:
      "锁定技，每轮开始时，你选择一个本局游戏未选择过的基本牌或普通锦囊牌的牌名，直到本轮结束：每名角色的出牌阶段限一次，其可以将一种颜色的所有手牌当此牌名的牌使用，结算后你摸一张牌。",
    sst_duanyu: "断羽",
    sst_duanyu_info: `使命技，防止你受到本轮【天霖】所选的牌造成的伤害。<br>成功：若【天霖】已选择所有牌名，你的阵营胜利。<br>失败：当你受到伤害时，防止此伤害并摸两张牌，然后获得技能${get.poptip("sst_xuanji")}，并修改【天霖】中“直到本轮结束”后的效果为：当其他角色本回合首次使用牌名被【天霖】选择过，且非转化的牌指定目标时，你于此牌结算后将其置于你的武将牌上，称为“忆”，然后你摸一张牌。`,
    sst_xuanji: "喧寂",
    sst_xuanji_info:
      "结束阶段，若你的武将牌上有“忆”，所有其他角色可以依次选择一项，失去1点体力，或者令你摸两张牌。直到回合结束，做出选择的角色受到你造成的伤害时，防止之。那之后，你按置入的顺序依次使用所有“忆”牌（无距离限制），然后将其余的“忆”置入弃牌堆。",

    visible_sst_bowen: "明置牌",
    sst_bowen: "博闻",
    sst_bowen_convert: "博闻",
    sst_bowen_convert_backup: "博闻",
    sst_bowen_info:
      "每轮开始时，你可以明置一名角色的一张手牌，或者选择其已经明置的一张手牌，若该牌类型为基本牌或锦囊牌，你记录此牌名。每回合限一次，你可以将一张牌当任意一张已记录牌名的牌使用或打出。",
    sst_shizhi: "识谶",
    sst_shizhi_disabled: "识谶",
    sst_shizhi_info:
      "当有角色成为【博闻】已记录的伤害牌的目标时，你可以选择一项：摸一张牌；取消该目标，然后此技能失效直到本轮结束。",
    sst_yingxin: "映心",
    sst_yingxin_share: "映心",
    sst_yingxin_draw: "映心",
    sst_yingxin_hand: "映心",
    sst_yingxin_info:
      "锁定技，游戏开始时，你选择一名其他角色，你与其可以如手牌般使用或打出对方的手牌，且失去最后的手牌时摸一张牌。",
    sst_zhuyao: "诸曜",
    sst_bowu: "博物",
    sst_bowu_draw: "博物",
    sst_bowu_info:
      "出牌阶段开始时，你可以展示一名其他角色一张手牌，然后你于回合内使用此类别的牌时，摸一张牌。",
    sst_xunlin: "巡林",
    sst_xunlin_info: "每回合限一次，你可以将一张♦牌当任意基本牌使用或打出。",
    sst_jiaolian: "教练",
    sst_jiaolian_info: `出牌阶段结束时，若本阶段你使用过：红色牌，你回复1点体力；黑色牌，你摸两张牌。${get.poptip("rule_chengshi")}：你可以令一名其他角色获得此技能直到其回合结束。`,
    sst_liliang: "力量",
    sst_liliang_info: "每轮限一次，当你受到伤害后，你摸一张牌，手牌上限+1。",
    sst_liliang_limit: "力量",
    sst_liliang_limit_info: "手牌上限增加。",
    sst_zhuyao_info: `锁定技，当你失去最后的手牌后，若这些牌中：有黑色牌，你令一名角色失去1点体力；有红色牌，你与【映心】角色各摸一张牌。${get.poptip("rule_chengshi")}：直到你的下个回合开始，你视为拥有${get.poptip("sst_citlali_lianying")}。`,
    sst_citlali_lianying: "连营",
    sst_citlali_lianying_info:
      "其他角色的回合结束时，你可以观看牌堆顶的X张牌，然后将这些牌交给任意角色（X为你本回合失去的牌数+1，至多为5）。",
    sst_miyan: "谜烟",
    sst_miyan_backup: "谜烟",
    sst_miyan_revised: "谜烟",
    sst_miyan_revised_backup: "谜烟",
    sst_miyan_revised_info:
      "每回合限一次，当你或【映心】角色受到伤害后，若你的武将牌正面朝上，你可以弃置所有手牌，视为使用任意一张普通锦囊牌，然后你翻面，并从牌堆中随机获得一张基本牌。",
    sst_miyan_info:
      "当你或【映心】角色受到伤害后，若你的武将牌正面朝上，你可以将所有手牌当任意一张基本牌或普通锦囊牌使用，然后你翻面，并从牌堆中随机获得一张基本牌。",
    sst_jiliu: "激流",
    sst_jiliu_info: "每当你成为其他角色使用牌的目标后，其他角色计算与你的距离+1，直到你的回合结束。",
    sst_jiliu_distance: "激流",
    sst_shuijing: "水镜",
    sst_shuijing_info:
      "准备阶段，你可以选择一项，然后于结束阶段执行另一项：观看牌堆顶的5张牌，然后将这些牌以任意顺序置于牌堆顶；摸一张牌。",
    sst_qiyun: "奇韵",
    sst_qiyun_info:
      "出牌阶段限X次，当你使用一张牌时，随机获得一张与此牌的类型和牌名字数均相同，且本回合你未使用过的牌（X为你已损失的体力值）。",
    sst_wangsheng: "往生",
    sst_wangsheng_info: "锁定技，所有角色因弃置而进入弃牌堆的牌，改为置入弃牌堆。",
    sst_youdie: "幽蝶",
    sst_youdie_info:
      "限定技，当你进入濒死状态时，你可以将体力回复至1点，那之后，你本局游戏使用红色牌造成的伤害+1。",
    sst_youdie_damage: "幽蝶",
    sst_liutian: "流天",
    sst_liutian_info:
      "蓄力技（1/2），出牌阶段限一次，你可以消耗1个蓄力点，令你本回合使用的下一张【杀】无距离限制且造成的伤害+1。",
    sst_linji: "麟迹",
    sst_linji_info:
      "每轮限一次，其他角色的准备阶段，你可以摸一张牌或者获得1个蓄力点，然后本回合内该角色与你计算距离+1，不能对你使用【顺手牵羊】。",
    sst_xingzuo: "星佐",
    sst_xingzuo_info:
      "其他角色的弃牌阶段结束时，若其本回合未对你造成过伤害，你可以获得一张此阶段因弃置而置入弃牌堆的牌。",
    sst_jingwu: "精武",
    sst_jingwu_sha: "精武",
    sst_jingwu_sha_backup: "精武",
    sst_jingwu_shan: "精武",
    sst_jingwu_info:
      "你可以将一张装备牌当【杀】或【闪】使用或打出。当你发动【精武】时，依次执行以下效果中的一个：获得目标的一张手牌；对目标造成1点伤害；摸两张牌。那之后，目标进入连环状态。",
    sst_kuanglan: "狂澜",
    sst_kuanglan_repay: "狂澜",
    sst_kuanglan_info:
      "出牌阶段限一次，你可以令你每个空置的装备栏随机获得并使用一张装备牌，本回合结束时，你失去X点体力（X为此技能本局游戏发动过的次数）。",
    sst_huohua: "火花",
    sst_huohua_info:
      "锁定技，当你的【杀】对其他角色造成伤害后，你对该角色的上家和下家（除你以外）各造成1点火焰伤害。",
    sst_taopao: "逃跑",
    sst_taopao_info:
      "当你成为其他角色使用【杀】的目标时，你可以弃置一张牌，将此【杀】转移给你攻击范围内的另一名角色，此【杀】造成伤害后，你对受伤角色的上家和下家（除你以外）各造成1点火焰伤害。",
    sst_langhua: "浪花",
    sst_langhua_info:
      "当你使用牌时，若此牌点数不小于你使用的上一张牌，你摸一张牌。若你连续使用满足此条件的牌的张数达到以下数量，该牌依次获得以下的效果：<br>2，每回合限一次，此牌结算后，你获得1点护甲；<br>4，此牌结算后，你摸一张牌；<br>6，此牌造成的伤害+X（X为此牌的点数-10，且至少为1）。",
    sst_kejuan: "苛捐",
    sst_kejuan_info: "结束阶段，你可以观看弃牌堆的三张黑色牌，然后获得其中一张。",
    sst_leili: "雷厉",
    sst_leili_info: "每回合限一次，你可以将一张装备牌当不计入次数限制的【雷杀】使用或打出。",
    sst_yuheng: "玉衡",
    sst_yuheng_info: "锁定技，【顺手牵羊】和【过河拆桥】对你无效。",
    sst_niyan: "逆焰",
    sst_niyan_info: "你使用或打出【杀】后，可以观看牌堆顶的3张牌，并获得其中的红色牌。",
    sst_chenxi: "晨曦",
    sst_chenxi_drink: "晨曦",
    sst_chenxi_info:
      "出牌阶段限一次，你可以将任意张红色牌置于你的武将牌上，称为“酒”（数量至多为3）。每回合限一次，其他角色的出牌阶段开始时，或一名角色处于濒死状态时，你可以将一个“酒”置入弃牌堆，视为该角色使用一张【酒】，然后你摸一张牌。",
    sst_xinzhai: "心斋",
    sst_xinzhai_info: "锁定技，当场上有“咒”的角色数至少为1且不为你时，你受到黑色牌造成的伤害-1。",
    sst_yizhou: "役咒",
    sst_yizhou_move: "役咒",
    sst_yizhou_mark: "咒",
    sst_yizhou_info:
      "你的首个准备阶段，将4个“咒”标记分配给任意名角色。出牌阶段限一次，你可以移动场上一个“咒”。持有“咒”的角色死亡时，你须转移他的“咒”。持有“咒”的角色造成伤害时，该角色移除一个“咒”，然后此伤害+1。",
    sst_lingwei: "灵威",
    sst_lingwei_info:
      "每轮限X次，你可以视为使用或打出一张【杀】（X为4-场上“咒”的数量）。若场上没有“咒”，则此【杀】不计入次数限制。",
    sst_kuanghuo: "诓惑",
    sst_kuanghuo_tax: "诓惑",
    sst_kuanghuo_number: "诓惑",
    sst_kuanghuo_mark: "惑",
    sst_kuanghuo_info:
      "出牌阶段限一次，你可以将一张牌置于一名其他角色的武将牌上，称为“惑”。持有“惑”的角色使用或打出与“惑”类型相同的手牌时，须交给你一张手牌，否则此牌无效。当一名角色使用了与其武将牌上“惑”点数相同的牌后，将该“惑”置入弃牌堆，然后该角色失去1点体力。",
    sst_yuantu: "渊图",
    sst_yuantu_info:
      "其他角色的结束阶段，若该角色的“惑”数量不小于3，你可以获得其所有的“惑”和该角色区域内的所有牌。",
    sst_sanxing: "三行",
    sst_sanxing_info:
      "当其他角色不因此技能获得你的牌，或对你造成伤害时，你可以交给其一张牌，若如此做，该角色须选择一项：<br>1.弃置所有与这些牌颜色相同的牌；<br>2.交给你这些牌数两倍数量的手牌。",
    sst_xingjia: "兴家",
    sst_xingjia_visit: "兴家",
    sst_xingjia_info: "其他角色的出牌阶段限一次，该角色可以观看你的手牌并获得其中一张，然后你摸两张牌。",
    sst_xiaji: "夏祭",
    sst_xiaji_burst: "夏祭",
    sst_xiaji_info:
      "蓄力技（1/3），出牌阶段限一次，你可以消耗至少1个蓄力点，观看牌堆顶的5张牌并用至多X张手牌替换其中的牌（X为你消耗的蓄力点数量）。当你以此法放置的牌被其他角色从手牌中使用或弃置时，弃置该角色区域内与此牌点数，花色，类别相同的牌各一张，然后你对其造成1点火焰伤害。",
    sst_huahuo: "花火",
    sst_huahuo_info:
      "你使用【杀】无距离限制。当你使用【杀】指定目标后，可以弃置目标角色区域内与此【杀】点数，花色，类别相同的牌各一张，当此杀造成伤害时，你获得1个蓄力点。",
    sst_bailu: "白鹭",
    sst_moran_sha: "invisible",
    sst_bailu_info: "锁定技，当你每回合首次成为黑色牌的目标时，取消之，然后摸一张牌。",
    sst_moran: "墨染",
    sst_moran_info:
      "锁定技，出牌阶段结束时，若你此阶段内未使用过【杀】，你获得1个蓄力点，令当前手牌中的【杀】不计入手牌上限和次数限制，直到你使用过【杀】的出牌阶段结束。",
    sst_binghua: "冰华",
    sst_binghua_take: "冰华",
    sst_binghua_info:
      "蓄力技（1/4），出牌阶段限一次，你可以令一名其他角色选择一项：<br>1.直到该角色的下个回合结束，你与其计算彼此的距离均视为1，当其中一名角色使用牌指定另一名角色为目标时，可以消耗1个蓄力点并获得后者区域内的一张牌；<br>2.你与其各弃置X张【杀】，然后摸X张牌（X为你的蓄力点数且至少为1）。",

    sst_guiwang: "鬼王",
    sst_guiwang_info: `蓄力技（0/5），当你造成或受到1点伤害后，获得1个蓄力点，然后选择一项：摸一张牌；移动场上一张装备牌。若你的蓄力点数量已达到上限，你可以${get.poptip("rule_beishui")}：消耗所有蓄力点，弃置任意名角色区域内各一张牌。`,
    sst_yongyi: "勇仪",
    sst_yongyi_info:
      "出牌阶段限一次，你可以与一名其他角色拼点，没赢的角色须选择一项：弃置装备区的一张牌；受到另一名角色造成的1点伤害。若你没赢，此技能视为未发动过。",
    sst_miaosuan: "妙算",
    sst_miaosuan_info: miaosuanText(),
    sst_haiji: "海姬",
    sst_haiji_info: "锁定技，当你造成伤害时，防止此伤害，然后令一名角色回复1点体力。",
    sst_jilv: "羁旅",
    sst_jilv_info:
      "锁定技，当你受到1点伤害后，或失去一张♣牌时，获得一个“枫”标记（至多3个）。每回合你的♣牌首次进入弃牌堆后，你可以将其交给一名其他角色。",
    sst_zhenxiu: "振袖",
    sst_zhenxiu_info:
      "觉醒技，结束阶段，若你的“枫”数量为3，你回复1点体力，并摸两张牌，然后获得技能" +
      get.poptip("sst_huanlei") +
      "。",
    sst_huanlei: "焕雷",
    sst_huanlei_guard: "焕雷",
    sst_huanlei_info:
      "每回合限一次，当一名角色受到伤害时，你可以移除所有的“枫”并防止此伤害，然后你受到1点无来源雷电伤害，该角色摸X张牌，且不能成为其他角色使用牌的目标，直到当前回合结束（X为移除“枫”的数量）。",

    sst_tianhu: "天狐",
    sst_tianhu_start: "天狐",
    sst_tianhu_info: `${get.poptip("rule_chihengji")}，转换技，游戏开始时，你可以将此技能的初始状态变为阴。<br>阳：当你使用牌指定其他角色为目标时，你可以取消之，并获得一张${get.poptip("sst_meirenji")}；<br>阴：当其他角色使用牌指定你为目标时，你可以取消之，并获得一张${get.poptip("sst_xiaolicangdao")}。`,
    sst_yingxiang: "影向",
    sst_yingxiang_info: `${get.poptip("rule_chihengji")}，蓄力技（1/4），出牌阶段限一次，你可以消耗任意个蓄力点，令等量名其他角色选择是否交给你一张黑色牌，未交出牌的角色受到1点雷电伤害。`,
    sst_mingshen: "鸣神",
    sst_mingshen_info: `${get.poptip("rule_chihengji")}，出牌阶段限一次，你可以弃置2张牌，令一名角色摸2张牌，若你弃置的牌均为黑色，该角色还会获得3个蓄力点。`,
    sst_wuxiang: "无想",
    sst_wuxiang_info: `${get.poptip("rule_chihengji")}，蓄力技（3/9）<br>1.准备阶段，或当你造成1点伤害后，获得1个蓄力点；当你受到1点伤害后，获得2个蓄力点；<br>2.每回合限一次，你可以消耗1个蓄力点，视为使用或打出一张【杀】；<br>3.出牌阶段限一次，你可以消耗3个蓄力点，视为使用一张【决斗】；<br>4.出牌阶段限一次，你可以消耗6个蓄力点，对一名角色造成3点雷电伤害；<br>5.当你的蓄力点达到上限时，你失去技能【无想】和【锁国】，获得${get.poptip("sst_yushen")}。`,
    sst_wuxiang_gain: "无想",
    sst_wuxiang_sha: "无想·杀",
    sst_wuxiang_duel: "无想·决斗",
    sst_wuxiang_thunder: "无想·雷伤",
    sst_suoguo: "锁国",
    sst_suoguo_info: `${get.poptip("rule_chihengji")}，主公技，其他角色的判定阶段，该角色进行一次【闪电】判定。你的回合内，其他群势力角色的非锁定技失效。`,
    sst_suoguo_block: "锁国",
    sst_yushen: "御神",
    sst_yushen_info: `${get.poptip("rule_chihengji")}，每回合限一次，你使用的牌被其他角色响应后，或你响应其他角色使用的牌后，你可以将因此次响应使用或打出的牌交给一名其他角色，然后摸一张牌。获得此牌的角色可以将此牌当任意基本牌或锦囊牌使用或打出。`,
    sst_yushen_convert: "御神",
    sst_yushen_card: "御神",
    sst_yinyou: "吟游",
    sst_yinyou_info:
      "一名角色的结束阶段，你可以弃置一张手牌，然后观看牌堆顶的X张牌，将其中任意数量交给该角色，你获得其余的牌（X为该角色当前回合满足的项数：造成过伤害；未弃置过牌；此时手牌数全场最少）。",
    sst_qingzhan: "倾盏",
    sst_qingzhan_info: `准备阶段，你可以与一名其他角色进行一次协力。该角色的回合结束时，若你与其协力成功，该角色获得${get.poptip("reluoying")}，你获得${get.poptip("sst_jiushi")}，直到该角色的下个结束阶段。`,
    sst_qingzhan_result: "倾盏",
    sst_qingzhan_expire: "倾盏",
    sst_jiushi: "酒诗",
    sst_jiushi_use: "酒诗",
    sst_jiushi_hurt: "酒诗",
    sst_jiushi_gain: "酒诗",
    sst_jiushi_info:
      "当你需要使用【酒】时，若你的武将牌正面向上，你可以翻面，视为使用一张【酒】。当你受到伤害后，若你的武将牌背面向上且你未因此次伤害发动过【酒诗】，你可以翻面。当你翻面时，你从牌堆中随机获得一张普通锦囊牌或延时锦囊牌。",
    sst_songshi: "颂时",
    sst_songshi_info:
      "主公技，限定技，一名吴势力角色进入濒死状态时，你可以令其回复体力至1点，然后你可以交换该角色与另一名角色的位置。",
    sst_pianzhuan: "翩转",
    sst_pianzhuan_yang: "翩转·阳",
    sst_pianzhuan_yin: "翩转·阴",
    sst_pianzhuan_info:
      "转换技，锁定技，出牌阶段开始时，结束阶段，你摸一张牌，那之后，<br>阳：你计算与其他角色的距离-1，每回合使用有目标的第一张牌结算两次，直到你下次发动【翩转】；<br>阴：其他角色计算与你的距离+1，每回合使用有目标的第一张牌对你无效，直到你下次发动【翩转】。",
    sst_chuchen: "出尘",
    sst_chuchen_info: "回合结束时，你可以弃置一张牌，执行一个额外的出牌阶段，并将武将牌翻面。",
    sst_nichi: "逆敕",
    sst_nichi_info:
      "1级：每回合限一次，当一名角色受到伤害时，你可以失去1点体力并防止此伤害。<br>2级：那之后，你摸1张牌并明置1张手牌。<br>3级：将“失去1点体力”改为“失去1点体力或弃置1张牌”，且该角色也摸1张牌并明置1张手牌。",
    sst_sanxiang: "三相",
    sst_sanxiang_info:
      "游戏开始时，你从兹踞，兹踬，兹蹻中选一个形象并获得对应技能，形象消失时，你也会失去对应技能。",
    sst_yunjian: "云间",
    sst_yunjian_info: `兹踞。锁定技，当你持有此技能时：使用第质数张或点数为质数的牌时，你从牌堆中获得1张该牌点数+1的牌；使用过牌的点数包含全部的质数点数后，升级${get.poptip("sst_nichi")}，变为下一个形象，然后兹踞消失。`,
    sst_yunjian_count: "云间计数",
    sst_yanjian: "岩间",
    sst_yanjian_control: "岩间",
    sst_yanjian_finish: "岩间",
    sst_yanjian_info: `兹踬。出牌阶段限一次，你可以对一名角色造成1点火焰伤害。其他角色的回合开始仅一次，你可以令其本回合技能失效，改为由你操控，且使用牌无次数限制。该回合结束后，升级${get.poptip("sst_nichi")}，变为下一个形象，然后兹踬消失。`,
    sst_renjian: "人间",
    sst_renjian_give: "人间",
    sst_renjian_prepare: "人间",
    sst_renjian_info: `兹蹻。出牌阶段限一次，你可以明置1张手牌。当你以明置状态使用的牌置入弃牌堆时，你可以将其交给一名其他角色。准备阶段，你可以令兹蹻消失：若你的${get.poptip("sst_nichi")}等级为3，你获得${get.poptip("sst_yunjian")}、${get.poptip("sst_yanjian")}、${get.poptip("sst_renjian")}，且形象不再变化；否则，变为一个其他形象。`,
    visible_sst_nichi: "明置牌",
    visible_sst_renjian: "明置牌",
    sst_shuofeng: "朔风",
    sst_shuofeng_slot: "朔风",
    sst_shuofeng_info:
      "锁定技，你拥有一个额外的武器栏。出牌阶段，你可以将一张普通锦囊牌转化为武器牌置入武器栏，攻击范围为牌名字数，效果为当你使用【杀】指定一名角色为目标后，视为对其使用一张此牌名的锦囊。",
    sst_xijuan: "席卷",
    sst_shuofeng_effect: "朔风",
    sst_xijuan_info:
      "你可以将一张武器牌当【杀】使用或打出，以此法使用的【杀】可以指定至多此牌攻击范围数名目标。",
    sst_kaige: "凯歌",
    sst_kaige_info: "主公技，每轮限一次，其他吴势力角色的普通锦囊牌因使用而置入弃牌堆后，你可以获得之。",
    sst_xiangchou: "乡愁",
    visible_sst_xiangchou: "明置牌",
    sst_xiangchou_info:
      "转换技，锁定技，你手牌中的明置牌不能被弃置，且不计入手牌上限。出牌阶段限一次，你可以，<br>阳：摸一张牌，然后明置两张手牌；<br>阴：摸两张牌，然后明置一张手牌。",
    sst_xiayin: "遐音",
    visible_sst_xiayin: "明置牌",
    sst_xiayin_info:
      "一名角色的结束阶段，你可以选择一项：<br>1.令其使用手牌中的一张你指定的明置牌；<br>2.反转其所有手牌的明暗状态（每轮限两次）。",
    sst_sulv: "溯旅",
    sst_sulv_info:
      "限定技，当你进入濒死状态时，你可以视为使用所有你在本局游戏中以明置状态使用过的，可指定目标的基本牌和普通锦囊牌。若场上的明置牌数量不小于X，此技能视为未发动过（X为当前存活角色数的4倍）。",
    sst_zhenyue: "真月",
    sst_zhenyue_reveal: "真月",
    visible_sst_zhenyue: "明置牌",
    sst_zhenyue_info: "主公技，其他魏势力角色的出牌阶段限一次，其可以明置1张手牌。【溯旅】中的那个数字-1。",
    sst_zhenyue_reveal_info: "出牌阶段限一次，你可以明置1张手牌。",
    sst_huanwu: "幻舞",
    visible_sst_huanwu: "明置牌",
    // 原生 gaintag 通过 innerHTML 渲染；将加伤提示固定在基础标签上方。
    sst_huanwu_bonus: '<span style="position:absolute;left:0;bottom:100%;white-space:nowrap">幻舞加伤</span>',
    sst_huanwu_damage_eligible: "invisible",
    sst_huanwu_info:
      "出牌阶段开始时，你可以明置所有手牌，原本就明置的牌造成的伤害+1，然后本阶段你使用的前三张牌无次数限制，使用时摸一张牌。结束阶段，若你本回合使用过的牌数为三且未造成过伤害，你执行一个额外的出牌阶段。",
    sst_miwen: "秘闻",
    visible_sst_miwen: "明置牌",
    sst_miwen_info:
      "每回合限一次，当你对其他角色造成伤害时，你可以防止此伤害，改为明置目标两张手牌，然后获得其中一张。",
    sst_zhangdeng: "掌灯",
    sst_zhangdeng_backup: "掌灯",
    visible_sst_zhangdeng: "明置牌",
    sst_zhangdeng_info:
      "出牌阶段限一次，你可以明置一名角色手牌中所有与你的手牌同名的牌。那之后，你可以将一张牌当无距离限制的【顺手牵羊】对该角色使用。",
    sst_moke: "陌客",
    sst_moke_info: "锁定技，其他角色计算与你的距离+1，有明置牌的角色不能响应你使用的牌。",
    sst_shengyong: "圣咏",
    sst_shengyong_draw: "圣咏",
    visible_sst_shengyong: "明置牌",
    sst_shengyong_info:
      "出牌阶段开始时，你可以明置一张手牌。你的明置牌不计入手牌上限，且明置所有角色与该牌同名的手牌。每当其他角色使用与你明置牌同名的牌时，你摸一张牌并可以将其交给一名其他角色。",
    sst_daoge: "祷歌",
    sst_daoge_info:
      "每回合限一次，当你于回合外失去手牌中的明置牌时，你可以选择一项：<br>1.再次发动【圣咏】；<br>2.令一名角色回复1点体力。",
    sst_wentai: "稳态",
    sst_wentai_info:
      "结束阶段，你可以令一名角色执行一项：获得1点护甲；或从弃牌堆中随机使用两张其对应栏位空置的装备牌。其他角色执行【稳态】的一项效果后，你执行另一项效果。",
    sst_miyuan: "秘源",
    sst_miyuan_backup: "秘源",
    sst_miyuan_charge: "秘源",
    sst_miyuan_info:
      "蓄力技（1/4），<br>1.你的手牌上限增加你装备区牌的数量；<br>2.每回合限一次，你可以消耗1个蓄力点，将一张装备区的牌当一张【智囊】牌使用；<br>3.准备阶段，你获得1个蓄力点。",
    sst_cijue: "辞绝",
    sst_cijue_number: "辞绝",
    sst_cijue_info:
      "每回合限一次，当一名角色受到伤害时，你可以与伤害来源拼点，若你赢，则防止此伤害。此外，你花色为♥的拼点牌点数视为K。",
    sst_xianjing: "霰晶",
    sst_xianjing_use: "霰晶",
    sst_xianjing_use_backup: "霰晶",
    sst_xianjing_info: "当你的牌因弃置或拼点而进入弃牌堆时，你可以使用其中的1张牌。",
    sst_cimei: "刺玫",
    sst_cimei_info: "主公技，锁定技，当其他群势力角色被你使用【辞绝】防止伤害后，其获得1点护甲。",
    "#sst_huaqiu_start_voice1": "我等你好久啦。",
    "#sst_huaqiu_start_voice2": "没去过的地方还有很多呢。",
    "#sst_huaqiu_guard_voice1": "不知道干什么的话，要不要我带你去转转呀？",
    "#sst_huaqiu_guard_voice2": "又有心事吗？我来陪你一起想吧。",
    "#sst_huaqiu_end_voice1": "果然要亲眼去看，才能感受到世界的美。",
    "#sst_wenshou_select_voice1": "记住你了。",
    "#sst_wenshou_select_voice2": "手牵手~",
    "#sst_wenshou_bless_voice1": "变聪明啦~",
    "#sst_wenshou_bless_voice2": "全都看见咯。",
    "#sst_wenshou_punish_voice1": "等下有点痛哦。",
    "#sst_wenshou_punish_voice2": "好奇心值得嘉奖哦。",
    "#sst_wenshou_gain_voice1": "是源自谁的馈赠呢？",
    "#sst_wenshou_gain_voice2": "有你想要的吗？",
    "#sst_huanjing_voice1": "来我家做客吧~",
    "#sst_huanjing_voice2": "此即智慧之殿堂。",
    "#sst_huanjing_voice3": "知识，与你分享。",
    "#sst_nahida1": "生命…终有尽时…",
    "#sst_nahida2": "枯萎之刻…",
    "#sst_nahida3": "我…不明白…",
    sst_huaqiu: "花囚",
    sst_huaqiu_hold: "花囚",
    sst_huaqiu_damage: "花囚",
    sst_huaqiu_end: "花囚",
    sst_huaqiu_info:
      "锁定技，你在游戏的前两轮始终处于翻面状态，并防止你受到的所有伤害。第二轮结束时，你失去此技能并复原武将牌。",
    sst_wenshou: "闻授",
    sst_wenshou_use: "闻授",
    sst_wenshou_gain: "闻授",
    sst_wenshou_info:
      "锁定技，其他角色的准备阶段，你观看其手牌并可以秘密选择其中一张牌，该牌于本回合被使用时，依据其花色对使用者产生对应的效果：<br>♥，回复1点体力；♦，摸3张牌；<br>♣，弃1张牌并失去1点体力；♠，武将牌翻面。<br>此结束阶段，若该牌仍在其区域内，你获得之。",
    sst_huanjing: "幻景",
    sst_huanjing_backup: "幻景",
    sst_huanjing_info: "出牌阶段限一次，你可以视为使用一张你在【闻授】中选择过的普通锦囊牌。",
    sst_lanyin: "兰荫",
    sst_lanyin_info: "主公技，当你成为其他角色使用牌的唯一目标时，其他吴势力角色可以选择代替你成为目标。",
    sst_anshen: "安神",
    sst_anshen_start: "安神",
    sst_anshen_tang: "汤",
    sst_anshen_info:
      "游戏开始时，你获得“汤”标记。出牌阶段，你可以失去1点体力，令一名没有“汤”的其他角色也获得“汤”。有“汤”的角色手牌上限+1且于摸牌阶段多摸1张牌，于结束阶段回复1点体力。其他有“汤”的角色受到伤害后，其失去“汤”。",
    sst_chanyi: "缠忆",
    sst_chanyi_backup: "缠忆",
    sst_chanyi_info:
      "其他有“汤”的角色的结束阶段，你可以将一张牌当该角色本回合使用的最后一张基本或锦囊牌使用（无距离限制）。",
    sst_dianyu: "典狱",
    sst_dianyu_info:
      "出牌阶段，你可以选择一名本阶段未选择过的其他角色，令其选择执行一项：<br>1.非锁定技失效；<br>2.失去1点体力且手牌上限-1；<br>3.于出牌阶段使用牌后，结束此阶段；<br>4.于摸牌阶段获得牌后，你获得这些牌。<br>这些效果持续到该角色回合结束，若该角色未对你造成过伤害，你本阶段不能再发动此技能。",
    sst_dianyu_seal: "典狱·封技",
    sst_dianyu_end: "典狱·止行",
    sst_dianyu_hand: "典狱·减限",
    sst_dianyu_draw: "典狱·取牌",
    sst_yilong: "遗龙",
    sst_yilong_gain: "遗龙",
    sst_yilong_damage: "遗龙",
    sst_yilong_info:
      "锁定技，每当其他角色于摸牌阶段外获得1张牌，或造成1点伤害后，你获得1个“龙权”标记（至多9个）。",
    sst_shenpan: "审判",
    sst_shenpan_info:
      "出牌阶段限两次，你可以移除至多3个“龙权”标记，令一名其他角色选择一项：弃置等量的牌；或受到1点无来源伤害。",
    sst_leiyu: "泪雨",
    sst_leiyu_info:
      "结束阶段，若你于本回合内移除了至少6个“龙权”标记，你可以令一名角色增加1点体力上限，回复1点体力。",

    "#sst_huanxi1": "一点小把戏。",
    "#sst_huanxi2": "看看这个吧！",
    "#sst_huanxi_wrong1": "压轴表演！",
    "#sst_huanxi_wrong2": "好戏开演！",
    "#sst_huanxi_wrong3": "响起你的掌声！",
    "#sst_huanxi_right1": "这是要我表演诈死魔术吗？",
    "#sst_huanxi_right2": "不错的戏法…",
    "#sst_moshu1": "惊喜连连。",
    "#sst_moshu2": "装进魔术口袋里吧。",
    "#sst_moshu3": "这也算是一种宝箱魔术吗？",
    "#sst_lyney1": "琳妮特…",
    "#sst_lyney2": "我的表演，不会失败！…",
    "#sst_lyney3": "幕布…快点拉上…",
    sst_huanxi: "幻戏",
    sst_huanxi_backup: "幻戏",
    sst_huanxi_use: "幻戏",
    sst_huanxi_used: "幻戏·已用",
    sst_huanxi_blocked: "幻戏",
    sst_huanxi_discard: "幻戏",
    sst_huanxi_info:
      "每回合限一次，当你需要使用或打出一张基本牌或普通锦囊牌时，你可以令一名其他角色猜测你手牌中是否有同牌名的牌。若其猜错，你视为使用或打出了那张牌，然后弃置当前回合角色区域内的一张牌；否则，你不能响应其他角色使用的牌直到该回合结束。",
    sst_moshu: "魔术",
    sst_moshu_info: "你可以将一张♥牌当【无中生有】使用。",
    sst_chiyi: "赤遗",
    sst_chiyi_damage: "赤遗",
    sst_chiyi_info:
      "锁定技，防止你受到的火焰伤害，并获得等量的护甲。若你的体力值不大于：<br>3.你造成的伤害改为火焰伤害，已是火焰伤害则伤害+1；<br>2.你的手牌上限+4；<br>1.你使用牌指定目标后，该角色进入连环状态。",
    sst_luhuo: "炉火",
    sst_luhuo_unlimited: "炉火",
    sst_luhuo_info:
      "出牌阶段限一次，你可以选择至多两名其他角色，令他们各选择一项：<br>1.本回合内你对其使用牌无距离和次数限制；<br>2.你摸两张牌，这些角色进入连环状态。",
    sst_ruyue: "如月",
    sst_ruyue_convert: "如月",
    sst_ruyue_info:
      "限定技，准备阶段，你可以选择一项效果：<br>1.回复体力至上限，删除【炉火】的选项1；<br>2.失去体力至1点，在本局游戏中，你的【闪】、【桃】、【酒】均视为【火杀】，删除【炉火】的选项2.",
    sst_jianliu: "剑流",
    sst_jianliu_backup: "剑流",
    sst_jianliu_info: "你每阶段首次获得牌后，可以将其中一张牌当无距离限制的普通【杀】使用。",
    sst_guiji: "归寂",
    sst_guiji_info:
      "你使用【杀】指定一名角色为目标后，其非锁定技失效直到本回合结束，然后你将该角色的一张牌置于其武将牌上。该角色受到伤害后，将其武将牌上的牌置入弃牌堆。本回合结束时，其获得武将牌上的牌。",
    sst_guiji_capture: "归寂",
    sst_guiji_store: "归寂·扣牌",
    sst_guiji_silenced: "归寂·封印",
    sst_xingmie: "星灭",
    sst_xingmie_info:
      "限定技，准备阶段，你可以令本局游戏的【剑流】和【归寂】不能于你的回合外发动。若如此做，本局游戏内你的【杀】造成的伤害+1，然后你摸两张牌。",
    sst_xingmie_buff: "星灭",
    sst_tiaoshuang: "调霜",
    sst_tiaoshuang_info: `出牌阶段开始时，你可以弃置一张牌，令一名角色获得另一名角色区域内的一张牌，那之后，若获得牌的角色：<br>手牌数不大于目标角色，该角色摸1张牌；<br>体力值不大于目标角色，该角色回复1点体力。<br>${get.poptip("rule_chengshi")}：若该角色不为你，你执行相同的效果。`,
    sst_xianggao: "香糕",
    sst_xianggao_info: "锁定技，一名角色的结束阶段，若你令其回复过体力，该角色摸1张牌。",
    sst_shanlie: "闪烈",
    sst_shanlie_info: `结束阶段，你可以选择一项：1.对至多X名角色各造成1点雷电伤害；2.令至多Y名角色各回复1点体力。${get.poptip("rule_beishui")}：跳过你的下个出牌阶段（X、Y分别为发动时本回合进入过弃牌堆的牌中黑色、红色花色的种类数）。`,
    sst_haoyan: "豪宴",
    sst_haoyan_info: "锁定技，摸牌阶段，你额外摸等于当前体力值的牌。",
    sst_chihun: "炽魂",
    sst_chihun_use: "炽魂",
    sst_chihun_used: "炽魂·已用",
    sst_chihun_info:
      "每当有【杀】进入弃牌堆，你获得1个“战意”标记（至多4个），若数量超过上限则改为摸1张牌。每轮限一次，你可以移除1个“战意”标记，视为使用一张基本牌。",
    sst_fentian: "焚天",
    sst_fentian_end: "焚天",
    sst_fentian_buff: "焚天",
    sst_fentian_info:
      "出牌阶段开始时，你可以移除X个“战意”标记，令你本阶段内可使用【杀】的次数+X。出牌阶段结束时，若你消耗了此阶段所有【杀】的使用次数，你可以对一名角色造成等量的火焰伤害。",
    sst_zailin: "再临",
    sst_zailin_info:
      "主公技，限定技，当你进入濒死状态时，你可以回复X点体力，对至多X名角色各造成1点火焰伤害（X为场上存活的蜀势力角色数）。",
    sst_tiaoting: "调停",
    sst_tiaoting_info:
      "当有角色成为伤害牌的唯一目标时，你可以弃置一张手牌，令此牌无效。那之后，你对此牌使用者和目标角色各造成1点伤害。",
    sst_xixin: "熄心",
    sst_xixin_info:
      "当你对一名其他角色造成伤害时，你可以防止此伤害。若如此做，该角色摸2张牌，然后你的【调停】失效，直到本轮结束或者你下次受到伤害后。",
    sst_tiaoting_blocked: "调停·失效",
    sst_duanyin: "锻音",
    sst_duanyin_info:
      "转换技，出牌阶段限一次，<br>阳：你可以重铸一张装备牌，令一名角色获得一项效果：摸牌阶段摸牌数+1；手牌上限+2；脱离濒死状态后回复1点体力。<br>阴：你可以摸一张牌并回复1点体力。其他角色的出牌阶段，其可以交给你一张装备牌。",
    sst_duanyin_draw: "锻音·摸牌",
    sst_duanyin_hand: "锻音·手牌",
    sst_duanyin_rescue: "锻音·脱离濒死",
    sst_duanyin_gift: "锻音·交牌",
    sst_duanyin_yin_voice: "锻音·阴",
    sst_duanyin_change_voice: "锻音·转阳",
    sst_zhuhun: "铸魂",
    sst_zhuhun_info:
      "限定技，当你进入濒死状态时，你可以选择一名角色，从武将牌堆随机观看三张武将牌，选择其中一张武将牌上的一个技能令该角色获得。",
    sst_xuanlie: "悬猎",
    sst_xuanlie_info:
      "当你使用非伤害牌指定其他角色为目标后，你可以对其使用一张【杀】；当你使用伤害牌指定其他角色目标后，你可以获得其区域内一张牌。",
    sst_shouxing: "兽行",
    sst_shouxing_info:
      "锁定技，转换技，准备阶段，<br>阳：本回合你的攻击距离+1，可以多使用一张【杀】，使用的第一张牌不可被响应；<br>阴：本回合你于摸牌阶段多摸1张牌，手牌上限+1。",
    sst_shouxing_yang: "兽行·阳",
    sst_shouxing_yin: "兽行·阴",
    sst_polang: "破浪",
    sst_polang_info: `当你使用伤害牌指定目标后，选择一项：<br>1.获得1个“浪势”标记（至多3个）；<br>2.移除所有“浪势”标记，摸X张牌，并且令这张牌造成的伤害增加X点。<br>${get.poptip("rule_beishui")}：你失去3-X点体力（X为你此次移除的“浪势”标记数）。`,
    sst_xiecui: "撷萃",
    sst_xiecui_damage: "撷萃",
    sst_xiecui_gift: "撷萃",
    sst_xiecui_info:
      "出牌阶段限一次，或当一名角色受到火焰伤害后，你可以交给一名其他角色一张基本或锦囊牌，该牌可以当作任意同类别的牌使用或打出，且结算后该角色摸1张牌。",
    sst_yuxun: "余薰",
    sst_yuxun_info:
      "当其他角色使用因【撷萃】获得的牌时，若其使用的牌名未记录，你记录之。你可以移除一个记录的牌名，将一张牌当同牌名的牌使用或打出。",
    sst_jingyang: "静养",
    sst_jingyang_info:
      "出牌阶段限一次，你可以弃置一张手牌，令一名没有“呵护”标记的角色获得“呵护”标记。拥有“呵护”标记的角色的准备阶段，其回复1点体力。",
    sst_jingyang_hehu: "呵护",
    sst_jingyang_recover: "静养",
    sst_jiyu: "激愈",
    sst_jiyu_info:
      "当持有“呵护”标记的角色受到伤害后，你可以移除一名角色的“呵护”标记，令该角色回复或失去等同于伤害值的体力。",
    "#sst_zhuying1": "洞见恶孽，逐灭鬼影！",
    "#sst_zhuying2": "你的自证时刻。",
    "#sst_canguang1": "猎影！",
    "#sst_canguang2": "射猎邪魔！",
    "#sst_clorinde1": "胜负…已分…",
    "#sst_clorinde2": "败者…当如此…",
    "#sst_clorinde3": "你已证明了名誉…",
    "#sst_zhuying_gain_voice1": "预备。",
    "#sst_zhuying_gain_voice2": "上膛。",
    sst_zhuying: "逐影",
    sst_zhuying_info:
      "锁定技，你使用【杀】指定目标后，获得一个“逐影”标记，若已有两个则改为：移除两个“逐影”，令此【杀】多结算一次，且使用后摸两张牌。",
    sst_canguang: "残光",
    sst_zhuying_draw: "逐影",
    sst_canguang_info: "锁定技，你手牌中与你使用的上一张【杀】颜色不同的【杀】不计入次数限制。",
    sst_yuxiu: "羽袖",
    sst_yuxiu_gain: "羽袖",
    sst_yuxiu_info:
      "弃牌阶段开始时，你可以将任意张手牌置于你的武将牌上，称为“袖”（“袖”的花色须各不相同）。你可以将“袖”如手牌般使用或打出。当“袖”离开你的武将牌时，你从牌堆获得一张同花色的牌。当你失去最后的“袖”时，获得1点护甲。",
    sst_feiren: "飞纫",
    sst_feiren_info:
      "每轮限一次，其他角色的准备阶段，你可以将一张“袖”当作无距离限制的【杀】对其使用，此【杀】无视防具。",
    sst_luanyin: "鸾音",
    sst_luanyin_info:
      "出牌阶段开始时，你可以令一名其他角色调整手牌数至与你相同（至多摸至5张），若该角色因此摸牌，你与其各回复1点体力。",
    sst_xianzhu: "仙助",
    sst_xianzhu_info:
      "准备阶段，你可以弃置一张牌，将一张场上没有的“仙家机关”置入一名角色的装备区（不可替换原装备）。",
    get sst_xianzhu_append() {
      return ["sst_pengrenshenji", "sst_zhuxing", "sst_guizhongji", "sst_chengehu", "sst_taipingyaoshu"]
        .map((id) => get.poptip(id))
        .join("、");
    },
    sst_pengrenshenji_skill: "烹饪神机",
    sst_guizhongji_skill: "归终机",
    sst_guizhongji_backup: "归终机",
    sst_guizhongji_boost: "归终机",
    sst_chengehu_skill: "尘歌壶",
    sst_taipingyaoshu_skill: "太平要术",
    sst_zhuxing_skill: "竹星",
    sst_zhuxing_skill_info: "你可以将一张方块牌当火杀、红桃牌当桃、梅花牌当闪、黑桃牌当无懈可击使用或打出。",
    sst_zhuxing_diamond: "竹星·火杀",
    sst_zhuxing_diamond_backup: "竹星·火杀",
    sst_zhuxing_heart: "竹星·桃",
    sst_zhuxing_club: "竹星·闪",
    sst_zhuxing_spade: "竹星·无懈",
    sst_shanyao: "闪耀",
    sst_shanyao_info: "锁定技，当你失去体力或受到伤害时，摸1张牌。当你回复体力时，摸2张牌。",
    sst_huanyan: "欢宴",
    sst_huanyan_info:
      "出牌阶段开始时，你可以选择任意名其他角色，增加等量的体力上限，且直到你的下个回合开始：你因【闪耀】摸牌后，这些角色各摸等量的牌；这些角色使用牌指定目标后，若你体力值大于体力上限的一半，你失去1点体力。",
    sst_zhongyu: "终谕",
    sst_zhongyu_info: `使命技，当你受到大于1点的伤害时，防止之。<br>成功：准备阶段，若你的体力上限不小于10，则你因【闪耀】的摸牌数+1，且【欢宴】选择角色后回复等于选择角色数的体力。<br>失败：当你进入濒死状态时，你失去技能【闪耀】与【欢宴】，并获得技能${get.poptip("sst_duqi")}。`,
    sst_duqi: "独泣",
    sst_wenbu: "问卜",
    sst_wenbu_give: "问卜",
    sst_wenbu_info: "其他角色的出牌阶段限一次，该角色可以交给你一张手牌，然后其回复1点体力。",
    sst_tongxuan: "通玄",
    sst_tongxuan_info:
      "出牌阶段限一次，你可以观看牌堆顶的五张牌，然后用【问卜】获得的牌替换其中任意张牌。你以此法获得的牌不计入手牌上限。",
    sst_shiqi: "拾柒",
    sst_shiqi_info:
      "限定技，一名其他角色进入濒死状态时，你可以令其回复体力至上限并失去所有技能。此后该角色的每个准备阶段，其进行一次判定，若结果点数为7，该角色随机获得一个其武将牌上未拥有的技能。",
    sst_shiqi_return: "拾柒",
    sst_wenbu_gift: "问卜",
    sst_tongxuan_free: "通玄",
    sst_duqi_info: "锁定技，防止你受到的属性伤害。",
    sst_dixin: "地心",
    sst_dixin_give: "地心·获得护甲",
    sst_dixin_remove: "地心·移除护甲",
    sst_dixin_info:
      "出牌阶段限两次，你可以选择一项：1.失去1点体力，令你与一名角色各获得1点护甲；2.移除一名其他角色的护甲。",
    sst_qianyan: "千岩",
    sst_qianyan_armor: "千岩",
    sst_fengya: "风压",
    sst_fengya_store: "风压",
    sst_fengya_info:
      "当你使用【杀】指定一名角色为目标时，你可以取消之，然后将该角色的所有手牌扣置于其武将牌上。每回合结束时，其随机获得以此法扣置的一张牌。",
    sst_shiya: "狮牙",
    sst_shiya_info:
      "每轮对每名角色限一次，当一名角色失去最后的手牌时，你可以选择一项：令该角色摸一张牌并回复1点体力；对该角色造成1点伤害。",
    sst_nuowu: "傩舞",
    sst_nuowu_info:
      "锁定技，你使用的【杀】无次数限制，不可被响应，对体力值不小于你的角色造成的伤害+1，此牌结算后，若你的体力值大于1，你失去1点体力，然后摸一张牌。",
    sst_jiangmo: "降魔",
    sst_jiangmo_info: "锁定技，你的手牌上限等于体力上限。当你杀死一名角色后，你回复1点体力。",
    sst_qianyan_handlimit: "千岩",
    sst_xiansheng: "显生",
    sst_xiansheng_info:
      "出牌阶段限一次，你可以弃置一张牌，然后从弃牌堆中获得手牌中缺少的每种花色的牌各一张。",
    sst_due: "度厄",
    sst_due_zhenfu: "真符",
    sst_due_info:
      "摸牌阶段，你可以改为亮出牌堆顶的5张牌，获得其中的黑色牌，然后令至多X名角色获得“真符”标记（不可叠加），拥有“真符”的角色下次造成伤害后，移除其“真符”，然后该角色回复1点体力（X为亮出的牌中黑色牌的数量）。",
    sst_huihai: "回骸",
    sst_huihai_info:
      "限定技，当一名角色死亡后，你可以令其改为休整一轮。该角色回到游戏后，调整体力值至2点，然后摸两张牌。",
    sst_baie: "白垩",
    sst_baie_info:
      "每回合限一次，其他角色受到伤害后，若该角色体力值不大于体力上限的一半，你可以对其造成1点伤害。",
    sst_qianyan_info: `锁定技，若你有护甲，且场上有护甲的角色数量不小于：<br>1.这些角色手牌上限增加等于其护甲的数量；<br>2.这些角色视为拥有${get.poptip("weijing")}；<br>3.当你受到伤害后，获得1点护甲；<br>4.你的手牌数始终为4。`,
    sst_gangji: "钢脊",
    sst_gangji_blade: "钢脊",
    sst_jie: "饥饿",
    sst_gangji_info: `锁定技，当你装备区没有武器牌时，你视为装备着${get.poptip("chixueqingfeng")}。`,
    sst_jie_info:
      "当你于出牌阶段造成伤害后，若你的体力值不大于上限的一半，你可以选择一项：回复1点体力；本阶段可以多使用一张【杀】。",
    sst_xuanhuo: "旋火",
    sst_xuanhuo_charge: "旋火",
    sst_xuanhuo_charge_button: "旋火·一选项",
    sst_xuanhuo_fire: "旋火·二选项",
    sst_dachu: "大厨",
    sst_xuanhuo_info:
      "蓄力技（0/4），<br>1.每轮每种花色的牌限一次，当你造成伤害后，你可以弃置一张牌，获得1个蓄力点。<br>2.出牌阶段，若你蓄力点已满，你可以消耗所有蓄力点，视为对至多等量名角色使用一张无距离限制的火【杀】。",
    sst_dachu_info:
      "出牌阶段限一次，你可以选择任意名势力各不相同的角色并亮出牌堆顶等量张牌，这些角色依次可以获得其中一张牌并令你获得1个蓄力点。",
    sst_xianyou: "闲游",
    sst_xianyou_info: "主公技，出牌阶段限一次，你可以弃置一名其他蜀势力角色区域内的一张牌，然后你摸两张牌。",
  });
}

characterTranslate.sst_rosaria = "罗莎莉亚";
