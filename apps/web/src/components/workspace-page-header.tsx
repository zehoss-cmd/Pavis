import type { ReactNode } from 'react';
import { WorkspaceIcon } from './workspace-icon';

type Kind = 'patent' | 'trademark' | 'product' | 'portfolio' | 'valuation' | 'organization';

export function WorkspacePageHeader({kind,context,title,description,actions,children}:{
 kind:Kind;context:string;title:string;description?:ReactNode;actions?:ReactNode;children?:ReactNode;
}) {
 return <div className="record-page-heading">
  <div className="record-page-heading-main">
   <span className="record-page-icon" data-kind={kind}><WorkspaceIcon name={kind}/></span>
   <div className="record-page-heading-copy">
    <p className="record-page-context">{context}</p>
    <h1>{title}</h1>
    {description&&<p className="record-page-description">{description}</p>}
   </div>
   {actions&&<div className="record-page-actions">{actions}</div>}
  </div>
  {children&&<div className="record-page-heading-meta">{children}</div>}
 </div>;
}
