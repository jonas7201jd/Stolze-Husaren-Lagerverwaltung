const inventoryModel = (() => {
  function errors(item, data) {
    const issues = {};
    if (!["QUANTITY", "SINGLE"].includes(item.managementType)) {
      issues.managementType = "Bitte wählen Sie die Verwaltungsart.";
    }
    for (const [field, limit] of [["name", 64], ["size", 64], ["description", 1024]]) {
      const value = item[field];
      if (typeof value !== "string" || [...value].length > limit) {
        issues[field] = "Höchstens " + limit + " Zeichen erlaubt.";
      } else if (field === "name" && !value.trim()) {
        issues.name = "Bitte geben Sie eine Bezeichnung ein.";
      }
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999) {
      issues.quantity = "Bitte wählen Sie eine ganze Zahl von 1 bis 999.";
    } else if (item.managementType === "SINGLE" && item.quantity !== 1) {
      issues.quantity = "Bei Einzelverwaltung ist die Menge immer 1.";
    }
    if (!data.categories.some(row => row.id === item.categoryId)) issues.categoryId = "Bitte wählen Sie eine gültige Kategorie.";
    if (!data.units.some(row => row.id === item.unitId)) issues.unitId = "Bitte wählen Sie eine gültige Einheit.";
    if (!data.rows.some(row => row.id === item.locationId)) issues.site = "Bitte wählen Sie einen gültigen Standort.";
    if (!["AVAILABLE", "UNAVAILABLE"].includes(item.availability)) issues.availability = "Bitte wählen Sie den Zustand.";
    return issues;
  }

  function record(fields, data, current, number) {
    if (current && current.managementType !== fields.managementType) {
      throw new Error("Die Verwaltungsart kann nicht geändert werden.");
    }
    const message = Object.values(errors(fields, data))[0];
    if (message) throw new Error(message);
    locationModel.path(data.rows, fields.locationId);
    return {
      inventoryNumber: number, managementType: fields.managementType,
      name: fields.name.trim(), categoryId: fields.categoryId,
      description: fields.description.trim(), quantity: fields.quantity,
      unitId: fields.unitId, locationId: fields.locationId,
      size: fields.size.trim(), availability: fields.availability,
      revision: (current?.revision ?? 0) + 1
    };
  }
  return { errors, record };
})();
