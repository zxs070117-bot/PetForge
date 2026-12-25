"use strict";
(()=>{
const P=window.PetForge,S=window.PetStudio,F=window.PetFixture,$=id=>document.getElementById(id);
const zh={kicker:"逐帧校准",title:"精灵动画校准台",intro:"找出跳了一下的那帧，把它挪回来。不用重画。",open:"打开精灵图",sample:"试用小灯示例",blank:"新建空图",motion:"动作对照",row:"动作",original:"原图",work:"工作副本",pause:"暂停",play:"播放",guide:"参考线",measure:"这一排晃了多少？",xspan:"轮廓中心的左右跨度",yspan:"轮廓底边的上下跨度",spanHelp:"箭头两边是整排动作在修改前、后的数值。跳跃本来就该有高低，不必归零。",move:"微调当前帧",stepSize:"步长",moveHelp:"点下面的帧格可定格。帧格有焦点时，方向键也能移动图像。",undo:"撤销",redo:"重做",inspect:"检查整张图",align:"对齐当前行（仅待机、等待）",clear:"清除保留格里的杂点",neutral:"用首帧待机补空白中立格",proposal:"列出建议改动",apply:"应用到副本",sheet:"展开所有帧",gridHelp:"一格就是一帧。点它可在上方查看；窄屏向右滑看余下的格子。",export:"保存副本",png:"下载 PNG",json:"改动记录",pngHelp:"PNG 保存当前副本。改动记录会列出改了哪几帧，以及修改前后的像素位置。",pack:"打包成宠物文件",name:"名称",description:"介绍（可空）",reviewed:"已人工核对动作、视线方向和素材使用权。",zip:"下载 ZIP",packHelp:"先处理红色错误。像素检查不代表能成功安装，也判断不了角色在看哪儿。",importRow:"导入一组动作",stripHelp:"可选带透明间隔的横条图，或按播放顺序命名的等大单帧图。单帧图共用原点和比例；横条图共用比例和基线。",replace:"允许替换这行已有帧",strip:"选择横条图",separate:"选择多张单帧图",footer:"图片只在当前标签页处理。关闭前记得下载副本。"};
const en={};document.querySelectorAll("[data-t]").forEach(e=>en[e.dataset.t]=e.textContent);en.play="Play";const labels=["待机","向右跑","向左跑","招手","跳跃","失败","等待","忙碌","复核","视线 0–157.5°","视线 180–337.5°"];
let lang=navigator.language?.toLowerCase().startsWith("zh")?"zh":"en",model=null,row=0,frame=0,playing=false,tick=0,file="",fixture=false,proposal=null,busy=false,shownKey="",gridKey="",ordinal=0,issueKey="",timer=null;
const L=(a,b)=>lang==="zh"?b:a;const t=k=>lang==="zh"?(zh[k]||en[k]):en[k];const rowLabel=n=>lang==="zh"?labels[n]:P.ROWS[n][0];const unit=v=>v===null?"—":String(v);
function status(a,b,err=false){const s=$("status");s.textContent=L(a,b);s.className="status"+(err?" error":"");s.setAttribute("role",err?"alert":"status")}
function busyGuard(fn){return async(...args)=>{if(busy)return;busy=true;try{await fn(...args)}catch(e){let code=String(e?.message||e);let mapped=({EMPTY:"空白帧没有可移动的像素。",RESERVED:"保留格不能用作动作帧。",STALE:"副本已变动，请重新列出建议。",STEP:"步长应为不超过 12 的整数。",TOO_LARGE:"本次改动超过撤销缓存，请分批操作。","Translation would clip pixels":"移动后会裁掉像素，已取消。",FORMAT:"图集尺寸不符合 v1/v2 规格。",OCCUPIED:"这行已有图像；要替换请先勾选允许替换。",FILES:"选择的图片数量与该行必需帧数不同。",FORMAT_FILE:"请选择不超过 20 MiB 的 PNG 或 WebP。",SIZE:"图像过大或尺寸不正确。",DECODE:"无法解码这张图片。",REVIEW:"请先解决错误并勾选人工核对。",ENCODE:"PNG 编码失败。",SAME_NAME:"单帧文件名重复，请给每帧不同的编号。","ID: 1–64 lowercase letters, digits or hyphens":"ID 仅限小写字母、数字和短横线，长度 1–64，不能以短横线开头。","Name or description length is invalid":"名称不能为空或超过 100 字符，描述最多 500 字符。","Foreground touches source edge; cannot determine whether it is clipped":"图像紧贴原图边缘，无法判断是否被裁掉。请加透明边距。","All individual frames must share a canvas size to preserve motion":"单帧图画布尺寸不同，请先统一尺寸。","A frame is missing, touches the edge or has a painted background":"有帧为空、紧贴边缘或几乎没有透明背景。"})[code]||(code.startsWith("Detected ")?"透明间隔分出的姿态数不对。请改用单帧导入。":code);
 let eng=({EMPTY:"This frame is empty.",RESERVED:"Unused cells cannot be nudged.",STALE:"The copy changed. Preview the edits again.",STEP:"Choose a whole-pixel step up to 12.",TOO_LARGE:"This edit exceeds the undo budget. Work in smaller batches.",FORMAT:"Expected 1536×1872 or 1536×2288.",OCCUPIED:"The row is occupied. Enable replacement first.",FILES:"The number of files must match the row's frame count.",FORMAT_FILE:"Choose a PNG or WebP up to 20 MiB.",SIZE:"Invalid dimensions or image too large.",DECODE:"Could not decode this image.",REVIEW:"Resolve errors and confirm visual review first.",ENCODE:"PNG encoding failed.",SAME_NAME:"Give each frame a distinct numbered filename."})[code]||code;status(eng,mapped,true)}finally{busy=false}}}
function cv(w=P.W,h=P.H){let c=document.createElement("canvas");c.width=w;c.height=h;return c}
function img(c,p,w=P.W,h=P.H){c.width=w;c.height=h;c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(p),w,h),0,0);return c}
function cell(a,r,c){return P.getCell(a,model.width,r,c)}
function decode(f){return new Promise((ok,no)=>{if(!f||!/\.(png|webp)$/i.test(f.name)||f.size>20*1024*1024)return no(Error("FORMAT_FILE"));const i=new Image(),u=URL.createObjectURL(f);i.onload=()=>{URL.revokeObjectURL(u);return (i.naturalWidth*i.naturalHeight>16000000||i.naturalWidth<1||i.naturalHeight<1)?no(Error("SIZE")):ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no(Error("DECODE"))};i.src=u})}
function pixels(im){const c=cv(im.naturalWidth,im.naturalHeight),ctx=c.getContext("2d");ctx.drawImage(im,0,0);return {width:c.width,height:c.height,pixels:ctx.getImageData(0,0,c.width,c.height).data,canvas:c}}
function clean(){proposal=null;$("proposal").hidden=true;$("reviewed").checked=false}
function pick(r,c,run=false){row=r;frame=c;playing=run;$("state").value=String(r);invalidatePlan();render();}
function invalidatePlan(){proposal=null;$("proposal").hidden=true}
function options(sel){sel.replaceChildren(...Array.from({length:model.height/P.H},(_,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=rowLabel(i);return o}))}
function install(a,n,isDemo=false){model=new S.Session(a);ordinal++;file=n;fixture=isDemo;row=0;frame=isDemo?2:0;playing=isDemo&&!(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);shownKey=gridKey=issueKey="";clean();$("align").checked=true;$("clear").checked=true;$("neutral").checked=true;
 if(isDemo){model.apply(model.propose(0,{align:true,neutral:true,clear:true}));}
 options($("state"));options($("rowTarget"));$("state").value="0";$("rowTarget").value="0";render();
}
let cachedRow="",poses=[];
function stage(c,pose,reference,which){
 const g=c.getContext("2d");g.fillStyle="#182123";g.fillRect(0,0,P.W,P.H);
 if($("guides").checked){g.strokeStyle="#283335";g.lineWidth=1;g.beginPath();for(let x=0;x<P.W;x+=16){g.moveTo(x+.5,0);g.lineTo(x+.5,P.H)}for(let y=0;y<P.H;y+=16){g.moveTo(0,y+.5);g.lineTo(P.W,y+.5)}g.stroke();
  if(reference.baseline!==null){g.setLineDash([4,3]);g.strokeStyle=which?"#83ae99":"#af926e";g.beginPath();g.moveTo(0,reference.baseline+.5);g.lineTo(P.W,reference.baseline+.5);g.moveTo(reference.center+.5,0);g.lineTo(reference.center+.5,P.H);g.stroke();g.setLineDash([]);}
 }
 g.drawImage(pose,0,0);
}
function display(){if(!model)return;const m=model.report,base=model.initialReport,orig=base.cells[row*8+frame],work=m.cells[row*8+frame],ref=base.rows[row];const key=[ordinal,model.revision,row].join(":");if(cachedRow!==key){poses=[];cachedRow=key}if(!poses[frame])poses[frame]=[img(cv(),cell(model.original,row,frame)),img(cv(),cell(model.pixels,row,frame))];stage($("before"),poses[frame][0],ref,false);stage($("after"),poses[frame][1],ref,true);
 $("current").textContent=(frame+1)+" / "+(frame<P.ROWS[row][1]?P.ROWS[row][1]:8);$("play").textContent=playing?t("pause"):t("play");
 const n=(a,b)=>unit(a)+" → "+unit(b)+" px";$("spanX").textContent=n(ref.centerSpread,m.rows[row].centerSpread);$("spanY").textContent=n(ref.baselineSpread,m.rows[row].baselineSpread);
 $("frameDetail").textContent=L("Frame ","第 ")+(frame+1)+L(" · center X: "," 帧 · 中心 X：")+n(orig.cx,work.cx)+L(" · base Y: "," · 底边 Y：")+n(orig.baseline,work.baseline);
 for(const b of $("film").children){b.classList.toggle("active",Number(b.dataset.f)===frame);b.setAttribute("aria-pressed",Number(b.dataset.f)===frame?"true":"false")}
 for(const id of ["left","right","up","down"])$(id).disabled=work.role==="reserved"||!work.raw;
}
function issueName(i){
 const d=({missing:"必要帧为空",sparse:"可见像素不足 64 个",neutral:"中立格为空",reserved:"保留格有非透明像素",edge:"可见像素贴边，检查是否被裁切","faint-edge":"微透明像素贴边",opaque:"轮廓占满画布，检查背景",static:"这一行动作的帧完全相同",jump:"抬升不到 8 px，请检查跳跃动作",baseline:"底边跨度超过 10 px",center:"横向中心跨度超过 16 px",scale:"各帧轮廓高度相差超过 20%","jump-scale":"跳跃与待机的高度相差超过 15%"})[i.code];
 return L(i.detail,d||i.detail);
}
function renderIssues(){const el=$("issues"),a=model.report.issues,k=ordinal+":"+model.revision+":"+lang;if(issueKey===k)return;issueKey=k;el.replaceChildren();
 for(const issue of a){const b=document.createElement("button");b.className=issue.severity==="error"?"err":"warn";b.textContent=(issue.severity==="error"?"× ":"△ ")+(issue.row==null?"":rowLabel(issue.row)+(issue.col==null?"":" #"+(issue.col+1))+" · ")+issueName(issue);b.onclick=()=>{if(issue.row!==null){pick(issue.row,issue.col??0);$("motionTitle").scrollIntoView?.({block:"start"})}};el.append(b)}
 if(!a.length){const line=document.createElement("p");line.className="hint";line.textContent=L("No pixel flags in this copy.","这份副本没有触发像素警告。");el.append(line)}
}
function renderGrid(){if(!$("atlasDetails").open)return;const k=[ordinal,model.revision,lang,row,frame].join(":");if(gridKey===k)return;gridKey=k;const target=$("grid"),f=document.createDocumentFragment();for(let r=0;r<model.height/P.H;r++){const lab=document.createElement("span");lab.className="rowlabel";lab.textContent=rowLabel(r);f.append(lab);
  for(let c=0;c<8;c++){const b=document.createElement("button"),it=model.report.cells[r*8+c];b.className="tile"+(r===row&&c===frame?" selected":"");b.dataset.role=it.role;b.dataset.sev=model.report.issues.some(i=>i.row===r&&i.col===c&&i.severity==="error")?"error":"ok";b.setAttribute("aria-label",rowLabel(r)+" #"+(c+1));b.append(img(cv(),cell(model.pixels,r,c)));b.onclick=()=>{pick(r,c);$("motionTitle").scrollIntoView?.({block:"start"})};f.append(b)}}
 target.replaceChildren(f)}
function render(){const report=model.report,r=report.rows[row];const k=[ordinal,model.revision,row,lang].join(":");if(shownKey!==k){shownKey=k;const f=$("film");f.replaceChildren();for(let c=0;c<r.expected;c++){const b=document.createElement("button"),s=document.createElement("span");b.dataset.f=String(c);s.textContent=String(c+1).padStart(2,"0");b.setAttribute("aria-label",rowLabel(row)+" #"+(c+1));b.append(img(cv(),cell(model.pixels,row,c)),s);b.onclick=()=>{frame=c;playing=false;display()};f.append(b)}}
 $("fileName").textContent=(fixture?L("Sample / clockwork lamp","合成示例 / 校准小灯"):file)+" · "+model.width+" × "+model.height;$("counts").textContent=report.present+"/"+report.required+L(" frames · "," 帧 · ")+report.issues.filter(i=>i.severity==="error").length+L(" errors"," 错误");
 $("undo").disabled=!model.undoStack.length;$("redo").disabled=!model.redoStack.length;$("exportZip").disabled=!report.valid||!$("reviewed").checked;renderGrid();renderIssues();display();
}
function localize(){document.documentElement.lang=lang==="zh"?"zh-CN":"en";document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t(e.dataset.t));$("language").textContent=lang==="zh"?"EN":"中文";
 const accessible={up:["Move up","上移"],down:["Move down","下移"],left:["Move left","左移"],right:["Move right","右移"],prev:["Previous frame","上一帧"],step:["Next frame","下一帧"],before:["Original frame","原始帧"],after:["Edited frame","修改后的帧"],film:["Frame strip","动作帧列表"]};
 for(const [id,names] of Object.entries(accessible))$(id).setAttribute("aria-label",L(...names));
 if(model){const target=$("rowTarget").value;options($("state"));options($("rowTarget"));$("state").value=String(row);$("rowTarget").value=target||"0";invalidatePlan();render()}}
function nudge(dx,dy){return busyGuard(async()=>{playing=false;const s=Number($("amount").value||1);model.nudge(row,frame,dx*s,dy*s);clean();render();status("Moved frame "+(frame+1)+". Undo to compare.","已移动第 "+(frame+1)+" 帧。可点撤销查看刚才的位置。");})}
for(const [id,dx,dy] of [["up",0,-1],["down",0,1],["left",-1,0],["right",1,0]])$(id).onclick=nudge(dx,dy);
$("film").addEventListener("keydown",e=>{const id=({ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"})[e.key];if(id&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$(id).click()}});
$("state").onchange=()=>pick(Number($("state").value),0,false);$("guides").onchange=display;$("atlasDetails").ontoggle=renderGrid;
$("play").onclick=()=>{playing=!playing;if(frame>=P.ROWS[row][1])frame=0;display()};for(const [id,d] of [["step",1],["prev",-1]])$(id).onclick=()=>{playing=false;const n=P.ROWS[row][1];frame=((frame+d)%n+n)%n;display()};
timer=setInterval(()=>{if(model&&playing&&!document.hidden){frame=(frame+1)%P.ROWS[row][1];display()}},165);
$("undo").onclick=()=>{if(model.undo()){clean();render();status("Last edit undone.","已撤销上一步。")}};$("redo").onclick=()=>{if(model.redo()){clean();render();status("Edit restored.","已重做。")}};
function allowReplace(){return fixture||!model||(!model.undoStack.length&&!model.forgotten)||window.confirm(L("Discard edits in this tab and open another sheet? Download the PNG first if you want to keep them.","打开另一张图会丢弃当前副本的修改。需要保留请先下载 PNG。继续吗？"))}
function demo(){if(!allowReplace())return;install(F.atlas(),"",true);status("Synthetic lamp: four misplaced frames are corrected on the right. Undo to try the repair yourself.","合成小灯有 4 帧错位，右栏已对齐。点「撤销」，就能自己试一遍。")}
$("demo").onclick=demo;$("new").onclick=()=>{if(!allowReplace())return;install(P.blank(),"v2");status("Blank sheet. Open “Import one action” to start.","已新建空图。展开「导入一组动作」放入第一排图。")};
$("language").onclick=()=>{lang=lang==="zh"?"en":"zh";localize();if(fixture)status("Original on the left. Edits on the right.","左边是原图，右边是修改后的副本。");else status("Language changed.","已切换语言。")};
$("reviewed").onchange=()=>{$("exportZip").disabled=!model.report.valid||!$("reviewed").checked};
["align","neutral","clear"].forEach(id=>$(id).onchange=invalidatePlan);
$("plan").onclick=()=>{proposal=model.propose(row,{align:$("align").checked,neutral:$("neutral").checked,clear:$("clear").checked});const lines=proposal.ops.map(o=>rowLabel(o.row)+" #"+(o.col+1)+": "+(o.kind==="translate"?("Δx "+o.dx+", Δy "+o.dy+" px"):o.kind==="clear"?L("clear unused cell","清空保留格"):L("copy first idle frame","复制待机首帧")));$("proposal").hidden=false;$("apply").disabled=!lines.length;$("planList").textContent=lines.join("\n")||L("No eligible changes. Use the frame controls for a deliberate move.","没有符合条件的改动。如需调整，请逐帧微调。")};
$("apply").onclick=busyGuard(async()=>{const n=model.apply(proposal);clean();render();status("Edited "+n+" cells. Original unchanged.","已修改 "+n+" 个格子，原图保持不变。")});
async function openFile(f){if(!f||!allowReplace())return;const im=await decode(f);if(!P.version(im.naturalWidth,im.naturalHeight))throw Error("FORMAT");install(pixels(im),f.name);status("File open. No edits applied.","已打开精灵图，尚未改动任何一帧。")}
$("atlasFile").onchange=busyGuard(async()=>{try{await openFile($("atlasFile").files?.[0])}finally{$("atlasFile").value=""}});
const drop=$("drop");drop.addEventListener("dragover",e=>e.preventDefault());drop.addEventListener("drop",e=>{e.preventDefault();busyGuard(()=>openFile(e.dataTransfer.files[0]))()});
function place(sources,boxes,r){const changes=boxes.map((b,i)=>{const c=cv(),g=c.getContext("2d");g.imageSmoothingEnabled=false;g.drawImage(sources[i].canvas,b.sx,b.sy,b.w,b.h,b.dx,b.dy,b.dw,b.dh);return {row:r,col:i,after:g.getImageData(0,0,P.W,P.H).data}});model.commit("import-row",changes);clean();pick(r,0);$("replace").checked=false;status("Row imported. Undo restores the previous poses.","这排已导入，撤销可恢复导入前的样子。")}
function available(r,count){for(let i=0;i<count;i++)if(model.report.cells[r*8+i].raw&&!$("replace").checked)throw Error("OCCUPIED")}
for(const [id,many] of [["stripFile",false],["multiFile",true]])$(id).onchange=busyGuard(async()=>{try{const fs=Array.from($(id).files||[]);if(!fs.length)return;const r=Number($("rowTarget").value||0),n=P.ROWS[r][1];available(r,n);
 if(many){if(fs.length!==n)throw Error("FILES");if(new Set(fs.map(f=>f.name)).size!==n)throw Error("SAME_NAME");fs.sort((a,b)=>a.name.localeCompare(b.name,"en",{numeric:true})||(a.name<b.name?-1:1));const ims=[];for(const f of fs){const im=await decode(f);if(im.naturalWidth*im.naturalHeight>4e6)throw Error("SIZE");ims.push(pixels(im))}place(ims,P.layoutSeparate(ims,n),r)}
 else{const im=pixels(await decode(fs[0]));place(Array(n).fill(im),P.splitStrip(im.pixels,im.width,im.height,n),r)}}finally{$(id).value=""}});
function download(payload,name,type){const b=payload instanceof Blob?payload:new Blob([payload],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function png(){return new Promise((ok,no)=>img(cv(),model.pixels,model.width,model.height).toBlob(b=>b?ok(b):no(Error("ENCODE")),"image/png"))}
$("exportPng").onclick=busyGuard(async()=>download(await png(),"spritesheet-edited.png","image/png"));
$("exportReport").onclick=()=>download(JSON.stringify({format:"petforge-qa-2",version:model.report.version,dimensions:[model.width,model.height],required:model.report.required,present:model.report.present,changedCells:model.changes(),before:model.initialReport.rows,after:model.report.rows,issues:model.report.issues,notice:"Zero-based row, one-based frame. Centers and bottom edges describe visible alpha >16. No installation or pose validation."},null,2),"petforge-report.json","application/json");
$("exportZip").onclick=busyGuard(async()=>{if(!model.report.valid||!$("reviewed").checked)throw Error("REVIEW");const m=P.manifest($("petId").value,$("petName").value,$("description").value,model.report.version),b=await png();if(b.size>20*1024*1024)throw Error("SIZE");
 download(P.zipStore([{name:m.id+"/pet.json",data:JSON.stringify(m,null,2)+"\n"},{name:m.id+"/spritesheet.png",data:new Uint8Array(await b.arrayBuffer())}]),m.id+".zip","application/zip");status("ZIP downloaded; nothing was installed.","已下载 ZIP，未执行安装。")});
localize();demo();
})();
