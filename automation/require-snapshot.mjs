import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const {meta}=JSON.parse(fs.readFileSync('build/ds-snapshot.json','utf8'))
const version=meta.figmaVersion?.id
assert.match(version,/^\d+$/)
const file=process.env.FIGMA_FILE_JSON || path.resolve('..','rest-fixture','file-'+version+'.json')
assert(fs.existsSync(file),'Missing private same-version Figma response. Supply FIGMA_FILE_JSON to run the comparison.')
assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).version,version,'Wrong Figma version')
