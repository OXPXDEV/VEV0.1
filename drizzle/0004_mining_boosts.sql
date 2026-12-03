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
