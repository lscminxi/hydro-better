// npm install --prefix /tmp/hb-browser @sparticuz/chromium playwright-core
// NODE_PATH=/tmp/hb-browser/node_modules node tests/team-ide-browser.cjs
const {chromium:pw}=require('playwright-core'),chromium=require('@sparticuz/chromium').default,fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
(async()=>{
 const libdir=fs.mkdtempSync(path.join(os.tmpdir(),'hb-browser-libs-'));
 const archive=path.join(path.dirname(require.resolve('@sparticuz/chromium')),'..','bin','al2023.tar.br');
 execFileSync('tar',['-xf','-','-C',libdir],{input:zlib.brotliDecompressSync(fs.readFileSync(archive))});
 const browser=await pw.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true,env:{...process.env,LD_LIBRARY_PATH:path.join(libdir,'lib')+':'+(process.env.LD_LIBRARY_PATH||'')}});
 try{
  const page=await browser.newPage();
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html data-page="contest_team" class="theme--dark"><body><main class="main"><div class="section visible"><div class="section__body"><div class="team-card"><div class="team-card__header"><h3>Example</h3><button class="button" type="button">Rename</button></div><form><input class="textbox" value="Example"><button class="button primary" type="submit">Save</button></form><div class="team-card__section"><span class="team-card__label">Members</span><a href="#member">Member</a></div></div></div></div></main><div class="scratchpad-container"><div class="ScratchpadMonacoEditor"><div class="loader-container"><div class="loader"></div></div></div></div></body></html>`}));
  await page.goto('http://10.3.44.224/contest/team');await page.addScriptTag({content:fs.readFileSync('Hydro-UI-Beautifier.user.js','utf8')});
  const card=page.locator('.team-card');await page.evaluate(()=>{const section=document.querySelector('.section');section.style.setProperty('--hb170-radius','22px');section.style.setProperty('--hb170-bg','rgba(20, 30, 40, 0.35)')});
  assert.equal(await card.evaluate(e=>getComputedStyle(e).borderRadius),'22px');assert.equal(await card.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(20, 30, 40, 0.35)');
  await page.locator('.textbox').fill('Renamed');assert.equal(await page.locator('.textbox').inputValue(),'Renamed');assert(await page.locator('.team-card button.primary').isEnabled());
  await page.evaluate(()=>document.body.classList.add('hb170-scratchpad-active'));
  const host=page.locator('.ScratchpadMonacoEditor'),loader=host.locator(':scope > .loader-container');const display=()=>loader.evaluate(e=>getComputedStyle(e).display);
  assert.notEqual(await display(),'none');
  await host.evaluate(e=>e.insertAdjacentHTML('beforeend','<div class="monaco-editor"><div class="view-lines"></div></div>'));assert.notEqual(await display(),'none');
  await host.locator('.view-lines').evaluate(e=>e.insertAdjacentHTML('beforeend','<div class="view-line">code</div>'));assert.equal(await display(),'none');
  await host.locator('.view-line').evaluate(e=>e.remove());await host.locator('.monaco-editor').evaluate(e=>e.insertAdjacentHTML('beforeend','<div class="native-edit-context" contenteditable="true"></div>'));assert.equal(await display(),'none');
  await host.locator('.monaco-editor').evaluate(e=>e.remove());assert.notEqual(await display(),'none');
  console.log('PASS: team card settings and controls; IDE genuine loading, rendered code, native edit context, unmount');
 }finally{await browser.close();fs.rmSync(libdir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)});
