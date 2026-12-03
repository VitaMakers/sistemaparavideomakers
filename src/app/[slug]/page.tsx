/* eslint-disable @next/next/no-img-element */
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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

const CSS = `
.st{--bg:#FAF8F3;--ink:#1B1815;--terra:#A0694A;--muted:#7C756C;--line:#E4DED3;--panel:#F1EEE7;--fade:#EBD3C2;
  background:var(--bg);color:var(--ink);font-family:var(--font-site),system-ui,sans-serif;overflow-x:hidden}
.st a{color:inherit;text-decoration:none}
.st .fat{font-family:var(--font-display),Georgia,serif;font-style:italic;font-weight:900;font-variation-settings:"SOFT" 100,"WONK" 0,"opsz" 144;letter-spacing:-0.02em}
.st .wrap{padding-left:clamp(20px,8.5vw,150px);padding-right:clamp(20px,8.5vw,150px)}
.st .h2{margin:0;font-weight:500;font-size:clamp(34px,4.3vw,70px);line-height:1.02;letter-spacing:-0.055em}
.st .h2 .fat{letter-spacing:-0.03em}
.st .sechead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:20px 60px;margin-bottom:clamp(28px,3.4vw,56px)}
.st .sechead p{margin:6px 0 0;max-width:470px;font-size:clamp(15px,1.25vw,19px);line-height:1.6;color:var(--muted)}
.st .pill{display:inline-flex;align-items:center;gap:14px;background:var(--ink);color:var(--bg);font-size:15px;font-weight:500;padding:8px 8px 8px 24px;border-radius:99px;white-space:nowrap}
.st .pill i{font-style:normal;width:36px;height:36px;border-radius:99px;background:var(--bg);color:var(--ink);display:inline-flex;align-items:center;justify-content:center;font-size:15px}
.st .pill.light{background:var(--bg);color:var(--ink)}
.st .pill.light i{background:var(--ink);color:var(--bg)}
.st .card{position:relative;overflow:hidden;border-radius:26px;background:var(--fade)}
.st .card>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st .card .fade{position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(to bottom,rgba(235,211,194,0) 0%,rgba(235,211,194,.92) 52%,#EBD3C2 100%)}
.st .card .txt{position:absolute;left:0;right:0;bottom:0;padding:clamp(18px,1.7vw,28px)}
.st .card .txt p{margin:8px 0 0;font-size:clamp(13px,1.02vw,16px);line-height:1.5;color:#3d342d;max-width:400px}
.st .word{display:block;color:#fff;font-size:clamp(46px,5.6vw,96px);line-height:.9;margin-bottom:clamp(40px,4.6vw,84px);text-shadow:0 2px 24px rgba(60,35,20,.18)}

/* nav + hero */
.st nav{position:relative;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:26px clamp(20px,4vw,64px)}
.st nav .links{display:flex;gap:38px;font-size:16px}
.st .hero{position:relative;height:min(calc(100vh - 96px),58vw);min-height:560px;margin-top:-6px}
.st .hero .lead{position:absolute;z-index:4;top:clamp(8px,2.2vw,44px);left:clamp(20px,3.2vw,56px);max-width:420px;font-weight:500;font-size:clamp(20px,1.95vw,31px);line-height:1.18;letter-spacing:-0.035em;margin:0}
.st .hero h1{position:absolute;z-index:1;left:0;right:0;top:47%;transform:translateY(-50%);margin:0;text-align:center;line-height:.8;white-space:nowrap;letter-spacing:-0.035em}
.st .vao{display:inline-block;width:.52em}
.st .hero .retrato{position:absolute;z-index:2;left:50%;bottom:0;transform:translateX(-50%);height:76%;aspect-ratio:3/4;object-fit:cover;border-radius:999px 999px 0 0}
.st .hero .base{position:absolute;z-index:4;left:clamp(20px,3.2vw,56px);bottom:clamp(20px,2.6vw,44px);max-width:360px}
.st .hero .base p{margin:0 0 22px;font-size:clamp(15px,1.15vw,18px);line-height:1.6;color:var(--muted)}
.st .hero .base .ver{display:inline-block;margin-top:18px;font-weight:500;font-size:16px;border-bottom:1.5px solid var(--ink);padding-bottom:4px}
.st .hero .base small{display:block;margin-top:20px;font-size:13.5px;line-height:1.55;color:var(--muted)}
.st .hero .base small b{color:var(--ink);font-weight:600}
.st .flut{position:absolute;z-index:4;right:clamp(20px,3.2vw,56px);bottom:clamp(16px,1.6vw,28px);display:flex;align-items:center;gap:18px;width:min(460px,34vw);min-width:330px;padding:20px 16px;border-radius:24px;background:linear-gradient(100deg,#F6DCCB 0%,#FAF3EC 38%,#FBF9F5 100%);box-shadow:0 20px 50px -20px rgba(80,50,30,.25)}
.st .flut img{width:108px;height:108px;border-radius:16px;object-fit:cover;flex:none}
.st .flut .tags{display:flex;gap:8px;margin-bottom:10px}
.st .flut .tags span{font-size:13px;border:1px solid #d9d2c6;border-radius:99px;padding:4px 13px;background:rgba(255,255,255,.5)}
.st .flut strong{display:block;font-weight:500;font-size:21px;line-height:1.2;letter-spacing:-0.03em}
.st .flut em{display:block;font-style:normal;margin-top:8px;font-size:14px;color:var(--muted)}
.st .mais{flex:none;margin-left:auto;width:50px;height:50px;border-radius:99px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:300}

/* manifesto */
.st .mani{position:relative;text-align:center;padding:clamp(70px,8vw,140px) 20px clamp(50px,6vw,100px)}
.st .mani .agua{position:absolute;left:0;right:0;top:clamp(20px,2vw,40px);text-align:center;white-space:nowrap;font-size:26vw;line-height:1;color:#F1EEE8;pointer-events:none;user-select:none}
.st .mani h2{position:relative;margin:0 auto;max-width:1260px;font-weight:500;font-size:clamp(28px,3.75vw,62px);line-height:1.22;letter-spacing:-0.055em}
.st .mani h2 img{display:inline-block;vertical-align:middle;width:1.75em;height:.92em;border-radius:99px;object-fit:cover;margin:0 .12em;position:relative;top:-.06em}
.st .mani h2 .fat{color:var(--terra);letter-spacing:-0.02em}
.st .tres{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:0;max-width:1260px;margin:clamp(40px,5vw,84px) auto 0;text-align:left}
.st .tres div{border-top:1px solid var(--line);padding:26px 16px 0;margin-right:2px}
.st .tres b{display:block;font-weight:500;font-size:clamp(16px,1.3vw,20px);letter-spacing:-0.02em}
.st .tres span{display:block;margin-top:8px;font-size:clamp(13px,1vw,15.5px);line-height:1.55;color:var(--muted)}

/* bento */
.st .bento{display:grid;grid-template-columns:456fr 337fr 219fr 337fr;grid-template-rows:repeat(2,clamp(240px,23.4vw,410px));gap:clamp(12px,1.15vw,20px)}
.st .b1{grid-column:1;grid-row:1 / span 2}.st .b2{grid-column:2 / span 2}.st .b3{grid-column:4}.st .b4{grid-column:2}.st .b5{grid-column:3 / span 2}
.st .tag{position:absolute;z-index:2;top:20px;left:20px;background:rgba(250,246,240,.88);border-radius:99px;padding:6px 14px;font-size:13px}
.st .b1 .txt strong{display:block;font-weight:500;font-size:clamp(20px,1.6vw,27px);letter-spacing:-0.03em}
.st .b1 .rodape{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:26px;font-size:14.5px;color:#4a4038}
.st .b1 .pill{padding:6px 6px 6px 20px;font-size:14px}.st .b1 .pill i{width:32px;height:32px;font-size:18px}
.st .b3{background:var(--terra);color:#fff;padding:clamp(20px,1.9vw,32px);display:flex;flex-direction:column;justify-content:space-between}
.st .b3 .num{font-size:clamp(60px,6vw,104px);line-height:.85}
.st .b3 small{display:block;margin-top:14px;font-size:13.5px;opacity:.85}
.st .b3 q{display:block;quotes:none;font-size:clamp(15px,1.3vw,21px);line-height:1.4;letter-spacing:-0.02em}

/* servicos */
.st .serv{display:grid;grid-template-columns:2.1fr 1fr 1fr 3fr;gap:clamp(12px,1.15vw,20px);height:clamp(460px,38vw,650px)}
.st .serv .card .rot{position:absolute;left:clamp(16px,1.4vw,24px);bottom:clamp(22px,2.4vw,40px);color:var(--ink);font-size:clamp(26px,2.2vw,38px);line-height:1}
.st .serv .card.g .rot{font-size:clamp(40px,3.9vw,66px);bottom:clamp(50px,3.9vw,66px)}
.st .serv .card small{position:absolute;left:clamp(16px,1.4vw,24px);bottom:24px;font-size:14px;color:#4a4038}
.st .lista{background:var(--panel);border-radius:26px;padding:clamp(14px,1.4vw,24px) clamp(18px,1.8vw,30px);display:flex;flex-direction:column}
.st .lista .li{display:grid;grid-template-columns:1fr auto 108px;align-items:baseline;gap:14px;padding:clamp(14px,1.55vw,26px) 0;border-bottom:1px solid var(--line);font-size:clamp(16px,1.3vw,21px);font-weight:500;letter-spacing:-0.025em}
.st .lista .li:last-of-type{border-bottom:0}
.st .lista .li b{font-weight:500}
.st .lista .li em{font-style:normal;font-size:clamp(13px,1vw,16px);font-weight:500;letter-spacing:0;text-align:right}
.st .lista .li span{font-size:clamp(13px,1vw,16px);font-weight:400;color:var(--muted);letter-spacing:0;text-align:right}
.st .lista .pe{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:14px}
.st .lista .pe p{margin:0;max-width:280px;font-size:13.5px;line-height:1.55;color:var(--muted)}

/* banner */
.st .banner{position:relative;overflow:hidden;margin:clamp(70px,9vw,160px) clamp(8px,.7vw,12px) 0;border-radius:30px;min-height:clamp(480px,49vw,840px);background:#8A7B6C;color:#fff;display:flex;align-items:center}
.st .banner>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st .banner .veu{position:absolute;inset:0;background:linear-gradient(90deg,rgba(110,95,80,.92) 0%,rgba(110,95,80,.72) 38%,rgba(110,95,80,0) 72%)}
.st .banner .in{position:relative;padding:40px clamp(20px,8.5vw,150px);max-width:1000px}
.st .banner .num{font-size:clamp(110px,15vw,260px);line-height:.85;display:block}
.st .banner h3{margin:clamp(24px,3vw,56px) 0 0;font-weight:500;font-size:clamp(28px,2.9vw,48px);line-height:1.15;letter-spacing:-0.05em}
.st .banner p{margin:22px 0 30px;max-width:640px;font-size:clamp(15px,1.25vw,19px);line-height:1.6;opacity:.92}

/* carrossel */
.st .lugar{padding-top:clamp(80px,11vw,190px);padding-bottom:clamp(70px,9vw,150px)}
.st .trilho{display:flex;gap:clamp(12px,1.15vw,20px);overflow-x:auto;scrollbar-width:none}
.st .trilho::-webkit-scrollbar{display:none}
.st .trilho figure{margin:0;flex:none}
.st .trilho img{display:block;height:clamp(300px,29vw,500px);border-radius:26px;object-fit:cover}
.st .trilho figcaption{margin-top:16px;font-size:14.5px;color:var(--muted)}

/* contato */
.st .fim{position:relative;padding:0 clamp(6px,.6vw,10px) clamp(6px,.6vw,10px)}
.st .fim .giga{text-align:center;white-space:nowrap;line-height:.8;margin:0;letter-spacing:-0.035em}
.st .fim .faixa{position:relative;background:var(--terra);border-radius:30px;margin-top:3vw;padding:clamp(180px,21vw,370px) clamp(14px,7.5vw,135px) clamp(26px,2.6vw,44px)}
.st .fim .pessoa{position:absolute;z-index:2;left:50%;transform:translateX(-50%);bottom:calc(100% - clamp(180px,21vw,370px));height:clamp(300px,34vw,600px);aspect-ratio:4/5;object-fit:cover;border-radius:999px 999px 0 0}
.st .cartao{position:relative;z-index:3;background:var(--bg);border-radius:26px;padding:clamp(26px,3.3vw,58px);display:grid;grid-template-columns:1.25fr 1fr;gap:clamp(24px,5vw,90px);align-items:center;box-shadow:0 30px 60px -30px rgba(50,25,10,.45)}
.st .cartao h2{margin:0;font-weight:500;font-size:clamp(36px,4.3vw,72px);line-height:1;letter-spacing:-0.055em}
.st .cartao h2 .fat{color:var(--terra);letter-spacing:-0.02em}
.st .cartao .sub{margin:22px 0 28px;max-width:580px;font-size:clamp(15px,1.25vw,19.5px);line-height:1.6;color:var(--muted)}
.st .cartao .acao{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;font-size:14.5px;color:var(--muted)}
.st .dados div{display:grid;grid-template-columns:130px 1fr;gap:16px;padding:clamp(18px,1.6vw,28px) 0;border-top:1px solid var(--line);font-size:clamp(15px,1.1vw,18px);line-height:1.55}
.st .dados div span{font-size:14.5px;color:var(--muted);padding-top:2px}
.st .rod{display:flex;flex-wrap:wrap;align-items:center;gap:16px 38px;margin-top:clamp(28px,2.8vw,48px);color:#fff}
.st .rod .fat{font-size:clamp(30px,2.7vw,46px);line-height:1}
.st .rod a{font-size:16px;border-bottom:1.5px solid rgba(255,255,255,.75);padding-bottom:3px}
.st .rod small{margin-left:auto;font-size:14px;opacity:.85;text-align:right}

@media (max-width:900px){
  .st nav .links{display:none}
  .st .hero{height:auto;min-height:0;padding:10px 20px 24px;display:flex;flex-direction:column}
  .st .hero .lead,.st .hero .base,.st .flut,.st .hero h1,.st .hero .retrato{position:static;transform:none}
  .st .hero h1{margin:30px -20px 4vw;line-height:1;font-size:var(--fs-m)!important;overflow:hidden}
  .st .hero h1 .vao{display:none}
  .st .fim .giga{font-size:var(--fs-m)!important}.st .fim .giga .vao{display:none}
  .st .hero .retrato{height:auto;width:72%;margin:0 auto;position:relative;left:auto;bottom:auto;z-index:2}
  .st nav{padding:18px 20px}
  .st nav>.fat{font-size:24px!important;white-space:nowrap}
  .st nav .pill{font-size:13px;padding:5px 5px 5px 16px;gap:10px}.st nav .pill i{width:30px;height:30px}
  .st .flut{gap:12px;padding:14px 12px}.st .flut img{width:78px;height:78px}.st .flut>div{min-width:0}
  .st .flut strong{font-size:17px}.st .flut .tags span{font-size:11.5px;padding:3px 9px;white-space:nowrap}
  .st .mais{width:40px;height:40px}
  .st .b3 q{font-size:14px}.st .b3 small{margin-top:8px}
  .st .serv .card{height:300px}
  .st .hero .base{margin-top:26px;max-width:none}
  .st .flut{width:auto;min-width:0;margin-top:26px}
  .st .tres{grid-template-columns:1fr;gap:22px}
  .st .bento{grid-template-columns:1fr 1fr;grid-template-rows:none;grid-auto-rows:260px}
  .st .b1,.st .b2,.st .b3,.st .b4,.st .b5{grid-column:auto;grid-row:auto}
  .st .b1{grid-column:span 2;grid-row:span 2}.st .b2,.st .b5{grid-column:span 2}.st .b3,.st .b4{grid-column:span 1}
  .st .serv{grid-template-columns:1fr 1fr;height:auto}
  .st .serv .g,.st .lista{grid-column:span 2}
  .st .lista{grid-row:auto}
  .st .lista .pe{flex-wrap:wrap;margin-top:18px}
  .st .cartao{grid-template-columns:1fr}
  .st .dados div{grid-template-columns:96px 1fr}
  .st .rod small{margin-left:0;text-align:left;width:100%}
}
`;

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
  // Por enquanto o site mostra "Tona" (pedido do dono do produto); depois volta a usar estudio.nome.
  const nome = "Tona";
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
