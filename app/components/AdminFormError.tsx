'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {useEffect,useRef} from 'react';
export default function AdminFormError({message}:{message:string}){useLanguage();
 const element=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(message){element.current?.focus({preventScroll:true});element.current?.scrollIntoView({block:'nearest',behavior:'smooth'});}},[message]);
 return message?<div ref={element} tabIndex={-1} className="admin-message error admin-form-error" role="alert">{i18nText(message)}</div>:null;
}
