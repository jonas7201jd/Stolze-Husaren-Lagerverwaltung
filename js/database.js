const catalogDB = (() => {
  const defaults = {
    categories: ["Uniformen", "Fahnen", "Dekoration", "Textilien", "Zelte", "Sonstiges"],
    units: ["Stück", "Paar", "Set", "Meter", "Rolle", "Karton"]
  };
  const unavailable = "Lokaler Speicher nicht verfügbar. Prüfen Sie die Browser-Einstellungen und laden Sie die Seite neu.";

  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("Stolze-Husaren-Lagerverwaltung", 4);
      request.onupgradeneeded = event => {
        if (event.oldVersion < 2) request.result.createObjectStore("locations");
        if (event.oldVersion < 3) {
          const inventory = request.result.createObjectStore("inventory", { keyPath: "inventoryNumber" });
          for (const key of ["categoryId", "unitId"]) inventory.createIndex(key, key);
          request.result.createObjectStore("counters").add(0, "inventory");
        }
        if (event.oldVersion < 4) request.result.createObjectStore("settings");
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

  function deleteIfUnused(tx, type, id, cancel) {
    const key = type === "categories" ? "categoryId" : "unitId";
    const count = tx.objectStore("inventory").index(key).count(id);
    count.onsuccess = () => {
      if (count.result) cancel("Löschen gesperrt. Dieser Eintrag wird im Inventar verwendet.");
      else tx.objectStore(type).delete(id);
    };
  }

  async function change(type, item, input) {
    const remove = input === null;
    const label = remove ? null : validateLabel(input);
    return transact(remove ? [type, "inventory"] : [type], "readwrite", (tx, cancel) => {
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
    return transact(["locations", "inventory"], update ? "readwrite" : "readonly", (tx, cancel) => {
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
  // Gemeinsame Transaktion verhindert doppelte Nummern und gelöschte Verweise
  // auch dann, wenn mehrere Fenster gleichzeitig speichern.
  function inventory(update) {
    const stores = ["categories", "units", "locations", "inventory", "counters"];
    return transact(stores, update ? "readwrite" : "readonly", (tx, cancel) => {
      const items = tx.objectStore("inventory");
      const counters = tx.objectStore("counters");
      const categories = tx.objectStore("categories").getAll();
      const units = tx.objectStore("units").getAll();
      const tree = tx.objectStore("locations").get("tree");
      const positions = items.getAll();
      const counter = counters.get("inventory");
      const response = {};
      // IndexedDB führt die Leseaufträge in der Reihenfolge ihrer Einreichung aus.
      counter.onsuccess = () => {
        const data = {
          categories: categories.result, units: units.result,
          rows: tree.result?.rows ?? [], positions: positions.result
        };
        response.result = data;
        if (!update) return;
        try {
          const { original, fields } = update;
          const previous = original && data.positions.find(row => row.inventoryNumber === original.inventoryNumber);
          if (original && (!previous || previous.revision !== original.revision)) {
            throw new Error("Die Position wurde inzwischen geändert oder gelöscht. Bitte laden Sie die Seite neu.");
          }
          if (fields === null && previous) {
            items.delete(previous.inventoryNumber);
            data.positions = data.positions.filter(row => row !== previous);
            return;
          }
          const next = counter.result + 1;
          if (!Number.isSafeInteger(next) || next < 1) throw new Error("Ungültiger Nummernkreis.");
          const number = previous?.inventoryNumber ?? "SH-" + String(next).padStart(4, "0");
          const row = inventoryModel.record(fields, data, previous, number);
          if (previous) {
            items.put(row);
            data.positions[data.positions.indexOf(previous)] = row;
          } else {
            counters.put(next, "inventory");
            items.add(row);
            data.positions.push(row);
          }
          data.selected = number;
        } catch (problem) {
          cancel(problem.message);
        }
      };
      return response;
    });
  }
  function tableSettings(value) {
    return transact(["settings"], value ? "readwrite" : "readonly", tx => {
      const settings = tx.objectStore("settings");
      return value ? settings.put(value, "inventoryTable") : settings.get("inventoryTable");
    });
  }
  const backupStores = ["categories", "units", "locations", "inventory", "counters", "settings"];

  // Alle Leseaufträge laufen in derselben Transaktion, auch beim Vergleich vor dem Ersetzen.
  function snapshot(tx, cancel, receive) {
    const categories = tx.objectStore("categories").getAll();
    const units = tx.objectStore("units").getAll();
    const tree = tx.objectStore("locations").get("tree");
    const positions = tx.objectStore("inventory").getAll();
    const counter = tx.objectStore("counters").get("inventory");
    const settings = tx.objectStore("settings").get("inventoryTable");
    settings.onsuccess = () => {
      try {
        const catalog = rows => rows.map(({id, name}) => ({id, name}));
        receive({
          categories: catalog(categories.result), units: catalog(units.result),
          locations: tree.result?.rows ?? [],
          inventory: positions.result.map(({ revision, ...fields }) => fields),
          counters: { inventory: counter.result, locations: tree.result?.counter ?? 0 },
          settings: { ...inventoryTable.defaults(), ...settings.result }
        }, tree.result?.revision ?? 0, positions.result);
      } catch (problem) {
        cancel(problem.message);
      }
    };
  }

  function backup() {
    return transact(backupStores, "readonly", (tx, cancel) => {
      const response = {};
      snapshot(tx, cancel, data => {
        response.result = backupModel.validate({ formatVersion: 1, createdAt: new Date().toISOString(), ...data });
      });
      return response;
    });
  }

  async function restore(file, before) {
    const data = backupModel.validate(structuredClone(file));
    const { createdAt, formatVersion, ...expected } = before;
    return transact(backupStores, "readwrite", (tx, cancel) => {
      snapshot(tx, cancel, (current, revision, positions) => {
        if (JSON.stringify(current) !== JSON.stringify(expected)) {
          cancel("Der Bestand hat sich seit der Prüfung geändert. Bitte wählen Sie die Datei erneut aus.");
          return;
        }
        const revisions = new Map(positions.map(item => [item.inventoryNumber, item.revision]));
        for (const key of backupStores) tx.objectStore(key).clear();
        for (const type of ["categories", "units"]) {
          for (const row of data[type]) {
            tx.objectStore(type).add({ id: row.id, ...validateLabel(row.name) });
          }
        }
        tx.objectStore("locations").put({
          rows: data.locations, revision: revision + 1,
          counter: Math.max(data.counters.locations, current.counters.locations)
        }, "tree");
        tx.objectStore("counters").put(Math.max(data.counters.inventory, current.counters.inventory), "inventory");
        for (const row of data.inventory) {
          const nextRevision = (revisions.get(row.inventoryNumber) ?? 0) + 1;
          tx.objectStore("inventory").add({ ...row, revision: nextRevision });
        }
        tx.objectStore("settings").put(data.settings, "inventoryTable");
      });
    });
  }
  return { list, change, locations, inventory, tableSettings, backup, restore };
})();
