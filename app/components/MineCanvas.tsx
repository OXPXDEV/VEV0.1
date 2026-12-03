'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import { useEffect, useRef, useState } from 'react';
import { BIOMES, MINES, hash } from '../../lib/game/catalog.mjs';
import { createMineScene, advanceMineScene } from '../../lib/game/mine-scene.mjs';
import {oreAppearance} from '../../lib/game/ore-art.mjs';
import {mineDimensions} from '../../lib/game/mine-expansion.mjs';
import {currentMineLevel} from '../../lib/game/mine-levels.mjs';
import {countDeposits} from '../../lib/game/mine-composition.mjs';
import { MINE_WIDTH, MINE_HEIGHT, MAX_WORKERS, workingMiners, assignedMiners, GAME_VERSION } from '../../lib/game/engine.mjs';
import { Plus, Minus, LocateFixed, Maximize2 } from 'lucide-react';
import { getImage, drawMiner } from './MinerSprites';
export { Sprite, OreIcon, drawMiner } from './MinerSprites';

type Props = { state:any; onMiner:(id:string)=>void; onImpact?:(broken:boolean)=>void;onComposition?:(stats:any)=>void;composition?:any };
export default function MineCanvas({state,onMiner,onImpact,onComposition,composition}:Props){useLanguage();
 const canvas=useRef<HTMLCanvasElement>(null),wrap=useRef<HTMLDivElement>(null),latest=useRef(state);
 const zoom=useRef(1),pan=useRef({x:0,y:0}),drag=useRef<any>(null),hitboxes=useRef<any[]>([]);
 const sceneRef=useRef<any>(null),impactRef=useRef(onImpact),compositionRef=useRef(onComposition),compositionKey=useRef('');
 const [scale,setScale]=useState(100);
 latest.current=state;impactRef.current=onImpact;compositionRef.current=onComposition;
 useEffect(()=>{
  const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;
  let raf=0;
  const paint=(time:number)=>{
   raf=requestAnimationFrame(paint);if(document.hidden)return;
   const s=latest.current;if(!s)return;
   if(!sceneRef.current)sceneRef.current=createMineScene(s,time);
   const scene=sceneRef.current;
   const impacts=advanceMineScene(scene,s,time);
   const statsKey=`${scene.mine}:${scene.mineLevel}:${scene.sector}:${scene.removed.size}`;
   if(statsKey!==compositionKey.current){compositionKey.current=statsKey;compositionRef.current?.({mine:scene.mine,level:scene.mineLevel,sector:scene.sector,...countDeposits(scene.tiles.values(),scene.removed)});}
   c.dataset.miningWorkers=String(scene.actors.size);
   c.dataset.miningFacings=[...scene.actors.values()].map((a:any)=>a.facing).join(',');
   if(impacts.length){
    for(const event of impacts)impactRef.current?.(event.broken);
    c.dataset.miningImpacts=String(scene.impacts);c.dataset.miningBreaks=String(scene.breaks);
    c.dataset.lastHit=impacts.at(-1)!.rock;
   }
   const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(!w||!h)return;
   if(c.width!==w*dpr||c.height!==h*dpr){c.width=w*dpr;c.height=h*dpr;}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
   const {width:MINE_WIDTH,height:MINE_HEIGHT}=mineDimensions(s);
   const mine=MINES[s.mine-1],b=BIOMES[mine.biome],tiles=[...scene.tiles.values()] as any[];
   const fit=Math.min((w-40)/((MINE_WIDTH+MINE_HEIGHT)*21),(h-85)/((MINE_WIDTH+MINE_HEIGHT)*10.5+40))*zoom.current;
   const ox=w/2-(MINE_WIDTH-MINE_HEIGHT)*10.5*fit+pan.current.x,oy=h/2-(MINE_WIDTH+MINE_HEIGHT)*5.25*fit+pan.current.y;
   const iso=(x:number,y:number)=>({x:ox+(x-y)*21*fit,y:oy+(x+y)*10.5*fit});
   const poly=(points:number[][],color:string)=>{
    ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
   };
   const bg=getImage('mine-background');
   if(bg?.complete){ctx.globalAlpha=.27;const bw=Math.max(w,h*1.5);ctx.drawImage(bg,(w-bw)/2,(h-bw/1.5)/2,bw,bw/1.5);ctx.globalAlpha=1;}
   ctx.fillStyle='#0e171b66';ctx.fillRect(0,0,w,h);
   for(const t of tiles){
    const {x,y}=iso(t.x,t.y),ww=21*fit,hh=10.5*fit;
    poly([[x,y],[x+ww,y+hh],[x,y+hh*2],[x-ww,y+hh]],t.variant%2?'#343736':'#3b3d38');
    ctx.strokeStyle='#171f20';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x-ww,y+hh);ctx.lineTo(x,y+hh*2);ctx.lineTo(x+ww,y+hh);ctx.stroke();
    if(t.variant===2){ctx.fillStyle='#535249';ctx.fillRect(x-2*fit,y+hh,3*fit,fit);}
   }
   const image=getImage('ore-atlas'),objects:{depth:number;draw:()=>void}[]=[];
   const oreVisual=(tile:any)=>oreAppearance(tile.oreId||1);
   const claimed=new Set([...scene.actors.values()].map((a:any)=>a.target));
   for(const t of tiles){
    if(t.kind==='floor'||scene.removed.has(t.key))continue;
    const p=iso(t.x,t.y);
    objects.push({depth:t.x+t.y,draw:()=>{
     if(t.kind==='wall'){
      const ww=21*fit,hh=10.5*fit,hhgt=23*fit,x=p.x,y=p.y;
      poly([[x-ww,y+hh-hhgt],[x,y+2*hh-hhgt],[x,y+2*hh],[x-ww,y+hh]],'#323534');
      poly([[x,y+2*hh-hhgt],[x+ww,y+hh-hhgt],[x+ww,y+hh],[x,y+2*hh]],'#242c2d');
      poly([[x,y-hhgt],[x+ww,y+hh-hhgt],[x,y+2*hh-hhgt],[x-ww,y+hh-hhgt]],'#51514a');
      return;
     }
     if(!image?.complete)return;
     const visual=oreVisual(t),size=(39+t.variant*1.3)*fit;
     const age=time-t.hitAt,pulse=!s.reducedEffects?Math.max(0,1-age/140):0;
     const shake=pulse>0?Math.sin(age*.12)*1.6*fit*pulse:0;
     ctx.save();
     const tint=visual.filter;
     ctx.filter=claimed.has(t.key)?(tint==='none'?'':tint+' ')+`brightness(${1.2+pulse*.6})`:tint;
     ctx.drawImage(image,visual.x,visual.y,visual.width,visual.height,p.x-size/2+shake,p.y-size*.60,size,size);
     ctx.restore();
    }});
   }
   hitboxes.current=[];
   for(const a of scene.actors.values()){
    const m=a.miner,p=iso(a.x,a.y),moving=a.path.length>0;
    objects.push({depth:a.x+a.y+.5,draw:()=>{
     ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(p.x,p.y+11*fit,12*fit,4*fit,0,0,Math.PI*2);ctx.fill();
     const flip=a.facing==='sw'||a.facing==='nw';
     const frame=s.reducedEffects||moving?0:Math.min(3,Math.floor(a.pose*4));
     drawMiner(ctx,m.skin,frame,p.x,p.y+13*fit-(moving&&!s.reducedEffects?Math.sin(time/105)*1.2*fit:0),57*fit,flip);
     ctx.font=`600 ${Math.max(10,11*fit)}px monospace`;ctx.textAlign='center';
     const label=m.name.split(' ')[0]+(a.stoneOnly?' · Pedra':a.working?'':' · sem picareta'),labelWidth=ctx.measureText(label).width;
     ctx.fillStyle='#0a141ad9';ctx.fillRect(p.x-labelWidth/2-3,p.y-55*fit,labelWidth+6,13);
     ctx.fillStyle=a.working?'#e9eadb':'#f2b76b';ctx.fillText(i18nText(label),p.x,p.y-55*fit+10);
    }});
    hitboxes.current.push({id:m.id,x:p.x,y:p.y-18*fit,r:27*fit});
   }
   objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());
   // Draw markers above terrain so the exact target never disappears behind art.
   for(const a of scene.actors.values()){
    if(!a.target)continue;const tile=scene.tiles.get(a.target);if(!tile||scene.removed.has(tile.key))continue;
    const p=iso(tile.x,tile.y),origin=iso(a.x,a.y);
    ctx.strokeStyle='#ffd984';ctx.lineWidth=Math.max(1.5,2*fit);ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(p.x-21*fit,p.y-8*fit);ctx.lineTo(p.x-21*fit,p.y-26*fit);ctx.lineTo(p.x-11*fit,p.y-26*fit);ctx.moveTo(p.x+21*fit,p.y-8*fit);ctx.lineTo(p.x+21*fit,p.y-26*fit);ctx.lineTo(p.x+11*fit,p.y-26*fit);ctx.stroke();
    ctx.strokeStyle='#ffd984a0';ctx.setLineDash([2,3]);ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(p.x,p.y-5*fit);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#ffdf89';ctx.fillRect(p.x-2*fit,p.y-25*fit,4*fit,4*fit);
   }
   c.dataset.mineWidth=String(MINE_WIDTH);c.dataset.mineHeight=String(MINE_HEIGHT);
   c.dataset.stonesRemaining=String(scene.rockCount-scene.removed.size);
   c.dataset.miningTargets=[...scene.actors.values()].filter((a:any)=>a.target).map((a:any)=>a.id+':'+a.target).join(';');
   if(!s.reducedEffects)for(const event of scene.events){
    const age=(time-event.at)/1000;if(age<0||age>.65)continue;
    const p=iso(event.x,event.y),origin=iso(event.fromX,event.fromY),fade=Math.max(0,1-age/.6);
    if(event.broken&&age<.25&&image?.complete){
     const tile=scene.tiles.get(event.rock),visual=oreVisual(tile||{oreId:1});ctx.save();ctx.filter=visual.filter;
     ctx.globalAlpha=1-age/.25;
     for(let fragment=0;fragment<4;fragment++){
      const col=fragment%2,row=Math.floor(fragment/2),spread=age*35*fit;
      ctx.drawImage(image,visual.x+col*125.4,visual.y+row*125,125.4,125,
       p.x-22*fit+col*22*fit+(col?1:-1)*spread,p.y-26*fit+row*22*fit-spread*.7+age*age*140*fit,22*fit,22*fit);
     }
     ctx.restore();
    }
    if(age<.12){
     ctx.globalAlpha=(1-age/.12)*.8;ctx.strokeStyle=event.broken?'#fff2bc':b.accent;ctx.lineWidth=2*fit;
     ctx.beginPath();ctx.moveTo(origin.x+(p.x<origin.x?-1:1)*16*fit,origin.y-8*fit);ctx.lineTo(p.x,p.y-9*fit);ctx.stroke();ctx.globalAlpha=1;
    }
    const seed=hash(`${event.minerId}:${event.rock}:${event.at}`);
    for(let k=0;k<(event.broken?11:5);k++){
     const angle=(seed%360+k*137.5)*Math.PI/180,speed=(event.broken?22:12)+(k%4)*8;
     const x=p.x+Math.cos(angle)*speed*age*fit,y=p.y-9*fit+Math.sin(angle)*speed*age*fit+65*age*age*fit;
     const size=(event.broken?3:2)*fit*(1-age*.6);
     ctx.globalAlpha=fade;ctx.fillStyle=event.broken?['#b9a18a','#75634f',b.accent,'#d0b599'][k%4]:k%2?'#fff0b0':b.accent;ctx.fillRect(x,y,size,size);
    }
    ctx.globalAlpha=1;
   }
   for(const [lx,ly] of [[1,8],[17,1],[33,1],[38,14],[1,20],[17,25],[33,25]]){
    const p=iso(lx,ly);
    if(image?.complete)ctx.drawImage(image,4*250.8,900,250.8,300,p.x-13*fit,p.y-40*fit,26*fit,33*fit);
    const gr=ctx.createRadialGradient(p.x,p.y-20*fit,0,p.x,p.y-20*fit,65*fit);gr.addColorStop(0,'#e8ad3b17');gr.addColorStop(1,'#e8ad3b00');ctx.fillStyle=gr;ctx.fillRect(p.x-65*fit,p.y-85*fit,130*fit,130*fit);
   }
   if(!s.reducedEffects){ctx.fillStyle='#eecb8744';for(let i=0;i<24;i++){const x=(i*137+Math.sin(time/6000+i)*18)%w,y=(i*71-time/95%h+h)%h;ctx.fillRect(x,y,1.5,1.5);}}
   const vignette=ctx.createRadialGradient(w/2,h/2,h*.15,w/2,h/2,w*.65);vignette.addColorStop(0,'#0c151800');vignette.addColorStop(1,'#0c1518aa');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
   ctx.font='12px monospace';ctx.textAlign='left';ctx.fillStyle='#e4c78b';
   ctx.fillText(i18nText(`${scene.rockCount-scene.removed.size} pedras individuais · ${scene.breaks} quebradas nesta sessão`),20,h-52);
   const transition=time-scene.transitionAt;
   if(transition>=0&&transition<450&&!s.reducedEffects){ctx.fillStyle=`rgba(14,23,27,${.45*(1-transition/450)})`;ctx.fillRect(0,0,w,h);}
  };
  raf=requestAnimationFrame(paint);return()=>cancelAnimationFrame(raf);
 },[]);
 function changeZoom(delta:number){zoom.current=Math.max(.65,Math.min(1.8,zoom.current+delta));setScale(Math.round(zoom.current*100));}
 const {width:MINE_WIDTH,height:MINE_HEIGHT,level:expansionLevel}=mineDimensions(state);
 return <div className="mine-viewport" ref={wrap}>
  <canvas ref={canvas} aria-label={i18nText("Mina isométrica procedural com mineradores trabalhando automaticamente")} onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(drag.current){pan.current.x+=e.clientX-drag.current.x;pan.current.y+=e.clientY-drag.current.y;drag.current.x=e.clientX;drag.current.y=e.clientY;}}} onPointerUp={e=>{const d=drag.current;drag.current=null;if(d&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<5){const rect=e.currentTarget.getBoundingClientRect();const hit=hitboxes.current.find(a=>Math.hypot(e.clientX-rect.left-a.x,e.clientY-rect.top-a.y)<a.r);if(hit)onMiner(hit.id);}}}/>
  <div className="viewport-caption"><span className="live-dot"/> {i18nText(" MINERAÇÃO AUTOMÁTICA · NV. ")}{i18nText(currentMineLevel(state))} <span className="caption-sep">{i18nText("/")}</span> {i18nText(" SETOR ")}{i18nText(String((composition?.mine===state.mine?composition.sector:state.sector)+1).padStart(3,'0'))}</div>
  <div className="viewport-team">{i18nText(MINE_WIDTH)} {i18nText(" × ")}{i18nText(MINE_HEIGHT)} {i18nText(" blocos · Expansão ")}{i18nText(expansionLevel)}{i18nText("/4 · ")}{i18nText(assignedMiners(state).length)} {i18nText(" na mina · ")}{i18nText(workingMiners(state).length)} {i18nText(" minerando · máximo ")}{i18nText(MAX_WORKERS)}<small>{i18nText("1 pedra = 1 bloco · alvo dourado · v")}{i18nText(GAME_VERSION)}</small></div>
  {i18nText(composition?.mine===state.mine&&composition?.level===currentMineLevel(state)&&<div className="viewport-composition" aria-label={i18nText("Veios gerados neste mapa")}><strong>{i18nText("Mina ")}{i18nText(state.mine)} {i18nText(" · Nível ")}{i18nText(composition.level)} {i18nText(" · ")}{i18nText(composition.spawned.primary)} {i18nText(MINES[state.mine-1].ore)} {i18nText(" (")}{i18nText(composition.spawned.primaryPercent.toLocaleString(getLocale()))}{i18nText("%)")}{i18nText(composition.spawned.next>0&&<> {i18nText(" · ")}{i18nText(composition.spawned.next)} {i18nText(MINES[state.mine]?.ore)} {i18nText(" (")}{i18nText(composition.spawned.nextPercent.toLocaleString(getLocale()))}{i18nText("%)")}</>)} {i18nText(" · ")}{i18nText(composition.spawned.stone)} {i18nText(" Pedra (")}{i18nText(composition.spawned.stonePercent.toLocaleString(getLocale()))}{i18nText("%)")}</strong><small>{i18nText("Restam ")}{i18nText(composition.remaining.total)} {i18nText(" veios · ")}{i18nText(composition.remaining.primary)} {i18nText(" principais · ")}{i18nText(composition.remaining.next)} {i18nText(" da próxima mina · ")}{i18nText(composition.remaining.stone)} {i18nText(" de Pedra")}</small></div>)}
  <div className="viewport-coordinates">{i18nText(String(state.mine).padStart(2,'0'))}{i18nText("° S · ")}{i18nText(120+state.mine*14)}{i18nText("m DE PROFUNDIDADE")}</div>
  <div className="viewport-tools"><button aria-label={i18nText("Diminuir zoom")} onClick={()=>changeZoom(-.1)}><Minus size={16}/></button><span>{i18nText(scale)}{i18nText("%")}</span><button aria-label={i18nText("Aumentar zoom")} onClick={()=>changeZoom(.1)}><Plus size={16}/></button><i/><button aria-label={i18nText("Centralizar mina")} onClick={()=>{pan.current={x:0,y:0};zoom.current=1;setScale(100);}}><LocateFixed size={17}/></button><button aria-label={i18nText("Tela cheia")} onClick={()=>{if(document.fullscreenElement)document.exitFullscreen();else wrap.current?.requestFullscreen?.();}}><Maximize2 size={16}/></button></div>
  <span className="viewport-hint">{i18nText("Arraste para explorar · Selecione um minerador")}</span>
 </div>;
}

