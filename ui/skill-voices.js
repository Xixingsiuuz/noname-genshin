// 详情页汇总台词及顺序试听；对局 trySkillAudio 显式传入 args，保留分支播放池。
export const skillVoiceGroups = {
  sst_yinling: ["sst_yinling_give_voice", "sst_yinling_use_voice"],
  sst_pixie: ["sst_pixie_voice"],
 sst_lengren: ["sst_lengren"], sst_cangfeng: ["sst_cangfeng_start_voice", "sst_cangfeng_sha_voice"],
 sst_shenqian: ["sst_shenqian_bottom_voice", "sst_shenqian_draw_voice"],
 sst_liemo:["sst_liemo_start_voice","sst_liemo_damage_voice","sst_liemo_gain_voice"],sst_rumo:["sst_rumo_discard_voice","sst_rumo_draw_voice"],
 sst_xunye:["sst_xunye_discard_voice","sst_xunye_miss_voice","sst_xunye_damage_voice"],sst_tuoshen:["sst_tuoshen_give_voice"],
 sst_miaoxie:["sst_miaoxie"],sst_chongya:["sst_chongya"],sst_yinlu:["sst_yinlu"],sst_guixian:["sst_guixian"],
 sst_tongcai:["sst_tongcai_voice","sst_tongcai_chengshi_voice"],sst_geshe:["sst_geshe_yang_voice","sst_geshe_yin_voice"],
 sst_kanpo:["sst_kanpo_start_voice","sst_kanpo_success_voice","sst_kanpo_failure_voice"],sst_luxin:["sst_luxin"],
 sst_zhuanqu:["sst_zhuanqu_voice"],sst_yanyi:["sst_yanyi_use_voice","sst_yanyi_draw_voice"],
 sst_quanzhen:["sst_quanzhen","sst_quanzhen_jizhi_voice","sst_quanzhen_shanjia_voice","sst_quanzhen_jixi_voice","repojun"],
 sst_yindu:["sst_yindu"],sst_jiachen:["sst_jiachen"],
 sst_yanzhen:["sst_yanzhen_place_voice","sst_yanzhen","sst_yanzhen_other_voice","sst_yanzhen_self_voice","sst_yanzhen_full_voice","sst_yanzhen_overflow_voice"],sst_wojie:["sst_wojie_discard_voice"],
 sst_danhuo:["sst_danhuo_cover_voice","sst_danhuo_burn_voice"],sst_fashou:["sst_fashou_voice"],
 sst_yaobai:["sst_yaobai"],sst_gaoge:["sst_gaoge_voice"],
 sst_dunying:["sst_dunying_discard_voice","sst_dunying_swap_voice"],
 sst_bohe: ["sst_bohe_give_voice", "sst_bohe_draw_voice"], sst_bupa: ["sst_bupa_voice"],
 sst_tetiao:["sst_tetiao_choice_voice","sst_tetiao_extra_voice"],sst_zuixiang:["sst_zuixiang"],
 sst_yexun:["sst_yexun_voice"], sst_sihuan:["sst_sihuan_draw_voice","sst_sihuan_success_voice","sst_sihuan_failure_voice"], sst_ruzhen:["sst_ruzhen_use_voice"],
 sst_gangji:["sst_gangji_blade"], sst_jie:["sst_jie_heal_voice","sst_jie_sha_voice"],
 sst_talang:["sst_talang_gain_voice","sst_talang_response_voice","sst_talang_release_voice"],
 sst_yanchang:["sst_yanchang_link_voice","sst_yanchang_heal_voice"],sst_anke:["sst_anke"],
 sst_yizhi:["sst_yizhi"],sst_tianquan:["sst_tianquan_full","sst_tianquan_open"],
 sst_saochu:["sst_saochu"],sst_nvpu:["sst_nvpu"],
 sst_xingluo:["sst_xingluo","sst_xingluo_hurt"],sst_quxie:["sst_quxie"],
 sst_huifeng:["sst_huifeng_link_voice","sst_huifeng_damage_voice"],sst_shikong:["sst_shikong"],
 sst_kaikang:["sst_kaikang"],sst_yulian:["sst_yulian"],
  sst_kaituo: ["sst_kaituo_draw_voice","sst_kaituo_hurt_voice"],
  sst_recheng:["sst_recheng"],
  sst_xuanhuo: ["sst_xuanhuo_charge_voice","sst_xuanhuo_fire_voice"],
  sst_dachu: ["sst_dachu_voice"],
  sst_shixue: ["sst_shixue_self", "sst_shixue_ally"],
  sst_zhengyan: ["sst_zhengyan_voice"],
  sst_jipin: ["sst_jipin_draw", "sst_jipin_give"],
  sst_shixin: ["sst_shixin_pending", "sst_shixin_success_voice", "sst_shixin_failure_voice"],
  sst_xunshen: ["sst_xunshen_draw_pending", "sst_xunshen_loss", "sst_xunshen_draw_failure"],
  sst_genchu: ["sst_genchu_discard", "sst_genchu_success_voice", "sst_genchu_failure_voice", "sst_genchu_raiden_alive", "sst_genchu_raiden_dead"],
  sst_wendao: ["sst_wendao_voice"],
  sst_re_dixin: ["sst_re_dixin_give", "sst_re_dixin_remove"], sst_dingqi: ["sst_dingqi_start", "sst_dingqi_draw", "sst_dingqi_prevent"], sst_re_xianyou: ["sst_re_xianyou"],
  sst_huanwu: ["sst_huanwu", "sst_huanwu_use_voice"],
  sst_miwen: ["sst_miwen"],
  sst_wenbu: ["sst_wenbu"],
  sst_tongxuan: ["sst_tongxuan"],
  sst_shiqi: ["sst_shiqi"],
  sst_shengyong: ["sst_shengyong", "sst_shengyong_draw"],
  sst_daoge: ["sst_daoge"],
  sst_jilv: ["sst_jilv", "sst_jilv_give_voice"], sst_zhenxiu: ["sst_zhenxiu"], sst_huanlei: ["sst_huanlei"],
  sst_tiaoshuang: ["sst_tiaoshuang", "sst_tiaoshuang_chengshi"],
  sst_xianggao: ["sst_xianggao"],
  sst_duanyin: ["sst_duanyin", "sst_duanyin_yin_voice", "sst_duanyin_change_voice"],
  sst_zhuhun: ["sst_zhuhun"],
  sst_shanlie: ["sst_shanlie_damage_voice", "sst_shanlie_recover_voice"],
  sst_haoyan: ["sst_haoyan"],
  sst_jiyu: ["sst_jiyu"],
  sst_yuxiu: ["sst_yuxiu", "sst_yuxiu_use"],
  sst_feiren: ["sst_feiren"],
  sst_huanxi: ["sst_huanxi", "sst_huanxi_wrong", "sst_huanxi_right"],
  sst_moshu: ["sst_moshu"],
  sst_yilong: ["sst_yilong_voice"],
  sst_shenpan: ["sst_shenpan_voice"],
  sst_leiyu: ["sst_leiyu"],
  sst_polang: ["sst_polang_gain_voice", "sst_polang_heavy_voice", "sst_polang_release_voice"],
  sst_jingyang: ["sst_jingyang", "sst_jingyang_hehu"],
  sst_miaosuan: ["sst_miaosuan_select_voice", "sst_miaosuan_draw_voice", "sst_miaosuan_gain_voice"],
  sst_haiji: ["sst_haiji"],
  sst_wentai: ["sst_wentai"], sst_miyuan: ["sst_miyuan_charge", "sst_miyuan_use_audio", "sst_miyuan_guohe_audio"],
  sst_shanyao: ["sst_shanyao_loss_success", "sst_shanyao_heal_success"], sst_huanyan: ["sst_huanyan"], sst_duqi: ["sst_duqi"],
  sst_zhongyu: ["sst_zhongyu_guard", "sst_zhongyu_success", "sst_zhongyu_failure"],
  sst_huaqiu: ["sst_huaqiu_start_voice", "sst_huaqiu_guard_voice", "sst_huaqiu_end_voice"],
  sst_wenshou: ["sst_wenshou_select_voice", "sst_wenshou_bless_voice", "sst_wenshou_punish_voice", "sst_wenshou_gain_voice"],
  sst_huanjing: ["sst_huanjing_voice"],
  sst_lanyin: [],
  sst_tiaoting: ["sst_tiaoting"], sst_xixin: ["sst_xixin"],
  sst_xuanlie: ["sst_xuanlie_sha_voice", "sst_xuanlie_gain_voice"],
  sst_shouxing: ["sst_shouxing_yang_voice", "sst_shouxing_yin_voice"],
  sst_zhuying: ["sst_zhuying_gain_voice", "sst_zhuying"], sst_canguang: ["sst_canguang"],
  sst_anshen: ["sst_anshen_start_voice", "sst_anshen_give_voice", "sst_anshen_heal_voice"],
  sst_chanyi: ["sst_chanyi_voice"],
  sst_tianhu: ["sst_tianhu_yang_voice", "sst_tianhu_yin_voice"],
  sst_yingxiang: ["sst_yingxiang_voice"],
  sst_mingshen: ["sst_mingshen_voice", "sst_mingshen_easter_voice"],
  sst_qingzhan: ["sst_qingzhan", "sst_qingzhan_success"],
  sst_songshi: ["sst_songshi_voice"],
  sst_xiecui: ["sst_xiecui_voice"],
  sst_yuxun: ["sst_yuxun_record_voice", "sst_yuxun_convert_voice"],
  sst_chiyi: ["sst_chiyi"],
  sst_luhuo: ["sst_luhuo_start", "sst_luhuo_draw", "sst_luhuo_attack"],
  sst_ruyue: ["sst_ruyue_rise", "sst_ruyue_fall", "sst_ruyue_convert_voice"],
  sst_jianliu: ["sst_jianliu_backup"],
  sst_guiji: ["sst_guiji", "sst_guiji_capture"],
  sst_dianyu: ["sst_dianyu", "sst_dianyu_end_voice", "sst_dianyu_gain_voice"],
  sst_xingmie: ["sst_xingmie"],
  sst_sp_xigou: ["sst_xigou_number", "sst_xigou_suit", "sst_xigou_type"],
  sst_sp_wanli: ["sst_wanli_choice"],
  sst_sp_yaoyue: ["sst_yaoyue_voice"],
  sst_xigou: ["sst_xigou_number", "sst_xigou_suit", "sst_xigou_type", "sst_xigou_view"],
  sst_wanli: ["sst_wanli_choice", "sst_wanli_beishui"],
  sst_yaoyue: ["sst_yaoyue_voice"],
  sst_bowu: ["sst_bowu", "sst_bowu_draw"],
  sst_xunlin: ["sst_xunlin_skill", "sst_xunlin_burst"],
  sst_bowen: ["sst_bowen_reveal_voice", "sst_bowen_convert_voice"],
  sst_shizhi: ["sst_shizhi_draw_voice", "sst_shizhi_cancel_voice"],
  sst_tianlin: ["sst_tianlin_before", "sst_tianlin_after", "sst_tianlin_draw_voice"],
  sst_duanyu: ["sst_duanyu_guard", "sst_duanyu_success", "sst_duanyu_failure"],
  sst_xuanji: ["sst_xuanji_story"],
  sst_miyan_revised: ["sst_miyan_use1", "sst_miyan_use2", "sst_miyan_turn1", "sst_miyan_turn2"],
  sst_yingxin: ["sst_yingxin_start", "sst_yingxin_draw1", "sst_yingxin_draw2"],
  sst_zhuyao: ["sst_zhuyao_lose1", "sst_zhuyao_lose2", "sst_zhuyao_draw1", "sst_zhuyao_draw2", "sst_zhuyao_chengshi"],
  sst_miyan: ["sst_miyan_use1", "sst_miyan_use2", "sst_miyan_turn1", "sst_miyan_turn2"],
  sst_citlali_lianying: ["sst_citlali_lianying1", "sst_citlali_lianying2"],
  sst_jiliu: ["sst_jiliu"], sst_shuijing: ["sst_shuijing"],
  sst_due: ["sst_due_gain1", "sst_due_gain2", "sst_due_give1", "sst_due_give2"],
  sst_huihai: ["sst_huihai_voice1", "sst_huihai_voice2", "sst_huihai_voice3"],
  sst_fengya: ["sst_fengya_voice1", "sst_fengya_voice2", "sst_fengya_voice3"],
  sst_shiya: ["sst_shiya_heal1", "sst_shiya_heal2", "sst_shiya_heal3", "sst_fengya_voice1", "sst_fengya_voice2", "sst_fengya_voice3"],
  sst_cijue: ["sst_cijue_start", "sst_cijue_win"],
  sst_xianjing: ["sst_xianjing_damage", "sst_xianjing_other"], sst_cimei: [],
  sst_nuowu: ["sst_nuowu_start", "sst_nuowu_damage"], sst_jiangmo: ["sst_jiangmo"],
  sst_qiyun: ["sst_qiyun_intro", "sst_qiyun_sun", "sst_qiyun_morning", "sst_qiyun_name", "sst_qiyun_hilichurl", "sst_qiyun_ningguang"],
  sst_wangsheng: ["sst_wangsheng_customer1", "sst_wangsheng_customer2", "sst_wangsheng_customer3"],
  sst_youdie: ["sst_youdie_burst"],
  sst_liutian: ["sst_liutian", "sst_liutian_sha"], sst_linji: ["sst_linji"], sst_xingzuo: ["sst_xingzuo"],
  sst_luanyin: ["sst_luanyin"], sst_xianzhu: ["sst_xianzhu"],
  sst_pianzhuan: ["sst_pianzhuan_convert_voice", "sst_pianzhuan_repeat_voice"],
  sst_chuchen: ["sst_chuchen"],
  sst_xiansheng: ["sst_xiansheng"], sst_baie: ["sst_baie"],
  sst_lengfeng: ["sst_lengfeng"],
  sst_zhaohuan: [
    "sst_zhaohuan_open", "sst_zhaohuan_pack", "sst_zhaohuan_negate",
    "sst_zhaohuan_damage", "sst_zhaohuan_other", "sst_zhaohuan_self",
  ],
  sst_wuxiang: ["sst_wuxiang_ready_voice", "sst_wuxiang_hurt_voice", "sst_wuxiang_sha_voice", "sst_wuxiang_duel_voice", "sst_wuxiang_thunder_voice"],
  sst_suoguo: ["sst_suoguo_voice"], sst_yushen: ["sst_yushen_awaken_voice", "sst_yushen_voice"],
  sst_jingwu: ["sst_jingwu_convert_voice", "sst_jingwu_gain_voice", "sst_jingwu_damage_voice", "sst_jingwu_draw_voice"],
  sst_kuanglan: ["sst_kuanglan", "sst_kuanglan_repay_voice"],
  sst_chihun: ["sst_chihun_gain", "sst_chihun_overflow", "sst_chihun_convert"],
  sst_fentian: ["sst_fentian_charge", "sst_fentian_fire"],
  sst_zailin: ["sst_zailin"],
  sst_huohua: ["sst_huohua_blast"], sst_taopao: ["sst_taopao", "sst_huohua_blast"],
  sst_guiwang: ["sst_guiwang_damage", "sst_guiwang_hurt", "sst_guiwang_move", "sst_guiwang"], sst_yongyi: ["sst_yongyi", "sst_yongyi_lose"],
  sst_dixin: ["sst_dixin_give", "sst_dixin_remove"],
  sst_qianyan: ["sst_qianyan_armor"], sst_xianyou: ["sst_xianyou"],
  sst_bailu: ["sst_bailu"],
  sst_binghua: ["sst_binghua", "sst_binghua_choice", "sst_binghua_take"],
  sst_moran: ["sst_moran"],
  sst_sanxing: ["sst_sanxing"], sst_xingjia: ["sst_xingjia"],
  sst_kejuan: ["sst_kejuan"], sst_leili: ["sst_leili"], sst_yuheng: ["sst_yuheng"],
  sst_niyan: ["sst_niyan"], sst_chenxi: ["sst_chenxi"],
  sst_yizhou: ["sst_yizhou", "sst_yizhou_move"],
  sst_xinzhai: ["sst_xinzhai"], sst_lingwei: ["sst_lingwei"],
  sst_kuanghuo: ["sst_kuanghuo"], sst_yuantu: ["sst_yuantu"],
  sst_zhangdeng: ["sst_zhangdeng", "sst_zhangdeng_use_voice"], sst_moke: ["sst_moke_voice"],
  sst_xiaji: ["sst_xiaji", "sst_xiaji_burst"], sst_huahuo: ["sst_huahuo"],
  sst_zixu: ["sst_zixu"],
  sst_hundun: ["sst_hundun"],
  sst_suxing: ["sst_suxing_voice"],
  sst_xiangchou: ["sst_xiangchou"],
  sst_xiayin: ["sst_xiayin_use", "sst_xiayin_flip"],
  sst_sulv: ["sst_sulv"], sst_zhenyue: [],
  sst_langhua: ["sst_langhua_start", "sst_langhua_low", "sst_langhua_mid", "sst_langhua_high"],
  sst_nichi: ["sst_nichi"],
  sst_sanxiang: [],
  sst_yunjian: ["sst_yunjian_form", "sst_yunjian_full", "sst_sanxiang_leave_yun"],
  sst_yanjian: ["sst_yanjian_damage", "sst_yanjian_control_voice", "sst_yanjian_full_damage", "sst_yanjian_full_control_voice", "sst_sanxiang_leave_yan"],
  sst_renjian: ["sst_renjian_reveal", "sst_renjian_gift", "sst_renjian_full_reveal", "sst_renjian_full_gift", "sst_sanxiang_leave_ren"],
  // 酒诗使用温迪专属语音，翻面取牌不重复播放。
  sst_yinyou: ["sst_yinyou"], sst_jiushi: ["sst_jiushi"],
};

export function installSkillVoices(get) {
  const Audio = get.Audio;
  if (!Audio || Audio.skill.fanSkillVoices) return;
  const original = Audio.skill;
  function skill(options) {
    const result = original.call(this, options);
    const group = skillVoiceGroups[options.skill];
    if (group && options.info === undefined && options.args === undefined) {
      // 使用原方法解析各分支，绕过汇总层以免自引用；不读取或改变对局状态。
      const branches = group.map(id => original.call(this, { ...options, skill: id }));
      const lines = branches.flatMap(audio => audio.textList);
      // 原生详情调用不带 args/info 键；trySkillAudio 即便参数为空也会带这两个键。
      if (!Object.hasOwn(options, "args") && !Object.hasOwn(options, "info")) {
        // 同一句原声可能被复制为不同分支文件；试听按台词去重，与显示列表一致。
        const seenLines = new Set(), seenFiles = new Set(), files = [];
        for (const branch of branches) {
          const texts = branch.textList;
          branch.fileList.forEach((file, index) => {
            const line = texts[index];
            if (seenFiles.has(file) || (line && seenLines.has(line))) return;
            seenFiles.add(file);
            if (line) seenLines.add(line);
            files.push(file);
          });
        }
        Object.defineProperty(result, "fileList", { get: () => files.slice() });
      }
      Object.defineProperty(result, "textList", {
        get: () => lines.length ? [...new Set(lines)] : ["此技能暂无语音。"],
      });
    }
    return result;
  }
  skill.fanSkillVoices = true;
  Audio.skill = skill;
}
