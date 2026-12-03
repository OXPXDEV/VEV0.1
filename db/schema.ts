import { sqliteTable, text, integer, check, primaryKey, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
export const boostDefinitions=sqliteTable('boost_definitions',{id:text('id').primaryKey(),data:text('data').notNull(),created:integer('created').notNull()});
export const serverBoosts=sqliteTable('server_boosts',{id:text('id').primaryKey(),type:text('type').notNull(),starts:integer('starts').notNull(),ends:integer('ends').notNull(),data:text('data').notNull()});
export const boostAudit=sqliteTable('boost_audit',{id:text('id').primaryKey(),actor:text('actor').notNull(),target:text('target').notNull(),action:text('action').notNull(),reason:text('reason').notNull(),data:text('data').notNull(),created:integer('created').notNull()});
export const players = sqliteTable('players', {
  id: text('id').primaryKey(), realm: text('realm').notNull().default('test'),
  name: text('name').notNull(), state: text('state').notNull(), version: integer('version').notNull().default(0),
});
export const listings = sqliteTable('listings', {
  id: text('id').primaryKey(), realm: text('realm').notNull(), seller: text('seller').notNull(), sellerName: text('seller_name').notNull(),
  kind: text('kind').notNull(), item: text('item').notNull(), quantity: integer('quantity').notNull(),
  price: integer('price').notNull(), currency: text('currency').notNull(), status: text('status').notNull().default('active'), created: integer('created').notNull(),
});
export const ledger = sqliteTable('ledger', {
  id: text('id').primaryKey(), player: text('player').notNull(), realm: text('realm').notNull(),
  kind: text('kind').notNull(), currency: text('currency').notNull(), amount: integer('amount').notNull(), note: text('note').notNull(), created: integer('created').notNull(),
});
export const guards = sqliteTable('transaction_guards', { id: text('id').primaryKey(), ok: integer('ok').notNull() }, (t) => [check('guard_ok', sql`${t.ok} = 1`)]);
export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(), player: text('player').notNull(), realm: text('realm').notNull(),
  kind: text('kind').notNull(), amount: integer('amount').notNull(), status: text('status').notNull(),
  providerId: text('provider_id').unique(), created: integer('created').notNull(),
});

export const admin_audit=sqliteTable('admin_audit',{id:text('id').notNull().primaryKey(),actor:text('actor').notNull(),target:text('target').notNull(),action:text('action').notNull(),reason:text('reason').notNull(),before_state:text('before_state').notNull(),after_state:text('after_state').notNull(),listing_changes:text('listing_changes').notNull(),target_version:integer('target_version').notNull(),created:integer('created').notNull()});

export const shop_offers=sqliteTable('shop_offers',{id:text('id').primaryKey(),realm:text('realm').notNull(),title:text('title').notNull(),description:text('description').notNull(),kind:text('kind').notNull(),item:text('item').notNull(),quantity:integer('quantity').notNull(),price:integer('price').notNull(),currency:text('currency').notNull(),stock:integer('stock').notNull(),active:integer('active').notNull(),featured:integer('featured').notNull(),sort:integer('sort').notNull(),version:integer('version').notNull(),sold:integer('sold').notNull(),archived:integer('archived').notNull(),created:integer('created').notNull(),updated:integer('updated').notNull()});

export const shop_settings=sqliteTable('shop_settings',{id:text('id').primaryKey(),config:text('config').notNull(),version:integer('version').notNull(),updated:integer('updated').notNull()});

export const shop_orders=sqliteTable('shop_orders',{id:text('id').primaryKey(),player:text('player').notNull(),player_name:text('player_name').notNull(),offer_id:text('offer_id').notNull(),title:text('title').notNull(),kind:text('kind').notNull(),delivered:text('delivered').notNull(),packs:integer('packs').notNull(),quantity:integer('quantity').notNull(),currency:text('currency').notNull(),total:integer('total').notNull(),created:integer('created').notNull()});

export const shop_audit=sqliteTable('shop_audit',{id:text('id').primaryKey(),actor:text('actor').notNull(),subject:text('subject').notNull(),action:text('action').notNull(),reason:text('reason').notNull(),before_json:text('before_json').notNull(),after_json:text('after_json').notNull(),created:integer('created').notNull()});

export const battle_pass_seasons=sqliteTable('battle_pass_seasons',{id:text('id').primaryKey(),config:text('config').notNull(),version:integer('version').notNull(),active:integer('active').notNull(),created:integer('created').notNull(),updated:integer('updated').notNull()});

export const battle_pass_players=sqliteTable('battle_pass_players',{player:text('player').notNull(),season:text('season').notNull(),progress:text('progress').notNull(),version:integer('version').notNull(),updated:integer('updated').notNull()},t=>[primaryKey({columns:[t.player,t.season]})]);

export const battle_pass_audit=sqliteTable('battle_pass_audit',{id:text('id').primaryKey(),actor:text('actor').notNull(),season:text('season').notNull(),reason:text('reason').notNull(),before_json:text('before_json').notNull(),after_json:text('after_json').notNull(),created:integer('created').notNull()});

export const onlineSessions=sqliteTable('online_sessions',{player:text('player').notNull(),session:text('session').notNull(),realm:text('realm').notNull(),expiresAt:integer('expires_at').notNull()},t=>[primaryKey({columns:[t.player,t.session]}),index('online_sessions_expiry').on(t.realm,t.expiresAt)]);

export const gameAnnouncements=sqliteTable('game_announcements',{id:text('id').primaryKey(),version:integer('version').notNull(),data:text('data').notNull(),active:integer('active').notNull(),starts:integer('starts').notNull(),ends:integer('ends'),priority:integer('priority').notNull(),created:integer('created').notNull(),updated:integer('updated').notNull()},t=>[index('game_announcements_delivery').on(t.active,t.starts,t.ends)]);
export const announcementReads=sqliteTable('announcement_reads',{player:text('player').notNull(),announcement:text('announcement').notNull(),version:integer('version').notNull(),seen:integer('seen').notNull()},t=>[primaryKey({columns:[t.player,t.announcement,t.version]})]);
export const announcementAudit=sqliteTable('announcement_audit',{id:text('id').primaryKey(),actor:text('actor').notNull(),subject:text('subject').notNull(),reason:text('reason').notNull(),before_json:text('before_json').notNull(),after_json:text('after_json').notNull(),created:integer('created').notNull()});
