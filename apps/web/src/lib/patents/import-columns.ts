export const patentImportColumns = {
 title:{label:'발명의 명칭',required:true},
 jurisdiction:{label:'국가 코드',required:true,hint:'예: KR, US'},
 application_number:{label:'출원번호',required:true,hint:'Excel에서 텍스트로 입력'},
 publication_number:{label:'공개번호',hint:'Excel에서 텍스트로 입력'},
 registration_number:{label:'등록번호',hint:'Excel에서 텍스트로 입력'},
 rights_holder:{label:'권리자'},
 inventors:{label:'발명자'},
 priority_date:{label:'우선일',hint:'YYYY-MM-DD'},
 filing_date:{label:'출원일',hint:'YYYY-MM-DD'},
 legal_status:{label:'법적 상태',hint:'예: 출원 중, 등록, 만료'},
 source:{label:'정보 출처'},
 verified_date:{label:'상태 확인일',hint:'YYYY-MM-DD'},
} as const satisfies Record<string,{label:string;required?:boolean;hint?:string}>;

export type CsvHeader=keyof typeof patentImportColumns;
export const csvHeaders=Object.keys(patentImportColumns) as CsvHeader[];
export const requiredPatentImportHeaders=csvHeaders.filter(key=>'required' in patentImportColumns[key]);
