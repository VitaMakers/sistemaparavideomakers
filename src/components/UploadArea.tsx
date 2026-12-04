"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ItemStatus = "pendente" | "enviando" | "pronto" | "erro";
type Item = { id: string; nome: string; status: ItemStatus; erro?: string };

const ACEITOS = "image/*,video/*";
const SIMULTANEOS = 3;

function extensao(nome: string): string {
  const p = nome.lastIndexOf(".");
  return p >= 0 ? nome.slice(p + 1).toLowerCase() : "bin";
}

function reduzir(bmp: ImageBitmap, lado: number, qualidade: number): Promise<Blob | null> {
  const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * escala));
  const h = Math.max(1, Math.round(bmp.height * escala));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.imageSmoothingQuality = "high";
  // Fundo branco para imagens com transparência (PNG) não ficarem pretas no JPEG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((ok) => canvas.toBlob((b) => ok(b), "image/jpeg", qualidade));
}

// Gera, no navegador, a versão de visualização (2048px) e a miniatura (640px).
// Se algo falhar devolve o que conseguiu; o envio segue só com o original.
async function versoesMenores(file: File): Promise<{
  largura: number | null;
  altura: number | null;
  preview: Blob | null;
  thumb: Blob | null;
}> {
  try {
    const bmp = await createImageBitmap(file);
    const largura = bmp.width;
    const altura = bmp.height;
    let preview: Blob | null = null;
    let thumb: Blob | null = null;
    try {
      preview = await reduzir(bmp, 2048, 0.85);
      thumb = await reduzir(bmp, 640, 0.8);
    } catch {
      // segue sem as versões menores
    }
    bmp.close();
    return { largura, altura, preview, thumb };
  } catch {
    return { largura: null, altura: null, preview: null, thumb: null };
  }
}

export default function UploadArea({
  projectId,
  tenantId,
  pastaId,
}: {
  projectId: string;
  tenantId: string;
  pastaId?: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [itens, setItens] = useState<Item[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState({ feitos: 0, total: 0 });

  const patch = useCallback((id: string, p: Partial<Item>) => {
    setItens((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }, []);

  const enviarArquivos = useCallback(
    async (escolhidos: File[]) => {
      const files = escolhidos.filter(
        (f) => f.type.startsWith("image") || f.type.startsWith("video"),
      );
      if (!files.length) return;
      const supabase = createClient();

      const novos: Item[] = files.map((f) => ({
        id: crypto.randomUUID(),
        nome: f.name,
        status: "pendente",
      }));
      setItens((xs) => [...novos, ...xs]);
      setEnviando(true);
      setProgresso((p) =>
        p.feitos >= p.total
          ? { feitos: 0, total: files.length }
          : { feitos: p.feitos, total: p.total + files.length },
      );

      const base = Math.floor(Date.now() / 1000);
      const pasta = `${tenantId}/${projectId}`;

      const enviarUm = async (f: File, i: number) => {
        const item = novos[i];
        const ehVideo = f.type.startsWith("video");
        const caminho = `${pasta}/${item.id}.${extensao(f.name)}`;
        patch(item.id, { status: "enviando" });

        const { error: upErr } = await supabase.storage
          .from("media")
          .upload(caminho, f, { contentType: f.type || undefined, upsert: false });
        if (upErr) {
          patch(item.id, { status: "erro", erro: upErr.message });
          return;
        }

        let total = f.size;
        let chavePreview: string | null = null;
        let chaveThumb: string | null = null;
        let largura: number | null = null;
        let altura: number | null = null;

        if (!ehVideo) {
          const v = await versoesMenores(f);
          largura = v.largura;
          altura = v.altura;
          if (v.preview) {
            const c = `${pasta}/${item.id}_v.jpg`;
            const { error } = await supabase.storage
              .from("media")
              .upload(c, v.preview, { contentType: "image/jpeg", upsert: false });
            if (!error) {
              chavePreview = c;
              total += v.preview.size;
            }
          }
          if (v.thumb) {
            const c = `${pasta}/${item.id}_m.jpg`;
            const { error } = await supabase.storage
              .from("media")
              .upload(c, v.thumb, { contentType: "image/jpeg", upsert: false });
            if (!error) {
              chaveThumb = c;
              total += v.thumb.size;
            }
          }
        }

        const { error: insErr } = await supabase.from("assets").insert({
          id: item.id,
          project_id: projectId,
          tenant_id: tenantId,
          tipo: ehVideo ? "video" : "image",
          status: "ready",
          nome_arquivo: f.name,
          chave_original: caminho,
          chave_preview: chavePreview,
          chave_thumb: chaveThumb,
          // Soma do original com as versões menores: é o que este item ocupa de verdade.
          tamanho_bytes: total,
          largura,
          altura,
          pasta_id: pastaId ?? null,
          ordem: base + i,
        });

        if (insErr) {
          // Desfaz os arquivos órfãos no armazenamento.
          await supabase.storage
            .from("media")
            .remove([caminho, chavePreview, chaveThumb].filter((c): c is string => !!c));
          patch(item.id, { status: "erro", erro: insErr.message });
          return;
        }

        await supabase.rpc("bump_tenant_storage", { p_tenant: tenantId, p_delta: total });
        patch(item.id, { status: "pronto" });
      };

      let proximo = 0;
      const trabalhador = async () => {
        while (proximo < files.length) {
          const i = proximo++;
          try {
            await enviarUm(files[i], i);
          } catch (e) {
            patch(novos[i].id, {
              status: "erro",
              erro: e instanceof Error ? e.message : "Não foi possível enviar.",
            });
          }
          setProgresso((p) => ({ ...p, feitos: p.feitos + 1 }));
        }
      };
      await Promise.all(Array.from({ length: Math.min(SIMULTANEOS, files.length) }, trabalhador));

      setEnviando(false);
      router.refresh();
    },
    [patch, projectId, tenantId, pastaId, router],
  );

  const aoSelecionar = (fileList: FileList | null) => {
    if (!fileList) return;
    enviarArquivos(Array.from(fileList));
    if (inputRef.current) inputRef.current.value = "";
  };

  const erros = itens.filter((x) => x.status === "erro");
  const pct = progresso.total ? Math.round((progresso.feitos / progresso.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACEITOS}
        multiple
        className="hidden"
        onChange={(e) => aoSelecionar(e.target.files)}
      />

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          aoSelecionar(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center transition ${
          over ? "border-ink bg-accent-soft" : "border-faint bg-panel-2 hover:border-ink"
        }`}
      >
        <div className="font-head text-2xl md:text-3xl">
          Arraste fotos e vídeos <span className="fat">aqui.</span>
        </div>
        <p className="mt-3 max-w-sm text-muted">
          Vários arquivos de uma vez. JPG, PNG, MP4 e MOV.
        </p>
        <span className="pilula mt-6">
          {enviando ? "Enviando…" : "Escolher arquivos"}
          <i>+</i>
        </span>
      </div>

      {progresso.total > 0 && (
        <div className="rounded-2xl border border-line bg-panel px-4 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>
              {enviando ? "Enviando" : "Envio concluído"}: {progresso.feitos} de {progresso.total}
            </span>
            <span className="text-muted">{pct}%</span>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-2"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progresso.total}
            aria-valuenow={progresso.feitos}
          >
            <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${pct}%` }} />
          </div>
          {enviando && (
            <p className="mt-2 text-xs text-muted">Deixe esta página aberta até terminar.</p>
          )}
        </div>
      )}

      {erros.length > 0 && (
        <div className="rounded-2xl border border-line bg-panel px-4 py-3 text-sm">
          <p className="text-red-700">
            {erros.length === 1
              ? "1 arquivo não foi enviado."
              : `${erros.length} arquivos não foram enviados.`}{" "}
            Tente enviar de novo.
          </p>
          <ul className="mt-1 text-xs text-muted">
            {erros.slice(0, 5).map((x) => (
              <li key={x.id} className="truncate">
                {x.nome}
              </li>
            ))}
            {erros.length > 5 && <li>e mais {erros.length - 5}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
