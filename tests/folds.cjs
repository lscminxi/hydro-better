const { JSDOM } = require('jsdom');
const fs = require('node:fs'), assert = require('node:assert/strict');
const html = `<div class="main"><div class="typo" id="article">
<details class="ac-fold ac-fold-info" open><summary>原生折叠</summary><div class="ac-fold-body"><button>原生按钮</button></div></details><p>::::info[标题 <span class="katex">x²</span>]{open}</p>
<p>正文 <strong>加粗</strong></p><p>:::success[]</p><p>嵌套</p><p>:::</p><p>::::</p>
<p>:::warning<br>警告内容<br>:::</p><p>:::error[错误]\n错误内容\n:::</p>
<pre><code>:::info[代码示例]\n内容\n:::</code></pre>
<p>:::info[没有结束]</p><p>保留</p>
<div class="code-toolbar"><pre><code>123</code></pre><div class="toolbar"><div class="toolbar-item"><a href="javascript:;">Copy</a></div></div></div>
</div></div><div class="scratchpad-container" style="display:block"><div class="monaco-editor vs"><div class="sticky-widget"><div class="sticky-line-content"><span class="mtk6">return</span></div></div><div class="minimap"><canvas></canvas></div></div></div>`;
(async()=>{
const dom = new JSDOM(html,{url:'http://10.3.44.224/blog/1',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window, d=w.document;
try {
w.matchMedia=()=>({matches:false,addEventListener(){}}); w.ResizeObserver=class{observe(){}unobserve(){}}; w.GM_xmlhttpRequest=()=>{};
w.eval(fs.readFileSync(require('node:path').join(__dirname,'../Hydro-UI-Beautifier.user.js'),'utf8'));
const wait=()=>new Promise(r=>setTimeout(r,600)); await wait();
const nativeFold=d.querySelector('details.ac-fold'); assert(nativeFold.open); assert.notEqual(w.getComputedStyle(nativeFold).borderRadius,'0px'); assert.equal(w.getComputedStyle(nativeFold.querySelector('summary')).backgroundColor,'rgba(0, 0, 0, 0)'); nativeFold.open=false;
assert.equal(d.querySelectorAll('details.hb170-fold').length,4);
const info=d.querySelector('details[data-kind=info]'); assert(info.open); assert(info.querySelector('summary .katex')); assert(info.querySelector('strong')); assert(info.querySelector('details[data-kind=success]'));
assert.equal(d.querySelector('details[data-kind=warning] summary').textContent,'警告');
assert(d.querySelector('#article').textContent.includes(':::info[没有结束]'));
assert(d.querySelector('pre code').textContent.includes(':::info[代码示例]'));
info.open=false; d.dispatchEvent(new w.Event('pjax:complete')); await wait(); assert(!info.open); assert(!nativeFold.open); assert.equal(d.querySelectorAll('.hb170-fold').length,4);
const fresh=d.createElement('p'); fresh.textContent=':::info[新增]\n动态正文\n:::'; d.querySelector('#article').append(fresh); await wait(); assert.equal(d.querySelectorAll('.hb170-fold').length,5);
assert.notEqual(w.getComputedStyle(d.querySelector('.toolbar-item a')).borderRadius,'0px');
assert.notEqual(w.getComputedStyle(d.querySelector('.sticky-widget')).backgroundColor,'rgb(255, 255, 255)');
assert.equal(w.getComputedStyle(d.querySelector('canvas')).mixBlendMode,'normal');
d.querySelector('.monaco-editor').className='monaco-editor vs-dark'; assert.equal(w.getComputedStyle(d.querySelector('canvas')).mixBlendMode,'normal');
// Mimic the site decorations and the reported inline right:50% positioning.
const toolbar=d.querySelector('.toolbar'), item=d.querySelector('.toolbar-item');
assert.equal(w.getComputedStyle(toolbar).backgroundColor,'rgba(0, 0, 0, 0)');
assert.equal(w.getComputedStyle(item).boxShadow,'none');
let copied=0; const copy=item.querySelector('a'); copy.addEventListener('click',e=>{e.preventDefault();copied++}); copy.click(); assert.equal(copied,1);
const sticky=d.querySelector('.sticky-widget'); sticky.style.right='50%';
assert.equal(w.getComputedStyle(sticky).left,'0px');
assert.equal(w.getComputedStyle(sticky).right,'auto');
assert.equal(w.getComputedStyle(sticky).backdropFilter,'none');
assert.equal(w.getComputedStyle(sticky).backgroundColor,'rgba(0, 0, 0, 0)');
const canvas=d.querySelector('canvas');
assert.equal(w.getComputedStyle(canvas).filter,'none');
console.log('PASS: fold types/nesting/open/math/code exclusion/unmatched/dynamic/idempotence; Copy radius; sticky/minimap styles');
} finally {w.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
