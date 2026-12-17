import { notFound } from "next/navigation";
import { estudioAtual } from "@/lib/estudio";
import ProjetoCabecalho from "@/components/projeto/ProjetoCabecalho";
import ProjetoAbas from "@/components/projeto/ProjetoAbas";
import AjustesGaleria from "@/components/projeto/AjustesGaleria";
import DesignGaleria from "@/components/projeto/DesignGaleria";
import Midias from "@/components/projeto/Midias";
import Favoritas from "@/components/projeto/Favoritas";
import {
  COLUNAS_MIDIA,
  miniatura,
  type Escolha,
  type Galeria,
  type Midia,
  type Pasta,
  type Visitante,
} from "@/components/projeto/tipos";

type AssetDaEscolha = {
  nome_arquivo: string;
  tipo: string;
  chave_thumb: string | null;
  chave_preview: string | null;
  chave_original: string;
};

export default async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, estudio } = await estudioAtual();

  const { data: projeto } = await supabase
    .from("projects")
    .select("id, titulo, tipo, cliente_nome, criado_em, arquivado")
    .eq("id", id)
    .maybeSingle();
  if (!projeto) notFound();

  const { data: g } = await supabase
    .from("galleries")
    .select(
      "id, slug, publicada, tipo, senha_hash, download_liberado, marca_dagua, expira_em, mensagem, limite_selecao, preco_foto_centavos, capa_asset_id, estilo, no_portfolio, pedir_email, avaliacoes_ativas, musica_url, visualizacoes",
    )
    .eq("project_id", id)
    .maybeSingle();

  // A senha guardada nunca sai do servidor: a tela só sabe se existe ou não.
  let galeria: Galeria | null = null;
  if (g) {
    const { senha_hash, ...resto } = g as Record<string, unknown> & { senha_hash: string | null };
    galeria = { ...(resto as unknown as Omit<Galeria, "tem_senha">), tem_senha: !!senha_hash };
    galeria.estilo = galeria.estilo ?? {};
  }

  const { data: pastasData } = await supabase
    .from("pastas")
    .select("id, nome")
    .eq("project_id", id)
    .order("ordem")
    .order("criado_em");
  const pastas = (pastasData ?? []) as Pasta[];

  const midias: Midia[] = [];
  for (let de = 0; ; de += 1000) {
    const { data } = await supabase
      .from("assets")
      .select(COLUNAS_MIDIA)
      .eq("project_id", id)
      .is("excluido_em", null)
      .order("ordem")
      .order("id")
      .range(de, de + 999);
    const lote = (data ?? []) as Midia[];
    midias.push(...lote);
    if (lote.length < 1000) break;
  }

  let visitantes: Visitante[] = [];
  const escolhas: Escolha[] = [];
  if (galeria) {
    const { data: vs } = await supabase
      .from("gallery_clients")
      .select("visitante, nome, email, whatsapp, infos, enviada_em")
      .eq("gallery_id", galeria.id)
      .order("criado_em");
    visitantes = (vs ?? []) as Visitante[];

    const { data: ss } = await supabase
      .from("selections")
      .select(
        "id, visitante, comentario, assets(nome_arquivo, tipo, chave_thumb, chave_preview, chave_original)",
      )
      .eq("gallery_id", galeria.id)
      .order("criado_em")
      .range(0, 4999);
    for (const s of (ss ?? []) as unknown as {
      id: string;
      visitante: string | null;
      comentario: string | null;
      assets: AssetDaEscolha | AssetDaEscolha[] | null;
    }[]) {
      const a = Array.isArray(s.assets) ? s.assets[0] : s.assets;
      if (!a) continue;
      escolhas.push({
        id: s.id,
        visitante: s.visitante,
        comentario: s.comentario,
        nome_arquivo: a.nome_arquivo,
        mini: miniatura(a),
        video: a.tipo === "video",
      });
    }
  }

  const capa =
    (galeria?.capa_asset_id && midias.find((m) => m.id === galeria.capa_asset_id)) || null;

  const thumbs = midias
    .filter((m) => m.tipo === "image")
    .slice(0, 8)
    .map((m) => miniatura(m));

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <ProjetoCabecalho
        tenantId={estudio.id}
        projeto={projeto}
        galeria={galeria}
        totalMidias={midias.length}
      />
      <ProjetoAbas
        favoritosCount={escolhas.length}
        galeria={
          <Midias
            tenantId={estudio.id}
            projectId={projeto.id}
            midias={midias}
            pastas={pastas}
            capaId={galeria?.capa_asset_id ?? null}
          />
        }
        favoritos={
          <Favoritas
            titulo={projeto.titulo}
            tipoGaleria={galeria?.tipo ?? "entrega"}
            visitantes={visitantes}
            escolhas={escolhas}
          />
        }
        config={
          <AjustesGaleria
            tenantId={estudio.id}
            projectId={projeto.id}
            galeria={galeria}
            temPix={!!estudio.pix_chave}
          />
        }
        design={
          <DesignGaleria
            tenantId={estudio.id}
            projectId={projeto.id}
            galeria={galeria}
            capa={capa}
            estudio={estudio.nome}
            titulo={projeto.titulo}
            cliente={projeto.cliente_nome}
            thumbs={thumbs}
            videos={midias.filter((m) => m.tipo === "video")}
          />
        }
      />
    </div>
  );
}
