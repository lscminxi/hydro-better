const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'../Hydro-UI-Beautifier.user.js'),'utf8');
const notes=fs.readFileSync(path.join(__dirname,'../release-notes.json'),'utf8');
const state=new Map();
async function run(fail=false){
 const dom=new JSDOM('<html><head></head><body><div class="main"></div></body></html>',{url:'http://10.3.44.224/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.matchMedia=()=>({matches:false,addEventListener(){}});w.ResizeObserver=class{observe(){}unobserve(){}};
 w.GM_getValue=(k,d)=>state.get(k)||d;w.GM_setValue=(k,v)=>state.set(k,v);
 w.GM_xmlhttpRequest=o=>{if(!o.url.includes('release-notes.json'))return;setTimeout(()=>{
  if(fail)o.onerror();
  else if(o.url.includes('raw.githubusercontent'))o.onerror(); // exercise API fallback and UTF-8
  else o.onload({status:200,responseText:JSON.stringify({content:Buffer.from(notes).toString('base64')})});
 },0)};
 w.eval(script);await new Promise(r=>setTimeout(r,850));return dom;
}
(async()=>{
 let dom=await run();let dialog=dom.window.document.querySelector('#hb170-release-notes');assert(dialog);assert.notEqual(dom.window.getComputedStyle(dialog).borderRadius,'0px');assert(dom.window.document.querySelector('#hb170-style').textContent.includes('backdrop-filter:blur(var(--hb-global-blur'));assert(dialog.textContent.includes('小队卡片与 IDE 加载提示适配'));assert(dialog.textContent.includes('v1.15.20'));assert.equal(state.size,0);dialog.querySelector('button').click();assert.equal(state.size,1);assert(!dialog.isConnected);dom.window.close();
 dom=await run();assert(!dom.window.document.querySelector('#hb170-release-notes'));dom.window.close();
 state.clear();dom=await run(true);assert(!dom.window.document.querySelector('#hb170-release-notes'));assert.equal(state.size,0);dom.window.close();
 console.log('PASS: API fallback/UTF-8, exact version, acknowledge, no repeat, failure retry eligibility');
})().catch(e=>{console.error(e);process.exitCode=1});
