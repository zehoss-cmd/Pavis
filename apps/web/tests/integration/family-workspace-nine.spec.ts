import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';

test('패밀리 연결 정렬과 내 최근 수정이 DB의 값과 일치하며 순서 변경 후에도 원래 행으로 복귀한다',async({page})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 const client=createClient(url,key),email='family-nine-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const signed=await client.auth.signUp({email,password});if(signed.error)throw signed.error;
 const created=await client.rpc('create_organization',{org_name:'Family workspace QA'});if(created.error)throw created.error;
 const org=created.data;
 const family=await client.from('patent_families').insert(Array.from({length:12},(_,i)=>({
  organization_id:org,name:'검증 패밀리 '+String(i+1).padStart(2,'0'),
 }))).select('id,name');
 if(family.error)throw family.error;
 const get=(name:string)=>family.data.find(record=>record.name==='검증 패밀리 '+name)!.id;
 const wide=get('11'),many=get('12');
 const connected=await client.from('patent_assets').insert([
  {organization_id:org,family_id:wide,jurisdiction:'KR',title:'넓은 관할 A'},
  {organization_id:org,family_id:wide,jurisdiction:'WO',title:'넓은 관할 B'},
  ...Array.from({length:3},(_,i)=>({organization_id:org,family_id:many,jurisdiction:'KR',title:'연결 많은 '+i})),
 ]);
 if(connected.error)throw connected.error;
 await page.goto('/login');
 await page.getByLabel('Email address').fill(email);
 await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
 const base='/account/organizations/'+org+'/patents/families';
 const list=page.getByRole('list',{name:'패밀리 검색 결과'});
 await page.goto(base);
 await page.getByLabel('페이지당 표시').selectOption('10');
 await page.getByLabel('패밀리 정렬').selectOption('linked');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(list.getByRole('link').first()).toHaveAccessibleName(/검증 패밀리 12/);
 await expect(list.getByRole('link').first()).toContainText('연결 특허 3건 · 등록 관할 1개');
 await expect(list.getByRole('listitem')).toHaveCount(10);
 await page.getByLabel('패밀리 정렬').selectOption('jurisdictions');
 await page.getByRole('button',{name:'검색',exact:true}).click();
 await expect(list.getByRole('link').first()).toHaveAccessibleName(/검증 패밀리 11/);
 await page.goto(base+'?size=10&page=2&sort=name');
 const opened=list.getByRole('link',{name:/검증 패밀리 12/});
 await opened.click();
 const returnLink=page.getByRole('link',{name:'이전 패밀리 검색 결과로'});
 await expect(returnLink).toHaveAttribute('href',new RegExp('page=2.*#family-'+many));
 const edit=await client.from('patent_families').update({name:'01 먼저 표시할 패밀리'}).eq('organization_id',org).eq('id',many);
 if(edit.error)throw edit.error;
 await returnLink.click();
 await expect(page).toHaveURL(url=>!url.searchParams.has('page')&&url.searchParams.get('anchor')===many&&url.hash==='#family-'+many);
 await expect(list.getByRole('link').first()).toHaveAccessibleName(/먼저 표시할 패밀리/);
 await expect(list.getByRole('link').first()).toBeFocused();
 await page.getByRole('link',{name:'내 최근 수정 패밀리'}).click();
 await expect(list.getByRole('listitem')).toHaveCount(1);
 await expect(list.getByRole('link').first()).toContainText('내 최근 수정');
});
