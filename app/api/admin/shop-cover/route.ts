import {env} from '../../../../lib/production/runtime';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isAdminUser} from '../../../../lib/game/admin-access';
import {adminSameOrigin} from '../../../../lib/game/admin-actions.mjs';
import {coverFileType,MAX_COVER_BYTES} from '../../../../lib/game/shop-covers.mjs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function blocked(request:Request,error:string,status:number){const reader=request.body?.getReader();if(reader){let length=0;while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>MAX_COVER_BYTES+65536){await reader.cancel();break;}}}return json({error},status);}
export async function POST(request:Request){
 if(!adminSameOrigin(request.headers.get('origin'),request.url))return blocked(request,'Origem inválida.',403);
 const user=await getChatGPTUser();if(!user)return blocked(request,'Entre com sua conta.',401);if(!isAdminUser(user.userId))return blocked(request,'Upload exclusivo do administrador principal.',403);
 const bucket=(env as unknown as {BUCKET?:R2Bucket}).BUCKET;if(!bucket)return blocked(request,'O armazenamento de capas está indisponível.',503);
 try{
  const reader=request.body?.getReader();if(!reader)return json({error:'Escolha uma imagem.'},400);
  const chunks:Uint8Array[]=[];let length=0;while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>MAX_COVER_BYTES+65536){await reader.cancel();return json({error:'A capa deve ter no máximo 4 MB.'},413);}chunks.push(part.value);}
  const data=new Uint8Array(length);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
  const form=await new Response(data,{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData(),file=form.get('cover');
  if(!(file instanceof File))return json({error:'Escolha uma imagem para a capa.'},400);
  const bytes=new Uint8Array(await file.arrayBuffer()),type=coverFileType(bytes,file.type),id=`${crypto.randomUUID()}.${type.extension}`;
  await bucket.put(`shop-covers/${id}`,bytes,{httpMetadata:{contentType:type.mime},customMetadata:{uploadedBy:user.userId}});
  return json({cover:`/api/shop-covers/${id}`,size:bytes.length});
 }catch(e){return json({error:e instanceof Error?e.message:'Não foi possível enviar a capa.'},400);}
}
