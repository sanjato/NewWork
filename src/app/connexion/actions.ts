"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type EtatFormulaire = { erreur?: string; info?: string };

// Même règle que dans la base (fonction creer_utilisateur) :
// @nexaworks.fr, ou l'adresse de test (et ses variantes +quelquechose).
// L'adresse de test vient de .env.local, jamais du code.
function adresseAutorisee(email: string) {
  if (email.endsWith("@nexaworks.fr")) return true;

  const test = process.env.ADRESSE_TEST?.trim().toLowerCase();
  if (!test) return false;
  if (email === test) return true;

  const [nomTest, domaineTest] = test.split("@");
  const [nom, domaine] = email.split("@");
  return domaine === domaineTest && nom.startsWith(nomTest + "+");
}

function lireChamps(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    motDePasse: String(formData.get("mot_de_passe") ?? ""),
  };
}

export async function seConnecter(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { email, motDePasse } = lireChamps(formData);
  if (!email || !motDePasse) {
    return { erreur: "Remplissez l'e-mail et le mot de passe." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: motDePasse,
  });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        erreur:
          "Confirmez d'abord votre adresse : cliquez sur le lien reçu par e-mail.",
      };
    }
    if (error.code === "invalid_credentials") {
      return { erreur: "E-mail ou mot de passe incorrect." };
    }
    return { erreur: "Connexion impossible pour le moment. Réessayez." };
  }

  redirect("/tableau-de-bord");
}

export async function creerCompte(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { email, motDePasse } = lireChamps(formData);
  const nom = String(formData.get("nom") ?? "").trim();

  if (!nom || !email || !motDePasse) {
    return { erreur: "Remplissez tous les champs." };
  }
  if (!adresseAutorisee(email)) {
    return { erreur: "Inscription réservée aux adresses @nexaworks.fr." };
  }
  if (motDePasse.length < 8) {
    return { erreur: "Le mot de passe doit faire au moins 8 caractères." };
  }

  const origine = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
      data: { nom },
      emailRedirectTo: `${origine}/auth/confirm`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { erreur: "Un compte existe déjà avec cette adresse." };
    }
    if (error.code === "weak_password") {
      return { erreur: "Mot de passe trop faible : choisissez-en un plus long." };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { erreur: "Trop d'essais. Réessayez dans quelques minutes." };
    }
    // Refus venant de la base (règle @nexaworks.fr) ou autre problème.
    return {
      erreur:
        "Inscription refusée. Vérifiez que votre adresse est bien en @nexaworks.fr.",
    };
  }

  // Si Supabase ne demande pas de confirmation par e-mail, on est déjà connecté.
  if (data.session) redirect("/tableau-de-bord");

  return {
    info: "Compte créé ! Ouvrez l'e-mail reçu et cliquez sur le lien pour l'activer.",
  };
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}

// ---------------------------------------------------------------------
// Mot de passe oublié : envoi d'un lien par e-mail
// ---------------------------------------------------------------------
export async function demanderReinitialisation(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { erreur: "Indiquez votre adresse e-mail." };

  const origine = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origine}/auth/confirm?suivant=/nouveau-mot-de-passe`,
  });
  if (error?.code === "over_email_send_rate_limit") {
    return { erreur: "Trop d'essais. Réessayez dans quelques minutes." };
  }

  // Même message que l'adresse existe ou non : on ne révèle pas qui a un compte.
  return {
    info: "Si un compte existe avec cette adresse, un e-mail vient de vous être envoyé. Cliquez sur le lien qu'il contient pour choisir un nouveau mot de passe.",
  };
}

// ---------------------------------------------------------------------
// Nouveau mot de passe, après le clic sur le lien de l'e-mail
// ---------------------------------------------------------------------
export async function definirNouveauMotDePasse(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const nouveau = String(formData.get("nouveau") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (nouveau.length < 8) return { erreur: "Le mot de passe doit faire au moins 8 caractères." };
  if (nouveau !== confirmation) return { erreur: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: nouveau });
  if (error) return { erreur: messageMotDePasse(error.code) };

  redirect("/mon-compte?ok=mot-de-passe");
}

function messageMotDePasse(code: string | undefined) {
  if (code === "same_password") return "Le nouveau mot de passe doit être différent de l'ancien.";
  if (code === "weak_password") return "Mot de passe trop faible : choisissez-en un plus long.";
  return "Le mot de passe n'a pas pu être changé. Réessayez.";
}
