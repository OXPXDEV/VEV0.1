import {MINES} from './catalog.mjs';
export const EXCLUSIVE_MINERS=[
 {id:'auron',name:'Auron, Guardião Estelar',skin:90,passiveName:'Coração Estelar',description:'+10% de força e +5% de eficiência.',strength:.10,efficiency:.05},
 {id:'vexa',name:'Vexa, Cronista do Éter',skin:91,passiveName:'Cadência Temporal',description:'+10% de velocidade e +8% de XP.',speed:.10,xp:.08},
 {id:'brakk',name:'Brakk, Mestre das Runas',skin:92,passiveName:'Memória da Rocha',description:'+15% de Pedra e +5% de eficiência.',stone:.15,efficiency:.05},
 {id:'nix',name:'Nix, Coração de Prisma',skin:93,passiveName:'Refração Viva',description:'+6% de força, +6% de velocidade e +5% de XP.',strength:.06,speed:.06,xp:.05},
];
export const EXCLUSIVE_PICKAXES=[
 {id:'obsidian-sun',name:'Sol de Obsidiana',index:0,crystal:'brasa',passiveName:'Forja Solar',description:'+12% de força adicional.',effect:'strength',bonus:.12,color:'#f4d48b'},
 {id:'aether-clock',name:'Ponteiro do Éter',index:1,crystal:'tempestade',passiveName:'Segundo Infinito',description:'+12% de velocidade adicional.',effect:'speed',bonus:.12,color:'#80d4dc'},
 {id:'rune-oath',name:'Juramento Rúnico',index:2,crystal:'aurora',passiveName:'Pacto da Montanha',description:'+12% de rendimento adicional.',effect:'yield',bonus:.12,color:'#e9ac72'},
 {id:'origin-prism',name:'Prisma da Origem',index:3,crystal:'sonho',passiveName:'Primeira Luz',description:'+12% de XP adicional.',effect:'xp',bonus:.12,color:'#d3acf6'},
];
export const exclusiveMiner=id=>EXCLUSIVE_MINERS.find(x=>x.id===id);
export const exclusivePickaxe=id=>EXCLUSIVE_PICKAXES.find(x=>x.id===id);
export function exclusiveToolSpec(id,rank){const item=exclusivePickaxe(id);if(!item)throw Error('Picareta exclusiva inválida.');const max=MINES[Math.max(0,Math.min(99,rank-1))].tool,tiers=[0,1,3,5,7,9,11,13,15,17,18,19];let variant=0;while(variant<tiers.length-1&&tiers[variant+1]<=max)variant++;return {tier:tiers[variant],uniqueId:`${item.crystal}-${variant}`,exclusiveId:item.id};}
