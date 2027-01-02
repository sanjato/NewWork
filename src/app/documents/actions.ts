"use server";

import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { libellesType } from "@/lib/libelles";
import { indexerDocument } from "@/lib/ia/indexation";
import {
  TAILLE_MAX_FICHIER,
  extensionDe,
  extraireTexte,
  typesAcceptes,
  type Extension,
} from "@/lib/fichiers";

export type EtatAjout = { erreur?: string };

// ---------------------------------------------------------------------
// Outils communs à l'ajout et à la modification
// ---------------------------------------------------------------------

type Champs = {
  titre: string;
  type: string;
  client: string | null;
  secteur: string | null;
  contenu: string;
  fichier: File | null;
  extension: Extension | null;
};

// Lit et vérifie le formulaire. Avec un fichier, son texte remplace le texte collé.
async function lireFormulaire(formData: FormData): Promise<Champs | { erreur: string }> {
  const texte = (nom: string) => String(formData.get(nom) ?? "").trim();
  const titre = texte("titre");
  const type = texte("type");
  const brut = formData.get("fichier");
  const fichier = brut instanceof File && brut.size > 0 ? brut : null;

  if (!titre) return { erreur: "Le titre est obligatoire." };
  if (!(type in libellesType)) return { erreur: "Choisissez un type de document." };

  let contenu = texte("contenu");
  let extension: Extension | null = null;
  if (fichier) {
    extension = extensionDe(fichier.name);
    if (!extension) return { erreur: "Seuls les fichiers PDF et Word (.docx) sont acceptés." };
    if (fichier.size > TAILLE_MAX_FICHIER) return { erreur: "Fichier trop lourd : 10 Mo maximum." };
    try {
      contenu = await extraireTexte(fichier, extension);
    } catch (erreur) {
      console.error("Lecture du fichier impossible :", erreur);
      return { erreur: "Impossible de lire ce fichier. Est-il protégé par un mot de passe ?" };
    }
    if (contenu.length < 20) {
      return {
        erreur:
          "Aucun texte trouvé dans ce fichier. S'il s'agit d'un document scanné (une image), collez plutôt son texte.",
      };
    }
  }
  if (!contenu) return { erreur: "Collez le texte du document ou importez un fichier." };

  return {
    titre,
    type,
    client: texte("client") || null,
    secteur: texte("secteur").toLowerCase() || null,
    contenu,
    fichier,
    extension,
  };
}

// Range le fichier original dans le stockage privé « documents ».
// Renvoie son chemin, ou null en cas d'échec.
async function deposerFichier(
  supabase: SupabaseClient,
  idUtilisateur: string,
  fichier: File,
  extension: Extension,
): Promise<string | null> {
  const chemin = `${idUtilisateur}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from("documents")
    .upload(chemin, fichier, { contentType: typesAcceptes[extension] });
  if (error) {
    console.error("Envoi du fichier impossible :", error.message);
    return null;
  }
  return chemin;
}

// Tags du document : ceux cochés, plus les nouveaux tapés (séparés par des
// virgules). Remplace les tags existants du document.
async function enregistrerTags(supabase: SupabaseClient, idDocument: string, formData: FormData) {
  const idsTags = new Set(formData.getAll("tags").map(String));
  const nouveaux = [
    ...new Set(
      String(formData.get("nouveaux_tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];

  if (nouveaux.length > 0) {
    // Réutiliser un tag qui existe déjà (sans tenir compte des majuscules).
    const { data: existants } = await supabase.from("tags").select("id, nom");
    const parNom = new Map((existants ?? []).map((t) => [t.nom.toLowerCase(), t.id as string]));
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

  await supabase.from("documents_tags").delete().eq("id_document", idDocument);
  if (idsTags.size > 0) {
    await supabase
      .from("documents_tags")
      .insert([...idsTags].map((id_tag) => ({ id_document: idDocument, id_tag })));
  }
}

// Prépare le document pour l'assistant (passages + vecteurs).
// En cas d'échec (Gemini indisponible…), le document reste enregistré :
// l'administrateur pourra le préparer plus tard depuis le tableau de bord.
async function preparerPourAssistant(
  supabase: SupabaseClient,
  doc: { id: string; titre: string; contenu: string },
) {
  try {
    await indexerDocument(supabase, doc);
  } catch (erreur) {
    console.error("Préparation pour l'assistant impossible :", erreur);
  }
}

// ---------------------------------------------------------------------
// Ajouter un document
// ---------------------------------------------------------------------
export async function ajouterDocument(
  _etat: EtatAjout,
  formData: FormData,
): Promise<EtatAjout> {
  const champs = await lireFormulaire(formData);
  if ("erreur" in champs) return champs;

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  let cheminFichier: string | null = null;
  if (champs.fichier && champs.extension) {
    cheminFichier = await deposerFichier(supabase, session.claims.sub, champs.fichier, champs.extension);
    if (!cheminFichier) return { erreur: "Le fichier n'a pas pu être enregistré. Réessayez." };
  }

  // Le statut est toujours « non vérifié » : la base refuse tout autre statut
  // pour un membre (règle « Ajouter ses documents »).
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      titre: champs.titre,
      type: champs.type,
      contenu: champs.contenu,
      client: champs.client,
      secteur: champs.secteur,
      fichier_url: cheminFichier,
      statut: "non_verifie",
      id_utilisateur: session.claims.sub,
    })
    .select("id")
    .single();

  if (error || !doc) {
    if (cheminFichier) await supabase.storage.from("documents").remove([cheminFichier]);
    return { erreur: "L'enregistrement a échoué. Réessayez." };
  }

  await enregistrerTags(supabase, doc.id, formData);
  await preparerPourAssistant(supabase, { id: doc.id, titre: champs.titre, contenu: champs.contenu });

  redirect(`/documents/${doc.id}`);
}

// ---------------------------------------------------------------------
// Modifier un document (son auteur ou l'administrateur)
// ---------------------------------------------------------------------
export async function modifierDocument(
  _etat: EtatAjout,
  formData: FormData,
): Promise<EtatAjout> {
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { erreur: "Document introuvable." };

  const champs = await lireFormulaire(formData);
  if ("erreur" in champs) return champs;

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  const [{ data: ancien }, { data: profil }] = await Promise.all([
    supabase
      .from("documents")
      .select("contenu, statut, fichier_url, texte_modifie, id_utilisateur")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("utilisateurs").select("role").eq("id", session.claims.sub).single(),
  ]);
  if (!ancien) return { erreur: "Document introuvable." };

  const estAdmin = profil?.role === "admin";
  if (!estAdmin && ancien.id_utilisateur !== session.claims.sub) {
    return { erreur: "Seul l'auteur ou un administrateur peut modifier ce document." };
  }

  // Nouveau fichier : il remplace l'ancien, et son texte remplace le texte.
  let cheminFichier: string | null = ancien.fichier_url;
  let texteModifie: boolean = ancien.texte_modifie;
  if (champs.fichier && champs.extension) {
    const nouveau = await deposerFichier(supabase, session.claims.sub, champs.fichier, champs.extension);
    if (!nouveau) return { erreur: "Le fichier n'a pas pu être enregistré. Réessayez." };
    cheminFichier = nouveau;
    texteModifie = false;
  } else if (ancien.fichier_url && champs.contenu !== ancien.contenu) {
    // Texte modifié à la main : le fichier original n'est plus à jour.
    texteModifie = true;
  }

  // Un membre : le document repasse « non vérifié » (la base l'impose aussi).
  // L'administrateur : le statut ne change pas.
  const { error } = await supabase
    .from("documents")
    .update({
      titre: champs.titre,
      type: champs.type,
      contenu: champs.contenu,
      client: champs.client,
      secteur: champs.secteur,
      fichier_url: cheminFichier,
      texte_modifie: texteModifie,
      statut: estAdmin ? ancien.statut : "non_verifie",
    })
    .eq("id", id);

  if (error) {
    console.error("Modification impossible :", error.message);
    if (cheminFichier !== ancien.fichier_url && cheminFichier) {
      await supabase.storage.from("documents").remove([cheminFichier]);
    }
    return { erreur: "La modification a échoué. Réessayez." };
  }

  // L'ancien fichier remplacé est retiré (possible seulement pour son auteur).
  if (ancien.fichier_url && cheminFichier !== ancien.fichier_url) {
    await supabase.storage.from("documents").remove([ancien.fichier_url]);
  }

  await enregistrerTags(supabase, id, formData);
  // Nouveau texte : l'assistant doit utiliser la nouvelle version.
  if (champs.contenu !== ancien.contenu) {
    await preparerPourAssistant(supabase, { id, titre: champs.titre, contenu: champs.contenu });
  }

  redirect(`/documents/${id}`);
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
