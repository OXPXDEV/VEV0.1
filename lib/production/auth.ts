import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
export async function authClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return null;
 const store=await cookies();
 return createServerClient(url,key,{cookies:{getAll:()=>store.getAll(),setAll(values){try{values.forEach(({name,value,options})=>store.set(name,value,options));}catch{/* Server Components cannot write cookies; proxy handles refresh. */}}}});
}
export function returnPath(value:string|null|undefined){
 if(!value?.startsWith('/')||value.startsWith('//')||value.includes('\\'))return '/';
 try{const url=new URL(value,'https://app.local');return url.origin==='https://app.local'&&!/^\/(auth|login|signin-with-chatgpt|signout-with-chatgpt|callback)(\/|$)/.test(url.pathname)?url.pathname+url.search+url.hash:'/';}catch{return '/';}
}
export function appOrigin(){const value=process.env.APP_ORIGIN;if(!value)throw Error('Configure APP_ORIGIN.');return new URL(value).origin;}
