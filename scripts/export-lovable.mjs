import { fileURLToPath } from 'node:url';
import { prepareLovableExport } from './lib/lovable-export.mjs';

try {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log('npm run export:lovable [-- --check | --output caminho/arquivo.zip]\nGera um ZIP do commit atual para importar no Lovable, sem publicar.');
  } else {
    const checkOnly = args.length === 1 && args[0] === '--check';
    const output = args.length === 2 && args[0] === '--output' && args[1] ? args[1] : undefined;
    if (args.length && !checkOnly && !output) throw Error('Use --check, --output caminho/arquivo.zip ou nenhum argumento.');
    console.log(JSON.stringify(prepareLovableExport(fileURLToPath(new URL('../', import.meta.url)), { checkOnly, output }), null, 2));
  }
} catch (error) {
  console.error(`Exportação interrompida: ${error.message}`);
  process.exitCode = 1;
}
