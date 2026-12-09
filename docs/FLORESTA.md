# Florestas — versão 0.42.0

## Acesso e trabalho

FLORESTA fica disponível desde o início. O tutorial próprio entrega uma única vez um baú, uma chave e um Machado de Madeira. O primeiro baú garante raridade comum e sorteia aparência/passiva; não há contratação direta. Mineração, pesca e floresta usam equipes e relógios independentes, com Ouro, Lumita e serviços compartilhados.

Há 100 florestas, dez níveis internos em cada uma, seis espécies exclusivas por floresta e dez biomas. Cada mapa isométrico tem 48 × 36 células e 96 árvores com posições estáveis por semente. Caminhos conectam todos os pontos de corte à cabana. Cada árvore fica reservada a um único lenhador.

O ciclo é caminhar, cortar a árvore destacada, derrubar, recolher um feixe, transportar, aguardar uma das quatro posições do baú e depositar. **Madeira, materiais, baús, chaves e XP só são creditados após o depósito.** Golpes reduzem a vida da árvore visível. Interromper um corte preserva o dano. Transportadores não podem ser retirados, anunciados nem trocar de machado. Mudar de mapa/nível suspende novos cortes e termina as entregas pendentes antes da mudança.

Árvores cortadas deixam tocos e brotos. Crescem após 45/60/75/90/105/120 segundos de produção efetiva, da comum à mítica. Só no crescimento é sorteada a nova espécie. O mapa mostra quantidades e percentuais reais, incluindo tocos e brotos, separadamente das chances nominais.

## Equipe e ferramentas

São 18 aparências de nove famílias, seis raridades e seis passivas: +8% Força, +8% Agilidade, +10% Sorte, +8% Eficiência, aura +3% Agilidade sem acumular e +10% XP. A equipe tem dois espaços gratuitos, oito por Ouro e dez por Lumita; preços crescentes editáveis no admin, independentes das outras profissões. Não é preciso comprar os espaços de Ouro para comprar os de Lumita.

O nível máximo é 20, com a mesma curva de 3.780 XP dos trabalhadores existentes. Entregar concede XP pelo tempo efetivo do ciclo, aproximadamente um XP/minuto por trabalhador, mais a passiva. Cada nível sorteia bônus de 0,5%, 1% ou 1,5% em cada atributo. Força reduz golpes, Agilidade melhora golpes/caminhada, Sorte aumenta materiais raros e Eficiência aumenta o feixe/acelera depósito.

Os 25 machados cobrem grupos de quatro florestas. É possível fabricar várias unidades individuais. Receitas usam exclusivamente Ouro, madeiras e materiais florestais. A próxima ferramenta usa madeiras comuns/incomuns da última floresta do grupo anterior. Ingredientes comprados ou entregues por admin não revelam a receita: é necessário coletar cada madeira exigida. O machado inicial gratuito evita dependência circular.

## Chances iniciais

| Resultado | Chance por árvore entregue |
| --- | ---: |
| Fibra Vegetal | 20% |
| Resina | 8% |
| Âmbar | 0,5% |
| Cristal Silvestre | 0,05% |
| Baú da Floresta | 0,2% |
| Chave da Floresta | 0,3% |

Os sorteios são independentes. Sorte aplica bônus aos dois materiais raros. A quantidade dos materiais considera Eficiência. Espécies usam pesos 70%, 23%, 5,5%, 1,2%, 0,28%, 0,02%. Baús seguem a pesca: 60%, 30%, 8%, 1,7%, 0,28%, 0,02%. O baú recebe o mesmo sistema de roletas, até cinco simultâneas, com resultado determinado no servidor. A espécie cortada determina a madeira, sem segundo sorteio escondido.

## Progressão e calibração

As 1.000 etapas exigem XP de exploração e madeiras comuns/incomuns da floresta atual; não exigem madeiras raras. XP de exploração só conta na fronteira desbloqueada, enquanto revisitas continuam rendendo recursos e XP individual. XP fica limitado ao requisito da etapa. Avançar paga as madeiras e zera esse XP. Avanço automático é opcional e começa desligado; visitas manuais o desligam.

`forest-balance.mjs` reutiliza os tempos das minas, o multiplicador vigente de dez vezes dos custos e os fatores calibrados em blocos de três, incluindo os ajustes iniciais. As quantidades são calculadas pelas taxas florestais de corte, caminhada, rendimento e depósito. XP e madeira têm a mesma janela de referência, acumulados em paralelo. A equipe de referência cresce de três a dez trabalhadores, com ferramenta correspondente e atributos fixos. A previsão exibida usa a equipe atual e é estimativa; raridade, trajetos e fila variam.

O relatório `public/forest-balance-report.json` mede as florestas 1–100 nos níveis 1/10, com duas sementes e simulações de uma hora após aquecimento. As taxas observadas ficaram entre 84,4% e 108% das taxas estimadas. O validador aceita 80–120%. Ele mede a produção, não representa uma simulação contínua de meses de toda a jornada.

```sh
npm run test:forest-balance
node tools/validate-forest-balance.mjs --full --report
```

## Persistência e operações

O estado adicional é `player.state.forest`. Saves anteriores são preservados; nenhuma migration SQL destrutiva é necessária. Configuração global usa `shop_settings` com ID `forest`; versões e auditoria usam a infraestrutura existente. Mapas inativos são compactados sem perder espécies, vida, geração e crescimento. Carga em transporte e fila permanecem no save. Recarregar ou voltar ao mapa não sorteia árvores de novo nem repete entregas.

O servidor liquida os três sistemas antes das ações e valida ferramentas, receitas, pagamentos, desbloqueios e entregas. Transações, versões do jogador e chaves de idempotência protegem compras, vendas e abertura de baús. IDs individuais acompanham trabalhadores/ferramentas no mercado. Madeira travada não pode ser vendida nem anunciada; travar recolhe anúncios existentes. Vender tudo usa confirmação e cotação exata.

Online produz a 100%; offline a 25%, limitado às primeiras 24 horas reais desde a presença online. Caminhada, fila e crescimento usam esse mesmo relógio. Nenhum recurso é creditado por previsão do navegador: a animação apenas projeta o estado confirmado do servidor.

Admin → Floresta edita probabilidades, crescimento, resistência, rendimentos, receitas, ferramentas, progressão e espaços, e entrega itens/cartas com auditoria. O catálogo também integra loja, pacotes e mercado em Ouro ou Lumita. Todos os novos catálogos e telas têm português, inglês e espanhol. Sprites usam recortes medidos e âncoras de pés por pose para evitar saltos e imagens cortadas.

## Verificação e publicação

Os testes cobrem entrega exata, interrupções, reservas, quatro filas, 20 trabalhadores, recarga, produção offline, receitas alcançáveis, pagamentos, configurações e comércio concorrente pela API. A versão Sites compartilha regras/UI/arte e preserva seus adaptadores Cloudflare; esta distribuição preserva Next/Supabase/SQLite. Prévia e testes usam banco isolado, sem alterar dados reais. Enviar ao GitHub e exportar ZIP não publica o jogo.
