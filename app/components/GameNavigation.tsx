'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useRef,useState} from 'react';
import {Flame,Coins,Gem} from 'lucide-react';
import {Sprite,OreIcon} from './MinerSprites';
import ChestArt from './ChestArt';
import {PickaxeIcon} from './ToolItem';
import RelicArt from './RelicArt';
import FishingArt from './FishingArt';
import ForestArt from './ForestArt';

export const GAME_NAV=[['mine','Sua mina'],['mines','Exploração'],['team','Equipe'],['catalog','Mineradores'],['chests','Baús'],['pass','Passe'],['forge','Forja'],['enchant','Encantamento'],['inventory','Inventário'],['shop','Loja oficial'],['market','Mercado'],['wallet','Carteira']] as const;
const accents:Record<string,string>={pass:'#ebcd7f',mine:'#e6ba6e',mines:'#92bfa3',team:'#dbac76',catalog:'#b7a4db',chests:'#e6ba6e',forge:'#ee9d69',enchant:'#b7a4db',inventory:'#b4bb87',shop:'#e6ba6e',market:'#92bfa3',wallet:'#b7a4db'};
function NavigationArt({id,animated}:{id:string;animated:boolean}){useLanguage();
 if(id.startsWith('forest'))return <ForestArt kind={id==='forestForge'?'axe':id==='forestChests'?'forestChest':id==='forestTeam'||id==='forestCatalog'?'lumberjack':'tree'} id={id==='forestForge'?'axe-10':id==='forestChests'?'chest':id==='forestTeam'||id==='forestCatalog'?4:'wood-4'} size={48}/>;
 if(id.startsWith('fishing'))return <FishingArt kind={id==='fishingForge'?'rod':id==='fishingChests'?'fishingChest':id==='fishingTeam'||id==='fishingCatalog'?'fisher':'fish'} id={id==='fishingForge'?'rod-4':id==='fishingChests'?'chest':id==='fishingTeam'||id==='fishingCatalog'?4:'fish-26'} size={43}/>;
 switch(id){
  case 'mine':return <><OreIcon ore={2} size={37}/><span className="nav-art-pick"><PickaxeIcon tier={3} size={40}/></span></>;
  case 'pass':return <svg className="nav-painted-icon" viewBox="0 0 64 52" fill="none"><path d="M9 10h46v9q-9 7 0 13v10H9V32q9-6 0-13z" fill="#ad8b43" stroke="#f2d48d" strokeWidth="2"/><path d="M22 13v26m20-26v26" stroke="#f7df9b" strokeWidth="2" strokeDasharray="3 3"/><path d="m32 17 4 7 7 1-5 6 1 8-7-4-7 4 1-8-5-6 7-1z" fill="#f4d58d" stroke="#5c4b2f" strokeWidth="2"/></svg>;
  case 'mines':return <svg className="nav-painted-icon" viewBox="0 0 64 52" fill="none"><path d="m5 12 17-7 20 6 17-6v34l-17 7-20-6-17 7z" fill="#b1bd8d" stroke="#394b39" strokeWidth="3"/><path d="M22 6v34l20 6V11z" fill="#7c9877"/><path d="m12 30 10-8 11 8 15-12" stroke="#f4d48b" strokeWidth="3" strokeDasharray="4 3"/><path d="m44 17 6-8 6 8-6 9z" fill="#e6ba6e" stroke="#54452f" strokeWidth="2"/><circle cx="50" cy="16" r="2" fill="#fff0bb"/></svg>;
  case 'team':return <><span className="nav-art-companion"><Sprite skin={42} size={46} animated={animated}/></span><Sprite skin={0} size={55} animated={animated}/></>;
  case 'catalog':return <><span className="nav-portrait-frame"/><Sprite skin={90} size={61} animated={animated}/></>;
  case 'chests':return <ChestArt size={57} pose={animated?1:0}/>;
  case 'forge':return <><span className="nav-forge-flame"><Flame size={38} fill="#df7f42" stroke="#f6bf70"/></span><PickaxeIcon tier={5} size={49}/></>;
  case 'enchant':return <><RelicArt kind="crystal" id="sonho" size={48}/><span className="nav-art-spark">{i18nText("✦")}</span></>;
  case 'inventory':return <svg className="nav-painted-icon" viewBox="0 0 64 52" fill="none"><path d="M23 12V8q9-7 18 0v4" stroke="#d1ad71" strokeWidth="5"/><path d="M13 16q0-6 7-6h24q7 0 7 6l4 28H9z" fill="#736044" stroke="#3e3429" strokeWidth="3"/><path d="M17 20h30l-2 12H19z" fill="#af8c53" stroke="#d4b578" strokeWidth="2"/><path d="M23 34h18v13H23z" fill="#8d7045" stroke="#d4b578" strokeWidth="2"/><path d="M28 25h8v9h-8z" fill="#e5c683" stroke="#4c3a27" strokeWidth="2"/><path d="M14 30H8v13h7m34-13h7v13h-7" fill="#96774d" stroke="#3e3429" strokeWidth="2"/></svg>;
  case 'shop':return <><ChestArt family="unique" size={56} pose={animated?1:0}/><Coins className="nav-art-coin" size={22} fill="#b88636" stroke="#f6d688"/></>;
  case 'market':return <svg className="nav-painted-icon" viewBox="0 0 64 52" fill="none"><path d="M12 22h40v24H12z" fill="#816542" stroke="#3d3429" strokeWidth="3"/><path d="M9 10h46l5 15H4z" fill="#88aa94" stroke="#344c43" strokeWidth="3"/><path d="m19 10-3 15h11l1-15m10 0 1 15h10l-3-15" fill="#d8d2a7"/><path d="M8 31h48v8H8z" fill="#b99962" stroke="#3d3429" strokeWidth="2"/><path d="M19 40v6m26-6v6" stroke="#d6b984" strokeWidth="3"/><path d="m28 30 5-8 6 8-6 6z" fill="#c5b3f0" stroke="#5d4e7c" strokeWidth="2"/></svg>;
  default:return <><Coins className="nav-wallet-coins" size={39} fill="#aa7c35" stroke="#f4d48b"/><Gem className="nav-wallet-gem" size={29} fill="#8a73b5" stroke="#dfd2ff"/></>;
 }
}
export default function GameNavigation({tab,onNavigate,teamCount,minerCount,chestCount,reducedEffects=false,profession='mine'}:{profession?:string;reducedEffects?:boolean;tab:string;onNavigate:(id:string)=>void;teamCount:number;minerCount:number;chestCount:number}){useLanguage();
 const [interacting,setInteracting]=useState<string|null>(null),[systemReduced,setSystemReduced]=useState(false);
 const navigation=useRef<HTMLElement>(null),reduceMotion=reducedEffects||systemReduced;
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),update=()=>setSystemReduced(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 useEffect(()=>{const menu=navigation.current,selected=menu?.querySelector<HTMLElement>('[aria-current="page"]');if(!menu||!selected)return;const item=selected.getBoundingClientRect(),bounds=menu.getBoundingClientRect();if(item.left<bounds.left+6||item.right>bounds.right-6)menu.scrollTo({left:menu.scrollLeft+item.left-bounds.left-(menu.clientWidth-item.width)/2,behavior:'instant'});},[tab]);
 return <div className="expedition-nav-frame" data-reduced={reduceMotion}><nav ref={navigation} className="expedition-nav" aria-label={i18nText("Navegação da expedição")}><div className="expedition-nav-track">{i18nText((profession==='forest'?[['mine','Floresta'],['forestExplorer','Exploração'],['forestTeam','Equipe'],['forestCatalog','Lenhadores'],['forestTrees','Árvores'],['forestChests','Baús'],['forestForge','Machados'],['inventory','Inventário'],['shop','Loja oficial'],['market','Mercado'],['pass','Passe'],['wallet','Carteira']]:profession==='fishing'?[['mine','Rio'],['fishingTeam','Equipe'],['fishingCatalog','Pescadores'],['fishingCollection','Peixes'],['fishingChests','Baús'],['fishingForge','Varas'],['inventory','Inventário'],['shop','Loja oficial'],['market','Mercado'],['pass','Passe'],['wallet','Carteira']]:GAME_NAV).map(([id,label])=>{
  const count=['team','fishingTeam','forestTeam'].includes(id)?teamCount:['catalog','fishingCatalog','forestCatalog'].includes(id)?minerCount:['chests','fishingChests','forestChests'].includes(id)?chestCount:null;
  return <button key={id} className={`expedition-tab ${tab===id?'active':''}`} style={{'--nav-accent':accents[id]||'#7dc9c4'} as React.CSSProperties} aria-label={i18nText(label)} aria-current={tab===id?'page':undefined} title={i18nText(`${label}${count!==null?` · ${count}`:''}`)} onClick={()=>onNavigate(id)} onMouseEnter={()=>setInteracting(id)} onMouseLeave={()=>setInteracting(null)} onFocus={()=>setInteracting(id)} onBlur={()=>setInteracting(null)}><span className={`expedition-tab-art art-${id}`} aria-hidden="true"><NavigationArt id={id==='mine'&&profession==='forest'?'forestHome':profession==='fishing'&&id==='mine'?'fishingRiver':id} animated={!reduceMotion&&interacting===id}/></span><span className="expedition-tab-label">{i18nText(label)}</span>{i18nText(count!==null&&<span className="expedition-tab-count" aria-hidden="true">{i18nText(count)}</span>)}<span className="expedition-tab-gem" aria-hidden="true"/></button>;
 }))}</div></nav><span className="expedition-nav-hint">{i18nText("Deslize para explorar o menu")}</span></div>;
}
