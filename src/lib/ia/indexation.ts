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
// Les anciens passages du document sont remplacés. Renvoie le nombre de passages.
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

  const { error: erreurSuppression } = await supabase
    .from("morceaux")
    .delete()
    .eq("id_document", doc.id);
  if (erreurSuppression) throw new Error(erreurSuppression.message);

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
