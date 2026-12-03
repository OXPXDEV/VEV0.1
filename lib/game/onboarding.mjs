export const TUTORIAL_STEPS=['welcome','open','equip','mine','inventory','forge','explore','done'];
export const tutorialActive=s=>!!s.tutorial&&s.tutorial.step!=='done';
export function startTutorial(s,now){
 const t=s.tutorial;if(!t||t.legacy||t.kitClaimed||t.step!=='welcome')return;
 s.chestLoot.chests++;s.chestLoot.keys++;
 Object.assign(t,{kitClaimed:true,step:'open',startedAt:now});
}
export function tutorialChest(s,a){
 if(!tutorialActive(s)||s.tutorial.minerId)return false;
 if(s.tutorial.step!=='open'||(a.family||'mining')!=='mining'||(a.quantity??1)!==1)throw Error('Abra um Baú de Mineração com a chave do tutorial para receber seu primeiro minerador.');
 return true;
}
export function tutorialNext(s,a,now){
 const t=s.tutorial;if(!t||t.step==='done')return;
 if(a.step!==t.step)throw Error('O tutorial avançou em outra aba. Atualize para continuar.');
 const miner=s.miners.find(m=>m.id===t.minerId&&!m.listed);
 if(t.step==='mine'){
  if(!miner?.active||miner.tool===null||(miner.minedBlocks||0)<1)throw Error('Aguarde seu minerador quebrar a primeira pedra e sincronize a expedição.');
 }else if(!['inventory','forge','explore'].includes(t.step))throw Error('Conclua a ação indicada pelo tutorial antes de avançar.');
 t.step=TUTORIAL_STEPS[TUTORIAL_STEPS.indexOf(t.step)+1];if(t.step==='done')t.completedAt=now;
}
