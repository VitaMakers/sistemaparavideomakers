"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { linkWhats } from "@/lib/formato";
import { urlMidia } from "@/lib/midia";
import type { Tela } from "./tipos";

const TEMPO_FOTO = 5000; // quanto tempo uma foto fica na tela
const TEMPO_SEGURAR = 220; // a partir daqui o toque vira "segurar para pausar"

export default function VisualizadorHistoria({
  titulo,
  telas,
  estudio,
  estudioSlug,
  logo,
  whatsapp,
}: {
  titulo: string;
  telas: Tela[];
  estudio: string;
  estudioSlug: string;
  logo: string | null;
  whatsapp: string | null;
}) {
  const [i, setI] = useState(0);
  const [rodada, setRodada] = useState(0); // muda para recomeçar a tela atual
  const [fim, setFim] = useState(false);
  const [pausadoBotao, setPausadoBotao] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [mudo, setMudo] = useState(true);
  const [pronta, setPronta] = useState(false);
  const [falhou, setFalhou] = useState(false);

  const barra = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const imagem = useRef<HTMLImageElement | null>(null);
  const verDeNovo = useRef<HTMLButtonElement | null>(null);
  const toque = useRef<{ timer: ReturnType<typeof setTimeout> | null; segurou: boolean; ativo: boolean }>({
    timer: null,
    segurou: false,
    ativo: false,
  });

  const total = telas.length;
  const tela = telas[i];
  const parado = pausadoBotao || segurando || oculto || fim;
  const paradoRef = useRef(parado);
  paradoRef.current = parado;
  const prontaRef = useRef(pronta);
  prontaRef.current = pronta;

  const avancar = useCallback(() => {
    setPausadoBotao(false);
    setI((atual) => {
      if (atual >= total - 1) {
        setFim(true);
        return atual;
      }
      return atual + 1;
    });
  }, [total]);

  const voltar = useCallback(() => {
    setPausadoBotao(false);
    if (fim) {
      setFim(false);
      setRodada((r) => r + 1);
      return;
    }
    setI((atual) => {
      if (atual === 0) setRodada((r) => r + 1);
      return Math.max(0, atual - 1);
    });
  }, [fim]);

  const recomecar = useCallback(() => {
    setFim(false);
    setPausadoBotao(false);
    setI(0);
    setRodada((r) => r + 1);
  }, []);

  // A cada troca de tela, espera o arquivo carregar antes de contar o tempo.
  useEffect(() => {
    setFalhou(false);
    // se o arquivo já estava carregado (voltou do cache), não espera o aviso do navegador
    const im = imagem.current;
    const v = video.current;
    setPronta(Boolean((im && im.complete && im.naturalWidth > 0) || (v && v.readyState >= 2)));
  }, [i, rodada]);

  // Relógio da tela atual: enche a barra e avança sozinho.
  useEffect(() => {
    if (!tela || fim) return;
    let quadro = 0;
    let antes = performance.now();
    let passado = 0;
    const ehVideo = tela.tipo === "video";
    const passo = (agora: number) => {
      const dt = agora - antes;
      antes = agora;
      let p = 0;
      if (ehVideo) {
        const v = video.current;
        if (v && Number.isFinite(v.duration) && v.duration > 0) p = v.currentTime / v.duration;
      } else {
        if (!paradoRef.current && prontaRef.current) passado += Math.min(dt, 250);
        p = passado / TEMPO_FOTO;
      }
      if (barra.current) barra.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
      if (!ehVideo && p >= 1) {
        avancar();
        return;
      }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [tela, i, rodada, fim, avancar]);

  // Vídeo acompanha a pausa e o som.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = mudo;
    if (parado) {
      v.pause();
    } else {
      v.play().catch(() => {
        // o navegador não deixou tocar com som: toca sem som
        v.muted = true;
        setMudo(true);
        v.play().catch(() => {});
      });
    }
  }, [parado, mudo, i, rodada, pronta]);

  // Já vai buscando a próxima foto.
  useEffect(() => {
    const prox = telas[i + 1];
    if (prox && prox.tipo === "image") {
      const img = new Image();
      img.src = urlMidia(prox.chave);
    }
  }, [i, telas]);

  // Pausa quando a pessoa sai da aba.
  useEffect(() => {
    const ver = () => setOculto(document.hidden);
    ver();
    document.addEventListener("visibilitychange", ver);
    return () => document.removeEventListener("visibilitychange", ver);
  }, []);

  // Teclado: setas trocam de tela, espaço pausa.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const alvo = e.target as HTMLElement | null;
      const emControle = !!alvo?.closest("button, a, input, textarea");
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!fim) avancar();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        voltar();
      } else if ((e.key === " " || e.code === "Space") && !emControle) {
        e.preventDefault();
        if (!fim) setPausadoBotao((p) => !p);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [avancar, voltar, fim]);

  useEffect(() => {
    if (fim) verDeNovo.current?.focus();
  }, [fim]);

  // Toque: curto troca de tela, longo pausa enquanto segura.
  function aoApertar(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const t = toque.current;
    t.ativo = true;
    t.segurou = false;
    if (t.timer) clearTimeout(t.timer);
    t.timer = setTimeout(() => {
      t.segurou = true;
      setSegurando(true);
    }, TEMPO_SEGURAR);
  }
  function aoSoltar(e: React.PointerEvent<HTMLDivElement>, cancelado = false) {
    const t = toque.current;
    if (!t.ativo) return;
    t.ativo = false;
    if (t.timer) clearTimeout(t.timer);
    t.timer = null;
    if (t.segurou) {
      setSegurando(false);
      return;
    }
    if (cancelado) return;
    const caixa = e.currentTarget.getBoundingClientRect();
    if (e.clientX - caixa.left < caixa.width * 0.33) voltar();
    else avancar();
  }

  if (total === 0) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-bg px-6 text-center text-ink">
        <div className="olho">{estudio}</div>
        <h1 className="font-head text-3xl">{titulo}</h1>
        <p className="text-sm text-muted">Esta história ainda não tem fotos nem vídeos.</p>
        <a href={`/${estudioSlug}`} className="botao claro mt-3">
          Conhecer o estúdio
        </a>
      </main>
    );
  }

  const foto = urlMidia(logo);
  const pausado = pausadoBotao || segurando;
  const botaoTopo =
    "flex h-10 items-center justify-center rounded-full bg-black/35 px-3.5 text-[13px] font-medium text-white backdrop-blur-sm outline-none focus-visible:ring-2 focus-visible:ring-white";
  const botaoLado =
    "hidden h-12 w-12 flex-none items-center justify-center rounded-full border border-white/25 text-xl text-white outline-none transition-opacity hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-25 md:flex";

  return (
    <main className="fixed inset-0 flex items-center justify-center gap-5 bg-[#1b1815] text-white">
      <h1 className="sr-only">
        {titulo} — {estudio}
      </h1>

      <button type="button" className={botaoLado} onClick={voltar} disabled={i === 0 && !fim} aria-label="Tela anterior">
        ←
      </button>

      <div className="relative h-[100dvh] w-full max-w-[calc(100dvh_*_9_/_16)] overflow-hidden bg-black md:h-[min(100dvh_-_32px,920px)] md:max-w-[calc(min(100dvh_-_32px,920px)_*_9_/_16)] md:rounded-[28px]">
        {/* A foto ou o vídeo */}
        {tela.tipo === "video" ? (
          <video
            key={`${tela.chave}-${rodada}`}
            ref={video}
            src={urlMidia(tela.chave)}
            className="absolute inset-0 h-full w-full object-contain"
            playsInline
            autoPlay
            muted={mudo}
            preload="auto"
            onLoadedData={() => setPronta(true)}
            onEnded={avancar}
            onError={() => setFalhou(true)}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${tela.chave}-${rodada}`}
            ref={imagem}
            src={urlMidia(tela.chave)}
            alt={tela.texto || `Tela ${i + 1} de ${total}`}
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
            onLoad={() => setPronta(true)}
            onError={() => {
              setFalhou(true);
              setPronta(true); // segue em frente mesmo sem a foto
            }}
          />
        )}

        {falhou && (
          <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-white/80">
            Não foi possível carregar esta tela.
          </div>
        )}

        {/* Área de toque: esquerda volta, direita avança, segurar pausa */}
        <div
          className="absolute inset-0 select-none"
          style={{ touchAction: "manipulation", WebkitTouchCallout: "none" } as React.CSSProperties}
          onPointerDown={aoApertar}
          onPointerUp={(e) => aoSoltar(e)}
          onPointerCancel={(e) => aoSoltar(e, true)}
          onPointerLeave={(e) => aoSoltar(e, true)}
          onContextMenu={(e) => e.preventDefault()}
          aria-hidden="true"
        />

        {/* Topo: progresso, estúdio e controles */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pb-10 pt-3 transition-opacity duration-200 ${
            segurando ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex gap-1" role="progressbar" aria-label="Andamento da história" aria-valuemin={1} aria-valuemax={total} aria-valuenow={i + 1} aria-valuetext={`Tela ${i + 1} de ${total}`}>
            {telas.map((t, n) => (
              <div key={t.chave} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  ref={n === i && !fim ? barra : undefined}
                  className="h-full w-full origin-left rounded-full bg-white"
                  style={n === i && !fim ? undefined : { transform: n < i || fim ? "scaleX(1)" : "scaleX(0)" }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <a
              href={`/${estudioSlug}`}
              className="pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {foto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto} alt="" className="h-9 w-9 flex-none rounded-full object-cover" />
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{estudio}</span>
                <span className="block truncate text-xs text-white/75">{titulo}</span>
              </span>
            </a>
            {!fim && (
              <div className="pointer-events-auto flex flex-none gap-1.5">
                {tela.tipo === "video" && (
                  <button type="button" className={botaoTopo} onClick={() => setMudo((m) => !m)} aria-pressed={!mudo}>
                    {mudo ? "Ligar som" : "Tirar som"}
                  </button>
                )}
                <button type="button" className={botaoTopo} onClick={() => setPausadoBotao((p) => !p)} aria-pressed={pausadoBotao}>
                  {pausado ? "Continuar" : "Pausar"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Legenda */}
        {tela.texto && !fim && (
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-8 pt-16 transition-opacity duration-200 ${
              segurando ? "opacity-0" : "opacity-100"
            }`}
          >
            <p className="whitespace-pre-line break-words text-center text-[17px] font-medium leading-snug">{tela.texto}</p>
          </div>
        )}

        {/* Fim da história */}
        {fim && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#1b1815]/85 px-7 text-center backdrop-blur-sm">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.24em] text-white/70">{estudio}</div>
              <h2 className="fat mt-3 break-words text-4xl leading-[1.05]">{titulo}</h2>
            </div>
            <div className="flex w-full max-w-[280px] flex-col gap-2.5">
              {whatsapp?.trim() && (
                <a
                  href={linkWhats(whatsapp, `Olá! Vi a história "${titulo}" e queria conversar.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[52px] items-center justify-center rounded-full bg-white px-6 text-[15px] font-medium text-[#1b1815] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1b1815]"
                >
                  Chamar no WhatsApp
                </a>
              )}
              <button
                ref={verDeNovo}
                type="button"
                onClick={recomecar}
                className="flex min-h-[52px] items-center justify-center rounded-full border border-white/40 px-6 text-[15px] font-medium outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
              >
                Ver de novo
              </button>
              <a
                href={`/${estudioSlug}`}
                className="mt-1 rounded-full py-2 text-sm text-white/80 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white"
              >
                Conhecer o estúdio
              </a>
            </div>
          </div>
        )}
      </div>

      <button type="button" className={botaoLado} onClick={avancar} disabled={fim} aria-label="Próxima tela">
        →
      </button>
    </main>
  );
}
