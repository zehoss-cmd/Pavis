'use client';

import {createContext,useContext,useEffect,useId,useMemo,useState,useSyncExternalStore,type KeyboardEvent,type ReactNode} from 'react';
import type {Product} from '@/domain/products/validation';
import {
 comparisonGroup,comparisonGroupLabel,comparisonProductIds,compactProductFields,isCompactProductField,
 productCompareCells,productComparisonLimit,productMissingFields,toggleProductComparison,type CompactProductField,
} from '@/domain/products/list-comparison';
import {productHeaderSort,type ProductSort,type SortableProductColumn} from '@/domain/products/list-options';
import Link from '@/components/navigation-link';
import {loadComparisonProducts} from './comparison-actions';

type Selection={selected:string[];toggle:(id:string)=>void};
const comparison= createContext<Selection|null>(null);
const changedEvent='pavis:product-list-browser-state';
function subscribe(notify:()=>void) {
 window.addEventListener(changedEvent,notify);window.addEventListener('storage',notify);
 return ()=>{window.removeEventListener(changedEvent,notify);window.removeEventListener('storage',notify);};
}
function getStored(kind:'session'|'local',key:string) {
 try{return (kind==='session'?sessionStorage:localStorage).getItem(key)??'';}catch{return '';}
}
function setStored(kind:'session'|'local',key:string,value:string) {
 try{(kind==='session'?sessionStorage:localStorage).setItem(key,value);window.dispatchEvent(new Event(changedEvent));return true;}catch{return false;}
}
function readIds(raw:string) {try{return comparisonProductIds(JSON.parse(raw));}catch{return [];}}
export function ProductComparisonCheck({product}:{product:Product}) {
 const state=useContext(comparison);
 const selected=state?.selected.includes(product.id)??false;
 return <label className="pavis-product-pick">
  <input type="checkbox" aria-label={`${product.name} 비교 선택`} checked={selected} disabled={!state||(!selected&&state.selected.length>=productComparisonLimit)}
    onChange={()=>state?.toggle(product.id)}/>
  <span aria-hidden="true">비교</span>
 </label>;
}
export function ProductMissingLabel({product}:{product:Product}) {
 const missed=productMissingFields(product);
 return missed.length?<span className="pavis-product-missing" title={missed.join(', ')}>누락 {missed.length}개</span>:null;
}
type ComparedProduct={product:Product;href:string};
type Scope={org:string;account:string;detailPrefix:string;detailQuery:string};
export function ProductListWorkspace({products,children,scope}:{products:ComparedProduct[];children:ReactNode;scope?:Scope}) {
 const key=scope?`pavis:products:compare:v1:${scope.account}:${scope.org}`:'';
 const raw=useSyncExternalStore(subscribe,()=>key?getStored('session',key):'',()=> '');
 const [fallback,setFallback]=useState<string[]|null>(null);
 const selected=useMemo(()=>fallback??readIds(raw),[fallback,raw]);
 const [expanded,setExpanded]=useState(false);
 const [group,setGroup]=useState('');
 const [response,setResponse]=useState<{tag:string;products:Product[]|null}|null>(null);
 const sectionId=useId();
 const visibleById=useMemo(()=>new Map(products.map(row=>[row.product.id,row])),[products]);
 const offPage=selected.filter(id=>!visibleById.has(id));
 const tag=offPage.join(',');
 const org=scope?.org;
 useEffect(()=>{
  if(!org||!tag)return;
  let alive=true;
  void loadComparisonProducts(org,tag.split(',')).then(data=>{if(alive)setResponse({tag,products:data});},()=>{if(alive)setResponse({tag,products:null});});
  return ()=>{alive=false;};
 },[org,tag]);
 const loaded=response?.tag===tag?response.products:null;
 const pending=Boolean(tag&&response?.tag!==tag);
 const failed=Boolean(tag&&response?.tag===tag&&!loaded);
 const offMap=new Map((loaded??[]).map(row=>[row.id,row]));
 const resolved=selected.flatMap(id=>{
  const visible=visibleById.get(id);
  if(visible)return [visible];
  const fetched=offMap.get(id);
  return fetched&&scope?[{product:fetched,href:scope.detailPrefix+id+scope.detailQuery}]:[];
 });
 const removed=loaded?offPage.filter(id=>!offMap.has(id)):[];
 function update(ids:string[]){
  if(!key||!setStored('session',key,JSON.stringify(ids)))setFallback(ids);
  else setFallback(null);
 }
 const groups=[...new Set(resolved.map(({product})=>comparisonGroup(product)).filter(Boolean))];
 const chosen=groups.includes(group)?group:'';
 const displayed=resolved.filter(({product})=>!chosen||comparisonGroup(product)===chosen);
 const canExpand=selected.length>=2;
 return <comparison.Provider value={{selected,toggle:id=>update(toggleProductComparison(selected,id,new Set([...visibleById.keys(),...selected])))}}>
  <section aria-label="제품 비교" className="pavis-product-compare">
   <div className="pavis-product-compare-controls">
    <button type="button" disabled={!canExpand} aria-expanded={expanded&&canExpand} aria-controls={sectionId}
      className="asset-overview-link" onClick={()=>setExpanded(!expanded)}>{expanded&&canExpand?'비교 접기':'비교 보기'}</button>
    {selected.length>0&&<button type="button" className="asset-overview-link" onClick={()=>{update([]);setExpanded(false);setGroup('');}}>선택 지우기</button>}
    <span aria-live="polite">{selected.length}개 선택 · 최대 {productComparisonLimit}개</span>
   </div>
   <p>{scope?'이 탭에서 페이지를 이동해도 제품 2~3개의 비교 선택이 유지됩니다.':'제품 2~3개를 선택해 나란히 확인할 수 있습니다.'}</p>
   {removed.length>0&&<p role="status">삭제되었거나 현재 볼 수 없는 제품은 비교에서 제외됩니다. <button type="button" onClick={()=>update(selected.filter(id=>!removed.includes(id)))}>볼 수 없는 선택 제거</button></p>}
   <div id={sectionId} hidden={!expanded||!canExpand}>
    {pending&&<p role="status">다른 페이지의 선택 제품을 확인하는 중입니다.</p>}
    {failed&&<p role="alert">다른 페이지의 제품을 불러오지 못했습니다. 페이지를 다시 열어 주세요.</p>}
    <label>비교 범위<select value={chosen} onChange={event=>setGroup(event.target.value)}>
     <option value="">선택한 모든 제품</option>
     {groups.map(value=><option key={value} value={value}>같은 기준연도·통화: {comparisonGroupLabel(value)}</option>)}
    </select></label>
    {chosen&&displayed.length<2&&<p role="status">같은 기준연도와 통화에 해당하는 제품이 2개 미만입니다.</p>}
    {!displayed.length?<p>표시할 수 있는 제품이 없습니다.</p>:<div className="pavis-product-table-scroll" role="region" aria-label="제품 비교표 가로 스크롤" tabIndex={0}>
     <table className="pavis-product-data-table" aria-label="선택한 제품 비교표">
      <thead><tr><th scope="col">비교 항목</th>{displayed.map(({product,href})=><th scope="col" key={product.id}><Link href={href}>{product.name}</Link><ProductMissingLabel product={product}/></th>)}</tr></thead>
      <tbody>{([['launch','출시연도'],['year','매출 기준연도'],['amount','매출액'],['currency','매출 통화']] as const).map(([field,label])=>
       <tr key={field}><th scope="row">{label}</th>{displayed.map(({product})=>{
        const value=productCompareCells(product)[field];
        return <td key={product.id}>{value==='미입력'?<span className="pavis-product-missing">{value}</span>:value}</td>;
       })}</tr>)}</tbody>
     </table>
    </div>}
    {resolved.length>0&&<ul className="pavis-product-selected">{resolved.map(({product})=>
     <li key={product.id}><button type="button" aria-label={`${product.name} 비교 선택 해제`} onClick={()=>update(selected.filter(id=>id!==product.id))}>{product.name} 선택 해제</button></li>)}</ul>}
    <p>매출은 각 제품의 기준연도와 원 통화로 표시합니다. 다른 통화나 연도의 금액은 환산·합산하지 않습니다.</p>
   </div>
  </section>
  {children}
 </comparison.Provider>;
}

const fieldLabels={launch:'출시연도',year:'매출 기준연도',amount:'매출액',currency:'통화'} as const;
function readColumns(value:string):CompactProductField[] {
 if(!value)return [...compactProductFields];
 return value.split(',').filter(isCompactProductField);
}
const columnsContext=createContext<CompactProductField[]>([...compactProductFields]);
export function ProductColumn({field,children}:{field:CompactProductField;children:ReactNode}) {
 const shown=useContext(columnsContext);
 return shown.includes(field)?<td>{children}</td>:null;
}
export function CompactProductTable({children,preferences,sort='newest',sortLinks}:{
 children:ReactNode;preferences?:string;sort?:ProductSort;sortLinks?:Record<SortableProductColumn,string>;
}) {
 const key=preferences?'pavis:products:columns:v1:'+preferences:'';
 const raw=useSyncExternalStore(subscribe,()=>key?getStored('local',key):'',()=> '');
 const [fallback,setFallback]=useState<CompactProductField[]|null>(null);
 const shown=fallback??readColumns(raw);
 const hintId=useId();
 const heading=(field:SortableProductColumn,label:string)=>{
  const {direction}=productHeaderSort(field,sort);
  return <th scope="col" aria-sort={direction}>{!sortLinks?label:<Link href={sortLinks[field]} aria-label={label+' 정렬'}>{label} {direction==='ascending'?'↑':direction==='descending'?'↓':'↕'}</Link>}</th>;
 };
 function move(event:KeyboardEvent<HTMLTableElement>) {
  if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const target=event.target;
  if(!(target instanceof HTMLElement)||!target.matches('a[data-product-row]'))return;
  const rows=[...event.currentTarget.querySelectorAll<HTMLElement>('tbody a[data-product-row]')];
  const index=rows.indexOf(target);if(index<0)return;
  const next=event.key==='Home'?0:event.key==='End'?rows.length-1:event.key==='ArrowUp'?Math.max(0,index-1):Math.min(rows.length-1,index+1);
  event.preventDefault();rows[next]?.focus();
 }
 return <columnsContext.Provider value={shown}>
  <details className="pavis-product-columns"><summary>표 열 선택</summary><fieldset><legend>표에 표시할 항목</legend>
   {compactProductFields.map(field=><label key={field}><input type="checkbox" checked={shown.includes(field)} onChange={()=>{
    const next=shown.includes(field)?shown.filter(item=>item!==field):[...shown,field];
    if(!key||!setStored('local',key,next.length?next.join(','):'-'))setFallback(next);else setFallback(null);
   }}/>{fieldLabels[field]}</label>)}
  </fieldset></details>
  <p id={hintId} className="pavis-product-keyboard-hint">제품명 링크에서 ↑/↓로 행을 이동하고 Home/End로 처음·마지막 행으로 이동합니다.</p>
  <div className="pavis-product-table-scroll" role="region" aria-label="제품 목록 표 가로 스크롤" tabIndex={0}>
   <table className="pavis-product-data-table pavis-product-compact-table" aria-label="제품 목록 표" aria-describedby={hintId} onKeyDown={move}>
    <thead><tr><th scope="col">비교 선택</th>{heading('name','제품명')}{shown.includes('launch')&&heading('launch',fieldLabels.launch)}
     {shown.includes('year')&&heading('year',fieldLabels.year)}{shown.includes('amount')&&<th scope="col">{fieldLabels.amount}</th>}
     {shown.includes('currency')&&<th scope="col">{fieldLabels.currency}</th>}<th scope="col">작업</th></tr></thead>
    <tbody>{children}</tbody>
   </table>
  </div>
 </columnsContext.Provider>;
}
