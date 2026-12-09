# Veio Eterno — importar no Lovable

Este repositório contém o jogo completo, não apenas uma apresentação. O pacote é código-fonte para o importador do Lovable: a aplicação atual usa Next.js, React, Supabase Auth e SQLite no servidor. O importador adapta essa estrutura à plataforma do Lovable. A preparação dos arquivos não significa que a migração já foi executada ou validada nessa plataforma.

## Importação

1. No GitHub, use **Code → Download ZIP**, ou use o ZIP produzido por `npm run export:lovable`. Ambos contêm o código e os recursos visuais; o exportador também registra o commit e verifica o conteúdo.
2. No dashboard do Lovable, abra **+ → Import project to Lovable → Upload code** e envie o ZIP completo. O limite informado pela documentação é 250 MB.
3. Use `lovable/IMPORT_PROMPT.md` como instrução complementar. O mapa de arquivos e sistemas está em `lovable/import-guide.json`; o banco está explicado em `lovable/DATABASE.md`.
4. Confira as pendências que o importador reportar, forneça chaves somente pelo formulário de segredos do Lovable e valide os fluxos da seção abaixo.
5. Conecte o projeto importado ao GitHub nas configurações do próprio Lovable e confira qual repositório/branch ele criou. A publicação pública fica para depois da confirmação do proprietário.

O projeto Vaio Project Hub observado em 03/12/2026 está ligado a `OXPXDEV/vaio-project-hub`, não a `OXPXDEV/VEV0.1`. Acrescentar estes arquivos ao VEV0.1 não altera esse vínculo. O Git sync do Lovable não importa um repositório existente. `lovable/import-guide.json` é documentação estruturada deste jogo, não um arquivo oficial de configuração, autorização ou vínculo do Lovable.

## Por onde começar no código

| Área | Fonte |
| --- | --- |
| Tela principal, janelas e navegação | `app/components/Game.tsx`, `app/components/GameWindow.tsx`, `app/components/GameNavigation.tsx` |
| Animação da mina e mineradores | `lib/game/mine-scene.mjs`, `lib/game/miner-art.mjs`, `lib/game/miner-alignment.mjs` |
| Estilo e sprites existentes | `app/globals.css`, `app/styles/`, `public/`, `ASSET_MANIFEST.json` |
| Catálogo e cálculo da mineração | `lib/game/catalog.mjs`, `lib/game/engine.mjs`, `lib/game/balance.mjs` |
| Progressão, composição e expansão das minas | `lib/game/mine-levels.mjs`, `lib/game/mine-composition.mjs`, `lib/game/resource-progression.mjs`, `lib/game/mine-expansion.mjs` |
| Florestas, lenhadores, árvores e machados | `lib/game/forest.mjs`, `lib/game/forest-catalog.mjs`, `lib/game/forest-map.mjs`, `lib/game/forest-balance.mjs`, `app/components/Forest.tsx`, `app/components/ForestCanvas.tsx`, `docs/FLORESTA.md` |
| Persistência e operações econômicas | `lib/game/server.ts`, `lib/game/market.mjs`, `lib/game/shop-server.ts`, `lib/game/pass-server.ts` |
| Identidade, permissões e acesso admin | `lib/production/auth.ts`, `app/chatgpt-auth.ts`, `lib/game/admin-access.ts`, `lib/game/admin-server.ts` |
| Idiomas e tutorial | `lib/i18n/`, `lib/game/onboarding.mjs`, `app/components/` |
| Banco original e adaptador | `db/schema.ts`, `drizzle/`, `lib/production/sqlite.mjs` |

`app/chatgpt-auth.ts` mantém um nome histórico, mas a distribuição independente verifica a identidade no Supabase. Não há dependência de login ChatGPT para rodar essa versão. `docs/GAME_SYSTEMS.md` contém histórico; para comportamento atual, priorize as regras e testes do código e os documentos recentes de tutorial/idiomas/anúncios.

## O que a adaptação precisa preservar

- As 100 minas com 10 níveis, concentração de pedra/minério, desbloqueios, custos, expansão e alvo individual de cada minerador. Preservar produção conectada e cálculo offline no servidor.
- Todos os personagens, famílias, raridades, passivas, XP até nível 20 e equipe até 20 slots. Novas contas começam pelo tutorial com um baú e uma chave, sem contratação direta.
- Inventário com stacks, bloqueio de materiais, venda com confirmação, forja com itens individuais, descoberta de receitas, cristais, essências e encantamentos.
- Mercado Ouro/Lumita, loja oficial, pacotes/capas, baús e chaves, abertura até cinco, probabilidades, recompensas únicas, boosts e expansão permanente.
- Passe free/VIP, missões, resgates, administração, auditoria, anúncios/leitura por versão, contador de abas online e idiomas PT/EN/ES.
- Arte, recortes de sprites, animações e layout atuais. Reutilizar os arquivos; não substituir por imagens genéricas ou por uma tela demonstrativa.

As regras de preço, dano, drops, sorteios, permissões, recompensas e saldos continuam no servidor. Dados recebidos do navegador são pedidos de ação, não resultados confiáveis. Compras, resgates, baús e mercado precisam conservar transações atômicas, controle de versão e idempotência. O ambiente atual é de teste: pagamentos reais e depósitos reais permanecem desativados.

## Como validar o resultado importado

Teste uma conta nova: cadastrar/entrar, receber o kit uma única vez, abrir o baú, equipar o primeiro minerador e iniciar a mina. Depois confira outra conta isolada, reload, retorno offline, inventário, forja/equipamento, baús múltiplos, mercado sem duplicar compra, loja, passe e bloqueio de admin para jogador comum. Confira anúncios, idiomas, upload e todos os sprites sem cortes indevidos.

No código original, use `npm run test:lovable`, `npm run test:sync`, `npm test`, `npm run typecheck`, `npm run build` e `npm run test:api`. Esses resultados validam a origem e o pacote; não substituem os testes do código reescrito pelo Lovable. A integração local de Auth usa um simulador do protocolo, não um projeto Supabase real.

## Gerar um novo pacote

Com Node 24, Git e as mudanças já salvas em commit:

```sh
npm run export:lovable -- --check
npm run export:lovable
```

O ZIP fica em `.sites-runtime/exports/`, com o SHA do commit no nome, acompanhado de checksum SHA-256. Para outro local, use `--output caminho/arquivo.zip`. O comando recusa um destino já existente e alterações ainda não salvas, para não entregar uma versão diferente da identificada. Só arquivos do commit entram no ZIP; nomes de credenciais/dados locais são bloqueados. Isso não substitui a revisão do conteúdo antes de enviar a terceiros.

O pacote não contém dados de jogadores, sessões, credenciais, `.git`, dependências instaladas nem builds. As migrations descrevem a estrutura, sem exportar registros. A importação começa com banco vazio; mover contas/dados existentes é uma etapa separada, autorizada pelo proprietário.

Fontes: [importação de código](https://docs.lovable.dev/features/projects/import-project), [GitHub Git sync](https://docs.lovable.dev/integrations/github), [tecnologias suportadas](https://docs.lovable.dev/introduction/faq).
