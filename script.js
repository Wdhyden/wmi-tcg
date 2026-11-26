const rarityOrder = ["Commune", "Peu commune", "Rare", "Épique", "Légendaire"];
let cards = (window.WMI_CARDS || []).map(card => ({ ...card, versions: card.versions || [] }));
let selectedCard = null;
let selectedVersion = null;

const grid = document.querySelector("#catalogue-grid");
const searchInput = document.querySelector("#search-cards");
const raritySelect = document.querySelector("#filter-rarity");
const countLabel = document.querySelector("#results-count");
const resetButton = document.querySelector("#reset-filters");
const collectionFilter = document.querySelector("#filter-collection");
const cardDialog = document.querySelector("#card-dialog");
const closeDialogButton = document.querySelector("#close-dialog");
const versionSelect = document.querySelector("#detail-version-select");
const collectionButton = document.querySelector("#collection-button");
const collectionMessage = document.querySelector("#collection-message");

let myCollection = [];
try {
  const savedCollection = localStorage.getItem("wmi-tcg-collection");
  const parsed = savedCollection ? JSON.parse(savedCollection) : [];
  myCollection = Array.isArray(parsed) ? parsed : [];
} catch { myCollection = []; }

function rarityClass(rarity) {
  return ({ "Commune": "common", "Peu commune": "uncommon", "Rare": "rare", "Épique": "epic", "Légendaire": "legendary" })[rarity] || "common";
}
function versionForCard(card, preferredRarity = "") {
  if (!card?.versions?.length) return null;
  if (preferredRarity) {
    const match = card.versions.find(v => v.rarity === preferredRarity);
    if (match) return match;
  }
  return [...card.versions].sort((a, b) => rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity))[0];
}
function selectedVersionIdList() { return myCollection; }
function cardSearchText(card) {
  return [card.name, card.id, card.category, ...(card.versions || []).flatMap(v => [v.rarity, v.description])]
    .filter(Boolean).join(" ").toLocaleLowerCase("fr");
}
function renderCards() {
  const search = searchInput.value.trim().toLocaleLowerCase("fr");
  const rarity = raritySelect.value;
  const selectedCollection = collectionFilter ? collectionFilter.value : "all";
  const filteredCards = cards.filter(card => {
    const matchesSearch = cardSearchText(card).includes(search);
    const matchesRarity = !rarity || card.versions.some(v => v.rarity === rarity);
    const matchesCollection = selectedCollection !== "owned" || card.versions.some(v => selectedVersionIdList().includes(v.id));
    return matchesSearch && matchesRarity && matchesCollection;
  });
  countLabel.textContent = `${filteredCards.length} modèle${filteredCards.length > 1 ? "s" : ""}`;
  if (!filteredCards.length) {
    grid.innerHTML = '<p class="empty-state">Aucune carte trouvée. Essaie une autre recherche ou ajoute des cartes à ta collection.</p>';
    return;
  }
  grid.innerHTML = filteredCards.map(card => {
    const version = versionForCard(card, rarity);
    if (!version) return "";
    const image = version.image_url
      ? `<img class="card-art-image" src="${version.image_url}" alt="Illustration de ${card.name}" loading="lazy">`
      : `<span class="card-icon" aria-hidden="true">${card.symbol || "✦"}</span>`;
    return `<article class="tcg-card rarity-${rarityClass(version.rarity)}" tabindex="0" role="button" aria-label="Voir la fiche de ${card.name}" data-card-id="${card.id}">
      <div class="card-art art-${card.color || "developer"}${version.image_url ? " has-card-image" : ""}">${image}
        <span class="card-number">${card.id}</span><span class="rarity-tag">${version.rarity.toLocaleUpperCase("fr")}</span>
      </div>
      <div class="card-info"><span class="card-category">${(card.category || "Collection").toLocaleUpperCase("fr")}</span><h3>${card.name}</h3><p>${version.description || ""}</p></div>
    </article>`;
  }).join("");
}
searchInput.addEventListener("input", renderCards);
raritySelect.addEventListener("change", renderCards);
if (collectionFilter) collectionFilter.addEventListener("change", renderCards);
resetButton.addEventListener("click", () => { searchInput.value = ""; raritySelect.value = ""; if (collectionFilter) collectionFilter.value = "all"; renderCards(); });

function getCard(cardId) { return cards.find(card => card.id === cardId); }
function updateDetailArt() {
  if (!selectedCard || !selectedVersion) return;
  document.querySelector("#detail-id").textContent = selectedCard.id;
  document.querySelector("#detail-rarity").textContent = selectedVersion.rarity.toLocaleUpperCase("fr");
  document.querySelector("#detail-category").textContent = (selectedCard.category || "Collection").toLocaleUpperCase("fr");
  document.querySelector("#detail-name").textContent = selectedCard.name;
  document.querySelector("#detail-description").textContent = selectedVersion.description || "";
  const art = document.querySelector("#detail-art");
  art.className = `detail-art card-art art-${selectedCard.color || "developer"}${selectedVersion.image_url ? " has-card-image" : ""}`;
  let img = art.querySelector(".card-art-image");
  if (selectedVersion.image_url) {
    if (!img) { img = document.createElement("img"); img.className = "card-art-image"; art.prepend(img); }
    img.src = selectedVersion.image_url;
    img.alt = `Illustration de ${selectedCard.name} — ${selectedVersion.rarity}`;
    document.querySelector("#detail-symbol").hidden = true;
  } else {
    if (img) img.remove();
    document.querySelector("#detail-symbol").hidden = false;
    document.querySelector("#detail-symbol").textContent = selectedCard.symbol || "✦";
  }
  cardDialog.className = `card-dialog rarity-${rarityClass(selectedVersion.rarity)}`;
  updateCollectionButton();
}
function openCardDetails(cardId) {
  const card = getCard(cardId);
  if (!card || !card.versions?.length) return;
  selectedCard = card;
  const preferred = raritySelect.value;
  selectedVersion = versionForCard(card, preferred);
  versionSelect.replaceChildren();
  [...card.versions].sort((a, b) => rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity)).forEach(version => {
    const option = document.createElement("option"); option.value = version.id; option.textContent = version.rarity; versionSelect.append(option);
  });
  versionSelect.value = selectedVersion.id;
  updateDetailArt();
  collectionMessage.textContent = "";
  cardDialog.showModal();
}
versionSelect.addEventListener("change", () => {
  selectedVersion = selectedCard?.versions.find(v => v.id === versionSelect.value) || null;
  updateDetailArt();
  collectionMessage.textContent = "";
});
grid.addEventListener("click", event => { const el = event.target.closest("[data-card-id]"); if (el) openCardDetails(el.dataset.cardId); });
grid.addEventListener("keydown", event => { const el = event.target.closest("[data-card-id]"); if (el && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); openCardDetails(el.dataset.cardId); } });
closeDialogButton.addEventListener("click", () => cardDialog.close());
cardDialog.addEventListener("click", event => { if (event.target === cardDialog) cardDialog.close(); });

function saveCollection() {
  try { localStorage.setItem("wmi-tcg-collection", JSON.stringify(myCollection)); return true; }
  catch { collectionMessage.textContent = "Impossible d'enregistrer la collection dans ce navigateur."; return false; }
}
function updateCollectionButton() {
  if (!selectedVersion) return;
  const owned = myCollection.includes(selectedVersion.id);
  collectionButton.textContent = owned ? "✓ Dans ma collection — retirer" : "+ Ajouter cette version à ma collection";
}
async function getCurrentUser() {
  const { data, error } = await supabaseClient.auth.getUser();
  return !error ? data.user : null;
}
async function syncCollectionFromCloud() {
  // Compatibilité avec l'ancien stockage local : les identifiants de modèles sont convertis en leur première version.
  const localIds = [];
  for (const oldId of myCollection) {
    if (cards.some(c => c.versions.some(v => v.id === oldId))) localIds.push(oldId);
    else { const oldCard = getCard(oldId); const first = versionForCard(oldCard); if (first) localIds.push(first.id); }
  }
  myCollection = [...new Set(localIds)];
  const user = await getCurrentUser();
  if (!user) { saveCollection(); renderCards(); return; }
  const { data, error } = await supabaseClient.from("user_card_versions").select("card_version_id, quantity").eq("user_id", user.id);
  if (error) { console.error("Erreur de chargement de collection :", error.message); collectionMessage.textContent = "Impossible de charger ta collection en ligne. Vérifie la migration des versions."; return; }
  const cloudIds = (data || []).filter(row => Number(row.quantity) > 0).map(row => row.card_version_id);
  const allIds = [...new Set([...cloudIds, ...localIds])].filter(id => cards.some(c => c.versions.some(v => v.id === id)));
  const missing = allIds.filter(id => !cloudIds.includes(id));
  if (missing.length) {
    const { error: uploadError } = await supabaseClient.from("user_card_versions").upsert(missing.map(id => ({ user_id: user.id, card_version_id: id, quantity: 1 })), { onConflict: "user_id,card_version_id" });
    if (uploadError) { console.error("Erreur de synchronisation :", uploadError.message); }
  }
  myCollection = allIds; saveCollection(); renderCards(); updateCollectionButton();
}
collectionButton.addEventListener("click", async () => {
  if (!selectedVersion) return;
  const user = await getCurrentUser();
  if (!user) { collectionMessage.textContent = "Connecte-toi pour gérer ta collection personnelle."; return; }
  const id = selectedVersion.id;
  const owned = myCollection.includes(id);
  if (owned) myCollection = myCollection.filter(value => value !== id); else myCollection.push(id);
  const request = owned
    ? supabaseClient.from("user_card_versions").delete().eq("user_id", user.id).eq("card_version_id", id)
    : supabaseClient.from("user_card_versions").upsert({ user_id: user.id, card_version_id: id, quantity: 1 }, { onConflict: "user_id,card_version_id" });
  const { error } = await request;
  if (error) {
    myCollection = owned ? [...myCollection, id] : myCollection.filter(value => value !== id);
    updateCollectionButton(); collectionMessage.textContent = "Impossible de mettre à jour la collection. Vérifie la migration SQL."; console.error(error.message); return;
  }
  saveCollection(); updateCollectionButton(); renderCards();
  collectionMessage.textContent = owned ? "Version retirée de ta collection." : "Version ajoutée à ta collection !";
});

async function loadCatalogCards() {
  const [{ data: models, error: modelsError }, { data: versions, error: versionsError }] = await Promise.all([
    supabaseClient.from("cards").select("id, name, category, symbol, color").order("id", { ascending: true }),
    supabaseClient.from("card_versions").select("id, card_id, rarity, description, image_url, created_at").order("created_at", { ascending: true })
  ]);
  if (modelsError || versionsError) {
    console.warn("Catalogue multi-version indisponible ; affichage des données locales.", modelsError?.message || versionsError?.message);
  } else if (Array.isArray(models) && Array.isArray(versions)) {
    cards = models.map(model => ({ ...model, versions: versions.filter(v => v.card_id === model.id) }));
  }
  renderCards();
  await syncCollectionFromCloud();
}
supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" && session) setTimeout(syncCollectionFromCloud, 0);
  if (event === "SIGNED_OUT") { myCollection = []; saveCollection(); renderCards(); updateCollectionButton(); }
});
renderCards();
loadCatalogCards();
