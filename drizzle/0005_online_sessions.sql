CREATE TABLE `online_sessions` (
	`player` text NOT NULL,
	`session` text NOT NULL,
	`realm` text NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`player`, `session`)
);
--> statement-breakpoint
CREATE INDEX `online_sessions_expiry` ON `online_sessions` (`realm`,`expires_at`);