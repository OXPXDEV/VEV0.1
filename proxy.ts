import {NextRequest,NextResponse} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {timingSafeEqual} from 'node:crypto';
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export async function proxy(request:NextRequest){
 const path=request.nextUrl.pathname,isBackend=/^\/(api|auth)(\/|$)/.test(path);
 const backend=process.env.BACKEND_URL,secret=process.env.BACKEND_PROXY_SECRET;
 if(backend&&isBackend){
  if(!secret)return NextResponse.json({error:'Backend não configurado.'},{status:503});
  const destination=new URL(backend);destination.pathname=path;destination.search=request.nextUrl.search;
  const headers=new Headers(request.headers);headers.set('x-veio-proxy-secret',secret);
  for(const key of [...headers.keys()])if(key.startsWith('oai-authenticated-'))headers.delete(key);
  return NextResponse.rewrite(destination,{request:{headers}});
 }
 if(!backend&&isBackend&&secret&&path!=='/api/health'&&!equal(request.headers.get('x-veio-proxy-secret')||'',secret))return NextResponse.json({error:'Acesso direto ao backend desativado.'},{status:403});
 let response=NextResponse.next();
 if(!isBackend&&process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY){
  const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
  await auth.auth.getUser();
 }
 response.headers.set('Cache-Control','private, no-store');
 return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon|art/|.*\\.(?:png|jpg|jpeg|svg|webp|woff2)$).*)']};
