'use client';
import {useEffect,useSyncExternalStore} from 'react';
import {DEFAULT_LOCALE,getLocale,setLocale,restoreLocale,subscribeLocale,LANGUAGE_STORAGE_KEY} from './locale.mjs';
import {translate} from './translate.mjs';
export {matchesText} from './translate.mjs';
export {translate as t,getLocale,setLocale};
export function useLanguage(){return useSyncExternalStore(subscribeLocale,getLocale,()=>DEFAULT_LOCALE);}
export function LocaleBootstrap(){
 const locale=useLanguage();
 useEffect(()=>{restoreLocale();const storage=(event:StorageEvent)=>{if(event.key===LANGUAGE_STORAGE_KEY)setLocale(event.newValue||DEFAULT_LOCALE,false);};window.addEventListener('storage',storage);return()=>window.removeEventListener('storage',storage);},[]);
 useEffect(()=>{document.documentElement.lang=locale;document.title=translate('Veio Eterno · Sua próxima descoberta está lá embaixo',locale);},[locale]);
 return null;
}
