import {RESOURCES,GOLD_LIMIT} from './catalog.mjs';
import {progressionNeeds} from './balance.mjs';

export const oreLocked=(state,id)=>!!state.lockedOres?.[id];
export function oreSaleQuote(state){
 const items=Object.entries(state.ores).filter(([id,n])=>n>0&&!oreLocked(state,id)).map(([id,quantity])=>{
  const ore=RESOURCES[Number(id)-1];return {id:Number(id),name:ore.ore,quantity,price:ore.price,total:quantity*ore.price};
 });
 const total=items.reduce((sum,item)=>sum+item.total,0),quantity=items.reduce((sum,item)=>sum+item.quantity,0);
 const locked=Object.entries(state.ores).filter(([id,n])=>n>0&&oreLocked(state,id)).length;
 const error=!items.length?'Nenhum material destravado para vender.':!Number.isSafeInteger(total)||total>GOLD_LIMIT||state.gold>GOLD_LIMIT-total?'O saldo de Ouro não comporta esta venda. Venda uma quantidade menor.':null;
 const progressionWarning=items.some(item=>progressionNeeds(state).some(r=>r.id===item.id&&(state.ores[item.id]||0)-item.quantity<r.quantity));
 return {items,total,quantity,locked,error,progressionWarning};
}

export function sellOreItems(state,items,expectedTotal){
 if(!Array.isArray(items)||items.length<1||items.length>RESOURCES.length)throw new Error('Lista de materiais inválida. Reabra a confirmação.');
 const seen=new Set();let total=0;
 // Validate the entire confirmed snapshot before changing any item or balance.
 for(const item of items){
  if(!item||!Number.isInteger(item.id)||!RESOURCES[item.id-1]||seen.has(item.id)||!Number.isSafeInteger(item.quantity)||item.quantity<1)throw new Error('Material ou quantidade inválida.');
  if(oreLocked(state,item.id))throw new Error('Um material está travado. Destrave-o ou reabra a confirmação da venda.');
  if((state.ores[item.id]||0)<item.quantity)throw new Error('Seu inventário mudou. Reabra a confirmação da venda.');
  seen.add(item.id);total+=RESOURCES[item.id-1].price*item.quantity;
 }
 if(!Number.isSafeInteger(total)||total>GOLD_LIMIT||!Number.isSafeInteger(expectedTotal)||total!==expectedTotal)throw new Error('Valor da venda inválido. Reabra a confirmação.');
 if(state.gold>GOLD_LIMIT-total)throw new Error('O saldo de Ouro não comporta esta venda.');
 for(const item of items)state.ores[item.id]-=item.quantity;
 state.gold+=total;
 return total;
}
