-- Applied idempotently by ensureBattlePass to preserve the currently deployed save database.
CREATE TABLE IF NOT EXISTS battle_pass_seasons(id TEXT PRIMARY KEY,config TEXT NOT NULL,version INTEGER NOT NULL,active INTEGER NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS battle_pass_one_active ON battle_pass_seasons(active) WHERE active=1;
CREATE TABLE IF NOT EXISTS battle_pass_players(player TEXT NOT NULL,season TEXT NOT NULL,progress TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(player,season));
CREATE TABLE IF NOT EXISTS battle_pass_audit(id TEXT PRIMARY KEY,actor TEXT NOT NULL,season TEXT NOT NULL,reason TEXT NOT NULL,before_json TEXT NOT NULL,after_json TEXT NOT NULL,created INTEGER NOT NULL);
