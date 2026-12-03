/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { SITE_CSS } from "@/lib/siteCss";

// Nome exibido em letras gigantes. Trocar aqui muda o site inteiro.
const MARCA = "Tona";

const RECURSOS: [string, string][] = [
  ["Galeria de cliente", "fotos e vídeos no mesmo link"],
  ["Seleção de favoritas", "feita pelo cliente"],
  ["Download", "liberado por você"],
  ["Site do estúdio", "com o seu nome"],
  ["Venda de fotos", "pagamento por Pix"],
  ["Aviso ao cliente", "pelo WhatsApp"],
];

const TRILHO: [string, string, number][] = [
  ["galeria-aliancas", "", 0],
  ["galeria-casal", "Casamento", 1],
  ["galeria-entardecer", "Ensaio ao ar livre", 2],
  ["oficio-story", "", 0],
  ["oficio-foto", "Bastidores", 1],
  ["galeria-arco", "Cerimônia", 2],
  ["oficio-video", "", 0],
  ["hero", "Praia", 2],
];
const LARG = ["clamp(90px,7.8vw,132px)", "clamp(260px,23.4vw,400px)", "clamp(420px,44vw,752px)"];

const img = (n: string) => `/home/${n}.jpg`;

function Pill({ children, light, href = "/entrar" }: { children: React.ReactNode; light?: boolean; href?: string }) {
  return <Link href={href} className={`pill${light ? " light" : ""}`}>{children}<i>↗</i></Link>;
}

export default async function Inicio({ searchParams }: { searchParams: Promise<{ topo?: string }> }) {
  const topo = (await searchParams).topo ?? "";
  const misto = topo.startsWith("misto");
  const semEsq = topo === "misto-sem-esquerda";
  const semDir = topo === "misto-sem-direita";
  const n = Math.max(MARCA.length, 4);
  const fs = `${Math.min(30, 120 / n).toFixed(2)}vw`;
  const fsM = `${Math.min(38, 150 / n).toFixed(2)}vw`;

  return (
    <main className="st">
      <style dangerouslySetInnerHTML={{ __html: SITE_CSS }} />

      <nav>
        <a href="#" className="fat" style={{ fontSize: 34, lineHeight: 1 }}>{MARCA}</a>
        <span className="links">
          <a href="#entrega">Entrega</a><a href="#recursos">Recursos</a><a href="#galerias">Galerias</a><a href="#comecar">Começar</a>
        </span>
        <Pill>Criar minha conta</Pill>
      </nav>

      {/* ===== TOPO ===== */}
      {misto ? (
        <header className={`mix${semEsq ? " sem-esq" : ""}${semDir ? " sem-dir" : ""}`}>
          {!semEsq && <div className="ofs">
            {([
              ["fotografos", "foto", "O cliente escolhe as favoritas"],
              ["videomakers", "vídeo", "O filme toca dentro da galeria"],
              ["storymakers", "stories", "Entrega antes de a festa acabar"],
            ] as const).map(([arq, rot, txt]) => (
              <a href="#recursos" className="of" key={arq}>
                <img src={img(arq)} alt="" />
                <span className="fat">{rot}</span>
                <span className="pe">{txt}<i>+</i></span>
              </a>
            ))}
          </div>}
          <div className="meio">
            <span className="olho">Mais que uma galeria</span>
            <h1>Seu trabalho, entregue <span className="fat">à altura.</span></h1>
            <p className="desc">Galerias de fotos e vídeos, site e loja com Pix para fotógrafos, videomakers e storymakers. Tudo em um só lugar, com a sua marca.</p>
            <form action="/entrar">
              <input name="estudio" placeholder="Nome do seu estúdio" aria-label="Nome do seu estúdio" />
              <button type="submit" className="pill">Começar teste<i>↗</i></button>
            </form>
            <div className="tres3">
              <div><span className="fat">Pix</span><small>pagamento na hora</small></div>
              <div><span className="fat">Foto + vídeo</span><small>na mesma galeria</small></div>
              <div><span className="fat">WhatsApp</span><small>aviso direto ao cliente</small></div>
            </div>
          </div>
          {!semDir && <div className="foto"><img src={img("hero")} alt="" /></div>}
        </header>
      ) : (
      <header className="hero">
        <p className="lead">
          <span className="olho">Mais que uma galeria</span>
          Seu trabalho, entregue <span className="fat">à altura.</span>
        </p>
        <h1 className="fat" style={{ fontSize: fs, ["--fs-m" as string]: fsM }}>{MARCA}</h1>
        {/* centro reservado: aqui entra depois a tela do sistema */}
        <div className="base">
          <p>Galerias de cliente, site e venda de fotos e vídeos num só lugar.</p>
          <Pill>Criar minha conta</Pill>
          <br />
          <a href="#recursos" className="ver">Ver recursos</a>
          <small>Para fotógrafos, videomakers e storymakers.<br /><b>Foto e vídeo</b> na mesma galeria.</small>
        </div>
        <a href="#entrega" className="flut">
          <img src={img("galeria-casal")} alt="" />
          <div>
            <div className="tags"><span>Galeria</span><span>Foto + vídeo</span></div>
            <strong>Galeria de cliente</strong>
            <em>Seleção, download e link para enviar</em>
          </div>
          <span className="mais">+</span>
        </a>
      </header>
      )}

      {/* ===== MANIFESTO ===== */}
      <section className="mani">
        <div className="agua fat" style={{ fontSize: "30vw" }} aria-hidden>altura</div>
        <h2>
          Cada trabalho merece uma boa entrega. Você sobe as fotos, o cliente escolhe as favoritas e recebe tudo <span className="fat">à altura.</span>
        </h2>
        <div className="tres">
          <div><b>Galeria com a sua marca</b><span>O cliente abre um link com o nome do seu estúdio.</span></div>
          <div><b>Seleção de favoritas</b><span>Ele marca as que quer, sem planilha nem print de tela.</span></div>
          <div><b>Download liberado por você</b><span>Você decide o que pode ser baixado e quando.</span></div>
        </div>
      </section>

      {/* ===== GRADE ===== */}
      <section id="entrega" className="wrap">
        <div className="sechead">
          <h2 className="h2">Entrega que <span className="fat">aparece.</span></h2>
          <p>O que muda quando o cliente abre uma galeria feita para ele, e não uma pasta de arquivos.</p>
        </div>
        <div className="bento">
          <div className="card b1">
            <img src={img("galeria-casal")} alt="" /><span className="tag">Galeria de cliente</span><div className="fade" />
            <div className="txt">
              <strong>Fotos e vídeos no mesmo link</strong>
              <p>Suba o material do trabalho e mande um único endereço para o cliente ver tudo.</p>
              <div className="rodape"><span>Foto e vídeo, com a sua marca</span><Link href="/entrar" className="pill">Criar <i>+</i></Link></div>
            </div>
          </div>
          <div className="card b2">
            <img src={img("galeria-aliancas")} alt="" /><div className="fade" />
            <div className="txt"><span className="fat word">seleção</span><p>O cliente marca as favoritas direto na galeria e você recebe a lista pronta.</p></div>
          </div>
          <div className="card b3">
            <div><span className="fat num">3</span><small>ofícios, um sistema</small></div>
            <q>Fotógrafos, videomakers e storymakers entregam no mesmo lugar.</q>
          </div>
          <div className="card b4">
            <img src={img("oficio-video")} alt="" /><div className="fade" />
            <div className="txt"><span className="fat word" style={{ fontSize: "clamp(34px,3.6vw,62px)" }}>vídeo</span><p>O filme toca dentro da galeria, ao lado das fotos.</p></div>
          </div>
          <div className="card b5">
            <img src={img("galeria-entardecer")} alt="" /><div className="fade" />
            <div className="txt"><span className="fat word">download</span><p>Em alta, quando você liberar.</p></div>
          </div>
        </div>
      </section>

      {/* ===== RECURSOS ===== */}
      <section id="recursos" className="wrap" style={{ paddingTop: "clamp(80px,10vw,180px)" }}>
        <div className="sechead">
          <h2 className="h2">Por onde você<br />quer <span className="fat">começar?</span></h2>
          <p>Três ofícios, um sistema. Escolha o seu e monte a primeira galeria.</p>
        </div>
        <div className="serv">
          <div className="card g"><img src={img("fotografos")} alt="" /><div className="fade" /><span className="fat rot">foto</span><small>ensaios, casamentos e eventos</small></div>
          <div className="card"><img src={img("videomakers")} alt="" /><div className="fade" /><span className="fat rot">vídeo</span></div>
          <div className="card"><img src={img("storymakers")} alt="" /><div className="fade" /><span className="fat rot">stories</span></div>
          <div className="lista duas">
            {RECURSOS.map(([a, b]) => <div className="li" key={a}><b>{a}</b><span>{b}</span></div>)}
            <div className="pe"><p>Tudo no mesmo painel, sem juntar vários serviços diferentes.</p><Pill>Criar minha conta</Pill></div>
          </div>
        </div>
      </section>

      {/* ===== FAIXA ===== */}
      <section className="banner">
        <img src={img("galeria-arco")} alt="" /><div className="veu" />
        <div className="in">
          <span className="fat num">Pix</span>
          <h3>O cliente paga na galeria.<br />Você libera o download.</h3>
          <p>Venda fotos extras e pacotes sem sair do link que o cliente já recebeu, com aviso pelo WhatsApp.</p>
          <Pill light href="#recursos">Ver venda de fotos</Pill>
        </div>
      </section>

      {/* ===== CARROSSEL ===== */}
      <section id="galerias" className="wrap lugar">
        <div className="sechead">
          <h2 className="h2">Galerias para <span className="fat">rever.</span></h2>
          <p>Casamento, ensaio, evento ou filme: cada trabalho na sua galeria. Arraste para o lado.</p>
        </div>
        <div className="trilho">
          {TRILHO.map(([arq, leg, t]) => (
            <figure key={arq}>
              <img src={img(arq)} alt={leg} style={{ width: LARG[t] }} />
              {leg && <figcaption>{leg}</figcaption>}
            </figure>
          ))}
        </div>
      </section>

      {/* ===== FECHO + RODAPÉ ===== */}
      <section id="comecar" className="fim">
        <p className="giga fat" style={{ fontSize: fs, ["--fs-m" as string]: fsM }} aria-hidden>{MARCA}</p>
        <div className="faixa">
          <img src={img("oficio-foto")} alt="" className="pessoa" />
          <div className="cartao">
            <div>
              <h2>Seu trabalho, <span className="fat">à altura.</span></h2>
              <p className="sub">Crie a conta, suba as primeiras fotos e mande o link para o cliente.</p>
              <div className="acao"><Pill>Criar minha conta</Pill><span>Leva poucos minutos.</span></div>
            </div>
            <div className="dados">
              <div><span>Para quem</span>Fotógrafos, videomakers e storymakers</div>
              <div><span>Entrega</span>Galeria online com a sua marca</div>
              <div style={{ borderBottom: 0 }}><span>Pagamento</span>Pix, com aviso pelo WhatsApp</div>
            </div>
          </div>
          <div className="rod">
            <span className="fat">{MARCA}</span>
            <a href="#entrega">Entrega</a><a href="#recursos">Recursos</a><a href="#galerias">Galerias</a><Link href="/entrar">Entrar</Link>
            <small>© {new Date().getFullYear()} {MARCA}. Entrega de fotos e vídeos para criadores.</small>
          </div>
        </div>
      </section>
    </main>
  );
}
