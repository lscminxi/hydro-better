const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
const dom=new JSDOM(`<div class="main"><div class="md-editor"><div class="md-editor-content"><div class="md-editor-preview-wrapper"><div class="md-editor-preview">preview</div></div></div></div><div class="scratchpad-container"><div class="monaco-editor vs" style="width:661px;--vscode-editor-background:#fffffe"><div class="overflow-guard"><div class="margin" style="top:-500px"></div><div class="editor-scrollable"></div><div class="sticky-widget" style="height:38px"></div><div class="minimap" style="left:579px"><canvas width="2" height="1"></canvas><canvas class="minimap-decorations-layer"></canvas><div class="minimap-slider"></div></div></div></div></div></div>`,{url:'http://10.3.44.224/p/1',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document;let result,fail=false,reads=0;
try{
w.matchMedia=()=>({matches:false,addEventListener(){}});w.ResizeObserver=class{observe(){}unobserve(){}};w.GM_xmlhttpRequest=()=>{};
w.HTMLCanvasElement.prototype.getContext=function(){return {clearRect(){},drawImage(){if(fail)throw Error('tainted')},getImageData(){reads++;return {data:new Uint8ClampedArray([255,255,254,255,0,0,255,255])}},putImageData(p){result=p.data}}};
w.eval(fs.readFileSync(path.join(__dirname,'../Hydro-UI-Beautifier.user.js'),'utf8'));
const wait=()=>new Promise(r=>setTimeout(r,850));await wait();
const editor=d.querySelector('.monaco-editor'),source=d.querySelector('.minimap>canvas');
assert.equal(editor.style.getPropertyValue('--hb170-sticky-cut'),'38px');assert.equal(editor.style.getPropertyValue('--hb170-margin-top'),'-500px');assert.equal(editor.style.getPropertyValue('--hb170-minimap-cut'),'82px');
assert.equal(result[3],0);assert(result[7]>240);assert(source.classList.contains('hb170-minimap-source'));assert(d.querySelector('.hb170-minimap-clear'));assert(d.querySelector('.minimap-decorations-layer'));
d.querySelector('.sticky-widget').style.height='57px';await wait();assert.equal(editor.style.getPropertyValue('--hb170-sticky-cut'),'57px');
const before=reads;
for(let i=0;i<8;i++){
 d.querySelector('.overflow-guard>.margin').style.top=(-500-i)+'px';
 d.querySelector('.editor-scrollable').dispatchEvent(new w.Event('scroll'));
 await new Promise(r=>setTimeout(r,100));
 assert.equal(reads,before,'active scrolling must not process pixels');
}
await wait();assert.equal(reads,before+1,'scroll burst coalesces to one paint');
await new Promise(r=>setTimeout(r,1800));assert.equal(reads,before+1,'idle must not repeatedly read canvas');
fail=true;d.querySelector('.editor-scrollable').dispatchEvent(new w.Event('scroll'));await wait();assert(!source.classList.contains('hb170-minimap-source'));assert(!d.querySelector('.hb170-minimap-clear'));
d.querySelector('.scratchpad-container').style.display='none';await new Promise(r=>setTimeout(r,1800));
assert.equal(w.getComputedStyle(d.querySelector('.md-editor-preview')).backgroundColor,'rgba(0, 0, 0, 0)');
console.log('PASS: sticky cut tracks height/margin; minimap avoids code overlap, clears background/keeps blue, read failure restores source; preview transparent');
}finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
