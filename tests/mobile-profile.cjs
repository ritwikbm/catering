// Synthetic server component props, actual React markup, compiled Tailwind CSS, local Chromium.
const {chromium}=require('playwright-core'), React=require('react'), {renderToStaticMarkup}=require('react-dom/server')
const ts=require('typescript'), fs=require('node:fs'), assert=require('node:assert/strict')
const email='customerwithaverylongpersonaladdress123456789@example.invalid'
const profile={full_name:'Sample Customer',city:'Dhaka',about:'Test',preferences:{preferred_cuisines:['A'.repeat(55)]}}
const db={from:t=>new Proxy({}, {get:(x,k)=>k==='then'?resolve=>resolve({data:t==='profiles'?profile:null}):function(){return this}})}
const link=({children,...props})=>React.createElement('a',props,children)
function load(file){
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
 const ex={}
 new Function('exports','require',code)(ex,n=>n==='next/link'?{default:link}:n==='next/navigation'?{usePathname:()=>'/profile'}:n==='next/headers'?{headers:()=>({get:k=>k.endsWith('email')?email:'fixture'})}:n==='@/lib/supabase/server'?{createClient:()=>db}:n==='@/lib/active-vendor'?load('lib/active-vendor.ts'):n==='@/components/app/mobile-bottom-nav'?load('components/app/mobile-bottom-nav.tsx'):n.startsWith('@/')?{SidebarNav:()=>null,Button:'button',Badge:'span',MenuOrderBuilder:()=>null,getBusinessTypeLabel:String}:require(n))
 return ex
}
async function run(){
 const css=(await require('postcss')([require('tailwindcss')('./tailwind.config.ts')]).process(fs.readFileSync('app/globals.css','utf8'),{from:'app/globals.css'})).css
 const runtime=require('@sparticuz/chromium'); const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true})
 try{
  const page=await browser.newPage({offline:true})
  const shell=load('components/app/app-shell-chrome.tsx').AppShellChrome
  const customer=await load('app/profile/page.tsx').default()
  const vendor=await load('components/vendor/vendor-profile-view.tsx').VendorProfileView({preview:true,vendor:{id:'a',business_name:'Test Kitchen',description:'Test',status:'verified'},menuItems:[],areas:[],reviews:[],packages:[]})
  const problems=[]
  for(const role of ['customer','vendor','admin']){
    const html=renderToStaticMarkup(React.createElement(shell,{role,loggedIn:true,userName:'Example',canAdmin:role==='admin',canVendor:role==='vendor',unread:0},role==='vendor'?vendor:customer))
    for(const width of [320,375,430]){
      await page.setViewportSize({width,height:720})
      await page.setContent('<!doctype html><style>'+css+'</style>'+html)
      const result=await page.evaluate(()=>{
        const nav=document.querySelector('nav[aria-label="Main navigation"]')
        const links=[...nav.querySelectorAll('a')]
        const settings=document.querySelectorAll('a[href="/profile/settings"]')
        const bad=[...document.querySelectorAll('main p,main span, main h2')].filter(n=>n.clientWidth && n.scrollWidth>n.clientWidth+2 && getComputedStyle(n).textOverflow!=='ellipsis')
        const main=document.querySelector('main')
        return {links:links.length,settings:settings.length,clip:bad.map(n=>n.textContent.slice(0,10)),overflow:main.scrollWidth-main.clientWidth,active:nav.querySelectorAll('[aria-current=page]').length,settingsRight:settings[0]?.getBoundingClientRect().x>innerWidth/2}
      })
      if(result.clip.length||result.overflow>1||result.links!==5||result.settings!==1||!result.settingsRight||(role!=='admin'&&result.active!==1))problems.push([role,width,result])
    }
  }
  console.log(JSON.stringify(problems))
  assert.equal(problems.length,0)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message,e.stack.slice(0,300));process.exitCode=1})
