'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
export default function AtlasItem({src,name,size,rect,atlasWidth,atlasHeight,className}:{src:string;name:string;size:number;rect:{x:number;y:number;width:number;height:number};atlasWidth:number;atlasHeight:number;className?:string}){useLanguage();
 const pad=Math.max(rect.width,rect.height)*.025;
 return <svg role="img" aria-label={i18nText(`${name} em pixel art`)} className={className} width={size} height={size} style={{width:size,height:size,flexShrink:0,overflow:'hidden',imageRendering:'pixelated'}} viewBox={`${-pad} ${-pad} ${rect.width+pad*2} ${rect.height+pad*2}`}><svg x={0} y={0} width={rect.width} height={rect.height} viewBox={`${rect.x} ${rect.y} ${rect.width} ${rect.height}`} overflow="hidden"><image href={src} width={atlasWidth} height={atlasHeight}/></svg></svg>;
}
