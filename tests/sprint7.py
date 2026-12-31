"""T17–T20. Nur fiktive Daten in einem temporären Browserprofil."""
import csv
import io
import json
import shutil
import sys
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"

def seed(p):
    p.evaluate(r"""async () => {
      for (const [name,parentId] of [["Nord",null],["Halle","LO-0001"],["Fach","LO-0002"]]) {
        const {revision}=await catalogDB.locations();
        await catalogDB.locations({revision,id:null,fields:{name,description:"Test",parentId}});
      }
      for (const name of ['Öse; "rot"', '=1+2', '+2', '-1', '@Test']) {
        await catalogDB.inventory({original:null, fields:{
          name, description:'ÄÖÜ\nTest', managementType:"QUANTITY", quantity:20,
          availability:"AVAILABLE", categoryId:1, unitId:2, locationId:"LO-0003", size:"M"
        }});
      }
      const settings = {order:["name","category","quantity","unit","managementType","inventoryNumber",
        "location","availability","size","description"], hidden:["description","size"], widths:{name:240},
        sort:"name",direction:-1};
      await catalogDB.tableSettings(settings);
    }""")

def download(p, button):
    with p.expect_download() as requested:
        p.click(button)
    file=requested.value
    assert file.suggested_filename.startswith("Stolze-Husaren-")
    return file.path().read_bytes()

def upload(p, content):
    p.set_input_files("#backupFile", {"name":"Probe.json","mimeType":"application/json","buffer":content})

def snapshot(p):
    data=p.evaluate("catalogDB.backup()")
    del data["createdAt"]
    return data

def exercise(p):
    p.click('a[href="#inventar"]')
    p.fill("#query","KeinTreffer")
    p.click('a[href="#datensicherung"]')
    raw=download(p,"#exportJson")
    data=json.loads(raw)
    assert len(data["inventory"])==5 and data["settings"]["widths"]["name"]==240
    content=download(p,"#exportCsv")
    assert content.startswith(b"\xef\xbb\xbf")
    rows=list(csv.reader(io.StringIO(content.decode("utf-8-sig")),delimiter=";"))
    assert len(rows)==6 and all(len(row)==13 for row in rows)
    assert rows[1][5]=='Öse; "rot"' and rows[1][7]=="ÄÖÜ\nTest"
    assert rows[1][11]=="Nord › Halle › Fach" and rows[1][6]=="M"
    assert all(row[5].startswith("'") for row in rows[2:])
    p.evaluate("""async () => {
      const current=await catalogDB.inventory();
      await catalogDB.change("categories",current.categories[0],"Geändert");
      await catalogDB.change("units",current.units[0],"Testmaß");
      await catalogDB.inventory({original:null,fields:current.positions[0]});
      await catalogDB.locations({revision:(await catalogDB.locations()).revision,id:null,
        fields:{name:"Süd",description:"",parentId:null}});
      await catalogDB.tableSettings(inventoryTable.defaults());
    }""")
    before=snapshot(p)
    status=p.locator("#backupStatus")
    upload(p,raw)
    expect(p.locator("#restoreDialog")).to_be_visible()
    saved=json.loads(download(p,"#saveBefore"))
    assert saved["inventory"]==before["inventory"]
    p.click("#cancelRestore")
    expect(status).to_contain_text("Abgebrochen")
    assert snapshot(p)==before
    upload(p,b"{")
    expect(status).to_contain_text("Prüfung fehlgeschlagen")
    assert snapshot(p)==before
    p.evaluate("""data => {
      const cases = [
        d=>delete d.settings, d=>d.formatVersion=2, d=>delete d.inventory[0].name,
        d=>d.inventory.push(d.inventory[0]), d=>d.categories.push(d.categories[0]),
        d=>d.units[1].name=d.units[0].name.toUpperCase(), d=>d.inventory[0].categoryId=99,
        d=>d.inventory[0].unitId=99, d=>d.inventory[0].locationId="LO-2222",
        d=>d.inventory[0].quantity=0, d=>d.inventory[0].quantity=1.5, d=>d.inventory[0].quantity=1000,
        d=>d.inventory[0].managementType="SINGLE", d=>d.inventory[0].availability="other",
        d=>d.inventory[0].description="a".repeat(1025), d=>d.inventory[0].size="b".repeat(65),
        d=>d.locations[0].parentId="LO-0003", d=>d.locations[1].parentId="LO-9999",
        d=>d.locations.push(d.locations[0]), d=>{ d.counters.locations++;
          d.locations.push({...d.locations[0],id:"LO-0004",parentId:"LO-0003"}); },
        d=>d.counters.inventory=1, d=>d.counters.locations=-1, d=>d.settings.widths.name=-10,
        d=>d.settings.order.pop(), d=>d.settings.direction=0
      ];
      for (const mutate of cases) {
        const bad=structuredClone(data);
        mutate(bad);
        try { backupModel.parse(JSON.stringify(bad)); } catch { continue; }
        throw Error("Ungültige Sicherung akzeptiert: "+mutate);
      }
    }""",data)
    upload(p,raw)
    expect(p.locator("#restoreDialog")).to_be_visible()
    p.evaluate("catalogDB.change('categories',null,'Parallel')")
    p.click("#confirmRestore")
    expect(status).to_contain_text("seit der Prüfung")
    before=snapshot(p)
    p.evaluate("""() => {
      const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args) {
        const request=put.apply(this,args);
        if(this.name==="settings") request.onsuccess=()=>this.transaction.abort();
        return request;
      };
    }""")
    upload(p,raw)
    p.click("#confirmRestore")
    expect(status).to_contain_text("abgebrochen")
    assert snapshot(p)==before
    p.reload()
    upload(p,raw)
    p.click("#confirmRestore")
    expect(status).to_contain_text("Sicherung wiederhergestellt")
    restored=snapshot(p)
    assert restored["counters"]=={"inventory":6,"locations":4}
    for key in ["inventory","locations","categories","units","settings"]:
        assert restored[key]==data[key],key
    p.click('a[href="#inventar"]')
    expect(p.locator("#records tr")).to_have_count(5)
    expect(p.locator("#headers button").first).to_have_text("Bezeichnung")
    assert p.evaluate("""async () => {
      const {positions}=await catalogDB.inventory();
      const item=await catalogDB.inventory({original:null,fields:positions[0]});
      const place=await catalogDB.locations({revision:(await catalogDB.locations()).revision,id:null,
        fields:{name:"Neu",description:"",parentId:null}});
      return [item.selected,place.selected];
    }""")==["SH-0007","LO-0005"]
    p.reload()
    expect(p.locator("#records tr")).to_have_count(6)
    return raw

def fresh_profile(p, raw):
    p.click('a[href="#datensicherung"]')
    empty=download(p,"#exportJson")
    assert not json.loads(empty)["inventory"]
    upload(p,raw)
    p.click("#confirmRestore")
    expect(p.locator("#backupStatus")).to_contain_text("Sicherung wiederhergestellt")
    assert snapshot(p)["inventory"] == json.loads(raw)["inventory"]
    upload(p,empty)
    p.click("#confirmRestore")
    expect(p.locator("#restoreDialog")).to_be_hidden()
    state=snapshot(p)
    assert not state["inventory"] and not state["locations"]
    assert state["counters"]=={"inventory":5,"locations":3}

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    errors=[]
    for step in range(3):
        root=ROOT
        if not step and len(sys.argv)>1:
            root=Path(tmp)/"sprint6"
            with zipfile.ZipFile(sys.argv[1]) as archive:
                archive.extractall(root)
        ctx=pw.chromium.launch_persistent_context(Path(tmp)/("fresh" if step==2 else "profile"),executable_path=shutil.which("chromium"),
                                                  offline=True,accept_downloads=True)
        p=ctx.pages[0]
        p.set_default_timeout(6000)
        p.on("pageerror",lambda e: errors.append(e))
        p.on("request",lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        p.route(ORIGIN+"**",lambda r:r.fulfill(path=root/r.request.url.split("#")[0][len(ORIGIN):]))
        p.goto(ORIGIN+"index.html")
        if step==2:
            fresh_profile(p,raw)
        elif step==1:
            raw=exercise(p)
        else:
            seed(p)
        ctx.close()
        assert not errors,errors
print("Sicherungs- und CSV-Tests bestanden")
