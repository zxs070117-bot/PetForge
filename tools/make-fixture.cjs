/* Optional dev tool: npm install --no-save @napi-rs/canvas */
const fs=require("node:fs"),path=require("node:path"),C=require("@napi-rs/canvas"),P=require("../src/core"),S=require("../src/studio"),F=require("../src/fixture");
const dir=path.resolve(__dirname,"../examples/lamp");fs.mkdirSync(dir,{recursive:true});
const s=new S.Session(F.atlas()),p=s.propose(0,{align:true,neutral:true,clear:true});s.apply(p);
function png(pixels){const c=C.createCanvas(s.width,s.height);c.getContext("2d").putImageData(new C.ImageData(pixels,s.width,s.height),0,0);return c.toBuffer("image/png")}
const repaired=png(s.pixels);
fs.writeFileSync(path.join(dir,"lamp-original.png"),png(s.original));fs.writeFileSync(path.join(dir,"lamp-aligned.png"),repaired);
fs.writeFileSync(path.join(dir,"measurements.json"),JSON.stringify({fixture:"Clockwork lamp, synthetic registration target",before:S.reportRow(s.original,s.width,0),after:S.reportRow(s.pixels,s.width,0),changedCells:s.changes(),edits:p.ops},null,2)+"\n");
fs.writeFileSync(path.join(dir,"sample-pet.zip"),P.zipStore([{name:"lamp-test/pet.json",data:JSON.stringify(P.manifest("lamp-test","Clockwork lamp","Synthetic test fixture, not a finished character.",2),null,2)+"\n"},{name:"lamp-test/spritesheet.png",data:repaired}]));
