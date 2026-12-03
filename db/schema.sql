-- 0000_bizarre_warstar.sql
CREATE TABLE `transaction_guards` (
	`id` text PRIMARY KEY NOT NULL,
	`ok` integer NOT NULL,
	CONSTRAINT "guard_ok" CHECK("transaction_guards"."ok" = 1)
);
--> statement-breakpoint
CREATE TABLE `ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`realm` text NOT NULL,
	`kind` text NOT NULL,
	`currency` text NOT NULL,
	`amount` integer NOT NULL,
	`note` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `listings` (
	`id` text PRIMARY KEY NOT NULL,
	`realm` text NOT NULL,
	`seller` text NOT NULL,
	`seller_name` text NOT NULL,
	`kind` text NOT NULL,
	`item` text NOT NULL,
	`quantity` integer NOT NULL,
	`price` integer NOT NULL,
	`currency` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`realm` text NOT NULL,
	`kind` text NOT NULL,
	`amount` integer NOT NULL,
	`status` text NOT NULL,
	`provider_id` text,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payments_provider_id_unique` ON `payments` (`provider_id`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`realm` text DEFAULT 'test' NOT NULL,
	`name` text NOT NULL,
	`state` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);

-- 0001_admin_audit.sql
CREATE TABLE IF NOT EXISTS admin_audit (
 id TEXT PRIMARY KEY NOT NULL,
 actor TEXT NOT NULL,
 target TEXT NOT NULL,
 action TEXT NOT NULL,
 reason TEXT NOT NULL,
 before_state TEXT NOT NULL,
 after_state TEXT NOT NULL,
 listing_changes TEXT NOT NULL,
 target_version INTEGER NOT NULL,
 created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit(created);
CREATE INDEX IF NOT EXISTS admin_audit_target ON admin_audit(target,created);

-- 0002_official_shop.sql
CREATE TABLE IF NOT EXISTS shop_offers (id TEXT PRIMARY KEY,realm TEXT NOT NULL,title TEXT NOT NULL,description TEXT NOT NULL,kind TEXT NOT NULL,item TEXT NOT NULL,quantity INTEGER NOT NULL,price INTEGER NOT NULL,currency TEXT NOT NULL,stock INTEGER NOT NULL,active INTEGER NOT NULL,featured INTEGER NOT NULL,sort INTEGER NOT NULL,version INTEGER NOT NULL,sold INTEGER NOT NULL DEFAULT 0,archived INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS shop_settings (id TEXT PRIMARY KEY,config TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS shop_orders (id TEXT PRIMARY KEY,player TEXT NOT NULL,player_name TEXT NOT NULL,offer_id TEXT NOT NULL,title TEXT NOT NULL,kind TEXT NOT NULL,delivered TEXT NOT NULL,packs INTEGER NOT NULL,quantity INTEGER NOT NULL,currency TEXT NOT NULL,total INTEGER NOT NULL,created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS shop_orders_player ON shop_orders(player,created);
CREATE TABLE IF NOT EXISTS shop_audit (id TEXT PRIMARY KEY,actor TEXT NOT NULL,subject TEXT NOT NULL,action TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL);

-- 0003_battle_pass.sql
-- Applied idempotently by ensureBattlePass to preserve the currently deployed save database.
CREATE TABLE IF NOT EXISTS battle_pass_seasons(id TEXT PRIMARY KEY,config TEXT NOT NULL,version INTEGER NOT NULL,active INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS battle_pass_one_active ON battle_pass_seasons(active) WHERE active=1;
CREATE TABLE IF NOT EXISTS battle_pass_players(player TEXT NOT NULL,season TEXT NOT NULL,progress TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(player,season));
CREATE TABLE IF NOT EXISTS battle_pass_audit(id TEXT PRIMARY KEY,actor TEXT NOT NULL,season TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL);

-- 0004_mining_boosts.sql
CREATE TABLE `boost_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`target` text NOT NULL,
	`action` text NOT NULL,
	`reason` text NOT NULL,
	`data` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `boost_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `server_boosts` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`starts` integer NOT NULL,
	`ends` integer NOT NULL,
	`data` text NOT NULL
);

-- 0005_online_sessions.sql
CREATE TABLE `online_sessions` (
	`player` text NOT NULL,
	`session` text NOT NULL,
	`realm` text NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`player`, `session`)
);
--> statement-breakpoint
CREATE INDEX `online_sessions_expiry` ON `online_sessions` (`realm`,`expires_at`);