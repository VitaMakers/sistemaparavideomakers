"use server";

import { estudioAtual } from "@/lib/estudio";
import { limparDominio, dominioValido, dominioProibido } from "@/lib/dominio";
import {
  adicionarDominioVercel,
  removerDominioVercel,
  estadoDominioVercel,
  vercelLigada,
  type EstadoVercel,
} from "@/lib/vercel";

export type RespostaDominio = {
  ok: boolean;
  erro?: string;
  dominio?: string | null;
  verificado?: boolean;
  vercel?: EstadoVercel;
};

// Salva o domínio do estúdio e tenta ligá-lo na Vercel.
export async function salvarDominio(bruto: string): Promise<RespostaDominio> {
  const { supabase, estudio } = await estudioAtual();
  const dominio = limparDominio(bruto);

  if (!dominioValido(dominio)) {
    return { ok: false, erro: "Esse endereço não parece um domínio válido. Exemplo: www.seuestudio.com.br" };
  }
  if (dominioProibido(dominio)) {
    return { ok: false, erro: "Esse domínio é do próprio sistema. Use um domínio seu." };
  }

  // Alguém já usa esse domínio?
  const { data: existe } = await supabase
    .from("tenants")
    .select("id")
    .ilike("dominio", dominio)
    .neq("id", estudio.id)
    .maybeSingle();
  if (existe) return { ok: false, erro: "Esse domínio já está em uso por outra conta." };

  const { error } = await supabase
    .from("tenants")
    .update({ dominio, dominio_verificado: false, dominio_em: new Date().toISOString() })
    .eq("id", estudio.id);
  if (error) {
    if (error.code === "23505") return { ok: false, erro: "Esse domínio já está em uso por outra conta." };
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }

  // Liga na Vercel (quando há token). Sem token, segue mesmo assim.
  const r = await adicionarDominioVercel(dominio);
  const vercel = await estadoDominioVercel(dominio);
  if (vercel.verificado && !error) {
    await supabase.from("tenants").update({ dominio_verificado: true }).eq("id", estudio.id);
  }
  return { ok: true, dominio, verificado: vercel.verificado, vercel, erro: r.erro === "em_uso" ? "em_uso_vercel" : undefined };
}

// Confere o estado do domínio na Vercel e atualiza o "verificado".
export async function conferirDominio(): Promise<RespostaDominio> {
  const { supabase, estudio } = await estudioAtual();
  if (!estudio.dominio) return { ok: false, erro: "Nenhum domínio cadastrado." };

  const vercel = await estadoDominioVercel(estudio.dominio);
  const verificado = vercel.verificado;
  await supabase.from("tenants").update({ dominio_verificado: verificado }).eq("id", estudio.id);
  return { ok: true, dominio: estudio.dominio, verificado, vercel };
}

// Remove o domínio próprio.
export async function removerDominio(): Promise<RespostaDominio> {
  const { supabase, estudio } = await estudioAtual();
  if (estudio.dominio) await removerDominioVercel(estudio.dominio);
  const { error } = await supabase
    .from("tenants")
    .update({ dominio: null, dominio_verificado: false, dominio_em: null })
    .eq("id", estudio.id);
  if (error) return { ok: false, erro: "Não foi possível remover. Tente de novo." };
  return { ok: true, dominio: null, verificado: false };
}

// Informa à tela se a ligação automática com a Vercel está disponível.
export async function vercelDisponivel(): Promise<boolean> {
  await estudioAtual();
  return vercelLigada();
}
