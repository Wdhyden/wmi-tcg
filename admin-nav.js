// Ajoute le lien d'administration uniquement après vérification du rôle du profil.
(async function addAdminNavigation() {
  const nav = document.querySelector('.navbar nav, .main-nav, .site-header nav');
  if (!nav || typeof supabaseClient === 'undefined') return;
  const { data: authData, error: authError } = await supabaseClient.auth.getUser();
  if (authError || !authData.user) return;
  const { data: profile, error } = await supabaseClient
    .from('profiles').select('role').eq('id', authData.user.id).maybeSingle();
  if (error || profile?.role !== 'admin') return;
  if (nav.querySelector('a[href="admin.html"]')) return;
  const link = document.createElement('a');
  link.href = 'admin.html';
  link.textContent = 'Administration';
  nav.append(link);
})();
