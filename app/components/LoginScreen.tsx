'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import LanguageSwitcher from './LanguageSwitcher';
export default function LoginScreen({query,ready,returnTo}:{query:Record<string,string|undefined>;ready:boolean;returnTo:string}){useLanguage();
 return <main className="modal-overlay"><section className="modal welcome-modal" style={{width:440,maxWidth:'95vw'}}>
  <div className="login-language"><LanguageSwitcher/></div><div className="eyebrow">{i18nText("VEIO ETERNO")}</div><h1>{i18nText("Sua próxima descoberta")}</h1>
  <p>{i18nText("Entre ou crie sua conta para continuar a expedição.")}</p>
  {i18nText(!ready&&<p role="alert">{i18nText("Configure o Supabase no servidor para habilitar o acesso.")}</p>)}
  {i18nText(query.error&&<p role="alert">{i18nText("Não foi possível entrar. Confira seus dados e a confirmação do e-mail.")}</p>)}
  {i18nText(query.sent&&<p role="status">{i18nText("Confira seu e-mail para confirmar a conta. Depois, entre com sua senha.")}</p>)}
  <form action="/auth/login" method="post" style={{display:'grid',gap:12}}>
   <input type="hidden" name="return_to" value={returnTo}/>
   <label>{i18nText("E-mail")}<input name="email" type="email" autoComplete="email" required maxLength={254} className="full"/></label>
   <label>{i18nText("Senha")}<input name="password" type="password" autoComplete="current-password" required minLength={12} maxLength={128} className="full"/></label>
   <button className="button primary full" name="mode" value="login" disabled={!ready}>{i18nText("Entrar")}</button>
   <button className="button full" name="mode" value="signup" disabled={!ready}>{i18nText("Criar conta")}</button>
  </form>
  <form action="/auth/logout" method="post"><button className="button" style={{marginTop:12}}>{i18nText("Sair da conta atual")}</button></form>
  <p><a href="/">{i18nText("Voltar à mina")}</a></p><small>{i18nText("Gratuito · Carteira de teste · Sem dinheiro real")}</small>
 </section></main>;
}
