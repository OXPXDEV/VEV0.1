// Compatibility names keep all game transactions unchanged; no Cloudflare runtime.
type D1Database=import('./sqlite.mjs').SQLiteDatabase;
type D1PreparedStatement=import('./sqlite.mjs').Statement;
type R2Bucket=typeof import('./storage').storage;
