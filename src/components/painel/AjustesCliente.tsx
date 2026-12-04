"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/client";
import type { Estudio } from "@/lib/estudio";
import { paraSlug, tamanho } from "@/lib/formato";
import { pixCopiaECola } from "@/lib/pix";
import { sair } from "@/app/app/ajustes/acoes";
import { NOME_AVISO, TIPOS_AVISO, type TipoAviso } from "./avisos";
import DominioCliente from "./DominioCliente";

const RESERVADOS = ["app", "entrar", "g", "pedido", "avaliar", "api", "_next", "home", "favicon.ico", "favicon-ico", "next"];

const SECOES = [
  ["estudio", "Estúdio"],
  ["contato", "Contato e redes"],
  ["pix", "Pix"],
  ["buscadores", "Buscadores"],
  ["dominio", "Domínio próprio"],
  ["juridico", "Jurídico"],
  ["integracoes", "Integrações"],
  ["avisos", "Avisos"],
  ["armazenamento", "Armazenamento"],
  ["conta", "Conta"],
] as const;

type Resultado = string | null | void; // texto = erro; vazio = deu certo

function Secao({
  id,
  titulo,
  texto,
  aoSalvar,
  rotuloSalvar = "Salvar",
  children,
}: {
  id: string;
  titulo: string;
  texto?: string;
  aoSalvar?: () => Promise<Resultado>;
  rotuloSalvar?: string;
  children: React.ReactNode;
}) {
  const [estado, setEstado] = useState<"parado" | "salvando" | "ok">("parado");
  const [erro, setErro] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!aoSalvar) return;
    setEstado("salvando");
    setErro("");
    let falha: Resultado;
    try {
      falha = await aoSalvar();
    } catch {
      falha = "Não foi possível salvar. Confira sua internet e tente de novo.";
    }
    if (falha) {
      setErro(falha);
      setEstado("parado");
    } else {
      setEstado("ok");
      setTimeout(() => setEstado("parado"), 4000);
    }
  }

  const miolo = (
    <>
      <h2 className="font-head text-2xl">{titulo}</h2>
      {texto && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{texto}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">{children}</div>
      {aoSalvar && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="submit" className="botao" disabled={estado === "salvando"}>
            {estado === "salvando" ? "Salvando…" : rotuloSalvar}
          </button>
          <span aria-live="polite" className="text-sm">
            {estado === "ok" && <span className="text-[#2f6a35]">Salvo.</span>}
            {erro && <span className="text-[#b3261e]">{erro}</span>}
          </span>
        </div>
      )}
    </>
  );

  return (
    <section id={id} className="quadro scroll-mt-40 md:scroll-mt-28" aria-label={titulo}>
      {aoSalvar ? <form onSubmit={enviar}>{miolo}</form> : miolo}
    </section>
  );
}

function Campo({
  rotulo,
  valor,
  aoMudar,
  largo,
  dica,
  ...resto
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  largo?: boolean;
  dica?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = `aj-${rotulo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={largo ? "sm:col-span-2" : ""}>
      <label className="rotulo" htmlFor={id}>
        {rotulo}
      </label>
      <input id={id} className="campo" value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />
      {dica && <p className="mt-1.5 text-xs leading-relaxed text-muted">{dica}</p>}
    </div>
  );
}

const texto = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const ouNulo = (v: string) => v.trim() || null;

export default function AjustesCliente({ estudio, email }: { estudio: Estudio; email: string }) {
  const router = useRouter();
  const [v, setV] = useState({
    nome: estudio.nome ?? "",
    slug: estudio.slug ?? "",
    cidade: estudio.cidade ?? "",
    bio: estudio.bio ?? "",
    email_contato: estudio.email_contato ?? "",
    whatsapp: estudio.whatsapp ?? "",
    instagram: estudio.instagram ?? "",
    facebook: estudio.facebook ?? "",
    youtube: estudio.youtube ?? "",
    tiktok: estudio.tiktok ?? "",
    pix_chave: estudio.pix_chave ?? "",
    pix_nome: estudio.pix_nome ?? "",
    pix_cidade: estudio.pix_cidade ?? "",
    seo_titulo: estudio.seo_titulo ?? "",
    seo_descricao: estudio.seo_descricao ?? "",
    termos: estudio.termos ?? "",
    privacidade: estudio.privacidade ?? "",
    ga: texto(estudio.integracoes?.ga),
    pixel: texto(estudio.integracoes?.pixel),
  });
  const mudar = (campo: keyof typeof v) => (valor: string) => setV((a) => ({ ...a, [campo]: valor }));

  const [slugAtual, setSlugAtual] = useState(estudio.slug);
  const [origem, setOrigem] = useState("");
  useEffect(() => setOrigem(window.location.origin), []);

  const [avisos, setAvisos] = useState<Record<TipoAviso, boolean>>(
    () => Object.fromEntries(TIPOS_AVISO.map((t) => [t, estudio.avisos?.[t] !== false])) as Record<TipoAviso, boolean>,
  );
  const [erroAvisos, setErroAvisos] = useState("");

  const [teste, setTeste] = useState<{ codigo: string; qr: string } | null>(null);
  const [erroTeste, setErroTeste] = useState("");
  const [copiado, setCopiado] = useState(false);

  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");

  async function gravar(dados: Record<string, unknown>): Promise<Resultado> {
    const { data, error } = await createClient().from("tenants").update(dados).eq("id", estudio.id).select("id");
    if (error) {
      if (error.code === "23505") return "Esse endereço já está em uso por outro estúdio. Escolha outro.";
      return "Não foi possível salvar. Confira sua internet e tente de novo.";
    }
    if (!data || data.length === 0) return "Não foi possível salvar. Saia e entre de novo na sua conta.";
    router.refresh();
    return null;
  }

  async function salvarEstudio(): Promise<Resultado> {
    const nome = v.nome.trim();
    if (!nome) return "Escreva o nome do estúdio.";
    const slug = paraSlug(v.slug);
    if (slug.length < 3) return "O endereço precisa ter pelo menos 3 letras ou números.";
    if (RESERVADOS.includes(slug)) return "Esse endereço é usado pelo próprio sistema. Escolha outro.";
    if (slug !== slugAtual) {
      const certeza = confirm(
        `Trocar o endereço de "${slugAtual}" para "${slug}"?\n\nOs links antigos do seu site, da loja, do cartão e das histórias param de funcionar. Quem tiver o endereço antigo salvo não vai mais encontrar a página.`,
      );
      if (!certeza) return "O endereço não foi trocado.";
    }
    const falha = await gravar({ nome, slug, cidade: ouNulo(v.cidade), bio: ouNulo(v.bio) });
    if (!falha) {
      setSlugAtual(slug);
      setV((a) => ({ ...a, nome, slug }));
    }
    return falha;
  }

  async function salvarContato(): Promise<Resultado> {
    const mail = v.email_contato.trim();
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return "Confira o e-mail de contato.";
    const fone = v.whatsapp.replace(/\D/g, "");
    if (v.whatsapp.trim() && (fone.length < 10 || fone.length > 13)) return "Confira o WhatsApp: escreva com o DDD.";
    return gravar({
      email_contato: mail || null,
      whatsapp: ouNulo(v.whatsapp),
      instagram: ouNulo(v.instagram),
      facebook: ouNulo(v.facebook),
      youtube: ouNulo(v.youtube),
      tiktok: ouNulo(v.tiktok),
    });
  }

  async function salvarPix(): Promise<Resultado> {
    const chave = v.pix_chave.trim();
    if (chave && !v.pix_nome.trim()) return "Escreva o nome de quem recebe, igual ao da conta do banco.";
    if (chave && !v.pix_cidade.trim()) return "Escreva a cidade da conta.";
    return gravar({ pix_chave: chave || null, pix_nome: ouNulo(v.pix_nome), pix_cidade: ouNulo(v.pix_cidade) });
  }

  async function gerarTeste() {
    setErroTeste("");
    setTeste(null);
    setCopiado(false);
    if (!v.pix_chave.trim() || !v.pix_nome.trim() || !v.pix_cidade.trim()) {
      setErroTeste("Preencha a chave, o nome e a cidade para gerar o teste.");
      return;
    }
    try {
      const codigo = pixCopiaECola({ chave: v.pix_chave, nome: v.pix_nome, cidade: v.pix_cidade, centavos: 100, codigo: "TESTE" });
      const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 320 });
      setTeste({ codigo, qr });
    } catch {
      setErroTeste("Não foi possível gerar o código de teste.");
    }
  }

  async function copiarTeste() {
    if (!teste) return;
    try {
      await navigator.clipboard.writeText(teste.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      setErroTeste("Não foi possível copiar. Selecione o código e copie à mão.");
    }
  }

  async function salvarIntegracoes(): Promise<Resultado> {
    const ga = v.ga.trim().toUpperCase();
    const pixel = v.pixel.trim();
    if (ga && !/^G-[A-Z0-9]{4,20}$/.test(ga)) return "O código do Google Analytics começa com G- seguido de letras e números (exemplo de formato: G-AB12CD34EF).";
    if (pixel && !/^\d{5,20}$/.test(pixel)) return "O código do Meta Pixel tem só números.";
    const falha = await gravar({ integracoes: { ...(estudio.integracoes ?? {}), ga: ga || null, pixel: pixel || null } });
    if (!falha) setV((a) => ({ ...a, ga, pixel }));
    return falha;
  }

  async function trocarAviso(tipo: TipoAviso) {
    const novo = { ...avisos, [tipo]: !avisos[tipo] };
    setAvisos(novo);
    setErroAvisos("");
    const falha = await gravar({ avisos: { ...(estudio.avisos ?? {}), ...novo } });
    if (falha) {
      setAvisos(avisos);
      setErroAvisos(falha);
    }
  }

  async function trocarSenha(): Promise<Resultado> {
    if (senha.length < 8) return "A senha nova precisa ter pelo menos 8 caracteres.";
    if (senha !== senha2) return "As duas senhas não estão iguais.";
    const { error } = await createClient().auth.updateUser({ password: senha });
    if (error) {
      if (/different from the old/i.test(error.message)) return "A senha nova precisa ser diferente da atual.";
      if (/weak|at least|characters/i.test(error.message)) return "Essa senha é fraca demais. Use uma senha mais longa.";
      return "Não foi possível trocar a senha. Saia, entre de novo e tente outra vez.";
    }
    setSenha("");
    setSenha2("");
    return null;
  }

  const slugLimpo = paraSlug(v.slug);
  const slugMudou = slugLimpo !== slugAtual;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10">
      <nav aria-label="Partes dos ajustes" className="lg:sticky lg:top-28 lg:self-start">
        <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
          {SECOES.map(([id, nome]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="block whitespace-nowrap rounded-full px-4 py-2 text-sm text-muted ring-1 ring-line transition hover:text-ink lg:rounded-xl lg:ring-0 lg:hover:bg-panel-2"
              >
                {nome}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-col gap-6">
        <Secao id="estudio" titulo="Estúdio" texto="O nome e o endereço que seus clientes veem." aoSalvar={salvarEstudio}>
          <Campo rotulo="Nome do estúdio" valor={v.nome} aoMudar={mudar("nome")} maxLength={80} required />
          <Campo rotulo="Cidade" valor={v.cidade} aoMudar={mudar("cidade")} maxLength={80} />
          <Campo
            rotulo="Endereço do seu site"
            largo
            valor={v.slug}
            aoMudar={(t) => mudar("slug")(t.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60))}
            maxLength={60}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            dica={
              <>
                Seu site fica em{" "}
                <strong className="break-all font-medium text-ink">
                  {origem}/{slugLimpo || "…"}
                </strong>
                . Use só letras minúsculas, números e traço, com pelo menos 3 caracteres.
                {slugMudou && (
                  <span className="mt-2 block rounded-xl bg-accent-soft px-3 py-2 text-accent">
                    Atenção: ao trocar o endereço, os links antigos do site, da loja, do cartão e das histórias param
                    de funcionar. Os links das galerias continuam os mesmos.
                  </span>
                )}
              </>
            }
          />
          <div className="sm:col-span-2">
            <label className="rotulo" htmlFor="aj-bio">
              Sobre o estúdio
            </label>
            <textarea id="aj-bio" className="campo" value={v.bio} onChange={(e) => mudar("bio")(e.target.value)} maxLength={1000} />
            <p className="mt-1.5 text-xs text-muted">Um texto curto de apresentação. {v.bio.length}/1000</p>
          </div>
        </Secao>

        <Secao
          id="contato"
          titulo="Contato e redes"
          texto="Aparecem no seu site, no cartão e nas galerias, para o cliente falar com você. Deixe em branco o que não usar."
          aoSalvar={salvarContato}
        >
          <Campo rotulo="E-mail de contato" type="email" valor={v.email_contato} aoMudar={mudar("email_contato")} maxLength={160} />
          <Campo rotulo="WhatsApp" type="tel" inputMode="tel" valor={v.whatsapp} aoMudar={mudar("whatsapp")} placeholder="(11) 91234-5678" maxLength={30} dica="Com DDD." />
          <Campo rotulo="Instagram" valor={v.instagram} aoMudar={mudar("instagram")} placeholder="@seuestudio" maxLength={200} autoCapitalize="none" />
          <Campo rotulo="Facebook" valor={v.facebook} aoMudar={mudar("facebook")} placeholder="Link da página" maxLength={200} autoCapitalize="none" />
          <Campo rotulo="YouTube" valor={v.youtube} aoMudar={mudar("youtube")} placeholder="Link do canal" maxLength={200} autoCapitalize="none" />
          <Campo rotulo="TikTok" valor={v.tiktok} aoMudar={mudar("tiktok")} placeholder="@seuestudio" maxLength={200} autoCapitalize="none" />
        </Secao>

        <Secao
          id="pix"
          titulo="Pix"
          texto="O comprador paga direto para esta chave, sem intermediário. Depois que o dinheiro cair na sua conta, você confirma o pedido na Loja."
          aoSalvar={salvarPix}
        >
          <Campo
            rotulo="Chave Pix"
            largo
            valor={v.pix_chave}
            aoMudar={mudar("pix_chave")}
            maxLength={120}
            autoCapitalize="none"
            dica="CPF, CNPJ, e-mail, celular com DDD ou chave aleatória. Sem chave, a venda por Pix fica desligada."
          />
          <Campo rotulo="Nome do recebedor" valor={v.pix_nome} aoMudar={mudar("pix_nome")} maxLength={60} dica="Igual ao da conta do banco. No código vão os 25 primeiros caracteres, sem acento." />
          <Campo rotulo="Cidade da conta" valor={v.pix_cidade} aoMudar={mudar("pix_cidade")} maxLength={40} />

          <div className="rounded-2xl bg-panel-2 p-5 sm:col-span-2">
            <div className="font-medium">Testar a chave</div>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Gera um Pix de R$ 1,00 com os dados acima. Abra o aplicativo do seu banco, leia o código e confira se o
              nome que aparece é o seu. Você não precisa concluir o pagamento.
            </p>
            <button type="button" className="botao claro mt-4" onClick={gerarTeste}>
              Gerar Pix de teste
            </button>
            {erroTeste && (
              <p role="alert" className="mt-3 text-sm text-[#b3261e]">
                {erroTeste}
              </p>
            )}
            {teste && (
              <div className="mt-5 flex flex-wrap items-start gap-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={teste.qr} alt="Código QR do Pix de teste de R$ 1,00" width={180} height={180} className="rounded-xl border border-line bg-white p-2" />
                <div className="min-w-0 flex-1 basis-60">
                  <label className="rotulo" htmlFor="aj-pix-teste">
                    Pix copia e cola
                  </label>
                  <textarea id="aj-pix-teste" readOnly className="campo !min-h-[96px] break-all text-xs" value={teste.codigo} onFocus={(e) => e.currentTarget.select()} />
                  <button type="button" className="botao mt-3" onClick={copiarTeste}>
                    {copiado ? "Copiado" : "Copiar código"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </Secao>

        <Secao
          id="buscadores"
          titulo="Buscadores"
          texto="O título e a descrição que aparecem quando seu site surge no Google ou é compartilhado."
          aoSalvar={() => gravar({ seo_titulo: ouNulo(v.seo_titulo), seo_descricao: ouNulo(v.seo_descricao) })}
        >
          <Campo
            rotulo="Título do site"
            largo
            valor={v.seo_titulo}
            aoMudar={mudar("seo_titulo")}
            maxLength={120}
            dica={
              <span className={v.seo_titulo.length > 60 ? "text-accent" : ""}>
                {v.seo_titulo.length} caracteres. Até 60 costuma aparecer inteiro.
              </span>
            }
          />
          <div className="sm:col-span-2">
            <label className="rotulo" htmlFor="aj-seo-desc">
              Descrição do site
            </label>
            <textarea id="aj-seo-desc" className="campo" value={v.seo_descricao} onChange={(e) => mudar("seo_descricao")(e.target.value)} maxLength={320} />
            <p className={`mt-1.5 text-xs ${v.seo_descricao.length > 160 ? "text-accent" : "text-muted"}`}>
              {v.seo_descricao.length} caracteres. Até 160 costuma aparecer inteira.
            </p>
          </div>
        </Secao>

        <DominioCliente estudio={estudio} />

        <Secao
          id="juridico"
          titulo="Jurídico"
          texto="Seus termos de uso e sua política de privacidade. Quando preenchidos, aparecem como links no rodapé do seu site. Em branco, o link não aparece."
          aoSalvar={() => gravar({ termos: ouNulo(v.termos), privacidade: ouNulo(v.privacidade) })}
        >
          <div className="sm:col-span-2">
            <label className="rotulo" htmlFor="aj-termos">
              Termos de uso
            </label>
            <textarea id="aj-termos" className="campo !min-h-[220px]" value={v.termos} onChange={(e) => mudar("termos")(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="rotulo" htmlFor="aj-privacidade">
              Política de privacidade
            </label>
            <textarea id="aj-privacidade" className="campo !min-h-[220px]" value={v.privacidade} onChange={(e) => mudar("privacidade")(e.target.value)} />
          </div>
        </Secao>

        <Secao
          id="integracoes"
          titulo="Integrações"
          texto="Se você usa o Google Analytics ou anuncia no Instagram e no Facebook, cole aqui os códigos. Eles passam a valer no seu site público. Em branco, nada é instalado."
          aoSalvar={salvarIntegracoes}
        >
          <Campo
            rotulo="Google Analytics"
            valor={v.ga}
            aoMudar={mudar("ga")}
            maxLength={24}
            autoCapitalize="characters"
            spellCheck={false}
            dica="O código de medição, que começa com G-."
          />
          <Campo rotulo="Meta Pixel" valor={v.pixel} aoMudar={(t) => mudar("pixel")(t.replace(/\D/g, ""))} maxLength={20} inputMode="numeric" dica="O número do pixel, só com algarismos." />
        </Secao>

        <Secao id="avisos" titulo="Avisos" texto="Escolha o que aparece no sininho, no alto da tela. A mudança é salva na hora.">
          <ul className="divide-y divide-line sm:col-span-2">
            {TIPOS_AVISO.map((t) => (
              <li key={t} className="flex items-center justify-between gap-4 py-3.5">
                <div id={`aviso-${t}`}>
                  <div className="font-medium">{NOME_AVISO[t].titulo}</div>
                  <div className="mt-0.5 text-sm text-muted">{NOME_AVISO[t].descricao}</div>
                </div>
                <button type="button" role="switch" aria-checked={avisos[t]} aria-labelledby={`aviso-${t}`} className="chave" onClick={() => trocarAviso(t)} />
              </li>
            ))}
          </ul>
          {erroAvisos && (
            <p role="alert" className="text-sm text-[#b3261e] sm:col-span-2">
              {erroAvisos}
            </p>
          )}
        </Secao>

        <Secao id="armazenamento" titulo="Armazenamento">
          <div className="sm:col-span-2">
            <div className="fat text-4xl leading-none md:text-5xl">
              {estudio.storage_usado_bytes > 0 ? tamanho(estudio.storage_usado_bytes) : "Nada ainda"}
            </div>
            <p className="mt-3 text-sm text-muted">
              É a soma de tudo o que você enviou: fotos e vídeos das galerias, imagens do site, da loja e das
              histórias. Para liberar espaço, apague arquivos e esvazie a Lixeira.
            </p>
          </div>
        </Secao>

        <Secao
          id="conta"
          titulo="Conta"
          texto="Seu acesso ao sistema."
          aoSalvar={trocarSenha}
          rotuloSalvar="Trocar senha"
        >
          <Campo rotulo="E-mail de acesso" largo valor={email} aoMudar={() => {}} readOnly disabled dica="É com este e-mail que você entra. Ele não pode ser trocado por aqui." />
          <Campo rotulo="Senha nova" type="password" autoComplete="new-password" valor={senha} aoMudar={setSenha} minLength={8} required />
          <Campo rotulo="Repita a senha nova" type="password" autoComplete="new-password" valor={senha2} aoMudar={setSenha2} minLength={8} required />
        </Secao>

        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <span className="text-sm text-muted">Terminou por aqui?</span>
          <form action={sair}>
            <button type="submit" className="botao claro">
              Sair da conta
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
