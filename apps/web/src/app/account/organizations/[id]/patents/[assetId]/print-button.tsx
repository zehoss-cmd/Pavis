'use client';

export function PatentPrintButton() {
 return <button className="ipf-button" type="button" onClick={()=>window.print()}>특허 요약 인쇄</button>;
}
