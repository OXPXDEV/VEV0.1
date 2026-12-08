# Pesca — versão 0.41.0

MINA e PESCA ficam no topo. Descobrir a **mina 5** libera o rio permanentemente; o nível interno da primeira mina não libera pesca. As duas profissões produzem juntas. Ouro, Lumita, inventário, mercado e loja são compartilhados, enquanto equipes, espaços, equipamentos e progressão são independentes.

## Primeiro pescador

O tutorial entrega uma única vez um Baú de Pesca, uma Chave de Pesca e uma Vara de Bambu. O primeiro baú garante um pescador comum, com aparência e passiva aleatórias. Equipe-o no primeiro espaço: a vara inicial livre é equipada automaticamente. Os novos pescadores vêm de baús, mercado ou entregas da administração; não há contratação direta.

São 18 aparências de nove famílias. Cada pescador possui Controle, Agilidade, Sorte e Eficiência, uma de seis passivas e nível máximo 20. A raridade multiplica atributos. Cada nível concede pequenos bônus determinísticos de 0,5%, 1% ou 1,5% por atributo, registrados no histórico. A curva de XP é a mesma dos mineradores: 3.780 XP até o nível 20, aproximadamente 63 horas de trabalho online sem bônus. O tempo do ciclo concluído conta como XP; a passiva de aprendizado concede 10% adicional.

## Captura e armazenamento

O ciclo salvo no servidor é: caminhar até uma posição livre → lançar a linha → esperar → recolher um peixe → carregar pela margem → aguardar a fila → chegar ao baú → depositar → escolher outro ponto. Existem 48 pontos nas margens, uma ponte e quatro posições de atendimento no baú, com fila por ordem de chegada. O pescador sempre leva um peixe por viagem.

**Somente o depósito credita o peixe e seus materiais/baús/chaves ao inventário.** A captura em trânsito, o caminho, o momento de cada fase, a fila e a identidade da entrega ficam no estado persistido do jogador. Fechar ou recarregar a página continua a mesma entrega. Enquanto houver captura em trânsito, o pescador não pode ser retirado, trocar de vara ou ser anunciado. O depósito libera o equipamento para alterações até a próxima captura.

O baú ao lado da cabana é permanente e abre o armazenamento. O Baú de Pesca do inventário é um consumível distinto, aberto com chave para obter cartas. A cabana abre a oficina de varas.

Agilidade reduz caminhada, lançamento e espera. Controle e a vara reduzem recolhimento. Eficiência melhora a quantidade de materiais e reduz o depósito, sem multiplicar peixes. Sorte aumenta os pesos das raridades rara ou superiores até 2×, seguida da normalização das chances. A passiva de equipe concede 3% de Agilidade e não acumula.

## Progressão e economia

Há 60 espécies, seis introduzidas por nível de maestria. Distribuição: 20 comuns, 15 incomuns, 10 raras, 8 épicas, 4 lendárias e 3 míticas. Cada captura considera espécies de nível até o menor valor entre maestria global e nível da vara. A coleção mostra a chance exata para o pescador e equipamento selecionados, incluindo normalização e Sorte; espécies inacessíveis mostram 0%.

Os pesos iniciais por raridade são 70%, 23%, 5,5%, 1,2%, 0,28% e 0,02%, redistribuídos entre as raridades disponíveis. A maestria vai até 10; limiares acumulados: 0, 60, 180, 420, 840, 1.500, 2.400, 3.600, 5.400 e 7.800 XP. Vários pescadores aceleram a maestria em até 1,95× com 20 equipados; o XP individual continua independente.

As dez varas são fabricadas repetidamente com Ouro e materiais de pesca, nunca com minérios. Cada nível de maestria revela uma receita. Fibras de Junco têm chance base de 20% por captura; Escamas Resistentes, 8%; Pérolas de Rio, 0,5%; Cristais da Correnteza, 0,05%. As receitas avançadas usam materiais raros. Preços, controle e receitas são configuráveis no admin.

Até 20 pescadores equipados: dois espaços gratuitos, oito por Ouro (25.000; 100.000; 400.000; 1,6 milhão; 6,4 milhões; 25,6 milhões; 102,4 milhões; 409,6 milhões) e dez por Lumita (2.500; 6.000; 15.000; 35.000; 80.000; 180.000; 400.000; 900.000; 2 milhões; 4,5 milhões). As duas sequências são compradas independentemente e os preços podem ser alterados no admin.

Peixes e materiais empilham por espécie/tipo. Varas e pescadores têm identidades individuais e preservam atributos nas trocas. Peixes depositados podem ser vendidos à loja, travados ou anunciados. Vender tudo pede confirmação com uma cotação exata; alterações no estoque invalidam a cotação. Travar um peixe também retira e devolve os anúncios ativos daquele peixe. Mercado aceita Ouro ou Lumita com a taxa já existente de 5%.

## Baús e administração

Chance padrão de Baú de Pesca: **0,2% por captura**; Chave de Pesca: **0,3%**. São rolagens independentes, creditadas depois do depósito. Os baús normais sorteiam raridade em 60%, 30%, 8%, 1,7%, 0,28%, 0,02%. Aparência e passiva são independentes. O tutorial substitui apenas o primeiro sorteio de raridade por comum. É possível abrir de um a cinco baús com uma roleta por resultado. Custos e cartas são confirmados no servidor antes da animação; recarregar exibe as cartas já recebidas.

Admin → **Pesca** contém tempos, movimento, drops de baú/chave e materiais, pesos de raridade, custos de espaços, limiares de maestria, preço/dificuldade por peixe e receita/controle por vara. O catálogo possui imagens, nomes e descrições; o admin pode entregar itens ou cartas com raridade, nível e passiva. A loja oficial e seus pacotes incluem todos os itens de pesca. Ajustes exigem motivo, identidade de operação e versão atual, com auditoria.

## Persistência e integração

O estado de pesca reside em `players.state.fishing`. A inicialização é aditiva: saves anteriores preservam todos os dados de mineração. Configuração e auditoria usam as tabelas existentes `shop_settings` (id `fishing`) e `shop_audit`; não é necessário alterar ou apagar tabelas. Trocas usam o mesmo escrow e transações de saldo/versão do mercado. Nenhuma configuração de pesca concede acesso administrativo.

O servidor usa 100% do tempo online e 25% do offline, limitado a 24 horas reais após o fim da presença online. Caminhada, fila e depósito fazem parte desse tempo. Trocar de profissão não pausa a outra equipe. A prévia do canvas prevê animações a partir do último estado confirmado; ela não altera o inventário autoritativo. O relatório offline inclui peixes já depositados.

Arquivos principais: `lib/game/fishing*.mjs`, `lib/game/fishing-server.ts`, `app/components/Fishing*.tsx`, `app/styles/fishing.css`, `lib/i18n/fishing.mjs`, `public/art/fishing/`. Os atlas possuem células e âncoras medidas para evitar saltos entre poses. Arte, regras e interface são espelhadas na versão Sites; os adaptadores Next/Supabase/SQLite e Cloudflare continuam distintos.

Testes: `tests/fishing.test.mjs` cobre transporte, depósito, reload, offline, fila, caminhos, 20 trabalhadores, progressão, economia e itens. `tests/production.api.integration.mjs` valida autenticação, permissão do admin, configuração versionada, idempotência dos baús, entregas, mercado, proteção dos peixes e persistência após reiniciar o processo/proxy. Nenhum teste utiliza dados reais de jogadores.
