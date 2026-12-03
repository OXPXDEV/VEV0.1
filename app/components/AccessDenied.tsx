'use client';
import LanguageSwitcher from './LanguageSwitcher';
import {t,useLanguage} from '../../lib/i18n/react';
export default function AccessDenied(){useLanguage();return <main className="admin-denied"><LanguageSwitcher/><h1>{t('Acesso restrito')}</h1><p>{t('O painel está disponível apenas para o perfil principal de teste.')}</p><a className="button primary" href="/">{t('Voltar ao jogo')}</a></main>;}
