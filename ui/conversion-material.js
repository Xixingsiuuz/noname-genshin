export function selectConversionMaterial(event, game, ui, status, position, filterCard, score, options = {}) {
  if (event.fanConversionMaterial) return;
  event.fanConversionMaterial = true;
  event.position = position;
  event.selectCard = [0, 1];
  event.filterCard = filterCard;
  event.fanPairedConfirm = true;
  event.manualConfirm = true;
  if (options.materialFirst) {
    const previous = event.custom.add.card;
    let lastMaterial,
      closed = false;
    const doc = ui.arena?.ownerDocument;
    const hint = options.materialPrompt && event.isMine() && doc ? doc.createElement("div") : null;
    if (hint) {
      hint.className = "caption sst-conversion-material-prompt";
      Object.assign(hint.style, {
        position: "absolute",
        left: "5%",
        width: "90%",
        top: "43%",
        height: "auto",
        textAlign: "center",
        pointerEvents: "none",
        zIndex: "4",
      });
      ui.arena.appendChild(hint);
    }
    const controls = new Set(),
      close = event.dialog.close;
    event.dialog.close = function (...args) {
      closed = true;
      hint?.remove();
      // Native delete() keeps the old node for 500ms. This panel's explicit
      // opacity must not leave it painted over the immediately following target UI.
      this.style.setProperty("opacity", "0", "important");
      this.style.setProperty("display", "none", "important");
      this.style.setProperty("pointer-events", "none", "important");
      for (const control of controls) {
        if (control.classList.contains("removing")) control.style.setProperty("display", "none", "important");
      }
      return close.apply(this, args);
    };
    const refresh = () => {
      if (closed || status.event !== event || !event.isMine()) return;
      if (ui.confirm) controls.add(ui.confirm);
      const card =
        ui.selected.cards.length === 1 && filterCard(ui.selected.cards[0], event.player)
          ? ui.selected.cards[0]
          : null;
      if (hint) {
        hint.innerHTML =
          typeof options.materialPrompt === "function" ? options.materialPrompt() : options.materialPrompt;
        hint.style.display = card ? "none" : "";
      }
      if (card !== lastMaterial) {
        for (const button of ui.selected.buttons) button.classList.remove("selected");
        ui.selected.buttons.length = 0;
        delete event.getParent().fanConversionCard;
        delete event._buttonChoice;
        lastMaterial = card;
        queueMicrotask(() => {
          if (status.event === event) game.check();
        });
      }
      // Keep the native dialog for its normal selection/cleanup lifecycle, but
      // reveal the attribute panel only while an actual legal material is selected.
      event.dialog.style.setProperty("opacity", card ? "1" : "0", "important");
      event.dialog.style.setProperty("pointer-events", card ? "" : "none");
      event.dialog.setAttribute("aria-hidden", String(!card));
    };
    event.custom.add.card = function (...args) {
      previous?.apply(this, args);
      refresh();
    };
    refresh();
  }
  event.processAI = () => {
    const player = event.player;
    let best = { bool: false },
      bestScore = 0;
    for (const button of event.dialog.buttons) {
      if (!event.filterButton(button, player)) continue;
      for (const card of player.getCards(position)) {
        if (!filterCard(card, player)) continue;
        const value = score(button, card, player);
        if (value <= bestScore) continue;
        bestScore = value;
        best = { bool: true, links: [button.link], cards: [card] };
      }
    }
    event.getParent().fanConversionCard = best.cards?.[0];
    return best;
  };
  queueMicrotask(() => {
    if (status.event === event) game.check();
  });
}
