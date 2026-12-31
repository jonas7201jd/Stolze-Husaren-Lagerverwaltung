const backupModel = (() => {
  function check(valid, message) {
    if (!valid) throw new Error(message);
  }

  function object(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function schema(value, fields, label) {
    const keys = fields.split(" ");
    check(object(value) && Object.keys(value).length === keys.length &&
      keys.every(key => Object.hasOwn(value, key)), label + " enthält fehlende oder unbekannte Felder.");
  }

  function unique(values, message) {
    check(new Set(values).size === values.length, message);
  }

  function validateSettings(settings) {
    schema(settings, "order hidden widths sort direction", "Die Tabellenansicht");
    const keys = inventoryTable.defaults().order;
    const valid = list => Array.isArray(list) && list.every(key => keys.includes(key)) &&
      new Set(list).size === list.length;
    check(valid(settings.order) && settings.order.length === keys.length && valid(settings.hidden) &&
      keys.includes(settings.sort) && [1, -1].includes(settings.direction), "Ungültige Spalten oder Sortierung.");
    check(object(settings.widths) && Object.entries(settings.widths).every(([key, width]) =>
      keys.includes(key) && Number.isSafeInteger(width) && width > 0 && width <= 1600),
    "Ungültige Spaltenbreite.");
  }

  function validateCatalog(rows, label) {
    const names = rows.map(row => {
      schema(row, "id name", label);
      check(Number.isSafeInteger(row.id) && row.id > 0 && row.id < Number.MAX_SAFE_INTEGER &&
        typeof row.name === "string" && row.name === row.name.trim(), label + " ist ungültig.");
      return validateLabel(row.name).key;
    });
    unique(names, label + " enthält doppelte Namen.");
    unique(rows.map(row => row.id), label + " enthält doppelte IDs.");
  }

  function validateNumber(value, prefix, counter) {
    const number = typeof value === "string" ? Number(value.slice(3)) : NaN;
    check(Number.isSafeInteger(number) && number > 0 && number <= counter &&
      value === prefix + "-" + String(number).padStart(4, "0"),
    "Nummer oder Zähler für " + prefix + " ist ungültig.");
  }

  function validate(data) {
    schema(data, "formatVersion createdAt categories units locations inventory counters settings", "Die Sicherung");
    check(data.formatVersion === 1, "Diese Sicherungsversion wird nicht unterstützt.");
    check(typeof data.createdAt === "string" && Number.isFinite(Date.parse(data.createdAt)) &&
      new Date(data.createdAt).toISOString() === data.createdAt, "Ungültiges Sicherungsdatum.");
    const { categories, units, locations, inventory, counters } = data;
    check([categories, units, locations, inventory].every(Array.isArray), "Datenlisten fehlen oder sind ungültig.");
    schema(counters, "inventory locations", "Der Nummernkreis");
    check(Object.values(counters).every(n => Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER),
      "Ungültiger Zählerstand.");
    validateSettings(data.settings);
    validateCatalog(categories, "Der Kategoriekatalog");
    validateCatalog(units, "Der Einheitenkatalog");
    for (const row of locations) {
      schema(row, "id name parentId description", "Ein Lagerort");
      validateNumber(row.id, "LO", counters.locations);
      check(typeof row.name === "string" && row.name === row.name.trim() &&
        typeof row.description === "string" && [...row.description].length <= 1024, "Ungültiger Lagerort.");
      validateLabel(row.name);
    }
    unique(locations.map(row => row.id), "Doppelte Lagerort-ID.");
    for (const row of locations) locationModel.path(locations, row.id);
    for (const item of inventory) {
      schema(item, "inventoryNumber managementType name categoryId description quantity unitId locationId size availability",
        "Eine Inventarposition");
      validateNumber(item.inventoryNumber, "SH", counters.inventory);
      const issues = inventoryModel.errors(item, { categories, units, rows: locations });
      const message = Object.values(issues)[0];
      check(!message, item.inventoryNumber + " – " + message);
    }
    unique(inventory.map(item => item.inventoryNumber), "Doppelte Inventarnummer.");
    return data;
  }

  function parse(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Die Datei enthält kein gültiges JSON.");
    }
    return validate(data);
  }

  function csv(data) {
    const names = rows => new Map(rows.map(row => [row.id, row.name]));
    const categories = names(data.categories);
    const units = names(data.units);
    const rows = [["Inventarnummer", "Verwaltungsart", "Kategorie", "Menge", "Einheit",
      "Bezeichnung", "Größe", "Beschreibung", "Standort", "Lagerbereich", "Lagerplatz",
      "Lagerpfad", "Zustand"]];
    for (const item of data.inventory) {
      const path = locationModel.path(data.locations, item.locationId).map(row => row.name);
      rows.push([item.inventoryNumber, item.managementType === "SINGLE" ? "Einzelverwaltung" : "Mengenverwaltung",
        categories.get(item.categoryId), item.quantity, units.get(item.unitId), item.name,
        item.size, item.description, path[0], path[1] ?? "", path[2] ?? "", path.join(" › "),
        item.availability === "AVAILABLE" ? "Verfügbar" : "Nicht verfügbar"]);
    }
    function quote(value) {
      let text = String(value);
      // Auch nach führenden Leer- und Steuerzeichen als Text für Excel markieren.
      if (/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    }
    return "\uFEFF" + rows.map(row => row.map(quote).join(";")).join("\r\n") + "\r\n";
  }
  return { validate, parse, csv };
})();
