import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export async function capture({key, author, previous, api, read}) {
  assert.match(key, /^[a-zA-Z0-9]+$/)
  assert.equal(key, previous.meta.fileKey, 'Unexpected source file')
  assert.match(author, /^\d+(,\d+)*$/)
  const head = async () => (await api('?depth=1')).version
  const id = await head()
  assert.match(id, /^\d+$/)
  if (previous.meta.figmaVersion.id === id) return false
  const {versions} = await api('/versions?page_size=20')
  const matches = versions.filter(v => v.id === id && author.split(",").includes(v.user?.id) &&
    /^Storybook · [^\r\n\x00-\x1f]{1,105}$/u.test(v.label))
  if (!matches.length) return false
  assert.equal(matches.length, 1)
  const [version] = matches
  const snapshot = await read(version.label)
  assert.equal(snapshot.meta.fileKey, key)
  assert.equal(snapshot.meta.figmaVersion.id, id, 'Design changed before capture')
  assert.equal(await head(), id, 'Design changed during capture')
  return true
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {FIGMA_FILE_KEY:key, FIGMA_TOKEN:token, FIGMA_AUTHOR_IDS:author, RUNNER_TEMP:dir} = process.env
  assert(token, 'Missing Figma access')
  const previousPath = dir + '/previous-snapshot.json'
  const out = dir + '/figma-snapshot.json'
  const json = file => JSON.parse(fs.readFileSync(file,'utf8'))
  const ready = await capture({key, author, previous:json(previousPath),
    async api(suffix) {
      const response = await fetch('https://api.figma.com/v1/files/' + key + suffix, {
        headers:{'X-Figma-Token':token}, redirect:'error'
      })
      if (!response.ok) throw Error('Figma returned HTTP ' + response.status)
      return response.json()
    },
    read(title) {
      execFileSync('python3',['pipeline/01e_snapshot_rest.py',key,out,'--version-title',title,'--previous',previousPath],{stdio:'inherit'})
      return json(out)
    }
  })
  fs.appendFileSync(process.env.GITHUB_OUTPUT, 'ready=' + ready + '\n')
}
