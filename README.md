# Veio Eterno — distribuição independente 0.42.0

Código completo do jogo para executar fora do ChatGPT Sites. Inclui frontend, backend, sprites, mapas, regras, inventário, mercados, administração, loja, baús, passe, missões e migrations. Não contém credenciais, dados dos jogadores nem publicação automática.

O fluxo de atualização pelo GitHub Desktop e pelo comando `npm run sync:github` está em `docs/GITHUB_LOVABLE.md`. Envios de código e publicação são etapas separadas: o site só deve ser publicado após confirmação do proprietário. O vínculo do Lovable ainda precisa ser conferido no serviço.

Para levar o jogo ao Lovable, leia **[LOVABLE.md](LOVABLE.md)**. O repositório inclui instruções de importação, mapa do banco e `npm run export:lovable` para gerar um ZIP completo a partir do commit salvo, sem dados locais. O importador ainda precisa adaptar e verificar Next/SQLite na plataforma de destino; estes arquivos não mudam automaticamente o vínculo de repositório.

## Floresta

O seletor MINA / PESCA / FLORESTA inclui 100 florestas com dez níveis e seis espécies exclusivas por floresta (600 árvores/madeiras), 18 aparências de lenhadores e 25 machados. As três profissões produzem simultaneamente. Até 20 lenhadores cortam árvores individuais, aguardam o crescimento e transportam um feixe por viagem. Recursos só são creditados no depósito da cabana. Há tutorial, exploração, oficina, inventário, mercado e administração nos três idiomas. Veja [docs/FLORESTA.md](docs/FLORESTA.md) para economia, persistência e validação.

## Pesca

O seletor MINA / PESCA libera o rio ao descobrir a quinta mina. Mineração e pesca produzem em paralelo, com até 20 trabalhadores em cada equipe. A pesca inclui 60 peixes, 18 pescadores, dez varas, tutorial, baús, inventário, mercado, oficina e administração. Cada captura é carregada até o baú da cabana e só entra no inventário depois do depósito. Veja [docs/PESCA.md](docs/PESCA.md) para regras, economia e persistência.

## Avisos e atualizações

O sino no cabeçalho abre a central de avisos. Mensagens ativas e ainda não lidas aparecem em uma janela central ao entrar ou durante o jogo, com verificação a cada 30 segundos enquanto a página estiver visível. A mineração continua. O tutorial, o resumo offline, confirmações e a abertura de baús têm prioridade; avisos aguardam essas interações terminarem.

No painel de admin, abra **Anúncios**, crie um aviso, preencha título e mensagem, escolha tipo/prioridade e período, confira a prévia e ative. Novos avisos começam como rascunho. Português é obrigatório, com inglês e espanhol opcionais. Cada edição salva uma nova versão, que pode ser mostrada novamente a todos; cada leitura é registrada por conta e versão. Desativar retira da exibição sem apagar o histórico. Nenhuma mensagem vem ativada no pacote: cadastre seus recados no novo ambiente. Veja `docs/AVISOS.md`.

## Tutorial e equipe

Novas contas começam sem mineradores. O tutorial interativo entrega uma única vez um Baú de Mineração simples e uma Chave de Mineração, guia a abertura com roleta e a chegada do primeiro minerador ao inventário, depois ensina equipe, mineração automática, inventário, forja e exploração. O progresso fica salvo na conta. O botão de ajuda oferece um tour demonstrativo para contas existentes, sem novas recompensas.

A contratação direta foi removida das telas e bloqueada no servidor. Novas contas possuem **2 slots gratuitos, 8 compráveis por Ouro e 10 por Lumita**, até 20 equipados. O terceiro slot custa 25.000 Ouro; a primeira expansão por Lumita custa 2.500. Espaços já liberados em saves antigos são preservados, sem cobrança retroativa. Veja `docs/TUTORIAL_E_EQUIPE.md` para todos os valores e detalhes.

## Idiomas

Português, inglês e espanhol estão disponíveis no seletor de idioma do cabeçalho, nas configurações do jogo, na tela de login e na administração. A preferência fica salva neste navegador e é restaurada ao abrir o jogo novamente. Menus, itens do catálogo, descrições, missões, avisos e formatos numéricos acompanham o idioma. Nomes escolhidos pelos jogadores e conteúdo personalizado pelo administrador são preservados. As traduções vêm no próprio código, sem serviço externo. Veja `docs/IDIOMAS.md` para manutenção.

## Requisitos

- Node.js **24 LTS** e npm; `node:sqlite` é usado pelo backend, sem módulo nativo externo para compilar.
- Projeto Supabase para autenticação por e-mail/senha. Storage Supabase é opcional; capas também podem usar o mesmo volume do SQLite.
- Backend com disco persistente e uma réplica: Railway ou servidor Docker. GitHub pode hospedar o repositório; GitHub Pages não executa o backend.

| Hospedagem | Uso suportado |
| --- | --- |
| Railway + volume | Jogo completo, frontend e backend juntos; opção mais simples |
| Vercel + Railway + Supabase | Frontend/proxy na Vercel, backend SQLite no Railway, autenticação Supabase |
| Docker em VPS | Aplicação completa com volume e HTTPS no proxy da hospedagem |
| Supabase | Auth e Storage opcional; não é onde as migrations SQLite são executadas |

## Instalação local

```sh
npm ci
```

Copie `.env.example` para `.env` e preencha a URL e chave pública do seu projeto Supabase. No Windows: `Copy-Item .env.example .env`; no Linux/macOS: `cp .env.example .env`.

```dotenv
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICA
DATABASE_PATH=./data/veio-eterno.sqlite
UPLOAD_DIR=./data/uploads
STORAGE_DRIVER=local
```

```sh
npm run db:migrate
npm run dev
```

Abra `http://localhost:3000`. O Next carrega `.env` durante desenvolvimento/build. Os comandos de banco e início também carregam `.env` usando o Node. Reinicie o processo ao mudar variáveis.

## Configurar Supabase e administrador

1. Em **Authentication**, habilite Email/password. Defina Site URL como a mesma `APP_ORIGIN`. Autorize a URL exata `https://SEU-DOMINIO/auth/callback` (e `http://localhost:3000/auth/callback` para desenvolvimento).
2. Crie sua conta em `/login`, confirme o e-mail e entre. Use senha de pelo menos 12 caracteres. Confirmação por e-mail usa o fluxo PKCE; abra o link no mesmo navegador. Configure o SMTP do seu provedor antes de abrir cadastros ao público.
3. Copie o **UUID da sua conta em Authentication > Users** para `ADMIN_USER_IDS`. Não use e-mail ou ID antigo do ChatGPT. Reinicie o serviço e abra `/admin`. O frontend Vercel e o backend devem ter a mesma lista de administradores.
4. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pode ir ao navegador. **Nunca** coloque `SUPABASE_SERVICE_ROLE_KEY` em variável `NEXT_PUBLIC_*`. Não crie tabelas econômicas públicas no Supabase: os saves permanecem apenas no backend SQLite.

O servidor verifica a identidade no Supabase; mandar cabeçalhos antigos `oai-*` não concede acesso. Logout usa POST com origem validada.

Para capas no Supabase, crie um bucket **privado** chamado `shop-covers`, com limite de 4 MB e tipos PNG/JPEG/WebP. No backend apenas, defina `STORAGE_DRIVER=supabase`, `SUPABASE_STORAGE_BUCKET=shop-covers` e `SUPABASE_SERVICE_ROLE_KEY`. O upload continua validado e restrito ao administrador. Os jogadores acessam capas pela API autenticada; não é necessário tornar o bucket público.

## Verificações e build

```sh
npm test
npm run typecheck
npm run build
npm run test:api
npm start
```

`test:api` inicia um servidor Next de produção e um simulador **local** do protocolo Supabase em portas temporárias. Testa cookies, rejeição de identidade forjada, transações e proxy, sem credenciais reais e sem acessar o jogo publicado. Os testes históricos de Worker estão em `tests/legacy/` como referência; não representam autenticação válida nesta versão.

`npm start` valida as variáveis, aplica migrations pendentes sem apagar saves e inicia o servidor. O build não abre o banco nem precisa de credenciais reais. Há também `npm run test:balance` para simulação extensa de balanceamento. O workflow GitHub executa testes, tipos, build e integração; não faz deploy.

## Publicar no Railway — aplicação completa

Quando decidir publicar:

1. Suba **esta pasta de exportação** para um repositório GitHub privado ou público conforme sua preferência. Não inclua `.env`, `data/`, `backups/`, `.next/` ou `node_modules/`.
2. No Railway, crie um serviço a partir do repositório. `railway.json` seleciona o `Dockerfile`.
3. Adicione um volume persistente em **`/data`**, configure **uma única réplica** e defina `DATABASE_PATH=/data/veio-eterno.sqlite` e `UPLOAD_DIR=/data/uploads`. Sem volume, os dados se perdem quando o contêiner é substituído.
4. Defina `APP_ORIGIN=https://SEU-DOMINIO`, URL/chave pública Supabase e `ADMIN_USER_IDS`. Deixe `BACKEND_URL` e `BACKEND_PROXY_SECRET` vazios nesta opção com um único serviço.
5. Configure o domínio/HTTPS e as URLs de Auth no Supabase. O Railway fornece `PORT`; o processo respeita essa porta. O healthcheck usa `/api/health`.
6. Confira criação de conta, mineração, retorno offline, forja, inventário, compra simulada, mercado, baús e upload administrativo no novo ambiente antes de divulgá-lo.

As migrations são executadas no início, depois que o volume foi montado. **Não** use um pre-deploy sem volume para inicializar o banco. A imagem Docker contém o servidor standalone, assets e migrations. O arquivo Compose permite a mesma estrutura local: `docker compose up --build`.

## Publicar frontend na Vercel e backend no Railway

1. Prepare o backend Railway como acima, com volume e domínio HTTPS próprio.
2. Gere localmente um segredo aleatório, por exemplo `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Defina-o como `BACKEND_PROXY_SECRET` **nos dois serviços**. Não coloque o segredo no repositório.
3. No backend, `APP_ORIGIN` deve ser o domínio final **da Vercel**, sem barra final. Deixe `BACKEND_URL` vazio no Railway.
4. Importe o mesmo repositório na Vercel com framework Next.js e Node 24. Defina `BACKEND_URL=https://DOMINIO-DO-BACKEND`, `BACKEND_PROXY_SECRET`, `APP_ORIGIN=https://DOMINIO-DO-FRONTEND`, as duas variáveis públicas Supabase e `ADMIN_USER_IDS`. Não configure caminhos de banco na Vercel e não envie a service-role para lá.
5. O `proxy.ts` encaminha `/api/*` e `/auth/*` ao Railway, conserva os cookies e adiciona o segredo no servidor. APIs do backend rejeitam acesso direto sem esse segredo; `/api/health` permanece público e não revela dados. As verificações de origem usam `APP_ORIGIN`.
6. Autorize no Supabase o callback do **frontend**. Redeploy após alterar variáveis públicas. Para previews, use backend/banco/Supabase separados com origem correspondente; não compartilhe o banco oficial com previews aleatórios.

Não é suportado executar este backend SQLite apenas na Vercel. O adaptador recusa abrir banco local nesse ambiente para evitar perda silenciosa de saves.

## Banco, migrations e backups

- Fonte SQL: `drizzle/0000...0005*.sql`, aplicadas em ordem. `db/schema.sql` reúne o esquema integral; `db/schema.ts` oferece as declarações Drizzle. As migrations SQL, incluindo índices e checks, são a fonte normativa.
- `production_migrations` registra nome, SHA-256 e horário. A aplicação de cada migration é transacional; arquivo já aplicado com conteúdo alterado causa erro. Crie uma **nova** migration para evoluir o esquema.
- Saves JSON e todas as tabelas de economia/auditoria foram mantidos. `batch()` usa uma única transação SQLite com rollback para impedir débito parcial, duplicação de recompensas ou negociações incompletas.
- `npm run db:backup` cria uma cópia consistente via SQLite Backup API em `backups/`. Capas locais também precisam de backup de `/data/uploads`. No Railway execute dentro do serviço/volume e copie o backup para armazenamento independente; não deixe sua única cópia no mesmo volume.
- Este pacote cria um **banco novo**, sem transportar dados privados. Nenhum script apaga ou reseta o banco.
- Para restaurar futuramente: pare o backend, preserve uma cópia de segurança do estado atual, coloque o backup consistente no caminho configurado e reinicie. Faça isso apenas mediante autorização de quem opera o jogo.
- A transferência do D1 real precisa de exportação autorizada e plano de IDs Sites→Supabase para jogadores, vendedores, inventários, anúncios e auditorias. Não copie um banco D1 sobre um SQLite já inicializado sem preparar/revisar essa importação. O runner recusa adotar automaticamente tabelas antigas não registradas.

## Conteúdo e estado do produto

`app/` contém UI e APIs; `lib/game/` o motor e validações; `lib/production/` os adaptadores externos; `public/` todos os assets; `drizzle/` migrations; `tests/` testes; `docs/GAME_SYSTEMS.md` a documentação anterior completa; `docs/PRODUCTION_AUDIT.md` a análise de portabilidade; `ASSET_MANIFEST.json` os hashes dos recursos visuais.

O modo de jogo continua o atual: **carteira de teste, Gold/Lumita fictícios e dinheiro real desativado**, inclusive depósitos simulados e ofertas demonstrativas. Preparar hospedagem não transforma esse sistema em processamento financeiro real. As mecânicas, design e valores não foram reequilibrados nesta exportação.

O projeto original, as contas atuais e os dados existentes permanecem no ambiente anterior. Nenhuma publicação, domínio, banco externo ou transferência foi realizada por estes arquivos.

O indicador no canto inferior esquerdo mostra conexões online por aba. Cada aba autenticada conta separadamente, inclusive abas da mesma conta, com identificador próprio criado em memória. Atualiza a cada 20 segundos, expira conexões sem heartbeat após 60 segundos e remove apenas a aba encerrada. Isso não multiplica recursos, XP ou produção da conta. Ao perder a conexão, mostra “—”; NPCs e contas suspensas ficam de fora. A migration 0005 adiciona apenas a tabela de presença, sem alterar saves existentes.
