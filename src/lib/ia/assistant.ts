import type { SupabaseClient } from "@supabase/supabase-js";
import { generer, vectoriser, versTexteVecteur, type Tour } from "./gemini";

const NOMBRE_PASSAGES = 6;

type Passage = {
  id_morceau: string;
  id_document: string;
  titre: string;
  statut: string;
  texte: string;
  similarite: number;
};

const CONSIGNES = `Tu es l'assistant de NexaMind, la base de connaissances interne de NexaWorks.

Règles à respecter absolument :
1. Réponds UNIQUEMENT à partir des passages fournis. N'utilise jamais tes connaissances générales.
2. Cite chaque information avec le numéro du passage entre crochets, par exemple [2]. Tu peux citer plusieurs passages [1][3].
3. Si les passages ne contiennent pas la réponse, dis simplement : « Je n'ai pas trouvé cette information dans les documents de NexaWorks. » N'invente rien.
4. Si tu utilises un passage marqué « NON VÉRIFIÉ », préviens-le clairement dans ta réponse (par exemple : « Attention, ce document n'a pas encore été vérifié par un référent. »).
5. Réponds en français, de façon claire et concise, en vouvoyant l'utilisateur.`;

// Le passage retrouvé par la recherche, tel que Gemini le voit.
function presenter(p: Passage, numero: number) {
  const statut = p.statut === "verifie" ? "vérifié" : "NON VÉRIFIÉ";
  return `[${numero}] Document « ${p.titre} » (${statut})\n${p.texte}`;
}

export type ReponseAssistant = {
  texte: string;
  // Tous les passages cités (les numéros du texte vont par document).
  sources: string[];
};

// Répond à une question à partir des documents (RAG) :
// question → vecteur → passages proches → réponse de Gemini avec citations.
export async function repondre(
  supabase: SupabaseClient,
  question: string,
  historique: Tour[],
): Promise<ReponseAssistant> {
  const [vecteur] = await vectoriser([question], "question");

  const { data, error } = await supabase.rpc("rechercher_passages", {
    vecteur_question: versTexteVecteur(vecteur),
    nombre: NOMBRE_PASSAGES,
  });
  if (error) throw new Error(error.message);
  const passages = (data ?? []) as Passage[];

  const contexte = passages.length
    ? passages.map((p, i) => presenter(p, i + 1)).join("\n\n---\n\n")
    : "(aucun passage trouvé)";

  const brut = await generer(CONSIGNES, [
    ...historique,
    {
      role: "user",
      texte: `Passages des documents de NexaWorks :\n\n${contexte}\n\n---\n\nQuestion : ${question}`,
    },
  ]);

  // Renumérote les citations par document : un document = un numéro,
  // même si plusieurs de ses passages ont servi. Les documents sont triés
  // par titre pour que l'ordre reste le même au rechargement de la page.
  const cites = [...new Set(Array.from(brut.matchAll(/\[(\d+)\]/g), (m) => Number(m[1])))]
    .filter((n) => n >= 1 && n <= passages.length)
    .map((n) => ({ ancien: n, passage: passages[n - 1] }));
  const documents = [...new Map(cites.map((c) => [c.passage.id_document, c.passage])).values()]
    .sort(
      (a, b) =>
        a.titre.localeCompare(b.titre, "fr") || a.id_document.localeCompare(b.id_document),
    );
  const numeroDocument = new Map(documents.map((d, i) => [d.id_document, i + 1]));
  const nouveauNumero = new Map(
    cites.map((c) => [c.ancien, numeroDocument.get(c.passage.id_document)!]),
  );
  const texte = brut
    .replace(/\[(\d+)\]/g, (tout, n) => {
      const numero = nouveauNumero.get(Number(n));
      return numero ? `[${numero}]` : "";
    })
    // « [2][2] » devient « [2] ».
    .replace(/(\[\d+\])(?:\s*\1)+/g, "$1");

  return { texte, sources: cites.map((c) => c.passage.id_morceau) };
}
