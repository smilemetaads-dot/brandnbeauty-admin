import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const require=createRequire(process.env.BNB_TEST_PLAYWRIGHT_PATH||'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/package.json');
const {chromium}=require('playwright');
const portable=(await import(pathToFileURL(resolve(process.env.BNB_TEST_CHROMIUM_ROOT||'../../bnb-rbac31/browser-tools/node_modules/@sparticuz/chromium','build/index.js')).href)).default;
const ui='http://127.0.0.1:18443',api='http://127.0.0.1:18431';
const browser=await chromium.launch({headless:true,executablePath:await portable.executablePath(),args:portable.args});
let n=0;const check=(ok,label)=>{assert.ok(ok,label);console.log('PASS '+label);n++};
const calls=[];
async function context(allowed=true){
 const ctx=await browser.newContext({timezoneId:'Asia/Dhaka'});await ctx.addCookies([{name:'brandnbeauty_admin_token',value:'fixture-token',url:ui}]);await ctx.addInitScript(()=>localStorage.setItem('brandnbeauty_admin_token','fixture-token'));
 await ctx.route('**/*',async r=>{const url=r.request().url();if(url.startsWith(ui+'/')||url.startsWith('data:'))return r.continue();if(!url.startsWith(api+'/php/'))return r.abort();
 const u=new URL(url),name=u.pathname.split('/').pop();let payload;
 if(name==='get_admin_permissions.php')payload={success:true,schema_ready:true,access:{schema_ready:true,is_super_admin:allowed,permission_keys:allowed?['finance.view','finance.reconcile']:[],role_keys:allowed?['super-admin']:[],enforcement_source:'fixture',assignment_enforced:true,subject:{id:'1',email:'fixture@invalid',name:'Fixture',session_role:'admin'}}};
 else if(name==='manage_finance_close.php'){
  assert.notEqual(r.request().method(),'POST');const from=u.searchParams.get('from'),to=u.searchParams.get('to');calls.push({from,to});
  const ready=from?.startsWith('2026-11'),legacy=from?.startsWith('2026-10'),closed=from?.startsWith('2026-09'),blocked=!ready&&!legacy&&!closed;
  const checks=[{key:'missing_actual_costs',label:'Delivered or returned orders missing historical cost evidence',count:blocked?2:0,severity:'blocker'},...(legacy?[{key:'legacy_close',label:'Legacy closed snapshot is not verified; reopen and review',count:1,severity:'blocker'}]:[])];
  payload={success:true,period:{from,to,status:legacy||closed?'closed':'open',closed_at:legacy||closed?'2026-11-01':null,evidence_verified:closed},can_close:ready,blocker_count:blocked?2:legacy?1:0,checks,snapshot:{evidence_version:1,delivered_revenue:1000,direct_costs:blocked?null:230,confirmed_direct_costs:230,partial_recorded_direct_costs:0,recorded_settled_cod:900,verified_settled_cod:900,verified_posted_cod:900,advertising_spend:blocked?null:25,recorded_bdt_ad_spend:25,ledger_inflow:900,ledger_outflow:90}};
 }else payload={success:true};
 return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':ui,'access-control-allow-headers':'Authorization, X-Admin-Token, Content-Type','access-control-allow-methods':'GET, OPTIONS'},body:JSON.stringify(payload)});
 });return ctx;
}
try{
 let ctx=await context(),p=await ctx.newPage();await p.goto(ui+'/finance/close');await p.getByRole('main').getByRole('heading',{name:'Month-End Close'}).waitFor();
 const input=p.locator('input[type=month]');
 await input.fill('2026-12');await p.getByText('Resolve 2 blocking item(s) before closing.').waitFor();
 check((await p.locator('main').innerText()).includes('Awaiting evidence'),'unknown direct costs and ads show unavailable');
 check(await p.getByRole('button',{name:'Close & Protect Period'}).isDisabled(),'incomplete evidence blocks close action');
 await input.fill('2026-11');await p.getByRole('main').getByText('Ready',{exact:true}).waitFor();
 check(calls.some(x=>x.from==='2026-11-01'&&x.to==='2026-11-30'),'Dhaka timezone full calendar month boundary');
 check(await p.getByRole('button',{name:'Close & Protect Period'}).isEnabled(),'verified complete month allows close');
 await input.fill('2026-10');await p.getByText(/Legacy closed period: locked/).waitFor();
 check(await p.getByRole('button',{name:'Reopen Period',exact:true}).isEnabled(),'legacy locked period only permits explicit reopen');
 await input.fill('2026-09');await p.getByText(/Verified closed snapshot captured/).waitFor();
 check(!await p.getByRole('button',{name:'Close & Protect Period'}).count(),'verified closed snapshot cannot be closed again from UI');
 check((await p.locator('main').innerText()).includes('Verified COD Posted to Ledger'),'posted cash separate from recorded settlement');
 await ctx.close();ctx=await context(false);p=await ctx.newPage();await p.goto(ui+'/finance/close');await p.getByText('403 · Access denied',{exact:true}).waitFor();
 check((await p.locator('main').innerText()).includes('finance.view'),'denied role cannot open month close');await ctx.close();
 console.log('ALL '+n+' SYNTHETIC FINANCE CLOSE UI CHECKS PASSED');
}finally{await browser.close();}
