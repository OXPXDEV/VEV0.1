# Banco e APIs na importação

## Fonte e registros

`db/schema.ts` descreve o esquema. As sete migrations `drizzle/0000_*.sql` a `0006_*.sql` criam 20 tabelas do jogo; `lib/production/sqlite.mjs` mantém também a tabela técnica `production_migrations`. Os arquivos SQL não incluem registros de contas. O código atual executa operações no SQLite do servidor, com transações `BEGIN IMMEDIATE` e guardas que fazem rollback se uma condição econômica falha.

| Tabelas | Responsabilidade |
| --- | --- |
| `players` | Save JSON completo e versão para concorrência |
| `listings`, `ledger`, `payments`, `transaction_guards` | Mercado, movimentos de moeda, pagamentos simulados e atomicidade |
| `admin_audit` | Histórico das intervenções administrativas |
| `shop_offers`, `shop_settings`, `shop_orders`, `shop_audit` | Ofertas, pacotes, configurações, compras e auditoria |
| `battle_pass_seasons`, `battle_pass_players`, `battle_pass_audit` | Temporada, progresso/resgates e alterações do passe |
| `boost_definitions`, `server_boosts`, `boost_audit` | Cartas, boosts ativos do servidor e auditoria |
| `online_sessions` | Presença por conta/aba, com expiração |
| `game_announcements`, `announcement_reads`, `announcement_audit` | Avisos, leitura por jogador/versão e histórico |

## Adaptação para PostgreSQL / backend Lovable

1. Recriar o esquema no banco isolado do projeto importado. Converter a sintaxe SQLite e recriar índices, chaves compostas e restrições; os SQL originais não são migrations PostgreSQL prontas.
2. Conservar timestamps em milissegundos como `bigint` e valores monetários inteiros com limites compatíveis com as regras. Não converter saldos em ponto flutuante.
3. IDs de catálogo, pedidos, guardas e anúncios são strings. Não converter todos para UUID: existem IDs compostos e namespaces de teste. Vincular a identidade de contas ao Auth do ambiente sem permitir que o cliente escolha outro jogador.
4. Os campos `state`, `config`, `progress`, `data`, `delivered`, `before_json` e `after_json` são JSON serializado. Se usar JSONB, adaptar leitura, escrita e comparações nas APIs; preservar todos os campos e IDs internos do save.
5. Reimplementar as operações de múltiplas tabelas em transações no servidor/RPC, com bloqueios e/ou atualização por versão esperada. A sequência de várias requisições do cliente não substitui a transação SQLite. A guarda `ok = 1` e as chaves de idempotência fazem parte desse contrato.
6. Aplicar autorização no backend e políticas do banco para proteger saves, saldos e administração. Chaves privilegiadas ficam somente no servidor. Nunca conceder ao navegador escrita econômica irrestrita.
7. Preservar o isolamento por `realm`, a restrição de temporada ativa e as leituras de anúncios por jogador + anúncio + versão. Adaptar storage das capas mantendo validação e upload restrito ao admin.

A migração de dados reais exige exportação separada, mapeamento de identidade e verificação de contagens. Não está incluída neste pacote e não deve ser inferida a partir dos exemplos/testes.

## Contratos HTTP atuais

| Rota | Uso e fonte |
| --- | --- |
| `/api/game` GET/POST | Sincronizar save, ações, mercado/histórico, loja/passe, baús e presença; `app/api/game/route.ts` |
| `/api/admin` GET/POST | Verificar acesso e administrar catálogos, jogadores, ofertas, bônus, passe e anúncios; `app/api/admin/route.ts` |
| `/api/admin/shop-cover` POST | Upload validado de capa; `app/api/admin/shop-cover/route.ts` |
| `/api/shop-covers/[id]` GET | Ler capa pelo backend autenticado; `app/api/shop-covers/[id]/route.ts` |
| `/api/announcements` GET/POST | Entrega e confirmação de leitura; `app/api/announcements/route.ts` |
| `/api/payments` | Pagamentos reais continuam desativados; `app/api/payments/route.ts` |
| `/api/health` GET | Saúde do serviço; `app/api/health/route.ts` |
| `/auth/login`, `/auth/callback`, `/auth/logout` | Auth Supabase atual; adaptar ao Auth do projeto importado |

O frontend espera JSON e erros HTTP reais. A identidade vem da sessão validada, não de `userId` enviado pelo cliente. Mantenha proteção de origem/CSRF compatível com o novo domínio e preserve os códigos de falha em pedidos não autorizados.
