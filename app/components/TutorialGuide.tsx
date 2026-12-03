'use client';
import {useEffect,useRef,useState} from 'react';
import {BookOpen,Check,ChevronDown,Compass,LoaderCircle,Pickaxe,Sparkles} from 'lucide-react';
import {useLanguage,t as i18nText} from '../../lib/i18n/react';
import {TUTORIAL_STEPS,tutorialActive} from '../../lib/game/onboarding.mjs';
import {PASSIVES,RARITIES} from '../../lib/game/catalog.mjs';
import {Sprite,OreIcon} from './MinerSprites';
import ChestArt from './ChestArt';

const LESSONS:Record<string,{title:string;body:string;tab?:string;category?:string}>={
 welcome:{title:'Sua primeira expedição',body:'Você cuida da equipe. Seus mineradores quebram as pedras e recolhem recursos automaticamente. Vamos aprender jogando?'},
 open:{title:'Uma chave, seu primeiro aliado',body:'Seu kit contém 1 Baú de Mineração simples e 1 Chave de Mineração. Na janela Baús, clique em Abrir e acompanhe a roleta. O primeiro minerador é garantido.',tab:'chests'},
 equip:{title:'Do inventário para a equipe',body:'Cada minerador é uma carta com raridade, atributos e uma passiva. Coloque sua carta no primeiro slot. Ela recebe uma picareta básica gratuita.',tab:'team'},
 mine:{title:'Veja a primeira pedra quebrar',body:'Não precisa clicar nas pedras. O minerador escolhe um alvo, caminha e bate até quebrá-lo. Com o jogo ativo, a produção é de 100%; offline, 25% por até 24 horas.',tab:'mine'},
 inventory:{title:'Tudo vai para a mochila',body:'Veja Pedra e minérios nos slots. Passe o mouse ou toque em um item para inspecionar. O cadeado protege materiais da venda; guarde recursos para progredir.',tab:'inventory',category:'ores'},
 forge:{title:'Uma picareta melhor abre caminhos',body:'Receitas aparecem após extrair seus materiais pela primeira vez. Confira o custo antes de forjar; depois equipe o item no minerador. Uma ferramenta fraca extrai apenas Pedra em minas difíceis.',tab:'forge'},
 explore:{title:'A próxima descoberta é sua',body:'São 100 minas com 10 níveis cada. Pague Pedra e minério no painel da mina para avançar. Você começa com 2 slots; do terceiro em diante, expandir a equipe exige muito mais recursos.',tab:'mines'},
};
type Props={state:any;busy:boolean;tab:string;replay:boolean;onReplayEnd:()=>void;act:(a:any)=>Promise<any>;onRefresh:()=>Promise<void>;onNavigate:(tab:string,category?:string)=>void};
export default function TutorialGuide({state:s,busy,tab,replay,onReplayEnd,act,onRefresh,onNavigate}:Props){
 useLanguage();const [collapsed,setCollapsed]=useState(false),[tourStep,setTourStep]=useState('welcome');
 const active=tutorialActive(s),step=active?s.tutorial.step:tourStep,lesson=LESSONS[step],index=TUTORIAL_STEPS.indexOf(step),pending=!!s.chestLoot?.pending;
 const navigate=useRef(onNavigate);navigate.current=onNavigate;
 useEffect(()=>{if(replay){setTourStep('welcome');setCollapsed(false);}},[replay]);
 useEffect(()=>{
  if(!active&&!replay)return;
  const next=LESSONS[step];if(next?.tab&&!(active&&step==='equip'&&pending))navigate.current(next.tab,next.category);
 },[active,replay,step,pending]);
 useEffect(()=>{
  if(!active&&!replay)return;
  document.body.dataset.tutorialStep=collapsed?'':step;
  return()=>{delete document.body.dataset.tutorialStep;};
 },[active,replay,step,pending,collapsed]);
 if(!active&&!replay||!lesson)return null;
 const miner=s.miners.find((m:any)=>m.id===s.tutorial?.minerId)||s.miners.find((m:any)=>!m.listed),ready=!!miner?.active&&(miner?.minedBlocks||0)>0;
 const next=async()=>{
  if(active){if(await act({type:'tutorialNext',step})&&step==='explore')onNavigate('mine');}
  else {const nextStep=TUTORIAL_STEPS[index+1];if(nextStep==='done'){onReplayEnd();onNavigate('mine');}else setTourStep(nextStep);}
 };
 const visit=()=>lesson.tab&&onNavigate(lesson.tab,lesson.category);
 if(collapsed)return <button className="tutorial-resume" onClick={()=>setCollapsed(false)}><BookOpen size={18}/>{i18nText('Continuar tutorial')}<span>{index+1}/7</span></button>;
 return <aside className={`tutorial-guide ${step==='welcome'?'tutorial-intro':''}`} aria-label={i18nText('Tutorial interativo')}>
  <header><span><Compass size={16}/>{i18nText(replay&&!active?'TOUR DO JOGO':'PRIMEIROS PASSOS')}</span><button aria-label={i18nText('Minimizar tutorial')} title={i18nText('Minimizar tutorial')} onClick={()=>setCollapsed(true)}><ChevronDown size={19}/></button></header>
  <div className="tutorial-progress" aria-label={i18nText('Progresso do tutorial')}>{TUTORIAL_STEPS.slice(0,7).map((id,n)=><i key={id} className={n<index?'complete':n===index?'current':''}/>)}</div>
  <div className="tutorial-content">
   {step==='welcome'&&<div className="tutorial-kit"><ChestArt size={112}/><span>+</span><ChestArt kind="key" size={76}/></div>}
   <div className="tutorial-count">{index+1} / 7 <span>{i18nText(active?'Seu progresso fica salvo.':'Tour sem recompensas adicionais.')}</span></div>
   <h2>{i18nText(lesson.title)}</h2><p>{i18nText(lesson.body)}</p>
   {step==='welcome'&&<div className="tutorial-note"><Sparkles size={17}/><span>{i18nText(active?'O baú e a chave são gratuitos e entregues uma única vez. Você começa sem mineradores.':'Você já tem uma expedição. Este tour explica as telas sem alterar seus itens.')}</span></div>}
   {step==='open'&&<div className="tutorial-checks"><span><Check size={15}/>{i18nText('Baú e chave no inventário')}</span><span><Pickaxe size={15}/>{i18nText('1 minerador com passiva aleatória')}</span></div>}
   {step==='equip'&&miner&&<div className="tutorial-miner"><Sprite skin={miner.skin} size={86}/><div><strong>{miner.name}</strong><span style={{color:RARITIES[miner.rarity].color}}>{i18nText(RARITIES[miner.rarity].name)}</span><small>{i18nText(PASSIVES[miner.passive].name)}</small></div></div>}
   {step==='equip'&&active&&pending&&<p className="tutorial-note">{i18nText('Aguarde a roleta revelar o prêmio e clique em Continuar na janela do baú. Depois vamos equipar sua carta.')}</p>}
   {step==='mine'&&<div className={`tutorial-milestone ${ready?'ready':''}`} role="status"><OreIcon ore={1} size={44}/><span>{i18nText(ready?'Primeira pedra quebrada!':'Aguardando a primeira pedra…')}<small>{i18nText('Quebre uma pedra para continuar.')}</small></span>{ready?<Check size={20}/>:<LoaderCircle className="spin" size={20}/>}</div>}
   {step==='explore'&&<div className="tutorial-checks"><span><Check size={15}/>{i18nText('Baús, descobertas e mercado trazem novas cartas.')}</span><span><Check size={15}/>{i18nText('Missões do Passe rendem recompensas extras.')}</span></div>}
   <div className="tutorial-actions">
    {step==='welcome'?<button className="button primary full" disabled={busy} onClick={async()=>{if(active){if(await act({type:'tutorialStart'}))onNavigate('chests');}else setTourStep('open');}}>{i18nText(active?'Receber baú e chave':'Começar tour')}</button>
    :step==='open'?<><button className="button primary full" onClick={()=>onNavigate('chests')}>{i18nText('Ver baú e abrir a roleta')}</button>{!active&&<button className="text-button" onClick={()=>setTourStep('equip')}>{i18nText('Próximo passo')}</button>}</>
    :step==='equip'?active&&pending?<button className="button secondary full" onClick={()=>onNavigate('chests')}>{i18nText('Voltar à recompensa')}</button>:<><button className="button primary full" disabled={busy||!miner} onClick={async()=>{if(active){onNavigate('team');await act({type:'assign',slot:0,id:miner.id});}else setTourStep('mine');}}>{i18nText(active?'Equipar meu primeiro minerador':'Ver como a equipe funciona')}</button>{tab!=='team'&&<button className="text-button" onClick={visit}>{i18nText('Abrir equipe')}</button>}</>
    :step==='mine'?<><button className="button primary full" disabled={busy||active&&!ready} onClick={next}>{i18nText('Ver meus recursos')}</button>{active&&!ready&&<button className="text-button" disabled={busy} onClick={onRefresh}>{i18nText('Atualizar progresso')}</button>}{tab!=='mine'&&<button className="text-button" onClick={visit}>{i18nText('Voltar à mina')}</button>}</>
    :<><button className="button primary full" disabled={busy} onClick={next}>{i18nText(step==='explore'?'Concluir e começar a minerar':step==='inventory'?'Conhecer a Forja':'Conhecer a Exploração')}</button><button className="text-button" onClick={visit}>{i18nText('Mostrar esta tela')}</button></>}
   </div>
  </div>
 </aside>;
}
