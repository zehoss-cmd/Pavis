'use server';
import {createClient} from '@/lib/supabase/server';
import {comparisonProductIds} from '@/domain/products/list-comparison';
import type {Product} from '@/domain/products/validation';

export async function loadComparisonProducts(org:unknown,ids:unknown):Promise<Product[]|null> {
 if(typeof org!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(org))return null;
 const allowedIds=comparisonProductIds(ids);
 if(!allowedIds.length)return [];
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return null;
 const {data,error}=await supabase.from('product_assets').select('id,name,launch_year,revenue_year,revenue_amount,revenue_currency').eq('organization_id',org).in('id',allowedIds);
 return error?null:data as Product[];
}
