# Administração do mundo de teste

O painel `/admin` usa a autenticação existente do Sites. A variável secreta de runtime `ADMIN_USER_IDS` contém os IDs autenticados autorizados, separados por vírgulas. Sem configuração, todo acesso é negado. O perfil principal foi configurado por ID no ambiente de produção; nomes e dados enviados pelo cliente nunca concedem permissão. Os segredos são configurados pelo gerenciador de ambiente do Sites e exigem uma nova implantação para entrar em vigor.

O menu do jogo consulta apenas a elegibilidade do próprio usuário. A página e todas as operações da API verificam a autorização novamente no servidor. O painel atende exclusivamente o realm `test`; o balcão do sistema é somente leitura.

Os catálogos usam as definições reais do jogo. É possível ajustar estoque, descobertas de receitas, saldos, profundidade, espaços, mineradores, ferramentas, encantamentos, equipe e situação do jogador. A retirada administrativa de anúncios devolve o lote reservado ao vendedor. Reiniciar uma expedição exige a confirmação `RESETAR` e encerra seus anúncios ativos.

Cada alteração exige motivo, chave idempotente e versão esperada do jogador. Estado, anúncios, histórico e registro de auditoria são gravados na mesma transação. A auditoria guarda os estados anterior e posterior. Desfazer só funciona enquanto a versão do jogador e os anúncios afetados continuam correspondendo ao ajuste; sincronizações e novas ações impedem restaurar dados antigos sobre ações posteriores.

`drizzle/0001_admin_audit.sql` documenta a tabela e seus índices. Em instalações existentes, a primeira leitura autorizada cria essa estrutura de forma idempotente. A suspensão interrompe ações e produção e não acumula rendimento retroativo; o administrador principal não pode suspender a própria conta.

Validação: `npm test`, `npm run typecheck`, `npm run build` e `node --test tests/admin.api.integration.mjs` contra um Worker local isolado com `ADMIN_USER_IDS=admin-api-owner`. Os testes de API recusam destinos externos. Não executar testes de escrita em produção.
