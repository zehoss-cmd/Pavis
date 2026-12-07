export const trademarkQualityModes = {
  registrationNumber: '등록번호 누락',
  registrationDate: '등록일 누락',
  niceClasses: '지정상품류 미입력',
  familyLink: '패밀리 미연결',
} as const;

export type TrademarkQualityMode = keyof typeof trademarkQualityModes;
export const trademarkQualityKeys = Object.keys(trademarkQualityModes) as TrademarkQualityMode[];

type QualityCondition =
  | ['eq', 'status' | 'nice_classes', string]
  | ['is', 'registration_number' | 'registration_date' | 'family_id', null];

export const trademarkQualityConditions: Record<TrademarkQualityMode, readonly QualityCondition[]> = {
  registrationNumber: [['eq', 'status', 'registered'], ['is', 'registration_number', null]],
  registrationDate: [['eq', 'status', 'registered'], ['is', 'registration_date', null]],
  niceClasses: [['eq', 'nice_classes', '{}']],
  familyLink: [['is', 'family_id', null]],
};
