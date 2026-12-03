import {authClient,appOrigin} from '../../../lib/production/auth';
import {sameOrigin} from '../../../lib/production/origin.mjs';
export async function POST(request:Request){
 if(!sameOrigin(request.headers.get('origin'),request.url))return new Response('Origem inválida.',{status:403});
 await (await authClient())?.auth.signOut();return Response.redirect(new URL('/login',appOrigin()),303);
}
