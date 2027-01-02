import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { MenuCompte } from "./menu-compte";
import { adressePhoto } from "@/lib/photo";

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
        <div className="ml-auto text-sm">
          {/* Le nom vient des cookies de connexion : il s'affiche à part. */}
          <Suspense fallback={null}>
            <NomUtilisateur />
          </Suspense>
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
    .select("nom, photo")
    .eq("id", data.claims.sub)
    .single();

  return (
    <MenuCompte
      nom={profil?.nom ?? data.claims.email ?? ""}
      email={data.claims.email ?? ""}
      photo={adressePhoto(supabase, profil?.photo)}
    />
  );
}
