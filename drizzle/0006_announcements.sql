CREATE TABLE IF NOT EXISTS `announcement_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`subject` text NOT NULL,
	`reason` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `announcement_reads` (
	`player` text NOT NULL,
	`announcement` text NOT NULL,
	`version` integer NOT NULL,
	`seen` integer NOT NULL,
	PRIMARY KEY(`player`, `announcement`, `version`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `game_announcements` (
	`id` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`data` text NOT NULL,
	`active` integer NOT NULL,
	`starts` integer NOT NULL,
	`ends` integer,
	`priority` integer NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `game_announcements_delivery` ON `game_announcements` (`active`,`starts`,`ends`);