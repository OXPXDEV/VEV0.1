# Atualizações do Veio Eterno

## Arquivos e GitHub Desktop

O checkout de trabalho é `C:/Users/Will/Documents/GitHub/VEV0.1`, já cadastrado no GitHub Desktop e ligado a `https://github.com/OXPXDEV/VEV0.1.git` (branch `main`). As pastas antigas em `ChatGPT/IDLE` não devem sobrescrever esse checkout por completo: a versão Sites usa outro backend.

O assistente deve enviar cada alteração concluída e validada conforme `AGENTS.md`. Essa rotina funciona durante o trabalho no chat; não instala serviço, monitor de pastas ou tarefa agendada, nem envia arquivos enquanto o assistente está parado. O Desktop mostra o mesmo checkout e os mesmos commits, mesmo quando se usa Git pelo terminal.

Fluxo pelo Desktop: Fetch origin, revisar alterações, executar os checks de `package.json`, Commit to main, Push origin. Se houver commits novos no remoto, reconciliar primeiro, preservando as mudanças dos dois lados. O CI existente roda em cada push e não faz deploy.

Alternativa por comando, com Node 24, dependências instaladas e autenticação de escrita do Git configurada:

```sh
npm run sync:github -- --check
npm run sync:github -- --message "Descrever a alteração concluída"
```

`--check` só confere o destino, branch e nomes de arquivos. O envio completo busca o remoto, interrompe se houver commits remotos ausentes localmente, executa testes/tipos/build/integração, verifica se os arquivos permaneceram iguais durante os checks, cria commit e faz push sem força. Um erro interrompe o processo; alterações remotas exigem reconciliação. A verificação de nomes não substitui a revisão de segredos no diff. `.env`, banco, backups e estado local permanecem fora do Git.

A sessão autenticada do GitHub Desktop não autentica automaticamente o Git do terminal. Nesta máquina a leitura do remoto funcionou, mas o primeiro push pelo Git do terminal pediu autenticação; nesse caso, concluir pelo botão Push origin do Desktop. Não extrair tokens do aplicativo nem gravar credenciais neste projeto.

## Lovable: vínculo ainda pendente

O pacote de importação está documentado em `LOVABLE.md`, com prompt, mapa do banco e guia estruturado em `lovable/`. Use `npm run export:lovable` para gerar o ZIP completo do commit salvo. A existência desses arquivos não muda a conexão remota descrita abaixo.

Em 03/12/2026 o proprietário confirmou o editor `https://lovable.dev/projects/420e4ac5-3153-430c-b541-1fbdb467f4af` (Vaio Project Hub) como destino pretendido. A tela Desenvolvedor → Git → GitHub foi consultada e mostrou **Connected**, repositório **`OXPXDEV/vaio-project-hub`**, branch **`main`**. Logo, pushes para VEV0.1 não chegam a esse projeto. A mensagem anterior apontava para `OXPXDEV/simple-project`, mas esse não é mais o vínculo observado. Esta configuração local não altera o vínculo remoto.

O Git sync do Lovable sincroniza a branch ativa de um repositório criado/vinculado pelo próprio Lovable. A documentação oficial não oferece conexão direta a qualquer repositório já existente. A importação por ZIP cria/reconstrói um projeto Lovable e pode migrar framework, autenticação e banco. Este jogo usa Next/Supabase Auth/SQLite; uma adaptação precisa de validação funcional própria antes de substituir a distribuição atual.

Antes de habilitar a cadeia GitHub → Lovable, identificar o repositório efetivamente vinculado e a branch ativa nas configurações do projeto. Se a importação gerar outro repositório, decidir com o proprietário qual será a fonte principal. Não substituir o origin ou enviar todo o código Next para um projeto Lovable de outra arquitetura automaticamente. Preservar o histórico e os dados existentes.

## Publicação após confirmação

Sincronizar código para o editor/preview não equivale a atualizar o site público. Quando o proprietário confirmar a publicação de uma versão, conferir o SHA, os checks, o vínculo e o preview; usar Publish → Publish changes no Lovable e verificar a URL publicada. Não há webhook/API de publicação configurado neste repositório, e nenhum token Lovable foi criado ou armazenado.

Mudanças em backend, migrations e aceitação de drafts podem afetar dados em uso antes de publicar as telas. Tratar essas ações como parte da publicação e obter a confirmação da versão antes de aplicá-las em produção.

Fontes oficiais verificadas:

- https://docs.lovable.dev/integrations/github
- https://docs.lovable.dev/features/projects/import-project
- https://docs.lovable.dev/features/publish
