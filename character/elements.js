// Element identities follow the playable characters, independently of their Noname factions.
export const elements = [
  { "id": "anemo", "name": "风" },
  { "id": "geo", "name": "岩" },
  { "id": "electro", "name": "雷" },
  { "id": "dendro", "name": "草" },
  { "id": "hydro", "name": "水" },
  { "id": "pyro", "name": "火" },
  { "id": "cryo", "name": "冰" },
];
const groups = {
  anemo:
    "heizou sucrose jean xiao wanderer kazuha venti mizuki chasca xianyun lanyan lynette ifa jahoda varka prune",
  geo: "gorou noelle kachina illuga linnea albedo itto re_zhongli zhongli zibai navia xilonen chiori ningguang yunjin",
  electro:
    "flins shinobu sara fischl beidou lisa razor sethos ororon iansan cyno keqing yaemiko raiden ineffa varesa clorinde",
  dendro: "kirara alhaitham tighnari baizhu nefer lauma nahida kinich emilie",
  hydro:
    "barbara xingqiu dahlia aino mona ajax yelan ayato kokomi nilou columbina neuvillette mualani sigewinne furina",
  pyro: "thoma yanfei xinyan bennett amber gaming dehya durin nicole hutao klee diluc yoimiya lyney arlecchino mavuika chevreuse xiangling",
  cryo: "rosaria diona chongyun kaeya freminet charlotte sandrone citlali_revised qiqi ganyu eula shenhe ayaka wriothesley skirk escoffier",
};
export const characterElements = Object.fromEntries(
  Object.entries(groups).flatMap(([element, ids]) => ids.split(" ").map((id) => ["sst_" + id, element])),
);
// Internal test character has no fictional elemental identity.
export const unclassifiedCharacters = ["sst_mokuai_ceshi"];
