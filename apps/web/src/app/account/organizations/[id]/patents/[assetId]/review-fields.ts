export const patentEditFieldEvent='pavis:patent-edit-field';
export const reviewFields=[
 ['application_number','출원번호',true],['publication_number','공개번호',true],['registration_number','등록번호',true],
 ['rights_holder','권리자',false],['inventors','발명자',false],['priority_date','우선일',false],
 ['filing_date','출원일',false],['source','정보 출처',false],['verified_date','법적 상태 확인일',false],
] as const;
export type ReviewField=(typeof reviewFields)[number][0];
export function isReviewField(value:unknown):value is ReviewField{
 return reviewFields.some(([field])=>field===value);
}
