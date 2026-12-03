import {EXCLUSIVE_MINERS} from './exclusives.mjs';
import {MINER_CROPS,MINER_FRAME_CONTENT} from './miner-crops.mjs';
import {MINER_ALIGNMENT} from './miner-alignment.mjs';
const original=['Anão das primeiras galerias','Mineira de bandana vermelha','Prospector veterano','Minerador de capacete amarelo','Exploradora de capuz índigo','Escavador de capuz violeta'];
const expedition=['Mineira de trança turquesa','Prospector de gorro vermelho','Mineira de macacão azul','Anão de barba rubra','Espeleóloga de cabelo violeta','Minerador de casaco laranja'];
const deep=['Prospector élfico','Exploradora glacial','Anão das forjas vulcânicas','Veterana de tranças brancas','Explorador astral','Mineira dos cristais'];
const guild=['Escavadora de trança acobreada','Anão de barba cobalto','Mineira de lenço bordô','Prospector ruivo de óculos','Veterana de avental vinho','Exploradora élfica de cabelo petróleo'];
const frontier=['Prospectora do deserto','Anão de armadura de cobre','Espeleólogo de capacete azul','Exploradora de tranças menta','Veterano de turbante violeta','Mineira ruiva de capuz azul'];
const machinery=['Anão mecânico de bigode cobre','Prospector goblin','Engenheira de cabelos prateados','Perfurador de monóculo','Mineira de tranças carmesim','Autômato minerador de latão'];
const relic=['Anão de barba musgo','Prospectora de cabelo azul','Espeleóloga élfica de capuz menta','Veterano de gorro violeta','Mineira de lanterna rubi','Anão de elmo de aço'];
const goblins=['Goblin capataz de capacete âmbar','Goblina de coque violeta','Goblin veterano de barba branca','Goblin de moicano vermelho','Goblina de capuz marfim','Goblin das galerias geladas'];
const elves=['Elfo prospector da floresta','Elfa mineira lunar','Elfo de cabelos acobreados','Elfa escavadora de capuz marfim','Elfo veterano de óculos dourados','Elfa das profundezas'];
const monsters=['Golem das fissuras de magma','Troll das galerias sombrias','Esqueleto de olhos glaciais','Zumbi das minas esquecidas','Dragão escavador de brasa','Aranha dos cristais violetas'];
const slimes=['Slime das águas profundas','Slime de esmeralda e óculos','Slime dourado prospector','Slime das geodas violetas','Slime das cavernas de lava','Slime dos cristais de gelo'];
const aliens=['Alien explorador de capacete âmbar','Alien verde de óculos dourados','Alien azul das fossas estelares','Alien dos cristais cósmicos','Alien rubro de núcleo solar','Alien prospector de quartzo lunar'];
const animals=['Raposa exploradora de lenço vermelho','Guaxinim de gorro violeta','Urso prospector de gorro azul','Coelho escavador de óculos','Lobo das galerias de capuz marfim','Javali das minas geladas'];
const orcs=['Orc capataz de capacete âmbar','Orc de lenço rubro e óculos','Orc veterano de armadura de cobre','Orc escavador de moicano vermelho','Orc de capuz marfim','Orc das galerias de inverno'];
const dwarves=['Anão de barba cobre e capacete','Anão de barba branca e óculos','Anão veterano de gorro azul','Anão de moicano ruivo','Anão escavador de capuz marfim','Anão das galerias de inverno'];
const atlases=['miners-atlas','miners-expedition-atlas','miners-depths-atlas','miners-guild-atlas','miners-frontier-atlas','miners-machinery-atlas-v2','miners-relic-atlas-v2','miners-goblins-atlas-v2','miners-elves-atlas','miners-monsters-atlas','miners-slimes-atlas','miners-aliens-atlas','miners-animals-atlas','miners-orcs-atlas','miners-dwarves-atlas'];
export const NEW_MINER_APPEARANCE_START=54;
const standardAppearances=[...original,...expedition,...deep,...guild,...frontier,...machinery,...relic,...goblins,...elves,...monsters,...slimes,...aliens,...animals,...orcs,...dwarves].map((name,id)=>({id,name,atlas:atlases[Math.floor(id/6)],row:id%6}));
export const STANDARD_MINER_APPEARANCE_COUNT=standardAppearances.length;
export const MINER_APPEARANCES=[...standardAppearances,...EXCLUSIVE_MINERS.map((x,row)=>({id:x.skin,name:x.name,atlas:'miners-exclusive-atlas',row,rows:4,exclusive:true}))];
export const GOBLIN_APPEARANCES=MINER_APPEARANCES.filter(look=>look.name.toLowerCase().includes('goblin'));
export const ELF_APPEARANCES=MINER_APPEARANCES.filter(look=>/elf|élfic/iu.test(look.name));
export const MINER_APPEARANCE_GROUPS=[
 {id:'exclusive',label:'Exclusivos',appearances:MINER_APPEARANCES.filter(x=>x.exclusive)},
 {id:'goblins',label:'Goblins',appearances:GOBLIN_APPEARANCES},
 {id:'elves',label:'Elfos',appearances:ELF_APPEARANCES},
 ...[['monsters','Monstros'],['slimes','Slimes'],['aliens','Aliens'],['animals','Animais'],['orcs','Orcs']].map(([id,label])=>({id,label,appearances:MINER_APPEARANCES.filter(look=>look.atlas===`miners-${id}-atlas`)})),
 {id:'dwarves',label:'Anões',appearances:MINER_APPEARANCES.filter(look=>look.name.startsWith('Anão '))},
];
export const MINER_APPEARANCE_COUNT=MINER_APPEARANCES.length;
export function minerAppearance(skin){return MINER_APPEARANCES[skin]||MINER_APPEARANCES[0];}
export function minerFrame(skin,frame,width=1536,height=1024){
 const appearance=minerAppearance(skin),column=((Math.floor(frame)||0)%4+4)%4,cellWidth=width/4,cellHeight=height/(appearance.rows||6);
 const alignment=MINER_ALIGNMENT[appearance.atlas]?.[appearance.row]?.[column];
 const originalCrop=MINER_CROPS[appearance.atlas]?.[appearance.row]||(appearance.exclusive?{left:0,right:1,top:0,bottom:1}:{left:82/384,right:322/384,top:0,bottom:1});
 const content=MINER_FRAME_CONTENT[appearance.atlas]?.[appearance.row]?.[column]||(alignment?originalCrop:null);
 const crop=alignment||content?.source||originalCrop;
 const rect=r=>({x:(column+r.left)*cellWidth,y:(appearance.row+r.top)*cellHeight,width:(r.right-r.left)*cellWidth,height:(r.bottom-r.top)*cellHeight});
 const clip=content?{...rect(content),...(content.polygon?{polygon:content.polygon.map(([x,y])=>[(column+x)*cellWidth,(appearance.row+y)*cellHeight])}:{}),...(content.holes?{holes:content.holes.map(rect)}:{})}:null;
 return {...appearance,x:(column+crop.left)*cellWidth,y:(appearance.row+crop.top)*cellHeight,width:(crop.right-crop.left)*cellWidth,height:(crop.bottom-crop.top)*cellHeight,clip};
}
