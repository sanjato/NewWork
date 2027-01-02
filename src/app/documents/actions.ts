"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { libellesType } from "@/lib/libelles";
import { indexerDocument } from "@/lib/ia/indexation";

export type EtatAjout = { erreur?: string };

export async function ajouterDocument(
  _etat: EtatAjout,
  formData: FormData,
): Promise<EtatAjout> {
  const texte = (nom: string) => String(formData.get(nom) ?? "").trim();
  const titre = texte("titre");
  const type = texte("type");
  const contenu = texte("contenu");
  const client = texte("client") || null;
  const secteur = texte("secteur").toLowerCase() || null;

  if (!titre || !contenu) {
    return { erreur: "Le titre et le texte du document sont obligatoires." };
  }
  if (!(type in libellesType)) {
    return { erreur: "Choisissez un type de document." };
  }

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  // Le statut est toujours « non vérifié » : la base refuse tout autre statut
  // pour un membre (règle « Ajouter ses documents »).
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      titre,
      type,
      contenu,
      client,
      secteur,
      statut: "non_verifie",
      id_utilisateur: session.claims.sub,
    })
    .select("id")
    .single();

  if (error || !doc) {
    return { erreur: "L'enregistrement a échoué. Réessayez." };
  }

  // Tags : ceux cochés, plus les nouveaux tapés (séparés par des virgules).
  const idsTags = new Set(formData.getAll("tags").map(String));
  const nouveaux = [
    ...new Set(
      texte("nouveaux_tags")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];

  if (nouveaux.length > 0) {
    // Réutiliser un tag qui existe déjà (sans tenir compte des majuscules).
    const { data: existants } = await supabase.from("tags").select("id, nom");
    const parNom = new Map(
      (existants ?? []).map((t) => [t.nom.toLowerCase(), t.id as string]),
    );
    const aCreer: string[] = [];
    for (const nom of nouveaux) {
      const id = parNom.get(nom.toLowerCase());
      if (id) idsTags.add(id);
      else aCreer.push(nom);
    }
    if (aCreer.length > 0) {
      const { data: crees } = await supabase
        .from("tags")
        .insert(aCreer.map((nom) => ({ nom })))
        .select("id");
      crees?.forEach((t) => idsTags.add(t.id));
    }
  }

  if (idsTags.size > 0) {
    await supabase
      .from("documents_tags")
      .insert([...idsTags].map((id_tag) => ({ id_document: doc.id, id_tag })));
  }

  // Préparer le document pour l'assistant (passages + vecteurs).
  // En cas d'échec (Gemini indisponible…), le document reste enregistré :
  // l'administrateur pourra le préparer plus tard depuis le tableau de bord.
  try {
    await indexerDocument(supabase, { id: doc.id, titre, contenu });
  } catch (erreur) {
    console.error("Préparation pour l'assistant impossible :", erreur);
  }

  redirect(`/documents/${doc.id}`);
}

// Changement de statut par l'administrateur : vérifier, archiver, désarchiver.
// La base refuse aussi ce changement à un membre (règle « Modifier ses documents ou admin »).
export async function changerStatut(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const statut = String(formData.get("statut") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["verifie", "non_verifie", "archive"].includes(statut)) {
    return;
  }

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  const { data: profil } = await supabase
    .from("utilisateurs")
    .select("role")
    .eq("id", session.claims.sub)
    .single();
  if (profil?.role !== "admin") return;

  const { error } = await supabase.from("documents").update({ statut }).eq("id", id);
  if (error) console.error("Changement de statut impossible :", error.message);

  // Venu de la liste « à vérifier » : on y retourne pour enchaîner,
  // puisque le document n'en fait plus partie.
  const retour = new URLSearchParams(String(formData.get("retour") ?? ""));
  if (!error && retour.get("statut") === "non_verifie" && statut !== "non_verifie") {
    retour.set("ok", statut);
    redirect(`/documents?${retour}`);
  }

  const suite = retour.toString();
  redirect(`/documents/${id}${suite ? `?retour=${encodeURIComponent(suite)}` : ""}`);
}
