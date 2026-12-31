const inventoryTable = (() => {
  const el = id => document.getElementById(id);
  const labels = {
    managementType: "Verwaltungsart", inventoryNumber: "Inventarnummer",
    category: "Kategorie", quantity: "Menge", unit: "Einheit", name: "Bezeichnung",
    size: "Größe", location: "Lagerort", availability: "Zustand", description: "Beschreibung"
  };
  const keys = Object.keys(labels);
  const defaults = () => ({ order: [...keys], hidden: ["description"], widths: {}, sort: "inventoryNumber", direction: 1 });
  const collator = new Intl.Collator("de", { numeric: true, sensitivity: "base" });
  const filters = ["query", "byCategory", "byLocation", "byState", "byType"];
  const dialog = el("columnDialog");
  let settings = defaults();
  let draft, dragged, saving = false;
  let rows = [], selected, choose = () => {};

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  async function init() {
    try {
      const saved = await catalogDB.tableSettings();
      if (saved && saved.order.length === keys.length && keys.every(key => saved.order.includes(key))
          && Array.isArray(saved.hidden) && keys.includes(saved.sort) && [1, -1].includes(saved.direction)) {
        settings = { widths: {}, ...saved };
      }
    } catch {
      el("settingsStatus").textContent = "Die Tabellenansicht konnte nicht geladen werden.";
    }
  }

  async function persist(next, resizing = false) {
    if (saving) return;
    saving = true;
    el("columns").disabled = el("applyColumns").disabled = true;
    const editing = dialog.open;
    if (editing) el("columnList").inert = true;
    try {
      await catalogDB.tableSettings(next);
      settings = next;
      el("settingsStatus").textContent = "";
      if (resizing) return;
      if (editing) dialog.close();
      draw();
      if (!editing) el("headers").querySelector("[aria-sort] button")?.focus();
    } catch (problem) {
      if (resizing) applyWidths(settings.widths);
      el(editing ? "columnError" : "settingsStatus").textContent =
        "Ansicht nicht gespeichert. " + problem.message;
    } finally {
      saving = false;
      el("columnList").inert = false;
      el("columns").disabled = el("applyColumns").disabled = false;
    }
  }

  function options(id, title, list) {
    const select = el(id);
    const previous = select.value;
    select.replaceChildren(new Option(title, ""));
    list.sort((a, b) => collator.compare(a.name, b.name));
    for (const entry of list) select.add(new Option(entry.name, entry.id));
    if (list.some(entry => String(entry.id) === previous)) select.value = previous;
  }

  function show(data, selectItem) {
    choose = selectItem;
    selected = data.selected;
    const categories = new Map(data.categories.map(row => [row.id, row.name]));
    const units = new Map(data.units.map(row => [row.id, row.name]));
    const paths = new Map(data.rows.map(row => [row.id, locationModel.path(data.rows, row.id)]));
    const pathText = path => path.map(part => part.name).join(" › ");
    options("byCategory", "Alle Kategorien", [...data.categories]);
    options("byLocation", "Alle Lagerorte", data.rows.map(row => ({
      id: row.id, name: pathText(paths.get(row.id)) + " · " + row.id
    })));
    rows = data.positions.map(item => {
      const path = paths.get(item.locationId);
      const values = {
        ...item, category: categories.get(item.categoryId), unit: units.get(item.unitId),
        location: path[0].name, fullPath: pathText(path),
        availability: item.availability === "AVAILABLE" ? "Verfügbar" : "Nicht verfügbar",
        managementType: item.managementType === "SINGLE" ? "Einzelverwaltung" : "Mengenverwaltung"
      };
      const search = [...keys.map(key => values[key]), values.fullPath, ...path.map(part => part.id)]
        .join(" ").normalize("NFC").toLocaleLowerCase("de");
      return { item, path, values, search };
    });
    el("columns").disabled = saving;
    draw();
  }

  function clear() {
    rows = [];
    selected = null;
    el("records").replaceChildren();
    el("itemDetails").hidden = true;
    el("facts").replaceChildren();
    el("resultCount").textContent = "";
    el("columns").disabled = true;
  }

  function select(row) {
    selected = row?.item.inventoryNumber;
    choose(row?.item);
    for (const tr of el("records").rows) {
      tr.setAttribute("aria-selected", String(tr.dataset.number === selected));
    }
    el("itemDetails").hidden = !row;
    el("facts").replaceChildren();
    if (!row) return;
    function fact(title, value) {
      el("facts").append(element("dt", title), element("dd", value || "Nicht angegeben"));
    }
    for (const key of keys) {
      if (key === "location") {
        fact("Lagerpfad", row.values.fullPath);
        locationModel.levels.forEach((level, index) => fact(level, row.path[index]?.name));
      } else {
        fact(labels[key], row.values[key]);
      }
    }
    el("itemDetails").scrollTop = 0;
  }

  // Bis zum ersten Ziehen bleibt die automatische Tabellenbreite erhalten.
  const minWidth = 64;
  const maxWidth = 1600;
  function applyWidths(widths) {
    const table = el("items");
    const fixed = Object.keys(widths).length > 0;
    let total = 0;
    for (const th of el("headers").cells) {
      const key = th.dataset.key;
      const width = widths[key] ?? (key === "description" ? 280 : 160);
      th.style.width = fixed ? width + "px" : "";
      total += width;
    }
    table.style.tableLayout = fixed ? "fixed" : "";
    table.style.width = fixed ? total + "px" : "";
    for (const th of el("headers").cells) {
      th.querySelector(".resize").setAttribute("aria-valuenow", th.offsetWidth);
    }
  }

  function resizeHandle(th, key) {
    const grip = element("span");
    grip.className = "resize";
    grip.tabIndex = 0;
    grip.title = "Breite ändern: ziehen oder Pfeil links/rechts";
    grip.setAttribute("role", "separator");
    grip.setAttribute("aria-label", "Spaltenbreite " + labels[key]);
    grip.setAttribute("aria-orientation", "vertical");
    grip.setAttribute("aria-valuemin", minWidth);
    grip.setAttribute("aria-valuemax", maxWidth);
    let drag;

    function snapshot() {
      const widths = { ...settings.widths };
      for (const cell of el("headers").cells) widths[cell.dataset.key] = cell.offsetWidth;
      return widths;
    }

    function preview(widths, width) {
      widths[key] = Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
      applyWidths(widths);
    }

    grip.onpointerdown = event => {
      if (saving || event.button !== 0 || !event.isPrimary) return;
      grip.setPointerCapture(event.pointerId);
      drag = { start: event.clientX, width: th.offsetWidth, widths: snapshot() };
    };
    grip.onpointermove = event => {
      if (drag && event.isPrimary) preview(drag.widths, drag.width + event.clientX - drag.start);
    };
    grip.onpointerup = event => {
      if (!drag || !event.isPrimary) return;
      const { widths, width } = drag;
      drag = null;
      if (widths[key] !== width) persist({ ...settings, widths }, true);
      else applyWidths(settings.widths);
    };
    grip.onlostpointercapture = () => {
      if (drag) applyWidths(settings.widths);
      drag = null;
    };
    grip.onkeydown = event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      if (saving || drag) return;
      const widths = snapshot();
      preview(widths, widths[key] + (event.key === "ArrowLeft" ? -10 : 10));
      persist({ ...settings, widths }, true);
    };
    return grip;
  }

  function heading(key) {
    const th = element("th");
    th.scope = "col";
    th.dataset.key = key;
    const active = settings.sort === key;
    if (active) th.setAttribute("aria-sort", settings.direction === 1 ? "ascending" : "descending");
    const button = element("button", labels[key]);
    button.onclick = () => persist({ ...settings, sort: key, direction: active ? -settings.direction : 1 });
    button.title = labels[key];
    th.append(button, resizeHandle(th, key));
    return th;
  }

  function cell(row, key) {
    const td = element("td");
    td.dataset.key = key;
    const value = row.values[key];
    if (key === "managementType") {
      const icon = element("span");
      icon.className = row.item.managementType === "SINGLE" ? "box" : "box stack";
      icon.setAttribute("role", "img");
      icon.setAttribute("aria-label", value);
      icon.title = value;
      td.append(icon);
    } else if (key === "availability") {
      const badge = element("span", value);
      badge.className = row.item.availability === "AVAILABLE" ? "available" : "unavailable";
      td.append(badge);
    } else {
      td.textContent = value || "–";
    }
    return td;
  }

  function draw() {
    const [query, category, location, state, type] = filters.map(id => el(id).value);
    const words = query.normalize("NFC").trim().toLocaleLowerCase("de").split(/\s+/);
    const matches = rows.filter(({item, path, search}) =>
      (!category || item.categoryId === Number(category)) &&
      (!location || path.some(part => part.id === location)) &&
      (!state || item.availability === state) && (!type || item.managementType === type) &&
      words.every(word => search.includes(word)));
    const { order, hidden, sort, direction } = settings;
    const visible = order.filter(key => !hidden.includes(key));
    matches.sort((a, b) => direction * (sort === "quantity"
      ? a.values.quantity - b.values.quantity : collator.compare(a.values[sort], b.values[sort])));
    el("headers").replaceChildren(...visible.map(heading));
    el("resultCount").textContent = matches.length + " von " + rows.length + " Positionen";
    el("noRows").textContent = !visible.length ? "Alle Spalten ausgeblendet. Öffnen Sie „Spalten“ für die Auswahl."
      : !rows.length ? "Noch keine Inventarpositionen."
      : !matches.length ? "Keine Treffer. Ändern Sie die Suche oder setzen Sie die Filter zurück." : "";
    const body = el("records");
    body.replaceChildren();
    if (visible.length) {
      for (const row of matches) {
        const tr = body.insertRow();
        tr.tabIndex = 0;
        tr.dataset.number = row.item.inventoryNumber;
        tr.append(...visible.map(key => cell(row, key)));
        tr.onclick = () => select(row);
        tr.onkeydown = event => {
          if (["Enter", " "].includes(event.key)) {
            event.preventDefault();
            select(row);
          }
        };
      }
    }
    applyWidths(settings.widths);
    select(visible.length ? matches.find(row => row.item.inventoryNumber === selected) : null);
  }

  for (const id of filters) el(id).oninput = draw;
  el("clearFilters").onclick = () => {
    for (const id of filters) el(id).value = "";
    draw();
  };
  el("closeDetails").onclick = () => {
    const current = el("records").querySelector('[aria-selected=true]');
    select(null);
    current?.focus();
  };

  function move(from, to) {
    if (from < 0 || from === to || to < 0 || to >= keys.length) return;
    const [key] = draft.order.splice(from, 1);
    draft.order.splice(to, 0, key);
    configure();
    el("columnList").children[to].querySelector("input").focus();
  }

  function configure() {
    const list = el("columnList");
    list.replaceChildren();
    draft.order.forEach((key, index) => {
      const li = element("li");
      li.draggable = true;
      li.ondragstart = event => {
        dragged = index;
        event.dataTransfer.setData("text/plain", key);
      };
      li.ondragend = () => { dragged = undefined; };
      li.ondragover = event => {
        if (dragged !== undefined) {
          event.preventDefault();
          li.classList.add("target");
        }
      };
      li.ondragleave = () => li.classList.remove("target");
      li.ondrop = event => {
        event.preventDefault();
        li.classList.remove("target");
        if (dragged !== undefined) move(dragged, index);
        dragged = undefined;
      };
      const label = element("label");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.checked = !draft.hidden.includes(key);
      checkbox.onchange = () => {
        draft.hidden = draft.hidden.filter(entry => entry !== key);
        if (!checkbox.checked) draft.hidden.push(key);
      };
      label.append(checkbox, labels[key]);
      li.append(label);
      for (const delta of [-1, 1]) {
        const button = element("button", delta === -1 ? "↑" : "↓");
        button.title = labels[key] + (delta === -1 ? " nach oben" : " nach unten");
        button.setAttribute("aria-label", button.title);
        button.disabled = !draft.order[index + delta];
        button.onclick = () => move(index, index + delta);
        li.append(button);
      }
      list.append(li);
    });
  }

  el("columns").onclick = () => {
    draft = structuredClone(settings);
    el("columnError").textContent = "";
    configure();
    dialog.showModal();
  };
  el("defaults").onclick = () => {
    if (saving) return;
    draft = defaults();
    configure();
  };
  el("cancelColumns").onclick = () => { if (!saving) dialog.close(); };
  dialog.oncancel = event => { if (saving) event.preventDefault(); };
  el("applyColumns").onclick = () => persist(draft);
  function resetAfterRestore() {
    clear();
    choose(null);
    for (const id of filters) el(id).value = "";
  }

  return { init, show, clear, defaults, resetAfterRestore };
})();
