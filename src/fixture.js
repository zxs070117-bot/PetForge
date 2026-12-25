/* Original synthetic registration target: a clockwork test lamp, drawn on an integer grid. */
(function(root,make){if(typeof module==="object"&&module.exports)module.exports=make(require("./core"));else root.PetFixture=make(root.PetForge)})(globalThis,function(P){
"use strict";
const offsets=[[0,0],[10,-9],[-9,10],[9,-10],[-10,9],[0,0]];
const COL={outline:"#263339",foot:"#424d4b",edge:"#768780",steel:"#9eafa3",light:"#d9dfc5",shadow:"#855442",red:"#b55b43",orange:"#ec965b",cream:"#f5d398",glass:"#354f53",rim:"#517879",glow:"#a9e3c2",black:"#172c32"};
const colors=Object.fromEntries(Object.entries(COL).map(([k,h])=>[k,[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16),255]]));
function sprite(r,f){
 const out=new Uint8ClampedArray(P.W*P.H*4);let x=96,y=153;if(r===4)y-=Math.round(25*Math.sin(f*Math.PI/4));
 const put=(xx,yy,n)=>{xx+=x;yy+=y;if(xx>=0&&yy>=0&&xx<P.W&&yy<P.H)out.set(colors[n],(yy*P.W+xx)*4)};
 const rect=(l,t,w,h,n)=>{for(let j=t;j<t+h;j++)for(let i=l;i<l+w;i++)put(i,j,n)};
 const hull=(l,t,rr,bb,cut,n)=>{for(let j=t;j<=bb;j++){const d=Math.max(0,cut-Math.min(j-t,bb-j));rect(l+d,j,rr-l-2*d+1,1,n)}};
 // Skids, rivets, curved cast shell, green glass, calibration bars and a changing signal.
 rect(-31,-6,19,6,"outline");rect(12,-6,19,6,"outline");rect(-30,-5,17,3,"steel");rect(13,-5,17,3,"steel");
 hull(-35,-64,34,-6,7,"outline");hull(-32,-61,31,-9,6,"shadow");hull(-32,-60,28,-14,5,"red");
 rect(-25,-59,46,3,"orange");rect(-29,-47,2,24,"orange");rect(-19,-16,40,3,"shadow");
 hull(-26,-55,25,-27,4,"outline");hull(-24,-53,23,-29,3,"rim");hull(-21,-51,20,-30,2,"glass");
 const p=(r>=9?(f+8*(r-9)):f);const w=(r===0&&(f===3||f===4))?2:6;
 rect(-15,-45,30,1,"rim");rect(-15,-40,30,1,"rim");rect(-15,-35,30,1,"rim");
 const beam=r>=9?Math.round(7*Math.cos(p*Math.PI/8)):0;
 rect(-6+beam,-43,3,w,"glow");rect(4+beam,-43,3,w,"glow");
 rect(-22,-22,15,2,"outline");for(let i=0;i<4;i++)rect(-22+i*4,-23-(i===(f%4)?2:0),2,3+(i===(f%4)?2:0),"cream");
 rect(13,-23,7,6,"outline");rect(14,-22,4,3,"steel");
 for(const i of [-28,26]){rect(i,-30,2,2,"light");rect(i,-16,2,2,"light")}
 rect(-9,-68,18,4,"outline");rect(-6,-70,12,3,"edge");rect(-2,-79,4,10,"outline");
 hull(-6,-84,5,-78,2,"outline");hull(-4,-82,3,-80,1,f%3===1?"glow":"orange");
 if(r===1||r===2){const side=r===1?1:-1;rect(side*27-2,-5+(f%2)*2,4,3,"orange")}
 if(r===3){rect(31,-47-f*2,7,4,"cream")}
 return out;
}
function atlas(){
 const a=P.blank(2);
 for(let r=0;r<11;r++)for(let f=0;f<P.ROWS[r][1];f++){let s=sprite(r,f);if(r===0)s=P.translate(s,...offsets[f]);P.putCell(a.pixels,a.width,r,f,s)}
 const mark=new Uint8ClampedArray(P.W*P.H*4);mark.set([238,149,88,255],(35*P.W+30)*4);P.putCell(a.pixels,a.width,0,7,mark);return a;
}
return {atlas,sprite,offsets};
});
