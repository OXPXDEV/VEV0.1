// Catalog creation is self-describing; adjustments to player data still require an explicit reason.
export function adminReason(action){
 const value=typeof action.reason==='string'?action.reason.trim():'';
 if(!value){
  if(action.type==='announcementSave'&&!action.id)return `Criação do aviso: ${String(action.notice?.content?.['pt-BR']?.title||'Novo aviso').trim()}`.slice(0,300);
  if(action.type==='boostCreate')return `Criação da carta de bônus: ${String(action.definition?.name||'Novo bônus').trim()}`.slice(0,300);
  if(action.type==='shopOffer'&&!action.id)return `Criação de ${action.offer?.mode==='bundle'?'pacote':'oferta'} na loja: ${String(action.offer?.title||'Nova oferta').trim()}`.slice(0,300);
 }
 if(value.length<3||value.length>300)throw Error('Informe um motivo de 3 a 300 caracteres para este ajuste.');
 return value;
}
