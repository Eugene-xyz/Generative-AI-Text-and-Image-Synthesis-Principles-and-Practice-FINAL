import {TACTICS} from '../public/data/content.js';
import {tacticSvg} from '../public/modules/graphics.js';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'test-results','tactic-diagrams');
await mkdir(out,{recursive:true});
for(const t of TACTICS)await writeFile(path.join(out,t.id+'.svg'),tacticSvg(t));
console.log('Exported '+TACTICS.length+' standalone SVG diagrams to test-results/tactic-diagrams/.');

