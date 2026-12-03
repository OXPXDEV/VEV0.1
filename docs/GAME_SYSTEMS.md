# Documentação histórica do jogo

Este documento preserva as regras e o histórico da versão Sites. Comandos de Worker, autenticação local simulada e instruções antigas de publicação não se aplicam à distribuição externa. Para instalar e hospedar use o README.md na raiz.

# Veio Eterno

Jogo idle original de mineração, em português, com arte isométrica em pixel art. Versão alpha privada para testes, com autenticação do ChatGPT, simulação no servidor e dados persistentes em Cloudflare D1.

## Jogar

A equipe minera e coleta automaticamente. Venda excedentes no Inventário, fabrique ferramentas na Forja, contrate personagens e equipe cada um antes de colocá-lo para trabalhar. Explore a mina mais profunda disponível para continuar descobrindo novas minas.

- 100 minas com dez níveis cada. A concentração sobe de 10% a 80% de minérios; Pedra completa o mapa. Os níveis 8, 9 e 10 incluem 2%, 4% e 6% do minério seguinte, dentro do total de minérios. Cada próximo nível é liberado com um pagamento único de Pedra e minério principal.
- Vinte categorias de picareta, sem desgaste; até vinte mineradores ativos.
- A Forja fabrica de 1 a 100 picaretas por lote, repetindo qualquer receita aprendida enquanto houver recursos. Quantidade, custos e IDs dos itens são validados no servidor. Cada picareta mantém sua identidade ao equipar, trocar, retirar ou devolver após dispensar/anunciar um minerador.
- O Inventário abre em MINERADORES e tem uma aba PICARETAS que mostra itens livres e equipados, com arte, tipo, força, identificação e dono atual. Cada carta de minerador também mostra o item equipado e permite abrir a seleção visual de picareta. A migração da versão 0.4.0 preserva ferramentas antigas e cria identificações individuais para as equipadas.
- Na versão 0.5.0, o inventário usa uma mochila com grade de seis colunas e abas Minérios, Mineradores e Picaretas. Minérios do mesmo tipo e picaretas livres do mesmo nível são exibidos em stacks com contador compacto; o tooltip conserva a quantidade exata. Mineradores e ferramentas equipadas permanecem individuais. A organização é somente visual e preserva todos os IDs e saldos. Há busca, informações por mouse/foco de teclado e painel de ações por seleção, que também funciona em telas de toque.
- Mineradores são cartas em Inventário → MINERADORES. A aba Equipe tem 20 slots: 3 gratuitos, 7 por Ouro (500 a 2.048.000, multiplicando por 4) e 10 por Lumita (250 a 128.000, multiplicando por 2). As duas categorias são compradas separadamente, em ordem dentro de cada categoria; o servidor valida preço, saldo e slot e registra a compra de forma idempotente.
- Ao equipar uma carta sem ferramenta, ela recebe uma picareta inicial de Madeira. Todos os equipados aparecem na mina; ferramentas inferiores continuam trabalhando, recuperando somente Pedra; o minério principal exige a picareta compatível. A migração preserva personagens, níveis, moedas e todos os membros já equipados; equipes antigas acima de três recebem apenas os espaços necessários para conservar a formação.
- Produção integral enquanto a sessão estiver conectada. Navegador fechado ou suspenso: 25%, por até 24 horas. Heartbeat a cada vinte segundos; uma desconexão sem aviso pode levar até sessenta segundos para ser detectada.
- Cada minerador recebe 1 XP/minuto conectado e 0,25 XP/minuto offline. Reserva, anúncios e mineradores sem ferramenta não rendem XP. Ferramentas inferiores trabalham e recebem XP, mas recuperam somente Pedra dos blocos; não extraem minérios avançados nem fazem a exploração avançar sozinhas.
- Nível máximo 20, com 3.780 XP acumulados: aproximadamente sete dias com quatro horas conectado por dia.
- Cada nível acrescenta 0,5%, 1% ou 1,5% da base de cada atributo. Os sorteios são independentes, permanentes e aditivos. Nenhuma recompensa de nível depende de pagamento.
- Contratos comuns e incomuns são conhecidos antes da compra. Personagens raros podem ser encontrados a partir da mina 11; probabilidades disponíveis no Guia da expedição.
- O valor de referência considera atributos, evolução, passiva e raridade. A loja paga 20% ao dispensar um personagem.

A progressão da conta é separada do XP dos personagens. Pedra e minérios substituem o relógio de exploração. Na versão 0.14.1, os pagamentos de todos os 1.000 níveis exigem dez vezes as quantidades da versão 0.14.0. As antigas estimativas de 12 horas nas minas 1–3 e 180 dias no total são históricas e não se aplicam aos novos custos. A previsão do painel usa o estoque e a produção atuais da equipe.

## Mercado e carteira

Anúncios de minérios e personagens em Ouro ou Lumita, com taxa de 5% arredondada para cima. A liquidação usa um lote atômico de D1 com revisão dos dois jogadores e guarda transacional, impedindo pagamentos e entregas parciais. Operações repetidas usam uma chave idempotente. Itens anunciados ficam reservados e o último personagem disponível não pode ser vendido ou dispensado.

**Somente o mundo de teste está ativo. Toda Lumita é fictícia, sem valor financeiro.** Ofertas do Balcão de teste são explicitamente demonstrativas. O jogador começa com 1.000 Lumitas fictícias e pode simular até 50.000 adicionais. As moedas, os itens e a equipe de teste não serão transferidos para o mundo real.

O adaptador Woovi em `lib/payments.ts` prepara criação/consulta de cobrança, solicitação de pagamento Pix e verificação de assinatura. `/api/payments` recusa operações reais. Não há cobrança, saque real ou aprovação financeira ativa. A futura ativação depende de liberação do modelo pelo provedor, configuração de segredos e implementação/homologação do fluxo operacional de aprovação e conciliação. O valor previsto é 100 Lumitas por R$ 1, depósito mínimo R$ 10 e saque mínimo R$ 20.

## Desenvolvimento

Requisitos: Node 22.13+ e npm. Projeto Vinext/React/TypeScript, Canvas 2D e D1/Drizzle.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run test:balance
npm run build
```

O preview portátil oferece login local simulado em `/signin-with-chatgpt?return_to=/`, com a conta Seedy. Esse mecanismo não é incluído no Worker de produção; o acesso hospedado é controlado pelo Sites.

Antes do primeiro preview, gere a configuração com um build e aplique a migração local:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_bizarre_warstar.sql
```

`npm run test:api` testa um Worker local separado na porta 8788, com banco isolado e migração aplicada. O teste recusa destinos externos. Os testes de API usam identidades sintéticas na fronteira de confiança do Worker local; não substituem o mecanismo de autenticação hospedado.

## Validação

Os testes cobrem limites de XP, permanência dos bônus, equivalência entre sessões, limite offline, equipamento, fabricação, contratação, revenda, contratos já usados, geração de setores e validação de entradas. A integração cobre autenticação, bloqueio financeiro real, idempotência de depósitos, compras concorrentes, cancelamentos, taxa e transferência de personagens.

`tools/simulate-balance.mjs` executa 500 jornadas gratuitas com estratégia de gerenciamento de referência. Exclui drops raros, mercado, benefícios diários e moeda paga; o resultado fica em `outputs/balance-report.json`. Essa simulação verifica a estratégia descrita, não garante o mesmo prazo para qualquer comportamento ou equilíbrio de preços escolhido pelos jogadores. A validação temporal de 180 dias vale apenas para resources-v1; versões com multiplicador de custos verificam conclusão sem impor o prazo antigo. `node tools/export-balance.mjs` exporta apenas os custos atuais e indica que não há simulação temporal completa para eles.

## Arte

As imagens originais foram produzidas com o gerador integrado `image_gen.imagegen` e estão em `public/art/`: `miners-atlas.png`, `ore-atlas.png` e `mine-background.png`. Dimensões e recortes estão em `asset-manifest.json`; os prompts completos estão em `generation-prompts.txt`. São seis aparências com quatro poses de mineração, dez famílias visuais de recursos e um cenário. Caminhada usa interpolação no mapa, oscilação da pose e espelhamento; as cores dos recursos variam por minério. A mina procedural é desenhada em Canvas com esses assets.
A animação associa cada trabalhador a uma pedra alcançável e exclusiva, marcada por contorno, cantos dourados e linha até o personagem. Cada pedra desenhada é um único bloco. O personagem acumula uma unidade de trabalho antes de iniciar o golpe; cada impacto visível quebra exatamente a pedra marcada, que desaparece em fragmentos e libera o caminho. Os sons acompanham os impactos quando ativados. A cena reconcilia os contadores de trabalho com o servidor, sem conceder recursos pelo navegador.

A área de escavação tem 40 × 28 blocos (1.120 células), galerias conectadas e vinte frentes iniciais distribuídas, em um painel com toda a largura disponível. Na versão 0.6.0, os sprites originais de `miners-atlas.png` e os veios de `ore-atlas.png` voltaram à mina, com contornos irregulares e mistura de rocha e minério. Cada célula permanece um bloco minerável, mesmo com a aparência de um veio. O personagem caminha até um lado compatível com a orientação do sprite original; as quatro poses, o espelhamento, o alvo destacado e a fragmentação usam o mesmo instante de impacto. A cena só renova o terreno quando todos os blocos locais foram quebrados. Os setores econômicos e as taxas de produção permanecem independentes da dimensão visual.

As vinte picaretas têm arte própria no atlas transparente `public/art/pickaxes-atlas-v2.png`, gerado com o `image_gen.imagegen` integrado. A coleção varia silhueta, metal, cabo, gemas e acabamento conforme o tier. A mesma arte é usada na Forja, no inventário em slots, nos detalhes dos itens e nas cartas. O prompt final está em `public/art/pickaxes-v2-prompt.txt`, e a disposição de cinco colunas por quatro linhas está descrita em `public/art/asset-manifest.json`.

## Mercado por categoria

Minérios, mineradores e picaretas podem ser anunciados pelo inventário ou pelo mercado. Todo anúncio permite Ouro ou Lumita, com preço total do lote e taxa de 5% sobre vendas concluídas. Filtros de categoria, moeda e anúncios próprios ajudam a encontrar ofertas. Picaretas livres são reservadas por identidade em lotes; cancelar devolve os mesmos itens e comprar os transfere uma única vez. Picaretas equipadas precisam ser retiradas e mineradores precisam estar na reserva.

## Projeção inicial

Exploração exibe a composição das dez primeiras minas, a picareta exigida e a previsão restante de liberação online/offline. A descoberta usa tempo efetivo de trabalho na mina mais profunda; a equipe aumenta a coleta sem multiplicar o relógio de exploração. Previsões offline acima de 24h exigem novas visitas. A composição visual usa a mesma porcentagem da coleta de mineradores com picareta compatível; posições continuam aleatórias e cada setor arredonda a quantidade de minérios para o bloco inteiro mais próximo.

Ao selecionar manualmente uma mina anterior, o avanço automático é desativado para permitir coletar seu minério. A projeção sinaliza a exploração pausada até a equipe voltar à mina mais profunda. O jogador pode reativar o avanço automático nas Configurações.

## Correções da versão 0.9.0

O painel da mina permanece visível sobre o mapa e mostra quantidades e porcentagens calculadas dos blocos realmente gerados, além dos veios restantes. A composição inicial não muda com a mineração; os números restantes se atualizam a cada quebra. As prévias das 100 minas usam o mesmo gerador, e a mina atual usa o setor da cena ativa.

A forja revela cada receita apenas após a primeira extração pessoal de todos os materiais dela. Antes disso, nome, imagem, atributos, custos e seleção de quantidade não são renderizados. Comprar ou receber materiais pelo mercado não registra mineração. O histórico persiste após vender, fabricar e recarregar. Saves antigos preservam os materiais conhecidos e receitas de itens já possuídos numa migração única. A validação da receita também ocorre no servidor.

A regressão dos mineradores parados é reproduzida por `node --test tests/miner-activity.test.mjs`: duas ferramentas inferiores eram excluídas da equipe produtiva e a pose do minerador compatível congelava enquanto esperava a próxima unidade de trabalho. Agora essas ferramentas recuperam somente Pedra e os mineradores continuam preparando o golpe sem impactos nem recompensas antecipados. A extração de minério e o avanço de exploração continuam exigindo ao menos um minerador compatível.

## Vender tudo e proteção de materiais (0.10.0)

Inventário → Minérios oferece Vender tudo, com confirmação que lista quantidades e o valor exato em Ouro. A lista inclui todos os materiais destravados, independentemente da busca. O servidor valida o preço e todas as quantidades antes de alterar qualquer item. A venda respeita o lote confirmado; recursos coletados depois da abertura da janela permanecem na mochila. A chave idempotente impede duplicação de crédito.

Cada material possui uma tranca persistente por tipo, inclusive para novas unidades coletadas. Travar bloqueia vendas individuais, vendas em lote e novos anúncios. Os anúncios ativos daquele material, em Ouro ou Lumita, são retirados e devolvidos à mochila no mesmo lote atômico que aplica a tranca. Compras simultâneas respeitam a revisão do vendedor. Destravar permite vender novamente. A proteção não bloqueia receitas da Forja e não apaga o histórico de descoberta de minérios.

## Cristais, picaretas únicas e encantamento (0.11.0)

São 12 cristais disponíveis em qualquer uma das 100 minas. Cada cristal possui 12 receitas únicas (144 no total), distribuídas pelos tiers da progressão. A receita usa um cristal, o dobro dos minérios da ferramenta básica equivalente e três vezes seu Ouro, com mínimo de 250. A ferramenta tem 15% mais força-base e uma passiva própria da família, de 4% a 8,4%. As 12 variantes de cada família compartilham sua arte; nomes, tiers, força e custos são distintos. A receita permanece oculta até encontrar pessoalmente seu cristal e minerar os materiais exigidos.

Há uma tentativa de relíquias por minuto efetivo de mineração por conta, desde que ao menos um minerador trabalhe. Chance-base de qualquer cristal: 0,04% (média estatística de aproximadamente 41,7 horas efetivas entre cristais, sem garantia). Cada tipo representa 1/12 dessa chance. Essências: 12%, distribuídas em comum 55%, incomum 25%, raro 12%, épico 5%, lendário 2,5% e mítico 0,5%. Uma picareta também pode cair com chance-base de 0,05%; 5% desses drops são únicos, com tier compatível com a mina. Os sorteios usam o relógio e a semente da conta no servidor, sem multiplicação pelo número de personagens. Offline avança a 25%, até 24 horas por ausência.

Todas as picaretas básicas, únicas, forjadas ou encontradas recebem 1, 2 ou 3 slots, com probabilidades de 65%, 25% e 10%. Os slots são permanentes. A migração para schema 5 adiciona slots e a representação completa dos itens equipados aos saves antigos sem alterar identidades nem sortear novamente a cada acesso.

As 24 essências possuem seis raridades, quatro itens por raridade. Sucesso: 55%, 65%, 75%, 85%, 93% e 100%; magnitude de passiva: 2%, 3,5%, 5%, 7,5%, 10% e 15%. Passivas com vários atributos dividem essa magnitude; Mentoria e Cronista incluem seus complementos descritos na implementação. Auras de força e XP usam o maior efeito da equipe, sem soma por personagem. Descoberta usa a média das ferramentas trabalhando e aumenta chances proporcionalmente, sem adicionar pontos percentuais. Bonificações são limitadas por atributo para manter a progressão.

A aba Encantamento seleciona o item livre ou equipado, o slot e a essência; mostra chance, passiva, custo e confirmação. Cada tentativa custa uma essência e 50 × (tier + 1) × (raridade + 1) Ouro. Falhas preservam a ferramenta e todos os encantamentos anteriores; sucesso substitui somente o slot escolhido. Uma mesma essência não pode ocupar dois slots da mesma picareta. Os bônus afetam a mineração, inclusive XP e contextos de bioma/offline, sem depender de ações no navegador.

Inventário inclui Cristais e Essências. Picaretas só empilham quando tier, família, slots e encantamentos coincidem. Equipar, retirar, anunciar, comprar e cancelar preservam os metadados completos de cada item. Cristais e essências podem ser negociados por Ouro ou Lumita. Comprar cristais não substitui a descoberta pessoal necessária para revelar a forja. O botão Vender tudo continua limitado aos minérios e respeita suas trancas.

O novo atlas pixel art foi produzido com o gerador integrado `image_gen.imagegen`: `public/art/enchantment-atlas.png`. Prompt completo em `public/art/enchantment-prompts.txt`; recortes reais em `asset-manifest.json` e `RelicArt.tsx`.

Validação da atualização: 74 testes de lógica, 16 testes de API em Worker/D1 locais isolados, TypeScript e build. A amostra de 30 jornadas sem drops raros manteve os marcos de referência 2/14/55/110/180 dias. O simulador exclui também os novos drops de ferramentas desse cenário de referência. Fixtures novas: gere SQL com `node tests/relics-fixture.mjs .sites-runtime/relics-fixture.sql`, aplique **apenas em D1 local isolado**, e execute `node --test tests/relics.api.integration.mjs`. Não há endpoint de concessão de materiais no jogo.

## Cem minas com dez níveis cada (0.12.0)

Cada uma das 100 minas conserva seu minério principal e agora possui dez profundidades internas (1.000 combinações). As antigas abas por bioma passam a agrupar a navegação por região; as abas de minas e o seletor principal mostram Bauxita, Carvão, Cobre e os demais minérios. Os dez cartões dentro de uma mina mostram sempre seu mesmo minério, a dureza do nível, o equipamento mínimo e as quantidades reais geradas.

Concentração total de minérios por nível: **10%, 18%, 26%, 33%, 41%, 49%, 57%, 64%, 72% e 80%**. O restante é Pedra. Nos níveis 8, 9 e 10, o minério da próxima mina ocupa respectivamente **2%, 4% e 6% do total de veios**, já incluídos na concentração de minérios. Portanto, no nível 10 há 74% do minério principal, 6% do seguinte e 20% de Pedra. A mina 100 não possui minério seguinte: seu nível 10 tem 80% do principal e 20% de Pedra.

O gerador continua distribuindo pedras individuais em posições aleatórias na mina de 40×28, com espaço para vinte mineradores. As quotas são arredondadas a veios inteiros. O painel mostra contagens e porcentagens calculadas dos blocos existentes, distinguindo principal, próximo e Pedra, além da meta configurada. A coleta do servidor usa a mesma tabela em uma sequência equilibrada de 100 recursos; cursores persistentes impedem diferenças entre um acerto longo e vários heartbeats. Mineradores sem picareta compatível continuam recuperando somente Pedra.

Os dez níveis dividem o intervalo de exploração já existente de cada mina; a dureza cresce 1,2% da dureza-base por nível interno. A exploração avança somente na maior profundidade liberada. O avanço automático acompanha níveis e minas quando há ferramenta compatível; selecionar uma profundidade anterior desliga o automático e pausa a descoberta até retornar à fronteira. Os botões no painel da mina e os cartões de exploração permitem escolher níveis já conhecidos. Todas as entradas são validadas no servidor.

A migração para schema 6 mantém XP, níveis dos personagens, minérios, moedas, equipamento, encantamentos, compras e minas conhecidas. Minas anteriores à maior descoberta recebem seus dez níveis; a profundidade da fronteira é derivada do XP de exploração já salvo. O nível selecionado persiste. Nenhum minério antigo muda de identidade.

`ore-art.mjs` centraliza a célula do atlas e a coloração por recurso. Ícones do inventário, cartões de exploração, veios da mina e fragmentos de quebra usam a identidade do minério do próprio bloco — inclusive o minério seguinte — em vez da aparência genérica do bioma. O terreno é reconstruído ao trocar de nível, preservando a associação entre minerador, alvo e impacto.

Testes novos cobrem as 1.000 composições, quotas de minério seguinte, percentuais de coleta, persistência de níveis, recusa de níveis bloqueados, migração e sincronização da cena. Para a integração local, `tests/depths-fixture.mjs` gera fixtures SQL de duas contas de teste, consumidas por `tests/mine-depths.api.integration.mjs`; nunca aplique fixtures em D1 remoto. Na amostra de 30 jornadas gratuitas, a mina 100 foi liberada entre 180 e 182 dias, com mediana de 180. O simulador agora seleciona a maior profundidade conhecida ao planejar a coleta.

## Mais aparências de mineradores (0.13.0)

A coleção agora tem 18 visuais: os seis originais e doze novos. Dois atlases transparentes, `miners-expedition-atlas.png` e `miners-depths-atlas.png`, acrescentam seis personagens cada um, com quatro poses por personagem (preparação, levantar a picareta, golpe e recuperação). As novas artes foram criadas pelo `image_gen.imagegen` integrado; os prompts completos estão em `public/art/miners-expansion-prompts.txt`.

`miner-art.mjs` mantém os IDs dos seis primeiros visuais e resolve as três folhas de animação. Os recortes de `miner-crops.mjs` foram medidos da transparência dos arquivos gerados, sem editar os PNGs; cada personagem compartilha o mesmo recorte nas quatro poses para evitar saltos ou cortes na picareta. O mesmo desenho aparece na mina, nos contratos, nas cartas, no inventário e no mercado.

Novos personagens e contratos podem receber qualquer uma das dezoito aparências, sem alterar a sequência aleatória dos atributos. Personagens já salvos conservam seu visual. A galeria expansível na aba Equipe permite ver todos os personagens animados; respeita a configuração de efeitos reduzidos. Retratos estáticos desenham apenas quando necessário, enquanto animações são encerradas ao fechar a galeria. A aparência continua independente dos atributos e da raridade.

## Desbloqueio por materiais e rebalanciamento (0.14.0)

As 100 minas continuam com dez níveis cada. Agora cada etapa exige um pagamento único de Pedra e do minério principal da mina que está sendo explorada. O nível 10 paga a entrada da mina seguinte; a etapa 1.000 conclui a expedição. Tempo de exploração e XP histórico deixam de liberar novas profundidades. O XP dos mineradores, seu limite 20 e seus bônus permanentes continuam iguais.

O painel mostra os materiais possuídos, exigidos e faltantes, uma previsão com a equipe atual e a confirmação do consumo. O pagamento automático é uma opção separada, desligada inicialmente e ativada com confirmação explícita. Quando ativado, pode consumir materiais e avançar inclusive offline; selecionar uma profundidade anterior pausa o avanço. Ferramentas insuficientes impedem o desbloqueio, e o painel avisa sobre os integrantes que só conseguirão recuperar Pedra. Comprar materiais no mercado permite pagar a etapa, mas não revela receitas da Forja sem descoberta pessoal.

O servidor calcula os preços e valida profundidade, versão do balanceamento, ferramentas e estoque antes de consumir recursos. A revisão atômica e as chaves de operação impedem cobrança duplicada e conflitos com vendas. As trancas do inventário bloqueiam vendas e anúncios; continuam permitindo consumo voluntário na Forja e no desbloqueio. As confirmações de venda avisam quando incluem materiais necessários à próxima etapa.

A migração para schema 7 conserva profundidades já conhecidas, a mina selecionada, personagens, XP, ferramentas, encantamentos, moedas e materiais. Não cobra etapas anteriores nem ativa pagamentos automáticos. Saves que já conheciam a profundidade 1.000 são tratados como concluídos.

A referência gratuita usa 4 horas online e 20 horas offline por dia, a 25%, sem Lumita, mercado, suprimentos ou drops raros. A meta completa é 180 dias (1.620 horas efetivas), dividida em 34 blocos: 1–3, 4–6, até 97–99, e a mina 100. As primeiras minas têm metas de 3, 4 e 5 horas efetivas; os demais blocos crescem gradualmente. Não é um prazo garantido: equipe, equipamentos, escolhas de venda, frequência de visitas e pagamentos manuais alteram a duração.

A receita da primeira picareta de Pedra usa 40 Pedra e 25 Bauxita e fica acessível na primeira mina. As vinte picaretas básicas continuam existindo. O crescimento dos preços dos minérios passa a 1,08 por mina e o custo em Ouro das picaretas a 1,65 por tier, evitando que a melhoria de toda a equipe impeça a progressão avançada. Composição dos veios, chances de cristais e picaretas, slots, raridades e limite offline de 24 horas permanecem os mesmos.

`lib/game/balance.mjs` fornece as 1.000 cobranças compartilhadas pelo navegador e pelo servidor. `tools/calibrate-balance.mjs` calibra uma coorte independente de 32 perfis e carrega todos os bens entre os blocos. `tools/validate-balance.mjs 500` valida jornadas completas com outros perfis de atributos, recrutamento de comuns/incomuns e melhoria da equipe inteira; também executa cenários de menos tempo online, visitas espaçadas e vinte mineradores. `tools/simulate-balance.mjs` encaminha para o mesmo validador. Os CSVs em `public/balance-levels.csv` e `public/balance-blocks.csv` apresentam custos, metas e medianas; o relatório agregado está em `public/balance-report.json`.

Os testes de integração novos usam exclusivamente contas de fixture em D1 local isolado. Gere `tests/resources-fixture.mjs .sites-runtime/resources-fixture.sql`, aplique no banco local de testes e execute `tests/resource-progression.api.integration.mjs`. Não há endpoint para conceder recursos de teste em produção.

Validação final desta versão: **88 testes de lógica e 23 de API passaram**, além de TypeScript e build. As 500 jornadas independentes (sementes 1000–1499) concluíram as 1.000 etapas, com mediana de **178,57 dias**, P10 de 171,42 e P90 de 185,97. Todos os 34 blocos ficaram dentro da tolerância de 10% da meta. As primeiras minas tiveram medianas de **2,98h, 3,91h e 5,00h efetivas**; o bloco 1 ficou em 11,88h. Mais 30 jornadas completaram os cenários de 2h online diárias (mediana 218,10 dias), visitas a cada 48h (408,14 dias) e vinte mineradores com slots liberados para o ensaio (73,29 dias). Esses cenários adicionais verificam continuidade e sensibilidade; não recebem a meta de 180 dias do perfil gratuito de referência. As concessões de equipe do último cenário existem apenas no simulador local.

## Dez vezes mais materiais por profundidade (0.14.1)

Todos os 1.000 pagamentos de avanço, incluindo a troca de mina e a conclusão final, passam a exigir exatamente dez vezes as quantidades anteriores de Pedra e minério principal. Exemplo inicial: 360 Pedra e 75 Bauxita passam a 3.600 Pedra e 750 Bauxita. A distribuição relativa entre as etapas é preservada. Forja, vendas e produção dos mineradores conservam seus próprios valores.

`BALANCE_COST_MULTIPLIER=10` aplica o aumento depois do arredondamento, garantindo a multiplicação exata de cada custo. `BALANCE_VERSION=resources-v2` rejeita confirmações antigas no servidor. A atualização da versão do balanceamento não retira níveis liberados nem cobra novamente por eles; os itens, saldos e preferências de avanço existentes são mantidos.

Os arquivos `public/balance-levels.csv` e `public/balance-blocks.csv` mostram os novos valores. O relatório anterior de 500 jornadas está arquivado em `docs/balance-resources-v1.json`; suas medianas não são apresentadas como estimativas dos novos custos. O relatório atual indica explicitamente que não houve nova amostra temporal de 500 jornadas. O painel do jogo continua estimando a próxima etapa pela produção real da equipe. A ferramenta de calibração respeita o multiplicador, e a duração máxima do simulador acompanha os custos maiores.

Verificação desta mudança: comparação exata dos 2.000 custos contra a tabela anterior, preservação de save existente, rejeição de confirmação resources-v1, 88 testes de lógica, TypeScript e duas jornadas completas de verificação (1.000 etapas cada). Os testes de equivalência entre sessões receberam janelas mais longas para observar desbloqueios com os novos preços.

## Trinta visuais de mineradores (0.15.0)

Foram acrescentadas doze aparências originais em pixel art, totalizando trinta. Os novos personagens incluem uma escavadora de trança acobreada, um anão de barba cobalto, uma mineira de lenço bordô, um prospector ruivo de óculos, uma veterana de avental vinho, uma exploradora élfica, uma prospectora do deserto, um anão de armadura de cobre, um espeleólogo de capacete azul, uma exploradora de tranças menta, um veterano de turbante violeta e uma mineira ruiva de capuz azul.

Os dois novos atlases transparentes, `public/art/miners-guild-atlas.png` e `public/art/miners-frontier-atlas.png`, foram criados com a ferramenta integrada `image_gen.imagegen`. Cada um contém seis personagens e quatro poses por personagem: preparação, levantar, golpe e recuperação. Os prompts completos estão em `public/art/miners-guild-frontier-prompts.txt`. Os PNGs originais gerados foram copiados sem edição; seus canais alfa são preservados.

Os IDs 0–17 e seus três atlases permanecem iguais. Os novos IDs 18–29 entram no sorteio existente de contratos e descobertas, com os mesmos atributos, raridades, XP e regras de contratação. Saves conservam a aparência de cada personagem já possuído. Mina, inventário, contratos, cartas e mercado usam o mesmo resolvedor de aparência.

A galeria na aba Equipe mostra os trinta visuais animados e destaca os doze novos. Os recortes por fileira mantêm escala e alinhamento entre as poses. Máscaras retangulares de conteúdo por quadro, medidas das regiões conectadas do alfa, impedem que fragmentos de fileiras vizinhas apareçam na animação; o recorte é aplicado pelo renderer sem alterar as imagens e respeita o espelhamento na mina.

Validação: 88 testes de lógica, TypeScript e build, conferência de 120 quadros, alcance das trinta aparências em 3.000 sementes, preservação dos IDs salvos, transparência real dos dois PNGs e revisão da galeria no navegador sem erros de console.

## Quarenta e duas aparências de mineradores (0.16.0)

Mais doze personagens originais foram acrescentados, levando a coleção de trinta a quarenta e duas aparências. A nova turma inclui anão mecânico, prospector goblin, engenheira de cabelos prateados, perfurador de monóculo, mineira de tranças carmesim, autômato de latão, anão de barba musgo, prospectora de cabelo azul, espeleóloga élfica, veterano de gorro violeta, mineira de lanterna rubi e anão de elmo de aço.

Os novos IDs 30–41 usam `public/art/miners-machinery-atlas-v2.png` e `public/art/miners-relic-atlas-v2.png`. Cada atlas contém seis personagens com quatro poses de mineração e transparência real. As artes e seus ajustes de fundo e espaçamento foram feitos com a ferramenta integrada `image_gen.imagegen`; os prompts iniciais e de edição estão em `public/art/miners-machinery-relic-prompts.txt`. As versões finais geradas foram copiadas sem alterações de pixels. As primeiras tentativas ficaram apenas nos arquivos locais de trabalho.

Os trinta personagens anteriores conservam IDs, nomes de aparência, fontes, recortes e máscaras. Os novos desenhos participam dos contratos e das descobertas existentes e aparecem no inventário, no mercado, nas cartas e na mina. Aparência continua independente de raridade e atributos; não concede bônus adicionais. A galeria destaca somente as doze adições mais recentes e calcula sua contagem pelo catálogo.

Verificação: 88 testes de lógica aprovados, TypeScript, build, 168 quadros conferidos, igualdade dos 120 quadros anteriores, alcance das 42 aparências em 5.000 sementes, preservação de visuais salvos e revisão da galeria animada no navegador sem erros de console.

## Coleção de goblins mineradores (0.17.0)

Seis goblins originais foram acrescentados, totalizando 48 aparências de mineradores e sete visuais goblins quando incluído o prospector anterior. Os novos personagens são o capataz de capacete âmbar, a goblina de coque violeta, o veterano de barba branca, o goblin de moicano vermelho, a goblina de capuz marfim e o goblin das galerias geladas. Cada um possui quatro poses de mineração e participa dos contratos e descobertas existentes.

`public/art/miners-goblins-atlas-v2.png` foi gerado e ajustado pela ferramenta integrada `image_gen.imagegen`, com transparência real e picaretas completas. Os prompts de criação e ajuste estão em `public/art/miners-goblins-prompts.txt`. O PNG final foi copiado sem alterações de pixels. Recortes e máscaras foram medidos pelas silhuetas completas, acomodando a distribuição real das fileiras sem cortar capuzes ou ferramentas. Os IDs 0–41 e seus 168 quadros permanecem iguais.

Equipe → Galeria de mineradores oferece os filtros Todos e Goblins. O filtro Goblins reúne os seis novos personagens e o prospector goblin já existente. A galeria destaca somente as adições recentes e respeita a preferência de efeitos reduzidos. Mina, cartas, inventário e mercado usam o mesmo resolvedor de aparência. Raridades, atributos, passivas, XP e custos seguem as regras existentes; saves conservam seus visuais.

Validação: 88 testes de lógica aprovados, TypeScript e build; 192 quadros conferidos, preservação dos 168 anteriores, 48 aparências alcançadas em 5.000 sementes, manutenção de personagens salvos e revisão do filtro mostrando sete goblins animados sem erros de console.

## Elfos mineradores (0.18.0)

Seis novos elfos mineradores em pixel art foram acrescentados: prospector da floresta, mineira lunar, elfo de cabelos acobreados, escavadora de capuz marfim, veterano de óculos dourados e elfa das profundezas. A coleção soma 54 aparências; o filtro Elfos reúne os seis novos e os três visuais élficos anteriores, enquanto o filtro Goblins conserva seus sete personagens.

O atlas `public/art/miners-elves-atlas.png` foi criado pela ferramenta integrada `image_gen.imagegen`, com transparência real e quatro poses por personagem. O prompt completo está em `public/art/miners-elves-prompts.txt`. A imagem final mede 1254×1254 pixels e foi copiada sem edição. A medição das silhuetas usa limites inteiros de colunas para acomodar dimensões que não são divisíveis por quatro; os recortes e máscaras normalizados seguem as posições reais das figuras e preservam alinhamento e escala entre as poses.

Os IDs 0–47 e seus 192 quadros permanecem iguais. Os novos IDs 48–53 entram nos sorteios de contratos e descobertas existentes, com os mesmos sistemas de atributos, raridade e XP. Mina, inventário, cartas e mercado usam o mesmo desenho. Saves conservam todos os visuais já possuídos.

Validação: 88 testes de lógica, TypeScript e build; 216 quadros conferidos nas dimensões reais dos atlases, igualdade dos 192 anteriores, alcance dos 54 visuais em 5.000 sementes e preservação dos personagens salvos. O filtro Elfos foi revisado no navegador com nove personagens animados e nenhum erro de console.

## Aba de catálogo de mineradores (0.19.0)

O menu lateral do mundo de teste agora tem uma aba Mineradores com contador dinâmico de aparências. Ela abre diretamente o catálogo completo dos 54 visuais criados, sem exigir que o jogador possua suas cartas. As animações de mineração, os nomes e a identificação da coleção ficam visíveis em uma grade. A galeria expansível da Equipe continua disponível usando o mesmo componente.

`MinerGallery` possui modo independente para o catálogo. Busca por nome ignora maiúsculas, espaços externos e acentos; os filtros Todos, Goblins e Elfos combinam com a busca e mostram a quantidade de resultados. Uma busca vazia de resultados oferece o botão Mostrar todos os mineradores. As animações respeitam a preferência de efeitos reduzidos e são encerradas ao sair da aba.

O catálogo apresenta aparências reais do jogo, com os mesmos sprites das cartas, da mina e do mercado. Raridades e atributos continuam pertencendo aos personagens gerados, sem valores fictícios fixados em cada desenho. Abrir e filtrar o catálogo são ações locais da interface. A barra lateral pode rolar em telas menores para manter todas as abas acessíveis.

Validação: 88 testes de lógica, TypeScript e build. No navegador, a aba independente mostrou 54 cartões, a busca sem acentos por anao mostrou oito aparências, os filtros mostraram sete goblins e nove elfos, e a recuperação da busca sem resultados funcionou sem erros de console.
## Seis novas famílias de mineradores (0.20.0)

Os seis atlases enviados pelo jogador acrescentam 36 aparências: seis Monstros, seis Slimes, seis Aliens, seis Animais, seis Orcs e seis Anões. A coleção agora contém 90 personagens e 360 poses. Cada PNG original foi copiado para `public/art/miners-{monsters,slimes,aliens,animals,orcs,dwarves}-atlas.png` sem alterar os pixels. A origem dos arquivos, dimensões, transparência e recortes estão em `public/art/asset-manifest.json`.

A aba Mineradores e a galeria da Equipe oferecem filtros para as seis famílias novas, além de Goblins e Elfos. Anões reúne os seis novos e os oito anteriores. Os personagens participam do sorteio normal de contratos e descobertas e compartilham o renderer das cartas, inventário, mercado e mina. Raridade, atributos, passivas, XP, custos e progressão mantêm as regras existentes. Os IDs 0–53 e seus 216 quadros conservam nomes, imagens e recortes.

Recortes por silhueta mantêm escala e alinhamento entre as quatro poses. Máscaras de contorno nas quatro colunas dos animais separam orelhas e ferramentas que ultrapassam os intervalos entre fileiras. O renderer aplica os limites e exclui pequenos fragmentos isolados sem editar o PNG original.

Validação: 88 testes de lógica, TypeScript, preservação dos 216 quadros anteriores, alcance de todas as 90 aparências em 10.000 sementes e revisão visual dos filtros e das 24 poses dos animais usando o renderer do jogo.

## Correção das imagens dos Orcs (0.20.1)

Os seis Orcs conservam a arte enviada pelo jogador e os IDs 78–83. As 24 poses agora usam máscaras que separam as fileiras e eliminam fragmentos de outros personagens. Cada pose recebe um recorte próprio, mantendo a mesma escala por personagem e alinhando os pés para evitar saltos de posição durante a mineração. O PNG original permanece idêntico ao arquivo enviado. As outras 84 aparências e seus 336 quadros não mudam.

Verificação: o diagnóstico reproduziu pixels de outra silhueta em duas poses antes da correção; após o ajuste, todas as 24 poses mostram somente o próprio Orc. Os quadros foram conferidos visualmente no navegador usando o renderer do jogo.

## Mineração sem saltos entre poses (0.20.2)

Os 84 visuais adicionados depois dos seis originais recebem janelas por pose com um ponto de apoio comum e escala constante por personagem. Isso elimina o deslocamento lateral e vertical causado pelo espaçamento diferente dos desenhos no atlas. Pés, bases dos slimes e apoios de criaturas ficam registrados no mesmo ponto durante o ciclo completo, inclusive quando o personagem olha para a esquerda.

`lib/game/miner-alignment.mjs` contém as janelas normalizadas por atlas, personagem e pose. `minerFrame` aplica esses dados para todas as superfícies que usam o renderer compartilhado: mina, galeria, cartas, inventário e mercado. Os primeiros seis personagens mantêm seus recortes originais. As imagens, IDs e regras de produção, XP, atributos e raridades permanecem iguais.

A verificação mede os apoios nos PNGs, confere os 336 quadros adicionados, preserva os 24 quadros originais e compara o resultado no navegador com o ciclo dos primeiros personagens. Dez casos de regressão usam pontos físicos dos arquivos de imagem para detectar saltos ou mudanças de escala em ambos os sentidos.

## Baús da Expedição (0.21.0)

Baús e chaves são encontrados em qualquer mina, com uma tentativa por minuto equivalente de atividade da conta: 3% para baú e 2% para chave, independentemente do tamanho da equipe. Offline segue 25% por até 24 horas; sem mineradores trabalhando não há tentativas. Não há compra de tentativas. Os contadores determinísticos são independentes dos drops de cristais, essências, ferramentas e encontros de mineradores.

A aba Baús apresenta a arte fechada, abrindo e aberta, e uma roleta horizontal de cartas com desaceleração e marcador central. Um baú e uma chave revelam um minerador de nível 1 na reserva, com atributos e uma das seis passivas sorteados pelo servidor. Todos os 90 visuais podem aparecer em qualquer raridade liberada. Raros são liberados na mina 11, Épicos na 31, Lendários na 61 e Míticos na 91, seguindo os marcos existentes. Na mina 91+, as chances são 60%, 30%, 8%, 1,7%, 0,27% e 0,03%; antes disso, somente as raridades liberadas entram e os pesos são normalizados. As chances atuais ficam visíveis na tela.

O consumo e a adição ao inventário acontecem na mesma gravação transacional, antes da animação. O servidor usa entropia nova, independente dos campos enviados pelo cliente. A roleta só revela o resultado já salvo. A recompensa pendente persiste ao recarregar, fechar a aba ou perder a resposta. Uma nova abertura fica bloqueada até a confirmação do prêmio anterior. A confirmação não concede outra carta nem consome itens. Ledger e controle de versão impedem consumo duplicado por cliques, requisições repetidas e abas concorrentes.

Inventário → Baús e chaves mostra os dois itens em stacks com tooltip e atalho para abrir. O minerador recebido aparece em Inventário → Mineradores e segue as regras normais de equipamento, XP e passivas. O modo de efeitos reduzidos revela o resultado com uma transição curta; a preferência de movimento reduzido do sistema também é respeitada.

`public/art/miner-chest-atlas.png` e `public/art/miner-chest-key.png` foram criados pela ferramenta integrada de geração de imagens, com transparência real, no estilo ilustrado dos mineradores. O atlas tem três células de 724×724 com base alinhada; a chave tem 1254×1254. Os prompts e a procedência estão em `public/art/miner-chest-prompts.txt`. Os PNGs gerados foram copiados sem alterar os pixels.

Testes novos: `tests/chests.test.mjs` cobre migração, probabilidades, entrega e consumo, independência das passivas, persistência, duplicatas, cadência offline e stacks. Para integração, gere `node tests/chests-fixture.mjs .sites-runtime/chests-fixture.sql`, aplique somente no D1 local isolado e execute `node --test tests/chests.api.integration.mjs`. Não há endpoint de concessão de baús ou chaves em produção.

Validação da versão: 108 testes de lógica, 13 testes de API existentes e três novos testes de abertura concorrente em Worker/D1 locais, TypeScript e build. No navegador, o marcador terminou com desvio de zero pixels do centro da carta premiada; a mesma carta foi conferida no inventário e recuperada após recarregar a página, sem consumo adicional.

## Baús e chaves negociáveis (0.21.1)

Inventário → Baús e chaves permite selecionar a quantidade do stack e anunciar tanto Baús da Expedição quanto Chaves da Expedição. O mercado oferece categorias Baús e Chaves, arte própria nos lotes, estoque disponível e escolha entre Ouro e Lumita. O preço é do lote inteiro e a taxa permanece em 5% após a venda.

Os dois tipos usam os mesmos identificadores de item no inventário e no mercado. Publicar retira apenas a quantidade anunciada do estoque livre; abrir baús não pode consumir itens reservados. Cancelar devolve o lote; comprar transfere a quantidade para o estoque do comprador, que pode usar os itens normalmente. Probabilidades de drop e abertura permanecem iguais. O resultado de um baú é sorteado somente ao abrir e segue o progresso do comprador.

Guardas transacionais, controle de versão e ledger protegem anúncios, cancelamentos e compras contra repetição e concorrência. Os testes de `tests/chest-market.api.integration.mjs` cobrem os dois itens nas duas moedas, cancelamento, compradores simultâneos, disputa entre anunciar e abrir e quantidades inválidas. As fixtures de `tests/chest-market-fixture.mjs` devem ser aplicadas somente em D1 local isolado.

Validação: 111 testes de lógica e 20 testes de API em Worker/D1 locais aprovados, TypeScript e build. A revisão no navegador confirmou o atalho do inventário, a publicação de baús em Ouro e de chaves em Lumita, a arte nos lotes e a retirada de anúncio.

