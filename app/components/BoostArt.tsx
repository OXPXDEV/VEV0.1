'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {boostType} from '../../lib/game/boosts.mjs';
// Pixel silhouettes share the game's item-card palette and stay crisp at any slot size.
export default function BoostArt({type,size=64}:{type:string;size?:number}){useLanguage();
 const color=boostType(type)?.color||'#e9c679';
 return <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" aria-hidden="true"><path fill="#090f14" d="M12 2h36v4h5v52h-5v4H12v-4H7V6h5z"/><path fill={color} d="M12 6h36v4h1v44h-1v4H12v-4h-1V10h1z"/><path fill="#23313b" d="M15 10h30v44H15z"/><path fill="#44504b" d="M15 10h30v4H15z"/><path fill={color} d={type==='xp'?'M28 18h8v8h8v8h-8v10h-8V34h-8v-8h8z':type==='drops'?'M21 22h22v6h4v15h-4v4H21v-4h-4V28h4zm4-6h14v4H25z':type==='luck'?'M28 17h8v4h8v8h-5v6h5v8h-8v-5h-8v5h-8v-8h5v-6h-5v-8h8z':'M33 16h10L32 30h10L25 48h-7l9-15h-9z'}/><path fill="#ffffff" opacity=".65" d="M17 15h4v4h-4zm25 32h3v3h-3z"/><path fill="#090f14" d="M23 51h14v3H23z"/></svg>;
}
