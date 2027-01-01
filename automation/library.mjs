import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const json = path => JSON.parse(fs.readFileSync(path,'utf8'))
const schema = json(new URL('./samples.json',import.meta.url))

function value(node,type,id) {
  if(type==='COLOR'){
    assert.equal(node.fills.length,1)
    const [paint]=node.fills
    assert.equal(paint.type,'SOLID')
    assert.equal(paint.boundVariables.color.id,id)
    const {r,g,b,a=1}=paint.color
    const alpha=a*(paint.opacity??1)
    const rgba={r,g,b,a:alpha}
    for(const x of Object.values(rgba)) assert(Number.isFinite(x)&&x>=0&&x<=1)
    return rgba
  }
  assert.equal(node.boundVariables.characters.id,id)
  assert.equal(typeof node.characters,'string')
  if(type==='STRING')return node.characters
  assert.equal(type,'FLOAT')
  assert.match(node.characters,/^-?\d+(?:\.\d+)?$/)
  const x=Number(node.characters)
  assert(Number.isFinite(x))
  return x
}

export function readSamples(previous,nodes){
  const variableCollections={},variables={},seen=new Map()
  for(const c of previous.collections){
    const modes=schema.collections[c.id]
    assert.deepEqual(modes.map(m=>m.name),c.modes)
    variableCollections[c.id]={id:c.id,name:c.name,hiddenFromPublishing:!c.published,modes,defaultModeId:modes[0].modeId}
  }
  for(const v of previous.variables){
    variables[v.id]={id:v.id,name:v.name,variableCollectionId:v.collectionId,
      resolvedType:v.type,description:v.description,scopes:v.scopes,
      codeSyntax:{WEB:v.codeSyntax},valuesByMode:{}}
  }
  for(const node of nodes){
    if(!Object.hasOwn(schema.samples,node.id))continue
    const [id,m]=schema.samples[node.id], v=variables[id], c=v.variableCollectionId
    assert.equal(node.explicitVariableModes[c],m)
    const k=id+'/'+m
    assert(!seen.has(k),'Duplicate sample')
    seen.set(k,value(node,v.resolvedType,id))
  }
  assert.equal(seen.size,Object.keys(schema.samples).length,'Incomplete samples')
  for(const v of previous.variables){
    for(const {modeId:m,name} of variableCollections[v.collectionId].modes){
      const x=seen.get(v.id+'/'+m)
      assert.notEqual(x,undefined)
      const {alias}=v.values[name]
      if(alias){
        const target=variables[alias].variableCollectionId
        const mode=target===v.collectionId?m:variableCollections[target].defaultModeId
        assert.deepEqual(x,seen.get(alias+'/'+mode),'Review alias for '+v.name+' '+name)
      }
      variables[v.id].valuesByMode[m]=alias?{type:'VARIABLE_ALIAS',id:alias}:x
    }
  }
  return {meta:{variableCollections,variables}}
}

export function fromFile(file,previous){
  const frames=file.document.children.flatMap(p=>p.children??[]).filter(n=>n.id===schema.frame)
  assert.equal(frames.length,1,'Missing release samples')
  function* visit(n){yield n;for(const child of n.children??[])yield* visit(child)}
  return readSamples(previous,visit(frames[0]))
}

export function validateEvent(event,key,file,previous){
  assert.equal(event.event_type,'figma_library_publish')
  const p=event.client_payload
  assert.equal(p.file_key,key)
  const changes=p.counts.variables
  assert.equal(changes.created,0,'Add new samples before release')
  assert.equal(changes.deleted,0,'Review deleted variables before release')
  assert.equal(changes.modified,p.modified_names.length)
  const known=new Set(previous.variables.map(v=>v.name))
  for(const name of p.modified_names)assert(known.has(name),'Review variable names')
  assert(Number.isFinite(Date.parse(p.timestamp)))
  assert(Date.parse(file.lastModified)<=Date.parse(p.timestamp),'Newer edits after publish')
  assert.match(file.version,/^\d+$/)
  const baseline=previous.meta.figmaVersion
  const saved=Date.parse(baseline?.savedAt)
  assert(baseline?.id && Number.isFinite(saved),'Missing saved Figma baseline')
  // File responses use second precision. Two distinct versions in the
  // same second have no reliable ordering, so request a separate review.
  const floor=Math.floor(saved/1000)*1000
  const observed=Date.parse(file.lastModified)
  assert(Date.parse(p.timestamp)>=floor,'Publication predates baseline')
  assert(observed>=floor && (file.version===baseline.id || observed>floor),
    'Older or ambiguous Figma version')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {FIGMA_TOKEN:token,FIGMA_FILE_KEY:key,RUNNER_TEMP:dir,GITHUB_EVENT_PATH:path}=process.env
  const previousPath=dir+'/previous-snapshot.json', previous=json(previousPath)
  assert.equal(key,previous.meta.fileKey)
  assert.match(key,/^[a-zA-Z0-9]+$/)
  assert(token)
  const audit=process.env.GITHUB_EVENT_NAME==='workflow_dispatch'
  const baseline=previous.meta.figmaVersion.id
  assert.match(baseline,/^\d+$/)
  const event=audit?null:json(path)
  const suffix=audit?'?version='+baseline:''
  const res=await fetch('https://api.figma.com/v1/files/'+key+suffix,{headers:{'X-Figma-Token':token},redirect:'error'})
  if(!res.ok)throw Error('File access failed '+res.status)
  const file=await res.json()
  if(audit)assert.equal(file.version,baseline,'Different version returned')
  else validateEvent(event,key,file,previous)
  const data=fromFile(file,previous)
  const write=(name,obj)=>fs.writeFileSync(dir+'/'+name,JSON.stringify(obj),{mode:0o600,flag:'wx'})
  write('design.json',file)
  write('observed.json',data)
  execFileSync('python3',['pipeline/01e_snapshot_rest.py',key,dir+'/figma-snapshot.json',
    '--file-json',dir+'/design.json','--variables-json',dir+'/observed.json',
    '--previous',previousPath,'--version-title',audit?'Organization audit':'Library publish '+event.client_payload.timestamp],{stdio:'inherit'})
  if(audit){
    const {designKey}=await import('./design-key.mjs')
    assert.equal(designKey(previous),designKey(json(dir+'/figma-snapshot.json')),'Audit differs from saved design')
  }
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'ready='+(!audit)+'\n')
}
