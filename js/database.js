const catalogDB = (() => {
  const defaults = {
    categories: ["Uniformen", "Fahnen", "Dekoration", "Textilien", "Zelte", "Sonstiges"],
    units: ["Stück", "Paar", "Set", "Meter", "Rolle", "Karton"]
  };
  const unavailable = "Lokaler Speicher nicht verfügbar. Prüfen Sie die Browser-Einstellungen und laden Sie die Seite neu.";

  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("Stolze-Husaren-Lagerverwaltung", 2);
      request.onupgradeneeded = event => {
        if (event.oldVersion < 2) request.result.createObjectStore("locations");
        if (event.oldVersion !== 0) return;
        for (const [type, names] of Object.entries(defaults)) {
          const store = request.result.createObjectStore(type, { keyPath: "id", autoIncrement: true });
          store.createIndex("key", "key", { unique: true });
          for (const name of names) store.add(validateLabel(name));
        }
      };
      request.onerror = () => reject(new Error(unavailable));
      request.onblocked = () => reject(new Error("Bitte schließen Sie andere Fenster der Anwendung und laden Sie neu."));
      request.onsuccess = () => resolve(request.result);
    });
  }

  async function transact(stores, mode, start) {
    let db;
    try {
      db = await open();
      return await new Promise((resolve, reject) => {
        if (stores.includes("locations") && db.objectStoreNames.contains("inventory")) {
          stores.push("inventory");
        }
        const tx = db.transaction(stores, mode);
        let reason;
        tx.onabort = () => {
          const duplicate = tx.error?.name === "ConstraintError";
          reject(new Error(reason || (duplicate
            ? "Diese Bezeichnung gibt es bereits in diesem Katalog."
            : "Speichervorgang abgebrochen. Bitte versuchen Sie es erneut.")));
        };
        function cancel(message) {
          reason = message;
          tx.abort();
        }
        const result = start(tx, cancel);
        tx.oncomplete = () => resolve(result?.result);
      });
    } catch (error) {
      if (error instanceof DOMException || error instanceof TypeError || error instanceof ReferenceError) {
        throw new Error(unavailable);
      }
      throw error;
    } finally {
      db?.close();
    }
  }

  function list(type) {
    return transact([type], "readonly", tx => tx.objectStore(type).getAll());
  }

  // Beim Einführen des Inventars dessen Store in dieselbe Transaktion aufnehmen.
  // Vor delete per categoryId bzw. unitId prüfen und bei Treffern abbrechen.
  function deleteIfUnused(tx, type, id, cancel) {
    if (tx.db.objectStoreNames.contains("inventory")) {
      cancel("Die Verwendung im Inventar muss vor dem Löschen geprüft werden.");
      return;
    }
    tx.objectStore(type).delete(id);
  }

  async function change(type, item, input) {
    const remove = input === null;
    const label = remove ? null : validateLabel(input);
    return transact([type], "readwrite", (tx, cancel) => {
      const store = tx.objectStore(type);
      if (!item) return store.add(label);
      const read = store.get(item.id);
      read.onsuccess = () => {
        if (read.result?.name !== item.name) {
          cancel("Der Eintrag wurde inzwischen geändert oder gelöscht. Bitte laden Sie die Seite neu.");
        } else if (remove) {
          deleteIfUnused(tx, type, item.id, cancel);
        } else {
          store.put({ ...read.result, ...label });
        }
      };
    });
  }
  // Baum, Nummernkreis und Versionsprüfung werden gemeinsam gespeichert.
  function locations(update) {
    return transact(["locations"], update ? "readwrite" : "readonly", (tx, cancel) => {
      const store = tx.objectStore("locations");
      const tree = store.get("tree");
      const inventory = tx.objectStoreNames.contains("inventory")
        ? tx.objectStore("inventory").getAll() : null;
      const response = {};
      (inventory || tree).onsuccess = () => {
        const state = tree.result ?? { rows: [], counter: 0, revision: 0 };
        const positions = inventory?.result ?? [];
        try {
          let selected;
          if (update) {
            if (state.revision !== update.revision) {
              throw new Error("Lagerorte wurden in einem anderen Fenster geändert. Bitte laden Sie die Seite neu.");
            }
            selected = locationModel.apply(state, update.id, update.fields, positions);
            state.revision++;
            store.put(state, "tree");
          }
          response.result = { ...state, positions, selected };
        } catch (problem) {
          cancel(problem.message);
        }
      };
      return response;
    });
  }
  return { list, change, locations };
})();
