export const RIVER_WIDTH=40,RIVER_HEIGHT=28;
export const CABIN={x:6,y:18},STORAGE_CHEST={x:9,y:21};
export const DEPOSIT_PORTS=[{x:8,y:21},{x:9,y:20},{x:10,y:21},{x:9,y:22}];
export const riverLeft=y=>14+Math.round(Math.sin(y*.22)*2);
export const riverRight=y=>riverLeft(y)+10;
export const isRiverWater=(x,y)=>x>=riverLeft(y)&&x<riverRight(y);
export const isBridge=(x,y)=>isRiverWater(x,y)&&(y===7||y===8);
export function fishingWalkable(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<RIVER_WIDTH-1&&y<RIVER_HEIGHT-1&&(!isRiverWater(x,y)||isBridge(x,y))&&!(x>=4&&x<=7&&y>=16&&y<=19)&&!(x===STORAGE_CHEST.x&&y===STORAGE_CHEST.y);}
export const FISHING_SPOTS=Array.from({length:26},(_,i)=>i+1).filter(y=>y!==7&&y!==8).flatMap(y=>[{x:riverLeft(y)-1,y,target:{x:riverLeft(y)+1,y},facing:1},{x:riverRight(y),y,target:{x:riverRight(y)-2,y},facing:-1}]).map((p,id)=>({...p,id}));
export const queuePosition=index=>({x:4+index%5,y:23+Math.floor(index/5)});
const cache=new Map();
export function fishingPath(from,to){
 const key=`${from.x},${from.y}:${to.x},${to.y}`;if(cache.has(key))return cache.get(key).map(p=>({...p}));
 if(!fishingWalkable(from.x,from.y)||!fishingWalkable(to.x,to.y))throw Error('Posição de pesca fora da margem.');
 const queue=[from],seen=new Map([[`${from.x},${from.y}`,null]]);let found=false;
 for(let i=0;i<queue.length;i++){const p=queue[i];if(p.x===to.x&&p.y===to.y){found=true;break;}for(const[dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},k=`${n.x},${n.y}`;if(!seen.has(k)&&fishingWalkable(n.x,n.y)){seen.set(k,p);queue.push(n);}}}
 if(!found)throw Error('Não há caminho entre a margem e o baú.');const result=[];let p={x:to.x,y:to.y};while(p){result.push(p);p=seen.get(`${p.x},${p.y}`);}result.reverse();
 if(cache.size>3000)cache.clear();cache.set(key,result);return result.map(p=>({...p}));
}
export function fishingPosition(fisher,clock){const j=fisher.job;if(!j?.path?.length)return fisher.position||queuePosition(0);const path=j.path,t=Math.max(0,Math.min(1,(clock-j.start)/Math.max(.001,j.end-j.start))),step=t*(path.length-1),i=Math.floor(step),a=path[i],b=path[Math.min(path.length-1,i+1)];return {x:a.x+(b.x-a.x)*(step-i),y:a.y+(b.y-a.y)*(step-i)};}
