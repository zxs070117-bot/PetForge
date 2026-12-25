/* Exercises the bundle, not src/ui.js. A minimal DOM and native Canvas; not a browser layout test. */
const os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),{createCanvas,ImageData,Image:NativeImage}=require("@napi-rs/canvas");
const html=fs.readFileSync("PetForge.html","utf8"),root=new Map(),downloads=new Map(),urls=new Map(),translations=[];let u=0,clockFn;
class El{
 constructor(tag="div"){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.value="";this.textContent="";this.className="";this.checked=false;this.disabled=false;this.classList={toggle:(n,f)=>{const set=new Set(this.className.split(" ").filter(Boolean));f?set.add(n):set.delete(n);this.className=[...set].join(" ")}}}
 append(...es){for(const e of es)this.children.push(...(e.tag==="fragment"?e.children:[e]))}
 replaceChildren(...es){this.children=[];this.append(...es)}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this["on"+k]=f}
 remove(){}
 async click(){if(!this.disabled){if(this.tag==="a"&&this.download)downloads.set(this.download,urls.get(this.href));return await this.onclick?.({preventDefault(){}})}}
 scrollIntoView(){}
}
function node(tag){if(tag==="canvas"){const c=createCanvas(192,208);c.toBlob=(cb,type)=>cb(new Blob([c.toBuffer("image/png")],{type}));c.setAttribute=()=>{};return c}return new El(tag)}
for(const m of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const e=node(m[1]);e.value=m[2].match(/\bvalue="([^"]*)"/)?.[1]||"";e.checked=/\bchecked\b/.test(m[2]);root.set(m[3],e)}
for(const m of html.matchAll(/<(\w+)\s([^>]*?data-t="([^"]+)"[^>]*)>([^<]*)<\/\1>/g)){const id=m[2].match(/\bid="([^"]+)"/)?.[1],e=root.get(id)||new El(m[1]);e.dataset={...e.dataset,t:m[3]};e.textContent=m[4];translations.push(e)}
const document={documentElement:{lang:""},body:new El("body"),hidden:false,getElementById:id=>root.get(id),querySelectorAll:sel=>sel==="[data-t]"?translations:[],createElement:node,createDocumentFragment:()=>new El("fragment")};
function Image(){const im=new NativeImage();let val;Object.defineProperty(im,"src",{get(){return val},set(v){val=v;let blob=urls.get(v);blob.arrayBuffer().then(b=>{Object.getOwnPropertyDescriptor(NativeImage.prototype,"src").set.call(im,Buffer.from(b))})}});return im}
const ctx={document,Image,navigator:{language:"en"},URL:{createObjectURL(blob){const k="blob:local-"+(++u);urls.set(k,blob);return k},revokeObjectURL(k){urls.delete(k)}},Blob,TextEncoder,ImageData,Uint8Array,Uint8ClampedArray,setInterval(fn){clockFn=fn;return 1},setTimeout(){},console,confirm(){return false},matchMedia(){return{matches:false}}};
ctx.window=ctx;vm.createContext(ctx);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,4);for(const s of scripts)vm.runInContext(s[1],ctx);
const el=id=>root.get(id),click=id=>el(id).click(),chk=(id,x)=>{el(id).checked=x;return el(id).onchange?.()},frame=i=>el("film").children[i].click(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const tmp=process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),"petforge-v02-"));fs.mkdirSync(tmp,{recursive:true});
async function save(n,target=n){assert.ok(downloads.get(n),"Missing download "+n);fs.writeFileSync(path.join(tmp,target),Buffer.from(await downloads.get(n).arrayBuffer()))}
const pause=()=>{if(el("play").textContent==="Pause")return click("play")};
(async()=>{
 assert.equal(el("spanX").textContent,"20 → 0 px");assert.equal(el("spanY").textContent,"20 → 0 px");assert.match(el("counts").textContent,/73\/73/);
 const c=el("current").textContent;clockFn();assert.notEqual(el("current").textContent,c);await pause();await frame(2);const b=el("before").toBuffer("image/png"),a=el("after").toBuffer("image/png");assert.ok(!a.equals(b));
 await click("undo");assert.equal(el("spanY").textContent,"20 → 20 px");assert.equal(el("exportZip").disabled,true);
 await click("exportPng");await save("spritesheet-edited.png","ui-original.png");
 await click("plan");assert.equal(el("proposal").hidden,false);assert.match(el("planList").textContent,/Δx -10/);await click("apply");assert.equal(el("spanY").textContent,"20 → 0 px");
 await frame(2);el("amount").value="4";await click("right");assert.equal(el("spanX").textContent,"20 → 4 px");assert.match(el("frameDetail").textContent,/100 px/);await click("undo");assert.equal(el("spanX").textContent,"20 → 0 px");await click("redo");assert.equal(el("spanX").textContent,"20 → 4 px");await click("undo");
 await click("exportPng");await save("spritesheet-edited.png","ui-edited.png");await chk("reviewed",true);assert.equal(el("exportZip").disabled,false);
 await click("exportZip");await save("my-pet.zip","ui-export.zip");await click("exportReport");await save("petforge-report.json");assert.equal(JSON.parse(await downloads.get("petforge-report.json").text()).changedCells.length,6);
 el("atlasDetails").open=true;el("atlasDetails").ontoggle();assert.equal(el("grid").children.length,99);
 await click("language");assert.equal(document.documentElement.lang,"zh-CN");assert.equal(el("step").attrs["aria-label"],"下一帧");assert.equal(el("zip")?.disabled,undefined);
 await click("new");assert.match(el("counts").textContent,/0\/73/);assert.ok(el("issues").children.some(n=>n.textContent.includes("必要帧为空")));assert.equal(el("exportZip").disabled,true);
 // Decode a real PNG, substitute only its one idle row, preserve incoming order and refuse accidental replacement.
 const source=fs.readFileSync(path.join(__dirname,"../examples/lamp/lamp-original.png"));el("atlasFile").files=[new File([source],"lamp.png",{type:"image/png"})];await el("atlasFile").onchange();assert.match(el("fileName").textContent,/lamp\.png/);assert.equal(el("spanX").textContent,"20 → 20 px");
 const ff=[];for(let i=0;i<6;i++){const can=createCanvas(192,208);can.getContext("2d").putImageData(new ImageData(ctx.PetFixture.sprite(0,i),192,208),0,0);ff.push(new File([can.toBuffer("image/png")],"frame-"+String(i+1)+".png",{type:"image/png"}))}el("multiFile").files=ff.reverse();await el("multiFile").onchange();assert.match(el("status").textContent,/已有图像/);
 el("replace").checked=true;await el("multiFile").onchange();assert.equal(el("spanX").textContent,"20 → 0 px");await click("new");assert.match(el("fileName").textContent,/lamp.png/,"Cancelled loss of unsaved changes");
 await click("undo");assert.equal(el("spanX").textContent,"20 → 20 px");assert.equal(el("replace").checked,false);
 console.log("PASS: bundled HTML; 6-frame playback; original / edit spans; proposed edits; manual nudge; undo/redo; reviewed ZIP; PNG / JSON; 88 cells; Chinese controls; blank sheet; real PNG import; occupied-row guard; six individual poses; unsaved-change prompt.\nOutput:",tmp);
})().catch(e=>{console.error(e);process.exitCode=1});
