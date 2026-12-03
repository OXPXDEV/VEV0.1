import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { prepareLovableExport, inspectImportZip } from '../scripts/lib/lovable-export.mjs';
import { SQLiteDatabase, migrate } from '../lib/production/sqlite.mjs';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'veio-import-test-')), root = join(base, 'source');
  mkdirSync(root);
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (path, value) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), value); };
  git('init', '-b', 'main');
  git('config', 'user.name', 'Export Test'); git('config', 'user.email', 'export@example.invalid');
  for (const [path, content] of Object.entries({
    'package.json': '{"name":"veio-eterno","version":"test"}', 'package-lock.json': '{}',
    '.gitignore': '.env\n.sites-runtime/\nnode_modules/\n', '.env.example': 'API_KEY=\n',
    'LOVABLE.md': 'Import guide', 'app/Game.tsx': 'export default function Game(){}',
    'drizzle/0000.sql': 'CREATE TABLE players(id TEXT PRIMARY KEY);',
  })) write(path, content);
  write('public/ore.png', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 255]));
  write('lovable/import-guide.json', JSON.stringify({ format: 'veio-eterno-import-guide/v1', entrypoints: { game: 'app/Game.tsx' }, requiredFiles: [], migrations: ['drizzle/0000.sql'] }));
  const commit = () => { git('add', '--all'); git('commit', '-m', 'fixture'); };
  commit();
  return { root, base, git, write, commit };
}

test('exports the exact committed source, binary assets and metadata, excluding ignored secrets', t => {
  const { root, base, git, write } = fixture(t);
  write('.env', 'LOCAL_ONLY=not-a-real-secret');
  write('node_modules/local.txt', 'installed dependency');
  const destination = join(base, 'import.zip');
  const before = git('status', '--porcelain');
  const result = prepareLovableExport(root, { output: destination });
  const bytes = readFileSync(destination), entries = inspectImportZip(bytes);
  assert.equal(result.sourceCommit, git('rev-parse', 'HEAD'));
  assert.equal(result.fileCount, entries.size);
  assert.deepEqual(entries.get('public/ore.png'), readFileSync(join(root, 'public/ore.png')));
  assert.equal(entries.has('.env'), false);
  assert.equal(entries.has('node_modules/local.txt'), false);
  assert.equal([...entries.keys()].some(path => path.startsWith('.git/')), false);
  assert.equal(JSON.parse(entries.get('lovable/EXPORT_INFO.json')).sourceCommit, result.sourceCommit);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), result.sha256);
  assert.match(readFileSync(`${destination}.sha256`, 'utf8'), new RegExp(`^${result.sha256}  import.zip`));
  assert.equal(git('status', '--porcelain'), before);
  assert.throws(() => prepareLovableExport(root, { output: destination }), /já existe/);
});

test('check mode is read-only and dirty work cannot silently enter an export', t => {
  const { root, base, write } = fixture(t), destination = join(base, 'import.zip');
  assert.equal(prepareLovableExport(root, { checkOnly: true, output: destination }).assetCount, 1);
  assert.equal(existsSync(destination), false);
  write('app/Game.tsx', 'unsaved changes');
  assert.throws(() => prepareLovableExport(root, { output: destination }), /commit antes/);
  assert.equal(existsSync(destination), false);
});

test('tracked secrets and saves are blocked before writing an archive', t => {
  const { root, base, write, git } = fixture(t);
  write('.env', 'LOCAL_TEST=not-a-secret'); git('add', '--force', '.env'); git('commit', '-m', 'bad fixture');
  assert.throws(() => prepareLovableExport(root, { output: join(base, 'bad.zip') }), /credencial/);
  git('rm', '.env'); write('data/save.sqlite', 'fake test save'); git('add', '--all'); git('commit', '-m', 'bad save fixture');
  assert.throws(() => prepareLovableExport(root, { checkOnly: true }), /data\/save.sqlite/);
});

test('Git export attributes cannot silently remove a required source file', t => {
  const { root, base, write, commit } = fixture(t);
  write('.gitattributes', 'app/Game.tsx export-ignore\n'); commit();
  assert.throws(() => prepareLovableExport(root, { output: join(base, 'missing.zip') }), /ZIP diverge/);
});

test('the real import guide references existing files, all migrations and all game tables', () => {
  const guide = JSON.parse(readFileSync('lovable/import-guide.json', 'utf8'));
  for (const path of [...Object.values(guide.entrypoints), ...guide.requiredFiles, ...guide.migrations]) assert.ok(existsSync(path), path);
  const db = new SQLiteDatabase(':memory:');
  try {
    migrate(db);
    const tables = db.connection.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT IN ('production_migrations') ORDER BY name").all();
    assert.equal(tables.length, 20);
    const documentation = readFileSync('lovable/DATABASE.md', 'utf8');
    for (const { name } of tables) assert.ok(documentation.includes('`' + name + '`'), name);
    assert.equal(db.connection.prepare('SELECT count(*) n FROM production_migrations').get().n, guide.migrations.length);
  } finally { db.close(); }
});

test('Git export substitutions cannot silently rewrite committed source content', t => {
  const { root, base, write, commit } = fixture(t);
  write('revision.txt', '$Format:%H$');
  write('.gitattributes', 'revision.txt export-subst\n'); commit();
  assert.throws(() => prepareLovableExport(root, { output: join(base, 'rewritten.zip') }), /conteúdo exportado diverge/);
});
