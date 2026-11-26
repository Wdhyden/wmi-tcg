const deniedPanel = document.querySelector('#admin-denied');
const adminContent = document.querySelector('#admin-content');
const usersBody = document.querySelector('#admin-users-body');
const message = document.querySelector('#admin-message');
const totalUsers = document.querySelector('#admin-total-users');
const totalAdmins = document.querySelector('#admin-total-admins');
const refreshButton = document.querySelector('#admin-refresh');
const cardForm = document.querySelector('#admin-card-form');
const cardFormReset = document.querySelector('#card-form-reset');
const cardFormCancel = document.querySelector('#card-form-cancel');
const cardsBody = document.querySelector('#admin-cards-body');
const cardMessage = document.querySelector('#admin-card-message');
const cardImageFile = document.querySelector('#card-image-file');
const cardImagePreviewWrap = document.querySelector('#card-image-preview-wrap');
const cardImagePreview = document.querySelector('#card-image-preview');
const cardImageRemove = document.querySelector('#card-image-remove');
let currentUserId = null;

const adminBoosterCount = document.querySelector('#admin-booster-count');
const adminBoosterTimer = document.querySelector('#admin-booster-timer');
const adminBoosterAmount = document.querySelector('#admin-booster-amount');
const adminAddBoosters = document.querySelector('#admin-add-boosters');
const adminRefreshBoosters = document.querySelector('#admin-refresh-boosters');
const adminBoosterMessage = document.querySelector('#admin-booster-message');
let adminBoosterSeconds = 0;
let adminBoosterCountValue = 0;

function formatBoosterTimer(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
function setAdminBoosterMessage(text, isError = false) {
  if (!adminBoosterMessage) return;
  adminBoosterMessage.textContent = text || '';
  adminBoosterMessage.classList.toggle('is-error', Boolean(isError));
}
function renderAdminBoosterStatus() {
  if (!adminBoosterCount) return;
  adminBoosterCount.textContent = `${adminBoosterCountValue} / 20`;
  if (adminBoosterCountValue >= 20) {
    adminBoosterTimer.textContent = 'Réserve pleine · recharge en pause';
  } else {
    adminBoosterTimer.textContent = `Prochain booster dans ${formatBoosterTimer(adminBoosterSeconds)}`;
  }
}
async function loadAdminBoosterStatus() {
  if (!adminBoosterCount || typeof supabaseClient === "undefined") return;
  const { data, error } = await supabaseClient.rpc('get_booster_status');
  if (error) {
    setAdminBoosterMessage('Impossible de lire la réserve. Exécute boosters-migration.sql et vérifie les droits admin.', true);
    console.error('Statut booster admin indisponible :', error.message);
    return;
  }
  adminBoosterCountValue = Number(data?.booster_count ?? 0);
  adminBoosterSeconds = Number(data?.seconds_until_next ?? 0);
  renderAdminBoosterStatus();
}
if (adminRefreshBoosters) adminRefreshBoosters.addEventListener('click', loadAdminBoosterStatus);
if (adminAddBoosters) adminAddBoosters.addEventListener('click', async () => {
  const amount = Number(adminBoosterAmount?.value || 1);
  adminAddBoosters.disabled = true;
  if (adminRefreshBoosters) adminRefreshBoosters.disabled = true;
  setAdminBoosterMessage('Ajout des boosters…');
  try {
    const { data, error } = await supabaseClient.rpc('admin_add_own_boosters', { amount_to_add: amount });
    if (error) throw error;
    adminBoosterCountValue = Number(data?.booster_count ?? adminBoosterCountValue);
    adminBoosterSeconds = Number(data?.seconds_until_next ?? 0);
    renderAdminBoosterStatus();
    const added = Number(data?.added ?? 0);
    const remaining = Number(data?.booster_count ?? 0);
    setAdminBoosterMessage(added > 0
      ? `${added} booster${added > 1 ? 's ajoutés' : ' ajouté'} à ta réserve. Nouveau stock : ${remaining}/20.`
      : 'La réserve est déjà pleine : aucun booster ajouté.', added === 0);
  } catch (error) {
    console.error('Ajout de boosters admin refusé :', error.message);
    setAdminBoosterMessage('Ajout impossible : ' + (error.message || 'vérifie la migration SQL.'), true);
  } finally {
    adminAddBoosters.disabled = false;
    if (adminRefreshBoosters) adminRefreshBoosters.disabled = false;
  }
});
window.setInterval(() => {
  if (adminBoosterCountValue < 20 && adminBoosterSeconds > 0) {
    adminBoosterSeconds -= 1;
    if (adminBoosterSeconds <= 0) {
      adminBoosterSeconds = 120;
      loadAdminBoosterStatus();
    }
    renderAdminBoosterStatus();
  }
}, 1000);



function setAdminMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle('is-error', isError);
}

function escapeText(value) {
  return String(value ?? '');
}

async function loadAdminUsers() {
  refreshButton.disabled = true;
  setAdminMessage('Chargement des comptes…');
  usersBody.replaceChildren();
  const { data, error } = await supabaseClient.rpc('admin_list_profiles');
  refreshButton.disabled = false;
  if (error) {
    console.error('Chargement admin refusé :', error.message);
    setAdminMessage('Impossible de charger les membres. Vérifie que le script admin-security.sql a été exécuté et que ton compte est admin.', true);
    usersBody.innerHTML = '<tr><td colspan="4">Données indisponibles.</td></tr>';
    return;
  }
  const profiles = Array.isArray(data) ? data : [];
  totalUsers.textContent = profiles.length;
  totalAdmins.textContent = profiles.filter(profile => profile.role === 'admin').length;
  if (!profiles.length) {
    usersBody.innerHTML = '<tr><td colspan="4">Aucun profil trouvé.</td></tr>';
    setAdminMessage('Aucun profil à afficher.');
    return;
  }
  profiles.forEach(profile => {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    const emailCell = document.createElement('td');
    const dateCell = document.createElement('td');
    const roleCell = document.createElement('td');
    nameCell.textContent = escapeText(profile.username || 'Membre WMI TCG');
    emailCell.textContent = escapeText(profile.email || '—');
    dateCell.textContent = profile.created_at ? new Date(profile.created_at).toLocaleDateString('fr-FR') : '—';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Rôle de ' + (profile.username || profile.email || profile.id));
    for (const [value, label] of [['member', 'Membre'], ['admin', 'Administrateur']]) {
      const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
    }
    select.value = profile.role === 'admin' ? 'admin' : 'member';
    if (profile.id === currentUserId) {
      select.disabled = true;
      select.title = 'Tu ne peux pas modifier ton propre rôle ici.';
    } else {
      select.addEventListener('change', async () => {
        const requestedRole = select.value;
        select.disabled = true;
        setAdminMessage('Mise à jour du rôle…');
        const { error: updateError } = await supabaseClient.rpc('admin_set_user_role', {
          target_user_id: profile.id,
          new_role: requestedRole
        });
        if (updateError) {
          console.error('Erreur de changement de rôle :', updateError.message);
          select.value = profile.role === 'admin' ? 'admin' : 'member';
          setAdminMessage(updateError.message || 'Le rôle n’a pas pu être modifié.', true);
        } else {
          setAdminMessage('Rôle mis à jour avec succès.');
          await loadAdminUsers();
        }
        select.disabled = false;
      });
    }
    roleCell.append(select);
    row.append(nameCell, emailCell, dateCell, roleCell);
    usersBody.append(row);
  });
  setAdminMessage('Liste mise à jour.');
}

async function initAdminPage() {
  const { data, error } = await supabaseClient.auth.getUser();
  if (error || !data.user) {
    deniedPanel.hidden = false;
    adminContent.hidden = true;
    return;
  }
  currentUserId = data.user.id;
  const { data: profile, error: profileError } = await supabaseClient
    .from('profiles').select('role').eq('id', currentUserId).maybeSingle();
  if (profileError || profile?.role !== 'admin') {
    deniedPanel.hidden = false;
    adminContent.hidden = true;
    return;
  }
  deniedPanel.hidden = true;
  adminContent.hidden = false;
  await Promise.all([loadAdminUsers(), loadAdminCards(), loadAdminBoosterStatus()]);
}
function setCardMessage(text, isError = false) {
  cardMessage.textContent = text;
  cardMessage.classList.toggle('is-error', isError);
}
const modelSelect = document.querySelector('#card-model-select');
const versionSelect = document.querySelector('#card-version-select');
let adminModels = [];
let adminVersions = [];
let removeImageRequested = false;

function resetVersionFields() {
  cardForm.elements.version_select.value = '';
  cardForm.elements.rarity.value = 'Commune';
  cardForm.elements.description.value = '';
  cardForm.elements.image_url.value = '';
  cardImageFile.value = '';
  cardImagePreview.removeAttribute('src');
  cardImagePreviewWrap.hidden = true;
  removeImageRequested = false;
}
function resetCardForm() {
  cardForm.reset();
  modelSelect.value = '';
  versionSelect.replaceChildren(new Option('＋ Nouvelle version', ''));
  cardForm.elements.id.readOnly = false;
  cardForm.elements.symbol.value = '✦';
  cardForm.elements.color.value = 'developer';
  resetVersionFields();
  setCardMessage('');
}
function setVersionOptions(modelId) {
  versionSelect.replaceChildren(new Option('＋ Nouvelle version', ''));
  adminVersions.filter(v => v.card_id === modelId)
    .sort((a, b) => ['Commune','Peu commune','Rare','Épique','Légendaire'].indexOf(a.rarity) - ['Commune','Peu commune','Rare','Épique','Légendaire'].indexOf(b.rarity))
    .forEach(version => versionSelect.add(new Option(`${version.rarity} — ${version.description.slice(0, 55)}`, version.id)));
  versionSelect.value = '';
  resetVersionFields();
}
function loadModelIntoForm(modelId) {
  const model = adminModels.find(item => item.id === modelId);
  if (!model) {
    cardForm.elements.id.value = '';
    cardForm.elements.name.value = '';
    cardForm.elements.category.value = '';
    cardForm.elements.symbol.value = '✦';
    cardForm.elements.color.value = 'developer';
    cardForm.elements.id.readOnly = false;
    setVersionOptions('');
    return;
  }
  for (const field of ['id','name','category','symbol','color']) cardForm.elements[field].value = model[field] || '';
  cardForm.elements.id.readOnly = true;
  setVersionOptions(modelId);
  setCardMessage(`Modèle ${model.id} sélectionné. Choisis une version à modifier ou crée-en une nouvelle.`);
}
function loadVersionIntoForm(versionId) {
  const version = adminVersions.find(item => item.id === versionId);
  if (!version) { resetVersionFields(); return; }
  cardForm.elements.rarity.value = version.rarity;
  cardForm.elements.description.value = version.description || '';
  cardForm.elements.image_url.value = version.image_url || '';
  cardImageFile.value = '';
  removeImageRequested = false;
  if (version.image_url) { cardImagePreview.src = version.image_url; cardImagePreviewWrap.hidden = false; }
  else { cardImagePreview.removeAttribute('src'); cardImagePreviewWrap.hidden = true; }
  setCardMessage(`Modification de la version ${version.rarity}.`);
}
async function loadAdminCards() {
  cardsBody.replaceChildren();
  const [{ data: models, error: modelError }, { data: versions, error: versionError }] = await Promise.all([
    supabaseClient.from('cards').select('id, name, category, symbol, color').order('id', { ascending: true }),
    supabaseClient.from('card_versions').select('id, card_id, rarity, description, image_url').order('created_at', { ascending: true })
  ]);
  if (modelError || versionError) {
    const error = modelError || versionError;
    console.error('Chargement des cartes impossible :', error.message);
    cardsBody.innerHTML = '<tr><td colspan="4">Impossible de charger les modèles ou les versions. Vérifie card-versions-migration.sql.</td></tr>';
    setCardMessage('Impossible de charger les cartes : ' + error.message, true);
    return;
  }
  adminModels = models || [];
  adminVersions = versions || [];
  const currentModel = modelSelect.value;
  modelSelect.replaceChildren(new Option('＋ Créer un nouveau modèle', ''));
  adminModels.forEach(model => modelSelect.add(new Option(`${model.id} — ${model.name}`, model.id)));
  if (adminModels.some(model => model.id === currentModel)) modelSelect.value = currentModel;
  if (!adminModels.length) {
    cardsBody.innerHTML = '<tr><td colspan="4">Aucun modèle dans la base.</td></tr>';
    return;
  }
  adminModels.forEach(model => {
    const row = document.createElement('tr');
    for (const value of [model.id, model.name, String(adminVersions.filter(v => v.card_id === model.id).length)]) {
      const cell = document.createElement('td'); cell.textContent = value || '—'; row.append(cell);
    }
    const actionCell = document.createElement('td');
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'admin-card-edit'; edit.textContent = 'Gérer';
    edit.addEventListener('click', () => { modelSelect.value = model.id; loadModelIntoForm(model.id); cardForm.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'admin-card-delete';
    remove.textContent = 'Supprimer';
    remove.setAttribute('aria-label', `Supprimer le modèle ${model.name}`);
    remove.addEventListener('click', async () => {
      const modelVersions = adminVersions.filter(v => v.card_id === model.id);
      const confirmText = `Supprimer « ${model.name} » (${model.id}) et ses ${modelVersions.length} version(s) ? Cette action est définitive et peut retirer ces versions des collections des joueurs.`;
      if (!window.confirm(confirmText)) return;
      remove.disabled = true;
      edit.disabled = true;
      setCardMessage(`Suppression du modèle ${model.id}…`);
      try {
        // Supprimer les versions d'abord, puis le modèle parent.
        const { error: versionsDeleteError } = await supabaseClient.from('card_versions').delete().eq('card_id', model.id);
        if (versionsDeleteError) throw versionsDeleteError;
        const { error: modelDeleteError } = await supabaseClient.from('cards').delete().eq('id', model.id);
        if (modelDeleteError) throw modelDeleteError;
        if (modelSelect.value === model.id) resetCardForm();
        setCardMessage(`Le modèle ${model.id} et ses versions ont été supprimés.`);
        await loadAdminCards();
      } catch (error) {
        console.error('Suppression du modèle impossible :', error.message);
        setCardMessage(`Suppression impossible : ${error.message}. Vérifie les politiques RLS et les relations de la base.`, true);
        remove.disabled = false;
        edit.disabled = false;
      }
    });
    actionCell.append(edit, remove); row.append(actionCell); cardsBody.append(row);
  });
}

modelSelect.addEventListener('change', () => loadModelIntoForm(modelSelect.value));
versionSelect.addEventListener('change', () => loadVersionIntoForm(versionSelect.value));
cardForm.addEventListener('submit', async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(cardForm).entries());
  for (const key of Object.keys(values)) if (key !== 'image_file') values[key] = String(values[key] ?? '').trim();
  if (!values.id || !values.name || !values.category || !values.description) {
    setCardMessage('Complète l’identifiant, le nom, la catégorie et la description de la version.', true); return;
  }
  const file = cardImageFile.files?.[0];
  if (file && !file.type.startsWith('image/')) { setCardMessage('Choisis un fichier image valide.', true); return; }
  if (file && file.size > 5 * 1024 * 1024) { setCardMessage('L’image doit faire 5 Mo maximum.', true); return; }
  const submit = cardForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  setCardMessage(file ? 'Envoi de l’image puis enregistrement…' : 'Enregistrement du modèle et de sa version…');
  try {
    const model = { id: values.id, name: values.name, category: values.category, symbol: values.symbol || '✦', color: values.color || 'developer' };
    const { error: modelError } = await supabaseClient.from('cards').upsert(model, { onConflict: 'id' });
    if (modelError) throw modelError;

    let imageUrl = removeImageRequested ? null : (values.image_url || null);
    if (file) {
      const safeId = values.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' })[file.type];
      if (!ext) throw new Error('Format accepté : PNG, JPG, WebP ou GIF.');
      const path = `${safeId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabaseClient.storage.from('card-images').upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) throw new Error('Envoi de l’image impossible : ' + uploadError.message);
      imageUrl = supabaseClient.storage.from('card-images').getPublicUrl(path).data.publicUrl;
    }
    const version = { card_id: values.id, rarity: values.rarity, description: values.description, image_url: imageUrl };
    let versionQuery;
    if (values.version_select) {
      version.id = values.version_select;
      versionQuery = supabaseClient.from('card_versions').update(version).eq('id', values.version_select);
    } else {
      versionQuery = supabaseClient.from('card_versions').insert(version);
    }
    const { error: versionError } = await versionQuery;
    if (versionError) throw new Error(versionError.message.includes('card_versions_card_rarity_unique') ? 'Ce modèle possède déjà une version avec cette rareté. Sélectionne-la pour la modifier.' : versionError.message);
    setCardMessage('Modèle et version enregistrés. Le catalogue public sera actualisé au prochain chargement.');
    await loadAdminCards();
    modelSelect.value = values.id;
    loadModelIntoForm(values.id);
    resetVersionFields();
  } catch (error) {
    console.error('Enregistrement refusé :', error.message);
    setCardMessage('Enregistrement impossible : ' + error.message, true);
  } finally { submit.disabled = false; }
});
cardFormReset.addEventListener('click', resetCardForm);
cardFormCancel.addEventListener('click', resetCardForm);
cardImageFile.addEventListener('change', () => {
  const file = cardImageFile.files?.[0]; if (!file) return;
  if (!file.type.startsWith('image/')) { setCardMessage('Choisis un fichier image valide.', true); cardImageFile.value = ''; return; }
  cardImagePreview.src = URL.createObjectURL(file); cardImagePreviewWrap.hidden = false;
  removeImageRequested = false;
  setCardMessage('Aperçu prêt. Enregistre pour envoyer cette illustration.');
});
cardImageRemove.addEventListener('click', () => {
  cardImageFile.value = ''; cardForm.elements.image_url.value = ''; removeImageRequested = true;
  cardImagePreview.removeAttribute('src'); cardImagePreviewWrap.hidden = true;
  setCardMessage('L’illustration sera retirée de cette version après enregistrement.');
});

refreshButton.addEventListener('click', loadAdminUsers);
supabaseClient.auth.onAuthStateChange(() => setTimeout(initAdminPage, 0));
initAdminPage();
