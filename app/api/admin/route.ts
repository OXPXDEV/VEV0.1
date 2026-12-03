import {AnnouncementError} from '../../../lib/game/announcements.mjs';
import {PassError} from '../../../lib/game/pass-server';
import {drainRejectedBody} from '../../../lib/game/request-body';
import {ShopError} from '../../../lib/game/shop-server';
import {getChatGPTUser} from '../../chatgpt-auth';
import {isAdminUser} from '../../../lib/game/admin-access';
import {adminRead,adminWrite,AdminError} from '../../../lib/game/admin-server';
import {adminSameOrigin} from '../../../lib/game/admin-actions.mjs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function blocked(request:Request,error:string,status:number){await drainRejectedBody(request);return json({error},status);}
export async function GET(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Entre com sua conta.'},401);
 if(new URL(request.url).searchParams.get('view')==='access')return json({allowed:isAdminUser(user.userId)});
 if(!isAdminUser(user.userId))return json({error:'Acesso exclusivo do administrador principal.'},403);
 try{return json(await adminRead(user.userId,new URL(request.url)));}catch(e){console.error('admin read failed',e);return json({error:(e instanceof AnnouncementError||e instanceof AdminError||e instanceof ShopError||e instanceof PassError)?e.message:'Não foi possível carregar o painel.'},(e instanceof AnnouncementError||e instanceof AdminError||e instanceof ShopError||e instanceof PassError)?e.status:503);}
}
export async function POST(request:Request){
 if(!adminSameOrigin(request.headers.get('origin'),request.url))return blocked(request,'Origem inválida.',403);
 const user=await getChatGPTUser();if(!user)return blocked(request,'Entre com sua conta.',401);if(!isAdminUser(user.userId))return blocked(request,'Acesso exclusivo do administrador principal.',403);
 try{const body=await request.json();return json(await adminWrite(user.userId,body));}catch(e){return json({error:e instanceof Error?e.message:'Não foi possível concluir o ajuste.'},(e instanceof AnnouncementError||e instanceof AdminError||e instanceof ShopError||e instanceof PassError)?e.status:400);}
}
