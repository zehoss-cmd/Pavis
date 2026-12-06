import {randomUUID} from 'node:crypto';
import {test,expect,type Page} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

async function testUser(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url!=='http://127.0.0.1:54321'||!key)throw new Error('Use disposable local Supabase');
 const client=createClient(url,key),email='first-work-'+randomUUID()+'@example.com',password='Qa9'+randomUUID();
 const result=await client.auth.signUp({email,password});
 if(result.error)throw result.error;
 return {client,email,password};
}
async function signIn(page:Page,user:{email:string;password:string}){
 await page.goto('/login');
 await page.getByLabel('Email address').fill(user.email);
 await page.getByLabel('Password',{exact:true}).fill(user.password);
 await page.getByRole('button',{name:'Sign in'}).click();
 await expect(page).toHaveURL(/\/account$/);
}

test('creating an organization leads directly to private patent registration in that organization',async({page})=>{
 const user=await testUser();
 await signIn(page,user);
 await expect(page.getByRole('heading',{name:'업무 공간부터 준비하세요'})).toBeVisible();
 await page.getByLabel('조직 이름').fill('가상 기업 테스트');
 await page.getByRole('button',{name:'조직 만들기',exact:true}).click();
 await expect(page).toHaveURL(/\/account\?created=[a-f0-9-]+$/);
 const id=new URL(page.url()).searchParams.get('created');
 await expect(page.getByRole('link',{name:'특허 등록하기'})).toHaveAttribute('href','/account/organizations/'+id+'/patents/register');
 await page.getByRole('link',{name:'특허 등록하기'}).click();
 await expect(page.getByText('등록 대상: 가상 기업 테스트',{exact:true})).toBeVisible();
 await expect(page.getByText(/특허를 등록해도 IP 거래 목록에 공개되지 않습니다/)).toBeVisible();
});

test('accepting a viewer invitation leads to the right organization without a registration action',async({page})=>{
 const owner=await testUser(), invited=await testUser();
 const {data:org,error}=await owner.client.rpc('create_organization',{org_name:'가상 특허법인 테스트'});
 if(error)throw error;
 const invitation=await owner.client.rpc('create_organization_invitation',{p_org:org,p_email:invited.email,p_role:'viewer'});
 if(invitation.error)throw invitation.error;
 await signIn(page,invited);
 await page.getByRole('link',{name:'받은 초대 확인 (1)'}).click();
 const pane=page.locator('#workspace-invitations');
 await expect(pane).toContainText('가상 특허법인 테스트');
 await pane.getByRole('button',{name:'초대 수락'}).click();
 await expect(page).toHaveURL('/account?joined='+org);
 const hero=page.getByRole('region',{name:'다음 업무를 시작하세요'});
 await expect(hero).toContainText('내 역할: 조회자');
 await expect(hero.getByRole('link',{name:'특허 등록하기'})).toHaveCount(0);
 await expect(hero.getByRole('link',{name:'특허 목록 열기'})).toHaveAttribute('href','/account/organizations/'+org+'/patents');
});
