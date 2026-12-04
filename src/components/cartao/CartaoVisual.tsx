import { linkWhats } from "@/lib/formato";
import { urlMidia } from "@/lib/midia";
import { type DadosCartao, urlRede, urlSegura } from "./dados";

export type AvaliacaoCartao = { nome: string | null; nota: number; texto: string | null };

type Botao = { rotulo: string; href: string; fora: boolean; forte?: boolean };

// Os botões do cartão: só entra o que está preenchido ou ligado.
export function botoesDoCartao(d: DadosCartao): Botao[] {
  const b: Botao[] = [];
  if (d.whatsapp?.trim()) {
    b.push({
      rotulo: "Chamar no WhatsApp",
      href: linkWhats(d.whatsapp, `Olá, ${d.nome}! Vi seu cartão e queria conversar.`),
      fora: true,
      forte: true,
    });
  }
  const insta = urlRede("instagram", d.instagram);
  if (insta) b.push({ rotulo: "Instagram", href: insta, fora: true });
  if (d.email?.trim() && /^[^\s@]+@[^\s@]+$/.test(d.email.trim())) {
    b.push({ rotulo: "Enviar e-mail", href: `mailto:${d.email.trim()}`, fora: false });
  }
  if (d.extra.mostrar.site) b.push({ rotulo: "Ver o site", href: `/${d.slug}`, fora: false });
  if (d.extra.mostrar.portfolio) b.push({ rotulo: "Portfólio", href: `/${d.slug}/portfolio`, fora: false });
  if (d.extra.mostrar.loja) b.push({ rotulo: "Loja", href: `/${d.slug}/loja`, fora: false });
  for (const l of d.extra.links) {
    const url = urlSegura(l.url);
    if (url && l.titulo.trim()) b.push({ rotulo: l.titulo.trim(), href: url, fora: true });
  }
  const face = urlRede("facebook", d.facebook);
  if (face) b.push({ rotulo: "Facebook", href: face, fora: true });
  const yt = urlRede("youtube", d.youtube);
  if (yt) b.push({ rotulo: "YouTube", href: yt, fora: true });
  const tk = urlRede("tiktok", d.tiktok);
  if (tk) b.push({ rotulo: "TikTok", href: tk, fora: true });
  return b;
}

function Estrelinhas({ nota }: { nota: number }) {
  return (
    <span className="inline-flex gap-0.5 text-accent" role="img" aria-label={`${nota} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i <= nota ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z" />
        </svg>
      ))}
    </span>
  );
}

// O cartão em si. Usado na página pública e na prévia do painel.
export default function CartaoVisual({
  dados,
  avaliacoes = [],
  acoes,
  previa = false,
}: {
  dados: DadosCartao;
  avaliacoes?: AvaliacaoCartao[];
  acoes?: React.ReactNode;
  previa?: boolean; // na prévia os botões não saem da página
}) {
  const botoes = botoesDoCartao(dados);
  const foto = urlMidia(dados.logo);
  const inicial = dados.nome.trim().charAt(0).toUpperCase();
  const mostrarAval = dados.extra.mostrar.avaliacoes && avaliacoes.length > 0;
  const media = mostrarAval ? avaliacoes.reduce((n, a) => n + a.nota, 0) / avaliacoes.length : 0;

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-6 text-center text-ink">
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt={dados.nome} className="h-28 w-28 rounded-full border border-line bg-panel object-cover" />
      ) : (
        <div className="flex h-28 w-28 items-center justify-center rounded-full border border-line bg-panel-2 font-head text-4xl text-muted" aria-hidden="true">
          {inicial}
        </div>
      )}

      <div className="flex flex-col items-center gap-2">
        <h1 className="fat break-words text-[2.6rem] leading-[1.02]">{dados.nome}</h1>
        {dados.extra.cargo.trim() && <div className="olho">{dados.extra.cargo.trim()}</div>}
        {dados.cidade?.trim() && <div className="text-sm text-muted">{dados.cidade.trim()}</div>}
      </div>

      {dados.bio?.trim() && (
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-muted">{dados.bio.trim()}</p>
      )}

      {botoes.length > 0 && (
        <div className="flex w-full flex-col gap-2.5">
          {botoes.map((b, i) => (
            <a
              key={`${b.href}-${i}`}
              href={b.href}
              {...(b.fora || previa ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={`flex min-h-[54px] w-full items-center justify-center rounded-full px-6 py-3 text-[15px] font-medium transition-opacity hover:opacity-85 ${
                b.forte ? "bg-ink text-bg" : "border border-line bg-panel text-ink"
              }`}
            >
              <span className="min-w-0 break-words">{b.rotulo}</span>
            </a>
          ))}
        </div>
      )}

      {acoes}

      {mostrarAval && (
        <div className="flex w-full flex-col gap-3 border-t border-line pt-6">
          <div className="flex items-center justify-center gap-2 text-sm text-muted">
            <Estrelinhas nota={Math.round(media)} />
            <span>
              {media.toFixed(1).replace(".", ",")} em {avaliacoes.length}{" "}
              {avaliacoes.length === 1 ? "avaliação" : "avaliações"}
            </span>
          </div>
          {avaliacoes
            .filter((a) => a.texto?.trim())
            .slice(0, 3)
            .map((a, i) => (
              <figure key={i} className="rounded-2xl border border-line bg-panel p-5 text-left">
                <Estrelinhas nota={a.nota} />
                <blockquote className="mt-2 text-sm leading-relaxed">{a.texto}</blockquote>
                {a.nome?.trim() && <figcaption className="mt-2 text-xs text-muted">{a.nome}</figcaption>}
              </figure>
            ))}
        </div>
      )}
    </div>
  );
}
