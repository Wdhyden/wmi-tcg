const WMI_CARD_SEED = [
  ["WMI-001", "Le Codeur Caféiné", "Développement", "⌘", "developer", "Commune", "Fonctionne principalement au café et aux idées de dernière minute."],
  ["WMI-002", "La Planificatrice", "Organisation", "◷", "planner", "Commune", "Transforme les idées floues en plannings presque réalistes."],
  ["WMI-003", "Le Créatif Débordé", "Design", "✳", "creative", "Peu commune", "Toujours une nouvelle idée, rarement à court d'inspiration."],
  ["WMI-004", "La Cheffe de Projet", "Gestion de projet", "◇", "project", "Peu commune", "Garde l'équipe sur les rails, ou presque, avec le sourire."],
  ["WMI-005", "Le Gardien des Données", "Sécurité", "⬡", "data", "Rare", "Anticipe les risques et protège ce qui compte vraiment."],
  ["WMI-006", "L'Analyste Curieuse", "Analyse", "⌁", "analysis", "Rare", "Pose les bonnes questions et trouve toujours un graphique."],
  ["WMI-007", "Le Maître des Serveurs", "Administration", "▤", "servers", "Épique", "Quand ça ne marche pas, il trouve une solution ou redémarre."],
  ["WMI-008", "La Relectrice Zen", "Qualité", "✎", "editor", "Épique", "Traque les fautes avec bienveillance et patience."],
  ["WMI-009", "Le Communicant", "Communication", "✦", "communication", "Épique", "Fait briller les projets et les bonnes nouvelles."],
  ["WMI-010", "L'Assistant IA", "Innovation", "✧", "ai", "Légendaire", "Toujours une idée, un raccourci ou une réponse surprenante."],
  ["WMI-011", "L'Esprit d'Équipe", "Vie de groupe", "∞", "team", "Légendaire", "Réunit les talents et transforme les idées en réussites."],
  ["WMI-012", "Le Succès Collectif", "Accomplissement", "★", "success", "Légendaire", "Le symbole de tout ce qu'on construit ensemble."]
];
window.WMI_CARDS = WMI_CARD_SEED.map(([id, name, category, symbol, color, rarity, description]) => ({
  id, name, category, symbol, color,
  versions: [{ id: `legacy-${id}`, card_id: id, rarity, description, image_url: null }]
}));
