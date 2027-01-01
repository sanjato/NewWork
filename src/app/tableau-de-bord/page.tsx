import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { PreparerDocuments } from "./preparer-documents";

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
      {profil?.role === "admin" && <PreparerDocuments />}
    </>
  );
}
