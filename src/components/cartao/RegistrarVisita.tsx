"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Conta a visita uma vez por sessão do navegador.
export default function RegistrarVisita({ tipo, slug, refe }: { tipo: string; slug: string; refe?: string }) {
  useEffect(() => {
    const marca = `tona-visita:${tipo}:${slug}:${refe ?? ""}`;
    try {
      if (sessionStorage.getItem(marca)) return;
      sessionStorage.setItem(marca, "1");
    } catch {
      // sem armazenamento da sessão: conta mesmo assim
    }
    const supabase = createClient();
    supabase.rpc("registrar_visita", { p_tipo: tipo, p_slug: slug, p_ref: refe ?? null }).then(() => {});
  }, [tipo, slug, refe]);
  return null;
}
