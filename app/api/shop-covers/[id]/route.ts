import {env} from '../../../../lib/production/runtime';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {coverObjectKey} from '../../../../lib/game/shop-covers.mjs';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 if(!await getChatGPTUser())return new Response('Entre com sua conta.',{status:401});
 const {id}=await params,key=coverObjectKey(id);if(!key)return new Response('Capa não encontrada.',{status:404});
 const bucket=(env as unknown as {BUCKET?:R2Bucket}).BUCKET;if(!bucket)return new Response('Armazenamento indisponível.',{status:503});
 const object=await bucket.get(key);if(!object)return new Response('Capa não encontrada.',{status:404});
 const type=object.httpMetadata?.contentType;if(!['image/png','image/jpeg','image/webp'].includes(type||''))return new Response('Imagem inválida.',{status:404});
 return new Response(object.body,{headers:{'Content-Type':type!,'Content-Length':String(object.size),'Cache-Control':'private, max-age=86400, immutable','X-Content-Type-Options':'nosniff',ETag:object.httpEtag}});
}
