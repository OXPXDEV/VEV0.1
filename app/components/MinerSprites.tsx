'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import { useEffect, useRef, useState } from 'react';
import {minerAppearance,minerFrame} from '../../lib/game/miner-art.mjs';
import {oreAppearance} from '../../lib/game/ore-art.mjs';



const sources:Record<string,HTMLImageElement>={};
export function getImage(name:string){if(!sources[name]&&typeof Image!=='undefined'){const i=new Image();i.src=`/art/${name}.png`;sources[name]=i;}return sources[name];}
export function drawMiner(ctx:CanvasRenderingContext2D,skin:number,frame:number,x:number,y:number,h:number,flip=false){
 const image=getImage(minerAppearance(skin).atlas);if(!image?.complete||!image.naturalWidth)return;
 const source=minerFrame(skin,frame,image.naturalWidth,image.naturalHeight),w=h*(source.id<6?1.4:source.width/source.height);
 ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
 if(source.clip){const r=source.clip;ctx.beginPath();ctx.rect(-w/2+(r.x-source.x)/source.width*w,-h+(r.y-source.y)/source.height*h,r.width/source.width*w,r.height/source.height*h);ctx.clip();}
 if(source.clip?.polygon){ctx.beginPath();source.clip.polygon.forEach(([px,py]:[number,number],index:number)=>{const dx=-w/2+(px-source.x)/source.width*w,dy=-h+(py-source.y)/source.height*h;if(index===0)ctx.moveTo(dx,dy);else ctx.lineTo(dx,dy);});ctx.closePath();ctx.clip();}
 if(source.clip?.holes){for(const r of source.clip.holes){ctx.beginPath();ctx.rect(-w/2,-h,w,h);ctx.rect(-w/2+(r.x-source.x)/source.width*w,-h+(r.y-source.y)/source.height*h,r.width/source.width*w,r.height/source.height*h);ctx.clip('evenodd');}}
 ctx.drawImage(image,source.x,source.y,source.width,source.height,-w/2,-h,w,h);ctx.restore();
}
export function Sprite({skin=0,size=80,animated=false}:{skin?:number;size?:number;animated?:boolean}){useLanguage();
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{let raf=0;const image=getImage(minerAppearance(skin).atlas);
 const paint=(t=0)=>{const c=ref.current?.getContext('2d');if(c){c.clearRect(0,0,160,120);c.imageSmoothingEnabled=false;
 const frame=animated?Math.floor(t/220)%4:0,source=minerFrame(skin,frame,image?.naturalWidth||1536,image?.naturalHeight||1024),h=source.id<6?112:Math.min(112,150/(source.width/source.height));drawMiner(c,skin,frame,80,118,h);}
 if(animated)raf=requestAnimationFrame(paint);};
 const loaded=()=>{if(!animated)paint();};image?.addEventListener('load',loaded);if(animated)raf=requestAnimationFrame(paint);else paint();
 return()=>{cancelAnimationFrame(raf);image?.removeEventListener('load',loaded);};},[skin,animated]);
 return <canvas ref={ref} width={160} height={120} style={{width:size,height:size*.75}} aria-label={i18nText(minerAppearance(skin).name+' em pixel art')}/>;
}
export function OreIcon({biome=0,size=48,tool=false,ore}:{biome?:number;size?:number;tool?:boolean;ore?:number}){useLanguage();
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const image=getImage('ore-atlas');const paint=()=>{const c=ref.current?.getContext('2d');if(!c||!image)return;c.clearRect(0,0,100,100);c.imageSmoothingEnabled=false;
 const visual=ore?oreAppearance(ore):{x:biome%5*250.8,y:biome<5?80:365,width:250.8,height:250,filter:'none'};
 c.filter=tool?'none':visual.filter;c.drawImage(image,tool?biome%3*250.8:visual.x,tool?900:visual.y,visual.width,tool?300:visual.height,0,0,100,100);c.filter='none';};
 paint();image?.addEventListener('load',paint);return()=>image?.removeEventListener('load',paint);},[biome,tool,ore]);
 return <canvas ref={ref} width={100} height={100} style={{width:size,height:size}} aria-label={i18nText(tool?'Picareta em pixel art':ore?oreAppearance(ore).name+' em pixel art':'Minério em pixel art')}/>;
}
