import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { FormulaireDocument } from "../../nouveau/formulaire";
import { modifierDocument } from "../../actions";

export default function PageModifierDocument({ params }: PageProps<"/documents/[id]/modifier">) {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Suspense fallback={<p className="mt-8 text-zinc-500">Chargement…</p>}>
          <Modifier params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Modifier({ params }: { params: PageProps<"/documents/[id]/modifier">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) redirect("/connexion");

  const [{ data: doc }, { data: profil }, { data: tags }] = await Promise.all([
    supabase
      .from("documents")
      .select("titre, type, client, secteur, contenu, statut, fichier_url, id_utilisateur, documents_tags(id_tag)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("utilisateurs").select("role").eq("id", session.claims.sub).single(),
    supabase.from("tags").select("id, nom").order("nom"),
  ]);
  if (!doc) notFound();

  // Seuls l'auteur et l'administrateur peuvent modifier.
  const estAdmin = profil?.role === "admin";
  if (!estAdmin && doc.id_utilisateur !== session.claims.sub) redirect(`/documents/${id}`);

  const avertissement =
    !estAdmin && doc.statut === "verifie"
      ? "Ce document est vérifié. En enregistrant vos modifications, il repassera en « Non vérifié » jusqu'à ce qu'un référent le vérifie à nouveau."
      : undefined;

  return (
    <>
      <Link href={`/documents/${id}`} className="text-sm text-zinc-500 hover:text-zinc-700">
        ← Retour au document
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-zinc-900">Modifier le document</h1>
      <FormulaireDocument
        tags={tags ?? []}
        action={modifierDocument}
        avertissement={avertissement}
        valeurs={{
          id,
          titre: doc.titre,
          type: doc.type,
          client: doc.client,
          secteur: doc.secteur,
          contenu: doc.contenu,
          idsTags: (doc.documents_tags as { id_tag: string }[]).map((t) => t.id_tag),
          aUnFichier: Boolean(doc.fichier_url),
        }}
      />
    </>
  );
}
