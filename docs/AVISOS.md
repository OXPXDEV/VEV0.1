# Central de avisos — 0.40.0

## Criar uma mensagem

1. Entre com uma conta incluída em `ADMIN_USER_IDS` e abra o painel administrativo.
2. Acesse **Anúncios** e clique em **Novo aviso**.
3. Escolha Recado, Atualização ou Manutenção e prioridade Normal, Importante ou Urgente.
4. Preencha título e mensagem em português. As abas English e Español são opcionais; campos vazios usam o texto em português. A prévia acompanha a aba de idioma escolhida.
5. Defina o início e, se necessário, o término. O formulário usa o fuso horário do navegador; o servidor recebe os instantes em milissegundos UTC.
6. Confira a prévia, marque **Aviso ativo para os jogadores** e salve. Sem essa marcação, o aviso permanece rascunho. Criações recebem um motivo automático de auditoria; edições exigem o motivo no topo do painel.

Salvar uma edição cria uma nova versão, inclusive ao ativar/inativar. Se a versão estiver ativa no período configurado, os jogadores poderão recebê-la novamente. Para retirar um recado, edite e desmarque o estado ativo; os textos anteriores e as leituras ficam no histórico. Não existe exclusão definitiva pela interface.

## Exibição para o jogador

O jogo consulta `/api/announcements` ao iniciar, ao voltar à página e a cada 30 segundos enquanto ela estiver visível. Avisos ativos, dentro do período e ainda não lidos são apresentados por prioridade, do mais alto para o mais baixo. Há uma mensagem por janela; continuar abre a próxima pendente. O sino permite rever todos os avisos que continuam ativos, incluindo os já lidos.

O tutorial, o resumo offline, as confirmações e uma abertura de baú em andamento não são sobrepostos pelos recados. A janela aguarda essas interações. O teclado fica dentro da janela; Escape ou o botão de fechar registram a leitura. A mineração permanece em execução.

O registro de leitura fica no servidor por conta, aviso e versão. Recarregar ou usar outro dispositivo não deve repetir uma versão já lida. Abas já abertas podem demorar até a próxima consulta para reconhecer uma leitura feita em outra aba. Se a confirmação falhar por falta de conexão, uma fila no armazenamento local do navegador tenta sincronizar posteriormente; ela fica separada por conta. Sem acesso ao armazenamento local, essa fila dura somente a sessão da página.

## Persistência e segurança

- `game_announcements`: conteúdo, versão, prioridade, estado e período.
- `announcement_reads`: identidade autenticada do leitor, aviso, versão e instante da leitura.
- `announcement_audit`: autor, motivo e conteúdo anterior/posterior das alterações.

A migration `0006_announcements.sql` é aditiva e idempotente; o início da aplicação aplica as sete migrations. A cópia compatível com Sites também inicializa essas tabelas com `IF NOT EXISTS`. Nenhuma tabela de inventário, saldo, progressão ou economia é alterada pelo sistema de avisos.

A leitura exige autenticação e o servidor usa a identidade da sessão. A publicação exige permissão de administrador e origem válida. Versões antigas são rejeitadas; gravações e auditoria usam a transação e os controles de concorrência existentes. Repetir a mesma chave de operação não cria avisos duplicados. O conteúdo é texto simples e não executa HTML ou scripts.

Limites: título com até 100 caracteres, mensagem com até 6.000, no máximo 500 avisos cadastrados e 100 ativos. Avisos futuros não aparecem antes do início, e avisos expirados deixam de aparecer, mesmo se não lidos. Não há envio de push para o navegador fechado, e-mail ou notificação externa.

Código principal: `lib/game/announcements.mjs`, `app/api/announcements/route.ts`, `app/components/AnnouncementCenter.tsx`, `app/components/AnnouncementManager.tsx` e `app/styles/announcements.css`. O pacote não inclui mensagens cadastradas nem leituras de jogadores; crie os avisos no banco do seu ambiente de publicação.
