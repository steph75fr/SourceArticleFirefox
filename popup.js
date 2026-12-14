"use strict";

const api = globalThis.browser ?? globalThis.chrome;
const titleElement = document.getElementById("article-title");
const domainElement = document.getElementById("article-domain");
const statusElement = document.getElementById("status");

function showUnavailable(message) {
  titleElement.textContent = "Titre indisponible";
  domainElement.textContent = "Domaine indisponible";
  statusElement.textContent = message;
}

async function displayArticleSource() {
  try {
    // Lire l'onglet source, pas celui de la nouvelle fenêtre.
    const sourceId = location.hash.slice(1);
    const tab = /^\d+$/.test(sourceId)
      ? await api.tabs.get(Number(sourceId))
      : null;
    if (!tab || !tab.url) {
      showUnavailable(
        "Cette page n'est pas accessible à l'extension. " +
        "Ouvrez une page web HTTP ou HTTPS, puis cliquez " +
        "de nouveau sur SourceArticleFirefox."
      );
      return;
    }
    const url = new URL(tab.url);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      showUnavailable(
        "Cette extension ne fonctionne pas sur les pages " +
        "internes du navigateur ni sur les fichiers locaux. " +
        "Ouvrez une page web HTTP ou HTTPS pour l'utiliser."
      );
      return;
    }
    const title = typeof tab.title === "string" ? tab.title.trim() : "";
    titleElement.textContent = title || "Titre indisponible";
    domainElement.textContent = url.hostname;
    statusElement.textContent = "";
  } catch {
    showUnavailable(
      "Impossible de lire les informations de cet onglet. " +
      "Ouvrez une page web HTTP ou HTTPS, puis réessayez."
    );
  }
}

document.getElementById("close-popup").addEventListener("click", async () => {
  try {
    const current = await api.windows.getCurrent();
    await api.windows.remove(current.id);
  } catch {
    window.close();
  }
});

displayArticleSource();
