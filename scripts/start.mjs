import {existsSync,cpSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import './validate-env.mjs';
// Standalone changes cwd. Resolve persistent paths before launching it so the
// runtime opens the same database that was migrated in this parent process.
process.env.DATABASE_PATH=resolve(process.env.DATABASE_PATH||'./data/veio-eterno.sqlite');
process.env.UPLOAD_DIR=resolve(process.env.UPLOAD_DIR||'./data/uploads');
if(!process.env.BACKEND_URL){await import('./migrate.mjs');}
const docker=existsSync('server.js'),runtime=docker?process.cwd():resolve('.next/standalone');
if(!existsSync(join(runtime,'server.js')))throw Error('Execute npm run build antes de iniciar.');
if(!docker){cpSync('public',join(runtime,'public'),{recursive:true});mkdirSync(join(runtime,'.next'),{recursive:true});cpSync('.next/static',join(runtime,'.next/static'),{recursive:true});}
const child=spawn(process.execPath,[join(runtime,'server.js')],{stdio:'inherit',env:{...process.env,HOSTNAME:process.env.LISTEN_HOST||'0.0.0.0'}});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??1));
