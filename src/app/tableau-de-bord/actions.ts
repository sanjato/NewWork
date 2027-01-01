"use server";

import { createClient } from "@/lib/supabase/server";
import { indexerDocument } from "@/lib/ia/indexation";

export type EtatPreparation = { message?: string; erreur?: string };

// Prépare pour l'assistant tous les documents qui n'ont pas encore de passages.
// Réservé à l'administrateur (la base le vérifie aussi).
export async function preparerDocuments(): Promise<EtatPreparation> {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) return { erreur: "Vous n'êtes pas connecté." };

  const { data: profil } = await supabase
    .from("utilisateurs")
    .select("role")
    .eq("id", session.claims.sub)
    .single();
  if (profil?.role !== "admin") {
    return { erreur: "Réservé à l'administrateur." };
  }

  const [{ data: documents }, { data: dejaFaits }] = await Promise.all([
    supabase.from("documents").select("id, titre, contenu"),
    supabase.from("morceaux").select("id_document"),
  ]);
  const faits = new Set((dejaFaits ?? []).map((m) => m.id_document));
  const aFaire = (documents ?? []).filter((d) => !faits.has(d.id));

  if (aFaire.length === 0) {
    return { message: "Tous les documents sont déjà prêts pour l'assistant." };
  }

  let passages = 0;
  const echecs: string[] = [];
  for (const doc of aFaire) {
    try {
      passages += await indexerDocument(supabase, doc);
    } catch (erreur) {
      console.error(`Préparation de « ${doc.titre} » impossible :`, erreur);
      echecs.push(doc.titre);
    }
  }

  const reussis = aFaire.length - echecs.length;
  return {
    message: `${reussis} document${reussis > 1 ? "s" : ""} préparé${reussis > 1 ? "s" : ""} (${passages} passages).`,
    erreur: echecs.length
      ? `Échec pour : ${echecs.join(", ")}. Réessayez dans une minute.`
      : undefined,
  };
}
