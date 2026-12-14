export const heroFaces = Object.freeze({
  sst_yingxiongderonghe: Object.freeze(["heart", 13]),
  sst_ronghe: Object.freeze(["heart", 1]),
  sst_xinyuzhouxia: Object.freeze(["heart", 7]),
  sst_jueduilingdu: Object.freeze(["heart", 8]),
  sst_shanguangxinyi: Object.freeze(["heart", 8]),
});

export function sampleHeroes(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3;
  const result = [];
  for (let i = 0; i < count; i++) result.push({ source: "pile", kind: roll() < 2 / 3 ? "sha" : "equip" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_ronghe", "sst_xinyuzhouxia", "sst_jueduilingdu"][Math.floor(roll() * 3)];
    if (name === "sst_xinyuzhouxia" && roll() < 1 / 3) name = "sst_shanguangxinyi";
    result.push({ source: "derived", name });
  }
  return result;
}
