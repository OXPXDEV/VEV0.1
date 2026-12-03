if(!process.env.APP_ORIGIN)throw Error('APP_ORIGIN obrigatório.');
const origin=new URL(process.env.APP_ORIGIN);
if(origin.pathname!=='/'||origin.search||origin.hash)throw Error('APP_ORIGIN deve conter apenas a origem.');
if(process.env.NODE_ENV==='production'&&origin.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(origin.hostname))throw Error('Use HTTPS na origem de produção.');
for(const key of ['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'])if(!process.env[key])throw Error(`${key} obrigatório.`);
if(process.env.BACKEND_URL&&!process.env.BACKEND_PROXY_SECRET)throw Error('Configure BACKEND_PROXY_SECRET nos dois serviços.');
if(process.env.VERCEL&&!process.env.BACKEND_URL)throw Error('Vercel requer BACKEND_URL com armazenamento persistente.');
if(process.env.STORAGE_DRIVER==='supabase'&&!process.env.SUPABASE_SERVICE_ROLE_KEY)throw Error('Storage Supabase requer SUPABASE_SERVICE_ROLE_KEY apenas no backend.');
