"""T16 mit temporärem Profil und optionalem Sprint-5-ZIP als Vorversion."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import sys
import zipfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"

def seed(page):
    page.evaluate("""async () => {
      for (const [name,parentId] of [["Nord",null],["Zone","LO-0001"],["Fach","LO-0002"],["Süd",null]]) {
        const {revision}=await catalogDB.locations();
        await catalogDB.locations({revision,id:null,fields:{name,description:"",parentId}});
      }
      for (const [name,quantity,unitId,categoryId] of [["A",20,2,1],["B",999,3,1],["C",1,1,2]]) {
        const fields={name,quantity,unitId,categoryId,locationId:"LO-0003",description:"",size:"",
          managementType:quantity===1?"SINGLE":"QUANTITY",
          availability:quantity===1?"UNAVAILABLE":"AVAILABLE"};
        await catalogDB.inventory({original:null,fields});
      }
    }""")

def check(page, counts, shares):
    expect(page.locator("#overview")).to_be_visible()
    expect(page.locator(".metrics dd")).to_have_text(counts)
    expect(page.locator(".legend dd")).to_have_text(shares)
    assert "NaN" not in page.inner_text("#dashboard")

def exercise(p):
    check(p,["3","2","2","1"],["2 · 66,7 %","1 · 33,3 %"])
    expect(p.locator("#categoryBars dt").first).to_have_text("Uniformen")
    expect(p.locator("#categoryBars dd")).to_have_text(["2","1","0","0","0","0"])
    for width in [1366, 1024, 390]:
        p.set_viewport_size({"width":width, "height":768})
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.set_viewport_size({"width":1366,"height":768})
    p.click('a[href="#inventar"]')
    p.select_option("#byState","UNAVAILABLE")
    expect(p.locator("#records tr")).to_have_count(1)
    p.click('a[href="#dashboard"]')
    check(p,["3","2","2","1"],["2 · 66,7 %","1 · 33,3 %"])
    p.click('a[href="#inventar"]')
    p.click("#records tr")
    p.click("#editItem")
    p.select_option('#itemDialog [name="availability"]',"AVAILABLE")
    p.click("#itemDialog .action")
    expect(p.locator("#itemDialog")).to_be_hidden()
    p.click('a[href="#dashboard"]')
    check(p,["3","2","3","0"],["3 · 100 %","0 · 0 %"])
    p.evaluate("""async () => {
      const data = await catalogDB.inventory();
      await catalogDB.change("categories",data.categories.find(c=>c.id===1),"<b>Test</b>");
      for (const original of data.positions) {
        await catalogDB.inventory({original,fields:{...original,availability:"UNAVAILABLE"}});
      }
    }""")
    p.reload()
    check(p,["3","2","0","3"],["0 · 0 %","3 · 100 %"])
    expect(p.locator("#categoryBars dt").first).to_have_text("<b>Test</b>")
    expect(p.locator("#categoryBars b")).to_have_count(0)
    p.evaluate("""async () => {
      for (const original of (await catalogDB.inventory()).positions) {
        await catalogDB.inventory({original,fields:null});
      }
    }""")
    p.reload()
    check(p,["0","2","0","0"],["0 · 0 %","0 · 0 %"])
    p.evaluate("""() => {
      catalogDB.inventory=async () => { throw new Error("Lesefehler"); };
      dashboardView.load();
    }""")
    expect(p.locator("#overview")).to_be_hidden()
    expect(p.locator("#dashboardStatus")).to_contain_text("Lesefehler")

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    errors=[]
    for step in range(2):
        root=ROOT
        previous=step==0 and len(sys.argv)>1
        if previous:
            root=Path(tmp)/"sprint5"
            with zipfile.ZipFile(sys.argv[1]) as archive:
                archive.extractall(root)
        ctx=pw.chromium.launch_persistent_context(Path(tmp)/"profile",executable_path=shutil.which("chromium"),
                                                  offline=True,viewport={"width":1366,"height":768})
        p=ctx.pages[0]
        p.set_default_timeout(5000)
        p.on("pageerror",lambda e: errors.append(e))
        p.on("request",lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        p.route(ORIGIN+"**",lambda r:r.fulfill(path=root/r.request.url.split("#")[0][len(ORIGIN):]))
        p.goto(ORIGIN+"index.html")
        if not step:
            if not previous:
                check(p,["0"]*4,["0 · 0 %"]*2)
            seed(p)
        else:
            exercise(p)
        ctx.close()
        assert not errors,errors
print("Dashboardtests bestanden")
