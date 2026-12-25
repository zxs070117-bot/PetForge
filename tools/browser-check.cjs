/* Optional: npm install --no-save playwright && npx playwright install chromium
   Run: node tools/browser-check.cjs DIRECTORY_FOR_REAL_SCREENSHOTS */
const {chromium}=require("playwright"),fs=require("node:fs"),{pathToFileURL}=require("node:url"),path=require("node:path"),assert=require("node:assert/strict");
(async()=>{const out=process.argv[2];if(out)fs.mkdirSync(out,{recursive:true});
 const file=pathToFileURL(path.resolve(__dirname,"../PetForge.html")).href;
 const browser=await chromium.launch({headless:true});try{
 for(const [tag,viewport] of [["desktop",{width:1280,height:960}],["phone-width",{width:390,height:844}]]){
  const page=await browser.newPage({viewport,locale:"zh-CN",reducedMotion:"reduce"}),errors=[],external=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await page.goto(file);assert.equal(await page.locator("#spanX").textContent(),"20 → 0 px");
  await page.locator("#undo").click();assert.equal(await page.locator("#spanY").textContent(),"20 → 20 px");
  await page.locator("#plan").click();await page.locator("#apply").click();assert.equal(await page.locator("#spanY").textContent(),"20 → 0 px");
  await page.locator("#film button").nth(2).click();await page.locator("#amount").selectOption("4");await page.locator("#right").click();
  assert.equal(await page.locator("#spanX").textContent(),"20 → 4 px");await page.locator("#undo").click();assert.equal(await page.locator("#spanX").textContent(),"20 → 0 px");
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1),"Horizontal page overflow");
  await page.locator("#motionTitle").scrollIntoViewIfNeeded();await page.evaluate(()=>scrollTo(0,0));if(out)await page.screenshot({path:path.join(out,tag+".png")});
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await page.close();console.log("PASS: "+tag+" Chromium local-file flow");
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
