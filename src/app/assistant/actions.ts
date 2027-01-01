"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { repondre } from "@/lib/ia/assistant";
import type { Tour } from "@/lib/ia/gemini";

export type EtatQuestion = { erreur?: string };

const MESSAGES_DE_CONTEXTE = 6; // derniers messages rappelés à l'assistant

export async function poserQuestion(
  _etat: EtatQuestion,
  formData: FormData,
): Promise<EtatQuestion> {
  const question = String(formData.get("question") ?? "").trim();
  let idConversation = String(formData.get("id_conversation") ?? "") || null;

  if (!question) return { erreur: "Écrivez une question." };
  if (question.length > 1000) {
    return { erreur: "Question trop longue (1 000 caractères maximum)." };
  }

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  // Échanges précédents de la conversation, pour les questions de suivi.
  let historique: Tour[] = [];
  if (idConversation) {
    const { data: anciens } = await supabase
      .from("messages")
      .select("auteur, texte")
      .eq("id_conversation", idConversation)
      .order("cree_le", { ascending: false })
      .limit(MESSAGES_DE_CONTEXTE);
    historique = (anciens ?? []).reverse().map((m) => ({
      role: m.auteur === "ia" ? "model" : "user",
      texte: m.texte,
    }));
  }

  // D'abord la réponse : en cas d'échec, rien n'est enregistré.
  let reponse;
  try {
    reponse = await repondre(supabase, question, historique);
  } catch (erreur) {
    console.error("Assistant :", erreur);
    const message = String(erreur);
    return {
      erreur: message.includes("429")
        ? "L'assistant est très sollicité. Réessayez dans une minute."
        : "L'assistant n'a pas pu répondre. Réessayez dans un instant.",
    };
  }

  if (!idConversation) {
    const titre = question.length > 80 ? `${question.slice(0, 77)}…` : question;
    const { data: conversation, error } = await supabase
      .from("conversations")
      .insert({ titre, id_utilisateur: session.claims.sub })
      .select("id")
      .single();
    if (error || !conversation) return { erreur: "Impossible d'enregistrer la conversation." };
    idConversation = conversation.id as string;
  }

  const { error: erreurQuestion } = await supabase
    .from("messages")
    .insert({ id_conversation: idConversation, auteur: "utilisateur", texte: question });
  if (erreurQuestion) return { erreur: "Impossible d'enregistrer la question." };

  const { data: messageIa, error: erreurReponse } = await supabase
    .from("messages")
    .insert({ id_conversation: idConversation, auteur: "ia", texte: reponse.texte })
    .select("id")
    .single();
  if (erreurReponse || !messageIa) return { erreur: "Impossible d'enregistrer la réponse." };

  if (reponse.sources.length > 0) {
    await supabase.from("messages_sources").insert(
      reponse.sources.map((id_morceau) => ({ id_message: messageIa.id, id_morceau })),
    );
  }

  redirect(`/assistant/${idConversation}`);
}
