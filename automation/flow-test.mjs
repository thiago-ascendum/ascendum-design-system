// Run from the project root after npm ci. No API calls or remote writes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {designKey} from './design-key.mjs'
import {checkBrand} from './verify-brand.mjs'
import worker from './receiver/worker.js'
import './require-snapshot.mjs'
const read=p=>JSON.parse(fs.readFileSync(p))
const baseline=read('build/ds-snapshot.json')
const {fileKey:key,figmaVersion:{id}}=baseline.meta
const raw=read(process.env.FIGMA_FILE_JSON||'../rest-fixture/file-'+id+'.json')
const map=read('automation/samples.json')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'asc-review-'))
const cwd=path.join(tmp,'preview')
console.log('Private working directory',tmp)
fs.mkdirSync(cwd)
for(const f of ['build','src','automation','pipeline','package.json','governance','.storybook','stories','shots','CHANGELOG.md','README.md','figma-plugin','scripts','index.html'])
  fs.cpSync(f,path.join(cwd,f),{recursive:true})
fs.symlinkSync(fs.realpathSync('node_modules'),path.join(cwd,'node_modules'),'dir')
const env={PATH:process.env.PATH,HOME:tmp,STORYBOOK_DISABLE_TELEMETRY:'1',RUNNER_TEMP:tmp,
  GITHUB_EVENT_NAME:'repository_dispatch',GITHUB_OUTPUT:tmp+'/outputs',GITHUB_EVENT_PATH:tmp+'/event.json',
  FIGMA_FILE_JSON:tmp+'/design.json',FIGMA_FILE_KEY:key}
if(process.env.CHROME_PATH)env.CHROME_PATH=process.env.CHROME_PATH
const run=(cmd,args,extra={})=>execFileSync(cmd,args,{cwd,env:{...env,...extra},stdio:'inherit'})
const save=(f,data)=>fs.writeFileSync(tmp+'/'+f,JSON.stringify(data),{mode:0o600,flag:'wx'})
save('previous-snapshot.json',baseline)
const [padding]=baseline.variables.filter(v=>v.codeSyntax==='var(--button-padding-h)')
assert(padding)
const [radius]=baseline.variables.filter(v=>v.codeSyntax==='var(--button-radius)')
const bad=structuredClone(baseline)
bad.variables.find(v=>v.id===radius.id).values.Mobile.value=12
assert.throws(()=>checkBrand(bad),/rounded/)
const published=new Date(Date.parse(raw.lastModified)+60000).toISOString()
const payload={event_type:'LIBRARY_PUBLISH',passcode:'test',file_key:key,
  timestamp:published,modified_variables:[{name:padding.name}]}
const messages=[]
globalThis.fetch=async(url,opts)=>{
  assert.equal(url,'https://api.github.com/repos/test/project/dispatches')
  const msg=JSON.parse(opts.body)
  assert(!Object.hasOwn(msg.client_payload,'passcode'))
  messages.push(msg)
  return new Response(null,{status:204})
}
for(let i=0;i<2;i++){
  const response=await worker.fetch(new Request('https://test.invalid/figma',{method:'POST',body:JSON.stringify(payload)}),
    {FIGMA_FILE_KEY:key,FIGMA_PASSCODE:'test',GITHUB_REPO:'test/project',GITHUB_TOKEN:'offline'})
  assert.equal(response.status,202)
}
assert.equal(messages.length,2)
assert.deepEqual(messages[0],messages[1])
save('event.json',messages[0])
let count=0
function change(n){
  if(map.samples[n.id]?.[0]===padding.id){
    n.characters=String(Number(n.characters)+4);count++
  }
  for(const child of n.children??[])change(child)
}
change(raw.document)
assert.equal(count,2)
raw.version=String(BigInt(id)+1n)
raw.lastModified=published
save('input.json',raw)
const mock="import fs from 'node:fs';globalThis.fetch=async url=>{if(url!=='https://api.figma.com/v1/files/'+process.env.FIGMA_FILE_KEY)throw Error('Unexpected URL');return new Response(fs.readFileSync(process.env.RUNNER_TEMP+'/input.json'))}"
run('node',['--import','data:text/javascript,'+encodeURIComponent(mock),'automation/library.mjs'],{FIGMA_TOKEN:'offline'})
assert.match(fs.readFileSync(env.GITHUB_OUTPUT,'utf8'),/ready=true/)
fs.copyFileSync(tmp+'/figma-snapshot.json',cwd+'/build/ds-snapshot.json')
run('npm',['run','check:sync'])
run('bash',['automation/build-review.sh'])
assert.match(fs.readFileSync(env.GITHUB_OUTPUT,'utf8'),/gate=ok/)
const updated=read(cwd+'/build/ds-snapshot.json')
assert.notEqual(designKey(updated),designKey(baseline))
assert.equal(designKey(updated),designKey(read(tmp+'/figma-snapshot.json')))
const [changed]=updated.variables.filter(v=>v.id===padding.id)
for(const mode of ['Mobile','Desktop'])assert.equal(changed.values[mode].value,padding.values[mode].value+4)
const css=p=>fs.readFileSync(p+'/build/tokens.css','utf8').split('\n').slice(1).join('\n')
assert.equal(css(cwd),css('.').replace(/--button-padding-h: (\d+)px/g,(_,v)=>'--button-padding-h: '+(Number(v)+4)+'px'))
// Exercise the actual final shell step offline, with simulated remote responses.
const workflow=fs.readFileSync('.github/workflows/figma-publish.yml','utf8')
const proposal=workflow.split('      - name: Commit and open the pull request')[1].split('        run: |\n')[1]
assert(proposal.trim().split('\n').every(line=>!line.trim()||line.startsWith('          ')||line.startsWith('set -eo')))
fs.writeFileSync(tmp+'/proposal.sh',proposal.replace(/^          /gm,''),{flag:'wx'})
const summary=tmp+'/proposal-summary'
for(const TRIAL of ['new','duplicate','merged']){
  run('bash',['automation/test-proposal.sh',tmp+'/proposal.sh'],{TRIAL,GITHUB_REPOSITORY:'test/project',GITHUB_STEP_SUMMARY:summary,GATE:'ok',WHO:'',DESCRIPTION:''})
  const log=fs.readFileSync(summary,'utf8')
  assert.equal(log.match(/^proposal$/gm)?.length,1)
  assert.equal(log.match(/^checks$/gm)?.length,1)
}
console.log('One distinct design for two events. Only button padding changed.')
run('npm',['run','build-storybook'])
run('node',['scripts/assemble.mjs'])
assert(!fs.existsSync(cwd+'/dist/report/build/ds-snapshot.json'))
assert.equal(read(cwd+'/dist/ai-components.json').version,raw.version)
run('node',['pipeline/tests/contrast.mjs'])
run('node',['automation/verify-preview.mjs',path.resolve('dist')])
console.log('PASS isolated preview. No live publication or remote changes.')
