import { PAYMENT_POLICY } from '../../../lib/payments';
export const dynamic='force-dynamic';
export async function GET(){return Response.json(PAYMENT_POLICY,{headers:{'Cache-Control':'no-store'}});}
export async function POST(request:Request){
 // Drain small request bodies before rejecting. An unread POST stream can hold
 // the local Worker transport open and delay a following keep-alive request.
 const reader=request.body?.getReader();if(reader){let bytes=0;try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>16384){await reader.cancel();break;}}}finally{reader.releaseLock();}}
 return Response.json({error:'O mundo com dinheiro real está desativado. Use a carteira de teste.'},{status:403});
}
