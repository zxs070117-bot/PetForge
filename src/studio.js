/* Working copies for PetForge. No UI or image-codec dependencies. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./core"));
  else root.PetStudio = factory(root.PetForge);
})(globalThis, function (P) {
"use strict";
const {W,H,AW,C} = P;
const PIX = W*H*4;
function eq(a,b){return a.length===b.length&&!a.some((v,i)=>v!==b[i])}
function integer(v){return Number.isSafeInteger(v)}
function anchor(m){return [m.cx,m.baseline]}
function validXY(a,row,col){return integer(row)&&integer(col)&&row>=0&&row<a.height/H&&col>=0&&col<C}
function shift(frame,dx,dy){
  if(!integer(dx)||!integer(dy)||Math.abs(dx)>12||Math.abs(dy)>12)throw Error("STEP");
  if(!P.metrics(frame).raw)throw Error("EMPTY");
  return P.translate(frame,dx,dy);
}
// Preview derives from measured bounds in the selected row, not frame order or the sprite's name.
function rowPlan(report,row){
  if(![0,6].includes(row))return [];
  return P.createPlan(report,{alignRows:true}).filter(o=>o.row===row).map(o=>({...o,anchor:"bbox-center / lower edge"}));
}
function planAt(pix,width,height,report,row,options={}){
  let ops=rowPlan(report,row);
  if(!options.align)ops=[];
  return [...ops,...P.createPlan(report,{clearReserved:!!options.clear,fillNeutral:!!options.neutral})];
}
function reportRow(pixels,width,row){
 const positions=[];
 for(let i=0;i<P.ROWS[row][1];i++){const m=P.metrics(P.getCell(pixels,width,row,i));positions.push({frame:i+1,x:m.cx,y:m.baseline});}
 const span=key=>{const v=positions.map(f=>f[key]).filter(Number.isFinite);return v.length?Math.max(...v)-Math.min(...v):null};
 return {positions,spanX:span("x"),spanY:span("y")};
}
class Session{
 constructor(a,limit=24*1024*1024){
  if(!P.version(a.width,a.height)||a.pixels.length!==a.width*a.height*4)throw Error("FORMAT");
  if(!integer(limit)||limit<2*PIX)throw Error("HISTORY_LIMIT");
  this.width=a.width;this.height=a.height;this.original=new Uint8ClampedArray(a.pixels);this.pixels=this.original.slice();this.initialReport=P.analyze(this.original,this.width,this.height);this.report=this.initialReport;
  this.limit=limit;this.undoStack=[];this.redoStack=[];this.bytes=0;this.forgotten=0;this.revision=0;
 }
 commit(label, edits){
  if(!Array.isArray(edits))throw Error("EDIT");const seen=new Set(),patches=[];
  for(const e of edits){
    if(!validXY(this,e.row,e.col)||!(e.after instanceof Uint8Array||e.after instanceof Uint8ClampedArray)||e.after.length!==PIX)throw Error("EDIT");
    const key=e.row+":"+e.col;if(seen.has(key))throw Error("DUPLICATE");seen.add(key);
    const before=P.getCell(this.pixels,this.width,e.row,e.col);
    if(!eq(before,e.after))patches.push({row:e.row,col:e.col,before,after:e.after.slice()});
  }
  if(!patches.length)return 0;
  // A single edit too large for the undo budget is refused rather than applied without undo.
  const bytes=patches.length*2*PIX;if(bytes>this.limit)throw Error("TOO_LARGE");
  for(const item of this.redoStack)this.bytes-=item.bytes;this.redoStack=[];
  while(this.bytes+bytes>this.limit&&this.undoStack.length){this.bytes-=this.undoStack.shift().bytes;this.forgotten++;}
  const entry={label,patches,bytes};this.undoStack.push(entry);this.bytes+=bytes;this.write(entry,"after");return patches.length;
 }
 write(entry,key){for(const p of entry.patches)P.putCell(this.pixels,this.width,p.row,p.col,p[key]);this.report=P.analyzeUpdated(this.pixels,this.width,this.height,this.report,entry.patches);this.revision++;}
 undo(){const e=this.undoStack.pop();if(!e)return false;this.redoStack.push(e);this.write(e,"before");return true}
 redo(){const e=this.redoStack.pop();if(!e)return false;this.undoStack.push(e);this.write(e,"after");return true}
 reset(){this.pixels=this.original.slice();this.report=this.initialReport;this.undoStack=[];this.redoStack=[];this.bytes=0;this.forgotten=0;this.revision++}
 nudge(row,col,dx,dy){if(!validXY(this,row,col)||P.role(row,col,this.report.version)==="reserved")throw Error("RESERVED");
  return this.commit("nudge",[{row,col,after:shift(P.getCell(this.pixels,this.width,row,col),dx,dy)}]);
 }
 propose(row,options){return {revision:this.revision,ops:planAt(this.pixels,this.width,this.height,this.report,row,options)}}
 apply(proposal){if(!proposal||proposal.revision!==this.revision)throw Error("STALE");if(!proposal.ops.length)return 0;
  const out=P.applyPlan(this.pixels,this.width,this.height,proposal.ops);
  return this.commit("plan",proposal.ops.map(o=>({row:o.row,col:o.col,after:P.getCell(out,this.width,o.row,o.col)})));
 }
 changes(){const result=[];
  for(let r=0;r<this.height/H;r++)for(let c=0;c<8;c++){
    const b=this.initialReport.cells[r*8+c],a=this.report.cells[r*8+c];
    if(!eq(P.getCell(this.original,this.width,r,c),P.getCell(this.pixels,this.width,r,c)))result.push({row:r,frame:c+1,before:anchor(b),after:anchor(a),visiblePixelsBefore:b.area,visiblePixelsAfter:a.area});
  }return result;
 }
}
return {Session,eq,shift,rowPlan,reportRow};
});
