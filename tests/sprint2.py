"""Entwicklungstest mit Playwright und Chromium. Keine Abhängigkeit der Anwendung."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
import shutil

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://offline.test/"

def catalogs(page):
    page.click('a[href="#stammdaten"]')
    expect(page.locator("#categories li")).to_have_count(6)
    expect(page.locator("#units li")).to_have_count(6)

def submit(page, text):
    page.fill("#label", text)
    page.click("#editor .action")

def exercise(page, kind, default):
    section = page.locator("#" + kind)
    section.locator(".action").click()
    for value, message in [("   ", "Bitte"), (" " + default.upper() + " ", "bereits"), ("X"*65, "64")]:
        submit(page, value)
        expect(page.locator("#error")).to_contain_text(message)
    submit(page, "X"*64)
    row = section.locator("li").filter(has_text="X"*64)
    row.locator("button").first.click()
    def entry(label):
        return page.evaluate("async ([t,n]) => (await catalogDB.list(t)).find(x => x.name === n)", [kind,label])
    before = entry("X"*64)
    submit(page, default.lower())
    expect(page.locator("#error")).to_contain_text("bereits")
    submit(page, " Prüfwert ")
    expect(section.get_by_text("Prüfwert", exact=True)).to_have_count(1)
    assert entry("Prüfwert")["id"] == before["id"]
    remove = section.locator("li").filter(has_text=default).locator("button").last
    box = page.locator("#confirmation")
    remove.click()
    expect(box).to_contain_text(default)
    expect(box.locator("[autofocus]")).to_be_focused()
    box.locator("[autofocus]").click()
    expect(remove).to_be_focused()
    remove.click()
    page.keyboard.press("Escape")
    expect(box).to_be_hidden()
    assert entry(default)
    remove.click()
    box.locator(".action").click()
    expect(remove).to_have_count(0)

def verify(page):
    catalogs(page)
    for kind, default in [("categories","Uniformen"), ("units","Stück")]:
        names = page.locator("#"+kind+" li span").all_text_contents()
        assert "Prüfwert" in names and default not in names

with TemporaryDirectory() as profile, sync_playwright() as pw:
    for restart in (False, True):
        ctx = pw.chromium.launch_persistent_context(profile, executable_path=shutil.which("chromium"), offline=True)
        page = ctx.pages[0]
        errors = []
        page.on("pageerror", lambda e: errors.append(e))
        page.on("request", lambda r: None if r.url.startswith(ORIGIN) else errors.append(r.url))
        page.route(ORIGIN+"**", lambda r: r.fulfill(path=ROOT/r.request.url[len(ORIGIN):]))
        page.goto(ORIGIN+"index.html")
        if not restart:
            catalogs(page)
            exercise(page, "categories", "Uniformen")
            exercise(page, "units", "Stück")
            page.click("#units .action")
            page.fill("#label", "Entwurf")
            page.keyboard.press("Escape")
            expect(page.locator("#question")).to_have_text("Änderungen verwerfen?")
            page.keyboard.press("Escape")
            expect(page.locator("#label")).to_have_value("Entwurf")
            page.click("#editor button[type=button]")
            page.click("#confirmation .action")
            expect(page.locator("#editor")).to_be_hidden()
            page.reload()
        verify(page)
        if restart:
            page.evaluate("""() => {
              const add = IDBObjectStore.prototype.add;
              IDBObjectStore.prototype.add = function(...args) {
                const request = add.apply(this, args);
                request.onsuccess = () => this.transaction.abort();
                return request;
              };
            }""")
            page.click("#categories .action")
            submit(page, "Abbruch")
            expect(page.locator("#error")).to_contain_text("abgebrochen")
            page.reload()
            verify(page)
        assert not errors, errors
        ctx.close()
print("Katalogtests bestanden")
