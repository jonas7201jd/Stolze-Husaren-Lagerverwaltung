"""Offline-Test im separaten Profil, optional mit dem ZIP von Sprint 4."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import sys
import zipfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"
HEADERS = ["Verwaltungsart", "Inventarnummer", "Kategorie", "Menge", "Einheit",
           "Bezeichnung", "Größe", "Lagerort", "Zustand"]

def seed(p):
    p.evaluate("""async () => {
      for (const [name,parentId] of [["Nord",null],["Zone","LO-0001"],["Fach","LO-0002"],["Süd",null]]) {
        const {revision}=await catalogDB.locations();
        await catalogDB.locations({revision,id:null,fields:{name,description:"",parentId}});
      }
      for (const [name,quantity,locationId] of [["Öse",10,"LO-0003"],["Zelt",2,"LO-0002"],["Anker",1,"LO-0004"]]) {
        const fields={name,quantity,locationId,managementType:quantity===1?"SINGLE":"QUANTITY",
          description:quantity===10?"Probe <b>rot</b>":"",size:"",unitId:1,categoryId:quantity===2?2:1,
          availability:quantity===1?"UNAVAILABLE":"AVAILABLE"};
        await catalogDB.inventory({original:null,fields});
      }
    }""")

def exercise(p):
    rows = p.locator("#records tr")
    heads = p.locator("#headers button")
    expect(rows).to_have_count(3)
    expect(heads).to_have_text(HEADERS)
    expect(p.locator("#editItem")).to_be_disabled()
    expect(rows.first.locator("[data-key=location]")).to_have_text("Nord")
    expect(rows.first.get_by_role("img")).to_have_accessible_name("Mengenverwaltung")
    rows.first.click()
    expect(p.locator("#facts")).to_contain_text("Nord › Zone › Fach")
    expect(p.locator("#facts")).to_contain_text("Probe <b>rot</b>")
    expect(p.locator("#facts b")).to_have_count(0)
    expect(p.locator("#facts dt")).to_have_count(13)
    rows.last.press("Enter")
    expect(p.locator("#facts")).to_contain_text("Einzelverwaltung")
    expect(p.locator("#facts")).to_contain_text("Nicht angegeben")
    p.click("#closeDetails")
    expect(p.locator("#itemDetails")).to_be_hidden()
    p.select_option("#byLocation","LO-0001")
    expect(rows).to_have_count(2)
    p.select_option("#byCategory","1")
    p.select_option("#byType","QUANTITY")
    p.select_option("#byState","AVAILABLE")
    p.fill("#query","fAcH rot")
    expect(rows).to_have_count(1)
    rows.first.click()
    p.select_option("#byState","UNAVAILABLE")
    expect(rows).to_have_count(0)
    expect(p.locator("#noRows")).to_contain_text("Keine Treffer")
    expect(p.locator("#itemDetails")).to_be_hidden()
    expect(p.locator("#deleteItem")).to_be_disabled()
    p.click("#clearFilters")
    p.click("th[data-key=name] button")
    expect(p.locator("td[data-key=name]")).to_have_text(["Anker","Öse","Zelt"])
    for order in (["1","2","10"],["10","2","1"]):
        p.click("th[data-key=quantity] button")
        expect(p.locator("td[data-key=quantity]")).to_have_text(order)
    name = p.locator("th[data-key=name]")
    grip = name.locator(".resize")
    width = name.bounding_box()["width"]
    rect = grip.bounding_box()
    x, y = rect["x"] + 6, rect["y"] + 10
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x+72, y, steps=4)
    p.mouse.up()
    expect(p.locator("#columns")).to_be_enabled()
    assert abs(name.bounding_box()["width"] - width - 72) < 1
    grip.press("ArrowLeft")
    expect(p.locator("#columns")).to_be_enabled()
    assert abs(name.bounding_box()["width"] - width - 62) < 1
    p.evaluate("w=>sessionStorage.setItem('testWidth',w)", name.bounding_box()["width"])
    p.click("#columns")
    controls=p.locator("#columnList li")
    controls.last.locator("input").check()
    controls.first.locator("input").uncheck()
    p.get_by_role("button",name="Beschreibung nach oben").click()
    controls.nth(5).drag_to(controls.nth(1))
    expect(controls.nth(1)).to_contain_text("Bezeichnung")
    p.click("#applyColumns")
    expect(heads.first).to_have_text("Bezeichnung")
    expect(heads.nth(7)).to_have_text("Beschreibung")
    p.reload()
    verify(p)
    assert p.locator("th[data-key=name]").bounding_box()["width"] == p.evaluate("Number(sessionStorage.testWidth)")

def verify(p):
    expect(p.locator("#headers button").first).to_have_text("Bezeichnung")
    expect(p.locator("td[data-key=quantity]")).to_have_text(["10","2","1"])
    expect(p.locator("th[data-key=description]")).to_have_count(1)
    expect(p.locator("th[data-key=managementType]")).to_have_count(0)
    assert p.locator("th[data-key=name]").bounding_box()["width"] == p.evaluate("async ()=>(await catalogDB.tableSettings()).widths.name")

def finish(p):
    verify(p)
    p.click("#columns")
    for checkbox in p.locator("#columnList input:checked").all()[::-1]:
        checkbox.uncheck()
    p.click("#applyColumns")
    expect(p.locator("#noRows")).to_contain_text("Alle Spalten ausgeblendet")
    p.click("#columns")
    p.click("#defaults")
    p.click("#applyColumns")
    expect(p.locator("#headers button")).to_have_text(HEADERS)
    expect(p.locator("#items")).to_have_css("table-layout","auto")
    p.click("#records tr:first-child")
    p.click("#editItem")
    p.fill('#itemDialog [name="name"]',"Neuer Name")
    p.click("#itemDialog .action")
    expect(p.locator("#facts")).to_contain_text("Neuer Name")
    p.click("#deleteItem")
    p.click("#confirmation .action")
    expect(p.locator("#records tr")).to_have_count(2)
    expect(p.locator("#itemDetails")).to_be_hidden()
    expect(p.locator("#facts")).to_be_empty()
    p.evaluate("""() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        const request = put.apply(this,args);
        if (this.name === "settings") request.onsuccess = () => this.transaction.abort();
        return request;
      };
    }""")
    p.click("th[data-key=name] button")
    expect(p.locator("#settingsStatus")).to_contain_text("nicht gespeichert")
    expect(p.locator("th[data-key=inventoryNumber]")).to_have_attribute("aria-sort","ascending")

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    errors=[]
    for step in range(3):
        root=ROOT
        if not step and len(sys.argv)>1:
            root=Path(tmp)/"sprint4"
            with zipfile.ZipFile(sys.argv[1]) as archive:
                archive.extractall(root)
        ctx=pw.chromium.launch_persistent_context(Path(tmp)/"profile", executable_path=shutil.which("chromium"),
                                                  offline=True,viewport={"width":1366,"height":768})
        p=ctx.pages[0]
        p.set_default_timeout(5000)
        p.on("pageerror",lambda e: errors.append(e))
        p.on("request",lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        p.route(ORIGIN+"**",lambda r:r.fulfill(path=root/r.request.url.split("#")[0][len(ORIGIN):]))
        p.goto(ORIGIN+"index.html")
        if not step:
            seed(p)
        else:
            p.click('a[href="#inventar"]')
            (exercise if step==1 else finish)(p)
        ctx.close()
        assert not errors,errors
print("Tabellentests bestanden")
