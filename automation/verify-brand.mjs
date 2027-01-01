import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
export function checkBrand(snapshot){
  const corners=snapshot.variables.filter(v=>v.codeSyntax==='var(--button-radius)')
  assert.equal(corners.length,1,'Missing or duplicate button radius')
  const [radius]=corners
  for(const mode of ['Desktop','Mobile'])
    assert.equal(radius.values[mode]?.value,0,'Brand review required for rounded buttons')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  checkBrand(JSON.parse(fs.readFileSync('build/ds-snapshot.json')))
