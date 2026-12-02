// Anonymous fixture of only the relevant IDE transition state, not supplied private HTML.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const dom=new JSDOM('<html class="page--problem_detail"><body style="overflow: hidden" class="mode--scratchpad"><div id="panel"><div class="main"><div class="section"><pre style="overflow-x:auto">code</pre></div><div class="scratchpad-container"></div></div><div class="footer hydro-compact-footer" style="display:none">Powered by Hydro</div></div></body></html>',{url:'http://10.3.44.224/p/1',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document,wait=()=>new Promise(r=>setTimeout(r,300));
try{w.matchMedia=()=>({matches:false,addEventListener(){}});w.ResizeObserver=class{observe(){}unobserve(){}};w.GM_xmlhttpRequest=()=>{};
w.eval(fs.readFileSync('Hydro-UI-Beautifier.user.js','utf8'));await wait();
assert.equal(w.getComputedStyle(d.body).overflow,'hidden');
const ide=d.querySelector('.scratchpad-container'),footer=d.querySelector('.footer');
for(let i=0;i<2;i++){
 ide.style.display='none';d.body.classList.remove('mode--scratchpad');d.body.style.overflow='scroll';footer.style.display='';await wait();
 assert(!d.body.classList.contains('hb170-scratchpad-active'));
 assert.equal(d.body.style.overflow,'scroll'); // original site's inline state is not mutated
 assert.equal(w.getComputedStyle(d.body).overflow,'auto');
 assert.equal(w.getComputedStyle(d.querySelector('pre')).overflowX,'auto');
 assert(d.querySelector('#panel').classList.contains('hb170-sticky-shell'));assert(footer.classList.contains('hb170-sticky-footer'));
 d.body.style.overflow='hidden';await wait();assert.equal(w.getComputedStyle(d.body).overflow,'hidden'); // modal lock
 ide.style.display='';d.body.classList.add('mode--scratchpad');await wait();assert.equal(w.getComputedStyle(d.body).overflow,'hidden');
}
console.log('PASS: repeated IDE enter/exit scroll→auto, inline ownership, modal/IDE hidden lock, code scrolling and footer classes');
}finally{w.close()}})().catch(e=>{console.error(e);process.exitCode=1});
