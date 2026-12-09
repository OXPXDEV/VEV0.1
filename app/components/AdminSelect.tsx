'use client';
import {useLanguage,t as i18nText,getLocale,matchesText} from '../../lib/i18n/react';
import {Children,isValidElement,useEffect,useId,useMemo,useRef,useState,type ReactNode,type SelectHTMLAttributes} from 'react';
import {createPortal} from 'react-dom';
import {Search,X,Check,ChevronDown,Package,Coins,Gem,Sparkles,Shuffle,Star,Users,Pickaxe,Box,KeyRound,Calendar,Target,Clock,Plus,Minus,Equal,type LucideIcon} from 'lucide-react';
import {SHOP_ITEMS,SHOP_CATEGORIES} from '../../lib/game/shop.mjs';
import {RESOURCES,TOOLS,RARITIES,PASSIVES,fmt} from '../../lib/game/catalog.mjs';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES,essenceDescription,toolDefinition,traitDescription} from '../../lib/game/relics.mjs';
import {EXCLUSIVE_MINERS,EXCLUSIVE_PICKAXES} from '../../lib/game/exclusives.mjs';
import {FOREST_PASSIVES} from '../../lib/game/forest-catalog.mjs';
import {FISHER_PASSIVES} from '../../lib/game/fishing-catalog.mjs';
import {boostType} from '../../lib/game/boosts.mjs';
import {chestFamily} from '../../lib/game/chests.mjs';
import ShopItemArt from './ShopItemArt';

type Option={value:string;name:string;group:string;description:string;color:string;item?:any;icon?:LucideIcon;disabled?:boolean};
type Props=Omit<SelectHTMLAttributes<HTMLSelectElement>,'onChange'|'size'> & {label:string;source?:string;context?:any;onChange:(value:string)=>void};
const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const textOf=(node:ReactNode):string=>Children.toArray(node).map(x=>isValidElement<{children?:ReactNode}>(x)?textOf(x.props.children):String(x??'')).join('');
function optionNodes(children:ReactNode,group=''):Array<{value:string;name:string;group:string;disabled:boolean}>{
 const rows:Array<{value:string;name:string;group:string;disabled:boolean}>=[];
 Children.forEach(children,node=>{if(!isValidElement<{value?:string|number;label?:string;disabled?:boolean;children?:ReactNode}>(node))return;
  if(node.type==='option')rows.push({value:String(node.props.value??textOf(node.props.children)),name:textOf(node.props.children),group,disabled:!!node.props.disabled});
  else rows.push(...optionNodes(node.props.children,node.type==='optgroup'?String(node.props.label):group));
 });return rows;
}
const categoryIcons:Record<string,LucideIcon>={all:Package,ore:Pickaxe,miner:Users,tool:Pickaxe,crystal:Gem,essence:Sparkles,chest:Box,chestKey:KeyRound,gold:Coins,lumita:Gem};
function describe(row:ReturnType<typeof optionNodes>[number],source:string,context:any):Option{
 let option:Option={...row,group:row.group||'Opções',description:row.name,color:'#8ba99f',icon:Package},key='';
 if(source==='catalog')key=row.value;
 if(source==='stock')key=`${context}:${row.value}`;
 if(source==='miner')key=`miner:${row.value}`;
 if(source==='tool')key=row.value.replace(/^base:/,'tool:');
 if(source==='essence')key=`essence:${row.value}`;
 if(source==='player'){return {...option,group:'Jogadores',icon:Users,description:row.value?`Entregar cartas ao jogador ${row.name}. ID: ${row.value}`:'Selecione a conta que receberá as cartas no inventário.'};}
 if(source==='ownedMiner'){
  const m=context?.find((m:any)=>m.id===row.value);if(!m)return {...option,group:'Mineradores do jogador',description:'Deixa este espaço da equipe vazio.',icon:Users};
  return {...option,group:'Mineradores do jogador',color:RARITIES[m.rarity].color,item:{kind:'miner',miner:m},description:`${RARITIES[m.rarity].name} · nível ${m.level}/20. ${PASSIVES[m.passive].name}: ${PASSIVES[m.passive].description} ${m.tool===null?'Sem picareta.':toolDefinition(m.toolItem||{tier:m.tool}).name+'.'} ${m.active?'Equipado na equipe.':'Na reserva.'}`};
 }
 if(source==='ownedTool'){
  const item=context?.find((x:any)=>x.id===row.value);if(!item)return {...option,group:'Picaretas do jogador',description:'O minerador fica sem picareta equipada.',icon:Pickaxe};
  const t:any=toolDefinition(item);return {...option,group:'Picaretas do jogador',item:{kind:'tool',tool:item},description:`${fmt(t.power)} de força · ${item.slots||1} slots de encantamento. ${item.enchantments?.length||0} encantamentos aplicados. ${t.exclusivePassive?.description||''} ID: ${item.id}`};
 }
 const item=SHOP_ITEMS.find(x=>x.key===key);
 if(item){
  option={...option,item,group:row.group||SHOP_CATEGORIES.find(x=>x[0]===item.kind)?.[1]||'Itens',description:item.description||item.name};
  if(item.kind==='ore'){const x=RESOURCES.find(x=>x.id===item.ore)!;option.description=`${x.mineId?`Minério da mina ${x.mineId}`:'Pedra comum, encontrada em todas as minas'}. Material para a Forja e progressão. Valor na loja: ${fmt(x.price)} Ouro por unidade.`;}
  if(item.kind==='miner'){const special=EXCLUSIVE_MINERS.find(x=>x.skin===item.skin);option.description=special?`${special.passiveName}: ${special.description} Combina uma passiva exclusiva e uma passiva padrão. Nível máximo 20.`:'Aparência de minerador. A raridade, nível e passiva serão definidos nos outros campos. Nível máximo 20; seis passivas padrão disponíveis.';option.color=special?'#edc875':'#a9b7ac';}
  if(item.kind==='tool'){const unique=UNIQUE_PICKAXES.find(x=>x.id===item.uniqueId),exclusive=EXCLUSIVE_PICKAXES.find(x=>x.id===item.exclusiveId);option.description=exclusive?`${exclusive.passiveName}: ${exclusive.description} Picareta exclusiva do Baú Único; combina passivas únicas e encantamento.`:unique?`${fmt(unique.power)} de força. ${traitDescription(unique.trait)} +${(unique.bonus*100).toFixed(1)}%. Picareta única forjada com cristal.`:`${fmt(TOOLS[item.tier!].power)} de força. Custo de forja: ${fmt(TOOLS[item.tier!].cost)} Ouro, além dos materiais da receita. Pode receber de 1 a 3 slots de encantamento.`;option.color=exclusive?'#edc875':unique?'#b79bea':'#a9b7ac';}
  if(item.kind==='essence'){const e=ESSENCES.find(x=>x.id===item.itemId)!;option.description=`${RARITIES[e.rarity].name}. ${essenceDescription(e)} Sucesso no encantamento: ${Math.round(e.chance*100)}%. Consome uma essência por tentativa.`;option.color=e.color;}
  if(item.kind==='crystal'){const c=CRYSTALS.find(x=>x.id===item.itemId)!;option.description='Cristal raríssimo encontrado nas minas. Usado como ingrediente para forjar as 12 picaretas únicas da sua família.';option.color=c.color;}
  if(item.kind==='chest'||item.kind==='chestKey'){const f=chestFamily(item.family)!;option.description=item.kind==='chest'?`${f.description}${f.keyName?` Requer 1 ${f.keyName}.`:''}`:`Abre apenas o ${f.chestName}. Uma chave e um baú do mesmo tipo são consumidos por abertura.`;option.color=f.color;}
  return option;
 }
 if(source==='catalog'&&row.value==='lumita'||source==='currency'){const lumita=row.value==='lumita';return {...option,group:'Moedas',icon:lumita?Gem:Coins,color:lumita?'#c2a4ea':'#e5c47d',description:lumita?'Moeda Lumita do mundo de teste. Usada em compras e recompensas configuradas para Lumita.':'Ouro do jogo. Usado na Forja, contratação, espaços de equipe e compras configuradas para Ouro.'};}
 if(source==='rarity'){const r=RARITIES[Number(row.value)];return {...option,group:'Raridades',color:r.color,icon:Star,description:`${r.name}: multiplicador de poder de mineração ×${r.power}. A aparência e a passiva são configuradas separadamente.`};}
 if(source==='passive'&&(context==='lumberjack'||context==='fisher')){const p=(context==='lumberjack'?FOREST_PASSIVES:FISHER_PASSIVES)[Number(row.value)];return {...option,group:'Passivas',icon:p?Sparkles:Shuffle,color:'#dfc58c',description:p?p.name+' · +'+Math.round(p.bonus*100)+'%':'Passiva aleatória.'};}
 if(source==='passive'){const p=PASSIVES[Number(row.value)];return {...option,group:'Passivas',icon:p?Sparkles:Shuffle,color:'#dfc58c',description:p?p.description:'Sorteia uma das seis passivas padrão ao entregar o minerador. Cada passiva tem a mesma chance.'};}
 if(source==='slots')return {...option,group:'Encantamento',icon:row.value==='0'?Shuffle:Sparkles,color:'#b79bea',description:row.value==='0'?'Sorteia de 1 a 3 espaços de encantamento para cada picareta entregue.':`A picareta receberá ${row.value} espaço(s) para essências de encantamento.`};
 if(source==='category')return {...option,group:'Categorias',icon:categoryIcons[row.value]||Package,description:row.value==='all'?'Mostra os itens de todas as categorias.':`Mostra e permite selecionar ${row.name.toLowerCase()} no catálogo.`};
 if(source==='mode')return {...option,group:'Operação de estoque',icon:row.value==='add'?Plus:row.value==='remove'?Minus:Equal,description:row.value==='add'?'Soma a quantidade informada ao estoque existente.':row.value==='remove'?'Subtrai a quantidade informada do estoque existente.':'Substitui o estoque total pela quantidade informada.'};
 if(source==='period')return {...option,group:'Período das missões',icon:Calendar,description:row.value==='daily'?'A contagem da missão reinicia a cada dia.':row.value==='weekly'?'A contagem da missão reinicia às segundas, à meia-noite de Brasília.':row.value==='monthly'?'A contagem reinicia no primeiro dia de cada mês, à meia-noite de Brasília.':'A contagem acumula durante a temporada do passe.'};
 if(source==='metric')return {...option,group:'Objetivos das missões',icon:row.value==='workSeconds'?Clock:Target,description:row.value==='workSeconds'?'Conta segundos efetivos de mineração. 1.800 segundos equivalem a 30 minutos online; offline segue 25% do ritmo.':`Conta automaticamente: ${row.name.toLowerCase()}. A meta e os pontos da missão são configurados nos outros campos.`};
 if(source==='status')return {...option,group:'Anúncios do mercado',description:row.value==='active'?'Anúncios publicados e disponíveis para compra.':row.value==='sold'?'Anúncios cuja venda foi concluída.':'Anúncios retirados do mercado.'};
 if(source==='essence'&&!row.value)return {...option,group:'Encantamento',icon:Sparkles,description:'Deixa este espaço de encantamento vazio.'};
 return option;
}
function Art({option,size}:{option:Option;size:number}){useLanguage();const Icon=option.icon||Package;return option.item?<ShopItemArt item={option.item} size={size}/>:<span className="admin-choice-symbol" style={{width:size,height:size,color:option.color}}><Icon size={size*.6}/></span>;}
export default function AdminSelect({label,source='',context,children,value,disabled,onChange,'aria-label':ariaLabel}:Props){const language=useLanguage();
 const options=useMemo(()=>optionNodes(children).map(row=>describe(row,source,context)),[children,source,context,language]),selected=options.find(x=>x.value===String(value??''));
 const [open,setOpen]=useState(false),[search,setSearch]=useState(''),[group,setGroup]=useState('all'),[preview,setPreview]=useState(''),[limit,setLimit]=useState(48),title=useId(),trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
 const groups=Array.from(new Set(options.map(x=>x.group))),filtered=options.filter(x=>(group==='all'||x.group===group)&&matchesText([x.name,x.description,x.group],search)),shown=filtered.slice(0,limit),inspected=options.find(x=>x.value===preview)||selected||shown[0];
 useEffect(()=>{if(!open)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';input.current?.focus();
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);return;}if(event.key!=='Tab')return;const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
  document.addEventListener('keydown',key,true);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',key,true);trigger.current?.focus({preventScroll:true});};
 },[open]);
 const choose=(option:Option)=>{if(disabled||option.disabled)return;setOpen(false);if(option.value!==String(value??''))onChange(option.value);};
 return <><button type="button" className="admin-visual-select" ref={trigger} aria-label={i18nText(ariaLabel||label)} aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={()=>{setSearch('');setGroup(options.length>48&&groups.length>1&&selected?selected.group:'all');setPreview(selected?.value??'');setLimit(48);setOpen(true);}}>{i18nText(selected&&<Art option={selected} size={38}/>)}<span><strong>{i18nText(selected?.name||'Selecionar…')}</strong><small>{i18nText(selected?.group||label)}</small></span><ChevronDown size={16}/></button>
 {i18nText(open&&typeof document!=='undefined'&&createPortal(<div className="modal-overlay admin-picker-overlay" onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}><div className="admin-picker-dialog" role="dialog" aria-modal="true" aria-labelledby={title} ref={dialog}>
  <header><Package size={20}/><div><h2 id={title}>{i18nText(label)}</h2><p>{i18nText("Veja a imagem e passe o mouse para inspecionar. Clique para selecionar.")}</p></div><button type="button" aria-label={i18nText("Fechar seletor")} onClick={()=>setOpen(false)}><X size={21}/></button></header>
  <div className="admin-picker-search"><Search size={17}/><input ref={input} aria-label={i18nText(`Buscar em ${label}`)} placeholder={i18nText("Buscar por nome ou descrição…")} value={search} onChange={e=>{setSearch(e.target.value);setLimit(48);}}/>{i18nText(search&&<button type="button" aria-label={i18nText("Limpar busca do seletor")} onClick={()=>{setSearch('');setLimit(48);input.current?.focus();}}><X size={16}/></button>)}<span>{i18nText(filtered.length)} {i18nText(" opções")}</span></div>
  {i18nText(groups.length>1&&<div className="admin-picker-categories" aria-label={i18nText("Categorias do seletor")}>{i18nText(['all',...groups].map(g=><button type="button" key={g} aria-pressed={group===g} onClick={()=>{setGroup(g);setLimit(48);}}>{i18nText(g==='all'?'Todos':g)}<small>{i18nText(g==='all'?options.length:options.filter(x=>x.group===g).length)}</small></button>))}</div>)}
  <div className="admin-picker-content"><div className="admin-picker-scroll"><div className="admin-picker-grid" role="listbox" aria-label={i18nText(`Opções de ${label}`)} onKeyDown={event=>{const nodes=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=option]:not(:disabled)')),index=nodes.indexOf(event.target as HTMLButtonElement);if(index<0)return;const columns=getComputedStyle(event.currentTarget).gridTemplateColumns.split(' ').length,offset:Record<string,number>={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns};let next:number;if(event.key in offset)next=Math.max(0,Math.min(nodes.length-1,index+offset[event.key]));else if(event.key==='Home')next=0;else if(event.key==='End')next=nodes.length-1;else return;event.preventDefault();nodes[next]?.focus();}}>{i18nText(shown.map(option=><button type="button" role="option" aria-selected={option.value===String(value??'')} key={option.value} disabled={option.disabled} className={`admin-picker-slot ${option.value===String(value??'')?'selected':''}`} style={{'--choice-color':option.color} as React.CSSProperties} title={i18nText(option.description)} onMouseEnter={()=>setPreview(option.value)} onFocus={()=>setPreview(option.value)} onClick={()=>choose(option)}><Art option={option} size={64}/><strong>{i18nText(option.name)}</strong><small>{i18nText(option.group)}</small>{i18nText(option.value===String(value??'')&&<span className="admin-picker-check"><Check size={13}/></span>)}</button>))}</div>{i18nText(!filtered.length&&<div className="admin-picker-empty">{i18nText("Nenhuma opção encontrada. Ajuste a busca ou a categoria.")}</div>)}{i18nText(filtered.length>limit&&<button type="button" className="button secondary admin-picker-more" onClick={()=>setLimit(n=>n+48)}>{i18nText("Mostrar mais ")}{i18nText(Math.min(48,filtered.length-limit))} {i18nText(" opções")}</button>)}</div>
   <aside className="admin-picker-preview" aria-label={i18nText("Prévia da opção")}>{i18nText(inspected&&<><div className="admin-picker-preview-art" style={{'--choice-color':inspected.color} as React.CSSProperties}><Art option={inspected} size={112}/></div><small>{i18nText(inspected.group)}</small><h3>{i18nText(inspected.name)}</h3><p>{i18nText(inspected.description)}</p><button type="button" className="button primary full" disabled={inspected.disabled} onClick={()=>choose(inspected)}><Check size={16}/>{i18nText("Selecionar")}</button></>)}</aside>
  </div><footer><span>{i18nText("Selecionado: ")}<strong>{i18nText(selected?.name||'Nenhum')}</strong></span><button type="button" className="button secondary" onClick={()=>setOpen(false)}>{i18nText("Cancelar")}</button></footer>
 </div></div>,document.body))}</>;
}
