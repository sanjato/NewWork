import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Reçoit le clic sur le lien d'un e-mail (confirmation du compte ou
// mot de passe oublié) et connecte la personne.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Page où aller ensuite : seulement une adresse du site (commence par un seul « / »).
  const demande = searchParams.get("suivant") ?? "";
  const suivant = /^\/(?!\/)/.test(demande) ? demande : "/tableau-de-bord";

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  }

  return NextResponse.redirect(
    new URL(ok ? suivant : "/connexion?erreur=lien", origin),
  );
}
