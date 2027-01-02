import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Téléchargement du fichier original (PDF ou Word) d'un document.
// Le stockage est privé : on crée un lien temporaire valable 60 secondes.
export async function GET(request: NextRequest, { params }: RouteContext<"/documents/[id]/fichier">) {
  const { id } = await params;
  const retour = new URL(`/documents/${id}`, request.nextUrl.origin);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(new URL("/documents", retour));

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("titre, fichier_url")
    .eq("id", id)
    .maybeSingle();
  if (!doc?.fichier_url) return NextResponse.redirect(retour);

  const extension = doc.fichier_url.split(".").pop();
  const nom = `${doc.titre.replace(/[\\/:*?"<>|]/g, "-")}.${extension}`;
  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.fichier_url, 60, { download: nom });
  if (error || !data) return NextResponse.redirect(retour);

  return NextResponse.redirect(data.signedUrl);
}
