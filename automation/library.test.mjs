import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {validateEvent,fromFile,readSamples} from './library.mjs'
const previous=JSON.parse(fs.readFileSync('build/ds-snapshot.json'))
previous.meta.figmaVersion={id:'122',savedAt:'2027-01-01T11:55:00.100Z'}
const schema=JSON.parse(fs.readFileSync('automation/samples.json'))
const key=previous.meta.fileKey
const file={version:'123',lastModified:'2027-01-01T12:00:00Z'}
const event={event_type:'figma_library_publish',client_payload:{file_key:key,timestamp:file.lastModified,
  counts:{variables:{created:0,modified:1,deleted:0}},modified_names:[previous.variables[0].name]}}
test('publish of tracked variables',()=>validateEvent(event,key,file,previous))
for(const lastModified of ['2027-01-01T11:54:59Z','2027-01-01T11:55:00Z']){
  test('reject stale or ambiguous '+lastModified,()=>assert.throws(
    ()=>validateEvent(event,key,{...file,lastModified},previous),/Older or ambiguous/))
}
test('same version rounded to seconds',()=>validateEvent(event,key,
  {...file,version:'122',lastModified:'2027-01-01T11:55:00Z'},previous))
test('missing baseline',()=>assert.throws(()=>validateEvent(event,key,file,
  {...previous,meta:{}}),/Missing saved/))
for(const change of [{file_key:'another'},{timestamp:'bad'},{timestamp:'2026-12-01T01:00:00Z'},
  {modified_names:['unknown']},{counts:{variables:{created:1}}},{counts:{variables:{created:0,deleted:1}}}]){
  test(JSON.stringify(change),()=>assert.throws(()=>validateEvent({...event,client_payload:{...event.client_payload,...change}},key,file,previous)))
}
const nodes=Object.entries(schema.samples).map(([id,[vid,m]])=>{
  const v=previous.variables.find(v=>v.id===vid)
  return {id,explicitVariableModes:{[v.collectionId]:m},characters:v.type==='STRING'?'True':'2.5',
    boundVariables:{characters:{id:vid}},fills:[{type:'SOLID',color:{r:1,g:0,b:0,a:0.5},boundVariables:{color:{id:vid}}}]}
})
test('all modes and aliases, including alpha',()=>{
  const {meta}=fromFile({document:{children:[{children:[{id:schema.frame,children:nodes}]}]}},previous)
  assert.equal(Object.keys(meta.variables).length,previous.variables.length)
  assert.equal(Object.values(meta.variables).flatMap(v=>Object.values(v.valuesByMode)).length,nodes.length)
  assert(Object.values(meta.variables).some(v=>Object.values(v.valuesByMode).some(x=>x?.a===0.5)))
  assert(Object.values(meta.variables).some(v=>Object.values(v.valuesByMode).some(x=>x?.type==='VARIABLE_ALIAS')))
})
test('missing mode',()=>assert.throws(()=>readSamples(previous,nodes.slice(1))))
test('duplicate sample',()=>assert.throws(()=>readSamples(previous,[...nodes,nodes[0]])))
test('lost binding',()=>assert.throws(()=>readSamples(previous,[{...nodes[0],boundVariables:{}},...nodes.slice(1)])))
test('mode changed',()=>assert.throws(()=>readSamples(previous,[{...nodes[0],explicitVariableModes:{}},...nodes.slice(1)])))
test('alias changed',()=>{
  const copy=structuredClone(nodes)
  const v=previous.variables.find(v=>v.type==='FLOAT'&&Object.values(v.values).every(x=>x.alias))
  copy.find(n=>schema.samples[n.id][0]===v.id).characters='9'
  assert.throws(()=>readSamples(previous,copy),/alias/)
})

import {designKey} from './design-key.mjs'
import {checkBrand} from './verify-brand.mjs'
test('duplicate readers match while design edits still count',()=>{
  const copy=structuredClone(previous)
  copy.meta.restInferred=['Example']
  delete copy.reviewStyles
  copy.collections.reverse()
  assert.equal(designKey(previous),designKey(copy))
  copy.components[0].description+='!'
  assert.notEqual(designKey(previous),designKey(copy))
})
test('sample extraction preserves collection visibility',()=>{
  const {meta}=readSamples(previous,nodes)
  for(const c of previous.collections)
    assert.equal(meta.variableCollections[c.id].hiddenFromPublishing,!c.published)
})
test('square corners are required on both breakpoints',()=>{
  checkBrand(previous)
  const copy=structuredClone(previous)
  copy.variables.find(v=>v.codeSyntax==='var(--button-radius)').values.Mobile.value=12
  assert.throws(()=>checkBrand(copy),/rounded/)
})
