/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE_CSS as CSS } from "@/lib/siteCss";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const u = (c: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${c}`;

type Foto = { id: string; chave_original: string; tipo: string };

const SERVICOS: [string, string][] = [
  ["Ensaio individual", "externo ou estúdio"],
  ["Ensaio de casal", "pré-casamento"],
  ["Casamento", "cobertura completa"],
  ["Evento", "social ou corporativo"],
  ["Filme do dia", "vídeo editado"],
  ["Stories no dia", "entrega na hora"],
];



export default async function SitePublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: estudio } = await supabase
    .from("tenants").select("id, nome, slug").eq("slug", slug).single();
  if (!estudio) notFound();

  const { data: fotosRaw, count } = await supabase
    .from("assets").select("id, chave_original, tipo", { count: "exact" })
    .eq("tenant_id", estudio.id).eq("tipo", "image")
    .order("criado_em", { ascending: false }).limit(24);

  const fotos = (fotosRaw ?? []) as Foto[];
  const total = count ?? fotos.length;
  const nome = (estudio.nome ?? "Estúdio").trim();
  // foto(i) roda em círculo: nenhuma área fica vazia com poucas fotos
  const f = (i: number) => (fotos.length ? u(fotos[i % fotos.length].chave_original) : null);
  const Img = ({ i, alt = "", className }: { i: number; alt?: string; className?: string }) => {
    const src = f(i);
    return src ? <img src={src} alt={alt} className={className} /> : null;
  };

  // o nome ocupa a largura da tela, seja curto ou longo
  const n = Math.max(nome.length, 4);
  const fs = `${Math.min(30, 120 / n).toFixed(2)}vw`;
  const fsM = `${Math.min(38, 150 / n).toFixed(2)}vw`;
  // o nome abre no meio: o vão central é onde entra a imagem do topo
  const corte = nome.includes(" ") ? nome.indexOf(" ") : Math.ceil(nome.length / 2);
  const nomeA = nome.slice(0, corte);
  const nomeB = nome.slice(corte).trim();
  const palavra = nome.split(" ")[0].toLowerCase();

  const Pill = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
    <a href="#contato" className={`pill${light ? " light" : ""}`}>{children}<i>↗</i></a>
  );

  return (
    <main className="st">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <nav>
        <a href="#" className="fat" style={{ fontSize: 34, lineHeight: 1 }}>{nome}</a>
        <span className="links">
          <a href="#trabalho">Trabalho</a><a href="#servicos">Serviços</a><a href="#bastidores">Bastidores</a><a href="#contato">Contato</a>
        </span>
        <Pill>Pedir orçamento</Pill>
      </nav>

      {/* ===== HERO: nome gigante atrás, foto no centro por cima ===== */}
      <header className="hero">
        <p className="lead">Fotografia e filme para ensaios, casamentos e eventos.</p>
        <h1 className="fat" style={{ fontSize: fs, ["--fs-m" as string]: fsM }}>{nomeA}<span className="vao" />{nomeB}</h1>
        {/* centro reservado: aqui entra depois a tela de site */}
        <div className="base">
          <p>Conversa antes, fotos sem pressa e entrega numa galeria online só sua.</p>
          <Pill>Pedir orçamento</Pill>
          <br />
          <a href="#trabalho" className="ver">Ver trabalho</a>
          <small>Orçamento sem compromisso.<br /><b>{total} {total === 1 ? "foto" : "fotos"}</b> neste portfólio.</small>
        </div>
        {fotos.length > 1 && (
          <a href="#trabalho" className="flut">
            <Img i={1} />
            <div>
              <div className="tags"><span>Mais recente</span><span>Galeria</span></div>
              <strong>Último trabalho entregue</strong>
              <em>Fotos em galeria online</em>
            </div>
            <span className="mais">+</span>
          </a>
        )}
      </header>

      {/* ===== MANIFESTO ===== */}
      <section className="mani">
        <div className="agua fat" style={{ fontSize: `${Math.min(34, 150 / Math.max(palavra.length, 4)).toFixed(2)}vw` }} aria-hidden>{palavra}</div>
        <h2>
          Cada história tem um jeito. A gente começa <Img i={2} /> ouvindo a sua, fotografa <Img i={3} /> sem pressa e entrega para você <Img i={4} /> <span className="fat">guardar para sempre.</span>
        </h2>
        <div className="tres">
          <div><b>Conversa antes</b><span>Sem custo, com quem vai fotografar você.</span></div>
          <div><b>Proposta por escrito</b><span>O que será feito, em quanto tempo e por quanto.</span></div>
          <div><b>Galeria incluída</b><span>Todo trabalho termina numa galeria online para ver e baixar.</span></div>
        </div>
      </section>

      {/* ===== BENTO ===== */}
      <section id="trabalho" className="wrap">
        <div className="sechead">
          <h2 className="h2">Trabalho que <span className="fat">fica.</span></h2>
          <p>O que muda quando as fotos são pensadas para a sua história, e não para a de todo mundo.</p>
        </div>
        <div className="bento">
          <div className="card b1">
            <Img i={0} /><span className="tag">Do portfólio</span><div className="fade" />
            <div className="txt">
              <strong>Ensaio completo</strong>
              <p>Direção leve, luz natural e tempo para você ficar à vontade na frente da câmera.</p>
              <div className="rodape"><span>◷ sem pressa&nbsp;&nbsp;&nbsp;◇ galeria online</span><a href="#contato" className="pill">Pedir <i>+</i></a></div>
            </div>
          </div>
          <div className="card b2">
            <Img i={1} /><div className="fade" />
            <div className="txt"><span className="fat word">luz</span><p>Luz natural sempre que der, para a pele e as cores saírem como são.</p></div>
          </div>
          <div className="card b3">
            <div><span className="fat num">{total}</span><small>{total === 1 ? "foto" : "fotos"} neste portfólio</small></div>
            <q>Você recebe tudo numa galeria só sua, para ver, escolher e baixar.</q>
          </div>
          <div className="card b4">
            <Img i={2} /><div className="fade" />
            <div className="txt"><span className="fat word" style={{ fontSize: "clamp(34px,3.6vw,62px)" }}>gesto</span><p>Os detalhes que passam rápido e contam o dia.</p></div>
          </div>
          <div className="card b5">
            <Img i={3} /><div className="fade" />
            <div className="txt"><span className="fat word">memória</span><p>Imagens para rever daqui a muitos anos.</p></div>
          </div>
        </div>
      </section>

      {/* ===== SERVIÇOS ===== */}
      <section id="servicos" className="wrap" style={{ paddingTop: "clamp(80px,10vw,180px)" }}>
        <div className="sechead">
          <h2 className="h2">Por onde você<br />quer <span className="fat">começar?</span></h2>
          <p>Escolha o tipo de trabalho e peça data e valor pelo WhatsApp.</p>
        </div>
        <div className="serv">
          <div className="card g"><Img i={4} /><div className="fade" /><span className="fat rot">ensaios</span><small>individual, casal e família</small></div>
          <div className="card"><Img i={5} /><div className="fade" /><span className="fat rot">festas</span></div>
          <div className="card"><Img i={6} /><div className="fade" /><span className="fat rot">filmes</span></div>
          <div className="lista">
            {SERVICOS.map(([a, b]) => <div className="li" key={a}><b>{a}</b><span>{b}</span><em>sob consulta</em></div>)}
            <div className="pe"><p>O valor fechado sai na proposta, depois da conversa e antes de qualquer compromisso.</p><Pill>Pedir orçamento</Pill></div>
          </div>
        </div>
      </section>

      {/* ===== BANNER ===== */}
      <section className="banner">
        <Img i={7} /><div className="veu" />
        <div className="in">
          <span className="fat num">sim.</span>
          <h3>O dia passa rápido.<br />As imagens ficam.</h3>
          <p>Casamento pede olhar atento e discrição. A cobertura acompanha o dia inteiro sem atrapalhar ninguém.</p>
          <Pill light>Cobertura de casamento</Pill>
        </div>
      </section>

      {/* ===== CARROSSEL ===== */}
      <section id="bastidores" className="wrap lugar">
        <div className="sechead">
          <h2 className="h2">Fotos para <span className="fat">rever.</span></h2>
          <p>Uma seleção dos trabalhos mais recentes. Arraste para o lado para ver mais.</p>
        </div>
        <div className="trilho">
          {fotos.slice(0, 10).map((x, i) => (
            <figure key={x.id}>
              <img src={u(x.chave_original)} alt="" style={{ width: ["clamp(90px,7.8vw,132px)", "clamp(260px,23.4vw,400px)", "clamp(420px,44vw,752px)"][i % 3] }} />
              {i % 3 !== 0 && <figcaption>{["", "Luz natural", "Sem pose forçada"][i % 3]}</figcaption>}
            </figure>
          ))}
        </div>
      </section>

      {/* ===== CONTATO + RODAPÉ ===== */}
      <section id="contato" className="fim">
        <p className="giga fat" style={{ fontSize: fs, ["--fs-m" as string]: fsM }} aria-hidden>{nomeA}<span className="vao" />{nomeB}</p>
        <div className="faixa">
          <Img i={8} className="pessoa" />
          <div className="cartao">
            <div>
              <h2>Sua história, <span className="fat">em fotos.</span></h2>
              <p className="sub">Mande a data e o lugar. Você recebe uma proposta por escrito e sem compromisso.</p>
              <div className="acao"><Pill>Chamar no WhatsApp</Pill><span>Resposta pelo WhatsApp.</span></div>
            </div>
            <div className="dados">
              <div><span>Atende</span>Ensaios, casamentos e eventos</div>
              <div><span>Entrega</span>Galeria online para ver, escolher e baixar</div>
              <div style={{ borderBottom: 0 }}><span>Pagamento</span>Pix ou cartão</div>
            </div>
          </div>
          <div className="rod">
            <span className="fat">{nome}</span>
            <a href="#trabalho">Trabalho</a><a href="#servicos">Serviços</a><a href="#bastidores">Bastidores</a><a href="#contato">Contato</a>
            <small>© {new Date().getFullYear()} {nome}. Fotografia e filme.</small>
          </div>
        </div>
      </section>
    </main>
  );
}
