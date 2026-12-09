'use client';
import {TREES,AXES,FOREST_MATERIALS} from '../../lib/game/forest-catalog.mjs';
import {LUMBERJACK_FRAMES,AXE_REGIONS,FOREST_PROPS,TREE_REGIONS,WOOD_REGIONS} from '../../lib/game/forest-art.mjs';
import {t} from '../../lib/i18n/react';
export default function ForestArt({kind,id=0,size=64}:{kind:string;id?:any;size?:number}){
 let r:any;
 if(kind==='lumberjack'){const f=LUMBERJACK_FRAMES[Number(id)*4];if(f)r={...f.bounds,file:f.file,imageWidth:f.width,imageHeight:f.height};}
 else if(kind==='axe'){const tier=typeof id==='number'?id:AXES.findIndex(a=>a.id===id);r=AXE_REGIONS[tier];}
 else if(kind==='forestChest')r=FOREST_PROPS[id==='key'?2:1];
 else if(kind==='tree'||kind==='wood'){const tree=TREES.find(x=>x.id===id);if(tree)r=kind==='tree'?(TREE_REGIONS as any[])[tree.index]:(WOOD_REGIONS as any[])[tree.biome*6+tree.rarity];}
 else if(kind==='prop')r=FOREST_PROPS[Number(id)];
 if(kind==='forestMaterial'){const index=FOREST_MATERIALS.findIndex(x=>x.id===id),color=FOREST_MATERIALS[index]?.color||'#8aaf76';return <svg width={size} height={size} viewBox="0 0 40 40" shapeRendering="crispEdges" aria-hidden="true"><ellipse cx="20" cy="34" rx="13" ry="3" fill="#0005"/><path d={index===0?'M8 30 18 7h5L13 32zm9 2L27 6h5L23 32z':index===1?'M19 5h4l2 10 7 9v8l-7 4H14l-6-6v-8l8-9z':index===2?'m12 7 18 5 6 16-12 9L7 29 4 17z':'m20 3 13 13-4 19H12L6 18z'} fill={color} stroke="#243c31" strokeWidth="2"/><path d="m16 15 5-5 4 7-4 6-6-3z" fill="#fff8c7" opacity=".6"/></svg>;}
 if(!r)return <span className="forest-art forest-art-loading" style={{width:size,height:size}} aria-hidden="true"/>;
 const scale=size*.92/Math.max(r.width,r.height),label=kind==='forestChest'?t(id==='key'?'Chave da Floresta':'Baú da Floresta'):undefined;
 return <span className={`forest-art forest-art-${kind}`} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} style={{display:'inline-block',position:'relative',flexShrink:0,width:size,height:size}}><span style={{position:'absolute',left:(size-r.width*scale)/2,top:(size-r.height*scale)/2,width:r.width*scale,height:r.height*scale,backgroundImage:`url(/art/forest/${r.file})`,backgroundSize:`${r.imageWidth*scale}px ${r.imageHeight*scale}px`,backgroundPosition:`${-r.x*scale}px ${-r.y*scale}px`,backgroundRepeat:'no-repeat'}}/></span>;
}
