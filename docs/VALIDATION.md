# Verificações da exportação

Verificações finais da versão 0.40.0 realizadas localmente em 03/12/2026, com Node 24.22.3 e Next.js 16.5.0. A auditoria npm e a conferência inicial de instalação foram realizadas em 02/12/2026; localização, tutorial e avisos não acrescentam dependências.

| Verificação | Resultado |
| --- | --- |
| Testes de regras, tutorial, avisos, localização e adaptador de produção | **198 passaram**, zero falhas |
| Cópia compatível com Sites | **189 testes passaram**; tipos e build Vinext passaram |
| TypeScript (`npm run typecheck`) | Passou |
| Build Next.js com webpack | Passou; páginas, APIs e servidor standalone gerados |
| Integração (`npm run test:api`) | Passou, usando o servidor standalone real |
| Inicialização por scripts/start.mjs, healthcheck e tela de login | Passou, usando paths persistentes resolvidos e standalone |
| Instalação pelo lockfile (`npm ci --dry-run --ignore-scripts`) | Passou |
| `npm audit --omit=dev` | Zero alertas reportados nas dependências de produção no momento da auditoria |
| Recursos públicos | 45 arquivos, 53.614.950 bytes; SHA-256 idêntico à origem |
| Migrations | As sete migrations aplicadas; reaplicação preserva saves; checksums conferidos |
| Ambiente existente | Alterações somente nas cópias locais; nenhuma publicação, reset ou exclusão de dados reais |

A integração usa um provedor Supabase **simulado apenas no teste**, ligado em porta temporária local. A aplicação não contém bypass de autenticação. O SDK Supabase, as rotas de login, os cookies, `getUser()` e o servidor de produção são os mesmos da distribuição.

Fluxos exercitados na integração:

- Página principal e entrega de sprite público.
- APIs anônimas recusadas, tentativa de identidade por cabeçalhos antigos recusada, usuário comum impedido de administrar e administrador autorizado.
- Login por senha e cookies; logout por POST; origem indevida rejeitada.
- Depósito simulado simultâneo com a mesma chave creditado uma vez e uma entrada de ledger.
- Passe com 10 missões diárias, 10 semanais e 20 mensais; loja carregada.
- Upload administrativo de PNG e leitura autenticada da capa, com os mesmos bytes.
- Reinício completo do processo e manutenção do saldo salvo no SQLite.
- Frontend e backend em processos separados, autenticação e ações passando pelo proxy com segredo, acesso direto à API do backend recusado.
- Compra simultânea do mesmo baú sem duplicação e abertura com consumo/entrega do prêmio.

Não executados: implantação em Vercel/Railway, conexão com um projeto Supabase real, SMTP real, migração de contas existentes e testes de carga. Docker não está disponível neste ambiente; o runtime standalone que compõe a imagem foi executado e testado, mas a imagem Docker não foi construída aqui. As configurações de hospedagem estão preparadas para validação no provedor após configurar as variáveis.

Nenhum banco real, credencial do Sites, arquivo `.dev.vars`, estado local de desenvolvimento ou save de jogador integra a distribuição. Pagamentos reais permanecem bloqueados.

## Localização PT/EN/ES — 03/12/2026

Oito testes verificam integridade dos dicionários, interpolação de valores e confirmações, catálogo, passivas, missões, busca nos três idiomas, formatos numéricos, assinaturas de atualização e cobertura dos textos estáticos/dinâmicos das telas. As regras e os IDs internos permanecem iguais.

No navegador local foram conferidos português, inglês e espanhol, cabeçalho, configurações, inventário, busca por nome traduzido, avisos, indicador online e restauração do idioma após recarregar. O seletor compacto e o seletor nas configurações foram inspecionados visualmente; nenhuma mensagem de erro apareceu no console nessa conferência. A autenticação do provedor real continua dependendo da configuração descrita no README.

## Tutorial e slots — 03/12/2026

Seis testes específicos cobrem conta nova sem minerador oculto, kit concedido uma só vez, consumo do baú/chave, entrega permanente, repetição de abertura, retomada após recarregar, equipamento real, bloqueio de avanço sem mineração, conclusão sem prêmio duplicado, proteção dos itens iniciais contra venda e conversão idempotente dos slots antigos. Os testes existentes foram atualizados para a contratação desativada, dois espaços iniciais e os novos preços.

A integração HTTP de produção também cria uma conta vazia, faz duas solicitações concorrentes de kit com chaves de operação diferentes, confirma somente um par de itens, rejeita contratação e venda do kit, abre o mesmo baú concorrentemente, verifica somente um minerador, guarda o resultado e equipa a picareta inicial. As verificações anteriores de autenticação, persistência, mercado/loja, baús, proxy e permissões continuam passando.

No navegador local, o tour demonstrativo percorreu as sete etapas sem consumir a recompensa pendente da conta existente. Foram conferidos minimizar/retomar, navegação para equipe/inventário/forja/exploração, conclusão, ausência dos botões de contratação e tradução nos três idiomas, sem erros no console. O fluxo de concessão de uma conta nova foi validado pelos testes de regras e pela integração HTTP isolada, sem resetar o perfil existente para uma captura visual.

## Avisos e atualizações — 03/12/2026

Cinco testes de regras validam campos, limites, traduções com fallback, períodos de exibição e motivo de auditoria. Quatro testes com SQLite real cobrem prioridade, agendamento, leitura por jogador e versão, repetição/concorrência, edição com versão antiga, inativação sem exclusão, preservação de histórico e ausência de mudanças na economia do jogador.

A integração HTTP verifica autenticação para ler, permissão administrativa para publicar, criação concorrente idempotente, rejeição de origem externa, leitura vinculada à identidade autenticada (ignorando outro jogador informado no corpo), bloqueio de versão incorreta, edição que torna a mensagem novamente não lida, mensagens futuras ocultas e leitura preservada após reinício e acesso pelo proxy. As verificações anteriores de login, tutorial, economia, loja, baús e permissões continuam passando.

No navegador local foram conferidos sino/central vazia, formulário e prévia administrativa, criação de um aviso apenas de teste local, exibição automática em janela central durante a sessão e ao entrar, marcação como lido e ausência de repetição após recarregar. Também foram conferidos conteúdo em inglês, interface em espanhol com fallback para português e inativação do aviso de teste, preservando seu histórico. Não foram observados erros no console nessa conferência. Nenhuma mensagem foi enviada ao jogo hospedado.

## Contador online por aba — 03/12/2026

O indicador mantém o visual validado no canto inferior esquerdo. Cada aba autenticada recebe um UUID próprio em memória, inclusive ao duplicar a aba. O heartbeat de 20 segundos renova somente aquela conexão; expira após 60 segundos sem atividade. Fechar uma aba não remove outras abas da mesma conta nem encerra sua produção enquanto houver outra conexão ativa. Presença é registrada em `online_sessions`, criada pela migration 0005; inventário, XP, saldos e mineração não são multiplicados por aba.

Testes de SQL cobrem abas duplicadas, heartbeat repetido sem duplicação, encerramento limitado à própria conta, expiração, NPCs e suspensão. A integração HTTP exercita duas abas da mesma conta, outra conta, contagem 1→2→3 e encerramento 3→2→1. Nenhuma publicação ou migration no banco remoto foi executada.
