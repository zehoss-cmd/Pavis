import {qualityAssetId,qualityCountries,patentQualityRules} from './quality.ts';

export const qualitySnapshotMaxFindings=50000;
export const qualitySnapshotMaxBytes=3*1024*1024;
export type QualitySnapshotScope={org:string;country:string;rule:number;priority:string};
export type QualityFindingKey={id:string;rule:number};
export type QualitySnapshot={scope:QualitySnapshotScope;at:string;findings:QualityFindingKey[]};
const ruleSet=new Set(patentQualityRules.map(([id])=>id));
const key=(item:QualityFindingKey)=>item.id.toLowerCase()+':'+item.rule;

export function qualitySnapshotCsv(snapshot:QualitySnapshot){
 const {org,country,rule,priority}=snapshot.scope;
 return '\uFEFF'+[
  ['pavis-quality-snapshot-v1',org,country.replaceAll(',','|'),rule,priority,snapshot.at].join(','),
  'asset_id,rule',
  ...snapshot.findings.map(item=>[item.id,item.rule].join(',')),
 ].join('\r\n')+'\r\n';
}
export function readQualitySnapshot(source:string):QualitySnapshot|null{
 if(source.length>qualitySnapshotMaxBytes)return null;
 const lines=source.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
 if(lines.length<2||lines.length>qualitySnapshotMaxFindings+2||lines[1]!=='asset_id,rule')return null;
 const header=lines[0].split(',');
 const [version,org,raw,rule,priority,at]=header;
 const countries=raw?.replaceAll('|',',')??'';
 if(header.length!==6||version!=='pavis-quality-snapshot-v1'||!qualityAssetId(org)||
  (countries&&qualityCountries(countries).join(',')!==countries)||
  (!ruleSet.has(Number(rule))&&rule!=='0')||!['required','reference',''].includes(priority)||
  !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(at)||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)return null;
 const keys=new Set<string>(),findings:QualityFindingKey[]=[];
 for(const line of lines.slice(2)){
  const [id,no,extra]=line.split(',');
  const item={id,rule:Number(no)};
  if(extra!==undefined||!qualityAssetId(id)||!ruleSet.has(item.rule)||String(item.rule)!==no||keys.has(key(item)))return null;
  keys.add(key(item));findings.push(item);
 }
 return {scope:{org,country:countries,rule:Number(rule),priority},at,findings};
}
export function compareQualitySnapshots(previous:QualitySnapshot,current:QualitySnapshot){
 const a=previous.scope,b=current.scope;
 if(a.org!==b.org||a.country!==b.country||a.rule!==b.rule||a.priority!==b.priority||Date.parse(previous.at)>=Date.parse(current.at))return null;
 const before=new Set(previous.findings.map(key)),now=new Set(current.findings.map(key));
 return {
  added:current.findings.filter(item=>!before.has(key(item))),
  resolved:previous.findings.filter(item=>!now.has(key(item))),
  persistent:current.findings.filter(item=>before.has(key(item))),
 };
}
