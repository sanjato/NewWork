"use client";

import type { ComponentProps } from "react";

// Menu de filtre : la recherche part dès qu'on choisit une valeur,
// sans avoir à cliquer sur « Rechercher ».
// Le chevron est dessiné à la main pour pouvoir l'écarter du bord.
export function FiltreMenu({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <select
      {...props}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={`appearance-none rounded-lg border border-zinc-300 bg-white bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat py-2 pl-3 pr-10 text-sm text-zinc-700 ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%2371717a'%3E%3Cpath fill-rule='evenodd' d='M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z' clip-rule='evenodd'/%3E%3C/svg%3E\")",
      }}
    />
  );
}
