const signupForm = document.querySelector("#signup-form");
const loginForm = document.querySelector("#login-form");
const logoutButton = document.querySelector("#logout-button");
const signupMessage = document.querySelector("#signup-message");
const loginMessage = document.querySelector("#login-message");
const logoutMessage = document.querySelector("#logout-message");
const accountConnected = document.querySelector("#account-connected");
const accountUser = document.querySelector("#account-user");

function showMessage(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("is-error", isError);
}

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = signupForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    showMessage(signupMessage, "Création du compte en cours…");

    const username = document.querySelector("#signup-username").value.trim();
    const email = document.querySelector("#signup-email").value.trim();
    const password = document.querySelector("#signup-password").value;

    const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: { data: { username } }
    });

    submitButton.disabled = false;

    if (error) {
        showMessage(signupMessage, "Erreur : " + error.message, true);
        return;
    }

    if (data.session) {
        showMessage(signupMessage, "Compte créé avec succès ! Tu es connecté.");
        signupForm.reset();
        await updateAccountDisplay();
    } else {
        showMessage(signupMessage, "Compte créé ! Vérifie tes e-mails pour confirmer ton inscription.");
        signupForm.reset();
    }
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    showMessage(loginMessage, "Connexion en cours…");

    const email = document.querySelector("#login-email").value.trim();
    const password = document.querySelector("#login-password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    submitButton.disabled = false;

    if (error) {
        showMessage(loginMessage, "Connexion impossible. Vérifie ton e-mail et ton mot de passe.", true);
        console.error("Erreur de connexion :", error.message);
        return;
    }

    showMessage(loginMessage, "Connexion réussie !");
    loginForm.reset();
    await updateAccountDisplay();
});

async function updateAccountDisplay() {
    const { data, error } = await supabaseClient.auth.getUser();
    const signedIn = !error && Boolean(data.user);

    accountConnected.hidden = !signedIn;
    signupForm.hidden = signedIn;
    loginForm.hidden = signedIn;

    if (signedIn) {
        const username = data.user.user_metadata?.username || data.user.email || "Membre WMI TCG";
        accountUser.textContent = "Connecté en tant que " + username;
        showMessage(logoutMessage, "");
    }
}

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    showMessage(logoutMessage, "Déconnexion en cours…");
    const { error } = await supabaseClient.auth.signOut();
    logoutButton.disabled = false;

    if (error) {
        showMessage(logoutMessage, "La déconnexion a échoué. Réessaie.", true);
        console.error("Erreur de déconnexion :", error.message);
        return;
    }

    showMessage(loginMessage, "Tu es déconnecté.");
    await updateAccountDisplay();
});

supabaseClient.auth.onAuthStateChange(() => {
    // Laisser Supabase terminer la mise à jour de la session avant de la relire.
    setTimeout(updateAccountDisplay, 0);
});

updateAccountDisplay();
