# Traduções do jogo

A versão 0.38.0 inclui português (`pt-BR`, padrão), inglês (`en`) e espanhol (`es`). A seleção é local ao navegador, usando a chave `veio-eterno.language`; mudanças são sincronizadas entre abas da mesma origem. Sem acesso ao armazenamento, a troca continua funcionando durante a sessão. A preferência não altera a conta nem o progresso.

## Onde alterar

- `lib/i18n/locale.mjs`: idiomas permitidos, preferência e assinaturas.
- `lib/i18n/react.tsx`: atualização das telas React, idioma do documento e título.
- `lib/i18n/messages.mjs` e dicionários importados: entradas no formato `[português, inglês, espanhol]`.
- `lib/i18n/translate.mjs`: resolução de textos, modelos dinâmicos e busca por nomes traduzidos.
- `app/components/LanguageSwitcher.tsx` e `app/styles/languages.css`: seletor visual.

Textos do catálogo são traduzidos na apresentação; os IDs persistidos, fórmulas, preços e tabelas de drop não mudam. Nomes pessoais, textos livres de ofertas e conteúdo administrativo personalizado ficam como foram cadastrados. Novos conteúdos personalizados não recebem tradução automática.

Ao adicionar uma mensagem, mantenha as três colunas e preserve os argumentos `{0}`, `{1}`, etc. nas traduções. Componentes devem usar `useLanguage()` para acompanhar a preferência e `t(texto)` na apresentação. Não traduza IDs, tipos de ações, caminhos de assets ou valores de formulários usados como identificadores. Para buscas de catálogo, use `matchesText`.

## Validar

Execute `npm test`, `npm run typecheck` e `npm run build`. Os testes em `tests/i18n.test.mjs` verificam dicionários, argumentos, textos das telas, busca e preservação do catálogo. Confira também as telas no navegador nos três idiomas, especialmente confirmações com números e nomes personalizados.

Não há dependência de tradução remota, chave de API ou migration específica para idiomas. O carregamento inicial do servidor usa português e restaura a preferência após a hidratação.
