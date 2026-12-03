import {getLocale} from './locale.mjs';
import {messages} from './messages.mjs';
const tables={en:new Map(),es:new Map()},folded={en:new Map(),es:new Map()},patterns={en:[],es:[]};
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
for(const [pt,en,es] of messages){
 for(const [locale,value] of [['en',en],['es',es]]){
  if(!pt||typeof value!=='string'||!value.trim())throw Error(`Missing ${locale} translation: ${pt}`);
  tables[locale].set(pt,value);
  folded[locale].set(pt.toLocaleLowerCase('pt-BR'),value);
  if(/\{\d+\}/.test(pt)){
   const slots=[];let last=0,source='';
   for(const match of pt.matchAll(/\{(\d+)\}/g)){source+=escape(pt.slice(last,match.index))+'(.*?)';slots.push(Number(match[1]));last=match.index+match[0].length;}
   const raw=pt.includes('chegou ao nível')||pt.includes('se juntará à reserva')||pt.startsWith('Alterar encantamentos de')||pt.startsWith('Alterar picareta de')?[0]:pt.startsWith('Entregar {0} × {1} para')?[2]:[];
   source+=escape(pt.slice(last));patterns[locale].push({regex:new RegExp('^'+source+'$','s'),slots,value,raw,weight:pt.replace(/\{\d+\}/g,'').length});
  }
 }
}
for(const entries of Object.values(patterns))entries.sort((a,b)=>b.weight-a.weight);
function text(value,locale,depth=0){
 if(locale==='pt-BR'||!tables[locale]||depth>5)return value;
 const core=value.trim();if(!core)return value;
 let translated=tables[locale].get(core);
 if(translated===undefined){const candidate=folded[locale].get(core.toLocaleLowerCase('pt-BR'));if(candidate!==undefined){if(core===core.toLocaleUpperCase('pt-BR'))translated=candidate.toLocaleUpperCase(locale);else if(core===core.toLocaleLowerCase('pt-BR'))translated=candidate.toLocaleLowerCase(locale);}}
 if(translated===undefined){
  for(const pattern of patterns[locale]){const match=core.match(pattern.regex);if(!match)continue;const args={};pattern.slots.forEach((slot,i)=>args[slot]=match[i+1]);translated=pattern.value.replace(/\{(\d+)\}/g,(_,slot)=>pattern.raw.includes(Number(slot))?args[slot]??'':text(args[slot]??'',locale,depth+1));break;}
 }
 if(translated===undefined){
  // Composite inventory/tooltips and grouped labels retain their original structure.
  const parts=core.split(/( · |\n)/);if(parts.length>1)translated=parts.map(part=>part===' · '||part==='\n'?part:text(part,locale,depth+1)).join('');
 }
 if(translated===undefined)return value;
 const start=value.indexOf(core);return value.slice(0,start)+translated+value.slice(start+core.length);
}
export function translate(value,locale=getLocale()){
 if(typeof value==='string'){
  if(locale==='pt-BR'||!cache[locale])return value;
  if(cache[locale].has(value))return cache[locale].get(value);
  const result=text(value,locale);if(cache[locale].size>=5000)cache[locale].clear();cache[locale].set(value,result);return result;
 }
 if(Array.isArray(value))return value.map(item=>translate(item,locale));
 return value;
}
const cache={en:new Map(),es:new Map()};
export const hasTranslation=value=>folded.en.has(value.trim().toLocaleLowerCase('pt-BR'))&&folded.es.has(value.trim().toLocaleLowerCase('pt-BR'));
const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
export function matchesText(value,query,locale=getLocale()){
 const values=Array.isArray(value)?value:[value];
 return fold(values.flatMap(part=>[part,translate(part,locale),translate(part,'en'),translate(part,'es')]).join(' ')).includes(fold(query.trim()));
}
