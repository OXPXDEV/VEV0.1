# Fluxo autorizado pelo proprietário

Ao importar/adaptar este código no Lovable, siga `LOVABLE.md` e `lovable/IMPORT_PROMPT.md`. O fluxo de GitHub Desktop abaixo se aplica ao checkout local da distribuição independente, não ao repositório administrado pelo Lovable.

Este checkout é a fonte de trabalho da distribuição independente do Veio Eterno. O proprietário autorizou enviar as alterações concluídas deste projeto ao GitHub sem pedir nova confirmação para cada commit/push.

Ao começar uma tarefa, confira `git status`, o remoto `origin` e alterações remotas. Preserve trabalho local e commits feitos no GitHub/Lovable; resolva divergências antes de continuar. O destino autorizado é `https://github.com/OXPXDEV/VEV0.1.git`.

Ao concluir cada alteração solicitada, valide, revise os arquivos e faça commit/push para esse repositório. Use o GitHub Desktop quando disponível, ou `npm run sync:github -- --message "descrição da mudança"` após instalar dependências. Verifique o SHA remoto e informe qualquer falha de envio. A branch sincronizada pretendida é `main`; integre branches de trabalho somente após revisão e validação.

Publicação do jogo depende de confirmação explícita do usuário para a versão concreta. Push para GitHub não é autorização para publicar, aceitar drafts que alterem backend/dados em produção, alterar acessos ou apagar dados. Leia `docs/GITHUB_LOVABLE.md` antes de configurar sincronização/publicação no Lovable; o vínculo observado é com outro repositório, não VEV0.1.
