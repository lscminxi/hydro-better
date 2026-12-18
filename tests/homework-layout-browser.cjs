// npm install --prefix /tmp/hb-browser @sparticuz/chromium playwright-core
// NODE_PATH=/tmp/hb-browser/node_modules node tests/homework-layout-browser.cjs
const {chromium:pw}=require('playwright-core'),chromium=require('@sparticuz/chromium').default,fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
(async()=>{
 const libdir=fs.mkdtempSync(path.join(os.tmpdir(),'hb-browser-libs-'));
 const archive=path.join(path.dirname(require.resolve('@sparticuz/chromium')),'..','bin','al2023.tar.br');
 execFileSync('tar',['-xf','-','-C',libdir],{input:zlib.brotliDecompressSync(fs.readFileSync(archive))});
 const browser=await pw.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true,env:{...process.env,LD_LIBRARY_PATH:path.join(libdir,'lib')+':'+(process.env.LD_LIBRARY_PATH||'')}});
 try{
  const page=await browser.newPage({viewport:{width:1400,height:900}});
  await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:`<!doctype html><html class="hasjs page--homework_main" data-page="homework_main"><head><style>
    body{margin:0}.main{width:960px;max-width:100%;margin:auto}.row:before,.row:after{content:' ';display:table}.row:after{clear:both}.columns{float:left;width:100%;box-sizing:border-box;padding:0 15px}.medium-9{width:75%}.medium-3{width:25%}.section{min-height:50px;margin-bottom:16px}.section__header,.section__body{padding:16px}.hasjs .section{opacity:0;transform:translateY(30px)}.hasjs .section.visible{opacity:1;transform:none}
  </style></head><body><div id="panel"><main class="main"><div class="row"><div class="columns"><div class="section visible"><div class="section__header"><form name="filter-form"></form></div><div class="section__body"><ol class="homework__list"></ol></div></div></div></div></main><footer class="footer">Powered by Hydro</footer></div></body></html>`}));
  await page.addInitScript(()=>{window.GM_xmlhttpRequest=o=>{if(!o.url.startsWith('https://api.github.com/repos/lscminxi/hydro-better'))return;let data=o.url.includes('/contents/')?{path:'homework/assignments.json',encoding:'base64',content:btoa(JSON.stringify({assignments:[{title:'Test',description:'Description',problems:[{id:'P1000',title:'Question'}]}]}))}:{full_name:'lscminxi/hydro-better',owner:{login:'lscminxi'}};setTimeout(()=>o.onload({status:200,responseText:JSON.stringify(data)}),0)};});
  await page.goto('http://10.3.44.224/homework');await page.addScriptTag({content:fs.readFileSync('Hydro-UI-Beautifier.user.js','utf8')});await page.locator('#hb170-homework-custom button').click();
  async function boxes(){return page.evaluate(()=>{const d=document.querySelector('#hb170-homework-detail'),m=d.querySelector('.medium-9'),s=d.querySelector('.medium-3'),a=m.querySelectorAll('.section');const rect=e=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};return {main:rect(m),side:rect(s),intro:rect(a[0]),problems:rect(a[1]),display:getComputedStyle(d.querySelector('.hb170-shared-homework-detail')).display}})}
  const desktop=await boxes();assert.equal(desktop.display,'grid');assert(desktop.main.x<desktop.side.x,JSON.stringify(desktop));assert(Math.abs(desktop.main.y-desktop.side.y)<2,JSON.stringify(desktop));assert(desktop.main.width>desktop.side.width*2,JSON.stringify(desktop));assert(desktop.problems.y>desktop.intro.y,JSON.stringify(desktop));
  await page.setViewportSize({width:600,height:900});const mobile=await boxes();assert(Math.abs(mobile.main.x-mobile.side.x)<2,JSON.stringify(mobile));assert(mobile.side.y>=mobile.main.y+mobile.main.height,JSON.stringify(mobile));
  await page.locator('#hb170-homework-detail button').click();assert(await page.locator('#hb170-homework-custom button').isVisible());console.log('PASS: Chromium Hydro clearfix fixture, desktop left/main right/sidebar, mobile stacking, return');
 }finally{await browser.close();fs.rmSync(libdir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)});
