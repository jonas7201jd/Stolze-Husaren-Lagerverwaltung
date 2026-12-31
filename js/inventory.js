const inventoryView = (() => {
  const el = id => document.getElementById(id);
  const dialog = el("itemDialog");
  const form = dialog.querySelector("form");
  const field = key => form.elements.namedItem(key);
  const status = el("itemStatus");
  const error = el("itemError");
  const save = form.querySelector("[type=submit]");
  let data, selected, original, initial;
  let busy = false;

  for (let n = 1; n <= 999; n++) field("quantity").add(new Option(n, n));

  function options(key, rows, empty, value) {
    const select = field(key);
    select.replaceChildren(new Option(empty, ""));
    for (const row of rows) {
      const label = row.parentId === undefined ? row.name : row.name + " · " + row.id;
      select.add(new Option(label, row.id));
    }
    select.value = value ?? "";
    select.disabled = !rows.length;
  }

  function children(key, parent, value) {
    options(key, data.rows.filter(row => row.parentId === field(parent).value), "Keine Auswahl", value);
  }

  function setQuantity() {
    const single = field("managementType").value === "SINGLE";
    if (single) field("quantity").value = "1";
    field("quantity").disabled = single;
  }

  function values() {
    const result = {};
    for (const key of ["name", "managementType", "availability", "description", "size"]) {
      result[key] = field(key).value;
    }
    for (const key of ["categoryId", "unitId", "quantity"]) result[key] = Number(field(key).value);
    result.locationId = field("slot").value || field("area").value || field("site").value;
    return result;
  }

  function validate(key) {
    const messages = inventoryModel.errors(values(), data);
    for (const control of form.querySelectorAll("[name]")) {
      if (key && key !== control.name) continue;
      const message = messages[control.name] || "";
      control.setAttribute("aria-invalid", String(!!message));
      el(control.name + "Issue").textContent = message;
    }
    return Object.keys(messages)[0];
  }

  for (const control of form.querySelectorAll("[name]")) {
    const issue = document.createElement("span");
    issue.className = "fieldError";
    issue.id = control.name + "Issue";
    control.setAttribute("aria-describedby", issue.id);
    control.after(issue);
    control.oninput = () => {
      if (control.name === "managementType") setQuantity();
      if (control.name === "site") children("area", "site");
      if (["site", "area"].includes(control.name)) children("slot", "area");
      validate(control.name);
      error.textContent = "";
    };
  }

  function edit(item) {
    if (busy) return;
    original = item;
    el("itemTitle").textContent = item ? "Inventarposition bearbeiten" : "Inventarposition anlegen";
    field("inventoryNumber").value = item?.inventoryNumber ?? "Automatisch";
    field("managementType").disabled = !!item;
    for (const key of ["managementType", "name", "description", "size"]) field(key).value = item?.[key] ?? "";
    field("quantity").value = item?.quantity ?? 1;
    setQuantity();
    field("availability").value = item?.availability ?? "AVAILABLE";
    options("categoryId", data.categories, "Bitte wählen", item?.categoryId);
    options("unitId", data.units, "Bitte wählen", item?.unitId);
    const path = item ? locationModel.path(data.rows, item.locationId) : [];
    options("site", data.rows.filter(row => row.parentId === null), "Bitte wählen", path[0]?.id);
    children("area", "site", path[1]?.id);
    children("slot", "area", path[2]?.id);
    initial = JSON.stringify(values());
    error.textContent = "";
    for (const issue of form.querySelectorAll(".fieldError")) issue.textContent = "";
    for (const control of form.querySelectorAll("[aria-invalid]")) control.removeAttribute("aria-invalid");
    dialog.showModal();
    field(item ? "name" : "managementType").focus();
    dialog.scrollTop = 0;
  }

  function choose(item) {
    selected = item;
    el("editItem").disabled = el("deleteItem").disabled = !item;
  }

  function render(next) {
    data = next;
    const list = el("items");
    list.replaceChildren();
    choose(null);
    const missing = [];
    if (!data.categories.length) missing.push("Kategorie");
    if (!data.units.length) missing.push("Einheit");
    if (!data.rows.length) missing.push("Standort");
    el("addItem").disabled = !!missing.length;
    el("itemHint").textContent = missing.length
      ? "Bitte zuerst anlegen: " + missing.join(", ") + "."
      : data.positions.length ? "Wählen Sie eine Position zum Bearbeiten oder Löschen." : "Noch keine Inventarpositionen.";
    for (const item of data.positions) {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "position";
      radio.value = item.inventoryNumber;
      radio.onchange = () => choose(item);
      if (data.selected === item.inventoryNumber) {
        radio.checked = true;
        choose(item);
      }
      const text = document.createElement("span");
      text.textContent = item.inventoryNumber + " · " + item.name;
      const info = document.createElement("small");
      const unit = data.units.find(row => row.id === item.unitId);
      const path = locationModel.path(data.rows, item.locationId).map(row => row.name).join(" › ");
      info.textContent = [item.quantity + " " + unit.name, path,
        item.availability === "AVAILABLE" ? "Verfügbar" : "Nicht verfügbar"].join(" · ");
      text.append(info);
      label.append(radio, text);
      list.append(label);
    }
  }

  async function run(update) {
    if (busy) return;
    busy = true;
    const feedback = dialog.open ? error : status;
    feedback.textContent = update ? "Bitte warten …" : "Inventar wird geladen …";
    form.querySelector("fieldset").disabled = save.disabled = true;
    try {
      const next = await catalogDB.inventory(update);
      dialog.close();
      render(next);
      status.textContent = !update ? "" : next.selected
        ? next.selected + " gespeichert." : update.original.inventoryNumber + " gelöscht.";
      if (update) (el("items").querySelector(":checked") || el("addItem")).focus();
    } catch (problem) {
      feedback.textContent = problem.message;
      if (!update) {
        el("items").replaceChildren();
        el("itemHint").textContent = "";
        choose(null);
        el("addItem").disabled = true;
      }
    } finally {
      form.querySelector("fieldset").disabled = save.disabled = busy = false;
    }
  }

  async function discard(event) {
    event.preventDefault();
    if (busy) return;
    if (initial !== JSON.stringify(values()) &&
        !await ask("Änderungen verwerfen?", "Ungespeicherte Eingaben gehen verloren.", "Verwerfen")) return;
    dialog.close();
  }

  dialog.oncancel = el("cancelItem").onclick = discard;
  el("addItem").onclick = () => edit(null);
  el("editItem").onclick = () => edit(selected);
  el("deleteItem").onclick = async () => {
    const item = selected;
    if (!busy && item && await ask("Inventarposition löschen?",
      item.inventoryNumber + " · „" + item.name + "“ wird endgültig gelöscht.", "Endgültig löschen")) {
      run({ original: item, fields: null });
    }
  };
  form.onkeydown = event => {
    if (event.key === "Enter" && event.target.tagName === "INPUT") event.preventDefault();
  };
  form.onsubmit = event => {
    event.preventDefault();
    const invalid = validate();
    if (invalid) {
      field(invalid).focus();
      return;
    }
    run({ original, fields: values() });
  };
  return { load: () => run() };
})();
