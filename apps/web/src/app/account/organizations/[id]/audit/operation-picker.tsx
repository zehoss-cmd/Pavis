'use client';

import { useState } from 'react';
import { auditCategories,type AuditCategory } from '@/domain/audit/history';

type Operation={action:string;label:string;category:AuditCategory};
export function OperationPicker({category,selected,operations}:{
 category:AuditCategory|null;selected:string;operations:Operation[];
}) {
 const [kind,setKind]=useState<AuditCategory|null>(category);
 const [action,setAction]=useState(selected);
 const available=operations.filter(item=>!kind||item.category===kind);
 return <>
  <label>활동 유형<select name="kind" value={kind??''} onChange={event=>{
   const next=event.target.value as AuditCategory|'';
   setKind(next||null);
   if(next&&operations.find(item=>item.action===action)?.category!==next)setAction('');
  }}>
   <option value="">모든 유형</option>
   {Object.entries(auditCategories).map(([key,{label}])=><option key={key} value={key}>{label}</option>)}
  </select></label>
  <label>세부 작업<select name="operation" value={action} onChange={event=>setAction(event.target.value)}>
   <option value="">모든 작업</option>
   {action&&!available.some(item=>item.action===action)&&<option value={action}>{action}</option>}
   {available.map(item=><option key={item.action} value={item.action}>{item.label}</option>)}
  </select></label>
 </>;
}
