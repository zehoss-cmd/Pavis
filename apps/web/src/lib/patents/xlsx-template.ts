import { strToU8, zipSync } from 'fflate';
import { csvHeaders, requiredPatentImportHeaders } from './import-columns.ts';
const example=['Sample patent','KR','10-2025-0000001','','','Example holder','Example inventor','2025-01-01','2025-02-01','pending','Manual',''];
const columnWidths = {
 title:36,jurisdiction:14,application_number:24,publication_number:24,registration_number:24,
 rights_holder:24,inventors:24,priority_date:16,filing_date:16,legal_status:16,source:28,verified_date:16,
} satisfies Record<(typeof csvHeaders)[number],number>;
const identifierColumns=new Set(['application_number','publication_number','registration_number']);

function xmlText(value:string):string {
 return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/gu,'')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\r','&#13;');
}

export function createPatentXlsx(rows:ReadonlyArray<ReadonlyArray<string>>, highlightRequired=false):Uint8Array {
 const row=(values:readonly string[],number:number)=>`<row r="${number}">${values.map((value,i)=>`<c r="${String.fromCharCode(65+i)}${number}" t="inlineStr"${number===1 && highlightRequired && requiredPatentImportHeaders.includes(csvHeaders[i]) ? ' s="2"' : ''}><is><t xml:space="preserve">${xmlText(value)}</t></is></c>`).join('')}</row>`;
 const columns=csvHeaders.map((key,index)=>{
  const number=index+1;
  const style=identifierColumns.has(key) ? ' style="1"' : '';
  return `<col min="${number}" max="${number}" width="${columnWidths[key]}" customWidth="1"${style}/>`;
 }).join('');
 const filter=rows.length ? `<autoFilter ref="A1:${String.fromCharCode(64+csvHeaders.length)}${rows.length+1}"/>` : '';
 const files:Record<string,string>={
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="Patents" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">Patents!$1:$1</definedName></definedNames></workbook>',
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  'xl/styles.xml':'<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font/><font><b/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  'xl/worksheets/sheet1.xml':`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><cols>${columns}</cols><sheetData>${row(csvHeaders,1)}${rows.map((values,index)=>row(values,index+2)).join('')}</sheetData>${filter}</worksheet>`,
 };
 return zipSync(Object.fromEntries(Object.entries(files).map(([path,value])=>[path,strToU8(value)])));
}

export function createPatentXlsxTemplate(blank=false):Uint8Array {
 return createPatentXlsx(blank ? [] : [example],blank);
}
