#!/usr/bin/env bash
set -euo pipefail
export NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=local-placeholder
log=$(mktemp)
node_modules/.bin/next dev -H 127.0.0.1 -p 38731 >"$log" 2>&1 & pid=$!
trap 'kill "$pid" 2>/dev/null || true; tail -6 "$log"; rm -f "$log"' EXIT
for i in {1..60}; do grep -q 'Ready in' "$log" && break; kill -0 "$pid"; sleep 1; done
node <<'JS'
const assert=require('node:assert/strict')
;(async()=>{
for(const path of ['register','vendor/register','profile','profile/edit','vendor/onboarding','vendor/register/rfqs','vendor/profile-builder','dashboard','admin/verifications','admin/registrations.ts']){
 const times=[]
 for(let i=0;i<6;i++){
  const start=performance.now(),res=await fetch('http://127.0.0.1:38731/'+path,{redirect:'manual'})
  const body=await res.text()
  times.push(Math.round(performance.now()-start))
  if(['register','vendor/register'].includes(path)){
   assert.equal(res.status,200);assert(body.includes(path==='register'?'href="/vendor/register"':'Register Your Business'))
  }else{
   assert.equal(res.status,307);assert.equal(new URL(res.headers.get('location'),res.url).pathname,'/login')
  }
 }
 console.log(path,'first ms',times.shift(),'warm median ms',times.sort((a,b)=>a-b)[2])
}
})().catch(e=>{console.error(e);process.exitCode=1})
JS
