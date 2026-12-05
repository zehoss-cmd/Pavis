export const rfrMoneyUnits=[['1','원'],['10000','만원'],['1000000','백만원'],['100000000','억원']] as const;
export type RfrMoneyUnit=(typeof rfrMoneyUnits)[number][0];

function fixed(value:bigint,places:number) {
 const digits=value.toString().padStart(places+1,'0');
 const fraction=digits.slice(-places).replace(/0+$/,'');
 return digits.slice(0,-places)+(fraction?'.'+fraction:'');
}

/** Change display units exactly; do not silently round figures or perform FX. */
export function rfrMoneyToBase(raw:string,unit:RfrMoneyUnit):string|null {
 const input=raw.trim();
 if(!input)return '';
 if(!/^(?:\d{1,13}|\d{1,3}(?:,\d{3}){1,4})(?:\.\d{1,10})?$/.test(input))return null;
 const [whole,fraction='']=input.replaceAll(',','').split('.');
 const divisor=BigInt(10)**BigInt(fraction.length);
 const numerator=BigInt(whole+fraction)*BigInt(unit)*BigInt(100);
 if(numerator%divisor!==BigInt(0)||numerator/divisor>BigInt(100_000_000_000_000))return null;
 return fixed(numerator/divisor,2);
}
export function rfrMoneyInUnit(base:string,unit:RfrMoneyUnit):string {
 if(!base)return '';
 const [whole,fraction='']=base.split('.');
 return fixed(BigInt(whole+fraction.padEnd(2,'0')),unit.length+1);
}
