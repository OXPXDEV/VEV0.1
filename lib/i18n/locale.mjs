export const DEFAULT_LOCALE='pt-BR';
export const LOCALES=['pt-BR','en','es'];
export const LANGUAGE_STORAGE_KEY='veio-eterno.language';
let locale=DEFAULT_LOCALE;
const listeners=new Set();
export const getLocale=()=>locale;
export const subscribeLocale=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
export function setLocale(next,persist=true){
 if(!LOCALES.includes(next))return;
 if(persist&&typeof window!=='undefined')try{window.localStorage.setItem(LANGUAGE_STORAGE_KEY,next);}catch{}
 if(locale!==next){locale=next;listeners.forEach(listener=>listener());}
}
export function restoreLocale(){
 if(typeof window==='undefined')return;
 try{setLocale(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)||DEFAULT_LOCALE,false);}catch{}
}
