"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { seDeconnecter } from "@/app/connexion/actions";
import { Avatar } from "./avatar";

// Menu « Mon compte » : s'ouvre au clic sur l'avatar, se ferme en cliquant
// à côté ou avec la touche Échap.
export function MenuCompte({ nom, email, photo }: { nom: string; email: string; photo: string | null }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const clicAcote = (e: MouseEvent) => {
      if (!zone.current?.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", clicAcote);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("mousedown", clicAcote);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);

  const lien = "block px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50";
  const fermer = () => setOuvert(false);

  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        onClick={() => setOuvert(!ouvert)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        <Avatar nom={nom} photo={photo} />
        {nom}
        <span aria-hidden="true" className={`text-xs text-zinc-400 transition ${ouvert ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>

      {ouvert && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg"
        >
          <div className="border-b border-zinc-100 px-4 py-3">
            <p className="truncate text-sm font-medium text-zinc-900">{nom}</p>
            <p className="truncate text-xs text-zinc-500">{email}</p>
          </div>
          <div className="py-1">
            <Link href="/mon-compte#informations" onClick={fermer} className={lien} role="menuitem">
              Mes informations
            </Link>
            <Link href="/mon-compte#mot-de-passe" onClick={fermer} className={lien} role="menuitem">
              Changer mon mot de passe
            </Link>
            <Link href="/mon-compte#documents" onClick={fermer} className={lien} role="menuitem">
              Mes documents
            </Link>
          </div>
          <form action={seDeconnecter} className="border-t border-zinc-100 py-1">
            <button type="submit" role="menuitem" className={`${lien} w-full text-left text-red-600`}>
              Se déconnecter
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
