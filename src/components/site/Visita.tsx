"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Conta a visita ao site uma vez por sessão do navegador.
export default function Visita({ slug }: { slug: string }) {
  useEffect(() => {
    const chave = `tona:visita:site:${slug}`;
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, "1");
    } catch {
      // navegador sem armazenamento: conta mesmo assim
    }
    createClient().rpc("registrar_visita", { p_tipo: "site", p_slug: slug }).then(() => {}, () => {});
  }, [slug]);
  return null;
}
