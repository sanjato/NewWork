"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { TAILLE_MAX_PHOTO, typesPhoto } from "@/lib/photo";

export type EtatCompte = { erreur?: string; info?: string };

// Modifier son nom (la base n'autorise que la colonne « nom », et seulement pour soi).
export async function modifierNom(_etat: EtatCompte, formData: FormData): Promise<EtatCompte> {
  const nom = String(formData.get("nom") ?? "").trim();
  if (!nom) return { erreur: "Le nom ne peut pas être vide." };
  if (nom.length > 80) return { erreur: "Nom trop long (80 caractères maximum)." };

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  const { error } = await supabase.from("utilisateurs").update({ nom }).eq("id", session.claims.sub);
  if (error) return { erreur: "Le nom n'a pas pu être enregistré. Réessayez." };

  refresh(); // met à jour le nom dans la barre du haut
  return { info: "Nom enregistré." };
}

// Changer son mot de passe : l'ancien est demandé, pour la sécurité.
export async function changerMotDePasse(
  _etat: EtatCompte,
  formData: FormData,
): Promise<EtatCompte> {
  const ancien = String(formData.get("ancien") ?? "");
  const nouveau = String(formData.get("nouveau") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (!ancien || !nouveau) return { erreur: "Remplissez tous les champs." };
  if (nouveau.length < 8) return { erreur: "Le nouveau mot de passe doit faire au moins 8 caractères." };
  if (nouveau !== confirmation) return { erreur: "Les deux nouveaux mots de passe ne sont pas identiques." };

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  const email = session?.claims?.email;
  if (!email) redirect("/connexion");

  // Vérifie l'ancien mot de passe en se reconnectant avec.
  const { error: erreurAncien } = await supabase.auth.signInWithPassword({ email, password: ancien });
  if (erreurAncien) return { erreur: "L'ancien mot de passe est incorrect." };

  const { error } = await supabase.auth.updateUser({ password: nouveau });
  if (error?.code === "same_password") {
    return { erreur: "Le nouveau mot de passe doit être différent de l'ancien." };
  }
  if (error?.code === "weak_password") {
    return { erreur: "Mot de passe trop faible : choisissez-en un plus long." };
  }
  if (error) return { erreur: "Le mot de passe n'a pas pu être changé. Réessayez." };

  return { info: "Mot de passe changé." };
}

// Changer sa photo de profil : JPG, PNG ou WebP, 2 Mo maximum.
export async function changerPhoto(_etat: EtatCompte, formData: FormData): Promise<EtatCompte> {
  const fichier = formData.get("photo");
  if (!(fichier instanceof File) || fichier.size === 0) return { erreur: "Choisissez une image." };
  const extension = typesPhoto[fichier.type];
  if (!extension) return { erreur: "Format non accepté : choisissez une image JPG, PNG ou WebP." };
  if (fichier.size > TAILLE_MAX_PHOTO) return { erreur: "Image trop lourde (2 Mo maximum)." };

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");
  const uid = session.claims.sub;

  const { data: profil } = await supabase.from("utilisateurs").select("photo").eq("id", uid).single();

  // Un nouveau nom à chaque fois : le navigateur n'affiche pas l'ancienne image.
  const chemin = `${uid}/${crypto.randomUUID()}.${extension}`;
  const { error: erreurDepot } = await supabase.storage
    .from("avatars")
    .upload(chemin, fichier, { contentType: fichier.type });
  if (erreurDepot) return { erreur: "La photo n'a pas pu être envoyée. Réessayez." };

  const { error } = await supabase.from("utilisateurs").update({ photo: chemin }).eq("id", uid);
  if (error) {
    await supabase.storage.from("avatars").remove([chemin]);
    return { erreur: "La photo n'a pas pu être enregistrée. Réessayez." };
  }
  if (profil?.photo) await supabase.storage.from("avatars").remove([profil.photo]);

  refresh(); // met à jour l'avatar dans la barre du haut
  return { info: "Photo enregistrée." };
}

// Retirer sa photo : l'initiale du nom revient.
export async function retirerPhoto(): Promise<EtatCompte> {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");
  const uid = session.claims.sub;

  const { data: profil } = await supabase.from("utilisateurs").select("photo").eq("id", uid).single();
  if (!profil?.photo) return {};

  const { error } = await supabase.from("utilisateurs").update({ photo: null }).eq("id", uid);
  if (error) return { erreur: "La photo n'a pas pu être retirée. Réessayez." };
  await supabase.storage.from("avatars").remove([profil.photo]);

  refresh();
  return { info: "Photo retirée." };
}
