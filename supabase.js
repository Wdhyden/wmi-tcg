const SUPABASE_URL = "https://mkigufxqwfmnedaazsum.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_hk1SapUEUuqsfsg1tNGhRQ_FuOHLGcy";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

console.log("Connexion à Supabase initialisée !");
async function testSupabaseConnection() {
    const { data, error } = await supabaseClient
        .from("profiles")
        .select("id")
        .limit(1);

    if (error) {
        console.error("Erreur Supabase :", error.message);
        return;
    }

    console.log("Connexion à la base de données réussie !");
}

testSupabaseConnection();
