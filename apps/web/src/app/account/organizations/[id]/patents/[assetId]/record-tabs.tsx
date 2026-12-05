'use client';

import { useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';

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

type Tab = { id: string; label: string; content: ReactNode };

export function PatentRecordTabs({ tabs, initial = 'patent-details' }: { tabs: Tab[]; initial?: string }) {
  const hash = useSyncExternalStore(subscribe, getHash, serverHash);
  const target = hash === 'linked-products' ? 'patent-relations' : hash;
  const active = tabs.some(tab => tab.id === target) ? target : initial;
  function select(id: string, focus = false) {
    window.history.replaceState(window.history.state, '', '#' + id);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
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
    {tabs.map(({ id, content }) => <section className="ipf-tab-panel" key={id} id={id} role="tabpanel"
      aria-labelledby={id + '-tab'} tabIndex={0} hidden={active !== id}>{content}</section>)}
  </div>;
}
