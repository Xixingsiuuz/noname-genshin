import { lib, game, _status } from "../../../noname.js";

const online = () => !!(_status.connectMode || game.online || lib.config.mode === "connect");
let alternativeNefer = false;
let alternativeBennett = false;
let alternativeKokomi = false;
export const legacyKokomi = () => !online() && alternativeKokomi;
export function initializeBalance() {
  alternativeKokomi =
    game.getExtensionConfig("原神", "balance_adjustment") === false &&
    game.getExtensionConfig("原神", "balance_kokomi") === true;
  alternativeNefer =
    game.getExtensionConfig("原神", "balance_adjustment") === false &&
    game.getExtensionConfig("原神", "balance_nefer") === true;
  alternativeBennett =
    game.getExtensionConfig("原神", "balance_adjustment") === false &&
    game.getExtensionConfig("原神", "balance_bennett") === true;
}
export const unlimitedBennett = () => !online() && alternativeBennett;
export const bennettLatestText =
  "每回合限一次，当你受到伤害后，你可以观看牌堆顶X张牌，然后将这些牌交给任意角色（X为本回合被使用过牌的花色数）。";
export const bennettAlternativeText = bennettLatestText.replace("每回合限一次，", "");
export const legacyNefer = () => !online() && alternativeNefer;
export const neferLatestText =
  "出牌阶段开始时，你可以明置所有手牌，原本就明置的牌造成的伤害+1，然后本阶段你使用的前三张牌无次数限制，使用时摸一张牌。结束阶段，若你本回合使用过的牌数为三且未造成过伤害，你执行一个额外的出牌阶段。";
export const neferLegacyText =
  "出牌阶段开始时，你可以明置所有手牌，原本就明置的牌造成的伤害+1。那之后：本阶段你使用的前三张牌无次数限制，在使用时摸一张牌；每回合限一次，本阶段结束时，若你于本阶段内使用的牌数为三且未造成过伤害，你执行一个额外的出牌阶段。";

export function refreshBalanceMenu() {
  if (typeof document === "undefined") return;
  const connected = online();
  const enabled = connected || game.getExtensionConfig("原神", "balance_adjustment") !== false;
  document.documentElement.classList.toggle("sst-balance-alternatives", !enabled);
  for (const row of document.querySelectorAll(".config")) {
    if (row._link?.config?._name !== "extension_原神_balance_adjustment") continue;
    row.classList.toggle("disabled", connected);
    row.classList.toggle("on", enabled);
    row.setAttribute("aria-disabled", String(connected));
  }
}
export function installBalanceMenu() {
  if (typeof document === "undefined" || document.getElementById("sst-balance-menu")) return;
  const style = document.createElement("style");
  style.id = "sst-balance-menu";
  style.textContent =
    "html:not(.sst-balance-alternatives) .config:has(.sst-balance-child){display:none} .config > .sst-balance-child{display:inline-block;margin-left:24px}";
  document.head.appendChild(style);
  new MutationObserver(refreshBalanceMenu).observe(document.body, { childList: true, subtree: true });
  refreshBalanceMenu();
}
