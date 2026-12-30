const result = document.querySelector("output");
const button = document.querySelector("button");

function openTestDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("VereinsInventar-Speichertest", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("probe");
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => reject();
  });
}

// Erst der Transaktionsabschluss bestätigt den Schreibvorgang.
function access(db, value) {
  return new Promise((resolve, reject) => {
    const writing = value !== undefined;
    const transaction = db.transaction("probe", writing ? "readwrite" : "readonly");
    const store = transaction.objectStore("probe");
    const request = writing ? store.put(value, "nummer") : store.get("nummer");
    transaction.onabort = () => reject();
    transaction.oncomplete = () => resolve(request.result);
  });
}

async function run(write) {
  button.disabled = true;
  result.className = "";
  result.textContent = "Speicher wird geprüft …";
  let db;
  try {
    db = await openTestDatabase();
    if (!write) {
      const previous = await access(db);
      if (previous === undefined) {
        result.className = "error";
        result.textContent = "Kein Prüfwert gefunden. Beim ersten Start ist das normal.";
      } else {
        result.textContent = "Gelesene Nummer: " + previous;
      }
      return;
    }
    const first = 100000 + Math.floor(Math.random() * 899999);
    for (const number of [first, first + 1]) {
      await access(db, number);
      if (await access(db) !== number) throw new Error("Abweichender Prüfwert");
    }
    result.textContent = "Schreiben, Lesen und Ändern erfolgreich. Geänderte Nummer: " + (first + 1);
  } catch {
    result.className = "error";
    result.textContent = "Speichertest fehlgeschlagen. Schließen Sie weitere Testfenster und prüfen Sie, ob der Browser lokale Daten zulässt.";
  } finally {
    db?.close();
    button.disabled = false;
  }
}

button.addEventListener("click", () => run(true));
run(false);
