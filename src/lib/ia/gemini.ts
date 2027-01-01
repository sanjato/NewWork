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

// Modèle qui rédige les réponses (offre gratuite, recommandé par Google).
const MODELE_REPONSES = "gemini-3.5-flash-lite";

export type Tour = { role: "user" | "model"; texte: string };

// Demande une réponse à Gemini : consignes + échanges précédents + question.
export async function generer(consignes: string, tours: Tour[]): Promise<string> {
  const donnees = await appeler<{
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  }>(`${API}/${MODELE_REPONSES}:generateContent`, {
    systemInstruction: { parts: [{ text: consignes }] },
    contents: tours.map((t) => ({ role: t.role, parts: [{ text: t.texte }] })),
    generationConfig: { temperature: 0.2 },
  });
  const texte = (donnees.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!texte) throw new Error("Gemini n'a renvoyé aucune réponse.");
  return texte;
}
