import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import ts from 'typescript';
import {messages} from '../lib/i18n/messages.mjs';
import {translate,hasTranslation,matchesText} from '../lib/i18n/translate.mjs';
import {getLocale,setLocale,subscribeLocale} from '../lib/i18n/locale.mjs';
import {MINES,RESOURCES,TOOLS,RARITIES,PASSIVES,fmt} from '../lib/game/catalog.mjs';
import {CRYSTALS,ESSENCES,UNIQUE_PICKAXES,essenceDescription} from '../lib/game/relics.mjs';
import {MINER_APPEARANCES} from '../lib/game/miner-art.mjs';
import {defaultPassMissions} from '../lib/game/pass-missions.mjs';

test('translation tables include both target languages and preserve every template argument',()=>{
 assert.ok(messages.length>1000);const seen=new Map();
 for(const entry of messages){assert.equal(entry.length,3,entry[0]);const [pt,en,es]=entry;assert.ok(pt.trim()&&en.trim()&&es.trim(),pt);
  const slots=value=>[...value.matchAll(/\{\d+\}/g)].map(x=>x[0]).sort();assert.deepEqual(slots(en),slots(pt),pt);assert.deepEqual(slots(es),slots(pt),pt);
  if(seen.has(pt))assert.deepEqual([en,es],seen.get(pt),`Conflicting message: ${pt}`);seen.set(pt,[en,es]);
 }
});
test('core screens, login and item actions have English and Spanish translations',()=>{
 for(const [pt,en,es] of [['Sua mina','Your mine','Tu mina'],['Inventário','Inventory','Inventario'],['Equipe','Team','Equipo'],['Criar conta','Create account','Crear cuenta'],['Entrar','Sign in','Iniciar sesión'],['Vender tudo','Sell all','Vender todo'],['Configurações','Settings','Ajustes'],['Minérios','Ores','Minerales'],['Idioma do jogo','Game language','Idioma del juego']]){
  assert.equal(translate(pt,'pt-BR'),pt);assert.equal(translate(pt,'en'),en);assert.equal(translate(pt,'es'),es);
 }
 assert.equal(translate('  Inventário  ','en'),'  Inventory  ');
});
test('generated tools, ores, miners, missions and passives are covered without modifying game definitions',()=>{
 const all=[MINES,RESOURCES,TOOLS,RARITIES,PASSIVES,CRYSTALS,ESSENCES,UNIQUE_PICKAXES,MINER_APPEARANCES,defaultPassMissions()],before=JSON.stringify(all);
 for(const item of [...TOOLS,...UNIQUE_PICKAXES]){assert.doesNotMatch(translate(item.name,'en'),/Picareta|da Brasa/);assert.doesNotMatch(translate(item.name,'es'),/Picareta/);}
 for(const item of [...MINER_APPEARANCES,...defaultPassMissions(),...PASSIVES])assert.ok(hasTranslation(item.name),item.name);
 for(const locale of ['en','es'])for(const item of ESSENCES){assert.doesNotMatch(translate(item.name,locale),/Essência/);assert.doesNotMatch(translate(essenceDescription(item),locale),/Rendimento|Força|do portador/);}
 assert.equal(translate('Mina de Carvão','en'),'Coal Mine');assert.equal(translate('Mina de Carvão','es'),'Mina de Carbón');assert.equal(JSON.stringify(all),before);
});
test('dynamic confirmations retain numbers, safety details and player-authored names',()=>{
 assert.equal(translate('Vender 10 unidades de Cobre por 100 Ouro?','en'),'Sell 10 units of Copper for 100 Gold?');
 assert.equal(translate('Ouro chegou ao nível 2!','en'),'Ouro reached level 2!');
 assert.equal(translate('Ouro chegou ao nível 2!','es'),'¡Ouro alcanzó el nivel 2!');
 assert.match(translate('Use um valor entre o mínimo exibido e 50.000 Lumitas.','en'),/50,000 Lumita/);
 assert.equal(translate('Minha carta personalizada','es'),'Minha carta personalizada');
});
test('locale subscriptions update once and numeric formatting follows the selected language',()=>{
 const prior=getLocale();let calls=0;const unsubscribe=subscribeLocale(()=>calls++);
 try{setLocale('en',false);assert.equal(fmt(12345),'12,345');const count=calls;setLocale('en',false);assert.equal(calls,count);setLocale('es',false);assert.equal(fmt(12345),'12.345');setLocale('invalid',false);assert.equal(getLocale(),'es');setLocale('pt-BR',false);assert.equal(fmt(12345),'12.345');}finally{unsubscribe();setLocale(prior,false);}
});
test('search recognizes original and translated names, ignoring case and accents',()=>{
 assert.ok(matchesText('Cobre','COPPER','en'));assert.ok(matchesText('Cobre','cob','en'));assert.ok(matchesText('Cobre','Copper','es'));assert.ok(matchesText('Aço','acero','es'));assert.ok(matchesText(['Pedra','Comum'],'common','en'));assert.equal(matchesText('Cobre','Diamond','en'),false);
});
test('literal display messages in client screens have both translations',()=>{
 const missing=new Set(),neutral=value=>!/[A-Za-zÀ-ü]/.test(value)||/^(?:VEIO ETERNO|Veio Eterno|Lumita|Lurita|VIPs?|VIP:|XP|ONLINE|T|NV|LUM|M|E|v|min\??|online|offline|° S ·|· v|[0-9,.]+k)$/.test(value.trim());
 function collect(node){
  if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)){const value=node.text.trim();if(value&&!neutral(value)&&!hasTranslation(value))missing.add(value);}
  else if(ts.isConditionalExpression(node)){collect(node.whenTrue);collect(node.whenFalse);}
 }
 for(const file of readdirSync('app/components').filter(x=>x.endsWith('.tsx'))){const source=ts.createSourceFile(file,readFileSync('app/components/'+file,'utf8'),99,true,4);function visit(node){if(ts.isCallExpression(node)&&['i18nText','t'].includes(node.expression.getText(source))&&node.arguments[0])collect(node.arguments[0]);ts.forEachChild(node,visit);}visit(source);}
 assert.deepEqual([...missing].sort(),[]);
});
test('dynamic display templates have English and Spanish entries, including progress and accessibility labels',()=>{
 const missing=new Set();
 function collect(node){if(ts.isTemplateExpression(node)){const value=node.head.text+node.templateSpans.map((span,index)=>'{'+index+'}'+span.literal.text).join('');if(/\p{L}/u.test(value.replace(/\{\d+\}/g,''))&&!hasTranslation(value))missing.add(value.trim());}else if(ts.isConditionalExpression(node)){collect(node.whenTrue);collect(node.whenFalse);}}
 for(const file of readdirSync('app/components').filter(x=>x.endsWith('.tsx'))){const source=ts.createSourceFile(file,readFileSync('app/components/'+file,'utf8'),99,true,4);function visit(node){if(ts.isCallExpression(node)&&['i18nText','t'].includes(node.expression.getText(source))&&node.arguments[0])collect(node.arguments[0]);ts.forEachChild(node,visit);}visit(source);}
 assert.deepEqual([...missing].sort(),[]);
 assert.equal(translate('Faltam 750','en'),'Missing 750');assert.equal(translate('Faltam 750','es'),'Faltan 750');assert.equal(translate('2 conexões online','en'),'2 online connections');
});
