'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useState} from 'react';
import {X} from 'lucide-react';
import {ownedTools} from '../../lib/game/engine.mjs';
import ToolItem from './ToolItem';
export default function ToolEquipment({state:s,minerId,toolId,busy,onClose,act}:{state:any;minerId?:string;toolId?:string;busy:boolean;onClose:()=>void;act:(a:any,message?:string)=>Promise<any>}){useLanguage();
 const [chosenMiner,setChosenMiner]=useState(minerId||s.miners.find((m:any)=>!m.listed)?.id||'');
 const miner=s.miners.find((m:any)=>m.id===chosenMiner&&!m.listed),all=ownedTools(s);
 const choices=toolId?all.filter((t:any)=>t.id===toolId):all.filter((t:any)=>!t.equippedBy||t.equippedBy===miner?.id);
 const equip=async(id:string|null)=>{if(miner&&await act({type:'equip',id:miner.id,toolId:id},id?'Picareta equipada. O item anterior voltou ao inventário.':'Picareta devolvida ao inventário.'))onClose();};
 return <div className="modal-overlay front" onClick={()=>!busy&&onClose()}><section className="modal tool-equipment" onClick={e=>e.stopPropagation()}><button className="modal-close" aria-label={i18nText("Fechar seleção de picareta")} onClick={onClose}><X size={20}/></button><h2>{i18nText("Equipar picareta")}</h2><p className="muted">{i18nText("Escolha o minerador e o item. É possível possuir várias picaretas do mesmo tipo.")}</p><label className="tool-miner-label">{i18nText("Minerador")}<select aria-label={i18nText("Minerador que receberá a picareta")} value={chosenMiner} disabled={busy} onChange={e=>setChosenMiner(e.target.value)}>{i18nText(s.miners.filter((m:any)=>!m.listed).map((m:any)=><option value={m.id} key={m.id}>{i18nText(m.name)} {i18nText(" · Nv. ")}{i18nText(m.level)}</option>))}</select></label>
  {i18nText(miner?.tool!==null&&miner&&<div className="current-pickaxe"><h3>{i18nText("Item equipado")}</h3><ToolItem compact item={all.find((t:any)=>t.equippedBy===miner.id)}/><button className="text-button" disabled={busy} onClick={()=>equip(null)}>{i18nText("Retirar picareta e guardar no inventário")}</button></div>)}
  <h3>{i18nText(toolId?'Item selecionado':'Picaretas disponíveis')}</h3><div className="pickaxe-grid">{i18nText(choices.map((t:any)=><ToolItem key={t.id} item={t} disabled={busy||!miner||!!t.equippedBy} label={i18nText(t.equippedBy?'Já equipada':'Equipar este item')} onChoose={()=>equip(t.id)}/>))}</div>
  {i18nText(!choices.some((t:any)=>!t.equippedBy)&&<p className="equipment-empty">{i18nText("Não há picareta livre nesta seleção. Fabrique novas unidades na Forja ou retire uma picareta de outro minerador.")}</p>)}
 </section></div>;
}
