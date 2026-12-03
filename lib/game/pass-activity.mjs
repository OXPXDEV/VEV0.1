export const PASS_DAY=86400000,PASS_OFFSET=10800000;
export const passDay=at=>Math.floor((at-PASS_OFFSET)/PASS_DAY);
export const passWeek=at=>Math.floor((passDay(at)+3)/7);
export const passMonth=at=>{const d=new Date(at-PASS_OFFSET);return d.getUTCFullYear()*12+d.getUTCMonth();};
export const passReset=(period,at)=>{if(period==='monthly'){const d=new Date(at-PASS_OFFSET);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)+PASS_OFFSET;}return period==='daily'?(passDay(at)+1)*PASS_DAY+PASS_OFFSET:((passWeek(at)+1)*7-3)*PASS_DAY+PASS_OFFSET;};
export const PASS_METRICS=[['stone','Pedra extraída'],['ore','Minérios extraídos'],['materials','Materiais extraídos'],['workSeconds','Segundos de mineração efetiva'],['crafted','Picaretas forjadas'],['soldGold','Ouro vendido à loja'],['hired','Mineradores recebidos'],['opened','Baús abertos'],['unlocked','Níveis de mina liberados'],['enchanted','Tentativas de encantamento']];
export function setPassSeason(state,config){
 if(!state.passActivity||state.passActivity.id!==config.id)state.passActivity={id:config.id,total:{},daily:{},weekly:{},monthly:{}};
 const a=state.passActivity;
 if(!a.monthly){
  a.monthly={};const last=state.lastAt||config.startsAt;
  if(passMonth(a.startsAt||config.startsAt)===passMonth(last))a.monthly[passMonth(last)]={...a.total};
  else for(const [day,values] of Object.entries(a.daily)){const month=passMonth(Number(day)*PASS_DAY+PASS_OFFSET);a.monthly[month]??={};for(const [key,value]of Object.entries(values))a.monthly[month][key]=(a.monthly[month][key]||0)+value;}
 }
 Object.assign(state.passActivity,{startsAt:config.startsAt,endsAt:config.endsAt});
}
export function passStepSeconds(state,at,offline){
 const a=state.passActivity;if(!a)return Infinity;const next=Math.min(passReset('daily',at),...([a.startsAt,a.endsAt].filter(x=>x>at+.001)));
 return Math.max(.000001,(next-at)/(offline?4000:1000));
}
export function recordPassActivity(state,values,at){
 const a=state.passActivity;if(!a||at<a.startsAt||at>=a.endsAt)return;
 const day=passDay(at),week=passWeek(at),month=passMonth(at);a.monthly??={};a.daily[day]??={};a.weekly[week]??={};a.monthly[month]??={};
 for(const [metric,value]of Object.entries(values)){if(!PASS_METRICS.some(x=>x[0]===metric)||!Number.isFinite(value)||value<=0)continue;for(const bucket of [a.total,a.daily[day],a.weekly[week],a.monthly[month]])bucket[metric]=Math.min(8e15,(bucket[metric]||0)+value);}
 for(const [b,current]of [[a.daily,day],[a.weekly,week],[a.monthly,month]])for(const key of Object.keys(b))if(Number(key)<current-8)delete b[key];
}
export function missionCount(state,config,mission,at){const a=state.passActivity;if(a?.id!==config.id)return 0;const bag=mission.period==='daily'?a.daily[passDay(at)]:mission.period==='weekly'?a.weekly[passWeek(at)]:mission.period==='monthly'?a.monthly?.[passMonth(at)]:a.total;return Math.floor(bag?.[mission.metric]||0);}
export const missionClaimKey=(mission,at)=>`${mission.id}:${mission.period==='daily'?passDay(at):mission.period==='weekly'?passWeek(at):mission.period==='monthly'?`month-${passMonth(at)}`:'season'}`;
