"""Render the same six 192×208 cells from the actual exported PNGs, not an illustration."""
from pathlib import Path
import json, subprocess
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parent.parent
assets=root/"examples/lamp"; docs=root/"docs"
info=json.loads((assets/"measurements.json").read_text())
raw=[Image.open(assets/k).convert("RGBA") for k in ("lamp-original.png","lamp-aligned.png")]
def font(size,bold=False):
    choices=["/usr/share/fonts/truetype/dejavu/DejaVuSans"+("-Bold" if bold else "")+".ttf","/Library/Fonts/Arial.ttf","C:/Windows/Fonts/arial.ttf"]
    return next((ImageFont.truetype(p,size) for p in choices if Path(p).exists()),ImageFont.load_default(size=size))
F={i:font(i) for i in (15,18,20,22,24,28)};F[30]=font(30,True)
def frame(n):
    W,H=920,560; out=Image.new("RGB",(W,H),"#192021");d=ImageDraw.Draw(out)
    d.text((26,14),"PetForge",font=F[30],fill="#eeeadb");d.text((179,27)," /   FRAME REGISTRATION",font=F[18],fill="#b3c7b5")
    d.text((26,59),"Clockwork lamp",font=F[22],fill="#edeadb");d.text((26,92),"A synthetic idle loop with four misplaced frames.",font=F[18],fill="#bcc6ba")
    for j,(left,color,title) in enumerate(((26,"#edb282","BEFORE"),(471,"#b0dabd","AFTER"))):
        d.rounded_rectangle((left,135,left+423,458),5,fill="#232d2c",outline="#56645e",width=1)
        d.ellipse((left+14,150,left+23,159),fill=color);d.text((left+34,144),title,font=F[18],fill=color)
        # Show a common crop with a fixed origin; never recenter the individual poses.
        crop=(33,48,159,180);factor=2
        row=[info["before"],info["after"]][j]; c=raw[j].crop((n*192,0,(n+1)*192,208)).crop(crop).resize(((crop[2]-crop[0])*factor,(crop[3]-crop[1])*factor),Image.Resampling.NEAREST)
        ax,ay=left+87,171;cw,ch=c.size
        d.rectangle((ax,ay,ax+cw,ay+ch),fill="#182123")
        for x in range(ax,ax+cw+1,16): d.line((x,ay,x,ay+ch),fill="#243032")
        for y in range(ay,ay+ch+1,16): d.line((ax,y,ax+cw,y),fill="#243032")
        cx=ax+(96-crop[0])*factor;baseline=ay+(153-crop[1])*factor
        for x in range(ax,ax+cw,9):d.line((x,baseline,min(ax+cw,x+4),baseline),fill=color)
        for y in range(ay,ay+ch,9):d.line((cx,y,cx,min(ay+ch,y+4)),fill=color)
        out.paste(c,(ax,ay),c)
        d.text((left+12,434),f"X span {row['spanX']} px   /   Y span {row['spanY']} px",font=F[15],fill=color)
    d.text((26,478),f"Frame  {n+1:02d} / 06",font=F[22],fill="#edeadb")
    for i in range(6):d.rounded_rectangle((220+i*42,483,252+i*42,499),2,fill="#dbaf82" if i==n else "#54605b")
    d.text((26,522),"From exported PNG cells. Same crop, scale and playback clock on both sides.",font=F[15],fill="#bbc4b8")
    return out
frames=[frame(i) for i in range(6)];frames[2].save(docs/"lamp-registration.png")
# A shared palette prevents palette flicker; each original pose lasts 250 ms.
strip=Image.new("RGB",(920,560*6));[strip.paste(v,(0,560*i)) for i,v in enumerate(frames)]
pal=strip.quantize(192,method=Image.Quantize.MEDIANCUT)
g=[v.quantize(palette=pal,dither=Image.Dither.NONE) for v in frames]
g[0].save(docs/"PetForge-motion.gif",save_all=True,append_images=g[1:],duration=250,loop=0,disposal=1,optimize=True)
p=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pixel_format","rgb24","-video_size","920x560","-framerate","4","-i","pipe:0","-an","-vf","fps=24","-c:v","libx264","-pix_fmt","yuv420p","-crf","17","-preset","medium","-movflags","+faststart",str(docs/"PetForge-motion.mp4")],stdin=subprocess.PIPE)
for _ in range(4):
    for im in frames:p.stdin.write(im.tobytes())
p.stdin.close()
if p.wait():raise RuntimeError("ffmpeg encoding failed")
