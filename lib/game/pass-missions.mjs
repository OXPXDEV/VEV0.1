export const MISSION_PACK_VERSION=1;
export const MISSION_PERIODS=[['daily','Diárias',10],['weekly','Semanais',10],['monthly','Mensais',20]];
const m=(id,name,period,metric,target,xp)=>({id,name,period,metric,target,xp});
export function defaultPassMissions(){return [
 m('daily-stone','Mãos à rocha','daily','stone',500,25),
 m('daily-ore','Um brilho entre as pedras','daily','ore',100,25),
 m('daily-work','Turno na galeria','daily','workSeconds',1800,25),
 m('daily-sales','Provisões para amanhã','daily','soldGold',250,25),
 m('daily-materials','Mochila abastecida','daily','materials',1000,15),
 m('daily-forge','Primeira faísca do dia','daily','crafted',1,15),
 m('daily-chests','Uma chave, uma descoberta','daily','opened',1,15),
 m('daily-hire','Boas-vindas à equipe','daily','hired',1,15),
 m('daily-depth','Mais um passo abaixo','daily','unlocked',1,15),
 m('daily-enchant','Runa do dia','daily','enchanted',1,15),
 m('weekly-materials','A montanha nos conhece','weekly','materials',7000,100),
 m('weekly-forge','O som da bigorna','weekly','crafted',5,100),
 m('weekly-chests','Tesouros da semana','weekly','opened',3,100),
 m('weekly-stone','Alicerce da expedição','weekly','stone',5000,60),
 m('weekly-ore','Semana de bons veios','weekly','ore',2000,60),
 m('weekly-work','Expediente nas profundezas','weekly','workSeconds',21600,60),
 m('weekly-sales','Comércio do acampamento','weekly','soldGold',2000,60),
 m('weekly-hire','Reforços para a galeria','weekly','hired',2,60),
 m('weekly-depth','Novos caminhos','weekly','unlocked',3,60),
 m('weekly-enchant','Oficina de runas','weekly','enchanted',3,60),
 m('monthly-materials','Legado das Profundezas','monthly','materials',50000,150),
 m('monthly-forge','Mestre da forja','monthly','crafted',20,150),
 m('monthly-hire','Novos companheiros','monthly','hired',5,150),
 m('monthly-depth','Dez passos além','monthly','unlocked',10,150),
 m('monthly-enchant','Runas em despertar','monthly','enchanted',10,150),
 m('monthly-stone','Fundação da montanha','monthly','stone',30000,100),
 m('monthly-ore','Riquezas escondidas','monthly','ore',15000,100),
 m('monthly-work','Um dia de expedição','monthly','workSeconds',86400,100),
 m('monthly-sales','Mercador das galerias','monthly','soldGold',10000,100),
 m('monthly-chests','Colecionador de descobertas','monthly','opened',15,100),
 m('monthly-materials-master','O coração da montanha','monthly','materials',200000,200),
 m('monthly-stone-master','Fortaleza subterrânea','monthly','stone',120000,150),
 m('monthly-ore-master','Um oceano de minérios','monthly','ore',60000,150),
 m('monthly-work-master','Três dias nas profundezas','monthly','workSeconds',259200,150),
 m('monthly-forge-master','Cinquenta marcas da bigorna','monthly','crafted',50,150),
 m('monthly-sales-master','Fortuna do acampamento','monthly','soldGold',50000,150),
 m('monthly-hire-master','Uma guilda em formação','monthly','hired',10,150),
 m('monthly-chests-master','Guardião dos tesouros','monthly','opened',40,150),
 m('monthly-depth-master','Desbravador incansável','monthly','unlocked',30,150),
 m('monthly-enchant-master','Arquimago das picaretas','monthly','enchanted',40,150),
];}
// Existing IDs and goals remain intact, so daily/weekly claims cannot be repeated after the upgrade.
export function expandPassMissions(config,now){
 if(config.missionPackVersion>=MISSION_PACK_VERSION)return config;
 const old=(config.missions||[]).map(m=>m.period==='season'?{...m,period:'monthly',legacySeason:true}:m),defaults=defaultPassMissions(),missions=[],used=new Set();
 for(const [period,,count] of MISSION_PERIODS){
  const group=old.filter(m=>m.period===period).slice(0,count);for(const mission of group){missions.push(mission);used.add(mission.id);if(mission.id.startsWith('season-'))used.add(mission.id.replace('season-','monthly-'));}
  for(const mission of defaults.filter(m=>m.period===period)){if(group.length>=count)break;if(used.has(mission.id))continue;missions.push(mission);group.push(mission);used.add(mission.id);}
 }
 return {...config,missions,missionPackVersion:MISSION_PACK_VERSION,missionPackAt:now};
}
