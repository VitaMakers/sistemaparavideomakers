# Produto

## Plataforma
Web (SaaS multi-tenant).

## Usuários
- **Criadores** (clientes pagantes): fotógrafos, videomakers e storymakers no Brasil, que precisam entregar e vender mídia para seus próprios clientes.
- **Clientes finais** (sem login): noivos, famílias, empresas que recebem o link da galeria para ver, selecionar, baixar e comprar.

## Propósito
Uma plataforma no estilo Wfolio, feita para o criador brasileiro: construtor de site (portfólio), galerias de cliente (entrega por link) e loja (venda de fotos/vídeos digitais). Diferente dos concorrentes globais, nasce com **foto + vídeo + story 9:16 nativos**, **Pix/boleto/Mercado Pago**, **WhatsApp** e **nota fiscal** — os pontos fracos do Wfolio, Pixieset e Frame.io no Brasil.

## Os 3 módulos
1. **Galerias de cliente** (coração): upload em massa, galeria por link com senha e expiração, favoritos/seleção, comentários, reviews, download de foto/pasta/galeria, marca d'água automática.
2. **Loja / vendas**: venda de foto/vídeo digital, carrinho, pagamento (Pix), liberação de download sem marca d'água por link com validade.
3. **Construtor de site**: portfólio com blocos, domínio próprio, SEO.

## Planos (sugestão inicial)
- **Grátis** — R$ 0 · 50 GB foto · galeria com senha · sem venda.
- **Essencial** — R$ 39/mês · 250 GB · site simples · venda de fotos (Pix).
- **Pro** — R$ 79/mês · 1 TB · vídeo (cota) · domínio próprio · loja · WhatsApp.
- **Studio** — R$ 149/mês · 3 TB · vídeo alto · white label · NF-e · multiusuário.

## Stack
- Next.js 15 + React 19 + Tailwind + TypeScript
- Supabase (Postgres + Auth + RLS) — isolamento por tenant
- Storage de mídia: Cloudflare R2 (padrão) / Backblaze B2 (acervo frio)
- Vídeo: Cloudflare Stream (MVP)
- Pagamento: Mercado Pago (Pix/boleto/cartão)

## Princípios
1. O cliente final nunca recebe o arquivo direto — só link assinado e expirável.
2. Original com marca d'água; sem marca só após pagamento.
3. Vídeo nunca é "ilimitado" — cota por plano, pois é o que infla custo.
4. UI em português, linguagem direta. Design próprio, não genérico.

## Segurança
Criptografia em repouso e trânsito, URLs assinadas expiráveis, buckets privados, isolamento por tenant (RLS), 2FA, logs de acesso, LGPD (consentimento + direito de exclusão real).

## Status
Fundação criada (scaffold + schema do banco). Próximo: módulo de galerias (upload, galeria pública, seleção, download).
