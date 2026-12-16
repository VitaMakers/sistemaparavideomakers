import { urlMidia } from "@/lib/midia";

export type Midia = {
  id: string;
  project_id: string;
  nome_arquivo: string;
  tipo: "image" | "video";
  chave_original: string;
  chave_preview: string | null;
  chave_thumb: string | null;
  pasta_id: string | null;
  tamanho_bytes: number;
  excluido_em: string | null;
};

export type Pasta = { id: string; nome: string };

export type Estilo = {
  capa?: "cheia" | "lado" | "classica" | "simples";
  grade?: "mosaico" | "quadrada" | "compacta";
  fundo?: "claro" | "escuro";
  titulo_tam?: "pequeno" | "medio" | "grande";
  espacamento?: "pequeno" | "medio" | "grande";
  // Ajustes extras guardados no mesmo JSON (sem precisar de colunas novas).
  mostrar_compartilhar?: boolean;
  mostrar_cartao?: boolean;
  mostrar_nome_capa?: boolean;
  nome_favoritos?: string | null;
  data_ensaio?: string | null;
  email_cliente?: string | null;
  comentarios?: boolean;
  pedir_telefone?: boolean;
  pedir_infos?: boolean;
  avaliacao_msg?: string | null;
  avaliacao_pos_download?: boolean;
};

export type Galeria = {
  id: string;
  slug: string;
  publicada: boolean;
  tipo: "entrega" | "selecao" | "venda";
  tem_senha: boolean;
  download_liberado: boolean;
  marca_dagua: boolean;
  expira_em: string | null;
  mensagem: string | null;
  limite_selecao: number | null;
  preco_foto_centavos: number | null;
  capa_asset_id: string | null;
  estilo: Estilo;
  no_portfolio: boolean;
  pedir_email: boolean;
  avaliacoes_ativas: boolean;
  musica_url: string | null;
  visualizacoes: number;
};

export type Visitante = {
  visitante: string | null;
  nome: string | null;
  email: string | null;
  whatsapp: string | null;
  infos: string | null;
  enviada_em: string | null;
};

export type Escolha = {
  id: string;
  visitante: string | null;
  comentario: string | null;
  nome_arquivo: string;
  mini: string;
  video: boolean;
};

// Endereço da versão pequena de uma mídia, para as grades do painel.
export function miniatura(m: {
  chave_thumb: string | null;
  chave_preview: string | null;
  chave_original: string;
}): string {
  return urlMidia(m.chave_thumb ?? m.chave_preview ?? m.chave_original);
}

export const COLUNAS_MIDIA =
  "id, project_id, nome_arquivo, tipo, chave_original, chave_preview, chave_thumb, pasta_id, tamanho_bytes, excluido_em";
