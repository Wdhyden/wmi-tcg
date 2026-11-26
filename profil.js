const cards = window.WMI_CARDS || [];

const profileLoginMessage =
    document.querySelector("#profile-login-message");

const profileContent =
    document.querySelector("#profile-content");

const profileUsername =
    document.querySelector("#profile-username");

const profileEmail =
    document.querySelector("#profile-email");

const profileCreatedAt =
    document.querySelector("#profile-created-at");

const profileCardCount =
    document.querySelector("#profile-card-count");

const profileForm =
    document.querySelector("#profile-form");

const profileUsernameInput =
    document.querySelector("#profile-username-input");

const profileMessage =
    document.querySelector("#profile-message");

async function loadMemberProfile() {
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        profileLoginMessage.hidden = false;
        profileContent.hidden = true;
        return;
    }

    const user = userData.user;

    profileLoginMessage.hidden = true;
    profileContent.hidden = false;
    profileMessage.textContent = "";

    profileEmail.textContent = user.email || "";

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("username, created_at")
            .eq("id", user.id)
            .maybeSingle();

    if (profileError) {
        console.error("Erreur du profil :", profileError.message);

        profileMessage.textContent =
            "Impossible de charger les informations du profil.";

        return;
    }

    if (profile) {
        const username = profile.username || "";

        profileUsername.textContent = username || "Membre WMI TCG";
        profileUsernameInput.value = username;

        profileCreatedAt.textContent = profile.created_at
            ? new Date(profile.created_at).toLocaleDateString("fr-FR")
            : "—";
    } else {
        profileUsername.textContent = "Membre WMI TCG";
        profileUsernameInput.value = "";
        profileCreatedAt.textContent = "—";
    }

    const { data: collection, error: collectionError } =
        await supabaseClient
            .from("user_card_versions")
            .select("card_version_id")
            .eq("user_id", user.id);

    if (collectionError) {
        console.error(
            "Erreur de collection :",
            collectionError.message
        );

        profileCardCount.textContent = "—";
    } else {
        profileCardCount.textContent = collection.length;
    }
}

profileForm.addEventListener("submit", async event => {
    event.preventDefault();

    const username = profileUsernameInput.value.trim();

    if (username.length < 3 || username.length > 24) {
        profileMessage.textContent =
            "Le pseudo doit contenir entre 3 et 24 caractères.";

        return;
    }

    profileMessage.textContent = "Enregistrement en cours…";

    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
        profileMessage.textContent =
            "Connecte-toi pour modifier ton pseudo.";

        return;
    }

    const { data, error } = await supabaseClient
        .from("profiles")
        .update({ username })
        .eq("id", userData.user.id)
        .select("username")
        .maybeSingle();

    if (error) {
        console.error("Erreur de mise à jour :", error.message);

        profileMessage.textContent =
            "Erreur : le pseudo n'a pas pu être enregistré.";

        return;
    }

    if (!data) {
        profileMessage.textContent =
            "Profil introuvable. Vérifie que ton profil existe dans Supabase.";

        return;
    }

    profileUsername.textContent = data.username;
    profileUsernameInput.value = data.username;
    profileMessage.textContent = "Pseudo enregistré avec succès !";
});

// Actualiser le profil lors des changements de connexion
supabaseClient.auth.onAuthStateChange(event => {
    if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED"
    ) {
        setTimeout(loadMemberProfile, 0);
    }
});

// Charger le profil à l'ouverture de la page
loadMemberProfile();

const profileCollectionList = document.querySelector("#profile-collection-list");

async function loadProfileCollection() {
  if (!profileCollectionList) return;
  profileCollectionList.innerHTML = "<p>Chargement de ta collection...</p>";
  const { data: userData, error: userError } = await supabaseClient.auth.getUser();
  if (userError || !userData.user) { profileCollectionList.innerHTML = "<p>Connecte-toi pour voir ta collection.</p>"; return; }
  const userId = userData.user.id;
  const { data: owned, error } = await supabaseClient.from("user_card_versions")
    .select("card_version_id, quantity").eq("user_id", userId);
  if (error) { console.error("Erreur de collection :", error.message); profileCollectionList.innerHTML = "<p>Impossible de charger ta collection. Vérifie la migration des versions.</p>"; return; }
  const positive = (owned || []).filter(item => Number(item.quantity) > 0);
  if (!positive.length) { profileCollectionList.innerHTML = "<p>Tu n'as pas encore de cartes dans ta collection.</p>"; return; }
  const ids = positive.map(item => item.card_version_id);
  const [{ data: versions, error: versionError }, { data: models, error: modelError }] = await Promise.all([
    supabaseClient.from("card_versions").select("id, card_id, rarity, description, image_url").in("id", ids),
    supabaseClient.from("cards").select("id, name, category, symbol, color").order("id", { ascending: true })
  ]);
  if (versionError || modelError) { profileCollectionList.innerHTML = "<p>Impossible de charger les détails des versions.</p>"; return; }
  const modelById = new Map((models || []).map(model => [model.id, model]));
  const versionById = new Map((versions || []).map(version => [version.id, version]));
  profileCollectionList.replaceChildren();
  positive.forEach(item => {
    const version = versionById.get(item.card_version_id);
    const model = version ? modelById.get(version.card_id) : null;
    if (!model || !version) return;
    const cardElement = document.createElement("article");
    cardElement.className = "profile-collection-card";
    if (version.image_url) {
      const image = document.createElement("img"); image.src = version.image_url; image.alt = `Illustration de ${model.name} — ${version.rarity}`; image.className = "profile-collection-image"; cardElement.append(image);
    } else {
      const symbol = document.createElement("div"); symbol.className = "profile-card-symbol"; symbol.textContent = model.symbol || "✦"; cardElement.append(symbol);
    }
    const name = document.createElement("h4"); name.textContent = model.name;
    const reference = document.createElement("p"); reference.textContent = model.id;
    const rarity = document.createElement("p"); rarity.textContent = "Rareté : " + version.rarity;
    const quantity = document.createElement("p"); quantity.textContent = "Quantité : " + item.quantity;
    cardElement.append(name, reference, rarity, quantity); profileCollectionList.appendChild(cardElement);
  });
  if (!profileCollectionList.children.length) profileCollectionList.innerHTML = "<p>Aucune version correspondante n'a été trouvée.</p>";
}
loadProfileCollection();
supabaseClient.auth.onAuthStateChange(event => {
  if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(loadProfileCollection, 0);
});
