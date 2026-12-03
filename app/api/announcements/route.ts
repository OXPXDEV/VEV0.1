import {getChatGPTUser} from '../../chatgpt-auth';
import {adminSameOrigin} from '../../../lib/game/admin-actions.mjs';
import {drainRejectedBody} from '../../../lib/game/request-body';
import {database} from '../../../lib/game/server';
import {publicAnnouncements,acknowledgeAnnouncement,AnnouncementError} from '../../../lib/game/announcements.mjs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 const user=await getChatGPTUser();if(!user)return json({error:'Entre para consultar os avisos.'},401);
 try{return json(await publicAnnouncements(database(),user.userId));}catch{return json({error:'Não foi possível carregar os avisos.'},503);}
}
export async function POST(request:Request){
 if(!adminSameOrigin(request.headers.get('origin'),request.url)){await drainRejectedBody(request);return json({error:'Origem inválida.'},403);}
 const user=await getChatGPTUser();if(!user){await drainRejectedBody(request);return json({error:'Entre para consultar os avisos.'},401);}
 try{const body=await request.json() as any;if(body?.type!=='read')return json({error:'Ação de aviso inválida.'},400);return json(await acknowledgeAnnouncement(database(),user.userId,body));}
 catch(e){return json({error:e instanceof AnnouncementError?e.message:'Não foi possível salvar a leitura.'},e instanceof AnnouncementError?e.status:400);}
}
