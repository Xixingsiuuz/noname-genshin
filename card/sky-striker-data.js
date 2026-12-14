export const skyStrikerFaces = {
  sst_shandaozhijilve: ["heart", 13],
  sst_shandaojiling: ["heart", 4],
  sst_yihualingyi: ["heart", 4],
  sst_shandaoqidong: ["heart", 1],
  sst_heiguafuqian: ["heart", 1],
};
export function sampleSkyStriker(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++) result.push({ source: "pile", name: roll() < 2 / 3 ? "shan" : "tao" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_shandaojiling", "sst_shandaoqidong", "sst_heiguafuqian"][Math.floor(roll() * 3)];
    if (name === "sst_shandaojiling" && roll() < 1 / 3) name = "sst_yihualingyi";
    result.push({ source: "derived", name });
  }
  return result;
}
