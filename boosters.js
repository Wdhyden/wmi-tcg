(() => {
  const MAX_BOOSTERS = 20;
  const REFILL_SECONDS = 120;
  const openButton = document.querySelector("#open-booster-button");
  const stockLabel = document.querySelector("#booster-stock");
  const stockText = document.querySelector("#booster-stock-label");
  const stockFill = document.querySelector("#booster-stock-fill");
  const timerLabel = document.querySelector("#booster-timer");
  const packTimerLabel = document.querySelector("#booster-pack-timer");
  const message = document.querySelector("#booster-message");
  const revealPanel = document.querySelector("#booster-reveal");
  const resultGrid = document.querySelector("#booster-card-grid");
  const closeDialogButton = document.querySelector("#close-booster-dialog");
  const againButton = document.querySelector("#booster-again-button");
  const progressLabel = document.querySelector("#booster-reveal-progress");
  const revealTitle = document.querySelector("#booster-reveal-title");

  if (!openButton || typeof supabaseClient === "undefined") return;

  let boosterCount = 0;
  let secondsUntilNext = 0;
  let timerHandle = null;
  let currentPack = [];
  let revealedCount = 0;
  let opening = false;

  function setMessage(text, isError = false) {
    message.textContent = text || "";
    message.classList.toggle("is-error", Boolean(isError));
  }

  function updateStock() {
    stockLabel.textContent = `${boosterCount} / ${MAX_BOOSTERS}`;
    stockText.textContent = boosterCount >= MAX_BOOSTERS
      ? "Réserve pleine"
      : boosterCount === 0 ? "Prochain booster en préparation" : "Boosters disponibles";
    stockFill.style.width = `${Math.max(0, Math.min(100, boosterCount / MAX_BOOSTERS * 100))}%`;
    if (boosterCount >= MAX_BOOSTERS) {
      timerLabel.textContent = "Réserve pleine : utilise un booster pour relancer la recharge.";
      if (packTimerLabel) {
        packTimerLabel.textContent = "PLEIN";
        packTimerLabel.classList.add("is-full");
      }
    } else if (secondsUntilNext > 0) {
      timerLabel.textContent = `Prochain booster dans ${formatTime(secondsUntilNext)}.`;
      if (packTimerLabel) {
        packTimerLabel.textContent = formatClock(secondsUntilNext);
        packTimerLabel.classList.remove("is-full");
      }
    } else {
      timerLabel.textContent = "Un nouveau booster arrive bientôt.";
      if (packTimerLabel) {
        packTimerLabel.textContent = "00:00";
        packTimerLabel.classList.remove("is-full");
      }
    }
    const unfinishedPack = currentPack.length > 0 && revealedCount < currentPack.length;
    openButton.disabled = opening || (boosterCount < 1 && !unfinishedPack);
    openButton.textContent = opening ? "Ouverture en cours…" : unfinishedPack ? "Reprendre le booster" :
      boosterCount < 1 ? "Réserve vide" : "Ouvrir un booster · 3 cartes";
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(safe / 60);
    const remainder = safe % 60;
    return minutes > 0 ? `${minutes} min ${String(remainder).padStart(2, "0")} s` : `${remainder} s`;
  }
  function formatClock(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
  }

  async function loadStatus(showLoginMessage = false) {
    const { data: userData, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !userData?.user) {
      boosterCount = 0;
      secondsUntilNext = 0;
      updateStock();
      stockText.textContent = "Connexion requise";
      timerLabel.textContent = "Connecte-toi pour recevoir ta réserve de boosters.";
      openButton.disabled = true;
      if (showLoginMessage) setMessage("Connecte-toi à ton compte WMI TCG pour ouvrir des boosters.", true);
      return;
    }
    const { data, error } = await supabaseClient.rpc("get_booster_status");
    if (error) {
      openButton.disabled = true;
      setMessage("Le système de boosters n’est pas encore configuré. Exécute d’abord boosters-migration.sql dans Supabase.", true);
      console.error("Statut booster impossible :", error.message);
      return;
    }
    boosterCount = Number(data?.booster_count ?? 0);
    secondsUntilNext = Number(data?.seconds_until_next ?? 0);
    updateStock();
  }

  function createHiddenCard(index) {
    const article = document.createElement("article");
    article.className = "booster-result-card is-hidden-card";
    article.dataset.index = String(index);
    const back = document.createElement("div");
    back.className = "booster-card-back";
    const symbol = document.createElement("span");
    symbol.className = "back-symbol";
    symbol.textContent = "✦";
    const label = document.createElement("small");
    label.textContent = `WMI TCG · CARTE ${index + 1}`;
    back.append(symbol, label);
    article.append(back);
    return article;
  }

  function renderPackBacks() {
    resultGrid.replaceChildren();
    if (currentPack.length > 0) resultGrid.append(createHiddenCard(0));
    revealedCount = 0;
    progressLabel.textContent = `0 / ${currentPack.length} révélées`;
    revealTitle.textContent = "Clique sur la carte pour la révéler";
    againButton.hidden = true;
    if (!revealPanel.open) revealPanel.showModal();
  }

  function rarityCss(rarity) {
    return ({ "Commune": "common", "Peu commune": "uncommon", "Rare": "rare", "Épique": "epic", "Légendaire": "legendary" })[rarity] || "common";
  }

  function revealOneCard() {
    if (revealedCount >= currentPack.length) return;
    const card = currentPack[revealedCount];
    let article = resultGrid.querySelector(".booster-result-card");
    if (!article) {
      article = createHiddenCard(revealedCount);
      resultGrid.replaceChildren(article);
    }
    article.dataset.index = String(revealedCount);
    article.className = `booster-result-card rarity-${rarityCss(card.rarity)} is-clickable-reveal`;
    article.replaceChildren();

    const art = document.createElement("div");
    art.className = "booster-result-art";
    if (card.image_url) {
      const img = document.createElement("img");
      img.src = card.image_url;
      img.alt = `Illustration de ${card.name} — ${card.rarity}`;
      img.loading = "eager";
      art.append(img);
    } else {
      const symbol = document.createElement("span");
      symbol.className = "booster-result-symbol";
      symbol.textContent = card.symbol || "✦";
      art.append(symbol);
    }
    const rarityTag = document.createElement("span");
    rarityTag.className = "rarity-tag";
    rarityTag.textContent = card.rarity.toLocaleUpperCase("fr");
    art.append(rarityTag);

    const copy = document.createElement("div");
    copy.className = "booster-result-copy";
    const rarity = document.createElement("p");
    rarity.className = "booster-result-rarity";
    rarity.textContent = card.rarity;
    const title = document.createElement("h4");
    title.textContent = card.name;
    const description = document.createElement("p");
    description.textContent = card.description || "Une nouvelle version rejoint ta collection.";
    copy.append(rarity, title, description);

    const instruction = document.createElement("p");
    instruction.className = "booster-card-click-hint";
    instruction.textContent = revealedCount + 1 < currentPack.length
      ? "Clique sur cette carte pour découvrir la suivante"
      : "Dernière carte du booster";

    article.append(art, copy, instruction);
    revealedCount += 1;
    progressLabel.textContent = `${revealedCount} / ${currentPack.length} révélées`;
    revealTitle.textContent = revealedCount === currentPack.length ? "Booster terminé !" : `Carte ${revealedCount} sur ${currentPack.length}`;
    if (revealedCount >= currentPack.length) {
      againButton.hidden = false;
      setMessage("Les 3 cartes ont été ajoutées à ta collection !");
    } else {
      setMessage("Carte révélée ! Clique dessus pour passer à la suivante.");
    }
    updateStock();
  }

  async function openBooster() {
    if (opening) return;
    if (currentPack.length > 0 && revealedCount < currentPack.length) {
      if (!revealPanel.open) revealPanel.showModal();
      return;
    }
    if (boosterCount < 1) return;
    const { data: userData, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !userData?.user) {
      setMessage("Connecte-toi à ton compte pour ouvrir un booster.", true);
      return;
    }
    opening = true;
    setMessage("Le booster s’ouvre…");
    updateStock();
    try {
      const { data, error } = await supabaseClient.rpc("open_booster");
      if (error) throw error;
      if (!data || data.ok !== true || !Array.isArray(data.cards) || data.cards.length !== 3) {
        throw new Error("Réponse inattendue du serveur. Vérifie la migration SQL.");
      }
      currentPack = data.cards;
      boosterCount = Number(data.booster_count ?? Math.max(0, boosterCount - 1));
      secondsUntilNext = Number(data.seconds_until_next ?? REFILL_SECONDS);
      renderPackBacks();
      setMessage("Booster ouvert ! Révèle les cartes une par une.");
    } catch (error) {
      console.error("Ouverture du booster impossible :", error.message);
      setMessage(error.message.includes("booster") ? error.message : "Impossible d’ouvrir le booster. Vérifie la connexion et la migration Supabase.", true);
      await loadStatus();
    } finally {
      opening = false;
      updateStock();
    }
  }

  openButton.addEventListener("click", openBooster);
  resultGrid.addEventListener("click", event => {
    const card = event.target.closest(".booster-result-card");
    if (!card || revealedCount >= currentPack.length) return;
    revealOneCard();
  });
  closeDialogButton.addEventListener("click", () => revealPanel.close());
  againButton.addEventListener("click", async () => {
    revealPanel.close();
    currentPack = [];
    revealedCount = 0;
    setMessage("");
    updateStock();
    if (boosterCount > 0) await openBooster();
    else openButton.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  supabaseClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") {
      setTimeout(() => loadStatus(event === "SIGNED_IN"), 0);
    }
  });

  loadStatus(true);
  timerHandle = window.setInterval(() => {
    if (boosterCount < MAX_BOOSTERS && secondsUntilNext > 0) {
      secondsUntilNext -= 1;
      if (secondsUntilNext <= 0) {
        secondsUntilNext = REFILL_SECONDS;
        loadStatus();
      } else {
        updateStock();
      }
    }
  }, 1000);
})();
