"use strict";

const api = globalThis.browser ?? globalThis.chrome;

api.action.onClicked.addListener(async (tab) => {
  try {
    const url = new URL(api.runtime.getURL("popup.html"));
    if (Number.isInteger(tab.id) && tab.id >= 0) {
      url.hash = String(tab.id);
    }
    await api.windows.create({
      url: url.href,
      type: "popup",
      width: 380,
      height: 420,
      focused: true
    });
  } catch (error) {
    console.error("Impossible d'ouvrir la fenêtre :", error);
  }
});
