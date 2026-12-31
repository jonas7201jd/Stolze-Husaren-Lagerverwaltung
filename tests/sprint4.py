"""Entwicklertest mit isoliertem Profil und ausschließlich fiktiven Daten."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"

def field(key):
    return p.locator(f'#itemDialog [name="{key}"]')

def choose(key, value):
    field(key).select_option(str(value))

def create(kind, name):
    p.click("#addItem")
    choose("managementType", kind)
    field("name").fill(name)
    choose("categoryId", 1)
    choose("unitId", 1)
    choose("site", "LO-0001")

def submit(number):
    p.click("#itemDialog .action")
    expect(p.locator("#itemStatus")).to_contain_text(number + " gespeichert")
    expect(p.locator("#itemDialog")).to_be_hidden()

def exercise():
    p.click('a[href="#inventar"]')
    expect(p.locator("#itemHint")).to_contain_text("Standort")
    p.evaluate("""async () => {
      for (const [name,parentId] of [["Nord",null],["Zone","LO-0001"],["Fach","LO-0002"],["Süd",null]]) {
        const {revision}=await catalogDB.locations();
        await catalogDB.locations({revision,id:null,fields:{name,description:"",parentId}});
      }
    }""")
    p.reload()
    p.click("#addItem")
    expect(field("quantity")).to_have_value("1")
    expect(field("availability")).to_have_value("AVAILABLE")
    p.click("#itemDialog .action")
    expect(field("managementType")).to_be_focused()
    field("name").fill("   ")
    expect(p.locator("#nameIssue")).not_to_be_empty()
    field("name").press("Enter")
    expect(p.locator("#itemDialog")).to_be_visible()
    p.keyboard.press("Escape")
    p.click("#confirmation .action")
    create("QUANTITY", "Probe A")
    choose("quantity", 24)
    choose("area","LO-0002")
    choose("slot","LO-0003")
    choose("site","LO-0004")
    expect(field("area")).to_have_value("")
    expect(field("slot")).to_be_disabled()
    choose("site","LO-0001")
    choose("area","LO-0002")
    choose("slot","LO-0003")
    field("description").fill("Testbeschreibung")
    field("size").fill("M")
    submit("SH-0001")
    expect(p.locator("#facts")).to_contain_text("Nord › Zone › Fach")
    create("SINGLE","Probe B")
    expect(field("quantity")).to_be_disabled()
    submit("SH-0002")
    p.click("#editItem")
    expect(field("managementType")).to_be_disabled()
    expect(field("inventoryNumber")).not_to_be_editable()
    choose("availability","UNAVAILABLE")
    submit("SH-0002")
    expect(p.locator("#items")).to_contain_text("Nicht verfügbar")
    p.click('#records tr[data-number="SH-0001"]')
    p.click("#editItem")
    expect(field("size")).to_have_value("M")
    expect(field("description")).to_have_value("Testbeschreibung")
    expect(field("slot")).to_have_value("LO-0003")
    choose("quantity",20)
    submit("SH-0001")
    p.click('a[href="#lagerorte"]')
    p.click('[data-id="LO-0003"]')
    expect(p.locator("#positions")).to_contain_text("SH-0001")
    expect(p.locator("#removePlace")).to_be_disabled()
    p.click('a[href="#stammdaten"]')
    for name in ("Uniformen", "Stück"):
        p.get_by_role("button", name="Löschen – " + name, exact=True).click()
        p.click("#confirmation .action")
        expect(p.locator("#notice")).to_contain_text("gesperrt")
    p.click('a[href="#inventar"]')
    p.click('#records tr[data-number="SH-0002"]')
    p.click("#deleteItem")
    expect(p.locator("#consequence")).to_contain_text("SH-0002")
    expect(p.locator("#consequence")).to_contain_text("Probe B")
    p.keyboard.press("Escape")
    expect(p.locator("#records tr")).to_have_count(2)
    p.click("#deleteItem")
    p.click("#confirmation .action")
    expect(p.locator("#records tr")).to_have_count(1)
    p.evaluate("""async () => {
      const row=(await catalogDB.inventory()).positions[0];
      const check=async (patch,original=null) => {
        try { await catalogDB.inventory({original,fields:{...row,...patch}}); }
        catch {return;}
        throw Error("Ungültige Eingabe akzeptiert");
      };
      for (const quantity of [0,1000,1.5,"1"]) await check({quantity});
      for (const patch of [{name:" "},{categoryId:999},{unitId:999},{locationId:"LO-9999"},
          {availability:"X"},{managementType:"X"},{managementType:"SINGLE",quantity:2},
          {size:"a".repeat(65)},{name:"a".repeat(65)},{description:"a".repeat(1025)}]) await check(patch);
      await check({managementType:"SINGLE",quantity:1},row);
      const add=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(...args){
        const req=add.apply(this,args);
        req.onsuccess=()=>this.transaction.abort();
        return req;
      };
    }""")
    create("QUANTITY","Abbruch")
    p.click("#itemDialog .action")
    expect(p.locator("#itemError")).to_contain_text("abgebrochen")
    p.reload()
    expect(p.locator("#records tr")).to_have_count(1)
    create("QUANTITY","A"*64)
    choose("quantity",999)
    field("description").fill("b"*1024)
    field("size").fill("c"*64)
    submit("SH-0003")
    second = ctx.new_page()
    second.goto(ORIGIN+"index.html")
    add = """async () => {
      const fields=(await catalogDB.inventory()).positions[0];
      return (await catalogDB.inventory({original:null,fields})).selected;
    }"""
    p.evaluate("window.pending=("+add+")(); void 0")
    number=second.evaluate(add)
    assert sorted([number,p.evaluate("window.pending")]) == ["SH-0004","SH-0005"]
    second.close()

with TemporaryDirectory() as profile, sync_playwright() as pw:
    for restart in (False,True):
        ctx=pw.chromium.launch_persistent_context(profile,executable_path=shutil.which("chromium"),offline=True)
        ctx.route(ORIGIN+"**",lambda r:r.fulfill(path=ROOT/r.request.url.split("#")[0][len(ORIGIN):]))
        p=ctx.pages[0]
        p.set_default_timeout(5000)
        errors=[]
        p.on("pageerror",lambda e: errors.append(e))
        p.on("request",lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        p.goto(ORIGIN+"index.html")
        if not restart:
            exercise()
        else:
            p.click('a[href="#inventar"]')
            expect(p.locator("#records tr")).to_have_count(4)
            row = p.locator('#records tr[data-number="SH-0001"]')
            expect(row.locator('[data-key=quantity]')).to_have_text("20")
            expect(row.locator('[data-key=unit]')).to_have_text("Stück")
            expect(p.locator("#items")).not_to_contain_text("SH-0002")
        assert not errors,errors
        ctx.close()
print("Inventartests bestanden")
