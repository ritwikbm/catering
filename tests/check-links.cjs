const fs=require('fs'), assert=require('node:assert/strict')
const pages=fs.globSync('app/**/page.tsx').map(f=>'/'+f.split('/').slice(1,-1).filter(x=>!x.startsWith('(')).join('/'))
const missing=[]
let checked=0
for(const f of fs.globSync(['app/**/*.tsx','components/**/*.tsx'])){
 const source=fs.readFileSync(f,'utf8')
 for(const [,path] of source.matchAll(/href=\{?["`](\/[^?"`#]*)/g)){
   if(path.includes('$')||path.includes('{'))continue
   checked++
   if(!pages.includes(path))missing.push([f,path])
 }
}
console.log('literal destinations',checked,'missing',missing)
assert.equal(missing.length,0)
