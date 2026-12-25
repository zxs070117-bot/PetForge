"""Pack the application into one local HTML file. No web assets are fetched."""
from pathlib import Path
r=Path(__file__).parent; s=r/"src"; page=(s/"index.html").read_text(encoding="utf8")
for key, fn in (("CSS","style.css"),("CORE","core.js"),("STUDIO","studio.js"),("FIXTURE","fixture.js"),("UI","ui.js")):
    marker="/* INLINE_"+key+" */"
    if page.count(marker)!=1: raise ValueError(marker)
    value=(s/fn).read_text(encoding="utf8")
    page=page.replace(marker,value.replace("</script",r"<\/script") if fn.endswith(".js") else value)
(r/"PetForge.html").write_text(page,encoding="utf8")
