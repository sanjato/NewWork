import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { seDeconnecter } from "../connexion/actions";

// Page provisoire : sert à vérifier que la connexion fonctionne.
export default function TableauDeBord() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <Suspense fallback={<p className="text-zinc-500">Chargement…</p>}>
          <Bonjour />
        </Suspense>
        <form action={seDeconnecter} className="mt-6">
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Se déconnecter
          </button>
        </form>
      </div>
    </main>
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
    </>
  );
}
