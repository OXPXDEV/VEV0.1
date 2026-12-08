'use client';
import {FISH,RODS,FISHING_MATERIALS} from '../../lib/game/fishing-catalog.mjs';
import {t} from '../../lib/i18n/react';
export default function FishingArt({kind,id,index=0,size=64}:{kind:string;id?:any;index?:number;size?:number}){
 if(kind==='fishingChest'){const n=id==='key'?2:1;return <span role="img" aria-label={t(id==='key'?'Chave de Pesca':'Baú de Pesca')} className="fishing-atlas-art" style={{display:'inline-block',flexShrink:0,width:size,height:size,backgroundImage:'url(/art/fishing/fishing-props-atlas.png)',backgroundSize:'300% 200%',backgroundPosition:(n/2*100)+'% 0%'}}/>;}
 if(kind==='fishingMaterial'){const i=FISHING_MATERIALS.findIndex(x=>x.id===id);return <svg width={size} height={size} viewBox="0 0 40 40" className="fishing-item-art" aria-hidden="true" shapeRendering="crispEdges"><ellipse cx="21" cy="34" rx="12" ry="3" fill="#0005"/>{i===0?<><path d="M12 32 19 7h3l-5 25zM20 32l5-26h3l-3 26z" fill="#a9c079"/><path d="m11 15 5 7 2-2-5-8m12 2 7-6 2 2-8 9" fill="#648b5b"/></>:i===1?<><path d="m7 18 14-9 13 10-12 15z" fill="#6bb5c7" stroke="#264e63" strokeWidth="2"/><path d="m12 18 9-5 8 6-8 9z" fill="#bee3dc"/></>:i===2?<><path d="M10 12h20l6 16-15 7L5 28z" fill="#7a889f"/><circle cx="21" cy="22" r="10" fill="#ded5ef"/><path d="m16 17 5-2 4 3-3 2h-6z" fill="#fff8df"/></>:<><path d="m20 4 12 14-5 16H13L7 18z" fill="#56c9bc" stroke="#246e85" strokeWidth="2"/><path d="m20 5-4 17 10 9-3-17z" fill="#b6fff0"/></>}</svg>;}
 const fish=kind==='fish',fisher=kind==='fisher',cols=fish?10:fisher?6:5,rows=fish?6:fisher?3:2;
 const n=fish?FISH.findIndex(x=>x.id===id):fisher?Number(id??index):RODS.findIndex(x=>id!==undefined?x.id===id:x.tier===index);
 const cell=Math.max(0,n),width=fish||fisher?size:size*.8;
 return <span aria-hidden="true" className={`fishing-atlas-art fishing-art-${kind}`} style={{display:'inline-block',flexShrink:0,width,height:size,backgroundImage:`url(/art/fishing/${fish?'fish':fisher?'fishers':'rods'}-atlas.png)`,backgroundSize:`${cols*100}% ${rows*100}%`,backgroundPosition:`${cell%cols/(cols-1)*100}% ${Math.floor(cell/cols)/(rows-1)*100}%`}}/>;
}
