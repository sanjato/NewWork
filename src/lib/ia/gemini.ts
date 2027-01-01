// Appels à l'IA de Google (Gemini). Ce fichier ne sert que sur le serveur :
// la clé GEMINI_API_KEY n'est jamais envoyée au navigateur.

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const MODELE_VECTEURS = "gemini-embedding-001";
export const DIMENSIONS = 768; // doit correspondre à la colonne morceaux.vecteur

function cle() {
  const valeur = process.env.GEMINI_API_KEY;
  if (!valeur) throw new Error("GEMINI_API_KEY manquante dans .env.local");
  return valeur;
}

async function appeler<T>(url: string, corps: unknown): Promise<T> {
  const reponse = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": cle() },
    body: JSON.stringify(corps),
  });
  if (!reponse.ok) {
    throw new Error(`Gemini a répondu ${reponse.status} : ${await reponse.text()}`);
  }
  return reponse.json() as Promise<T>;
}

// Met le vecteur à la longueur 1 (recommandé par Google en 768 dimensions).
function normaliser(valeurs: number[]) {
  const longueur = Math.sqrt(valeurs.reduce((somme, x) => somme + x * x, 0)) || 1;
  return valeurs.map((x) => x / longueur);
}

// Transforme des textes en vecteurs (suites de nombres qui représentent le sens).
// « document » pour les passages rangés, « question » pour ce que l'on cherche.
export async function vectoriser(
  textes: string[],
  usage: "document" | "question",
): Promise<number[][]> {
  const vecteurs: number[][] = [];
  // Google accepte au plus 100 textes par appel.
  for (let i = 0; i < textes.length; i += 100) {
    const lot = textes.slice(i, i + 100);
    const { embeddings } = await appeler<{ embeddings: { values: number[] }[] }>(
      `${API}/${MODELE_VECTEURS}:batchEmbedContents`,
      {
        requests: lot.map((texte) => ({
          model: `models/${MODELE_VECTEURS}`,
          content: { parts: [{ text: texte }] },
          taskType: usage === "document" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY",
          outputDimensionality: DIMENSIONS,
        })),
      },
    );
    vecteurs.push(...embeddings.map((e) => normaliser(e.values)));
  }
  return vecteurs;
}

// Format attendu par Supabase (pgvector) : "[0.1,0.2,…]"
export function versTexteVecteur(vecteur: number[]) {
  return `[${vecteur.join(",")}]`;
}
