import {random,hash} from './catalog.mjs';
export const FOREST_WIDTH=48,FOREST_HEIGHT=36;
export const FOREST_CABIN={x:43,y:21},FOREST_CHEST={x:43,y:26};
export const FOREST_PORTS=[{x:42,y:26},{x:43,y:25},{x:44,y:26},{x:43,y:27}];
export const forestQueue=index=>({x:39+index%4,y:29+Math.floor(index/4)});
export function forestPlots(seed){const r=random(seed);return Array.from({length:96},(_,index)=>({index,x:2+index%12*3+Math.floor(r()*2),y:2+Math.floor(index/12)*4+Math.floor(r()*2)}));}
const masks=new Map(),paths=new Map();
function mask(map){if(!masks.has(map.seed)){if(masks.size>40)masks.clear();masks.set(map.seed,new Set(map.nodes.map(n=>`${n.x},${n.y}`)));}return masks.get(map.seed);}
export function forestWalkable(map,x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<47&&y<35&&!mask(map).has(`${x},${y}`)&&!(x>=41&&x<=45&&y>=19&&y<=23)&&!(x===43&&y===26);}
export function forestPath(map,from,to){const key=`${map.seed}|${from.x},${from.y}|${to.x},${to.y}`;if(paths.has(key))return paths.get(key).map(p=>({...p}));if(!forestWalkable(map,from.x,from.y)||!forestWalkable(map,to.x,to.y))throw Error('Caminho florestal fora da área acessível.');const queue=[{x:from.x,y:from.y}],seen=new Map([[`${from.x},${from.y}`,null]]);let found=false;
 for(let i=0;i<queue.length;i++){const p=queue[i];if(p.x===to.x&&p.y===to.y){found=true;break;}for(const[dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},k=`${n.x},${n.y}`;if(!seen.has(k)&&forestWalkable(map,n.x,n.y)){seen.set(k,p);queue.push(n);}}}if(!found)throw Error('Não há caminho para a árvore ou o baú.');const result=[];let p={x:to.x,y:to.y};while(p){result.push(p);p=seen.get(`${p.x},${p.y}`);}result.reverse();if(paths.size>4000)paths.clear();paths.set(key,result);return result.map(p=>({...p}));}
export function lumberjackPosition(m,clock){const j=m.job;if(!j?.path?.length)return m.position||forestQueue(0);const step=Math.max(0,Math.min(1,(clock-j.start)/Math.max(.001,j.end-j.start)))*(j.path.length-1),i=Math.floor(step),a=j.path[i],b=j.path[Math.min(i+1,j.path.length-1)];return{x:a.x+(b.x-a.x)*(step-i),y:a.y+(b.y-a.y)*(step-i)};}
export const treeWorkPosition=node=>({x:node.x,y:node.y+1});
