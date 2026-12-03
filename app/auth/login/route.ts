import {authClient,appOrigin,returnPath} from '../../../lib/production/auth';
import {sameOrigin} from '../../../lib/production/origin.mjs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 if(!sameOrigin(request.headers.get('origin'),request.url))return new Response('Origem inválida.',{status:403});
 if(Number(request.headers.get('content-length'))>4096)return new Response('Formulário grande demais.',{status:413});
 const client=await authClient();if(!client)return new Response('Configure o Supabase.',{status:503});
 const form=await request.formData(),email=String(form.get('email')||'').trim(),password=String(form.get('password')||''),next=returnPath(String(form.get('return_to')||'/'));
 const fail=()=>Response.redirect(new URL('/login?error=1',appOrigin()),303);
 if(email.length>254||password.length<12||password.length>128)return fail();
 if(form.get('mode')==='signup'){
  const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:new URL('/auth/callback',appOrigin()).href}});
  return error?fail():Response.redirect(new URL('/login?sent=1',appOrigin()),303);
 }
 const {error}=await client.auth.signInWithPassword({email,password});
 return error?fail():Response.redirect(new URL(next,appOrigin()),303);
}
