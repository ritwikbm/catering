const requireFromApp = require('module').createRequire(process.cwd()+'/package.json')
const ts=requireFromApp('typescript'), assert=require('node:assert/strict')
const fs=require('fs')
let fixtures={},calls=[],writes=[]
const db={
 auth:{getUser:async()=>({data:{user:{id:'me'}}})},
 rpc:async(n,p)=>{calls.push([n,p]);return fixtures[n]??{data:[]}},
 storage:{from:()=>({createSignedUrl:async()=>fixtures.signed??{error:true},upload:async()=>({}),getPublicUrl:p=>({data:{publicUrl:p}})})},
 from(n){
  calls.push([n]);let update=false
  const q={then(resolve){resolve(fixtures[update?'update':n]??{data:[]})},
  update(p){writes.push(p);update=true;return q}}
  for(const op of ['limit','select','order','eq','maybeSingle','delete','insert','not'])q[op]=(...args)=>{calls.push([op,...args]);return q}
  return q
 }}
function load(path){
 const f=fs.readFileSync(path,'utf8')
 const out=ts.transpileModule(f,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText
 const ex={}
 new Function('exports','require',out)(ex,n=>['@/lib/quotation-validity','@/lib/active-vendor','@/lib/verification-documents'].includes(n)?load(n.slice(2)+'.ts'):n==='react/jsx-runtime'?requireFromApp(n):new Proxy({
 createClient:()=>db,redirect:p=>{throw Error(p)},revalidatePath:()=>{},headers:()=>({get:()=> 'me'}),getBusinessTypeLabel:x=>x,formatBDT:String},{get:(t,k)=>t[k]??String(k)}))
 return ex
}
const page=(p,filter)=>load('app/'+p+'/page.tsx').default({searchParams:{filter},params:{slug:'a'}}).then(x=>JSON.stringify(x))
const vendor={id:'a',business_name:'Sample Kitchen',status:'draft',gallery_urls:['photo']}
const admin='(admin)/admin/',vendorPath='(vendor)/vendor/'
const form=(values)=>{let fd=new FormData();for(let [k,v] of Object.entries(values))fd.set(k,v);return fd}
;(async()=>{
fixtures={is_admin:{data:true},vendors:{data:Array.from({length:41},(_,i)=>({...vendor,id:String(i),business_name:'Kitchen-'+i}))}}
let html=await page(admin+'registrations.ts','vendors')
assert.match(html,/registrations\.ts\?filter=vendors/);assert.match(html,/Kitchen-40/)
fixtures.admin_list_vendors={error:{code:'PGRST202'}}
assert.match(await page(admin+'verifications','draft'),/Could not load vendor applications/)
fixtures.admin_list_vendors={error:{code:'42501'}};calls=[]
assert.match(await page(admin+'verifications'),/Could not load vendor applications/)
assert(!calls.some(([n])=>n==='vendors'))
fixtures.admin_list_vendors={data:[vendor,{...vendor,id:'b',status:'submitted',business_name:'Pending Kitchen'}]}
assert.match(await page(admin+'verifications','draft'),/Request Completion/)
assert.match(await page(admin+'verifications','pending'),/Pending Kitchen/)
const settings=load('lib/actions/admin-settings.ts').saveSettingsAction
fixtures.admin_upsert_setting={data:true}
const data={support_email:'fixture@example.invalid',min_notice_hours:'24'}
for(const enabled of [true,false]){
  await settings(form(enabled?{...data,allow_public_requests:'on',maintenance_mode:'on'}:data))
  assert.deepEqual(calls.slice(-2).map(c=>c[1].p_value),[String(enabled),String(enabled)])
}
fixtures.admin_upsert_setting={data:false}
await assert.rejects(settings(form(data)),/Could not save/)
fixtures.is_admin={data:false}
await assert.rejects(settings(form(data)),/Unauthorized/)
fixtures.is_admin={data:true}
console.log('PASS boolean settings on/off, rejected save and non-admin')
const verify=load('lib/actions/admin-verification.ts').updateVendorVerificationAction
fixtures.admin_set_vendor_status={data:true}
for(const partial of [{error:{code:'503'}},{data:[],count:1},{data:[{id:'d',vendor_id:'a'}],count:1},{data:[{id:'d',vendor_id:'a',file_path:'a/doc'}],count:1}]){
  fixtures.vendor_documents=partial
  calls=[]
  assert.match(await page(admin+'verifications','draft'),/"disabled":true/)
  await assert.rejects(verify(form({vendor_id:'a',action:'approve'})),/load all verification/)
  assert(!calls.some(([n])=>n==='admin_set_vendor_status'))
}
fixtures.signed={data:{signedUrl:'https://fixture.invalid/doc'}}
for(const path of ['b/document.pdf','a/../b/doc','a/%2e%2e','https://fixture.invalid/file']){
  fixtures.vendor_documents={data:[{id:'d',vendor_id:'a',file_path:path}],count:1}
  await assert.rejects(verify(form({vendor_id:'a',action:'approve'})),/load all verification/)
}
fixtures.vendor_documents={data:[{id:'d',vendor_id:'a',file_path:'a/doc.pdf'}],count:1}
await verify(form({vendor_id:'a',action:'approve'}))
assert.equal(calls.at(-1)[1].p_status,'verified')
fixtures.vendor_documents={data:[],count:0}
await verify(form({vendor_id:'a',action:'approve'}))
assert.equal(calls.at(-1)[1].p_status,'verified')
fixtures.is_admin={data:false}
await assert.rejects(verify(form({vendor_id:'a',action:'approve'})),/Unauthorized/)
await assert.rejects(page(admin+'verifications'),/dashboard/)
console.log('PASS admin tabs, row 41, missing RPC, denied RPC, draft, submitted, approval, non-admin')
fixtures={get_my_vendor_profile:{error:{code:'503'}},vendor_members:{data:{vendor_id:'a',role:'owner'}}};calls=[]
assert.match(await page(vendorPath+'onboarding'),/Could not load your business/)
assert(!calls.some(([n])=>n==='ensure_my_vendor'))
const submit=load('lib/actions/vendor-onboarding.ts').submitVendorVerificationAction
fixtures.submit_vendor_verification={data:false}
await assert.rejects(submit(),/Submission\+failed/)
fixtures.submit_vendor_verification={data:true}
await assert.rejects(submit(),/submitted=1/)
assert.deepEqual(calls.filter(([n])=>n==='order').slice(-2).map(([,key,opt])=>[key,opt.ascending]),[['created_at',false],['vendor_id',true]])
fixtures.vendor_members.data.role='manager'
calls=[]
await assert.rejects(submit(),/Only.the.owner/)
assert(!calls.some(([n])=>n==='submit_vendor_verification'||n==='ensure_my_vendor'))
fixtures.vendor_members.data.role='owner'
console.log('PASS failed read, no draft creation, owner predicate, false and true submission')
fixtures.get_my_vendor_profile={data:[{id:'b'},vendor]};fixtures.menu_items={error:{code:'503'}};fixtures.reviews={error:{code:'503'}}
const view=JSON.parse(await page('profile')).props
assert.equal(view.vendor.id,'a');assert(view.menuUnavailable&&view.reviewsUnavailable)
const render=load('components/vendor/vendor-profile-view.tsx').VendorProfileView
html=JSON.stringify(await render(view))
assert.match(html,/Could not load the menu/);assert.match(html,/Could not load reviews/);assert.match(html,/"src":"photo"/)
fixtures.vendor_service_areas={error:{code:'503'}}
assert.match(await page(vendorPath+'profile-builder'),/Could not load your service areas/)
fixtures.vendors={data:{...vendor,status:'verified'}}
await page('caterers/[slug]')
assert(calls.some(([n,k,v])=>n==='eq'&&k==='status'&&v==='verified'))
assert(calls.some(([n,k])=>n==='select'&&k.includes('status, business_name')))
console.log('PASS matching business, menu/review errors, portfolio, area failure, verified public read')
fixtures.profiles={data:{id:'me',customer_type:'individual',avatar_url:'old',cover_url:'old'}}
fixtures.update={data:null}
const customer=load('lib/actions/customer-profile.ts').updateCustomerProfileAction
const fd=form({full_name:'Test',city:'Dhaka',about:'Bio',remove_cover:'on',avatar:new File(['img'],'a.png',{type:'image/png'})})
await assert.rejects(customer(fd),/No\+profile/)
assert.equal(writes.at(-1).city,'Dhaka');assert.equal(writes.at(-1).about,'Bio');assert.equal(writes.at(-1).cover_url,null);assert.match(writes.at(-1).avatar_url,/me\/avatar/)
const save=load('lib/actions/vendor-profile.ts').updateVendorProfileAction
calls=[]
await assert.rejects(save(form({business_name:'Demo'})),/No\+profile/)
assert(!calls.some(([n])=>n==='delete'))
fixtures.update={data:{id:'me'}}
await assert.rejects(customer(fd),/saved=1/)
console.log('PASS customer about, city, avatar and cover, confirmed save, zero-row customer/vendor updates and no area deletion')
const onboard=load('lib/actions/vendor-onboarding.ts').saveVendorOnboardingAction
const base={business_name:'Demo',business_type:'restaurant',city:' ',district:''}
fixtures.vendors={data:vendor}
for(const key of ['min_order_quantity','lead_time_hours','years_experience']){
  for(const value of ['-1','0.5','2147483648','abc','1e3']){
    const before=writes.length
    await assert.rejects(onboard(form({...base,[key]:value})),/Enter[+]whole/)
    assert.equal(writes.length,before)
  }
}
await assert.rejects(onboard(form({...base,min_order_quantity:' '})),/saved=1/)
let patch=writes.at(-1)
assert.equal(patch.city,'')
assert.equal(patch.district,'')
assert(!('min_order_quantity' in patch || 'lead_time_hours' in patch))
const verified={...vendor,status:'verified',city:'Sylhet',district:'Sylhet',business_type:'restaurant'}
fixtures.vendors={data:verified}
fixtures.get_my_vendor_profile={data:[verified]}
await assert.rejects(onboard(form({...base,min_order_quantity:'0',lead_time_hours:'12',years_experience:'0'})),/saved=1/)
patch=writes.at(-1)
assert.deepEqual([patch.min_order_quantity,patch.lead_time_hours,patch.years_experience],[0,12,0])
assert(!('city' in patch || 'district' in patch))
await assert.rejects(save(form({...base,years_experience:'1.5'})),/Enter[+]whole/)
fixtures.vendor_service_areas={data:[]}
await assert.rejects(save(form({...base,city:' Khulna ',years_experience:'0'})),/saved=1/)
patch=writes.at(-1)
assert.equal(patch.city,'Khulna')
assert.equal(patch.years_experience,0)
assert(!('district' in patch))
console.log('PASS draft blanks, omitted defaults, zero, invalid integers and verified edits')
const validity=load('lib/quotation-validity.ts')
assert.equal(validity.marketDate(new Date('2027-01-01T17:59:59Z')),'2027-01-01')
assert.equal(validity.marketDate(new Date('2027-01-01T18:00:00Z')),'2027-01-02')
assert(!validity.expiredOffer(null,'2027-01-01'))
assert(!validity.expiredOffer('2027-01-01','2027-01-01'))
assert(validity.expiredOffer('2026-12-31','2027-01-01'))
fixtures.quotation_requests={data:{id:'r',event_id:'e',is_public:true,status:'open'}}
for(const [events,items] of [[{error:{}},{data:[]}],[{data:null},{data:[]}],[{data:{procurement_structure:'item_wise'}},{error:{}}],[{data:{procurement_structure:'item_wise'}},{data:[]}]]){
  fixtures.events=events
  fixtures.event_items=items
  for(const path of ['(customer)/dashboard/requests/[id]',vendorPath+'rfqs/[id]']){
    const view=await page(path)
    assert.match(view,/Could not load all event/)
    assert.doesNotMatch(view,/Accept & Create Order|Submit Quotation/)
  }
}
console.log('PASS scoped document paths, Dhaka date boundary, missing events and failed item reads on both sides')
})().catch(e=>{console.error(String(e).slice(0,350),e.stack.split('\n').filter(x=>x.includes(' at ')).slice(0,3));process.exitCode=1})
