export const BASE_MINE_WIDTH=40,BASE_MINE_HEIGHT=28,MAX_MINE_EXPANSIONS=4;
export const DEFAULT_MINE_EXPANSION={percent:25,price:1000,active:true,version:0};
export function validateExpansionSettings(input){
 if(!input||!Number.isSafeInteger(input.percent)||input.percent<1||input.percent>100)throw Error('O aumento deve ser de 1% a 100% das dimensões originais.');
 if(!Number.isSafeInteger(input.price)||input.price<1||input.price>1e12)throw Error('Defina um preço de 1 a 1 trilhão de Lumitas.');
 if(typeof input.active!=='boolean')throw Error('Situação da expansão inválida.');
 return {percent:input.percent,price:input.price,active:input.active};
}
export const expansionPurchases=s=>Array.isArray(s.mineExpansion?.purchases)?s.mineExpansion.purchases.slice(0,MAX_MINE_EXPANSIONS):[];
export function mineDimensions(s){
 const purchases=expansionPurchases(s),percent=purchases.reduce((n,p)=>n+(Number.isSafeInteger(p.percent)&&p.percent>=1&&p.percent<=100?p.percent:0),0);
 return {width:Math.round(BASE_MINE_WIDTH*(1+percent/100)),height:Math.round(BASE_MINE_HEIGHT*(1+percent/100)),percent,level:purchases.length};
}
export function expansionQuote(s,settings=DEFAULT_MINE_EXPANSION){
 const current=mineDimensions(s),maxed=current.level>=MAX_MINE_EXPANSIONS;
 const next=maxed?current:mineDimensions({mineExpansion:{purchases:[...expansionPurchases(s),{percent:settings.percent}]}});
 return {current,next,price:settings.price,percent:settings.percent,version:settings.version,maxed,available:settings.active&&!maxed,affordable:s.lumita>=settings.price};
}
export function purchaseExpansion(s,settings,a,now){
 const config=validateExpansionSettings(settings),q=expansionQuote(s,settings);
 if(s.adminSuspended)throw Error('Expedição suspensa.');
 if(!q.available)throw Error(q.maxed?'Você já comprou as quatro expansões permanentes.':'A expansão de minas está pausada.');
 if(a.version!==settings.version||a.level!==q.current.level||a.price!==q.price)throw Error('A expansão mudou. Atualize a loja e confira o preço e o tamanho.');
 if(!q.affordable)throw Error('Lumita insuficiente para expandir suas minas.');
 s.lumita-=q.price;s.mineExpansion={purchases:[...expansionPurchases(s),{id:a.key,percent:config.percent,price:config.price,at:now}]};s.sector++;
 return q;
}
