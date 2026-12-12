import collectedPortraits from "../ui/collected-portrait-map.js";
const characters = {
 sst_shinobu:["female","qun","3/3/1",["sst_tongcai","sst_geshe"],["ext:原神/image/character/arena/sst_shinobu.png","skinPath:ext:原神/image/skin/sst_shinobu/arena/","die:ext:原神/audio/shinobu/die:3:ogg"]],
 sst_heizou:["male","wu","3/3/1",["sst_kanpo","sst_luxin"],["ext:原神/image/character/arena/sst_heizou.png","skinPath:ext:原神/image/skin/sst_heizou/arena/","die:ext:原神/audio/heizou/die:3:ogg"]],
 sst_gorou:["male","shu",4,["sst_quanzhen"],["ext:原神/image/character/arena/sst_gorou.png","skinPath:ext:原神/image/skin/sst_gorou/arena/","die:ext:原神/audio/gorou/die:3:ogg"]],
 sst_thoma:["male","shu",4,["sst_yindu","sst_jiachen"],["ext:原神/image/character/arena/sst_thoma.png","skinPath:ext:原神/image/skin/sst_thoma/arena/","die:ext:原神/audio/thoma/die:3:ogg"]],
 sst_sara:["female","wei",4,["sst_yanzhen","sst_wojie"],["ext:原神/image/character/arena/sst_sara.png","skinPath:ext:原神/image/skin/sst_sara/arena/","die:ext:原神/audio/sara/die:3:ogg"]],
 sst_yanfei:["female","shu","3/3/1",["sst_danhuo","sst_fashou"],["die:ext:原神/audio/yanfei/die:3:ogg","ext:原神/image/character/arena/sst_yanfei.png","skinPath:ext:原神/image/skin/sst_yanfei/arena/"]],
 sst_xinyan:["female","shu",4,["sst_yaobai","sst_gaoge"],["ext:原神/image/character/arena/sst_xinyan.png","skinPath:ext:原神/image/skin/sst_xinyan/arena/","die:ext:原神/audio/xinyan/die:3:ogg"]],
 sst_rosaria:["female","wei",4,["sst_dunying"],["ext:原神/image/character/arena/sst_rosaria.png","skinPath:ext:原神/image/skin/sst_rosaria/arena/","die:ext:原神/audio/rosaria/die:3:ogg"]],
 sst_diona:["female","wei","3/3/1",["sst_tetiao","sst_zuixiang"],["ext:原神/image/character/arena/sst_diona.png","skinPath:ext:原神/image/skin/sst_diona/arena/","die:ext:原神/audio/diona/die:3:ogg"]],
 sst_fischl:["female","qun",4,["sst_yexun","sst_sihuan"],["die:ext:原神/audio/fischl/die:3:ogg","ext:原神/image/character/arena/sst_fischl.png","skinPath:ext:原神/image/skin/sst_fischl/arena/"]],
 sst_beidou:["female","shu",4,["sst_talang"],["ext:原神/image/character/arena/sst_beidou.png","skinPath:ext:原神/image/skin/sst_beidou/arena/","die:ext:原神/audio/beidou/die:3:ogg"]],
 sst_barbara:["female","wu","3/3/1",["sst_yanchang","sst_anke"],["ext:原神/image/character/arena/sst_barbara.png","skinPath:ext:原神/image/skin/sst_barbara/arena/","die:ext:原神/audio/barbara/die:3:ogg"]],
 sst_noelle:["female","qun","4/4/1",["sst_saochu","sst_nvpu"],["ext:原神/image/character/arena/sst_noelle.png","skinPath:ext:原神/image/skin/sst_noelle/arena/","die:ext:原神/audio/noelle/die:3:ogg"]],
 sst_chongyun:["male","qun",4,["sst_xingluo","sst_quxie"],["ext:原神/image/character/arena/sst_chongyun.png", "skinPath:ext:原神/image/skin/sst_chongyun/arena/","die:ext:原神/audio/chongyun/die:3:ogg"]],
 sst_sucrose:["female","wu","3/3/1",["sst_huifeng","sst_shikong"],["ext:原神/image/character/arena/sst_sucrose.png","skinPath:ext:原神/image/skin/sst_sucrose/arena/","die:ext:原神/audio/sucrose/die:3:ogg"]],
 sst_xingqiu:["male","wei","3/3/1",["sst_kangkai","sst_yulian"],["ext:原神/image/character/arena/sst_xingqiu.png","skinPath:ext:原神/image/skin/sst_xingqiu/arena/","die:ext:原神/audio/xingqiu/die:3:ogg"]],
 sst_bennett:["male","shu",4,["sst_kaituo","sst_recheng"],["ext:原神/image/character/arena/sst_bennett.png","skinPath:ext:原神/image/skin/sst_bennett/arena/","die:ext:原神/audio/bennett/die:3"]],
  "sst_kaeya": [
    "male",
    "wei",
    4,
    [
      "sst_lengren",
      "sst_cangfeng"
    ],
    [
      "ext:原神/image/character/arena/sst_kaeya.png",
      "skinPath:ext:原神/image/skin/sst_kaeya/arena/",
      "die:ext:原神/audio/kaeya/die:3:ogg"
    ]
  ],
  "sst_amber": [
    "female",
    "shu",
    4,
    [
      "sst_zhencha",
      "sst_guanjun"
    ],
    [
      "ext:原神/image/character/arena/sst_amber.png",
      "skinPath:ext:原神/image/skin/sst_amber/arena/",
      "die:ext:原神/audio/amber/die:3:ogg"
    ]
  ],
  "sst_lisa": [
    "female",
    "qun",
    "3/3/1",
    [
      "sst_guancang",
      "sst_wucha"
    ],
    [
      "ext:原神/image/character/arena/sst_lisa.png",
      "skinPath:ext:原神/image/skin/sst_lisa/arena/",
      "die:ext:原神/audio/lisa/die:3:ogg"
    ]
  ],
  "sst_kirara": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_bohe",
      "sst_bupa"
    ],
    [
      "ext:原神/image/character/arena/sst_kirara.png",
      "skinPath:ext:原神/image/skin/sst_kirara/arena/",
      "die:ext:原神/audio/kirara/die:3:ogg"
    ]
  ],
  "sst_freminet": [
    "male",
    "wei",
    4,
    [
      "sst_shenqian"
    ],
    [
      "ext:原神/image/character/arena/sst_freminet.png",
      "skinPath:ext:原神/image/skin/sst_freminet/arena/",
      "die:ext:原神/audio/freminet/die:3:ogg"
    ]
  ],
  "sst_gaming": [
    "male",
    "shu",
    4,
    [
      "sst_wushou",
      "sst_baobiao"
    ],
    [
      "ext:原神/image/character/arena/sst_gaming.png", "skinPath:ext:原神/image/skin/sst_gaming/arena/",
      "die:ext:原神/audio/gaming/die:3:ogg"
    ]
  ],
  "sst_kachina": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_baishi",
      "sst_zhuanzhuan"
    ],
    [
      "ext:原神/image/character/arena/sst_kachina.png", "skinPath:ext:原神/image/skin/sst_kachina/arena/",
      "die:ext:原神/audio/kachina/die:3:ogg"
    ]
  ],
  "sst_sethos": [
    "male",
    "shu",
    4,
    [
      "sst_yinlu",
      "sst_guixian"
    ],
    [
      "die:ext:原神/audio/sethos/die:3:ogg",
      "ext:原神/image/character/arena/sst_sethos.png",
      "skinPath:ext:原神/image/skin/sst_sethos/arena/"
    ]
  ],
  "sst_lynette": [
    "female",
    "qun",
    "3/3/1",
    [
      "sst_daiji",
      "sst_qiaoshi"
    ],
    [
      "ext:原神/image/character/arena/sst_lynette.png",
      "skinPath:ext:原神/image/skin/sst_lynette/arena/",
      "die:ext:原神/audio/lynette/die:3:ogg"
    ]
  ],
  "sst_charlotte": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_zhenxiang",
      "sst_baoshe"
    ],
    [
      "ext:原神/image/character/arena/sst_charlotte.png",
      "skinPath:ext:原神/image/skin/sst_charlotte/arena/",
      "die:ext:原神/audio/charlotte/die:3:ogg"
    ]
  ],
  "sst_dahlia": [
    "male",
    "wu",
    "3/3/1",
    [
      "sst_zhuji",
      "sst_haoshi"
    ],
    [
      "ext:原神/image/character/arena/sst_dahlia.png",
      "skinPath:ext:原神/image/skin/sst_dahlia/arena/"
    ]
  ],
  "sst_ororon": [
    "male",
    "wei",
    4,
    [
      "sst_cangmi",
      "sst_tonggan"
    ],
    [
      "ext:原神/image/character/arena/sst_ororon.png", "skinPath:ext:原神/image/skin/sst_ororon/arena/",
      "die:ext:原神/audio/ororon/die:3:ogg"
    ]
  ],
  "sst_iansan": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_jiaolian",
      "sst_liliang"
    ],
    [
      "ext:原神/image/character/arena/sst_iansan.png", "skinPath:ext:原神/image/skin/sst_iansan/arena/",
      "die:ext:原神/audio/iansan/die:3:ogg"
    ]
  ],
  "sst_ifa": [
    "male",
    "wu",
    4,
    [
      "sst_yujie",
      "sst_jijiu"
    ],
    [
      "ext:原神/image/character/arena/sst_ifa.png", "skinPath:ext:原神/image/skin/sst_ifa/arena/",
      "die:ext:原神/audio/ifa/die:3:ogg"
    ]
  ],
  "sst_lanyan": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_yinling",
      "sst_pixie"
    ],
    [
      "ext:原神/image/character/arena/sst_lanyan.png",
      "skinPath:ext:原神/image/skin/sst_lanyan/arena/",
      "die:ext:原神/audio/lanyan/die:3:ogg"
    ]
  ],
  "sst_prune": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_liemo",
      "sst_rumo"
    ],
    [
      "ext:原神/image/character/arena/sst_prune.png", "skinPath:ext:原神/image/skin/sst_prune/arena/", "die:ext:原神/audio/prune/die:3:ogg"
    ]
  ],
  "sst_illuga": [
    "male",
    "qun",
    4,
    [
      "sst_xunye",
      "sst_tuoshen"
    ],
    [
      "ext:原神/image/character/arena/sst_illuga.png", "skinPath:ext:原神/image/skin/sst_illuga/arena/", "die:ext:原神/audio/illuga/die:3:ogg"
    ]
  ],
  "sst_jahoda": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_haigou",
      "sst_baozang"
    ],
    [
      "ext:原神/image/character/arena/sst_jahoda.png", "skinPath:ext:原神/image/skin/sst_jahoda/arena/",
      "die:ext:原神/audio/jahoda/die:3:ogg"
    ]
  ],
  "sst_mokuai_ceshi": [
    "female",
    "qun",
    8,
    [
      "sst_ceshi",
      "sst_biesi"
    ],
    [
      "ext:原神/image/character/arena/sst_mokuai_ceshi.png", "skinPath:ext:原神/image/skin/sst_mokuai_ceshi/arena/",
      "forbidai"
    ]
  ],
  "sst_aino": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_miaoxie",
      "sst_chongya"
    ],
    [
      "die:ext:原神/audio/aino/die:3:ogg",
      "ext:原神/image/character/arena/sst_aino.png", "skinPath:ext:原神/image/skin/sst_aino/arena/"
    ]
  ],
  "sst_cyno": [
    "male",
    "qun",
    4,
    [
      "sst_lengfeng",
      "sst_zhaohuan"
    ],
    [
      "ext:原神/image/character/arena/sst_cyno.png",
      "die:ext:原神/audio/cyno/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_cyno/arena/"
    ]
  ],
  "sst_alhaitham": [
    "male",
    "wu",
    4,
    [
      "sst_zhengyan",
      "sst_jipin"
    ],
    [
      "ext:原神/image/character/arena/sst_alhaitham.png",
      "die:ext:原神/audio/alhaitham/die/sst_alhaitham1.ogg",
      "die:ext:原神/audio/alhaitham/die/sst_alhaitham2.ogg",
      "die:ext:原神/audio/alhaitham/die/sst_alhaitham3.ogg",
      "skinPath:ext:原神/image/skin/sst_alhaitham/arena/"
    ]
  ],
  "sst_dehya": [
    "female",
    "shu",
    4,
    [
      "sst_chizong",
      "sst_shixue"
    ],
    [
      "ext:原神/image/character/arena/sst_dehya.png",
      "die:ext:原神/audio/dehya/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_dehya/arena/"
    ]
  ],
  "sst_wanderer": [
    "male",
    "wei",
    "3/3/1",
    [
      "sst_shixin",
      "sst_xunshen",
      "sst_genchu"
    ],
    [
      "ext:原神/image/character/arena/sst_wanderer.png",
      "die:ext:原神/audio/wanderer/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_wanderer/arena/"
    ]
  ],
  "sst_sandrone": [
    "female",
    "qun",
    4,
    [
      "sst_xigou",
      "sst_wanli",
      "sst_yaoyue"
    ],
    [
      "ext:原神/image/character/arena/sst_sandrone.png", "skinPath:ext:原神/image/skin/sst_sandrone/arena/",
      "die:ext:原神/audio/sandrone/die:3:ogg"
    ]
  ],
  "sst_durin": [
    "male",
    "shu",
    4,
    [
      "sst_weijing",
      "sst_hundun",
      "sst_zixu"
    ],
    [
      "ext:原神/image/character/arena/sst_durin.png",
      "die:ext:原神/audio/durin/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_durin/arena/"
    ]
  ],
  "sst_nicole": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_tianlin",
      "sst_duanyu"
    ],
    [
      "ext:原神/image/character/arena/sst_nicole.png",
      "die:ext:原神/audio/nicole/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_nicole/arena/"
    ]
  ],
  "sst_linnea": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_bowen",
      "sst_shizhi"
    ],
    [
      "ext:原神/image/character/arena/sst_linnea.png",
      "die:ext:原神/audio/linnea/die:3",
      "skinPath:ext:原神/image/skin/sst_linnea/arena/"
    ]
  ],
  "sst_citlali_revised": [
    "female",
    "qun",
    "3/3/1",
    [
      "sst_yingxin",
      "sst_zhuyao",
      "sst_miyan_revised"
    ],
    [
      "ext:原神/image/character/arena/sst_citlali.png",
      "die:ext:原神/audio/citlali/die/sst_citlali1.ogg",
      "die:ext:原神/audio/citlali/die/sst_citlali2.ogg",
      "die:ext:原神/audio/citlali/die/sst_citlali3.ogg",
      "skinPath:ext:原神/image/skin/sst_citlali/arena/"
    ]
  ],
  "sst_tighnari": [
    "male",
    "wu",
    4,
    [
      "sst_bowu",
      "sst_xunlin"
    ],
    [
      "ext:原神/image/character/arena/sst_tighnari.png", "skinPath:ext:原神/image/skin/sst_tighnari/arena/",
      "die:ext:原神/audio/tighnari/die:3:ogg"
    ]
  ],
  "sst_mona": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_jiliu",
      "sst_shuijing"
    ],
    [
      "ext:原神/image/character/arena/sst_mona.png", "skinPath:ext:原神/image/skin/sst_mona/arena/",
      "die:ext:原神/audio/mona/die:3"
    ]
  ],
  "sst_qiqi": [
    "female",
    "wei",
    "3/3/3",
    [
      "sst_due",
      "sst_huihai"
    ],
    [
      "ext:原神/image/character/arena/sst_qiqi.png",
      "die:ext:原神/audio/qiqi/die:3",
      "skinPath:ext:原神/image/skin/sst_qiqi/arena/"
    ]
  ],
  "sst_jean": [
    "female",
    "wu",
    4,
    [
      "sst_fengya",
      "sst_shiya"
    ],
    [
      "ext:原神/image/character/arena/sst_jean.png", "skinPath:ext:原神/image/skin/sst_jean/arena/",
      "die:ext:原神/audio/jean/die:3"
    ]
  ],
  "sst_xiao": [
    "male",
    "wu",
    4,
    [
      "sst_nuowu",
      "sst_jiangmo"
    ],
    [
      "ext:原神/image/character/arena/sst_xiao.png",
      "die:ext:原神/audio/xiao/die:3",
      "skinPath:ext:原神/image/skin/sst_xiao/arena/"
    ]
  ],
  "sst_hutao": [
    "female",
    "shu",
    "3/6/1",
    [
      "sst_qiyun",
      "sst_wangsheng",
      "sst_youdie"
    ],
    [
      "ext:原神/image/character/arena/sst_hutao.png",
      "skinPath:ext:原神/image/skin/sst_hutao/arena/",
      "die:ext:原神/audio/hutao/die:3:ogg"
    ]
  ],
  "sst_ganyu": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_liutian",
      "sst_linji",
      "sst_xingzuo"
    ],
    [
      "ext:原神/image/character/arena/sst_ganyu.png",
      "die:ext:原神/audio/ganyu/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_ganyu/arena/"
    ]
  ],
  "sst_albedo": [
    "male",
    "qun",
    4,
    [
      "sst_xiansheng",
      "sst_baie"
    ],
    [
      "ext:原神/image/character/arena/sst_albedo.png",
      "die:ext:原神/audio/albedo/die/sst_albedo.ogg",
      "skinPath:ext:原神/image/skin/sst_albedo/arena/"
    ]
  ],
  "sst_ajax": [
    "male",
    "wei",
    4,
    [
      "sst_jingwu",
      "sst_kuanglan"
    ],
    [
      "ext:原神/image/character/arena/sst_ajax.png", "skinPath:ext:原神/image/skin/sst_ajax/arena/",
      "die:ext:原神/audio/ajax/die:2"
    ]
  ],
  "sst_klee": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_huohua",
      "sst_taopao"
    ],
    [
      "ext:原神/image/character/arena/sst_klee.png",
      "die:ext:原神/audio/klee/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_klee/arena/"
    ]
  ],
  "sst_eula": [
    "female",
    "qun",
    4,
    [
      "sst_langhua"
    ],
    [
      "ext:原神/image/character/arena/sst_eula.png",
      "die:ext:原神/audio/eula/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_eula/arena/"
    ]
  ],
  "sst_keqing": [
    "female",
    "qun",
    "3/3/1",
    [
      "sst_kejuan",
      "sst_leili",
      "sst_yuheng"
    ],
    [
      "ext:原神/image/character/arena/sst_keqing.png",
      "die:ext:原神/audio/keqing/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_keqing/arena/"
    ]
  ],
  "sst_diluc": [
    "male",
    "shu",
    4,
    [
      "sst_niyan",
      "sst_chenxi"
    ],
    [
      "ext:原神/image/character/arena/sst_diluc.png", "skinPath:ext:原神/image/skin/sst_diluc/arena/",
      "die:ext:原神/audio/diluc/die:true"
    ]
  ],
  "sst_shenhe": [
    "female",
    "qun",
    4,
    [
      "sst_yizhou",
      "sst_xinzhai",
      "sst_lingwei"
    ],
    [
      "ext:原神/image/character/arena/sst_shenhe.png",
      "die:ext:原神/audio/shenhe/die:true:ogg",
      "die:ext:原神/audio/shenhe/die/sst_shenhe_extra1.ogg",
      "die:ext:原神/audio/shenhe/die/sst_shenhe_extra2.ogg",
      "skinPath:ext:原神/image/skin/sst_shenhe/arena/"
    ]
  ],
  "sst_yelan": [
    "female",
    "wei",
    4,
    [
      "sst_kuanghuo",
      "sst_yuantu"
    ],
    [
      "ext:原神/image/character/arena/sst_yelan.png",
      "die:ext:原神/audio/yelan/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_yelan/arena/"
    ]
  ],
  "sst_ayato": [
    "male",
    "wei",
    4,
    [
      "sst_sanxing",
      "sst_xingjia"
    ],
    [
      "ext:原神/image/character/arena/sst_ayato.png",
      "die:ext:原神/audio/ayato/die:true",
      "skinPath:ext:原神/image/skin/sst_ayato/arena/"
    ]
  ],
  "sst_yoimiya": [
    "female",
    "shu",
    4,
    [
      "sst_xiaji",
      "sst_huahuo"
    ],
    [
      "ext:原神/image/character/arena/sst_yoimiya.png",
      "die:ext:原神/audio/yoimiya/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_yoimiya/arena/"
    ]
  ],
  "sst_ayaka": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_bailu",
      "sst_binghua",
      "sst_moran"
    ],
    [
      "ext:原神/image/character/arena/sst_ayaka.png",
      "die:ext:原神/audio/ayaka/die:true:ogg",
      "die:ext:原神/audio/ayaka/die/sst_ayaka_extra1.ogg",
      "die:ext:原神/audio/ayaka/die/sst_ayaka_extra2.ogg",
      "skinPath:ext:原神/image/skin/sst_ayaka/arena/"
    ]
  ],
  "sst_itto": [
    "male",
    "shu",
    "4/4/2",
    [
      "sst_guiwang",
      "sst_yongyi"
    ],
    [
      "ext:原神/image/character/arena/sst_itto.png",
      "die:ext:原神/audio/itto/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_itto/arena/"
    ]
  ],
  "sst_kokomi": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_miaosuan",
      "sst_haiji"
    ],
    [
      "ext:原神/image/character/arena/sst_kokomi.png",
      "die:ext:原神/audio/kokomi/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_kokomi/arena/"
    ]
  ],
  "sst_kazuha": [
    "male",
    "wu",
    4,
    [
      "sst_jilv",
      "sst_zhenxiu"
    ],
    [
      "ext:原神/image/character/arena/sst_kazuha.png",
      "die:ext:原神/audio/kazuha/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_kazuha/arena/"
    ]
  ],
  "sst_yaemiko": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_tianhu",
      "sst_yingxiang",
      "sst_mingshen"
    ],
    [
      "ext:原神/image/character/arena/sst_yaemiko.png",
      "die:ext:原神/audio/yaemiko/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_yaemiko/arena/"
    ]
  ],
  "sst_raiden": [
    "female",
    "qun",
    4,
    [
      "sst_wuxiang",
      "sst_suoguo"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_raiden.png",
      "die:ext:原神/audio/raiden/die/sst_raiden.ogg",
      "skinPath:ext:原神/image/skin/sst_raiden/arena/"
    ]
  ],
  "sst_re_zhongli": [
    "male",
    "shu",
    "4/4/1",
    [
      "sst_re_dixin",
      "sst_dingqi",
      "sst_re_xianyou"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_re_zhongli.png",
      "die:ext:原神/audio/zhongli_rework/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_re_zhongli/arena/"
    ]
  ],
  "sst_zhongli": [
    "male",
    "shu",
    "4/4/1",
    [
      "sst_dixin",
      "sst_qianyan",
      "sst_xianyou"
    ],
    [
      "unseen",
      "zhu",
      "ext:原神/image/character/arena/sst_zhongli.png", "skinPath:ext:原神/image/skin/sst_zhongli/arena/",
      "die:ext:原神/audio/zhongli/die:true:ogg"
    ]
  ],
  "sst_venti": [
    "male",
    "wu",
    "3/3/1",
    [
      "sst_yinyou",
      "sst_qingzhan",
      "sst_songshi"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_venti.png",
      "die:ext:原神/audio/venti/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_venti/arena/"
    ]
  ],
  "sst_nilou": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_pianzhuan",
      "sst_chuchen"
    ],
    [
      "ext:原神/image/character/arena/sst_nilou.png",
      "die:ext:原神/audio/nilou/die:true:ogg",
      "die:ext:原神/audio/nilou/die/sst_nilou_extra2.ogg",
      "die:ext:原神/audio/nilou/die/sst_nilou_extra3.ogg",
      "skinPath:ext:原神/image/skin/sst_nilou/arena/"
    ]
  ],
  "sst_baizhu": [
    "male",
    "wu",
    "3/3/1",
    [
      "sst_wenbu",
      "sst_tongxuan",
      "sst_shiqi"
    ],
    [
      "ext:原神/image/character/arena/sst_baizhu.png",
      "die:ext:原神/audio/baizhu/die/sst_baizhu1.ogg",
      "die:ext:原神/audio/baizhu/die/sst_baizhu2.ogg",
      "die:ext:原神/audio/baizhu/die/sst_baizhu3.ogg",
      "skinPath:ext:原神/image/skin/sst_baizhu/arena/"
    ]
  ],
  "sst_zibai": [
    "female",
    "shu",
    "4/4/1",
    [
      "sst_nichi",
      "sst_sanxiang"
    ],
    [
      "ext:原神/image/character/arena/sst_zibai.png",
      "skinPath:ext:原神/image/skin/sst_zibai/arena/"
    ]
  ],
  "sst_varka": [
    "male",
    "wu",
    4,
    [
      "sst_shuofeng",
      "sst_xijuan",
      "sst_kaige"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_varka.png", "skinPath:ext:原神/image/skin/sst_varka/arena/",
      "die:ext:原神/audio/varka/die:3:ogg"
    ]
  ],
  "sst_columbina": [
    "female",
    "wei",
    "3/3/1",
    [
      "sst_xiangchou",
      "sst_xiayin",
      "sst_sulv",
      "sst_zhenyue"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_columbina.png",
      "die:ext:原神/audio/columbina/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_columbina/arena/"
    ]
  ],
  "sst_nefer": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_huanwu",
      "sst_miwen"
    ],
    [
      "ext:原神/image/character/arena/sst_nefer.png",
      "die:ext:原神/audio/nefer/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_nefer/arena/"
    ]
  ],
  "sst_flins": [
    "male",
    "wei",
    4,
    [
      "sst_zhangdeng",
      "sst_moke"
    ],
    [
      "ext:原神/image/character/arena/sst_flins.png",
      "die:ext:原神/audio/flins/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_flins/arena/"
    ]
  ],
  "sst_lauma": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_shengyong",
      "sst_daoge"
    ],
    [
      "ext:原神/image/character/arena/sst_lauma.png",
      "die:ext:原神/audio/lauma/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_lauma/arena/"
    ]
  ],
  "sst_ineffa": [
    "female",
    "wei",
    4,
    [
      "sst_wentai",
      "sst_miyuan"
    ],
    [
      "ext:原神/image/character/arena/sst_ineffa.png",
      "die:ext:原神/audio/ineffa/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_ineffa/arena/"
    ]
  ],
  "sst_navia": [
    "female",
    "qun",
    "4/4/2",
    [
      "sst_cijue",
      "sst_xianjing",
      "sst_cimei"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_navia.png",
      "die:ext:原神/audio/navia/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_navia/arena/"
    ]
  ],
  "sst_nahida": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_huaqiu",
      "sst_wenshou",
      "sst_huanjing",
      "sst_lanyin"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_nahida.png",
      "die:ext:原神/audio/nahida/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_nahida/arena/"
    ]
  ],
  "sst_mizuki": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_anshen",
      "sst_chanyi"
    ],
    [
      "ext:原神/image/character/arena/sst_mizuki.png",
      "die:ext:原神/audio/mizuki/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_mizuki/arena/"
    ]
  ],
  "sst_wriothesley": [
    "male",
    "qun",
    4,
    [
      "sst_dianyu"
    ],
    [
      "ext:原神/image/character/arena/sst_wriothesley.png",
      "die:ext:原神/audio/wriothesley/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_wriothesley/arena/"
    ]
  ],
  "sst_neuvillette": [
    "male",
    "wei",
    4,
    [
      "sst_yilong",
      "sst_shenpan",
      "sst_leiyu"
    ],
    [
      "ext:原神/image/character/arena/sst_neuvillette.png",
      "die:ext:原神/audio/neuvillette/die/sst_neuvillette1.ogg",
      "die:ext:原神/audio/neuvillette/die/sst_neuvillette2.ogg",
      "die:ext:原神/audio/neuvillette/die/sst_neuvillette3.ogg",
      "skinPath:ext:原神/image/skin/sst_neuvillette/arena/"
    ]
  ],
  "sst_lyney": [
    "male",
    "shu",
    4,
    [
      "sst_huanxi",
      "sst_moshu"
    ],
    [
      "ext:原神/image/character/arena/sst_lyney.png",
      "die:ext:原神/audio/lyney/die:3",
      "skinPath:ext:原神/image/skin/sst_lyney/arena/"
    ]
  ],
  "sst_arlecchino": [
    "female",
    "shu",
    4,
    [
      "sst_chiyi",
      "sst_luhuo",
      "sst_ruyue"
    ],
    [
      "ext:原神/image/character/arena/sst_arlecchino.png",
      "die:ext:原神/audio/arlecchino/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_arlecchino/arena/"
    ]
  ],
  "sst_skirk": [
    "female",
    "qun",
    4,
    [
      "sst_jianliu",
      "sst_guiji",
      "sst_xingmie"
    ],
    [
      "ext:原神/image/character/arena/sst_skirk.png", "skinPath:ext:原神/image/skin/sst_skirk/arena/",
      "die:ext:原神/audio/skirk/die:3:ogg"
    ]
  ],
  "sst_escoffier": [
    "female",
    "qun",
    4,
    [
      "sst_tiaoshuang",
      "sst_xianggao"
    ],
    [
      "ext:原神/image/character/arena/sst_escoffier.png",
      "die:ext:原神/audio/escoffier/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_escoffier/arena/"
    ]
  ],
  "sst_varesa": [
    "female",
    "shu",
    4,
    [
      "sst_shanlie",
      "sst_haoyan"
    ],
    [
      "ext:原神/image/character/arena/sst_varesa.png",
      "die:ext:原神/audio/varesa/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_varesa/arena/"
    ]
  ],
  "sst_mavuika": [
    "female",
    "shu",
    4,
    [
      "sst_chihun",
      "sst_fentian",
      "sst_zailin"
    ],
    [
      "zhu",
      "ext:原神/image/character/arena/sst_mavuika.png",
      "die:ext:原神/audio/mavuika/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_mavuika/arena/"
    ]
  ],
  "sst_chasca": [
    "female",
    "wu",
    4,
    [
      "sst_tiaoting",
      "sst_xixin"
    ],
    [
      "ext:原神/image/character/arena/sst_chasca.png",
      "die:ext:原神/audio/chasca/die:2:ogg",
      "skinPath:ext:原神/image/skin/sst_chasca/arena/"
    ]
  ],
  "sst_xilonen": [
    "female",
    "shu",
    "4/4/1",
    [
      "sst_duanyin",
      "sst_zhuhun"
    ],
    [
      "ext:原神/image/character/arena/sst_xilonen.png",
      "die:ext:原神/audio/xilonen/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_xilonen/arena/"
    ]
  ],
  "sst_kinich": [
    "male",
    "wu",
    4,
    [
      "sst_xuanlie",
      "sst_shouxing"
    ],
    [
      "ext:原神/image/character/arena/sst_kinich.png",
      "die:ext:原神/audio/kinich/die:2:ogg",
      "skinPath:ext:原神/image/skin/sst_kinich/arena/"
    ]
  ],
  "sst_mualani": [
    "female",
    "wei",
    4,
    [
      "sst_polang"
    ],
    [
      "ext:原神/image/character/arena/sst_mualani.png",
      "die:ext:原神/audio/mualani/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_mualani/arena/"
    ]
  ],
  "sst_emilie": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_xiecui",
      "sst_yuxun"
    ],
    [
      "ext:原神/image/character/arena/sst_emilie.png",
      "die:ext:原神/audio/emilie/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_emilie/arena/"
    ]
  ],
  "sst_sigewinne": [
    "female",
    "wei",
    4,
    [
      "sst_jingyang",
      "sst_jiyu"
    ],
    [
      "ext:原神/image/character/arena/sst_sigewinne.png",
      "die:ext:原神/audio/sigewinne/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_sigewinne/arena/"
    ]
  ],
  "sst_clorinde": [
    "female",
    "wei",
    4,
    [
      "sst_zhuying",
      "sst_canguang"
    ],
    [
      "ext:原神/image/character/arena/sst_clorinde.png", "skinPath:ext:原神/image/skin/sst_clorinde/arena/",
      "die:ext:原神/audio/clorinde/die:3:ogg"
    ]
  ],
  "sst_chiori": [
    "female",
    "shu",
    4,
    [
      "sst_yuxiu",
      "sst_feiren"
    ],
    [
      "ext:原神/image/character/arena/sst_chiori.png",
      "die:ext:原神/audio/chiori/die:3:ogg",
      "skinPath:ext:原神/image/skin/sst_chiori/arena/"
    ]
  ],
  "sst_xianyun": [
    "female",
    "wu",
    "3/3/1",
    [
      "sst_luanyin",
      "sst_xianzhu"
    ],
    [
      "ext:原神/image/character/arena/sst_xianyun.png",
      "die:ext:原神/audio/xianyun/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_xianyun/arena/"
    ]
  ],
  "sst_chevreuse": [
    "female",
    "shu",
    "3/3/1",
    [
      "sst_hewei",
      "sst_guzhen"
    ],
    [
      "ext:原神/image/character/arena/sst_chevreuse.png", "skinPath:ext:原神/image/skin/sst_chevreuse/arena/",
      "die:ext:原神/audio/chevreuse/die:3:ogg"
    ]
  ],
  "sst_furina": [
    "female",
    "wei",
    4,
    [
      "sst_shanyao",
      "sst_huanyan",
      "sst_zhongyu"
    ],
    [
      "ext:原神/image/character/arena/sst_furina.png",
      "die:ext:原神/audio/furina/die:true:ogg",
      "skinPath:ext:原神/image/skin/sst_furina/arena/"
    ]
  ]
};
characters.sst_xiangling = ["female","shu",4,["sst_xuanhuo","sst_dachu"],["ext:原神/image/character/arena/sst_xiangling.png","die:ext:原神/audio/xiangling/die:3:ogg"]];
// Change image bindings only. Existing illustrations stay available as native skins.
for (const [id, art] of Object.entries(collectedPortraits)) {
  const definition = characters[id];
  if (!definition) continue;
  definition[4] = definition[4].map(tag => tag.startsWith("ext:原神/image/character/") ? `ext:原神/${art.arena}` : tag);
  if (Object.keys(art.skins).length && !definition[4].some(tag => tag.startsWith("skinPath:"))) {
    definition[4].push(`skinPath:ext:原神/image/skin/${id}/arena/`);
  }
}
characters.sst_ningguang = ["female","shu","3/3/1",["sst_yizhi","sst_tianquan"],["die:ext:原神/audio/ningguang/die:3:ogg","ext:原神/image/character/arena/sst_ningguang.png","skinPath:ext:原神/image/skin/sst_ningguang/arena/"]];
characters.sst_razor = ["male","qun",4,["sst_gangji","sst_jie"],["ext:原神/image/character/arena/sst_razor.png","die:ext:原神/audio/razor/die:3:ogg","skinPath:ext:原神/image/skin/sst_razor/arena/"]];
characters.sst_yunjin = ["female","shu","4/4/1",["sst_zhuanqu","sst_yanyi"],["ext:原神/image/character/arena/sst_yunjin.png","die:ext:原神/audio/yunjin/die:3:ogg","skinPath:ext:原神/image/skin/sst_yunjin/arena/"]];
export const originalPortraits = {};
for (const [id, definition] of Object.entries(characters)) {
  definition[4] = definition[4].map(tag => {
    if (!tag.startsWith("ext:原神/image/character/")) return tag;
    const path = tag.slice("ext:原神/".length);
    originalPortraits[id] = path;
    return tag;
  });
}
export default characters;
