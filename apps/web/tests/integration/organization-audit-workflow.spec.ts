import {randomUUID} from 'node:crypto';
import {test,expect,type Page} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('organization audit can filter and browse the full matching history, and navigate in scope',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Requires disposable local Supabase');
 async function member(){
  const client=createClient(url!,key!),email='ops-log-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
  const auth=await client.auth.signUp({email,password});if(auth.error||!auth.data.user)throw auth.error??new Error('missing test account');
  return {client,email,password,id:auth.data.user.id};
 }
 const [admin,manager]=await Promise.all([member(),member()]);
 const team=await admin.client.rpc('create_organization',{org_name:'워크플로 감사 조직'});if(team.error)throw team.error;
 const other=await manager.client.rpc('create_organization',{org_name:'별도 감사 조직'});if(other.error)throw other.error;
 const org=team.data,foreignOrg=other.data;
 const invite=await admin.client.rpc('create_organization_invitation',{p_org:org,p_email:manager.email,p_role:'ip_manager'});if(invite.error)throw invite.error;
 const joined=await manager.client.rpc('accept_organization_invitation',{p_invite:invite.data});if(joined.error)throw joined.error;
 const setup=await manager.client.from('patent_assets').insert(Array.from({length:43},(_,i)=>({organization_id:org,jurisdiction:'KR',title:'감사 대상 특허 '+(i+1)}))).select('id,created_at');
 if(setup.error)throw setup.error;
 const products=await admin.client.from('product_assets').insert({organization_id:org,name:'감사 연결 테스트 제품'}).select('id').single();
 if(products.error)throw products.error;
 const adminBrowser=await browser.newContext({baseURL:'http://127.0.0.1:3200',viewport:{width:390,height:844}});
 const managerBrowser=await browser.newContext({baseURL:'http://127.0.0.1:3200',viewport:{width:390,height:844}});
 try{
  const [page,managerPage]=await Promise.all([adminBrowser.newPage(),managerBrowser.newPage()]);
  const sign=async(p:Page,m:typeof admin)=>{
   await p.goto('/login');await p.getByLabel('Email address').fill(m.email);await p.getByLabel('Password',{exact:true}).fill(m.password);
   await p.getByRole('button',{name:'Sign in'}).click();await expect(p).toHaveURL(/\/account$/);
  };
  await Promise.all([sign(page,admin),sign(managerPage,manager)]);
  const path='/account/organizations/'+org+'/audit';
  await managerPage.goto(path);
  await expect(managerPage.getByRole('heading',{name:'활동 이력',exact:true})).toHaveCount(0);
  await page.goto('/account/organizations/'+foreignOrg+'/audit');
  await expect(page.getByRole('heading',{name:'활동 이력',exact:true})).toHaveCount(0);
  await page.goto(path);
  const activity=page.getByRole('list',{name:'조직 활동 기록'}),rows=activity.getByRole('listitem');
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(setup.data[0].created_at));
  await page.getByRole('combobox',{name:'활동 유형'}).selectOption('patent');
  await page.getByRole('combobox',{name:'실행 계정'}).selectOption(manager.id);
  await page.getByLabel('시작일').fill(today);await page.getByLabel('종료일').fill(today);
  await page.getByRole('button',{name:'조건 적용'}).click();
  await expect(page).toHaveURL(/kind=patent/);
  await expect(rows).toHaveCount(40);
  await expect(activity.getByText('제품 등록',{exact:true})).toHaveCount(0);
  const initialLinks=await activity.getByRole('link',{name:'관련 레코드 보기'}).evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  await page.getByRole('link',{name:'더 이전 기록',exact:true}).click();
  await expect(page).toHaveURL(/step=older/);
  await expect(rows).toHaveCount(3);
  const olderLinks=await activity.getByRole('link',{name:'관련 레코드 보기'}).evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  expect(olderLinks.some(link=>initialLinks.includes(link))).toBe(false);
  await expect(page.getByText('조건에 맞는 전체 43건 · 이 화면에 3건 표시')).toBeVisible();
  await expect(activity.getByRole('heading',{name:today+' · 한국 시간'})).toBeVisible();
  await page.getByRole('link',{name:'더 최근 기록',exact:true}).click();
  await expect(rows).toHaveCount(40);
  // Exact operation and record ID narrow the result together, while the calendar keeps both.
  await page.getByRole('combobox',{name:'세부 작업'}).selectOption('patent.asset.created');
  await page.getByLabel('대상 ID (UUID)').fill(setup.data[0].id);
  await page.getByRole('button',{name:'조건 적용'}).click();
  await expect(page).toHaveURL(/operation=patent.asset.created/);
  await expect(rows).toHaveCount(1);
  await expect(activity.getByRole('link',{name:'관련 레코드 보기'})).toHaveAttribute('href',new RegExp(setup.data[0].id+'#patent-details$'));
  await page.getByLabel('날짜로 이동').fill(today);
  await page.getByRole('button',{name:'해당 날짜 보기'}).click();
  await expect(page).toHaveURL(/jump=/);
  await expect(rows).toHaveCount(1);
  await expect(page.getByRole('link',{name:'최근 7일'})).toContainText('최근 7일');
  await page.goto(path+'?kind=product');
  await expect(rows).toHaveCount(1);
  const opened=page.waitForEvent('popup');
  await activity.getByRole('link',{name:'관련 레코드 보기'}).click();
  const record=await opened;
  await expect(record.getByRole('heading',{name:'감사 연결 테스트 제품',exact:true})).toBeVisible();
  await record.close();
  await expect(page).toHaveURL(/kind=product$/);
  const erased=await admin.client.from('product_assets').delete().eq('organization_id',org).eq('id',products.data.id);
  if(erased.error)throw erased.error;
  await page.goto(path+'?kind=product&operation=product.delete&target='+products.data.id);
  await expect(rows).toHaveCount(1);
  await expect(activity.getByText('휴지통에 있는 레코드입니다.')).toBeVisible();
  await expect(activity.getByRole('link',{name:'휴지통 보기 (새 탭)'})).toHaveAttribute('href',new RegExp(org+'/recycle-bin$'));
 }finally{await Promise.all([adminBrowser.close(),managerBrowser.close()]);}
});
