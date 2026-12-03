'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useMemo,useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Compass,Lock,MapPin,Pickaxe} from 'lucide-react';
import {MINES,BIOMES,RESOURCES,TOOLS,fmt} from '../../lib/game/catalog.mjs';
import {currentMineLevel,mineAtLevel,MINE_LEVELS,unlockedMineLevel} from '../../lib/game/mine-levels.mjs';
import {mineForecast} from '../../lib/game/progression.mjs';
import {sectorComposition} from '../../lib/game/mine-composition.mjs';
import {BALANCE_VERSION} from '../../lib/game/balance.mjs';
import {OreIcon} from './MinerSprites';

const STATIONS=[[12,77],[29,80],[46,71],[66,80],[85,67],[79,47],[60,41],[40,49],[23,33],[47,18]];
const pct=(n:number)=>n.toLocaleString(getLocale(),{maximumFractionDigits:1});
type Props={state:any;currentStats:any;busy:boolean;act:(a:any,message?:string)=>Promise<any>;ask:(title:string,description:string,action:any,label?:string)=>void};
export default function MineExplorer({state:s,currentStats,busy,act,ask}:Props){useLanguage();
 const [selected,setSelected]=useState(s.mine),[level,setLevel]=useState(currentMineLevel(s));
 const mine=MINES[selected-1],region=mine.biome,biome=BIOMES[region],regional=MINES.filter(m=>m.biome===region),available=unlockedMineLevel(s,selected),m=mineAtLevel(selected,level)!,forecast=mineForecast(s,selected,level)!;
 const current=s.mine===selected&&currentMineLevel(s)===level;
 const generated=useMemo(()=>sectorComposition(s,selected,s.sector,level),[selected,level,s.sector,s.created]);
 const stats=current&&currentStats?.mine===selected&&currentStats?.level===level?currentStats:generated,a=stats.spawned;
 const choose=(id:number)=>{setSelected(id);setLevel(id===s.mine?currentMineLevel(s):Math.max(1,unlockedMineLevel(s,id)));};
 const changeRegion=(id:number)=>choose(Math.max(0,Math.min(9,id))*10+1);
 const explore=async()=>{
  if(forecast.unlocked){await act({type:'mine',mine:selected,level},`Equipe na mina de ${mine.ore}, nível ${level}.`);return;}
  if(!forecast.canUnlock)return;
  ask(`Liberar mina ${selected}, nível ${level}`,`Consumir ${(forecast.requirements||[]).map(r=>`${r.quantity.toLocaleString(getLocale())} ${RESOURCES[r.id-1].ore}`).join(' + ')}? O pagamento é único.`,{type:'unlockDepth',depth:s.unlockedDepth,balanceVersion:BALANCE_VERSION},'Consumir e liberar');
 };
 return <div className="expedition-explorer">
  <div className="expedition-toolbar"><div className="expedition-region"><button aria-label={i18nText("Região anterior")} disabled={region===0} onClick={()=>changeRegion(region-1)}><ChevronLeft size={18}/></button><label><span>{i18nText("REGIÃO ")}{i18nText(region+1)} {i18nText(" / 10")}</span><select aria-label={i18nText("Região das minas")} value={region} onChange={e=>changeRegion(Number(e.target.value))}>{i18nText(BIOMES.map(b=><option key={b.id} value={b.id}>{i18nText(b.name)} {i18nText(" · ")}{i18nText(b.id*10+1)}{i18nText("–")}{i18nText(b.id*10+10)}</option>))}</select></label><button aria-label={i18nText("Próxima região")} disabled={region===9} onClick={()=>changeRegion(region+1)}><ChevronRight size={18}/></button></div><button className="button secondary" onClick={()=>choose(s.mine)}><MapPin size={15}/>{i18nText("Mina atual")}</button></div>
  <div className="expedition-layout">
   <section className={`expedition-map region-${region}`} aria-label={i18nText(`Mapa de mineração: ${biome.name}`)}>
    <img className="expedition-map-art" src="/art/exploration-island.png" alt={i18nText("Ilha de mineração em pixel art, com montanhas, trilhos e dez entradas de minas")} draggable={false}/>
    <div className="expedition-map-caption"><Compass size={16}/><span>{i18nText("ESCOLHA SUA PRÓXIMA MINA")}<small>{i18nText("Minas ")}{i18nText(region*10+1)}{i18nText("–")}{i18nText(region*10+10)}</small></span></div>
    <svg className="expedition-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={STATIONS.map(([x,y])=>`${x},${y}`).join(' ')} className="route-shadow"/><polyline points={STATIONS.map(([x,y])=>`${x},${y}`).join(' ')}/></svg>
    {i18nText(regional.map((item,index)=>{const [x,y]=STATIONS[index],unlocked=unlockedMineLevel(s,item.id)>0,active=item.id===s.mine;return <button key={item.id} className={`expedition-node ${unlocked?'available':'locked'} ${active?'mining':''} ${selected===item.id?'selected':''}`} style={{left:`${x}%`,top:`${y}%`}} aria-label={i18nText(`Mina ${item.id}: ${item.ore}${active?', em escavação':unlocked?', disponível':', bloqueada'}`)} aria-pressed={selected===item.id} onClick={()=>choose(item.id)}><span className="expedition-node-number">{i18nText(item.id)}</span><i aria-hidden="true">{i18nText(active?<Pickaxe size={13}/>:unlocked?<Check size={13}/>:<Lock size={12}/>)}</i><span className="expedition-node-name">{i18nText(item.ore)}</span></button>;}))}
    <div className="expedition-map-legend"><span><Check size={12}/>{i18nText("Liberada")}</span><span><Pickaxe size={12}/>{i18nText("Escavando")}</span><span><Lock size={12}/>{i18nText("Bloqueada")}</span></div>
   </section>
   <section className="expedition-selection" aria-label={i18nText(`Detalhes da mina ${selected}`)}>
    <header><OreIcon ore={mine.oreId} size={52}/><div><span className="eyebrow">{i18nText("MINA ")}{i18nText(String(selected).padStart(2,'0'))} {i18nText(" / 100")}</span><h2>{i18nText(mine.ore)}</h2><small>{i18nText(available?`${available}/10 níveis liberados`:'Ainda não descoberta')}</small></div></header>
    <div className="expedition-level-label"><strong>{i18nText("Profundidade")}</strong><span>{i18nText("Nível ")}{i18nText(level)}{i18nText("/10")}</span></div>
    <div className="expedition-depths" aria-label={i18nText("Profundidades da mina selecionada")}>{i18nText(MINE_LEVELS.map(({level:n})=><button key={n} aria-label={i18nText(`Ver nível ${n}`)} aria-pressed={level===n} className={`${level===n?'selected':''} ${n>available?'locked':''}`} onClick={()=>setLevel(n)}>{i18nText(n)}{i18nText(n>available&&<Lock size={10}/>)}</button>))}</div>
    <div className="expedition-deposits" aria-label={i18nText("Composição dos veios")}><div><strong>{i18nText(pct(a.primaryPercent))}{i18nText("%")}</strong><span>{i18nText(mine.ore)} {i18nText(" · ")}{i18nText(a.primary)} {i18nText(" veios")}</span></div><div><strong>{i18nText(pct(a.stonePercent))}{i18nText("%")}</strong><span>{i18nText("Pedra · ")}{i18nText(a.stone)} {i18nText(" veios")}</span></div>{i18nText(a.next>0&&<div className="next"><strong>{i18nText(pct(a.nextPercent))}{i18nText("%")}</strong><span>{i18nText(m.nextOre)} {i18nText(" · ")}{i18nText(a.next)} {i18nText(" veios")}</span></div>)}<div className="expedition-composition-bar" aria-hidden="true"><i style={{width:`${a.primaryPercent}%`}}/><b style={{width:`${a.nextPercent}%`}}/></div><small>{i18nText("Mapa ")}{i18nText(a.total)} {i18nText(" veios · meta ")}{i18nText(m.orePercent)}{i18nText("% minérios / ")}{i18nText(100-m.orePercent)}{i18nText("% Pedra")}</small></div>
    <div className="expedition-tool"><Pickaxe size={15}/><span>{i18nText(TOOLS[m.tool].name)}<small>{i18nText("Dureza ")}{i18nText(fmt(m.hardness))}</small></span></div>
    {i18nText(!forecast.unlocked&&<div className="expedition-requirements">{i18nText(forecast.immediate?<><strong>{i18nText("Materiais para liberar")}</strong>{i18nText(forecast.requirements.map(r=><div key={r.id} className={r.owned>=r.quantity?'enough':''}><span>{i18nText(RESOURCES[r.id-1].ore)}</span><b>{i18nText(fmt(r.owned))} {i18nText(" / ")}{i18nText(fmt(r.quantity))}</b></div>))}</>:<p>{i18nText("Libere os níveis anteriores para chegar aqui.")}</p>)}</div>)}
    {i18nText(!forecast.compatible&&<p className="expedition-warning">{i18nText("Equipe uma picareta compatível para escavar.")}</p>)}
    <button className={`button ${current?'secondary':'primary'} full expedition-explore`} disabled={busy||current||!forecast.compatible||!forecast.unlocked&&!forecast.canUnlock} onClick={explore}>{i18nText(current?<><Pickaxe size={16}/>{i18nText("Escavando neste nível")}</>:forecast.unlocked?<><Pickaxe size={16}/>{i18nText("Escavar mina · nível ")}{i18nText(level)}</>:forecast.canUnlock?'Consumir materiais e liberar':forecast.immediate?'Reúna os materiais':<><Lock size={14}/>{i18nText("Nível bloqueado")}</>)}</button>
   </section>
  </div>
 </div>;
}
