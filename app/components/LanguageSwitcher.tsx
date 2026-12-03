'use client';
import {Globe2} from 'lucide-react';
import {useLanguage,setLocale,t} from '../../lib/i18n/react';
export default function LanguageSwitcher({compact=false}:{compact?:boolean}){
 const locale=useLanguage();
 return <label className={`language-switcher${compact?' compact':''}`}>
  <Globe2 size={16} aria-hidden="true"/>
  {!compact&&<span>{t('Idioma')}</span>}
  <select aria-label={t('Idioma do jogo')} title={t('Idioma do jogo')} value={locale} onChange={event=>setLocale(event.target.value)}>
   <option value="pt-BR" lang="pt-BR">{compact?'PT':'Português'}</option>
   <option value="en" lang="en">{compact?'EN':'English'}</option>
   <option value="es" lang="es">{compact?'ES':'Español'}</option>
  </select>
 </label>;
}
