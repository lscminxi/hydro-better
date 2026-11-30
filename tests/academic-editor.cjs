const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
// Minimal structural fixture only; no account data or tokens from the supplied page.
const dom=new JSDOM(`<div class="main"><div id="academic-root" class="academic ac-refined"><div class="ac-composer"><main class="ac-card section ac-edit-main"><select class="ac-select"><option>未分类</option></select><input class="ac-edit-title" maxlength="80"><div class="ac-edit-bar"><div class="ac-segments"><button data-set="mode" data-value="split">分屏</button></div></div><div class="ac-panes"><textarea class="ac-edit-body" maxlength="30000">已有草稿</textarea><div class="ac-preview typo" hidden>preview</div></div><div class="ac-edit-foot">字数</div></main></div></div></div>`,{url:'http://10.3.44.224/articles/write',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document;
try{
w.matchMedia=()=>({matches:false,addEventListener(){}});w.ResizeObserver=class{observe(){}unobserve(){}};w.GM_xmlhttpRequest=()=>{};
w.eval(fs.readFileSync(path.join(__dirname,'../Hydro-UI-Beautifier.user.js'),'utf8'));
await new Promise(r=>setTimeout(r,500));
for(const cls of ['ac-select','ac-edit-title','ac-panes']){
 const css=w.getComputedStyle(d.querySelector('.'+cls));assert(css.borderRadius && css.borderRadius!=='0px');assert(!css.backgroundColor.includes('rgb(30, 33, 46)'));
}
const body=d.querySelector('.ac-edit-body'),preview=d.querySelector('.ac-preview');
assert.equal(body.value,'已有草稿');assert.equal(body.maxLength,30000);assert(preview.hidden);
assert.equal(w.getComputedStyle(body).backgroundColor,'rgba(0, 0, 0, 0)');
preview.hidden=false;d.querySelector('.ac-panes').classList.add('split');
assert.equal(w.getComputedStyle(preview).backgroundColor,'rgba(0, 0, 0, 0)');
assert.equal(w.getComputedStyle(d.querySelector('.ac-select')).colorScheme,'dark');
d.body.classList.add('hb170-light');assert.equal(w.getComputedStyle(d.querySelector('.ac-select')).colorScheme,'light');
body.value+=' 新内容';body.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(body.value,'已有草稿 新内容');
assert.equal(w.getComputedStyle(d.querySelector('.ac-edit-bar')).backgroundColor,'rgba(0, 0, 0, 0)');
console.log('PASS: academic composer controls/radius, shared transparent panes, hidden/mode preservation, text preservation, light/dark select');
}finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
