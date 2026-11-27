import {cp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const target=path.join(root,'dist');
await mkdir(target,{recursive:true});
await cp(path.join(root,'public'),target,{recursive:true});
await writeFile(path.join(target,'.nojekyll'),'');
console.log('Static site is ready in dist/. GitHub Pages uses lesson mode unless an external API is configured.');

