const locationView = (() => {
  const el = id => document.getElementById(id);
  const dialog = el("placeDialog");
  const parent = el("parentPlace");
  const name = el("placeName");
  const notes = el("placeNotes");
  const status = el("placeStatus");
  const { path, canMove, levels } = locationModel;
  let state, selected, editing, original;
  let busy = false;
  const fullName = id => path(state.rows, id).map(row => row.name).join(" › ");
  const children = id => state.rows.filter(row => row.parentId === id)
    .sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }));

  const collapsed = new Set();

  function disclosure(row, subtree) {
    const toggle = document.createElement("button");
    toggle.className = "toggle";
    subtree.id = "children-" + row.id;
    toggle.setAttribute("aria-controls", subtree.id);

    function refresh() {
      subtree.hidden = collapsed.has(row.id);
      toggle.setAttribute("aria-expanded", String(!subtree.hidden));
      toggle.title = row.name + (subtree.hidden ? " ausklappen" : " einklappen");
      toggle.setAttribute("aria-label", toggle.title);
    }

    toggle.onclick = () => {
      if (subtree.hidden) {
        collapsed.delete(row.id);
      } else {
        if (subtree.querySelector('[aria-current="true"]')) select(row.id);
        collapsed.add(row.id);
      }
      refresh();
    };
    refresh();
    return toggle;
  }

  function branch(id) {
    const list = document.createElement("ul");
    for (const row of children(id)) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = row.name;
      button.title = row.id;
      button.dataset.id = row.id;
      button.onclick = () => select(row.id);
      item.append(button);
      if (children(row.id).length) {
        const subtree = branch(row.id);
        item.prepend(disclosure(row, subtree));
        item.append(subtree);
      }
      list.append(item);
    }
    return list;
  }

  function select(id) {
    selected = state.rows.find(row => row.id === id);
    for (const button of el("tree").querySelectorAll("[data-id]")) {
      button.setAttribute("aria-current", String(button.dataset.id === id));
    }
    el("placeInfo").hidden = !selected;
    el("placeTitle").textContent = selected?.name ?? "Kein Lagerort ausgewählt";
    if (!selected) return;
    const depth = path(state.rows, id).length;
    el("placePath").hidden = !selected.parentId;
    el("placePath").textContent = selected.parentId ? "Übergeordnet: " + fullName(selected.parentId) : "";
    el("placeCode").textContent = levels[depth - 1] + " · " + id;
    el("placeDescription").textContent = selected.description || "Keine Beschreibung";
    el("child").hidden = depth === levels.length;
    el("child").textContent = depth < levels.length ? "+ " + levels[depth] + " anlegen" : "";
    const positions = state.positions.filter(item => item.locationId === id);
    el("positions").replaceChildren();
    if (!positions.length) el("positions").textContent = "Keine Positionen zugeordnet.";
    for (const item of positions) {
      const line = document.createElement("p");
      line.textContent = item.inventoryNumber + " · " + item.name;
      el("positions").append(line);
    }
    const reason = children(id).length ? "Unterorte" : positions.length ? "Inventar" : "";
    el("removePlace").disabled = !!reason;
    el("lock").textContent = reason ? "Löschen gesperrt. Dieser Ort enthält noch " + reason + "." : "";
  }

  function render(next) {
    state = next;
    const roots = children(null);
    // Nach Anlegen oder Verschieben muss das ausgewählte Ziel sichtbar sein.
    if (next.selected) {
      for (const ancestor of path(state.rows, next.selected).slice(0, -1)) collapsed.delete(ancestor.id);
    }
    el("tree").replaceChildren(roots.length ? branch(null) : "Noch keine Standorte. Legen Sie zuerst einen Standort an.");
    el("newPlace").disabled = false;
    select(next.selected ?? roots[0]?.id);
  }

  async function load() {
    if (busy) return;
    busy = true;
    status.textContent = "Lagerorte werden geladen …";
    try {
      render(await catalogDB.locations());
      status.textContent = "";
    } catch (problem) {
      el("tree").replaceChildren();
      el("placeInfo").hidden = true;
      el("newPlace").disabled = true;
      status.textContent = problem.message;
    } finally {
      busy = false;
    }
  }

  function fields() {
    return { name: name.value, description: notes.value, parentId: parent.value || null };
  }

  function edit(row, parentId) {
    if (busy) return;
    editing = row?.id ?? null;
    name.value = row?.name ?? "";
    notes.value = row?.description ?? "";
    parent.replaceChildren(new Option("Keiner – eigener Standort", ""));
    for (const candidate of state.rows) {
      if (canMove(state.rows, editing, candidate.id)) {
        parent.add(new Option(fullName(candidate.id) + " · " + candidate.id, candidate.id));
      }
    }
    parent.value = parentId ?? "";
    parent.onchange = () => {
      const level = levels[path(state.rows, parent.value || null).length];
      el("placeHeading").textContent = row ? "Lagerort bearbeiten" : level + " anlegen";
      el("levelHint").textContent = "Ebene nach dem Speichern: " + level +
        (row && children(row.id).length ? ". Unterorte werden mitverschoben." : "");
    };
    parent.onchange();
    original = JSON.stringify(fields());
    el("placeError").textContent = "";
    dialog.showModal();
  }

  async function discard(event) {
    event.preventDefault();
    if (busy) return;
    if (JSON.stringify(fields()) !== original &&
        !await ask("Änderungen verwerfen?", "Die Eingaben zu diesem Lagerort gehen verloren.", "Verwerfen")) return;
    dialog.close();
  }

  async function save(id, values) {
    if (busy) return;
    busy = true;
    const feedback = values ? el("placeError") : status;
    feedback.textContent = "Bitte warten …";
    for (const field of [name, notes, parent]) field.disabled = true;
    try {
      const next = await catalogDB.locations({ revision: state.revision, id, fields: values });
      dialog.close();
      render(next);
      status.textContent = values ? "Lagerort gespeichert." : "Lagerort gelöscht.";
      const focus = el("tree").querySelector('[aria-current="true"]') || el("newPlace");
      focus.focus();
    } catch (problem) {
      feedback.textContent = problem.message;
    } finally {
      for (const field of [name, notes, parent]) field.disabled = false;
      busy = false;
    }
  }

  el("newPlace").onclick = () => edit(null, null);
  el("child").onclick = () => edit(null, selected.id);
  el("modify").onclick = () => edit(selected, selected.parentId);
  el("removePlace").onclick = async () => {
    if (busy) return;
    const id = selected.id;
    if (await ask("Lagerort löschen?", "„" + fullName(id) + "“ (" + id + ") wird endgültig gelöscht.", "Endgültig löschen")) {
      save(id, null);
    }
  };
  dialog.oncancel = discard;
  el("cancelPlace").onclick = discard;
  dialog.querySelector("form").onsubmit = event => {
    event.preventDefault();
    save(editing, fields());
  };
  return { load };
})();
