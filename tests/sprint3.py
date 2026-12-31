"""Offline-Oberflächentest mit eigenem, temporärem Browserprofil."""
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"

def save(page, name, parent=None):
    page.fill("#placeName", name)
    if parent is not None:
        page.select_option("#parentPlace", parent)
    page.click("#placeDialog .action")
    expect(page.locator("#placeDialog")).to_be_hidden()
    expect(page.locator("#placeTitle")).to_have_text(name)

def select(page, number):
    page.click(f'[data-id="LO-{number:04}"]')

def invalid(page, number, parent):
    error = page.evaluate("""async ([id,parentId]) => {
        const {revision} = await catalogDB.locations();
        try {
          await catalogDB.locations({revision,id,fields:{name:"Test",description:"",parentId}});
        } catch (e) { return e.message; }
    }""", [number, parent])
    assert error, (number, parent)

def exercise(p):
    # Simuliert eine bereits geänderte Sprint-2-Datenbank ohne Standardwerte.
    p.evaluate("""() => new Promise((ok,fail) => {
        const req=indexedDB.open("Stolze-Husaren-Lagerverwaltung",1);
        req.onupgradeneeded=()=>{
          for (const type of ["categories","units"]) {
            const store=req.result.createObjectStore(type,{keyPath:"id",autoIncrement:true});
            store.createIndex("key","key",{unique:true});
            store.add(validateLabel("Testwert"));
          }
        };
        req.onerror=fail;
        req.onsuccess=()=>{req.result.close();ok()};
    })""")
    p.click('a[href="#lagerorte"]')
    expect(p.locator("#tree")).to_contain_text("Noch keine")
    for kind in ("categories", "units"):
        assert p.evaluate("t=>catalogDB.list(t)",kind) == [{"id":1,"name":"Testwert","key":"TESTWERT"}]
    p.click("#newPlace")
    for value in ("   ", "a"*65):
        p.fill("#placeName",value)
        p.click("#placeDialog .action")
        expect(p.locator("#placeError")).not_to_be_empty()
    p.fill("#placeName","A")
    p.fill("#placeNotes","b"*1025)
    p.click("#placeDialog .action")
    expect(p.locator("#placeError")).to_contain_text("1024")
    p.fill("#placeNotes","b"*1024)
    save(p,"a"*64)
    p.click("#modify")
    save(p,"Nord")
    p.click("#child")
    save(p,"Zone")
    p.click("#child")
    save(p,"Fach")
    expect(p.locator("#child")).to_be_hidden()
    p.click("#newPlace")
    save(p,"Süd")
    select(p,1)
    expect(p.locator("#removePlace")).to_be_disabled()
    p.click("#modify")
    expect(p.locator("#parentPlace option")).to_have_count(1)
    p.fill("#placeName","Entwurf")
    p.click("#cancelPlace")
    p.click("#confirmation .action")
    expect(p.locator("#placeTitle")).to_have_text("Nord")
    invalid(p,"LO-0001","LO-0004")  # Teilbaum zu tief
    invalid(p,"LO-0002","LO-0003")  # Nachfahre
    invalid(p,"LO-0002","LO-0002")
    invalid(p,None,"LO-0003")
    invalid(p,None,"LO-9999")
    select(p,2)
    p.click("#modify")
    save(p,"Bereich","LO-0004")
    select(p,3)
    expect(p.locator("#placePath")).to_have_text("Übergeordnet: Süd › Bereich")
    expect(p.locator("#placeTitle")).to_have_text("Fach")
    area = p.get_by_role("button", name="Bereich einklappen")
    area.click()
    expect(p.locator('[data-id="LO-0003"]')).to_be_hidden()
    expect(p.locator("#placeTitle")).to_have_text("Bereich")
    expect(p.locator("#placePath")).to_have_text("Übergeordnet: Süd")
    p.get_by_role("button", name="Süd einklappen").press("Enter")
    expect(p.locator("#placePath")).to_be_hidden()
    expect(p.locator('[data-id="LO-0002"]')).to_be_hidden()
    p.get_by_role("button", name="Süd ausklappen").press("Space")
    expect(p.locator('[data-id="LO-0003"]')).to_be_hidden()
    p.get_by_role("button", name="Bereich ausklappen").click()
    select(p,3)
    p.click("#removePlace")
    p.keyboard.press("Escape")
    expect(p.locator("#placeCode")).to_contain_text("LO-0003")
    p.click("#removePlace")
    p.click("#confirmation .action")
    expect(p.locator("#tree [data-id]")).to_have_count(3)
    p.click("#child")
    save(p,"Fach neu")
    expect(p.locator("#placeCode")).to_contain_text("LO-0005")
    p.reload()
    verify(p)

def verify(p):
    select(p,5)
    expect(p.locator("#placePath")).to_have_text("Übergeordnet: Süd › Bereich")
    expect(p.locator("#tree [data-id]")).to_have_count(4)

with TemporaryDirectory() as profile, sync_playwright() as pw:
    for restart in (False,True):
        ctx=pw.chromium.launch_persistent_context(profile,executable_path=shutil.which("chromium"),offline=True)
        page=ctx.pages[0]
        page.set_default_timeout(4000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(e))
        page.on("request", lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        page.route(ORIGIN+"**",lambda r:r.fulfill(path=ROOT/r.request.url.split("#")[0][len(ORIGIN):]))
        # Beim Migrationstest vor dem ersten Datenbankzugriff die alte Version anlegen.
        page.goto(ORIGIN+"index.html#datensicherung")
        if not restart:
            exercise(page)
        else:
            page.click('a[href="#lagerorte"]')
            verify(page)
            assert page.evaluate("""async () => {
                const state=await catalogDB.locations();
                const id="LO-0005";
                for (const target of [id,"LO-0004"]) {
                  try { locationModel.apply(state,target,null,[{locationId:id}]); return false; }
                  catch(e) { if (!/Inventar|Unterorte/.test(e.message)) return false; }
                }
                return true;
            }""")
        assert not errors,errors
        ctx.close()
print("Lagerorttests bestanden")
