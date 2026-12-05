import { maxPage, pageSize } from './search.ts';

export function patentReviewWindow(page:number) {
 const offset=(page-1)*pageSize;
 return {start:Math.max(0,offset-1),end:offset+pageSize-1+(page<maxPage?1:0)};
}

export function patentReviewNeighbors(rows:{id:string}[],assetId:string,page:number,start:number) {
 const index=rows.findIndex(row=>row.id===assetId);
 if(index<0)return null;
 const position=start+index+1;
 // An ID from the adjoining page is not the record the user opened on this page.
 if(Math.ceil(position/pageSize)!==page)return null;
 return {position,previous:rows[index-1]?.id ?? null,next:rows[index+1]?.id ?? null};
}
