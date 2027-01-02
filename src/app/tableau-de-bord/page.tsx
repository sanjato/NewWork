import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { PreparerDocuments } from "./preparer-documents";
import { documentsSansPassages } from "@/lib/ia/indexation";
import { dateCourte } from "../assistant/liste-conversations";

// Page provisoire : le vrai tableau de bord viendra plus tard.
export default function TableauDeBord() {
  return (
    <>
      <EnTete />
      <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <Suspense fallback={<p className="text-zinc-500">Chargement…</p>}>
            <Bonjour />
          </Suspense>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/documents"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Voir les documents
            </Link>
            <Link
              href="/documents/nouveau"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              + Ajouter un document
            </Link>
          </div>
          <Suspense fallback={null}>
            <DernieresConversations />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// Lit l'utilisateur connecté (cookies), donc s'affiche dans le <Suspense>.
async function Bonjour() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/connexion");

  const { data: profil } = await supabase
    .from("utilisateurs")
    .select("nom, role")
    .eq("id", data.claims.sub)
    .single();

  return (
    <>
      <h1 className="text-2xl font-semibold text-zinc-900">
        Bonjour {profil?.nom ?? data.claims.email} 👋
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        Vous êtes connecté à NexaMind
        {profil?.role === "admin" ? " (administrateur)" : ""}.
      </p>
      {profil?.role === "admin" && <AVerifier />}
      {profil?.role === "admin" && (
        <PreparerDocuments nbAPreparer={(await documentsSansPassages(supabase)).length} />
      )}
    </>
  );
}

// Les 3 conversations les plus récentes de la personne connectée.
async function DernieresConversations() {
  const supabase = await createClient();
  const { data: conversations } = await supabase
    .from("conversations")
    .select("id, titre, cree_le")
    .order("cree_le", { ascending: false })
    .limit(3);

  return (
    <div className="mt-6 border-t border-zinc-100 pt-6 text-left">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium text-zinc-700">Vos dernières conversations</p>
        <Link href="/assistant" className="text-xs text-indigo-600 hover:underline">
          Poser une question
        </Link>
      </div>
      {!conversations?.length ? (
        <p className="mt-2 text-sm text-zinc-500">
          Aucune conversation pour le moment.
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                href={`/assistant/${c.id}`}
                className="flex items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-50"
              >
                <span className="truncate text-zinc-700">{c.titre}</span>
                <span className="shrink-0 text-xs text-zinc-400">{dateCourte(c.cree_le)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Nombre de documents en attente de vérification (administrateur).
async function AVerifier() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("statut", "non_verifie");

  if (!count) {
    return <p className="mt-4 text-sm text-green-700">Tous les documents sont vérifiés.</p>;
  }
  return (
    <Link
      href="/documents?statut=non_verifie"
      className="mt-4 inline-block rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
    >
      {count} document{count > 1 ? "s" : ""} à vérifier →
    </Link>
  );
}
