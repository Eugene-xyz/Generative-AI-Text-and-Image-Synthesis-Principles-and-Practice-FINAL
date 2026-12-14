// Runs browser checks against an isolated ephemeral server, never a real API key.
import {spawn} from 'node:child_process';
import path from 'node:path';
import {createApp} from '../server/index.mjs';
const suites=['browser-smoke.mjs','tactics-browser.mjs','animation-browser.mjs','analysis-browser.mjs','completeness-browser.mjs','cloud-browser.mjs','lessons-browser.mjs'];
const requested=process.argv.slice(2);
if(requested.some(name=>!suites.includes(name)))throw Error('Unknown browser test suite.');
const server=createApp({apiKey:'',rateLimit:1000});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try {
 for(const name of requested.length?requested:suites){
  console.log('\nRunning '+name);
  const code=await new Promise((resolve,reject)=>{
   const child=spawn(process.execPath,[path.join(import.meta.dirname,name)],{stdio:'inherit',env:{...process.env,VB_BASE:'http://127.0.0.1:'+server.address().port},windowsHide:true});
   child.on('error',reject);child.on('exit',resolve);
  });
  if(code!==0){process.exitCode=code||1;break;}
 }
} finally {await new Promise(r=>{server.close(r);server.closeAllConnections();});}
