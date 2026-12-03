'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useRef} from 'react';
import {getImage} from './MinerSprites';
import {chestFamily} from '../../lib/game/chests.mjs';

export default function ChestArt({kind='chest',family='mining',pose=0,size=180}:{kind?:'chest'|'key';family?:string;pose?:number;size?:number}){useLanguage();
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const image=getImage(family==='unique'?'unique-chest-atlas':family==='mining'?(kind==='key'?'miner-chest-key':'miner-chest-atlas'):'mining-loot-variants');
  const paint=()=>{const ctx=canvas.current?.getContext('2d');if(!ctx||!image?.naturalWidth)return;ctx.clearRect(0,0,256,256);ctx.imageSmoothingEnabled=false;
   if(family==='unique'){const w=image.naturalWidth/3;ctx.drawImage(image,Math.min(2,Math.max(0,pose))*w,0,w,image.naturalHeight,0,0,256,256);}
   else if(family!=='mining'){const w=image.naturalWidth/4,h=image.naturalHeight/2,column=kind==='key'?3:Math.min(2,Math.max(0,pose));ctx.drawImage(image,column*w,family==='lurita'?h:0,w,h,0,0,256,256);}
   else if(kind==='key')ctx.drawImage(image,0,0,image.naturalWidth,image.naturalHeight,0,0,256,256);
   else{const width=image.naturalWidth/3;ctx.drawImage(image,Math.min(2,Math.max(0,pose))*width,0,width,image.naturalHeight,0,0,256,256);}
  };
  image.addEventListener('load',paint);paint();return()=>image.removeEventListener('load',paint);
 },[kind,pose,family]);
 const definition=chestFamily(family)!;
 return <canvas className="chest-art" ref={canvas} width={256} height={256} style={{width:size,height:size}} aria-label={i18nText(`${kind==='key'?definition.keyName:definition.chestName}${kind==='chest'&&pose===2?' aberto':''} em pixel art`)}/>;
}
