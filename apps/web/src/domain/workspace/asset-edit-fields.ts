import type { EditGroup,EditValues } from './asset-edit';
export const patentEditLabels={
 title:'발명의 명칭',jurisdiction:'관할 국가 코드',family:'특허 패밀리',application_number:'출원번호',publication_number:'공개번호',
 registration_number:'등록번호',rights_holder:'권리자',inventors:'발명자',priority_date:'우선일',filing_date:'출원일',
 legal_status:'법적 상태',verified_date:'상태 확인일',source:'정보 출처',
};
export const productEditLabels={
 name:'제품명',launch_year:'출시연도',revenue_year:'매출 기준연도',revenue_amount:'매출액',revenue_currency:'통화',
};
export const patentEditGroups:readonly EditGroup[]=[
 {id:'발명의 명칭',fields:['title']},{id:'특허 패밀리',fields:['family']},
 {id:'관할과 식별번호',fields:['jurisdiction','application_number','publication_number','registration_number']},
 {id:'권리자',fields:['rights_holder']},{id:'발명자',fields:['inventors']},
 {id:'출원일과 우선일',fields:['filing_date','priority_date']},
 {id:'법적 상태와 확인 근거',fields:['legal_status','verified_date','source']},
];
export const productEditGroups:readonly EditGroup[]=[
 {id:'제품명',fields:['name']},{id:'출시연도',fields:['launch_year']},
 {id:'매출 (금액·연도·통화)',fields:['revenue_year','revenue_amount','revenue_currency']},
];
export function patentVersionValues(row:Record<string,unknown>):EditValues{
 return Object.fromEntries(Object.keys(patentEditLabels).map(key=>[key,String(row[key==='family'?'family_id':key]??'')]));
}
export function canonicalProductEdit<T extends EditValues>(values:T):T{
 const raw=values.revenue_amount?.trim().replaceAll(',','')??'';
 if(!raw)return {...values,revenue_amount:'',revenue_year:'',revenue_currency:''};
 const amount=/^\d{1,12}(?:\.\d{1,2})?$/.test(raw)?String(Number(raw)):raw;
 return {...values,revenue_amount:amount};
}
