// Uses an isolated local app and mocked cloud responses; never a Gemini key.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
let warming=2,paused=false,posts=0;
const status={configured:true,enabled:true,model:'test-model',features:{courtAnalysis:true}};
try{
 await page.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.VOLLEYBOARD_API_BASE="https://volleyboard-test.example";'}));
 await page.route('https://volleyboard-test.example/api/status',r=>warming-->0?r.fulfill({status:503,body:'warming'}):r.fulfill({json:{...status,enabled:!paused}}));
 await page.route('https://volleyboard-test.example/api/chat',r=>{posts++;return r.fulfill({status:503,json:{code:'AI_BUSY',error:'目前有其他人正在使用 AI，請稍後再試。'}});});
 await page.goto(process.env.VB_BASE||'http://127.0.0.1:3000');
 await page.locator('#open-general-chat').click();
 await page.getByText(/AI 後端可能正在啟動/).waitFor();
 await page.locator('#chat-input').fill('接發怎麼分工？');await page.locator('#chat-send').click();
 assert.equal(posts,0);assert.match(await page.locator('#chat-messages').innerText(),/教材模式/);
 await page.getByText('Gemini 模式 · 可連續追問',{exact:true}).waitFor({timeout:15000});
 assert.equal(await page.locator('#offline-chat').isChecked(),false);
 await page.locator('#chat-input').fill('測試保留問題');await page.locator('#chat-send').click();
 await page.locator('#chat-messages .error').filter({hasText:'目前有其他人正在使用 AI，請稍後再試。'}).waitFor({timeout:10000});
 assert.equal(posts,1);assert.equal(await page.locator('#chat-input').inputValue(),'測試保留問題');
 await page.waitForTimeout(500);assert.equal(posts,1);
 paused=true;await page.locator('#chat-reconnect').click();await page.getByText(/網站管理者已暫停 AI/).waitFor();
 assert.equal(await page.locator('#offline-chat').isChecked(),true);
 await page.locator('#close-chat').click();warming=2;paused=false;
 await page.locator('#analysis-open').click();await page.getByText(/AI 後端可能正在啟動/).waitFor();
 await page.locator('#analysis-close').click();await page.locator('#analysis-open').click();
 await page.getByText('Gemini 已設定 · 可送出分析',{exact:true}).waitFor({timeout:15000});
 assert.equal(await page.locator('#analysis-start').isEnabled(),true);
 await page.locator('#analysis-close').click();await page.locator('#open-general-chat').click();
 await page.getByText('Gemini 模式 · 可連續追問',{exact:true}).waitFor();
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:1000});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.equal(await page.locator('#chat-reconnect').isVisible(),true);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: cloud warm-up, lesson fallback, chat reconnect, paused service, preserved questions, no repeated AI POST, analysis cancellation/reopen, 320px layout.');
}catch(error){
 console.error(JSON.stringify({posts,status:await page.locator('#chat-status').innerText(),messages:await page.locator('#chat-messages').innerText()}));throw error;
}finally{await browser.close();}
