# Tutorial e expansão da equipe — 0.39.0

## Início de novas contas

O backend cria contas reais por `createPlayerState`, sem minerador ou picareta escondidos. `createState` mantém um estado já iniciado para simulações, testes do motor e o NPC comerciante; não é usado para criar jogadores reais. O reset administrativo autorizado também usa `createPlayerState`.

O tutorial possui sete etapas: receber o kit, abrir o baú com roleta, equipar a carta, observar a primeira pedra, conhecer inventário, forja e exploração. O kit é um Baú de Mineração comum (o baú simples do tutorial) e uma Chave de Mineração compatível, ambos itens reais do inventário. A abertura usa as mesmas regras e animação do restante do jogo, sorteando um minerador de nível 1 com aparência, atributos, raridade e passiva. O primeiro slot fornece a picareta básica existente ao equipar a carta.

O estado `tutorial` é salvo na conta. Solicitar o kit novamente, abrir várias abas ou repetir a operação não concede outro kit. O último baú e a última chave ficam protegidos contra anúncio no mercado até receber o primeiro minerador. A abertura inicial aceita somente um Baú de Mineração; compras de mineradores no mercado e compras na loja ficam disponíveis após esse primeiro recebimento. A etapa de mineração exige que o servidor registre ao menos um bloco minerado pelo aliado inicial.

Minimizar permite consultar as telas e retomar. Contas anteriores não recebem outro minerador ou kit; o botão de ajuda abre um tour demonstrativo que não consome itens nem altera a equipe, mesmo havendo uma recompensa pendente.

## Slots de novas contas

Slots 1 e 2 são gratuitos. Slots 3–10 usam Ouro; slots 11–20 usam Lumita. As duas categorias são independentes e exigem a compra do anterior na mesma categoria. Todos os preços são validados pelo servidor, sem aceitar um valor informado pelo cliente.

| Slot | Preço | Moeda |
| --- | ---: | --- |
| 3 | 25.000 | Ouro |
| 4 | 100.000 | Ouro |
| 5 | 400.000 | Ouro |
| 6 | 1.600.000 | Ouro |
| 7 | 6.400.000 | Ouro |
| 8 | 25.600.000 | Ouro |
| 9 | 102.400.000 | Ouro |
| 10 | 409.600.000 | Ouro |
| 11 | 2.500 | Lumita |
| 12 | 6.000 | Lumita |
| 13 | 15.000 | Lumita |
| 14 | 35.000 | Lumita |
| 15 | 80.000 | Lumita |
| 16 | 180.000 | Lumita |
| 17 | 400.000 | Lumita |
| 18 | 900.000 | Lumita |
| 19 | 2.000.000 | Lumita |
| 20 | 4.500.000 | Lumita |

Os valores ficam em `GOLD_SLOT_PRICES` e `LUMITA_SLOT_PRICES`, em `lib/game/engine.mjs`. O painel administrativo admite 2–20 espaços e mantém os controles de equipe existentes.

## Contas antigas e contratação

A conversão para `teamSlotVersion: 2` preserva o terceiro slot antes gratuito, assim como todos os demais já liberados. Internamente, aquele slot é representado como o primeiro espaço por Ouro já possuído, sem descontar saldo. A conversão roda uma única vez; um save com 20 espaços continua com 20. Nenhum perfil existente foi resetado para a implementação.

Os botões e ofertas de contratação foram removidos da área do jogador. A ação antiga `hire` retorna erro mesmo chamada diretamente. As cartas continuam disponíveis por baús, descobertas nas minas, mercado, loja e recompensas configuradas pelo administrador. Missões que usam o identificador histórico `hired` exibem “Mineradores recebidos” e contam recebimentos por baús, descobertas, mercado e entregas do catálogo, preservando os IDs e os resgates anteriores das missões.

Sem dependências novas ou migrations SQL. O jogo continua em mundo de teste, com moedas fictícias e pagamentos reais desativados.
