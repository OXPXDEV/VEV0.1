import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'veio-sync-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  copyFileSync(new URL('../scripts/sync-github.mjs', import.meta.url), join(root, 'scripts/sync-github.mjs'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-b', 'main');
  git('remote', 'add', 'origin', 'https://github.com/OXPXDEV/VEV0.1.git');
  const run = (...args) => spawnSync(process.execPath, ['scripts/sync-github.mjs', ...args], { cwd: root, encoding: 'utf8' });
  return { root, git, run };
}

test('check mode validates the destination without staging, committing or contacting GitHub', t => {
  const { root, git, run } = fixture(t);
  writeFileSync(join(root, '.env.example'), 'PUBLIC_URL=\n');
  const before = git('status', '--porcelain');
  const result = run('--check');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Nenhum commit\/push\/publicação/);
  assert.equal(git('status', '--porcelain'), before);
  assert.equal(git('diff', '--cached', '--name-only'), '');
});

test('sync rejects both unrelated fetch URLs and additional push destinations', t => {
  const { git, run } = fixture(t);
  git('remote', 'set-url', 'origin', 'https://github.com/OXPXDEV/simple-project.git');
  git('remote', 'set-url', '--push', 'origin', 'https://github.com/OXPXDEV/VEV0.1.git');
  assert.notEqual(run('--check').status, 0);
  git('remote', 'set-url', 'origin', 'https://github.com/OXPXDEV/VEV0.1.git');
  git('remote', 'set-url', '--add', '--push', 'origin', 'https://github.com/other/copy.git');
  assert.notEqual(run('--check').status, 0);
});

test('sync rejects a branch that is not the intended Lovable branch', t => {
  const { git, run } = fixture(t);
  git('symbolic-ref', 'HEAD', 'refs/heads/codex/incomplete');
  const result = run('--check');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Branch atual/);
});

test('ignored local files stay outside candidates, but forcibly tracked credentials block sending', t => {
  const { root, git, run } = fixture(t);
  writeFileSync(join(root, '.gitignore'), '.env\n');
  writeFileSync(join(root, '.env'), 'LOCAL_TEST_ONLY=not-a-secret\n');
  assert.equal(run('--check').status, 0);
  git('add', '--force', '.env');
  const result = run('--check');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Arquivos locais\/credenciais/);
});

test('sync requires an explicit commit message before any remote operations', t => {
  const { run } = fixture(t);
  for (const args of [[], ['--message', ''], ['--force']]) {
    const result = run(...args);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Use --check ou --message/);
  }
});
