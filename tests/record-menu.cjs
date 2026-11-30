const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
const dom=new JSDOM(`<style>.autocomplete-wrapper{overflow:auto;max-height:28px}.autocomplete-dummy{display:none}.autocomplete-wrapper>input{background:#222;border-radius:0}.drop-content,#menu-nav-user{background:#111}</style><div class="main"><form id="record-filter-form" method="get"><div class="section"><div class="section__body"><input class="textbox autocomplete-dummy" name="uidOrName" value="42"><div class="autocomplete-container"><div class="autocomplete-wrapper"><input value="42"></div></div><select name="status"><option value="">所有递交</option><option value="1">Accepted</option></select><div class="record-filter-actions"><button type="submit">过滤</button></div><ul class="autocomplete-list"><li>用户</li></ul></div></div></form></div><div class="drop dropdown nav__dropdown" style="position:fixed;transform:translateX(-89px) translateY(48px);z-index:1002"><div class="drop-content"><ol id="menu-nav-user" class="menu"><li class="menu__item"><a class="menu__link" href="/home/settings">设置</a></li><li class="menu__seperator"></li></ol></div></div>`,{url:'http://10.3.44.224/record',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document;
try{
w.matchMedia=()=>({matches:false,addEventListener(){}});w.ResizeObserver=class{observe(){}unobserve(){}};w.GM_xmlhttpRequest=()=>{};
w.eval(fs.readFileSync(path.join(__dirname,'../Hydro-UI-Beautifier.user.js'),'utf8'));await new Promise(r=>setTimeout(r,500));
for(const el of [d.querySelector('.autocomplete-wrapper>input'),d.querySelector('select')]){const css=w.getComputedStyle(el);assert(css.borderRadius && css.borderRadius!=='0px');assert.notEqual(css.backgroundColor,'rgb(34, 34, 34)');assert.equal(css.colorScheme,'dark');}
for(const el of d.querySelectorAll('.autocomplete-container,.autocomplete-wrapper')){assert.equal(w.getComputedStyle(el).overflow,'visible');assert.equal(w.getComputedStyle(el).maxHeight,'none');}
assert.equal(w.getComputedStyle(d.querySelector('.autocomplete-dummy')).display,'none');assert.equal(d.querySelector('[name=uidOrName]').value,'42');assert(d.querySelector('.autocomplete-list li'));
const portal=d.querySelector('.drop'), menu=d.querySelector('#menu-nav-user');assert.equal(portal.style.position,'fixed');assert.equal(portal.style.zIndex,'1002');assert(portal.style.transform.includes('translateX(-89px)'));
assert.equal(w.getComputedStyle(menu).backgroundColor,'rgba(0, 0, 0, 0)');assert.notEqual(w.getComputedStyle(d.querySelector('.drop-content')).backgroundColor,'rgb(17, 17, 17)');
const surface=w.getComputedStyle(d.querySelector('.drop-content'));assert.equal(surface.getPropertyValue('backdrop-filter'),'blur(2.66667px)');
d.documentElement.style.setProperty('--hb-global-blur','20px');assert.equal(w.getComputedStyle(d.querySelector('.drop-content')).getPropertyValue('backdrop-filter'),'blur(2.66667px)');
let clicks=0;menu.querySelector('a').addEventListener('click',e=>{e.preventDefault();clicks++});menu.querySelector('a').click();assert.equal(clicks,1);
d.body.classList.add('hb170-light');assert.equal(w.getComputedStyle(d.querySelector('select')).colorScheme,'light');
console.log('PASS: record input/select glass/radius, hidden dummy/value/list preserved, portal positioning and link events, single surface, light select');
}finally{w.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
