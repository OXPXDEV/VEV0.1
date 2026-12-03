import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const valid=(key:string)=>/^shop-covers\/[a-f0-9-]+\.(png|jpg|webp)$/.test(key);
function file(key:string){if(!valid(key))throw Error('Objeto inválido');return resolve(process.env.UPLOAD_DIR||'./data/uploads',key);}
function supabase(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});}
const bucket=()=>process.env.SUPABASE_STORAGE_BUCKET||'shop-covers';
const remote=()=>process.env.STORAGE_DRIVER==='supabase';
const mime=(key:string)=>key.endsWith('.png')?'image/png':key.endsWith('.webp')?'image/webp':'image/jpeg';
export const storage={
 async put(key:string,bytes:Uint8Array,options:{httpMetadata:{contentType:string};customMetadata?:Record<string,string>}){
  if(!valid(key))throw Error('Objeto inválido');
  if(remote()){const {error}=await supabase().storage.from(bucket()).upload(key,bytes,{contentType:options.httpMetadata.contentType,upsert:false});if(error)throw error;}
  else {const path=file(key);await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes,{flag:'wx'});}
 },
 async get(key:string){
  if(!valid(key))return null;
  let bytes:Uint8Array;
  if(remote()){const {data,error}=await supabase().storage.from(bucket()).download(key);if(error){if(String(error.statusCode)==='404'||String(error.statusCode)==='400')return null;throw error;}bytes=new Uint8Array(await data.arrayBuffer());}
  else {try{bytes=new Uint8Array(await readFile(file(key)));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}}
  return {body:bytes as Uint8Array<ArrayBuffer>,size:bytes.length,httpMetadata:{contentType:mime(key)},httpEtag:`"${createHash('sha256').update(bytes).digest('hex')}"`};
 },
 async head(key:string){if(remote())return this.get(key);try{return await stat(file(key));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}},
};
