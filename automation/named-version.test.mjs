import test from 'node:test'
import assert from 'node:assert/strict'
import {capture} from './named-version.mjs'
const snap = id => ({meta:{fileKey:'abc',figmaVersion:{id}}})
function run({author='10',after='12',during='12',before='11',label='Storybook · Avatar',denied=false}={}) {
  let calls=0
  return capture({key:'abc',author:'10,30',previous:snap(before),
    api:s => s.startsWith('?') ? {version:calls++ ? after : '12'} :
      {versions:[{id:'12', user:{id:author},label}]},
    read:() => {if (denied) throw Error('403')
      return snap(during)}
  })
}
test('accept one stable named version',async()=>assert.equal(await run(),true))
for (const args of [{author:'20'},{before:'12'},{label:null},{label:'draft'},{label:'Storybook · x\ny'}])
  test('skip '+JSON.stringify(args),async()=>assert.equal(await run({...args,denied:true}),false))
for (const args of [{after:'13'},{during:'13'},{denied:true}])
  test('block '+JSON.stringify(args),async()=>assert.rejects(run(args),/changed|403/))
test('accept another authorized team member',async()=>assert.equal(await run({author:'30'}),true))
