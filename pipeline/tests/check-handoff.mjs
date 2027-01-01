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

// A partial REST comparison is useful evidence but cannot become the release input.
const expectedModes = new Map([
  ['Dimension', ['Desktop','Mobile']], ['Primitives', ['Value']],
  ['Semantic', ['Light','Dark']], ['Component', ['Desktop','Mobile']],
  ['Context', ['Default','Inverted']], ['Accessibility', ['Default','Text 200%']]
]);
function verifySnapshot(snapshot) {
  const { meta, layers, components, collections, variables, aliases } = snapshot;
  assert(meta.figmaVersion?.id && meta.figmaVersion.status === 'saved', 'Missing saved version');
  assert.equal(meta.nodes, layers.length, 'Incomplete layer list');
  assert.equal(meta.aliasCount, aliases.length, 'Incomplete alias list');
  const byId = new Map(layers.map(n => [n.id, n]));
  assert.equal(byId.size, layers.length, 'Duplicate layer id');
  const pages = new Set(layers.map(n => n.page));
  for (const section of ['01 · Getting Started','02 · Changelog','04 · Foundations','09 · Patterns','10 · Templates & Presentation Layouts']) {
    assert([...pages].some(p => p.endsWith(section)), 'Missing design section ' + section);
  }
  const masters = new Map(components.map(c => [c.name,c]));
  for (const component of components) {
    assert(byId.has(component.id), 'Missing master ' + component.name);
    if (component.set) assert(component.variants.length > 0, 'Empty component set');
  }
  for (const name of used) assert(masters.has(name), 'Missing component ' + name);
  assert.equal(new Set(collections.map(c => c.name)).size, expectedModes.size);
  for (const c of collections) assert.deepEqual(c.modes, expectedModes.get(c.name), 'Unexpected mode in ' + c.name);
  const ids = new Set(variables.map(v => v.id));
  for (const v of variables) {
    const modes = expectedModes.get(v.collection);
    assert(modes, 'Unknown collection ' + v.collection);
    assert.deepEqual(Object.keys(v.values).sort(), [...modes].sort(), 'Missing or unknown mode in ' + v.name);
    for (const entry of Object.values(v.values)) {
      if (entry.alias) assert(ids.has(entry.alias), 'Missing alias target');
      else assert(entry.value != null, 'Missing value in ' + v.name);
    }
  }
  for (const n of layers) for (const id of n.vars) assert(ids.has(id), 'Unknown variable in ' + n.name);
}
const data = JSON.parse(read('build/ds-snapshot.json'));
verifySnapshot(data);
assert.throws(() => verifySnapshot({...data, layers: data.layers.slice(1)}), /Incomplete layer list/);
const changed = data.collections.map(c => ({...c, modes: [...c.modes, 'Unexpected']}));
assert.throws(() => verifySnapshot({...data, collections: changed}), /Unexpected mode/);
console.log('Snapshot accepted. Missing layers and unknown modes rejected.');
