const locationModel = (() => {
  const levels = ["Standort", "Lagerbereich", "Lagerplatz"];

  function path(rows, id) {
    const chain = [];
    while (id !== null) {
      const row = rows.find(item => item.id === id);
      if (!row) throw new Error("Der übergeordnete Ort fehlt.");
      if (chain.includes(row)) throw new Error("Ein Ort darf nicht unter sich selbst liegen.");
      chain.unshift(row);
      if (chain.length > levels.length) throw new Error("Es sind höchstens drei Ebenen möglich.");
      id = row.parentId;
    }
    return chain;
  }

  function canMove(rows, id, parentId) {
    const ancestors = path(rows, parentId);
    if (!id) return ancestors.length < levels.length;
    if (ancestors.some(row => row.id === id)) return false;
    const children = rows.filter(row => row.parentId === id);
    const height = children.some(child => rows.some(row => row.parentId === child.id))
      ? 3 : children.length ? 2 : 1;
    return ancestors.length + height <= levels.length;
  }

  // Der Zustand ist eine frische Kopie aus der laufenden Schreibtransaktion.
  function apply(state, id, fields, positions) {
    const rows = state.rows;
    const current = rows.find(row => row.id === id);
    if (id !== null && !current) throw new Error("Dieser Ort existiert nicht mehr.");
    if (fields === null) {
      if (!current) throw new Error("Bitte wählen Sie einen Ort.");
      if (rows.some(row => row.parentId === id)) throw new Error("Dieser Ort hat noch Unterorte.");
      if (positions.some(item => item.locationId === id)) throw new Error("Dieser Ort enthält noch Inventar.");
      state.rows = rows.filter(row => row.id !== id);
      return current.parentId;
    }
    const { name } = validateLabel(fields.name);
    const description = fields.description.trim();
    if ([...description].length > 1024) throw new Error("Die Beschreibung darf höchstens 1024 Zeichen enthalten.");
    const parentId = fields.parentId;
    if (!canMove(rows, id, parentId)) throw new Error("Dieses Ziel ist für den Lagerort und seine Unterorte ungültig.");
    const next = id ?? "LO-" + String(++state.counter).padStart(4, "0");
    const values = { id: next, name, description, parentId };
    if (current) Object.assign(current, values);
    else rows.push(values);
    return next;
  }
  return { path, canMove, apply, levels };
})();
