// Puts the health report next to the Storybook build: /report/ on the published site.
import { cpSync, mkdirSync } from 'node:fs';

mkdirSync('dist/report', { recursive: true });
cpSync('index.html', 'dist/report/index.html');
mkdirSync('dist/report/build', {recursive:true});
for (const asset of ['tokens.css','compare.js','report.js','AI-CONTRACT.md','CHANGES.md','contracts.json','tokens.json'])
  cpSync('build/'+asset, 'dist/report/build/'+asset);
import {writeCatalog} from '../automation/ai-catalog.mjs';
writeCatalog();
cpSync('shots', 'dist/report/shots', { recursive: true });
console.log('Report copied to dist/report');
