import type { SupabaseClient } from "@supabase/supabase-js";
import { vectoriser, versTexteVecteur } from "./gemini";

const TAILLE_MAX = 900; // caractères par passage, environ un ou deux paragraphes

// Découpe un texte en passages : par paragraphes, regroupés jusqu'à TAILLE_MAX.
// Un paragraphe trop long est coupé entre deux phrases.
export function decouper(texte: string): string[] {
  const paragraphes = texte
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .flatMap((p) => {
      if (p.length <= TAILLE_MAX) return [p];
      const morceaux: string[] = [];
      let courant = "";
      for (const phrase of p.split(/(?<=[.!?])\s+/)) {
        if (courant && (courant + " " + phrase).length > TAILLE_MAX) {
          morceaux.push(courant);
          courant = phrase;
        } else {
          courant = courant ? `${courant} ${phrase}` : phrase;
        }
      }
      if (courant) morceaux.push(courant);
      return morceaux;
    });

  const passages: string[] = [];
  let courant = "";
  for (const p of paragraphes) {
    if (courant && (courant + "\n\n" + p).length > TAILLE_MAX) {
      passages.push(courant);
      courant = p;
    } else {
      courant = courant ? `${courant}\n\n${p}` : p;
    }
  }
  if (courant) passages.push(courant);
  return passages;
}

// Découpe un document, calcule les vecteurs et range les passages dans « morceaux ».
// Les anciens passages du document sont mis de côté. Renvoie le nombre de passages.
export async function indexerDocument(
  supabase: SupabaseClient,
  doc: { id: string; titre: string; contenu: string },
): Promise<number> {
  const passages = decouper(doc.contenu);
  if (passages.length === 0) return 0;

  // Le titre est ajouté devant chaque passage pour que l'IA sache de quoi il parle.
  const vecteurs = await vectoriser(
    passages.map((p) => `${doc.titre}\n\n${p}`),
    "document",
  );

  // Les anciens passages sont mis de côté, pas effacés : les anciennes
  // réponses de l'assistant gardent ainsi leurs sources.
  const { error: erreurMiseDeCote } = await supabase
    .from("morceaux")
    .update({ actif: false })
    .eq("id_document", doc.id)
    .eq("actif", true);
  if (erreurMiseDeCote) throw new Error(erreurMiseDeCote.message);

  const { error } = await supabase.from("morceaux").insert(
    passages.map((texte, i) => ({
      id_document: doc.id,
      texte,
      position: i + 1,
      vecteur: versTexteVecteur(vecteurs[i]),
    })),
  );
  if (error) throw new Error(error.message);

  return passages.length;
}

// Documents qui n'ont aucun passage actif : l'assistant ne les connaît pas.
export async function documentsSansPassages(supabase: SupabaseClient) {
  const [{ data: documents }, { data: passages }] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu"),
    supabase.from("morceaux").select("id_document").eq("actif", true),
  ]);
  const prets = new Set((passages ?? []).map((m) => m.id_document));
  return (documents ?? []).filter((d) => !prets.has(d.id)) as {
    id: string;
    titre: string;
    contenu: string;
  }[];
}
