import { literalSearchPattern, patentIdentifierPattern, type parsePatentSearch } from './search';

type Search = ReturnType<typeof parsePatentSearch>;
type Filter<Q> = {
  filter(column:string, operator:string, value:string):Q;
  ilike(column:string, value:string):Q;
  eq(column:string, value:string):Q;
  gte(column:string, value:string):Q;
  lte(column:string, value:string):Q;
  is(column:string, value:null):Q;
};
export function withPatentFilters<Q extends {filter:unknown}>(query:Q, search:Search):Q {
  // Keep the caller's selected row type without re-inferring PostgREST's recursive builder.
  const filters=()=>query as unknown as Filter<Q>;
  if(search.q) {
    const pattern=patentIdentifierPattern(search.field,search.q);
    query=pattern ? filters().filter(search.field,'imatch',pattern) : filters().ilike(search.field,literalSearchPattern(search.q));
  }
  if(search.country) query=filters().eq('jurisdiction',search.country);
  if(search.status) query=filters().eq('legal_status',search.status);
  if(search.family) query=filters().eq('family_id',search.family);
  if(search.filingFrom) query=filters().gte('filing_date',search.filingFrom);
  if(search.filingTo) query=filters().lte('filing_date',search.filingTo);
  // Missing bibliographic values are stored as NULL; the registry rejects blank numbers.
  if(search.missing) query=filters().is(search.missing,null);
  return query;
}

type Sort<Q> = { order(column:string, options:{ascending:boolean;nullsFirst?:boolean}):Q };
export function withPatentSort<Q extends {order:unknown}>(query:Q, sort:Search['sort']):Q {
  const first=query as unknown as Sort<Q>;
  const then=(next:Q)=>next as unknown as Sort<Q>;
  if(sort==='title') return then(first.order('title',{ascending:true})).order('id',{ascending:true});
  if(sort==='filing_newest' || sort==='filing_oldest') {
    return then(first.order('filing_date',{ascending:sort==='filing_oldest',nullsFirst:false})).order('id',{ascending:true});
  }
  return then(first.order('created_at',{ascending:sort==='oldest'})).order('id',{ascending:sort==='oldest'});
}
