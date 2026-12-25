"""Independently check browser-harness downloads against the fixture; requires Pillow."""
import io,json,sys,zipfile
from pathlib import Path
from PIL import Image,ImageChops
root=Path(__file__).resolve().parent.parent; fixture=root/"examples/lamp"; target=Path(sys.argv[1])
def px(path):
    im=Image.open(path);im.load();assert im.mode=="RGBA" and im.size==(1536,2288)
    return im
def equal(a,b):return a.tobytes()==b.tobytes()
raw=px(fixture/"lamp-original.png");repaired=px(fixture/"lamp-aligned.png")
assert equal(raw,px(target/"ui-original.png"));assert equal(repaired,px(target/"ui-edited.png"))
for fn,name in ((target/"ui-export.zip","my-pet"),(fixture/"sample-pet.zip","lamp-test")):
    with zipfile.ZipFile(fn) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist())=={f"{name}/pet.json",f"{name}/spritesheet.png"}
        m=json.loads(archive.read(f"{name}/pet.json"));assert m["id"]==name and m["spriteVersionNumber"]==2 and m["spritesheetPath"]=="spritesheet.png"
        assert equal(repaired,px(io.BytesIO(archive.read(f"{name}/spritesheet.png"))))
report=json.loads((target/"petforge-report.json").read_text());assert report["format"]=="petforge-qa-2" and report["present"]==73 and not report["issues"]
changed=[]
for r in range(11):
    for c in range(8):
        box=(c*192,r*208,(c+1)*192,(r+1)*208)
        if not equal(raw.crop(box),repaired.crop(box)):changed.append((r,c+1))
assert changed==[(0,2),(0,3),(0,4),(0,5),(0,7),(0,8)]
assert changed==[(e["row"],e["frame"]) for e in report["changedCells"]]
assert any(not equal(raw.crop((0,0,192,208)),repaired.crop((i*192,0,(i+1)*192,208))) for i in (1,2,3,4,5))
print("PASS: source and edited PNGs pixel-for-pixel; exactly 6 changed cells; 2 ZIPs fully decoded, CRC valid, manifest matches image, report agrees.")
