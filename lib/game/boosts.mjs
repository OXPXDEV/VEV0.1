export const BOOST_TYPES=[
 {id:'xp',name:'XP',color:'#9ddb9b',description:'XP adicional para um minerador equipado escolhido. No servidor, beneficia todos os mineradores trabalhando.'},
 {id:'drops',name:'Drops',color:'#e9c679',description:'Mais Pedra, minérios, cristais e essências coletados por toda a equipe. Não altera prêmios de baús, compras ou recompensas.'},
 {id:'luck',name:'Sorte',color:'#bc9aef',description:'Aumenta as chances de cristais, essências, picaretas, mineradores, baús e chaves nas minas; favorece essências raras e picaretas únicas.'},
 {id:'speed',name:'Velocidade',color:'#82d7df',description:'Aumenta a velocidade de deslocamento dos mineradores na mina.'},
];
export const boostType=id=>BOOST_TYPES.find(t=>t.id===id);
export function validateBoost(input){
 if(!input||!boostType(input.type))throw Error('Tipo de bônus inválido.');
 const name=String(input.name||'').trim(),percent=Number(input.percent),minutes=Number(input.minutes);
 if(name.length<3||name.length>60)throw Error('Use um nome de 3 a 60 caracteres.');
 if(!Number.isFinite(percent)||percent<1||percent>1000||Math.abs(Math.round(percent*100)-percent*100)>1e-7)throw Error('Use um bônus entre 1% e 1.000%, com até duas casas decimais.');
 if(!Number.isSafeInteger(minutes)||minutes<1||minutes>10080)throw Error('A duração deve ser de 1 a 10.080 minutos (7 dias).');
 return {name,type:input.type,percent,minutes};
}
export function ensureBoosts(s){s.boostItems??={};s.activeBoosts??=[];s.serverBoosts??=[];return s;}
export function grantBoost(s,definition,quantity){
 ensureBoosts(s);if(!definition?.id||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000)throw Error('Quantidade de cartas inválida.');
 const d={...validateBoost(definition),id:definition.id},prior=s.boostItems[d.id];
 if((prior?.quantity||0)+quantity>1000000)throw Error('Limite de cartas deste bônus atingido.');
 s.boostItems[d.id]={...d,quantity:(prior?.quantity||0)+quantity};
}
export function activateBoost(s,a,now){
 ensureBoosts(s);const card=s.boostItems[a.boostId];if(!card||card.quantity<1)throw Error('Carta de bônus indisponível.');
 let minerId=null;
 if(card.type==='xp'){
  const m=s.miners.find(m=>m.id===a.minerId&&m.active&&!m.listed&&m.tool!==null&&s.teamSlots.includes(m.id));
  if(!m)throw Error('Escolha um minerador equipado na equipe, com picareta.');
  if(m.level>=20)throw Error('Este minerador já atingiu o nível máximo.');minerId=m.id;
 }
 if(s.activeBoosts.some(b=>b.type===card.type&&b.minerId===minerId&&b.end>now))throw Error('Já existe um bônus deste tipo ativo para este alvo. Aguarde terminar.');
 const effect={id:a.key,...validateBoost(card),minerId,start:now,end:now+card.minutes*60000};
 card.quantity--;s.activeBoosts=s.activeBoosts.filter(b=>b.end>now);s.activeBoosts.push(effect);return effect;
}
export function boostPercent(s,type,at=Date.now(),minerId=null){
 return [...(s.activeBoosts||[]),...(s.serverBoosts||[])].reduce((sum,b)=>sum+(b.type===type&&b.start<=at&&b.end>at&&(type!=='xp'||!b.minerId||b.minerId===minerId)?b.percent:0),0);
}
export const boostMultiplier=(s,type,at=Date.now(),minerId=null)=>1+boostPercent(s,type,at,minerId)/100;
export function boostBoundary(s,at){
 let next=Infinity;for(const b of [...(s.activeBoosts||[]),...(s.serverBoosts||[])])for(const t of [b.start,b.end])if(t>at+1e-5)next=Math.min(next,t);return next;
}
export function visibleBoosts(s,now=Date.now()){return [...(s.serverBoosts||[]).map(b=>({...b,scope:'Servidor'})),...(s.activeBoosts||[]).map(b=>({...b,scope:b.minerId?s.miners.find(m=>m.id===b.minerId)?.name||'Minerador':'Equipe'}))].filter(b=>b.start<=now&&b.end>now);}
