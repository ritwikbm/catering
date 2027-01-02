const ts=require('typescript'),assert=require('node:assert/strict'),fs=require('node:fs')
const {createClient}=require('@supabase/supabase-js')
const mod={}
new Function('exports',ts.transpileModule(fs.readFileSync('lib/request-covers.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod)
const paths=Array.from({length:40},(_,i)=>'customer/'+i+'/example.jpg')
const requests=paths.map((path,i)=>({customer_id:'customer',id:String(i),attachment_path:JSON.stringify(['someone/else/file',path])}))
let count=0
const client=createClient('http://127.0.0.1:54321','fixture',{global:{fetch:async(url,opts)=>{
  count++
  const body=JSON.parse(opts.body)
  const payload=body.paths?body.paths.slice().reverse().map(path=>({path,signedURL:'/object/'+path,error:path===paths[8]?'denied':null})):{signedURL:'/object/test'}
  return Response.json(payload)
}}})
;(async()=>{
 await Promise.all(paths.map(p=>client.storage.from('quotation-attachments').createSignedUrl(p,600)))
 assert.equal(count,40)
 count=0
 const covers=await mod.requestCovers(client,[...requests,requests[0],{customer_id:'c',id:'r',attachment_path:'c/r/../bad'}])
 assert.equal(count,1)
 assert(covers[4].coverPhotoUrl.endsWith(paths[4]))
 assert.equal(covers[8].coverPhotoUrl,null)
 assert.equal(covers[40].coverPhotoUrl,covers[0].coverPhotoUrl)
 assert.equal(covers[41].coverPhotoUrl,null)
 console.log('PASS Supabase SDK mock transport: 40 sign calls to 1, reordered results, per-file denial, duplicates and invalid paths')
})().catch(e=>{console.error(e);process.exitCode=1})
