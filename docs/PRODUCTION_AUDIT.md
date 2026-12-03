# Auditoria e portabilidade — Veio Eterno 0.40.0

Origem: código local no commit a9cba5a73b80a4e3ed33187f6a1e60c12b6aaa1b, auditado em 02/12/2026. Esta é uma cópia independente; o jogo publicado e seu banco no Sites não foram alterados. Em 03/12/2026 foi adicionado o contador online às duas cópias locais.

Em 03/12/2026, a versão 0.38.0 acrescentou localização PT/EN/ES nas duas cópias locais, com seletor de idioma e preferência no navegador. Não exige novas migrations, credenciais ou APIs de tradução. O manifesto de assets mantém a versão de origem 0.37.0, pois os 45 recursos visuais continuam idênticos.

Na versão 0.39.0, novas contas usam tutorial persistente e recebem seu primeiro minerador pelo baú gratuito, com uma chave. Contratação foi bloqueada, e os slots passaram a custar mais a partir do terceiro, com dois gratuitos para novas contas. A conversão dos saves antigos preserva todos os slots já liberados; não remove mineradores ou itens e não cobra valores retroativos. Tutorial e versão dos slots usam o JSON já persistido, sem nova migration SQL. Os detalhes estão em `docs/TUTORIAL_E_EQUIPE.md`.

A versão 0.40.0 adiciona avisos administrativos com janela central, leitura persistente por conta/versão e consulta pelo sino. A migration `0006_announcements.sql` cria três tabelas independentes da economia e mantém os dados anteriores. O conteúdo é texto simples, com traduções opcionais cadastradas pelo administrador, prioridade, agendamento, inativação e auditoria. Nenhum recado de teste ou registro de leitura integra a exportação.

## Tecnologias identificadas

- React 19.2.6, TypeScript 5.9, Next.js 16.3.4 na origem, atualizado para 16.5.0 na distribuição (APIs App Router), Tailwind CSS 4, CSS próprio, Lucide, componentes Radix/shadcn.
- Mineração isométrica em Canvas 2D; sprites/atlases e mapas em `public/`, metadados em `lib/game/`.
- Motor econômico e de progressão em módulos JavaScript `.mjs`, executado também pelo backend para validar ações.
- Original: Vinext/Vite em Cloudflare Workers, SQL SQLite no D1, capas no R2, autenticação injetada pelo host ChatGPT Sites. Drizzle registra parte do esquema; outras tabelas foram criadas por migrations manuais.
- Exportação: Next.js padrão em Node 24, SQLite via `node:sqlite`, Supabase Auth com cookies SSR e Storage opcional. Sem dependência de serviço ChatGPT em execução.

## Dependências do Sites substituídas

| Dependência original | Alternativa externa |
| --- | --- |
| Vinext, Vite, Wrangler, Workers e plugins locais | `next dev`, `next build`, servidor Node e Docker |
| Cabeçalhos `oai-authenticated-user-*` | Identidade verificada por `supabase.auth.getUser()`; cabeçalhos do cliente não autenticam |
| Login/signout interceptados pelo host | `/login`, `/auth/login`, `/auth/callback`, logout POST; aliases antigos encaminham para a nova tela |
| `cloudflare:workers` / binding D1 | Adaptador SQLite mantendo `prepare/bind/first/all/run` e `batch` transacional |
| R2 `BUCKET` | Disco persistente ou bucket privado Supabase Storage |
| `.openai/hosting.json` e credenciais de publicação | Variáveis próprias, `Dockerfile`, `railway.json`, `vercel.json`, CI GitHub |
| Conectores do Sites | Código auxiliar legado não utilizado pelo jogo; não exige conexão nem token para jogar |

## Sistemas mantidos

100 minas com 10 níveis internos, mapa procedural e animações; equipe de até 20 mineradores; XP e raridades; inventário, forge, equipamento e encantamentos; recursos, cristais e essências; mercado com Gold/Lumita; baús, chaves e abertura múltipla; loja e pacotes com capas; passe e 40 missões; bônus pessoais e de servidor; expansão permanente da mina; administração e auditorias. Todos os assets públicos foram copiados sem alteração; o manifesto contém os hashes para conferência.

Os valores, regras, balanceamento, saves JSON, progresso offline de 25% e design do jogo foram preservados. A distribuição adiciona identificação/login independente do ChatGPT, contador por aba e apresentação localizada em três idiomas.

## Limites operacionais reais

- Hospedagem externa não ativa dinheiro real. O jogo existente usa realm `test`, carteira fictícia, depósitos simulados e ofertas demonstrativas. O endpoint de pagamentos continua recusando transações reais. O adaptador Woovi existente foi preservado como código inativo.
- Supabase é usado para identidade e, opcionalmente, arquivos. O banco econômico continua SQLite; **não há conversão fictícia de migrations SQLite para PostgreSQL**.
- Use uma única réplica do backend com volume persistente. Vercel precisa desse backend; não grava saves no disco efêmero.
- Usuários Supabase têm novos IDs. Transferir os dados reais e a propriedade de mercados/admin exige exportação autorizada, cópia de segurança e mapeamento dos IDs em todas as tabelas/JSON. Nada disso é executado automaticamente.
- Build, testes locais e contratos de autenticação/proxy são verificáveis neste pacote. Provedores reais e domínio precisam ser configurados e validados após autorização de implantação.
- Assets gerados e recursos de terceiros estão presentes com seus arquivos de origem/manifests quando existentes. A exportação não atribui novas licenças a conteúdo de terceiros; veja `vendor/` e metadados dos assets.

## Fontes de implementação

[Next.js: self-hosting](https://nextjs.org/docs/app/guides/self-hosting), [proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Railway volumes](https://docs.railway.com/volumes/reference), [Node 24 SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html).

## Atualizações necessárias para exposição externa

A auditoria npm da base original apontou Next.js 16.3.4 e Zod 3.25.76. A cópia externa usa Next.js 16.5.0 e Zod 4.6.7, com testes repetidos. As dependências de UI foram fixadas nas versões do lockfile original. Veja o [aviso oficial Next.js](https://github.com/vercel/next.js/security/advisories/GHSA-pc58-hwjq-p385) e a [versão Zod 4.6.7](https://github.com/colinhacks/zod/releases/tag/v4.6.7).
