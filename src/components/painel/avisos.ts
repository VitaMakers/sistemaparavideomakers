// Tipos de aviso do sininho e a leitura das preferências do estúdio.

export type Aviso = {
  id: string;
  tipo: string;
  texto: string;
  link: string | null;
  lida: boolean;
  criado_em: string;
};

export const TIPOS_AVISO = ["selecao", "pedido", "avaliacao", "mensagem"] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];

export const NOME_AVISO: Record<TipoAviso, { titulo: string; descricao: string }> = {
  selecao: {
    titulo: "Favoritas enviadas",
    descricao: "Quando um cliente termina de escolher as fotos favoritas de uma galeria.",
  },
  pedido: {
    titulo: "Pedidos novos",
    descricao: "Quando alguém faz um pedido na loja ou compra fotos de uma galeria.",
  },
  avaliacao: {
    titulo: "Avaliações",
    descricao: "Quando um cliente deixa uma avaliação para você aprovar.",
  },
  mensagem: {
    titulo: "Mensagens do site",
    descricao: "Quando alguém escreve pelo formulário de contato do seu site.",
  },
};

// Tudo vem ligado; só fica de fora o que foi desligado de propósito.
export function tiposLigados(prefs: Record<string, unknown> | null | undefined): TipoAviso[] {
  return TIPOS_AVISO.filter((t) => prefs?.[t] !== false);
}

// "há 5 min", "há 3 h", "ontem", ou a data.
export function haQuanto(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "ontem";
  if (d < 7) return `há ${d} dias`;
  return new Date(iso).toLocaleDateString("pt-BR");
}
