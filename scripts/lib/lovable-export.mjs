import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { crc32, inflateRawSync } from 'node:zlib';

const metadataPath = 'lovable/EXPORT_INFO.json';
const maximumBytes = 250_000_000;

function git(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).trim();
}

export function forbiddenImportPath(path) {
  return path !== '.env.example' && (
    /(^|\/)(\.git|\.env(?:\..*)?|\.dev\.vars(?:\..*)?|node_modules|\.next|dist|out|data|backups|\.wrangler|\.sites-runtime|\.openai)(\/|$)/i.test(path) ||
    /\.(?:pem|key|p12|pfx|sqlite(?:3)?(?:-wal|-shm)?|db|zip|tgz|log)$/i.test(path)
  );
}

// Read the ZIP directory, verify lengths and CRCs, without extracting any paths.
export function inspectImportZip(bytes) {
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65557); at--) {
    if (bytes.readUInt32LE(at) === 0x06054b50 && at + 22 + bytes.readUInt16LE(at + 20) === bytes.length) { end = at; break; }
  }
  if (end < 0 || bytes.readUInt16LE(end + 4) || bytes.readUInt16LE(end + 6)) throw Error('ZIP inválido ou dividido em volumes.');
  const count = bytes.readUInt16LE(end + 10), entries = new Map();
  let at = bytes.readUInt32LE(end + 16), totalSize = 0;
  const centralEnd = at + bytes.readUInt32LE(end + 12);
  if (centralEnd > end || count === 65535) throw Error('Diretório ZIP inválido ou ZIP64 não suportado.');
  for (let index = 0; index < count; index++) {
    if (at + 46 > centralEnd || bytes.readUInt32LE(at) !== 0x02014b50) throw Error('Entrada ZIP inválida.');
    const flags = bytes.readUInt16LE(at + 8), method = bytes.readUInt16LE(at + 10);
    const checksum = bytes.readUInt32LE(at + 16), packed = bytes.readUInt32LE(at + 20), size = bytes.readUInt32LE(at + 24);
    const nameLength = bytes.readUInt16LE(at + 28), extraLength = bytes.readUInt16LE(at + 30), commentLength = bytes.readUInt16LE(at + 32);
    const local = bytes.readUInt32LE(at + 42), next = at + 46 + nameLength + extraLength + commentLength;
    if (next > centralEnd) throw Error('Nome ZIP truncado.');
    const name = bytes.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    if (!name || name.startsWith('/') || name.includes('\\') || name.split('/').includes('..') || name.includes(':') || flags & 1) throw Error('Caminho ZIP inseguro ou entrada criptografada.');
    if (local + 30 > bytes.length || bytes.readUInt32LE(local) !== 0x04034b50) throw Error('Conteúdo ZIP inválido.');
    const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
    totalSize += size;
    if (start + packed > bytes.length || totalSize > maximumBytes) throw Error('Conteúdo ZIP excede o limite ou está truncado.');
    const source = bytes.subarray(start, start + packed);
    const content = method === 0 ? source : method === 8 ? inflateRawSync(source, { maxOutputLength: Math.max(size, 1) }) : null;
    if (!content || content.length !== size || crc32(content) !== checksum) throw Error(`Falha de integridade no ZIP: ${name}`);
    if (!name.endsWith('/')) {
      if (entries.has(name)) throw Error(`Entrada ZIP duplicada: ${name}`);
      entries.set(name, content);
    }
    at = next;
  }
  if (at !== centralEnd) throw Error('Tamanho do diretório ZIP divergente.');
  return entries;
}

export function prepareLovableExport(root, { checkOnly = false, output } = {}) {
  root = resolve(root);
  if (git(root, 'status', '--porcelain', '--untracked-files=all')) throw Error('Salve todas as alterações em commit antes de exportar.');
  const commit = git(root, 'rev-parse', 'HEAD');
  const objectFormat = git(root, 'rev-parse', '--show-object-format');
  const blobs = new Map();
  const records = git(root, 'ls-tree', '-rz', '--full-tree', commit).split('\0').filter(Boolean);
  const files = records.map(record => {
    const match = /^(\d+) blob ([a-f0-9]+)\t([\s\S]+)$/.exec(record);
    if (!match || !['100644', '100755'].includes(match[1])) throw Error('O pacote não aceita symlinks nem submódulos.');
    const name = match[3];
    if (forbiddenImportPath(name)) throw Error(`Arquivo local/credencial/arquivo compactado no commit: ${name}`);
    blobs.set(name, match[2]);
    return name;
  });
  const present = new Set(files);
  if (!present.has('lovable/import-guide.json')) throw Error('O commit não contém lovable/import-guide.json.');
  const guide = JSON.parse(git(root, 'show', `${commit}:lovable/import-guide.json`));
  if (guide.format !== 'veio-eterno-import-guide/v1') throw Error('Formato do guia de importação inválido.');
  const required = ['package.json', 'package-lock.json', '.env.example', 'LOVABLE.md', ...Object.values(guide.entrypoints), ...guide.requiredFiles, ...guide.migrations];
  for (const path of required) if (!present.has(path)) throw Error(`Arquivo necessário ausente do commit: ${path}`);
  const migrations = files.filter(path => /^drizzle\/\d+.*\.sql$/.test(path)).sort();
  if (JSON.stringify(migrations) !== JSON.stringify([...guide.migrations].sort())) throw Error('O guia não inclui todas as migrations do commit.');
  const assets = files.filter(path => path.startsWith('public/'));
  if (!assets.length || present.has(metadataPath)) throw Error('Recursos visuais ausentes ou metadados gerados incluídos indevidamente no Git.');
  const info = {
    format: 'veio-eterno-code-export/v1', sourceCommit: commit,
    sourceTree: git(root, 'rev-parse', `${commit}^{tree}`),
    fileCount: files.length + 1, assetCount: assets.length, migrations,
    containsPlayerRecords: false, containsCredentials: false,
    importRequiresMigration: true,
    note: 'Generated from committed source only. EXPORT_MANIFEST.json at the root describes an older distribution; this file identifies this ZIP.',
  };
  if (checkOnly) return info;
  const destination = resolve(root, output || `.sites-runtime/exports/VEV0.1-lovable-${commit.slice(0, 7)}.zip`);
  if (!destination.toLowerCase().endsWith('.zip')) throw Error('O destino precisa terminar em .zip.');
  if (existsSync(destination) || existsSync(`${destination}.sha256`)) throw Error('O destino já existe; escolha outro nome para preservar o arquivo anterior.');
  const temporary = mkdtempSync(resolve(tmpdir(), 'veio-lovable-'));
  try {
    const archive = resolve(temporary, 'source.zip');
    execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'archive', '--format=zip', `--output=${archive}`, `--add-virtual-file=${metadataPath}:${JSON.stringify(info, null, 2)}\n`, commit], { cwd: root, stdio: 'pipe' });
    const bytes = readFileSync(archive);
    if (bytes.length > maximumBytes) throw Error('O ZIP ultrapassou 250 MB.');
    const entries = inspectImportZip(bytes);
    const expected = [...files, metadataPath].sort();
    if (JSON.stringify([...entries.keys()].sort()) !== JSON.stringify(expected)) throw Error('O ZIP diverge do commit: confira regras export-ignore/export-subst do Git.');
    for (const path of files) {
      const content = entries.get(path);
      const hash = createHash(objectFormat).update(`blob ${content.length}\0`).update(content).digest('hex');
      if (hash !== blobs.get(path)) throw Error(`O conteúdo exportado diverge do commit: ${path}. Confira export-subst.`);
    }
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(archive, destination, constants.COPYFILE_EXCL);
    writeFileSync(`${destination}.sha256`, `${sha256}  ${basename(destination)}\n`, { flag: 'wx' });
    return { ...info, output: destination, bytes: bytes.length, sha256 };
  } finally { rmSync(temporary, { recursive: true, force: true }); }
}
