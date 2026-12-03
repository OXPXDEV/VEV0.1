// Drain rejected bodies so the Worker can release the request cleanly.
export async function drainRejectedBody(request:Request){
 const reader=request.body?.getReader();if(!reader)return;let bytes=0;
 try{while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.length;if(bytes>1048576){await reader.cancel();break;}}}catch{}
}
