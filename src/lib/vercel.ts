import "server-only";

// Conversa com a Vercel para ligar o domínio do estúdio ao projeto.
// Só funciona quando existe um token (VERCEL_TOKEN). Sem ele, o estúdio
// precisa adicionar o domínio na conta da Vercel à mão — o resto do
// sistema (roteamento, tela, instruções de DNS) funciona do mesmo jeito.

const TOKEN = process.env.VERCEL_TOKEN ?? "";
const PROJETO = process.env.VERCEL_PROJECT_ID ?? "prj_jqAHNsXwKTaQvQimGK2bYffBXraI";
const TIME = process.env.VERCEL_TEAM_ID ?? "team_9iLUGimEpcrZ7qtm1yHstzOC";

export function vercelLigada(): boolean {
  return TOKEN.length > 0;
}

function q(extra = ""): string {
  const base = TIME ? `teamId=${TIME}` : "";
  return base || extra ? `?${[base, extra].filter(Boolean).join("&")}` : "";
}

async function chamar(
  caminho: string,
  opcoes: { metodo?: string; corpo?: unknown } = {},
): Promise<{ ok: boolean; dados: Record<string, unknown>; status: number }> {
  const r = await fetch(`https://api.vercel.com${caminho}`, {
    method: opcoes.metodo ?? "GET",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      ...(opcoes.corpo ? { "Content-Type": "application/json" } : {}),
    },
    body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
    cache: "no-store",
  });
  let dados: Record<string, unknown> = {};
  try {
    dados = (await r.json()) as Record<string, unknown>;
  } catch {
    /* resposta sem corpo */
  }
  return { ok: r.ok, dados, status: r.status };
}

// Liga o domínio ao projeto na Vercel. Idempotente: "já existe" conta como sucesso.
export async function adicionarDominioVercel(dominio: string): Promise<{ ok: boolean; erro?: string }> {
  if (!vercelLigada()) return { ok: false, erro: "sem_token" };
  const r = await chamar(`/v10/projects/${PROJETO}/domains${q()}`, {
    metodo: "POST",
    corpo: { name: dominio },
  });
  if (r.ok) return { ok: true };
  const erro = (r.dados.error as { code?: string } | undefined)?.code ?? "";
  if (erro === "domain_already_in_use" || erro === "domain_taken") return { ok: false, erro: "em_uso" };
  if (r.status === 409) return { ok: true }; // já estava no projeto
  return { ok: false, erro: erro || `erro_${r.status}` };
}

export async function removerDominioVercel(dominio: string): Promise<void> {
  if (!vercelLigada()) return;
  await chamar(`/v9/projects/${PROJETO}/domains/${encodeURIComponent(dominio)}${q()}`, { metodo: "DELETE" });
}

export type EstadoVercel = {
  ligada: boolean;
  noProjeto: boolean;
  verificado: boolean;
  apontado: boolean;
};

// Como está o domínio na Vercel: está no projeto? O DNS já aponta certo?
export async function estadoDominioVercel(dominio: string): Promise<EstadoVercel> {
  if (!vercelLigada()) return { ligada: false, noProjeto: false, verificado: false, apontado: false };
  const noProjeto = await chamar(`/v9/projects/${PROJETO}/domains/${encodeURIComponent(dominio)}${q()}`);
  if (!noProjeto.ok) return { ligada: true, noProjeto: false, verificado: false, apontado: false };
  const verificado = noProjeto.dados.verified === true;
  const cfg = await chamar(`/v6/domains/${encodeURIComponent(dominio)}/config${q()}`);
  // misconfigured = true quer dizer que o DNS ainda não aponta para a Vercel.
  const apontado = cfg.ok && cfg.dados.misconfigured !== true;
  return { ligada: true, noProjeto: true, verificado, apontado };
}
