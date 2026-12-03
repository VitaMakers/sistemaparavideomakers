"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ItemStatus = "pendente" | "enviando" | "pronto" | "erro";
type Item = { id: string; nome: string; status: ItemStatus; erro?: string };

const ACEITOS = "image/*,video/*";

function extensao(nome: string): string {
  const p = nome.lastIndexOf(".");
  return p >= 0 ? nome.slice(p + 1).toLowerCase() : "bin";
}

async function dimensoesImagem(file: File): Promise<{ largura: number; altura: number } | null> {
  try {
    const bmp = await createImageBitmap(file);
    const d = { largura: bmp.width, altura: bmp.height };
    bmp.close();
    return d;
  } catch {
    return null;
  }
}

export default function UploadArea({
  projectId,
  tenantId,
}: {
  projectId: string;
  tenantId: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [itens, setItens] = useState<Item[]>([]);
  const [enviando, setEnviando] = useState(false);

  const patch = useCallback((id: string, p: Partial<Item>) => {
    setItens((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }, []);

  const enviarArquivos = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const supabase = createClient();

      const novos: Item[] = files.map((f) => ({
        id: crypto.randomUUID(),
        nome: f.name,
        status: "pendente",
      }));
      setItens((xs) => [...novos, ...xs]);
      setEnviando(true);

      const base = Math.floor(Date.now() / 1000);
      let i = 0;
      for (const f of files) {
        const item = novos[i];
        const ehVideo = f.type.startsWith("video");
        const tipo = ehVideo ? "video" : "image";
        const caminho = `${tenantId}/${projectId}/${item.id}.${extensao(f.name)}`;
        patch(item.id, { status: "enviando" });

        const { error: upErr } = await supabase.storage
          .from("media")
          .upload(caminho, f, { contentType: f.type || undefined, upsert: false });

        if (upErr) {
          patch(item.id, { status: "erro", erro: upErr.message });
          i++;
          continue;
        }

        const dim = ehVideo ? null : await dimensoesImagem(f);
        const { error: insErr } = await supabase.from("assets").insert({
          id: item.id,
          project_id: projectId,
          tenant_id: tenantId,
          tipo,
          status: "ready",
          nome_arquivo: f.name,
          chave_original: caminho,
          tamanho_bytes: f.size,
          largura: dim?.largura ?? null,
          altura: dim?.altura ?? null,
          ordem: base + i,
        });

        if (insErr) {
          // Desfaz o arquivo órfão no storage.
          await supabase.storage.from("media").remove([caminho]);
          patch(item.id, { status: "erro", erro: insErr.message });
          i++;
          continue;
        }

        await supabase.rpc("bump_tenant_storage", {
          p_tenant: tenantId,
          p_delta: f.size,
        });
        patch(item.id, { status: "pronto" });
        i++;
      }

      setEnviando(false);
      router.refresh();
    },
    [patch, projectId, tenantId, router],
  );

  const aoSelecionar = (fileList: FileList | null) => {
    if (!fileList) return;
    enviarArquivos(Array.from(fileList));
  };

  const pendentes = itens.filter((x) => x.status === "enviando" || x.status === "pendente").length;
  const erros = itens.filter((x) => x.status === "erro");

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
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          over ? "border-accent bg-accent-soft" : "border-line bg-panel-2 hover:border-accent"
        }`}
      >
        <div className="font-head text-lg font-semibold">Arraste fotos e vídeos aqui</div>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Upload em massa, direto para o armazenamento. JPG, PNG, MP4 e MOV.
        </p>
        <span className="mt-4 rounded-xl border border-line bg-panel px-4 py-2 text-sm font-medium">
          {enviando ? `Enviando ${pendentes}…` : "Escolher arquivos"}
        </span>
      </div>

      {itens.length > 0 && (
        <div className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
          {itens.slice(0, 8).map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="min-w-0 flex-1 truncate">{x.nome}</span>
              <span
                className={
                  x.status === "pronto"
                    ? "text-accent"
                    : x.status === "erro"
                      ? "text-red-600"
                      : "text-muted"
                }
              >
                {x.status === "pronto"
                  ? "✓ pronto"
                  : x.status === "enviando"
                    ? "enviando…"
                    : x.status === "erro"
                      ? "erro"
                      : "na fila"}
              </span>
            </div>
          ))}
          {itens.length > 8 && (
            <div className="px-4 py-2 text-xs text-muted">+ {itens.length - 8} arquivos</div>
          )}
        </div>
      )}

      {erros.length > 0 && (
        <p className="text-xs text-red-600">
          {erros.length} falharam. {erros[0].erro}
        </p>
      )}
    </div>
  );
}
