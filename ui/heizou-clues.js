// Native dialog/card nodes remain in their native containers throughout feedback.
const sameFace = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function installClueStyle(doc) {
  if (doc.getElementById("sst-kanpo-style")) return;
  const style = doc.createElement("style");
  style.id = "sst-kanpo-style";
  style.textContent = `.sst-kanpo-question .card::after{transition:box-shadow .35s ease,opacity .35s ease!important}
    .sst-kanpo-question .card.sst-kanpo-correct::after{opacity:1!important;box-shadow:rgba(0,0,0,.3) 0 0 0 1px,rgb(10,155,67) 0 0 5px,rgb(10,155,67) 0 0 10px!important}
    .sst-kanpo-question .card.sst-kanpo-wrong::after{opacity:1!important;box-shadow:rgba(0,0,0,.2) 0 0 0 1px,rgba(255,0,0,.4) 0 0 5px,rgba(255,0,0,.4) 0 0 12px,rgba(255,0,0,.8) 0 0 15px!important}
    .sst-kanpo-result,.sst-kanpo-shell{pointer-events:none!important}`;
  doc.head.appendChild(style);
}
export async function animateClueResult(dialog, index, correct, options = {}) {
  if (!dialog?.isConnected || typeof dialog.animate !== "function") return;
  const win = dialog.ownerDocument.defaultView;
  const reduced = options.reduced ?? win.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ordinary = reduced ? 0 : (options.ordinary ?? 500),
    slow = reduced ? 0 : (options.slow ?? 1400),
    colorTime = reduced ? 0 : 350;
  const cards = Array.from(dialog.buttons || []),
    selected = cards[index];
  if (!selected) return;
  const animations = [],
    extra = [];
  const fade = (node, duration, delay = 0) => {
    const animation = node.animate([{ opacity: win.getComputedStyle(node).opacity || "1" }, { opacity: 0 }], {
      duration,
      delay,
      easing: "ease",
      fill: "forwards",
    });
    animations.push(animation);
  };
  try {
    // A quick confirmation can occur during native Dialog.open's scale transition.
    // Freeze its currently rendered transform so background and cards stay aligned.
    const rendered = win.getComputedStyle(dialog);
    const transform = rendered.transform,
      opacity = rendered.opacity;
    dialog.style.transition = "none";
    dialog.style.transform = transform;
    dialog.style.opacity = opacity;
    // Background/text-only native clone; hidden card slots preserve its geometry.
    const shell = dialog.cloneNode(true);
    shell.removeAttribute("id");
    shell.classList.add("sst-kanpo-shell");
    shell.setAttribute("aria-hidden", "true");
    shell.querySelectorAll(".card").forEach((card) => {
      card.style.visibility = "hidden";
    });
    dialog.parentNode.insertBefore(shell, dialog);
    extra.push(shell);
    fade(shell, ordinary);
    dialog.classList.add("sst-kanpo-result");
    dialog.style.setProperty("background", "none", "important");
    dialog.style.setProperty("box-shadow", "none", "important");
    const hideOther = (parent) => {
      for (const child of parent.children) {
        if (cards.includes(child)) continue;
        if (cards.some((card) => child.contains(card))) hideOther(child);
        else {
          // Native captions may explicitly restore descendant visibility. Opacity
          // hides the entire original subtree, leaving only the fading shell text.
          child.style.transition = "none";
          child.style.setProperty("opacity", "0", "important");
          child.style.visibility = "hidden";
        }
      }
    };
    hideOther(dialog);
    if (correct) {
      {
        selected.classList.add("selected");
        void win.getComputedStyle(selected, "::after").boxShadow;
        selected.classList.add("sst-kanpo-correct");
      }
      for (const card of cards)
        fade(card, card === selected ? slow : ordinary, card === selected ? colorTime : 0);
    } else {
      const correctIndices = options.correctIndices || [];
      for (const [i, card] of cards.entries()) {
        if (!options.conceal || i === index) {
          card.classList.add("selected");
          void win.getComputedStyle(card, "::after").boxShadow;
          card.classList.add(
            !options.conceal && correctIndices.includes(i) ? "sst-kanpo-correct" : "sst-kanpo-wrong",
          );
        }
        // Exactly the same color-settle delay and whole-card fade as a correct pick.
        fade(card, slow, colorTime);
      }
    }
    await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
  } finally {
    dialog.style.opacity = "0";
    extra.forEach((node) => node.remove());
    animations.forEach((animation) => animation.cancel());
  }
}
export function renderClueAudience(owner, data, ui) {
  if (!ui.arena?.ownerDocument) return;
  const entries = ui.sstKanpoAudience || (ui.sstKanpoAudience = new Map());
  if (data.action === "open") {
    if (entries.has(data.id)) return;
    const doc = ui.arena.ownerDocument;
    installClueStyle(doc);
    const text = doc.createElement("span");
    text.textContent = `鹿野苑平藏正在破解${data.targetName}的第${data.number}条线索...`;
    const dialog = ui.create.dialog(
      text.outerHTML,
      [Array.from({ length: data.count }, () => ({})), "blank"],
      "hidden",
      "peaceDialog",
    );
    dialog.classList.add("sst-kanpo-question", "sst-kanpo-result");
    dialog.static = true;
    dialog.open();
    entries.set(data.id, { dialog });
  } else {
    const entry = entries.get(data.id);
    if (!entry) return;
    if (data.action === "result") {
      if (!entry.feedback)
        entry.feedback = animateClueResult(entry.dialog, data.index, data.correct, {
          conceal: true,
          reduced: data.reduced,
        });
      return entry.feedback;
    }
    if (data.action === "close") {
      const close = () => {
        if (entries.get(data.id) === entry) {
          entry.dialog.close();
          entries.delete(data.id);
        }
      };
      if (entry.feedback) entry.feedback.finally(close);
      else close();
    }
  }
}
export function renderPrivateClue(data, ui) {
  const dialog = ui.sstKanpoPrivateDialogs?.get(data.id);
  if (!dialog) return;
  const close = () => {
    if (ui.sstKanpoPrivateDialogs.get(data.id) === dialog) {
      dialog.close();
      ui.sstKanpoPrivateDialogs.delete(data.id);
    }
  };
  if (data.action === "result") {
    installClueStyle(dialog.ownerDocument);
    dialog.classList.add("sst-kanpo-question");
    dialog.sstKanpoFeedback = animateClueResult(dialog, data.index, data.correct, {
      correctIndices: data.correctIndices,
      reduced: data.reduced,
    }).finally(close);
    return dialog.sstKanpoFeedback;
  }
  if (data.action === "close") {
    if (dialog.sstKanpoFeedback) dialog.sstKanpoFeedback.finally(close);
    else close();
  }
}
export async function chooseClueAnswer(player, title, maps, score, isCorrect, ui, context = {}) {
  const doc = ui.arena?.ownerDocument;
  if (doc) installClueStyle(doc);
  const dialog = ui.create.dialog(title, [maps, "vcard"], "hidden");
  dialog.classList.add("sst-kanpo-question");
  ui.sstKanpoSerial = (ui.sstKanpoSerial || 0) + 1;
  const id = context.broadcast ? `sst-kanpo-${player.playerid}-${ui.sstKanpoSerial}` : null;
  const openedAt = Date.now();
  const broadcast = (data) => {
    if (id) context.broadcast({ id, ...data });
  };
  let online = false;
  const privateSend = (data) => {
    if (id && online)
      player.send(
        function (payload) {
          lib.skill.sst_kanpo.privateAudience(payload);
        },
        { id, ...data },
      );
  };
  try {
    broadcast({ action: "open", targetName: context.targetName, number: context.number, count: maps.length });
    const next = player
      .chooseButton(dialog, true)
      .set("closeDialog", false)
      .set("sstKanpoQuestion", true)
      .set("sstKanpoId", id)
      .set("selectButton", [0, 1])
      .set("filterOk", () => ui.selected.buttons.length === 1)
      .set("ai", score);
    online = !!next.isOnline?.();
    const answer = await next.forResult(),
      index = maps.findIndex((map) => sameFace(map, answer.links?.[0]));
    if (answer.bool && index >= 0) {
      const correctIndices = maps.map((map, i) => i).filter(isCorrect);
      const correct = correctIndices.includes(index),
        reduced = doc?.defaultView.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
      if (id && !reduced)
        await new Promise((resolve) => setTimeout(resolve, Math.max(0, 500 - (Date.now() - openedAt))));
      broadcast({ action: "result", index, correct, reduced });
      privateSend({ action: "result", index, correct, reduced, correctIndices });
      if (next.isMine()) await animateClueResult(dialog, index, correct, { correctIndices, reduced });
      else if (id)
        await (ui.sstKanpoAudience?.get(id)?.feedback ||
          new Promise((resolve) => setTimeout(resolve, reduced ? 0 : 1750)));
    }
    return { answer, index };
  } finally {
    broadcast({ action: "close" });
    privateSend({ action: "close" });
    ui.sstKanpoPrivateDialogs?.delete(id);
    dialog.close();
  }
}
