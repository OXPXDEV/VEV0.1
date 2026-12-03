import {RESOURCES,hash} from './catalog.mjs';

// One appearance per resource ID. The inventory icon, exploration card, mine
// vein and its breaking fragments all resolve the same atlas cell and tint.
const initial={
 1:[0,'grayscale(.7) saturate(.45) brightness(.85)'],
 101:[1,'sepia(.45) saturate(.65) hue-rotate(-12deg)'],
 2:[0,'grayscale(1) brightness(.4)'],3:[1,'none'],
 4:[2,'grayscale(.85) brightness(1.1)'],5:[2,'grayscale(.6) sepia(.15)'],
 6:[0,'sepia(.6) saturate(.65) hue-rotate(-15deg)'],7:[0,'grayscale(.8) brightness(1.35)'],
 8:[2,'grayscale(.8) brightness(.7)'],9:[0,'grayscale(.65) brightness(.75)'],
 10:[7,'saturate(1.3) hue-rotate(10deg)'],
};
export function oreAppearance(oreId){
 const ore=RESOURCES[oreId-1];if(!ore)throw new Error('Minério desconhecido.');
 const [family,filter]=initial[oreId]||[ore.biome,`hue-rotate(${(hash(ore.ore)%41)-20}deg) saturate(${.85+(hash(ore.ore)%6)*.08})`];
 return {oreId,name:ore.ore,family,filter,x:family%5*250.8,y:family<5?80:365,width:250.8,height:250};
}
