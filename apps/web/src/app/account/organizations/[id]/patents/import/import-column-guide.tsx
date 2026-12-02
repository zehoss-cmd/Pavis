import { csvHeaders, patentImportColumns } from '@/lib/patents/import-columns';

export function ImportColumnGuide() {
 return <details>
  <summary>CSV·XLSX 열 이름과 입력 형식</summary>
  <dl className="dcf-field-grid">
   {csvHeaders.map(key=>{
    const column=patentImportColumns[key];
    return <div key={key}>
     <dt><strong>{column.label}</strong> · {'required' in column ? '필수' : '선택'}</dt>
     <dd><code>{key}</code>{'hint' in column && <div>{column.hint}</div>}</dd>
    </div>;
   })}
  </dl>
 </details>;
}
