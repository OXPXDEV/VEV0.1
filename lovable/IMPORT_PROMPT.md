# Instrução para o projeto importado

Importe o jogo completo Veio Eterno deste ZIP e prepare uma prévia funcional no Lovable. Leia `LOVABLE.md`, `lovable/import-guide.json` e `lovable/DATABASE.md` antes de adaptar a arquitetura.

Use a interface, componentes, CSS, sprites e regras existentes. O objetivo é preservar o jogo, seus menus e todas as funções. Adapte Next.js, autenticação e persistência aos recursos suportados neste projeto Lovable, mantendo a lógica econômica e as permissões no servidor. Reutilize os módulos de regras puros de `lib/game/`.

Implemente de fato as APIs, o banco, a autenticação e os controles de concorrência. Transações, idempotência, isolamento entre contas, auditoria e proteção de admin precisam funcionar. Não substitua a persistência por localStorage nem simule sucesso em compras, drops ou login.

As migrations originais são SQLite e não devem ser executadas diretamente como PostgreSQL. Siga o mapa de adaptação do banco e preserve IDs de itens, unidades monetárias inteiras, timestamps e versões. Este ZIP não contém registros de jogadores nem senhas; crie uma base vazia para a prévia. Não altere serviços ou dados existentes.

Após implementar, compile e exercite o tutorial de conta nova, mineração, pesca, floresta (corte → transporte → depósito obrigatório), inventário, forja, equipe, loja, mercado, baús, passe, idiomas, anúncios e administração. Registre os fluxos verificados e as pendências de chaves, serviços ou migração. Peça segredos somente no formulário apropriado da plataforma.

Mantenha pagamentos reais desativados. Prepare a prévia e apresente o resultado ao proprietário, sem publicar publicamente ou aplicar alterações a um backend em uso sem a confirmação dele.
