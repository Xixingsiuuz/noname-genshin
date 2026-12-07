import portraits from "./collected-portrait-map.js";

// Resolve only the skins managed by this collection. Unknown native/plugin skins
// retain their own image, rather than silently falling back to our default.
export function collectedPortrait(lib, id, kind) {
  const entry = portraits[id];
  if (!entry) return null;
  const selected = lib.config.skin?.[id]?.[0];
  const variant = selected ? entry.skins[selected] : entry;
  if (!variant?.[kind]) return null;
  return `${lib.assetURL || ""}extension/原神/${variant[kind]}`;
}

export function refreshCollectedDetail(portrait, lib, id) {
  const image = collectedPortrait(lib, id, "detail");
  if (!image) return;
  const selected = lib.config.skin?.[id]?.[0];
  const legacy = portraits[id]?.skins[selected]?.legacy;
  const values = {
    backgroundImage: `url("${image}")`,
    backgroundSize: "cover",
    backgroundPosition: legacy && id !== "sst_hutao" ? "center top" : "center center",
    backgroundRepeat: "no-repeat",
    ...(!selected ? portraits[id]?.detailStyle : {}),
  };
  for (const [key, value] of Object.entries(values)) {
    if (portrait.style[key] !== value) portrait.style[key] = value;
  }
}

export { portraits as collectedPortraits };
