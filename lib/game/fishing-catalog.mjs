export const FISHING_VERSION=1;
export const FISHING_RARITY_WEIGHTS=[70,23,5.5,1.2,.28,.02];
export const FISHING_XP=[0,60,180,420,840,1500,2400,3600,5400,7800];
const names=[
 ['Lambari','Piaba','Cará','Guaru','Acará-verde','Cascudinho'],
 ['Tilápia','Traíra','Piau','Saguiru','Tuvira','Tamboatá'],
 ['Curimbatá','Pacu','Jundiá','Mandi','Piraputanga','Matrinxã'],
 ['Dourado','Pintado','Surubim','Jaú','Pirarucu','Tambaqui'],
 ['Carpa-jade','Bagre-musgo','Piau-turquesa','Traíra-rubi','Pacu-âmbar','Peixe-espelho'],
 ['Salmão-lunar','Enguia-violeta','Cascudo-prisma','Tetra-cristal','Esturjão-de-nácar','Dourado-azul'],
 ['Aruanã-de-prata','Baiacu-rúnico','Jacundá-fantasma','Peixe-das-brumas','Carpa-de-aurora','Bagre-sentinela'],
 ['Enguia-da-tempestade','Piranha-de-obsidiana','Surubim-estelar','Pacu-da-luz','Arraia-lunar','Peixe-de-safira'],
 ['Dragão-das-correntes','Pirarucu-solar','Koi-celestial','Guardião-das-nascentes','Colosso-do-rio','Coração-das-águas'],
 ['Tetra-do-infinito','Esturjão-real','Carpa-do-crepúsculo','Leviatã-das-nascentes','Espírito-da-correnteza','Peixe-eterno'],
];
const rarities=[[0,0,0,0,1,1],[0,0,0,0,1,2],[0,0,0,1,1,2],[0,0,0,1,1,2],[0,0,1,1,2,3],[0,0,1,1,2,3],[0,1,2,2,3,3],[0,1,2,2,3,4],[1,2,3,3,4,4],[1,3,4,5,5,5]];
export const FISH=names.flatMap((row,stage)=>row.map((name,col)=>({id:`fish-${stage*6+col+1}`,index:stage*6+col,name,stage:stage+1,rarity:rarities[stage][col],price:Math.max(1,Math.round(1.55**stage*[1,2,5,14,45,150][rarities[stage][col]])),difficulty:1+rarities[stage][col]*.28})));
export const FISHING_MATERIALS=[{id:'reed',name:'Fibra de Junco',chance:.20,color:'#a5bd72'},{id:'scale',name:'Escama Resistente',chance:.08,color:'#7abdd0'},{id:'pearl',name:'Pérola de Rio',chance:.005,color:'#ded5f1'},{id:'river-crystal',name:'Cristal da Correnteza',chance:.0005,color:'#64ded4'}];
export const RODS=['Bambu','Salgueiro','Junco Reforçado','Fibra Trançada','Escama Prateada','Pérola de Rio','Correnteza','Nácar','Aurora','Espírito do Rio'].map((name,tier)=>({id:`rod-${tier}`,tier,name:`Vara de ${name}`,rarity:Math.min(5,Math.floor(tier*.6)),power:1.28**tier,cost:Math.round(100*2.6**tier),materials:[['reed',Math.ceil(8*1.65**tier)],...(tier>=2?[['scale',Math.ceil(4*1.55**(tier-2))]]:[]),...(tier>=5?[['pearl',Math.ceil(2*1.5**(tier-5))]]:[]),...(tier>=8?[['river-crystal',tier===8?1:3]]:[])]}));
export const FISHER_FAMILIES=['Humano','Anão','Elfo','Goblin','Orc','Monstro','Slime','Alien','Animal'];
export const FISHER_APPEARANCES=FISHER_FAMILIES.flatMap((family,i)=>[0,1].map(j=>({id:i*2+j,family,name:`${['Nilo','Mara','Borin','Dora','Aelin','Líria','Grix','Nixi','Gor','Urka','Brum','Coral','Gota','Âmbar','Zuri','Nébula','Raposo','Luna'][i*2+j]} das Águas`})));
export const FISHER_PASSIVES=[{id:'steady',name:'Mãos pacientes',stat:'control',bonus:.08},{id:'swift',name:'Lançamento ágil',stat:'agility',bonus:.08},{id:'lucky',name:'Olhos do rio',stat:'luck',bonus:.10},{id:'efficient',name:'Cestos abundantes',stat:'efficiency',bonus:.08},{id:'team',name:'Companheiro do rio',stat:'aura',bonus:.03},{id:'student',name:'Aprendiz das correntes',stat:'xp',bonus:.10}];
export const FISHING_GOLD_SLOTS=[25000,100000,400000,1600000,6400000,25600000,102400000,409600000];
export const FISHING_LUMITA_SLOTS=[2500,6000,15000,35000,80000,180000,400000,900000,2000000,4500000];
export const FISHING_ITEMS=[...FISH.map(x=>({key:`fish:${x.id}`,kind:'fish',itemId:x.id,name:x.name,description:`Peixe · Maestria ${x.stage} · ${x.price} Ouro.`})),...FISHING_MATERIALS.map(x=>({key:`fishingMaterial:${x.id}`,kind:'fishingMaterial',itemId:x.id,name:x.name,description:'Material de pesca para fabricar varas.'})),...RODS.map(x=>({key:`rod:${x.id}`,kind:'rod',itemId:x.id,name:x.name,description:`Vara T${x.tier+1} · ${x.power.toFixed(2)} de controle.`})),...FISHER_APPEARANCES.map(x=>({key:`fisher:${x.id}`,kind:'fisher',itemId:x.id,name:x.name,description:`Pescador ${x.family} com atributos e passiva sorteados.`})),{key:'fishingChest:chest',kind:'fishingChest',itemId:'chest',name:'Baú de Pesca',description:'Consome uma Chave de Pesca e entrega uma carta de pescador.'},{key:'fishingChest:key',kind:'fishingChest',itemId:'key',name:'Chave de Pesca',description:'Abre um Baú de Pesca.'}];
export const FISHING_KINDS=['fish','fishingMaterial','rod','fisher','fishingChest'];
export const DEFAULT_FISHING_SETTINGS={version:0,walkSpeed:2.8,waitSeconds:18,reelSeconds:5,depositSeconds:2,chestChance:.002,keyChance:.003,rarityWeights:FISHING_RARITY_WEIGHTS,chestWeights:[60,30,8,1.7,.28,.02],fish:{},rods:{},materials:{},goldSlots:FISHING_GOLD_SLOTS,lumitaSlots:FISHING_LUMITA_SLOTS,masteryXP:FISHING_XP};
export const fishDefinition=(id,settings=DEFAULT_FISHING_SETTINGS)=>{const base=FISH.find(x=>x.id===id);return base?{...base,...settings.fish?.[id]}:null;};
export const rodDefinition=(tier,settings=DEFAULT_FISHING_SETTINGS)=>{const base=RODS[tier];return base?{...base,...settings.rods?.[base.id]}:null;};
export function validateFishingSettings(input){
 const c=structuredClone(DEFAULT_FISHING_SETTINGS),finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 for(const[key,min,max]of[['walkSpeed',.5,10],['waitSeconds',5,120],['reelSeconds',1,60],['depositSeconds',.5,15],['chestChance',0,1],['keyChance',0,1]]){if(!finite(input?.[key],min,max))throw Error(`Configuração de pesca inválida: ${key}`);c[key]=input[key];}
 for(const key of ['rarityWeights','chestWeights']){if(!Array.isArray(input[key])||input[key].length!==6||input[key].some(x=>!finite(x,0,100))||Math.abs(input[key].reduce((a,b)=>a+b,0)-100)>.00001||input[key][0]<=0)throw Error('As seis probabilidades devem somar 100%, com peixes comuns disponíveis.');c[key]=[...input[key]];}
 for(const[key,length]of[['goldSlots',8],['lumitaSlots',10],['masteryXP',10]]){if(!Array.isArray(input[key])||input[key].length!==length||input[key].some((x,i)=>!Number.isSafeInteger(x)||x<(key==='masteryXP'&&i===0?0:1)||x>1e12||i>0&&x<=input[key][i-1])||key==='masteryXP'&&input[key][0]!==0)throw Error(`Tabela inválida: ${key}`);c[key]=[...input[key]];}
 for(const f of FISH){const v=input.fish?.[f.id];if(v){if(!Number.isSafeInteger(v.price)||v.price<1||v.price>1e9||!finite(v.difficulty,.5,10))throw Error('Preço ou dificuldade de peixe inválidos.');c.fish[f.id]={price:v.price,difficulty:v.difficulty};}}
 for(const r of RODS){const v=input.rods?.[r.id];if(v){if(!Number.isSafeInteger(v.cost)||v.cost<1||v.cost>1e12||!finite(v.power,.1,100)||!Array.isArray(v.materials)||!v.materials.length||new Set(v.materials.map(x=>x[0])).size!==v.materials.length||v.materials.some(x=>!FISHING_MATERIALS.some(m=>m.id===x[0])||!Number.isSafeInteger(x[1])||x[1]<1||x[1]>1e9))throw Error('Receita ou poder de vara inválidos.');c.rods[r.id]={cost:v.cost,power:v.power,materials:v.materials.map(x=>[...x])};}}
 for(const m of FISHING_MATERIALS){const v=input.materials?.[m.id];if(v!==undefined){if(!finite(v,0,1))throw Error('Chance de material inválida.');c.materials[m.id]=v;}}
 return c;
}
