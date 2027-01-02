import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { seDeconnecter } from "../connexion/actions";
import { couleursStatut, formaterDate, libellesStatut, libellesType } from "@/lib/libelles";
import { adressePhoto } from "@/lib/photo";
import { FormulaireMotDePasse, FormulaireNom, FormulairePhoto } from "./formulaires";

export default function PageMonCompte({ searchParams }: PageProps<"/mon-compte">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-semibold text-zinc-900">Mon compte</h1>
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <Compte searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

const carte = "mt-6 scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm";
const titre = "text-lg font-semibold text-zinc-900";

async function Compte({ searchParams }: { searchParams: PageProps<"/mon-compte">["searchParams"] }) {
  const { ok } = await searchParams;
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  const [{ data: profil }, { data: documents }, { count: nbConversations }] = await Promise.all([
    supabase.from("utilisateurs").select("nom, email, role, photo").eq("id", session.claims.sub).single(),
    supabase
      .from("documents")
      .select("id, titre, type, statut, cree_le")
      .eq("id_utilisateur", session.claims.sub)
      .order("cree_le", { ascending: false }),
    supabase.from("conversations").select("id", { count: "exact", head: true }),
  ]);

  return (
    <>
      {ok === "mot-de-passe" && (
        <p role="status" className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          ✓ Votre nouveau mot de passe est enregistré.
        </p>
      )}

      {/* Mes informations */}
      <section id="informations" className={carte}>
        <h2 className={titre}>Mes informations</h2>
        <div className="mt-4">
          <FormulairePhoto
            key={profil?.photo ?? "sans-photo"}
            nom={profil?.nom ?? ""}
            photo={adressePhoto(supabase, profil?.photo)}
          />
        </div>
        <div className="mt-5">
          <FormulaireNom nom={profil?.nom ?? ""} />
        </div>
        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-zinc-400">E-mail</dt>
          <dd className="text-zinc-700">{profil?.email ?? session.claims.email}</dd>
          <dt className="text-zinc-400">Rôle</dt>
          <dd className="text-zinc-700">{profil?.role === "admin" ? "Administrateur (référent)" : "Membre"}</dd>
          <dt className="text-zinc-400">Activité</dt>
          <dd className="text-zinc-700">
            {documents?.length ?? 0} document{(documents?.length ?? 0) > 1 ? "s" : ""} publié
            {(documents?.length ?? 0) > 1 ? "s" : ""} ·{" "}
            <Link href="/assistant" className="text-indigo-600 hover:underline">
              {nbConversations ?? 0} conversation{(nbConversations ?? 0) > 1 ? "s" : ""}
            </Link>
          </dd>
        </dl>
      </section>

      {/* Mot de passe */}
      <section id="mot-de-passe" className={carte}>
        <h2 className={titre}>Changer mon mot de passe</h2>
        <div className="mt-4">
          <FormulaireMotDePasse />
        </div>
      </section>

      {/* Mes documents */}
      <section id="documents" className={carte}>
        <h2 className={titre}>Mes documents</h2>
        {!documents?.length ? (
          <p className="mt-3 text-sm text-zinc-500">
            Vous n&apos;avez pas encore publié de document.{" "}
            <Link href="/documents/nouveau" className="text-indigo-600 hover:underline">
              Ajouter un document
            </Link>
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-100">
            {documents.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/documents/${doc.id}`}
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-zinc-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-zinc-800">{doc.titre}</span>
                    <span className="text-xs text-zinc-400">
                      {libellesType[doc.type] ?? doc.type} · {formaterDate(doc.cree_le)}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${couleursStatut[doc.statut] ?? ""}`}
                  >
                    {libellesStatut[doc.statut] ?? doc.statut}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={seDeconnecter} className="mt-6">
        <button
          type="submit"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Se déconnecter
        </button>
      </form>
    </>
  );
}
