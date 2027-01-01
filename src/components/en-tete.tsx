import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { seDeconnecter } from "@/app/connexion/actions";

// Barre en haut de chaque page de l'application.
export function EnTete() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
        <Link href="/tableau-de-bord" className="text-lg font-semibold text-zinc-900">
          Nexa<span className="text-indigo-600">Mind</span>
        </Link>
        <nav className="flex gap-4 text-sm font-medium text-zinc-600">
          <Link href="/tableau-de-bord" className="hover:text-zinc-900">
            Tableau de bord
          </Link>
          <Link href="/documents" className="hover:text-zinc-900">
            Documents
          </Link>
          <Link href="/assistant" className="hover:text-zinc-900">
            Assistant
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {/* Le nom vient des cookies de connexion : il s'affiche à part. */}
          <Suspense fallback={null}>
            <NomUtilisateur />
          </Suspense>
          <form action={seDeconnecter}>
            <button
              type="submit"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Se déconnecter
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

async function NomUtilisateur() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;

  const { data: profil } = await supabase
    .from("utilisateurs")
    .select("nom")
    .eq("id", data.claims.sub)
    .single();

  return <span className="text-zinc-600">{profil?.nom ?? data.claims.email}</span>;
}
