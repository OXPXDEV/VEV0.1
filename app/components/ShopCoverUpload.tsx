'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useRef,useState} from 'react';
import {ImagePlus,LoaderCircle,X} from 'lucide-react';
import {MAX_COVER_BYTES} from '../../lib/game/shop-covers.mjs';
export default function ShopCoverUpload({value,onChange,onBusy}:{value:string;onChange:(value:string)=>void;onBusy:(busy:boolean)=>void}){useLanguage();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>{controller.current?.abort();onBusy(false);},[]);
 const upload=async(file:File)=>{setError('');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>MAX_COVER_BYTES){setError('Escolha PNG, JPG ou WebP de até 4 MB.');return;}
  controller.current=new AbortController();setBusy(true);onBusy(true);try{const data=new FormData();data.append('cover',file);const r=await fetch('/api/admin/shop-cover',{method:'POST',body:data,signal:controller.current.signal}),reply:any=await r.json().catch(()=>null);if(!r.ok)throw Error(reply?.error||(r.status===413?'A imagem excedeu o limite de envio do servidor.':'Não foi possível enviar a capa. Tente novamente.'));if(!reply?.cover)throw Error('O servidor não confirmou a imagem. Tente novamente.');onChange(reply.cover);}catch(e:any){if(e.name!=='AbortError')setError(e.message);}finally{setBusy(false);onBusy(false);}
 };
 return <section className="shop-cover-upload"><div><ImagePlus size={21}/><div><h3>{i18nText("Capa da oferta")}</h3><p>{i18nText("PNG, JPG ou WebP · até 4 MB · formato horizontal recomendado.")}</p></div></div>{i18nText(value&&<div className="shop-cover-preview"><img src={value} alt={i18nText("Prévia da capa da oferta")}/><button type="button" aria-label={i18nText("Remover capa da oferta")} disabled={busy} onClick={()=>onChange('')}><X size={18}/></button></div>)}<input aria-label={i18nText("Enviar imagem da capa")} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)upload(file);e.target.value='';}}/>{i18nText(busy&&<p role="status"><LoaderCircle size={15} className="spin"/>{i18nText("Enviando capa…")}</p>)}{i18nText(error&&<p role="alert" className="error">{i18nText(error)}</p>)}</section>;
}
