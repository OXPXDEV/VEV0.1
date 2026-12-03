import {authClient,appOrigin,returnPath} from '../../../lib/production/auth';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const url=new URL(request.url),code=url.searchParams.get('code'),client=await authClient();
 if(code&&client){const {error}=await client.auth.exchangeCodeForSession(code);if(!error)return Response.redirect(new URL(returnPath(url.searchParams.get('next')),appOrigin()),303);}
 return Response.redirect(new URL('/login?error=1',appOrigin()),303);
}
