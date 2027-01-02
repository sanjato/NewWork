import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnTete } from "@/components/en-tete";
import { createClient } from "@/lib/supabase/server";
import { FormulaireQuestion } from "../formulaire-question";
import { ListeConversations } from "../liste-conversations";

export default function PageConversation({ params }: PageProps<"/assistant/[id]">) {
  return (
    <>
      <EnTete />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:flex-row">
        <aside className="md:w-64 md:shrink-0">
          <Suspense fallback={null}>
            <ListeConversations idActif={params.then((p) => p.id)} />
          </Suspense>
        </aside>
        <main className="min-w-0 max-w-3xl flex-1">
          <Suspense fallback={<p className="text-zinc-500">Chargement…</p>}>
            <Conversation params={params} />
          </Suspense>
        </main>
      </div>
    </>
  );
}

type Source = {
  modifie: boolean; // le document a été modifié depuis cette réponse
  titre: string;
  statut: string;
  idDocument: string;
};

type LigneSource = {
  id_message: string;
  morceaux: {
    id: string;
    actif: boolean;
    documents: { id: string; titre: string; statut: string } | { id: string; titre: string; statut: string }[] | null;
  } | null;
};

async function Conversation({ params }: { params: PageProps<"/assistant/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  // Les règles d'accès ne montrent que ses propres conversations.
  const { data: conversation } = await supabase
    .from("conversations")
    .select("titre")
    .eq("id", id)
    .maybeSingle();
  if (!conversation) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, auteur, texte")
    .eq("id_conversation", id)
    .order("cree_le", { ascending: true });

  const idsIa = (messages ?? []).filter((m) => m.auteur === "ia").map((m) => m.id);
  const { data: lignes } = idsIa.length
    ? await supabase
        .from("messages_sources")
        .select("id_message, morceaux(id, actif, documents(id, titre, statut))")
        .in("id_message", idsIa)
    : { data: [] };

  // Sources de chaque réponse : un document par numéro, triés par titre
  // (même ordre que les numéros [1], [2]… du texte).
  const sourcesParMessage = new Map<string, Source[]>();
  for (const ligne of (lignes ?? []) as unknown as LigneSource[]) {
    const doc = Array.isArray(ligne.morceaux?.documents)
      ? ligne.morceaux.documents[0]
      : ligne.morceaux?.documents;
    if (!doc) continue;
    const liste = sourcesParMessage.get(ligne.id_message) ?? [];
    const dejaLa = liste.find((s) => s.idDocument === doc.id);
    if (dejaLa) {
      dejaLa.modifie ||= !ligne.morceaux!.actif;
    } else {
      liste.push({
        titre: doc.titre,
        statut: doc.statut,
        idDocument: doc.id,
        modifie: !ligne.morceaux!.actif,
      });
    }
    sourcesParMessage.set(ligne.id_message, liste);
  }
  for (const liste of sourcesParMessage.values()) {
    liste.sort(
      (a, b) => a.titre.localeCompare(b.titre, "fr") || a.idDocument.localeCompare(b.idDocument),
    );
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-zinc-900">{conversation.titre}</h1>
      <div className="mt-6 space-y-6">
        {(messages ?? []).map((m) =>
          m.auteur === "utilisateur" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2.5 text-white">
                {m.texte}
              </p>
            </div>
          ) : (
            <Reponse key={m.id} texte={m.texte} sources={sourcesParMessage.get(m.id) ?? []} />
          ),
        )}
      </div>
      <FormulaireQuestion idConversation={id} />
    </>
  );
}

// Texte d'une ligne : **gras** et numéros de sources [1] en pastilles.
function Ligne({ texte, nbSources }: { texte: string; nbSources: number }) {
  return (
    <>
      {texte.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((bout, i) => {
        if (/^\*\*[^*]+\*\*$/.test(bout)) {
          return <strong key={i} className="font-semibold text-zinc-900">{bout.slice(2, -2)}</strong>;
        }
        if (/^\[\d+\]$/.test(bout)) {
          const numero = Number(bout.slice(1, -1));
          if (numero > nbSources) return null;
          return (
            <sup key={i} className="mx-0.5 rounded bg-indigo-50 px-1 text-xs font-medium text-indigo-700">
              {numero}
            </sup>
          );
        }
        return bout;
      })}
    </>
  );
}

// Réponse de l'assistant : paragraphes et listes à puces (« * » ou « - »).
function Reponse({ texte, sources }: { texte: string; sources: Source[] }) {
  const blocs: { puces: boolean; lignes: string[] }[] = [];
  for (const brute of texte.split("\n")) {
    const ligne = brute.trim();
    if (!ligne) continue;
    const puce = /^[*-]\s+/.test(ligne);
    const contenu = ligne.replace(/^[*-]\s+/, "");
    const dernier = blocs.at(-1);
    if (puce && dernier?.puces) dernier.lignes.push(contenu);
    else blocs.push({ puces: puce, lignes: [contenu] });
  }

  return (
    <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-zinc-200 bg-white px-4 py-3 shadow-sm">
      <div className="space-y-2 leading-7 text-zinc-800">
        {blocs.map((bloc, i) =>
          bloc.puces ? (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {bloc.lignes.map((l, j) => (
                <li key={j}><Ligne texte={l} nbSources={sources.length} /></li>
              ))}
            </ul>
          ) : (
            <p key={i}><Ligne texte={bloc.lignes[0]} nbSources={sources.length} /></p>
          ),
        )}
      </div>
      {sources.length > 0 && (
        <div className="mt-3 border-t border-zinc-100 pt-3">
          <p className="text-xs font-medium text-zinc-500">Sources</p>
          <ol className="mt-1 space-y-1 text-sm">
            {sources.map((s, i) => (
              <li key={s.idDocument} className="flex items-center gap-2">
                <span className="rounded bg-indigo-50 px-1 text-xs font-medium text-indigo-700">
                  {i + 1}
                </span>
                <Link href={`/documents/${s.idDocument}`} className="text-indigo-700 hover:underline">
                  {s.titre}
                </Link>
                {s.modifie && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 ring-1 ring-zinc-200">
                    Modifié depuis cette réponse
                  </span>
                )}
                {s.statut === "non_verifie" && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                    Non vérifié
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
