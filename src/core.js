/* PetForge — original independent RGBA sprite QA engine, MIT. */
(function(root,factory){const out=factory();if(typeof module==="object"&&module.exports)module.exports=out;else root.PetForge=out;})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
const W=192,H=208,C=8,AW=W*C, ROWS=[
 ["idle",6],["running-right",8],["running-left",8],["waving",4],["jumping",5],
 ["failed",8],["waiting",6],["running",6],["review",6],["look-0-157.5",8],["look-180-337.5",8]
];
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length? (b[(b.length-1)>>1]+b[b.length>>1])/2:null};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function version(w,h){return w===AW&&h===H*9?1:w===AW&&h===H*11?2:0}
function role(r,c,v){return c<ROWS[r][1]?"required":v===2&&r===0&&c===6?"neutral":"reserved"}
function assertFrame(a){if(!(a instanceof Uint8Array||a instanceof Uint8ClampedArray)||a.length!==W*H*4)throw Error("Expected a 192×208 RGBA frame");}
function getCell(pix,width,r,c){const frame=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++){const start=((r*H+y)*width+c*W)*4;frame.set(pix.subarray(start,start+W*4),y*W*4)}return frame}
function putCell(pix,width,r,c,frame){assertFrame(frame);for(let y=0;y<H;y++){const start=((r*H+y)*width+c*W)*4;pix.set(frame.subarray(y*W*4,(y+1)*W*4),start)}}
function metrics(data,th=16){
 assertFrame(data);let x0=W,y0=H,x1=0,y1=0,rawX0=W,rawY0=H,rawX1=0,rawY1=0,area=0,raw=0,opaque=0,edge=0,rawEdge=0,hash=2166136261;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,a=data[i+3],e=x<2||y<2||x>=W-2||y>=H-2;
  if(a){raw++;rawX0=Math.min(rawX0,x);rawY0=Math.min(rawY0,y);rawX1=Math.max(rawX1,x+1);rawY1=Math.max(rawY1,y+1);if(e)rawEdge++;}
  if(a>th){area++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);if(e)edge++;}
  if(a>=250)opaque++;
  // Ignore RGB values under fully transparent pixels.
  for(let k=0;k<4;k++){hash^=(a||k===3)?data[i+k]:0;hash=Math.imul(hash,16777619)}
 }
 const bbox=area?[x0,y0,x1,y1]:null,rawBox=raw?[rawX0,rawY0,rawX1,rawY1]:null;
 return {area,raw,opaque,edge,rawEdge,bbox,rawBox,width:area?x1-x0:0,height:area?y1-y0:0,baseline:area?y1:null,cx:area?(x0+x1)/2:null,hash:hash>>>0};
}
function issue(code,severity,row,col,detail){return{code,severity,row,col,detail}}
function inspectAtlas(pix,width,height,known){
 const v=version(width,height);if(!v)return{version:0,width,height,valid:false,cells:[],rows:[],issues:[issue("geometry","error",null,null,"Expected 1536×1872 (v1) or 1536×2288 (v2).")]};
 if(pix.length!==width*height*4)throw Error("RGBA buffer length does not match dimensions");
 const cells=[],rows=[],issues=[];let required=0,present=0;
 for(let r=0;r<(v===2?11:9);r++){
  const row=[];for(let c=0;c<8;c++){
   const m=known?.[r*8+c]??metrics(getCell(pix,width,r,c));let k=role(r,c,v);const item={row:r,col:c,state:ROWS[r][0],role:k,...m};cells.push(item);
   if(k==="required"){required++; if(m.area)present++;else issues.push(issue("missing","error",r,c,"Required frame contains no visible foreground."));if(m.area&&m.area<64)issues.push(issue("sparse","error",r,c,"Less than 64 visible pixels."));}
   if(k==="neutral"&&!m.area)issues.push(issue("neutral","warning",r,c,"Neutral look frame is missing; copy idle if appropriate."));
   if(k==="reserved"&&m.raw)issues.push(issue("reserved","error",r,c,"Reserved cell has "+m.raw+" non-zero alpha pixels."));
   if(k!=="reserved"&&m.area){row.push(item);if(m.edge>0)issues.push(issue("edge","error",r,c,m.edge+" foreground pixels lie within 2 px of the cell edge; possible clipping."));else if(m.rawEdge>0)issues.push(issue("faint-edge","warning",r,c,"Low-alpha pixels touch the edge."));
   if(m.area>0.90*W*H)issues.push(issue("opaque","error",r,c,"Foreground fills over 90% of cell; possible background."));}
  }
  const anim=row.filter(x=>x.role==="required");
  const h=median(anim.map(x=>x.height)),base=median(anim.map(x=>x.baseline)),center=median(anim.map(x=>x.cx));
  const baselineSpread=anim.length?Math.max(...anim.map(x=>x.baseline))-Math.min(...anim.map(x=>x.baseline)):null;
  const centerSpread=anim.length?Math.max(...anim.map(x=>x.cx))-Math.min(...anim.map(x=>x.cx)):null;
  const hspread=anim.length?Math.max(...anim.map(x=>x.height))-Math.min(...anim.map(x=>x.height)):null;
  if(anim.length>1&&new Set(anim.map(x=>x.hash)).size===1)issues.push(issue("static","warning",r,null,"Every frame is pixel-identical. Confirm the intended motion."));
  if(anim.length>1&&r===4&&baselineSpread<8)issues.push(issue("jump","warning",r,null,"Jump lift under 8 px; inspect motion."));
  if(anim.length>1&&![1,2,4].includes(r)&&baselineSpread>10)issues.push(issue("baseline","warning",r,null,"Baseline span "+baselineSpread+" px; possible vertical jitter."));
  if(anim.length>1&&centerSpread>16)issues.push(issue("center","warning",r,null,"Horizontal center span "+centerSpread.toFixed(1)+" px; inspect registration."));
  if(h&&hspread/h>0.20)issues.push(issue("scale","warning",r,null,"Height varies >20%; could be squash/stretch or scale drift."));
  rows.push({row:r,state:ROWS[r][0],expected:ROWS[r][1],present:anim.length,medianHeight:h,baseline:base,center,baselineSpread,centerSpread,hspread});
 }
 const idle=rows[0]?.medianHeight;if(idle)for(const row of rows){if(row.row===4&&row.medianHeight&&Math.abs(row.medianHeight-idle)/idle>.15)issues.push(issue("jump-scale","warning",4,null,"Jump body height differs >15% from idle. Review transition."));}
 return{version:v,width,height,valid:issues.every(x=>x.severity!=="error"),required,present,cells,rows,issues};
}
function analyze(pix,width,height){return inspectAtlas(pix,width,height,null)}
// Caller provides exact patches between the previous report and this buffer.
// Re-evaluate all row rules; scan alpha again only in touched cells.
function analyzeUpdated(pix,width,height,prior,patches){
 if(!prior||!prior.version||prior.width!==width||prior.height!==height||!Array.isArray(patches))return analyze(pix,width,height);
 const known=prior.cells.slice();for(const p of patches){if(!Number.isInteger(p.row)||!Number.isInteger(p.col)||p.row<0||p.col<0||p.col>=C||p.row>=height/H)throw Error("Invalid changed cell");known[p.row*8+p.col]=null}
 return inspectAtlas(pix,width,height,known);
}
function translate(frame,dx,dy){assertFrame(frame);dx=Math.round(dx);dy=Math.round(dy);if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dy))throw Error("Invalid translation");const b=metrics(frame).rawBox;if(b&&(b[0]+dx<0||b[1]+dy<0||b[2]+dx>W||b[3]+dy>H))throw Error("Translation would clip pixels");let out=new Uint8ClampedArray(frame.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4,xx=x+dx,yy=y+dy;if(xx>=0&&xx<W&&yy>=0&&yy<H)out.set(frame.subarray(i,i+4),(yy*W+xx)*4)}
 return out}
function createPlan(report,opts={}){
 if(!report.version)return[];let ops=[];const clear=opts.clearReserved===true,neutral=opts.fillNeutral===true,align=opts.alignRows===true;
 for(const c of report.cells){
  if(clear&&c.role==="reserved"&&c.raw)ops.push({kind:"clear",row:c.row,col:c.col,reason:"Remove "+c.raw+" stray pixels from reserved cell in a new copy."});
  if(neutral&&c.role==="neutral"&&!c.raw&&report.cells[0].area>=64&&report.cells[0].edge===0)ops.push({kind:"copy-idle",row:0,col:6,reason:"Copy idle frame 1 into empty neutral slot."});
  // Motion rows are deliberately excluded. Never autocorrect a clipped or sparse pose.
  if(align&&c.role==="required"&&c.rawBox&&c.area>=64&&!c.edge&&[0,6].includes(c.row)){
   const row=report.rows[c.row];if(row.baselineSpread>10||row.centerSpread>16){
    let dx=Math.round(row.center-c.cx),dy=Math.round(row.baseline-c.baseline),b=c.rawBox;
    if(Math.abs(dx)>12||Math.abs(dy)>12)continue;
    if((dx||dy)&&b[0]+dx>=2&&b[1]+dy>=2&&b[2]+dx<=W-2&&b[3]+dy<=H-2)ops.push({kind:"translate",row:c.row,col:c.col,dx,dy,reason:"Align to median of the same non-locomotion row; manual review needed."});
   }
  }
 }
 return ops;
}
function applyPlan(pix,width,height,ops){
 const v=version(width,height);if(!v||pix.length!==width*height*4)throw Error("Invalid atlas");if(!Array.isArray(ops))throw Error("Invalid plan");
 const out=new Uint8ClampedArray(pix);const seen=new Set();
 for(const op of ops){const{row:r,col:c}=op; if(!Number.isInteger(r)||!Number.isInteger(c)||r<0||r>=height/H||c<0||c>=C||seen.has(r+":"+c))throw Error("Invalid or duplicate target cell");seen.add(r+":"+c);
  let k=role(r,c,v);
  if(op.kind==="clear"&&k==="reserved")putCell(out,width,r,c,new Uint8ClampedArray(W*H*4));
  else if(op.kind==="copy-idle"&&k==="neutral"&&!metrics(getCell(out,width,r,c)).raw){const idle=getCell(out,width,0,0),m=metrics(idle);if(m.area<64||m.edge||m.area>0.9*W*H)throw Error("Idle source is not suitable");putCell(out,width,r,c,idle)}
  else if(op.kind==="translate"&&k==="required"&&[0,6].includes(r)&&Number.isInteger(op.dx)&&Number.isInteger(op.dy)&&Math.abs(op.dx)<=12&&Math.abs(op.dy)<=12){putCell(out,width,r,c,translate(getCell(out,width,r,c),op.dx,op.dy))}
  else throw Error("Unsafe or invalid operation: "+op.kind)
 }
 return out;
}
function splitStrip(pix,width,height,count){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||pix.length!==width*height*4||count<1||count>8||!Number.isInteger(count))throw Error("Invalid strip geometry");
 let groups=[],start=-1;const has=new Uint8Array(width);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pix[(y*width+x)*4+3])has[x]=1;
 for(let x=0;x<=width;x++){if(x<width&&has[x]){if(start<0)start=x}else if(start>=0){groups.push([start,x]);start=-1}}
 if(groups.length!==count)throw Error("Detected "+groups.length+" separate alpha groups, expected "+count+". Use a clean horizontal strip with fully transparent gaps or import individual frames.");
 let boxes=groups.map(([x0,x1])=>{let y0=height,y1=0;for(let y=0;y<height;y++)for(let x=x0;x<x1;x++)if(pix[(y*width+x)*4+3]){y0=Math.min(y0,y);y1=Math.max(y1,y+1)}
 return{x0,x1,y0,y1}});
 if(boxes.some(b=>b.x0===0||b.x1===width||b.y0===0||b.y1===height))throw Error("Foreground touches source edge; cannot determine whether it is clipped");
 const top=Math.min(...boxes.map(b=>b.y0)),bot=Math.max(...boxes.map(b=>b.y1)),maxw=Math.max(...boxes.map(b=>b.x1-b.x0)),scale=Math.min((W-12)/maxw,(H-12)/(bot-top),1);
 return boxes.map(b=>{let sw=Math.max(1,Math.round((b.x1-b.x0)*scale)),sh=Math.max(1,Math.round((b.y1-b.y0)*scale));return{...b,sx:b.x0,sy:b.y0,w:b.x1-b.x0,h:b.y1-b.y0,dx:Math.floor((W-sw)/2),dy:Math.round(H-6-(bot-b.y0)*scale),dw:sw,dh:sh}});
}
function layoutSeparate(images,count){
 if(!Array.isArray(images)||images.length!==count||!Number.isInteger(count)||count<1||count>8)throw Error("Select exactly "+count+" frames");
 const {width,height}=images[0];if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0)throw Error("Invalid frame size");
 const boxes=images.map(im=>{
  if(im.width!==width||im.height!==height||im.pixels.length!==width*height*4)throw Error("All individual frames must share a canvas size to preserve motion");
  let x0=width,x1=0,y0=height,y1=0,area=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(im.pixels[(y*width+x)*4+3]){area++;x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1)}
  if(area<64||x0===0||x1===width||y0===0||y1===height||area>width*height*.90)throw Error("A frame is missing, touches the edge or has a painted background");
  return{x0,x1,y0,y1}
 });
 const top=Math.min(...boxes.map(b=>b.y0)),bot=Math.max(...boxes.map(b=>b.y1)),left=Math.min(...boxes.map(b=>b.x0)),right=Math.max(...boxes.map(b=>b.x1));
 const scale=Math.min((W-12)/(right-left),(H-12)/(bot-top),1),originX=Math.floor((W-(right-left)*scale)/2),originY=H-6-Math.round((bot-top)*scale);
 return boxes.map(b=>{let x=originX+Math.round((b.x0-left)*scale),y=originY+Math.round((b.y0-top)*scale),x1=originX+Math.round((b.x1-left)*scale),y1=originY+Math.round((b.y1-top)*scale);
  return{sx:b.x0,sy:b.y0,w:b.x1-b.x0,h:b.y1-b.y0,dx:x,dy:y,dw:Math.max(1,x1-x),dh:Math.max(1,y1-y)};});
}
function blank(v=2){if(v!==1&&v!==2)throw Error("Unknown version");let height=H*(v===1?9:11);return{width:AW,height,pixels:new Uint8ClampedArray(AW*height*4)}}
function manifest(id,name,description,v){if(v!==1&&v!==2)throw Error("Invalid version");if(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id))throw Error("ID: 1–64 lowercase letters, digits or hyphens");if(!name.trim()||name.length>100||description.length>500)throw Error("Name or description length is invalid");return{id,displayName:name.trim(),description,spritesheetPath:"spritesheet.png",...(v===2?{spriteVersionNumber:2}:{})}}
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function zipStore(files){
 const te=new TextEncoder(),parts=[],central=[];let offset=0,totalCentral=0;const seen=new Set();
 for(const f of files){if(!/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(f.name)||f.name.split("/").some(s=>s===".."||s===".")||seen.has(f.name))throw Error("Unsafe ZIP filename");seen.add(f.name);
 const name=te.encode(f.name),data=typeof f.data==="string"?te.encode(f.data):new Uint8Array(f.data),n=data.length,crc=crc32(data);if(n>0xffffffff)throw Error("File too large");
 const lh=new Uint8Array(30+name.length),lv=new DataView(lh.buffer);
 lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,0x21,true);lv.setUint32(14,crc,true);lv.setUint32(18,n,true);lv.setUint32(22,n,true);lv.setUint16(26,name.length,true);lh.set(name,30);
 const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);
 cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,n,true);cv.setUint32(24,n,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);ch.set(name,46);
 parts.push(lh,data);central.push(ch);offset+=lh.length+n;totalCentral+=ch.length}
 if(seen.size>65535||offset+totalCentral>0xffffffff)throw Error("Archive too large");let e=new Uint8Array(22),ev=new DataView(e.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,seen.size,true);ev.setUint16(10,seen.size,true);ev.setUint32(12,totalCentral,true);ev.setUint32(16,offset,true);const out=new Uint8Array(offset+totalCentral+22);let position=0;for(const p of [...parts,...central,e]){out.set(p,position);position+=p.length}return out
}
return{W,H,AW,C,ROWS,version,role,metrics,getCell,putCell,analyze,analyzeUpdated,translate,createPlan,applyPlan,splitStrip,layoutSeparate,blank,manifest,crc32,zipStore}
});
