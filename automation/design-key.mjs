// Compare only portable design data. Reader annotations and review-only styles
// never drive products. Keep layer, variant and mode order significant.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

function ordered(_,value){
  if(!value || typeof value!=='object' || Array.isArray(value))return value
  return Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]]))
}
export function designKey(s){
  const data={fileKey:s.meta.fileKey,schema:s.meta.schema}
  assert(data.fileKey && data.schema)
  for(const k of ['collections','variables','aliases','styles','components','layers']){
    assert(Array.isArray(s[k]),'Missing '+k)
    data[k]=k==='collections' ? [...s[k]].sort((a,b)=>a.id.localeCompare(b.id)) : s[k]
  }
  return createHash('sha256').update(JSON.stringify(data,ordered)).digest('hex')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(designKey(JSON.parse(fs.readFileSync(0,'utf8'))))
