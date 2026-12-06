'use client';

import { useEffect, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import { patentReadTabPath } from '@/domain/patents/record-review';
import { RecordTabLink } from './record-tab-link';
import { isReviewField, patentEditFieldEvent, type ReviewField } from './review-fields';

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
  };
};
const getHash = () => window.location.hash.slice(1);
const serverHash = () => '';
function selectRecordTab(id:string) {
  window.history.replaceState(window.history.state, '', '#' + id);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

type Tab = { id: string; label: string; content: ReactNode };

export function PatentRecordTabs({ tabs, initial = 'patent-details',recordHref }: { tabs: Tab[]; initial?: string;recordHref?:string }) {
  const hash = useSyncExternalStore(subscribe, getHash, serverHash);
  const target = hash === 'linked-products'||hash==='linked-portfolios' ? 'patent-relations' : hash;
  const active = tabs.some(tab => tab.id === target) ? target : initial;
  const tabPath=patentReadTabPath(recordHref,active);
  const canEdit=tabs.some(tab=>tab.id==='edit-patent');
  const [requestedField,setRequestedField]=useState<ReviewField|null>(null);
  useEffect(()=>{
    if(!canEdit)return;
    function onEdit(event:Event){
      const field=(event as CustomEvent<unknown>).detail;
      if(!isReviewField(field))return;
      setRequestedField(field);
      selectRecordTab('edit-patent');
    }
    window.addEventListener(patentEditFieldEvent,onEdit);
    return ()=>window.removeEventListener(patentEditFieldEvent,onEdit);
  },[canEdit]);
  useEffect(()=>{
    if(active==='edit-patent' && requestedField){
      document.querySelector<HTMLElement>(`#edit-patent [name="${requestedField}"]`)?.focus();
    }
  },[active,requestedField]);
  function select(id: string, focus = false) {
    setRequestedField(null);
    selectRecordTab(id);
    if (focus) document.getElementById(id + '-tab')?.focus();
  }
  function keydown(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + last) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
    if (next < 0) return;
    event.preventDefault();
    select(tabs[next].id, true);
  }
  return <div className="ipf-card">
    <div className="ipf-tabs" role="tablist" aria-label="특허 레코드">
      {tabs.map(({ id, label }, index) => <button type="button" role="tab" key={id}
        id={id + '-tab'} aria-controls={id} aria-selected={active === id} tabIndex={active === id ? 0 : -1}
        onClick={() => select(id)} onKeyDown={event => keydown(event, index)}>{label}</button>)}
    </div>
    {tabPath&&<RecordTabLink key={tabPath} path={tabPath} label={tabs.find(tab=>tab.id===active)?.label??'현재'}/>}
    {tabs.map(({ id, content }) => <section className="ipf-tab-panel" key={id} id={id} role="tabpanel"
      aria-labelledby={id + '-tab'} tabIndex={0} hidden={active !== id}>{content}</section>)}
  </div>;
}
