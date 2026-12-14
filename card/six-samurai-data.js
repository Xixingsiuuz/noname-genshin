export const sixSamuraiFaces = {
  sst_liuwuzhijiezhen: ["diamond", 13],
  sst_ziyan: ["diamond", 5],
  sst_zhenmoziyan: ["diamond", 6],
  sst_shinai: ["diamond", 3],
  sst_ruisui: ["diamond", 3],
};
export function sampleSixSamurai(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++) result.push({ source: "pile", name: roll() < 2 / 3 ? "sha" : "juedou" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_ziyan", "sst_shinai", "sst_ruisui"][Math.floor(roll() * 3)];
    if (name === "sst_ziyan" && roll() < 1 / 3) name = "sst_zhenmoziyan";
    result.push({ source: "derived", name });
  }
  return result;
}
