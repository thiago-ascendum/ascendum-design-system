import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const reader = read('pipeline/01b_snapshot_plugin_api.js')
  .replace(/^const SOURCE_VERSION = .*$/m, 'const SOURCE_VERSION = SOURCE_VERSION_ARG;');
const plugin = read('figma-plugin/code.template.js').replace('/*SNAPSHOT*/', reader);
assert.equal(read('figma-plugin/code.js'), plugin, 'Regenerate the Figma plugin with node figma-plugin/build.mjs');

const guide = read('build/AI-CONTRACT.md');
const example = read('stories/components/ProjectName.stories.jsx');
const css = read('stories/components/ProjectName.css');
const allowed = new Set([...guide.split('## 5.')[1].split('## 6.')[0].matchAll(/^### (.+)$/gm)].map(m => m[1]));
const used = new Set([...example.matchAll(/<([A-Z]\w*)\b/g)].map(m => m[1]));
for (const name of used) assert(allowed.has(name), 'Component outside the guide: ' + name);
for (const name of ['Button','Input','Badge']) assert(used.has(name));
const tokens = new Set([...guide.matchAll(/^\| `(--[\w-]+)`/gm)].map(m => m[1]));
for (const [, name] of css.matchAll(/var\((--[\w-]+)/g)) assert(tokens.has(name), name);
assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\d+(px|rem|em)\b|(?:rgb|hsl)a?\(/i);
console.log('Plugin matches. Example uses component names and tokens from the guide.');
