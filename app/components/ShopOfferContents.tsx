'use client';
import {useLanguage,t as i18nText,getLocale} from '../../lib/i18n/react';
import {shopOfferItems,shopItem} from '../../lib/game/shop.mjs';
import {fmt,RARITIES,PASSIVES} from '../../lib/game/catalog.mjs';
import ShopItemArt from './ShopItemArt';
export default function ShopOfferContents({offer,multiplier=1}:{offer:any;multiplier?:number}){useLanguage();
 return <div className="shop-package-contents">{i18nText(shopOfferItems(offer).map((item:any,index:number)=>{const def=shopItem(item.catalogKey)!;return <div key={index}><ShopItemArt item={def} size={32}/><span><strong>{i18nText(fmt(item.quantity*multiplier))} {i18nText(" × ")}{i18nText(def.name)}</strong>{i18nText(def.kind==='miner'&&<small>{i18nText(RARITIES[item.rarity??0].name)} {i18nText(" · Nv. ")}{i18nText(item.level??1)} {i18nText(" · ")}{i18nText((item.passive??-1)<0?'Passiva sorteada':PASSIVES[item.passive].name)}</small>)}{i18nText(def.kind==='tool'&&<small>{i18nText(item.slots||'1–3')} {i18nText(" slots de encantamento")}</small>)}</span></div>;}))}</div>;
}
