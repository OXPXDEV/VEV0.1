import {chestFamily,chestOdds,oreChestQuote} from './chests.mjs';
import {STANDARD_MINER_APPEARANCE_COUNT,MINER_APPEARANCES} from './miner-art.mjs';
import {PASSIVES} from './catalog.mjs';

export function rewardInventoryTarget(receipt){
 if(receipt?.receipts)return receipt.receipts.map(rewardInventoryTarget).find(Boolean)||null;
 const prize=receipt?.prize;
 if(receipt?.miner)return {category:'miners',id:receipt.miner.id};
 if(prize?.kind==='tool')return {category:'tools',id:prize.tool.id};
 if(prize?.kind==='chest'||prize?.kind==='chestKey')return {category:'chests',id:prize.itemId};
 if(receipt?.materials)return {category:'ores',id:`ore-${receipt.materials.items[1].id}`};
 return null; // Gold is credited to the wallet, rather than represented as a bag item.
}
export function rewardInventorySlot(slots,target){
 if(!target)return null;
 return slots.find(slot=>slot.key===target.id||slot.miner?.id===target.id||slot.items?.some(item=>item.id===target.id))||null;
}
export function regularChestContents(state,family){
 const definition=chestFamily(family);if(!definition||definition.id==='unique')throw Error('Use as recompensas configuradas do Baú Único.');
 if(definition.reward==='ores')return {materials:oreChestQuote(state).items.map(item=>({...item,chance:1})),rarities:[],miners:[],passives:[]};
 return {materials:[],rarities:chestOdds(state.rank,family),miners:MINER_APPEARANCES.slice(0,STANDARD_MINER_APPEARANCE_COUNT).map(miner=>({...miner,kind:'miner',skin:miner.id,chance:1/STANDARD_MINER_APPEARANCE_COUNT})),passives:PASSIVES.map(passive=>({...passive,chance:1/PASSIVES.length}))};
}
