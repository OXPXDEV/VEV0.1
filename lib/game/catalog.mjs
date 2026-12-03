import {getLocale} from '../i18n/locale.mjs';
export const BIOMES = [
 ['Pedreira Inicial','As primeiras faíscas de uma grande expedição.','#ad8b61','#e8b655'],
 ['Galerias de Cobre','Veios quentes entre raízes antigas.','#a96e49','#e78e59'],
 ['Grutas Ferríferas','O coração de ferro da montanha.','#647e8e','#9fb7ce'],
 ['Cavernas Cristalinas','Luz que nunca conheceu o sol.','#6a709b','#a9a0f5'],
 ['Ruínas Douradas','Um reino esquecido sob a pedra.','#a39353','#f1d672'],
 ['Abismo Glacial','O silêncio azul das profundezas.','#5b90a6','#95e1e9'],
 ['Veios Vulcânicos','Onde a montanha ainda respira.','#a15449','#fc8862'],
 ['Fendas Radioativas','Uma energia estranhamente viva.','#669067','#b4e16c'],
 ['Cavernas Astrais','Fragmentos de um céu enterrado.','#76729c','#cfb2f5'],
 ['Núcleo do Vazio','Além da última luz.','#7b578d','#f39bdb'],
].map(([name,description,stone,accent],id)=>({id,name,description,stone,accent}));
const ORE_NAMES = [
 'Pedra,Carvão,Cobre,Estanho,Zinco,Argila,Calcário,Ardósia,Granito,Malaquita',
 'Calcopirita,Bornita,Azurita,Crisocola,Cassiterita,Cuprita,Covelita,Tenorita,Calcocita,Cobre Solar',
 'Ferro,Hematita,Magnetita,Pirita,Goethita,Ilmenita,Cromita,Manganês,Vanádio,Titânio',
 'Quartzo,Ametista,Citrino,Fluorita,Topázio,Turmalina,Ágata,Jaspe,Ônix,Cristal Harmônico',
 'Prata,Ouro,Electro,Platina,Paládio,Ródio,Irídio,Ósmio,Oricalco,Aurorita',
 'Sal Glacial,Criolita,Aquamarina,Celestita,Opala Azul,Gelo Eterno,Safira,Cianita,Diamante Boreal,Coração Glacial',
 'Obsidiana,Basalto,Enxofre,Granada,Rubi,Espinélio,Cinábrio,Pedra Ígnea,Magmita,Núcleo Vulcânico',
 'Cobalto,Níquel,Uraninita,Tório,Autunita,Torbernita,Peridoto,Esmeralda,Neonita,Cristal Radiante',
 'Meteorito,Tectita,Moldavita,Prismarina,Pedra Lunar,Estelita,Adamantita,Astrálio,Aetherium,Coração Estelar',
 'Pedra Sombria,Noctilita,Abissita,Oblivita,Voidita,Eclipse,Riftstone,Éter Negro,Cristal Primordial,Núcleo do Vazio',
].flatMap(s=>s.split(','));
const MARKS = [[1,0],[2,5/60],[5,1],[10,18],[25,126],[50,495],[75,990],[100,1620]];
export function explorationThreshold(rank) {
 for(let i=1;i<MARKS.length;i++){const [b,y]=MARKS[i], [a,x]=MARKS[i-1];if(rank<=b)return (x+(y-x)*(rank-a)/(b-a))*60;}
 return 97200;
}
export const MINES = ORE_NAMES.map((name,i)=>{const ore=i===0?'Bauxita':name;return {id:i+1,name:`Mina de ${ore}`,ore,oreId:i===0?101:i+1,biome:Math.floor(i/10),
 orePercent:10,
 hardness:Math.round(12*1.13**i), tool:Math.floor(i/5), price:Math.max(1,Math.round(3*1.08**i)), xp:explorationThreshold(i+1)};});
// Resource IDs are independent of mine IDs. Existing stone and market lots keep
// ID 1; Bauxite is added without renaming or converting any saved inventory.
export const RESOURCES=[{...MINES[0],id:1,mineId:null,name:'Pedra comum',ore:'Pedra'},...MINES.slice(1).map(m=>({...m,mineId:m.id})),{...MINES[0],id:101,mineId:1}];
export const RARITIES = [
 {id:'common',name:'Comum',color:'#a9b7ac',power:1,value:1},
 {id:'uncommon',name:'Incomum',color:'#84c98e',power:1.15,value:2.4},
 {id:'rare',name:'Raro',color:'#83b7ef',power:1.35,value:8},
 {id:'epic',name:'Épico',color:'#b79bea',power:1.65,value:25},
 {id:'legendary',name:'Lendário',color:'#edc875',power:2,value:90},
 {id:'mythic',name:'Mítico',color:'#f291b5',power:2.5,value:300},
];
export const PASSIVES = [
 {id:'steady',name:'Mãos firmes',description:'+8% de força pessoal.'},
 {id:'swift',name:'Ritmo de trabalho',description:'+8% de velocidade pessoal.'},
 {id:'prospector',name:'Olhar de prospector',description:'+12% de rendimento pessoal.'},
 {id:'mentor',name:'Espírito de equipe',description:'+5% de força para a equipe. Auras iguais não acumulam.'},
 {id:'crystal',name:'Afinidade cristalina',description:'+15% de rendimento nos biomas cristalino e astral.'},
 {id:'lucky',name:'Bolso fundo',description:'+5% de chance de obter um minério extra.'},
];
const TOOL_NAMES=['Madeira','Pedra','Bronze','Cobre','Ferro','Aço','Prata','Quartzo','Ouro','Titânio','Diamante','Obsidiana','Meteorito','Magmita','Esmeralda','Adamantita','Prismarina','Astrálio','Éter','Vazio'];
export const TOOLS=TOOL_NAMES.map((name,tier)=>({tier,name:`Picareta de ${name}`,power:8*1.65**tier,cost:tier===0?50:Math.round(180*1.65**(tier-1)),
 recipe:tier===0?[[1,8]]:tier===1?[[1,40],[101,25]]:[[tier*5,10+tier*3],[Math.max(1,tier*5-2),8+tier*2]]}));
export const XP_CAP=3780;
export const xpThreshold=(level)=>Math.round(XP_CAP*((level-1)/19)**2);
export const levelFromXP=(xp)=>{let l=1;while(l<20&&xp>=xpThreshold(l+1))l++;return l;};
export const DROP_TABLE=[{rarity:2,mine:11,chance:.0005},{rarity:3,mine:31,chance:.0001},{rarity:4,mine:61,chance:.000025},{rarity:5,mine:91,chance:.000005}];
export const GOLD_LIMIT=8_000_000_000_000_000;
export function hash(value){let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function random(seed){let a=hash(seed);return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
export const fmt=(v)=>new Intl.NumberFormat(getLocale(),{notation:v>=1e6?'compact':'standard',maximumFractionDigits:v<100?1:0}).format(v||0);
