import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const expectedRemote = 'github.com/OXPXDEV/VEV0.1';

function git(...args) {
  return execFileSync('git', args, {
    cwd: root, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim();
}

function candidateFiles() {
  return git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
}

function validatePaths(files) {
  const forbidden = files.filter(path =>
    (/(^|\/)(\.env(?:\..*)?|\.dev\.vars(?:\..*)?|node_modules|data|backups|\.wrangler|\.sites-runtime|\.openai)(\/|$)/i.test(path) &&
    path !== '.env.example') || /\.(?:pem|sqlite(?:-wal|-shm)?)$/i.test(path));
  if (forbidden.length) throw new Error(`Arquivos locais/credenciais no envio: ${forbidden.join(', ')}`);
}

function snapshot(files) {
  const hash = createHash('sha256');
  for (const path of files.sort()) {
    hash.update(path).update('\0');
    try { hash.update(readFileSync(resolve(root, path))); }
    catch (error) { if (error.code !== 'ENOENT') throw error; hash.update('<deleted>'); }
  }
  return hash.digest('hex');
}

function runNpmScript(name) {
  // Run npm's JS entry point directly; no shell interpolation of user messages.
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', name], {
    cwd: root, stdio: 'inherit', env: process.env,
  });
}

try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log('npm run sync:github -- --check\nnpm run sync:github -- --message "Descrição da alteração"\nValida, testa, compila, cria commit e envia ao GitHub. Não publica o jogo.');
    process.exit(0);
  }
  const checkOnly = args.length === 1 && args[0] === '--check';
  if (!checkOnly && (args.length !== 2 || args[0] !== '--message' || !args[1].trim())) {
    throw new Error('Use --check ou --message "Descrição da alteração".');
  }
  const branch = git('branch', '--show-current');
  if (branch !== 'main') throw new Error(`Branch atual: ${branch}. Integre a alteração revisada à main antes de sincronizar.`);
  const remotes = git('remote', 'get-url', '--push', '--all', 'origin').split('\n');
  const allowed = ['https://github.com/OXPXDEV/VEV0.1.git', 'https://github.com/OXPXDEV/VEV0.1', 'git@github.com:OXPXDEV/VEV0.1.git'];
  if (remotes.length !== 1 || !allowed.includes(remotes[0]) || !allowed.includes(git('remote', 'get-url', 'origin'))) {
    throw new Error(`O único destino permitido é ${expectedRemote}. Confira origin.`);
  }
  validatePaths(candidateFiles());
  if (checkOnly) {
    console.log(`Destino conferido: ${expectedRemote}, branch ${branch}. Nenhum commit/push/publicação realizado.`);
    process.exit(0);
  }
  if (!process.env.npm_execpath) throw new Error('Execute pelo comando npm run sync:github.');
  git('fetch', 'origin', 'main');
  git('merge-base', '--is-ancestor', 'origin/main', 'HEAD');
  const before = snapshot(candidateFiles());
  for (const script of ['test:sync', 'test:lovable', 'test', 'typecheck', 'build', 'test:api']) runNpmScript(script);
  const files = candidateFiles();
  validatePaths(files);
  if (before !== snapshot(files)) throw new Error('Arquivos mudaram durante as verificações. Revise e execute novamente.');
  git('add', '--all');
  if (git('diff', '--cached', '--name-only')) git('commit', '-m', args[1]);
  git('push', 'origin', 'HEAD:refs/heads/main');
  const local = git('rev-parse', 'HEAD');
  const remote = git('ls-remote', '--heads', 'origin', 'main').split(/\s/)[0];
  if (local !== remote) throw new Error('O SHA remoto diverge do commit enviado. Confira o GitHub antes de publicar.');
  console.log(`Sincronizado com GitHub: ${local}. O jogo continua aguardando confirmação de publicação.`);
} catch (error) {
  console.error(`Sincronização interrompida: ${error.message}`);
  process.exitCode = 1;
}
